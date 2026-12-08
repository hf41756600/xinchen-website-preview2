/* ==========================================================================
   西湖心辰关于我们 — 「我们的愿景」3 张抽象交互式粒子画布引擎
   设计理念：
   - 严守抽象几何美学（绝非具象图标），与西湖心辰冷瓷白/钴蓝/青黛配色融为一体
   - 鼠标/触控滑过时物理斥力+微旋涡打散粒子，滑离后阻尼弹性重聚为动态拓扑形态
   1. paradigm  重构底层范式：三维倾斜并行点阵收敛场（在轻微噪声与秩序对齐间呼吸）
   2. realtime  迈向实时交互：双流交织全双工共振波束（两股逆向相位波持续交汇流动）
   3. companion 与每个人同行：双核共振同心星轨（温润渐进的多环引力共振星阵）
   ========================================================================== */
(function () {
  'use strict';

  const DPR = Math.min(window.devicePixelRatio || 1, 2);

  function createParticleCard(canvas, mode) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const card = canvas.closest('.vision-pcard') || canvas;

    let W = 340, H = 212;
    let particles = [];
    let pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
    let lastPtr = { x: 0, y: 0, has: false };
    let visible = true;
    let rafId = 0;

    // 统一品牌钴蓝色系：三张卡片保持高度一致的西湖心辰钴蓝主调，仅用深浅明度区分层次
    const palette = ['#0048ff', '#1e5eff', '#3b82f6', '#60a5fa', '#1e3a8a'];

    // 确定性伪随机，保证视觉分布克制优雅
    const hash = n => {
      const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
      return x - Math.floor(x);
    };

    function buildParticles() {
      particles = [];
      const cx = W * 0.5;
      const cy = H * 0.5;

      if (mode === 'paradigm') {
        // 1. 重构底层范式：3 层倾斜并行矩阵点阵（象征多维并行去噪与全局对齐）
        const cols = 15, rows = 8;
        let idx = 0;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            idx++;
            const u = (c / (cols - 1)) - 0.5; // -0.5 .. 0.5
            const v = (r / (rows - 1)) - 0.5;
            // 轻微等轴倾角投影，营造空间秩序感
            const bx = cx + u * W * 0.68 - v * W * 0.14;
            const by = cy + v * H * 0.56 + u * H * 0.11;
            const noiseAng = hash(idx * 3.1) * Math.PI * 2;
            const noiseDist = 14 + hash(idx * 7.3) * 24;
            particles.push({
              x: bx + Math.cos(noiseAng) * noiseDist,
              y: by + Math.sin(noiseAng) * noiseDist,
              vx: 0, vy: 0,
              bx, by,
              u, v,
              noiseDx: Math.cos(noiseAng) * noiseDist,
              noiseDy: Math.sin(noiseAng) * noiseDist,
              phase: hash(idx * 5.7) * Math.PI * 2,
              r: 1.35 + hash(idx * 9.1) * 1.45,
              alpha: 0.42 + hash(idx * 11.3) * 0.52,
              color: palette[idx % palette.length],
              isCore: (r + c) % 4 === 0
            });
          }
        }
        // 外围稀疏游离量子点（象征从混沌收敛入秩序）
        for (let k = 0; k < 44; k++) {
          idx++;
          const ang = hash(idx * 2.3) * Math.PI * 2;
          const rx = W * (0.28 + hash(idx * 4.1) * 0.17);
          const ry = H * (0.24 + hash(idx * 6.7) * 0.19);
          const bx = cx + Math.cos(ang) * rx;
          const by = cy + Math.sin(ang) * ry;
          particles.push({
            x: bx, y: by, vx: 0, vy: 0, bx, by,
            u: Math.cos(ang) * 0.6, v: Math.sin(ang) * 0.6,
            noiseDx: Math.cos(ang + 1.2) * 12, noiseDy: Math.sin(ang + 1.2) * 12,
            phase: hash(idx * 8.9) * Math.PI * 2,
            r: 1.0 + hash(idx * 3.7) * 0.9,
            alpha: 0.22 + hash(idx * 5.1) * 0.28,
            color: palette[(idx + 2) % palette.length],
            isCore: false
          });
        }
      } else if (mode === 'realtime') {
        // 2. 迈向实时交互：双股逆向相位交织共振波束（抽象映射感知/决策/视听全双工流动）
        const count = 210;
        for (let i = 0; i < count; i++) {
          const stream = i % 3; // 0: 主青流, 1: 主蓝逆流, 2: 中轴共振微粒
          const tNorm = (Math.floor(i / 3) / (count / 3)); // 0..1
          const spread = (hash(i * 4.7) - 0.5) * (stream === 2 ? 26 : 16);
          const bx = W * 0.1 + tNorm * W * 0.8;
          const by = cy + spread;
          particles.push({
            x: bx, y: by, vx: 0, vy: 0,
            bx, by,
            stream,
            tNorm,
            spread,
            phase: hash(i * 9.3) * Math.PI * 2,
            r: stream === 2 ? (1.0 + hash(i * 3.1) * 1.0) : (1.35 + hash(i * 6.2) * 1.55),
            alpha: stream === 2 ? 0.34 : (0.48 + hash(i * 8.1) * 0.46),
            color: stream === 0 ? palette[i % 2] : (stream === 1 ? palette[2 + (i % 2)] : palette[4])
          });
        }
      } else {
        // 3. 与每个人同行：清晰凝练的三轨莫比乌斯 ∞ 共振双环（抽象映射人与智能双向奔赴与长期陪伴）
        const aX = W * 0.34;
        const aY = H * 0.29;
        const lanes = [
          { n: 64, off: -7.5, speed: 0.32, rBase: 1.45, alphaBase: 0.72 },
          { n: 72, off: 0,    speed: 0.36, rBase: 1.75, alphaBase: 0.92 },
          { n: 64, off: 7.5,  speed: 0.30, rBase: 1.35, alphaBase: 0.64 }
        ];
        let idx = 0;
        lanes.forEach((ln, li) => {
          for (let j = 0; j < ln.n; j++) {
            idx++;
            const phi = (j / ln.n) * Math.PI * 2;
            const s = Math.sin(phi), c = Math.cos(phi);
            const denom = 1 + s * s;
            const x0 = (aX * c) / denom;
            const y0 = (aY * s * c * 1.48) / denom;
            // 沿法线微偏移形成立体丝带厚度（极克制，绝不散乱）
            const nx = -y0 * 0.04;
            const ny = x0 * 0.04;
            const bx = cx + x0 + nx + (hash(idx * 5.3) - 0.5) * 1.8;
            const by = cy + y0 + ny + (hash(idx * 7.9) - 0.5) * 1.8;
            particles.push({
              x: bx, y: by, vx: 0, vy: 0,
              bx, by,
              phi,
              laneOff: ln.off,
              aX, aY,
              speed: ln.speed,
              phase: hash(idx * 6.7) * Math.PI * 2,
              r: ln.rBase + hash(idx * 4.1) * 0.65,
              alpha: ln.alphaBase - hash(idx * 3.1) * 0.16,
              color: palette[(li + j) % palette.length]
            });
          }
        });
      }
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      W = rect.width;
      H = rect.height;
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      buildParticles();
    }

    function updatePointer(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const nx = clientX - rect.left;
      const ny = clientY - rect.top;
      if (nx >= -24 && nx <= rect.width + 24 && ny >= -24 && ny <= rect.height + 24) {
        if (lastPtr.has) {
          pointer.vx = Math.max(-28, Math.min(28, nx - lastPtr.x));
          pointer.vy = Math.max(-28, Math.min(28, ny - lastPtr.y));
        }
        pointer.x = nx;
        pointer.y = ny;
        pointer.active = true;
        lastPtr.x = nx;
        lastPtr.y = ny;
        lastPtr.has = true;
      } else {
        pointer.active = false;
        lastPtr.has = false;
      }
    }

    card.addEventListener('pointermove', e => updatePointer(e.clientX, e.clientY));
    card.addEventListener('pointerleave', () => {
      pointer.active = false;
      lastPtr.has = false;
    });
    card.addEventListener('touchmove', e => {
      if (e.touches && e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    card.addEventListener('touchend', () => {
      pointer.active = false;
      lastPtr.has = false;
    });

    function shouldRun() {
      return visible && !document.hidden;
    }

    function ensureLoop() {
      if (shouldRun() && !rafId) {
        rafId = requestAnimationFrame(frame);
      }
    }

    function stopLoop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function frame(now) {
      rafId = 0;
      if (!shouldRun()) return;
      const t = now * 0.001;
      ctx.clearRect(0, 0, W, H);

      // 统一柔和的西湖钴蓝中心氛围微光
      const cx = W * 0.5, cy = H * 0.5;
      const bgGlow = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.max(W, H) * 0.56);
      bgGlow.addColorStop(0, 'rgba(0, 72, 255, 0.072)');
      bgGlow.addColorStop(1, 'rgba(0, 72, 255, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, W, H);

      const radius = 84;
      const radiusSq = radius * radius;
      const pSpeed = Math.hypot(pointer.vx, pointer.vy);
      // 每帧平滑衰减指针速度，避免停留时持续抖动
      pointer.vx *= 0.84;
      pointer.vy *= 0.84;

      // 周期性呼吸因子（paradigm：在轻微噪声与秩序间自然呼吸）
      const diffBreath = 0.5 - 0.5 * Math.cos(t * 0.72); // 0 -> 1 -> 0
      const scatterAmt = Math.pow(Math.max(0, diffBreath - 0.55) / 0.45, 2) * 0.62;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        let tx = p.bx, ty = p.by;

        if (mode === 'paradigm') {
          const waveZ = Math.sin(p.u * 4.8 - t * 1.45 + p.v * 2.2) * 5.5;
          tx = p.bx + p.noiseDx * scatterAmt;
          ty = p.by + waveZ + p.noiseDy * scatterAmt;
        } else if (mode === 'realtime') {
          const s = p.tNorm;
          const env = Math.sin(s * Math.PI); // 两端优雅收束
          if (p.stream === 0) {
            const wave = Math.sin(s * Math.PI * 2.6 - t * 1.85) * H * 0.22 * env;
            tx = W * 0.08 + s * W * 0.84;
            ty = cy + wave + p.spread * (0.35 + env * 0.65);
          } else if (p.stream === 1) {
            const wave = Math.sin(s * Math.PI * 2.6 + t * 1.65 + 1.1) * H * 0.21 * env;
            tx = W * 0.08 + s * W * 0.84;
            ty = cy + wave + p.spread * (0.35 + env * 0.65);
          } else {
            const wave = Math.cos(s * Math.PI * 3.4 - t * 1.1) * H * 0.11 * env;
            tx = W * 0.12 + s * W * 0.76 + Math.sin(t + p.phase) * 4;
            ty = cy + wave + p.spread * 0.6;
          }
        } else {
          // 莫比乌斯 ∞ 丝带：沿伯努利双纽线参数方程平滑流动，并带轻微三维翻转呼吸
          const phi = p.phi + t * p.speed;
          const s = Math.sin(phi), c = Math.cos(phi);
          const denom = 1 + s * s;
          const x0 = (p.aX * c) / denom;
          const y0 = (p.aY * s * c * 1.48) / denom;
          // 计算切线方向以沿丝带法线精确展开三轨间距
          const eps = 0.015;
          const s2 = Math.sin(phi + eps), c2 = Math.cos(phi + eps);
          const d2 = 1 + s2 * s2;
          const dx = (p.aX * c2) / d2 - x0;
          const dy = (p.aY * s2 * c2 * 1.48) / d2 - y0;
          const len = Math.hypot(dx, dy) || 1;
          const twist = Math.cos(phi * 0.5 + t * 0.45);
          const off = p.laneOff * (0.55 + 0.45 * twist);
          tx = cx + x0 + (-dy / len) * off;
          ty = cy + y0 + (dx / len) * off;
        }

        // 鼠标交互物理斥力 + 拖尾旋涡打散
        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < radiusSq && dSq > 0.01) {
            const dist = Math.sqrt(dSq);
            const falloff = 1 - dist / radius;
            const push = falloff * falloff * (5.2 + Math.min(8, pSpeed * 0.35));
            const nx = dx / dist;
            const ny = dy / dist;
            // 径向推散 + 轻微切向涡流 + 跟随划过方向的微动量
            p.vx += nx * push - ny * falloff * 1.35 + pointer.vx * falloff * 0.22;
            p.vy += ny * push + nx * falloff * 1.35 + pointer.vy * falloff * 0.22;
          }
        }

        // 阻尼弹性重聚（滑离后柔和而坚定地回归目标形态）
        const spring = 0.068;
        const damp = 0.82;
        p.vx = (p.vx + (tx - p.x) * spring) * damp;
        p.vy = (p.vy + (ty - p.y) * spring) * damp;
        p.x += p.vx;
        p.y += p.vy;
      }

      // 细微连线层（仅连接稳定邻近的核心粒子，增强几何拓扑质感而不凌乱）
      ctx.lineWidth = 0.65;
      const linkStride = mode === 'paradigm' ? 2 : 3;
      const maxLinkSq = mode === 'paradigm' ? 30 * 30 : 28 * 28;
      for (let i = 0; i < particles.length; i += linkStride) {
        const a = particles[i];
        for (let j = i + linkStride; j < Math.min(particles.length, i + 18); j += linkStride) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < maxLinkSq) {
            const op = (1 - Math.sqrt(d2) / Math.sqrt(maxLinkSq)) * 0.16;
            ctx.strokeStyle = `rgba(0, 72, 255, ${op.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // 绘制粒子主体
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const vel = Math.hypot(p.vx, p.vy);
        // 被打散加速时粒子略微提亮并微缩放，增强灵动反馈
        const boost = Math.min(0.45, vel * 0.06);
        ctx.globalAlpha = Math.min(1, p.alpha + boost);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + boost * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (shouldRun()) rafId = requestAnimationFrame(frame);
    }

    resize();
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => resize()).observe(canvas);
    } else {
      window.addEventListener('resize', resize);
    }

    if ('IntersectionObserver' in window) {
      visible = false;
      new IntersectionObserver(es => {
        visible = es[0].isIntersecting;
        if (shouldRun()) ensureLoop();
        else stopLoop();
      }, { threshold: 0.05 }).observe(card);
    }

    document.addEventListener('visibilitychange', () => {
      if (shouldRun()) ensureLoop();
      else stopLoop();
    });

    // 绘制首帧静态基态，进入视口后自动启动动画循环
    if (shouldRun()) ensureLoop();
    else {
      const prevVis = visible;
      visible = true;
      frame(performance.now());
      visible = prevVis;
      stopLoop();
    }
    return () => stopLoop();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('canvas[data-vision-particle]').forEach(cv => {
      createParticleCard(cv, cv.dataset.visionParticle);
    });
  });
})();
