// Painted layer: each scene is a fragment shader rendered at reduced resolution,
// then an oil-paint (Kuwahara) pass, canvas grain and grading at full resolution.

export const PRELUDE = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;     // render target size in pixels
uniform vec2 uCss;     // viewport size in CSS pixels
uniform float uT;      // scene-local seconds
uniform float uFade;   // 0..1 dip-to-black envelope
uniform vec4 uV0;      // scene-specific values
uniform vec4 uV1;
uniform sampler2D uMask;
uniform vec4 uMaskRect; // centre xy, half-size zw, in scene units
out vec4 outColor;

#define PI 3.14159265
#define TAU 6.2831853

float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p){
  float a = .5, s = 0.; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 6; i++) { s += a * noise(p); p = m * p; a *= .5; }
  return s;
}
float fbm3(vec2 p){
  float a = .5, s = 0.; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 3; i++) { s += a * noise(p); p = m * p; a *= .5; }
  return s;
}
float sdBox(vec2 p, vec2 b){ vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
float sdSeg(vec2 p, vec2 a, vec2 b, float r){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h) - r; }
float sdCirc(vec2 p, float r){ return length(p) - r; }
float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float sstep(float a, float b, float x){ return smoothstep(a, b, x); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// A standing person, feet at origin, height 1. coat 0 = legs, 1 = long dress/coat.
float sdPerson(vec2 p, float coat){
  float d = sdCirc(p - vec2(0., .915), .07);
  d = smin(d, sdSeg(p, vec2(0., .82), vec2(0., .55), .082), .05);
  d = smin(d, sdSeg(p, vec2(-.095, .77), vec2(-.12, .47), .03), .03);
  d = smin(d, sdSeg(p, vec2(.095, .77), vec2(.12, .47), .03), .03);
  float legs = min(sdSeg(p, vec2(-.04, .52), vec2(-.05, .02), .038), sdSeg(p, vec2(.04, .52), vec2(.05, .02), .038));
  float w = mix(.075, .075 + .17 * coat, clamp((.6 - p.y) / .6, 0., 1.));
  float dress = max(abs(p.x) - w, max(p.y - .6, -p.y));
  d = smin(d, coat > .01 ? min(dress, legs) : legs, .03);
  return d;
}

// Painted edge: coverage of an SDF with a brushy, slightly irregular border.
float paint(float d, vec2 p, float soft){
  float n = (fbm3(p * 60.) - .5) * soft * 1.6;
  return 1. - smoothstep(-soft, soft, d + n);
}
float glowF(float d, float r){ return exp(-max(d, 0.) / r); }

// Mask lookup in scene units, with optional mip blur for glow.
float mask(vec2 p, float lod){
  vec2 uv = (p - uMaskRect.xy) / (uMaskRect.zw * 2.) + .5;
  if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) return 0.;
  return textureLod(uMask, vec2(uv.x, 1. - uv.y), lod).r;
}

float gDepth = 50.; // scenes write linear view depth of the hit (50 = sky); drives ink outlines

vec3 scene(vec2 p);

void main(){
  vec2 p = (gl_FragCoord.xy - .5 * uRes) / uRes.y; // y up, height 1
  gDepth = 50.;
  vec3 c = scene(p);
  // depth packed into alpha: 0 near .. 1 far (log-ish so near detail keeps resolution)
  outColor = vec4(c * uFade, clamp(log2(1. + max(gDepth, 0.)) / log2(51.), 0., 1.));
}
`;

const VERT = /* glsl */ `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0., 1.); }`;

// Pass 2 (scene res): anisotropic Kuwahara with polynomial sector weights
// (Kyprianidis et al.). Strokes follow the local structure of the image, like a
// painter's brush following a form. Alpha carries the silhouette field the ink is cut from.
const KUWA = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uSrc;
uniform vec2 uSrcRes;
uniform float uRadius;
out vec4 outColor;

float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }

void main(){
  vec2 px = 1. / uSrcRes;
  vec2 uv = gl_FragCoord.xy * px;
  vec4 centre = texture(uSrc, uv);

  // structure tensor from a wide Sobel (2-texel spacing = smoother orientation)
  vec2 d = px * 2.;
  vec4 tl4 = texture(uSrc, uv + vec2(-d.x,  d.y)), tc4 = texture(uSrc, uv + vec2(0.,  d.y)), tr4 = texture(uSrc, uv + vec2(d.x,  d.y));
  vec4 ml4 = texture(uSrc, uv + vec2(-d.x, 0.)),                                             mr4 = texture(uSrc, uv + vec2(d.x, 0.));
  vec4 bl4 = texture(uSrc, uv + vec2(-d.x, -d.y)), bc4 = texture(uSrc, uv + vec2(0., -d.y)), br4 = texture(uSrc, uv + vec2(d.x, -d.y));
  vec3 tl = tl4.rgb, tc = tc4.rgb, tr = tr4.rgb, ml = ml4.rgb, mr = mr4.rgb, bl = bl4.rgb, bc = bc4.rgb, br = br4.rgb;
  vec3 sx = (tr + 2. * mr + br - tl - 2. * ml - bl) * .25;
  vec3 sy = (tl + 2. * tc + tr - bl - 2. * bc - br) * .25;
  float E = dot(sx, sx), F = dot(sx, sy), G = dot(sy, sy);
  float root = sqrt((E - G) * (E - G) + 4. * F * F);
  float l1 = .5 * (E + G + root), l2 = .5 * (E + G - root);
  vec2 tv = vec2(l1 - E, -F);
  vec2 t = length(tv) > 1e-6 ? normalize(tv) : vec2(0., 1.);
  float phi = -atan(t.y, t.x);
  float A = (l1 + l2) > 1e-6 ? (l1 - l2) / (l1 + l2) : 0.;

  float r = uRadius;
  float a = r * clamp((1. + A) / 1., .1, 2.);
  float b = r * clamp(1. / (1. + A), .1, 2.);
  float cp = cos(phi), sp = sin(phi);
  mat2 R = mat2(cp, -sp, sp, cp);
  mat2 SR = mat2(.5 / a, 0., 0., .5 / b) * R;
  int mx = int(sqrt(a * a * cp * cp + b * b * sp * sp));
  int my = int(sqrt(a * a * sp * sp + b * b * cp * cp));
  mx = min(mx, 7); my = min(my, 7);

  float zeta = 2. / r;
  float zc = .58;
  float sinz = sin(zc);
  float eta = (zeta + cos(zc)) / (sinz * sinz);

  vec4 m[8]; vec3 sq[8];
  for (int k = 0; k < 8; k++) { m[k] = vec4(0.); sq[k] = vec3(0.); }

  for (int y = -7; y <= 7; y++) {
    if (y < -my || y > my) continue;
    for (int x = -7; x <= 7; x++) {
      if (x < -mx || x > mx) continue;
      vec2 v = SR * vec2(float(x), float(y));
      if (dot(v, v) > .25) continue;
      vec3 c = clamp(texture(uSrc, uv + vec2(float(x), float(y)) * px).rgb, 0., 8.);
      float w[8];
      float sum = 0.;
      float vxx = zeta - eta * v.x * v.x, vyy = zeta - eta * v.y * v.y, z;
      z = max(0.,  v.y + vxx); w[0] = z * z; sum += w[0];
      z = max(0., -v.x + vyy); w[2] = z * z; sum += w[2];
      z = max(0., -v.y + vxx); w[4] = z * z; sum += w[4];
      z = max(0.,  v.x + vyy); w[6] = z * z; sum += w[6];
      vec2 u = .70710678 * vec2(v.x - v.y, v.x + v.y);
      vxx = zeta - eta * u.x * u.x; vyy = zeta - eta * u.y * u.y;
      z = max(0.,  u.y + vxx); w[1] = z * z; sum += w[1];
      z = max(0., -u.x + vyy); w[3] = z * z; sum += w[3];
      z = max(0., -u.y + vxx); w[5] = z * z; sum += w[5];
      z = max(0.,  u.x + vyy); w[7] = z * z; sum += w[7];
      float g = exp(-3.125 * dot(v, v)) / max(sum, 1e-6);
      for (int k = 0; k < 8; k++) {
        float wk = w[k] * g;
        m[k] += vec4(c * wk, wk);
        sq[k] += c * c * wk;
      }
    }
  }

  vec4 outc = vec4(0.);
  for (int k = 0; k < 8; k++) {
    if (m[k].w <= 0.) continue;
    vec3 mu = m[k].rgb / m[k].w;
    vec3 sv = abs(sq[k] / m[k].w - mu * mu);
    float sigma2 = sv.r + sv.g + sv.b;
    float wk = 1. / (1. + pow(8. * 1000. * sigma2, .5 * 8.));
    outc += vec4(mu * wk, wk);
  }
  vec3 col = outc.w > 0. ? outc.rgb / outc.w : centre.rgb;

  // silhouette field: depth discontinuities that persist across two scales, so one-pixel
  // noise never becomes a speck. Contours thin out and vanish with distance.
  float r1 = texture(uSrc, uv + vec2(px.x, 0.)).a, lf1 = texture(uSrc, uv - vec2(px.x, 0.)).a;
  float u1 = texture(uSrc, uv + vec2(0., px.y)).a, d1 = texture(uSrc, uv - vec2(0., px.y)).a;
  float e1 = max(abs(r1 - lf1), abs(u1 - d1));
  float e2 = max(abs(mr4.a - ml4.a), abs(tc4.a - bc4.a));
  float edge = smoothstep(.016, .065, min(e1, e2 * .8));
  float nearD = min(min(mr4.a, ml4.a), min(tc4.a, bc4.a));
  edge *= 1. - smoothstep(.5, .8, nearD);
  outColor = vec4(col, edge);
}`;

// Bloom: a small pyramid. uThresh > 0 on the first step keeps only light brighter than paper white.
const BLUR = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uSrc;
uniform sampler2D uAdd;
uniform vec2 uOut;        // target size
uniform vec2 uTexel;      // source texel size
uniform float uThresh;
uniform float uAddAmt;
uniform float uSpread;
out vec4 outColor;
void main(){
  vec2 uv = gl_FragCoord.xy / uOut;
  vec2 o = uTexel * uSpread;
  vec3 c = texture(uSrc, uv + vec2(-o.x, -o.y)).rgb + texture(uSrc, uv + vec2(o.x, -o.y)).rgb
         + texture(uSrc, uv + vec2(-o.x, o.y)).rgb + texture(uSrc, uv + vec2(o.x, o.y)).rgb;
  c *= .25;
  if (uThresh > 0.) {
    c = min(c, vec3(12.));
    float l = max(c.r, max(c.g, c.b));
    c *= smoothstep(uThresh * .7, uThresh * 1.8, l);
  }
  if (uAddAmt > 0.) c = (c + texture(uAdd, uv).rgb) * uAddAmt;
  outColor = vec4(c, 1.);
}`;

// Pass 3 (full res): the print. Brush daubs drag the paint, tones are pulled into flat
// printed steps with a halftone or engraved screen where they meet, ink is cut from the
// silhouette field with a hand's wobble, plates sit slightly out of register, and the big
// beats get a stark impact frame. Everything hand-made boils on twos and threes.
const POST = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uSrc;    // painted colour, silhouette field in alpha
uniform sampler2D uRaw;    // raw scene, depth in alpha
uniform sampler2D uBloom;
uniform sampler2D uOver;   // the 2D overlay (snow, sparks, swarm, captions), premultiplied
uniform float uOverOn;
uniform vec2 uSrcRes;
uniform vec2 uRes;
uniform float uPx;         // device pixels per CSS pixel
uniform float uTime;
// style
uniform vec3 uInkCol;
uniform float uInk;
uniform vec3 uAccent;
uniform vec4 uScreen;      // kind (0 dots, 1 engraved lines), cell (CSS px), angle, hardness
uniform vec4 uLook;        // tone, misregistration (CSS px), relief, bloom
uniform vec3 uGrade;       // saturation, contrast, interior line strength
// beats
uniform vec4 uBeat;        // impact frame 0..1, shake xy (uv), plate slip 0..1
uniform vec2 uBeatAt;      // uv the impact radiates from
// transition: the previous scene's last painting, carried into the next world
uniform sampler2D uFrom;
uniform float uTr;         // 0..1 progress, 1 = no transition
uniform vec2 uFocus;       // uv the camera flies into
uniform vec3 uTint;        // light at the reveal front
uniform float uRadial;     // 1 = bloom out of the focus, 0 = bleed along uFlow
uniform vec2 uFlow;        // direction paint drags and the front travels
out vec4 outColor;

const vec3 LUMA = vec3(.299, .587, .114);
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
float fbm4(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a * noise(p); p = p * 2.03 + 17.1; a *= .5; } return s / .9375; }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// One layer of brush daubs: jittered cells, each loaded with its own stroke direction.
// Returns (bristle height, weight, drag along the stroke).
vec4 daub(vec2 cp, float size, float seed, float boil){
  vec2 g = cp / size + seed;
  vec2 id = floor(g);
  vec2 fr = g - id - .5;
  float a = -.6 + 2.6 * (noise(id * .31 + seed) - .5) + (h21(id + seed) - .5) * .8;
  vec2 dir = vec2(cos(a), sin(a));
  vec2 q = vec2(dot(fr, dir), dot(fr, vec2(-dir.y, dir.x))) * size;
  float k = h21(id + seed * 3.) * 40.;
  float br = noise(vec2(q.x * .022 + k, q.y * .17 + k));              // a stroke: ~45 px long, ~6 px wide
  br = mix(br, noise(vec2(q.x * .022 + k + boil * 7.7, q.y * .17 - boil * 3.1)), .22);
  float fine = noise(vec2(q.x * .06 - k, q.y * .8 + k));              // bristles inside it
  float w = smoothstep(.74, .18, length(fr));
  w *= w; w *= w;                                                     // one daub wins: patches, not a weave
  return vec4(br * .8 + fine * .2, w, dir * (br - .5));
}

// tone screen threshold, 0 at the heart of a dot or line, 1 between them
float screenT(vec2 f, float kind, float cell, float ang){
  vec2 g = rot(ang) * f / cell;
  float dots = length(fract(g) - .5) * 1.4142;
  float ln = abs(fract(g.y + .12 * sin(g.x * .7)) - .5) * 2.;
  return mix(dots, ln, kind);
}
float screened(float x, float thr, float aa){ return smoothstep(thr - aa, thr + aa, x * (1. + 2. * aa) - aa); }

void main(){
  vec2 f = gl_FragCoord.xy;
  vec2 uv0 = f / uRes;
  vec2 asp = vec2(uRes.x / uRes.y, 1.);
  vec2 cp = f / uPx;                       // CSS px, so the hand is the same size on every display
  vec2 css = uRes / uPx;
  float threes = floor(uTime * 8.);
  float twos = floor(uTime * 12.);

  // handheld shake on the beats; a hair of zoom keeps the frame edges off screen
  float sk = max(abs(uBeat.y), abs(uBeat.z));
  vec2 uv = (uv0 - .5) * (1. - 2.5 * sk) + .5 + uBeat.yz;

  // brush: two overlapping layers of daubs
  vec4 da = daub(cp, 46., 0., threes), db = daub(cp + 23., 46., 5.3, threes);
  float wsum = da.y + db.y + 1e-4;
  float h = (da.x * da.y + db.x * db.y) / wsum;
  vec2 drag = (da.zw * da.y + db.zw * db.y) / wsum;
  vec2 uvD = uv + drag * 7. / css;

  // plates out of register: more with distance, toward the corners, and on the beats
  float depth = texture(uRaw, uv).a;
  float far = smoothstep(.7, 1., depth);
  vec2 rv = uv0 - .5;
  float trP = uTr < 1. ? sin(3.14159 * uTr) : 0.;
  float mis = uLook.y * (.4 + .9 * far + 4. * dot(rv, rv)) + 7. * uBeat.w + 5. * trP;
  vec2 mo = vec2(.92, -.38) * mis / css;
  vec3 c = vec3(texture(uSrc, uvD + mo).r, texture(uSrc, uvD).g, texture(uSrc, uvD - mo).b);
  vec3 bloom = texture(uBloom, uv).rgb;
  c += bloom * uLook.w;

  // ink: silhouettes from the depth field, interior lines from the painting itself,
  // both read through a wobble that is redrawn on threes
  vec2 wob = (vec2(noise(cp * .028 + threes * 5.1), noise(cp * .028 + 31. - threes * 3.7)) - .5) * 2.6 / css;
  vec2 ui = uv + wob;
  vec2 sp = 1. / uSrcRes;
  vec4 s0 = texture(uSrc, ui);
  vec4 sa = texture(uSrc, ui + sp * vec2(.95, .4)), sb = texture(uSrc, ui + sp * vec2(-.4, .95));
  vec4 sc = texture(uSrc, ui + sp * vec2(-.95, -.4)), sd = texture(uSrc, ui + sp * vec2(.4, -.95));
  float sil = s0.a * .36 + (sa.a + sb.a + sc.a + sd.a) * .16;
  // the same taps sharpen the upsampled paint: planes meet on an edge, not a ramp
  vec3 avg4 = (sa.rgb + sb.rgb + sc.rgb + sd.rgb) * .25;
  c += clamp(s0.rgb - avg4, -.35, .35) * 1.1 * (1. - far * .6);
  float lavg = dot(sa.rgb + sb.rgb + sc.rgb + sd.rgb, LUMA) * .25;
  float grad = (length(sa.rgb - sc.rgb) + length(sb.rgb - sd.rgb)) / (2. * lavg + .16);
  float inner = smoothstep(.34, .95, grad) * (1. - smoothstep(.9, 2.2, lavg)) * (1. - smoothstep(.55, .85, depth));
  float weight = noise(cp * .012 + 7.) * .7 + noise(cp * .05 + threes) * .3;      // the line swells and thins
  float th = mix(.42, .15, weight);
  float line = smoothstep(th, th + .09, sil);
  line = max(line, smoothstep(th + .12, th + .3, inner * .75) * uGrade.z);
  float ghost = smoothstep(th, th + .09, texture(uSrc, ui + mo * 2.5 + vec2(1.5, -1.) / css).a);   // the second plate's line

  // transition: the old painting is dragged along its flow while the new one is screened in
  if (uTr < 1.) {
    float pr = uTr * uTr * (3. - 2. * uTr);
    float r = length((uv0 - uFocus) * asp);
    float z = 1. + 2.2 * pr * pr * uRadial;
    vec2 swirl = (vec2(noise(uv0 * 4. + twos * .05), noise(uv0 * 4. + 9.7 - twos * .05)) - .5) * .07 * pr;
    vec2 ouv = uFocus + (uv0 - uFocus) / z - uFlow * pr * pr * .3 + swirl + drag * 7. / css;
    vec2 smear = (uFlow * .04 - (uv0 - uFocus) * .05 * uRadial) * pr;
    vec4 o1 = texture(uFrom, ouv + mo), o2 = texture(uFrom, ouv + smear - mo);
    vec3 oc = vec3(o1.r, mix(o1.g, o2.g, .5), o2.b);
    float oline = smoothstep(th, th + .09, mix(o1.a, o2.a, .5));
    // the front: dry-brush fingers, bloomed out of the focus or soaked along the flow
    vec2 along = length(uFlow) > .01 ? normalize(uFlow) : vec2(0., 1.);
    vec2 q = uv0 * asp;
    float finger = noise(vec2(dot(q, vec2(-along.y, along.x)) * 9., dot(q, along) * 1.3) + 3.);
    float ang = atan((uv0.y - uFocus.y), (uv0.x - uFocus.x) * asp.x);
    finger = mix(finger, noise(vec2(ang * 5., r * 1.1) + 3.), uRadial);
    float n = fbm4(q * 3.4 + uFlow * pr * 1.5) * .55 + finger * .45;
    float field = mix(n * 1.1 + dot(uv0 - .5, uFlow) * 1.3, r * 1.15 + n * .5, uRadial);
    float front = mix(mix(-.6, -.16, uRadial), 2.1, pr);
    float soft = smoothstep(front + .16, front - .16, field);
    float thr = screenT(f, 0., 13. * uPx, .7854);
    float m = mix(smoothstep(.35, .65, soft), screened(soft, thr, .09), .78);
    float ring = exp(-pow((field - front) / .04, 2.));
    c = mix(oc * (1. - .35 * pr), c, m);
    line = mix(oline, line, m);
    ghost *= m;
    c += uTint * ring * (.3 + .7 * smoothstep(.25, .75, n)) * 1.1 * (1. - pr * .6);
    c += uTint * .3 * sin(3.14159 * pr) * exp(-r * r * 6.) * uRadial;
  }

  // the overlay goes down before the print, so snow, sparks and the swarm are screened, inked
  // by the same plates and swallowed by the impact frames like everything else
  if (uOverOn > .5) {
    vec4 o0 = texture(uOver, uv);
    vec3 op = vec3(texture(uOver, uv + mo).r, o0.g, texture(uOver, uv - mo).b);
    float oa = max(o0.a, 1e-3);
    vec3 ocol = op / oa;
    c = c * (1. - o0.a) + ocol * ocol * 1.5 * o0.a;
  }

  // tone: pull the painting into flat printed steps; where two steps meet, a screen
  float l = max(dot(c, LUMA), 1e-5);
  float bands = 5.2;
  float v = sqrt(l) * bands;
  float fi = floor(v), ff = v - fi + (h - .5) * .2;
  float soft = smoothstep(.3, .7, ff);
  float cell = uScreen.y * uPx;
  float thr = screenT(f, uScreen.x, cell, uScreen.z);
  float st = mix(soft, screened(soft, thr, 1.3 / cell), uScreen.w);
  float vq = (fi + st) / bands;
  c *= mix(1., vq * vq / l, uLook.x * (1. - smoothstep(1.2, 3., l)));

  // impasto: thick paint catches a raking light, most where the paint is brightest
  float relief = clamp((dFdx(h) * .8 - dFdy(h) * .6) * uPx * 3.5, -1., 1.);
  c *= 1. + uLook.z * relief * (.35 + .65 * smoothstep(0., 1., sqrt(l)));
  c *= 1. + (h - .5) * .16 * uLook.z;

  // ink over paint; the second plate's line peeks out beside it
  c = mix(c, c * .45 + uAccent * (.25 + .5 * l), ghost * (1. - line) * .5 * uInk);
  c = mix(c, uInkCol + c * .06, line * uInk);

  // canvas weave and a dry-brush tooth
  float weave = (noise(f * vec2(.9, .12) / uPx * 1.5) + noise(f * vec2(.12, .9) / uPx * 1.5)) * .5;
  float tooth = noise(cp * .55 + 13.);
  c *= .95 + .07 * weave + .05 * (tooth - .5);
  // grade: cool lifted shadows, a touch more chroma, filmic shoulder
  float lg = dot(c, LUMA);
  c += vec3(-.004, .004, .012) * (1. - smoothstep(0., .25, lg));
  c = max(mix(vec3(lg), c, uGrade.x), 0.);
  c = aces(c * 1.05);
  c = mix(c, c * c * (3. - 2. * c), uGrade.y);
  // house grade: the darkest darks settle into the site's navy (#0F111D), never dead black
  float lo = dot(c, LUMA);
  c += vec3(.059, .067, .114) * (1. - smoothstep(0., .07, lo)) * .8;

  // impact frame: for a few drawings the world is only ink, paper and one colour
  if (uBeat.x > .01) {
    vec2 d = (uv0 - uBeatAt) * asp;
    float r = length(d), a = atan(d.y, d.x);
    float sp1 = noise(vec2(a * 46., twos * 3.1)), sp2 = noise(vec2(a * 13. + 5., twos * 1.7));
    // speed lines: thin wedges that start away from the hit and fatten toward the frame edge
    float wedge = smoothstep(.6, .68, sp1 * .6 + sp2 * .4 + (r - .6) * .24) * smoothstep(.14, .42, r + (sp2 - .5) * .3);
    float lit = lo + (h - .5) * .12;
    float hi = smoothstep(.36, .44, lit);
    float mid = screened(smoothstep(.09, .3, lit), screenT(f, 0., 9. * uPx, .6), .1);
    vec3 paper = vec3(1., .985, .94), black = vec3(.03, .03, .05);
    // the paper-white drawing: black shapes, the accent in the half-tones, black speed lines
    vec3 A = mix(black, mix(uAccent, paper, hi), mid);
    A = mix(A, black, max(wedge, line));
    // and its negative
    vec3 B = mix(paper, mix(uAccent, black, hi), mid);
    B = mix(B, paper, wedge * hi);
    B = mix(B, paper, line * hi);
    c = mix(c, uBeat.x > .7 ? A : B, smoothstep(.0, .35, uBeat.x));
  }

  vec2 q = uv0 - .5;
  c *= 1. - .5 * dot(q, q) * 1.6;
  c += (h21(f + fract(twos * .37) * 91.) - .5) * .028;
  outColor = vec4(c, 1.);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    console.error('[library] shader error', log, '\n', src.split('\n').map((l, i) => `${i + 1}: ${l}`).join('\n'));
    throw new Error(log || 'shader');
  }
  return sh;
}

function program(gl: WebGL2RenderingContext, fs: string) {
  const p = gl.createProgram()!;
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, 'aPos');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
  return p;
}

type RGB = [number, number, number];

// How a book is printed: its ink, its second plate, its tone screen.
export interface Style {
  ink: RGB;                 // line colour
  inkAmt: number;           // 0..1
  inner: number;            // interior line strength 0..1
  accent: RGB;              // the second plate: ghost line, impact frames
  screen: 0 | 1;            // 0 halftone dots, 1 engraved lines
  cell: number;             // screen pitch in CSS px
  angle: number;            // screen angle, radians
  hard: number;             // 0 soft tone steps .. 1 fully screened
  tone: number;             // 0..1 how far the painting is pulled into flat printed steps
  misreg: number;           // plate misregistration in CSS px
  relief: number;           // impasto strength
  bloom: number;
  sat: number;
  contrast: number;
}

export const HOUSE_STYLE: Style = {
  ink: [0.02, 0.018, 0.05], inkAmt: 0.85, inner: 0.6, accent: [0.7, 0.62, 1],
  screen: 0, cell: 5.5, angle: 0.52, hard: 0.7, tone: 0.4, misreg: 1, relief: 0.3, bloom: 0.5, sat: 1.12, contrast: 0.25,
};

// Momentary direction: impact frames, handheld shake, plates slipping.
export interface Beat {
  impact: number;           // 0..1, >.7 the paper-white drawing, then its negative, then gone
  at: [number, number];     // uv the impact radiates from
  shake: [number, number];  // uv offset
  slip: number;             // 0..1 extra misregistration
}

export interface PaintFrame {
  shader: string;           // scene() body source
  key: string;
  t: number;
  fade: number;
  v0?: [number, number, number, number];
  v1?: [number, number, number, number];
  mask?: HTMLCanvasElement | null;
  maskKey?: string;
  maskRect?: [number, number, number, number];
  style?: Style;
  beat?: Beat;
  overlay?: HTMLCanvasElement | null;   // the 2D particle layer, composited under the print
  trans?: Transition;       // how this scene arrives from the one before
}

export interface Transition {
  focus: [number, number];  // uv the camera flies into
  tint: [number, number, number];
  radial: number;           // 1 bloom from focus, 0 bleed along flow
  flow: [number, number];
  dur: number;              // seconds
}

const SCALE_DEFAULT = 0.42;
const SCALE_MAX = 0.8;
const SCALE_MIN = 0.28;
const SCALE_BLIND_MAX = 0.5;   // without a GPU timer, climb only this far by trial

export class Painter {
  gl: WebGL2RenderingContext;
  progs = new Map<string, WebGLProgram>();
  post: WebGLProgram;
  kuwa: WebGLProgram;
  blur: WebGLProgram;
  fboA: WebGLFramebuffer; texA: WebGLTexture;   // raw scene, reduced res
  fboB: WebGLFramebuffer; texB: WebGLTexture;   // painted, reduced res
  fboC: WebGLFramebuffer; texC: WebGLTexture;   // the previous scene's last painting, for transitions
  // bloom pyramid: three steps down, two back up
  bloomTex: WebGLTexture[] = []; bloomFbo: WebGLFramebuffer[] = []; bloomSize: [number, number][] = [];
  maskTex: WebGLTexture;
  overTex: WebGLTexture;
  maskKey = '';
  float = false;
  w = 1; h = 1; sw = 1; sh = 1; cssW = 1; cssH = 1;
  private lastKey = '';
  private tr: (Transition & { start: number }) | null = null;
  scale = SCALE_DEFAULT;    // scene resolution relative to the canvas; adapt() tunes it
  failed = false;
  broken = new Set<string>();
  private locs = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();

  constructor(public canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false });
    if (!gl) throw new Error('webgl2');
    this.gl = gl;
    // HDR targets so lights brighter than white survive to the tonemapper
    this.float = !!gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');
    this.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.post = program(gl, POST);
    this.kuwa = program(gl, KUWA);
    this.blur = program(gl, BLUR);
    this.texA = gl.createTexture()!; this.fboA = gl.createFramebuffer()!;
    this.texB = gl.createTexture()!; this.fboB = gl.createFramebuffer()!;
    this.texC = gl.createTexture()!; this.fboC = gl.createFramebuffer()!;
    for (let i = 0; i < 5; i++) { this.bloomTex.push(gl.createTexture()!); this.bloomFbo.push(gl.createFramebuffer()!); this.bloomSize.push([1, 1]); }
    this.overTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.overTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    this.maskTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }

  // Free GPU resources but keep the context: React StrictMode remounts on the same
  // canvas, and a lost context can't be revived.
  dispose() {
    const gl = this.gl;
    this.progs.forEach((p) => gl.deleteProgram(p));
    this.progs.clear();
    this.locs.clear();
    gl.deleteProgram(this.post); gl.deleteProgram(this.kuwa); gl.deleteProgram(this.blur);
    [this.texA, this.texB, this.texC, this.maskTex, this.overTex, ...this.bloomTex].forEach((t) => gl.deleteTexture(t));
    [this.fboA, this.fboB, this.fboC, ...this.bloomFbo].forEach((f) => gl.deleteFramebuffer(f));
    this.failed = true;
  }

  private u(p: WebGLProgram, name: string) {
    let m = this.locs.get(p);
    if (!m) { m = new Map(); this.locs.set(p, m); }
    let l = m.get(name);
    if (l === undefined) { l = this.gl.getUniformLocation(p, name); m.set(name, l); }
    return l;
  }

  private target(tex: WebGLTexture, fbo: WebGLFramebuffer, w = this.sw, h = this.sh) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (this.float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && this.float) {
      this.float = false;
      this.target(tex, fbo, w, h);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  resize(cssW: number, cssH: number, dpr: number) {
    const scale = Math.min(dpr, 1.5);
    this.cssW = cssW; this.cssH = cssH;
    this.w = Math.round(cssW * scale); this.h = Math.round(cssH * scale);
    this.canvas.width = this.w; this.canvas.height = this.h;
    this.retarget();
  }

  // Scene + paint run at reduced resolution; the print pass on top is full resolution,
  // so the line, the screen and the brush stay crisp whatever the scene costs.
  private retarget() {
    this.sw = Math.max(2, Math.round(this.w * this.scale)); this.sh = Math.max(2, Math.round(this.h * this.scale));
    this.target(this.texA, this.fboA);
    this.target(this.texB, this.fboB);
    // the outgoing painting keeps its own size: sampled by uv, never resized mid-transition
    if (!this.tr) this.target(this.texC, this.fboC);
    // bloom: 1/2, 1/4, 1/8 down, then 1/4 and 1/2 back up
    const sizes = [2, 4, 8, 4, 2];
    for (let i = 0; i < 5; i++) {
      const w = Math.max(2, Math.round(this.sw / sizes[i])), h = Math.max(2, Math.round(this.sh / sizes[i]));
      this.bloomSize[i] = [w, h];
      this.target(this.bloomTex[i], this.bloomFbo[i], w, h);
    }
  }

  // Adaptive resolution. Where the GPU will say how long the passes took
  // (EXT_disjoint_timer_query_webgl2) the scene resolution is set from that directly:
  // cost is proportional to pixels, so the right scale is a square root away, and a
  // strong GPU paints at up to twice the default detail with no trial and error.
  // Everywhere else, and always as a backstop, real frame times trade resolution for a
  // steady frame rate. Each scene remembers its own scale and the ceiling it hit.
  private ema = 16;
  private calm = 0;
  private lastChange = 0;
  private adaptKey = '';
  private scales = new Map<string, number>();
  private ceilings = new Map<string, number>();
  private timer: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null = null;
  private query: { q: WebGLQuery; part: 0 | 1; scale: number; key: string } | null = null;
  private part: 0 | 1 = 0;
  private frameNo = 0;
  private sceneMs = 0;      // scene + paint + bloom at the measured scale
  private postMs = 0;       // the print pass, fixed cost
  private timed = 0;        // good samples for the current scene
  private static BUDGET_MS = 11.5;   // of a 16.7 ms frame; a 120 Hz display settles at a steady 60

  private readTimer() {
    const gl = this.gl, job = this.query;
    if (!job || !this.timer) return;
    if (!gl.getQueryParameter(job.q, gl.QUERY_RESULT_AVAILABLE)) return;
    const disjoint = gl.getParameter(this.timer.GPU_DISJOINT_EXT);
    const ms = (gl.getQueryParameter(job.q, gl.QUERY_RESULT) as number) / 1e6;
    gl.deleteQuery(job.q);
    this.query = null;
    if (disjoint || !(ms > 0) || ms > 500 || job.key !== this.adaptKey) return;
    if (job.part === 1) { this.postMs = this.postMs ? this.postMs + (ms - this.postMs) * 0.3 : ms; return; }
    // normalise to the cost at scale 1 so samples taken at different scales agree
    const unit = ms / (job.scale * job.scale);
    this.sceneMs = this.timed ? this.sceneMs + (unit - this.sceneMs) * 0.3 : unit;
    this.timed++;
  }

  adapt(key: string, dtMs: number, now: number) {
    if (key !== this.adaptKey) {
      if (this.adaptKey) this.scales.set(this.adaptKey, this.scale);
      this.adaptKey = key;
      this.ema = 16; this.calm = 0; this.lastChange = now; this.timed = 0; this.sceneMs = 0;
      this.setScale(this.scales.get(key) ?? SCALE_DEFAULT);
      return;
    }
    if (dtMs > 120 || !this.progs.has(key)) return;   // stalls, hidden tabs, still compiling
    this.ema += (dtMs - this.ema) * 0.08;
    const ceiling = this.ceilings.get(key) ?? SCALE_MAX;
    // backstop: frames are really arriving late, whatever any timer says
    if (this.ema > 21 && now - this.lastChange > 600 && this.scale > SCALE_MIN) {
      this.ceilings.set(key, Math.max(SCALE_MIN, this.scale * 0.94));
      this.setScale(Math.max(SCALE_MIN, this.scale * 0.85));
      this.lastChange = now; this.calm = 0; this.ema = 17;
      return;
    }
    // a timer that reports implausibly little for a raymarcher is not measuring the GPU
    const trusted = this.timed >= 3 && this.sceneMs * this.scale * this.scale > 0.25;
    if (trusted) {
      const room = Math.max(2, Painter.BUDGET_MS - this.postMs);
      const ideal = Math.max(SCALE_MIN, Math.min(ceiling, Math.sqrt(room / this.sceneMs)));
      const ratio = ideal / this.scale;
      if ((ratio > 1.07 || ratio < 0.93) && now - this.lastChange > 500) {
        this.setScale(this.scale * Math.max(0.75, Math.min(1.3, ratio)));
        this.lastChange = now; this.ema = Math.min(this.ema, 17);
      }
      return;
    }
    if (this.ema < 17.5) {
      this.calm += dtMs;
      if (this.calm > 4000 && this.scale < Math.min(ceiling, SCALE_BLIND_MAX) - 0.005) {
        this.setScale(Math.min(ceiling, SCALE_BLIND_MAX, this.scale * 1.08));
        this.lastChange = now; this.calm = 0;
      }
    } else this.calm = 0;
  }
  setScale(s: number) {
    if (Math.abs(s - this.scale) < 0.005 || this.failed) return;
    this.scale = s;
    this.retarget();
  }

  // Scene programs compile asynchronously (KHR_parallel_shader_compile) so heavy
  // raymarchers never freeze the page; a scene shows navy until its program is ready.
  private pending = new Map<string, { p: WebGLProgram; vs: WebGLShader; fs: WebGLShader; src: string }>();
  private parallel: { COMPLETION_STATUS_KHR: number } | null = null;

  private start(key: string, body: string) {
    if (this.progs.has(key) || this.pending.has(key) || this.broken.has(key)) return;
    const gl = this.gl;
    this.parallel ??= gl.getExtension('KHR_parallel_shader_compile');
    const src = PRELUDE + body;
    const vs = gl.createShader(gl.VERTEX_SHADER)!;
    gl.shaderSource(vs, VERT); gl.compileShader(vs);
    const fs = gl.createShader(gl.FRAGMENT_SHADER)!;
    gl.shaderSource(fs, src); gl.compileShader(fs);
    const p = gl.createProgram()!;
    gl.attachShader(p, vs); gl.attachShader(p, fs);
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    this.pending.set(key, { p, vs, fs, src });
  }

  private ready(key: string, body: string): WebGLProgram | null {
    const done = this.progs.get(key);
    if (done) return done;
    this.start(key, body);
    const job = this.pending.get(key);
    if (!job) return null;
    const gl = this.gl;
    if (this.parallel && !gl.getProgramParameter(job.p, this.parallel.COMPLETION_STATUS_KHR)) return null;
    this.pending.delete(key);
    if (!gl.getProgramParameter(job.p, gl.LINK_STATUS)) {
      console.error('[library] shader error', key, gl.getShaderInfoLog(job.fs) || gl.getProgramInfoLog(job.p));
      this.broken.add(key);
      return null;
    }
    this.progs.set(key, job.p);
    return job.p;
  }

  // Kick off every scene's compile up front, in show order.
  warm(list: { key: string; shader: string }[]) {
    for (const s of list) this.start(s.key, s.shader);
  }

  isReady(key: string, body: string) { return !!this.ready(key, body); }

  private uploadMask(f: PaintFrame) {
    if (!f.mask || f.maskKey === this.maskKey) return;
    const gl = this.gl;
    this.maskKey = f.maskKey || '';
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f.mask);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  private blurPass(src: WebGLTexture, srcSize: [number, number], dst: number, thresh: number, add: WebGLTexture | null, spread: number) {
    const gl = this.gl, p = this.blur;
    const [w, h] = this.bloomSize[dst];
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomFbo[dst]);
    gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src);
    gl.uniform1i(this.u(p, 'uSrc'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, add ?? src);
    gl.uniform1i(this.u(p, 'uAdd'), 1);
    gl.uniform2f(this.u(p, 'uOut'), w, h);
    gl.uniform2f(this.u(p, 'uTexel'), 1 / srcSize[0], 1 / srcSize[1]);
    gl.uniform1f(this.u(p, 'uThresh'), thresh);
    gl.uniform1f(this.u(p, 'uAddAmt'), add ? 0.5 : 0);
    gl.uniform1f(this.u(p, 'uSpread'), spread);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
  }

  draw(f: PaintFrame, time: number) {
    const gl = this.gl;
    const p = this.failed || this.broken.has(f.key) ? null : this.ready(f.key, f.shader);
    if (!p) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.w, this.h);
      gl.clearColor(0.059, 0.067, 0.114, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return;
    }
    if (f.key !== this.lastKey) {
      // keep the outgoing painting (texB) as the transition source; paint the new scene into a fresh buffer
      if (this.lastKey && f.trans) {
        [this.texB, this.texC] = [this.texC, this.texB];
        [this.fboB, this.fboC] = [this.fboC, this.fboB];
        this.target(this.texB, this.fboB);
        this.tr = { ...f.trans, start: time };
      } else this.tr = null;
      this.lastKey = f.key;
    }
    try {
      this.uploadMask(f);
      const st = f.style ?? HOUSE_STYLE;
      // every fourth frame one half of the pipeline is timed: the scaled passes, then the print
      this.readTimer();
      this.frameNo++;
      const timing = !!this.timer && !this.query && this.frameNo % 4 === 0;
      const part = this.part;
      const begin = (which: 0 | 1) => {
        if (!timing || part !== which) return;
        const q = gl.createQuery();
        if (!q) return;
        gl.beginQuery(this.timer!.TIME_ELAPSED_EXT, q);
        this.query = { q, part: which, scale: this.scale, key: f.key };
      };
      const end = (which: 0 | 1) => {
        if (!timing || part !== which || !this.query) return;
        gl.endQuery(this.timer!.TIME_ELAPSED_EXT);
        this.part = which === 0 ? 1 : 0;
      };
      begin(0);
      // 1. scene
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboA);
      gl.viewport(0, 0, this.sw, this.sh);
      gl.useProgram(p);
      gl.uniform2f(this.u(p, 'uRes'), this.sw, this.sh);
      gl.uniform2f(this.u(p, 'uCss'), this.cssW, this.cssH);
      gl.uniform1f(this.u(p, 'uT'), f.t);
      gl.uniform1f(this.u(p, 'uFade'), f.fade);
      gl.uniform4fv(this.u(p, 'uV0'), f.v0 || [0, 0, 0, 0]);
      gl.uniform4fv(this.u(p, 'uV1'), f.v1 || [0, 0, 0, 0]);
      gl.uniform4fv(this.u(p, 'uMaskRect'), f.maskRect || [0, 0, 1, 1]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
      gl.uniform1i(this.u(p, 'uMask'), 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 2. anisotropic Kuwahara + silhouette field
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboB);
      gl.useProgram(this.kuwa);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texA);
      gl.uniform1i(this.u(this.kuwa, 'uSrc'), 0);
      gl.uniform2f(this.u(this.kuwa, 'uSrcRes'), this.sw, this.sh);
      gl.uniform1f(this.u(this.kuwa, 'uRadius'), Math.max(2.5, Math.min(5, this.sh / 160)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 3. bloom pyramid from the raw scene's light
      if (st.bloom > 0) {
        gl.useProgram(this.blur);
        const S = this.bloomSize;
        this.blurPass(this.texA, [this.sw, this.sh], 0, 1.0, null, 1);
        this.blurPass(this.bloomTex[0], S[0], 1, 0, null, 1);
        this.blurPass(this.bloomTex[1], S[1], 2, 0, null, 1);
        this.blurPass(this.bloomTex[2], S[2], 3, 0, this.bloomTex[1], 0.75);
        this.blurPass(this.bloomTex[3], S[3], 4, 0, this.bloomTex[0], 0.75);
      }

      end(0);

      // 4. the print: brush, tone screen, ink, register, grade
      begin(1);
      const v = this.post;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.w, this.h);
      gl.useProgram(v);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texB);
      gl.uniform1i(this.u(v, 'uSrc'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.texA);
      gl.uniform1i(this.u(v, 'uRaw'), 1);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, this.bloomTex[4]);
      gl.uniform1i(this.u(v, 'uBloom'), 3);
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, this.overTex);
      const ov = f.overlay && f.overlay.width > 1 ? f.overlay : null;
      if (ov) {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ov);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      }
      gl.uniform1i(this.u(v, 'uOver'), 4);
      gl.uniform1f(this.u(v, 'uOverOn'), ov ? 1 : 0);
      gl.uniform2f(this.u(v, 'uSrcRes'), this.sw, this.sh);
      gl.uniform2f(this.u(v, 'uRes'), this.w, this.h);
      gl.uniform1f(this.u(v, 'uPx'), this.w / Math.max(1, this.cssW));
      gl.uniform1f(this.u(v, 'uTime'), time);
      gl.uniform3fv(this.u(v, 'uInkCol'), st.ink);
      gl.uniform1f(this.u(v, 'uInk'), st.inkAmt);
      gl.uniform3fv(this.u(v, 'uAccent'), st.accent);
      gl.uniform4f(this.u(v, 'uScreen'), st.screen, st.cell, st.angle, st.hard);
      gl.uniform4f(this.u(v, 'uLook'), st.tone, st.misreg, st.relief, st.bloom);
      gl.uniform3f(this.u(v, 'uGrade'), st.sat, st.contrast, st.inner);
      const b = f.beat;
      gl.uniform4f(this.u(v, 'uBeat'), b?.impact ?? 0, b?.shake[0] ?? 0, b?.shake[1] ?? 0, b?.slip ?? 0);
      gl.uniform2f(this.u(v, 'uBeatAt'), b?.at[0] ?? 0.5, b?.at[1] ?? 0.5);
      const tr = this.tr, pr = tr ? (time - tr.start) / tr.dur : 1;
      if (tr && (pr >= 1 || pr < 0)) this.tr = null;
      gl.uniform1f(this.u(v, 'uTr'), tr ? Math.min(1, Math.max(0, pr)) : 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.texC);
      gl.uniform1i(this.u(v, 'uFrom'), 2);
      if (tr) {
        gl.uniform2f(this.u(v, 'uFocus'), tr.focus[0], tr.focus[1]);
        gl.uniform3f(this.u(v, 'uTint'), tr.tint[0], tr.tint[1], tr.tint[2]);
        gl.uniform1f(this.u(v, 'uRadial'), tr.radial);
        gl.uniform2f(this.u(v, 'uFlow'), tr.flow[0], tr.flow[1]);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      end(1);
      gl.activeTexture(gl.TEXTURE0);
    } catch (e) {
      this.broken.add(f.key);
      console.error('[library] scene shader failed', f.key, e);
    }
  }
}
