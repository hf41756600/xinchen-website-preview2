import crypto from 'node:crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { getDb } from '../db/knex.js';
import { requireAdminAuth, signAdminToken, setAuthCookie, clearAuthCookie } from '../middleware/auth.js';
import { serializePaper, serializeNews, serializeJobAdmin } from '../services/serializers.js';
import { saveUploadedImage } from '../services/storage.js';
import { fireIndexNow } from '../services/indexnow.js';
import { sanitizeRichHtml, parseAndValidateEmails } from '../utils/sanitize.js';
import { IMAGE_UPLOAD_EXTS, MAX_IMAGE_BYTES, getExt, verifyFileMagic } from '../utils/fileCheck.js';
import { config } from '../config.js';
import { issueOrResetApiKey, notifyUserApproved } from '../services/apiPlatform.js';

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'TOO_MANY_LOGINS', message: '登录尝试过于频繁，请 15 分钟后再试' }
});

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 }
});

function normalizeStringArray(val) {
  if (Array.isArray(val)) return val.map(s => String(s || '').trim()).filter(Boolean);
  if (typeof val === 'string') {
    return val.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  }
  return [];
}

function slugId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
}

function notifyPaperIndex(id) {
  const q = encodeURIComponent(id);
  fireIndexNow(['/research.html', `/research-detail.html?id=${q}`, `/research-detail.html?id=${q}&lang=en`, '/llms.txt', '/rss.xml']);
}

function notifyNewsIndex(id, hasEn) {
  const q = encodeURIComponent(id);
  const urls = ['/news.html', `/news-detail.html?id=${q}`, '/llms.txt', '/rss.xml'];
  if (hasEn) urls.push('/news.html?lang=en', `/news-detail.html?id=${q}&lang=en`);
  fireIndexNow(urls);
}

function notifyJobIndex(id) {
  const q = encodeURIComponent(id);
  fireIndexNow(['/career.html', `/career-detail.html?id=${q}`]);
}

/* ============================================================================
   1. Admin Authentication (PRD §4.1: HttpOnly Cookie / JWT, 7-day expiry)
   ============================================================================ */
router.post('/auth/login', loginLimiter, async (req, res, next) => {
  try {
    const db = getDb();
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');
    if (!username || !password) {
      return res.status(400).json({ error: 'MISSING_CREDENTIALS', message: '请输入用户名和密码' });
    }
    const user = await db('admin_users').where({ username }).first();
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: '用户名或密码错误' });
    }
    const token = signAdminToken(user);
    setAuthCookie(res, token);
    res.json({
      ok: true,
      token,
      user: { id: user.id, username: user.username, role: user.role }
    });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

// All subsequent /api/admin/* endpoints strictly require authentication (PRD §4.1)
router.use(requireAdminAuth);

router.get('/auth/me', (req, res) => {
  res.json({ user: req.adminUser });
});

router.post('/auth/change-password', async (req, res, next) => {
  try {
    const db = getDb();
    const oldPassword = String(req.body?.oldPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'WEAK_PASSWORD', message: '新密码长度至少 8 位' });
    }
    const user = await db('admin_users').where({ id: req.adminUser.id }).first();
    if (!user || !(await bcrypt.compare(oldPassword, user.password_hash))) {
      return res.status(400).json({ error: 'INVALID_OLD_PASSWORD', message: '原密码不正确' });
    }
    const password_hash = await bcrypt.hash(newPassword, 10);
    await db('admin_users').where({ id: user.id }).update({ password_hash, updated_at: db.fn.now() });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/* ============================================================================
   2. Media Upload (Aliyun OSS when configured, local disk fallback)
   ============================================================================ */
router.post('/upload', (req, res, next) => {
  imageUpload.single('file')(req, res, err => {
    if (err) {
      return res.status(400).json({ error: 'UPLOAD_ERROR', message: err.message || '图片上传失败' });
    }
    next();
  });
}, async (req, res, next) => {
  try {
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'FILE_REQUIRED', message: '请选择要上传的图片文件' });
    const ext = getExt(file.originalname);
    if (!IMAGE_UPLOAD_EXTS.has(ext) || !verifyFileMagic(file.buffer, ext)) {
      return res.status(400).json({ error: 'INVALID_IMAGE', message: '仅支持真实 jpg / png / webp / gif 图片' });
    }
    const saved = await saveUploadedImage(file.buffer, ext);
    res.json({ ok: true, ...saved });
  } catch (err) {
    next(err);
  }
});

/* ============================================================================
   3. Research Papers CMS (PRD §4.2)
   ============================================================================ */
router.get('/papers', async (req, res, next) => {
  try {
    const db = getDb();
    const status = (req.query.status || '').trim();
    const q = (req.query.q || '').trim().toLowerCase();

    const qb = db('research_papers')
      .whereNull('deleted_at')
      .orderBy([
        { column: 'publish_month', order: 'desc' },
        { column: 'updated_at', order: 'desc' },
        { column: 'id', order: 'desc' }
      ]);

    if (status && status !== 'all') qb.andWhere('status', status);

    let items = (await qb).map(serializePaper);
    const homeFeaturedCount = items.filter(p => p.status === 'published' && p.is_home_featured).length;

    if (q) {
      items = items.filter(p => `${p.id} ${p.title} ${p.authors} ${p.venue}`.toLowerCase().includes(q));
    }

    res.json({ items, total: items.length, homeFeaturedCount });
  } catch (err) {
    next(err);
  }
});

router.get('/papers/:id', async (req, res, next) => {
  try {
    const row = await getDb()('research_papers').where({ id: req.params.id }).whereNull('deleted_at').first();
    if (!row) return res.status(404).json({ error: 'NOT_FOUND', message: '论文不存在' });
    res.json({ data: serializePaper(row) });
  } catch (err) {
    next(err);
  }
});

router.post('/papers', async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body || {};
    const title = String(b.title || '').trim();
    const authors = String(b.authors || '').trim();
    const abstract = String(b.abstract || '').trim();
    const publish_month = String(b.publish_month || '').trim();
    if (!title || !authors || !abstract || !/^\d{4}-\d{2}$/.test(publish_month)) {
      return res.status(400).json({ error: 'VALIDATION_ERROR', message: '请填写完整的标题、作者、摘要和 YYYY-MM 发表年月' });
    }
    const id = String(b.id || '').trim() || slugId('P');
    const row = {
      id,
      publish_month,
      venue: String(b.venue || '').trim(),
      topic: String(b.topic || 'foundation').trim(),
      authors,
      title,
      abstract,
      content_html_zh: sanitizeRichHtml(b.content_html_zh),
      content_html_en: sanitizeRichHtml(b.content_html_en),
      paper_url: String(b.paper_url || '').trim(),
      code_url: String(b.code_url || '').trim(),
      demo_url: String(b.demo_url || '').trim(),
      cover_image: String(b.cover_image || '').trim(),
      figures_json: JSON.stringify(Array.isArray(b.figures) ? b.figures : []),
      bibtex: String(b.bibtex || '').trim(),
      is_home_featured: Boolean(b.is_home_featured),
      sort_order: Number(b.sort_order || 0),
      status: b.status === 'draft' ? 'draft' : 'published',
      deleted_at: null
    };
    await db('research_papers').insert(row);
    const created = await db('research_papers').where({ id }).first();
    if (created?.status === 'published') notifyPaperIndex(id);
    res.status(201).json({ data: serializePaper(created) });
  } catch (err) {
    next(err);
  }
});

router.put('/papers/:id', async (req, res, next) => {
  try {
    const db = getDb();
    const existing = await db('research_papers').where({ id: req.params.id }).whereNull('deleted_at').first();
    if (!existing) return res.status(404).json({ error: 'NOT_FOUND', message: '论文不存在' });
    const b = req.body || {};
    const patch = {
      ...(b.publish_month !== undefined ? { publish_month: String(b.publish_month).trim() } : {}),
      ...(b.venue !== undefined ? { venue: String(b.venue).trim() } : {}),
      ...(b.topic !== undefined ? { topic: String(b.topic).trim() } : {}),
      ...(b.authors !== undefined ? { authors: String(b.authors).trim() } : {}),
      ...(b.title !== undefined ? { title: String(b.title).trim() } : {}),
      ...(b.abstract !== undefined ? { abstract: String(b.abstract).trim() } : {}),
      ...(b.content_html_zh !== undefined ? { content_html_zh: sanitizeRichHtml(b.content_html_zh) } : {}),
      ...(b.content_html_en !== undefined ? { content_html_en: sanitizeRichHtml(b.content_html_en) } : {}),
      ...(b.paper_url !== undefined ? { paper_url: String(b.paper_url).trim() } : {}),
      ...(b.code_url !== undefined ? { code_url: String(b.code_url).trim() } : {}),
      ...(b.demo_url !== undefined ? { demo_url: String(b.demo_url).trim() } : {}),
      ...(b.cover_image !== undefined ? { cover_image: String(b.cover_image).trim() } : {}),
      ...(b.figures !== undefined ? { figures_json: JSON.stringify(Array.isArray(b.figures) ? b.figures : []) } : {}),
      ...(b.bibtex !== undefined ? { bibtex: String(b.bibtex).trim() } : {}),
      ...(b.is_home_featured !== undefined ? { is_home_featured: Boolean(b.is_home_featured) } : {}),
      ...(b.sort_order !== undefined ? { sort_order: Number(b.sort_order || 0) } : {}),
      ...(b.status !== undefined ? { status: b.status === 'draft' ? 'draft' : 'published' } : {}),
      updated_at: db.fn.now()
    };
    await db('research_papers').where({ id: req.params.id }).update(patch);
    const updated = await db('research_papers').where({ id: req.params.id }).first();
    if (updated?.status === 'published' || existing.status === 'published') notifyPaperIndex(req.params.id);
    res.json({ data: serializePaper(updated) });
  } catch (err) {
    next(err);
  }
});

router.patch('/papers/:id/status', async (req, res, next) => {
  try {
    const db = getDb();
    const existing = await db('research_papers').where({ id: req.params.id }).whereNull('deleted_at').first();
    if (!existing) return res.status(404).json({ error: 'NOT_FOUND', message: '论文不存在' });
    const b = req.body || {};
    const patch = { updated_at: db.fn.now() };
    if (b.status !== undefined) patch.status = b.status === 'draft' ? 'draft' : 'published';
    if (b.is_home_featured !== undefined) patch.is_home_featured = Boolean(b.is_home_featured);
    await db('research_papers').where({ id: req.params.id }).update(patch);
    const updated = await db('research_papers').where({ id: req.params.id }).first();
    if (updated?.status === 'published' || existing.status === 'published') notifyPaperIndex(req.params.id);
    res.json({ data: serializePaper(updated) });
  } catch (err) {
    next(err);
  }
});

router.delete('/papers/:id', async (req, res, next) => {
  try {
    const db = getDb();
    const affected = await db('research_papers')
      .where({ id: req.params.id })
      .whereNull('deleted_at')
      .update({ deleted_at: db.fn.now(), updated_at: db.fn.now() });
    if (!affected) return res.status(404).json({ error: 'NOT_FOUND', message: '论文不存在' });
    notifyPaperIndex(req.params.id);
    res.json({ ok: true, softDeleted: true });
  } catch (err) {
    next(err);
  }
});

/* ============================================================================
   4. News CMS (PRD §4.3)
   ============================================================================ */
router.get('/news', async (req, res, next) => {
  try {
    const db = getDb();
    const status = (req.query.status || '').trim();
    const category = (req.query.category || '').trim();
    const q = (req.query.q || '').trim().toLowerCase();

    const qb = db('news')
      .whereNull('deleted_at')
      .orderByRaw('is_pinned DESC, COALESCE(pin_order, 999999) ASC, publish_date DESC, updated_at DESC, id DESC');

    if (status && status !== 'all') qb.andWhere('status', status);
    if (category && category !== 'all') qb.andWhere('category', category);

    let items = (await qb).map(serializeNews);
    const homeFeaturedCount = items.filter(n => n.status === 'published' && n.is_home_featured).length;

    if (q) {
      items = items.filter(n => `${n.id} ${n.title_zh} ${n.title_en} ${n.author}`.toLowerCase().includes(q));
    }

    res.json({ items, total: items.length, homeFeaturedCount });
  } catch (err) {
    next(err);
  }
});

router.get('/news/:id', async (req, res, next) => {
  try {
    const row = await getDb()('news').where({ id: req.params.id }).whereNull('deleted_at').first();
    if (!row) return res.status(404).json({ error: 'NOT_FOUND', message: '新闻不存在' });
    res.json({ data: serializeNews(row) });
  } catch (err) {
    next(err);
  }
});

router.post('/news', async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body || {};
    const title_zh = String(b.title_zh || '').trim();
    const publish_date = String(b.publish_date || new Date().toISOString().slice(0, 10)).trim();
    if (!title_zh) {
      return res.status(400).json({ error: 'VALIDATION_ERROR', message: '请填写新闻中文标题' });
    }
    const id = String(b.id || '').trim() || slugId('N');
    const is_pinned = Boolean(b.is_pinned);
    const pin_order = is_pinned && b.pin_order != null && b.pin_order !== '' ? Number(b.pin_order) : null;
    const row = {
      id,
      cover_url: String(b.cover_url || '').trim(),
      category: ['model_product', 'company', 'tech'].includes(b.category) ? b.category : 'company',
      category_label: String(b.category_label || '').trim(),
      publish_date,
      author: String(b.author || '西湖心辰').trim(),
      is_pinned,
      pin_order,
      is_home_featured: Boolean(b.is_home_featured),
      title_zh,
      title_en: String(b.title_en || '').trim(),
      summary_zh: String(b.summary_zh || '').trim(),
      summary_en: String(b.summary_en || '').trim(),
      content_html_zh: sanitizeRichHtml(b.content_html_zh),
      content_html_en: sanitizeRichHtml(b.content_html_en),
      status: b.status === 'draft' ? 'draft' : 'published',
      deleted_at: null
    };
    await db('news').insert(row);
    const created = await db('news').where({ id }).first();
    const ser = serializeNews(created);
    if (ser?.status === 'published') notifyNewsIndex(id, ser.has_en);
    res.status(201).json({ data: ser });
  } catch (err) {
    next(err);
  }
});

router.put('/news/:id', async (req, res, next) => {
  try {
    const db = getDb();
    const existing = await db('news').where({ id: req.params.id }).whereNull('deleted_at').first();
    if (!existing) return res.status(404).json({ error: 'NOT_FOUND', message: '新闻不存在' });
    const b = req.body || {};
    const patch = {
      ...(b.cover_url !== undefined ? { cover_url: String(b.cover_url).trim() } : {}),
      ...(b.category !== undefined ? { category: b.category } : {}),
      ...(b.category_label !== undefined ? { category_label: String(b.category_label).trim() } : {}),
      ...(b.publish_date !== undefined ? { publish_date: String(b.publish_date).trim() } : {}),
      ...(b.author !== undefined ? { author: String(b.author).trim() } : {}),
      ...(b.is_pinned !== undefined ? { is_pinned: Boolean(b.is_pinned) } : {}),
      ...(b.pin_order !== undefined ? { pin_order: b.pin_order === '' || b.pin_order === null ? null : Number(b.pin_order) } : {}),
      ...(b.is_home_featured !== undefined ? { is_home_featured: Boolean(b.is_home_featured) } : {}),
      ...(b.title_zh !== undefined ? { title_zh: String(b.title_zh).trim() } : {}),
      ...(b.title_en !== undefined ? { title_en: String(b.title_en).trim() } : {}),
      ...(b.summary_zh !== undefined ? { summary_zh: String(b.summary_zh).trim() } : {}),
      ...(b.summary_en !== undefined ? { summary_en: String(b.summary_en).trim() } : {}),
      ...(b.content_html_zh !== undefined ? { content_html_zh: sanitizeRichHtml(b.content_html_zh) } : {}),
      ...(b.content_html_en !== undefined ? { content_html_en: sanitizeRichHtml(b.content_html_en) } : {}),
      ...(b.status !== undefined ? { status: b.status === 'draft' ? 'draft' : 'published' } : {}),
      updated_at: db.fn.now()
    };
    await db('news').where({ id: req.params.id }).update(patch);
    const updated = await db('news').where({ id: req.params.id }).first();
    const ser = serializeNews(updated);
    if (ser?.status === 'published' || existing.status === 'published') notifyNewsIndex(req.params.id, ser?.has_en);
    res.json({ data: ser });
  } catch (err) {
    next(err);
  }
});

router.patch('/news/:id/status', async (req, res, next) => {
  try {
    const db = getDb();
    const existing = await db('news').where({ id: req.params.id }).whereNull('deleted_at').first();
    if (!existing) return res.status(404).json({ error: 'NOT_FOUND', message: '新闻不存在' });
    const b = req.body || {};
    const patch = { updated_at: db.fn.now() };
    if (b.status !== undefined) patch.status = b.status === 'draft' ? 'draft' : 'published';
    if (b.is_pinned !== undefined) patch.is_pinned = Boolean(b.is_pinned);
    if (b.pin_order !== undefined) patch.pin_order = b.pin_order === '' || b.pin_order === null ? null : Number(b.pin_order);
    if (b.is_home_featured !== undefined) patch.is_home_featured = Boolean(b.is_home_featured);
    await db('news').where({ id: req.params.id }).update(patch);
    const updated = await db('news').where({ id: req.params.id }).first();
    const ser = serializeNews(updated);
    if (ser?.status === 'published' || existing.status === 'published') notifyNewsIndex(req.params.id, ser?.has_en);
    res.json({ data: ser });
  } catch (err) {
    next(err);
  }
});

router.delete('/news/:id', async (req, res, next) => {
  try {
    const db = getDb();
    const affected = await db('news')
      .where({ id: req.params.id })
      .whereNull('deleted_at')
      .update({ deleted_at: db.fn.now(), updated_at: db.fn.now() });
    if (!affected) return res.status(404).json({ error: 'NOT_FOUND', message: '新闻不存在' });
    notifyNewsIndex(req.params.id, true);
    res.json({ ok: true, softDeleted: true });
  } catch (err) {
    next(err);
  }
});

/* ============================================================================
   5. Careers CMS & Global HR Email Settings (PRD §4.4)
   ============================================================================ */
router.get('/careers', async (req, res, next) => {
  try {
    const db = getDb();
    const status = (req.query.status || '').trim();
    const category = (req.query.category || '').trim();
    const q = (req.query.q || '').trim().toLowerCase();

    const qb = db('career_jobs')
      .whereNull('deleted_at')
      .orderBy([
        { column: 'sort_order', order: 'asc' },
        { column: 'created_at', order: 'desc' },
        { column: 'id', order: 'desc' }
      ]);

    if (status && status !== 'all') qb.andWhere('status', status);
    if (category && category !== 'all') qb.andWhere('category', category);

    let items = (await qb).map(serializeJobAdmin);
    if (q) {
      items = items.filter(j => `${j.id} ${j.job_code} ${j.title} ${j.department}`.toLowerCase().includes(q));
    }

    res.json({ items, total: items.length });
  } catch (err) {
    next(err);
  }
});

router.get('/careers/:id', async (req, res, next) => {
  try {
    const row = await getDb()('career_jobs').where({ id: req.params.id }).whereNull('deleted_at').first();
    if (!row) return res.status(404).json({ error: 'NOT_FOUND', message: '职位不存在' });
    res.json({ data: serializeJobAdmin(row) });
  } catch (err) {
    next(err);
  }
});

router.post('/careers', async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body || {};
    const title = String(b.title || '').trim();
    const duties = normalizeStringArray(b.responsibilities ?? b.duties);
    const reqs = normalizeStringArray(b.requirements ?? b.reqs);
    if (!title || !duties.length || !reqs.length) {
      return res.status(400).json({ error: 'VALIDATION_ERROR', message: '请填写职位名称、岗位职责与任职要求' });
    }
    const emailCheck = parseAndValidateEmails(b.receive_email);
    if (!emailCheck.valid) {
      return res.status(400).json({
        error: 'INVALID_RECEIVE_EMAIL',
        message: `接收简历邮箱格式错误：${emailCheck.invalid.join(', ')}`
      });
    }
    const id = String(b.id || '').trim() || slugId('job');
    const row = {
      id,
      job_code: String(b.job_code || '').trim(),
      title,
      category: String(b.category || '工程研发').trim(),
      department: String(b.department || '').trim(),
      city: String(b.city || b.location || '杭州市').trim(),
      receive_email: emailCheck.normalized,
      salary_range: String(b.salary_range || '').trim(),
      tags_json: JSON.stringify(normalizeStringArray(b.tags)),
      summary: String(b.summary || '').trim(),
      responsibilities_json: JSON.stringify(duties),
      requirements_json: JSON.stringify(reqs),
      bonus_json: JSON.stringify(normalizeStringArray(b.bonus)),
      note: String(b.note || '').trim(),
      sort_order: Number(b.sort_order || 0),
      status: b.status === 'draft' ? 'draft' : 'published',
      deleted_at: null
    };
    await db('career_jobs').insert(row);
    const created = await db('career_jobs').where({ id }).first();
    if (created?.status === 'published') notifyJobIndex(id);
    res.status(201).json({ data: serializeJobAdmin(created) });
  } catch (err) {
    next(err);
  }
});

router.put('/careers/:id', async (req, res, next) => {
  try {
    const db = getDb();
    const existing = await db('career_jobs').where({ id: req.params.id }).whereNull('deleted_at').first();
    if (!existing) return res.status(404).json({ error: 'NOT_FOUND', message: '职位不存在' });
    const b = req.body || {};

    let normalizedEmail;
    if (b.receive_email !== undefined) {
      const check = parseAndValidateEmails(b.receive_email);
      if (!check.valid) {
        return res.status(400).json({
          error: 'INVALID_RECEIVE_EMAIL',
          message: `接收简历邮箱格式错误：${check.invalid.join(', ')}`
        });
      }
      normalizedEmail = check.normalized;
    }

    const patch = {
      ...(b.job_code !== undefined ? { job_code: String(b.job_code).trim() } : {}),
      ...(b.title !== undefined ? { title: String(b.title).trim() } : {}),
      ...(b.category !== undefined ? { category: String(b.category).trim() } : {}),
      ...(b.department !== undefined ? { department: String(b.department).trim() } : {}),
      ...(b.city !== undefined || b.location !== undefined ? { city: String(b.city ?? b.location).trim() } : {}),
      ...(normalizedEmail !== undefined ? { receive_email: normalizedEmail } : {}),
      ...(b.salary_range !== undefined ? { salary_range: String(b.salary_range).trim() } : {}),
      ...(b.tags !== undefined ? { tags_json: JSON.stringify(normalizeStringArray(b.tags)) } : {}),
      ...(b.summary !== undefined ? { summary: String(b.summary).trim() } : {}),
      ...(b.responsibilities !== undefined || b.duties !== undefined
        ? { responsibilities_json: JSON.stringify(normalizeStringArray(b.responsibilities ?? b.duties)) }
        : {}),
      ...(b.requirements !== undefined || b.reqs !== undefined
        ? { requirements_json: JSON.stringify(normalizeStringArray(b.requirements ?? b.reqs)) }
        : {}),
      ...(b.bonus !== undefined ? { bonus_json: JSON.stringify(normalizeStringArray(b.bonus)) } : {}),
      ...(b.note !== undefined ? { note: String(b.note).trim() } : {}),
      ...(b.sort_order !== undefined ? { sort_order: Number(b.sort_order || 0) } : {}),
      ...(b.status !== undefined ? { status: b.status === 'draft' ? 'draft' : 'published' } : {}),
      updated_at: db.fn.now()
    };
    await db('career_jobs').where({ id: req.params.id }).update(patch);
    const updated = await db('career_jobs').where({ id: req.params.id }).first();
    if (updated?.status === 'published' || existing.status === 'published') notifyJobIndex(req.params.id);
    res.json({ data: serializeJobAdmin(updated) });
  } catch (err) {
    next(err);
  }
});

router.patch('/careers/:id/status', async (req, res, next) => {
  try {
    const db = getDb();
    const existing = await db('career_jobs').where({ id: req.params.id }).whereNull('deleted_at').first();
    if (!existing) return res.status(404).json({ error: 'NOT_FOUND', message: '职位不存在' });
    const status = req.body?.status === 'draft' ? 'draft' : 'published';
    await db('career_jobs').where({ id: req.params.id }).update({ status, updated_at: db.fn.now() });
    const updated = await db('career_jobs').where({ id: req.params.id }).first();
    if (updated?.status === 'published' || existing.status === 'published') notifyJobIndex(req.params.id);
    res.json({ data: serializeJobAdmin(updated) });
  } catch (err) {
    next(err);
  }
});

router.delete('/careers/:id', async (req, res, next) => {
  try {
    const db = getDb();
    const affected = await db('career_jobs')
      .where({ id: req.params.id })
      .whereNull('deleted_at')
      .update({ deleted_at: db.fn.now(), updated_at: db.fn.now() });
    if (!affected) return res.status(404).json({ error: 'NOT_FOUND', message: '职位不存在' });
    notifyJobIndex(req.params.id);
    res.json({ ok: true, softDeleted: true });
  } catch (err) {
    next(err);
  }
});

/* ============================================================================
   6. Global Site Settings (PRD §4.4: default_hr_email)
   ============================================================================ */
router.get('/settings', async (_req, res, next) => {
  try {
    const rows = await getDb()('site_settings').select('key', 'value', 'updated_at');
    const settings = {};
    for (const r of rows) settings[r.key] = r.value;
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    const db = getDb();
    const hrRaw = req.body?.default_hr_email;
    if (hrRaw !== undefined) {
      const check = parseAndValidateEmails(hrRaw);
      if (!check.valid || check.list.length === 0) {
        return res.status(400).json({ error: 'INVALID_EMAIL', message: '请输入有效的默认接收简历邮箱' });
      }
      const exists = await db('site_settings').where({ key: 'default_hr_email' }).first();
      if (exists) {
        await db('site_settings')
          .where({ key: 'default_hr_email' })
          .update({ value: check.normalized, updated_at: db.fn.now() });
      } else {
        await db('site_settings').insert({ key: 'default_hr_email', value: check.normalized });
      }
    }
    const rows = await db('site_settings').select('key', 'value');
    const settings = {};
    for (const r of rows) settings[r.key] = r.value;
    res.json({ ok: true, settings });
  } catch (err) {
    next(err);
  }
});

/* ============================================================================
   7. API Open Platform Applications & Quota Review (Phase 1 PRD §4.2 & §4.3)
   ============================================================================ */
router.get('/api-users', async (req, res, next) => {
  try {
    const db = getDb();
    const statusFilter = String(req.query.status || 'all').trim();
    const q = String(req.query.q || '').trim().toLowerCase();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize, 10) || 20));

    const allUsers = await db('api_users').orderBy([
      { column: 'applied_at', order: 'desc' },
      { column: 'id', order: 'desc' }
    ]);

    const counts = {
      total: allUsers.length,
      applying: 0,
      pass: 0,
      owe: 0,
      ban: 0,
      none: 0
    };
    for (const u of allUsers) {
      if (counts[u.status] !== undefined) counts[u.status] += 1;
    }

    const activeKeys = await db('api_keys').where({ status: 'active' });
    const keyByUser = new Map();
    for (const k of activeKeys) keyByUser.set(k.user_id, k);

    let filtered = allUsers;
    if (statusFilter && statusFilter !== 'all') {
      filtered = filtered.filter(u => u.status === statusFilter);
    }
    if (q) {
      filtered = filtered.filter(u =>
        `${u.name} ${u.phone || ''} ${u.email || ''} ${u.enterprise || ''} ${u.reason || ''}`
          .toLowerCase()
          .includes(q)
      );
    }

    const total = filtered.length;
    const slice = filtered.slice((page - 1) * pageSize, page * pageSize).map(u => {
      const k = keyByUser.get(u.id);
      const quota = Number(u.token_quota) || 0;
      const used = Number(u.token_used) || 0;
      return {
        id: u.id,
        phone: u.phone || '',
        email: u.email || '',
        name: u.name || '',
        enterprise: u.enterprise || '',
        reason: u.reason || '',
        tier: u.tier || 'free_trial',
        status: u.status,
        token_quota: quota,
        token_used: used,
        token_remaining: Math.max(0, quota - used),
        rpm_limit: Number(u.rpm_limit) || config.apiPlatform.defaultRpmLimit,
        tpm_limit: Number(u.tpm_limit) || config.apiPlatform.defaultTpmLimit,
        masked_key: k ? k.key_prefix : '',
        key_last_used_at: k ? k.last_used_at : null,
        applied_at: u.applied_at,
        approved_at: u.approved_at,
        approved_by: u.approved_by || '',
        admin_note: u.admin_note || '',
        created_at: u.created_at
      };
    });

    res.json({
      items: slice,
      total,
      page,
      pageSize,
      counts,
      defaults: {
        initTokenQuota: config.apiPlatform.initTokenQuota,
        defaultRpmLimit: config.apiPlatform.defaultRpmLimit,
        defaultTpmLimit: config.apiPlatform.defaultTpmLimit
      }
    });
  } catch (err) {
    next(err);
  }
});

router.post('/api-users/:id/review', async (req, res, next) => {
  try {
    const db = getDb();
    const userId = parseInt(req.params.id, 10);
    if (!userId) return res.status(400).json({ error: 'INVALID_ID', message: '无效的用户 ID' });

    const user = await db('api_users').where({ id: userId }).first();
    if (!user) return res.status(404).json({ error: 'NOT_FOUND', message: '开发者账号不存在' });

    const action = String(req.body?.action || '').trim();
    const adminNote = req.body?.adminNote !== undefined
      ? String(req.body.adminNote || '').trim().slice(0, 500)
      : user.admin_note;

    if (action === 'approve') {
      const requestedInit = req.body?.tokenQuota !== undefined
        ? Math.max(1, Math.floor(Number(req.body.tokenQuota) || 0))
        : config.apiPlatform.initTokenQuota;
      // Never allow approve to shrink an existing non-zero quota
      const tokenQuota = Math.max(Number(user.token_quota) || 0, requestedInit);
      const rpmLimit = req.body?.rpmLimit !== undefined
        ? Math.max(1, Math.floor(Number(req.body.rpmLimit)))
        : (Number(user.rpm_limit) || config.apiPlatform.defaultRpmLimit);
      const tpmLimit = req.body?.tpmLimit !== undefined
        ? Math.max(0, Math.floor(Number(req.body.tpmLimit)))
        : (Number(user.tpm_limit) || config.apiPlatform.defaultTpmLimit);

      const used = Number(user.token_used) || 0;
      const nextStatus = tokenQuota > used ? 'pass' : 'owe';

      let keyResult;
      await db.transaction(async trx => {
        await trx('api_users').where({ id: userId }).update({
          status: nextStatus,
          token_quota: tokenQuota,
          rpm_limit: rpmLimit,
          tpm_limit: tpmLimit,
          approved_at: user.approved_at || trx.fn.now(),
          approved_by: req.adminUser.username,
          admin_note: adminNote,
          updated_at: trx.fn.now()
        });
        keyResult = await issueOrResetApiKey(userId, { trx, onlyIfMissing: true });
      });

      const updated = await db('api_users').where({ id: userId }).first();
      const notification = await notifyUserApproved(updated);

      return res.json({
        ok: true,
        action: 'approve',
        maskedKey: keyResult.maskedKey,
        notification,
        data: updated
      });
    }

    if (action === 'recharge') {
      const addTokens = Math.floor(Number(req.body?.addTokens) || 0);
      if (!Number.isFinite(addTokens) || addTokens <= 0) {
        return res.status(400).json({
          error: 'INVALID_RECHARGE_AMOUNT',
          message: '充值 Token 数量必须为大于 0 的正整数（配额仅支持追加充值，不可扣减）'
        });
      }
      const currentQuota = Number(user.token_quota) || 0;
      const newQuota = currentQuota + addTokens;
      const used = Number(user.token_used) || 0;
      const nextStatus = user.status === 'ban'
        ? 'ban'
        : ((user.status === 'pass' || user.status === 'owe') && newQuota > used ? 'pass' : user.status);

      await db('api_users').where({ id: userId }).update({
        token_quota: newQuota,
        status: nextStatus,
        admin_note: adminNote,
        updated_at: db.fn.now()
      });
      const updated = await db('api_users').where({ id: userId }).first();
      return res.json({ ok: true, action: 'recharge', addedTokens: addTokens, data: updated });
    }

    if (action === 'ban') {
      await db('api_users').where({ id: userId }).update({
        status: 'ban',
        admin_note: adminNote,
        updated_at: db.fn.now()
      });
      const updated = await db('api_users').where({ id: userId }).first();
      return res.json({ ok: true, action: 'ban', data: updated });
    }

    if (action === 'unban' || action === 'update_limits') {
      if (req.body?.tokenQuota !== undefined && Number(req.body.tokenQuota) < (Number(user.token_quota) || 0)) {
        return res.status(400).json({
          error: 'QUOTA_DECREASE_FORBIDDEN',
          message: '配额不支持扣减，如需增加额度请使用充值功能'
        });
      }
      const currentQuota = Number(user.token_quota) || 0;
      const rpmLimit = req.body?.rpmLimit !== undefined
        ? Math.max(1, Math.floor(Number(req.body.rpmLimit)))
        : (Number(user.rpm_limit) || config.apiPlatform.defaultRpmLimit);
      const tpmLimit = req.body?.tpmLimit !== undefined
        ? Math.max(0, Math.floor(Number(req.body.tpmLimit)))
        : (Number(user.tpm_limit) || config.apiPlatform.defaultTpmLimit);
      const tier = req.body?.tier ? String(req.body.tier).trim() : user.tier;
      const used = Number(user.token_used) || 0;
      const nextStatus = action === 'unban'
        ? (currentQuota > used ? 'pass' : 'owe')
        : user.status;

      await db('api_users').where({ id: userId }).update({
        status: nextStatus,
        tier,
        rpm_limit: rpmLimit,
        tpm_limit: tpmLimit,
        admin_note: adminNote,
        updated_at: db.fn.now()
      });
      const updated = await db('api_users').where({ id: userId }).first();
      return res.json({ ok: true, action, data: updated });
    }

    return res.status(400).json({ error: 'INVALID_ACTION', message: '不支持的审核操作' });
  } catch (err) {
    next(err);
  }
});

export default router;
