/* ==========================================================================
   西湖十景 · 子页水墨分层视差 + 3D 透视水面波纹引擎（去飞鸟与机器视觉 HUD）
   适用页面：
   - 研究页 /research.html：苏堤春晓（双柳浅滩 + 摇橹轻舟 + 垂柳弹性拂动）
   - 新闻页 /news.html    ：曲院风荷（分层视差 + 湛碧楼 + 风荷轻曳）
   - 关于页 /about.html   ：断桥残雪（右山保俶塔 + 左岸断桥白堤）
   保留核心能力：
   1. 首页同源 WebGL2 湖面水波与倒映仿真（及 2D 透视水面波纹回退）
   2. 鼠标左右移动分层视差位移 + 垂柳/风荷弹簧阻尼 + 轻舟微漾
   3. 视觉动效始终全开启，不受系统减少动态设置限制
   ========================================================================== */
(function () {
  'use strict';

  /* 与首页 home-kv-webgl.js 一致的 3D 湖面透视投影参数 */
  const FOCAL = 1.2;
  const CAM_H = 1.0;
  const LAKE_PAR = 0.144;
  const SIM_N = 240;
  const SIM_X0 = -8.5;
  const SIM_Z0 = 1.05;
  const SIM_SIZE = 17.0;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

  /* ---------- 1. 西湖三景构图与 WebGL 水面配置 ---------- */
  const SCENE_CFG = {
    sudi: {
      stageScale: 1.0,
      waterline: 450 / 660,
      webgl: {
        paintW: 1920,
        paintH: 660,
        paper: [0.933, 0.934, 0.945],
        shorePaper: [0.988, 0.988, 0.988],
        water: [0.804, 0.816, 0.818],
        reflScale: 1.42,
        simX0: -11.5,
        simZ0: 1.6,
        simSize: 23.0,
        shoreBankIdx: 5,
        shoreBankFadeY: 468 / 660,
        layers: [
          { src: 'assets/scenes/sudi/l1a_left_mt.png',      x: 0,    y: 148, w: 920,  h: 408, px: 8,  opacity: 1.0, edgeL: true },
          { src: 'assets/scenes/sudi/l1b_right_mt.png',     x: 908,  y: 120, w: 1012, h: 310, px: 10, opacity: 1.0, edgeR: true },
          { src: 'assets/scenes/sudi/l1d_left_mid_mt.png',  x: 0,    y: 216, w: 644,  h: 396, px: 16, opacity: 1.0, edgeL: true },
          { src: 'assets/scenes/sudi/l1e_right_mid_mt.png', x: 1232, y: 200, w: 688,  h: 460, px: 18, opacity: 1.0, edgeR: true },
          { src: 'assets/scenes/sudi/l2_left_willow.png',   x: 0,    y: 240, w: 855,  h: 292, px: 14, opacity: 1.0 },
          { src: 'assets/scenes/sudi/l3_double_willow.png', x: 1356, y: 216, w: 600,  h: 300, px: 24, opacity: 0.50 }
        ],
        mists: [
          { after: 1, y: 200, h: 460, stop: 0.4348, r: 0.988, g: 0.988, b: 0.988, a: 1.0 },
          { after: 3, y: 282, h: 378, stop: 0.3200, r: 0.988, g: 0.988, b: 0.988, a: 1.0 }
        ],
        boat: {
          src: 'assets/scenes/sudi/l5a_boat.png',
          startU: 0.2005,
          waterlineY: 505,
          hullW: 232,
          hullH: 25,
          speed: 0.0048,
          px: 18
        }
      }
    },
    quyuan: {
      stageScale: 1.0,
      waterline: 629 / 660,
      webgl: {
        paintW: 1920,
        paintH: 660,
        paper: [0.933, 0.934, 0.945],
        shorePaper: [0.988, 0.988, 0.988],
        water: [0.804, 0.816, 0.818],
        reflScale: 1.55,
        shoreMistMin: 0.86,
        shoreMistMax: 0.96,
        shoreMistDecay: 0.025,
        extRatio: 0.66,
        extMin: 310,
        extMax: 435,
        fadeAboveBottom: -0.14,
        ezAboveBottom: -0.14,
        pgWaterHandover: 0.65,
        simX0: -11.5,
        simZ0: 1.5,
        simSize: 23.0,
        layers: [
          { src: 'assets/scenes/sudi/l1a_left_mt.png',           x: 0,    y: 148, w: 920,  h: 408, px: 8,  opacity: 0.88, edgeL: true, reflBoost: 2.95 },
          { src: 'assets/scenes/sudi/l1b_right_mt.png',          x: 908,  y: 120, w: 1012, h: 310, px: 10, opacity: 0.88, edgeR: true, reflBoost: 2.95 },
          { src: 'assets/scenes/quyuan/l1d_left_mid_mt.png',     x: 48,   y: 192, w: 1200, h: 400, px: 14, opacity: 1.0,  reflBoost: 2.85 },
          { src: 'assets/scenes/quyuan/l1e_right_mid_mt.png',    x: 1160, y: 210, w: 760,  h: 450, px: 16, opacity: 1.0,  edgeR: true, reflBoost: 2.85 },
          { src: 'assets/scenes/quyuan/l2_pavilion_v2.png',      x: 772,  y: 242, w: 1094, h: 364, px: 16, opacity: 1.0,  reflBoost: 2.15 },
          { src: 'assets/scenes/quyuan/l3_left_lotus_v2.png',    x: 0,    y: 200, w: 591,  h: 394, px: 28, opacity: 1.0,  reflOnly: true, reflBoost: 1.12 },
          { src: 'assets/scenes/quyuan/l4_right_lotus_full.png', x: 1448, y: 231, w: 545,  h: 363, px: 24, opacity: 1.0,  reflOnly: true, reflBoost: 1.12 }
        ],
        mists: [
          { after: 1, y: 200, h: 460, stop: 0.4348, r: 0.988, g: 0.988, b: 0.988, a: 1.0 },
          { after: 3, y: 278, h: 382, stop: 0.3200, r: 0.988, g: 0.988, b: 0.988, a: 1.0 }
        ]
      }
    },
    duanqiao: {
      stageScale: 1.0,
      waterline: 510 / 660,
      webgl: {
        paintW: 1920,
        paintH: 660,
        paper: [0.933, 0.934, 0.945],
        shorePaper: [0.988, 0.988, 0.988],
        water: [0.804, 0.816, 0.818],
        reflScale: 1.35,
        shoreMistMin: 0.14,
        shoreMistMax: 0.92,
        shoreMistDecay: 0.022,
        extRatio: 0.42,
        extMin: 195,
        extMax: 270,
        fadeAboveBottom: 0.08,
        ezAboveBottom: 0.01,
        pgWaterHandover: 0.48,
        simX0: -11.5,
        simZ0: 1.5,
        simSize: 23.0,
        layers: [
          { src: 'assets/scenes/sudi/l1a_left_mt.png',           x: 0,    y: 148, w: 920,  h: 408, px: 8,  opacity: 0.64, edgeL: true, reflBoost: 3.10 },
          { src: 'assets/scenes/sudi/l1b_right_mt.png',          x: 908,  y: 120, w: 1012, h: 310, px: 10, opacity: 0.67, edgeR: true, reflBoost: 3.10 },
          { src: 'assets/scenes/duanqiao/l2_right_mt_v2.png',    x: 1174, y: 196, w: 858,  h: 314, px: 16, opacity: 1.0,  edgeR: true, reflBoost: 2.05 },
          { src: 'assets/scenes/duanqiao/l2b_baoshu_pagoda.png', x: 1642, y: 104, w: 24,   h: 96,  px: 16, opacity: 0.40, reflBoost: 1.95 },
          { src: 'assets/scenes/duanqiao/l3_left_mid_mt.png',    x: -100, y: 194, w: 880,  h: 372, px: 14, opacity: 0.30, edgeL: true, reflBoost: 2.45 },
          { src: 'assets/scenes/duanqiao/l4_bridge_v2.png',      x: -21,  y: 417, w: 894,  h: 186, px: 18, opacity: 0.56, edgeL: true, reflBoost: 1.38 }
        ],
        mists: [
          { after: 1, y: 200, h: 460, stop: 0.4348, r: 0.988, g: 0.988, b: 0.988, a: 1.0 },
          { after: 4, y: 282, h: 327, stop: 0.5000, r: 0.988, g: 0.988, b: 0.988, a: 1.0 }
        ]
      }
    }
  };

  /* ---------- 2. 单个水墨首屏引擎挂载（水波纹 + 左右视差 + 轻拂微动） ---------- */
  function mountHero(hero) {
    const scene = hero.dataset.scene || 'sudi';
    const cfg = SCENE_CFG[scene] || SCENE_CFG.sudi;
    const HORIZON = 1 - cfg.waterline;

    const cv = hero.querySelector('.ink-hero-canvas');
    const layers = Array.from(hero.querySelectorAll('.ink-layer[data-px]'));
    const fgWillow = hero.querySelector('[data-sway="willow"]');
    const lotusEls = Array.from(hero.querySelectorAll('[data-sway="lotus"]'));

    // 子页不渲染飞鸟和机器视觉 HUD，隐藏叠加画布
    if (cv) cv.style.display = 'none';

    function revealInkImg(img) {
      if (!img || img.classList.contains('ink-loaded')) return;
      const done = () => {
        if (img.classList.contains('ink-loaded')) return;
        if (img.naturalWidth > 0) {
          requestAnimationFrame(() => img.classList.add('ink-loaded'));
        }
      };
      if (typeof img.decode === 'function') {
        img.decode().then(done).catch(done);
      } else {
        done();
      }
    }

    function hydrateStageLayers(onlyFg) {
      hero.querySelectorAll('.ink-stage img.ink-layer').forEach(img => {
        if (onlyFg && img.dataset.fg !== '1') return;
        img.setAttribute('alt', '');
        const revealSafely = () => {
          if (img.complete && img.naturalWidth > 0) revealInkImg(img);
        };
        if (img.getAttribute('src')) {
          if (img.complete && img.naturalWidth > 0) {
            revealInkImg(img);
          } else {
            img.addEventListener('load', () => revealInkImg(img), { once: true });
            img.addEventListener('error', () => { img.style.display = 'none'; }, { once: true });
            setTimeout(revealSafely, 3500);
          }
          return;
        }
        const key = img.dataset.src;
        if (!key) return;
        img.addEventListener('load', () => revealInkImg(img), { once: true });
        img.addEventListener('error', () => { img.style.display = 'none'; }, { once: true });
        img.src = (window.XC_SCENE_ASSETS && window.XC_SCENE_ASSETS[key]) || key;
        if (img.complete && img.naturalWidth > 0) revealInkImg(img);
        else setTimeout(revealSafely, 3500);
      });
    }

    // 优先启用首页同源 WebGL2 湖面水波与倒映引擎；上下文丢失时回退至 2D 透视水面
    let glHero = null;
    const glCfg = Object.assign({}, cfg, {
      onContextLost: () => {
        glHero = null;
        hydrateStageLayers(false);
      }
    });
    glHero = (cfg.webgl && window.XCWestlakeWebGL)
      ? window.XCWestlakeWebGL.create(hero, glCfg)
      : null;
    if (glHero) {
      hero.classList.add('has-webgl');
      hydrateStageLayers(true);
    } else {
      hydrateStageLayers(false);
    }

    let wcv = null, wctx = null;
    if (!glHero) {
      wcv = hero.querySelector('.ink-water-canvas');
      if (!wcv) {
        wcv = document.createElement('canvas');
        wcv.className = 'ink-water-canvas';
        wcv.setAttribute('aria-hidden', 'true');
        if (cv && cv.parentNode) cv.parentNode.insertBefore(wcv, cv);
        else hero.appendChild(wcv);
      }
      wctx = wcv.getContext('2d');
    }

    let W = 1, H = 1, aspect = 1;

    /* ---- 3D 世界湖面坐标 (w.x, w.z) 2D 波动方程双缓冲（仅非 WebGL 回退路径使用） ---- */
    let simA = glHero ? null : new Float32Array(SIM_N * SIM_N);
    let simB = glHero ? null : new Float32Array(SIM_N * SIM_N);
    let simLive = false, simQuiet = 99;
    let outW = 2, outH = 2, outImg = null;
    let rowY0 = 0, rowD = null, rowWz = null, rowMask = null, colSx = null;

    function screenToWater(mx, my) {
      if (glHero) return glHero.screenToWater(mx, my);
      const d = Math.max(HORIZON - my, 0.018);
      const sx = (mx - 0.5) * aspect;
      return {
        x: sx * CAM_H / d + parCur * LAKE_PAR,
        z: FOCAL * CAM_H / d
      };
    }

    function dropWorldSegment(ax, az, bx, bz, str) {
      const u0 = (ax - SIM_X0) / SIM_SIZE * SIM_N;
      const v0 = (az - SIM_Z0) / SIM_SIZE * SIM_N;
      const u1 = (bx - SIM_X0) / SIM_SIZE * SIM_N;
      const v1 = (bz - SIM_Z0) / SIM_SIZE * SIM_N;
      const segLen = Math.hypot(u1 - u0, v1 - v0);
      const steps = Math.max(1, Math.min(28, Math.ceil(segLen / 1.4)));
      const rad = 4.2;
      const amp = str / Math.sqrt(steps);
      for (let s = 0; s <= steps; s++) {
        const t = steps ? s / steps : 0;
        const cu = u0 + (u1 - u0) * t;
        const cvv = v0 + (v1 - v0) * t;
        if (cu < 3 || cu > SIM_N - 4 || cvv < 3 || cvv > SIM_N - 4) continue;
        const j0 = Math.max(1, Math.floor(cvv - rad)), j1 = Math.min(SIM_N - 2, Math.ceil(cvv + rad));
        const i0 = Math.max(1, Math.floor(cu - rad)), i1 = Math.min(SIM_N - 2, Math.ceil(cu + rad));
        for (let j = j0; j <= j1; j++) {
          const dy = j - cvv, row = j * SIM_N;
          for (let i = i0; i <= i1; i++) {
            const d = Math.hypot(i - cu, dy);
            if (d < rad) {
              const k = 0.5 + 0.5 * Math.cos(d / rad * Math.PI);
              simA[row + i] -= k * amp;
            }
          }
        }
      }
      simLive = true;
      simQuiet = 0;
    }

    function stepAndRenderPerspectiveWater() {
      if (!simLive || !wctx || !outImg) return;
      const N = SIM_N;
      for (let sub = 0; sub < 2; sub++) {
        for (let y = 1; y < N - 1; y++) {
          let i = y * N + 1;
          for (let x = 1; x < N - 1; x++, i++) {
            simB[i] = ((simA[i - 1] + simA[i + 1] + simA[i - N] + simA[i + N]) * .5 - simB[i]) * .985;
          }
        }
        for (let y = 1; y < N - 1; y++) {
          const r = y * N;
          simB[r + 1] *= .88; simB[r + N - 2] *= .88;
        }
        for (let x = 1; x < N - 1; x++) {
          simB[N + x] *= .88; simB[(N - 2) * N + x] *= .88;
        }
        const tmp = simA; simA = simB; simB = tmp;
      }

      const data = outImg.data;
      data.fill(0);
      const camX = parCur * LAKE_PAR;
      const invSize = N / SIM_SIZE;
      let maxEnergy = 0;

      for (let y = rowY0; y < outH; y++) {
        const mask = rowMask[y];
        if (mask <= 0.004) continue;
        const wz = rowWz[y];
        const vF = (wz - SIM_Z0) * invSize;
        if (vF < 2.2 || vF > N - 3.2) continue;
        const iv = vF | 0, fv = vF - iv;
        const r0 = iv * N, r1 = r0 + N;
        const rowOff = y * outW;
        const scaleX = CAM_H / rowD[y];
        const perspGain = clamp(1.25 - rowD[y] * 0.48, 0.78, 1.25);

        for (let x = 0; x < outW; x++) {
          const wx = colSx[x] * scaleX + camX;
          const uF = (wx - SIM_X0) * invSize;
          if (uF < 2.2 || uF > N - 3.2) continue;
          const iu = uF | 0, fu = uF - iu;

          const c00 = simA[r0 + iu], c10 = simA[r0 + iu + 1];
          const c01 = simA[r1 + iu], c11 = simA[r1 + iu + 1];
          const hC = (c00 * (1 - fu) + c10 * fu) * (1 - fv) + (c01 * (1 - fu) + c11 * fu) * fv;
          const absH = Math.abs(hC);
          if (absH > maxEnergy) maxEnergy = absH;
          if (absH < 0.0012 && Math.abs(c10 - c00) < 0.0012 && Math.abs(c01 - c00) < 0.0012) continue;

          const hL = simA[r0 + iu - 1] * (1 - fv) + simA[r1 + iu - 1] * fv;
          const hR = simA[r0 + iu + 2] * (1 - fv) + simA[r1 + iu + 2] * fv;
          const hD = simA[(iv - 1) * N + iu] * (1 - fu) + simA[(iv - 1) * N + iu + 1] * fu;
          const hU = simA[(iv + 2) * N + iu] * (1 - fu) + simA[(iv + 2) * N + iu + 1] * fu;
          const slopeX = (hR - hL) * 0.35;
          const slopeZ = (hU - hD) * 0.35;

          const light = (-slopeX * 0.30 + slopeZ * 0.98) * 2.65 * perspGain;
          const o = (rowOff + x) * 4;
          if (light > 0) {
            const l = Math.min(1, light);
            data[o] = 228; data[o + 1] = 236; data[o + 2] = 248;
            data[o + 3] = l * 165 * mask;
          } else {
            const l = Math.min(1, -light);
            data[o] = 44; data[o + 1] = 58; data[o + 2] = 80;
            data[o + 3] = l * 138 * mask;
          }
        }
      }
      wctx.putImageData(outImg, 0, 0);

      simQuiet = maxEnergy < 0.003 ? simQuiet + 1 : 0;
      if (simQuiet >= 46) {
        wctx.clearRect(0, 0, outW, outH);
        simA.fill(0); simB.fill(0);
        simLive = false;
      }
    }

    /* ---- 指针与物理弹簧状态 ---- */
    const ptr = {
      inside: false, down: false, water: false,
      x: 0, y: 0, nx: 0, ny: 0, vx: 0, vy: 0,
      lastX: 0, lastY: 0, lastW: null
    };
    let parCur = 0, parTgt = 0;
    const willowSpring = { ang: 0, vel: 0 };
    const lotusSprings = lotusEls.map(() => ({ ang: 0, vel: 0 }));

    function resize() {
      const r = hero.getBoundingClientRect();
      W = Math.max(320, r.width);
      H = Math.max(260, r.height);
      aspect = W / H;

      // 保持 .ink-stage 严格 1920:660 等比 cover 缩放到水线锚点，与 WebGL paintFit() 像素级对齐，超宽屏零拉伸、零边缘重复像素
      const stageEl = hero.querySelector('.ink-stage');
      if (stageEl) {
        const paintW = (cfg.webgl && cfg.webgl.paintW) || 1920;
        const paintH = (cfg.webgl && cfg.webgl.paintH) || 660;
        const waterY = cfg.waterline * paintH;
        const skyH = cfg.waterline * H;
        const sc = Math.max(W / paintW, H / paintH);
        const sw = paintW * sc;
        const sh = paintH * sc;
        const ox = (W - sw) * 0.5;
        const oy = skyH - waterY * sc;
        stageEl.style.width = sw.toFixed(1) + 'px';
        stageEl.style.height = sh.toFixed(1) + 'px';
        stageEl.style.left = ox.toFixed(1) + 'px';
        stageEl.style.top = oy.toFixed(1) + 'px';
        stageEl.style.right = 'auto';
        stageEl.style.bottom = 'auto';
        const cTop = Math.max(0, -oy);
        const cRight = Math.max(0, ox + sw - W);
        const cBot = Math.max(0, oy + sh - H);
        const cLeft = Math.max(0, -ox);
        stageEl.style.clipPath = `inset(${cTop.toFixed(1)}px ${cRight.toFixed(1)}px ${cBot.toFixed(1)}px ${cLeft.toFixed(1)}px)`;
      }

      if (glHero) {
        glHero.resize(W, H);
      } else if (wcv) {
        outW = Math.max(120, Math.ceil(W / 3));
        outH = Math.max(90, Math.ceil(H / 3));
        wcv.width = outW;
        wcv.height = outH;
        outImg = wctx ? wctx.createImageData(outW, outH) : null;

        rowD = new Float32Array(outH);
        rowWz = new Float32Array(outH);
        rowMask = new Float32Array(outH);
        colSx = new Float32Array(outW);
        for (let x = 0; x < outW; x++) colSx[x] = ((x + 0.5) / outW - 0.5) * aspect;
        const wl = cfg.waterline;
        rowY0 = outH;
        for (let y = 0; y < outH; y++) {
          const pyNorm = (y + 0.5) / outH;
          const d = pyNorm - wl;
          if (d <= 0.008) { rowMask[y] = 0; continue; }
          if (y < rowY0) rowY0 = y;
          rowD[y] = d;
          rowWz[y] = (FOCAL * CAM_H) / d;
          const topFade = smooth(0.012, 0.085, d);
          const botFade = 1 - smooth(0.91, 1.0, pyNorm);
          rowMask[y] = topFade * botFade;
        }
      }
    }
    resize();
    window.addEventListener('resize', resize);
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => resize()).observe(hero);
    }
    window.addEventListener('xc:langchange', () => requestAnimationFrame(resize));

    /* ---- 指针事件（左右视差 + 湖面透视水纹 + 垂柳/风荷轻拂） ---- */
    function handlePointer(e, isDownEvent) {
      const r = hero.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const now = performance.now();
      ptr.vx = clamp(x - ptr.lastX, -60, 60);
      ptr.vy = clamp(y - ptr.lastY, -60, 60);
      ptr.lastX = x; ptr.lastY = y;
      ptr.x = x; ptr.y = y;
      ptr.nx = clamp((x / Math.max(1, W) - 0.5) * 2, -1, 1);
      ptr.ny = clamp((y / Math.max(1, H) - 0.5) * 2, -1, 1);
      ptr.inside = true;
      parTgt = ptr.nx;

      const mx = x / W, my = 1 - y / H;
      const inWater = my < HORIZON - 0.008;
      ptr.water = inWater;

      if (inWater) {
        if (glHero) {
          const res = glHero.onWaterMove(mx, my, now, isDownEvent || ptr.down);
          ptr.lastW = { x: res.w.x, z: res.w.z, t: now };
        } else {
          const w = screenToWater(mx, my);
          const lw = ptr.lastW;
          const boost = (ptr.down || isDownEvent) ? 1.55 : 1.0;
          if (isDownEvent) dropWorldSegment(w.x, w.z, w.x, w.z, 1.45);
          if (lw && now - lw.t < 150) {
            const len = Math.hypot(w.x - lw.x, w.z - lw.z);
            if (len > 0.01) {
              dropWorldSegment(lw.x, lw.z, w.x, w.z, clamp(len * 0.9, 0.24, 1.35) * boost);
            }
          }
          ptr.lastW = { x: w.x, z: w.z, t: now };
        }
      } else {
        ptr.lastW = null;
        if (glHero) glHero.clearWaterPtr();
      }

      if (fgWillow && x < W * 0.42 && y < H * 0.85) {
        willowSpring.vel += clamp(ptr.vx * 0.014, -0.55, 0.55);
      }
      lotusEls.forEach((el, idx) => {
        const er = el.getBoundingClientRect();
        const cx = er.left - r.left + er.width * 0.5;
        const cy = er.top - r.top + er.height * 0.5;
        if (Math.hypot(x - cx, y - cy) < Math.max(er.width, er.height) * 0.65) {
          lotusSprings[idx].vel += clamp(ptr.vx * 0.008, -0.28, 0.28);
        }
      });
    }

    const HERO_OCCLUDE = '.nv, .nw-featured, .nw-card, .xc-modal';
    function leaveHero() {
      if (!ptr.inside && !ptr.water) return;
      ptr.inside = false; ptr.down = false; ptr.water = false;
      ptr.lastW = null; ptr.nx = 0; ptr.ny = 0; ptr.vx = 0; ptr.vy = 0;
      parTgt = 0;
      if (glHero) glHero.clearWaterPtr();
    }
    if (glHero) {
      const onWinPtr = (e, isDownEvent) => {
        if (e.target && e.target.closest && e.target.closest(HERO_OCCLUDE)) {
          ptr.lastW = null;
          ptr.water = false;
          glHero.clearWaterPtr();
          return;
        }
        const r = hero.getBoundingClientRect();
        const extLim = Math.round(glHero.getExt() * 0.82);
        const insideBand = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom + extLim;
        if (!insideBand) { leaveHero(); return; }
        if (!ptr.inside) {
          ptr.inside = true;
          ptr.x = ptr.lastX = e.clientX - r.left;
          ptr.y = ptr.lastY = e.clientY - r.top;
        }
        handlePointer(e, isDownEvent);
      };
      window.addEventListener('pointermove', e => onWinPtr(e, false), { passive: true });
      window.addEventListener('pointerdown', e => { ptr.down = true; onWinPtr(e, true); }, { passive: true });
      window.addEventListener('pointerup', () => { ptr.down = false; }, { passive: true });
      document.addEventListener('pointerleave', leaveHero);
    } else {
      hero.addEventListener('pointerenter', e => {
        const r = hero.getBoundingClientRect();
        ptr.inside = true;
        ptr.x = ptr.lastX = e.clientX - r.left;
        ptr.y = ptr.lastY = e.clientY - r.top;
      }, { passive: true });
      hero.addEventListener('pointermove', e => handlePointer(e, false), { passive: true });
      hero.addEventListener('pointerdown', e => { ptr.down = true; handlePointer(e, true); }, { passive: true });
      window.addEventListener('pointerup', () => { ptr.down = false; }, { passive: true });
      hero.addEventListener('pointerleave', leaveHero, { passive: true });
    }

    let visible = true;
    let rafId = 0;
    function stopLoop() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }
    function kickLoop() {
      if (!rafId && visible && !document.hidden) {
        prevT = performance.now();
        rafId = requestAnimationFrame(frame);
      }
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        visible = es[0].isIntersecting;
        if (visible) kickLoop();
        else stopLoop();
      }, { rootMargin: '160px' }).observe(hero);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopLoop();
      else kickLoop();
    });

    /* ---- 主渲染循环（左右视差 + 垂柳/荷叶/轻舟微动 + WebGL2/2D 湖面波纹） ---- */
    let prevT = performance.now(), boatRippleT = 0;
    function frame(now) {
      rafId = 0;
      if (!visible || document.hidden || !W) return;
      const dt = Math.min(0.034, (now - prevT) / 1000);
      prevT = now;

      const t = now * 0.001;
      const targetPar = ptr.inside ? parTgt : Math.sin(t * 0.22) * 0.08;
      parCur += (targetPar - parCur) * (1 - Math.exp(-dt * 3.0));

      const scaleW = W / 1920;
      for (let i = 0; i < layers.length; i++) {
        const el = layers[i];
        const amp = parseFloat(el.dataset.px) || 0;
        let dx = -parCur * amp * scaleW;
        if (el.dataset.anchor === 'left') dx = Math.min(dx, 22 * scaleW);
        if (el.dataset.anchor === 'right') dx = Math.max(dx, -40 * scaleW);
        let extra = '';
        if (el.dataset.bob === 'boat') {
          const bobY = Math.sin(t * 1.45) * 2.2 * scaleW;
          const roll = Math.sin(t * 1.1) * 0.55;
          extra = ` translateY(${bobY.toFixed(2)}px) rotate(${roll.toFixed(2)}deg)`;
        }
        if (el === fgWillow) {
          const breeze = Math.sin(t * 0.95) * 0.9 + Math.sin(t * 1.7 + 1.1) * 0.35;
          const acc = (-18 * willowSpring.ang - 3.4 * willowSpring.vel);
          willowSpring.vel += acc * dt;
          willowSpring.ang = clamp(willowSpring.ang + willowSpring.vel * dt * 6, -6.5, 6.5);
          extra = ` rotate(${(willowSpring.ang + breeze).toFixed(3)}deg)`;
        }
        const lIdx = lotusEls.indexOf(el);
        if (lIdx !== -1) {
          const sp = lotusSprings[lIdx];
          const breeze = Math.sin(t * 0.85 + lIdx * 2.1) * 0.85;
          const acc = (-14 * sp.ang - 3.0 * sp.vel);
          sp.vel += acc * dt;
          sp.ang = clamp(sp.ang + sp.vel * dt * 5, -4.2, 4.2);
          extra = ` rotate(${(sp.ang + breeze).toFixed(3)}deg)`;
        }
        el.style.transform = `translate3d(${dx.toFixed(2)}px, 0, 0)${extra}`;
      }

      if (!glHero && scene === 'sudi' && now - boatRippleT > 2600) {
        boatRippleT = now;
        const bw = screenToWater(0.20, 1 - 0.77);
        dropWorldSegment(bw.x - 0.25, bw.z, bw.x + 0.25, bw.z, 0.38);
      }

      if (glHero) glHero.render(dt, now, parCur);
      else stepAndRenderPerspectiveWater();

      ptr.vx *= 0.85;
      ptr.vy *= 0.85;
      if (visible && !document.hidden) {
        rafId = requestAnimationFrame(frame);
      }
    }

    kickLoop();
  }

  function ensureCeladonFilter() {
    if (document.getElementById('xc-celadon-ink')) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none;overflow:hidden';
    svg.innerHTML =
      '<defs><filter id="xc-celadon-ink" color-interpolation-filters="sRGB">' +
      '<feColorMatrix type="matrix" values="1.079 0 0 0 -0.079  0 0.982 0 0 0.018  0 0 1.027 0 -0.027  0 0 0 1 0"/>' +
      '</filter></defs>';
    document.body.appendChild(svg);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const heroes = document.querySelectorAll('.ink-hero');
    if (heroes.length) {
      ensureCeladonFilter();
      heroes.forEach(mountHero);
    }
  });
})();
