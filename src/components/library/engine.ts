// The Library: one pool of dust that becomes every scene.
// Particles chase per-scene targets, so transitions between books are morphs, not cuts.

export interface G {
  ctx: CanvasRenderingContext2D;
  W: number; H: number; S: number; cx: number; cy: number; dpr: number;
  N: number;
  lastScene?: string;
  x: Float32Array; y: Float32Array; px: Float32Array; py: Float32Array;
  tx: Float32Array; ty: Float32Array;
  sz: Float32Array; tsz: Float32Array; al: Float32Array; tal: Float32Array;
  cr: Float32Array; cg: Float32Array; cb: Float32Array;
  tr: Float32Array; tg: Float32Array; tb: Float32Array;
  r1: Float32Array; r2: Float32Array; r3: Float32Array; r4: Float32Array;
  cache: Map<string, Float32Array>;
  reduced: boolean;
  ptr?: { x: number; y: number; a: number };   // the viewer's pointer in CSS px, strength 0..1
}

export interface Scene {
  id: string;
  title?: string;
  author?: string;
  duration: number;
  trail: number;   // 0 clears every frame, closer to 1 leaves long trails
  streak: number;  // velocity streak length multiplier
  blend?: 'lighter' | 'source-over'; // dark particles (a swarm) need source-over
  hold?: boolean;  // last scene: fade in, never out
  accent?: string; // the book's second plate, for its title card
  box?: { text: string; from: number; to: number }; // a comic caption box, scene-local seconds
  assign(g: G, t: number): void;
  back?(g: G, t: number, fade: number): void;
  front?(g: G, t: number, fade: number): void;
}

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smooth = (a: number, b: number, v: number) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
export const lerp = (a: number, b: number, w: number) => a + (b - a) * w;
export const mod = (v: number, m: number) => ((v % m) + m) % m;

export const IVORY: [number, number, number] = [236, 228, 214];

const mulberry = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export function createG(canvas: HTMLCanvasElement, N: number, reduced: boolean): G {
  const ctx = canvas.getContext('2d')!;
  const f = () => new Float32Array(N);
  const rand = mulberry(1878);
  const g: G = {
    ctx, W: 1, H: 1, S: 1, cx: 0, cy: 0, dpr: 1, N,
    x: f(), y: f(), px: f(), py: f(), tx: f(), ty: f(),
    sz: f(), tsz: f(), al: f(), tal: f(),
    cr: f(), cg: f(), cb: f(), tr: f(), tg: f(), tb: f(),
    r1: f(), r2: f(), r3: f(), r4: f(),
    cache: new Map(), reduced,
  };
  for (let i = 0; i < N; i++) {
    g.r1[i] = rand(); g.r2[i] = rand(); g.r3[i] = rand(); g.r4[i] = rand();
    g.cr[i] = IVORY[0]; g.cg[i] = IVORY[1]; g.cb[i] = IVORY[2];
    g.sz[i] = 1;
  }
  return g;
}

// maxDpr 1 when the canvas is only a texture for the print pass: cheap to upload, and the
// print's own resolution carries the detail.
export function resize(g: G, canvas: HTMLCanvasElement, maxDpr = 2) {
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const W = canvas.clientWidth || window.innerWidth, H = canvas.clientHeight || window.innerHeight;
  const first = g.W === 1;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  Object.assign(g, { W, H, dpr, S: Math.min(W, H), cx: W / 2, cy: H / 2 });
  g.cache.clear();
  if (first) {
    for (let i = 0; i < g.N; i++) {
      g.x[i] = g.px[i] = g.r1[i] * W;
      g.y[i] = g.py[i] = g.r2[i] * H;
    }
  }
  g.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.ctx.clearRect(0, 0, W, H);
}

export function set(
  g: G, i: number, x: number, y: number, size: number, alpha: number,
  r: number, gg: number, b: number,
) {
  g.tx[i] = x; g.ty[i] = y; g.tsz[i] = size; g.tal[i] = alpha;
  g.tr[i] = r; g.tg[i] = gg; g.tb[i] = b;
}

// Slow ambient dust: what particles do when a scene doesn't need them.
export function dust(g: G, i: number, t: number, amp = 1) {
  const x = g.r1[i] * g.W + Math.sin(t * 0.07 + g.r3[i] * 20) * 40;
  const y = g.r2[i] * g.H + Math.cos(t * 0.05 + g.r4[i] * 20) * 30;
  set(g, i, x, y, 0.6 + g.r3[i] * 0.9, (0.04 + 0.1 * g.r4[i]) * amp, IVORY[0], IVORY[1], IVORY[2]);
}

// Rasterize a shape offscreen and return its filled pixels as shuffled points,
// centred on the canvas middle (w/2, h/2).
export function shape(
  g: G, key: string, w: number, h: number,
  paint: (c: CanvasRenderingContext2D, w: number, h: number) => void, step = 2,
): Float32Array {
  w = Math.max(4, Math.round(w)); h = Math.max(4, Math.round(h));
  const k = `${key}:${w}x${h}:${step}`;
  const hit = g.cache.get(k);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.fillStyle = '#fff'; x.strokeStyle = '#fff';
  paint(x, w, h);
  const d = x.getImageData(0, 0, w, h).data;
  const rand = mulberry(key.length * 7919 + w);
  const pts: number[] = [];
  for (let yy = 0; yy < h; yy += step) {
    for (let xx = 0; xx < w; xx += step) {
      if (d[(yy * w + xx) * 4 + 3] > 120) {
        pts.push(xx - w / 2 + (rand() - 0.5) * step, yy - h / 2 + (rand() - 0.5) * step);
      }
    }
  }
  // Fisher–Yates on point pairs so any prefix covers the whole shape.
  const n = pts.length / 2;
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const ax = pts[2 * i], ay = pts[2 * i + 1];
    pts[2 * i] = pts[2 * j]; pts[2 * i + 1] = pts[2 * j + 1];
    pts[2 * j] = ax; pts[2 * j + 1] = ay;
  }
  const out = new Float32Array(pts);
  g.cache.set(k, out);
  return out;
}

export function textShape(g: G, key: string, text: string, font: (px: number) => string, px: number) {
  const m = document.createElement('canvas').getContext('2d')!;
  m.font = font(px);
  const w = m.measureText(text).width * 1.15 + px * 0.3;
  // Re-sample once the real face arrives, instead of caching the fallback forever.
  const ready = typeof document !== 'undefined' && document.fonts ? document.fonts.check(font(px), text) : true;
  return shape(g, `${key}:${ready ? 'f' : 'x'}`, w, px * 1.5, (c, cw, ch) => {
    c.font = font(px);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, cw / 2, ch / 2);
  }, g.N > 1800 ? 2 : 3);
}

// A standing figure, feet at the bottom-centre of its box. Box is h*0.5 wide, h tall.
export function figure(g: G, h: number) {
  return shape(g, 'figure', h * 0.5, h * 1.04, (c, w) => {
    const ox = w / 2, base = h * 1.02;
    c.lineCap = 'round';
    c.beginPath(); c.arc(ox, base - h * 0.9, h * 0.072, 0, Math.PI * 2); c.fill();
    const limb = (x1: number, y1: number, x2: number, y2: number, lw: number) => {
      c.lineWidth = lw; c.beginPath(); c.moveTo(ox + x1, base - y1); c.lineTo(ox + x2, base - y2); c.stroke();
    };
    limb(0, h * 0.83, 0, h * 0.8, h * 0.06);            // neck
    limb(0, h * 0.73, 0, h * 0.5, h * 0.19);            // torso
    limb(-h * 0.105, h * 0.75, -h * 0.13, h * 0.45, h * 0.05); // arms
    limb(h * 0.105, h * 0.75, h * 0.13, h * 0.45, h * 0.05);
    limb(-h * 0.045, h * 0.46, -h * 0.06, h * 0.03, h * 0.07); // legs
    limb(h * 0.045, h * 0.46, h * 0.06, h * 0.03, h * 0.07);
  }, 2);
}

const colorCache = new Map<number, string>();
const rgb = (r: number, g: number, b: number) => {
  const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
  let s = colorCache.get(key);
  if (!s) { s = `rgb(${r | 0},${g | 0},${b | 0})`; colorCache.set(key, s); }
  return s;
};

// Every scene dips through black at its edges; painted and particle layers share this.
export const sceneFade = (scene: Scene, lt: number) =>
  smooth(0, 1.2, lt) * (scene.hold ? 1 : 1 - smooth(scene.duration - 1.2, scene.duration, lt));

export interface RunState { trail: number; streak: number }

export function step(g: G, scene: Scene, lt: number, dt: number, run: RunState) {
  const { ctx, W, H, N } = g;
  scene.assign(g, lt);
  // A new book: the painted layer carries the cut, so particles don't fly across the
  // screen. They appear in place, invisible, and fade up where they belong.
  if (g.lastScene !== scene.id) {
    g.lastScene = scene.id;
    for (let i = 0; i < N; i++) {
      g.x[i] = g.px[i] = g.tx[i]; g.y[i] = g.py[i] = g.ty[i];
      g.al[i] = 0; g.sz[i] = g.tsz[i];
    }
    ctx.clearRect(0, 0, W, H);
  }

  // Arrive softly, then lock on so analytic motion (rain, snow) reads exactly.
  const k = 1.6 + 26 * smooth(0.4, 2.8, lt);
  const f = 1 - Math.exp(-k * dt);
  const fc = 1 - Math.exp(-Math.max(6, k * 0.6) * dt);
  for (let i = 0; i < N; i++) {
    g.px[i] = g.x[i]; g.py[i] = g.y[i];
    const dx = g.tx[i] - g.x[i], dy = g.ty[i] - g.y[i];
    if (Math.abs(dx) > W * 0.3 || Math.abs(dy) > H * 0.3) {
      g.x[i] = g.px[i] = g.tx[i]; g.y[i] = g.py[i] = g.ty[i];
    } else {
      g.x[i] += dx * f; g.y[i] += dy * f;
    }
    g.sz[i] += (g.tsz[i] - g.sz[i]) * fc;
    g.al[i] += (g.tal[i] - g.al[i]) * fc;
    g.cr[i] += (g.tr[i] - g.cr[i]) * fc;
    g.cg[i] += (g.tg[i] - g.cg[i]) * fc;
    g.cb[i] += (g.tb[i] - g.cb[i]) * fc;
  }

  const ease = 1 - Math.exp(-2 * dt);
  run.trail += (scene.trail - run.trail) * ease;
  run.streak += (scene.streak - run.streak) * ease;

  const fade = sceneFade(scene, lt);

  // Transparent overlay over the painted layer: trails fade out instead of to black.
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = `rgba(0,0,0,${(1 - run.trail).toFixed(3)})`;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  scene.back?.(g, lt, fade);

  ctx.globalCompositeOperation = scene.blend || 'lighter';
  const streak = run.streak;
  ctx.lineCap = 'round';
  // the pointer parts the dust like a hand through smoke: drawn positions only, so the
  // analytic motion underneath (rain, snow, the swarm) is never disturbed
  const pt = g.ptr, R = H * 0.15, R2 = R * R, push = pt && pt.a > 0.01 ? pt.a * H * 0.02 : 0;
  for (let i = 0; i < N; i++) {
    const a = g.al[i];
    if (a < 0.008) continue;
    let x = g.x[i], y = g.y[i];
    const s = g.sz[i];
    if (push) {
      const dx = x - pt!.x, dy = y - pt!.y, d2 = dx * dx + dy * dy;
      if (d2 < 9 * R2) {
        const w = push * Math.exp(-d2 / R2) / Math.sqrt(d2 + R2 * 0.04);
        x += dx * w; y += dy * w;
      }
    }
    if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
    const col = rgb(g.cr[i], g.cg[i], g.cb[i]);
    ctx.globalAlpha = (a > 1 ? 1 : a) * fade;
    const vx = g.x[i] - g.px[i], vy = g.y[i] - g.py[i];
    if (streak > 0.05 && vx * vx + vy * vy > 2.5) {
      ctx.strokeStyle = col;
      ctx.lineWidth = s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - vx * streak, y - vy * streak);
      ctx.stroke();
    } else {
      ctx.fillStyle = col;
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
    }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  scene.front?.(g, lt, fade);
}
