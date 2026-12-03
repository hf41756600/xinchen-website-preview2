import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { config, SITE_ROOT } from '../config.js';
import { getDb, closeDb } from './knex.js';
import { runMigrations } from './migrate.js';

function loadBrowserData(relPath) {
  const full = path.join(SITE_ROOT, relPath);
  if (!fs.existsSync(full)) return {};
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(full, 'utf8'), ctx, { filename: relPath });
  return ctx.window;
}

export async function runSeed({ force = false } = {}) {
  await runMigrations();
  const db = getDb();

  // 1. Admin user (only create if none exists)
  const existingAdmin = await db('admin_users').first();
  if (!existingAdmin) {
    const hash = await bcrypt.hash(config.auth.initPassword, 10);
    await db('admin_users').insert({
      username: config.auth.initUsername,
      password_hash: hash,
      role: 'admin'
    });
    console.log(`[seed] Created initial admin user "${config.auth.initUsername}".`);
  }

  // 2. Global site settings
  const hrSetting = await db('site_settings').where({ key: 'default_hr_email' }).first();
  if (!hrSetting) {
    await db('site_settings').insert({
      key: 'default_hr_email',
      value: config.smtp.defaultHrEmail
    });
  }

  // 3. Research papers + 7 bilingual technical blogs
  const paperCountRow = await db('research_papers').count('* as cnt').first();
  const paperCount = Number(paperCountRow?.cnt || 0);
  if (paperCount === 0 || force) {
    const siteData = loadBrowserData('assets/js/site-data.js');
    const blogData = loadBrowserData('assets/js/research-blogs.js');
    const papers = Array.isArray(siteData.XC_PAPERS) ? siteData.XC_PAPERS : [];
    const blogs = (blogData.XC_RESEARCH_BLOGS && typeof blogData.XC_RESEARCH_BLOGS === 'object')
      ? blogData.XC_RESEARCH_BLOGS
      : {};

    let inserted = 0;
    for (let i = 0; i < papers.length; i++) {
      const p = papers[i];
      const blog = blogs[p.id] || {};
      const exists = await db('research_papers').where({ id: p.id }).first();
      if (exists && !force) continue;
      const row = {
        id: p.id,
        publish_month: p.publish_month || '2026-01',
        venue: p.venue || '',
        topic: p.topic || 'foundation',
        authors: p.authors || '',
        title: p.title || '',
        abstract: p.abstract || '',
        content_html_zh: blog.zh || p.content_html_zh || '',
        content_html_en: blog.en || p.content_html_en || '',
        paper_url: p.paper_url || '',
        code_url: p.code_url || '',
        demo_url: p.demo_url || '',
        cover_image: p.cover_image || '',
        figures_json: JSON.stringify(Array.isArray(p.figures) ? p.figures : []),
        bibtex: p.bibtex || '',
        is_home_featured: Boolean(p.is_home_featured),
        sort_order: i + 1,
        status: 'published',
        deleted_at: null
      };
      if (exists) {
        await db('research_papers').where({ id: p.id }).update(row);
      } else {
        await db('research_papers').insert(row);
        inserted++;
      }
    }
    if (inserted > 0) console.log(`[seed] Imported ${inserted} research papers (with ${Object.keys(blogs).length} deep blogs).`);
  }

  // 4. News articles (36 bilingual articles)
  const newsCountRow = await db('news').count('* as cnt').first();
  const newsCount = Number(newsCountRow?.cnt || 0);
  if (newsCount === 0 || force) {
    const siteData = loadBrowserData('assets/js/site-data.js');
    const list = Array.isArray(siteData.XC_NEWS) ? siteData.XC_NEWS : [];
    let inserted = 0;
    for (const n of list) {
      const exists = await db('news').where({ id: n.id }).first();
      if (exists && !force) continue;
      const row = {
        id: n.id,
        cover_url: n.cover_url || '',
        category: n.category || 'company',
        category_label: n.category_label || '',
        publish_date: n.publish_date || '2026-01-01',
        author: n.author || '西湖心辰',
        is_pinned: Boolean(n.is_pinned),
        pin_order: n.pin_order != null ? Number(n.pin_order) : null,
        is_home_featured: Boolean(n.is_home_featured),
        title_zh: n.title_zh || '',
        title_en: n.title_en || '',
        summary_zh: n.summary_zh || '',
        summary_en: n.summary_en || '',
        content_html_zh: n.content_html_zh || '',
        content_html_en: n.content_html_en || '',
        status: 'published',
        deleted_at: null
      };
      if (exists) {
        await db('news').where({ id: n.id }).update(row);
      } else {
        await db('news').insert(row);
        inserted++;
      }
    }
    if (inserted > 0) console.log(`[seed] Imported ${inserted} news articles.`);
  }

  // 5. Career jobs (16 real Hangzhou open roles)
  const jobsCountRow = await db('career_jobs').count('* as cnt').first();
  const jobsCount = Number(jobsCountRow?.cnt || 0);
  if (jobsCount === 0 || force) {
    const careerData = loadBrowserData('assets/js/career-data.js');
    const jobs = Array.isArray(careerData.XC_JOBS) ? careerData.XC_JOBS : [];
    let inserted = 0;
    for (let i = 0; i < jobs.length; i++) {
      const j = jobs[i];
      const exists = await db('career_jobs').where({ id: j.id }).first();
      if (exists && !force) continue;
      const row = {
        id: j.id,
        job_code: j.job_code || '',
        title: j.title || '',
        category: j.category || '工程研发',
        department: j.department || '',
        city: j.location || j.city || '杭州市',
        receive_email: j.receive_email || '',
        salary_range: j.salary_range || '',
        tags_json: JSON.stringify(Array.isArray(j.tags) ? j.tags : []),
        summary: j.summary || '',
        responsibilities_json: JSON.stringify(Array.isArray(j.duties) ? j.duties : []),
        requirements_json: JSON.stringify(Array.isArray(j.reqs) ? j.reqs : []),
        bonus_json: JSON.stringify(Array.isArray(j.bonus) ? j.bonus : []),
        note: j.note || '',
        sort_order: i + 1,
        status: 'published',
        deleted_at: null
      };
      if (exists) {
        await db('career_jobs').where({ id: j.id }).update(row);
      } else {
        await db('career_jobs').insert(row);
        inserted++;
      }
    }
    if (inserted > 0) console.log(`[seed] Imported ${inserted} open career roles.`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  runSeed({ force: process.argv.includes('--force') })
    .then(() => {
      console.log('[seed] Done.');
      return closeDb();
    })
    .catch(err => {
      console.error('[seed] Failed:', err);
      process.exit(1);
    });
}
