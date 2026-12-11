/* ==========================================================================
   西湖心辰官网 · 后端 API 客户端（自动对接 /api/*，静态托管环境自动无感兜底）
   - 同源接入 Node.js / 阿里云后端接口（GET /api/papers, /api/news, /api/careers,
     GET /api/captcha, POST /api/careers/apply）
   - 在 GitHub Pages / 纯静态预览下若 /api/* 返回 404，自动静默保留静态数据文件
   ========================================================================== */
(function () {
  'use strict';

  const BASE = (window.XC_API_BASE || '/api').replace(/\/+$/, '');
  const canFetch = typeof fetch === 'function' && /^https?:$/i.test(window.location.protocol);

  async function fetchJson(path, timeoutMs = 2500) {
    if (!canFetch) return null;
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const res = await fetch(`${BASE}${path}`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        ...(ctrl ? { signal: ctrl.signal } : {})
      });
      if (!res.ok) return null;
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) return null;
      return await res.json();
    } catch (_) {
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function buildBlogMap(papers) {
    const map = {};
    for (let i = 0; i < papers.length; i++) {
      const p = papers[i];
      if ((p.content_html_zh && p.content_html_zh.trim()) || (p.content_html_en && p.content_html_en.trim())) {
        map[p.id] = {
          zh: p.content_html_zh || '',
          en: p.content_html_en || ''
        };
      }
    }
    return map;
  }

  function sig(arr) {
    try { return JSON.stringify(arr); } catch (_) { return String(Math.random()); }
  }

  const api = {
    baseUrl: BASE,
    online: false,

    async sync({ papers = false, news = false, careers = false } = {}) {
      if (!canFetch) return { online: false, changed: false };
      const tasks = [];
      const changedKeys = [];
      let anyOk = false;

      if (papers) {
        tasks.push(
          fetchJson('/papers?all=1').then(res => {
            if (!res || !Array.isArray(res.items)) return;
            anyOk = true;
            const prevSig = sig(window.XC_PAPERS);
            const nextBlogs = buildBlogMap(res.items);
            const prevBlogSig = sig(window.XC_RESEARCH_BLOGS);
            window.XC_PAPERS = res.items;
            window.XC_RESEARCH_BLOGS = Object.assign({}, window.XC_RESEARCH_BLOGS || {}, nextBlogs);
            if (sig(res.items) !== prevSig || sig(window.XC_RESEARCH_BLOGS) !== prevBlogSig) {
              changedKeys.push('papers');
            }
          })
        );
      }

      if (news) {
        tasks.push(
          fetchJson('/news?all=1').then(res => {
            if (!res || !Array.isArray(res.items)) return;
            anyOk = true;
            const prevSig = sig(window.XC_NEWS);
            window.XC_NEWS = res.items;
            if (sig(res.items) !== prevSig) {
              changedKeys.push('news');
            }
          })
        );
      }

      if (careers) {
        tasks.push(
          fetchJson('/careers?all=1').then(res => {
            if (!res || !Array.isArray(res.items)) return;
            anyOk = true;
            const prevList = Array.isArray(window.XC_JOBS) ? window.XC_JOBS : [];
            const prevSig = sig(prevList);
            const prevById = new Map(prevList.map(j => [j.id, j]));
            const EN_KEYS = ['title_en', 'summary_en', 'duties_en', 'reqs_en', 'bonus_en', 'note_en'];
            const merged = res.items.map(item => {
              const fb = prevById.get(item.id);
              if (!fb) return item;
              const out = Object.assign({}, item);
              for (let i = 0; i < EN_KEYS.length; i++) {
                const k = EN_KEYS[i];
                if ((out[k] == null || out[k] === '' || (Array.isArray(out[k]) && !out[k].length)) && fb[k] != null) {
                  out[k] = fb[k];
                }
              }
              if (!out.location_en && fb.location_en && (out.location || '杭州市') === (fb.location || '杭州市')) {
                out.location_en = fb.location_en;
              }
              return out;
            });
            window.XC_JOBS = merged;
            if (sig(merged) !== prevSig) {
              changedKeys.push('careers');
            }
          })
        );
      }

      await Promise.all(tasks);
      if (anyOk) api.online = true;
      if (changedKeys.length) {
        window.dispatchEvent(new CustomEvent('xc:dataupdated', { detail: { keys: changedKeys } }));
      }
      return { online: api.online, changed: changedKeys.length > 0, keys: changedKeys };
    },

    async fetchCaptcha() {
      const data = await fetchJson('/captcha', 4000);
      if (data && data.captchaId && data.svg) {
        api.online = true;
        return data;
      }
      return null;
    },

    async submitCareerApplication(formData) {
      const res = await fetch(`${BASE}/careers/apply`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(data.message || '投递失败，请稍后重试');
        err.code = data.error || 'SUBMIT_FAILED';
        err.status = res.status;
        throw err;
      }
      return data;
    }
  };

  window.xcApi = api;
})();
