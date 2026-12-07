/* ==========================================================================
   西湖心辰模型页 — 沉浸式多特性抽象视觉轮播 Banner 引擎
   设计特点：
   - 每个核心特性对应独立的抽象符号光学视觉世界（实时 Retina 60fps 光学体积渲染 + 鼠标视差）：
     1. parallel      并行思维链：七层等轴透视钴蓝光带并行展开，脉冲信号跨路径同步演进
     2. bidirectional 双向全局建模：左右双股对称折射弧波相向交汇，于中心焦平面消除冲突达成共振
     3. refinement    多轮原地修正：外围柔和噪声微光周期性向内收束，凝结为锐利多面体同心光学晶核
   - 支持左右玻璃箭头切换、底部三特性联动切换条、键盘左右键、触控滑动与悬停暂停自动轮播
   ========================================================================== */
(function () {
  'use strict';

  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  function drawSceneParallel(ctx, W, H, t, px, py) {
    // 1. 深邃午夜钴蓝光学基底
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#04091b');
    bg.addColorStop(0.55, '#071333');
    bg.addColorStop(1, '#091b47');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const cx = W * 0.64 + px * 26;
    const cy = H * 0.46 + py * 16;

    // 体积氛围光晕
    const g1 = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(W, H) * 0.62);
    g1.addColorStop(0, 'rgba(37, 99, 235, 0.42)');
    g1.addColorStop(0.45, 'rgba(0, 72, 255, 0.18)');
    g1.addColorStop(1, 'rgba(4, 9, 27, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    // 7 条并行思维链光带（同时横向展开并向右侧汇聚成并行思维扇面）
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lanes = 7;
    const xStart = W * 0.14 + px * 10;
    const xEnd = W * 0.98 + px * 32;
    const pulseX = (t * 0.24) % 1; // 同步跨所有并行通道推进的光脉冲（象征同一轮次并行推理）

    for (let i = 0; i < lanes; i++) {
      const norm = (i / (lanes - 1)) - 0.5; // -0.5 .. 0.5
      const y0 = cy + norm * H * 0.68;
      const y1 = cy + norm * H * 0.56 + Math.sin(t * 0.7 + i * 0.6) * 10;
      const ctrlX = (xStart + xEnd) * 0.52;
      const ctrlY = cy + norm * H * 0.86 + Math.cos(t * 0.65 + i * 0.9) * 14;

      // 宽玻璃折射光带
      const bandGrad = ctx.createLinearGradient(xStart, y0, xEnd, y1);
      bandGrad.addColorStop(0, 'rgba(0, 72, 255, 0)');
      bandGrad.addColorStop(0.28, `rgba(37, 99, 235, ${(0.18 - Math.abs(norm) * 0.16).toFixed(3)})`);
      bandGrad.addColorStop(0.66, `rgba(96, 165, 250, ${(0.34 - Math.abs(norm) * 0.22).toFixed(3)})`);
      bandGrad.addColorStop(1, 'rgba(147, 197, 253, 0.04)');

      ctx.strokeStyle = bandGrad;
      ctx.lineWidth = 18 - Math.abs(norm) * 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xStart, y0);
      ctx.quadraticCurveTo(ctrlX, ctrlY, xEnd, y1);
      ctx.stroke();

      // 细锐光学棱线
      const lineGrad = ctx.createLinearGradient(xStart, y0, xEnd, y1);
      lineGrad.addColorStop(0, 'rgba(147, 197, 253, 0)');
      lineGrad.addColorStop(0.35, 'rgba(147, 197, 253, 0.42)');
      lineGrad.addColorStop(0.72, 'rgba(219, 234, 254, 0.72)');
      lineGrad.addColorStop(1, 'rgba(96, 165, 250, 0.08)');
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(xStart, y0);
      ctx.quadraticCurveTo(ctrlX, ctrlY, xEnd, y1);
      ctx.stroke();

      // 同一轮次跨 7 条并行路径同步亮起的推理节点
      for (let k = 0; k < 2; k++) {
        const u = (pulseX + k * 0.5 + i * 0.012) % 1;
        const omt = 1 - u;
        const nx = omt * omt * xStart + 2 * omt * u * ctrlX + u * u * xEnd;
        const ny = omt * omt * y0 + 2 * omt * u * ctrlY + u * u * y1;
        const env = Math.sin(u * Math.PI);
        const ng = ctx.createRadialGradient(nx, ny, 0.5, nx, ny, 22);
        ng.addColorStop(0, `rgba(224, 242, 254, ${(0.85 * env).toFixed(3)})`);
        ng.addColorStop(0.35, `rgba(59, 130, 246, ${(0.45 * env).toFixed(3)})`);
        ng.addColorStop(1, 'rgba(0, 72, 255, 0)');
        ctx.fillStyle = ng;
        ctx.beginPath();
        ctx.arc(nx, ny, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 纵向同步扫描波面（象征同轮并行计算切面）
    const scanX = xStart + pulseX * (xEnd - xStart);
    const scanG = ctx.createLinearGradient(scanX - 42, 0, scanX + 42, 0);
    scanG.addColorStop(0, 'rgba(59, 130, 246, 0)');
    scanG.addColorStop(0.5, `rgba(147, 197, 253, ${(0.16 * Math.sin(pulseX * Math.PI)).toFixed(3)})`);
    scanG.addColorStop(1, 'rgba(59, 130, 246, 0)');
    ctx.fillStyle = scanG;
    ctx.fillRect(scanX - 42, 0, 84, H);

    ctx.restore();
  }

  function drawSceneBidirectional(ctx, W, H, t, px, py) {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#04091a');
    bg.addColorStop(0.5, '#071436');
    bg.addColorStop(1, '#040c24');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const cx = W * 0.62 + px * 24;
    const cy = H * 0.47 + py * 16;

    // 中心双向交汇焦平面光辉
    const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(W, H) * 0.52);
    core.addColorStop(0, 'rgba(147, 197, 253, 0.44)');
    core.addColorStop(0.22, 'rgba(37, 99, 235, 0.34)');
    core.addColorStop(0.58, 'rgba(0, 72, 255, 0.10)');
    core.addColorStop(1, 'rgba(4, 9, 26, 0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 左右两组对称相向的玻璃折射波弧（前文 + 后文双向涌向全局焦平面）
    const arcs = 11;
    for (let side of [-1, 1]) {
      for (let i = 0; i < arcs; i++) {
        const k = (i + 1) / arcs;
        const radX = W * (0.09 + k * 0.34);
        const radY = H * (0.14 + k * 0.44);
        const shift = side * (W * 0.16 * (1 - k * 0.55));
        const ox = cx + shift;
        const wave = Math.sin(t * 1.15 - k * 3.8 * side) * 6;
        const alpha = (0.42 - k * 0.28) * (0.78 + 0.22 * Math.sin(t * 1.4 - k * 4.5));

        ctx.strokeStyle = i % 3 === 0
          ? `rgba(191, 219, 254, ${(alpha * 1.15).toFixed(3)})`
          : `rgba(59, 130, 246, ${(alpha * 0.95).toFixed(3)})`;
        ctx.lineWidth = i % 3 === 0 ? 1.7 : 1.05;
        ctx.beginPath();
        const a0 = side < 0 ? -Math.PI * 0.44 : Math.PI * 0.56;
        const a1 = side < 0 ? Math.PI * 0.44 : Math.PI * 1.44;
        ctx.ellipse(ox + wave * side, cy, radX, radY, 0, a0, a1);
        ctx.stroke();
      }
    }

    // 双向交织连贯光流（两股相反相位余弦场在中心共振叠加）
    for (let s = 0; s < 5; s++) {
      const amp = H * (0.05 + s * 0.032);
      const dir = s % 2 === 0 ? 1 : -1;
      const g = ctx.createLinearGradient(W * 0.15, cy, W * 0.98, cy);
      g.addColorStop(0, 'rgba(37, 99, 235, 0)');
      g.addColorStop(0.52, s === 0 ? 'rgba(224, 242, 254, 0.72)' : 'rgba(96, 165, 250, 0.32)');
      g.addColorStop(1, 'rgba(37, 99, 235, 0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = s === 0 ? 2.0 : 1.1;
      ctx.beginPath();
      for (let x = W * 0.12; x <= W; x += 6) {
        const u = (x - cx) / (W * 0.42);
        const env = Math.exp(-u * u * 1.5);
        const y = cy + Math.sin(u * 4.6 - t * 1.6 * dir + s * 1.1) * amp * env;
        if (x === W * 0.12) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // 中心全局共振竖轴微芒
    const axis = ctx.createLinearGradient(cx, cy - H * 0.38, cx, cy + H * 0.38);
    axis.addColorStop(0, 'rgba(147, 197, 253, 0)');
    axis.addColorStop(0.5, 'rgba(224, 242, 254, 0.55)');
    axis.addColorStop(1, 'rgba(147, 197, 253, 0)');
    ctx.strokeStyle = axis;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - H * 0.38);
    ctx.lineTo(cx, cy + H * 0.38);
    ctx.stroke();

    ctx.restore();
  }

  function drawSceneRefinement(ctx, W, H, t, px, py) {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#04091b');
    bg.addColorStop(0.55, '#081538');
    bg.addColorStop(1, '#050d24');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const cx = W * 0.65 + px * 24;
    const cy = H * 0.47 + py * 16;
    const R = Math.min(W, H) * 0.40;

    // 周期性去噪收敛脉冲（0 = 柔和散景噪声, 1 = 锐利水晶晶核）
    const focus = 0.5 + 0.5 * Math.sin(t * 0.95);

    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, R * 1.9);
    glow.addColorStop(0, `rgba(147, 197, 253, ${(0.34 + focus * 0.22).toFixed(3)})`);
    glow.addColorStop(0.32, 'rgba(0, 72, 255, 0.26)');
    glow.addColorStop(0.7, 'rgba(15, 23, 42, 0.05)');
    glow.addColorStop(1, 'rgba(4, 9, 27, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 外圈柔焦散景粒子 -> 向内收敛对齐至同心多面晶体环
    const count = 84;
    for (let i = 0; i < count; i++) {
      const ring = i % 3;
      const baseA = (i / count) * Math.PI * 2 + t * (0.14 - ring * 0.04) * (ring % 2 === 0 ? 1 : -1);
      const targetR = R * (0.42 + ring * 0.26);
      const jitterR = (hash(i * 5.7) - 0.5) * R * 0.68 * (1 - focus * 0.72);
      const jitterA = (hash(i * 9.1) - 0.5) * 0.55 * (1 - focus * 0.78);
      const r = targetR + jitterR;
      const a = baseA + jitterA;
      const x = cx + Math.cos(a) * r * 1.24;
      const y = cy + Math.sin(a) * r * 0.76;
      const pr = 1.6 + (1 - focus) * (2.5 + hash(i * 3.1) * 4.5);
      const op = 0.22 + focus * 0.58;
      const pg = ctx.createRadialGradient(x, y, 0.2, x, y, pr * 2.4);
      pg.addColorStop(0, `rgba(219, 234, 254, ${op.toFixed(3)})`);
      pg.addColorStop(0.5, `rgba(59, 130, 246, ${(op * 0.45).toFixed(3)})`);
      pg.addColorStop(1, 'rgba(0, 72, 255, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(x, y, pr * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 多层同心玻璃折射环（由外圈柔雾到核心锐利）
    for (let k = 0; k < 5; k++) {
      const f = (k + 1) / 5;
      const rx = R * (0.28 + f * 0.88);
      const ry = R * (0.19 + f * 0.58);
      const tilt = -0.22 + k * 0.09 + Math.sin(t * 0.5 + k) * 0.04;
      const crisp = (1 - f * 0.68) * (0.45 + focus * 0.55);

      ctx.strokeStyle = k < 2
        ? `rgba(219, 234, 254, ${(crisp * 0.85).toFixed(3)})`
        : `rgba(96, 165, 250, ${(crisp * 0.52).toFixed(3)})`;
      ctx.lineWidth = k < 2 ? 1.8 : 1.0 + (1 - focus) * 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, tilt, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 核心锐利几何八面晶核（收敛瞬间绽放清澈折光）
    const coreR = R * (0.26 + focus * 0.05);
    const rot = t * 0.22;
    const pts = [];
    for (let v = 0; v < 6; v++) {
      const a = rot + (v * Math.PI) / 3;
      pts.push([cx + Math.cos(a) * coreR * 1.12, cy + Math.sin(a) * coreR * 0.86]);
    }
    ctx.strokeStyle = `rgba(224, 242, 254, ${(0.35 + focus * 0.55).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.closePath();
    ctx.stroke();
    // 内部结晶折射棱线
    ctx.strokeStyle = `rgba(147, 197, 253, ${(0.18 + focus * 0.32).toFixed(3)})`;
    ctx.lineWidth = 0.85;
    for (let v = 0; v < 3; v++) {
      ctx.beginPath();
      ctx.moveTo(pts[v][0], pts[v][1]);
      ctx.lineTo(pts[v + 3][0], pts[v + 3][1]);
      ctx.stroke();
    }

    ctx.restore();
  }

  const RENDERERS = {
    parallel: drawSceneParallel,
    bidirectional: drawSceneBidirectional,
    refinement: drawSceneRefinement
  };

  function mountFeatureCarousel(root) {
    if (!root) return;
    const slides = Array.from(root.querySelectorAll('.md-fcar-slide'));
    const tabs = Array.from(root.querySelectorAll('.md-fcar-tab'));
    const prevBtn = root.querySelector('.md-fcar-prev');
    const nextBtn = root.querySelector('.md-fcar-next');
    const stage = root.querySelector('.md-fcar-stage');
    if (!slides.length) return;

    const INTERVAL = 6500;
    let cur = 0;
    let paused = false;
    let elapsed = 0;
    let lastTs = performance.now();
    let ptrX = 0, ptrY = 0, tgtX = 0, tgtY = 0;

    // 为每张 Slide 准备高分 Retina Canvas
    const slideCanvases = slides.map(sl => {
      const cv = sl.querySelector('canvas.md-fcar-canvas');
      const mode = cv ? cv.dataset.scene : null;
      return { sl, cv, ctx: cv ? cv.getContext('2d') : null, mode, w: 960, h: 440 };
    });

    function resizeAll() {
      if (!stage) return;
      const r = stage.getBoundingClientRect();
      if (r.width < 20 || r.height < 20) return;
      slideCanvases.forEach(item => {
        if (!item.cv || !item.ctx) return;
        item.w = r.width;
        item.h = r.height;
        item.cv.width = Math.round(r.width * DPR);
        item.cv.height = Math.round(r.height * DPR);
        item.ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      });
    }
    resizeAll();
    if ('ResizeObserver' in window) new ResizeObserver(resizeAll).observe(stage);
    else window.addEventListener('resize', resizeAll);

    function applyActive(idx) {
      cur = (idx + slides.length) % slides.length;
      elapsed = 0;
      slides.forEach((sl, i) => {
        const on = i === cur;
        sl.classList.toggle('is-active', on);
        sl.setAttribute('aria-hidden', on ? 'false' : 'true');
      });
      tabs.forEach((tb, i) => {
        const on = i === cur;
        tb.classList.toggle('is-active', on);
        tb.setAttribute('aria-selected', on ? 'true' : 'false');
        const bar = tb.querySelector('.md-fcar-prog i');
        if (bar) bar.style.transform = 'scaleX(0)';
      });
    }

    prevBtn?.addEventListener('click', () => applyActive(cur - 1));
    nextBtn?.addEventListener('click', () => applyActive(cur + 1));
    tabs.forEach((tb, i) => tb.addEventListener('click', () => applyActive(i)));

    root.addEventListener('mouseenter', () => { paused = true; });
    root.addEventListener('mouseleave', () => { paused = false; tgtX = 0; tgtY = 0; lastTs = performance.now(); });
    root.addEventListener('focusin', () => { paused = true; });
    root.addEventListener('focusout', () => { paused = false; lastTs = performance.now(); });

    stage?.addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect();
      tgtX = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      tgtY = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
    });

    root.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); applyActive(cur - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); applyActive(cur + 1); }
    });

    let touchX0 = null;
    stage?.addEventListener('touchstart', e => {
      if (e.touches && e.touches[0]) touchX0 = e.touches[0].clientX;
    }, { passive: true });
    stage?.addEventListener('touchend', e => {
      if (touchX0 === null || !e.changedTouches || !e.changedTouches[0]) return;
      const dx = e.changedTouches[0].clientX - touchX0;
      touchX0 = null;
      if (Math.abs(dx) > 42) applyActive(dx > 0 ? cur - 1 : cur + 1);
    }, { passive: true });

    let inView = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        inView = es[0].isIntersecting;
        lastTs = performance.now();
      }, { threshold: 0.08 }).observe(root);
    }

    function tick(now) {
      requestAnimationFrame(tick);
      const dt = Math.min(0.1, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      if (!inView) return;

      ptrX += (tgtX - ptrX) * 0.08;
      ptrY += (tgtY - ptrY) * 0.08;

      if (!paused) {
        elapsed += dt * 1000;
        const ratio = Math.min(1, elapsed / INTERVAL);
        const bar = tabs[cur]?.querySelector('.md-fcar-prog i');
        if (bar) bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
        if (elapsed >= INTERVAL) applyActive(cur + 1);
      }

      const t = now * 0.001;
      // 渲染当前与正在淡出的光学画布
      slideCanvases.forEach((item, i) => {
        if (!item.ctx || !item.mode) return;
        const opacity = i === cur ? 1 : parseFloat(getComputedStyle(item.sl).opacity || '0');
        if (opacity <= 0.01) return;
        const fn = RENDERERS[item.mode];
        if (fn) fn(item.ctx, item.w, item.h, t, ptrX, ptrY);
      });
    }

    applyActive(0);
    // 首帧立即绘制所有 3 张画布避免切换闪黑
    slideCanvases.forEach(item => {
      const fn = item.ctx && RENDERERS[item.mode];
      if (fn) fn(item.ctx, item.w, item.h, 0.4, 0, 0);
    });
    requestAnimationFrame(tick);
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-model-carousel]').forEach(mountFeatureCarousel);
  });
})();
