// Sling 2: David's sprite frames in sample 03's hand (~20 px: a head of curls, a white tunic with a
// purple belt, sandals). Each frame is hand-placed: the head and tunic are pixel stamps, the limbs are
// joint positions chosen per frame (whole pixels), and a navy outline goes round the lot. Frames are
// built once into small canvases (and their mirror images) and blitted.
import { PAL } from './pix';
import type { Ctx } from './api';

// head facing right: H dark curls, c curls, C a curl catching light, s skin, S shade, o eye
const HEAD = [
  '.CHcH..',
  'cHcHcH.',
  'HcHCHss',
  'cHHssos',
  '.cHssss',
  '..HsSs.',
  '...sS..',
];
const HEAD_BLINK = HEAD.map((r, i) => (i === 3 ? 'cHHssSs' : r));
const HEAD_UP = ['..CHcH.', '.cHcHcHs', 'HcHCHsos', 'cHHssss', '.cHsss.', '..HsS..', '...sS..'];
const HEAD_HURT = HEAD.map((r, i) => (i === 3 ? 'cHHssSs' : i === 4 ? '.cHsSSs' : r));
// tunic: w white, l lavender shade, L deep shade, p belt
const TORSO = [
  '.wwww.',
  'wwwwwl',
  'wwwwwl',
  'pppppp',
  'wwwwwl',
  'lwlwLl',
];
const TUCK = [
  '...CHcH..',
  '..cHcHcs.',
  '.wHcHHsos',
  'wwwwHssss',
  'wwwwwsss.',
  'lwwwwss..',
  'lwwppsS..',
  '.llsSs...',
  '..BB.....',
];
const KEY: Record<string, number> = { H: 30, c: 31, C: 32, s: 33, S: 32, o: 1, w: 41, l: 38, L: 37, p: 34, B: 30, D: 31, E: 30 };

type P2 = [number, number];
export interface Frame { hip: P2; sh: P2; nl: [number, number, number, number]; fl: [number, number, number, number]; na: [number, number, number, number]; fa: [number, number, number, number]; head?: 'blink' | 'up' | 'hurt' }

const F = (hip: P2, sh: P2, nl: number[], fl: number[], na: number[], fa: number[], head?: Frame['head']): Frame =>
  ({ hip, sh, nl: nl as Frame['nl'], fl: fl as Frame['fl'], na: na as Frame['na'], fa: fa as Frame['fa'], head });

/** Every pose, facing right, feet at (0, 0). Limbs: knee/elbow x, y, then foot/hand x, y. */
export const FRAMES: Record<string, Frame> = {
  stand: F([0, -7], [0, -12], [1, -4, 1, 0], [-1, -4, -2, 0], [1, -9, 1, -7], [-1, -9, -2, -7]),
  blink: F([0, -7], [0, -12], [1, -4, 1, 0], [-1, -4, -2, 0], [1, -9, 1, -7], [-1, -9, -2, -7], 'blink'),
  breathe: F([0, -7], [0, -12], [1, -4, 1, 0], [-1, -4, -2, 0], [1, -9, 2, -7], [-1, -9, -2, -7]),
  run0: F([0, -7], [1, -12], [2, -4, 4, 0], [-2, -4, -4, -2], [-1, -9, -2, -7], [2, -10, 4, -9]),
  run1: F([0, -6], [1, -11], [1, -3, 1, 0], [-1, -3, -3, -2], [0, -8, -1, -6], [1, -9, 3, -8]),
  run2: F([0, -7], [1, -12], [0, -4, -2, 0], [1, -4, 1, -3], [0, -9, 1, -7], [0, -9, 0, -7]),
  run3: F([0, -8], [1, -13], [-2, -5, -4, -2], [2, -5, 4, -2], [2, -10, 4, -9], [-1, -10, -2, -8]),
  run4: F([0, -7], [1, -12], [-2, -4, -4, -2], [2, -4, 4, 0], [2, -10, 4, -9], [-1, -9, -2, -7]),
  run5: F([0, -6], [1, -11], [1, -4, 1, -3], [0, -3, -1, 0], [0, -8, 1, -6], [0, -9, -1, -7]),
  skid: F([0, -6], [-1, -11], [2, -3, 4, 0], [-1, -3, -1, 0], [2, -10, 4, -11], [-2, -10, -3, -12]),
  jumpUp: F([0, -8], [1, -13], [2, -6, 1, -3], [-1, -5, -2, -2], [2, -15, 3, -17], [-1, -14, -2, -16]),
  peak: F([0, -8], [0, -13], [2, -6, 2, -3], [0, -5, -1, -3], [2, -12, 4, -12], [-2, -12, -4, -12]),
  fall: F([0, -7], [0, -12], [1, -4, 2, -1], [-1, -4, -2, 0], [2, -14, 3, -16], [-2, -14, -3, -16]),
  squash: F([0, -4], [1, -9], [3, -3, 2, 0], [-2, -3, -2, 0], [2, -7, 3, -5], [-2, -7, -3, -5]),
  brace: F([0, -7], [-1, -12], [2, -4, 3, 0], [-2, -4, -3, 0], [1, -15, 1, -19], [-2, -10, -3, -8]),
  braceAir: F([0, -7], [0, -12], [1, -4, 0, -1], [-1, -4, -2, -2], [1, -15, 1, -19], [-2, -10, -3, -8]),
  flingOut: F([0, -7], [1, -13], [-1, -4, -2, -1], [-2, -4, -4, -2], [2, -15, 3, -18], [1, -15, 2, -18]),
  hammerUp: F([0, -7], [0, -12], [2, -4, 3, 0], [-2, -4, -3, 0], [1, -15, -1, -17], [-2, -9, -3, -7]),
  hammerMid: F([0, -7], [1, -12], [2, -4, 3, 0], [-2, -4, -3, 0], [3, -15, 5, -14], [-2, -9, -3, -7]),
  hammerDown: F([0, -6], [2, -11], [2, -3, 3, 0], [-2, -3, -3, 0], [4, -10, 6, -7], [-1, -9, -2, -7]),
  pull: F([0, -6], [-2, -11], [1, -3, 2, 0], [-2, -3, -3, 0], [1, -10, 3, -9], [0, -10, 2, -9]),
  pullHard: F([0, -5], [-3, -10], [2, -3, 3, 0], [-2, -2, -4, 0], [0, -9, 2, -8], [-1, -9, 1, -8]),
  climb0: F([0, -7], [0, -12], [2, -5, 1, -2], [0, -3, 0, 0], [1, -15, 1, -18], [-1, -13, -1, -15]),
  climb1: F([0, -7], [0, -12], [0, -3, 0, 0], [2, -5, 1, -2], [1, -13, 1, -15], [-1, -15, -1, -18]),
  hurt: F([0, -7], [-2, -12], [2, -4, 3, -1], [-1, -4, 0, -1], [0, -15, 2, -16], [-3, -14, -5, -15], 'hurt'),
  cheer0: F([0, -7], [0, -12], [1, -4, 1, 0], [-1, -4, -2, 0], [2, -15, 3, -18], [-2, -15, -3, -18]),
  cheer1: F([0, -8], [0, -13], [2, -5, 2, -2], [-1, -5, -2, -2], [2, -16, 2, -19], [-2, -16, -2, -19], 'blink'),
};
export const RUN = ['run0', 'run1', 'run2', 'run3', 'run4', 'run5'];

// ── building frames ──
const GW = 32, GH = 34, OX = 16, OY = 28;   // grid, feet at (OX, OY)
class Pix {
  a = new Int8Array(GW * GH).fill(-1);
  hair = new Uint8Array(GW * GH);
  set(x: number, y: number, c: number) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < GW && y < GH) this.a[y * GW + x] = c; }
  get(x: number, y: number) { return x >= 0 && y >= 0 && x < GW && y < GH ? this.a[y * GW + x] : -1; }
  line(x0: number, y0: number, x1: number, y1: number, c: number, w = 1) {
    const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n);
      this.set(x, y, c); if (w > 1) this.set(x + 1, y, c);
    }
  }
  stamp(rows: string[], x: number, y: number, hair = false) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.' && KEY[r[i]] !== undefined) { this.set(x + i, y + j, KEY[r[i]]); const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < GW && Y < GH) this.hair[Y * GW + X] = hair && HAIR_KEYS.has(r[i]) ? 1 : 0; } }); }
  outline(c: number) {
    const add: number[] = [];
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (this.a[y * GW + x] < 0 && (this.get(x - 1, y) >= 0 || this.get(x + 1, y) >= 0 || this.get(x, y - 1) >= 0 || this.get(x, y + 1) >= 0)) add.push(y * GW + x);
    for (const i of add) this.a[i] = c;
  }
}

function build(f: Frame): Pix {
  const G = new Pix();
  const X = (x: number) => OX + x, Y = (y: number) => OY + y;
  const [hx, hy] = f.hip, [sx, sy] = f.sh;
  // far leg and arm, in shade
  G.line(X(hx - 1), Y(hy), X(f.fl[0] - 1), Y(f.fl[1]), KEY.D, 2); G.line(X(f.fl[0] - 1), Y(f.fl[1]), X(f.fl[2] - 1), Y(f.fl[3]), KEY.D, 2);
  G.set(X(f.fl[2] + 1), Y(f.fl[3]), KEY.E); G.set(X(f.fl[2]), Y(f.fl[3]), KEY.E);
  G.line(X(sx - 1), Y(sy + 1), X(f.fa[0]), Y(f.fa[1]), KEY.D); G.line(X(f.fa[0]), Y(f.fa[1]), X(f.fa[2]), Y(f.fa[3]), KEY.D);
  // tunic, sheared with his lean
  const lean = sx - hx;
  TORSO.forEach((r, j) => { const o = Math.round(lean * (1 - j / 5)); for (let i = 0; i < r.length; i++) if (r[i] !== '.') G.set(X(hx - 3 + o + i), Y(sy + j), KEY[r[i]]); });
  // near leg, sandal
  G.line(X(hx), Y(hy + 1), X(f.nl[0]), Y(f.nl[1]), KEY.s, 2); G.line(X(f.nl[0]), Y(f.nl[1]), X(f.nl[2]), Y(f.nl[3]), KEY.s, 2);
  G.set(X(f.nl[2]), Y(f.nl[3]), KEY.B); G.set(X(f.nl[2] + 1), Y(f.nl[3]), KEY.B); G.set(X(f.nl[2] + 2), Y(f.nl[3]), KEY.B);
  // head
  G.stamp(f.head === 'blink' ? HEAD_BLINK : f.head === 'up' ? HEAD_UP : f.head === 'hurt' ? HEAD_HURT : HEAD, X(sx - 3), Y(sy - 7), true);
  // near arm, hand
  G.line(X(sx + 1), Y(sy + 1), X(f.na[0]), Y(f.na[1]), KEY.s); G.line(X(f.na[0]), Y(f.na[1]), X(f.na[2]), Y(f.na[3]), KEY.s);
  G.set(X(f.na[2]), Y(f.na[3]), KEY.S);
  G.outline(1);
  return G;
}
function buildTuck(q: number): Pix {
  const G = new Pix();
  G.stamp(TUCK, OX - 4, OY - 10, true);
  if (q) {
    const R = new Pix(), cx = OX, cy = OY - 6;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const v = G.a[y * GW + x]; if (v < 0) continue;
      let dx = x - cx, dy = y - cy;
      for (let i = 0; i < q; i++) { const t = dx; dx = -dy; dy = t; }
      R.set(cx + dx, cy + dy, v);
      const X = cx + dx, Y = cy + dy; if (X >= 0 && Y >= 0 && X < GW && Y < GH) R.hair[Y * GW + X] = G.hair[y * GW + x];
    }
    R.outline(1); return R;
  }
  G.outline(1);
  return G;
}

// the sling's charge shows in his curls: pink-white with a whirl ready, dull brown when spent, white in a flash
export type CurlTint = 'normal' | 'ready' | 'spent' | 'flash';
let tint: CurlTint = 'spent';
const TINTS: Record<CurlTint, Record<number, number>> = {
  normal: {},
  spent: {},
  ready: { 30: 27, 31: 39, 32: 40 },
  flash: { 30: 41, 31: 41, 32: 41 },
};
export function setCurlTint(t: CurlTint) { tint = t; }
const HAIR_KEYS = new Set(['H', 'c', 'C']);
const cache = new Map<string, [HTMLCanvasElement, HTMLCanvasElement]>();
function canvasOf(G: Pix, flip: boolean, tn: CurlTint) {
  const c = document.createElement('canvas'); c.width = GW; c.height = GH;
  const g = c.getContext('2d')!;
  const map = TINTS[tn];
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    let v = G.a[y * GW + x]; if (v < 0) continue;
    if (G.hair[y * GW + x] && map[v] !== undefined) v = map[v];
    g.fillStyle = PAL[v]; g.fillRect(flip ? GW - 1 - x : x, y, 1, 1);
  }
  return c;
}
const built = new Map<string, Pix>();
function get(name: string) {
  const key = name + '|' + tint;
  let e = cache.get(key);
  if (!e) {
    let G = built.get(name);
    if (!G) { G = name.startsWith('tuck') ? buildTuck(Number(name.slice(4)) || 0) : build(FRAMES[name] || FRAMES.stand); built.set(name, G); }
    e = [canvasOf(G, false, tint), canvasOf(G, true, tint)];
    cache.set(key, e);
  }
  return e;
}

/** His curls' trail: clumps at screen points, nearest his head first, in the charge's colour (call before the frame). */
export function drawCurlTrail(g: Ctx, pts: ReadonlyArray<readonly [number, number]>) {
  const [d, m, l] = tint === 'ready' ? [26, 39, 40] : tint === 'flash' ? [40, 41, 41] : [1, 30, 31];
  for (let i = pts.length - 1; i >= 0; i--) {
    const x = Math.round(pts[i][0]), y = Math.round(pts[i][1]), r = i < 2 ? 2 : 1;
    g.fillStyle = PAL[d]; g.fillRect(x - r, y - r + 1, r * 2 + 1, r * 2);
    g.fillStyle = PAL[m]; g.fillRect(x - r + 1, y - r + 1, Math.max(1, r * 2 - 1), Math.max(1, r * 2 - 1));
    if (i % 2 === 0) { g.fillStyle = PAL[l]; g.fillRect(x - r + 1, y - r + 1, 1, 1); }
  }
}
/** The back of his curls in a frame (feet-relative, facing right), where the trail starts. */
export function curlOf(name: string): [number, number] { const f = FRAMES[name] || FRAMES.stand; return [f.sh[0] - 3, f.sh[1] - 5]; }

/** Draw a frame with his feet at (x, y) on the low-res screen (y = the ground's first row). */
export function drawDavidFrame(g: Ctx, name: string, x: number, y: number, face: number, sy = 1) {
  const [r, l] = get(name);
  const fx = Math.round(x), fy = Math.round(y);
  const ox = face < 0 ? GW - 1 - OX : OX;
  if (sy === 1) g.drawImage(face < 0 ? l : r, fx - ox, fy - 2 - OY);
  else {
    // squash/stretch about his feet, whole pixels
    const h = Math.round(GH * sy), w = Math.round(GW * (1 + (1 - sy) * 0.6));
    g.drawImage(face < 0 ? l : r, 0, 0, GW, GH, fx - Math.round(ox * w / GW), fy - 2 - Math.round(OY * sy), w, h);
  }
}
/** Where his near hand is in a frame (feet-relative, facing right), for the sling and the hammer. */
export function handOf(name: string): [number, number] { const f = FRAMES[name] || FRAMES.stand; return [f.na[2], f.na[3] - 1]; }
