import express from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { config } from '../config.js';
import { getDb } from '../db/knex.js';
import { createCaptcha, verifyAndConsumeCaptcha } from '../services/captcha.js';
import { sendCareerApplicationEmail } from '../services/mailer.js';
import { serializePaper, serializeNews, serializeJobPublic } from '../services/serializers.js';
import { isValidEmail, parseAndValidateEmails } from '../utils/sanitize.js';
import {
  RESUME_EXTS,
  ATTACH_EXTS,
  MAX_RESUME_BYTES,
  MAX_TOTAL_BYTES,
  getExt,
  verifyFileMagic,
  decodeMulterFilename
} from '../utils/fileCheck.js';

const router = express.Router();

// Memory-only Multer storage: resumes NEVER touch server disk (PRD §3.5 C)
const applyUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_TOTAL_BYTES,
    files: 10
  }
});

// PRD §3.5 C: max 5 career submissions per hour per IP
const applyLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: Number(process.env.APPLY_RATE_LIMIT_MAX || 5),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'RATE_LIMITED',
    message: '提交过于频繁，同一 IP 每小时最多投递 5 次，请稍后再试'
  }
});

function parsePagination(query, defaultSize = 12) {
  const all = query.all === '1' || query.all === 'true';
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(query.pageSize || query.limit, 10) || defaultSize));
  return { all, page, pageSize };
}

/* ============================================================================
   1. Research Papers (PRD §3.1 & §3.3)
   ============================================================================ */
router.get('/papers', async (req, res, next) => {
  try {
    const db = getDb();
    const featured = req.query.featured === '1' || req.query.featured === 'true';
    const topic = (req.query.topic || '').trim();
    const q = (req.query.q || '').trim().toLowerCase();
    const { all, page, pageSize } = parsePagination(req.query, featured ? 3 : 12);

    const qb = db('research_papers')
      .where({ status: 'published' })
      .whereNull('deleted_at');

    if (topic && topic !== 'all') {
      qb.andWhere('topic', topic);
    }
    if (featured) {
      // PRD §3.1: is_home_featured DESC → publish_month DESC → updated_at DESC → id DESC
      qb.orderBy([
        { column: 'is_home_featured', order: 'desc' },
        { column: 'publish_month', order: 'desc' },
        { column: 'updated_at', order: 'desc' },
        { column: 'id', order: 'desc' }
      ]);
    } else {
      // PRD §3.3 A: publish_month DESC → updated_at DESC → id DESC
      qb.orderBy([
        { column: 'publish_month', order: 'desc' },
        { column: 'sort_order', order: 'asc' },
        { column: 'updated_at', order: 'desc' },
        { column: 'id', order: 'desc' }
      ]);
    }

    let rows = (await qb).map(serializePaper);

    if (q) {
      rows = rows.filter(p =>
        `${p.id} ${p.title} ${p.authors} ${p.venue} ${p.publish_month} ${p.abstract} ${p.paper_url}`
          .toLowerCase()
          .includes(q)
      );
    }

    const total = rows.length;
    const limit = featured ? Math.min(pageSize, 3) : pageSize;
    const items = all && !featured ? rows : rows.slice((page - 1) * limit, page * limit);

    res.json({ items, total, page, pageSize: all && !featured ? total : limit });
  } catch (err) {
    next(err);
  }
});

router.get('/papers/:id', async (req, res, next) => {
  try {
    const db = getDb();
    const allRows = (await db('research_papers')
      .where({ status: 'published' })
      .whereNull('deleted_at')
      .orderBy([
        { column: 'publish_month', order: 'desc' },
        { column: 'sort_order', order: 'asc' },
        { column: 'updated_at', order: 'desc' },
        { column: 'id', order: 'desc' }
      ])).map(serializePaper);

    const idx = allRows.findIndex(p => p.id === req.params.id);
    if (idx < 0) return res.status(404).json({ error: 'NOT_FOUND', message: 'Paper not found' });

    const prev = allRows.length > 1 ? allRows[(idx - 1 + allRows.length) % allRows.length] : null;
    const nextItem = allRows.length > 1 ? allRows[(idx + 1) % allRows.length] : null;

    res.json({
      data: allRows[idx],
      prev: prev ? { id: prev.id, title: prev.title } : null,
      next: nextItem ? { id: nextItem.id, title: nextItem.title } : null
    });
  } catch (err) {
    next(err);
  }
});

/* ============================================================================
   2. News Articles (PRD §3.1 & §3.4)
   ============================================================================ */
router.get('/news', async (req, res, next) => {
  try {
    const db = getDb();
    const lang = (req.query.lang || 'zh').toLowerCase() === 'en' ? 'en' : 'zh';
    const featured = req.query.featured === '1' || req.query.featured === 'true';
    const category = (req.query.category || '').trim();
    const q = (req.query.q || '').trim().toLowerCase();
    const { all, page, pageSize } = parsePagination(req.query, featured ? 3 : 12);

    const qb = db('news')
      .where({ status: 'published' })
      .whereNull('deleted_at');

    if (category && category !== 'all') {
      qb.andWhere('category', category);
    }

    // PRD §3.1 / §3.4 deterministic tie-breaking sort
    const orderClauses = [];
    if (featured) orderClauses.push('is_home_featured DESC');
    orderClauses.push(
      'is_pinned DESC',
      'COALESCE(pin_order, 999999) ASC',
      'publish_date DESC',
      'updated_at DESC',
      'id DESC'
    );
    qb.orderByRaw(orderClauses.join(', '));

    let rows = (await qb).map(serializeNews);

    // PRD §3.4 A: EN strictly filters to rows with BOTH title_en AND content_html_en non-empty
    if (lang === 'en') {
      rows = rows.filter(n => n.has_en);
    }
    if (q) {
      rows = rows.filter(n =>
        `${n.title_zh} ${n.title_en} ${n.summary_zh} ${n.summary_en} ${n.author}`
          .toLowerCase()
          .includes(q)
      );
    }

    const total = rows.length;
    const limit = featured ? Math.min(pageSize, 3) : pageSize;
    const items = all && !featured ? rows : rows.slice((page - 1) * limit, page * limit);

    res.json({ items, total, page, pageSize: all && !featured ? total : limit });
  } catch (err) {
    next(err);
  }
});

router.get('/news/:id', async (req, res, next) => {
  try {
    const db = getDb();
    const lang = (req.query.lang || 'zh').toLowerCase() === 'en' ? 'en' : 'zh';
    const allRows = (await db('news')
      .where({ status: 'published' })
      .whereNull('deleted_at')
      .orderByRaw('is_pinned DESC, COALESCE(pin_order, 999999) ASC, publish_date DESC, updated_at DESC, id DESC'))
      .map(serializeNews);

    const item = allRows.find(n => n.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'NOT_FOUND', message: 'News article not found' });

    const navPool = lang === 'en' ? allRows.filter(n => n.has_en) : allRows;
    const idx = navPool.findIndex(n => n.id === item.id);
    const prev = idx >= 0 && navPool.length > 1 ? navPool[(idx - 1 + navPool.length) % navPool.length] : null;
    const nextItem = idx >= 0 && navPool.length > 1 ? navPool[(idx + 1) % navPool.length] : null;

    res.json({
      data: item,
      prev: prev ? { id: prev.id, title_zh: prev.title_zh, title_en: prev.title_en } : null,
      next: nextItem ? { id: nextItem.id, title_zh: nextItem.title_zh, title_en: nextItem.title_en } : null
    });
  } catch (err) {
    next(err);
  }
});

/* ============================================================================
   3. Open Career Roles (PRD §3.5 A & B)
   ============================================================================ */
router.get('/careers', async (req, res, next) => {
  try {
    const db = getDb();
    const category = (req.query.category || '').trim();
    const q = (req.query.q || '').trim().toLowerCase();
    const { all, page, pageSize } = parsePagination(req.query, 8);

    const qb = db('career_jobs')
      .where({ status: 'published' })
      .whereNull('deleted_at')
      .orderBy([
        { column: 'sort_order', order: 'asc' },
        { column: 'created_at', order: 'desc' },
        { column: 'id', order: 'desc' }
      ]);

    if (category && category !== 'all') {
      qb.andWhere('category', category);
    }

    let rows = (await qb).map(serializeJobPublic);

    // PRD §3.5 A: fuzzy search across title + responsibilities + requirements
    if (q) {
      rows = rows.filter(j =>
        `${j.title} ${j.job_code} ${j.category} ${j.department} ${j.city} ${j.summary} ${j.duties.join(' ')} ${j.reqs.join(' ')} ${j.bonus.join(' ')}`
          .toLowerCase()
          .includes(q)
      );
    }

    const total = rows.length;
    const items = all ? rows : rows.slice((page - 1) * pageSize, page * pageSize);

    res.json({ items, total, page, pageSize: all ? total : pageSize });
  } catch (err) {
    next(err);
  }
});

router.get('/careers/:id', async (req, res, next) => {
  try {
    const db = getDb();
    const allRows = (await db('career_jobs')
      .where({ status: 'published' })
      .whereNull('deleted_at')
      .orderBy([
        { column: 'sort_order', order: 'asc' },
        { column: 'created_at', order: 'desc' },
        { column: 'id', order: 'desc' }
      ])).map(serializeJobPublic);

    const idx = allRows.findIndex(j => j.id === req.params.id);
    if (idx < 0) return res.status(404).json({ error: 'NOT_FOUND', message: 'Job not found' });

    const prev = allRows.length > 1 ? allRows[(idx - 1 + allRows.length) % allRows.length] : null;
    const nextItem = allRows.length > 1 ? allRows[(idx + 1) % allRows.length] : null;

    res.json({
      data: allRows[idx],
      prev: prev ? { id: prev.id, title: prev.title } : null,
      next: nextItem ? { id: nextItem.id, title: nextItem.title } : null
    });
  } catch (err) {
    next(err);
  }
});

/* ============================================================================
   4. Server-Side SVG Captcha & Career Resume Submission (PRD §3.5 C)
   ============================================================================ */
router.get('/captcha', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(createCaptcha());
});

router.post(
  '/careers/apply',
  applyLimiter,
  (req, res, next) => {
    const handler = applyUpload.fields([
      { name: 'resume', maxCount: 1 },
      { name: 'attachments', maxCount: 8 }
    ]);
    handler(req, res, err => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: 'FILE_TOO_LARGE', message: '单个文件或附件大小超过限制' });
        }
        return res.status(400).json({ error: 'UPLOAD_ERROR', message: err.message || '文件上传失败' });
      }
      next();
    });
  },
  async (req, res, next) => {
    try {
      const db = getDb();
      const body = req.body || {};
      const jobId = String(body.jobId || '').trim();
      const name = String(body.name || '').trim();
      const dialCode = String(body.dialCode || '+86').trim();
      const phone = String(body.phone || '').replace(/[\s-]/g, '');
      const school = String(body.school || '').trim();
      const major = String(body.major || '').trim();
      const email = String(body.email || '').trim();
      const captchaId = String(body.captchaId || '').trim();
      const captcha = String(body.captcha || '').trim();
      const privacyAgreed = ['true', '1', 'on', 'yes'].includes(String(body.privacyAgreed || '').toLowerCase());

      if (!jobId || !name || !school || !major) {
        return res.status(400).json({ error: 'MISSING_FIELDS', message: '请填写所有必填信息' });
      }
      const phoneOk = dialCode === '+86' ? /^1[3-9]\d{9}$/.test(phone) : /^\d{7,15}$/.test(phone);
      if (!phoneOk) {
        return res.status(400).json({ error: 'INVALID_PHONE', message: '请输入有效的手机号码' });
      }
      if (!isValidEmail(email)) {
        return res.status(400).json({ error: 'INVALID_EMAIL', message: '请输入有效的电子邮箱' });
      }
      if (!privacyAgreed) {
        return res.status(400).json({ error: 'PRIVACY_REQUIRED', message: '请先阅读并同意《隐私政策》' });
      }
      if (!verifyAndConsumeCaptcha(captchaId, captcha)) {
        return res.status(400).json({ error: 'INVALID_CAPTCHA', message: '验证码错误或已过期，请刷新后重试' });
      }

      const job = await db('career_jobs')
        .where({ id: jobId, status: 'published' })
        .whereNull('deleted_at')
        .first();
      if (!job) {
        return res.status(404).json({ error: 'JOB_NOT_FOUND', message: '该职位不存在或已下线' });
      }

      const files = req.files || {};
      const resumeFile = Array.isArray(files.resume) ? files.resume[0] : null;
      const attachFiles = Array.isArray(files.attachments) ? files.attachments : [];

      if (!resumeFile) {
        return res.status(400).json({ error: 'RESUME_REQUIRED', message: '请上传您的个人简历' });
      }
      if (resumeFile.size > MAX_RESUME_BYTES) {
        return res.status(400).json({ error: 'RESUME_TOO_LARGE', message: '简历单文件大小不能超过 10MB' });
      }

      const resumeName = decodeMulterFilename(resumeFile.originalname);
      const resumeExt = getExt(resumeName);
      if (!RESUME_EXTS.has(resumeExt) || !verifyFileMagic(resumeFile.buffer, resumeExt)) {
        return res.status(400).json({
          error: 'INVALID_RESUME_TYPE',
          message: '简历文件格式不合法或文件内容与扩展名不匹配'
        });
      }

      let totalBytes = resumeFile.size;
      const verifiedAttachments = [];
      for (const f of attachFiles) {
        const fname = decodeMulterFilename(f.originalname);
        const fext = getExt(fname);
        if (!ATTACH_EXTS.has(fext) || !verifyFileMagic(f.buffer, fext)) {
          return res.status(400).json({
            error: 'INVALID_ATTACHMENT_TYPE',
            message: `附件「${fname}」格式不受支持或文件内容异常`
          });
        }
        totalBytes += f.size;
        verifiedAttachments.push({ filename: fname, buffer: f.buffer });
      }

      if (totalBytes > MAX_TOTAL_BYTES) {
        return res.status(400).json({ error: 'TOTAL_TOO_LARGE', message: '简历与所有附件总大小不能超过 20MB' });
      }

      // Route to job-specific receive_email or global default HR email (PRD §3.5 C)
      const setting = await db('site_settings').where({ key: 'default_hr_email' }).first();
      const globalDefault = (setting?.value || config.smtp.defaultHrEmail || 'hr@xinchenai.com').trim();
      const jobEmails = parseAndValidateEmails(job.receive_email);
      const targetEmails = jobEmails.list.length > 0 ? jobEmails.list : parseAndValidateEmails(globalDefault).list;
      if (targetEmails.length === 0) {
        return res.status(500).json({ error: 'MAIL_NOT_CONFIGURED', message: '招聘接收邮箱未配置，请稍后重试' });
      }

      try {
        const result = await sendCareerApplicationEmail({
          to: targetEmails.join(', '),
          job,
          candidate: { name, dialCode, phone, school, major, email },
          resume: { filename: resumeName, buffer: resumeFile.buffer },
          attachments: verifiedAttachments
        });
        return res.json({
          ok: true,
          message: '投递成功，我们会尽快与您联系',
          messageId: result.messageId,
          dryRun: result.dryRun
        });
      } catch (mailErr) {
        console.error('[careers/apply] SMTP send failed:', mailErr);
        // PRD §3.5 C explicit fallback on SMTP failure (never silent mock success!)
        return res.status(502).json({
          error: 'SMTP_FAILED',
          message: `提交失败，请稍后重试或直接发送简历至 ${globalDefault}`
        });
      }
    } catch (err) {
      next(err);
    }
  }
);

export default router;
