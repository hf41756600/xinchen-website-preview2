/* ==========================================================================
   西湖心辰模型页 — 沉浸式多特性 WebGL2 光学玻璃雕塑轮播 Banner
   美学原则：零杂乱线框、零廉价科幻圆环/散点；以纯连续 GPU 光场与磨砂折射玻璃
   材质（Apple / James Turrell 极简光学雕塑质感）抽象表达三大特性：
   01 parallel      并行思维链：五道平行折射钴蓝棱镜光带同步流动
   02 bidirectional 双向全局建模：左右双拱磨砂光学透镜相向交汇于中心光池
   03 refinement    多轮原地修正：极简斜切钴蓝晶体棱柱在柔雾与锐利折光间呼吸收敛
   ========================================================================== */
(function () {
  'use strict';

  const VS = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  const FS = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPtr;
uniform int uMode; // 0 = parallel, 1 = bidirectional, 2 = refinement
out vec4 o;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// 01 · 并行思维链：极简斜向磨砂玻璃光栅与五道并行钴蓝光带同步穿过
vec3 sceneParallel(vec2 uv, vec2 p, float t) {
  vec3 col = mix(vec3(0.016, 0.032, 0.095), vec3(0.030, 0.072, 0.195), smoothstep(-0.6, 0.9, p.x));
  col = mix(col, vec3(0.012, 0.025, 0.078), smoothstep(-0.3, 0.8, -p.y));

  // 微倾斜光学棱镜坐标系
  vec2 q = p - vec2(0.24, 0.04) - uPtr * vec2(0.05, 0.03);
  float a = -0.16;
  mat2 rot = mat2(cos(a), -sin(a), sin(a), cos(a));
  vec2 rq = rot * q;

  // 柔和全局钴蓝氛围体积光
  float amb = exp(-dot(q * vec2(0.85, 1.15), q * vec2(0.85, 1.15)) * 1.45);
  col += vec3(0.02, 0.24, 0.88) * amb * 0.62;

  // 5 块极简平行磨砂光学玻璃条（纯连续体积光，无杂乱线条）
  float wave = fract(t * 0.14);
  float waveX = mix(-1.05, 1.15, wave);
  for (int i = -2; i <= 2; i++) {
    float fi = float(i);
    float laneY = fi * 0.165 + sin(t * 0.45 + fi * 0.4) * 0.008;
    float dy = rq.y - laneY;

    // 玻璃条软体积折射带
    float body = smoothstep(0.068, 0.0, abs(dy)) * smoothstep(-0.85, -0.05, rq.x) * smoothstep(1.15, 0.35, rq.x);
    // 上沿锐利冰白折光高光（模拟厚玻璃切割倒角）
    float bevel = exp(-pow((dy - 0.026) / 0.0085, 2.0)) * smoothstep(-0.75, 0.05, rq.x) * smoothstep(1.08, 0.45, rq.x);
    // 跨五条通道同步推进的柔和光潮（象征多路并行推理）
    float dx = rq.x - (waveX - abs(fi) * 0.035);
    float pulse = exp(-dx * dx * 6.5) * smoothstep(0.065, 0.0, abs(dy));

    float depthFade = 1.0 - abs(fi) * 0.14;
    col += vec3(0.04, 0.28, 0.96) * body * 0.38 * depthFade;
    col += vec3(0.42, 0.72, 1.00) * bevel * 0.56 * depthFade;
    col += vec3(0.76, 0.90, 1.00) * pulse * 0.52 * depthFade;
  }

  // 右侧细腻竖向长虹压花玻璃折射质感（极克制的光学纵纹）
  float flute = 0.5 + 0.5 * sin(p.x * 62.0 + t * 0.35);
  float fluteMask = smoothstep(0.0, 0.85, p.x) * amb;
  col += vec3(0.24, 0.52, 1.0) * pow(flute, 5.0) * fluteMask * 0.09;

  return col;
}

// 02 · 双向全局建模：左右双曲面钴蓝光学透镜相向凝望，中间孕育纯净平衡光池
vec3 sceneBidirectional(vec2 uv, vec2 p, float t) {
  vec3 col = mix(vec3(0.015, 0.030, 0.092), vec3(0.028, 0.068, 0.190), smoothstep(-0.7, 0.8, p.x));

  vec2 c = p - vec2(0.26, 0.03) - uPtr * vec2(0.045, 0.03);
  float breath = sin(t * 0.65) * 0.018;

  // 中心柔和对称光池（前文与后文交汇后的全局平衡光辉）
  float centerGlow = exp(-dot(c * vec2(1.15, 1.35), c * vec2(1.15, 1.35)) * 2.4);
  col += vec3(0.06, 0.34, 1.00) * centerGlow * 0.72;
  col += vec3(0.68, 0.86, 1.00) * exp(-dot(c * vec2(2.6, 1.8), c * vec2(2.6, 1.8)) * 5.2) * 0.42;

  // 左、右两片镜像对称的曲面光学玻璃雕塑（纯 SDF 柔润曲面，绝无交叉线网）
  for (int s = 0; s < 2; s++) {
    float side = s == 0 ? -1.0 : 1.0;
    vec2 center = vec2(side * (0.48 + breath), 0.0);
    float dOuter = length((c - center) * vec2(1.0, 0.88)) - 0.46;
    float dInner = length((c - center * 1.18) * vec2(1.0, 0.84)) - 0.43;
    // 月牙形光学厚透镜截面
    float lens = max(dOuter, -dInner);

    // 柔润玻璃体积填充
    float fill = smoothstep(0.025, -0.025, lens);
    // 面向中心一侧的镜面冰蓝折光亮边
    float faceCenter = smoothstep(-0.08, 0.25, -side * (c.x - center.x));
    float rim = exp(-abs(dOuter) * 46.0) * faceCenter;
    float softCaustic = exp(-max(lens, 0.0) * 14.0) * faceCenter;

    col = mix(col, col + vec3(0.05, 0.25, 0.88) * 0.46, fill * 0.82);
    col += vec3(0.18, 0.46, 1.00) * softCaustic * 0.36;
    col += vec3(0.72, 0.84, 1.00) * rim * 0.72;
  }

  // 一道极柔缓的水平平衡光带穿过中心焦平面
  float horizon = exp(-pow(c.y / 0.018, 2.0)) * exp(-c.x * c.x * 2.2);
  col += vec3(0.58, 0.78, 1.00) * horizon * 0.34;

  return col;
}

// 03 · 多轮原地修正：单块极简斜切钴蓝光学晶体，在柔雾散景与锐利清透间从容呼吸
vec3 sceneRefinement(vec2 uv, vec2 p, float t) {
  vec3 col = mix(vec3(0.014, 0.028, 0.088), vec3(0.032, 0.075, 0.205), smoothstep(-0.7, 0.85, p.x));

  vec2 c = p - vec2(0.28, 0.02) - uPtr * vec2(0.045, 0.03);
  // 极轻微的建筑透视倾斜
  float ang = -0.14 + sin(t * 0.32) * 0.025;
  mat2 rot = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
  vec2 rc = rot * c;

  // 呼吸对焦周期：0.0 = 外缘柔焦磨砂，1.0 = 晶体棱边极致清透锐利
  float clarity = 0.5 + 0.5 * sin(t * 0.72);
  float edgeBlur = mix(0.048, 0.008, clarity);

  // 背面温暖深蓝光学晕影
  float halo = exp(-dot(c * vec2(0.95, 1.05), c * vec2(0.95, 1.05)) * 2.1);
  col += vec3(0.02, 0.26, 0.92) * halo * 0.68;

  // 三层由大到小叠加的极简圆角光学玻璃体（外层轻雾 -> 中层磨砂 -> 核心锐利晶块）
  float d3 = sdRoundBox(rc - vec2(-0.04, 0.02), vec2(0.40, 0.27), 0.07);
  float d2 = sdRoundBox(rc, vec2(0.31, 0.21), 0.055);
  float d1 = sdRoundBox(rc + vec2(0.045, -0.02), vec2(0.22, 0.15), 0.04);

  // 外层大气柔雾层
  float f3 = smoothstep(0.085, -0.04, d3);
  col += vec3(0.05, 0.24, 0.78) * f3 * 0.26;
  col += vec3(0.30, 0.58, 1.00) * exp(-abs(d3) * 16.0) * 0.18;

  // 中层半透磨砂玻璃层
  float f2 = smoothstep(edgeBlur * 1.4, -0.015, d2);
  float grad2 = smoothstep(-0.32, 0.32, rc.x - rc.y * 0.6);
  col = mix(col, col + mix(vec3(0.04, 0.20, 0.68), vec3(0.14, 0.48, 1.00), grad2) * 0.52, f2 * 0.85);
  col += vec3(0.55, 0.78, 1.00) * exp(-abs(d2) / max(edgeBlur * 0.9, 0.009)) * 0.34;

  // 核心锐利蓝宝石棱块（右侧折光面极致清晰）
  float f1 = smoothstep(edgeBlur, -0.006, d1);
  float sheen = smoothstep(-0.24, 0.24, rc.x * 0.85 + rc.y * 0.55);
  vec3 crystal = mix(vec3(0.06, 0.30, 0.92), vec3(0.36, 0.68, 1.00), sheen);
  col = mix(col, col * 0.65 + crystal * 0.72, f1 * 0.92);

  // 锐利光学倒角高光（清晰度上升时如钻石边缘般精准点亮）
  float rimSharp = exp(-abs(d1) / mix(0.024, 0.0045, clarity));
  float rimLight = smoothstep(-0.15, 0.25, rc.x + rc.y * 0.4);
  col += vec3(0.74, 0.85, 1.00) * rimSharp * (0.35 + 0.65 * rimLight) * (0.45 + 0.55 * clarity);

  return col;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;

  vec3 col;
  if (uMode == 0) col = sceneParallel(uv, p, uTime);
  else if (uMode == 1) col = sceneBidirectional(uv, p, uTime);
  else col = sceneRefinement(uv, p, uTime);

  // 电影级柔和色阶压缩 + 极细腻光学胶片颗粒防色带
  col = col / (1.0 + col * 0.28);
  col = pow(max(col, 0.0), vec3(0.95));
  col += (hash(gl_FragCoord.xy + fract(uTime) * 37.0) - 0.5) / 255.0 * 2.2;

  o = vec4(col, 1.0);
}`;

  function initWebGLRenderer(canvas, modeIdx) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const comp = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    let prog;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, comp(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, comp(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) {
      return null;
    }
    const uRes = gl.getUniformLocation(prog, 'uRes');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uPtr = gl.getUniformLocation(prog, 'uPtr');
    const uMode = gl.getUniformLocation(prog, 'uMode');
    const vao = gl.createVertexArray();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    return {
      resize(w, h) {
        canvas.width = Math.max(2, Math.round(w * dpr));
        canvas.height = Math.max(2, Math.round(h * dpr));
      },
      draw(t, px, py) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(prog);
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uTime, t);
        gl.uniform2f(uPtr, px, py);
        gl.uniform1i(uMode, modeIdx);
        gl.bindVertexArray(vao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  }

  const MODE_MAP = { parallel: 0, bidirectional: 1, refinement: 2 };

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

    const renderers = slides.map(sl => {
      const cv = sl.querySelector('canvas.md-fcar-canvas');
      const m = cv ? (MODE_MAP[cv.dataset.scene] ?? 0) : 0;
      const glr = cv ? initWebGLRenderer(cv, m) : null;
      return { sl, glr };
    });

    function resizeAll() {
      if (!stage) return;
      const r = stage.getBoundingClientRect();
      if (r.width < 20 || r.height < 20) return;
      renderers.forEach(item => item.glr && item.glr.resize(r.width, r.height));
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

      ptrX += (tgtX - ptrX) * 0.07;
      ptrY += (tgtY - ptrY) * 0.07;

      if (!paused) {
        elapsed += dt * 1000;
        const ratio = Math.min(1, elapsed / INTERVAL);
        const bar = tabs[cur]?.querySelector('.md-fcar-prog i');
        if (bar) bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
        if (elapsed >= INTERVAL) applyActive(cur + 1);
      }

      const t = now * 0.001;
      renderers.forEach((item, i) => {
        if (!item.glr) return;
        const op = i === cur ? 1 : parseFloat(getComputedStyle(item.sl).opacity || '0');
        if (op <= 0.01) return;
        item.glr.draw(t, ptrX, ptrY);
      });
    }

    applyActive(0);
    renderers.forEach(item => item.glr && item.glr.draw(1.1, 0, 0));
    requestAnimationFrame(tick);
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-model-carousel]').forEach(mountFeatureCarousel);
  });
})();
