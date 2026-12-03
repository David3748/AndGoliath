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

// Pass 2 (half res): anisotropic Kuwahara with polynomial sector weights
// (Kyprianidis et al.). Strokes follow the local structure of the image, like a
// painter's brush following a form. Alpha (depth) passes through.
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
  vec3 tl = texture(uSrc, uv + vec2(-d.x,  d.y)).rgb, tc = texture(uSrc, uv + vec2(0.,  d.y)).rgb, tr = texture(uSrc, uv + vec2(d.x,  d.y)).rgb;
  vec3 ml = texture(uSrc, uv + vec2(-d.x, 0.)).rgb,                                            mr = texture(uSrc, uv + vec2(d.x, 0.)).rgb;
  vec3 bl = texture(uSrc, uv + vec2(-d.x, -d.y)).rgb, bc = texture(uSrc, uv + vec2(0., -d.y)).rgb, br = texture(uSrc, uv + vec2(d.x, -d.y)).rgb;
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
  outColor = vec4(col, centre.a);
}`;

// Pass 3 (full res): ink outlines from depth, canvas tooth, grading, ACES, grain.
const POST = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uSrc;    // painted (kuwahara) colour + depth in alpha
uniform sampler2D uRaw;    // raw scene (for depth edges)
uniform vec2 uSrcRes;
uniform vec2 uRes;
uniform float uTime;
uniform float uPaint;
uniform float uInk;
// transition: the previous scene's last painting, carried into the next world
uniform sampler2D uFrom;
uniform float uTr;         // 0..1 progress, 1 = no transition
uniform vec2 uFocus;       // uv the camera flies into
uniform vec3 uTint;        // light at the reveal front
uniform float uRadial;     // 1 = bloom out of the focus, 0 = bleed along uFlow
uniform vec2 uFlow;        // direction paint drags and the front travels
out vec4 outColor;

float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
float fbm4(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a * noise(p); p = p * 2.03 + 17.1; a *= .5; } return s / .9375; }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 raw = texture(uRaw, uv).rgb;
  vec3 c = mix(raw, texture(uSrc, uv).rgb, uPaint);

  // ink: depth discontinuities, with a hand-drawn wobble in width
  vec2 px = 1. / uSrcRes;
  float wob = .8 + .5 * noise(gl_FragCoord.xy * .05);
  vec2 o = px * wob;
  float r1 = texture(uRaw, uv + vec2(o.x, 0.)).a, l1 = texture(uRaw, uv - vec2(o.x, 0.)).a;
  float u1 = texture(uRaw, uv + vec2(0., o.y)).a, d1 = texture(uRaw, uv - vec2(0., o.y)).a;
  float r2 = texture(uRaw, uv + vec2(o.x * 2.5, 0.)).a, l2 = texture(uRaw, uv - vec2(o.x * 2.5, 0.)).a;
  float u2 = texture(uRaw, uv + vec2(0., o.y * 2.5)).a, d2 = texture(uRaw, uv - vec2(0., o.y * 2.5)).a;
  float e1 = max(abs(r1 - l1), abs(u1 - d1));
  float e2 = max(abs(r2 - l2), abs(u2 - d2));
  // a line must persist across two scales, so one-pixel noise never becomes a speck
  float edge = smoothstep(.02, .07, min(e1, e2 * .8));
  // atmospheric: contours thin out and vanish with distance, like a painter's line
  float nearD = min(min(r2, l2), min(u2, d2));
  edge *= 1. - smoothstep(.5, .8, nearD);
  vec3 ink = c * vec3(.3, .28, .42);
  c = mix(c, ink, edge * uInk * .7);

  if (uTr < 1.) {
    float pr = uTr * uTr * (3. - 2. * uTr);
    vec2 asp = vec2(uRes.x / uRes.y, 1.);
    float r = length((uv - uFocus) * asp);
    // the old painting: the camera pushes into the focus while wet paint drags along the flow
    float z = 1. + 2.2 * pr * pr * uRadial;
    vec2 swirl = (vec2(noise(uv * 4. + uTime * .4), noise(uv * 4. + 9.7 - uTime * .4)) - .5) * .07 * pr;
    vec2 ouv = uFocus + (uv - uFocus) / z - uFlow * pr * pr * .3 + swirl;
    vec3 oc = texture(uFrom, ouv).rgb;
    // streak it along the drag, like a brush pulled through
    oc = mix(oc, texture(uFrom, ouv + (uFlow * .04 - (uv - uFocus) * .05 * uRadial) * pr).rgb, .5);
    // the reveal front: a ragged field of paint, bloomed from the focus or soaked along the flow
    float n = fbm4(uv * asp * 3.4 + uFlow * pr * 1.5 + uTime * .05);
    float field = mix(n * 1.1 + dot(uv - .5, uFlow) * 1.3, r * 1.15 + n * .5, uRadial);
    float front = mix(mix(-.55, -.12, uRadial), 2.05, pr);
    float m = smoothstep(front + .05, front - .07, field);
    float ring = exp(-pow((field - front) / .045, 2.));
    // the new world arrives from a little closer, settling as it lands
    c = mix(oc * (1. - .35 * pr), c, m);
    c += uTint * ring * smoothstep(.25, .75, n) * 2. * (1. - pr * .6);
    c += uTint * .3 * sin(3.14159 * pr) * exp(-r * r * 6.) * uRadial;
  }

  // canvas weave and a dry-brush tooth
  vec2 f = gl_FragCoord.xy;
  float weave = (noise(f * vec2(.9, .12)) + noise(f * vec2(.12, .9))) * .5;
  float tooth = noise(f * .35 + 13.);
  c *= .94 + .08 * weave + .05 * (tooth - .5);
  // grade: cool lifted shadows, warm highlights
  float l = dot(c, vec3(.299, .587, .114));
  c += vec3(-.004, .004, .012) * (1. - smoothstep(0., .25, l));
  c = aces(c * 1.05);
  // house grade: the darkest darks settle into the site's navy (#0F111D), never dead black
  float lo = dot(c, vec3(.299, .587, .114));
  c += vec3(.059, .067, .114) * (1. - smoothstep(0., .07, lo)) * .8;
  vec2 q = uv - .5;
  c *= 1. - .5 * dot(q, q) * 1.6;
  c += (h21(f + fract(uTime * 7.) * 91.) - .5) * .024;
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
  paint?: number;           // Kuwahara strength 0..1
  ink?: number;             // depth-edge outline strength 0..1
  trans?: Transition;       // how this scene arrives from the one before
}

export interface Transition {
  focus: [number, number];  // uv the camera flies into
  tint: [number, number, number];
  radial: number;           // 1 bloom from focus, 0 bleed along flow
  flow: [number, number];
  dur: number;              // seconds
}

export class Painter {
  gl: WebGL2RenderingContext;
  progs = new Map<string, WebGLProgram>();
  post: WebGLProgram;
  kuwa: WebGLProgram;
  fboA: WebGLFramebuffer; texA: WebGLTexture;   // raw scene, half res
  fboB: WebGLFramebuffer; texB: WebGLTexture;   // painted, half res
  fboC: WebGLFramebuffer; texC: WebGLTexture;   // the previous scene's last painting, for transitions
  maskTex: WebGLTexture;
  maskKey = '';
  float = false;
  w = 1; h = 1; sw = 1; sh = 1; cssW = 1; cssH = 1;
  private lastKey = '';
  private tr: (Transition & { start: number }) | null = null;
  scale = 0.42;             // scene resolution relative to the canvas; adapt() tunes it
  failed = false;
  broken = new Set<string>();

  constructor(public canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false });
    if (!gl) throw new Error('webgl2');
    this.gl = gl;
    // HDR targets so lights brighter than white survive to the tonemapper
    this.float = !!gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.post = program(gl, POST);
    this.kuwa = program(gl, KUWA);
    this.texA = gl.createTexture()!; this.fboA = gl.createFramebuffer()!;
    this.texB = gl.createTexture()!; this.fboB = gl.createFramebuffer()!;
    this.texC = gl.createTexture()!; this.fboC = gl.createFramebuffer()!;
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
    gl.deleteProgram(this.post); gl.deleteProgram(this.kuwa);
    [this.texA, this.texB, this.texC, this.maskTex].forEach((t) => gl.deleteTexture(t));
    [this.fboA, this.fboB, this.fboC].forEach((f) => gl.deleteFramebuffer(f));
    this.failed = true;
  }

  private target(tex: WebGLTexture, fbo: WebGLFramebuffer) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (this.float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, this.sw, this.sh, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.sw, this.sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && this.float) {
      this.float = false;
      this.target(tex, fbo);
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

  // Scene + paint run at reduced resolution; the brushwork hides it and saves the GPU.
  private retarget() {
    this.sw = Math.max(2, Math.round(this.w * this.scale)); this.sh = Math.max(2, Math.round(this.h * this.scale));
    this.target(this.texA, this.fboA);
    this.target(this.texB, this.fboB);
  }

  // Adaptive resolution: watch real frame times and trade scene resolution for a
  // steady frame rate. Each scene remembers its own scale.
  private ema = 16;
  private calm = 0;
  private lastChange = 0;
  private adaptKey = '';
  private scales = new Map<string, number>();
  adapt(key: string, dtMs: number, now: number) {
    if (key !== this.adaptKey) {
      if (this.adaptKey) this.scales.set(this.adaptKey, this.scale);
      this.adaptKey = key;
      this.ema = 16; this.calm = 0; this.lastChange = now;
      this.setScale(this.scales.get(key) ?? 0.42);
      return;
    }
    if (dtMs > 120 || !this.progs.has(key)) return;   // stalls, hidden tabs, still compiling
    this.ema += (dtMs - this.ema) * 0.08;
    if (this.ema > 21 && now - this.lastChange > 600 && this.scale > 0.28) {
      this.setScale(Math.max(0.28, this.scale * 0.85));
      this.lastChange = now; this.calm = 0; this.ema = 17;
    } else if (this.ema < 17.5) {
      this.calm += dtMs;
      if (this.calm > 4000 && this.scale < 0.42) {
        this.setScale(Math.min(0.42, this.scale * 1.08));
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
      // 1. scene
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboA);
      gl.viewport(0, 0, this.sw, this.sh);
      gl.useProgram(p);
      const u = (n: string) => gl.getUniformLocation(p, n);
      gl.uniform2f(u('uRes'), this.sw, this.sh);
      gl.uniform2f(u('uCss'), this.cssW, this.cssH);
      gl.uniform1f(u('uT'), f.t);
      gl.uniform1f(u('uFade'), f.fade);
      gl.uniform4fv(u('uV0'), f.v0 || [0, 0, 0, 0]);
      gl.uniform4fv(u('uV1'), f.v1 || [0, 0, 0, 0]);
      gl.uniform4fv(u('uMaskRect'), f.maskRect || [0, 0, 1, 1]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
      gl.uniform1i(u('uMask'), 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 2. anisotropic Kuwahara
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboB);
      gl.useProgram(this.kuwa);
      const k = (n: string) => gl.getUniformLocation(this.kuwa, n);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texA);
      gl.uniform1i(k('uSrc'), 0);
      gl.uniform2f(k('uSrcRes'), this.sw, this.sh);
      gl.uniform1f(k('uRadius'), Math.max(2.5, Math.min(5, this.sh / 160)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 3. ink, canvas, grade
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.w, this.h);
      gl.useProgram(this.post);
      const v = (n: string) => gl.getUniformLocation(this.post, n);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texB);
      gl.uniform1i(v('uSrc'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.texA);
      gl.uniform1i(v('uRaw'), 1);
      gl.uniform2f(v('uSrcRes'), this.sw, this.sh);
      gl.uniform2f(v('uRes'), this.w, this.h);
      gl.uniform1f(v('uTime'), time);
      gl.uniform1f(v('uPaint'), f.paint ?? 1);
      gl.uniform1f(v('uInk'), f.ink ?? 1);
      const tr = this.tr, pr = tr ? (time - tr.start) / tr.dur : 1;
      if (tr && (pr >= 1 || pr < 0)) this.tr = null;
      gl.uniform1f(v('uTr'), tr ? Math.min(1, Math.max(0, pr)) : 1);
      if (tr) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, this.texC);
        gl.uniform1i(v('uFrom'), 2);
        gl.uniform2f(v('uFocus'), tr.focus[0], tr.focus[1]);
        gl.uniform3f(v('uTint'), tr.tint[0], tr.tint[1], tr.tint[2]);
        gl.uniform1f(v('uRadial'), tr.radial);
        gl.uniform2f(v('uFlow'), tr.flow[0], tr.flow[1]);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
    } catch (e) {
      this.broken.add(f.key);
      console.error('[library] scene shader failed', f.key, e);
    }
  }
}
