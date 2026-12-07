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

    // 配色方案：三卡各具克制的高级层次，主调紧扣西湖心辰视觉体系
    const PALETTES = {
      paradigm: ['#0048ff', '#2563eb', '#3b82f6', '#60a5fa', '#1e3a8a'],
      realtime: ['#0d9488', '#14b8a6', '#0048ff', '#38bdf8', '#0f766e'],
      companion: ['#3730a3', '#4f46e5', '#2563eb', '#6366f1', '#60a5fa']
    };
    const palette = PALETTES[mode] || PALETTES.paradigm;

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
        // 3. 与每个人同行：双核温润共振同心星轨（抽象映射长期陪伴与十亿级个体共振）
        const rings = [
          { n: 26, rx: 0.11, ry: 0.14, side: -1 },
          { n: 38, rx: 0.20, ry: 0.25, side: -1 },
          { n: 26, rx: 0.11, ry: 0.14, side: 1 },
          { n: 38, rx: 0.20, ry: 0.25, side: 1 },
          { n: 64, rx: 0.36, ry: 0.36, side: 0 },
          { n: 36, rx: 0.43, ry: 0.41, side: 0 }
        ];
        let idx = 0;
        rings.forEach((rg, ri) => {
          for (let j = 0; j < rg.n; j++) {
            idx++;
            const a = (j / rg.n) * Math.PI * 2 + ri * 0.37;
            const jitter = (hash(idx * 5.9) - 0.5) * 6.5;
            const ox = cx + rg.side * W * 0.115;
            const bx = ox + Math.cos(a) * (W * rg.rx + jitter);
            const by = cy + Math.sin(a) * (H * rg.ry + jitter);
            particles.push({
              x: bx, y: by, vx: 0, vy: 0,
              bx, by,
              angle: a,
              rx: W * rg.rx + jitter,
              ry: H * rg.ry + jitter,
              side: rg.side,
              speed: (rg.side === 0 ? 0.14 : (rg.side < 0 ? 0.24 : -0.22)) * (0.85 + hash(idx * 3.3) * 0.3),
              phase: hash(idx * 7.1) * Math.PI * 2,
              r: rg.side === 0 ? (1.05 + hash(idx * 2.9) * 1.2) : (1.35 + hash(idx * 4.3) * 1.5),
              alpha: rg.side === 0 ? (0.28 + hash(idx * 8.3) * 0.36) : (0.48 + hash(idx * 6.1) * 0.46),
              color: palette[(ri + j) % palette.length]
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

    function frame(now) {
      rafId = requestAnimationFrame(frame);
      if (!visible) return;
      const t = now * 0.001;
      ctx.clearRect(0, 0, W, H);

      // 柔和的中心氛围微光（贴合浅瓷底色，极克制不喧宾夺主）
      const cx = W * 0.5, cy = H * 0.5;
      const bgGlow = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.max(W, H) * 0.56);
      if (mode === 'paradigm') {
        bgGlow.addColorStop(0, 'rgba(0, 72, 255, 0.075)');
        bgGlow.addColorStop(1, 'rgba(0, 72, 255, 0)');
      } else if (mode === 'realtime') {
        bgGlow.addColorStop(0, 'rgba(13, 148, 136, 0.08)');
        bgGlow.addColorStop(1, 'rgba(0, 72, 255, 0)');
      } else {
        bgGlow.addColorStop(0, 'rgba(79, 70, 229, 0.08)');
        bgGlow.addColorStop(1, 'rgba(79, 70, 229, 0)');
      }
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
          const a = p.angle + t * p.speed;
          const breath = 1 + Math.sin(t * 1.15 + p.phase) * 0.045;
          const ox = cx + p.side * W * (0.11 + Math.sin(t * 0.8) * 0.015);
          tx = ox + Math.cos(a) * p.rx * breath;
          ty = cy + Math.sin(a) * p.ry * breath;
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
            ctx.strokeStyle = mode === 'realtime'
              ? `rgba(13, 148, 136, ${op.toFixed(3)})`
              : (mode === 'companion'
                ? `rgba(79, 70, 229, ${op.toFixed(3)})`
                : `rgba(0, 72, 255, ${op.toFixed(3)})`);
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
    }

    resize();
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => resize()).observe(canvas);
    } else {
      window.addEventListener('resize', resize);
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        visible = es[0].isIntersecting;
      }, { threshold: 0.05 }).observe(card);
    }

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('canvas[data-vision-particle]').forEach(cv => {
      createParticleCard(cv, cv.dataset.visionParticle);
    });
  });
})();
