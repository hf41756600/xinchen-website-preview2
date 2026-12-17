import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config, SITE_ROOT } from './config.js';
import { getDb } from './db/knex.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';
import developerRoutes from './routes/developer.js';
import gatewayRoutes from './routes/gateway.js';
import { compressResponse } from './middleware/compress.js';
import { getIndexNowKey } from './services/indexnow.js';
import {
  loadPublishedCatalog,
  buildLlmsTxt,
  buildLlmsFullTxt,
  buildSitemapXml,
  buildRssXml,
  renderStaticPageWithSeo,
  renderDetailPageWithSeo,
  render404PageWithSeo
} from './services/seo.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', config.trustProxy);
  app.disable('x-powered-by');

  // Security headers (CSP disabled so inline scripts/WebGL shaders in static HTML run smoothly)
  app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
  }));

  // Built-in Brotli / Gzip compression for HTML, JS, CSS, JSON, XML, Markdown, SVG
  app.use(compressResponse());

  // CORS for separate admin frontend framework
  app.use(cors({
    origin(origin, cb) {
      if (!origin || !config.corsOrigins.length || config.corsOrigins.includes(origin)) {
        return cb(null, true);
      }
      return cb(new Error('CORS origin not allowed'));
    },
    credentials: true
  }));

  app.use(cookieParser());
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));

  // Aliyun SLB / ACK Health & Readiness Probes
  app.get('/healthz', (_req, res) => {
    res.json({ ok: true, service: 'xinchen-website-server', env: config.nodeEnv });
  });

  app.get('/readyz', async (_req, res) => {
    try {
      await getDb().raw('SELECT 1');
      res.json({ ok: true, db: config.db.client });
    } catch (err) {
      res.status(503).json({ ok: false, error: 'DB_UNAVAILABLE' });
    }
  });

  // Direct browser visit to /api (or legacy /api-platform) redirects to the API Console page
  app.get(['/api', '/api-platform', '/api-platform.html'], (req, res) => {
    const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
    res.redirect(302, `/api-console.html${qs}`);
  });

  // Public APIs (mounted at both /api and /api/v1 for clean ergonomics)
  app.use('/api', publicRoutes);
  app.use('/api/v1', publicRoutes);

  // Developer Console APIs (OTP login, trial application, API key & quota view)
  app.use('/api/dev', developerRoutes);
  app.use('/api/v1/dev', developerRoutes);

  // Internal Model Gateway Enforcement APIs (API key auth, fixed quota & RPM/TPM rate limit)
  app.use('/api/internal/gateway', gatewayRoutes);
  app.use('/api/v1/internal/gateway', gatewayRoutes);

  // Admin CMS REST APIs (ready for external admin UI framework + built-in API review panel)
  app.use('/api/admin', adminRoutes);
  app.use('/api/v1/admin', adminRoutes);

  // Serve local uploaded images when OSS is not enabled
  app.use('/uploads', express.static(config.uploadsDir, {
    maxAge: '30d',
    fallthrough: false
  }));

  // Block direct HTTP access to backend source, git metadata, or dotfiles
  app.use((req, res, next) => {
    const p = req.path.toLowerCase();
    if (p === '/server' || p.startsWith('/server/') || p.startsWith('/.git') || p.includes('/.env')) {
      return res.status(404).send('Not Found');
    }
    next();
  });

  // Dynamic GEO / SEO endpoints (always in sync with CMS DB; graceful fallback to static snapshots)
  app.get('/llms.txt', async (_req, res) => {
    try {
      const catalog = await loadPublishedCatalog();
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(buildLlmsTxt(catalog));
    } catch (_) {
      res.type('text/markdown; charset=utf-8').sendFile(path.join(SITE_ROOT, 'llms.txt'));
    }
  });

  app.get('/llms-full.txt', async (_req, res) => {
    try {
      const catalog = await loadPublishedCatalog();
      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(buildLlmsFullTxt(catalog));
    } catch (_) {
      res.type('text/markdown; charset=utf-8').sendFile(path.join(SITE_ROOT, 'llms-full.txt'));
    }
  });

  app.get('/sitemap.xml', async (_req, res) => {
    try {
      const catalog = await loadPublishedCatalog();
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(buildSitemapXml(catalog));
    } catch (_) {
      res.type('application/xml; charset=utf-8').sendFile(path.join(SITE_ROOT, 'sitemap.xml'));
    }
  });

  app.get(['/rss.xml', '/feed.xml'], async (_req, res) => {
    try {
      const catalog = await loadPublishedCatalog();
      res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(buildRssXml(catalog));
    } catch (_) {
      res.type('application/rss+xml; charset=utf-8').sendFile(path.join(SITE_ROOT, 'rss.xml'));
    }
  });

  // Dynamic IndexNow verification file (GET /<INDEXNOW_KEY>.txt)
  app.get('/:key.txt', (req, res, next) => {
    const key = getIndexNowKey();
    if (key && req.params.key === key) {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.send(key);
    }
    next();
  });

  // Redirect retired internal preview flow page cleanly to homepage
  app.get('/index-flow.html', (req, res) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
    res.redirect(301, `/${qs}`);
  });

  const sendSeoHtml = (res, html) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.send(html);
  };

  const resolveLang = req => String(req.query.lang || '').toLowerCase() === 'en' ? 'en' : 'zh';

  // Clean URL routes & canonical HTML routes with server-side SEO/GEO head & <noscript> injection
  const staticSeoRoutes = {
    '/': 'index.html',
    '/index.html': 'index.html',
    '/models-llada.html': 'models-llada.html',
    '/models-westlake.html': 'models-westlake.html',
    '/models-duo.html': 'models-duo.html',
    '/research': 'research.html',
    '/research.html': 'research.html',
    '/news': 'news.html',
    '/news.html': 'news.html',
    '/career': 'career.html',
    '/career.html': 'career.html',
    '/about': 'about.html',
    '/about.html': 'about.html',
    '/privacy': 'privacy.html',
    '/privacy.html': 'privacy.html',
    '/terms': 'terms.html',
    '/terms.html': 'terms.html',
    '/docs': 'docs.html',
    '/docs.html': 'docs.html',
    '/api-console': 'api-console.html',
    '/api-console.html': 'api-console.html',
    '/admin/api': 'admin-api.html',
    '/admin-api.html': 'admin-api.html'
  };
  for (const [routePath, file] of Object.entries(staticSeoRoutes)) {
    app.get(routePath, async (req, res) => {
      if (req.path.endsWith('/') && req.path.length > 1) {
        const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
        return res.redirect(301, `${routePath}${qs}`);
      }
      if (file === 'models-llada.html' || file === 'api-console.html') {
        res.setHeader('X-Robots-Tag', 'noindex, follow');
      } else if (file === 'admin-api.html') {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      }
      try {
        const html = await renderStaticPageWithSeo(file, { lang: resolveLang(req) });
        sendSeoHtml(res, html);
      } catch (_) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(path.join(SITE_ROOT, file));
      }
    });
  }

  // Detail HTML routes with dynamic per-item meta, canonical, hreflang, JSON-LD & <noscript> content
  const detailSeoRoutes = {
    '/research-detail.html': 'research',
    '/news-detail.html': 'news',
    '/career-detail.html': 'career'
  };
  for (const [routePath, type] of Object.entries(detailSeoRoutes)) {
    app.get(routePath, async (req, res) => {
      try {
        const html = await renderDetailPageWithSeo(type, {
          id: String(req.query.id || '').trim(),
          lang: resolveLang(req)
        });
        sendSeoHtml(res, html);
      } catch (_) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(path.join(SITE_ROOT, routePath.slice(1)));
      }
    });
  }

  // Permanent 301 canonical redirects for clean model & detail aliases
  const modelRedirects = {
    '/models/llada': '/models-llada.html',
    '/models/westlake': '/models-westlake.html',
    '/models/duo': '/models-duo.html'
  };
  for (const [routePath, target] of Object.entries(modelRedirects)) {
    app.get(routePath, (req, res) => {
      const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      res.redirect(301, `${target}${qs}`);
    });
  }
  app.get('/research/:id', (req, res) => {
    const qs = new URLSearchParams({ ...req.query, id: req.params.id }).toString();
    res.redirect(301, `/research-detail.html?${qs}`);
  });
  app.get('/news/:id', (req, res) => {
    const qs = new URLSearchParams({ ...req.query, id: req.params.id }).toString();
    res.redirect(301, `/news-detail.html?${qs}`);
  });
  app.get('/career/:id', (req, res) => {
    const qs = new URLSearchParams({ ...req.query, id: req.params.id }).toString();
    res.redirect(301, `/career-detail.html?${qs}`);
  });

  // Static website hosting (HTML no-cache so CMS updates & deploys appear immediately; JS/CSS/media cached)
  app.use(express.static(SITE_ROOT, {
    index: 'index.html',
    dotfiles: 'ignore',
    setHeaders(res, filePath) {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      } else if (/\.(js|css)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
      } else if (filePath.endsWith('.webmanifest')) {
        res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=86400');
      } else if (/\.(webp|png|jpg|jpeg|svg|ico|woff2)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=604800');
      }
    }
  }));

  // 404 handler for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API_NOT_FOUND', message: '接口不存在' });
  });

  // Branded 404 page for unknown HTML routes (zero-index, preserves clean navigation)
  app.use((req, res) => {
    res.setHeader('X-Robots-Tag', 'noindex, follow');
    const wantsHtml = req.method === 'GET'
      && !/\.(?:js|css|png|jpg|jpeg|webp|gif|svg|ico|woff2?|map|json|xml|txt)$/i.test(req.path)
      && (req.accepts(['html', 'json', 'text']) === 'html' || !req.headers.accept);
    if (wantsHtml) {
      try {
        const html = render404PageWithSeo({ lang: resolveLang(req) });
        res.status(404).setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        return res.send(html);
      } catch (_) {
        return res.status(404).sendFile(path.join(SITE_ROOT, '404.html'));
      }
    }
    res.status(404).type('text/plain; charset=utf-8').send('Not Found');
  });

  // Global error handler
  app.use((err, _req, res, _next) => {
    if (err.message === 'CORS origin not allowed') {
      return res.status(403).json({ error: 'CORS_DENIED', message: err.message });
    }
    console.error('[server error]', err);
    res.status(err.status || 500).json({
      error: 'INTERNAL_ERROR',
      message: config.isProd ? '服务器内部错误，请稍后重试' : (err.message || 'Internal Server Error')
    });
  });

  return app;
}
