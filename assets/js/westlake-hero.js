/* ==========================================================================
   西湖十景 · 与首页 WebGL KV 完整对标的水墨分层视差 + 群鸟 + 3D 透视水面波纹 + 机器视觉引擎
   适用页面：
   - 研究页 /research.html：苏堤春晓（319:676 · 首页同源双柳浅滩 + 摇橹轻舟 + 垂柳弹性拂动）
   - 新闻页 /news.html    ：曲院风荷（319:682 · 10层视差 + 湛碧楼 + 风荷轻曳）
   - 关于页 /about.html   ：断桥残雪（319:688 · 首页同源右山保俶塔 + 左岸断桥白堤）
   与首页 home-kv-webgl.js 保持一致的四大核心能力：
   1. 3D 空间网格 Boids 群鸟算法 + 鼠标引导领航 + 首页同款毛笔新月翼墨鸟 + 山脊实景遮挡裁剪
   2. 真正 3D 湖面透视投影波动方程（在世界湖面坐标 (w.x, w.z) 迭代波场并按首页 camera 透视
      w = (sx, FOCAL) * CAM_H / d 投射回屏幕：远处水际波纹压缩成细长水平椭圆、近岸沿湖面透视展开；
      滚动至下方正文区域后由 #pgWater 无缝接力为顶视水平波纹）
   3. 首页同款机器视觉 HUD（墨蓝角框 VIS_INK + 朱印准星 VIS_SEAL + 飞鸟星图连线 + 山峰/地标识别
      + 真实透视投影 WAKE 尾迹与 R-01 扩散波前弧线）
   4. 严格按 Figma ±px 标注的分层视差位移 + 垂柳/风荷弹簧阻尼 + 乌篷小舟轻漾
   ========================================================================== */
(function () {
  'use strict';

  const MONO = '"IBM Plex Mono", Menlo, Consolas, monospace';
  const kvT = s => (window.__kvT ? window.__kvT(s) : s);
  const VIS_INK = '30,34,82';
  const VIS_TXT = '22,24,44';
  const VIS_SEAL = '181,64,47';
  const VIS_FONT = MONO.replace('monospace', '-apple-system, "PingFang SC", "Noto Sans CJK SC", sans-serif');
  const REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const CAM_D = 18.8;
  const FOV_RAD = 20 * Math.PI / 180;
  const HALF_VIEW = CAM_D * Math.tan(FOV_RAD);
  const BIRD_F = 1 / Math.tan(FOV_RAD);

  /* 与首页 home-kv-webgl.js 完全一致的 3D 湖面透视投影参数 */
  const FOCAL = 1.2;
  const CAM_H = 1.0;
  const LAKE_PAR = 0.144;
  const SIM_N = 240;
  const SIM_X0 = -8.5;
  const SIM_Z0 = 1.05;
  const SIM_SIZE = 17.0;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const hash = n => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };

  /* ---------- 1. 首页同款 3D 空间网格 Boids 群鸟算法 ---------- */
  function createBoids(count, bounds, random = Math.random) {
    const position = new Float32Array(count * 3), velocity = new Float32Array(count * 3);
    const acceleration = new Float32Array(count * 3), previousAcceleration = new Float32Array(count * 3);
    const speed = new Float32Array(count), size = new Float32Array(count), influence = new Float32Array(count);
    const selected = new Uint8Array(count), next = new Int32Array(count);
    let hx = bounds.x, hy = bounds.y, hz = bounds.z, cameraDistance = bounds.cameraDistance || Infinity, time = 0;
    const cellSize = 1.65, sight2 = cellSize * cellSize;
    let nx, ny, nz, head, gridX, gridY, gridZ;

    function resize(b) {
      hx = b.x; hy = b.y; hz = b.z;
      if (b.cameraDistance !== undefined) cameraDistance = b.cameraDistance > 0 ? b.cameraDistance : Infinity;
      gridX = hx * (1 + hz / cameraDistance) + 4;
      gridY = hy * (1 + hz / cameraDistance) + 4;
      gridZ = hz + 4;
      nx = Math.max(1, Math.ceil(gridX * 2 / cellSize));
      ny = Math.max(1, Math.ceil(gridY * 2 / cellSize));
      nz = Math.max(1, Math.ceil(gridZ * 2 / cellSize));
      head = new Int32Array(nx * ny * nz);
    }
    resize(bounds);

    const rand = (a, b) => a + (b - a) * random();
    const seeds = Array.from({ length: 6 }, (_, g) => ({
      x: rand(-hx * .76, hx * .76),
      y: rand(-hy * .70, hy * .70),
      z: rand(-hz * .72, hz * .72),
      a: g * 2.39996
    }));
    for (let i = 0; i < count; i++) {
      const p = i * 3, s = seeds[i % seeds.length], u = rand(-2.4, 2.4), v = rand(-.65, .65);
      position[p] = clamp(s.x + Math.cos(s.a) * u + Math.sin(s.a) * v, -hx * .92, hx * .92);
      position[p + 1] = clamp(s.y + rand(-.55, .55), -hy * .86, hy * .86);
      position[p + 2] = clamp(s.z + Math.sin(s.a) * u * .65 + rand(-.55, .55), -hz * .9, hz * .9);
      const persp = 1 - position[p + 2] / cameraDistance;
      position[p] = clamp(position[p], -hx * persp * .92, hx * persp * .92);
      position[p + 1] = clamp(position[p + 1], -hy * persp * .86, hy * persp * .86);
      speed[i] = rand(1.65, 2.35);
      size[i] = rand(.78, 1.22);
      const dx = Math.cos(s.a) + rand(-.2, .2), dy = Math.sin(s.a * 1.37) * .42 + rand(-.12, .12), dz = Math.sin(s.a) + rand(-.2, .2);
      const d = Math.hypot(dx, dy, dz) || 1;
      velocity[p] = dx / d * speed[i];
      velocity[p + 1] = dy / d * speed[i];
      velocity[p + 2] = dz / d * speed[i];
    }

    const pointer = { active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0 };
    const ranked = Array.from({ length: count }, () => [0, 0]);

    function step(dt) {
      time += dt;
      selected.fill(0);
      const moving = pointer.active && Math.hypot(pointer.vx, pointer.vy) > .001;
      if (moving) {
        for (let i = 0; i < count; i++) {
          const p = i * 3, sc = 1 - position[p + 2] / cameraDistance;
          const dx = position[p] / sc - pointer.x, dy = position[p + 1] / sc - pointer.y;
          ranked[i][0] = dx * dx + dy * dy + position[p + 2] * position[p + 2] * .06;
          ranked[i][1] = i;
        }
        ranked.sort((a, b) => a[0] - b[0]);
        const lead = Math.max(3, Math.round(count * .15));
        for (let i = 0; i < Math.min(lead, count); i++) if (ranked[i][0] < 12) selected[ranked[i][1]] = 1;
      }
      for (let i = 0; i < count; i++) {
        influence[i] += (selected[i] - influence[i]) * (1 - Math.exp(-dt * (selected[i] ? 7 : 9)));
      }
      head.fill(-1);
      for (let i = 0; i < count; i++) {
        const p = i * 3;
        const ix = clamp(Math.floor((position[p] + gridX) / cellSize), 0, nx - 1);
        const iy = clamp(Math.floor((position[p + 1] + gridY) / cellSize), 0, ny - 1);
        const iz = clamp(Math.floor((position[p + 2] + gridZ) / cellSize), 0, nz - 1);
        const key = (iz * ny + iy) * nx + ix;
        next[i] = head[key]; head[key] = i;
      }
      for (let i = 0; i < count; i++) {
        const p = i * 3, x = position[p], y = position[p + 1], z = position[p + 2];
        const vx = velocity[p], vy = velocity[p + 1], vz = velocity[p + 2], s = Math.hypot(vx, vy, vz);
        const ix = clamp(Math.floor((x + gridX) / cellSize), 0, nx - 1);
        const iy = clamp(Math.floor((y + gridY) / cellSize), 0, ny - 1);
        const iz = clamp(Math.floor((z + gridZ) / cellSize), 0, nz - 1);
        let ax = 0, ay = 0, az = 0, cx = 0, cy = 0, cz = 0, sx = 0, sy = 0, sz = 0, n = 0;
        for (let gz = Math.max(0, iz - 1); gz <= Math.min(nz - 1, iz + 1); gz++) {
          for (let gy = Math.max(0, iy - 1); gy <= Math.min(ny - 1, iy + 1); gy++) {
            for (let gx = Math.max(0, ix - 1); gx <= Math.min(nx - 1, ix + 1); gx++) {
              for (let j = head[(gz * ny + gy) * nx + gx]; j !== -1; j = next[j]) {
                if (i === j) continue;
                const q = j * 3, dx = position[q] - x, dy = position[q + 1] - y, dz = position[q + 2] - z;
                const d2 = dx * dx + dy * dy + dz * dz;
                if (d2 > .000001 && d2 < sight2) {
                  if (d2 < .27) {
                    const repel = (.27 - d2) / (d2 + .025);
                    sx -= dx * repel; sy -= dy * repel; sz -= dz * repel;
                  }
                  if ((dx * vx + dy * vy + dz * vz) > -.35 * Math.sqrt(d2) * s) {
                    n++; ax += velocity[q]; ay += velocity[q + 1]; az += velocity[q + 2];
                    cx += dx; cy += dy; cz += dz;
                  }
                }
              }
            }
          }
        }
        let fx = sx * 2.6, fy = sy * 2.6, fz = sz * 2.6;
        if (n) {
          const length = Math.hypot(ax, ay, az) || 1, alignment = 1.8;
          fx += (ax / length * speed[i] - vx) * alignment;
          fy += (ay / length * speed[i] - vy) * alignment;
          fz += (az / length * speed[i] - vz) * alignment;
          fx += cx / n * .32; fy += cy / n * .32; fz += cz / n * .32;
        }
        const flow = .15;
        fx += Math.sin(z * .67 + time * .12) * flow;
        fy += Math.sin(x * .34 - z * .52 + time * .15) * .30;
        fz += Math.cos(x * .43 + y * .5 - time * .09) * flow;
        if (influence[i] > .001 && moving) {
          const dl = Math.hypot(pointer.vx, pointer.vy) || 1;
          const dx = pointer.vx / dl, dy = pointer.vy / dl, guide = 3.5 * influence[i];
          fx += (dx * 3.45 - vx) * guide;
          fy += (dy * 3.45 - vy) * guide;
          fz += (0 - vz) * guide * .25;
        }
        const look = 1.15, px = x + vx * look, py = y + vy * look, pz = z + vz * look;
        const projected = clamp(1 - pz / cameraDistance, .4, 1.6), current = clamp(1 - z / cameraDistance, .4, 1.6);
        fx -= Math.sign(px) * Math.max(0, Math.abs(px) - hx * projected * .88) * 2.5;
        fy -= Math.sign(py) * Math.max(0, Math.abs(py) - hy * projected * .83) * 2.7;
        fz -= Math.sign(pz) * Math.max(0, Math.abs(pz) - hz * .85) * 2.5;
        fx -= Math.sign(x) * Math.max(0, Math.abs(x) - hx * current) * 5;
        fy -= Math.sign(y) * Math.max(0, Math.abs(y) - hy * current) * 5;
        fz -= Math.sign(z) * Math.max(0, Math.abs(z) - hz) * 5;
        const force = Math.hypot(fx, fy, fz), limit = 3.5 + influence[i] * 3, k = force > limit ? limit / force : 1;
        const blend = 1 - Math.exp(-dt * (6.5 + influence[i] * 2));
        acceleration[p] = previousAcceleration[p] + (fx * k - previousAcceleration[p]) * blend;
        acceleration[p + 1] = previousAcceleration[p + 1] + (fy * k - previousAcceleration[p + 1]) * blend;
        acceleration[p + 2] = previousAcceleration[p + 2] + (fz * k - previousAcceleration[p + 2]) * blend;
      }
      for (let i = 0; i < count; i++) {
        const p = i * 3;
        let vx = velocity[p] + acceleration[p] * dt;
        let vy = velocity[p + 1] + acceleration[p + 1] * dt;
        let vz = velocity[p + 2] + acceleration[p + 2] * dt;
        const s = Math.hypot(vx, vy, vz) || .001;
        const wanted = clamp(s + (speed[i] - s) * dt * .7, 1.25, 3.7), k = wanted / s;
        velocity[p] = vx * k; velocity[p + 1] = vy * k; velocity[p + 2] = vz * k;
        position[p] += velocity[p] * dt; position[p + 1] += velocity[p + 1] * dt; position[p + 2] += velocity[p + 2] * dt;
      }
      previousAcceleration.set(acceleration);
    }
    return { position, velocity, size, pointer, step, resize, count };
  }

  /* ---------- 2. 首页同款机器视觉基础绘制原语 ---------- */
  function box(c, x, y, w, h, a, col, full) {
    c.strokeStyle = `rgba(${col},${a.toFixed(3)})`;
    c.lineWidth = .85;
    if (full) { c.strokeRect(x - w / 2, y - h / 2, w, h); return; }
    const l = Math.min(9, w * .24, h * .3);
    c.beginPath();
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const px = x + sx * w / 2, py = y + sy * h / 2;
        c.moveTo(px - sx * l, py); c.lineTo(px, py); c.lineTo(px, py - sy * l);
      }
    }
    c.stroke();
  }

  function cross(c, x, y, r, a, col) {
    c.strokeStyle = `rgba(${col},${a.toFixed(3)})`;
    c.lineWidth = .85;
    c.beginPath();
    c.moveTo(x - r, y); c.lineTo(x - r * .35, y);
    c.moveTo(x + r * .35, y); c.lineTo(x + r, y);
    c.moveTo(x, y - r); c.lineTo(x, y - r * .35);
    c.moveTo(x, y + r * .35); c.lineTo(x, y + r);
    c.stroke();
  }

  const freeOf = (used, r) => !used.some(u =>
    r.x < u.x + u.w + 6 && r.x + r.w + 6 > u.x &&
    r.y < u.y + u.h + 4 && r.y + r.h + 4 > u.y
  );

  function readout(c, x, y, lines, a, maxW, safeTop = 98, maxH = 9999, used = null) {
    c.font = `10px ${VIS_FONT}`;
    const w0 = c.measureText(lines[0]).width;
    c.font = `9px ${VIS_FONT}`;
    const w1 = lines[1] ? c.measureText(lines[1]).width : 0;
    const w = Math.max(w0, w1);
    const h = lines[1] ? 26 : 13;
    if (x + w > maxW - 14) x = Math.max(14, x - w - 32);
    if (x < 14) x = 14;
    if (y < safeTop) y = safeTop;
    if (y > maxH - 22) y = maxH - 22;
    if (used) {
      for (let tries = 0; tries < 4; tries++) {
        const rect = { x, y: y - 10, w, h };
        if (freeOf(used, rect)) break;
        y += 30;
        if (y > maxH - 22) return null;
      }
      if (!freeOf(used, { x, y: y - 10, w, h })) return null;
    }
    c.textBaseline = 'alphabetic';
    c.font = `10px ${VIS_FONT}`;
    c.fillStyle = `rgba(${VIS_TXT},${(a * .92).toFixed(3)})`;
    c.fillText(lines[0], x, y);
    if (lines[1]) {
      c.font = `9px ${VIS_FONT}`;
      c.fillStyle = `rgba(${VIS_INK},${(a * .72).toFixed(3)})`;
      c.fillText(lines[1], x, y + 12);
    }
    const r = { x, y: y - 10, w, h };
    if (used) used.push(r);
    return r;
  }

  function measureLines(c, lines) {
    c.font = `10px ${VIS_FONT}`;
    const w0 = c.measureText(lines[0]).width;
    c.font = `9px ${VIS_FONT}`;
    const w1 = lines[1] ? c.measureText(lines[1]).width : 0;
    return { w: Math.max(w0, w1), h: lines[1] ? 24 : 12 };
  }

  /* 统一引线标注：先水平向外延展、再 45° 斜向折出，文字精确贴合引线末端（不脱离、不反折回框内、不撞导航栏与标题） */
  function drawCallout(c, anchorL, anchorR, y0, prefDir, vDir, lines, a, maxW, safeTop, maxH, used) {
    const { w, h } = measureLines(c, lines);
    const hRun = 22, diag = 18, gap = 8;
    const totalX = hRun + diag + gap + w;
    const fitsRight = anchorR + totalX <= maxW - 14;
    const fitsLeft = anchorL - totalX >= 14;
    let dir = prefDir;
    if (dir > 0 && !fitsRight && fitsLeft) dir = -1;
    else if (dir < 0 && !fitsLeft && fitsRight) dir = 1;

    const ay = clamp(y0, safeTop + 8, maxH - 34);
    let vd = vDir;
    if (vd < 0 && ay - diag < safeTop + 8) vd = 1;
    if (vd > 0 && ay + diag + h > maxH - 12) vd = -1;

    const place = (d) => {
      const x0 = d > 0 ? anchorR : anchorL;
      const x1 = x0 + d * hRun;
      const x2 = x1 + d * diag;
      const y2 = clamp(ay + vd * diag, safeTop + 10, maxH - h - 8);
      const tx = clamp(d > 0 ? (x2 + gap) : (x2 - gap - w), 14, maxW - w - 14);
      const ty = vd >= 0 ? (y2 + 4) : (y2 - (lines[1] ? 10 : 2));
      return { x0, x1, x2, y2, tx, ty, rect: { x: tx, y: ty - 10, w, h } };
    };

    let p = place(dir);
    // 仅当反向同样位于框外且不越界时才允许换边，绝不折回框内遮挡元素本身
    if (used && !freeOf(used, p.rect)) {
      const altFits = dir > 0 ? fitsLeft : fitsRight;
      if (altFits) {
        const alt = place(-dir);
        if (freeOf(used, alt.rect)) p = alt;
      }
    }

    c.strokeStyle = `rgba(${VIS_INK},${(a * .55).toFixed(3)})`;
    c.beginPath();
    c.moveTo(p.x0, ay);
    c.lineTo(p.x1, ay);
    c.lineTo(p.x2, p.y2);
    c.stroke();

    c.textBaseline = 'alphabetic';
    c.font = `10px ${VIS_FONT}`;
    c.fillStyle = `rgba(${VIS_TXT},${(a * .92).toFixed(3)})`;
    c.fillText(lines[0], p.tx, p.ty);
    if (lines[1]) {
      c.font = `9px ${VIS_FONT}`;
      c.fillStyle = `rgba(${VIS_INK},${(a * .72).toFixed(3)})`;
      c.fillText(lines[1], p.tx, p.ty + 12);
    }
    if (used) used.push(p.rect);
    return p.rect;
  }

  /* ---------- 3. 西湖三景最新 Figma 构图专属配置 ---------- */
  const SCENE_CFG = {
    sudi: {
      stageScale: 1.0,
      waterline: 450 / 660, // 严格对齐 Figma 294:16845 红线水平线 Y=450（68.18%）
      webgl: {
        paintW: 1920,
        paintH: 660,
        paper: [0.933, 0.934, 0.945],      // #eeeef1（与首页 KV_PAPER 完全同源）
        shorePaper: [0.988, 0.988, 0.988], // #fcfcfc（与 01C/01F 山脚入雾无缝相接）
        water: [0.804, 0.816, 0.818],      // 与首页青绿水墨一致的清淡西湖湖色
        reflScale: 1.42,                   // 让远山峰峦与两岸垂柳一同在 210px 湖面清晰倒映
        simX0: -11.5,
        simZ0: 1.6,
        simSize: 23.0,
        shoreBankIdx: 5,                   // 03 双柳浅滩前景低岸（y=450..464 自然延伸到湖面上）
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
          startU: 0.2005,        // Figma 初始构图中心 x = (269+501)/2 / 1920 = 0.2005
          waterlineY: 505,       // 贴合船底龙骨实际吃水线
          hullW: 232,            // 船身实体宽 232px
          hullH: 25,             // 船身实体高 25px（吃水至船首尖）
          speed: 0.0048,         // 从左至右慢慢慢慢缓缓行舟（1920px 下约 9.2px/s，悠然舒缓）
          px: 18
        }
      },
      mountains: [
        { match: 'l1a_left_mt', id: '01', name: '北高峰', dist: 3.8, depth: 23.0 },
        { match: 'l1b_right_mt', id: '02', name: '孤山远岫', dist: 3.2, depth: 23.0 },
        { match: 'l1d_left_mid_mt', id: '03', name: '南屏山麓', dist: 2.1, depth: 20.2 },
        { match: 'l1e_right_mid_mt', id: '04', name: '苏堤北岭', dist: 1.9, depth: 19.6 }
      ],
      landmarks: [
        {
          id: 'boat', match: 'l5a_boat', kind: 'water',
          title: '苏堤春晓 · 摇橹轻舟',
          sub: '30.2418°N 120.1382°E  28 m',
          rx: 0.2005, ry: 0.746, rw: 0.125, rh: 0.052, baseOff: 0.019, px: 18, bob: true, movingBoat: true
        },
        {
          id: 'double_willow', match: 'l3_double_willow', kind: 'water',
          title: '苏堤春晓 · 双柳浅滩',
          sub: '30.2435°N 120.1398°E  215 m',
          rx: 0.928, ry: 0.528, rw: 0.140, rh: 0.358, baseOff: 0.156, px: 24, calloutYFrac: 0.28
        },
        {
          id: 'willow', match: 'l4_fg_willow', kind: 'sway',
          title: '苏堤垂柳 · 烟柳画桥',
          sub: '30.2414°N 120.1376°E',
          rx: 0.095, ry: 0.372, rw: 0.184, rh: 0.706, px: 20, calloutYFrac: 0.26
        }
      ]
    },
    quyuan: {
      stageScale: 1.0,
      waterline: 629 / 660, // 严格对齐 Figma 294:3538 红线水平线 Y=629（95.30%）
      webgl: {
        paintW: 1920,
        paintH: 660,
        paper: [0.933, 0.934, 0.945],      // #eeeef1（与首页 KV_PAPER 完全同源）
        shorePaper: [0.988, 0.988, 0.988], // #fcfcfc（与 01C/01F 山脚入雾无缝相接）
        water: [0.804, 0.816, 0.818],      // 与首页青绿水墨一致的清淡西湖湖色
        reflScale: 1.55,                   // 让风荷、湛碧楼与栖霞远山在红线下方湖面清晰倒映
        shoreMistMin: 0.86,
        shoreMistMax: 0.96,
        shoreMistDecay: 0.025,
        extRatio: 0.66,                    // 红线位于 y=629，向下延展湖面至置顶头条两侧及下方并平滑融白
        extMin: 310,
        extMax: 435,
        fadeAboveBottom: -0.14,            // 距红线约 123px 下方开始长距融白（与研究页湖面强度一致）
        ezAboveBottom: -0.14,
        pgWaterHandover: 0.65,
        hudExtRatio: 0.72,                 // 允许湖面 WAKE / R-xx 机器视觉在置顶卡两侧水域延展呈现
        simX0: -11.5,
        simZ0: 1.5,
        simSize: 23.0,
        layers: [
          { src: 'assets/scenes/sudi/l1a_left_mt.png',          x: 0,    y: 148, w: 920,  h: 408, px: 8,  opacity: 0.88, edgeL: true, reflBoost: 2.95 },
          { src: 'assets/scenes/sudi/l1b_right_mt.png',         x: 908,  y: 120, w: 1012, h: 310, px: 10, opacity: 0.88, edgeR: true, reflBoost: 2.95 },
          { src: 'assets/scenes/quyuan/l1d_left_mid_mt.png',    x: 48,   y: 192, w: 1200, h: 400, px: 14, opacity: 1.0,  reflBoost: 2.85 },
          { src: 'assets/scenes/quyuan/l1e_right_mid_mt.png',   x: 1160, y: 210, w: 760,  h: 450, px: 16, opacity: 1.0,  edgeR: true, reflBoost: 2.85 },
          { src: 'assets/scenes/quyuan/l2_pavilion_v2.png',     x: 772,  y: 242, w: 1094, h: 364, px: 16, opacity: 1.0,  reflBoost: 2.15 },
          { src: 'assets/scenes/quyuan/l3_left_lotus_v2.png',   x: 0,    y: 200, w: 591,  h: 394, px: 28, opacity: 1.0,  reflOnly: true, reflBoost: 1.12 },
          { src: 'assets/scenes/quyuan/l4_right_lotus_full.png',x: 1448, y: 231, w: 545,  h: 363, px: 24, opacity: 1.0,  reflOnly: true, reflBoost: 1.12 }
        ],
        mists: [
          { after: 1, y: 200, h: 460, stop: 0.4348, r: 0.988, g: 0.988, b: 0.988, a: 1.0 },
          { after: 3, y: 278, h: 382, stop: 0.3200, r: 0.988, g: 0.988, b: 0.988, a: 1.0 }
        ]
      },
      mountains: [
        { match: 'l1a_left_mt', id: '01', name: '栖霞岭', dist: 3.4, depth: 23.0 },
        { match: 'l1b_right_mt', id: '02', name: '宝石山', dist: 2.9, depth: 23.0 },
        { match: 'l1d_left_mid_mt', id: '03', name: '岳湖远岫', dist: 1.8, depth: 20.0 },
        { match: 'l1e_right_mid_mt', id: '04', name: '孤山西麓', dist: 1.5, depth: 19.4 }
      ],
      landmarks: [
        {
          id: 'pavilion', match: 'l2_pavilion_v2', kind: 'tower', storeys: 2,
          title: '曲院风荷 · 湛碧楼',
          sub: 'H 14.2 m · 2 层 · 30.2496°N 120.1328°E',
          rx: 0.822, ry: 0.690, rw: 0.114, rh: 0.192, px: 16, calloutVDir: -1
        },
        {
          id: 'lotus_l', match: 'l3_left_lotus_v2', kind: 'sway',
          title: '曲院风荷 · 左岸莲池',
          sub: '30.2492°N 120.1321°E',
          rx: 0.0943, ry: 0.6223, rw: 0.188, rh: 0.558, px: 28, swayIdx: 0, calloutYFrac: 0.16, calloutVDir: 1
        },
        {
          id: 'lotus_r', match: 'l4_right_lotus_full', kind: 'sway',
          title: '曲院风荷 · 右岸清荷',
          sub: '30.2495°N 120.1334°E',
          rx: 0.9155, ry: 0.7241, rw: 0.170, rh: 0.349, px: 24, swayIdx: 1, calloutYFrac: 0.18, calloutVDir: -1
        }
      ]
    },
    duanqiao: {
      stageScale: 1.0,
      waterline: 510 / 660, // 严格对齐 Figma 294:3983 红线水平线 Y=510（77.27%，紧贴断桥桥洞水际）
      webgl: {
        paintW: 1920,
        paintH: 660,
        paper: [0.933, 0.934, 0.945],      // #eeeef1（与首页 KV_PAPER 完全同源）
        shorePaper: [0.988, 0.988, 0.988], // #fcfcfc（与 01C/04 山脚湖雾无缝相接）
        water: [0.804, 0.816, 0.818],      // 与首页青绿水墨一致的清淡西湖湖色
        reflScale: 1.35,                   // 断桥石拱、宝石山与保俶塔在水波中自然倒映
        shoreMistMin: 0.14,                // 桥墩实体触水处直连倒影无白缝；开阔水际保持 0.92 柔雾
        shoreMistMax: 0.92,
        shoreMistDecay: 0.022,
        extRatio: 0.42,                    // 参考首页长距融白，平滑融入下方公司简介留白
        extMin: 195,
        extMax: 270,
        fadeAboveBottom: 0.08,             // 距红线约 97px 下方起淡，保留充足断桥倒影同时让下方简介背景澄澈
        ezAboveBottom: 0.01,
        pgWaterHandover: 0.48,
        hudExtRatio: 0.28,
        simX0: -11.5,
        simZ0: 1.5,
        simSize: 23.0,
        layers: [
          { src: 'assets/scenes/sudi/l1a_left_mt.png',          x: 0,    y: 148, w: 920,  h: 408, px: 8,  opacity: 0.64, edgeL: true, reflBoost: 3.10 },
          { src: 'assets/scenes/sudi/l1b_right_mt.png',         x: 908,  y: 120, w: 1012, h: 310, px: 10, opacity: 0.67, edgeR: true, reflBoost: 3.10 },
          { src: 'assets/scenes/duanqiao/l2_right_mt_v2.png',   x: 1174, y: 196, w: 858,  h: 314, px: 16, opacity: 1.0,  edgeR: true, reflBoost: 2.05 },
          { src: 'assets/scenes/duanqiao/l2b_baoshu_pagoda.png',x: 1642, y: 104, w: 24,   h: 96,  px: 16, opacity: 0.40, reflBoost: 1.95 },
          { src: 'assets/scenes/duanqiao/l3_left_mid_mt.png',   x: -100, y: 194, w: 880,  h: 372, px: 14, opacity: 0.30, edgeL: true, reflBoost: 2.45 },
          { src: 'assets/scenes/duanqiao/l4_bridge_v2.png',     x: -21,  y: 417, w: 894,  h: 186, px: 18, opacity: 0.56, edgeL: true, reflBoost: 1.38 }
        ],
        mists: [
          { after: 1, y: 200, h: 460, stop: 0.4348, r: 0.988, g: 0.988, b: 0.988, a: 1.0 },
          { after: 4, y: 282, h: 327, stop: 0.5000, r: 0.988, g: 0.988, b: 0.988, a: 1.0 }
        ]
      },
      mountains: [
        { match: 'l1a_left_mt', id: '01', name: '栖霞远山', dist: 4.1, depth: 23.0 },
        { match: 'l1b_right_mt', id: '02', name: '北山远岫', dist: 3.6, depth: 23.0 },
        { match: 'l3_left_mid_mt', id: '03', name: '孤山雪岭', dist: 2.2, depth: 20.6 },
        { match: 'l2_right_mt_v2', id: '04', name: '宝石山', dist: 1.4, depth: 19.3 }
      ],
      landmarks: [
        {
          id: 'pagoda', match: 'l2b_baoshu_pagoda', kind: 'tower', storeys: 7,
          title: '保俶塔 · 宝石山巅',
          sub: 'H 45.3 m · 7 层 · 30.2621°N 120.1456°E',
          rx: 0.8615, ry: 0.2345, rw: 0.019, rh: 0.144, px: 16, calloutVDir: 1
        },
        {
          id: 'bridge', match: 'l4_bridge_v2', kind: 'water', labelDir: 1,
          title: '断桥残雪 · 白堤东端',
          sub: 'SPAN 8.8 m · 30.2584°N 120.1512°E',
          rx: 0.1615, ry: 0.7055, rw: 0.324, rh: 0.138, baseOff: 0.068, px: 18, calloutYFrac: 0.34, calloutVDir: -1
        }
      ]
    }
  };

  /* ---------- 4. 单个水墨首屏引擎挂载 ---------- */
  function mountHero(hero) {
    const scene = hero.dataset.scene || 'sudi';
    const cfg = SCENE_CFG[scene] || SCENE_CFG.sudi;
    const STAGE_SCALE = cfg.stageScale || 1.0;
    const HORIZON = 1 - cfg.waterline; // 与首页一致：水际线距底部的归一化高度

    const cv = hero.querySelector('.ink-hero-canvas');
    const layers = Array.from(hero.querySelectorAll('.ink-layer[data-px]'));
    const fgWillow = hero.querySelector('[data-sway="willow"]');
    const lotusEls = Array.from(hero.querySelectorAll('[data-sway="lotus"]'));
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    function hydrateStageLayers(onlyFg) {
      hero.querySelectorAll('.ink-stage img[data-src]').forEach(img => {
        if (onlyFg && img.dataset.fg !== '1') return;
        if (img.getAttribute('src')) return;
        const key = img.dataset.src;
        img.src = (window.XC_SCENE_ASSETS && window.XC_SCENE_ASSETS[key]) || key;
      });
    }

    // 优先启用首页同源 WebGL2 湖面水波与倒映引擎；未配置 WebGL 或上下文丢失时回退至静态/2D 透视水面
    let glHero = null;
    const glCfg = Object.assign({}, cfg, {
      onReady: () => {
        if (REDUCED_MOTION && typeof renderStaticOnce === 'function') renderStaticOnce();
      },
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
        cv.parentNode.insertBefore(wcv, cv);
      }
      wctx = wcv.getContext('2d');
    }

    let W = 1, H = 1, dpr = Math.min(window.devicePixelRatio || 1, 2), aspect = 1;
    const wlY = () => H * cfg.waterline;

    /* ---- 3D 世界湖面坐标 (w.x, w.z) 2D 波动方程双缓冲（仅非 WebGL 回退路径使用） ---- */
    let simA = glHero ? null : new Float32Array(SIM_N * SIM_N);
    let simB = glHero ? null : new Float32Array(SIM_N * SIM_N);
    let simSteps = 0, simLive = false, simQuiet = 99;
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

    function lakeToScreen(wx, wz) {
      if (glHero) return glHero.lakeToScreen(wx, wz);
      if (wz < 0.25) return null;
      const d = CAM_H * FOCAL / wz;
      const X = ((wx - parCur * LAKE_PAR) * FOCAL / wz / aspect + 0.5) * W;
      const Y = (1 - (HORIZON - d)) * H;
      return Y > wlY() + 2 ? [X, Y] : null;
    }

    /* 在世界湖面空间 (wx, wz) 沿线段 (ax,az)->(bx,bz) 注入平滑对称圆波（投影到屏幕自动呈透视椭圆展开） */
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

    function stepAndRenderPerspectiveWater(t) {
      if (!simLive || !wctx || !outImg) return;
      // 1. 世界湖面空间 2D 波动方程迭代（两子步，真正 ping-pong 交换缓冲，产生丝滑同心波环）
      const N = SIM_N;
      for (let sub = 0; sub < 2; sub++) {
        for (let y = 1; y < N - 1; y++) {
          let i = y * N + 1;
          for (let x = 1; x < N - 1; x++, i++) {
            simB[i] = ((simA[i - 1] + simA[i + 1] + simA[i - N] + simA[i + N]) * .5 - simB[i]) * .985;
          }
        }
        // 边缘柔性吸收层，防止硬边界反射
        for (let y = 1; y < N - 1; y++) {
          const r = y * N;
          simB[r + 1] *= .88; simB[r + N - 2] *= .88;
        }
        for (let x = 1; x < N - 1; x++) {
          simB[N + x] *= .88; simB[(N - 2) * N + x] *= .88;
        }
        const tmp = simA; simA = simB; simB = tmp;
        simSteps++;
      }

      // 2. 按真实 3D 湖面透视投影光栅化每一像素：w = (sx, FOCAL) * CAM_H / d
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

          // 中心平滑双线性梯度（跨 2 格采样，彻底消除远处高频采样锯齿）
          const hL = simA[r0 + iu - 1] * (1 - fv) + simA[r1 + iu - 1] * fv;
          const hR = simA[r0 + iu + 2] * (1 - fv) + simA[r1 + iu + 2] * fv;
          const hD = simA[(iv - 1) * N + iu] * (1 - fu) + simA[(iv - 1) * N + iu + 1] * fu;
          const hU = simA[(iv + 2) * N + iu] * (1 - fu) + simA[(iv + 2) * N + iu + 1] * fu;
          const slopeX = (hR - hL) * 0.35;
          const slopeZ = (hU - hD) * 0.35;

          // 严格对齐首页 FINAL_FS 湖面光影方向：vec2(-0.30, 0.95)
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

    /* ---- 山脊 alpha 轮廓（用于真实飞鸟山脊遮挡 + 山峰机器视觉识别） ---- */
    const ridges = [];
    function extractRidgeFromImg(srcImg, domEl, meta) {
      if (!srcImg.complete || !srcImg.naturalWidth) return;
      const cw = 260, ch = 120;
      const oc = document.createElement('canvas');
      oc.width = cw; oc.height = ch;
      const ox = oc.getContext('2d', { willReadFrequently: true });
      ox.drawImage(srcImg, 0, 0, cw, ch);
      let d;
      try { d = ox.getImageData(0, 0, cw, ch).data; } catch (_) { return; }
      let amax = 0;
      for (let k = 3; k < d.length; k += 4) if (d[k] > amax) amax = d[k];
      const thr = clamp(amax * .16, 12, 32);
      const ys = new Float32Array(cw).fill(Infinity);
      for (let col = 0; col < cw; col++) {
        for (let row = 0; row < ch - 3; row++) {
          const k = (row * cw + col) * 4 + 3;
          if (d[k] > thr && d[k + cw * 4] > thr && d[k + cw * 8] > thr) {
            ys[col] = row / ch;
            break;
          }
        }
      }
      const leftPct = parseFloat(domEl.style.left) / 100 || 0;
      const topPct = parseFloat(domEl.style.top) / 100 || 0;
      const wPct = parseFloat(domEl.style.width) / 100 || 1;
      const hPct = parseFloat(domEl.style.height) / 100 || 1;
      const pxAmp = parseFloat(domEl.dataset.px) || 0;
      ridges.push({
        el: domEl, id: meta.id, name: meta.name, dist: meta.dist, depth: meta.depth,
        leftPct, topPct, wPct, hPct, pxAmp, ys, cw
      });
    }
    cfg.mountains.forEach(m => {
      const imgEl = layers.find(el => (el.getAttribute('data-src') || el.getAttribute('src') || '').includes(m.match));
      if (!imgEl) return;
      const rawSrc = imgEl.getAttribute('data-src') || imgEl.getAttribute('src') || '';
      const inlined = window.XC_SCENE_ASSETS && window.XC_SCENE_ASSETS[rawSrc];
      if (inlined) {
        const cleanImg = new Image();
        cleanImg.onload = () => extractRidgeFromImg(cleanImg, imgEl, m);
        cleanImg.src = inlined;
      } else if (imgEl.getAttribute('src') && imgEl.complete && imgEl.naturalWidth) {
        extractRidgeFromImg(imgEl, imgEl, m);
      } else if (imgEl.getAttribute('src')) {
        imgEl.addEventListener('load', () => extractRidgeFromImg(imgEl, imgEl, m), { once: true });
      }
    });

    function stageMapX(fracX, dxPx) {
      return (0.5 + (fracX - 0.5) * STAGE_SCALE) * W + dxPx * STAGE_SCALE;
    }
    function stageMapY(fracY) {
      return (0.5 + (fracY - 0.5) * STAGE_SCALE) * H;
    }

    function ridgeYAt(r, screenX, parCur) {
      const scaleW = W / 1920;
      const dxPx = -parCur * r.pxAmp * scaleW;
      const x0 = stageMapX(r.leftPct, dxPx);
      const rw = r.wPct * W * STAGE_SCALE;
      const u = (screenX - x0) / Math.max(1, rw);
      if (u < 0 || u >= 1) return Infinity;
      const col = Math.floor(u * r.cw);
      const frac = r.ys[col];
      if (!isFinite(frac)) return Infinity;
      return stageMapY(r.topPct + frac * r.hPct);
    }

    function ridgeTopAt(screenX, zc, parCur) {
      let top = Infinity;
      for (let i = 0; i < ridges.length; i++) {
        const r = ridges[i];
        if (r.depth >= zc) continue;
        const y = ridgeYAt(r, screenX, parCur);
        if (y < top) top = y;
      }
      return top;
    }

    /* ---- 3D 群鸟状态（首页同款参数与投影） ---- */
    const BIRDS = window.innerWidth < 700 ? 18 : 28;
    const BIRD_SPAN = .20;
    const bPhase = Float32Array.from({ length: BIRDS }, (_, i) => hash(i * 1.93 + 5) * 6.283);
    const bGlide = new Float32Array(BIRDS);
    const bRate = Float32Array.from({ length: BIRDS }, (_, i) => 1.7 + 1.1 * hash(i + 17));
    const BPX = new Float32Array(BIRDS), BPY = new Float32Array(BIRDS), BPS = new Float32Array(BIRDS);
    const BHX = new Float32Array(BIRDS), BHY = new Float32Array(BIRDS), BON = new Uint8Array(BIRDS);
    const bLock = new Float32Array(BIRDS);
    const lmLock = new Float32Array(cfg.landmarks.length);
    const mLock = { idx: -1, val: 0 };

    let boids = null;
    let bhx = 10, bhy = HALF_VIEW * .44, bhz = 4.2, birdShift = HALF_VIEW * .36;

    /* ---- 3D 湖面尾迹与世界坐标扩散波前（机器视觉 WAKE + R-01 透视弧线） ---- */
    const trail = [];
    const fronts = [];
    let lastFrontT = 0, frontId = 0;

    /* ---- 指针与物理弹簧状态 ---- */
    const ptr = {
      inside: false, down: false, water: false,
      x: 0, y: 0, nx: 0, ny: 0, vx: 0, vy: 0,
      lastX: 0, lastY: 0, lastW: null
    };
    let birdActive = false, lastBirdMove = 0, lastClient = null, pvx = 0, pvy = 0;
    const birdTarget = { x: 0, y: 0 }, birdSmooth = { x: 0, y: 0 };
    let parCur = 0, parTgt = 0;
    const willowSpring = { ang: 0, vel: 0 };
    const lotusSprings = lotusEls.map(() => ({ ang: 0, vel: 0 }));

    let hudExt = 0;
    function resize() {
      const r = hero.getBoundingClientRect();
      W = Math.max(320, r.width);
      H = Math.max(260, r.height);
      aspect = W / H;

      if (glHero) {
        glHero.resize(W, H);
        const hr = cfg.webgl && cfg.webgl.hudExtRatio;
        hudExt = hr ? Math.round(glHero.getExt() * hr) : 0;
      } else {
        hudExt = 0;
        // 透视水面输出缓冲（1/3 像素步进 + CSS 双线性平滑放大，60fps 丝滑无锯齿）
        outW = Math.max(120, Math.ceil(W / 3));
        outH = Math.max(90, Math.ceil(H / 3));
        wcv.width = outW;
        wcv.height = outH;
        outImg = wctx ? wctx.createImageData(outW, outH) : null;

        // 预计算每行透视深度与每列水平视线坐标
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

      cv.width = Math.round(W * dpr);
      cv.height = Math.round((H + hudExt) * dpr);
      if (hudExt > 0) {
        cv.style.bottom = 'auto';
        cv.style.height = (H + hudExt) + 'px';
      } else {
        cv.style.bottom = '';
        cv.style.height = '';
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 3D 群鸟边界随窗口宽高比自适应
      bhx = HALF_VIEW * aspect * .86;
      bhy = HALF_VIEW * .44;
      birdShift = HALF_VIEW * .36;
      if (!boids) boids = createBoids(BIRDS, { x: bhx, y: bhy, z: bhz, cameraDistance: CAM_D });
      else boids.resize({ x: bhx, y: bhy, z: bhz, cameraDistance: CAM_D });
    }
    resize();
    window.addEventListener('resize', resize);

    /* ---- 指针事件（天空领航群鸟 + 湖面透视水痕 + 垂柳/风荷轻拂） ---- */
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

      // 天空区（及山脊上方）：鼠标引导 3D Boids 群鸟
      if (!inWater || y < wlY() + 36) {
        birdTarget.x = clamp((mx * 2 - 1) * HALF_VIEW * aspect, -bhx * .96, bhx * .96);
        birdTarget.y = clamp((my * 2 - 1) * HALF_VIEW - birdShift, -bhy * .96, bhy * .96);
        if (lastClient) {
          const dx = e.clientX - lastClient.x, dy = e.clientY - lastClient.y;
          if (Math.hypot(dx, dy) >= 2) {
            pvx = dx / W * 2 * HALF_VIEW * aspect;
            pvy = -dy / H * 2 * HALF_VIEW;
            if (!birdActive) { birdSmooth.x = birdTarget.x; birdSmooth.y = birdTarget.y; }
            birdActive = true;
            lastBirdMove = now;
            lastClient = { x: e.clientX, y: e.clientY };
          }
        } else {
          lastClient = { x: e.clientX, y: e.clientY };
        }
      } else {
        birdActive = false;
        lastClient = null;
      }

      // 湖面区：投射到 3D 世界湖面 (w.x, w.z) 注入透视波纹 + WAKE/R-01 波前
      if (inWater) {
        if (glHero) {
          const res = glHero.onWaterMove(mx, my, now, isDownEvent || ptr.down);
          if (res.addedFront && (isDownEvent || now - lastFrontT > 380)) {
            lastFrontT = now;
            fronts.push({
              x: res.addedFront.x, z: res.addedFront.z,
              s0: glHero.getSimSteps(), t0: now,
              ang: res.addedFront.ang, id: ++frontId
            });
            if (fronts.length > 3) fronts.shift();
          }
          ptr.lastW = { x: res.w.x, z: res.w.z, t: now };
        } else {
          const w = screenToWater(mx, my);
          const lw = ptr.lastW;
          const boost = (ptr.down || isDownEvent) ? 1.55 : 1.0;
          if (isDownEvent) {
            dropWorldSegment(w.x, w.z, w.x, w.z, 1.45);
            fronts.push({ x: w.x, z: w.z, s0: simSteps, t0: now, ang: 0.2, id: ++frontId });
            if (fronts.length > 3) fronts.shift();
            lastFrontT = now;
          }
          if (lw && now - lw.t < 150) {
            const len = Math.hypot(w.x - lw.x, w.z - lw.z);
            if (len > 0.01) {
              dropWorldSegment(lw.x, lw.z, w.x, w.z, clamp(len * 0.9, 0.24, 1.35) * boost);
              if (now - lastFrontT > 360 && len > 0.03) {
                lastFrontT = now;
                fronts.push({
                  x: w.x, z: w.z, s0: simSteps, t0: now,
                  ang: Math.atan2(w.z - lw.z, w.x - lw.x), id: ++frontId
                });
                if (fronts.length > 3) fronts.shift();
              }
            }
          }
          ptr.lastW = { x: w.x, z: w.z, t: now };
        }
        if (!trail.length || now - trail[trail.length - 1].t > 32) {
          trail.push({ u: mx, v: my, t: now });
          if (trail.length > 75) trail.shift();
        }
      } else {
        ptr.lastW = null;
        if (glHero) glHero.clearWaterPtr();
      }

      // 前景垂柳 & 风荷弹性拂动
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
      birdActive = false; lastClient = null; parTgt = 0;
      if (glHero) glHero.clearWaterPtr();
    }
    if (glHero) {
      // WebGL 湖面底部延展融白带（如新闻页 y=629..1000+）超出了 .ink-hero 自身盒高，
      // 通过 window 级指针监听并在浮起卡片/导航上自动避让，保证整片可见湖面均支持首页级水波交互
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
    function renderStaticOnce() {
      const now = performance.now();
      if (glHero) glHero.render(0.016, now, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H + hudExt);
    }
    function kickLoop() {
      if (REDUCED_MOTION) { renderStaticOnce(); return; }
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

    /* ---- 渲染首页同款毛笔新月翼墨鸟 ---- */
    function drawInkBirds(c, dt) {
      if (!boids) return;
      const pos = boids.position, vel = boids.velocity;
      const maxSkyY = wlY() + 6;
      BON.fill(0);
      for (let i = 0; i < BIRDS; i++) {
        const p = i * 3;
        const x = pos[p], y = pos[p + 1] + birdShift, zc = CAM_D - pos[p + 2];
        if (zc < 2) continue;
        const sx = (BIRD_F / aspect * x / zc * .5 + .5) * W;
        const sy = (.5 - BIRD_F * y / zc * .5) * H;
        if (sy > maxSkyY || sy < 8 || sx < -40 || sx > W + 40) continue;

        const z2 = CAM_D - (pos[p + 2] + vel[p + 2] * .1);
        const sx2 = (BIRD_F / aspect * (x + vel[p] * .1) / z2 * .5 + .5) * W;
        const sy2 = (.5 - BIRD_F * (y + vel[p + 1] * .1) / z2 * .5) * H;
        const span = clamp(BIRD_SPAN * boids.size[i] * BIRD_F / zc * H * .64, 5.5, 16.5);
        const hl = Math.hypot(sx2 - sx, sy2 - sy) || 1;
        BPX[i] = sx; BPY[i] = sy; BPS[i] = span;
        BHX[i] = (sx2 - sx) / hl; BHY[i] = (sy2 - sy) / hl;
        BON[i] = 1;

        const depth = clamp((zc - CAM_D + 4.2) / 8.4, 0, 1);
        if (bGlide[i] > 0) bGlide[i] -= dt;
        else if (Math.random() < dt * .1) bGlide[i] = .7 + Math.random() * 1.4;
        bPhase[i] += dt * bRate[i] * 6.283 * (bGlide[i] > 0 ? .08 : 1);
        const f = Math.sin(bPhase[i]), u = span / 10;

        let below = 0, crossing = false;
        const rx = [], ry = [];
        if (ridges.length) {
          const half = span * .6 + 2;
          for (let k = 0; k <= 8; k++) {
            const X = sx - half + 2 * half * k / 8;
            const top = ridgeTopAt(X, zc, parCur);
            rx.push(X); ry.push(top);
            if (sy - span * .35 > top) below++;
            else if (sy + span * .25 > top) crossing = true;
          }
          if (below === 9) { BON[i] = 0; continue; }
        }

        c.save();
        if (crossing || below) {
          c.beginPath();
          c.moveTo(rx[0], -10); c.lineTo(rx[8], -10);
          for (let k = 8; k >= 0; k--) c.lineTo(rx[k], Math.min(H, ry[k]));
          c.closePath();
          c.clip();
        }
        c.translate(sx, sy);
        c.rotate(clamp((sx2 - sx) * .03, -.35, .35));
        c.scale(u, u);
        c.fillStyle = `rgba(27,28,38,${(.86 - .38 * depth).toFixed(3)})`;
        c.beginPath();
        for (const sd of [-1, 1]) {
          c.moveTo(0, .3);
          c.quadraticCurveTo(sd * 2.2, -1.5 - 1.0 * f, sd * 5, -1.1 - 1.7 * f);
          c.quadraticCurveTo(sd * 2.5, -.2 - .55 * f, 0, 1.05);
        }
        c.fill();
        c.beginPath();
        c.ellipse(0, .6, .42, 1.05, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }

    /* ---- 渲染首页同款机器视觉 HUD（飞鸟星座、山峰、地标、透视 WAKE 与 R-01 扩散波前） ---- */
    const copyEl = hero.querySelector('.ink-hero-copy');
    function drawVision(c, now, dt, t) {
      const settle = (v, target, up, tau) =>
        target > v ? v + (target - v) * (1 - Math.exp(-dt * up)) : v * Math.exp(-dt / tau);
      const scaleW = W / 1920;
      const used = [];
      const hr = hero.getBoundingClientRect();
      if (copyEl) {
        // 仅避让标题与副标题的真实文字紧凑外接框（避免 920px 宽空白容器误拦左右两侧开阔天空标注）
        copyEl.querySelectorAll('h1, p').forEach(node => {
          const rng = document.createRange();
          rng.selectNodeContents(node);
          const rr = rng.getBoundingClientRect();
          if (rr.width > 4 && rr.height > 4) {
            used.push({ x: rr.left - hr.left - 14, y: rr.top - hr.top - 8, w: rr.width + 28, h: rr.height + 16 });
          }
        });
      }
      const featCard = document.querySelector('.nw-featured');
      if (featCard) {
        const fr = featCard.getBoundingClientRect();
        if (fr.width > 20 && fr.height > 20 && fr.top < hr.bottom + hudExt) {
          used.push({ x: fr.left - hr.left - 10, y: fr.top - hr.top - 10, w: fr.width + 20, h: fr.height + 20 });
        }
      }
      c.lineWidth = .85;

      // A. 飞鸟机器视觉（角框与星座连线先绘，文字读数放在地标标注之后避让，绝不压住地标文案）
      const sky = ptr.inside && ptr.y < wlY() + 48;
      const tracked = [];
      for (let i = 0; i < BIRDS; i++) {
        const d = BON[i] ? Math.hypot(BPX[i] - ptr.x, BPY[i] - ptr.y) : 1e9;
        bLock[i] = settle(bLock[i], sky && d < 185 ? 1 - d / 370 : 0, 7, 1.8);
        if (BON[i] && bLock[i] > .04) tracked.push(i);
      }
      tracked.sort((a, b) => bLock[b] - bLock[a]);
      tracked.length = Math.min(tracked.length, 7);

      c.setLineDash([2, 4]);
      for (const i of tracked) {
        let best = -1, bd = 1e9;
        for (const j of tracked) {
          if (j === i) continue;
          const d = Math.hypot(BPX[i] - BPX[j], BPY[i] - BPY[j]);
          if (d < bd) { bd = d; best = j; }
        }
        if (best > i && bd < 280) {
          c.strokeStyle = `rgba(${VIS_INK},${(Math.min(bLock[i], bLock[best]) * .32).toFixed(3)})`;
          c.beginPath(); c.moveTo(BPX[i], BPY[i]); c.lineTo(BPX[best], BPY[best]); c.stroke();
        }
      }
      c.setLineDash([]);

      tracked.forEach(i => {
        const a = bLock[i], s = Math.max(16, BPS[i] * 1.65);
        box(c, BPX[i], BPY[i] + 1, s, s * .78, a * .72, VIS_INK, false);
        c.strokeStyle = `rgba(${VIS_SEAL},${(a * .74).toFixed(3)})`;
        c.beginPath();
        c.moveTo(BPX[i] + BHX[i] * s * .5, BPY[i] + BHY[i] * s * .5);
        c.lineTo(BPX[i] + BHX[i] * (s * .5 + 12), BPY[i] + BHY[i] * (s * .5 + 12));
        c.stroke();
      });

      // B. 场景地标机器视觉（完整框住实景元素 + 统一自然引线方向 + 行舟实时同步）
      let bestLm = -1, bestLmDist = 1.35;
      const liveBoat = glHero ? glHero.getBoatLiveNorm() : null;
      const lmGeom = cfg.landmarks.map(lm => {
        const dx = -parCur * lm.px * scaleW;
        let rawCx, rawCy, rawBw, rawBh, vis = true;
        if (lm.movingBoat && liveBoat) {
          rawCx = stageMapX(liveBoat.rx, dx);
          rawCy = stageMapY(liveBoat.ry) + liveBoat.bobPx;
          rawBw = liveBoat.rw * W * STAGE_SCALE;
          rawBh = liveBoat.rh * H * STAGE_SCALE * 0.62; // 精准包裹船身实体（不留过大空框）
          vis = liveBoat.fade > 0.35;
        } else {
          const bobY = lm.bob ? Math.sin(t * 1.45) * 2.2 * scaleW : 0;
          rawCx = stageMapX(lm.rx, dx);
          rawCy = stageMapY(lm.ry) + bobY;
          rawBw = lm.rw * W * STAGE_SCALE;
          rawBh = lm.rh * H * STAGE_SCALE;
        }
        // 将四角框约束在画布可视内边界 [10..W-10, 10..H-10]，保证完整包住贴边杨柳且角标绝不被裁切
        const bL = clamp(rawCx - rawBw * 0.5, 10, W - 26);
        const bR = clamp(rawCx + rawBw * 0.5, bL + 16, W - 10);
        const bT = clamp(rawCy - rawBh * 0.5, 10, H - 26);
        const bB = clamp(rawCy + rawBh * 0.5, bT + 16, H - 10);
        return {
          cx: (bL + bR) * 0.5,
          cy: (bT + bB) * 0.5,
          bw: bR - bL,
          bh: bB - bT,
          bL, bR, bT, bB,
          rawCx, rawCy,
          vis
        };
      });
      if (ptr.inside) {
        lmGeom.forEach((g, idx) => {
          if (!g.vis) return;
          const dist = Math.hypot((ptr.x - g.cx) / Math.max(48, g.bw * .7), (ptr.y - g.cy) / Math.max(40, g.bh * .7));
          if (dist < bestLmDist) { bestLmDist = dist; bestLm = idx; }
        });
      }
      const hitLandmark = bestLm >= 0;
      cfg.landmarks.forEach((lm, idx) => {
        const g = lmGeom[idx];
        const { cx, cy, bw, bh, bL, bR, bT, bB } = g;
        const want = idx === bestLm ? 1 : 0;
        lmLock[idx] = settle(lmLock[idx], want, 5.5, 2.2);
        const a = lmLock[idx];
        if (a < .03) return;

        const padW = Math.min(W - 16, bw + 12);
        const padH = Math.min(H - 16, bh + 12);
        const boxL = clamp(cx - padW * 0.5, 8, W - 24);
        const boxR = clamp(cx + padW * 0.5, boxL + 16, W - 8);
        const boxT = clamp(cy - padH * 0.5, 8, H - 24);
        const boxB = clamp(cy + padH * 0.5, boxT + 16, H - 8);
        const boxCx = (boxL + boxR) * 0.5, boxCy = (boxT + boxB) * 0.5;
        box(c, boxCx, boxCy, boxR - boxL, boxB - boxT, a * .78, VIS_INK, false);

        if (lm.kind === 'tower') {
          const top = bT, base = bB;
          cross(c, cx, top, 5.5, a * .88, VIS_SEAL);
          const dir = cx > W * 0.58 ? -1 : 1;
          const gx = dir > 0 ? boxR + 8 : boxL - 8;
          const tiers = lm.storeys || 5;
          c.strokeStyle = `rgba(${VIS_INK},${(a * .55).toFixed(3)})`;
          c.beginPath(); c.moveTo(gx, top); c.lineTo(gx, base);
          for (let k = 0; k <= tiers; k++) {
            const yy = base - (base - top) * k / tiers;
            c.moveTo(gx - 3, yy); c.lineTo(gx + 3, yy);
          }
          c.stroke();
          drawCallout(c, gx, gx, Math.max(112, top + 14), dir, lm.calloutVDir ?? 1, [kvT(lm.title), kvT(lm.sub)], a, W, 100, H, used);
        } else if (lm.kind === 'water') {
          const base = lm.movingBoat
            ? (bB + 2)
            : (g.rawCy + (lm.baseOff || lm.rh * .5) * H * STAGE_SCALE);
          cross(c, cx, base, 6, a * .85, VIS_SEAL);
          const rxE = Math.max(26, bw * .54), ryE = Math.max(5.5, rxE * .15);
          c.strokeStyle = `rgba(${VIS_INK},${(a * .42).toFixed(3)})`;
          c.setLineDash([3, 5]); c.lineDashOffset = -t * 9;
          c.beginPath(); c.ellipse(cx, base, rxE, ryE, 0, 0, Math.PI * 2); c.stroke();
          c.setLineDash([]); c.lineDashOffset = 0;

          // 按所处画幅左右侧动态决定引线向外朝向（左半屏向右、右半屏向左），水平折斜出，与阅读习惯完全一致
          const prefDir = lm.labelDir || (boxCx > W * 0.54 ? -1 : 1);
          const anchorY = lm.movingBoat
            ? (boxCy + 2)
            : Math.max(118, boxT + (boxB - boxT) * (lm.calloutYFrac ?? 0.30));
          drawCallout(c, boxL, boxR, anchorY, prefDir, lm.calloutVDir ?? 1, [kvT(lm.title), kvT(lm.sub)], a, W, 100, H, used);
        } else {
          const ang = lm.swayIdx !== undefined && lotusSprings[lm.swayIdx]
            ? lotusSprings[lm.swayIdx].ang + Math.sin(t * 0.85 + lm.swayIdx * 2.1) * 0.85
            : willowSpring.ang + Math.sin(t * 0.95) * 0.9;
          cross(c, boxCx, boxCy, 5.5, a * .82, VIS_SEAL);
          const prefDir = boxCx > W * 0.54 ? -1 : 1;
          const anchorY = Math.max(118, boxT + (boxB - boxT) * (lm.calloutYFrac ?? 0.28));
          drawCallout(c, boxL, boxR, anchorY, prefDir, lm.calloutVDir ?? 1, [
            kvT(lm.title),
            `${kvT(lm.sub)} · SWAY ${ang >= 0 ? '+' : ''}${ang.toFixed(1)}°`
          ], a, W, 100, H, used);
        }
      });

      // C. 山峰机器视觉（自动避让地标与导航栏，近顶部山峰向下折出引线）
      let hoverM = -1;
      if (ptr.inside && !hitLandmark && ptr.y < wlY() && ridges.length) {
        for (let i = ridges.length - 1; i >= 0; i--) {
          const top = ridgeYAt(ridges[i], ptr.x, parCur);
          if (isFinite(top) && ptr.y >= top - 8 && ptr.y <= wlY()) { hoverM = i; break; }
        }
      }
      if (hoverM >= 0) {
        if (hoverM !== mLock.idx) { mLock.idx = hoverM; mLock.val *= .35; }
        mLock.val += (1 - mLock.val) * (1 - Math.exp(-dt * 4.5));
      } else {
        mLock.val *= Math.exp(-dt / 2.2);
      }
      if (mLock.val > .03 && mLock.idx >= 0 && ridges[mLock.idx]) {
        const r = ridges[mLock.idx];
        const a = mLock.val;
        let pk = null;
        for (let X = 24; X <= W - 24; X += 6) {
          const y = ridgeYAt(r, X, parCur);
          if (y > 96 && y < wlY() - 8 && (!pk || y < pk[1])) pk = [X, y];
        }
        if (pk) {
          cross(c, pk[0], pk[1], 6, a * .78, VIS_SEAL);
          const alt = Math.max(68, (wlY() - pk[1]) / H * 540);
          const prefDir = pk[0] > W * 0.56 ? -1 : 1;
          const vDir = pk[1] < 165 ? 1 : -1;
          drawCallout(c, pk[0] - 8, pk[0] + 8, pk[1], prefDir, vDir, [
            `M-${r.id} ${kvT(r.name)}`,
            `ALT ${alt.toFixed(0)} m · DIST ${r.dist.toFixed(1)} km`
          ], a * .9, W, 100, H, used);
        }
      }

      // A2. 飞鸟文字读数（放在地标与山峰标注之后，自动避开所有已绘标注区）
      let labelled = 0;
      tracked.forEach(i => {
        const a = bLock[i], s = Math.max(16, BPS[i] * 1.65);
        if (labelled < 3 && a > .3 && freeOf(used, { x: BPX[i] + s / 2 + 8, y: BPY[i] - 13, w: 112, h: 26 })) {
          const q = i * 3, v = boids.velocity, sp = Math.hypot(v[q], v[q + 1], v[q + 2]);
          const hd = (Math.atan2(BHX[i], -BHY[i]) * 180 / Math.PI + 360) % 360;
          readout(c, BPX[i] + s / 2 + 8, BPY[i] - 3, [
            `B-${String(i + 1).padStart(2, '0')}`,
            `${(sp * 3.2).toFixed(1)} m/s  ${hd.toFixed(0).padStart(3, '0')}°`
          ], a, W, 98, H, used);
          labelled++;
        }
      });

      const hudH = H + hudExt;
      // D. 3D 透视湖面 WAKE 尾迹轨迹 & R-01 真实世界坐标透视扩散波前（严格同源首页 drawFronts）
      while (trail.length && now - trail[0].t > 2400) trail.shift();
      if (trail.length > 1) {
        for (let k = 1; k < trail.length; k++) {
          const A0 = trail[k - 1], B0 = trail[k], age = (now - B0.t) / 1600;
          if (age >= 1) continue;
          c.strokeStyle = `rgba(${VIS_INK},${((1 - age) * .16).toFixed(3)})`;
          c.beginPath(); c.moveTo(A0.u * W, (1 - A0.v) * H); c.lineTo(B0.u * W, (1 - B0.v) * H); c.stroke();
        }
        for (let k = 0; k < trail.length; k += 8) {
          const p = trail[k], age = (now - p.t) / 1600;
          if (age >= 1) continue;
          c.fillStyle = `rgba(${VIS_INK},${((1 - age) * .25).toFixed(3)})`;
          c.fillRect(p.u * W - 1, (1 - p.v) * H - 1, 2, 2);
        }
        const head = trail[trail.length - 1], hage = (now - head.t) / 2400;
        if (hage < 1 && trail.length > 3) {
          const prev = trail[Math.max(0, trail.length - 4)];
          const w1 = screenToWater(head.u, head.v), w0 = screenToWater(prev.u, prev.v);
          const v = Math.hypot(w1.x - w0.x, w1.z - w0.z) / Math.max(.03, (head.t - prev.t) / 1000);
          const x = head.u * W, y = (1 - head.v) * H, a = 1 - hage;
          cross(c, x, y, 6, a * .58, VIS_SEAL);
          readout(c, x + 14, y - 10, [
            'WAKE',
            `${clamp(v * .8, 0.1, 4.5).toFixed(2)} m/s  x ${w1.x.toFixed(2)}  z ${w1.z.toFixed(2)}`
          ], a * .64, W, 98, hudH, used);
        }
      }

      // 世界湖面透视扩散波前（严格使用 lakeToScreen 投影每个波峰弧点，与 WebGL simSteps 同步）
      const simMeta = glHero ? glHero.getSimMeta() : { simSize: SIM_SIZE, simN: SIM_N, simOn: true };
      const curSteps = glHero ? glHero.getSimSteps() : simSteps;
      const worldCell = simMeta.simSize / simMeta.simN;
      for (let k = fronts.length - 1; k >= 0; k--) {
        if ((now - fronts[k].t0) / 1000 > 3.4) fronts.splice(k, 1);
      }
      let frontLabels = 0;
      for (let k = fronts.length - 1; k >= 0; k--) {
        const f = fronts[k], age = (now - f.t0) / 1000, st = Math.max(1, curSteps - f.s0);
        const r = (.71 * st + 2.5) * worldCell;
        const a = Math.pow(clamp(1 - age / 3.4, 0, 1), 1.4) * clamp(age / .18, 0, 1);
        if (a < .02 || r < .05) continue;
        const amp = .0019 * 40 / Math.max(40, st) * 400;
        for (const side of [1, -1]) {
          const th = f.ang + side * Math.PI * .5;
          const span = clamp(.42 / r, .14, .52);
          c.strokeStyle = `rgba(${VIS_INK},${(a * .24).toFixed(3)})`;
          c.beginPath();
          let started = false;
          for (let j = 0; j <= 10; j++) {
            const ang = th + span * (j / 10 - .5);
            const pt = lakeToScreen(f.x + r * Math.cos(ang), f.z + r * Math.sin(ang));
            if (!pt) { started = false; continue; }
            if (!started) { c.moveTo(pt[0], pt[1]); started = true; } else c.lineTo(pt[0], pt[1]);
          }
          c.stroke();
          const pt = lakeToScreen(f.x + r * Math.cos(th), f.z + r * Math.sin(th));
          const orig = lakeToScreen(f.x, f.z);
          if (!pt || pt[1] > hudH - 4) continue;
          c.strokeStyle = `rgba(${VIS_INK},${(a * .42).toFixed(3)})`;
          c.strokeRect(pt[0] - 3, pt[1] - 3, 6, 6);
          if (side === 1 && frontLabels < 1 && a > .32 && k === fronts.length - 1) {
            const dx = orig ? Math.sign(pt[0] - orig[0]) || 1 : 1;
            const lines = [`R-${String(f.id).padStart(2, '0')}  r ${r.toFixed(2)} m`, `Δh ${amp.toFixed(2)} mm · ${age.toFixed(1)} s`];
            drawCallout(c, pt[0] - 5, pt[0] + 5, pt[1], dx, -1, lines, a * .58, W, 100, hudH, used);
            frontLabels++;
          }
        }
      }
    }

    /* ---- 主渲染循环 ---- */
    let prevT = performance.now(), boatRippleT = 0;
    function frame(now) {
      rafId = 0;
      if (!visible || document.hidden || !W) return;
      const dt = Math.min(0.034, (now - prevT) / 1000);
      prevT = now;

      const t = now * 0.001;
      const targetPar = ptr.inside ? parTgt : Math.sin(t * 0.22) * 0.08;
      parCur += (targetPar - parCur) * (1 - Math.exp(-dt * 3.0));

      // 1. 驱动所有 Figma 分层水墨 PNG 视差 + 垂柳/荷叶阻尼 + 小舟微漾
      const scaleW = W / 1920;
      for (let i = 0; i < layers.length; i++) {
        const el = layers[i];
        const amp = parseFloat(el.dataset.px) || 0;
        let dx = -parCur * amp * scaleW;
        // 左右贴边锚定前景元素（垂柳/风荷）：限制移出量始终小于出血区，枝叶永不脱离屏幕边缘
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

      // 苏堤轻舟微漾时偶发世界坐标透视水纹（仅非 WebGL 回退路径使用；WebGL 路径由行舟实时划波）
      if (!glHero && scene === 'sudi' && now - boatRippleT > 2600) {
        boatRippleT = now;
        const bw = screenToWater(0.20, 1 - 0.77);
        dropWorldSegment(bw.x - 0.25, bw.z, bw.x + 0.25, bw.z, 0.38);
      }

      // 2. 更新 3D Boids 群鸟 + 鼠标引导
      if (birdActive && now - lastBirdMove > 350) birdActive = false;
      birdSmooth.x += (birdTarget.x - birdSmooth.x) * (1 - Math.exp(-dt * 12));
      birdSmooth.y += (birdTarget.y - birdSmooth.y) * (1 - Math.exp(-dt * 12));
      if (boids) {
        Object.assign(boids.pointer, { active: birdActive, x: birdSmooth.x, y: birdSmooth.y, z: 0, vx: pvx, vy: pvy });
        boids.step(dt);
      }

      // 3. 驱动首页同源 WebGL2 水墨湖面与波纹仿真（或非 WebGL 回退水面）
      if (glHero) glHero.render(dt, now, parCur);
      else stepAndRenderPerspectiveWater(t);

      // 4. 清屏绘制首页同款墨鸟与机器视觉 HUD
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H + hudExt);
      drawInkBirds(ctx, dt);
      drawVision(ctx, now, dt, t);

      ptr.vx *= 0.85;
      ptr.vy *= 0.85;
      if (!REDUCED_MOTION && visible && !document.hidden) {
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
