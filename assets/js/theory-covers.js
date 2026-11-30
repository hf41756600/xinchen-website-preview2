/* ==========================================================================
   西湖心辰 · 3D 锐利科技粒子可交互动态封面引擎（Crisp 3D Tech Particle Covers）
   - 统一深邃暗场 + 澄澈高锐度微粒（去除糊化光斑散景，呈现干净克制的科技质感）
   - 严格遵循动画基本运动原则「先快后慢」（指数缓出 Ease-Out 爆散与回补）
   - 鼠标悬停时于光标处实时打断结构，粒子保持清晰锐利散开自由悬浮游动；移开后平滑回补复原
   - 覆盖全站 7 张模型与新闻封面（index.html / news.html / news-detail.html）：
     1. duo      : 双向世界模型 · 横贯左右、顺时针无限翻滚 3D 粒子双链 DNA 序列
     2. westlake : 并行思维链扩散 · 3D 流动并行推理星尘山脉波场
     3. llada22  : Agentic 扩散模型 · 3D 旋转多面体晶格 + 并行代码词元双环
     4. llada21  : Token Editing 原地修正 · 横向 3D 莫比乌斯词元重构流带
     5. llada20  : 100B 千亿扩展律 · 3D 倾斜对数螺旋星系涡旋
     6. lladamoe : 稀疏混合专家 MoE · 3D 轨道专家星团与动态稀疏粒子路由流
     7. llada8b  : 8B 掩码扩散范式 · 左侧混沌噪声星云向右凝结为 3D 秩序球体
   ========================================================================== */
(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- 1. 预烘焙高锐度微距科技粒子贴图（60fps 核心，零糊化光斑） ---------- */
  const spriteCache = new Map();

  function makeSparkSprite(rgb) {
    const s = 32, c = document.createElement('canvas');
    c.width = c.height = s;
    const x = c.getContext('2d'), h = s / 2;
    const g = x.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(0.00, 'rgba(255,255,255,1)');
    g.addColorStop(0.22, `rgba(${rgb},0.96)`);
    g.addColorStop(0.40, `rgba(${rgb},0.34)`);
    g.addColorStop(0.66, `rgba(${rgb},0.05)`);
    g.addColorStop(1.00, `rgba(${rgb},0)`);
    x.fillStyle = g;
    x.fillRect(0, 0, s, s);
    return c;
  }

  function getPaletteSprites(colors) {
    const key = colors.join('|');
    if (spriteCache.has(key)) return spriteCache.get(key);
    const entry = colors.map(rgb => ({ spark: makeSparkSprite(rgb) }));
    spriteCache.set(key, entry);
    return entry;
  }

  /* ---------- 2. 确定性伪随机生成器 ---------- */
  function makeRng(seedStr) {
    let s = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      s ^= seedStr.charCodeAt(i);
      s = Math.imul(s, 16777619);
    }
    return () => {
      s += 0x6D2B79F5;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- 3. 七种主题色彩与背景氛围配置 ---------- */
  const THEMES = {
    duo: {
      bg: ['#02090b', '#051a20', '#020e12'],
      glowA: ['rgba(24, 214, 184, 0.22)', 0.34, 0.50, 0.52],
      glowB: ['rgba(16, 148, 198, 0.19)', 0.72, 0.46, 0.48],
      colors: ['94,252,232', '56,214,238', '224,252,250', '255,232,198'],
      ribbonGlow: 'rgba(52, 232, 206, 0.14)'
    },
    westlake: {
      bg: ['#020614', '#061a48', '#020a24'],
      glowA: ['rgba(38, 128, 255, 0.26)', 0.32, 0.54, 0.54],
      glowB: ['rgba(104, 212, 255, 0.16)', 0.74, 0.48, 0.46],
      colors: ['112,188,255', '174,230,255', '240,248,255', '255,224,200'],
      ribbonGlow: 'rgba(84, 170, 255, 0.12)'
    },
    llada22: {
      bg: ['#050412', '#130b2e', '#070618'],
      glowA: ['rgba(138, 92, 255, 0.24)', 0.50, 0.50, 0.52],
      glowB: ['rgba(66, 204, 255, 0.16)', 0.74, 0.36, 0.44],
      colors: ['172,132,255', '110,224,255', '244,236,255', '255,214,196'],
      ribbonGlow: 'rgba(154, 114, 255, 0.11)'
    },
    llada21: {
      bg: ['#040614', '#0d1536', '#05081a'],
      glowA: ['rgba(96, 134, 255, 0.24)', 0.44, 0.52, 0.52],
      glowB: ['rgba(56, 208, 255, 0.18)', 0.68, 0.48, 0.45],
      colors: ['128,162,255', '96,226,255', '242,248,255', '255,228,196'],
      ribbonGlow: 'rgba(108, 160, 255, 0.12)'
    },
    llada20: {
      bg: ['#030612', '#09183b', '#03081a'],
      glowA: ['rgba(58, 132, 255, 0.25)', 0.52, 0.50, 0.54],
      glowB: ['rgba(138, 188, 255, 0.16)', 0.32, 0.62, 0.44],
      colors: ['98,164,255', '166,216,255', '244,249,255', '255,226,184'],
      ribbonGlow: 'rgba(84, 152, 255, 0.11)'
    },
    lladamoe: {
      bg: ['#060514', '#160d32', '#08061a'],
      glowA: ['rgba(182, 108, 255, 0.22)', 0.48, 0.50, 0.54],
      glowB: ['rgba(88, 168, 255, 0.18)', 0.26, 0.44, 0.42],
      colors: ['198,136,255', '114,186,255', '246,238,255', '255,212,218'],
      ribbonGlow: 'rgba(176, 122, 255, 0.11)'
    },
    llada8b: {
      bg: ['#030813', '#0b1c34', '#040a18'],
      glowA: ['rgba(68, 182, 255, 0.22)', 0.64, 0.50, 0.52],
      glowB: ['rgba(148, 198, 255, 0.15)', 0.26, 0.52, 0.46],
      colors: ['94,198,255', '174,218,248', '242,250,255', '255,232,202'],
      ribbonGlow: 'rgba(92, 192, 255, 0.11)'
    }
  };

  /* ---------- 4. 各主题 3D 粒子几何构建器 ---------- */
  function buildParticles(mode, rng) {
    const list = [];
    const pushP = (cfg) => {
      const a1 = rng() * TAU, a2 = rng() * TAU;
      list.push(Object.assign({
        // 物理偏移与散开速度（先快后慢核心状态）
        ox: 0, oy: 0, oz: 0,
        vx: 0, vy: 0, vz: 0,
        disrupt: 0,
        wasFree: false,
        scatterAng: rng() * TAU,
        scatterDist: 0.42 + rng() * 1.18,    // 每颗粒子独有的离散漂浮半径，彻底避免环形堆积
        retRate: 2.6 + rng() * 2.5,          // 回补速率差异，形成有机先快后慢流动感
        driftPh: a1,
        driftPh2: a2,
        driftFreq: 0.72 + rng() * 0.92,
        driftAmp: 14 + rng() * 28,
        size: 1.4 + rng() * 2.2,
        alpha: 0.55 + rng() * 0.45,
        ci: 0,
        ambient: false
      }, cfg));
    };

    if (mode === 'duo') {
      /* 1. Duo 双向世界模型：横贯左右、无限循环顺时针翻滚的双链粒子 DNA 序列 */
      // A. 双链主骨架粒子（每条链 265 颗高密度星尘微粒 + 柔和体积散射，纯粒子塑造双链）
      for (let s = 0; s < 2; s++) {
        for (let i = 0; i < 265; i++) {
          const u = (i + (rng() - 0.5) * 0.65) / 265; // 0..1 贯通左右
          const spreadR = (rng() - 0.5) * 0.16;
          const spreadA = (rng() - 0.5) * 0.28;
          const isSpark = rng() > 0.74;
          pushP({
            role: 'strand',
            strand: s,
            u,
            spreadR,
            spreadA,
            ci: isSpark ? 2 : (s === 0 ? 0 : 1),
            size: isSpark ? (2.1 + rng() * 2.4) : (1.2 + rng() * 1.95),
            alpha: isSpark ? (0.84 + rng() * 0.16) : (0.50 + rng() * 0.44)
          });
        }
      }
      // B. 横向碱基对连接桥粒子（30 组碱基梯级，每组 11 颗高辨识粒子连接双链）
      const rungs = 30;
      for (let r = 0; r < rungs; r++) {
        const u = (r + 0.5) / rungs;
        for (let k = 0; k < 11; k++) {
          const frac = (k + 0.5) / 11; // 0..1 桥接链 A 到链 B
          const nearEnd = k === 0 || k === 10 || k === 5;
          pushP({
            role: 'rung',
            u,
            frac,
            jitter: (rng() - 0.5) * 0.011,
            ci: nearEnd ? 2 : (frac < 0.5 ? 0 : 1),
            size: nearEnd ? (1.45 + rng() * 1.55) : (1.15 + rng() * 1.45),
            alpha: nearEnd ? (0.64 + rng() * 0.34) : (0.50 + rng() * 0.40)
          });
        }
      }
      // C. 链周细微逸散粒子（清晰小点轻浮于双链外沿，保持通透洁净）
      for (let i = 0; i < 90; i++) {
        const u = rng();
        pushP({
          role: 'aura',
          strand: i % 2,
          u,
          radial: 1.12 + rng() * 0.72,
          angOff: (rng() - 0.5) * 1.35,
          ci: rng() > 0.80 ? 3 : (i % 2),
          size: 0.9 + rng() * 1.35,
          alpha: 0.24 + rng() * 0.42
        });
      }
    } else if (mode === 'westlake') {
      /* 2. Westlake 扩散语言模型：3D 起伏并行推理波峰粒子地形（呼应参考图2） */
      const cols = 44, rows = 15;
      for (let r = 0; r < rows; r++) {
        const v = r / (rows - 1); // 深度 0(远) .. 1(近)
        for (let c = 0; c < cols; c++) {
          const u = (c + (rng() - 0.5) * 0.55) / (cols - 1);
          const ridge = rng() > 0.84;
          pushP({
            role: 'wave',
            u, v,
            jy: (rng() - 0.5) * 0.045,
            ci: ridge ? 2 : (v > 0.55 ? 1 : 0),
            size: ridge ? (2.0 + rng() * 2.5) : (1.1 + rng() * 1.8),
            alpha: 0.42 + (1 - Math.abs(v - 0.52) * 1.2) * 0.55
          });
        }
      }
    } else if (mode === 'llada22') {
      /* 3. LLaDA 2.2 Agentic：3D 旋转多面体晶格核 + 双倾角并行代码词元星环 */
      // 黄金螺旋球面节点与晶格核（280 颗）
      const N = 280;
      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < N; i++) {
        const y = 1 - (i / (N - 1)) * 2;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const th = golden * i;
        const shell = i % 5 === 0 ? 0.62 : 1.0;
        pushP({
          role: 'core',
          bx: Math.cos(th) * rad * shell,
          by: y * shell,
          bz: Math.sin(th) * rad * shell,
          ci: i % 7 === 0 ? 2 : (shell < 1 ? 1 : 0),
          size: i % 9 === 0 ? (2.3 + rng() * 2.0) : (1.2 + rng() * 1.7),
          alpha: 0.52 + rng() * 0.46
        });
      }
      // 两条交错倾角的并行代理轨道星环（340 颗）
      for (let ring = 0; ring < 2; ring++) {
        for (let i = 0; i < 170; i++) {
          const ang = (i / 170) * TAU + (rng() - 0.5) * 0.04;
          const rOff = 1.48 + ring * 0.34 + (rng() - 0.5) * 0.16;
          pushP({
            role: 'ring',
            ring,
            ang,
            rad: rOff,
            thick: (rng() - 0.5) * 0.10,
            ci: rng() > 0.8 ? 2 : (ring === 0 ? 0 : 1),
            size: 1.2 + rng() * 2.1,
            alpha: 0.46 + rng() * 0.48
          });
        }
      }
    } else if (mode === 'llada21') {
      /* 4. LLaDA 2.1 Token Editing：横向 3D 莫比乌斯词元原地修正流带 */
      for (let i = 0; i < 620; i++) {
        const u = rng(); // 0..1 沿流带环绕
        const w = (rng() - 0.5) * 2.0; // -1..1 带宽
        const edge = Math.abs(w) > 0.78;
        pushP({
          role: 'mobius',
          u, w,
          ci: edge ? 2 : (w > 0 ? 1 : 0),
          size: edge ? (1.9 + rng() * 2.0) : (1.1 + rng() * 1.7),
          alpha: edge ? (0.72 + rng() * 0.28) : (0.38 + rng() * 0.46)
        });
      }
    } else if (mode === 'llada20') {
      /* 5. LLaDA 2.0 千亿参数扩展律：3D 倾斜多臂对数螺旋星系涡旋 */
      const arms = 4;
      for (let i = 0; i < 640; i++) {
        const arm = i % arms;
        const r = Math.pow(rng(), 0.72); // 0..1 核密外展
        const armBase = (arm / arms) * TAU;
        const spread = (rng() - 0.5) * (0.32 + r * 0.62);
        const hOff = (rng() - 0.5) * (0.28 * (1 - r * 0.55));
        const hot = r < 0.22 || rng() > 0.86;
        pushP({
          role: 'galaxy',
          r, armBase, spread, hOff,
          ci: hot ? (rng() > 0.65 ? 3 : 2) : (arm % 2 === 0 ? 0 : 1),
          size: r < 0.16 ? (1.3 + rng() * 1.4) : (hot ? (1.8 + rng() * 2.1) : (1.1 + rng() * 1.8)),
          alpha: r < 0.16 ? (0.28 + rng() * 0.26) : (0.38 + (1 - r * 0.45) * 0.48)
        });
      }
    } else if (mode === 'lladamoe') {
      /* 6. LLaDA-MoE 稀疏混合专家：7 座 3D 专家星团 + 稀疏激活粒子路由流 */
      const experts = 7;
      for (let e = 0; e < experts; e++) {
        for (let k = 0; k < 58; k++) {
          const u = rng(), v = rng();
          const th = u * TAU, ph = Math.acos(2 * v - 1);
          const rr = Math.pow(rng(), 0.45) * 0.24;
          pushP({
            role: 'expert',
            expIdx: e,
            lx: rr * Math.sin(ph) * Math.cos(th),
            ly: rr * Math.cos(ph),
            lz: rr * Math.sin(ph) * Math.sin(th),
            ci: k < 8 ? 2 : (e % 2 === 0 ? 0 : 1),
            size: k < 8 ? (2.0 + rng() * 2.0) : (1.1 + rng() * 1.8),
            alpha: 0.48 + rng() * 0.48
          });
        }
      }
      // 稀疏专家间粒子路由弧流（210 颗沿活跃路由飞驰的微粒）
      for (let i = 0; i < 210; i++) {
        pushP({
          role: 'route',
          from: i % experts,
          to: (i + 2 + (i % 3)) % experts,
          frac: rng(),
          speed: 0.22 + rng() * 0.28,
          arc: 0.14 + rng() * 0.24,
          ci: rng() > 0.72 ? 2 : (i % 2 === 0 ? 0 : 1),
          size: 1.15 + rng() * 1.65,
          alpha: 0.42 + rng() * 0.48
        });
      }
    } else {
      /* 7. LLaDA 8B 掩码扩散：左端混沌噪声星云向右凝结为旋转 3D 秩序球环 */
      for (let i = 0; i < 620; i++) {
        const t = i / 620;
        const isOrdered = t > 0.34;
        const u = rng(), v = rng();
        const th = u * TAU, ph = Math.acos(2 * v - 1);
        pushP({
          role: isOrdered ? 'order' : 'noise',
          th, ph,
          rad: isOrdered ? (0.82 + (rng() - 0.5) * 0.14) : (rng()),
          nx: -1.45 + rng() * 1.25,
          ny: (rng() - 0.5) * 1.35,
          nz: (rng() - 0.5) * 1.10,
          flowSpd: 0.14 + rng() * 0.20,
          ci: rng() > 0.80 ? 2 : (isOrdered ? 0 : 1),
          size: isOrdered ? (1.2 + rng() * 2.0) : (1.4 + rng() * 2.6),
          alpha: isOrdered ? (0.50 + rng() * 0.48) : (0.30 + rng() * 0.48)
        });
      }
    }

    // 所有封面共享：极简清澈的背景微尘细点（28 颗锐利微粒，绝无糊化大圆斑）
    for (let i = 0; i < 28; i++) {
      pushP({
        ambient: true,
        ax: rng(),
        ay: rng(),
        vxA: (rng() - 0.5) * 0.014,
        vyA: (rng() - 0.5) * 0.010,
        ci: rng() > 0.65 ? 2 : (i % 2),
        size: 0.85 + rng() * 0.95,
        alpha: 0.16 + rng() * 0.26
      });
    }

    return list;
  }

  /* ---------- 5. 每帧计算每个粒子的 3D 目标坐标 (tx, ty, tz) ---------- */
  function computeTarget(mode, p, t, W, H, out) {
    const cx = W * 0.5, cy = H * 0.5;
    const minD = Math.min(W, H);

    if (mode === 'duo') {
      // 横贯左右（无缝循环：u 向右缓慢流动，相位顺时针持续翻滚）
      const spanW = W * 1.16;
      const x = -W * 0.08 + p.u * spanW;
      const ampY = H * 0.275;
      const turns = 2.15;
      // θ = t * ω - u * turns * 2π：每截面顺时针翻滚（上→前→下→后），波峰自左向右无限循环推进
      const baseTheta = t * 1.18 - p.u * turns * TAU;
      // 轻柔的全局呼吸起伏曲线，让双链更具水波生命感
      const spineY = cy + Math.sin(p.u * Math.PI * 1.6 - t * 0.35) * H * 0.045;

      if (p.role === 'strand') {
        const th = baseTheta + p.strand * Math.PI + p.spreadA;
        const r = ampY * (1.0 + p.spreadR);
        out.x = x;
        out.y = spineY + Math.sin(th) * r;
        out.z = Math.cos(th); // +1 前景（靠近镜头）.. -1 背景
      } else if (p.role === 'rung') {
        const thA = baseTheta;
        const thB = baseTheta + Math.PI;
        const f = p.frac;
        const yA = spineY + Math.sin(thA) * ampY;
        const yB = spineY + Math.sin(thB) * ampY;
        const zA = Math.cos(thA), zB = Math.cos(thB);
        out.x = x + p.jitter * W;
        out.y = yA + (yB - yA) * f;
        out.z = zA + (zB - zA) * f;
      } else {
        const th = baseTheta + p.strand * Math.PI + p.angOff + Math.sin(t * 0.6 + p.u * 7) * 0.18;
        const r = ampY * p.radial;
        out.x = x;
        out.y = spineY + Math.sin(th) * r;
        out.z = Math.cos(th) * p.radial * 0.85;
      }
      return;
    }

    if (mode === 'westlake') {
      // 3D 并行思维链起伏粒子地形（类图2 景深粒子山浪，左至右缓流）
      const uFlow = (p.u + t * 0.032) % 1;
      const xNorm = (uFlow - 0.5) * 2.18;
      const zDepth = (p.v - 0.5) * 1.9; // -0.95 远 .. +0.95 近
      const h1 = Math.sin(xNorm * 2.4 - t * 0.9 + zDepth * 1.6) * 0.28;
      const h2 = Math.cos(xNorm * 4.2 + zDepth * 3.1 - t * 0.65) * 0.14;
      const h3 = Math.sin(xNorm * 7.0 - zDepth * 2.4 + t * 0.4) * 0.055;
      const ridgeY = (h1 + h2 + h3 + p.jy) * H * 0.72;
      const tiltY = zDepth * H * 0.22;
      out.x = cx + xNorm * W * 0.52;
      out.y = cy + H * 0.05 + tiltY - ridgeY;
      out.z = zDepth;
      return;
    }

    if (mode === 'llada22') {
      const R = minD * 0.27;
      const ry = t * 0.48, rx = 0.36 + Math.sin(t * 0.28) * 0.12;
      let px, py, pz;
      if (p.role === 'core') {
        px = p.bx; py = p.by; pz = p.bz;
      } else {
        const a = p.ang + (p.ring === 0 ? t * 0.62 : -t * 0.45);
        const cx0 = Math.cos(a) * p.rad;
        const cz0 = Math.sin(a) * p.rad;
        const cy0 = p.thick;
        const tilt = p.ring === 0 ? 0.52 : -0.68;
        px = cx0;
        py = cy0 * Math.cos(tilt) - cz0 * Math.sin(tilt);
        pz = cy0 * Math.sin(tilt) + cz0 * Math.cos(tilt);
      }
      // 3D 旋转
      const x1 = px * Math.cos(ry) + pz * Math.sin(ry);
      const z1 = -px * Math.sin(ry) + pz * Math.cos(ry);
      const y2 = py * Math.cos(rx) - z1 * Math.sin(rx);
      const z2 = py * Math.sin(rx) + z1 * Math.cos(rx);
      out.x = cx + x1 * R;
      out.y = cy + y2 * R;
      out.z = z2 * 0.75;
      return;
    }

    if (mode === 'llada21') {
      // 横向 3D 莫比乌斯词元修正流带
      const u = (p.u + t * 0.065) % 1;
      const a = u * TAU;
      const halfA = a * 0.5 + t * 0.55;
      const rx = W * 0.37, ry = H * 0.26;
      const ribbonW = minD * 0.145 * p.w;
      const x0 = Math.cos(a) * rx;
      const y0 = Math.sin(a * 2) * ry * 0.68; // 优雅的横置 ∞ 扭转轨
      const z0 = Math.sin(a) * 0.72;
      const twistY = Math.sin(halfA) * ribbonW;
      const twistZ = Math.cos(halfA) * p.w * 0.55;
      out.x = cx + x0;
      out.y = cy + y0 + twistY;
      out.z = z0 + twistZ;
      return;
    }

    if (mode === 'llada20') {
      // 3D 倾斜千亿扩展律螺旋星系涡旋
      const R = minD * 0.58;
      const ang = p.armBase + p.r * 4.4 - t * 0.42 + p.spread;
      const x0 = Math.cos(ang) * p.r * R * (W / Math.max(1, minD) * 0.74);
      const z0 = Math.sin(ang) * p.r;
      const y0 = p.hOff * H * 0.42 - p.r * H * 0.08;
      // 倾斜视角
      const tilt = 0.92;
      out.x = cx + x0;
      out.y = cy + y0 * Math.cos(tilt) + z0 * H * 0.30;
      out.z = z0 * 0.95;
      return;
    }

    if (mode === 'lladamoe') {
      // 7 座轨道稀疏专家星团 + 活跃粒子路由流
      const experts = 7;
      const expPos = (idx) => {
        const ang = (idx / experts) * TAU + t * 0.26;
        const radX = W * 0.34, radY = H * 0.26;
        return {
          x: cx + Math.cos(ang) * radX,
          y: cy + Math.sin(ang) * radY * 0.72 + Math.sin(ang * 2 + t * 0.4) * H * 0.08,
          z: Math.sin(ang) * 0.85
        };
      };
      if (p.role === 'expert') {
        const c = expPos(p.expIdx);
        const s = minD * 0.44;
        const spin = t * 0.9 + p.expIdx;
        const rx = p.lx * Math.cos(spin) + p.lz * Math.sin(spin);
        const rz = -p.lx * Math.sin(spin) + p.lz * Math.cos(spin);
        out.x = c.x + rx * s;
        out.y = c.y + p.ly * s;
        out.z = c.z + rz * 1.4;
      } else {
        const a = expPos(p.from), b = expPos(p.to);
        const f = (p.frac + t * p.speed) % 1;
        const arch = Math.sin(f * Math.PI) * minD * p.arc;
        out.x = a.x + (b.x - a.x) * f;
        out.y = a.y + (b.y - a.y) * f - arch;
        out.z = a.z + (b.z - a.z) * f + Math.sin(f * Math.PI) * 0.35;
      }
      return;
    }

    // llada8b: 左侧噪声星云向右凝结为旋转 3D 秩序球体
    if (p.role === 'order') {
      const R = minD * 0.33;
      const ry = t * 0.45, rx = 0.28;
      const breathe = 1 + 0.04 * Math.sin(t * 1.1 + p.ph * 3);
      const bx = Math.sin(p.ph) * Math.cos(p.th) * p.rad * breathe;
      const by = Math.cos(p.ph) * p.rad * breathe;
      const bz = Math.sin(p.ph) * Math.sin(p.th) * p.rad * breathe;
      const x1 = bx * Math.cos(ry) + bz * Math.sin(ry);
      const z1 = -bx * Math.sin(ry) + bz * Math.cos(ry);
      const y2 = by * Math.cos(rx) - z1 * Math.sin(rx);
      const z2 = by * Math.sin(rx) + z1 * Math.cos(rx);
      out.x = W * 0.62 + x1 * R;
      out.y = cy + y2 * R;
      out.z = z2 * 0.9;
    } else {
      const drift = (p.nx + 1.5 + t * p.flowSpd) % 1.45 - 1.45;
      const pull = clamp((drift + 1.45) / 1.45, 0, 1);
      const squeeze = 1 - pull * pull * 0.55;
      out.x = W * 0.58 + drift * W * 0.38;
      out.y = cy + p.ny * H * 0.34 * squeeze + Math.sin(t * 0.9 + p.driftPh) * 8;
      out.z = p.nz * squeeze;
    }
  }

  /* ---------- 6. 挂载单个 3D 粒子动态封面 ---------- */
  function mountCover(wrap) {
    const mode = wrap.dataset.cover || 'duo';
    const theme = THEMES[mode] || THEMES.duo;
    const sprites = getPaletteSprites(theme.colors);
    const rng = makeRng('xc-cover-' + mode);
    const particles = buildParticles(mode, rng);

    let cv = wrap.querySelector('canvas');
    if (!cv) {
      cv = document.createElement('canvas');
      wrap.appendChild(cv);
    }
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    let visible = true;
    let rafId = 0;
    let t = 0, prev = performance.now();
    const ptr = { active: false, x: 0, y: 0, vx: 0, vy: 0, lx: 0, ly: 0 };
    const tgt = { x: 0, y: 0, z: 0 };

    function renderFrame(dt) {
      if (!W || !H) return;

      // 1. 深邃暗场底色 + 柔和体积微光
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, theme.bg[0]);
      g.addColorStop(0.52, theme.bg[1]);
      g.addColorStop(1, theme.bg[2]);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      const [gaCol, gaX, gaY, gaR] = theme.glowA;
      const radA = ctx.createRadialGradient(W * gaX, H * gaY, 4, W * gaX, H * gaY, Math.max(W, H) * gaR);
      radA.addColorStop(0, gaCol);
      radA.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = radA;
      ctx.fillRect(0, 0, W, H);

      const [gbCol, gbX, gbY, gbR] = theme.glowB;
      const radB = ctx.createRadialGradient(W * gbX, H * gbY, 4, W * gbX, H * gbY, Math.max(W, H) * gbR);
      radB.addColorStop(0, gbCol);
      radB.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = radB;
      ctx.fillRect(0, 0, W, H);

      const hitR = clamp(Math.min(W, H) * 0.34, 62, 134);
      const ptrSpeed = Math.hypot(ptr.vx, ptr.vy);
      const focal = 3.1;
      const scaleK = clamp(Math.min(W, H) / 210, 0.72, 1.48);

      // 2. 更新 3D 粒子物理（先快后慢爆散 + 无界自由悬浮游动 + 先快后慢回补）并绘制全锐度清晰粒子
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (p.ambient) {
          p.ax = (p.ax + p.vxA * dt + 1) % 1;
          p.ay = (p.ay + p.vyA * dt + 1) % 1;
          let ax = p.ax * W, ay = p.ay * H;
          if (ptr.active) {
            const dx = ax - ptr.x, dy = ay - ptr.y;
            const d = Math.hypot(dx, dy);
            if (d < hitR * 1.1 && d > 1) {
              const push = (1 - d / (hitR * 1.1)) * 16;
              ax += (dx / d) * push;
              ay += (dy / d) * push;
            }
          }
          const sp = sprites[p.ci];
          const rad = p.size * scaleK * 1.25;
          ctx.globalAlpha = p.alpha * (0.78 + 0.22 * Math.sin(t * 1.2 + p.driftPh));
          ctx.drawImage(sp.spark, ax - rad, ay - rad, rad * 2, rad * 2);
          continue;
        }

        // 计算实时运动中的 3D 目标位置
        computeTarget(mode, p, t, W, H, tgt);

        // 当前 3D 世界位置 = 动态目标 + 物理偏移
        let curX = tgt.x + p.ox;
        let curY = tgt.y + p.oy;
        let curZ = tgt.z + p.oz;

        // 透视投影系数
        const pScale0 = focal / Math.max(1.3, focal - curZ * 0.75);
        const sx0 = W * 0.5 + (curX - W * 0.5) * pScale0;
        const sy0 = H * 0.5 + (curY - H * 0.5) * pScale0;

        const tsScale = focal / Math.max(1.3, focal - tgt.z * 0.75);
        const tsx = W * 0.5 + (tgt.x - W * 0.5) * tsScale;
        const tsy = H * 0.5 + (tgt.y - H * 0.5) * tsScale;

        let disturbed = false;
        if (ptr.active) {
          const dxC = sx0 - ptr.x, dyC = sy0 - ptr.y;
          const dC = Math.hypot(dxC, dyC);
          const dxT = tsx - ptr.x, dyT = tsy - ptr.y;
          const dT = Math.hypot(dxT, dyT);

          // 只要 DNA/结构目标落入光标打断半径，或粒子本身贴近光标，即解除结构束缚进入自由悬浮游动
          if (dT < hitR || dC < hitR * 0.65) {
            disturbed = true;
            const prox = clamp(1 - Math.min(dT, dC) / hitR, 0, 1);

            // 1) 「先快」：刚被打断瞬间给予一次强劲爆发初速，沿独立 3D 离散方向四散开（绝不堆积成硬圆环）
            if (!p.wasFree) {
              const outX = dT > 2 ? dxT / dT : Math.cos(p.scatterAng);
              const outY = dT > 2 ? dyT / dT : Math.sin(p.scatterAng);
              const dirX = outX * 0.45 + Math.cos(p.scatterAng) * 0.85;
              const dirY = outY * 0.45 + Math.sin(p.scatterAng) * 0.85;
              const dLen = Math.hypot(dirX, dirY) || 1;
              const impulse = (180 + p.scatterDist * 260 + Math.min(180, ptrSpeed * 9)) * (0.45 + prox * 0.75);
              p.vx += (dirX / dLen) * impulse + ptr.vx * 3.2;
              p.vy += (dirY / dLen) * impulse + ptr.vy * 3.2;
              p.vz += (Math.sin(p.scatterAng * 1.9) * 2.2);
              p.wasFree = true;
            } else {
              // 光标扫过移动时轻柔带起微尘流场
              if (ptrSpeed > 1.2 && dC < hitR * 1.1) {
                const sw = (1 - dC / (hitR * 1.1)) * dt;
                p.vx += ptr.vx * 14 * sw;
                p.vy += ptr.vy * 14 * sw;
              }
              // 仅对紧贴指针中心极小核心的粒子施加轻推，保持散开后呈自然有机云团分布
              if (dC < hitR * 0.28 && dC > 0.5) {
                const nx = dxC / dC, ny = dyC / dC;
                const push = (hitR * 0.28 - dC) * 4.5 * dt;
                p.vx += nx * push;
                p.vy += ny * push;
              }
            }

            // 迅速切入失重自由悬浮态
            p.disrupt += (Math.min(1, 0.65 + prox * 0.55) - p.disrupt) * (1 - Math.exp(-dt * 11));
          }
        }

        if (disturbed) {
          // 2) 「后慢」：初速按指数阻尼快速平稳降速，转为轻盈失重的 3D 自由悬浮游动
          const damp = Math.exp(-dt * 3.9);
          p.vx *= damp; p.vy *= damp; p.vz *= damp;
          const floatX = Math.cos(t * p.driftFreq + p.driftPh) * p.driftAmp * 0.85
                       + Math.sin(t * p.driftFreq * 0.53 + p.scatterAng) * p.driftAmp * 0.40;
          const floatY = Math.sin(t * p.driftFreq * 0.82 + p.driftPh2) * p.driftAmp * 0.85
                       + Math.cos(t * p.driftFreq * 0.47 + p.scatterAng) * p.driftAmp * 0.40;
          const floatZ = Math.sin(t * p.driftFreq * 0.6 + p.driftPh) * 0.22;
          p.ox += (p.vx + floatX * p.disrupt) * dt;
          p.oy += (p.vy + floatY * p.disrupt) * dt;
          p.oz = clamp(p.oz + (p.vz + floatZ * p.disrupt) * dt, -1.35, 1.35);
        } else {
          // 3) 鼠标移开或目标滚出打断区：严格「先快后慢」指数缓出平滑回补到实时翻滚的 DNA / 结构位置
          p.wasFree = false;
          const vDamp = Math.exp(-dt * 6.5);
          p.vx *= vDamp; p.vy *= vDamp; p.vz *= vDamp;
          p.disrupt *= Math.exp(-dt * 3.4);

          const floatFade = p.disrupt * p.disrupt;
          const floatX = Math.cos(t * p.driftFreq + p.driftPh) * p.driftAmp * 0.45 * floatFade;
          const floatY = Math.sin(t * p.driftFreq * 0.85 + p.driftPh2) * p.driftAmp * 0.45 * floatFade;

          const easeOut = 1 - Math.exp(-dt * p.retRate);
          p.ox = (p.ox + (p.vx + floatX) * dt) * (1 - easeOut);
          p.oy = (p.oy + (p.vy + floatY) * dt) * (1 - easeOut);
          p.oz = (p.oz + p.vz * dt) * (1 - easeOut);
        }

        // 重新投影最终绘制坐标
        curX = tgt.x + p.ox;
        curY = tgt.y + p.oy;
        curZ = tgt.z + p.oz;
        const pScale = focal / Math.max(1.25, focal - curZ * 0.78);
        const sx = W * 0.5 + (curX - W * 0.5) * pScale;
        const sy = H * 0.5 + (curY - H * 0.5) * pScale;

        if (sx < -28 || sx > W + 28 || sy < -28 || sy > H + 28) continue;

        // 纯净 3D 透视深度亮度与尺寸（全程清晰锐利微粒，打散悬浮同样晶莹洁净、无模糊光斑）
        const depthLum = clamp(0.32 + (curZ + 1.0) * 0.36, 0.18, 1.0);
        const twinkle = 0.86 + 0.14 * Math.sin(t * 2.6 + p.driftPh * 3.1);
        const baseA = clamp(p.alpha * depthLum * twinkle * (1 - p.disrupt * 0.10), 0.12, 1);

        const sp = sprites[p.ci];
        const rSharp = p.size * pScale * scaleK * (1.22 - p.disrupt * 0.14);
        ctx.globalAlpha = baseA;
        ctx.drawImage(sp.spark, sx - rSharp, sy - rSharp, rSharp * 2, rSharp * 2);
      }

      // 3. 暗角微压边缘，聚焦视觉主体
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.35, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(1,4,10,0.44)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }

    function resize() {
      const r = wrap.getBoundingClientRect();
      W = Math.max(120, r.width);
      H = Math.max(80, r.height);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderFrame(0.016);
    }
    resize();
    window.addEventListener('resize', resize);

    function onPtrMove(e) {
      const r = wrap.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (x < -12 || x > r.width + 12 || y < -12 || y > r.height + 12) {
        ptr.active = false;
        return;
      }
      if (!ptr.active) { ptr.lx = x; ptr.ly = y; }
      ptr.vx = clamp(x - ptr.lx, -50, 50);
      ptr.vy = clamp(y - ptr.ly, -50, 50);
      ptr.lx = x; ptr.ly = y;
      ptr.x = x; ptr.y = y;
      ptr.active = true;
    }
    function onPtrLeave() {
      ptr.active = false;
      ptr.vx = 0; ptr.vy = 0;
    }

    wrap.addEventListener('pointerenter', onPtrMove, { passive: true });
    wrap.addEventListener('pointermove', onPtrMove, { passive: true });
    wrap.addEventListener('pointerleave', onPtrLeave, { passive: true });
    const card = wrap.closest('a, article, .news-card, .featured-card, .nw-card, .nw-featured, .rel-card');
    if (card && card !== wrap) {
      card.addEventListener('pointermove', onPtrMove, { passive: true });
      card.addEventListener('pointerleave', onPtrLeave, { passive: true });
    }

    function stopLoop() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }
    function kick() {
      if (REDUCED_MOTION) { renderFrame(0.016); return; }
      if (!rafId && visible && !document.hidden) {
        prev = performance.now();
        rafId = requestAnimationFrame(draw);
      }
    }

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => {
        visible = es[0].isIntersecting;
        if (visible) kick();
        else stopLoop();
      }, { rootMargin: '180px' });
      io.observe(wrap);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopLoop();
      else kick();
    });

    function draw(now) {
      rafId = 0;
      if (!visible || document.hidden || !W) return;
      const dt = Math.min(0.04, (now - prev) / 1000);
      prev = now;
      t += dt;
      renderFrame(dt);
      ptr.vx *= 0.82;
      ptr.vy *= 0.82;
      if (!REDUCED_MOTION) rafId = requestAnimationFrame(draw);
    }

    kick();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.theory-cover[data-cover]').forEach(mountCover);
  });
})();
