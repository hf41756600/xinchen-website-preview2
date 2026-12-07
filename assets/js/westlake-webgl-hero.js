/* ==========================================================================
   西湖十景子页 · 1:1 复刻首页 WebGL2 湖面水波、山影倒映与鼠标波动仿真引擎
   核心 GLSL 着色器（DROP_FS / STEP_FS / ambient / reflUV / FINAL_FS 湖面光影与
   1024×1024 RGBA16F ping-pong GPU 波动方程）直接完整移植自首页 home-kv-webgl.js，
   并严格按 Figma 设计稿红线水平线界定水域、支持任意分层视差景别与水上行舟实时倒影。
   ========================================================================== */
(function () {
  'use strict';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- GLSL（完全沿用首页 home-kv-webgl.js 波动仿真与湖面水波核心代码） ---------- */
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

  const PAINT_FN = `
uniform vec2 uImgRes; uniform vec3 uPaper, uShorePaper;
uniform sampler2D uAtlas; uniform float uHasAtlas, uAtlasS; uniform int uLN;
uniform vec4 uLR[10], uLA[10], uLX[10]; // uLX: x=parOff, y=edgeL, z=edgeR, w=opacity (negative = reflOnly)
uniform float uLReflBoost[10];
uniform int uMistCount;
uniform vec4 uMistA[4]; // x=topUV, y=hUV, z=stopFull, w=afterLayerIdx
uniform vec4 uMistCol[4]; // rgb=color, a=strength

float pH(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float pN(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(pH(i), pH(i + vec2(1.0, 0.0)), u.x), mix(pH(i + vec2(0.0, 1.0)), pH(i + vec2(1.0, 1.0)), u.x), u.y); }
float pF(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * pN(p); p = p * 2.03 + vec2(17.1, 9.3); a *= 0.5; } return v; }

vec4 sampleLayer(int idx, vec2 uv, float lod){
  vec4 r = uLR[idx], e = uLX[idx];
  vec2 q = (uv - vec2(e.x, 0.0) - r.xy) / r.zw;
  if (e.y > 0.5) q.x = max(q.x, 0.0);
  if (e.z > 0.5) q.x = min(q.x, 1.0);
  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return vec4(0.0);
  vec4 s = textureLod(uAtlas, uLA[idx].xy + q * uLA[idx].zw, lod);
  if (e.y < 0.5 && r.x <= 0.002 && q.x < 0.025) s *= smoothstep(0.0, 0.025, q.x);
  return s * abs(e.w);
}

// Homepage-calibrated Song-dynasty celadon-sage ink tone (matches index.html G-R:+3..+12, B-R:+2..+6.5)
const vec3 INK_T = vec3(-0.044, 0.010, -0.015);

vec3 applyCeladonInk(vec3 c, vec3 paper){
  float pl = dot(paper, vec3(0.299, 0.587, 0.114));
  float cl = dot(c, vec3(0.299, 0.587, 0.114));
  float t = clamp((pl - cl) / 0.44, 0.0, 1.0);
  float k = pow(t, 0.85);
  return clamp(c + INK_T * k, 0.0, 1.0);
}

vec3 layeredScene(vec2 uv, float lod, float reflMode){
  vec3 c = uPaper;
  for (int i = 0; i < 10; i++){
    if (i >= uLN) break;
    if (!(uLX[i].w < 0.0 && reflMode < 0.5)) {
      vec4 s = sampleLayer(i, uv, lod);
      if (s.a > 0.0005) {
        if (reflMode > 0.5) {
          // In reflection map (uSky), deepen delicate pale mountain ink washes so the
          // undulating peaks & shores reflect clearly across the shimmering lake
          // while keeping the sky above the waterline 100% Figma.
          float boost = uLReflBoost[i];
          float ba = clamp(s.a * boost, 0.0, 0.94);
          vec3 rgb = s.rgb / max(s.a, 1e-4);
          rgb = (boost > 2.0) ? clamp(rgb * 0.84, 0.0, 1.0) : mix(uPaper, rgb, 1.10);
          c = c * (1.0 - ba) + clamp(rgb, 0.0, 1.0) * ba;
        } else {
          c = c * (1.0 - s.a) + s.rgb;
        }
      }
    }
    for (int m = 0; m < 4; m++){
      if (m >= uMistCount) break;
      if (int(uMistA[m].w + 0.5) == i) {
        float t = (uv.y - uMistA[m].x) / max(uMistA[m].y, 1e-4);
        if (t > 0.0) {
          float a = clamp(t / max(uMistA[m].z, 1e-4), 0.0, 1.0) * uMistCol[m].a;
          // In reflection map, keep lower mist light so mountain reflections read cleanly on water
          if (reflMode > 0.5) a *= 0.16;
          c = mix(c, uMistCol[m].rgb, a);
        }
      }
    }
  }
  return applyCeladonInk(c, uPaper);
}

// Aspect-preserving uniform fit anchored to the waterline (uHorizon):
// Never stretches mountains, willows, pavilions, pagoda, or bridge regardless of viewport width!
vec3 paintFit(vec2 res){
  float waterY = (1.0 - uHorizon) * uImgRes.y;
  float skyH = (1.0 - uHorizon) * res.y;
  float sc = max(res.x / uImgRes.x, res.y / uImgRes.y);
  float maxSc = skyH / max(waterY - 96.0, 1.0);
  sc = min(sc, max(res.y / uImgRes.y, maxSc));
  return vec3(sc, (res.x - uImgRes.x * sc) * 0.5, skyH - waterY * sc);
}

vec3 paintScene(vec2 fc, vec2 res, float t, float reflMode){
  vec3 pf = paintFit(res);
  vec2 uv = vec2((fc.x - pf.y) / (uImgRes.x * pf.x), ((res.y - fc.y) - pf.z) / (uImgRes.y * pf.x));
  float lod = max(0.0, log2(uAtlasS / max(pf.x, 1e-4)));
  vec3 c = uHasAtlas > 0.5 ? layeredScene(uv, lod, reflMode) : uPaper;
  vec2 p = fc / res;
  float X = (p.x - 0.5) * res.x / res.y, Y = p.y - uHorizon;
  // Same drifting rain-mist veils among the mountain ranges as homepage home-kv-webgl.js
  float f2 = smoothstep(0.50, 0.90, pF(vec2(X * 2.1 - t * 0.007, Y * 11.0 + 9.0)));
  float b2 = (Y - 0.04) / 0.045;
  float m1 = smoothstep(0.50, 0.86, pF(vec2(X * 0.75 + t * 0.012, Y * 4.0 + 3.0 + 0.25 * sin(t * 0.045 + X * 1.3))));
  float m2 = smoothstep(0.54, 0.88, pF(vec2(X * 1.5 - t * 0.019, Y * 6.5 + 11.0)));
  float bandA = smoothstep(0.02, 0.09, Y) * (1.0 - smoothstep(0.24, 0.42, Y));
  float bandB = smoothstep(0.12, 0.22, Y) * (1.0 - smoothstep(0.36, 0.54, Y));
  float mistScale = reflMode > 0.5 ? 0.35 : 1.0;
  return mix(c, uShorePaper, (m1 * 0.14 * bandA + m2 * 0.10 * bandB + f2 * 0.16 * exp(-b2 * b2)) * mistScale);
}
`;

  const SKY_FS = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime, uHorizon, uAspect;
` + PAINT_FN + `
out vec4 o;
void main(){
  o = vec4(paintScene(gl_FragCoord.xy, uRes, uTime, 1.0), 1.0);
}`;

  const FINAL_FS = `#version 300 es
precision highp float;
uniform sampler2D uSky, uSim, uBoat;
uniform vec2 uRes; uniform float uTime, uHorizon, uAspect, uFocal, uCamH, uDpr;
uniform vec2 uSimMin; uniform float uSimSize, uSimN, uSimOn;
uniform vec3 uWater;
uniform float uCamX, uExt, uReflScale, uInkBloom;
uniform float uShoreMistMin, uShoreMistMax, uShoreMistDecay;
uniform float uFadeTop, uFadeSpan, uEzTop;
uniform int uShoreBankIdx;
uniform float uShoreBankFadeY;
uniform float uHasBoat, uBoatLod;
uniform vec4 uBoatBox;   // x0, y0, x1, y1 in texture UV
uniform vec4 uBoatPos;   // x: centerU, y: waterlineV (bottom-up), z: fadeAlpha, w: pitchRad
uniform vec2 uBoatSize;  // hull width in UV, hull height in UV
` + PAINT_FN + `
out vec4 o;

// Exact homepage home-kv-webgl.js reflection UV projection
vec2 reflUV(vec3 R){
  R.y = max(R.y, 0.0012); R.z = max(R.z, 0.05);
  vec2 uv = vec2(R.x / R.z * uFocal / uAspect + 0.5, uHorizon + (R.y / R.z * uFocal) * uReflScale);
  return clamp(uv, vec2(0.0015, uHorizon + 0.0008), vec2(0.9985, 0.9985));
}

// Exact homepage home-kv-webgl.js ambient shimmering ripples (6 Gerstner octaves + Perlin fine waves)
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

// Gliding skiff sitting IN the lake (grounded keel contact + flush ripple-broken reflection, zero floating gap)
vec3 drawBoat(vec3 col, vec2 p, vec3 N){
  if (uHasBoat < 0.5 || uBoatPos.z < 0.005) return col;
  vec2 rel = p - uBoatPos.xy;
  float ca = cos(uBoatPos.w), sa = sin(uBoatPos.w);
  vec2 relA = vec2(rel.x * uAspect, rel.y);
  relA = vec2(relA.x * ca - relA.y * sa, relA.x * sa + relA.y * ca);
  rel = vec2(relA.x / uAspect, relA.y);
  float u = rel.x / uBoatSize.x + 0.5;
  float v = rel.y / uBoatSize.y;
  if (u < -0.18 || u > 1.18 || v > 1.08 || v < -1.35) return col;
  float lod = max(0.0, uBoatLod - log2(max(1.0, uBoatSize.y * uRes.y)));
  float fade = uBoatPos.z;

  // Grounded waterline contact occlusion directly along the keel belly (eliminates floating illusion)
  float keelSpan = smoothstep(0.08, 0.24, u) * (1.0 - smoothstep(0.76, 0.92, u));
  float keelBand = exp(-pow((v + 0.015) / 0.11, 2.0)) * keelSpan;
  col = mix(col, col * vec3(0.76, 0.78, 0.82), keelBand * 0.36 * fade);

  if (v >= 0.0) {
    if (u < 0.0 || u > 1.0 || v > 1.0) return col;
    vec4 c = textureLod(uBoat, vec2(mix(uBoatBox.x, uBoatBox.z, u), mix(uBoatBox.w, uBoatBox.y, v)), lod);
    // Keep the keel dark & grounded where hull meets water + match West Lake celadon ink tone
    vec3 bCol = applyCeladonInk(c.rgb * mix(uPaper, vec3(0.88, 0.89, 0.92), 1.0 - smoothstep(0.0, 0.28, v)), uPaper);
    return mix(col, bCol, c.a * fade);
  }
  // Reflection starts immediately flush at v=0 (keel contact row) and gently ripples downward
  float vr = -v * 1.12 + N.z * 1.55;
  float ur = u + N.x * 0.48;
  if (ur < 0.0 || ur > 1.0 || vr < 0.0 || vr > 1.18) return col;
  vec4 c = textureLod(uBoat, vec2(mix(uBoatBox.x, uBoatBox.z, ur), mix(uBoatBox.w, uBoatBox.y, clamp(vr, 0.0, 1.0))), lod + 1.35);
  vec3 rTint = applyCeladonInk(c.rgb, uPaper);
  float cov = c.a * exp(-vr * 1.75) * (1.0 - smoothstep(0.70, 1.18, vr)) * 0.50 * fade;
  return mix(col, col * mix(vec3(1.0), rTint, 0.84), cov);
}

void main(){
  vec2 FC = gl_FragCoord.xy - vec2(0.0, uExt);
  float ez = uExt > 0.5 ? smoothstep(0.0, 0.42, (uEzTop - FC.y) / uRes.y) : 0.0;
  vec2 p = FC / uRes;
  float Y = p.y - uHorizon, px = 1.0 / uRes.y;
  vec3 col;

  if (Y > 0.0) {
    col = paintScene(FC, uRes, uTime, 0.0);
  } else {
    // Below the Figma waterline: 100% homepage home-kv-webgl.js WebGL2 lake shader
    float d = max(-Y, 0.75 * px);
    float sx = (p.x - 0.5) * uAspect;
    vec3 dir = normalize(vec3(sx, -d, uFocal));
    vec2 w = vec2(sx, uFocal) * uCamH / d;
    w.x += uCamX;
    float pix = w.y * w.y / (uFocal * uCamH * uRes.y);
    vec2 slope = vec2(0.0);
    if (uSimOn > 0.5) {
      vec2 suv = (w - uSimMin) / uSimSize;
      vec2 e2 = min(suv, 1.0 - suv);
      float inside = smoothstep(0.0, 0.03, min(e2.x, e2.y));
      if (inside > 0.0) {
        float t = clamp(uSimSize / uSimN / pix * 0.25, 1.0, 3.0) / uSimN;
        float hL = textureLod(uSim, suv - vec2(t, 0.0), 0.0).r, hR = textureLod(uSim, suv + vec2(t, 0.0), 0.0).r;
        float hD = textureLod(uSim, suv - vec2(0.0, t), 0.0).r, hU = textureLod(uSim, suv + vec2(0.0, t), 0.0).r;
        slope = vec2(hR - hL, hU - hD) / (2.0 * t * uSimSize) * inside;
      }
    }
    float rough;
    vec2 amb = ambient(w, uTime, pix, rough);
    amb *= (1.0 - 0.85 * ez) * (1.0 - 0.35 * smoothstep(0.10, 0.42, d));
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

    // Lake body: mist at waterline -> cool ink-wash West Lake tone -> directional ripple shimmer
    float near = smoothstep(0.008, 0.32, d);
    vec3 water = mix(uShorePaper, uWater, near);
    water += dot(N.xz, vec2(-0.30, 0.95)) * 0.30;
    float cosT = clamp(dot(-dir, N), 0.0, 1.0);
    float F = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);
    float rk = clamp(mix(0.62, 0.22, smoothstep(0.0, 0.30, d)) + F * 0.20, 0.0, 0.85);
    refl = mix(refl, uShorePaper, ez);
    col = mix(water, refl, rk);

    // Shoreline mist & low drifting water veil near far shore (horizon-adaptive: full dreamy mist on open shore,
    // tight grounded reflection where solid stone piers like Broken Bridge meet the waterline)
    vec3 hSky = textureLod(uSky, vec2(p.x, uHorizon + 0.004), 0.0).rgb;
    float hOpen = smoothstep(0.84, 0.96, dot(hSky, vec3(0.3333)));
    float mistAmt = mix(uShoreMistMin, uShoreMistMax, hOpen);
    col = mix(col, uShorePaper, exp(-d / uShoreMistDecay) * mistAmt);
    float wm = smoothstep(0.52, 0.86, pF(vec2(p.x * uAspect * 1.1 + uTime * 0.016, d * 16.0 + 4.0))) * exp(-d / 0.09);
    col = mix(col, uShorePaper, wm * 0.18);

    // Projecting shallow foreground bank below waterline (e.g. right willow peninsula y=450..464)
    if (uShoreBankIdx >= 0 && uHasAtlas > 0.5) {
      vec3 pf = paintFit(uRes);
      vec2 uvTop = vec2((FC.x - pf.y) / (uImgRes.x * pf.x), ((uRes.y - FC.y) - pf.z) / (uImgRes.y * pf.x));
      if (uvTop.y < uShoreBankFadeY) {
        float lod = max(0.0, log2(uAtlasS / max(pf.x, 1e-4)));
        vec4 sb = sampleLayer(uShoreBankIdx, uvTop, lod);
        float bankMask = 1.0 - smoothstep(uShoreBankFadeY - 0.012, uShoreBankFadeY, uvTop.y);
        sb *= bankMask;
        if (sb.a > 0.001) {
          vec3 sbRgb = applyCeladonInk(sb.rgb / sb.a, uPaper);
          col = col * (1.0 - sb.a) + sbRgb * sb.a;
        }
      }
    }

    // Gliding skiff & its wave-distorted water reflection
    col = drawBoat(col, p, N);
  }

  // Long, dreamy homepage-style dissolve into page white extending smoothly down into the page
  float ex = uExt > 0.5 ? clamp((uFadeTop - FC.y) / max(uFadeSpan, 1.0), 0.0, 1.0) : 0.0;
  float wf = smoothstep(0.0, 1.0, ex);
  wf = 1.0 - pow(1.0 - wf, 1.45);
  col = mix(col, vec3(1.0), wf);
  // Ink-drop seepage reveal once atlas textures are decoded (uInkBloom: 0 -> 1)
  if (uInkBloom < 0.999) {
    float nInk = pF(vec2(p.x * uAspect * 3.0, p.y * 3.6) + 2.1) * 0.24
               + pF(vec2(p.x * uAspect * 9.0, p.y * 10.0) + 5.1) * 0.08;
    vec2 kp = vec2(p.x * uAspect, p.y);
    float d1 = length((kp - vec2(0.20 * uAspect, 0.56)) * vec2(0.84, 1.15));
    float d2 = length((kp - vec2(0.54 * uAspect, 0.58)) * vec2(0.78, 1.15));
    float d3 = length((kp - vec2(0.84 * uAspect, 0.52)) * vec2(0.84, 1.15));
    float dMin = min(min(d1, d2), d3) + nInk;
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

  // Keep fully opaque through the entire white-fade ramp, then softly release alpha at the pure-white tail
  float extAlpha = uExt > 0.5 ? (1.0 - smoothstep(0.84, 1.0, ex)) : 1.0;
  o = vec4(col * extAlpha, extAlpha);
}`;

  function createWebGLHero(hero, cfg) {
    const glSpec = cfg.webgl;
    if (!glSpec) return null;

    let canvas = hero.querySelector('.ink-gl-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.className = 'ink-gl-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      const stage = hero.querySelector('.ink-stage');
      if (stage && stage.parentNode) stage.parentNode.insertBefore(canvas, stage.nextSibling);
      else hero.prepend(canvas);
    }

    const gl = canvas.getContext('webgl2', {
      antialias: true,
      alpha: true,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: 'high-performance'
    });
    if (!gl) return null;

    function compileShader(type, src) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    function createProgram(vs, fs) {
      const p = gl.createProgram();
      gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const info = gl.getActiveUniform(p, i);
        u[info.name] = gl.getUniformLocation(p, info.name);
      }
      return { p, u };
    }

    let P;
    try {
      P = {
        drop: createProgram(FULL_VS, DROP_FS),
        step: createProgram(FULL_VS, STEP_FS),
        sky: createProgram(FULL_VS, SKY_FS),
        final: createProgram(FULL_VS, FINAL_FS)
      };
    } catch (err) {
      console.error('WestLake WebGL Hero shader error:', err);
      return null;
    }

    const U = (prog, name) => prog.u[name];
    const set1 = (prog, n, v) => { const l = U(prog, n); if (l) gl.uniform1f(l, v); };
    const set2 = (prog, n, a, b) => { const l = U(prog, n); if (l) gl.uniform2f(l, a, b); };
    const set3 = (prog, n, a, b, c) => { const l = U(prog, n); if (l) gl.uniform3f(l, a, b, c); };
    const set4 = (prog, n, a, b, c, d) => { const l = U(prog, n); if (l) gl.uniform4f(l, a, b, c, d); };
    const seti = (prog, n, v) => { const l = U(prog, n); if (l) gl.uniform1i(l, v); };

    function clampTex(minFilter) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minFilter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    function target(w, h, internal, format, type) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, null);
      clampTex(gl.LINEAR);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      if (ok) { gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { tex, fb, w, h, ok };
    }
    function dispose(t) { if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); } }
    function texFrom(source) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      clampTex(gl.LINEAR_MIPMAP_LINEAR);
      return t;
    }

    const white = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, white);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    clampTex(gl.LINEAR);

    const emptyVAO = gl.createVertexArray();

    /* ---- 首页同款 1024×1024 RGBA16F GPU 波动方程仿真缓冲 ---- */
    const FOCAL = 1.2;
    const CAM_H = 1.0;
    const LAKE_PAR = 0.144;
    const SIM_N = 1024;
    const SIM_X0 = glSpec.simX0 ?? -11.5;
    const SIM_Z0 = glSpec.simZ0 ?? 1.6;
    const SIM_SIZE = glSpec.simSize ?? 23.0;
    const SIM_SCALE = SIM_SIZE / 13.0; // scale drop radius & strength proportionally so wave slope matches homepage 1:1
    const WATERLINE = cfg.waterline;
    const HORIZON = 1.0 - WATERLINE;
    const PAINT_W = glSpec.paintW || 1920;
    const PAINT_H = glSpec.paintH || 660;
    const PAPER = glSpec.paper || [0.933, 0.934, 0.945];
    const SHORE_PAPER = glSpec.shorePaper || [0.988, 0.988, 0.988];
    const WATER = glSpec.water || [0.785, 0.798, 0.832];
    const REFL_SCALE = glSpec.reflScale ?? 1.28;
    const SHORE_MIST_MIN = glSpec.shoreMistMin ?? 0.96;
    const SHORE_MIST_MAX = glSpec.shoreMistMax ?? 0.96;
    const SHORE_MIST_DECAY = glSpec.shoreMistDecay ?? 0.025;
    const EXT_RATIO = glSpec.extRatio ?? 0.44;
    const EXT_MIN = glSpec.extMin ?? 210;
    const EXT_MAX = glSpec.extMax ?? 285;
    const FADE_ABOVE_BOT = glSpec.fadeAboveBottom ?? 0.15;
    const EZ_ABOVE_BOT = glSpec.ezAboveBottom ?? 0.0;
    const PG_HANDOVER = glSpec.pgWaterHandover ?? 0.42;
    const SHORE_BANK_IDX = glSpec.shoreBankIdx ?? -1;
    const SHORE_BANK_FADE_Y = glSpec.shoreBankFadeY ?? 0.706;
    const MAX_PX = 8.5e6;

    const floatOK = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    let sim = null, simCur = 0, simOn = false;
    if (floatOK) {
      sim = [
        target(SIM_N, SIM_N, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT),
        target(SIM_N, SIM_N, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT)
      ];
      simOn = sim[0].ok && sim[1].ok;
    }

    /* ---- 打包水墨分层图集（同首页 buildAtlas） ---- */
    const layerDefs = glSpec.layers || [];
    const mistDefs = glSpec.mists || [];
    const mistA = new Float32Array(16);
    const mistCol = new Float32Array(16);
    mistDefs.slice(0, 4).forEach((m, i) => {
      mistA.set([m.y / PAINT_H, m.h / PAINT_H, m.stop, m.after], i * 4);
      mistCol.set([m.r, m.g, m.b, m.a ?? 1.0], i * 4);
    });

    let atlasTex = null, ATL = null;
    let ready = false;
    function buildAtlas(imgs) {
      const maxT = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE));
      const pad = 8;
      let S = 1.0, place, AH;
      for (let tries = 0; tries < 8; tries++) {
        place = []; let x = pad, y = pad, rowH = 0;
        const order = layerDefs.map((_, i) => i).sort((a, b) => {
          const ha = ((imgs[a] && imgs[a].naturalHeight) || layerDefs[a].h);
          const hb = ((imgs[b] && imgs[b].naturalHeight) || layerDefs[b].h);
          return hb - ha;
        });
        for (const i of order) {
          const L = layerDefs[i];
          const im = imgs[i];
          const w = Math.ceil(Math.min((im && im.naturalWidth) || L.w, L.w * 2) * S);
          const h = Math.ceil(Math.min((im && im.naturalHeight) || L.h, L.h * 2) * S);
          if (x + w + pad > maxT) { x = pad; y += rowH + pad; rowH = 0; }
          place[i] = { x, y, w, h };
          x += w + pad;
          rowH = Math.max(rowH, h);
        }
        AH = y + rowH + pad;
        if (AH <= maxT) break;
        S *= 0.85;
      }
      const c = document.createElement('canvas');
      c.width = maxT; c.height = AH;
      const xctx = c.getContext('2d');
      xctx.imageSmoothingQuality = 'high';
      layerDefs.forEach((L, i) => {
        if (imgs[i]) xctx.drawImage(imgs[i], place[i].x, place[i].y, place[i].w, place[i].h);
      });

      atlasTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      clampTex(gl.LINEAR_MIPMAP_LINEAR);

      const n = layerDefs.length;
      const lr = new Float32Array(40), la = new Float32Array(40), lx = new Float32Array(40);
      const lboost = new Float32Array(10);
      layerDefs.forEach((L, i) => {
        const p = place[i];
        lr.set([L.x / PAINT_W, L.y / PAINT_H, L.w / PAINT_W, L.h / PAINT_H], i * 4);
        la.set([(p.x + 0.5) / maxT, (p.y + 0.5) / AH, (p.w - 1) / maxT, (p.h - 1) / AH], i * 4);
        const op = (L.reflOnly ? -1 : 1) * (L.opacity ?? 1.0);
        lx.set([0, L.edgeL ? 1 : 0, L.edgeR ? 1 : 0, op], i * 4);
        lboost[i] = L.reflBoost ?? (i < 4 ? 2.85 : 1.42);
      });
      ATL = { S, n, lr, la, lx, lboost };
      ready = true;
      hero.classList.add('gl-ready');
    }

    /* ---- 一叶扁舟纹理与自动裁剪（同首页 prepareLantern） ---- */
    let boatTex = null, BOAT_META = null;
    const boatSpec = glSpec.boat || null;
    const boatState = boatSpec ? {
      u: boatSpec.startU ?? 0.2005, // 启动时精准停在 Figma 初始构图位，随后匀速从左向右缓缓行舟
      waterY_px: boatSpec.waterlineY ?? 506,
      hullW_px: boatSpec.hullW ?? 232,
      hullH_px: boatSpec.hullH ?? 27,
      waterV: 1.0 - (boatSpec.waterlineY ?? 506) / PAINT_H,
      hullW: (boatSpec.hullW ?? 232) / PAINT_W,
      hullH: (boatSpec.hullH ?? 27) / PAINT_H,
      speed: boatSpec.speed ?? 0.0074, // 每秒约 0.74% 画幅（1920px 下约 14.2px/s，舒缓悠然）
      px: boatSpec.px ?? 18,
      fade: 1.0,
      bobV: 0,
      pitch: 0,
      lastWakeT: 0,
      lastWakeW: null
    } : null;

    function getUniformScale(w, h) {
      const waterY = WATERLINE * PAINT_H;
      const skyH = WATERLINE * h;
      let sc = Math.max(w / PAINT_W, h / PAINT_H);
      const maxSc = skyH / Math.max(waterY - 96, 1);
      return Math.min(sc, Math.max(h / PAINT_H, maxSc));
    }

    function prepareBoat(img) {
      const Wd = img.naturalWidth, Hh = img.naturalHeight;
      const c = document.createElement('canvas'); c.width = Wd; c.height = Hh;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, Wd, Hh).data;
      let x0 = Wd, x1 = 0, y0 = Hh, y1 = 0, yKeel = 0;
      for (let yy = 0; yy < Hh; yy++) {
        let solidRow = 0;
        for (let xx = 0; xx < Wd; xx++) {
          const a = d[(yy * Wd + xx) * 4 + 3];
          if (a > 24) {
            if (xx < x0) x0 = xx;
            if (xx > x1) x1 = xx;
            if (yy < y0) y0 = yy;
            if (yy > y1) y1 = yy;
          }
          if (a > 100) solidRow++;
        }
        // 水线吃水底边取实体船底最下沿（剔除底部 3-4px 淡灰投影留白，彻底消除悬空感）
        if (solidRow >= 60) yKeel = yy;
      }
      const yWater = yKeel > y0 + 8 ? (yKeel + 1) : (y1 + 1);
      boatTex = texFrom(c);
      BOAT_META = {
        box: [x0 / Wd, y0 / Hh, (x1 + 1) / Wd, yWater / Hh],
        lod: Math.log2(Math.max(1, yWater - y0))
      };
    }

    // 优先使用内联 data URI（确保直接双击 file:// 打开本地 HTML 时 WebGL 纹理与 getImageData 零跨域污染）；
    // 否则复用 .ink-stage 同源 DOM <img> 并支持自动重试
    const domImgs = Array.from(hero.querySelectorAll('.ink-stage img'));
    function loadImgResilient(src, retries = 3) {
      return new Promise((resolve) => {
        const inlined = window.XC_SCENE_ASSETS && window.XC_SCENE_ASSETS[src];
        if (inlined) {
          const im = new Image();
          im.decoding = 'async';
          im.onload = () => resolve(im);
          im.onerror = () => resolve(null);
          im.src = inlined;
          return;
        }
        const existing = domImgs.find(el => (el.getAttribute('data-src') || el.getAttribute('src')) === src);
        if (existing && existing.getAttribute('src') && existing.complete && existing.naturalWidth > 0) {
          resolve(existing);
          return;
        }
        let attempt = 0;
        const tryLoad = () => {
          const im = new Image();
          im.decoding = 'async';
          im.onload = () => resolve(im);
          im.onerror = () => {
            if (++attempt <= retries) setTimeout(tryLoad, 120 * attempt);
            else resolve(null);
          };
          im.src = attempt === 0 ? src : (src + (src.includes('?') ? '&' : '?') + 'r=' + attempt);
        };
        if (existing && existing.getAttribute('src') && !existing.complete) {
          existing.addEventListener('load', () => resolve(existing), { once: true });
          existing.addEventListener('error', () => { attempt = 1; tryLoad(); }, { once: true });
        } else {
          tryLoad();
        }
      });
    }

    let lost = false;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      lost = true;
      ready = false;
      hero.classList.remove('gl-ready', 'has-webgl');
      if (typeof cfg.onContextLost === 'function') cfg.onContextLost();
    });

    let inkBloomStart = 0, inkBloomVal = 0;
    Promise.all(layerDefs.map(L => loadImgResilient(L.src))).then(imgs => {
      if (!lost && imgs.some(Boolean)) {
        buildAtlas(imgs);
        inkBloomStart = performance.now();
        if (typeof cfg.onReady === 'function') cfg.onReady();
      }
    });

    if (boatSpec && boatSpec.src) {
      loadImgResilient(boatSpec.src).then(bim => { if (!lost && bim) prepareBoat(bim); });
    }

    /* ---- 尺寸与投影状态 ---- */
    let W = 1, Hc = 1, EXT = 64, aspect = 1, rs = 1, skyRT = null;
    let simSteps = 0, time = 0, parCur = 0;
    const drops = [];
    let lastWaterPtr = null;

    function screenToWater(mx, my) {
      const d = Math.max(HORIZON - my, 0.004);
      const sx = (mx - 0.5) * aspect;
      return { x: sx * CAM_H / d + parCur * LAKE_PAR, z: FOCAL * CAM_H / d };
    }

    function lakeToScreen(x, z) {
      if (z < 0.2) return null;
      const d = CAM_H * FOCAL / z;
      const X = ((x - parCur * LAKE_PAR) * FOCAL / z / aspect + 0.5) * W;
      const Y = (1 - (HORIZON - d)) * Hc;
      return Y > (1 - HORIZON) * Hc + 3 ? [X, Y] : null;
    }

    function resize(w, h) {
      if (lost) return;
      W = Math.max(320, w);
      Hc = Math.max(260, h);
      // 参考首页 --kvx: 30svh 拉长湖面底部融白渐变距离（平滑过渡至下方页面内容）
      EXT = Math.round(clamp(Hc * EXT_RATIO, EXT_MIN, EXT_MAX));
      hero.dataset.glExt = String(EXT);
      hero.dataset.glFadeMid = String(Math.round(EXT * PG_HANDOVER));
      aspect = W / Hc;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      rs = dpr;
      if (W * (Hc + EXT) * rs * rs > MAX_PX) rs = Math.sqrt(MAX_PX / (W * (Hc + EXT)));
      canvas.width = Math.round(W * rs);
      canvas.height = Math.round((Hc + EXT) * rs);
      canvas.style.width = W + 'px';
      canvas.style.height = (Hc + EXT) + 'px';
      dispose(skyRT);
      skyRT = target(Math.ceil(canvas.width / 2), Math.ceil(Math.round(Hc * rs) / 2), gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE);
    }

    /* ---- 鼠标水波注入（完全沿用首页 home-kv-webgl.js onMove 波动注入公式） ---- */
    function onWaterMove(mx, my, now, isDown) {
      const w = screenToWater(mx, my);
      const lw = lastWaterPtr;
      let addedFront = null;
      if (isDown) {
        drops.push({ ax: w.x, az: w.z, bx: w.x, bz: w.z, s: 0.022 * SIM_SCALE, rv: 0.65 });
        addedFront = { x: w.x, z: w.z, ang: 0.2 };
      }
      if (lw && now - lw.t < 140) {
        const len = Math.hypot(w.x - lw.x, w.z - lw.z);
        if (len > 0.004) {
          const boost = isDown ? 1.45 : 1.0;
          drops.push({
            ax: lw.x, az: lw.z, bx: w.x, bz: w.z,
            s: clamp(len * 0.3, 0.004, 0.03) * SIM_SCALE * boost,
            rv: clamp(len * 4, 0.2, 0.8)
          });
          if (len > 0.004) addedFront = { x: w.x, z: w.z, ang: Math.atan2(w.z - lw.z, w.x - lw.x) };
        }
      }
      lastWaterPtr = { x: w.x, z: w.z, t: now };
      return { w, addedFront };
    }

    function clearWaterPtr() {
      lastWaterPtr = null;
    }

    /* ---- GPU Pass 执行 ---- */
    function fullscreen() {
      gl.bindVertexArray(emptyVAO);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function runSim() {
      gl.disable(gl.BLEND);
      gl.viewport(0, 0, SIM_N, SIM_N);
      let n = 0;
      const dropR = (0.07 * SIM_SCALE) / SIM_SIZE;
      while (drops.length && n < 9) {
        const d = drops.shift(), pr = P.drop; n++;
        gl.useProgram(pr.p);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, sim[simCur].tex);
        seti(pr, 'uState', 0);
        set2(pr, 'uA', (d.ax - SIM_X0) / SIM_SIZE, (d.az - SIM_Z0) / SIM_SIZE);
        set2(pr, 'uB', (d.bx - SIM_X0) / SIM_SIZE, (d.bz - SIM_Z0) / SIM_SIZE);
        set1(pr, 'uR', d.r ?? dropR);
        set1(pr, 'uS', d.s);
        set1(pr, 'uReveal', d.rv);
        set1(pr, 'uN', SIM_N);
        gl.bindFramebuffer(gl.FRAMEBUFFER, sim[1 - simCur].fb);
        fullscreen();
        simCur = 1 - simCur;
      }
      drops.length = 0;
      simSteps += 2;
      for (let i = 0; i < 2; i++) {
        const pr = P.step;
        gl.useProgram(pr.p);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, sim[simCur].tex);
        seti(pr, 'uState', 0);
        set1(pr, 'uN', SIM_N);
        gl.bindFramebuffer(gl.FRAMEBUFFER, sim[1 - simCur].fb);
        fullscreen();
        simCur = 1 - simCur;
      }
    }

    function bindSceneUniforms(pr) {
      set2(pr, 'uImgRes', PAINT_W, PAINT_H);
      set3(pr, 'uPaper', PAPER[0], PAPER[1], PAPER[2]);
      set3(pr, 'uShorePaper', SHORE_PAPER[0], SHORE_PAPER[1], SHORE_PAPER[2]);
      set1(pr, 'uHasAtlas', atlasTex ? 1 : 0);
      if (ATL) {
        set1(pr, 'uAtlasS', ATL.S);
        seti(pr, 'uLN', ATL.n);
        for (const [k, v] of [['uLR[0]', ATL.lr], ['uLA[0]', ATL.la], ['uLX[0]', ATL.lx]]) {
          const l = U(pr, k);
          if (l) gl.uniform4fv(l, v);
        }
        const lb = U(pr, 'uLReflBoost[0]');
        if (lb) gl.uniform1fv(lb, ATL.lboost);
      }
      seti(pr, 'uMistCount', mistDefs.length);
      const lma = U(pr, 'uMistA[0]'); if (lma) gl.uniform4fv(lma, mistA);
      const lmc = U(pr, 'uMistCol[0]'); if (lmc) gl.uniform4fv(lmc, mistCol);
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, atlasTex || white);
      seti(pr, 'uAtlas', 5);
    }

    function updateParallax(pCur) {
      parCur = pCur;
      if (!ATL) return;
      layerDefs.forEach((L, i) => {
        ATL.lx[i * 4] = (-parCur * (L.px || 0)) / PAINT_W;
      });
    }

    function updateBoat(dt, now) {
      if (!boatState) return;
      // 缓慢从左到右匀速行舟，行至右岸雾隐处轻柔淡出、再自左岸烟波中缓缓驶入
      boatState.u += boatState.speed * dt;
      if (boatState.u > 1.09) {
        boatState.u = -0.09;
        boatState.lastWakeW = null;
      }
      const inFade = clamp((boatState.u + 0.08) / 0.12, 0, 1);
      const outFade = clamp((1.08 - boatState.u) / 0.12, 0, 1);
      boatState.fade = inFade * outFade;
      boatState.bobV = Math.sin(time * 1.35) * 0.0022;
      boatState.pitch = Math.sin(time * 0.95) * 0.0075;

      // 行舟过水：每隔 140ms 在船尾轻轻划出极细腻的物理尾波，融入同一 GPU 波动仿真场
      if (simOn && boatState.fade > 0.2 && now - boatState.lastWakeT > 140) {
        boatState.lastWakeT = now;
        const sternU = boatState.u - parCur * (boatState.px / PAINT_W) - boatState.hullW * 0.36;
        const bowU = boatState.u - parCur * (boatState.px / PAINT_W) + boatState.hullW * 0.38;
        const wStern = screenToWater(sternU, boatState.waterV);
        const wBow = screenToWater(bowU, boatState.waterV);
        if (boatState.lastWakeW) {
          // 船头轻破水 + 船尾轻余波（细腻可感，与静水微澜自然相融）
          drops.push({
            ax: boatState.lastWakeW.x, az: boatState.lastWakeW.z,
            bx: wBow.x, bz: wBow.z,
            s: 0.0044 * SIM_SCALE * boatState.fade,
            rv: 0.12,
            r: (0.068 * SIM_SCALE) / SIM_SIZE
          });
          drops.push({
            ax: wStern.x, az: wStern.z,
            bx: wStern.x, bz: wStern.z,
            s: 0.0028 * SIM_SCALE * boatState.fade,
            rv: 0.08,
            r: (0.058 * SIM_SCALE) / SIM_SIZE
          });
        }
        boatState.lastWakeW = wBow;
      }
    }

    function drawSky() {
      if (!skyRT) return;
      const pr = P.sky;
      gl.bindFramebuffer(gl.FRAMEBUFFER, skyRT.fb);
      gl.viewport(0, 0, skyRT.w, skyRT.h);
      gl.disable(gl.BLEND);
      gl.useProgram(pr.p);
      set2(pr, 'uRes', skyRT.w, skyRT.h);
      set1(pr, 'uTime', time);
      set1(pr, 'uHorizon', HORIZON);
      set1(pr, 'uAspect', aspect);
      bindSceneUniforms(pr);
      fullscreen();
      gl.activeTexture(gl.TEXTURE0);
    }

    function drawFinal() {
      if (!skyRT) return;
      const pr = P.final;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      gl.useProgram(pr.p);

      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, skyRT.tex); seti(pr, 'uSky', 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, simOn ? sim[simCur].tex : white); seti(pr, 'uSim', 1);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, boatTex || white); seti(pr, 'uBoat', 3);
      bindSceneUniforms(pr);

      const extPx = Math.round(EXT * rs);
      const resH = canvas.height - extPx;
      const fadeTopPx = FADE_ABOVE_BOT * resH;
      const fadeSpanPx = extPx * 0.96 + fadeTopPx;
      set2(pr, 'uRes', canvas.width, resH);
      set1(pr, 'uExt', extPx);
      set1(pr, 'uFadeTop', fadeTopPx);
      set1(pr, 'uFadeSpan', Math.max(1.0, fadeSpanPx));
      set1(pr, 'uEzTop', EZ_ABOVE_BOT * resH);
      set1(pr, 'uShoreMistMin', SHORE_MIST_MIN);
      set1(pr, 'uShoreMistMax', SHORE_MIST_MAX);
      set1(pr, 'uShoreMistDecay', SHORE_MIST_DECAY);
      set1(pr, 'uTime', time);
      set1(pr, 'uDpr', rs);
      set1(pr, 'uHorizon', HORIZON);
      set1(pr, 'uAspect', aspect);
      set1(pr, 'uFocal', FOCAL);
      set1(pr, 'uCamH', CAM_H);
      set2(pr, 'uSimMin', SIM_X0, SIM_Z0);
      set1(pr, 'uSimSize', SIM_SIZE);
      set1(pr, 'uSimN', SIM_N);
      set1(pr, 'uSimOn', simOn ? 1 : 0);
      set3(pr, 'uWater', WATER[0], WATER[1], WATER[2]);
      set1(pr, 'uCamX', parCur * LAKE_PAR);
      set1(pr, 'uReflScale', REFL_SCALE);
      set1(pr, 'uInkBloom', inkBloomVal);
      seti(pr, 'uShoreBankIdx', SHORE_BANK_IDX);
      set1(pr, 'uShoreBankFadeY', SHORE_BANK_FADE_Y);

      if (boatState && BOAT_META) {
        const uSc = getUniformScale(W, Hc);
        const bwUv = (boatState.hullW_px * uSc) / W;
        const bhUv = (boatState.hullH_px * uSc) / Hc;
        const boatDrawU = boatState.u - parCur * (boatState.px * uSc / W);
        const waterRow = WATERLINE * PAINT_H;
        const boatV = clamp(HORIZON - ((boatState.waterY_px - waterRow) * uSc) / Hc, 0.04, HORIZON - 0.02);
        boatState.hullW = bwUv;
        boatState.hullH = bhUv;
        boatState.waterV = boatV;
        set1(pr, 'uHasBoat', 1);
        set1(pr, 'uBoatLod', BOAT_META.lod);
        set4(pr, 'uBoatBox', BOAT_META.box[0], BOAT_META.box[1], BOAT_META.box[2], BOAT_META.box[3]);
        set4(pr, 'uBoatPos', boatDrawU, boatV + boatState.bobV, boatState.fade, boatState.pitch);
        set2(pr, 'uBoatSize', bwUv, bhUv);
      } else {
        set1(pr, 'uHasBoat', 0);
      }

      fullscreen();
      gl.activeTexture(gl.TEXTURE0);
    }

    function render(dt, now, pCur) {
      if (lost) return;
      time += dt;
      if (inkBloomStart > 0 && inkBloomVal < 1) {
        const tb = clamp((now - inkBloomStart) / 1950, 0, 1);
        inkBloomVal = 1 - Math.pow(1 - tb, 3);
      }
      updateParallax(pCur);
      updateBoat(dt, now);
      if (simOn) runSim(); else drops.length = 0;
      drawSky();
      drawFinal();
    }

    function getBoatLiveNorm() {
      if (!boatState) return null;
      return {
        rx: boatState.u,
        ry: 1.0 - (boatState.waterV + boatState.hullH * 0.5),
        rw: boatState.hullW,
        rh: boatState.hullH * 2.0,
        fade: boatState.fade,
        bobPx: -boatState.bobV * Hc
      };
    }

    return {
      resize,
      render,
      onWaterMove,
      clearWaterPtr,
      screenToWater,
      lakeToScreen,
      getSimSteps: () => simSteps,
      getSimMeta: () => ({ simSize: SIM_SIZE, simN: SIM_N, simOn }),
      getBoatLiveNorm,
      getExt: () => EXT,
      isReady: () => ready
    };
  }

  window.XCWestlakeWebGL = { create: createWebGLHero };
})();
