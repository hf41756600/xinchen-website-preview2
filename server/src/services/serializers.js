import { htmlToPlainExcerpt } from '../utils/sanitize.js';

const NEWS_CAT_LABELS = {
  model_product: '模型与产品',
  company: '公司新闻',
  tech: '技术动态'
};

function parseJsonArray(raw) {
  if (Array.isArray(raw)) return raw;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

export function serializePaper(row) {
  if (!row) return null;
  const hasBlogZh = Boolean(row.content_html_zh && String(row.content_html_zh).trim());
  const hasBlogEn = Boolean(row.content_html_en && String(row.content_html_en).trim());
  return {
    id: row.id,
    publish_month: row.publish_month,
    venue: row.venue || '',
    topic: row.topic || 'foundation',
    authors: row.authors || '',
    title: row.title || '',
    abstract: row.abstract || '',
    content_html_zh: row.content_html_zh || '',
    content_html_en: row.content_html_en || '',
    has_blog: hasBlogZh || hasBlogEn,
    paper_url: row.paper_url || '',
    code_url: row.code_url || '',
    demo_url: row.demo_url || '',
    cover_image: row.cover_image || '',
    figures: parseJsonArray(row.figures_json),
    bibtex: row.bibtex || '',
    is_home_featured: Boolean(row.is_home_featured),
    sort_order: Number(row.sort_order || 0),
    status: row.status || 'published',
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

export function serializeNews(row) {
  if (!row) return null;
  const titleEn = (row.title_en || '').trim();
  const bodyEn = (row.content_html_en || '').trim();
  const hasEn = Boolean(titleEn && bodyEn);
  // PRD §3.4 A: auto-generate EN summary from plain text of content_html_en (120 chars) if summary_en is blank
  const summaryEn = (row.summary_en || '').trim() || (hasEn ? htmlToPlainExcerpt(bodyEn, 120) : '');
  const summaryZh = (row.summary_zh || '').trim() || htmlToPlainExcerpt(row.content_html_zh || '', 120);
  return {
    id: row.id,
    cover_url: row.cover_url || '',
    category: row.category || 'company',
    category_label: row.category_label || NEWS_CAT_LABELS[row.category] || '公司新闻',
    publish_date: row.publish_date || '',
    author: row.author || '西湖心辰',
    is_pinned: Boolean(row.is_pinned),
    pin_order: row.pin_order != null ? Number(row.pin_order) : null,
    is_home_featured: Boolean(row.is_home_featured),
    title_zh: row.title_zh || '',
    title_en: titleEn,
    summary_zh: summaryZh,
    summary_en: summaryEn,
    content_html_zh: row.content_html_zh || '',
    content_html_en: bodyEn,
    has_en: hasEn,
    status: row.status || 'published',
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

export function serializeJobPublic(row) {
  if (!row) return null;
  const duties = parseJsonArray(row.responsibilities_json);
  const reqs = parseJsonArray(row.requirements_json);
  const bonus = parseJsonArray(row.bonus_json);
  const tags = parseJsonArray(row.tags_json);
  const summary = (row.summary || '').trim() || duties.slice(0, 2).join(' ');
  return {
    id: row.id,
    job_code: row.job_code || '',
    title: row.title || '',
    category: row.category || '工程研发',
    department: row.department || '',
    city: row.city || '杭州市',
    location: row.city || '杭州市',
    salary_range: row.salary_range || '',
    tags,
    summary,
    duties,
    responsibilities: duties,
    reqs,
    requirements: reqs,
    bonus,
    note: row.note || '',
    sort_order: Number(row.sort_order || 0),
    created_at: row.created_at,
    updated_at: row.updated_at
  };
}

export function serializeJobAdmin(row) {
  const pub = serializeJobPublic(row);
  if (!pub) return null;
  return {
    ...pub,
    receive_email: row.receive_email || '',
    status: row.status || 'published'
  };
}
