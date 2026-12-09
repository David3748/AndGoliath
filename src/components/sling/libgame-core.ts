// The Library as a small game: one tiny runner carrying the only warm light (the sling's stone,
// glowing like an ember) plays one beat in each book, in order. Minimal 2D: flat silhouettes in
// a few tones, fog in bands, one warm light. Fixed 60 Hz steps, seeded randomness: the demo
// (autopilot) plays the same way every time, so it can be filmed frame by frame.

export const W = 1280, H = 720;
export const DT = 1 / 60;
export const EMBER = '#ffb060';

// ── small maths ─────────────────────────────────────────────────────────────────────────
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const smooth = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp(u)) ** 3;
export const easeIn = (u: number) => clamp(u) ** 2;
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Colour from hex with alpha, or mixed toward another. */
const colNum = (h: string) => { if (h[0] === '#') return parseInt(h.slice(1), 16); const m = h.match(/\d+(\.\d+)?/g) || ['0', '0', '0']; return (Math.round(+m[0]) << 16) | (Math.round(+m[1]) << 8) | Math.round(+m[2]); };
export function rgba(hex: string, a = 1) { const n = colNum(hex); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }
export function mixHex(h1: string, h2: string, u: number) {
  // takes '#rrggbb' or what it returns itself ('rgb(r,g,b)'), so mixes can nest
  const a = colNum(h1), b = colNum(h2);
  const c = (s: number) => Math.round(lerp((a >> s) & 255, (b >> s) & 255, clamp(u)));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

// ── input ───────────────────────────────────────────────────────────────────────────────
export interface Input {
  x: number;            // steer, -1..1 (left/right, or a drag)
  y: number;            // -1 up .. 1 down
  jump: boolean;        // held
  act: boolean;         // held
}
export const NOINPUT: Input = { x: 0, y: 0, jump: false, act: false };
export interface Edges { jumpP: boolean; actP: boolean; actR: boolean; upP: boolean; downP: boolean }

// ── particles ───────────────────────────────────────────────────────────────────────────
export interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; col: string; g: number; drag: number; add: boolean; kind: number }

// ── the runner ──────────────────────────────────────────────────────────────────────────
export type Pose = 'stand' | 'run' | 'jump' | 'tumble' | 'down' | 'sky' | 'float' | 'cast' | 'whirl' | 'throw' | 'strike' | 'tuck' | 'brace';
export class Hero {
  x = 0; y = 0; vx = 0; vy = 0;
  ground = true; face = 1;
  pose: Pose = 'stand';
  ph = 0;              // stride phase (advances with distance)
  spin = 0;            // tumble / sky roll angle
  ember = 0;           // the stone's glow, 0..1
  emberDim = 1;        // something draining it (dementors)
  armour = 0;          // Armsmaster, 0..1
  whirl = 0;           // sling angle while whirling
  poseT = 0;           // time in this pose
  hurt = 0;            // flash after a hit
  squash = 0;          // a landing's squash, settling
  scale = 1;
  coyote = 0;          // a moment after running off an edge when a jump still counts
  jbuf = 0;            // a jump pressed just before landing, kept until it can happen
  jPrev = false;
  set(p: Pose) { if (p !== this.pose) { this.pose = p; this.poseT = 0; } }
  /** Where the ember is (world), for lights. */
  emberPos(): [number, number] {
    const s = this.scale;
    if (this.pose === 'whirl') return [this.x + Math.cos(this.whirl) * 20 * s, this.y - 44 * s + Math.sin(this.whirl) * 7 * s];
    if (this.pose === 'sky') return [this.x + 14 * s, this.y - 6 * s];
    if (this.pose === 'tumble') return [this.x, this.y - 14 * s];
    return [this.x + this.face * 9 * s, this.y - 15 * s];
  }
}

/** A simple platformer step: gravity, ground at groundY(x) (null = a gap), jump. */
export function physics(h: Hero, dt: number, inp: Input, ground: (x: number) => number | null, opt: { speed?: number; auto?: number; jumpV?: number; g?: number; accel?: number } = {}) {
  const speed = opt.speed ?? 250, g = opt.g ?? 1500, jv = opt.jumpV ?? 560, acc = opt.accel ?? 1600;
  const want = opt.auto !== undefined ? opt.auto + inp.x * speed * 0.45 : inp.x * speed;
  h.vx += clamp(want - h.vx, -acc * dt, acc * dt);
  // forgiving jumps: a press just before landing is kept (buffer), and one just after running off an edge counts (coyote)
  const press = inp.jump && !h.jPrev; h.jPrev = inp.jump;
  h.jbuf = press ? 0.15 : Math.max(0, h.jbuf - dt);
  h.coyote = h.ground ? 0.1 : Math.max(0, h.coyote - dt);
  const fromGround = h.ground && ((inp.jump && h.poseT > 0.08) || h.jbuf > 0);
  const fromCoyote = !h.ground && h.coyote > 0 && h.vy >= 0 && press;
  if (fromGround || fromCoyote) { h.vy = -jv; h.ground = false; h.set('jump'); h.jbuf = 0; h.coyote = 0; }
  if (!h.ground) h.vy += g * dt * (inp.jump && h.vy < 0 ? 0.62 : 1);
  h.x += h.vx * dt; h.y += h.vy * dt;
  const gy = ground(h.x);
  if (gy !== null && h.y >= gy && (h.vy >= 0) && h.y - gy < 40) { if (!h.ground) h.squash = Math.max(h.squash, clamp(h.vy / 750)); h.y = gy; h.vy = 0; if (!h.ground) { h.ground = true; h.set(Math.abs(h.vx) > 20 ? 'run' : 'stand'); } }
  else if (h.ground && (gy === null || gy > h.y + 2)) { h.ground = false; h.set('jump'); }
  if (h.ground) h.set(Math.abs(h.vx) > 20 ? 'run' : 'stand');
  if (Math.abs(h.vx) > 1) h.face = Math.sign(h.vx);
  h.ph += Math.abs(h.vx) * dt / 62 * Math.PI * 2;
}

// ── drawing helpers ─────────────────────────────────────────────────────────────────────
export type C = CanvasRenderingContext2D;
export function vgrad(c: C, y0: number, y1: number, stops: [number, string][]) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}
export function glow(c: C, x: number, y: number, r: number, col: string, a: number) {
  if (a <= 0.001 || r <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(0.25, rgba(col, a * 0.45)); g.addColorStop(1, rgba(col, 0));
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
/** A band of fog across the screen (screen space). */
export function fogBand(c: C, y: number, h: number, col: string, a: number) {
  const g = c.createLinearGradient(0, y - h, 0, y + h);
  g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.5, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.fillRect(0, y - h, W, h * 2);
}
/** A ridge line of hills, drawn as a filled silhouette from noise (screen space, parallax offset). */
export function ridge(c: C, off: number, base: number, amp: number, freq: number, seed: number, col: string, step = 8) {
  c.fillStyle = col; c.beginPath(); c.moveTo(-10, H + 10);
  for (let sx = -10; sx <= W + 10; sx += step) {
    const x = (sx + off) * freq;
    const y = base - amp * (0.55 * Math.sin(x + seed) + 0.3 * Math.sin(x * 2.3 + seed * 1.7) + 0.15 * Math.sin(x * 5.1 + seed * 3.1));
    c.lineTo(sx, y);
  }
  c.lineTo(W + 10, H + 10); c.closePath(); c.fill();
}
export function poly(c: C, pts: number[], col: string) {
  c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath(); c.fill();
}

// ── the runner's figure ─────────────────────────────────────────────────────────────────
// Limbs as round-capped strokes. Heights in px at scale 1: ~44.
const SIL = '#07080a';
export function drawHero(c: C, h: Hero, t: number) {
  const s = h.scale;
  c.save();
  c.translate(h.x, h.y);
  const sq = h.squash;
  c.scale(h.face * s * (1 + 0.14 * sq), s * (1 - 0.2 * sq));
  const p = h.pose, ph = h.ph;
  // joint angles (radians from straight down; + forward), torso lean (+ forward)
  let lean = 0.08, th = [0, 0], kn = [0.1, 0.1], ua = [0.1, -0.1], el = [0.3, 0.3], hipY = -22, rot = 0, headTilt = 0;
  if (p === 'run') {
    lean = 0.28;
    for (let i = 0; i < 2; i++) { const f = ph + i * Math.PI; th[i] = 0.2 + 0.75 * Math.sin(f); kn[i] = 0.25 + 1.5 * Math.max(0, Math.cos(f + 0.4)) ** 2; ua[i] = -0.8 * Math.sin(f) + 0.1; el[i] = 1.5; }
    hipY = -22 + 1.5 * Math.cos(2 * ph);
  } else if (p === 'jump') {
    lean = 0.18; th = [0.9, -0.35]; kn = [1.3, 0.6]; ua = [-0.6, 1.0]; el = [1.2, 0.8];
    if (h.vy > 100) { th = [0.5, 0.2]; kn = [0.6, 0.7]; ua = [1.9, 2.3]; el = [0.3, 0.3]; }
  } else if (p === 'tumble') {
    rot = h.spin; lean = 0.4; th = [1.4, 1.1]; kn = [1.8, 1.6]; ua = [2.2, 1.5]; el = [1.0, 0.9]; hipY = -16;
  } else if (p === 'down') {
    // flat on the ground, then up on a knee as poseT grows
    const u = smooth(0.2, 1.1, h.poseT);
    rot = lerp(-1.45, 0, u); lean = lerp(0, 0.35, u); th = [lerp(-0.1, 1.5, u), lerp(-0.1, 0.1, u)]; kn = [lerp(0.2, 2.6, u), lerp(0.2, 1.7, u)];
    ua = [lerp(2.6, 0.4, u), lerp(-0.4, 0.2, u)]; el = [0.3, 0.6]; hipY = lerp(-4, -13, u);
  } else if (p === 'sky') {
    rot = Math.PI / 2 * 0.92 + h.spin; lean = 0; th = [0.35, -0.25]; kn = [1.2, 1.0]; ua = [2.1, -2.0]; el = [-0.5, 0.5]; hipY = -22; headTilt = -0.9;
  } else if (p === 'float') {
    rot = h.spin; lean = 0.1; th = [0.3 + 0.1 * Math.sin(t * 1.3), -0.2]; kn = [0.6, 0.9]; ua = [1.2, -0.9 + 0.1 * Math.sin(t)]; el = [0.4, 0.6];
  } else if (p === 'tuck') {
    rot = h.spin; lean = 0.9; th = [1.6, 1.5]; kn = [2.4, 2.3]; ua = [1.1, 0.9]; el = [1.6, 1.6]; hipY = -16;
  } else if (p === 'cast') {
    const u = smooth(0, 0.25, h.poseT);
    lean = -0.1 * u; th = [0.35, -0.3]; kn = [0.3, 0.1]; ua = [lerp(0.1, 1.75, u), lerp(-0.1, -0.5, u)]; el = [lerp(0.3, 0.05, u), 0.4];
  } else if (p === 'brace') {
    lean = 0.55; th = [0.6, -0.5]; kn = [1.0, 0.3]; ua = [0.9, 0.3]; el = [1.2, 1.4]; hipY = -19;
  } else if (p === 'whirl') {
    lean = -0.05; th = [0.3, -0.25]; kn = [0.2, 0.1]; ua = [Math.PI * 0.95, -0.3]; el = [0.15, 0.5];
  } else if (p === 'throw') {
    const u = smooth(0, 0.25, h.poseT);
    lean = lerp(-0.05, 0.45, u); th = [lerp(0.3, 0.7, u), lerp(-0.25, -0.55, u)]; kn = [0.3, 0.2]; ua = [lerp(3, 1.6, u), lerp(-0.3, -0.9, u)]; el = [0.1, 0.5];
  } else if (p === 'strike') {
    const u = smooth(0, 0.15, h.poseT);
    lean = lerp(0.1, 0.4, u); th = [0.55, -0.45]; kn = [0.5, 0.2]; ua = [lerp(2.6, 0.9, u), lerp(2.4, 1.1, u)]; el = [0.2, 0.3];
  } else {
    const br = Math.sin(t * 1.4) * 0.02;
    lean = 0.04 + br; th = [-0.04, 0.12]; kn = [0.03, 0.25]; ua = [0.05, -0.05]; el = [0.25, 0.4];
  }
  c.rotate(rot);
  const ARM = h.armour;
  const L1 = 10.5, L2 = 10.5, LS = 15, LU = 8.5, LF = 8;
  const dir = (a: number): [number, number] => [Math.sin(a), Math.cos(a)];
  const hip: [number, number] = [0, hipY];
  const tor = dir(-lean + Math.PI);   // up the spine: lean forward means +x
  const sh: [number, number] = [hip[0] + Math.sin(lean) * LS, hip[1] - Math.cos(lean) * LS];
  void tor;
  const head: [number, number] = [sh[0] + Math.sin(lean + headTilt) * 6.5, sh[1] - Math.cos(lean + headTilt) * 6.5];
  const limb = (o: [number, number], a: number, b: number, l1: number, l2: number, w1: number, w2: number, col: string) => {
    const k: [number, number] = [o[0] + Math.sin(a) * l1, o[1] + Math.cos(a) * l1];
    const e: [number, number] = [k[0] + Math.sin(a - b) * l2, k[1] + Math.cos(a - b) * l2];
    c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    c.lineWidth = w1; c.beginPath(); c.moveTo(o[0], o[1]); c.lineTo(k[0], k[1]); c.stroke();
    c.lineWidth = w2; c.beginPath(); c.moveTo(k[0], k[1]); c.lineTo(e[0], e[1]); c.stroke();
    return e;
  };
  const arm = (i: number, col: string) => {
    const k: [number, number] = [sh[0] + Math.sin(ua[i]) * LU, sh[1] + Math.cos(ua[i]) * LU];
    const e: [number, number] = [k[0] + Math.sin(ua[i] + el[i]) * LF, k[1] + Math.cos(ua[i] + el[i]) * LF];
    c.strokeStyle = col; c.lineCap = 'round';
    c.lineWidth = 3.6 + ARM * 1.6; c.beginPath(); c.moveTo(sh[0], sh[1]); c.lineTo(k[0], k[1]); c.lineTo(e[0], e[1]); c.stroke();
    return e;
  };
  // the curls: placed round the crown in the head's own frame; they bounce with the stride and
  // stream with the air going past (secondary motion)
  const curls: [number, number, number, number][] = [];
  {
    const a = lean + headTilt, ux = Math.sin(a), uy = -Math.cos(a), fx = Math.cos(a), fy = Math.sin(a);
    // the air going past, in the figure's own frame
    const wx0 = -h.vx * h.face, wy0 = -h.vy, cr = Math.cos(-rot), sr = Math.sin(-rot);
    let wx = (wx0 * cr - wy0 * sr) / 500, wy = (wx0 * sr + wy0 * cr) / 500;
    const wl = Math.hypot(wx, wy); if (wl > 1) { wx /= wl; wy /= wl; }
    const N = 6;
    for (let i = 0; i < N; i++) {
      const th2 = -0.95 + i * (3.0 / (N - 1));          // from the brow, over the crown, to the nape
      const R = i === N - 1 ? 4.6 : 5.4, r = i === 0 || i === N - 1 ? 2.0 : 2.35;
      const out = 0.25 + 0.75 * Math.abs(Math.sin(th2 + 0.4));      // the outer curls move most
      const bob = p === 'run' ? 0.45 * Math.sin(2 * ph + i * 0.9) : p === 'tumble' || p === 'sky' ? 0.35 * Math.sin(t * 19 + i * 1.7) : 0.12 * Math.sin(t * 2 + i);
      const x = head[0] + R * (ux * Math.cos(th2) - fx * Math.sin(th2)) + wx * 1.3 * out;
      const y = head[1] + R * (uy * Math.cos(th2) - fy * Math.sin(th2)) + wy * 1.3 * out + bob * out;
      curls.push([x, y, r, Math.atan2(y - head[1], x - head[0])]);
    }
  }
  // the rim: the same figure, nudged toward the light, warm, under the dark one
  const rimCol = h.armour > 0.5 ? 'rgba(170,190,215,0.55)' : `rgba(255,170,95,${0.55 * h.ember * h.emberDim})`;
  const passes: [number, number, string][] = [[-1.1, -0.7, rimCol], [0, 0, h.hurt > 0 && Math.floor(t * 20) % 2 ? '#3a3f48' : SIL]];
  let hand: [number, number] = [0, 0];
  for (const [ox, oy, col] of passes) {
    c.save(); c.translate(ox, oy);
    arm(1, col);
    limb(hip, th[1], kn[1], L1, L2, 5.2 + ARM, 4.4 + ARM, col);
    // torso
    c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = 8 + ARM * 3;
    c.beginPath(); c.moveTo(hip[0], hip[1]); c.lineTo(sh[0] * 0.92, sh[1] + 1.5); c.stroke();
    // the tunic's skirt (or the armour's tasset)
    c.fillStyle = col; c.beginPath(); c.moveTo(hip[0] - 4.8, hip[1] - 4); c.lineTo(hip[0] + 4.8, hip[1] - 4); c.lineTo(hip[0] + 6.5 + Math.sin(lean) * 2, hip[1] + 5); c.lineTo(hip[0] - 6, hip[1] + 5); c.fill();
    c.beginPath(); c.arc(head[0], head[1], 5 + ARM * 0.6, 0, Math.PI * 2); c.fill();
    if (ARM > 0.5) {
      // Armsmaster's helm: a visor that comes down to a point, a crest
      c.beginPath(); c.moveTo(head[0] - 5.5, head[1] - 2); c.lineTo(head[0] + 7.5, head[1] + 1.5); c.lineTo(head[0] - 3, head[1] + 6); c.fill();
      c.beginPath(); c.moveTo(head[0] - 6, head[1] - 4); c.lineTo(head[0] - 11, head[1] - 7); c.lineTo(head[0] - 4, head[1] - 1); c.fill();
      // pauldrons
      c.beginPath(); c.ellipse(sh[0], sh[1] + 1, 6.5, 4, lean, 0, Math.PI * 2); c.fill();
    } else {
      // Michelangelo's David: a tight cap of curls, round over the crown and down the nape
      for (const [cx, cy, r] of curls) { c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill(); }
      if (col === SIL) {
        // each curl's edge catches a little light, so the curls read even this small
        c.strokeStyle = `rgba(255,178,110,${0.4 * Math.max(0.25, h.ember * h.emberDim)})`; c.lineWidth = 0.7;
        for (const [cx, cy, r, a0] of curls) { c.beginPath(); c.arc(cx, cy, r - 0.35, a0 - 1.1, a0 + 0.5); c.stroke(); }
      }
    }
    limb(hip, th[0], kn[0], L1, L2, 5.4 + ARM, 4.6 + ARM, col);
    hand = arm(0, col);
    c.restore();
  }
  // Armsmaster's halberd: a long haft from the near hand, blade and spike at the head
  if (ARM > 0.5) {
    const a = p === 'strike' ? lerp(-2.2, 1.3, smooth(0, 0.14, h.poseT)) : p === 'run' ? 0.95 : p === 'jump' ? 0.6 : 0.25;
    const dx = Math.sin(a), dy = -Math.cos(a);
    const b0: [number, number] = [hand[0] - dx * 16, hand[1] - dy * 16], b1: [number, number] = [hand[0] + dx * 30, hand[1] + dy * 30];
    c.strokeStyle = SIL; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(b0[0], b0[1]); c.lineTo(b1[0], b1[1]); c.stroke();
    const nx = -dy, ny = dx;
    c.fillStyle = SIL; c.beginPath();
    c.moveTo(b1[0] - dx * 9, b1[1] - dy * 9); c.lineTo(b1[0] - dx * 9 + nx * 8, b1[1] - dy * 9 + ny * 8); c.quadraticCurveTo(b1[0] + nx * 10, b1[1] + ny * 10, b1[0] - dx * 1 + nx * 7, b1[1] - dy * 1 + ny * 7); c.lineTo(b1[0], b1[1]); c.fill();
    c.beginPath(); c.moveTo(b1[0] - dx * 2, b1[1] - dy * 2); c.lineTo(b1[0] + dx * 8, b1[1] + dy * 8); c.lineTo(b1[0] + nx * 1.5, b1[1] + ny * 1.5); c.fill();
    // the blade's edge catches the light
    c.strokeStyle = 'rgba(190,210,235,0.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(b1[0] - dx * 9 + nx * 8, b1[1] - dy * 9 + ny * 8); c.quadraticCurveTo(b1[0] + nx * 10, b1[1] + ny * 10, b1[0] - dx * 1 + nx * 7, b1[1] - dy * 1 + ny * 7); c.stroke();
  }
  c.restore();
}

/** The ember and its light, drawn additively over the frame (in world transform). */
export function drawEmber(c: C, h: Hero, t: number, k = 1) {
  if (h.ember <= 0) return;
  const [x, y] = h.emberPos();
  const fl = 0.9 + 0.1 * Math.sin(t * 23) * Math.sin(t * 7.7 + 1.3);
  const e = h.ember * h.emberDim * fl * k;
  glow(c, x, y, 190 * h.scale, '#ff9a4a', 0.2 * e);
  glow(c, x, y, 46 * h.scale, '#ffb060', 0.55 * e);
  glow(c, x, y, 9 * h.scale, '#fff0d8', 1.0 * e);
}

/** Its pool of light on the ground beneath it. */
export function emberPool(c: C, h: Hero, gy: number, t: number) {
  const [x, y] = h.emberPos();
  const e = h.ember * h.emberDim;
  const d = Math.max(0, gy - y);
  c.save(); c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, gy, 0, x, gy, 120);
  g.addColorStop(0, `rgba(255,150,70,${0.22 * e / (1 + d / 60)})`); g.addColorStop(1, 'rgba(255,150,70,0)');
  c.fillStyle = g; c.beginPath(); c.ellipse(x, gy, 120, 16, 0, 0, Math.PI * 2); c.fill(); c.restore();
  void t;
}

// ── a stage: one book's beat ──────────────────────────────────────────────────────────
export abstract class Stage {
  abstract readonly title: string;
  abstract readonly sub: string;
  t = 0;
  done = false;
  /** A short line for the controls, shown at the right moment (prompt()). */
  prompt(): { text: string; a: number } | null { return null; }
  enter(_g: Game) {}
  abstract update(g: Game, dt: number, inp: Input, e: Edges): void;
  abstract draw(g: Game, c: C): void;
  /** The autopilot: what a good player would press now. */
  abstract auto(g: Game): Input;
  /** The colour the veil between books takes as this one ends / begins. */
  veil = '#05070a';
}

export class Game {
  t = 0;
  hero = new Hero();
  stages: Stage[];
  idx = 0;
  stage: Stage;
  demo = true;
  idle = 0;
  parts: Particle[] = [];
  rand = rng(7);
  shake = 0;
  hitstop = 0;     // a held frame when something lands hard
  flash = 0;       // a white flash, fading
  // the veil between books
  veilT = 0; veilOut = false; prevVeil = '#05070a';
  // the wipe between books: a snapshot of the last book's last frame, pushed off over the new one
  snap: HTMLCanvasElement | null = null; snapTaken = false; doneT = -1; wipeT = 9;
  captionT = -10;
  private prev: Input = NOINPUT;
  ended = false; endT = 0;
  /** Sound and other listeners: stages call g.cue('name', strength) at the moments that matter. */
  onCue: ((name: string, k: number, g: Game) => void) | null = null;
  cue(name: string, k = 1) { if (this.onCue) this.onCue(name, k, this); }
  constructor(stages: Stage[], startAt = 0) {
    this.stages = stages;
    this.idx = startAt;
    this.stage = stages[startAt];
    this.hero.ember = startAt === 0 ? 0 : 1;
    this.stage.enter(this);
    this.captionT = startAt === 0 ? 2.2 : 0.4;
  }
  emit(p: Partial<Particle> & { x: number; y: number }) {
    this.parts.push({ vx: 0, vy: 0, life: 0, max: 1, r: 2, col: '#ffffff', g: 0, drag: 0, add: false, kind: 0, ...p });
  }
  step(dt: number, human: Input | null) {
    this.t += dt;
    let inp: Input;
    if (human && (human.x || human.y || human.jump || human.act)) { this.demo = false; this.idle = 0; }
    else this.idle += dt;
    if (!this.demo && this.idle > 12) this.demo = true;
    inp = this.demo ? this.stage.auto(this) : (human ?? NOINPUT);
    const e: Edges = {
      jumpP: inp.jump && !this.prev.jump, actP: inp.act && !this.prev.act, actR: !inp.act && this.prev.act,
      upP: inp.y < -0.5 && !(this.prev.y < -0.5), downP: inp.y > 0.5 && !(this.prev.y > 0.5),
    };
    this.prev = inp;
    const s = this.stage;
    this.flash = Math.max(0, this.flash - dt * 4);
    if (this.hitstop > 0) { this.hitstop -= dt; return; }
    s.t += dt;
    s.update(this, dt, inp, e);
    this.hero.poseT += dt;
    this.hero.hurt = Math.max(0, this.hero.hurt - dt);
    this.hero.squash *= Math.exp(-dt * 11);
    this.shake = Math.max(0, this.shake - dt * 2.5);
    // particles
    for (const p of this.parts) { p.life += dt; p.vy += p.g * dt; p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.parts = this.parts.filter((p) => p.life < p.max);
    // the veil: out as a book ends, in as the next begins
    // a book ends: the next one starts at once, and the last frame of this one is wiped off it (see draw)
    // (it waits for one drawn frame of the ending to keep, or a moment when nothing is drawing)
    if (s.done && !this.veilOut && this.idx < this.stages.length - 1) {
      if (this.doneT < 0) this.doneT = this.t;
      if (this.snapTaken || this.t - this.doneT > 0.1) { this.veilOut = true; this.veilT = 0.55; this.wipeT = 0; if (!this.snapTaken) this.snap = null; this.snapTaken = false; this.doneT = -1; }
    }
    this.wipeT += dt;
    if (this.veilOut) {
      this.veilT += dt;
      if (this.veilT >= 0.55) {
        this.prevVeil = this.stage.veil; this.idx++; this.stage = this.stages[this.idx]; this.parts = [];
        this.stage.enter(this); this.veilOut = false; this.veilT = 0.55; this.captionT = this.t + 0.85;
      }
    } else if (this.veilT > 0) this.veilT = Math.max(0, this.veilT - dt);
    if (this.stage.done && this.idx === this.stages.length - 1 && !this.ended) { this.ended = true; this.endT = this.t; }
  }
  drawParts(c: C, add: boolean) {
    for (const p of this.parts) {
      if (p.add !== add) continue;
      const u = p.life / p.max, a = (1 - u) * (u < 0.1 ? u / 0.1 : 1);
      c.fillStyle = p.col; c.globalAlpha = a;
      if (p.kind === 1) { c.fillRect(p.x - 0.6, p.y - p.r, 1.2, p.r * 2); }           // a streak
      else if (p.kind === 2) { c.save(); c.translate(p.x, p.y); c.rotate(p.life * 6 + p.r); c.fillRect(-p.r, -p.r * 0.4, p.r * 2, p.r * 0.8); c.restore(); }   // a leaf / chip
      else if (p.kind === 4) {   // a soft puff (dust, spray, steam): grows and thins
        const r = p.r * (1 + u * 2.2), gr = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        gr.addColorStop(0, p.col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = gr; c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.fill();
      }
      else { c.beginPath(); c.arc(p.x, p.y, p.r * (p.kind === 3 ? 1 + u * 2.5 : 1), 0, Math.PI * 2); c.fill(); }
    }
    c.globalAlpha = 1;
  }
  draw(c: C) {
    c.save();
    if (this.shake > 0) {
      // shake, scaled up a touch so the frame's edges never show
      const k = 1 + Math.min(0.04, this.shake * 0.03);
      c.translate(W / 2, H / 2); c.scale(k, k); c.translate(-W / 2, -H / 2);
      c.translate(Math.sin(this.t * 71) * this.shake * 9, Math.cos(this.t * 53) * this.shake * 7);
    }
    this.stage.draw(this, c);
    c.restore();
    // the book's last frame, kept for the wipe into the next (before the captions and prompts go on)
    if (this.stage.done && !this.snapTaken && this.idx < this.stages.length - 1 && typeof document !== 'undefined' && c.canvas) {
      const cv = c.canvas;
      if (!this.snap) this.snap = document.createElement('canvas');
      this.snap.width = cv.width; this.snap.height = cv.height;
      this.snap.getContext('2d')!.drawImage(cv, 0, 0);
      this.snapTaken = true;
    }
    if (this.flash > 0) { c.fillStyle = `rgba(235,240,248,${this.flash * 0.5})`; c.fillRect(0, 0, W, H); }
    // the veil between books
    // a soft wipe of weather, travelling the way he runs: in from the right as a book ends, off
    // to the left as the next begins
    const WIPE = 1.0;
    if (this.snap && this.wipeT < WIPE) {
      // the last book's last frame, pushed off to the left as he runs on: a soft edge, a gust of weather
      // along it, and the new book already moving behind
      const u = smooth(0, WIPE, this.wipeT), F = 360;
      const e = lerp(W + F, -60, u), drift = -90 * u, zoom = 1 + 0.07 * u;
      const col = this.prevVeil;
      const n = colNum(col), lite = `rgb(${Math.min(255, ((n >> 16) & 255) + 60)},${Math.min(255, ((n >> 8) & 255) + 64)},${Math.min(255, (n & 255) + 70)})`;
      const sw = this.snap.width / W, sh = this.snap.height / H;
      c.save();
      // the held frame keeps moving: it pushes in a little toward where he was running, so it never reads as a still
      const fx = W * 0.62, fy = H * 0.55;
      c.translate(fx, fy); c.scale(zoom, zoom); c.translate(-fx, -fy);
      // solid up to the soft edge, then in thin strips fading across it
      const solidW = Math.max(0, e - F);
      if (solidW > 0) c.drawImage(this.snap, (0 - drift) * sw, 0, solidW * sw, H * sh, 0, 0, solidW, H);
      const N = 48;
      for (let k = 0; k < N; k++) {
        const x0 = e - F + (F * k) / N, x1 = x0 + F / N + 0.5;
        if (x1 <= 0 || x0 >= W) continue;
        const a = 1 - smooth(0, 1, (k + 0.5) / N);
        const sx0 = Math.max(0, x0), sx1 = Math.min(W, x1);
        c.globalAlpha = a; c.drawImage(this.snap, (sx0 - drift) * sw, 0, (sx1 - sx0) * sw, H * sh, sx0, 0, sx1 - sx0, H);
      }
      c.globalAlpha = 1;
      // the gust along the edge
      c.beginPath(); c.rect(e - F * 1.1, 0, F * 1.5, H); c.clip();
      for (let i = 0; i < 22; i++) {
        const r1 = ((i * 7919) % 997) / 997, r2 = ((i * 104729) % 991) / 991;
        const y = r1 * H, len = 140 + r2 * 380, x = e - F * 0.9 + r2 * F - u * 500 * (0.5 + r1);
        const sg = c.createLinearGradient(x, 0, x + len, 0);
        sg.addColorStop(0, rgba(lite, 0)); sg.addColorStop(0.5, rgba(lite, 0.14 + 0.16 * r1)); sg.addColorStop(1, rgba(lite, 0));
        c.fillStyle = sg; c.fillRect(x, y, len, 1 + r2 * 2);
      }
      const fg = c.createLinearGradient(e - F, 0, e + F * 0.3, 0);
      fg.addColorStop(0, rgba(col, 0)); fg.addColorStop(0.55, rgba(col, 0.5)); fg.addColorStop(1, rgba(col, 0));
      c.fillStyle = fg; c.fillRect(e - F, 0, F * 1.3, H);
      c.restore();
    }
    // the book's name, bottom left, as Fragments writes it
    const ct = this.t - this.captionT;
    const a = smooth(0, 0.6, ct) * (1 - smooth(3.6, 4.4, ct));
    if (a > 0.01) {
      c.save(); c.globalAlpha = a; c.translate(0, (1 - a) * 4);
      c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(78, H - 66, 16, 1.2);
      c.font = '600 19px Inter, system-ui, sans-serif'; c.fillStyle = '#fff'; c.textBaseline = 'middle';
      c.fillText(this.stage.title, 104, H - 65);
      const w = c.measureText(this.stage.title).width;
      c.font = '400 15px Inter, system-ui, sans-serif'; c.fillStyle = 'rgba(255,255,255,0.5)';
      c.fillText(this.stage.sub, 104 + w + 12, H - 65);
      c.restore();
    }
    // the prompt for this beat
    const pr = this.stage.prompt();
    // (never over the veil between books: it comes up as the weather clears)
    const pa = pr ? pr.a * (1 - smooth(0.1, 0.5, this.veilT)) * (this.snap ? smooth(0.85, 1.25, this.wipeT) : 1) : 0;
    if (pr && pa > 0.01) {
      c.save(); c.globalAlpha = pa; c.font = '500 17px Inter, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = 'rgba(255,255,255,0.82)'; c.fillText(pr.text, W / 2, H - 64); c.restore();
    }
    // demo or play
    // (quieter once it's been read; gone while the & stands)
    const endK = this.ended ? smooth(this.endT, this.endT + 0.8, this.t) : 0;
    const hudA = lerp(0.4, 0.24, smooth(6, 9, this.t)) * (1 - endK) * (1 - smooth(0.5, 1, this.ampFade()));
    if (hudA > 0.01) {
      c.save(); c.font = '500 12px Inter, system-ui, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle';
      c.fillStyle = `rgba(255,255,255,${hudA})`;
      c.fillText(this.demo ? 'Autoplay  ·  press any key or tap to play' : 'Playing  ·  ← →  move    ␣ / ↑  jump    X  act', W - 30, 32);
      c.restore();
    }
    // the end: the & holds, then the frame goes down to a warm dark before it all begins again
    if (this.ended) {
      const k = smooth(this.endT + 2.6, this.endT + 4.6, this.t);
      if (k > 0.002) { c.fillStyle = `rgba(8,6,5,${k})`; c.fillRect(0, 0, W, H); }
    }
  }
  /** How far the last book's & has come up (0 before it), for quieting the interface under it. */
  ampFade() { const s = this.stage as unknown as { ampT?: number }; return this.idx === this.stages.length - 1 && s.ampT !== undefined && s.ampT >= 0 ? clamp((this.stage.t - s.ampT) / 2) : 0; }
}

// ── the camera ──────────────────────────────────────────────────────────────────────────
/** Enter world space: (x, y) at screen (W/2, H * fy). */
export function world(c: C, x: number, y: number, zoom = 1, rot = 0, fy = 0.6) {
  c.save(); c.translate(W / 2, H * fy); c.rotate(rot); c.scale(zoom, zoom); c.translate(-x, -y);
}
/** Snow / rain / motes on a few depth planes, in screen space, as a function of time (no state). */
export function weather(c: C, t: number, camX: number, kind: 'snow' | 'rain' | 'ash' | 'motes', amount: number, col = '#dfe6f0') {
  const r = rng(11);
  const n = Math.round(160 * amount);
  c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const depth = 0.3 + r() * 0.9, sx = r() * (W + 200), sy = r() * (H + 100), ph = r() * 6.28;
    if (kind === 'snow') {
      const x = ((sx - camX * depth + Math.sin(t * 0.7 + ph) * 18 - t * 20 * depth) % (W + 200) + W + 200) % (W + 200) - 100;
      const y = ((sy + t * 46 * depth) % (H + 100)) - 50;
      c.globalAlpha = 0.25 + 0.5 * depth; c.beginPath(); c.arc(x, y, 0.6 + depth * 1.6, 0, 6.28); c.fill();
    } else if (kind === 'rain') {
      const x = ((sx - camX * depth - t * 160 * depth) % (W + 200) + W + 200) % (W + 200) - 100;
      const y = ((sy + t * 900 * depth) % (H + 100)) - 50;
      c.globalAlpha = 0.12 + 0.25 * depth; c.fillRect(x, y, 1, 14 + depth * 22);
    } else if (kind === 'ash') {
      const x = ((sx - camX * depth - t * 90 * depth) % (W + 200) + W + 200) % (W + 200) - 100;
      const y = ((sy + t * 22 * depth + Math.sin(t + ph) * 10) % (H + 100)) - 50;
      c.globalAlpha = 0.18 + 0.35 * depth; c.fillRect(x, y, 2 + depth * 3, 1);
    } else {
      const x = ((sx - camX * depth * 0.6 + Math.sin(t * 0.3 + ph) * 30) % (W + 200) + W + 200) % (W + 200) - 100;
      const y = ((sy - t * 8 * depth + Math.cos(t * 0.4 + ph) * 12) % (H + 100) + H + 100) % (H + 100) - 50;
      c.globalAlpha = 0.15 + 0.3 * depth * (0.5 + 0.5 * Math.sin(t * 2 + ph)); c.beginPath(); c.arc(x, y, 0.8 + depth, 0, 6.28); c.fill();
    }
  }
  c.globalAlpha = 1;
}
/** A soft dark frame round the picture. */
export function vignette(c: C, a = 0.55) {
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
