import crypto from 'node:crypto';
import { config } from '../config.js';
import { getDb } from '../db/knex.js';
import { isValidEmail } from '../utils/sanitize.js';
import { sendApiVerificationEmail, sendApiApprovalEmail } from './mailer.js';

const CHINA_PHONE_RE = /^1[3-9]\d{9}$/;

// In-memory OTP store (account -> { code, expiresAt, sentAt, attempts })
const otpStore = new Map();
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

// Dry-run SMS history for local inspection & E2E assertions
const smsDryRunHistory = [];

// Sliding 60s RPM/TPM window per userId: Map<number, Array<{ ts: number, tokens: number }>>
const rateWindows = new Map();
const RATE_WINDOW_MS = 60 * 1000;

export function getSmsDryRunHistory() {
  return smsDryRunHistory;
}

export function resetRateWindowsForTest() {
  rateWindows.clear();
}

export function normalizeAccount(raw) {
  const s = String(raw || '').trim();
  const phoneCandidate = s.replace(/^\+?86[\s-]*/, '').replace(/[\s-]/g, '');
  if (CHINA_PHONE_RE.test(phoneCandidate)) {
    return { type: 'phone', value: phoneCandidate };
  }
  const emailCandidate = s.toLowerCase();
  if (isValidEmail(emailCandidate)) {
    return { type: 'email', value: emailCandidate };
  }
  return null;
}

export function isValidChinaPhone(raw) {
  const cleaned = String(raw || '').trim().replace(/^\+?86[\s-]*/, '').replace(/[\s-]/g, '');
  return CHINA_PHONE_RE.test(cleaned) ? cleaned : '';
}

function percentEncodeAliyun(str) {
  return encodeURIComponent(str)
    .replace(/\+/g, '%20')
    .replace(/\*/g, '%2A')
    .replace(/%7E/g, '~');
}

async function sendAliyunSms({ phone, templateCode, templateParam, tag = 'sms' }) {
  if (config.apiPlatform.smsDryRun || !config.apiPlatform.aliyunSmsAccessKeyId || !config.apiPlatform.aliyunSmsAccessKeySecret) {
    const record = {
      dryRun: true,
      tag,
      phone,
      templateCode,
      templateParam,
      timestamp: new Date().toISOString()
    };
    smsDryRunHistory.push(record);
    if (smsDryRunHistory.length > 50) smsDryRunHistory.shift();
    console.log('[sms:dry-run]', JSON.stringify(record));
    return { dryRun: true };
  }

  const params = {
    AccessKeyId: config.apiPlatform.aliyunSmsAccessKeyId,
    Action: 'SendSms',
    Format: 'JSON',
    PhoneNumbers: phone,
    RegionId: 'cn-hangzhou',
    SignName: config.apiPlatform.aliyunSmsSignName,
    SignatureMethod: 'HMAC-SHA1',
    SignatureNonce: crypto.randomUUID(),
    SignatureVersion: '1.0',
    TemplateCode: templateCode,
    TemplateParam: JSON.stringify(templateParam),
    Timestamp: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    Version: '2017-05-25'
  };

  const canonical = Object.keys(params)
    .sort()
    .map(k => `${percentEncodeAliyun(k)}=${percentEncodeAliyun(params[k])}`)
    .join('&');
  const stringToSign = `GET&${percentEncodeAliyun('/')}&${percentEncodeAliyun(canonical)}`;
  const signature = crypto
    .createHmac('sha1', `${config.apiPlatform.aliyunSmsAccessKeySecret}&`)
    .update(stringToSign, 'utf8')
    .digest('base64');

  const url = `https://dysmsapi.aliyuncs.com/?Signature=${percentEncodeAliyun(signature)}&${canonical}`;
  const resp = await fetch(url, { method: 'GET' });
  const data = await resp.json();
  if (data.Code !== 'OK') {
    throw new Error(`Aliyun SMS failed (${data.Code}): ${data.Message || 'Unknown error'}`);
  }
  return { dryRun: false, bizId: data.BizId };
}

function cleanupOtpStore() {
  const now = Date.now();
  for (const [k, v] of otpStore.entries()) {
    if (v.expiresAt <= now) otpStore.delete(k);
  }
}

export async function issueLoginOtp(rawAccount, { skipCooldown = false } = {}) {
  cleanupOtpStore();
  const parsed = normalizeAccount(rawAccount);
  if (!parsed) {
    const err = new Error('请输入有效的中国大陆手机号或电子邮箱');
    err.code = 'INVALID_ACCOUNT';
    err.status = 400;
    throw err;
  }

  const key = `${parsed.type}:${parsed.value}`;
  const now = Date.now();
  const existing = otpStore.get(key);
  if (!skipCooldown && existing && now - existing.sentAt < OTP_COOLDOWN_MS) {
    const waitSec = Math.ceil((OTP_COOLDOWN_MS - (now - existing.sentAt)) / 1000);
    const err = new Error(`验证码发送过于频繁，请 ${waitSec} 秒后再试`);
    err.code = 'OTP_COOLDOWN';
    err.status = 429;
    throw err;
  }

  const code = config.isProd ? String(crypto.randomInt(100000, 1000000)) : '111111';
  otpStore.set(key, {
    code,
    sentAt: now,
    expiresAt: now + OTP_TTL_MS,
    attempts: 0
  });

  let delivery;
  if (parsed.type === 'phone') {
    delivery = await sendAliyunSms({
      phone: parsed.value,
      templateCode: config.apiPlatform.aliyunSmsVerifyTemplateCode,
      templateParam: { code },
      tag: 'login_otp'
    });
  } else {
    delivery = await sendApiVerificationEmail({ to: parsed.value, code });
  }

  return {
    accountType: parsed.type,
    account: parsed.value,
    expiresInSec: Math.floor(OTP_TTL_MS / 1000),
    dryRun: Boolean(delivery?.dryRun),
    ...(config.isProd ? {} : { _devCode: code })
  };
}

export function verifyAndConsumeOtp(rawAccount, inputCode) {
  cleanupOtpStore();
  const parsed = normalizeAccount(rawAccount);
  if (!parsed) return { ok: false, error: 'INVALID_ACCOUNT', message: '账号格式不正确' };
  const code = String(inputCode || '').trim();
  if (!/^\d{6}$/.test(code)) {
    return { ok: false, error: 'INVALID_OTP', message: '请输入 6 位数字验证码' };
  }

  const key = `${parsed.type}:${parsed.value}`;
  const entry = otpStore.get(key);
  if (!entry || entry.expiresAt <= Date.now()) {
    otpStore.delete(key);
    return { ok: false, error: 'OTP_EXPIRED', message: '验证码不存在或已过期，请重新获取' };
  }

  if (entry.code !== code) {
    entry.attempts += 1;
    if (entry.attempts >= OTP_MAX_ATTEMPTS) {
      otpStore.delete(key);
      return { ok: false, error: 'OTP_TOO_MANY_ATTEMPTS', message: '验证码错误次数过多，请重新获取' };
    }
    return { ok: false, error: 'INVALID_OTP', message: '验证码不正确' };
  }

  otpStore.delete(key);
  return { ok: true, parsed };
}

/* ============================================================================
   API Key Encryption, Hashing & Provisioning
   ============================================================================ */
function deriveCipherKey() {
  return crypto
    .createHash('sha256')
    .update(`${config.auth.jwtSecret}:xc-api-key-v1`, 'utf8')
    .digest();
}

export function hashApiKey(rawKey) {
  return crypto.createHash('sha256').update(String(rawKey || ''), 'utf8').digest('hex');
}

export function maskApiKey(rawKey) {
  const s = String(rawKey || '');
  if (s.length < 16) return 'sk-xc-••••••';
  return `${s.slice(0, 10)}••••••${s.slice(-4)}`;
}

function encryptApiKey(rawKey) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveCipherKey(), iv);
  const enc = Buffer.concat([cipher.update(rawKey, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}.${tag.toString('hex')}.${enc.toString('hex')}`;
}

export function decryptApiKey(cipherText) {
  if (!cipherText) return '';
  const parts = String(cipherText).split('.');
  if (parts.length !== 3) return '';
  const [ivHex, tagHex, dataHex] = parts;
  const decipher = crypto.createDecipheriv('aes-256-gcm', deriveCipherKey(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const dec = Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]);
  return dec.toString('utf8');
}

export function generateRawApiKey() {
  return `sk-xc-${crypto.randomBytes(20).toString('hex')}`;
}

export async function issueOrResetApiKey(userId, { trx = null, onlyIfMissing = false } = {}) {
  const db = trx || getDb();
  const existing = await db('api_keys')
    .where({ user_id: userId, status: 'active' })
    .orderBy('id', 'desc')
    .first();

  if (onlyIfMissing && existing) {
    return {
      keyId: existing.id,
      maskedKey: existing.key_prefix,
      apiKey: decryptApiKey(existing.key_cipher),
      created: false
    };
  }

  if (existing) {
    await db('api_keys')
      .where({ user_id: userId, status: 'active' })
      .update({ status: 'revoked', revoked_at: db.fn.now() });
  }

  const rawKey = generateRawApiKey();
  const maskedKey = maskApiKey(rawKey);
  const keyHash = hashApiKey(rawKey);
  const keyCipher = encryptApiKey(rawKey);

  const [inserted] = await db('api_keys').insert({
    user_id: userId,
    key_prefix: maskedKey,
    key_hash: keyHash,
    key_cipher: keyCipher,
    status: 'active',
    created_at: db.fn.now()
  });

  const keyId = typeof inserted === 'object' && inserted !== null ? inserted.id : inserted;
  return {
    keyId,
    maskedKey,
    apiKey: rawKey,
    created: true
  };
}

export async function notifyUserApproved(user) {
  const consoleUrl = `${config.seo.siteOrigin}/api-console.html`;
  const results = {};

  if (user.phone) {
    try {
      if (config.apiPlatform.aliyunSmsApproveTemplateCode || config.apiPlatform.smsDryRun) {
        results.sms = await sendAliyunSms({
          phone: user.phone,
          templateCode: config.apiPlatform.aliyunSmsApproveTemplateCode || 'SMS_APPROVE_PLACEHOLDER',
          templateParam: {
            quota: String(user.token_quota),
            rpm: String(user.rpm_limit)
          },
          tag: 'api_approved'
        });
      }
    } catch (err) {
      console.error('[apiPlatform] Approval SMS failed:', err.message);
      results.smsError = err.message;
    }
  }

  if (user.email) {
    try {
      results.email = await sendApiApprovalEmail({
        to: user.email,
        name: user.name,
        tokenQuota: user.token_quota,
        rpmLimit: user.rpm_limit,
        consoleUrl
      });
    } catch (err) {
      console.error('[apiPlatform] Approval Email failed:', err.message);
      results.emailError = err.message;
    }
  }

  return results;
}

/* ============================================================================
   Gateway Fixed Quota & Sliding-Window RPM / TPM Enforcement (PRD §3)
   ============================================================================ */
function checkAndRecordRateWindow(userId, rpmLimit, tpmLimit, estimatedTokens = 0) {
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;
  let list = rateWindows.get(userId) || [];
  list = list.filter(e => e.ts > cutoff);

  const effRpm = Math.max(1, Number(rpmLimit) || config.apiPlatform.defaultRpmLimit);
  const effTpm = Math.max(0, Number(tpmLimit) || 0);

  if (list.length >= effRpm) {
    const oldest = list[0].ts;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000));
    rateWindows.set(userId, list);
    return {
      allowed: false,
      limitType: 'rpm',
      retryAfterSec,
      message: `Rate limit exceeded (${effRpm} RPM). Retry after ${retryAfterSec}s.`
    };
  }

  const usedWindowTokens = list.reduce((sum, e) => sum + (e.tokens || 0), 0);
  const est = Math.max(0, Number(estimatedTokens) || 0);
  if (effTpm > 0 && usedWindowTokens > 0 && usedWindowTokens + est > effTpm) {
    const oldest = list[0].ts;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000));
    rateWindows.set(userId, list);
    return {
      allowed: false,
      limitType: 'tpm',
      retryAfterSec,
      message: `Token rate limit exceeded (${effTpm} TPM). Retry after ${retryAfterSec}s.`
    };
  }

  const entry = { ts: now, tokens: 0 };
  list.push(entry);
  rateWindows.set(userId, list);

  return {
    allowed: true,
    rpmLimit: effRpm,
    rpmRemaining: Math.max(0, effRpm - list.length),
    tpmLimit: effTpm,
    tpmRemaining: effTpm > 0 ? Math.max(0, effTpm - usedWindowTokens) : null
  };
}

function recordWindowTokens(userId, tokens) {
  const add = Math.max(0, Number(tokens) || 0);
  if (!add) return;
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;
  const list = (rateWindows.get(userId) || []).filter(e => e.ts > cutoff);
  if (list.length > 0) {
    list[list.length - 1].tokens += add;
  } else {
    list.push({ ts: now, tokens: add });
  }
  rateWindows.set(userId, list);
}

export async function authorizeGatewayKey({ apiKey, estimatedTokens = 0 }) {
  const raw = String(apiKey || '').trim();
  if (!raw.startsWith('sk-xc-')) {
    return {
      status: 401,
      body: {
        ok: false,
        error: {
          code: 'invalid_api_key',
          type: 'authentication_error',
          message: 'Invalid API key.'
        }
      }
    };
  }

  const db = getDb();
  const keyHash = hashApiKey(raw);
  const keyRow = await db('api_keys').where({ key_hash: keyHash, status: 'active' }).first();
  if (!keyRow) {
    return {
      status: 401,
      body: {
        ok: false,
        error: {
          code: 'invalid_api_key',
          type: 'authentication_error',
          message: 'Invalid or revoked API key.'
        }
      }
    };
  }

  const user = await db('api_users').where({ id: keyRow.user_id }).first();
  if (!user) {
    return {
      status: 401,
      body: {
        ok: false,
        error: {
          code: 'invalid_api_key',
          type: 'authentication_error',
          message: 'API key owner does not exist.'
        }
      }
    };
  }

  if (user.status === 'ban') {
    return {
      status: 403,
      body: {
        ok: false,
        error: {
          code: 'account_disabled',
          type: 'permission_error',
          message: 'Account has been disabled.'
        }
      }
    };
  }

  const quota = Number(user.token_quota) || 0;
  const used = Number(user.token_used) || 0;
  if (user.status === 'owe' || user.status !== 'pass' || used >= quota) {
    return {
      status: 402,
      body: {
        ok: false,
        error: {
          code: 'insufficient_quota',
          type: 'insufficient_quota',
          message: '您的免费试用额度已用完，如需扩容或商务合作请联系 Seele@xinchenai.com'
        }
      }
    };
  }

  const rate = checkAndRecordRateWindow(user.id, user.rpm_limit, user.tpm_limit, estimatedTokens);
  if (!rate.allowed) {
    return {
      status: 429,
      retryAfterSec: rate.retryAfterSec,
      body: {
        ok: false,
        error: {
          code: 'rate_limit_exceeded',
          type: 'rate_limit_error',
          limitType: rate.limitType,
          retryAfterSec: rate.retryAfterSec,
          message: rate.message
        }
      }
    };
  }

  await db('api_keys').where({ id: keyRow.id }).update({ last_used_at: db.fn.now() });

  return {
    status: 200,
    body: {
      ok: true,
      userId: user.id,
      keyId: keyRow.id,
      tier: user.tier,
      tokenQuota: quota,
      tokenUsed: used,
      tokenRemaining: Math.max(0, quota - used),
      rpmLimit: rate.rpmLimit,
      rpmRemaining: rate.rpmRemaining,
      tpmLimit: rate.tpmLimit,
      tpmRemaining: rate.tpmRemaining
    }
  };
}

export async function consumeGatewayUsage({
  apiKey,
  requestId = '',
  model = 'westlake',
  promptTokens = 0,
  completionTokens = 0,
  totalTokens = null
}) {
  const raw = String(apiKey || '').trim();
  const db = getDb();
  const keyHash = hashApiKey(raw);
  const keyRow = await db('api_keys').where({ key_hash: keyHash }).orderBy('id', 'desc').first();
  if (!keyRow) {
    return {
      status: 401,
      body: {
        ok: false,
        error: { code: 'invalid_api_key', message: 'Unknown API key.' }
      }
    };
  }

  const pTok = Math.max(0, Math.floor(Number(promptTokens) || 0));
  const cTok = Math.max(0, Math.floor(Number(completionTokens) || 0));
  const tot = totalTokens !== null && totalTokens !== undefined
    ? Math.max(0, Math.floor(Number(totalTokens) || 0))
    : pTok + cTok;
  const reqId = String(requestId || '').trim() || null;

  return db.transaction(async trx => {
    if (reqId) {
      const dup = await trx('api_usage_logs').where({ request_id: reqId }).first();
      if (dup) {
        const u = await trx('api_users').where({ id: keyRow.user_id }).first();
        const quota = Number(u?.token_quota) || 0;
        const used = Number(u?.token_used) || 0;
        return {
          status: 200,
          body: {
            ok: true,
            idempotentReplay: true,
            userId: u.id,
            status: u.status,
            tokenQuota: quota,
            tokenUsed: used,
            tokenRemaining: Math.max(0, quota - used)
          }
        };
      }
    }

    const user = await trx('api_users').where({ id: keyRow.user_id }).first();
    if (!user) {
      return { status: 404, body: { ok: false, error: { code: 'USER_NOT_FOUND' } } };
    }

    await trx('api_usage_logs').insert({
      user_id: user.id,
      key_id: keyRow.id,
      request_id: reqId,
      model: String(model || config.apiPlatform.defaultModel).slice(0, 120),
      prompt_tokens: pTok,
      completion_tokens: cTok,
      total_tokens: tot,
      created_at: trx.fn.now()
    });

    const quota = Number(user.token_quota) || 0;
    const newUsed = (Number(user.token_used) || 0) + tot;
    const nextStatus = user.status === 'ban'
      ? 'ban'
      : (quota > 0 && newUsed >= quota ? 'owe' : user.status);

    await trx('api_users')
      .where({ id: user.id })
      .update({
        token_used: newUsed,
        status: nextStatus,
        updated_at: trx.fn.now()
      });

    await trx('api_keys').where({ id: keyRow.id }).update({ last_used_at: trx.fn.now() });

    recordWindowTokens(user.id, tot);

    return {
      status: 200,
      body: {
        ok: true,
        idempotentReplay: false,
        userId: user.id,
        status: nextStatus,
        tokenQuota: quota,
        tokenUsed: newUsed,
        tokenRemaining: Math.max(0, quota - newUsed)
      }
    };
  });
}

export function serializeApiUserForConsole(user, activeKeyRow) {
  const quota = Number(user.token_quota) || 0;
  const used = Number(user.token_used) || 0;
  return {
    id: user.id,
    phone: user.phone || '',
    email: user.email || '',
    name: user.name || '',
    enterprise: user.enterprise || '',
    reason: user.reason || '',
    tier: user.tier || 'free_trial',
    status: user.status || 'none',
    policyAccepted: Boolean(user.policy_accepted_at),
    tokenQuota: quota,
    tokenUsed: used,
    tokenRemaining: Math.max(0, quota - used),
    rpmLimit: Number(user.rpm_limit) || config.apiPlatform.defaultRpmLimit,
    tpmLimit: Number(user.tpm_limit) || config.apiPlatform.defaultTpmLimit,
    appliedAt: user.applied_at || null,
    approvedAt: user.approved_at || null,
    apiKey: activeKeyRow
      ? {
          id: activeKeyRow.id,
          maskedKey: activeKeyRow.key_prefix,
          createdAt: activeKeyRow.created_at,
          lastUsedAt: activeKeyRow.last_used_at || null
        }
      : null,
    gateway: {
      baseUrl: config.apiPlatform.gatewayBaseUrl,
      defaultModel: config.apiPlatform.defaultModel
    }
  };
}
