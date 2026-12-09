// Sling 2: the engine's own painting. The tile cache (a level's still tiles painted once into 256 px
// chunks, each tile by its pack's paintTile with its neighbours and variant), and the default art for
// what a pack may leave to the engine: water, spikes, ledges, '#', bump blocks, the gas-lamp checkpoint,
// the goal, platforms; plus the collectibles, the planted Y and the sling's cord and pouch.
import { T, type CityPack, type Ctx, type Neighbors } from './api';
import { R, P, L, PAL, hash, sprite, dither, E } from './pix';
import { S_WATER, isSlope } from './physics2';
import type { World } from './engine-world';

const CH = 16;   // tiles per chunk side

// ── does the pack paint this name? (else the engine's default) ──
const paintsCache = new WeakMap<CityPack, Map<string, boolean>>();
let scratch: HTMLCanvasElement | null = null;
const ALL: Neighbors = { u: true, d: true, l: true, r: true, ul: true, ur: true, dl: true, dr: true, variant: 0 };
function painted(fn: (g: Ctx) => void) {
  if (!scratch) { scratch = document.createElement('canvas'); scratch.width = 64; scratch.height = 64; }
  const g = scratch.getContext('2d', { willReadFrequently: true })!;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 64, 64);
  try { fn(g); } catch { return false; }
  const d = g.getImageData(0, 0, 64, 64).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 0) return true;
  return false;
}
export function packPaints(pack: CityPack, name: string, decor = false) {
  let m = paintsCache.get(pack); if (!m) { m = new Map(); paintsCache.set(pack, m); }
  const k = (decor ? 'd:' : 't:') + name;
  let v = m.get(k);
  if (v === undefined) {
    v = decor ? !!pack.paintDecor && painted((g) => pack.paintDecor!(g, name, 32, 48, 0)) : painted((g) => pack.paintTile(g, name, 24, 24, 0, ALL));
    m.set(k, v);
  }
  return v;
}

export function neighbors(W: World, tx: number, ty: number): Neighbors {
  const c = W.at(tx, ty);
  const same = (x: number, y: number) => (x < 0 || x >= W.w || y < 0 || y >= W.h ? true : W.at(x, y) === c);
  return { u: same(tx, ty - 1), d: same(tx, ty + 1), l: same(tx - 1, ty), r: same(tx + 1, ty), ul: same(tx - 1, ty - 1), ur: same(tx + 1, ty - 1), dl: same(tx - 1, ty + 1), dr: same(tx + 1, ty + 1), variant: Math.floor(hash(tx, ty) * 4) };
}

/** Paint one tile cell (static or animated) at screen px. */
export function paintCell(g: Ctx, W: World, tx: number, ty: number, px: number, py: number, t: number) {
  const rule = W.ruleAt(tx, ty); if (!rule) return;
  const nb = neighbors(W, tx, ty);
  const name = rule.tile;
  if (DEFAULTS[name] && !packPaints(W.pack, name)) DEFAULTS[name](g, px, py, t, nb, W, tx, ty);
  else W.pack.paintTile(g, name, px, py, t, nb);
}

export class TileCache {
  chunks = new Map<number, HTMLCanvasElement>();
  anim = new Map<number, number[]>();   // chunk -> animated cell indices
  constructor(public W: World) {}
  private key(cx: number, cy: number) { return cy * 1000 + cx; }
  private build(cx: number, cy: number) {
    const W = this.W;
    const c = document.createElement('canvas'); c.width = CH * T; c.height = CH * T;
    const g = c.getContext('2d')!;
    const anim: number[] = [];
    const x0 = cx * CH, y0 = cy * CH;
    for (let ty = y0 - 1; ty <= y0 + CH; ty++) for (let tx = x0 - 1; tx <= x0 + CH; tx++) {
      const rule = W.ruleAt(tx, ty); if (!rule) continue;
      const inside = tx >= x0 && tx < x0 + CH && ty >= y0 && ty < y0 + CH;
      if (rule.animated || W.bumps.has(ty * W.w + tx)) { if (inside) anim.push(ty * W.w + tx); continue; }
      paintCell(g, W, tx, ty, (tx - x0) * T, (ty - y0) * T, 0);
    }
    this.chunks.set(this.key(cx, cy), c); this.anim.set(this.key(cx, cy), anim);
    return c;
  }
  /** Draw the tiles visible to a camera (top-left camX, camY), animated ones live. */
  draw(g: Ctx, camX: number, camY: number, t: number) {
    const W = this.W;
    if (W.dirty.size) {
      for (const i of Array.from(W.dirty)) { const tx = i % W.w, ty = Math.floor(i / W.w); for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) this.chunks.delete(this.key(Math.floor((tx + dx) / CH), Math.floor((ty + dy) / CH))); }
      W.dirty.clear();
    }
    const cx0 = Math.floor(camX / (CH * T)), cx1 = Math.floor((camX + 320) / (CH * T));
    const cy0 = Math.floor(camY / (CH * T)), cy1 = Math.floor((camY + 180) / (CH * T));
    for (let cy = Math.max(0, cy0); cy <= cy1; cy++) for (let cx = Math.max(0, cx0); cx <= cx1; cx++) {
      if (cx * CH >= W.w || cy * CH >= W.h) continue;
      const c = this.chunks.get(this.key(cx, cy)) || this.build(cx, cy);
      g.drawImage(c, cx * CH * T - camX, cy * CH * T - camY);
    }
    for (let cy = Math.max(0, cy0); cy <= cy1; cy++) for (let cx = Math.max(0, cx0); cx <= cx1; cx++) {
      for (const i of this.anim.get(this.key(cx, cy)) || []) {
        const tx = i % W.w, ty = Math.floor(i / W.w);
        const px = tx * T - camX, py = ty * T - camY;
        if (px < -T || px > 320 || py < -T || py > 180) continue;
        const bp = W.bumps.get(i);
        if (bp) drawBump(g, W, bp.used, px, py - Math.round(Math.sin(Math.min(1, bp.anim / 0.18) * Math.PI) * 4), t, tx, ty);
        else paintCell(g, W, tx, ty, px, py, t);
      }
    }
  }
}

// ── defaults ──
type Painter = (g: Ctx, x: number, y: number, t: number, nb: Neighbors, W: World, tx: number, ty: number) => void;
const DEFAULTS: Record<string, Painter> = {
  water_top(g, x, y, t, _nb, _W, tx) {
    R(g, x, y + 3, T, T - 3, 13);
    for (let i = 0; i < T; i++) { const w = Math.round(Math.sin((tx * T + i) * 0.4 + t * 3) * 1.2); R(g, x + i, y + 3 + w, 1, 1, (tx * T + i + Math.floor(t * 6)) % 7 === 0 ? 41 : 18); R(g, x + i, y + 4 + w, 1, 1, 15); }
    for (let k = 0; k < 2; k++) { const sx = (Math.floor(hash(tx, k) * 14) + Math.floor(t * 8 + k * 5)) % 14; R(g, x + sx, y + 8 + k * 4, 3, 1, 14); }
  },
  water(g, x, y, t, _nb, _W, tx, ty) {
    R(g, x, y, T, T, 13);
    dither(g, x, y + 8, T, 8, 13, 12, 0.5);
    const sx = (Math.floor(hash(tx, ty) * 16) + Math.floor(t * 5)) % 16; R(g, x + sx, y + 4, 2, 1, 14);
  },
  spikes(g, x, y) {
    for (let i = 0; i < 4; i++) { const sx = x + i * 4; for (let j = 0; j < 6; j++) { const w = Math.max(1, Math.round((j + 1) * 0.66)); R(g, sx + 2 - Math.floor(w / 2), y + 10 + j, w, 1, j < 2 ? 18 : 16); } R(g, sx + 1, y + 11, 1, 2, 41); }
    R(g, x, y + 15, T, 1, 14);
  },
  ledge(g, x, y, _t, nb) {
    R(g, x, y, T, 5, 31); R(g, x, y, T, 1, 32); R(g, x, y + 4, T, 1, 30);
    if (!nb.l) R(g, x, y, 1, 5, 30); if (!nb.r) R(g, x + T - 1, y, 1, 5, 30);
    R(g, x + 7, y + 1, 1, 3, 30);
    if (!nb.l) { R(g, x + 1, y + 5, 2, 5, 30); } if (!nb.r) { R(g, x + T - 3, y + 5, 2, 5, 30); }
  },
  solid(g, x, y, _t, nb, _W, tx, ty) {
    R(g, x, y, T, T, 14); R(g, x, y, T, 1, nb.u ? 14 : 16); R(g, x, y, 1, T, nb.l ? 14 : 15);
    R(g, x + T - 1, y, 1, T, nb.r ? 14 : 13); R(g, x, y + T - 1, T, 1, nb.d ? 14 : 13);
    if (hash(tx, ty) > 0.5) R(g, x + 4, y + 6, 5, 1, 13);
  },
  bump_used(g, x, y) { R(g, x, y, T, T, 1); R(g, x + 1, y + 1, T - 2, T - 2, 30); R(g, x + 1, y + 1, T - 2, 1, 31); for (const [a, b] of [[2, 2], [13, 2], [2, 13], [13, 13]]) P(g, x + a, y + b, 1); },
  plat(g, x, y, _t, nb) {
    R(g, x, y, T, 6, 1); R(g, x, y + 1, T, 4, 31); R(g, x, y + 1, T, 1, 32); R(g, x + (nb.l ? 0 : 1), y + 5, T - (nb.l ? 0 : 1) - (nb.r ? 0 : 1), 1, 30);
    if (!nb.l) R(g, x, y, 1, 6, 1); if (!nb.r) R(g, x + T - 1, y, 1, 6, 1);
    R(g, x + 5, y + 2, 1, 2, 30); R(g, x + 11, y + 2, 1, 2, 30);
  },
};

function drawBump(g: Ctx, W: World, used: boolean, x: number, y: number, t: number, tx: number, ty: number) {
  const nb = neighbors(W, tx, ty);
  const name = used ? 'bump_used' : 'bump';
  if (packPaints(W.pack, name)) { W.pack.paintTile(g, name, x, y, t, nb); return; }
  if (used) { DEFAULTS.bump_used(g, x, y, t, nb, W, tx, ty); return; }
  // a lavender stone block with a glinting spark
  R(g, x, y, T, T, 1); R(g, x + 1, y + 1, T - 2, T - 2, 35); R(g, x + 1, y + 1, T - 2, 1, 37); R(g, x + 1, y + 1, 1, T - 2, 36);
  R(g, x + 1, y + T - 2, T - 2, 1, 34); R(g, x + T - 2, y + 1, 1, T - 2, 34);
  for (const [a, b] of [[2, 2], [13, 2], [2, 13], [13, 13]]) P(g, x + a, y + b, 34);
  const ph = Math.floor(t * 6 + tx) % 6, c = ph < 2 ? 41 : ph < 4 ? 11 : 40;
  R(g, x + 7, y + 4, 2, 8, c); R(g, x + 4, y + 7, 8, 2, c); R(g, x + 6, y + 6, 4, 4, 41);
}

export function paintPlat(g: Ctx, W: World, tile: string, x: number, y: number, w: number, t: number) {
  const n = Math.max(1, Math.round(w / T));
  const own = packPaints(W.pack, tile);
  for (let i = 0; i < n; i++) {
    const nb: Neighbors = { u: false, d: false, l: i > 0, r: i < n - 1, ul: false, ur: false, dl: false, dr: false, variant: i % 4 };
    if (own) W.pack.paintTile(g, tile, x + i * T, y, t, nb); else DEFAULTS.plat(g, x + i * T, y, t, nb, W, 0, 0);
  }
}

// ── checkpoint, goal ──
export function drawCheckpoint(g: Ctx, W: World, x: number, y: number, lit: boolean, t: number) {
  const name = lit ? 'checkpoint_lit' : 'checkpoint';
  if (packPaints(W.pack, name, true)) { W.pack.paintDecor!(g, name, x, y, t); return; }
  // a gas lamp: iron post, glass lantern; lit, a warm flame and a soft halo
  R(g, x - 1, y - 26, 3, 26, 1); R(g, x, y - 26, 1, 26, 3); R(g, x - 3, y - 3, 7, 3, 1); R(g, x - 2, y - 3, 5, 1, 4);
  R(g, x - 4, y - 36, 9, 10, 1); R(g, x - 3, y - 35, 7, 8, lit ? 10 : 2);
  if (lit) { const f = Math.floor(t * 10) % 3; R(g, x - 1, y - 33 + (f === 0 ? 1 : 0), 3, 4, 11); P(g, x, y - 34, 41); R(g, x - 3, y - 35, 7, 1, 9); }
  else { R(g, x - 3, y - 35, 1, 8, 4); }
  R(g, x - 5, y - 37, 11, 2, 1); R(g, x - 2, y - 39, 5, 2, 1); P(g, x, y - 40, 1);
  if (lit) { for (let a = 0; a < 24; a++) { const r = 9 + (Math.floor(t * 4) % 2), an = a / 24 * Math.PI * 2; if (a % 2 === 0) P(g, Math.round(x + Math.cos(an) * r), Math.round(y - 31 + Math.sin(an) * r), 9); } }
}
export function drawGoal(g: Ctx, W: World, x: number, y: number, t: number, reached: boolean) {
  if (packPaints(W.pack, 'goal', true)) { W.pack.paintDecor!(g, 'goal', x, y, t); return; }
  // a pole with the &Goliath banner: the lavender Y on navy
  R(g, x - 1, y - 64, 3, 64, 1); R(g, x, y - 64, 1, 64, 43); E(g, x, y - 66, 2, 2, 11);
  const by = reached ? y - 60 : y - 24 - Math.round((1 - Math.min(1, t * 0)) * 0) - 28;
  const wave = Math.floor(t * 6) % 2;
  R(g, x + 2, by, 16, 11, 1); R(g, x + 2, by + 1, 15 - wave, 9, 0);
  R(g, x + 6, by + 2, 2, 3, 37); R(g, x + 11, by + 2, 2, 3, 37); R(g, x + 8, by + 4, 3, 2, 37); R(g, x + 9, by + 5, 1, 4, 37);
  R(g, x - 6, y - 4, 13, 4, 1); R(g, x - 5, y - 4, 11, 1, 43);
}

// ── collectibles ──
const STONE = [' aaaa ', 'abbbca', 'abbbba', 'adbbba', ' aaaa '];
export function drawItem(g: Ctx, kind: string, x: number, y: number, t: number, ph: number) {
  const bob = Math.round(Math.sin(t * 3 + ph) * 1.5);
  if (kind === 'stone') {
    // a big smooth stone, glinting: the light catches it every second or so
    const gx = Math.round(x), gy = Math.round(y) + bob;
    for (let a = 0; a < 16; a++) { const an = a / 16 * Math.PI * 2 + t; if (a % 4 === 0) P(g, Math.round(gx + Math.cos(an) * 7), Math.round(gy + Math.sin(an) * 6), 37); }
    sprite(g, STONE, { a: 1, b: 41, c: 11, d: 43 }, gx - 3, gy - 2);
    R(g, gx - 2, gy + 1, 4, 1, 42);
    const gl = (t * 1.1 + ph) % 1.6;
    if (gl < 0.3) { const k = gl < 0.1 || gl > 0.2 ? 2 : 3; L(g, gx + 1, gy - 2 - k, gx + 1, gy - 2 + k, 41); L(g, gx + 1 - k, gy - 2, gx + 1 + k, gy - 2, 41); }
  } else if (kind === 'spark') {
    const f = Math.floor(t * 8 + ph * 5) % 8;
    const gx = Math.round(x), gy = Math.round(y) + bob;
    const c = f < 2 ? 41 : f < 5 ? 11 : 10;
    R(g, gx - 1, gy - 1, 3, 3, 9); R(g, gx, gy - 2, 1, 5, c); R(g, gx - 2, gy, 5, 1, c); P(g, gx, gy, 41);
    if (f === 0) { P(g, gx, gy - 3, 41); P(g, gx, gy + 3, 41); P(g, gx - 3, gy, 41); P(g, gx + 3, gy, 41); }
  } else if (kind === 'y') {
    const gx = Math.round(x), gy = Math.round(y) + bob;
    drawStakeSprite(g, gx, gy + 6, 0, 0);
    if (Math.floor(t * 3 + ph) % 3 === 0) P(g, gx + 3, gy - 6, 41);
  } else if (kind === 'heart') {
    const gx = Math.round(x), gy = Math.round(y);
    sprite(g, [' aa aa ', 'abbabba', 'abccbba', 'abbbbba', ' abbba ', '  aba  ', '   a   '], { a: 1, b: 39, c: 40 }, gx - 3, gy - 3);
  }
}

// ── the staked Y ──
const YS = ['aa     aa', 'apa   apa', 'apa   apa', 'aca   aca', ' aca aca ', ' abcacba ', '  abcba  ', '   aca   ', '   aba   ', '   aba   ', '   aba   ', '   aba   ', '    a    '];
/** The Y with its foot at (x, y) (y = the ground), sunk by `sink` px, wobbling. */
export function drawStakeSprite(g: Ctx, x: number, y: number, sink: number, wob: number, face = 1) {
  const top = y - 12 + Math.round(sink);
  const w = wob > 0 ? Math.round(Math.sin(wob * 1.3) * Math.min(2, wob / 5)) : 0;
  YS.forEach((row, j) => {
    const yy = top + j; if (yy >= y) return;
    const o = j < 5 ? w : j < 8 ? Math.round(w / 2) : 0;
    for (let i = 0; i < row.length; i++) { const k = row[i]; if (k === ' ') continue; P(g, x - 4 + (face < 0 ? 8 - i : i) + o, yy, k === 'a' ? 1 : k === 'b' ? 34 : k === 'c' ? 37 : 39); }
  });
}
/** The band at rest between the fork's tips. */
export function drawBandRest(g: Ctx, x: number, y: number, sink: number) {
  const ty = y - 12 + Math.round(sink) + 2;
  L(g, x - 2, ty, x, ty + 2, 39); L(g, x + 2, ty, x, ty + 2, 40); R(g, x - 1, ty + 2, 3, 2, 1); P(g, x, ty + 2, 40);
}
export function drawBandPulled(g: Ctx, x: number, y: number, sink: number, hx: number, hy: number, tense: boolean, back: boolean) {
  const ty = y - 12 + Math.round(sink) + 2;
  if (back) L(g, x + 2, ty, hx, hy, 38); else { L(g, x - 3, ty, hx, hy + 1, tense ? 40 : 39); R(g, hx - 1, hy - 1, 3, 3, 1); P(g, hx, hy, 40); }
}

// ── the shepherd's sling: cord and pouch ──
export function drawPouch(g: Ctx, x: number, y: number, hot: boolean) {
  x = Math.round(x); y = Math.round(y);
  if (hot) { R(g, x - 3, y - 2, 7, 5, 39); R(g, x - 2, y - 3, 5, 7, 39); }
  R(g, x - 2, y - 1, 5, 3, 1); R(g, x - 1, y - 2, 3, 5, 1); R(g, x - 1, y - 1, 3, 3, 31); R(g, x - 1, y - 1, 2, 2, 38); P(g, x - 1, y - 1, 41);
}
export function drawCord(g: Ctx, x0: number, y0: number, x1: number, y1: number) { L(g, Math.round(x0) + 1, Math.round(y0) + 1, Math.round(x1) + 1, Math.round(y1) + 1, 1); L(g, Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1), 11); }
/** The sling hanging from his belt at rest. */
export function drawSlingRest(g: Ctx, x: number, y: number, face: number, sw: number) {
  // looped at his belt, the pouch hanging at his hip
  const bx = Math.round(x - face * 4), by = Math.round(y - 12);
  L(g, bx, by, bx - face + sw, by + 4, 11); L(g, bx + face, by, bx + sw, by + 4, 10);
  R(g, bx - face + sw - (face < 0 ? 1 : 0), by + 5, 2, 2, 1); P(g, bx - face + sw, by + 5, 31);
}

export function isWaterCell(W: World, tx: number, ty: number) { return W.at(tx, ty) === S_WATER; }
export { isSlope, PAL };
