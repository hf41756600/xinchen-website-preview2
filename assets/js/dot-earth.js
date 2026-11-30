/* ==========================================================================
   等弧点阵地球（1:1 还原 Figma 单球连续等弧点阵 · 零分层 · 零秃顶 · 纯 Alpha 透明渐隐）
   - 单一连续等弧距交错点阵（无任何离散阶梯抽稀阈值，彻底杜绝分层/双层接缝）
   - 球体轮廓弧线与所有陆地点阵严格贴合同一圆心 (cx, cy) 与半径 R = 3182 * scale
   - 宽视场行星比例（S = 0.52 * W, centerLat = -22°）：360° 任意角度自转均保有清晰海陆层次与顶部轮廓，
     既有宽阔海洋留白与疏朗点阵呼吸感，又绝不会出现满屏黑块或头顶空洞
   - 球体微蓝灰大气底光与点阵均为纯 Alpha 渐隐，与全页鼠标水痕自然柔化融合
   ========================================================================== */
(function () {
  'use strict';

  let landGrid = null;
  function getLandGrid() {
    if (landGrid) return landGrid;
    const W = window.EARTH_MASK_W || 720;
    const H = window.EARTH_MASK_H || 360;
    const runs = window.EARTH_MASK_RLE || [];
    const buf = new Uint8Array(W * H);
    let idx = 0, val = 0;
    for (let r = 0; r < runs.length; r++) {
      const len = runs[r];
      if (val === 1) buf.fill(1, idx, idx + len);
      idx += len;
      val = 1 - val;
    }
    landGrid = { W, H, buf };
    return landGrid;
  }

  function isLand(lonDeg, latDeg) {
    const g = getLandGrid();
    const lon = ((lonDeg + 180) % 360 + 360) % 360;
    const col = Math.min(g.W - 1, Math.floor(lon * (g.W / 360)));
    const row = Math.max(0, Math.min(g.H - 1, Math.floor((90 - latDeg) * (g.H / 180))));
    return g.buf[row * g.W + col] === 1;
  }

  // 全连续单一密度等弧距交错点阵（dLat = 0.68°，覆盖 -48°S ~ +82°N，无任何阶跃分层）
  let sharedRows = null;
  function getRows() {
    if (sharedRows) return sharedRows;
    const rows = [];
    const dLat = 0.68;
    let rowIndex = 0;
    for (let lat = -48; lat <= 82; lat += dLat, rowIndex++) {
      const latRad = lat * Math.PI / 180;
      const cosLat = Math.max(0.12, Math.cos(latRad));
      const sinLat = Math.sin(latRad);
      const dLon = dLat / cosLat;
      const nLon = Math.max(14, Math.round(360 / dLon));
      const stepDeg = 360 / nLon;
      const phaseDeg = (rowIndex & 1) ? stepDeg * 0.5 : 0;
      const lons = [];
      for (let k = 0; k < nLon; k++) {
        const lon = -180 + k * stepDeg + phaseDeg;
        if (isLand(lon, lat)) {
          lons.push(lon * Math.PI / 180);
        }
      }
      if (lons.length) {
        rows.push({
          cosLat,
          sinLat,
          lons: new Float32Array(lons)
        });
      }
    }
    sharedRows = rows;
    return rows;
  }

  function mountEarth(wrap) {
    const cv = wrap.querySelector('canvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const rows = getRows();
    let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);

    // 1:1 复刻 Figma 构图：首帧正对东亚、印度洋与宽阔西太平洋（105°E），北半球倾角 centerLat = -22°
    // 顶部始终保有连续弧冠与自然海陆留白，360° 全程不秃顶、不糊块、不分层
    let centerLon = 105 * Math.PI / 180;
    const centerLat = -22 * Math.PI / 180;
    const sinLat0 = Math.sin(centerLat);
    const cosLat0 = Math.cos(centerLat);

    const REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const AUTO_SPEED = REDUCED_MOTION ? 0 : -(Math.PI * 2) / 120;
    let vel = AUTO_SPEED;
    let dragging = false;
    let lastX = 0, lastMoveT = 0;
    const TWO_PI = Math.PI * 2;
    let prevT = performance.now();
    let visible = true;
    let wrapRect = null;
    let rafId = 0;

    function getGeom() {
      const scale = Math.max(0.55, W / 1920);
      const R = 3182 * scale;
      const cx = W * 0.5;
      const topPad = 14;
      const cy = topPad + R;
      const S = W * 0.52;
      const fadeEnd = topPad + 510 * scale;
      return { scale, R, cx, cy, topPad, S, fadeEnd };
    }

    function updateWrapRect() {
      wrapRect = wrap.getBoundingClientRect();
    }

    function isInsideDome(clientX, clientY) {
      const rect = wrapRect || wrap.getBoundingClientRect();
      const lx = clientX - rect.left;
      const ly = clientY - rect.top;
      const g = wrap.__earthGeom || getGeom();
      const dx = lx - g.cx;
      const rimY = g.cy - Math.sqrt(Math.max(0, g.R * g.R - dx * dx));
      return ly >= rimY - 6 && ly <= g.fadeEnd;
    }

    function resize() {
      const rect = wrap.getBoundingClientRect();
      wrapRect = rect;
      W = Math.max(320, rect.width);
      H = Math.max(300, rect.height);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      wrap.__earthGeom = getGeom();
      if (REDUCED_MOTION) drawFrame(0);
    }
    resize();
    window.addEventListener('resize', resize);
    let scrollTick = false;
    window.addEventListener('scroll', () => {
      if (scrollTick) return;
      scrollTick = true;
      requestAnimationFrame(() => { scrollTick = false; updateWrapRect(); });
    }, { passive: true });

    wrap.addEventListener('pointermove', (e) => {
      if (!dragging) {
        wrap.style.cursor = isInsideDome(e.clientX, e.clientY) ? 'grab' : 'default';
      }
    }, { passive: true });

    wrap.addEventListener('pointerdown', (e) => {
      updateWrapRect();
      if (!isInsideDome(e.clientX, e.clientY)) return;
      dragging = true;
      wrap.style.cursor = 'grabbing';
      lastX = e.clientX;
      lastMoveT = performance.now();
      vel = 0;
      wrap.setPointerCapture?.(e.pointerId);
      kick();
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const now = performance.now();
      const dx = e.clientX - lastX;
      const dt = Math.max(8, now - lastMoveT) / 1000;
      const dLon = -dx / Math.max(540, W * 0.46);
      centerLon += dLon;
      vel = dLon / dt;
      lastX = e.clientX;
      lastMoveT = now;
      if (REDUCED_MOTION) drawFrame(0);
    }, { passive: true });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      wrap.style.cursor = 'grab';
      vel = REDUCED_MOTION ? 0 : Math.max(-0.9, Math.min(0.9, vel));
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    function stopLoop() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }
    function kick() {
      if (REDUCED_MOTION && !dragging) { drawFrame(0); return; }
      if (!rafId && visible && !document.hidden) {
        prevT = performance.now();
        rafId = requestAnimationFrame(render);
      }
    }

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => {
        visible = es[0].isIntersecting;
        if (visible) { updateWrapRect(); kick(); }
        else stopLoop();
      }, { rootMargin: '220px' });
      io.observe(wrap);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopLoop();
      else kick();
    });

    function drawFrame(dt) {
      if (!W) return;
      if (!dragging && !REDUCED_MOTION) {
        centerLon += vel * dt;
        vel += (AUTO_SPEED - vel) * Math.min(1, dt * 2.4);
      }

      ctx.clearRect(0, 0, W, H);

      const g = getGeom();
      wrap.__earthGeom = g;
      const { scale, R, cx, cy, topPad, S, fadeEnd } = g;

      ctx.save();
      // 1. 纯 Alpha 透明渐隐球体微蓝灰大气底光（与 Figma 质感一致，下方自然溶为 alpha=0 融合全页水痕）
      ctx.beginPath();
      ctx.arc(cx, cy, R, Math.PI * 1.15, Math.PI * 1.85);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.closePath();

      const bodyGrad = ctx.createLinearGradient(0, topPad, 0, Math.min(H, fadeEnd));
      bodyGrad.addColorStop(0.0,  'rgba(218, 226, 240, 0.72)');
      bodyGrad.addColorStop(0.16, 'rgba(229, 235, 246, 0.48)');
      bodyGrad.addColorStop(0.45, 'rgba(241, 244, 250, 0.20)');
      bodyGrad.addColorStop(0.78, 'rgba(248, 250, 253, 0.05)');
      bodyGrad.addColorStop(1.0,  'rgba(255, 255, 255, 0.0)');
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      // 单色细腻地平线弧边（向两侧柔淡消融）
      const rimStrokeGrad = ctx.createLinearGradient(0, 0, W, 0);
      rimStrokeGrad.addColorStop(0.0,  'rgba(148, 163, 184, 0.05)');
      rimStrokeGrad.addColorStop(0.18, 'rgba(148, 163, 184, 0.24)');
      rimStrokeGrad.addColorStop(0.5,  'rgba(148, 163, 184, 0.30)');
      rimStrokeGrad.addColorStop(0.82, 'rgba(148, 163, 184, 0.24)');
      rimStrokeGrad.addColorStop(1.0,  'rgba(148, 163, 184, 0.05)');
      ctx.beginPath();
      ctx.arc(cx, cy, R, Math.PI * 1.18, Math.PI * 1.82);
      ctx.strokeStyle = rimStrokeGrad;
      ctx.lineWidth = 1.05;
      ctx.stroke();

      // 裁切在单球体内部
      ctx.beginPath();
      ctx.arc(cx, cy, R - 0.5, 0, TWO_PI);
      ctx.clip();

      // 2. 连续无分层行星点阵投影：地平线切点严丝合缝贴合 R = 3182 弧边
      const maxXE = Math.min(0.992, (W * 0.5 + 8) / S);
      const fadeSpan = 480 * scale;
      const dotR = Math.max(0.95, 1.24 * scale);

      const cLonNorm = ((centerLon + Math.PI) % TWO_PI + TWO_PI) % TWO_PI - Math.PI;
      const buckets = [[], [], [], [], []];

      for (let ri = 0; ri < rows.length; ri++) {
        const row = rows[ri];
        const cosLat = row.cosLat;
        const sinLat = row.sinLat;
        const lons = row.lons;
        const sinMaxDLon = maxXE / cosLat;
        const maxDLon = sinMaxDLon >= 1 ? Math.PI : Math.asin(sinMaxDLon) + 0.03;

        for (let k = 0; k < lons.length; k++) {
          let dLon = lons[k] - cLonNorm;
          if (dLon > Math.PI) dLon -= TWO_PI;
          else if (dLon < -Math.PI) dLon += TWO_PI;
          if (dLon > maxDLon || dLon < -maxDLon) continue;

          const cosDLon = Math.cos(dLon);
          const zE = sinLat0 * sinLat + cosLat0 * cosLat * cosDLon;
          if (zE <= 0.015) continue;

          const xE = cosLat * Math.sin(dLon);
          if (xE > maxXE || xE < -maxXE) continue;

          const yE = cosLat0 * sinLat - sinLat0 * cosLat * cosDLon;
          const yRimE = Math.sqrt(Math.max(0, 1 - xE * xE));
          const depthE = yRimE - yE;
          if (depthE < -0.002) continue;

          const sx = cx + xE * S;
          const dx = sx - cx;
          const rimY = cy - Math.sqrt(Math.max(0, R * R - dx * dx));
          const sy = rimY + depthE * S;
          if (sy > fadeEnd) continue;

          // 顺着球面弧度向下平滑三次渐隐 + 切面连续柔和过渡（零阶跃、零分层）
          const uDepth = Math.max(0, (sy - rimY) / fadeSpan);
          if (uDepth >= 1) continue;
          const vFade = Math.pow(1 - uDepth, 1.85);
          const limbSoft = Math.pow(Math.min(1, zE / 0.42), 0.52);
          const edgeSoft = Math.min(1, (1 - Math.abs(xE) / maxXE) * 3.5);
          const alpha = vFade * limbSoft * edgeSoft * 0.68;
          if (alpha < 0.03) continue;

          const bi = Math.min(4, Math.floor((alpha / 0.68) * 5));
          buckets[bi].push(sx, sy);
        }
      }

      const alphas = [0.10, 0.22, 0.35, 0.49, 0.64];
      for (let bi = 0; bi < 5; bi++) {
        const pts = buckets[bi];
        if (!pts.length) continue;
        ctx.fillStyle = `rgba(61, 70, 89, ${alphas[bi]})`;
        ctx.beginPath();
        for (let i = 0; i < pts.length; i += 2) {
          const px = pts[i], py = pts[i + 1];
          ctx.moveTo(px + dotR, py);
          ctx.arc(px, py, dotR, 0, TWO_PI);
        }
        ctx.fill();
      }
      ctx.restore();
    }

    function render(now) {
      rafId = 0;
      if (!visible || document.hidden || !W) return;
      const dt = Math.min(0.05, (now - prevT) / 1000);
      prevT = now;
      drawFrame(dt);
      if (!REDUCED_MOTION || dragging) {
        rafId = requestAnimationFrame(render);
      }
    }

    kick();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-dot-earth]').forEach(mountEarth);
  });
})();
