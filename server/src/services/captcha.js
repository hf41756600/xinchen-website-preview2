import crypto from 'node:crypto';
import svgCaptcha from 'svg-captcha';

const TTL_MS = 5 * 60 * 1000;
const MAX_STORE = 10000;
const store = new Map();

function sweepExpired() {
  const now = Date.now();
  for (const [k, v] of store.entries()) {
    if (v.expiresAt <= now) store.delete(k);
  }
  while (store.size > MAX_STORE) {
    const oldest = store.keys().next().value;
    store.delete(oldest);
  }
}

export function createCaptcha() {
  sweepExpired();
  const cap = svgCaptcha.create({
    size: 4,
    ignoreChars: '0oO1iIlL',
    noise: 2,
    color: false,
    background: '#f8fafc',
    width: 112,
    height: 42,
    fontSize: 34
  });
  const id = crypto.randomUUID();
  store.set(id, {
    code: cap.text.toUpperCase(),
    expiresAt: Date.now() + TTL_MS
  });
  return {
    captchaId: id,
    svg: cap.data,
    expiresInSec: Math.floor(TTL_MS / 1000),
    // Exposed strictly for automated unit/e2e test harness when NODE_ENV=test
    ...(process.env.NODE_ENV === 'test' ? { _testCode: cap.text.toUpperCase() } : {})
  };
}

export function verifyAndConsumeCaptcha(captchaId, inputCode) {
  if (!captchaId || !inputCode) return false;
  const entry = store.get(String(captchaId));
  if (!entry) return false;
  // Single-use: consume immediately to block brute-force / replay
  store.delete(String(captchaId));
  if (entry.expiresAt <= Date.now()) return false;
  return entry.code === String(inputCode).trim().toUpperCase();
}
