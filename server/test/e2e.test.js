import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

// Isolated temp SQLite DB for deterministic E2E testing
const tmpDb = path.join(os.tmpdir(), `xinchen-e2e-${Date.now()}.db`);
process.env.NODE_ENV = 'test';
process.env.DB_CLIENT = 'sqlite3';
process.env.SQLITE_FILENAME = tmpDb;
process.env.SMTP_DRY_RUN = 'true';
process.env.INDEXNOW_KEY = 'xinchenTestIndexNowKey123456';
process.env.INDEXNOW_DRY_RUN = 'true';
process.env.APPLY_RATE_LIMIT_MAX = '20';
process.env.ADMIN_INIT_USERNAME = 'admin';
process.env.ADMIN_INIT_PASSWORD = 'TestPassword123!';

const { runSeed } = await import('../src/db/seed.js');
const { createApp } = await import('../src/app.js');
const { closeDb } = await import('../src/db/knex.js');
const { getDryRunHistory } = await import('../src/services/mailer.js');
const { getIndexNowDryRunHistory } = await import('../src/services/indexnow.js');

await runSeed();
const app = createApp();
const server = await new Promise(resolve => {
  const s = app.listen(0, '127.0.0.1', () => resolve(s));
});
const { port } = server.address();
const BASE = `http://127.0.0.1:${port}`;

let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
  console.log(`  ✓ ${name}`);
}

try {
  console.log('Running Westlake Xinchen Backend E2E Tests...');

  await test('Health & readiness probes return 200', async () => {
    const h = await fetch(`${BASE}/healthz`).then(r => r.json());
    const rdy = await fetch(`${BASE}/readyz`).then(r => r.json());
    assert.equal(h.ok, true);
    assert.equal(rdy.ok, true);
  });

  await test('PRD §1.1/§3.7: /docs and /api redirect 302 to /; /server blocked 404', async () => {
    const d = await fetch(`${BASE}/docs`, { redirect: 'manual' });
    const a = await fetch(`${BASE}/api`, { redirect: 'manual' });
    const s = await fetch(`${BASE}/server/package.json`);
    assert.equal(d.status, 302);
    assert.equal(d.headers.get('location'), '/');
    assert.equal(a.status, 302);
    assert.equal(a.headers.get('location'), '/');
    assert.equal(s.status, 404);
  });

  await test('Public papers API returns 30 papers & 3 home featured', async () => {
    const all = await fetch(`${BASE}/api/papers?all=1`).then(r => r.json());
    assert.equal(all.total, 30);
    assert.equal(all.items.length, 30);
    const feat = await fetch(`${BASE}/api/papers?featured=1`).then(r => r.json());
    assert.equal(feat.items.length, 3);
    const p002 = await fetch(`${BASE}/api/papers/P002`).then(r => r.json());
    assert.equal(p002.data.id, 'P002');
    assert.equal(p002.data.has_blog, true);
    assert.ok(p002.data.content_html_zh.length > 500);
    assert.ok(p002.prev && p002.next);
  });

  await test('Public news API enforces EN strict filter (title_en + content_html_en)', async () => {
    const zh = await fetch(`${BASE}/api/news?all=1&lang=zh`).then(r => r.json());
    const en = await fetch(`${BASE}/api/news?all=1&lang=en`).then(r => r.json());
    assert.equal(zh.total, 28);
    assert.equal(en.total, 8);
    assert.ok(en.items.every(n => n.has_en && n.title_en && n.content_html_en));
    assert.equal(zh.items[0].id, 'A005'); // pinned #1
  });

  await test('Public careers API returns 22 roles, supports fuzzy JD search, hides receive_email', async () => {
    const all = await fetch(`${BASE}/api/careers?all=1`).then(r => r.json());
    assert.equal(all.total, 22);
    assert.ok(all.items.every(j => j.receive_email === undefined));
    const search = await fetch(`${BASE}/api/careers?q=Megatron`).then(r => r.json());
    assert.equal(search.total, 3); // AI Infra + Foundation Model + LLM Algorithm Engineer mention Megatron
  });

  await test('Admin endpoints reject unauthenticated access with 401', async () => {
    const res = await fetch(`${BASE}/api/admin/papers`);
    assert.equal(res.status, 401);
  });

  let adminCookie = '';
  let adminToken = '';
  await test('Admin login issues HttpOnly cookie + JWT token and /auth/me works', async () => {
    const res = await fetch(`${BASE}/api/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'TestPassword123!' })
    });
    assert.equal(res.status, 200);
    const setCookie = res.headers.get('set-cookie') || '';
    assert.ok(setCookie.includes('xc_admin_token='));
    assert.ok(setCookie.includes('HttpOnly'));
    adminCookie = setCookie.split(';')[0];
    const body = await res.json();
    adminToken = body.token;
    assert.equal(body.user.username, 'admin');

    const me = await fetch(`${BASE}/api/admin/auth/me`, {
      headers: { Cookie: adminCookie }
    }).then(r => r.json());
    assert.equal(me.user.username, 'admin');
  });

  await test('Admin news CRUD sanitizes XSS HTML and soft-deletes cleanly', async () => {
    const createRes = await fetch(`${BASE}/api/admin/news`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        title_zh: '测试 XSS 与实时生效新闻',
        category: 'tech',
        publish_date: '2026-12-02',
        content_html_zh: '<p>安全正文</p><script>alert(1)</script><img src="https://xinchenai.com/a.png" onerror="alert(2)">',
        status: 'published'
      })
    });
    assert.equal(createRes.status, 201);
    const { data } = await createRes.json();
    assert.ok(!data.content_html_zh.includes('<script>'));
    assert.ok(!data.content_html_zh.includes('onerror'));
    assert.ok(data.content_html_zh.includes('安全正文'));

    // Visible on public API immediately
    const pub = await fetch(`${BASE}/api/news/${data.id}`);
    assert.equal(pub.status, 200);

    // Soft delete hides from public API
    const del = await fetch(`${BASE}/api/admin/news/${data.id}`, {
      method: 'DELETE',
      headers: { Cookie: adminCookie }
    });
    assert.equal(del.status, 200);
    const pubAfter = await fetch(`${BASE}/api/news/${data.id}`);
    assert.equal(pubAfter.status, 404);
  });

  await test('Admin career receive_email validation & routing works (CN/EN commas)', async () => {
    const bad = await fetch(`${BASE}/api/admin/careers/ai-director`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ receive_email: 'not-an-email' })
    });
    assert.equal(bad.status, 400);

    const ok = await fetch(`${BASE}/api/admin/careers/ai-director`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ receive_email: 'hrbp1@xinchenai.com，hrbp2@xinchenai.com' })
    });
    assert.equal(ok.status, 200);
    const updated = await ok.json();
    assert.equal(updated.data.receive_email, 'hrbp1@xinchenai.com, hrbp2@xinchenai.com');
  });

  await test('Career apply rejects disguised executable disguised as .pdf (magic-byte check)', async () => {
    const cap = await fetch(`${BASE}/api/captcha`).then(r => r.json());
    const fd = new FormData();
    fd.append('jobId', 'ai-director');
    fd.append('name', '测试候选人');
    fd.append('dialCode', '+86');
    fd.append('phone', '13800138000');
    fd.append('school', '西湖大学');
    fd.append('major', '计算机科学');
    fd.append('email', 'candidate@example.com');
    fd.append('captchaId', cap.captchaId);
    fd.append('captcha', cap._testCode);
    fd.append('privacyAgreed', 'true');
    // Fake PDF containing shell script
    fd.append('resume', new Blob(['#!/bin/sh\necho pwned'], { type: 'application/pdf' }), 'evil.pdf');

    const res = await fetch(`${BASE}/api/careers/apply`, { method: 'POST', body: fd });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.error, 'INVALID_RESUME_TYPE');
  });

  await test('Career apply succeeds with valid PDF magic bytes + routes to job HRBP email + single-use captcha', async () => {
    const cap = await fetch(`${BASE}/api/captcha`).then(r => r.json());
    const validPdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n');
    const fd = new FormData();
    fd.append('jobId', 'ai-director');
    fd.append('name', '张三');
    fd.append('dialCode', '+86');
    fd.append('phone', '13912345678');
    fd.append('school', '浙江大学');
    fd.append('major', '数字媒体技术');
    fd.append('email', 'zhangsan@example.com');
    fd.append('captchaId', cap.captchaId);
    fd.append('captcha', cap._testCode);
    fd.append('privacyAgreed', 'true');
    fd.append('resume', new Blob([validPdf], { type: 'application/pdf' }), 'resume.pdf');

    const res = await fetch(`${BASE}/api/careers/apply`, { method: 'POST', body: fd });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);

    const history = getDryRunHistory();
    const last = history[history.length - 1];
    assert.equal(last.to, 'hrbp1@xinchenai.com, hrbp2@xinchenai.com');
    assert.equal(last.subject, '【官网投递】AI 导演（出海短剧） - 张三 - 浙江大学');

    // Reusing the same captcha must fail (single-use anti-replay)
    const replay = await fetch(`${BASE}/api/careers/apply`, { method: 'POST', body: fd });
    assert.equal(replay.status, 400);
    const replayBody = await replay.json();
    assert.equal(replayBody.error, 'INVALID_CAPTCHA');
  });

  await test('Admin image upload verifies magic bytes and returns local /uploads URL', async () => {
    // 1x1 valid PNG
    const png1x1 = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      'base64'
    );
    const fd = new FormData();
    fd.append('file', new Blob([png1x1], { type: 'image/png' }), 'pixel.png');
    const res = await fetch(`${BASE}/api/admin/upload`, {
      method: 'POST',
      headers: { Cookie: adminCookie },
      body: fd
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.url.startsWith('/uploads/'));
    // Verify uploaded file is actually served
    const imgRes = await fetch(`${BASE}${body.url}`);
    assert.equal(imgRes.status, 200);
    // Clean up test upload file
    const savedPath = path.resolve(process.cwd(), 'uploads', body.key);
    if (fs.existsSync(savedPath)) fs.unlinkSync(savedPath);
  });

  await test('GEO /llms.txt, /llms-full.txt, /robots.txt, and dynamic /sitemap.xml work end-to-end', async () => {
    const llmsRes = await fetch(`${BASE}/llms.txt`);
    assert.equal(llmsRes.status, 200);
    assert.ok((llmsRes.headers.get('content-type') || '').includes('text/markdown'));
    const llmsTxt = await llmsRes.text();
    assert.ok(llmsTxt.includes('# Westlake Xinchen (西湖心辰)'));
    assert.ok(llmsTxt.includes('LLaDA 2.2'));
    assert.ok(llmsTxt.includes('dInfer'));
    assert.ok(llmsTxt.includes('Westlake'));
    assert.ok(llmsTxt.includes('Duo'));
    assert.ok(llmsTxt.includes('Zhenzhong Lan'));
    assert.ok(llmsTxt.includes('Research & Algorithms'));

    const fullRes = await fetch(`${BASE}/llms-full.txt`);
    assert.equal(fullRes.status, 200);
    const fullTxt = await fullRes.text();
    assert.ok(fullTxt.includes('## 3. Complete Research Catalog (30 Published Papers)'));
    assert.ok(fullTxt.includes('[P002]'));
    assert.ok(fullTxt.includes('[P094]'));

    const robotsRes = await fetch(`${BASE}/robots.txt`);
    assert.equal(robotsRes.status, 200);
    const robotsTxt = await robotsRes.text();
    assert.ok(robotsTxt.includes('User-agent: GPTBot'));
    assert.ok(robotsTxt.includes('User-agent: PerplexityBot'));
    assert.ok(robotsTxt.includes('Disallow: /api/admin/'));
    assert.ok(robotsTxt.includes('Disallow: /models-llada.html'));
    assert.ok(!llmsTxt.includes('models-llada.html'));
    assert.ok(!llmsTxt.includes('Wang Yu'));
    assert.ok(!llmsTxt.includes('hr@xinchenai.com'));

    const smRes = await fetch(`${BASE}/sitemap.xml`);
    assert.equal(smRes.status, 200);
    assert.ok((smRes.headers.get('content-type') || '').includes('application/xml'));
    const smXml = await smRes.text();
    assert.ok(smXml.includes('https://xinchenai.com/?lang=en'));
    assert.ok(!smXml.includes('models-llada.html'));
    assert.ok(smXml.includes('https://xinchenai.com/research-detail.html?id=P002'));
    assert.ok(smXml.includes('https://xinchenai.com/news-detail.html?id=A005&amp;lang=en'));
    assert.ok(smXml.includes('https://xinchenai.com/career-detail.html?id=ai-director'));
  });

  await test('Server-side SEO/GEO injection serves English heads, detail JSON-LD, noscript, and 301 canonicals', async () => {
    const enHome = await fetch(`${BASE}/?lang=en`).then(r => r.text());
    assert.ok(enHome.includes('<html lang="en">'));
    assert.ok(enHome.includes('data-zh-title="西湖心辰 - 让信息，在心灵之海中涌现"'));
    assert.ok(enHome.includes('Westlake Xinchen - Where Intelligence Emerges in Parallel'));
    assert.ok(enHome.includes('<link rel="canonical" href="https://xinchenai.com/?lang=en">'));
    assert.ok(enHome.includes('<noscript data-ssr-seo="1">'));

    const paperHtml = await fetch(`${BASE}/research-detail.html?id=P002`).then(r => r.text());
    assert.ok(paperHtml.includes('<title>Duo: A Reciprocal World Model for Full-Duplex Interaction - 西湖心辰</title>'));
    assert.ok(paperHtml.includes('<link rel="canonical" href="https://xinchenai.com/research-detail.html?id=P002">'));
    assert.ok(paperHtml.includes('data-ssr-ld="1"'));
    assert.ok(paperHtml.includes('"@type":"ScholarlyArticle"'));
    assert.ok(paperHtml.includes('https://arxiv.org/abs/2611.15131'));

    const newsEnHtml = await fetch(`${BASE}/news-detail.html?id=A005&lang=en`).then(r => r.text());
    assert.ok(newsEnHtml.includes('<html lang="en">'));
    assert.ok(newsEnHtml.includes('Westlake Xinchen and Ant Research Jointly Release Reciprocal World Model Duo'));
    assert.ok(newsEnHtml.includes('<link rel="canonical" href="https://xinchenai.com/news-detail.html?id=A005&amp;lang=en">'));
    assert.ok(newsEnHtml.includes('"@type":"NewsArticle"'));

    const jobHtml = await fetch(`${BASE}/career-detail.html?id=ai-director`).then(r => r.text());
    assert.ok(jobHtml.includes('AI 导演（出海短剧）'));
    assert.ok(jobHtml.includes('"@type":"JobPosting"'));
    assert.ok(jobHtml.includes('<link rel="canonical" href="https://xinchenai.com/career-detail.html?id=ai-director">'));

    const jobEnHtml = await fetch(`${BASE}/career-detail.html?id=ai-director&lang=en`).then(r => r.text());
    assert.ok(jobEnHtml.includes('<html lang="en">'));
    assert.ok(jobEnHtml.includes('AI Director (Global Short-Form Drama)'));
    assert.ok(jobEnHtml.includes('"addressLocality":"Hangzhou"'));

    const lladaRes = await fetch(`${BASE}/models-llada.html`);
    assert.equal(lladaRes.headers.get('x-robots-tag'), 'noindex, follow');

    const r301 = await fetch(`${BASE}/models/llada?lang=en`, { redirect: 'manual' });
    assert.equal(r301.status, 301);
    assert.equal(r301.headers.get('location'), '/models-llada.html?lang=en');

    const flowRes = await fetch(`${BASE}/index-flow.html`, { redirect: 'manual' });
    assert.equal(flowRes.status, 301);
    assert.equal(flowRes.headers.get('location'), '/');
    assert.equal(flowRes.headers.get('x-robots-tag'), 'noindex, nofollow');
  });

  await test('RSS feed, IndexNow verification & auto-push, benchmarks/FAQ, icons, compression & 404 work', async () => {
    // 1. RSS feed (/rss.xml & /feed.xml)
    const rssRes = await fetch(`${BASE}/rss.xml`);
    assert.equal(rssRes.status, 200);
    assert.ok((rssRes.headers.get('content-type') || '').includes('application/rss+xml'));
    const rssXml = await rssRes.text();
    assert.ok(rssXml.includes('<rss version="2.0"'));
    assert.ok(rssXml.includes('Duo: A Reciprocal World Model'));
    const feedRes = await fetch(`${BASE}/feed.xml`);
    assert.equal(feedRes.status, 200);

    // 2. IndexNow key verification & dry-run push recorded from earlier Admin CMS news create/delete
    const keyRes = await fetch(`${BASE}/xinchenTestIndexNowKey123456.txt`);
    assert.equal(keyRes.status, 200);
    assert.equal(await keyRes.text(), 'xinchenTestIndexNowKey123456');
    const idxHistory = getIndexNowDryRunHistory();
    assert.ok(idxHistory.length >= 2, 'Expected Admin CMS news create & delete to trigger IndexNow');
    assert.equal(idxHistory[0].payload.key, 'xinchenTestIndexNowKey123456');

    // 3. Benchmarks & FAQPage JSON-LD present
    const llms = await fetch(`${BASE}/llms.txt`).then(r => r.text());
    assert.ok(llms.includes('SWE-bench Verified 49.28'));
    assert.ok(llms.includes('## Frequently Asked Questions'));
    const lladaHtml = await fetch(`${BASE}/models-llada.html`).then(r => r.text());
    assert.ok(lladaHtml.includes('"@type":"FAQPage"'));
    assert.ok(lladaHtml.includes('SWE-bench Verified 49.28'));

    // 4. Compression (br / gzip) & JS/CSS caching headers (use raw http to inspect encoded stream)
    const http = await import('node:http');
    const gz = await new Promise((resolve, reject) => {
      http.get(`${BASE}/assets/js/site-data.js`, { headers: { 'Accept-Encoding': 'gzip' } }, res => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
      }).on('error', reject);
    });
    assert.equal(gz.status, 200);
    assert.equal(gz.headers['content-encoding'], 'gzip');
    assert.ok((gz.headers['cache-control'] || '').includes('max-age=3600'));
    assert.ok((gz.headers['vary'] || '').toLowerCase().includes('accept-encoding'));
    const decoded = zlib.gunzipSync(gz.body).toString('utf8');
    assert.ok(decoded.includes('XC_PAPERS'));
    assert.ok(gz.body.length < decoded.length * 0.6, 'Gzip should significantly shrink site-data.js');

    // 5. Env-driven webmaster verification, analytics & extra sameAs injection
    process.env.GOOGLE_SITE_VERIFICATION = 'g-verify-test';
    process.env.BING_SITE_VERIFICATION = 'b-verify-test';
    process.env.GA_MEASUREMENT_ID = 'G-TEST12345';
    process.env.ORG_SAME_AS = 'https://huggingface.co/inclusionAI';
    try {
      const injected = await fetch(`${BASE}/`).then(r => r.text());
      assert.ok(injected.includes('<meta name="google-site-verification" content="g-verify-test">'));
      assert.ok(injected.includes('<meta name="msvalidate.01" content="b-verify-test">'));
      assert.ok(injected.includes('googletagmanager.com/gtag/js?id=G-TEST12345'));
      assert.ok(injected.includes('https://huggingface.co/inclusionAI'));
    } finally {
      delete process.env.GOOGLE_SITE_VERIFICATION;
      delete process.env.BING_SITE_VERIFICATION;
      delete process.env.GA_MEASUREMENT_ID;
      delete process.env.ORG_SAME_AS;
    }

    // 6. Touch icons, manifest & branded 404 page
    const manifestRes = await fetch(`${BASE}/site.webmanifest`);
    assert.equal(manifestRes.status, 200);
    const manifestJson = await manifestRes.json();
    assert.equal(manifestJson.short_name, '西湖心辰');
    assert.equal((await fetch(`${BASE}/apple-touch-icon.png`)).status, 200);
    assert.equal((await fetch(`${BASE}/assets/icons/icon-192.png`)).status, 200);
    assert.equal((await fetch(`${BASE}/assets/icons/icon-512.png`)).status, 200);

    const nfRes = await fetch(`${BASE}/this-route-does-not-exist`, { headers: { Accept: 'text/html' } });
    assert.equal(nfRes.status, 404);
    assert.equal(nfRes.headers.get('x-robots-tag'), 'noindex, follow');
    const nfHtml = await nfRes.text();
    assert.ok(nfHtml.includes('页面未找到'));
    assert.ok(nfHtml.includes('id="xc-nav-mount"'));
  });

  console.log(`\nALL ${passed} E2E TESTS PASSED!`);
} finally {
  server.close();
  await closeDb();
  for (const suffix of ['', '-wal', '-shm']) {
    if (fs.existsSync(tmpDb + suffix)) fs.unlinkSync(tmpDb + suffix);
  }
}
