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
const { getSmsDryRunHistory, resetRateWindowsForTest } = await import('../src/services/apiPlatform.js');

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

  await test('API Phase 1 routes: /docs, /terms serve 200; /api redirects 302 to /api-console.html; /server blocked 404', async () => {
    const d = await fetch(`${BASE}/docs`, { redirect: 'manual' });
    const tm = await fetch(`${BASE}/terms`, { redirect: 'manual' });
    const a = await fetch(`${BASE}/api`, { redirect: 'manual' });
    const c = await fetch(`${BASE}/api-console`);
    const adm = await fetch(`${BASE}/admin/api`);
    const s = await fetch(`${BASE}/server/package.json`);
    assert.equal(d.status, 200);
    const docsTxt = await d.text();
    assert.ok(docsTxt.includes('API 开发文档'));
    assert.ok(docsTxt.includes('data-code-tab="node"'));
    assert.equal(tm.status, 200);
    assert.ok((await tm.text()).includes('开放平台服务协议'));
    assert.equal(a.status, 302);
    assert.equal(a.headers.get('location'), '/api-console.html');
    assert.equal(c.status, 200);
    assert.equal(c.headers.get('x-robots-tag'), 'noindex, follow');
    assert.equal(adm.status, 200);
    assert.equal(adm.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal(s.status, 404);

    // Verify EN SSR head injection on new pages
    const docsEn = await fetch(`${BASE}/docs?lang=en`).then(r => r.text());
    assert.ok(docsEn.includes('<html lang="en">'));
    assert.ok(docsEn.includes('API Documentation - Westlake Xinchen'));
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

  await test('API Platform Phase 1 full loop: OTP login, trial apply, admin approve, key reset, 1M fixed quota & RPM limit', async () => {
    const GW_SECRET = 'dev-only-gateway-secret-change-in-production';

    // 1. Send OTP with valid captcha (phone login)
    const cap = await fetch(`${BASE}/api/captcha`).then(r => r.json());
    const sendRes = await fetch(`${BASE}/api/dev/auth/send-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        account: '13812345678',
        captchaId: cap.captchaId,
        captcha: cap._testCode
      })
    });
    assert.equal(sendRes.status, 200);
    const sendBody = await sendRes.json();
    assert.equal(sendBody.accountType, 'phone');
    assert.match(sendBody._devCode, /^\d{6}$/);
    assert.ok(getSmsDryRunHistory().some(s => s.phone === '13812345678' && s.tag === 'login_otp'));

    // 2. Reject login when policyAgreed is false
    const noPolicy = await fetch(`${BASE}/api/dev/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '13812345678', code: sendBody._devCode, policyAgreed: false })
    });
    assert.equal(noPolicy.status, 400);

    // 3. Login succeeds with policyAgreed=true, sets HttpOnly cookie + JWT
    const loginRes = await fetch(`${BASE}/api/dev/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account: '13812345678', code: sendBody._devCode, policyAgreed: true })
    });
    assert.equal(loginRes.status, 200);
    const devBody = await loginRes.json();
    const devToken = devBody.token;
    assert.equal(devBody.user.status, 'none');
    assert.equal(devBody.user.policyAccepted, true);

    // Security isolation: developer token MUST NOT access /api/admin/*
    const crossCheck = await fetch(`${BASE}/api/admin/api-users`, {
      headers: { Authorization: `Bearer ${devToken}` }
    });
    assert.equal(crossCheck.status, 403);

    // 4. Submit trial application (captures B-end enterprise & use case + contact email)
    const applyRes = await fetch(`${BASE}/api/dev/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${devToken}` },
      body: JSON.stringify({
        name: '李四',
        enterprise: '西湖智能实验室',
        email: 'lisi@lab.example.com',
        reason: '评测 Westlake 扩散语言模型在多文件代码重构场景下的吞吐与准确率'
      })
    });
    assert.equal(applyRes.status, 200);
    const appliedUser = (await applyRes.json()).user;
    assert.equal(appliedUser.status, 'applying');
    assert.equal(appliedUser.enterprise, '西湖智能实验室');

    // 5. Admin lists pending applications & approves -> auto-issues 1,000,000 Tokens + 20 RPM + sk-xc- Key + notification
    const adminList = await fetch(`${BASE}/api/admin/api-users?status=applying`, {
      headers: { Cookie: adminCookie }
    }).then(r => r.json());
    assert.equal(adminList.counts.applying, 1);
    assert.equal(adminList.items[0].name, '李四');

    const approveRes = await fetch(`${BASE}/api/admin/api-users/${appliedUser.id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ action: 'approve' })
    });
    assert.equal(approveRes.status, 200);
    const approveBody = await approveRes.json();
    assert.equal(approveBody.data.status, 'pass');
    assert.equal(Number(approveBody.data.token_quota), 1000000);
    assert.equal(Number(approveBody.data.rpm_limit), 20);
    assert.ok(approveBody.maskedKey.startsWith('sk-xc-'));
    assert.ok(getDryRunHistory().some(m => m.type === 'api_approved' && m.to === 'lisi@lab.example.com'));

    // 6. Developer reveals auto-issued key & resets key (old key immediately revoked)
    const reveal1 = await fetch(`${BASE}/api/dev/key/reveal`, {
      headers: { Authorization: `Bearer ${devToken}` }
    }).then(r => r.json());
    assert.ok(reveal1.apiKey.startsWith('sk-xc-'));

    const resetRes = await fetch(`${BASE}/api/dev/key/reset`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${devToken}` }
    }).then(r => r.json());
    assert.ok(resetRes.apiKey.startsWith('sk-xc-'));
    assert.notEqual(resetRes.apiKey, reveal1.apiKey);
    const activeKey = resetRes.apiKey;

    // 7. Gateway auth rejects bad gateway secret & revoked old key
    const unauthGw = await fetch(`${BASE}/api/internal/gateway/authorize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Gateway-Secret': 'wrong' },
      body: JSON.stringify({ apiKey: activeKey })
    });
    assert.equal(unauthGw.status, 401);

    const oldKeyGw = await fetch(`${BASE}/api/internal/gateway/authorize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Gateway-Secret': GW_SECRET },
      body: JSON.stringify({ apiKey: reveal1.apiKey })
    });
    assert.equal(oldKeyGw.status, 401);

    // 8. Quota cannot be reduced (additive recharge only, matching friday-admin design); update_limits edits RPM
    const badReduce = await fetch(`${BASE}/api/admin/api-users/${appliedUser.id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ action: 'update_limits', tokenQuota: 1000, rpmLimit: 3 })
    });
    assert.equal(badReduce.status, 400);
    assert.equal((await badReduce.json()).error, 'QUOTA_DECREASE_FORBIDDEN');

    const badNegRecharge = await fetch(`${BASE}/api/admin/api-users/${appliedUser.id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ action: 'recharge', addTokens: -500 })
    });
    assert.equal(badNegRecharge.status, 400);

    const limitOk = await fetch(`${BASE}/api/admin/api-users/${appliedUser.id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ action: 'update_limits', rpmLimit: 3 })
    });
    assert.equal(limitOk.status, 200);
    resetRateWindowsForTest();

    for (let i = 0; i < 3; i++) {
      const okGw = await fetch(`${BASE}/api/internal/gateway/authorize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Gateway-Secret': GW_SECRET },
        body: JSON.stringify({ apiKey: activeKey })
      });
      assert.equal(okGw.status, 200);
    }
    const rpmBlocked = await fetch(`${BASE}/api/internal/gateway/authorize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Gateway-Secret': GW_SECRET },
      body: JSON.stringify({ apiKey: activeKey })
    });
    assert.equal(rpmBlocked.status, 429);
    assert.ok(Number(rpmBlocked.headers.get('retry-after')) >= 1);
    const rpmBody = await rpmBlocked.json();
    assert.equal(rpmBody.error.code, 'rate_limit_exceeded');

    // 9. Idempotent token consumption & quota exhaustion (1,000,000 tokens) -> 402 insufficient_quota
    resetRateWindowsForTest();
    const consume1 = await fetch(`${BASE}/api/internal/gateway/consume`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Gateway-Secret': GW_SECRET },
      body: JSON.stringify({
        apiKey: activeKey,
        requestId: 'req-westlake-001',
        model: 'westlake',
        promptTokens: 400000,
        completionTokens: 600000
      })
    }).then(r => r.json());
    assert.equal(consume1.tokenUsed, 1000000);
    assert.equal(consume1.tokenRemaining, 0);
    assert.equal(consume1.status, 'owe');

    // Duplicate requestId retry must NOT double-deduct
    const consumeReplay = await fetch(`${BASE}/api/internal/gateway/consume`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Gateway-Secret': GW_SECRET },
      body: JSON.stringify({
        apiKey: activeKey,
        requestId: 'req-westlake-001',
        promptTokens: 400000,
        completionTokens: 600000
      })
    }).then(r => r.json());
    assert.equal(consumeReplay.idempotentReplay, true);
    assert.equal(consumeReplay.tokenUsed, 1000000);

    // Next authorize call returns 402 insufficient_quota
    const oweGw = await fetch(`${BASE}/api/internal/gateway/authorize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Gateway-Secret': GW_SECRET },
      body: JSON.stringify({ apiKey: activeKey })
    });
    assert.equal(oweGw.status, 402);
    assert.equal((await oweGw.json()).error.code, 'insufficient_quota');

    // Additive recharge (+500,000 Tokens) restores status from 'owe' -> 'pass' (total 1,500,000)
    const rechargeOk = await fetch(`${BASE}/api/admin/api-users/${appliedUser.id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ action: 'recharge', addTokens: 500000 })
    }).then(r => r.json());
    assert.equal(rechargeOk.ok, true);
    assert.equal(Number(rechargeOk.data.token_quota), 1500000);
    assert.equal(rechargeOk.data.status, 'pass');

    // 10. Admin bans account -> 403 account_disabled
    await fetch(`${BASE}/api/admin/api-users/${appliedUser.id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ action: 'ban' })
    });
    const banGw = await fetch(`${BASE}/api/internal/gateway/authorize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Gateway-Secret': GW_SECRET },
      body: JSON.stringify({ apiKey: activeKey })
    });
    assert.equal(banGw.status, 403);
    assert.equal((await banGw.json()).error.code, 'account_disabled');
  });

  console.log(`\nALL ${passed} E2E TESTS PASSED!`);
} finally {
  server.close();
  await closeDb();
  for (const suffix of ['', '-wal', '-shm']) {
    if (fs.existsSync(tmpDb + suffix)) fs.unlinkSync(tmpDb + suffix);
  }
}
