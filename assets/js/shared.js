/* ==========================================================================
   西湖心辰官网 · 全站共享交互层（严格对齐 PRD v3.4）
   - 悬浮玻璃五项导航（模型 ⌄ | 研究 | 新闻 | 关于我们 | 加入我们）
     · 点击「模型」直跳 index.html#models，悬停弹出双列分组菜单
     · 移动端「模型」为可折叠二级分组 + 全屏遮罩 + 汉堡图标变形（= → ×）
     · 国际化地球图标语言切换（无国旗 Emoji）+ 正确 aria-expanded + Escape 关闭
   - 统一 PRD v3.4 页脚（LLaDA → Westlake → Duo、可点工信部备案、mailto:、隐私政策，无服务条款）
   - 真实剪贴板降级复制与真实分享（微信/X）
   - 静默全页水波纹底纹（兼容 prefers-reduced-motion 与 visibilitychange）
   - 零 API 内测弹窗 / 零二期入口泄露
   ========================================================================== */
(function () {
  'use strict';
  window.__kvT = window.__kvT || function (s) { return s; };

  const activeKey = document.body.dataset.nav || '';
  const isHome = activeKey === 'home';
  const prefersReduced = () => false;

  function getLogoSvg() {
    if (window.xcLang === 'en' && window.XC_BRAND_SVG_EN) return window.XC_BRAND_SVG_EN;
    return window.XC_BRAND_SVG || '<span style="font-weight:700;font-size:var(--fs-base)">西湖心辰</span>';
  }

  function syncBrandLogos() {
    const svg = getLogoSvg();
    document.querySelectorAll('[data-xc-logo]').forEach(el => {
      el.innerHTML = svg;
    });
  }

  const GLOBE_SVG = '<svg class="lsw-globe" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M1.8 8h12.4M8 1.8c1.9 1.7 1.9 10.7 0 12.4M8 1.8c-1.9 1.7-1.9 10.7 0 12.4"/></svg>';

  /* ---------- 1. 注入悬浮玻璃五项导航（PRD v3.4 §2.1） ---------- */
  function mountHeader() {
    const mount = document.getElementById('xc-nav-mount');
    if (!mount) return;
    const isModel = activeKey === 'models';
    const logo = getLogoSvg();
    mount.innerHTML = `
      <header class="nv" id="hdr">
        <div class="nv-in">
          <a class="nv-brand" href="index.html" aria-label="西湖心辰" data-xc-logo="1">${logo}</a>
          <nav class="nv-links" aria-label="主导航">
            <div class="nv-drop-wrap" id="nvModelDrop">
              <a href="index.html#models" class="nv-drop-trigger ${isModel ? 'active' : ''}" aria-haspopup="true" aria-expanded="false">
                <span>模型</span>
                <svg class="nv-chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5"/></svg>
              </a>
              <div class="nv-drop" role="menu">
                <div class="nv-drop-grid">
                  <div class="nv-drop-col">
                    <div class="nv-drop-group">LLaDA 系列 · 与蚂蚁集团联合研发</div>
                    <a class="nv-drop-item" href="models-llada.html" role="menuitem">
                      <div>
                        <div class="nv-drop-t">LLaDA 系列 <span class="nv-drop-tag v">2026.07</span></div>
                        <div class="nv-drop-d">从 8B 到 100B 千亿规模与 Levenshtein 编辑的开源扩散模型家族（含 dInfer 推理框架）</div>
                      </div>
                    </a>
                  </div>
                  <div class="nv-drop-col nv-drop-col-r">
                    <div class="nv-drop-block">
                      <div class="nv-drop-group">Westlake 系列 · 西湖心辰自研</div>
                      <a class="nv-drop-item" href="models-westlake.html" role="menuitem">
                        <div>
                          <div class="nv-drop-t">Westlake 扩散语言模型 <span class="nv-drop-tag c">2024.09</span></div>
                          <div class="nv-drop-d">并行思维链扩散语言模型，兼顾深度推理与高并发结构化生成</div>
                        </div>
                      </a>
                    </div>
                    <div class="nv-drop-block">
                      <div class="nv-drop-group">世界模型 · 与蚂蚁技术研究院联合研发</div>
                      <a class="nv-drop-item" href="models-duo.html" role="menuitem">
                        <div>
                          <div class="nv-drop-t">Duo 双向世界模型 <span class="nv-drop-tag j">2026.11</span></div>
                          <div class="nv-drop-d">将意图理解、情感感知与视听生成融入同一时间线，实现边听、边看、边回应的全双工实时交互</div>
                        </div>
                      </a>
                    </div>
                  </div>
                </div>
                <div class="nv-drop-foot" style="justify-content:flex-end">
                  <a class="xc-arr-link" href="index.html#models"><span>查看全部模型</span><span class="xc-circ-arr"></span></a>
                </div>
              </div>
            </div>
            <a class="nv-link ${activeKey === 'research' ? 'active' : ''}" href="research.html">研究</a>
            <a class="nv-link ${activeKey === 'news' ? 'active' : ''}" href="news.html">新闻</a>
            <a class="nv-link ${activeKey === 'about' ? 'active' : ''}" href="about.html">关于我们</a>
            <a class="nv-link ${activeKey === 'career' ? 'active' : ''}" href="career.html">加入我们</a>
          </nav>
          <div class="nv-act">
            <div class="lsw" id="lsw" data-no-i18n="1">
              <button type="button" class="lsw-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="切换语言">
                ${GLOBE_SVG}
                <span class="lsw-cur">中文</span>
                <svg class="nv-chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5"/></svg>
              </button>
              <ul class="lsw-menu" role="listbox">
                <li><button type="button" class="sel" data-lang="zh" role="option" aria-selected="true">简体中文</button></li>
                <li><button type="button" data-lang="en" role="option" aria-selected="false">English</button></li>
              </ul>
            </div>
            <button type="button" class="nv-burger" id="nvBurger" aria-label="展开菜单" aria-expanded="false" aria-controls="nvMobile"><i></i><i></i></button>
          </div>
        </div>
      </header>
      <div class="nv-mobile-backdrop" id="nvMobileBackdrop" aria-hidden="true"></div>
      <nav class="nv-mobile" id="nvMobile" aria-label="移动端导航">
        <div class="nv-mob-group" id="nvMobModels">
          <button type="button" class="nv-mob-toggle" aria-expanded="false" aria-controls="nvMobModelsSub">
            <span>模型</span>
            <svg class="nv-chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5"/></svg>
          </button>
          <div class="nv-mob-sub" id="nvMobModelsSub">
            <a href="models-llada.html"><b>LLaDA 系列</b><small>与蚂蚁集团联合研发 · 开源扩散模型家族</small></a>
            <a href="models-westlake.html"><b>Westlake 扩散语言模型</b><small>西湖心辰自研 · 并行思维链</small></a>
            <a href="models-duo.html"><b>Duo 双向世界模型</b><small>与蚂蚁技术研究院联合研发 · 全双工视听</small></a>
            <a href="index.html#models"><b>查看全部模型 →</b></a>
          </div>
        </div>
        <a href="research.html"><span>研究</span><span>→</span></a>
        <a href="news.html"><span>新闻</span><span>→</span></a>
        <a href="about.html"><span>关于我们</span><span>→</span></a>
        <a href="career.html"><span>加入我们</span><span>→</span></a>
      </nav>
    `;
  }

  /* ---------- 2. 注入全站统一页脚（PRD v3.4 §2.2 + 商务合作与服务支持弹窗） ---------- */
  function mountFooter() {
    const mount = document.getElementById('xc-footer-mount');
    if (!mount) return;
    const logo = getLogoSvg();
    mount.innerHTML = `
      <footer class="xc-footer">
        <div class="xc-ft-in">
          <div class="xc-ft-brand">
            <a href="index.html" aria-label="西湖心辰" data-xc-logo="1">${logo}</a>
            <div class="xc-ft-copy">
              <span>西湖心辰(杭州)科技有限公司</span><br>
              <span data-no-i18n="1">Copyright © www.xinchenai.com, All Rights Reserved</span>
              <span class="xc-ft-icp-wrap" data-no-i18n="1"><br><a class="xc-ft-icp" href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">浙ICP备2021033514号</a><br><a class="xc-ft-icp" href="https://beian.cac.gov.cn/" target="_blank" rel="noopener noreferrer">网信算备330106313612201230011号</a> · 西湖大模型内容生成算法</span>
            </div>
          </div>
          <div class="xc-ft-cols">
            <div class="xc-ft-col">
              <h4>模型与研究</h4>
              <a href="models-llada.html">LLaDA 系列</a>
              <a href="models-westlake.html">Westlake 系列</a>
              <a href="models-duo.html">Duo 世界模型</a>
              <a href="index.html#demo">能力演示</a>
              <a href="research.html">研究成果</a>
            </div>
            <div class="xc-ft-col">
              <h4>公司</h4>
              <a href="about.html">关于我们</a>
              <a href="news.html">新闻动态</a>
              <a href="career.html">加入我们</a>
            </div>
            <div class="xc-ft-col">
              <h4>联系与条款</h4>
              <div class="xc-ft-pop-wrap">
                <a href="#contact" data-ft-pop-trigger aria-expanded="false">商务合作</a>
                <div class="xc-ft-pop" role="dialog" aria-label="商务合作">
                  <div class="xc-ft-pop-row"><span class="xc-ft-pop-k">联系人</span><span class="xc-ft-pop-v">王宇</span></div>
                  <div class="xc-ft-pop-row"><span class="xc-ft-pop-k">商务邮箱</span><span class="xc-ft-pop-v"><a href="mailto:Seele@xinchenai.com" data-copy-email="Seele@xinchenai.com" data-no-i18n="1">Seele@xinchenai.com</a></span></div>
                </div>
              </div>
              <div class="xc-ft-pop-wrap">
                <a href="#support" data-ft-pop-trigger aria-expanded="false">服务与支持</a>
                <div class="xc-ft-pop xc-ft-pop-wide" role="dialog" aria-label="服务与支持">
                  <div class="xc-ft-pop-row"><span class="xc-ft-pop-k">工作时间</span><span class="xc-ft-pop-v">9:00-18:00（工作日）</span></div>
                  <div class="xc-ft-pop-row"><span class="xc-ft-pop-k">公司地址</span><span class="xc-ft-pop-v">浙江省杭州市西湖区云创镓谷研发中心6号楼6楼604室</span></div>
                </div>
              </div>
              <a href="privacy.html">隐私政策</a>
            </div>
          </div>
        </div>
      </footer>
    `;
  }

  /* ---------- 3. 绑定导航交互（悬停下拉 + 点击直跳 #models + 移动端折叠抽屉 + Escape 关闭） ---------- */
  function bindHeaderEvents() {
    const hdr = document.getElementById('hdr');
    if (!hdr) return;

    const dropWrap = document.getElementById('nvModelDrop');
    let closeModelDrop = () => {};
    if (dropWrap) {
      let closeTimer = null;
      const trig = dropWrap.querySelector('.nv-drop-trigger');
      const open = () => { clearTimeout(closeTimer); dropWrap.classList.add('open'); trig?.setAttribute('aria-expanded', 'true'); };
      const closeNow = () => { clearTimeout(closeTimer); dropWrap.classList.remove('open'); trig?.setAttribute('aria-expanded', 'false'); };
      const closeDelayed = () => { closeTimer = setTimeout(closeNow, 150); };
      closeModelDrop = closeNow;
      dropWrap.addEventListener('mouseenter', open);
      dropWrap.addEventListener('mouseleave', closeDelayed);
      dropWrap.addEventListener('focusin', open);
      dropWrap.addEventListener('focusout', (e) => { if (!dropWrap.contains(e.relatedTarget)) closeNow(); });
      document.addEventListener('click', (e) => { if (!dropWrap.contains(e.target)) closeNow(); });
    }

    const lsw = document.getElementById('lsw');
    let closeLang = () => {};
    if (lsw) {
      const btn = lsw.querySelector('.lsw-btn');
      const setLswOpen = (open) => {
        lsw.classList.toggle('open', open);
        btn?.setAttribute('aria-expanded', String(open));
      };
      closeLang = () => setLswOpen(false);
      btn?.addEventListener('click', (e) => {
        e.stopPropagation();
        setLswOpen(!lsw.classList.contains('open'));
      });
      lsw.querySelectorAll('.lsw-menu button').forEach(b => {
        b.addEventListener('click', () => {
          const lang = b.dataset.lang;
          setLswOpen(false);
          if (window.xcSetLang) window.xcSetLang(lang);
          else if (window.__setHomeLang) window.__setHomeLang(lang);
        });
      });
      document.addEventListener('click', (e) => { if (!lsw.contains(e.target)) setLswOpen(false); });
    }

    const burger = document.getElementById('nvBurger');
    const mob = document.getElementById('nvMobile');
    const mobBd = document.getElementById('nvMobileBackdrop');
    const setMobOpen = (open) => {
      if (!mob || !burger) return;
      mob.classList.toggle('open', open);
      mobBd?.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    };
    if (burger && mob) {
      burger.addEventListener('click', () => setMobOpen(!mob.classList.contains('open')));
      mobBd?.addEventListener('click', () => setMobOpen(false));
      mob.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMobOpen(false)));
    }
    const mobModGrp = document.getElementById('nvMobModels');
    const mobModBtn = mobModGrp?.querySelector('.nv-mob-toggle');
    mobModBtn?.addEventListener('click', () => {
      const open = mobModGrp.classList.toggle('open');
      mobModBtn.setAttribute('aria-expanded', String(open));
    });

    // 全局 Escape 键关闭所有浮层、下拉菜单、移动抽屉与弹窗
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      closeModelDrop();
      closeLang();
      if (mob?.classList.contains('open')) setMobOpen(false);
      document.querySelectorAll('.xc-modal-backdrop.open').forEach(m => {
        m.classList.remove('open');
        m.dispatchEvent(new CustomEvent('xc:modalclose'));
      });
    });

    const threshold = isHome ? window.innerHeight * 0.72 : 120;
    const onScroll = () => {
      hdr.classList.toggle('pbar', window.scrollY > threshold);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- 4. 全局 Toast & 真实降级剪贴板工具 ---------- */
  let toastEl = null, toastTimer = null;
  window.xcToast = function (msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'xc-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = window.xcT ? window.xcT(msg) : msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  };

  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (_) {
      return false;
    }
  }

  window.xcCopy = function (text, okMsg) {
    const done = (ok) => {
      if (ok) window.xcToast(okMsg || '已复制到剪贴板');
      else window.xcToast('当前环境无法自动复制，请手动复制：' + text);
    };
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => done(true)).catch(() => done(fallbackCopy(text)));
    } else {
      done(fallbackCopy(text));
    }
  };

  /* ---------- 5. 全局点击代理（页脚气泡卡片 / 文本与邮箱复制 / 真实分享） ---------- */
  function bindGlobalClicks() {
    const popWraps = Array.from(document.querySelectorAll('.xc-ft-pop-wrap'));
    const closeAllPops = (except) => {
      popWraps.forEach(w => {
        if (w === except) return;
        w.classList.remove('open');
        w.querySelector('[data-ft-pop-trigger]')?.setAttribute('aria-expanded', 'false');
      });
    };
    popWraps.forEach(wrap => {
      let leaveTimer = null;
      const trig = wrap.querySelector('[data-ft-pop-trigger]');
      trig?.addEventListener('click', (e) => {
        e.preventDefault();
        clearTimeout(leaveTimer);
        const willOpen = !wrap.classList.contains('open');
        closeAllPops(willOpen ? wrap : null);
        wrap.classList.toggle('open', willOpen);
        trig.setAttribute('aria-expanded', String(willOpen));
      });
      wrap.addEventListener('mouseenter', () => { clearTimeout(leaveTimer); });
      wrap.addEventListener('mouseleave', () => {
        if (!wrap.classList.contains('open')) return;
        leaveTimer = setTimeout(() => {
          wrap.classList.remove('open');
          trig?.setAttribute('aria-expanded', 'false');
        }, 160);
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllPops(null);
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.xc-ft-pop-wrap')) closeAllPops(null);
      const copyEl = e.target.closest('[data-copy-text]');
      if (copyEl) {
        e.preventDefault();
        const txt = copyEl.dataset.copyText;
        const msg = copyEl.dataset.copyMsg || '已复制到剪贴板';
        window.xcCopy(txt, msg);
        return;
      }
      const emailEl = e.target.closest('[data-copy-email]');
      if (emailEl) {
        e.preventDefault();
        const em = emailEl.dataset.copyEmail;
        const msg = window.xcLang === 'en' ? 'Email copied: ' + em : '已复制联系邮箱：' + em;
        window.xcCopy(em, msg);
        return;
      }
      const toastTrigger = e.target.closest('[data-toast]');
      if (toastTrigger) {
        e.preventDefault();
        window.xcToast(toastTrigger.dataset.toast);
        return;
      }
      const shareBtn = e.target.closest('[data-share]');
      if (shareBtn) {
        e.preventDefault();
        const mode = shareBtn.dataset.share;
        const relUrl = shareBtn.dataset.shareUrl;
        const shareUrl = relUrl ? new URL(relUrl, window.location.href).href : window.location.href;
        if (mode === 'copy') {
          window.xcCopy(shareUrl, '已复制当前页面链接');
        } else if (mode === 'wechat') {
          window.xcCopy(`${document.title} ${shareUrl}`, '已复制标题与链接，可直接粘贴到微信分享');
        } else if (mode === 'x') {
          const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(document.title)}&url=${encodeURIComponent(shareUrl)}`;
          window.open(tweetUrl, '_blank', 'noopener,noreferrer');
        } else {
          window.xcCopy(shareUrl, '已复制分享链接');
        }
      }
    });
  }

  /* ---------- 6. 滚动显现观察器 (.rv) — 零滚动强同步回流 ---------- */
  function initReveals() {
    const els = Array.from(document.querySelectorAll('.rv'));
    if (!els.length) return;
    if (prefersReduced() || !('IntersectionObserver' in window)) {
      els.forEach(el => el.classList.add('in'));
      return;
    }
    const checkInitial = () => {
      const vh = window.innerHeight || 900;
      els.forEach(el => {
        if (el.classList.contains('in')) return;
        const r = el.getBoundingClientRect();
        if (r.top < vh + 80 && r.bottom > -40) el.classList.add('in');
      });
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.01, rootMargin: '80px 0px 80px 0px' });
    els.forEach(el => io.observe(el));
    checkInitial();
    window.addEventListener('hashchange', () => setTimeout(checkInitial, 80));
  }

  /* ---------- 7. Scroll-Spy 左侧粘性目录（研究详情 / 新闻详情） ---------- */
  function initScrollSpy() {
    const links = Array.from(document.querySelectorAll('.toc-link[href^="#"]'));
    if (!links.length) return;
    const targets = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    if (!targets.length) return;
    const update = () => {
      let curIdx = 0;
      const y = window.scrollY + 150;
      targets.forEach((sec, i) => {
        if (sec.offsetTop <= y) curIdx = i;
      });
      links.forEach((a, i) => a.classList.toggle('active', i === curIdx));
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }
  window.xcInitScrollSpy = initScrollSpy;

  /* ---------- 8. 全页顶视物理水波（兼容 prefers-reduced-motion 与后台休眠） ---------- */
  function initPageWater() {
    if (prefersReduced()) return;
    const cv = document.getElementById('pgWater');
    if (!cv || cv.dataset.inited) return;
    cv.dataset.inited = '1';
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const cell = 4;
    const tint = [190, 204, 226], shade = [80, 98, 130], HA = 122, SA = 98;
    const SKIP = '.xc-footer, .nv, .ink-hero, .rs-papers, .ab-sec.soft, .rs-featured, .rs-card, .sch-lead, .sch-mini, .paper-row, .nw-featured, .nw-card, .founder-box, .logo-tile, .uni-tile, .pt-tile, .partner-tile, .cul-card, .culture-card, .job-side, .job-card, .hr-bar, .md-card, .md-metric, .md-stage, .md-sw-card, .art-cover-box, .nd-cover, .rel-card, .pn-card, .rd-code-box, .xc-modal, .pr-card';
    const WALL_SEL = '.xc-footer, .rs-papers, .ab-sec.soft, .rs-featured, .rs-card, .sch-lead, .paper-row, .nw-featured, .nw-card, .founder-box, .pt-tile, .job-side, .job-card, .hr-bar, .md-card, .md-metric, .md-stage, .md-sw-card, .art-cover-box, .nd-cover, .rel-card, .pn-card, .pr-card';
    const heroEl = document.querySelector('.ink-hero');
    const earthWrap = document.querySelector('[data-dot-earth]');

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

    let gw = 2, gh = 2, A, Bf, img, earthAttenGrid;
    let raf = 0, quiet = 99, lx = null, ly = 0, lastY = window.scrollY, acc = 0, live = false, isDown = false;
    let wallRects = [], earthState = null;

    const updateEarthState = () => {
      if (!earthWrap) { earthState = null; return; }
      const r = earthWrap.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.bottom < -60 || r.top > vh + 60 || r.width < 10) { earthState = null; return; }
      const scale = Math.max(0.55, r.width / 1920);
      const R = 3182 * scale;
      const cx = r.left + r.width * 0.5;
      const topPad = 14;
      const topY = r.top + topPad;
      const cy = topY + R;
      const k = Math.max(0.95, scale);
      const fadeStart = topY + 332 * k;
      const fadeFull = fadeStart + 230 * k;
      earthState = { left: r.left, top: r.top, topY, R, cx, cy, scale, fadeStart, fadeFull };
    };

    const earthAttenAtViewport = (vx, vy) => {
      if (!earthState) return 0;
      const { R, cx, cy, fadeStart, fadeFull } = earthState;
      const dx = vx - cx;
      const rimY = cy - Math.sqrt(Math.max(0, R * R - dx * dx));
      if (vy <= rimY - 14 || vy >= fadeFull) return 0;
      const topRamp = sm(rimY - 14, rimY + 2, vy);
      const botKeep = vy <= fadeStart ? 1 : (1 - sm(fadeStart, fadeFull, vy));
      return topRamp * botKeep;
    };

    const refreshEarthMask = () => {
      updateEarthState();
      if (!earthAttenGrid) return;
      if (!earthState) { earthAttenGrid.fill(1); return; }
      const { R, cx, cy, fadeStart, fadeFull } = earthState;
      const colRimY = new Float32Array(gw);
      for (let x = 0; x < gw; x++) {
        const dx = x * cell - cx;
        colRimY[x] = cy - Math.sqrt(Math.max(0, R * R - dx * dx));
      }
      for (let y = 0; y < gh; y++) {
        const vy = y * cell - acc;
        const row = y * gw;
        if (vy >= fadeFull) { earthAttenGrid.fill(1, row, row + gw); continue; }
        const botKeep = vy <= fadeStart ? 1 : (1 - sm(fadeStart, fadeFull, vy));
        for (let x = 0; x < gw; x++) {
          const rimY = colRimY[x];
          if (vy <= rimY - 14) { earthAttenGrid[row + x] = 1; continue; }
          const topRamp = sm(rimY - 14, rimY + 2, vy);
          earthAttenGrid[row + x] = 1 - topRamp * botKeep;
        }
      }
    };

    const refreshWalls = () => {
      const vh = window.innerHeight;
      wallRects = [];
      document.querySelectorAll(WALL_SEL).forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -16 || r.top > vh + 16 || r.width < 1 || r.height < 1) return;
        const x0 = Math.max(0, Math.floor(r.left / cell));
        const x1 = Math.min(gw - 1, Math.ceil(r.right / cell));
        const y0 = Math.max(0, Math.floor((r.top + acc) / cell));
        const y1 = Math.min(gh - 1, Math.ceil((r.bottom + acc) / cell));
        if (x1 > x0 && y1 > y0) wallRects.push([x0, y0, x1, y1]);
      });
      refreshEarthMask();
    };

    const clearInsideWalls = () => {
      for (let w = 0; w < wallRects.length; w++) {
        const [x0, y0, x1, y1] = wallRects[w];
        for (let y = y0; y <= y1; y++) {
          const row = y * gw;
          A.fill(0, row + x0, row + x1 + 1);
          Bf.fill(0, row + x0, row + x1 + 1);
        }
      }
    };

    const size = () => {
      gw = Math.ceil(window.innerWidth / cell) + 1;
      gh = Math.ceil(window.innerHeight / cell) + 3;
      cv.width = gw; cv.height = gh;
      cv.style.width = gw * cell + 'px';
      cv.style.height = gh * cell + 'px';
      A = new Float32Array(gw * gh);
      Bf = new Float32Array(gw * gh);
      earthAttenGrid = new Float32Array(gw * gh);
      earthAttenGrid.fill(1);
      img = ctx.createImageData(gw, gh);
      live = false;
      refreshWalls();
    };
    size();
    window.addEventListener('resize', size);

    const shift = n => {
      for (const F of [A, Bf]) {
        if (Math.abs(n) >= gh) { F.fill(0); continue; }
        if (n > 0) { F.copyWithin(0, n * gw); F.fill(0, (gh - n) * gw); }
        else { F.copyWithin(-n * gw, 0, (gh + n) * gw); F.fill(0, 0, -n * gw); }
      }
    };

    const heroEdge = () => {
      if (!heroEl) return -200;
      const b = heroEl.getBoundingClientRect().bottom;
      if (!heroEl.classList.contains('has-webgl')) return b;
      const extMid = parseFloat(heroEl.dataset.glFadeMid);
      return b + (isFinite(extMid) ? extMid : 120);
    };
    const place = () => {
      cv.style.transform = `translate3d(0,${(-acc).toFixed(2)}px,0)`;
      const e = heroEdge() + acc;
      const m = e < -160 ? 'none' : `linear-gradient(to bottom,transparent ${(e - 28).toFixed(0)}px,#000 ${(e + 56).toFixed(0)}px)`;
      cv.style.webkitMaskImage = m;
      cv.style.maskImage = m;
    };
    window.addEventListener('scroll', () => {
      const y = window.scrollY; acc += y - lastY; lastY = y;
      const n = Math.trunc(acc / cell);
      if (n) { if (live) shift(n); acc -= n * cell; }
      place();
      if (live) refreshWalls();
    }, { passive: true });
    window.addEventListener('resize', place);
    place();
    requestAnimationFrame(place);

    const drop = (x, y, str) => {
      const cx = x / cell, cy = y / cell, R = 2.4;
      for (let j = Math.max(1, Math.floor(cy - R)); j <= Math.min(gh - 2, Math.ceil(cy + R)); j++) {
        for (let i = Math.max(1, Math.floor(cx - R)); i <= Math.min(gw - 2, Math.ceil(cx + R)); i++) {
          const d = Math.hypot(i - cx, j - cy);
          if (d < R) A[j * gw + i] += str * (1 - d / R) * (1 - d / R);
        }
      }
    };

    const step = () => {
      for (let y = 1; y < gh - 1; y++) {
        let i = y * gw + 1;
        for (let x = 1; x < gw - 1; x++, i++) {
          Bf[i] = ((A[i - 1] + A[i + 1] + A[i - gw] + A[i + gw]) * .5 - Bf[i]) * .984;
        }
      }
      const t = A; A = Bf; Bf = t;
      clearInsideWalls();
    };

    const render = () => {
      const d = img.data; let mx = 0;
      for (let y = 1; y < gh - 1; y++) {
        for (let x = 1; x < gw - 1; x++) {
          const i = y * gw + x, o = i * 4;
          const sx = A[i + 1] - A[i - 1], sy = A[i + gw] - A[i - gw];
          const em = earthAttenGrid[i];
          let l = sx * .6 + sy * .9;
          const v = Math.abs(A[i]);
          if (v > mx) mx = v;
          if (em <= 0.005) { d[o + 3] = 0; continue; }
          if (l > 0) {
            l = Math.min(1, l);
            d[o] = tint[0]; d[o + 1] = tint[1]; d[o + 2] = tint[2]; d[o + 3] = l * HA * em;
          } else {
            l = Math.min(1, -l);
            d[o] = shade[0]; d[o + 1] = shade[1]; d[o + 2] = shade[2]; d[o + 3] = l * SA * em;
          }
        }
      }
      ctx.putImageData(img, 0, 0);
      return mx;
    };

    const loop = () => {
      raf = 0; step(); step();
      const mx = render();
      quiet = mx < .004 ? quiet + 1 : 0;
      if (quiet < 40 && !document.hidden) raf = requestAnimationFrame(loop);
      else { ctx.clearRect(0, 0, gw, gh); A.fill(0); Bf.fill(0); live = false; }
    };

    window.addEventListener('pointerdown', (e) => {
      isDown = true;
      if (e.clientY < heroEdge() - 10 || (e.target.closest && e.target.closest(SKIP))) return;
      if (!live) refreshWalls();
      const eAtt = earthAttenAtViewport(e.clientX, e.clientY);
      if (eAtt > 0.94) return;
      drop(e.clientX, e.clientY + acc, 1.5 * (1 - eAtt));
      clearInsideWalls();
      quiet = 0; live = true;
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    window.addEventListener('pointerup', () => { isDown = false; }, { passive: true });
    window.addEventListener('pointermove', (e) => {
      const x = e.clientX, y = e.clientY + acc;
      if (e.clientY < heroEdge() - 12 || (e.target.closest && e.target.closest(SKIP))) { lx = null; return; }
      if (!live) refreshWalls();
      const eAtt = earthAttenAtViewport(e.clientX, e.clientY);
      if (eAtt > 0.94) { lx = null; return; }
      if (lx === null) { lx = x; ly = y; }
      const dist = Math.hypot(x - lx, y - ly);
      const n = Math.max(1, Math.ceil(dist / (cell * 1.5)));
      const boost = isDown ? 1.45 : 1.0;
      const str = clamp(dist * .035, .25, 1.6) * boost * (1 - eAtt);
      for (let s = 1; s <= n; s++) {
        drop(lx + (x - lx) * s / n, ly + (y - ly) * s / n, str / Math.sqrt(n) * 1.4);
      }
      clearInsideWalls();
      lx = x; ly = y; quiet = 0; live = true;
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    document.addEventListener('pointerleave', () => { lx = null; isDown = false; });
  }

  /* ---------- 动态更新详情页 SEO / Open Graph / Twitter 元信息 ---------- */
  window.xcSetSeo = function ({ title, description, url, image } = {}) {
    const setMeta = (attr, key, val) => {
      if (!val) return;
      let el = document.head.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', val);
    };
    if (title) {
      document.title = title;
      setMeta('property', 'og:title', title);
      setMeta('name', 'twitter:title', title);
    }
    if (description) {
      setMeta('name', 'description', description);
      setMeta('property', 'og:description', description);
      setMeta('name', 'twitter:description', description);
    }
    if (url) {
      setMeta('property', 'og:url', url);
      const canon = document.head.querySelector('link[rel="canonical"]');
      if (canon) canon.setAttribute('href', url);
    }
    if (image) {
      const absImg = /^https?:\/\//i.test(image) ? image : `https://xinchenai.com/${String(image).replace(/^\.?\//, '')}`;
      setMeta('property', 'og:image', absImg);
      setMeta('name', 'twitter:image', absImg);
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    mountHeader();
    mountFooter();
    bindHeaderEvents();
    bindGlobalClicks();
    if (window.xcRefreshLang) window.xcRefreshLang();
    syncBrandLogos();
    window.addEventListener('xc:langchange', syncBrandLogos);
    initReveals();
    initScrollSpy();
    if (!isHome) initPageWater();
  });
})();
