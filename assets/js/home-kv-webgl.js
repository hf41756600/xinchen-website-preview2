(function(){
/* West Lake KV v4. Above the waterline: nine ink-wash ranges and Leifeng Pagoda, each its own transparent layer, drifting
   at their own pace as the cursor moves (far ranges barely, near ones more). Below it, all in code: a lake that dissolves
   into mist and ripples under the cursor, the three stone pagodas of Three Pools Mirroring the Moon, and a small flock
   of ink birds (the same boids as before, far fewer) that the cursor can lead across the sky. */
(() => {
'use strict';
const kv = document.getElementById('kv');
const canvas = document.getElementById('gl');
const hud = document.getElementById('hud');
const kvGot = new Set();
let inkBloomStart = 0;
let inkBloomVal = 0;
let inkAssetsReady = false;
let kvFallbackTimer = 0;
function kvReady(k){
  kvGot.add(k);
  if (k === 'all' || (kvGot.has('layers') && kvGot.has('lantern'))) {
    if (kvFallbackTimer) { clearTimeout(kvFallbackTimer); kvFallbackTimer = 0; }
    if (!inkAssetsReady) {
      inkAssetsReady = true;
      inkBloomStart = performance.now();
    }
    requestAnimationFrame(() => requestAnimationFrame(() => kv.classList.add('ready')));
  }
}
kvFallbackTimer = setTimeout(() => {
  if (!kv.classList.contains('ready')) {
    if (!inkAssetsReady && typeof activateStaticFallback === 'function') {
      activateStaticFallback();
    }
    kvReady('all');
  }
}, 4000);
const hctx = hud.getContext('2d');
const reduced = false;
const autoplay = !reduced && location.hash === '#autoplay';

// Graceful 2D static ink painting fallback when WebGL2 is unavailable, fails to compile, or loses context
let staticFallbackActive = false;
function activateStaticFallback() {
  if (staticFallbackActive) return;
  staticFallbackActive = true;
  kv.classList.remove('no-gl');
  kv.classList.add('no-gl-static');
  if (canvas) canvas.style.display = 'none';
  if (!hctx || !hud) { kv.classList.add('ready'); return; }

  let loadedLayers = null, loadedLantern = null;
  function paintStatic() {
    const w = Math.max(320, kv.clientWidth || window.innerWidth);
    const h = Math.max(420, kv.clientHeight || window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    hud.width = Math.round(w * dpr);
    hud.height = Math.round(h * dpr);
    hctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const wl = h * 0.56;
    const skyG = hctx.createLinearGradient(0, 0, 0, wl);
    skyG.addColorStop(0, '#eeeef1');
    skyG.addColorStop(1, '#f4f5f7');
    hctx.fillStyle = skyG;
    hctx.fillRect(0, 0, w, wl + 2);

    const waterG = hctx.createLinearGradient(0, wl, 0, h);
    waterG.addColorStop(0, '#f0f1f4');
    waterG.addColorStop(0.28, '#e3e7ec');
    waterG.addColorStop(0.76, '#f4f6f9');
    waterG.addColorStop(1, '#ffffff');
    hctx.fillStyle = waterG;
    hctx.fillRect(0, wl, w, h - wl);

    if (loadedLayers && typeof KV_LAYERS !== 'undefined') {
      const paintW = 3840, paintH = 1648, shore = 0.78;
      const sc = Math.max(w / paintW, wl / (shore * paintH));
      const offX = (w - paintW * sc) * 0.5;
      const offY = wl - shore * paintH * sc;

      // Upper ink mountains clipped to waterline
      hctx.save();
      hctx.beginPath();
      hctx.rect(0, 0, w, wl);
      hctx.clip();
      KV_LAYERS.forEach((L, i) => {
        const im = loadedLayers[i];
        if (im) hctx.drawImage(im, offX + L.x * sc, offY + L.y * sc, L.w * sc, L.h * sc);
      });
      hctx.restore();

      // Soft mirrored ink reflection below waterline
      hctx.save();
      hctx.beginPath();
      hctx.rect(0, wl, w, h - wl);
      hctx.clip();
      hctx.globalAlpha = 0.22;
      hctx.translate(0, wl * 2);
      hctx.scale(1, -0.72);
      KV_LAYERS.forEach((L, i) => {
        const im = loadedLayers[i];
        if (im) hctx.drawImage(im, offX + L.x * sc, offY + L.y * sc, L.w * sc, L.h * sc);
      });
      hctx.restore();

      // Shoreline mist veil + fade to white
      const mist = hctx.createLinearGradient(0, wl - 18, 0, wl + 48);
      mist.addColorStop(0, 'rgba(244,245,247,0)');
      mist.addColorStop(0.42, 'rgba(244,245,247,0.88)');
      mist.addColorStop(1, 'rgba(244,245,247,0)');
      hctx.fillStyle = mist;
      hctx.fillRect(0, wl - 18, w, 66);

      const botFade = hctx.createLinearGradient(0, h * 0.72, 0, h);
      botFade.addColorStop(0, 'rgba(255,255,255,0)');
      botFade.addColorStop(1, 'rgba(255,255,255,1)');
      hctx.fillStyle = botFade;
      hctx.fillRect(0, h * 0.72, w, h * 0.28);
    }

    if (loadedLantern) {
      const asp = loadedLantern.naturalWidth / Math.max(1, loadedLantern.naturalHeight);
      const specs = [[0.66, 0.69, 0.048], [0.34, 0.70, 0.050], [0.50, 0.77, 0.062]];
      specs.forEach(([fx, fy, fh]) => {
        const lh = h * fh, lw = lh * asp;
        const lx = w * fx - lw * 0.5, ly = h * fy - lh;
        hctx.save();
        hctx.globalAlpha = 0.85;
        hctx.drawImage(loadedLantern, lx, ly, lw, lh);
        hctx.globalAlpha = 0.25;
        hctx.translate(0, (ly + lh) * 2);
        hctx.scale(1, -0.78);
        hctx.drawImage(loadedLantern, lx, ly, lw, lh);
        hctx.restore();
      });
    }
    kv.classList.add('ready');
    kv.dataset.ready = '1';
  }

  paintStatic();
  if (typeof KV_LAYERS !== 'undefined') {
    Promise.all(KV_LAYERS.map(L => new Promise(res => {
      const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = L.src;
    }))).then(imgs => { loadedLayers = imgs; paintStatic(); });
  }
  if (typeof KV_LANTERN !== 'undefined') {
    const li = new Image();
    li.onload = () => { loadedLantern = li; paintStatic(); };
    li.src = KV_LANTERN;
  }
  if ('ResizeObserver' in window) new ResizeObserver(paintStatic).observe(kv);
  else window.addEventListener('resize', paintStatic);
}

const gl = canvas.getContext('webgl2', {antialias:true, alpha:false, depth:false, stencil:false, premultipliedAlpha:false, powerPreference:'high-performance'});
if (!gl) { activateStaticFallback(); return; }

let HORIZON = 0.44;                 // set in resize(): the waterline stays at WATERLINE of the KV box
const WATERLINE = 0.56, FOCAL = 1.2, CAM_H = 1.0;
const SIM_N = 1024, SIM_X0 = -6.5, SIM_Z0 = 1.05, SIM_SIZE = 13;
const SUN_UV = [0.20, HORIZON + 0.36];
const CAM_D = 18.8, HALF_VIEW = CAM_D * Math.tan(20 * Math.PI / 180);
const BIRD_SHIFT = HALF_VIEW * .5;
const MAX_PX = 9.5e6;
const MONO = '"IBM Plex Mono", Menlo, Consolas, monospace';
/* Painting space: the layers sit on a 3840x1648 canvas whose row KV_SHORE lands on the waterline (same framing as Figma's
   KV, where that canvas is drawn at x=-32, 1505 wide). Layers are listed far to near; par is the share of the parallax
   travel each one takes. Assets are inlined so the page opens straight from disk. */
const KV_PAINT = [3840, 1648];
const KV_SHORE = 0.78;
const KV_PAPER = [0.933, 0.934, 0.945];
// Three Pools Mirroring the Moon, placed 1:1 as in latest Figma 216:998 (1920×1080): lake-plane x, distance z, visible height; far to near
const LANTERNS = [[1.134, 6.079, 0.332], [-1.143, 6.000, 0.340], [0.000, 4.071, 0.275]];
const PAR_TRAVEL = 0.12;   // horizontal travel of a par=1 layer, as a share of the KV width, cursor centre to edge
                           // (at 1440 wide: near ranges ~9px, Leifeng hill ~5px, far ranges ~1.5px)
const LAKE_PAR = 0.144;    // the lake and its stone pagodas move as if the viewer stepped sideways: ~30px for the
                           // nearest pagoda, ~14px for the farthest, cursor centre to edge
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const mixf = (a, b, t) => a + (b - a) * t;
const hash = n => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- GLSL ---------- */
const FULL_VS = `#version 300 es
void main(){ vec2 p = vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2)); gl_Position = vec4(p*2.0-1.0, 0.0, 1.0); }`;

const DROP_FS = `#version 300 es
precision highp float;
uniform sampler2D uState; uniform vec2 uA, uB; uniform float uR, uS, uReveal, uN;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / uN;
  vec4 s = texture(uState, uv);
  vec2 pa = uv - uA, ba = uB - uA;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-10), 0.0, 1.0);
  float d = length(pa - ba * h);
  float k = max(0.0, 1.0 - d / uR);
  k = 0.5 - 0.5 * cos(k * 3.14159265);
  s.r -= k * uS;
  s.b = min(s.b + k * uReveal, 1.6);
  o = s;
}`;

const STEP_FS = `#version 300 es
precision highp float;
uniform sampler2D uState; uniform float uN;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / uN; float t = 1.0 / uN;
  vec4 s = texture(uState, uv);
  vec4 l = texture(uState, uv - vec2(t, 0.0)), r = texture(uState, uv + vec2(t, 0.0));
  vec4 d = texture(uState, uv - vec2(0.0, t)), u = texture(uState, uv + vec2(0.0, t));
  float avg = (l.r + r.r + d.r + u.r) * 0.25;
  s.g += (avg - s.r) * 2.0;
  s.g *= 0.995;
  s.r += s.g;
  s.r *= 0.9993;
  float ab = (l.b + r.b + d.b + u.b) * 0.25;
  s.b = mix(s.b, ab, 0.1) * 0.9974;
  vec2 e = min(uv, 1.0 - uv);
  float damp = mix(0.88, 1.0, smoothstep(0.0, 0.05, min(e.x, e.y)));
  s.r *= damp; s.g *= damp;
  o = s;
}`;

// The painting, cover-fitted so its shoreline row sits on the waterline, with slow veils of rain mist.
const PAINT_FN = `
uniform sampler2D uImg; uniform vec2 uImgRes; uniform float uHasImg, uShore; uniform vec3 uPaper;
float pH(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float pN(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(pH(i), pH(i + vec2(1.0, 0.0)), u.x), mix(pH(i + vec2(0.0, 1.0)), pH(i + vec2(1.0, 1.0)), u.x), u.y); }
float pF(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * pN(p); p = p * 2.03 + vec2(17.1, 9.3); a *= 0.5; } return v; }
uniform sampler2D uAtlas; uniform float uHasAtlas, uAtlasS; uniform int uLN;
uniform vec4 uLR[10], uLA[10], uLX[10];
const vec3 INK_T = vec3(-0.20, 0.036, -0.012);
// Ink layers over paper, far to near. uLR: layer rect in painting uv; uLA: its rect in the atlas (premultiplied);
// uLX: x = parallax offset (painting uv), y/z = layer touches the left/right edge, so its edge column is extended.
vec3 layered(vec2 uv, float lod){
  vec3 c = uPaper;
  for (int i = 0; i < 10; i++){
    if (i >= uLN) break;
    vec4 r = uLR[i], e = uLX[i];
    vec2 q = (uv - vec2(e.x, 0.0) - r.xy) / r.zw;
    if (e.y > 0.5) q.x = max(q.x, 0.0);
    if (e.z > 0.5) q.x = min(q.x, 1.0);
    if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) continue;
    vec4 s = textureLod(uAtlas, uLA[i].xy + q * uLA[i].zw, lod);
    if (e.w > 0.0 && s.a > 0.002){ vec3 g = s.rgb / s.a; float l = dot(g, vec3(0.299, 0.587, 0.114)); s.rgb = max(g + INK_T * smoothstep(0.02, 0.45, 1.0 - l / 0.94) * e.w, 0.0) * s.a; }
    c = c * (1.0 - s.a) + s.rgb;
  }
  return c;
}
vec3 paintFit(vec2 res){
  float skyH = (1.0 - uHorizon) * res.y;
  float sc = max(res.x / uImgRes.x, skyH / (uShore * uImgRes.y));
  return vec3(sc, (res.x - uImgRes.x * sc) * 0.5, skyH - uShore * uImgRes.y * sc);
}
vec3 paint(vec2 fc, vec2 res, float t){
  vec3 f = paintFit(res);
  vec2 uv = vec2((fc.x - f.y) / (uImgRes.x * f.x), ((res.y - fc.y) - f.z) / (uImgRes.y * f.x));
  uv.y = min(uv.y, uShore);
  vec3 c = uHasAtlas > 0.5 ? layered(vec2(uv.x, max(uv.y, 0.0)), max(0.0, log2(uAtlasS / f.x)))
                           : textureLod(uImg, clamp(uv, vec2(0.0), vec2(1.0)), max(0.0, -log2(f.x))).rgb;
  vec2 p = fc / res;
  float X = (p.x - 0.5) * res.x / res.y, Y = p.y - uHorizon;
  float f1 = smoothstep(0.46, 0.86, pF(vec2(X * 1.3 + t * 0.011, Y * 6.0 + 2.0)));
  float f2 = smoothstep(0.50, 0.90, pF(vec2(X * 2.1 - t * 0.007, Y * 11.0 + 9.0)));
  float b1 = (Y - 0.14) / 0.11, b2 = (Y - 0.04) / 0.045;
  // cloud mist drifting among the ranges: two slow layers at different heights and speeds, thin enough to read as air
  float m1 = smoothstep(0.50, 0.86, pF(vec2(X * 0.75 + t * 0.012, Y * 4.0 + 3.0 + 0.25 * sin(t * 0.045 + X * 1.3))));
  float m2 = smoothstep(0.54, 0.88, pF(vec2(X * 1.5 - t * 0.019, Y * 6.5 + 11.0)));
  float bandA = smoothstep(0.02, 0.09, Y) * (1.0 - smoothstep(0.24, 0.38, Y));
  float bandB = smoothstep(0.10, 0.18, Y) * (1.0 - smoothstep(0.32, 0.46, Y));
  return mix(c, uPaper, m1 * 0.15 * bandA + m2 * 0.11 * bandB + f2 * 0.2 * exp(-b2 * b2));
}
`;

// Reflection source at half resolution: the painting, or a procedural ink scene when the painting cannot load.
const SKY_FS = `#version 300 es
precision highp float;
uniform vec2 uRes, uSun; uniform float uTime, uHorizon, uAspect;
const vec3 MIST = vec3(0.935, 0.942, 0.932);
` + PAINT_FN + `
float h11(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n11(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h11(i), h11(i + 1.0), f); }
float fbm(float x){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * n11(x); x = x * 2.07 + 13.1; a *= 0.5; } return v; }
float n21(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
float fbm2(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * n21(p); p = p * 2.03 + vec2(17.1, 9.3); a *= 0.5; } return v; }
float bump(float x, float c, float w){ x = (x - c) / w; return exp(-x * x); }
float r0(float X){ return 0.150 + 0.110*bump(X,-0.95,0.32) + 0.140*bump(X,0.10,0.26) + 0.090*bump(X,0.85,0.30) + 0.080*bump(X,1.65,0.40) + 0.060*bump(X,-1.75,0.35) + 0.035*(fbm(X*4.0+1.0)-0.5); }
float r1(float X){ return 0.095 + 0.075*bump(X,-0.55,0.30) + 0.060*bump(X,0.48,0.26) + 0.070*bump(X,1.25,0.34) + 0.055*bump(X,-1.45,0.34) + 0.026*(fbm(X*6.0+5.0)-0.5); }
float r2(float X){ return 0.050 + 0.068*bump(X,-0.30,0.21) + 0.036*bump(X,0.30,0.28) + 0.046*bump(X,1.00,0.24) + 0.030*bump(X,-1.20,0.26) + 0.018*(fbm(X*10.0+2.0)-0.5) + 0.005*(fbm(X*40.0)-0.5); }
float r3(float X){ return 0.026 + 0.026*bump(X,-0.95,0.30) + 0.022*bump(X,0.72,0.34) + 0.012*(fbm(X*18.0+9.0)-0.5) + 0.006*(fbm(X*70.0)-0.5); }
float r4(float X){ return 0.008 + 0.009*bump(X,-0.15,0.5) + 0.006*bump(X,1.3,0.3) + 0.005*(fbm(X*40.0+3.0)-0.5) + 0.004*(fbm(X*130.0)-0.5); }
vec3 layer(vec3 col, float X, float Y, float ridge, vec3 ink, float fade, float tex, float px){
  float inside = 1.0 - smoothstep(ridge - px, ridge + px, Y);
  if (inside <= 0.0) return col;
  float dn = ridge - Y;
  float g = smoothstep(0.0, fade, dn);
  float grain = fbm2(vec2(X * 26.0, Y * 60.0 + ridge * 40.0));
  float streak = n21(vec2(X * 9.0, Y * 140.0));
  vec3 c = mix(ink, MIST, g * 0.88);
  c = mix(c, c * 0.9, tex * smoothstep(0.42, 0.85, grain) * (1.0 - g * 0.6));
  c = mix(c, c * 1.04, tex * 0.4 * streak * g);
  return mix(col, c, inside);
}
float pagoda(float X, float Y, float xp, float base, float px){
  float H = 0.074, t = (Y - base) / H;
  if (t < -0.02 || t > 1.42) return 0.0;
  float w;
  if (t <= 1.0){
    float tier = clamp(t, 0.0, 0.9999) * 5.0, k = floor(tier), u = fract(tier);
    float body = 0.0098 * (1.0 - 0.07 * k);
    float roofTop = k >= 4.0 ? 0.12 : 1.0;
    float roof = body * mix(2.1, roofTop, smoothstep(0.72, 1.0, u)) * step(0.70, u);
    float rail = body * 1.22 * step(u, 0.10);
    w = max(max(body, roof), rail);
  } else {
    float s = (t - 1.0) / 0.42;
    w = s > 0.97 ? 0.0 : 0.0010 + 0.0016 * bump(s, 0.22, 0.08) + 0.0011 * bump(s, 0.48, 0.07) + 0.0006 * bump(s, 0.7, 0.06);
  }
  return (1.0 - smoothstep(-0.5 * px, 0.5 * px, abs(X - xp) - w)) * step(-0.0001, t + 0.02);
}
float willow(vec2 p, float t, float px){
  // a few strands hanging into the top-right corner, leaves as small ink ticks
  float a = 0.0;
  for (int i = 0; i < 12; i++){
    float fi = float(i);
    float x0 = 0.74 + fi * 0.025 + 0.012 * sin(fi * 7.1);
    float len = 0.20 + 0.22 * fract(sin(fi * 12.9) * 431.7);
    float top = 1.02;
    float s = (top - p.y) / len;
    if (s < 0.0 || s > 1.0) continue;
    float sway = 0.018 * sin(t * 0.7 + fi * 1.3) * s * s;
    float xs = x0 + sway + 0.02 * s * s * (0.5 + 0.5 * sin(fi));
    float d = abs(p.x - xs);
    a = max(a, (1.0 - smoothstep(0.0, px * 0.9, d)) * 0.55 * (1.0 - s * 0.3));
    float k = floor(s * 26.0), ls = (k + 0.5) / 26.0;
    float side = mod(k, 2.0) * 2.0 - 1.0;
    vec2 c = vec2(xs + side * 0.006, top - ls * len);
    vec2 q = p - c;
    float ang = side * 0.9;
    q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * q;
    float leaf = length(q / vec2(0.0018, 0.0068));
    a = max(a, (1.0 - smoothstep(0.75, 1.0 + px * 220.0, leaf)) * 0.72 * step(0.06, s));
  }
  return a;
}

out vec4 o;
void main(){
  vec2 p = gl_FragCoord.xy / uRes;
  float X = (p.x - 0.5) * uAspect, Y = p.y - uHorizon, px = 1.0 / uRes.y;
  if (uHasImg > 0.5) { o = vec4(paint(gl_FragCoord.xy, uRes, uTime), 1.0); return; }
  float yy = clamp(Y / (1.0 - uHorizon), 0.0, 1.0);
  vec3 col = mix(vec3(0.952, 0.956, 0.948), vec3(0.868, 0.888, 0.882), pow(yy, 0.75));
  // soft high cloud, paper grain
  col = mix(col, vec3(0.965, 0.968, 0.962), smoothstep(0.5, 0.85, fbm2(vec2(X * 1.3 + uTime * 0.006, Y * 4.0))) * 0.5 * smoothstep(0.15, 0.6, yy));
  // pale sun, like a seal pressed into mist
  vec2 sp = vec2((uSun.x - 0.5) * uAspect, uSun.y - uHorizon);
  float sd = length(vec2(X, Y) - sp);
  col += vec3(0.03, 0.022, 0.008) * exp(-sd / 0.18);
  col = mix(col, vec3(0.905, 0.862, 0.792), (1.0 - smoothstep(0.030 - px, 0.030 + px, sd)) * 0.55);
  // ink-wash ranges, far to near; each darkest at its ridge and dissolving into mist below
  col = layer(col, X, Y, r0(X), vec3(0.775, 0.805, 0.795), 0.12, 0.35, px);
  col = layer(col, X, Y, r1(X), vec3(0.625, 0.680, 0.665), 0.10, 0.55, px);
  float fog1 = smoothstep(0.42, 0.78, fbm2(vec2(X * 1.7 + uTime * 0.012, Y * 9.0 + 3.0))) * bump(Y, 0.085, 0.05);
  col = mix(col, MIST, fog1 * 0.85);
  float xp = -0.30;
  col = layer(col, X, Y, r2(X), vec3(0.430, 0.505, 0.485), 0.09, 0.85, px);
  col = mix(col, mix(vec3(0.30, 0.36, 0.35), MIST, 0.12), pagoda(X, Y, xp, r2(xp) - 0.004, px));
  float fog2 = smoothstep(0.40, 0.80, fbm2(vec2(X * 2.3 - uTime * 0.009, Y * 14.0 + 7.0))) * bump(Y, 0.035, 0.028);
  col = mix(col, MIST, fog2 * 0.8);
  col = layer(col, X, Y, r3(X), vec3(0.315, 0.380, 0.365), 0.05, 0.55, px);
  col = layer(col, X, Y, r4(X), vec3(0.265, 0.320, 0.308), 0.022, 0.45, px);
  col = mix(col, MIST, exp(-max(Y, 0.0) / 0.016) * 0.7);
  // willow strands framing the top-right
  col = mix(col, vec3(0.34, 0.42, 0.34), willow(vec2(p.x * uAspect / 1.7778, p.y), uTime, px) * 0.85);
  col -= (h21(gl_FragCoord.xy) - 0.5) * 0.012;

  o = vec4(col, 1.0);
}`;

const FINAL_FS = `#version 300 es
precision highp float;
uniform sampler2D uSky, uSim, uLan, uProf;
uniform vec2 uRes; uniform float uTime, uHorizon, uAspect, uFocal, uCamH, uDpr;
uniform vec2 uSimMin; uniform float uSimSize, uSimN, uSimOn;
uniform vec2 uMouse; uniform float uHover;
uniform vec4 uScan, uPing;
uniform vec3 uWater;
uniform vec4 uLanBox; uniform float uLanAspect, uLanLod, uHasLan, uHasProf;
uniform vec3 uLan0, uLan1, uLan2;
uniform sampler2D uIceTex; uniform vec4 uIce;   // x: strength, y: sweep (0..1 down the mass)
uniform float uCamX, uExt, uInkBloom;
` + PAINT_FN + `
out vec4 o;
// The hidden body of the mountain under the cursor, below its own waterline: deeper and wider than what shows, read as a
// sonar point cloud that the ripples bend, a dashed hairline where the mass ends, and a scan band travelling down it.
vec3 iceberg(vec3 col, vec2 fc, vec3 Nr){
  // uIceTex.r: where the hidden body starts in this column, as a share of the floor depth uIce.z (1 = no body here).
  // Drawn as a halftone on a regular lattice: dot size follows the mass, densest in its core, thinning out toward its
  // flanks and its foot with no drawn edge, mottled like stone.
  if (uIce.x < 0.01 || uIce.z < 0.01) return col;
  float hz = uHorizon * uRes.y, base = uIce.z;
  float cell = 6.0 * uDpr;
  vec2 g = floor(fc / cell), cc = (g + 0.5) * cell;
  float dyc = (hz - cc.y) / uRes.y;
  if (dyc <= 0.0) return col;
  float r = textureLod(uIceTex, vec2(cc.x / uRes.x, 0.5), 0.0).r;
  float X = cc.x / uRes.y;
  // the flank wanders like a ridge line instead of running straight
  float wob = (pF(vec2(X * 3.0, 1.7)) - 0.5) * 0.11 + (pF(vec2(X * 11.0, 4.2)) - 0.5) * 0.035;
  float T = r > 0.995 ? 9.0 : r * base + wob * smoothstep(0.0, 0.05, r * base);
  float inside = dyc - T, deep = base - dyc;
  float tone = smoothstep(-0.06, 0.05, inside) * smoothstep(-0.03, base * 0.28, deep) * smoothstep(0.0, 0.045, dyc);
  tone *= mix(1.0, 0.8, clamp(dyc / base, 0.0, 1.0));    // the water swallows a little of it with depth
  vec2 sp = vec2(X, dyc);
  float rock = pF(sp * vec2(6.0, 9.0));
  float strata = 1.0 - abs(fract(dyc * 24.0 + rock * 1.4) - 0.5) * 2.0;
  tone *= 0.62 + 0.45 * smoothstep(0.3, 0.75, rock) + 0.12 * pow(strata, 6.0);
  float sw = (dyc / base - uIce.y) / 0.08;
  tone = clamp(tone * (0.85 + 0.45 * exp(-sw * sw)), 0.0, 1.0) * uIce.x;
  if (tone < 0.04) return col;
  float rad = mix(0.25, 1.35, tone) * uDpr;
  float m = 1.0 - smoothstep(rad - 0.45 * uDpr, rad + 0.45 * uDpr, length(fc - cc));
  return mix(col, vec3(0.11, 0.12, 0.30), clamp(m * (0.22 + 0.55 * tone), 0.0, 0.7));
}
vec2 reflUV(vec3 R){
  R.y = max(R.y, 0.0012); R.z = max(R.z, 0.05);
  vec2 uv = vec2(R.x / R.z * uFocal / uAspect + 0.5, uHorizon + R.y / R.z * uFocal);
  return clamp(uv, vec2(0.0015, uHorizon + 0.0008), vec2(0.9985, 0.9985));
}
vec2 ambient(vec2 w, float t, float pix, out float rough){
  vec2 s = vec2(0.0); rough = 0.0;
  for (int i = 0; i < 6; i++){
    float fi = float(i);
    float ang = 1.2 + fi * 2.39996;
    vec2 dv = vec2(cos(ang), sin(ang));
    float k = 7.0 * pow(1.5, fi);
    float fade = smoothstep(2.5, 6.0, 6.2832 / (k * pix));
    float ph = dot(dv, w) * k - t * sqrt(9.81 * k) * 0.32 + fi * 1.7;
    s += dv * (0.0060 * cos(ph)) * fade;
    rough += 1.0 - fade;
  }
  vec2 q = w * vec2(10.0, 16.0) + vec2(t * 0.4, -t * 0.25);
  float fn = smoothstep(2.0, 5.0, (1.0 / 16.0) / pix);
  float n0 = pN(q), n1 = pN(q + vec2(0.15, 0.0)), n2 = pN(q + vec2(0.0, 0.15));
  s += vec2((n1 - n0) * 10.0, (n2 - n0) * 16.0) / 0.15 * 0.0004 * fn;
  rough = rough / 6.0 + (1.0 - fn) * 0.3;
  return s;
}
// How far the hidden mountain mass reaches below the waterline at screen column fx (target px), in screen heights.
// It is the painted range above, inverted and enlarged: the larger body the water keeps out of sight.
float massDepth(float fx){
  float D;
  if (uHasProf > 0.5) {
    vec3 f = paintFit(uRes);
    float u = clamp((fx - f.y) / (uImgRes.x * f.x), 0.0, 1.0);
    float P = textureLod(uProf, vec2(u, 0.5), 0.0).r;
    D = P * uShore * uImgRes.y * f.x / uRes.y * 1.15 + 0.02;
    float r1 = 1.0 - abs(2.0 * pN(vec2(u * 11.0, 3.7)) - 1.0), r2 = 1.0 - abs(2.0 * pN(vec2(u * 29.0, 8.1)) - 1.0);
    D *= 0.72 + 0.34 * r1 * r1 + 0.12 * r2;
    D += (pN(vec2(u * 140.0, 1.7)) - 0.5) * 0.012;
  } else {
    float X = (fx / uRes.x - 0.5) * uAspect;
    float g1 = (X + 0.5) / 0.35, g2 = (X - 0.6) / 0.4;
    D = (0.10 + 0.10 * exp(-g1 * g1) + 0.12 * exp(-g2 * g2) + 0.05 * sin(X * 3.1)) * 1.2;
  }
  return min(D, uHorizon - 0.015);
}
float revealAt(vec2 cp){
  vec2 k = vec2(uAspect, 1.0);
  vec2 a = (cp - uMouse) * k / vec2(0.24, 0.14);
  float lens = uHover * exp(-dot(a, a));
  vec2 b1 = (cp - uScan.xy) * k / vec2(0.20, 0.10), b2 = (cp - uScan.zw) * k / vec2(0.16, 0.085);
  float scan = (exp(-dot(b1, b1)) + exp(-dot(b2, b2))) * 0.55;
  float ring = 0.0;
  if (uPing.w > 0.0) { float rd = length((cp - uPing.xy) * k) - uPing.z; ring = uPing.w * exp(-rd * rd / 0.0012); }
  return lens + scan + ring * 0.8;
}
vec3 hidden(vec3 col, vec2 fc, vec3 Nr, float wake){
  float hz = uHorizon * uRes.y;
  // the outline of the mass: a hairline, only where something is looking
  float edge = abs((hz - fc.y) - massDepth(fc.x) * uRes.y);
  float rp = clamp(revealAt(fc / uRes) + wake, 0.0, 1.0);
  float dash = step(0.45, fract(fc.x / (7.0 * uDpr)));
  col = mix(col, vec3(0.130, 0.143, 0.330), (1.0 - smoothstep(0.4 * uDpr, 1.3 * uDpr, edge)) * rp * 0.4 * dash);
  // the point cloud, bent by the ripples above it
  float cell = 5.0 * uDpr;
  vec2 g = floor(fc / cell);
  vec2 cc = (g + 0.5 + (vec2(pH(g + 3.1), pH(g + 7.7)) - 0.5) * 0.7) * cell;
  vec2 cq = cc + vec2(Nr.x, -Nr.z) * 70.0 * uDpr;
  float dyc = (hz - cq.y) / uRes.y;
  if (dyc <= 0.003) return col;
  float D = massDepth(cq.x);
  float q = dyc / D;
  if (q >= 1.12) return col;
  vec2 sp = vec2(cq.x / uRes.y, dyc);
  float rock = pF(sp * vec2(8.0, 13.0));
  float inkP = 0.0;
  if (uHasImg > 0.5) {
    vec3 f = paintFit(uRes);
    vec2 mu = vec2((cq.x - f.y) / (uImgRes.x * f.x), ((1.0 - uHorizon) * uRes.y - dyc / 1.15 * uRes.y - f.z) / (uImgRes.y * f.x));
    vec3 pc = textureLod(uImg, clamp(mu, vec2(0.0), vec2(1.0)), 3.0).rgb;
    inkP = clamp((dot(uPaper, vec3(0.299, 0.587, 0.114)) - dot(pc, vec3(0.299, 0.587, 0.114))) * 3.2, 0.0, 1.0);
  }
  float strata = 1.0 - abs(fract(q * 6.0 + rock * 0.7) - 0.5) * 2.0;
  float rim = (1.0 - smoothstep(0.0, 0.16, abs(1.0 - q))) * 0.8;
  float dens = clamp(0.24 + 0.40 * smoothstep(0.40, 0.80, rock) + 0.30 * pow(strata, 8.0) + 0.55 * rim + inkP * 0.9, 0.0, 1.0);
  dens *= 1.0 - smoothstep(0.86, 1.12, q + (rock - 0.5) * 0.3);
  float pick = pH(g + 11.3);
  if (pick > dens) return col;
  float sw = (q - (fract(uTime / 8.0) * 1.3 - 0.15)) / 0.035;
  float sweep = exp(-sw * sw) * 0.35;
  float r = clamp(revealAt(cc / uRes) + wake + sweep, 0.0, 1.0);
  float a = clamp((0.05 + r * 1.25) * (0.45 + 0.55 * dens), 0.0, 0.95);
  vec2 lp = fc - cc;
  float rad = (0.7 + 0.6 * pH(g + 5.0) + rim * 0.35 + inkP * 0.3) * uDpr;
  float m = 1.0 - smoothstep(rad - 0.5, rad + 0.6, length(lp));
  // a few cells carry a crosshair, the way a tracker marks what it has locked on
  if (pick < 0.012) m = max(m, step(abs(lp.x), 0.5 * uDpr) * step(abs(lp.y), 3.5 * uDpr) + step(abs(lp.y), 0.5 * uDpr) * step(abs(lp.x), 3.5 * uDpr));
  vec3 ink = mix(vec3(0.070, 0.080, 0.220), vec3(0.150, 0.167, 0.400), rim);
  return mix(col, ink, clamp(m * a, 0.0, 0.92));
}
// A stone lantern standing in the lake, laid on like ink, with a reflection the ripples break apart.
vec3 lantern(vec3 col, vec3 L, float sx, float Y, vec3 N){
  float hs = L.z * uFocal / L.y, ws = hs * uLanAspect;
  float u = (sx - (L.x - uCamX) * uFocal / L.y) / ws + 0.5;
  float v = (Y + uCamH * uFocal / L.y) / hs;
  if (u < -0.2 || u > 1.2 || v > 1.02 || v < -1.05) return col;
  float lod = max(0.0, uLanLod - log2(hs * uRes.y));
  float haze = smoothstep(4.0, 12.0, L.y) * 0.3;
  if (v >= 0.0) {
    if (u < 0.0 || u > 1.0) return col;
    vec4 c = textureLod(uLan, vec2(mix(uLanBox.x, uLanBox.z, u), mix(uLanBox.w, uLanBox.y, v)), lod);
    return mix(col, mix(c.rgb * uPaper, uPaper, haze + (1.0 - smoothstep(0.0, 0.16, v)) * 0.35), c.a);
  }
  float vr = -v + N.z * 1.6, ur = u + N.x * 2.2;
  if (ur < 0.0 || ur > 1.0 || vr > 1.0) return col;
  vec4 c = textureLod(uLan, vec2(mix(uLanBox.x, uLanBox.z, ur), mix(uLanBox.w, uLanBox.y, clamp(vr, 0.0, 1.0))), lod + 1.5);
  float cov = c.a * (1.0 - smoothstep(0.2, 0.95, vr)) * 0.5 * (1.0 - haze);
  return mix(col, col * mix(vec3(1.0), c.rgb, 0.85), cov);
}
void main(){
  vec2 FC = gl_FragCoord.xy - vec2(0.0, uExt);
  float ez = uExt > 0.5 ? smoothstep(0.0, 0.28, -FC.y / uRes.y) : 0.0;
  vec2 p = FC / uRes;
  float Y = p.y - uHorizon, px = 1.0 / uRes.y;
  vec3 col;
  if (Y > 0.0) {
    col = uHasImg > 0.5 ? paint(FC, uRes, uTime) : textureLod(uSky, p, 0.0).rgb;
  } else {
    float d = max(-Y, 0.75 * px);
    float sx = (p.x - 0.5) * uAspect;
    vec3 dir = normalize(vec3(sx, -d, uFocal));
    vec2 w = vec2(sx, uFocal) * uCamH / d;
    w.x += uCamX;
    float pix = w.y * w.y / (uFocal * uCamH * uRes.y);
    vec2 slope = vec2(0.0); float trail = 0.0, vel = 0.0;
    if (uSimOn > 0.5) {
      vec2 suv = (w - uSimMin) / uSimSize;
      vec2 e2 = min(suv, 1.0 - suv);
      float inside = smoothstep(0.0, 0.03, min(e2.x, e2.y));
      if (inside > 0.0) {
        float t = clamp(uSimSize / uSimN / pix * 0.25, 1.0, 3.0) / uSimN;
        vec4 c = textureLod(uSim, suv, 0.0);
        float hL = textureLod(uSim, suv - vec2(t, 0.0), 0.0).r, hR = textureLod(uSim, suv + vec2(t, 0.0), 0.0).r;
        float hD = textureLod(uSim, suv - vec2(0.0, t), 0.0).r, hU = textureLod(uSim, suv + vec2(0.0, t), 0.0).r;
        slope = vec2(hR - hL, hU - hD) / (2.0 * t * uSimSize) * inside;
        trail = c.b * inside; vel = abs(c.g) * inside;
      }
    }
    float rough;
    vec2 amb = ambient(w, uTime, pix, rough);
    amb *= (1.0 - 0.85 * ez) * (1.0 - 0.5 * smoothstep(0.10, 0.42, d));
    vec3 Nr = normalize(vec3(-(slope.x + amb.x * 0.4), 1.0, -(slope.y + amb.y * 0.4)));
    vec2 sl = slope + amb;
    vec3 N = normalize(vec3(-sl.x, 1.0, -sl.y));
    vec3 R = reflect(dir, N);
    vec2 ruv = reflUV(R);
    float sp = 0.0015 + rough * 0.010 + d * 0.025;
    vec2 lo = vec2(0.0, uHorizon + 0.0008), hi = vec2(1.0);
    vec3 refl = textureLod(uSky, ruv, 0.0).rgb * 0.30
              + textureLod(uSky, clamp(ruv + vec2(0.0, sp), lo, hi), 0.0).rgb * 0.22
              + textureLod(uSky, clamp(ruv - vec2(0.0, sp * 0.6), lo, hi), 0.0).rgb * 0.18
              + textureLod(uSky, clamp(ruv + vec2(0.0, sp * 2.2), lo, hi), 0.0).rgb * 0.16
              + textureLod(uSky, clamp(ruv + vec2(0.0, sp * 3.6), lo, hi), 0.0).rgb * 0.14;
    // the lake: white mist at the waterline, a pale ink wash toward the viewer, brushed horizontal lines
    float near = smoothstep(0.012, 0.5, d);
    vec3 water = mix(uPaper, uWater, near);
    float streak = pN(vec2(p.x * uAspect * 2.6 + pN(vec2(p.x * 9.0, Y * 40.0)) * 0.6, Y * 300.0));
    // (the brushed streaks are gone: they read as grey bands)
    water += dot(N.xz, vec2(-0.30, 0.95)) * 0.30;
    float cosT = clamp(dot(-dir, N), 0.0, 1.0);
    float F = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);
    float rk = clamp(mix(0.60, 0.16, smoothstep(0.0, 0.34, d)) + F * 0.2, 0.0, 0.85);
    refl = mix(refl, uPaper, ez);
    col = mix(water, refl, rk);
    float wake = smoothstep(0.03, 0.7, trail) * 0.9 + smoothstep(0.0008, 0.006, vel) * 0.5;
    col = iceberg(col, FC, Nr);
    if (uHasLan > 0.5) {
      col = lantern(col, uLan0, sx, Y, N);
      col = lantern(col, uLan1, sx, Y, N);
      col = lantern(col, uLan2, sx, Y, N);
    }
    col = mix(col, uPaper, exp(-d / 0.028) * 0.9);
    // a low veil sliding over the water near the far shore
    float wm = smoothstep(0.52, 0.86, pF(vec2(p.x * uAspect * 1.1 + uTime * 0.016, d * 16.0 + 4.0))) * exp(-d / 0.10);
    col = mix(col, uPaper, wm * 0.2);
  }
  // below the first screen the water pales into the page
  float ex = uExt > 0.5 ? clamp((0.1 * uRes.y - FC.y) / (uExt * 0.94 + 0.1 * uRes.y), 0.0, 1.0) : 0.0;
  float wf = smoothstep(0.12, 1.0, ex);
  col = mix(col, vec3(1.0), wf);
  // Ink-drop seepage reveal on Xuan paper: strictly waits until textures are decoded (uInkBloom: 0 -> 1)
  if (uInkBloom < 0.999) {
    float nInk = pF(vec2(p.x * uAspect * 3.0, p.y * 3.6) + 1.7) * 0.24
               + pF(vec2(p.x * uAspect * 9.0, p.y * 10.0) + 4.3) * 0.08;
    vec2 kp = vec2(p.x * uAspect, p.y);
    float d1 = length((kp - vec2(0.24 * uAspect, 0.70)) * vec2(0.84, 1.15));
    float d2 = length((kp - vec2(0.55 * uAspect, 0.66)) * vec2(0.78, 1.15));
    float d3 = length((kp - vec2(0.84 * uAspect, 0.62)) * vec2(0.86, 1.15));
    float d4 = length((kp - vec2(0.50 * uAspect, 0.25)) * vec2(0.74, 1.22));
    float dMin = min(min(d1, d2), min(d3, d4)) + nInk;
    float maxR = 1.48 * uAspect + 0.45;
    float front = uInkBloom * maxR;
    float feather = mix(0.06, 0.28, uInkBloom);
    float inkMask = uInkBloom <= 0.001 ? 0.0 : (1.0 - smoothstep(front - feather, front + 0.05, dMin));
    float wetRim = exp(-pow((dMin - (front - feather * 0.32)) / 0.068, 2.0))
                 * (1.0 - smoothstep(0.74, 1.0, uInkBloom)) * smoothstep(0.0, 0.10, uInkBloom);
    vec3 blankBase = mix(uPaper, vec3(1.0), wf);
    col = mix(blankBase, col, inkMask);
    col *= 1.0 - wetRim * 0.055 * (1.0 - wf);
  }
  col += (pH(FC + fract(uTime) * 61.0) - 0.5) / 255.0 * 2.0 * (1.0 - wf);
  o = vec4(col, 1.0);
}`;

/* ---------- GL plumbing ---------- */
function shader(type, src){
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
function program(vs, fs){
  const p = gl.createProgram();
  gl.attachShader(p, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++){ const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
  return {p, u};
}
let P;
try {
  P = { drop: program(FULL_VS, DROP_FS), step: program(FULL_VS, STEP_FS), sky: program(FULL_VS, SKY_FS),
        final: program(FULL_VS, FINAL_FS) };
} catch (err) { console.error('KV shader error:', err); activateStaticFallback(); return; }
const U = (prog, name) => prog.u[name];
function set1(prog, n, v){ const l = U(prog, n); if (l) gl.uniform1f(l, v); }
function set2(prog, n, a, b){ const l = U(prog, n); if (l) gl.uniform2f(l, a, b); }
function set3(prog, n, a, b, c){ const l = U(prog, n); if (l) gl.uniform3f(l, a, b, c); }
function set4(prog, n, a, b, c, d){ const l = U(prog, n); if (l) gl.uniform4f(l, a, b, c, d); }
function seti(prog, n, v){ const l = U(prog, n); if (l) gl.uniform1i(l, v); }
function clampTex(minFilter){
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minFilter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}
function target(w, h, internal, format, type){
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, null);
  clampTex(gl.LINEAR);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  if (ok){ gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return {tex, fb, w, h, ok};
}
function dispose(t){ if (t){ gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); } }
function texFrom(source){
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D); clampTex(gl.LINEAR_MIPMAP_LINEAR);
  return t;
}
const white = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, white); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255])); clampTex(gl.LINEAR);

const emptyVAO = gl.createVertexArray();
const floatOK = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
let sim = null, simCur = 0, simOn = false;
if (floatOK){
  sim = [target(SIM_N, SIM_N, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT), target(SIM_N, SIM_N, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT)];
  simOn = sim[0].ok && sim[1].ok;
}
let skyRT = null;

/* ---------- flock: the boids from the visual-direction demo ---------- */
function createBoids(count, bounds, random = Math.random){
  const position = new Float32Array(count*3), velocity = new Float32Array(count*3);
  const acceleration = new Float32Array(count*3), previousAcceleration = new Float32Array(count*3);
  const speed = new Float32Array(count), size = new Float32Array(count), influence = new Float32Array(count);
  const selected = new Uint8Array(count), next = new Int32Array(count);
  let hx = bounds.x, hy = bounds.y, hz = bounds.z, cameraDistance = bounds.cameraDistance || Infinity, time = 0;
  const cellSize = 1.65, sight2 = cellSize * cellSize;
  let nx, ny, nz, head, gridX, gridY, gridZ;
  function resize(b){
    hx = b.x; hy = b.y; hz = b.z;
    if (b.cameraDistance !== undefined) cameraDistance = b.cameraDistance > 0 ? b.cameraDistance : Infinity;
    gridX = hx*(1+hz/cameraDistance)+4; gridY = hy*(1+hz/cameraDistance)+4; gridZ = hz+4;
    nx = Math.ceil(gridX*2/cellSize); ny = Math.ceil(gridY*2/cellSize); nz = Math.ceil(gridZ*2/cellSize); head = new Int32Array(nx*ny*nz);
  }
  resize(bounds);
  const rand = (a, b) => a + (b - a) * random();
  const seeds = Array.from({length:7}, (_, g) => ({x:rand(-hx*.75,hx*.75), y:rand(-hy*.72,hy*.72), z:rand(-hz*.72,hz*.72), a:g*2.39996}));
  for (let i = 0; i < count; i++){
    const p = i*3, s = seeds[i % seeds.length], u = rand(-2.6, 2.6), v = rand(-.72, .72);
    position[p] = clamp(s.x + Math.cos(s.a)*u + Math.sin(s.a)*v, -hx*.92, hx*.92);
    position[p+1] = clamp(s.y + rand(-.65, .65), -hy*.88, hy*.88);
    position[p+2] = clamp(s.z + Math.sin(s.a)*u*.65 + rand(-.6, .6), -hz*.9, hz*.9);
    const persp = 1 - position[p+2]/cameraDistance;
    position[p] = clamp(position[p], -hx*persp*.92, hx*persp*.92);
    position[p+1] = clamp(position[p+1], -hy*persp*.88, hy*persp*.88);
    speed[i] = rand(1.65, 2.35); size[i] = rand(.78, 1.22);
    const dx = Math.cos(s.a)+rand(-.2,.2), dy = Math.sin(s.a*1.37)*.48+rand(-.12,.12), dz = Math.sin(s.a)+rand(-.2,.2), d = Math.hypot(dx, dy, dz);
    velocity[p] = dx/d*speed[i]; velocity[p+1] = dy/d*speed[i]; velocity[p+2] = dz/d*speed[i];
  }
  const pointer = {active:false, x:0, y:0, z:0, vx:0, vy:0};
  const ranked = Array.from({length:count}, () => [0, 0]);
  function step(dt){
    time += dt;
    selected.fill(0);
    const moving = pointer.active && Math.hypot(pointer.vx, pointer.vy) > .001;
    if (moving){
      for (let i = 0; i < count; i++){
        const p = i*3, sc = 1 - position[p+2]/cameraDistance;
        const dx = position[p]/sc - pointer.x, dy = position[p+1]/sc - pointer.y;
        ranked[i][0] = dx*dx + dy*dy + position[p+2]*position[p+2]*.06; ranked[i][1] = i;
      }
      ranked.sort((a, b) => a[0] - b[0]);
      // only the few birds nearest the cursor answer it; the rest keep flocking on their own
      const lead = Math.max(3, Math.round(count * .12));
      for (let i = 0; i < Math.min(lead, count); i++) if (ranked[i][0] < 10) selected[ranked[i][1]] = 1;
    }
    for (let i = 0; i < count; i++) influence[i] += (selected[i] - influence[i]) * (1 - Math.exp(-dt*(selected[i] ? 7 : 9)));
    head.fill(-1);
    for (let i = 0; i < count; i++){
      const p = i*3, ix = clamp(Math.floor((position[p]+gridX)/cellSize), 0, nx-1), iy = clamp(Math.floor((position[p+1]+gridY)/cellSize), 0, ny-1), iz = clamp(Math.floor((position[p+2]+gridZ)/cellSize), 0, nz-1);
      const key = (iz*ny+iy)*nx+ix; next[i] = head[key]; head[key] = i;
    }
    for (let i = 0; i < count; i++){
      const p = i*3, x = position[p], y = position[p+1], z = position[p+2], vx = velocity[p], vy = velocity[p+1], vz = velocity[p+2], s = Math.hypot(vx, vy, vz);
      const ix = clamp(Math.floor((x+gridX)/cellSize), 0, nx-1), iy = clamp(Math.floor((y+gridY)/cellSize), 0, ny-1), iz = clamp(Math.floor((z+gridZ)/cellSize), 0, nz-1);
      let ax = 0, ay = 0, az = 0, cx = 0, cy = 0, cz = 0, sx = 0, sy = 0, sz = 0, n = 0;
      for (let gz = Math.max(0, iz-1); gz <= Math.min(nz-1, iz+1); gz++) for (let gy = Math.max(0, iy-1); gy <= Math.min(ny-1, iy+1); gy++) for (let gx = Math.max(0, ix-1); gx <= Math.min(nx-1, ix+1); gx++){
        for (let j = head[(gz*ny+gy)*nx+gx]; j !== -1; j = next[j]){
          if (i === j) continue;
          const q = j*3, dx = position[q]-x, dy = position[q+1]-y, dz = position[q+2]-z, d2 = dx*dx+dy*dy+dz*dz;
          if (d2 > .000001 && d2 < sight2){
            if (d2 < .27){ const repel = (.27-d2)/(d2+.025); sx -= dx*repel; sy -= dy*repel; sz -= dz*repel; }
            if ((dx*vx+dy*vy+dz*vz) > -.35*Math.sqrt(d2)*s){ n++; ax += velocity[q]; ay += velocity[q+1]; az += velocity[q+2]; cx += dx; cy += dy; cz += dz; }
          }
        }
      }
      let fx = sx*2.6, fy = sy*2.6, fz = sz*2.6;
      if (n){
        const length = Math.hypot(ax, ay, az) || 1, alignment = 1.8;
        fx += (ax/length*speed[i]-vx)*alignment; fy += (ay/length*speed[i]-vy)*alignment; fz += (az/length*speed[i]-vz)*alignment;
        fx += cx/n*.32; fy += cy/n*.32; fz += cz/n*.32;
      }
      const flow = .15;
      fx += Math.sin(z*.67+time*.12)*flow;
      fy += Math.sin(x*.34-z*.52+time*.15)*.34;
      fz += Math.cos(x*.43+y*.5-time*.09)*flow;
      if (influence[i] > .001 && moving){
        const dl = Math.hypot(pointer.vx, pointer.vy) || 1, dx = pointer.vx/dl, dy = pointer.vy/dl, guide = 3.5*influence[i];
        fx += (dx*3.45-vx)*guide; fy += (dy*3.45-vy)*guide; fz += (0-vz)*guide*.25;
      }
      const look = 1.15, px = x+vx*look, py = y+vy*look, pz = z+vz*look;
      const projected = clamp(1-pz/cameraDistance, .4, 1.6), current = clamp(1-z/cameraDistance, .4, 1.6);
      fx -= Math.sign(px)*Math.max(0, Math.abs(px)-hx*projected*.88)*2.5;
      fy -= Math.sign(py)*Math.max(0, Math.abs(py)-hy*projected*.83)*2.7;
      fz -= Math.sign(pz)*Math.max(0, Math.abs(pz)-hz*.85)*2.5;
      fx -= Math.sign(x)*Math.max(0, Math.abs(x)-hx*current)*5;
      fy -= Math.sign(y)*Math.max(0, Math.abs(y)-hy*current)*5;
      fz -= Math.sign(z)*Math.max(0, Math.abs(z)-hz)*5;
      const force = Math.hypot(fx, fy, fz), limit = 3.5+influence[i]*3, k = force > limit ? limit/force : 1;
      const blend = 1-Math.exp(-dt*(6.5+influence[i]*2));
      acceleration[p] = previousAcceleration[p]+(fx*k-previousAcceleration[p])*blend;
      acceleration[p+1] = previousAcceleration[p+1]+(fy*k-previousAcceleration[p+1])*blend;
      acceleration[p+2] = previousAcceleration[p+2]+(fz*k-previousAcceleration[p+2])*blend;
    }
    for (let i = 0; i < count; i++){
      const p = i*3; let vx = velocity[p]+acceleration[p]*dt, vy = velocity[p+1]+acceleration[p+1]*dt, vz = velocity[p+2]+acceleration[p+2]*dt;
      const s = Math.hypot(vx, vy, vz) || .001, wanted = clamp(s+(speed[i]-s)*dt*.7, 1.25, 3.7), k = wanted/s;
      velocity[p] = vx*k; velocity[p+1] = vy*k; velocity[p+2] = vz*k;
      position[p] += velocity[p]*dt; position[p+1] += velocity[p+1]*dt; position[p+2] += velocity[p+2]*dt;
    }
    previousAcceleration.set(acceleration);
  }
  return {position, velocity, size, pointer, step, resize, count};
}

// The same flock as before (cohesion, alignment, separation, a cursor that leads the nearest birds), only far fewer of
// them and drawn as small ink birds: projected through the flock's camera, sized by depth, wings beating or gliding.
const BIRDS = window.innerWidth < 700 ? 22 : 36;
const BIRD_SPAN = .2;           // wingspan in flock units
const BIRD_F = 1 / Math.tan(20 * Math.PI / 180);
const bPhase = Float32Array.from({length:BIRDS}, (_, i) => hash(i * 1.93 + 5) * 6.283);
const bGlide = new Float32Array(BIRDS), bRate = Float32Array.from({length:BIRDS}, (_, i) => 1.7 + 1.1 * hash(i + 17));
let birdClock = 0;
const BPX = new Float32Array(BIRDS), BPY = new Float32Array(BIRDS), BPS = new Float32Array(BIRDS);
const BHX = new Float32Array(BIRDS), BHY = new Float32Array(BIRDS), BON = new Uint8Array(BIRDS);
function drawInkBirds(c, now){
  if (!boids) return;
  const dt = birdClock ? clamp((now - birdClock) / 1000, 0, .05) : .016; birdClock = now;
  const pos = boids.position, vel = boids.velocity, horizonY = (1 - HORIZON) * Hc;
  BON.fill(0);
  for (let i = 0; i < BIRDS; i++){
    const p = i * 3, x = pos[p], y = pos[p + 1] + BIRD_SHIFT, zc = CAM_D - pos[p + 2];
    if (zc < 2) continue;
    const sx = (BIRD_F / aspect * x / zc * .5 + .5) * W, sy = (.5 - BIRD_F * y / zc * .5) * Hc;
    if (sy > horizonY - 12 || sx < -40 || sx > W + 40) continue;
    const z2 = CAM_D - (pos[p + 2] + vel[p + 2] * .1);
    const sx2 = (BIRD_F / aspect * (x + vel[p] * .1) / z2 * .5 + .5) * W, sy2 = (.5 - BIRD_F * (y + vel[p + 1] * .1) / z2 * .5) * Hc;
    const span = BIRD_SPAN * boids.size[i] * BIRD_F / zc * Hc * .5;
    { const hl = Math.hypot(sx2 - sx, sy2 - sy) || 1; BPX[i] = sx; BPY[i] = sy; BPS[i] = span; BHX[i] = (sx2 - sx) / hl; BHY[i] = (sy2 - sy) / hl; BON[i] = 1; }
    const depth = clamp((zc - CAM_D + 4.2) / 8.4, 0, 1);
    if (bGlide[i] > 0) bGlide[i] -= dt; else if (Math.random() < dt * .1) bGlide[i] = .7 + Math.random() * 1.4;
    bPhase[i] += dt * bRate[i] * 6.283 * (bGlide[i] > 0 ? .08 : 1);
    const f = Math.sin(bPhase[i]), u = span / 10;
    // occlusion: sample the nearer ridges across the bird's span; fully below them it is hidden, across them it is clipped
    const half = span * .6 + 2;
    let below = 0, crossing = false; const rx = [], ry = [];
    for (let k = 0; k <= 8; k++){
      const X = sx - half + 2 * half * k / 8, top = ridgeTop(X, zc);
      rx.push(X); ry.push(top);
      if (sy - span * .35 > top) below++; else if (sy + span * .25 > top) crossing = true;
    }
    if (below === 9){ BON[i] = 0; continue; }
    c.save();
    if (crossing || below){
      c.beginPath(); c.moveTo(rx[0], -10); c.lineTo(rx[8], -10);
      for (let k = 8; k >= 0; k--) c.lineTo(rx[k], Math.min(Hc, ry[k]));
      c.closePath(); c.clip();
    }
    c.translate(sx, sy); c.rotate(clamp((sx2 - sx) * .03, -.35, .35)); c.scale(u, u);
    c.fillStyle = `rgba(27,28,38,${(.86 - .38 * depth).toFixed(3)})`;
    c.beginPath();
    for (const sd of [-1, 1]){
      // a crescent per wing: leading edge high, trailing edge low, meeting at a thin tip that rises and falls
      c.moveTo(0, .3);
      c.quadraticCurveTo(sd * 2.2, -1.5 - 1.0 * f, sd * 5, -1.1 - 1.7 * f);
      c.quadraticCurveTo(sd * 2.5, -.2 - .55 * f, 0, 1.05);
    }
    c.fill();
    c.beginPath(); c.ellipse(0, .6, .42, 1.05, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
}

/* ---------- painting layers, lanterns ---------- */
let imgTex = null, imgRes = [1, 1], profTex = null, PROF = null, lanTex = null, LAN = null;
let PAPER = KV_PAPER.slice(), WATER = [0.80, 0.81, 0.84], TINT = [0.9, 0.9, 0.94];
let atlasTex = null, ATL = null, parCur = 0, parTgt = 0;


function loadImage(src, done){
  const img = new Image(); img.crossOrigin = 'anonymous'; img.decoding = 'async';
  img.onload = () => { try { done(img); } catch (e) { console.warn('KV asset could not be prepared:', e); } };
  img.onerror = () => { kv.dataset.painting = kv.dataset.painting || 'fallback'; kvReady('all'); };
  img.src = src;
}
// Read the painting once: the silhouette of its ranges (for the hidden mass), its paper tone and its washes.
function analysePainting(img){
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const w = 512, h = Math.max(8, Math.round(512 * ih / iw));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, n = w * h, lum = new Float32Array(n);
  for (let i = 0; i < n; i++) lum[i] = (d[i*4] * .2126 + d[i*4+1] * .7152 + d[i*4+2] * .0722) / 255;
  const paperL = Float32Array.from(lum).sort()[Math.floor(n * .97)];
  const dark = i => (paperL - lum[i]) / paperL;
  const sr = Math.round(KV_SHORE * h), prof = new Float32Array(w), rowRef = new Float32Array(sr);
  // a ridge is ink darker than the brightest mist on its own row, so the sky's grey wash never counts as mountain
  for (let y = 0; y < sr; y++){ const row = lum.slice(y * w, y * w + w).sort(); rowRef[y] = Math.max(.05, row[Math.floor(w * .95)]); }
  const rel = (y, col) => (rowRef[y] - lum[y * w + col]) / rowRef[y];
  for (let col = 0; col < w; col++){
    let top = sr;
    // skip the cloud wash along the top edge; a ridge must open onto a solid run of ink below it
    for (let y = Math.round(h * .12); y < sr - 3; y++){
      if (rel(y, col) > .07 && rel(y + 1, col) > .07 && rel(y + 2, col) > .07){
        let n = 0; const L = Math.max(4, Math.round(h * .08));
        for (let k = 0; k < L && y + k < sr; k++) if (rel(y + k, col) > .05) n++;
        if (n > L * .7){ top = y; break; }
      }
    }
    prof[col] = (sr - top) / sr;
  }
  { const src = prof.slice(); for (let i = 0; i < w; i++){ let m = 0; for (let j = Math.max(0, i - 12); j <= Math.min(w - 1, i + 12); j++) m = Math.max(m, src[j]); prof[i] = m; } }
  for (let pass = 0; pass < 3; pass++){
    const src = prof.slice();
    for (let i = 0; i < w; i++){ let s = 0, k = 0; for (let j = Math.max(0, i - 6); j <= Math.min(w - 1, i + 6); j++){ s += src[j]; k++; } prof[i] = s / k; }
  }
  PROF = prof;
  profTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, profTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, 1, 0, gl.RED, gl.UNSIGNED_BYTE, Uint8Array.from(prof, v => Math.round(clamp(v, 0, 1) * 255)));
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); clampTex(gl.LINEAR);
  const p = [0, 0, 0], q = [0, 0, 0]; let pn = 0, qn = 0;
  for (let y = Math.round(h * (KV_SHORE - .05)); y < Math.min(h, Math.round(h * KV_SHORE)); y++) for (let col = 0; col < w; col += 2){ const i = (y * w + col) * 4; p[0] += d[i]; p[1] += d[i+1]; p[2] += d[i+2]; pn++; }
  for (let i = 0; i < w * sr; i += 3){ const k = dark(i); if (k > .12 && k < .5){ q[0] += d[i*4]; q[1] += d[i*4+1]; q[2] += d[i*4+2]; qn++; } }
  PAPER = p.map(v => v / pn / 255);
  const wash = qn ? q.map(v => v / qn / 255) : PAPER.map(v => v * .8);
  WATER = PAPER.map((v, k) => v * .45 + wash[k] * .55);
  TINT = PAPER.map((v, k) => clamp(1 - (v - wash[k]) * .9, .8, 1));
}
// Pack the layers into one atlas (premultiplied, mipmapped) so the shader can composite them with per-layer offsets.
function buildAtlas(imgs){
  const maxT = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE));
  const devW = Math.max(window.screen ? screen.width : 1440, innerWidth) * Math.min(window.devicePixelRatio || 1, 2);
  let S = clamp(devW / 2600, .5, 1), place, AH;
  const pad = 10;
  for (let tries = 0; tries < 8; tries++){
    place = []; let x = pad, y = pad, rowH = 0;
    const order = KV_LAYERS.map((L, i) => i).sort((a, b) => KV_LAYERS[b].h - KV_LAYERS[a].h);
    for (const i of order){
      const w = Math.ceil(KV_LAYERS[i].w * S), h = Math.ceil(KV_LAYERS[i].h * S);
      if (x + w + pad > maxT){ x = pad; y += rowH + pad; rowH = 0; }
      place[i] = {x, y, w, h}; x += w + pad; rowH = Math.max(rowH, h);
    }
    AH = y + rowH + pad;
    if (AH <= maxT) break;
    S *= .86;
  }
  const c = document.createElement('canvas'); c.width = maxT; c.height = AH;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  KV_LAYERS.forEach((L, i) => x.drawImage(imgs[i], place[i].x, place[i].y, place[i].w, place[i].h));
  atlasTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, atlasTex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D); clampTex(gl.LINEAR_MIPMAP_LINEAR);
  const n = KV_LAYERS.length, lr = new Float32Array(40), la = new Float32Array(40), lx = new Float32Array(40);
  KV_LAYERS.forEach((L, i) => {
    const p = place[i];
    lr.set([L.x / KV_PAINT[0], L.y / KV_PAINT[1], L.w / KV_PAINT[0], L.h / KV_PAINT[1]], i * 4);
    la.set([(p.x + .5) / maxT, (p.y + .5) / AH, (p.w - 1) / maxT, (p.h - 1) / AH], i * 4);
    lx.set([0, L.x <= 1 ? 1 : 0, L.x + L.w >= KV_PAINT[0] - 1 ? 1 : 0, L.id === 'leifeng-pagoda' ? 0 : 1], i * 4);
  });
  ATL = {S, n, lr, la, lx};
}
// The same layers at rest, flattened on paper: what the hidden-mass analysis and the fallback paths read.
function flatten(imgs){
  const c = document.createElement('canvas'); c.width = KV_PAINT[0] / 2; c.height = KV_PAINT[1] / 2;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  x.fillStyle = `rgb(${KV_PAPER.map(v => Math.round(v * 255)).join(',')})`; x.fillRect(0, 0, c.width, c.height);
  KV_LAYERS.forEach((L, i) => x.drawImage(imgs[i], L.x / 2, L.y / 2, L.w / 2, L.h / 2));
  return c;
}
// The stone pagoda is already ink on transparent ground; find its box and its waterline (the bottom rows).
function prepareLantern(img){
  const Wd = img.naturalWidth, H = img.naturalHeight, c = document.createElement('canvas'); c.width = Wd; c.height = H;
  const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, Wd, H).data;
  let x0 = Wd, x1 = 0, y0 = H;
  for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < Wd; xx++) if (d[(yy * Wd + xx) * 4 + 3] > 40){ if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; }
  const yW = H - 4;
  lanTex = texFrom(c);
  LAN = {box:[x0 / Wd, y0 / H, (x1 + 1) / Wd, yW / H], aspect:(x1 + 1 - x0) / Math.max(1, yW - y0), lod:Math.log2(Math.max(1, yW - y0))};
}
// Where each layer's silhouette starts, column by column (painting px), and how far it stands in the flock's space
// (camera distance; the flock spans ~14.6-23). Far ranges sit behind every bird; the front band (Leifeng hill, the
// pagoda, the right-hand ridge, the near ranges) can hide the farther birds.
const RIDGE_STEP = 3;
const LAYER_DEPTH = {'m01-left-far':99, 'm02-right-far':99, 'm03-left-mid-far':22.4, 'm04-center-far':22.4, 'm05-right-mid':20.6,
  'm06-leifeng-hill':19.3, 'leifeng-pagoda':19.3, 'm07-right-big':19.3, 'm08-left-near':18.2, 'm09-right-near':18.2};
let RIDGES = null;
function buildRidges(imgs){
  RIDGES = KV_LAYERS.map((L, i) => {
    const depth = LAYER_DEPTH[L.id] ?? 99;
    const cw = Math.max(1, Math.round(L.w / RIDGE_STEP)), ch = Math.max(1, Math.round(L.h / 2));
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(imgs[i], 0, 0, cw, ch);
    const d = x.getImageData(0, 0, cw, ch).data;
    let amax = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > amax) amax = d[k];
    // the silhouette starts where the ink does: the first rows that stay visibly inked (not the darker interior)
    const thr = clamp(amax * .14, 10, 26), ys = new Float32Array(cw).fill(Infinity);
    for (let col = 0; col < cw; col++) for (let row = 0; row < ch - 3; row++){
      const k = (row * cw + col) * 4 + 3;
      if (d[k] > thr && d[k + cw * 4] > thr && d[k + cw * 8] > thr){ ys[col] = L.y + row * L.h / ch; break; }
    }
    return {i, depth, x0:L.x, sx:L.w / cw, ys};
  });
}
// top of everything that stands nearer than distance zc, at KV x (css px); +Infinity where nothing does
function ridgeTop(X, zc){
  if (!RIDGES || !ATL) return Infinity;
  const sc = Math.max(W / KV_PAINT[0], (1 - HORIZON) * Hc / (KV_SHORE * KV_PAINT[1]));
  const offX = (W - KV_PAINT[0] * sc) / 2, offY = (1 - HORIZON) * Hc - KV_SHORE * KV_PAINT[1] * sc;
  const px = (X - offX) / sc;
  let top = Infinity;
  for (const r of RIDGES){
    if (!r || r.depth >= zc) continue;
    const col = Math.floor((px - ATL.lx[r.i * 4] * KV_PAINT[0] - r.x0) / r.sx);
    if (col < 0 || col >= r.ys.length) continue;
    const y = r.ys[col]; if (y < top) top = y;
  }
  return top === Infinity ? Infinity : offY + top * sc;
}
// ---------- mountains & pagoda under the cursor ----------
const HILL_NAME = {'m01-left-far':'天竺山', 'm02-right-far':'北高峰', 'm03-left-mid-far':'南高峰', 'm04-center-far':'玉皇山',
  'm05-right-mid':'宝石山', 'm06-leifeng-hill':'夕照山', 'm07-right-big':'南屏山', 'm08-left-near':'凤凰山', 'm09-right-near':'吴山'};
const ICE = {idx:-1, lock:0, sweep:0, base:0, hover:-1, pagoda:0};
const ICE_UNDER = {'m08-left-near':1, 'm09-right-near':1};   // the near ranges stand in the lake
let iceTex = null;
const ICE_BYTES = new Uint8Array(512);
function paintToScreen(){
  const sc = Math.max(W / KV_PAINT[0], (1 - HORIZON) * Hc / (KV_SHORE * KV_PAINT[1]));
  return {sc, offX:(W - KV_PAINT[0] * sc) / 2, offY:(1 - HORIZON) * Hc - KV_SHORE * KV_PAINT[1] * sc};
}
// screen-space ridge of layer i at KV x (css px), or Infinity
function layerTop(i, X, P){
  const r = RIDGES && RIDGES[i]; if (!r) return Infinity;
  const px = (X - P.offX) / P.sc - ATL.lx[i * 4] * KV_PAINT[0];
  const col = Math.floor((px - r.x0) / r.sx);
  if (col < 0 || col >= r.ys.length) return Infinity;
  return r.ys[col] === Infinity ? Infinity : P.offY + r.ys[col] * P.sc;
}
function hoverLayer(){
  if (!RIDGES || !ATL || !ptr.inside || ptr.water) return -1;
  const P = paintToScreen();
  for (let i = KV_LAYERS.length - 1; i >= 0; i--){
    const L = KV_LAYERS[i], top = layerTop(i, ptr.cssX, P);
    if (top === Infinity || ptr.cssY < top) continue;
    if (ptr.cssY > P.offY + (L.y + L.h) * P.sc) continue;
    if (L.id === 'leifeng-pagoda' && ptr.cssY > P.offY + (L.y + L.h * .92) * P.sc) continue;
    return i;
  }
  return -1;
}
function updateIce(dt){
  const h = hoverLayer();
  ICE.hover = h;
  const isPag = h >= 0 && KV_LAYERS[h].id === 'leifeng-pagoda';
  ICE.pagoda = isPag ? Math.min(1, ICE.pagoda + dt * 5) : ICE.pagoda * Math.exp(-dt / 2.2);
  const target = isPag ? -1 : h;
  if (target >= 0){
    if (target !== ICE.idx){ ICE.idx = target; ICE.lock *= .3; ICE.sweep = 0; }
    ICE.lock += (1 - ICE.lock) * (1 - Math.exp(-dt * 4));
  } else ICE.lock *= Math.exp(-dt / 2.4);
  ICE.base = 0;
  if (ICE.lock < .01){ ICE.lock = 0; return; }
  ICE.sweep = (ICE.sweep + dt / 3.4) % 1.25;
  if (ICE.idx < 0 || !ICE_UNDER[KV_LAYERS[ICE.idx].id]) return;
  // where the range meets the water, how its outer flanks run, and a floor near the bottom of the frame
  const P = paintToScreen(), wl = (1 - HORIZON) * Hc, n = 512, colW = W / n;
  const tops = new Float32Array(n);
  let xl = -1, xr = -1;
  for (let k = 0; k < n; k++){ tops[k] = layerTop(ICE.idx, (k + .5) * colW, P); if (tops[k] < wl - 1){ if (xl < 0) xl = k; xr = k; } }
  if (xl < 0) return;
  const kvBottom = kv.clientHeight - canvas.offsetTop, base = Math.max(40, (kvBottom - wl) * .8);
  const m = 12;
  const slopeR = xr - m >= 0 ? (tops[xr] - tops[xr - m]) / (m * colW) : 1, slopeL = xl + m < n ? (tops[xl] - tops[xl + m]) / (m * colW) : 1;
  const kR = clamp(1 / Math.max(slopeR, .05), .7, 3), kL = clamp(1 / Math.max(slopeL, .05), .7, 3);
  for (let k = 0; k < n; k++){
    let T = 0;
    if (k > xr) T = (k - xr) * colW / kR; else if (k < xl) T = (xl - k) * colW / kL;
    ICE_BYTES[k] = T >= base ? 255 : Math.round(Math.min(.99, T / base) * 255);
  }
  ICE.base = base / Hc;
  if (!iceTex){ iceTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, iceTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, n, 1, 0, gl.RED, gl.UNSIGNED_BYTE, ICE_BYTES); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); clampTex(gl.LINEAR); }
  else { gl.bindTexture(gl.TEXTURE_2D, iceTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, n, 1, gl.RED, gl.UNSIGNED_BYTE, ICE_BYTES); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); }
}
function updateParallax(){
  if (!ATL) return;
  const scCss = Math.max(W / KV_PAINT[0], (1 - HORIZON) * Hc / (KV_SHORE * KV_PAINT[1]));
  const travel = clamp(W * PAR_TRAVEL, 60, 260) / (KV_PAINT[0] * scCss);
  KV_LAYERS.forEach((L, i) => { ATL.lx[i * 4] = -parCur * L.par * travel; });
}
Promise.all(KV_LAYERS.map(L => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = L.src; })))
  .then(imgs => {
    buildAtlas(imgs);
    buildRidges(imgs);
    const flat = flatten(imgs);
    imgTex = texFrom(flat); imgRes = KV_PAINT.slice(); analysePainting(flat);
    PAPER = KV_PAPER.slice();
    kv.dataset.painting = 'loaded'; kick(true); kvReady('layers');
  })
  .catch(e => { console.warn('KV layers could not be prepared:', e); kv.dataset.painting = 'fallback'; kvReady('all'); });
loadImage(KV_LANTERN, img => { prepareLantern(img); kick(true); kvReady('lantern'); });

/* ---------- state ---------- */
let W = 1, Hc = 1, EXT = 0, aspect = 1, rect = kv.getBoundingClientRect(), hudScale = 1, rs = 1, proj = null;
let boids = null, bhx = 10, bhy = HALF_VIEW * .42, bhz = 4.2;
let birdActive = false, lastBirdMove = 0, lastClient = null, pvx = 0, pvy = 0;
const birdTarget = {x:0, y:0}, birdSmooth = {x:0, y:0};
const ptr = {inside:false, water:false, cssX:0, cssY:0, u:.5, v:.2, lastWater:null};
let hover = 0, hoverTarget = 0;
const drops = [], trail = [], fronts = [];
let simSteps = 0, lastFront = 0, frontId = 0;
let time = 0, last = 0, raf = 0, active = true, ping = null, scan = [0, 0, 0, 0];
window.__kv = { setActive(v){ if (v === active) return; active = v; if (v) kick(); } };

function screenToWater(mx, my){ const d = Math.max(HORIZON - my, .004), sx = (mx - .5) * aspect; return {x: sx * CAM_H / d + parCur * LAKE_PAR, z: FOCAL * CAM_H / d}; }
function perspective(fovy, asp, near, far){
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return new Float32Array([f/asp,0,0,0, 0,f,0,0, 0,0,(far+near)*nf,-1, 0,0,2*far*near*nf,0]);
}
// mirror of the shader's massDepth, in CSS pixels
function massDepthCss(xc){
  if (PROF && imgRes[0] > 1){
    const skyH = (1 - HORIZON) * Hc, sc = Math.max(W / imgRes[0], skyH / (KV_SHORE * imgRes[1]));
    const u = clamp((xc - (W - imgRes[0] * sc) / 2) / (imgRes[0] * sc), 0, 1) * (PROF.length - 1);
    const i = Math.floor(u), f = u - i, Pv = PROF[i] * (1 - f) + PROF[Math.min(PROF.length - 1, i + 1)] * f;
    return Math.min(Pv * KV_SHORE * imgRes[1] * sc / Hc * 1.15 + .02, HORIZON - .015);
  }
  const X = (xc / W - .5) * aspect;
  return Math.min((.10 + .10 * Math.exp(-(((X + .5) / .35) ** 2)) + .12 * Math.exp(-(((X - .6) / .4) ** 2)) + .05 * Math.sin(X * 3.1)) * 1.2, HORIZON - .015);
}
function resize(){
  // the canvases are larger than the KV box (see .kv canvas), so the scene is sized to them
  W = Math.max(1, canvas.clientWidth); Hc = Math.max(1, hud.clientHeight); EXT = Math.max(0, canvas.clientHeight - Hc); aspect = W / Hc;
  HORIZON = clamp(1 - (WATERLINE * kv.clientHeight - canvas.offsetTop) / Hc, .3, .6);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  rs = dpr; if (W * (Hc + EXT) * rs * rs > MAX_PX) rs = Math.sqrt(MAX_PX / (W * (Hc + EXT)));
  canvas.width = Math.round(W * rs); canvas.height = Math.round((Hc + EXT) * rs);
  hudScale = dpr; hud.width = Math.round(W * dpr); hud.height = Math.round(Hc * dpr);
  dispose(skyRT); skyRT = target(Math.ceil(canvas.width / 2), Math.ceil(Math.round(Hc * rs) / 2), gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE);
  proj = perspective(40 * Math.PI / 180, aspect, .1, 70);
  bhx = HALF_VIEW * aspect * .92;
  if (!boids) boids = createBoids(BIRDS, {x:bhx, y:bhy, z:bhz, cameraDistance:CAM_D});
  else boids.resize({x:bhx, y:bhy, z:bhz, cameraDistance:CAM_D});
  kick(true);
}

/* ---------- input ---------- */
function onMove(clientX, clientY, now){
  rect = canvas.getBoundingClientRect();
  const mx = (clientX - rect.left) / rect.width, my = 1 - (clientY - rect.top) / Hc;
  ptr.inside = true; ptr.cssX = mx * W; ptr.cssY = (1 - my) * Hc;
  parTgt = clamp(mx * 2 - 1, -1, 1);
  if (my > HORIZON + .004){
    ptr.water = false; ptr.lastWater = null; hoverTarget = 0;
    birdTarget.x = clamp((mx * 2 - 1) * HALF_VIEW * aspect, -bhx * .96, bhx * .96);
    birdTarget.y = clamp((my * 2 - 1) * HALF_VIEW - BIRD_SHIFT, -bhy * .96, bhy * .96);
    if (lastClient){
      const dx = clientX - lastClient.x, dy = clientY - lastClient.y;
      if (Math.hypot(dx, dy) >= 2){
        pvx = dx / rect.width * 2 * HALF_VIEW * aspect; pvy = -dy / Hc * 2 * HALF_VIEW;
        if (!birdActive){ birdSmooth.x = birdTarget.x; birdSmooth.y = birdTarget.y; }
        birdActive = true; lastBirdMove = now; lastClient = {x:clientX, y:clientY};
      }
    } else lastClient = {x:clientX, y:clientY};
  } else {
    birdActive = false; lastClient = null;
    ptr.water = true; hoverTarget = 1; ptr.u = mx; ptr.v = my;
    const w = screenToWater(mx, my), lw = ptr.lastWater;
    if (lw && now - lw.t < 140){
      const len = Math.hypot(w.x - lw.x, w.z - lw.z);
      if (len > .004) drops.push({ax:lw.x, az:lw.z, bx:w.x, bz:w.z, s:clamp(len * .3, .004, .03), rv:clamp(len * 4, .2, .8)});
    }
    if (lw && simOn && now - lastFront > 380 && Math.hypot(w.x - lw.x, w.z - lw.z) > .002){
      lastFront = now;
      fronts.push({x:w.x, z:w.z, s0:simSteps, t0:now, ang:Math.atan2(w.z - lw.z, w.x - lw.x), id:++frontId});
      if (fronts.length > 3) fronts.shift();
    }
    ptr.lastWater = {x:w.x, z:w.z, t:now};
    if (!trail.length || now - trail[trail.length - 1].t > 35){ trail.push({u:mx, v:my, t:now}); if (trail.length > 90) trail.shift(); }
  }
}
function onLeave(){ ptr.inside = false; ptr.water = false; ptr.lastWater = null; hoverTarget = 0; birdActive = false; lastClient = null; parTgt = 0; }
function autoStep(now){
  rect = canvas.getBoundingClientRect();
  const t = (now / 1000) % 12; let x, y;
  if (t < 5){ const a = t / 5 * Math.PI * 2; x = .5 + .3 * Math.sin(a); y = .74 + .1 * Math.sin(a * 2); }
  else { const u = (t - 5) / 7; x = .1 + .8 * u; y = .2 + .13 * Math.sin(u * Math.PI * 2.3); }
  onMove(rect.left + x * rect.width, rect.top + (1 - y) * Hc, now);
}

/* ---------- passes ---------- */
function fullscreen(){ gl.bindVertexArray(emptyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); }
function runSim(){
  gl.disable(gl.BLEND); gl.viewport(0, 0, SIM_N, SIM_N);
  let n = 0;
  while (drops.length && n < 9){
    const d = drops.shift(), pr = P.drop; n++;
    gl.useProgram(pr.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sim[simCur].tex); seti(pr, 'uState', 0);
    set2(pr, 'uA', (d.ax - SIM_X0) / SIM_SIZE, (d.az - SIM_Z0) / SIM_SIZE);
    set2(pr, 'uB', (d.bx - SIM_X0) / SIM_SIZE, (d.bz - SIM_Z0) / SIM_SIZE);
    set1(pr, 'uR', .07 / SIM_SIZE); set1(pr, 'uS', d.s); set1(pr, 'uReveal', d.rv); set1(pr, 'uN', SIM_N);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sim[1 - simCur].fb); fullscreen(); simCur = 1 - simCur;
  }
  drops.length = 0;
  simSteps += 2;
  for (let i = 0; i < 2; i++){
    const pr = P.step; gl.useProgram(pr.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sim[simCur].tex); seti(pr, 'uState', 0); set1(pr, 'uN', SIM_N);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sim[1 - simCur].fb); fullscreen(); simCur = 1 - simCur;
  }
}
function bindPaint(pr, unit){
  set1(pr, 'uHasImg', imgTex ? 1 : 0); set2(pr, 'uImgRes', imgRes[0], imgRes[1]); set1(pr, 'uShore', KV_SHORE);
  set3(pr, 'uPaper', PAPER[0], PAPER[1], PAPER[2]);
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, imgTex || white); seti(pr, 'uImg', unit);
  set1(pr, 'uHasAtlas', atlasTex ? 1 : 0);
  if (ATL){
    set1(pr, 'uAtlasS', ATL.S); const ln = U(pr, 'uLN'); if (ln) gl.uniform1i(ln, ATL.n);
    for (const [k, v] of [['uLR[0]', ATL.lr], ['uLA[0]', ATL.la], ['uLX[0]', ATL.lx]]){ const l = U(pr, k); if (l) gl.uniform4fv(l, v); }
  }
  gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, atlasTex || white); seti(pr, 'uAtlas', 5);
}
function drawSky(){
  const pr = P.sky;
  gl.bindFramebuffer(gl.FRAMEBUFFER, skyRT.fb); gl.viewport(0, 0, skyRT.w, skyRT.h); gl.disable(gl.BLEND);
  gl.useProgram(pr.p);
  set2(pr, 'uRes', skyRT.w, skyRT.h); set2(pr, 'uSun', SUN_UV[0], SUN_UV[1]);
  set1(pr, 'uTime', time); set1(pr, 'uHorizon', HORIZON); set1(pr, 'uAspect', aspect);
  bindPaint(pr, 2);
  fullscreen();
  gl.activeTexture(gl.TEXTURE0);
}
function drawFinal(){
  const pr = P.final;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND);
  gl.useProgram(pr.p);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, skyRT.tex); seti(pr, 'uSky', 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, simOn ? sim[simCur].tex : white); seti(pr, 'uSim', 1);
  bindPaint(pr, 2);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, lanTex || white); seti(pr, 'uLan', 3);
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, profTex || white); seti(pr, 'uProf', 4);
  set2(pr, 'uRes', canvas.width, canvas.height - Math.round(EXT * rs)); set1(pr, 'uExt', Math.round(EXT * rs)); set1(pr, 'uTime', time); set1(pr, 'uDpr', rs); set1(pr, 'uInkBloom', inkBloomVal);
  set1(pr, 'uHorizon', HORIZON); set1(pr, 'uAspect', aspect); set1(pr, 'uFocal', FOCAL); set1(pr, 'uCamH', CAM_H);
  set2(pr, 'uSimMin', SIM_X0, SIM_Z0); set1(pr, 'uSimSize', SIM_SIZE); set1(pr, 'uSimN', SIM_N); set1(pr, 'uSimOn', simOn ? 1 : 0);
  set2(pr, 'uMouse', ptr.u, ptr.v); set1(pr, 'uHover', hover);
  set4(pr, 'uScan', scan[0], scan[1], scan[2], scan[3]);
  if (ping) set4(pr, 'uPing', ping.x, ping.y, ping.r, ping.s); else set4(pr, 'uPing', 0, 0, 0, 0);
  set3(pr, 'uWater', WATER[0], WATER[1], WATER[2]); set1(pr, 'uCamX', parCur * LAKE_PAR);
  set4(pr, 'uIce', ICE.lock, ICE.sweep, ICE.base, 0);
  gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, iceTex || white); seti(pr, 'uIceTex', 6);
  set1(pr, 'uHasProf', PROF ? 1 : 0); set1(pr, 'uHasLan', LAN ? 1 : 0);
  if (LAN){ set4(pr, 'uLanBox', LAN.box[0], LAN.box[1], LAN.box[2], LAN.box[3]); set1(pr, 'uLanAspect', LAN.aspect); set1(pr, 'uLanLod', LAN.lod); }
  LANTERNS.forEach((l, i) => set3(pr, 'uLan' + i, l[0], l[1], l[2]));
  fullscreen();
  gl.activeTexture(gl.TEXTURE0);
}

/* ---------- machine vision on the hidden mass ---------- */
function updateScan(t){
  scan = [.5 + .32 * Math.sin(t * .11), HORIZON - (.12 + .07 * Math.sin(t * .17 + 1)), .5 + .34 * Math.cos(t * .083 + 2), HORIZON - (.22 + .08 * Math.cos(t * .13))];
  ping = null;
  if (reduced) return;
  const T = t + 6.4, k = Math.floor(T / 7.5), u = (T % 7.5) / 4.8;
  if (u > 1) return;
  const xs = [.32, .7, .52, .86][k % 4];
  ping = {x:xs, y:HORIZON - massDepthCss(xs * W) * .4, r:u * .55, s:Math.pow(1 - u, 1.4) * .9};
}
function revealUV(u, v, now){
  let r = 0;
  if (hover > .01){ const ax = (u - ptr.u) * aspect / .24, ay = (v - ptr.v) / .14; r += hover * Math.exp(-(ax * ax + ay * ay)); }
  const b1x = (u - scan[0]) * aspect / .20, b1y = (v - scan[1]) / .10, b2x = (u - scan[2]) * aspect / .16, b2y = (v - scan[3]) / .085;
  r += (Math.exp(-(b1x * b1x + b1y * b1y)) + Math.exp(-(b2x * b2x + b2y * b2y))) * .55;
  if (ping){ const rd = Math.hypot((u - ping.x) * aspect, v - ping.y) - ping.r; r += ping.s * Math.exp(-rd * rd / .0012) * .8; }
  for (const p of trail){ const age = (now - p.t) / 1000, dx = (u - p.u) * aspect, dy = v - p.v; r = Math.max(r, Math.exp(-(dx * dx + dy * dy) / .012) * Math.pow(.74, age) * .9); }
  return r;
}
const ANCH = Array.from({length:28}, (_, i) => ({i, fx:.05 + .9 * hash(i * 3.7 + 1), q:.14 + .72 * hash(i * 9.1 + 2),
  phase:hash(i + 2) * 6.28, period:3.8 + hash(i + 80) * 4, bw:22 + hash(i + 34) * 56, bh:16 + hash(i + 45) * 40}));
function anchorPos(a, t){
  // acquire, hold, release: each feature re-locks a little off its last position, like a live tracker
  const cyc = (t + a.phase) / a.period, ep = Math.floor(cyc), p = cyc - ep, tr = smooth(0, 1, p / .16);
  const off = (k, e) => (hash(k * 67 + e * 19) - .5) * 26;
  const x = a.fx * W + mixf(off(a.i, ep - 1), off(a.i, ep), tr);
  const y = (1 - HORIZON) * Hc + a.q * massDepthCss(x) * Hc + mixf(off(a.i + 70, ep - 1), off(a.i + 70, ep), tr) * .5;
  return {x, y, env:smooth(0, 1, p / .12) * (1 - smooth(0, 1, (p - .79) / .21))};
}
function box(c, x, y, w, h, a, col, full){
  c.strokeStyle = `rgba(${col},${a.toFixed(3)})`; c.lineWidth = .8;
  if (full){ c.strokeRect(x - w / 2, y - h / 2, w, h); return; }
  const l = Math.min(9, w * .24, h * .3); c.beginPath();
  for (const sx of [-1, 1]) for (const sy of [-1, 1]){ const px = x + sx * w / 2, py = y + sy * h / 2; c.moveTo(px - sx * l, py); c.lineTo(px, py); c.lineTo(px, py - sy * l); }
  c.stroke();
}
/* Machine vision, kept quiet: whatever the cursor brushes past (a bird, a stone pagoda, the water) is picked up,
   tracked for a few seconds with corner brackets, a reading and a hairline, then let go. Ink-navy hairlines, small
   mono readouts, one seal-red mark per target. */
const VIS_INK = '30,34,82', VIS_TXT = '22,24,44', VIS_SEAL = '181,64,47';
const VIS_FONT = MONO.replace('monospace', '-apple-system, "PingFang SC", "Noto Sans CJK SC", sans-serif');
const bLock = new Float32Array(BIRDS), lLock = new Float32Array(3);
const LAN_NO = (() => { const o = []; LANTERNS.map((l, i) => i).sort((a, b) => LANTERNS[a][0] - LANTERNS[b][0]).forEach((li, k) => { o[li] = k + 1; }); return o; })();
let hudClock = 0;
function lanternScreen(i){
  if (!LAN) return null;
  const l = LANTERNS[i], z = l[1], x = l[0] - parCur * LAKE_PAR;
  const h = l[2] * FOCAL / z * Hc;
  return {cx:(x * FOCAL / z / aspect + .5) * W, base:(1 - (HORIZON - CAM_H * FOCAL / z)) * Hc, h, w:h * LAN.aspect, z};
}
function visBounds(){ const x0 = -canvas.offsetLeft; return [x0 + 12, x0 + kv.clientWidth - 12]; }
// a two-line readout; flips to the left of its anchor near the right edge
function readout(c, x, y, lines, a){
  c.font = `10px ${VIS_FONT}`; const w0 = c.measureText(lines[0]).width;
  c.font = `9px ${VIS_FONT}`; const w1 = lines[1] ? c.measureText(lines[1]).width : 0;
  const w = Math.max(w0, w1), [, xr] = visBounds();
  if (x + w > xr) x -= w + 30;
  c.textBaseline = 'alphabetic';
  c.font = `10px ${VIS_FONT}`; c.fillStyle = `rgba(${VIS_TXT},${(a * .92).toFixed(3)})`; c.fillText(lines[0], x, y);
  if (lines[1]){ c.font = `9px ${VIS_FONT}`; c.fillStyle = `rgba(${VIS_INK},${(a * .7).toFixed(3)})`; c.fillText(lines[1], x, y + 12); }
  return {x, y:y - 10, w, h:lines[1] ? 26 : 13};
}
const freeOf = (used, r) => !used.some(u => r.x < u.x + u.w + 6 && r.x + r.w + 6 > u.x && r.y < u.y + u.h + 4 && r.y + r.h + 4 > u.y);
function cross(c, x, y, r, a, col){
  c.strokeStyle = `rgba(${col},${a.toFixed(3)})`; c.beginPath();
  c.moveTo(x - r, y); c.lineTo(x - r * .35, y); c.moveTo(x + r * .35, y); c.lineTo(x + r, y);
  c.moveTo(x, y - r); c.lineTo(x, y - r * .35); c.moveTo(x, y + r * .35); c.lineTo(x, y + r); c.stroke();
}
function drawVision(c, now, dt){
  const settle = (v, target, up, tau) => target > v ? v + (target - v) * (1 - Math.exp(-dt * up)) : v * Math.exp(-dt / tau);
  c.lineWidth = .8;
  // birds near the cursor in the sky: bracketed, heading tick, a dotted constellation between them, ids on the closest
  const sky = ptr.inside && !ptr.water, tracked = [];
  for (let i = 0; i < BIRDS; i++){
    const d = BON[i] ? Math.hypot(BPX[i] - ptr.cssX, BPY[i] - ptr.cssY) : 1e9;
    bLock[i] = settle(bLock[i], sky && d < 180 ? 1 - d / 360 : 0, 7, 1.8);
    if (BON[i] && bLock[i] > .04) tracked.push(i);
  }
  tracked.sort((a, b) => bLock[b] - bLock[a]); tracked.length = Math.min(tracked.length, 7);
  c.setLineDash([2, 4]);
  for (const i of tracked){
    let best = -1, bd = 1e9;
    for (const j of tracked){ if (j === i) continue; const d = Math.hypot(BPX[i] - BPX[j], BPY[i] - BPY[j]); if (d < bd){ bd = d; best = j; } }
    if (best > i && bd < 280){ c.strokeStyle = `rgba(${VIS_INK},${(Math.min(bLock[i], bLock[best]) * .3).toFixed(3)})`; c.beginPath(); c.moveTo(BPX[i], BPY[i]); c.lineTo(BPX[best], BPY[best]); c.stroke(); }
  }
  c.setLineDash([]);
  const used = []; let labelled = 0;
  tracked.forEach(i => {
    const a = bLock[i], s = Math.max(16, BPS[i] * 1.6);
    box(c, BPX[i], BPY[i] + 1, s, s * .78, a * .7, VIS_INK, false);
    c.strokeStyle = `rgba(${VIS_SEAL},${(a * .7).toFixed(3)})`; c.beginPath(); c.moveTo(BPX[i] + BHX[i] * s * .5, BPY[i] + BHY[i] * s * .5); c.lineTo(BPX[i] + BHX[i] * (s * .5 + 12), BPY[i] + BHY[i] * (s * .5 + 12)); c.stroke();
    if (labelled < 3 && a > .3 && freeOf(used, {x:BPX[i] + s / 2 + 8, y:BPY[i] - 13, w:110, h:26})){
      const q = i * 3, v = boids.velocity, sp = Math.hypot(v[q], v[q + 1], v[q + 2]);
      const hd = (Math.atan2(BHX[i], -BHY[i]) * 180 / Math.PI + 360) % 360;
      used.push(readout(c, BPX[i] + s / 2 + 8, BPY[i] - 3, [`B-${String(i + 1).padStart(2, '0')}`, `${(sp * 3.2).toFixed(1)} m/s  ${hd.toFixed(0).padStart(3, '0')}°`], a)); labelled++;
    }
  });
  // stone pagodas: locked while the cursor is near, then held a few seconds
  for (let i = 0; i < 3; i++){
    const L = lanternScreen(i); if (!L) continue;
    const cy = L.base - L.h / 2, d = Math.hypot(L.cx - ptr.cssX, cy - ptr.cssY);
    lLock[i] = settle(lLock[i], ptr.inside && d < Math.max(120, L.h * 2.4) ? 1 : 0, 5, 2.8);
    const a = lLock[i]; if (a < .03) continue;
    const bw = L.w + 14, bh = L.h + 14;
    box(c, L.cx, cy, bw, bh, a * .8, VIS_INK, false);
    cross(c, L.cx, L.base, 6, a * .85, VIS_SEAL);
    const ry = clamp((L.base / Hc - (1 - HORIZON)) * 2.4, .1, .4), rx = Math.max(20, L.w * 1.35);
    c.strokeStyle = `rgba(${VIS_INK},${(a * .42).toFixed(3)})`; c.setLineDash([3, 5]); c.lineDashOffset = -time * 9;
    c.beginPath(); c.ellipse(L.cx, L.base, rx, rx * ry, 0, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
    const x0 = L.cx + bw / 2, y0 = cy - bh / 2, x1 = x0 + 12, y1 = y0 - 14;
    c.strokeStyle = `rgba(${VIS_INK},${(a * .55).toFixed(3)})`; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x1 + 30, y1); c.stroke();
    const n = LAN_NO[i];
    readout(c, x1 + 4, y1 - 16, [`${__kvT('三潭印月 · 石塔')} 0${n}`, `30.23${(84 + n).toString()}°N 120.14${50 + n * 3}°E  ${(L.z * 41).toFixed(0)} m`], a);
  }
  // the wake: the cursor's path on the water, sampled, each sample read as an expanding front; a live reading at the head
  if (trail.length > 1){
    for (let k = 1; k < trail.length; k++){
      const A = trail[k - 1], B = trail[k], age = (now - B.t) / 1500; if (age >= 1) continue;
      c.strokeStyle = `rgba(${VIS_INK},${((1 - age) * .13).toFixed(3)})`;
      c.beginPath(); c.moveTo(A.u * W, (1 - A.v) * Hc); c.lineTo(B.u * W, (1 - B.v) * Hc); c.stroke();
    }
    for (let k = 0; k < trail.length; k += 9){
      const p = trail[k], age = (now - p.t) / 1500; if (age >= 1) continue;
      c.fillStyle = `rgba(${VIS_INK},${((1 - age) * .22).toFixed(3)})`; c.fillRect(p.u * W - 1, (1 - p.v) * Hc - 1, 2, 2);
    }
    const head = trail[trail.length - 1], hage = (now - head.t) / 2600;
    if (hage < 1 && trail.length > 3){
      const prev = trail[trail.length - 4], w1 = screenToWater(head.u, head.v), w0 = screenToWater(prev.u, prev.v);
      const v = Math.hypot(w1.x - w0.x, w1.z - w0.z) / Math.max(.03, (head.t - prev.t) / 1000);
      const x = head.u * W, y = (1 - head.v) * Hc, a = 1 - hage;
      cross(c, x, y, 6, a * .5, VIS_SEAL);
      readout(c, x + 14, y - 10, ['WAKE', `${(v * .8).toFixed(2)} m/s  x ${w1.x.toFixed(2)}  z ${w1.z.toFixed(2)}`], a * .55);
    }
  }
}
// lake point -> KV canvas px (the inverse of screenToWater, parallax included); null if behind the waterline
function lakeToScreen(x, z){
  if (z < .2) return null;
  const d = CAM_H * FOCAL / z, X = ((x - parCur * LAKE_PAR) * FOCAL / z / aspect + .5) * W, Y = (1 - (HORIZON - d)) * Hc;
  return Y > (1 - HORIZON) * Hc + 3 ? [X, Y] : null;
}
// Fronts: two marks per struck point ride its ring outward, sideways to the stroke, each hugging the visible crest with
// a short arc; the newest carry a live reading (radius, height, age) that travels with them.
function drawFronts(c, now, used){
  const cell = SIM_SIZE / SIM_N;
  for (let k = fronts.length - 1; k >= 0; k--) if ((now - fronts[k].t0) / 1000 > 3.4) fronts.splice(k, 1);
  let labels = 0;
  for (let k = fronts.length - 1; k >= 0; k--){
    const f = fronts[k], age = (now - f.t0) / 1000, st = simSteps - f.s0;
    const r = (.71 * st + 3) * cell, a = Math.pow(clamp(1 - age / 3.4, 0, 1), 1.4) * clamp(age / .18, 0, 1);
    if (a < .02 || r < .04) continue;
    const amp = .0019 * 40 / Math.max(40, st) * 400;
    for (const side of [1, -1]){
      const th = f.ang + side * Math.PI / 2;
      // the crest near the mark: a short arc of the projected ring
      const span = clamp(.42 / r, .12, .5);
      c.strokeStyle = `rgba(${VIS_INK},${(a * .2).toFixed(3)})`; c.lineWidth = .8; c.beginPath();
      let started = false;
      for (let j = 0; j <= 10; j++){
        const t = th + span * (j / 10 - .5), p = lakeToScreen(f.x + r * Math.cos(t), f.z + r * Math.sin(t));
        if (!p){ started = false; continue; }
        if (!started){ c.moveTo(p[0], p[1]); started = true; } else c.lineTo(p[0], p[1]);
      }
      c.stroke(); c.lineWidth = .8;
      const p = lakeToScreen(f.x + r * Math.cos(th), f.z + r * Math.sin(th)), o = lakeToScreen(f.x, f.z);
      if (!p) continue;
      c.strokeStyle = `rgba(${VIS_INK},${(a * .38).toFixed(3)})`; c.strokeRect(p[0] - 3, p[1] - 3, 6, 6);
      if (side === 1 && labels < 1 && a > .35 && k === fronts.length - 1){
        // leader away from the struck point, then a reading that moves with the front
        const dx = o ? Math.sign(p[0] - o[0]) || 1 : 1, lx = p[0] + dx * 14, ly = p[1] - 14;
        const lines = [`R-${String(f.id).padStart(2, '0')}  r ${r.toFixed(2)} m`, `Δh ${amp.toFixed(2)} mm · ${age.toFixed(1)} s`];
        const tx = dx > 0 ? lx + 26 : lx - 26 - 120;
        if (!freeOf(used, {x:tx, y:ly - 12, w:120, h:26})) continue;
        c.strokeStyle = `rgba(${VIS_INK},${(a * .25).toFixed(3)})`; c.beginPath(); c.moveTo(p[0] + dx * 4, p[1] - 4); c.lineTo(lx, ly); c.lineTo(lx + dx * 22, ly); c.stroke();
        used.push(readout(c, tx, ly + 3, lines, a * .5)); labels++;
      }
    }
  }
}
function drawMountain(c, used){
  const a = ICE.lock; if (a < .02 || ICE.idx < 0 || !RIDGES || !ATL) return;
  const i = ICE.idx, L = KV_LAYERS[i], P = paintToScreen(), wl = (1 - HORIZON) * Hc;
  const [vx0, vx1] = visBounds();
  let pk = null;
  for (let X = vx0; X <= vx1; X += 4){ const y = layerTop(i, X, P); if (y < wl - 2 && (!pk || y < pk[1])) pk = [X, y]; }
  if (!pk) return;
  cross(c, pk[0], pk[1], 6, a * .75, VIS_SEAL);
  const alt = (wl - pk[1]) / Hc * 520, under = ICE.base > 0, bottom = wl + ICE.base * Hc, dep = (bottom - wl) / Hc * 160;
  if (under){
    c.strokeStyle = `rgba(${VIS_INK},${(a * .32).toFixed(3)})`; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(pk[0], pk[1] + 8); c.lineTo(pk[0], bottom); c.stroke(); c.setLineDash([]);
    c.font = `9px ${VIS_FONT}`; c.fillStyle = `rgba(${VIS_INK},${(a * .55).toFixed(3)})`;
    for (const [y, t] of [[wl, '0 m'], [(wl + bottom) / 2, `−${(dep / 2).toFixed(0)}`], [bottom, `−${dep.toFixed(0)} m`]]){ c.fillRect(pk[0] - 3, y - .4, 6, .8); c.fillText(t, pk[0] + 6, y + 3); }
  }
  c.strokeStyle = `rgba(${VIS_INK},${(a * .5).toFixed(3)})`; c.beginPath(); c.moveTo(pk[0] + 5, pk[1] - 5); c.lineTo(pk[0] + 16, pk[1] - 16); c.lineTo(pk[0] + 40, pk[1] - 16); c.stroke();
  const no = (L.id.match(/m(\d+)/) || [0, '00'])[1], name = __kvT(HILL_NAME[L.id] || L.name);
  used.push(readout(c, pk[0] + 44, pk[1] - 28, [`M-${no} ${name}`,
    under ? `ALT ${alt.toFixed(0)} m · ${__kvT('水下山体')} −${dep.toFixed(0)} m` : `ALT ${alt.toFixed(0)} m · DIST ${(2.2 + LAYER_DEPTH_KM(L.id)).toFixed(1)} km`], a * .9));
}
const LAYER_DEPTH_KM = id => ({'m01-left-far':4.6, 'm02-right-far':4.9, 'm03-left-mid-far':3.1, 'm04-center-far':3.4, 'm05-right-mid':2.2,
  'm06-leifeng-hill':1.1, 'm07-right-big':1.4, 'm08-left-near':.6, 'm09-right-near':.7})[id] ?? 1;
function drawPagoda(c, used){
  const a = ICE.pagoda; if (a < .02 || !ATL) return;
  const pi = KV_LAYERS.findIndex(L => L.id === 'leifeng-pagoda'); if (pi < 0) return;
  const L = KV_LAYERS[pi], P = paintToScreen(), dx = ATL.lx[pi * 4] * KV_PAINT[0];
  const x0 = P.offX + (L.x + dx) * P.sc, y0 = P.offY + L.y * P.sc, w = L.w * P.sc, h = L.h * P.sc;
  const cx = x0 + w / 2, top = y0 + h * .03, base = y0 + h * .91;
  box(c, cx, (top + base) / 2, w * .62, base - top + 8, a * .8, VIS_INK, false);
  cross(c, cx, top, 5, a * .85, VIS_SEAL);
  // height gauge beside the pagoda: ticks every storey
  const gx = x0 + w * .86;
  c.strokeStyle = `rgba(${VIS_INK},${(a * .55).toFixed(3)})`; c.beginPath(); c.moveTo(gx, top); c.lineTo(gx, base);
  for (let k = 0; k <= 5; k++){ const y = base - (base - top) * k / 5; c.moveTo(gx - 3, y); c.lineTo(gx + 3, y); } c.stroke();
  used.push(readout(c, gx + 8, top + 6, [__kvT('雷峰塔 · 夕照山顶'), 'H 71.7 m · ' + __kvT('5 层') + ' · 30.2312°N 120.1489°E'], a));
}
function drawHud(now){
  const c = hctx;
  c.setTransform(hudScale, 0, 0, hudScale, 0, 0); c.clearRect(0, 0, W, Hc);
  while (trail.length && now - trail[0].t > 2600) trail.shift();
  const dt = hudClock ? clamp((now - hudClock) / 1000, 0, .05) : .016; hudClock = now;
  drawInkBirds(c, now);
  drawVision(c, now, dt);
  const used = [];
  drawMountain(c, used); drawPagoda(c, used);
  if (simOn) drawFronts(c, now, used);
}

/* ---------- loop ---------- */
// Keep the signature flock and pointer-driven lake live while the scene is visible.
function render(now, advance){
  const dt = last ? Math.min(.034, (now - last) / 1000) : .016; last = now;
  if (advance){
    time += dt;
    if (autoplay) autoStep(now);
    if (birdActive && now - lastBirdMove > 350) birdActive = false;
    birdSmooth.x += (birdTarget.x - birdSmooth.x) * (1 - Math.exp(-dt * 12));
    birdSmooth.y += (birdTarget.y - birdSmooth.y) * (1 - Math.exp(-dt * 12));
    Object.assign(boids.pointer, {active:birdActive, x:birdSmooth.x, y:birdSmooth.y, z:0, vx:pvx, vy:pvy});
    boids.step(dt);
    parCur += (parTgt - parCur) * (1 - Math.exp(-dt * 2.4));
    if (simOn) runSim(); else drops.length = 0;
  }
  hover += (hoverTarget - hover) * (1 - Math.exp(-dt * (advance ? 6 : 60)));
  updateScan(time);
  updateParallax();
  updateIce(dt);
  if (inkAssetsReady && inkBloomVal < 1) {
    const tBloom = clamp((now - inkBloomStart) / 2150, 0, 1);
    inkBloomVal = 1 - Math.pow(1 - tBloom, 3);
  }
  drawSky(); drawFinal();
  if (inkBloomVal > 0.18) {
    hctx.save();
    hctx.globalAlpha = clamp((inkBloomVal - 0.18) / 0.55, 0, 1);
    drawHud(now);
    hctx.restore();
  } else {
    hctx.setTransform(hudScale, 0, 0, hudScale, 0, 0);
    hctx.clearRect(0, 0, W, Hc);
  }
  kv.dataset.ready = '1';
}
function frame(now){
  raf = 0;
  if (document.hidden || !active || staticFallbackActive) return;
  render(now, !reduced);
  if (!reduced) raf = requestAnimationFrame(frame);
}
function kick(force){
  if (staticFallbackActive) return;
  if (reduced) {
    if (!raf && !document.hidden && active) raf = requestAnimationFrame(frame);
    return;
  }
  if (!raf && !document.hidden && active){ last = 0; raf = requestAnimationFrame(frame); }
}
kv.addEventListener('pointermove', e => { if (!autoplay && !reduced) { onMove(e.clientX, e.clientY, performance.now()); kick(); } }, {passive:true});
kv.addEventListener('pointerdown', e => { if (!autoplay && !reduced) onMove(e.clientX, e.clientY, performance.now()); }, {passive:true});
kv.addEventListener('pointerleave', onLeave, {passive:true});
kv.addEventListener('pointercancel', onLeave, {passive:true});
kv.addEventListener('pointerup', e => { if (e.pointerType === 'touch') onLeave(); }, {passive:true});
document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; activateStaticFallback(); });
new ResizeObserver(resize).observe(kv);
resize();
})();
})();
