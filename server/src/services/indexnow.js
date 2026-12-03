import { config } from '../config.js';

const dryRunHistory = [];

export function getIndexNowKey() {
  return String(process.env.INDEXNOW_KEY || config.seo.indexNowKey || '').trim();
}

export function isIndexNowDryRun() {
  if (process.env.INDEXNOW_DRY_RUN !== undefined) {
    return ['1', 'true', 'yes', 'on'].includes(String(process.env.INDEXNOW_DRY_RUN).trim().toLowerCase());
  }
  return config.seo.indexNowDryRun;
}

export function getIndexNowDryRunHistory() {
  return dryRunHistory.slice();
}

export function clearIndexNowDryRunHistory() {
  dryRunHistory.length = 0;
}

/**
 * Notify Bing / ChatGPT Search / Yandex via IndexNow protocol.
 * Safe, non-blocking, and automatically no-ops when INDEXNOW_KEY is unset.
 */
export async function notifyIndexNow(urls = []) {
  const key = getIndexNowKey();
  if (!key) return { ok: false, skipped: 'NO_KEY' };

  const origin = (process.env.SITE_ORIGIN || config.seo.siteOrigin || 'https://xinchenai.com').replace(/\/+$/, '');
  const host = new URL(origin).host;
  const keyLocation = `${origin}/${key}.txt`;

  const urlList = Array.from(new Set(
    (Array.isArray(urls) ? urls : [urls])
      .map(u => String(u || '').trim())
      .filter(Boolean)
      .map(u => (/^https?:\/\//i.test(u) ? u : `${origin}/${u.replace(/^\/+/, '')}`))
  ));

  if (!urlList.length) return { ok: false, skipped: 'NO_URLS' };

  const payload = { host, key, keyLocation, urlList };

  if (isIndexNowDryRun()) {
    const entry = { dryRun: true, timestamp: new Date().toISOString(), payload };
    dryRunHistory.push(entry);
    return { ok: true, dryRun: true, count: urlList.length };
  }

  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) {
      console.warn(`[indexnow] HTTP ${res.status} for ${urlList.length} URL(s)`);
    }
    return { ok: res.ok, status: res.status, count: urlList.length };
  } catch (err) {
    console.warn('[indexnow] Submit failed:', err?.message || err);
    return { ok: false, error: err?.message || 'FETCH_ERROR' };
  }
}

export function fireIndexNow(urls) {
  void notifyIndexNow(urls);
}
