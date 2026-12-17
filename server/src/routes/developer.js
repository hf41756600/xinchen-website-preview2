import express from 'express';
import rateLimit from 'express-rate-limit';
import { getDb } from '../db/knex.js';
import {
  signDevToken,
  setDevAuthCookie,
  clearDevAuthCookie,
  requireDevAuth
} from '../middleware/auth.js';
import { verifyAndConsumeCaptcha } from '../services/captcha.js';
import { isValidEmail } from '../utils/sanitize.js';
import {
  issueLoginOtp,
  verifyAndConsumeOtp,
  isValidChinaPhone,
  decryptApiKey,
  issueOrResetApiKey,
  serializeApiUserForConsole
} from '../services/apiPlatform.js';

const router = express.Router();

const otpSendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.DEV_OTP_RATE_LIMIT_MAX || 20),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'OTP_RATE_LIMITED', message: '请求过于频繁，请稍后再试' }
});

const devAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'TOO_MANY_ATTEMPTS', message: '登录尝试过于频繁，请稍后再试' }
});

/* ============================================================================
   1. Developer OTP Send & Login (Phone or Email + Captcha + Policy Consent)
   ============================================================================ */
router.post('/auth/send-code', otpSendLimiter, async (req, res, next) => {
  try {
    const account = String(req.body?.account || '').trim();
    const captchaId = String(req.body?.captchaId || '').trim();
    const captcha = String(req.body?.captcha || '').trim();

    if (!account) {
      return res.status(400).json({ error: 'ACCOUNT_REQUIRED', message: '请输入手机号或邮箱' });
    }
    if (!verifyAndConsumeCaptcha(captchaId, captcha)) {
      return res.status(400).json({ error: 'INVALID_CAPTCHA', message: '图形验证码错误或已过期，请刷新重试' });
    }

    const result = await issueLoginOtp(account);
    res.json({ ok: true, ...result });
  } catch (err) {
    if (err.status && err.code) {
      return res.status(err.status).json({ error: err.code, message: err.message });
    }
    next(err);
  }
});

router.post('/auth/login', devAuthLimiter, async (req, res, next) => {
  try {
    const account = String(req.body?.account || '').trim();
    const code = String(req.body?.code || '').trim();
    const policyAgreed = req.body?.policyAgreed === true || req.body?.policyAgreed === 'true';

    if (!policyAgreed) {
      return res.status(400).json({
        error: 'POLICY_REQUIRED',
        message: '请先阅读并勾选同意《服务条款》与《隐私政策》'
      });
    }

    const verified = verifyAndConsumeOtp(account, code);
    if (!verified.ok) {
      return res.status(400).json({ error: verified.error, message: verified.message });
    }

    const db = getDb();
    const { type, value } = verified.parsed;
    const lookupCol = type === 'phone' ? 'phone' : 'email';
    let user = await db('api_users').where({ [lookupCol]: value }).first();

    if (!user) {
      const [inserted] = await db('api_users').insert({
        [lookupCol]: value,
        status: 'none',
        tier: 'free_trial',
        policy_accepted_at: db.fn.now(),
        created_at: db.fn.now(),
        updated_at: db.fn.now()
      });
      const newId = typeof inserted === 'object' && inserted !== null ? inserted.id : inserted;
      user = await db('api_users').where({ id: newId }).first();
    } else if (!user.policy_accepted_at) {
      await db('api_users')
        .where({ id: user.id })
        .update({ policy_accepted_at: db.fn.now(), updated_at: db.fn.now() });
      user = await db('api_users').where({ id: user.id }).first();
    }

    const token = signDevToken(user);
    setDevAuthCookie(res, token);

    const activeKey = await db('api_keys')
      .where({ user_id: user.id, status: 'active' })
      .orderBy('id', 'desc')
      .first();

    res.json({
      ok: true,
      token,
      user: serializeApiUserForConsole(user, activeKey)
    });
  } catch (err) {
    next(err);
  }
});

router.post('/auth/logout', (_req, res) => {
  clearDevAuthCookie(res);
  res.json({ ok: true });
});

/* ============================================================================
   2. Authenticated Developer Console Endpoints
   ============================================================================ */
router.use(requireDevAuth);

router.get('/console', async (req, res, next) => {
  try {
    const db = getDb();
    const user = await db('api_users').where({ id: req.devUser.id }).first();
    if (!user) {
      clearDevAuthCookie(res);
      return res.status(401).json({ error: 'DEV_USER_NOT_FOUND', message: '账号不存在，请重新登录' });
    }
    const activeKey = await db('api_keys')
      .where({ user_id: user.id, status: 'active' })
      .orderBy('id', 'desc')
      .first();

    res.json({
      ok: true,
      user: serializeApiUserForConsole(user, activeKey)
    });
  } catch (err) {
    next(err);
  }
});

router.post('/apply', async (req, res, next) => {
  try {
    const db = getDb();
    const user = await db('api_users').where({ id: req.devUser.id }).first();
    if (!user) {
      return res.status(401).json({ error: 'DEV_USER_NOT_FOUND', message: '账号不存在，请重新登录' });
    }
    if (user.status === 'ban') {
      return res.status(403).json({ error: 'ACCOUNT_DISABLED', message: '当前账号已被停用' });
    }
    if (user.status === 'pass' || user.status === 'owe') {
      return res.status(400).json({ error: 'ALREADY_APPROVED', message: '您的 API 权限已开通，无需重复申请' });
    }

    const name = String(req.body?.name || '').trim().slice(0, 120);
    const enterprise = String(req.body?.enterprise || '').trim().slice(0, 255);
    const reason = String(req.body?.reason || '').trim().slice(0, 2000);
    const contactEmail = String(req.body?.email || '').trim().toLowerCase();
    const contactPhone = String(req.body?.phone || '').trim();

    if (!name) {
      return res.status(400).json({ error: 'NAME_REQUIRED', message: '请填写联系人姓名' });
    }
    if (!reason || reason.length < 4) {
      return res.status(400).json({ error: 'REASON_REQUIRED', message: '请简要说明应用场景与预计调用需求' });
    }

    const updates = {
      name,
      enterprise,
      reason,
      status: 'applying',
      applied_at: user.applied_at || db.fn.now(),
      updated_at: db.fn.now()
    };

    if (!user.email && contactEmail) {
      if (!isValidEmail(contactEmail)) {
        return res.status(400).json({ error: 'INVALID_EMAIL', message: '联系邮箱格式不正确' });
      }
      const conflict = await db('api_users').where({ email: contactEmail }).whereNot({ id: user.id }).first();
      if (!conflict) updates.email = contactEmail;
    }

    if (!user.phone && contactPhone) {
      const normalizedPhone = isValidChinaPhone(contactPhone);
      if (!normalizedPhone) {
        return res.status(400).json({ error: 'INVALID_PHONE', message: '手机号格式不正确' });
      }
      const conflict = await db('api_users').where({ phone: normalizedPhone }).whereNot({ id: user.id }).first();
      if (!conflict) updates.phone = normalizedPhone;
    }

    await db('api_users').where({ id: user.id }).update(updates);
    const updated = await db('api_users').where({ id: user.id }).first();
    const activeKey = await db('api_keys')
      .where({ user_id: user.id, status: 'active' })
      .orderBy('id', 'desc')
      .first();

    res.json({
      ok: true,
      user: serializeApiUserForConsole(updated, activeKey)
    });
  } catch (err) {
    next(err);
  }
});

router.get('/key/reveal', async (req, res, next) => {
  try {
    const db = getDb();
    const user = await db('api_users').where({ id: req.devUser.id }).first();
    if (!user || user.status === 'ban') {
      return res.status(403).json({ error: 'ACCOUNT_DISABLED', message: '当前账号不可查看密钥' });
    }
    const activeKey = await db('api_keys')
      .where({ user_id: user.id, status: 'active' })
      .orderBy('id', 'desc')
      .first();

    if (!activeKey) {
      return res.status(404).json({ error: 'KEY_NOT_FOUND', message: '当前暂无有效 API 密钥' });
    }

    const apiKey = decryptApiKey(activeKey.key_cipher);
    if (!apiKey) {
      return res.status(500).json({ error: 'KEY_DECRYPT_FAILED', message: '密钥读取异常，请点击重置生成新密钥' });
    }
    res.json({ ok: true, apiKey, maskedKey: activeKey.key_prefix });
  } catch (err) {
    next(err);
  }
});

router.post('/key/reset', async (req, res, next) => {
  try {
    const db = getDb();
    const user = await db('api_users').where({ id: req.devUser.id }).first();
    if (!user) {
      return res.status(401).json({ error: 'DEV_USER_NOT_FOUND', message: '账号不存在' });
    }
    if (user.status !== 'pass' && user.status !== 'owe') {
      return res.status(403).json({ error: 'NOT_APPROVED', message: '审核通过后方可生成或重置 API 密钥' });
    }

    const issued = await db.transaction(trx => issueOrResetApiKey(user.id, { trx, onlyIfMissing: false }));
    res.json({
      ok: true,
      apiKey: issued.apiKey,
      maskedKey: issued.maskedKey
    });
  } catch (err) {
    next(err);
  }
});

export default router;
