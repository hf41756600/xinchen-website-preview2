/* ==========================================================================
   西湖心辰模型页 — 沉浸式多特性单上下文 WebGL2 光学玻璃雕塑轮播 Banner
   - 仅创建 1 个共享 WebGL2 上下文并在片元着色器内平滑交叉淡入淡出（uPrevMode -> uMode）
   - WebGL2 不可用或上下文丢失时自动降级至 Canvas2D 光学渐变渲染，绝不出现纯黑退化
   - 仅键盘 :focus-visible 暂停轮播，鼠标点击/触控切换后持续自动轮播
   - 离屏（IntersectionObserver）或切后台（visibilitychange）彻底停止 rAF，零空转与零重排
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
uniform int uMode;
uniform int uPrevMode;
uniform float uBlend;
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

vec3 sceneParallel(vec2 uv, vec2 p, float t) {
  vec3 col = mix(vec3(0.016, 0.032, 0.095), vec3(0.030, 0.072, 0.195), smoothstep(-0.6, 0.9, p.x));
  col = mix(col, vec3(0.012, 0.025, 0.078), smoothstep(-0.3, 0.8, -p.y));

  vec2 q = p - vec2(0.24, 0.04) - uPtr * vec2(0.05, 0.03);
  float a = -0.16;
  mat2 rot = mat2(cos(a), -sin(a), sin(a), cos(a));
  vec2 rq = rot * q;

  float amb = exp(-dot(q * vec2(0.85, 1.15), q * vec2(0.85, 1.15)) * 1.45);
  col += vec3(0.02, 0.24, 0.88) * amb * 0.62;

  float wave = fract(t * 0.14);
  float waveX = mix(-1.05, 1.15, wave);
  for (int i = -2; i <= 2; i++) {
    float fi = float(i);
    float laneY = fi * 0.165 + sin(t * 0.45 + fi * 0.4) * 0.008;
    float dy = rq.y - laneY;

    float body = smoothstep(0.068, 0.0, abs(dy)) * smoothstep(-0.85, -0.05, rq.x) * smoothstep(1.15, 0.35, rq.x);
    float bevel = exp(-pow((dy - 0.026) / 0.0085, 2.0)) * smoothstep(-0.75, 0.05, rq.x) * smoothstep(1.08, 0.45, rq.x);
    float dx = rq.x - (waveX - abs(fi) * 0.035);
    float pulse = exp(-dx * dx * 6.5) * smoothstep(0.065, 0.0, abs(dy));

    float depthFade = 1.0 - abs(fi) * 0.14;
    col += vec3(0.04, 0.28, 0.96) * body * 0.38 * depthFade;
    col += vec3(0.42, 0.72, 1.00) * bevel * 0.56 * depthFade;
    col += vec3(0.76, 0.90, 1.00) * pulse * 0.52 * depthFade;
  }

  float flute = 0.5 + 0.5 * sin(p.x * 62.0 + t * 0.35);
  float fluteMask = smoothstep(0.0, 0.85, p.x) * amb;
  col += vec3(0.24, 0.52, 1.0) * pow(flute, 5.0) * fluteMask * 0.09;
  return col;
}

vec3 sceneBidirectional(vec2 uv, vec2 p, float t) {
  vec3 col = mix(vec3(0.015, 0.030, 0.092), vec3(0.028, 0.068, 0.190), smoothstep(-0.7, 0.8, p.x));
  vec2 c = p - vec2(0.26, 0.03) - uPtr * vec2(0.045, 0.03);
  float breath = sin(t * 0.65) * 0.018;

  float centerGlow = exp(-dot(c * vec2(1.15, 1.35), c * vec2(1.15, 1.35)) * 2.4);
  col += vec3(0.06, 0.34, 1.00) * centerGlow * 0.72;
  col += vec3(0.68, 0.86, 1.00) * exp(-dot(c * vec2(2.6, 1.8), c * vec2(2.6, 1.8)) * 5.2) * 0.42;

  for (int s = 0; s < 2; s++) {
    float side = s == 0 ? -1.0 : 1.0;
    vec2 center = vec2(side * (0.48 + breath), 0.0);
    float dOuter = length((c - center) * vec2(1.0, 0.88)) - 0.46;
    float dInner = length((c - center * 1.18) * vec2(1.0, 0.84)) - 0.43;
    float lens = max(dOuter, -dInner);

    float fill = smoothstep(0.025, -0.025, lens);
    float faceCenter = smoothstep(-0.08, 0.25, -side * (c.x - center.x));
    float rim = exp(-abs(dOuter) * 46.0) * faceCenter;
    float softCaustic = exp(-max(lens, 0.0) * 14.0) * faceCenter;

    col = mix(col, col + vec3(0.05, 0.25, 0.88) * 0.46, fill * 0.82);
    col += vec3(0.18, 0.46, 1.00) * softCaustic * 0.36;
    col += vec3(0.72, 0.84, 1.00) * rim * 0.72;
  }

  float horizon = exp(-pow(c.y / 0.018, 2.0)) * exp(-c.x * c.x * 2.2);
  col += vec3(0.58, 0.78, 1.00) * horizon * 0.34;
  return col;
}

vec3 sceneRefinement(vec2 uv, vec2 p, float t) {
  vec3 col = mix(vec3(0.014, 0.028, 0.088), vec3(0.032, 0.075, 0.205), smoothstep(-0.7, 0.85, p.x));
  vec2 c = p - vec2(0.28, 0.02) - uPtr * vec2(0.045, 0.03);
  float ang = -0.14 + sin(t * 0.32) * 0.025;
  mat2 rot = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
  vec2 rc = rot * c;

  float clarity = 0.5 + 0.5 * sin(t * 0.72);
  float edgeBlur = mix(0.048, 0.008, clarity);

  float halo = exp(-dot(c * vec2(0.95, 1.05), c * vec2(0.95, 1.05)) * 2.1);
  col += vec3(0.02, 0.26, 0.92) * halo * 0.68;

  float d3 = sdRoundBox(rc - vec2(-0.04, 0.02), vec2(0.40, 0.27), 0.07);
  float d2 = sdRoundBox(rc, vec2(0.31, 0.21), 0.055);
  float d1 = sdRoundBox(rc + vec2(0.045, -0.02), vec2(0.22, 0.15), 0.04);

  float f3 = smoothstep(0.085, -0.04, d3);
  col += vec3(0.05, 0.24, 0.78) * f3 * 0.26;
  col += vec3(0.30, 0.58, 1.00) * exp(-abs(d3) * 16.0) * 0.18;

  float f2 = smoothstep(edgeBlur * 1.4, -0.015, d2);
  float grad2 = smoothstep(-0.32, 0.32, rc.x - rc.y * 0.6);
  col = mix(col, col + mix(vec3(0.04, 0.20, 0.68), vec3(0.14, 0.48, 1.00), grad2) * 0.52, f2 * 0.85);
  col += vec3(0.55, 0.78, 1.00) * exp(-abs(d2) / max(edgeBlur * 0.9, 0.009)) * 0.34;

  float f1 = smoothstep(edgeBlur, -0.006, d1);
  float sheen = smoothstep(-0.24, 0.24, rc.x * 0.85 + rc.y * 0.55);
  vec3 crystal = mix(vec3(0.06, 0.30, 0.92), vec3(0.36, 0.68, 1.00), sheen);
  col = mix(col, col * 0.65 + crystal * 0.72, f1 * 0.92);

  float rimSharp = exp(-abs(d1) / mix(0.024, 0.0045, clarity));
  float rimLight = smoothstep(-0.15, 0.25, rc.x + rc.y * 0.4);
  col += vec3(0.74, 0.85, 1.00) * rimSharp * (0.35 + 0.65 * rimLight) * (0.45 + 0.55 * clarity);
  return col;
}

vec3 evalMode(int m, vec2 uv, vec2 p, float t) {
  if (m == 0) return sceneParallel(uv, p, t);
  if (m == 1) return sceneBidirectional(uv, p, t);
  return sceneRefinement(uv, p, t);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;

  vec3 col = evalMode(uMode, uv, p, uTime);
  if (uBlend < 0.999 && uPrevMode != uMode) {
    vec3 prevCol = evalMode(uPrevMode, uv, p, uTime);
    float k = smoothstep(0.0, 1.0, uBlend);
    col = mix(prevCol, col, k);
  }

  col = col / (1.0 + col * 0.28);
  col = pow(max(col, 0.0), vec3(0.95));
  col += (hash(gl_FragCoord.xy + fract(uTime) * 37.0) - 0.5) / 255.0 * 2.2;
  o = vec4(col, 1.0);
}`;

  function createWebGLRenderer(canvas) {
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
    const uPrevMode = gl.getUniformLocation(prog, 'uPrevMode');
    const uBlend = gl.getUniformLocation(prog, 'uBlend');
    const vao = gl.createVertexArray();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    return {
      isWebGL: true,
      resize(w, h) {
        canvas.width = Math.max(2, Math.round(w * dpr));
        canvas.height = Math.max(2, Math.round(h * dpr));
      },
      draw(t, px, py, mode, prevMode, blend) {
        if (gl.isContextLost()) return false;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(prog);
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uTime, t);
        gl.uniform2f(uPtr, px, py);
        gl.uniform1i(uMode, mode);
        gl.uniform1i(uPrevMode, prevMode);
        gl.uniform1f(uBlend, blend);
        gl.bindVertexArray(vao);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return true;
      }
    };
  }

  /* 无 WebGL2 时的 Canvas2D 极简光学玻璃雕塑降级渲染器 */
  function create2DFallbackRenderer(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = 640, H = 360;

    return {
      isWebGL: false,
      resize(w, h) {
        W = Math.max(2, w);
        H = Math.max(2, h);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      },
      draw(t, px, py, mode) {
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#04091b');
        bg.addColorStop(0.55, '#0a1a47');
        bg.addColorStop(1, '#06102d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        const cx = W * 0.68 + px * 16;
        const cy = H * 0.48 + py * 12;
        const glow = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(W, H) * 0.52);
        glow.addColorStop(0, 'rgba(37, 99, 235, 0.56)');
        glow.addColorStop(0.5, 'rgba(0, 72, 255, 0.22)');
        glow.addColorStop(1, 'rgba(4, 9, 27, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);

        ctx.save();
        if (mode === 0) {
          ctx.translate(cx, cy);
          ctx.rotate(-0.16);
          for (let i = -2; i <= 2; i++) {
            const y = i * H * 0.13 + Math.sin(t * 0.6 + i * 0.5) * 3;
            const g = ctx.createLinearGradient(-W * 0.32, y, W * 0.34, y);
            g.addColorStop(0, 'rgba(96, 165, 250, 0)');
            g.addColorStop(0.5, `rgba(147, 197, 253, ${(0.34 - Math.abs(i) * 0.05).toFixed(2)})`);
            g.addColorStop(1, 'rgba(59, 130, 246, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(-W * 0.32, y - 8, W * 0.66, 16);
          }
        } else if (mode === 1) {
          const spread = H * 0.22 + Math.sin(t * 0.7) * 5;
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(cx + side * spread, cy, H * 0.24, H * 0.34, 0, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(147, 197, 253, 0.48)';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        } else {
          ctx.translate(cx, cy);
          ctx.rotate(-0.14);
          [0.34, 0.25, 0.17].forEach((s, idx) => {
            const rw = H * s * 1.45, rh = H * s;
            ctx.fillStyle = `rgba(37, 99, 235, ${(0.18 + idx * 0.12).toFixed(2)})`;
            ctx.strokeStyle = `rgba(191, 219, 254, ${(0.24 + idx * 0.18).toFixed(2)})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(-rw / 2, -rh / 2, rw, rh, 14);
            ctx.fill();
            ctx.stroke();
          });
        }
        ctx.restore();
        return true;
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
    let canvas = root.querySelector('[data-carousel-canvas]') || root.querySelector('canvas.md-fcar-canvas');
    if (!slides.length) return;

    const slideModes = slides.map(sl => MODE_MAP[sl.dataset.scene] ?? 0);
    const INTERVAL = 6500;
    const BLEND_MS = 640;

    let cur = 0;
    let prevMode = slideModes[0];
    let blendStart = -9999;
    let hoverPaused = false;
    let keyPaused = false;
    let elapsed = 0;
    let lastTs = performance.now();
    let ptrX = 0, ptrY = 0, tgtX = 0, tgtY = 0;
    let inView = true;
    let rafId = 0;

    let renderer = canvas ? (createWebGLRenderer(canvas) || create2DFallbackRenderer(canvas)) : null;

    if (canvas && renderer && renderer.isWebGL) {
      canvas.addEventListener('webglcontextlost', e => {
        e.preventDefault();
        // A canvas bound to WebGL2 cannot acquire a 2D context; replace with a fresh node first
        const fresh = canvas.cloneNode(false);
        canvas.replaceWith(fresh);
        canvas = fresh;
        renderer = create2DFallbackRenderer(canvas);
        resizeCanvas();
      }, { once: true });
    }

    function resizeCanvas() {
      if (!stage || !renderer) return;
      const r = stage.getBoundingClientRect();
      if (r.width < 20 || r.height < 20) return;
      renderer.resize(r.width, r.height);
    }
    resizeCanvas();
    if ('ResizeObserver' in window) new ResizeObserver(resizeCanvas).observe(stage);
    else window.addEventListener('resize', resizeCanvas);

    function applyActive(idx) {
      const nextIdx = (idx + slides.length) % slides.length;
      if (nextIdx !== cur) {
        prevMode = slideModes[cur];
        blendStart = performance.now();
      }
      cur = nextIdx;
      elapsed = 0;
      lastTs = performance.now();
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
      if (renderer && (!inView || document.hidden)) {
        renderer.draw(performance.now() * 0.001, ptrX, ptrY, slideModes[cur], prevMode, 1);
      }
    }

    prevBtn?.addEventListener('click', (e) => {
      if (e.detail > 0) keyPaused = false;
      applyActive(cur - 1);
    });
    nextBtn?.addEventListener('click', (e) => {
      if (e.detail > 0) keyPaused = false;
      applyActive(cur + 1);
    });
    tabs.forEach((tb, i) => tb.addEventListener('click', (e) => {
      if (e.detail > 0) keyPaused = false;
      applyActive(i);
    }));

    root.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'touch') hoverPaused = true;
    });
    root.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      hoverPaused = false;
      tgtX = 0;
      tgtY = 0;
      lastTs = performance.now();
    });
    root.addEventListener('focusin', (e) => {
      if (e.target && typeof e.target.matches === 'function' && e.target.matches(':focus-visible')) {
        keyPaused = true;
      }
    });
    root.addEventListener('focusout', () => {
      keyPaused = false;
      lastTs = performance.now();
    });

    stage?.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = stage.getBoundingClientRect();
      tgtX = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      tgtY = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
    }, { passive: true });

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

    function shouldRun() {
      return inView && !document.hidden;
    }

    function ensureLoop() {
      if (shouldRun() && !rafId) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    function stopLoop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        inView = es[0].isIntersecting;
        if (shouldRun()) ensureLoop();
        else stopLoop();
      }, { threshold: 0.08 }).observe(root);
    }

    document.addEventListener('visibilitychange', () => {
      if (shouldRun()) ensureLoop();
      else stopLoop();
    });

    function tick(now) {
      rafId = 0;
      if (!shouldRun()) return;
      const dt = Math.min(0.1, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      ptrX += (tgtX - ptrX) * 0.07;
      ptrY += (tgtY - ptrY) * 0.07;

      if (!hoverPaused && !keyPaused) {
        elapsed += dt * 1000;
        const ratio = Math.min(1, elapsed / INTERVAL);
        const bar = tabs[cur]?.querySelector('.md-fcar-prog i');
        if (bar) bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
        if (elapsed >= INTERVAL) applyActive(cur + 1);
      }

      if (renderer) {
        const blend = Math.min(1, Math.max(0, (now - blendStart) / BLEND_MS));
        renderer.draw(now * 0.001, ptrX, ptrY, slideModes[cur], prevMode, blend);
      }
      if (shouldRun()) rafId = requestAnimationFrame(tick);
    }

    applyActive(0);
    if (renderer) renderer.draw(1.1, 0, 0, slideModes[0], slideModes[0], 1);
    ensureLoop();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-model-carousel]').forEach(mountFeatureCarousel);
  });
})();
