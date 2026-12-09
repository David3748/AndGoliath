// Ellicott City's tileset, painted in whole pixels from sample 03's palette. Light from the upper left:
// lit top/left edges, shadowed right/bottom. Materials: the Patapsco valley's earth and granite outcrops,
// Main Street's granite ashlar and brick, painted stucco, green-painted shopfronts, striped awnings,
// bracketed cornices, the B&O station's slate roof and cupola, St. Paul's granite and lancets.
import type { Ctx, Neighbors, TileRule } from '../../api';
import { R, P, L, poly, hash } from '../../pix';

/** The legend: map letters -> tiles. Facades are background (solid 'none'); their cornices are one-way. */
export const LEGEND: Record<string, TileRule> = {
  D: { solid: 'full', tile: 'earth' },
  R: { solid: 'full', tile: 'rock' },
  L: { solid: 'oneway', tile: 'bough' },
  A: { solid: 'full', tile: 'ashlar' },
  P: { solid: 'full', tile: 'street' },
  E: { solid: 'slopeR', tile: 'steps' },
  r: { solid: 'full', tile: 'rails' },
  t: { solid: 'full', tile: 'tiber', animated: true },
  S: { solid: 'full', tile: 'slate' },
  '[': { solid: 'slopeR', tile: 'slate_up' },
  ']': { solid: 'slopeL', tile: 'slate_down' },
  u: { solid: 'full', tile: 'cupola' },
  h: { solid: 'full', tile: 'chimney' },
  '-': { solid: 'oneway', tile: 'cornice' },
  a: { solid: 'bouncy', tile: 'awning' },
  e: { solid: 'bouncy', tile: 'awning_green' },
  b: { solid: 'oneway', tile: 'balcony' },
  F: { solid: 'none', tile: 'granite_wall' },
  N: { solid: 'none', tile: 'granite_window' },
  H: { solid: 'none', tile: 'brick_wall' },
  M: { solid: 'none', tile: 'brick_window' },
  J: { solid: 'none', tile: 'stucco_wall' },
  I: { solid: 'none', tile: 'stucco_window' },
  U: { solid: 'none', tile: 'shop_window' },
  V: { solid: 'none', tile: 'shop_door' },
  Q: { solid: 'none', tile: 'shop_fascia' },
  k: { solid: 'none', tile: 'logs' },
  c: { solid: 'none', tile: 'culvert_l' },
  q: { solid: 'none', tile: 'culvert_r' },
  ':': { solid: 'none', tile: 'waterfall', animated: true },
  C: { solid: 'none', tile: 'church_wall' },
  W: { solid: 'none', tile: 'lancet' },
  Y: { solid: 'none', tile: 'lancet_top' },
  B: { solid: 'none', tile: 'belfry' },
  X: { solid: 'none', tile: 'fake_wall' },
  Z: { solid: 'none', tile: 'cellar' },
};

// ── tiny helpers ────────────────────────────────────────────────────────────────────────────
/** A seeded stream of numbers in [0, 1) for one tile's details. */
function rng(seed: number) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const NAMES: Record<string, number> = {};
const sid = (name: string) => NAMES[name] ?? (NAMES[name] = name.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) & 0xffff);

/** Courses of dressed stone: rows of blocks, each with a lit top/left and a shadowed bottom. */
function courses(g: Ctx, x: number, y: number, w: number, h: number, ch: number, seed: number,
  c: { face: number; lit: number; dark: number; joint: number; alt?: number }) {
  const r = rng(seed);
  for (let cy = 0, row = 0; cy < h; cy += ch, row++) {
    const hh = Math.min(ch, h - cy);
    let cx = -Math.floor(r() * 10) - (row % 2) * 5;
    while (cx < w) {
      const bw = 7 + Math.floor(r() * 7);
      const x0 = Math.max(0, cx), x1 = Math.min(w, cx + bw);
      if (x1 > x0) {
        const f = c.alt !== undefined && r() < 0.25 ? c.alt : c.face;
        R(g, x + x0, y + cy, x1 - x0, hh, f);
        R(g, x + x0, y + cy, x1 - x0, 1, c.lit);
        if (cx >= 0) R(g, x + x0, y + cy, 1, hh - 1, c.lit);
        R(g, x + x0, y + cy + hh - 1, x1 - x0, 1, c.dark);
        if (x1 < w) R(g, x + x1 - 1, y + cy, 1, hh, c.joint);
        if (r() < 0.3) P(g, x + x0 + 2 + Math.floor(r() * Math.max(1, x1 - x0 - 4)), y + cy + 2 + Math.floor(r() * Math.max(1, hh - 4)), c.dark);
      }
      cx += bw;
    }
  }
}

/** Running-bond brick: 2 px courses with mortar lines, a few darker and lighter bricks. */
function bricks(g: Ctx, x: number, y: number, w: number, h: number, seed: number, face = 25, lit = 26, mortar = 24, dark = 44) {
  const r = rng(seed);
  R(g, x, y, w, h, face);
  for (let yy = 0; yy < h; yy += 3) {
    R(g, x, y + yy + 2, w, 1, mortar);
    const off = (yy / 3) % 2 ? 3 : 0;
    for (let xx = -off; xx < w; xx += 6) {
      if (xx + 5 < w && xx + 5 >= 0) P(g, x + xx + 5, y + yy, mortar), P(g, x + xx + 5, y + yy + 1, mortar);
      const v = r();
      if (v < 0.16) R(g, x + Math.max(0, xx), y + yy, Math.min(5, w - Math.max(0, xx)), 2, lit);
      else if (v < 0.26) R(g, x + Math.max(0, xx), y + yy, Math.min(5, w - Math.max(0, xx)), 2, dark);
    }
  }
}

// ── the painters ────────────────────────────────────────────────────────────────────────────
type Painter = (g: Ctx, x: number, y: number, t: number, nb: Neighbors, v: number) => void;

const earth: Painter = (g, x, y, _t, nb, v) => {
  const r = rng(v * 17 + 3);
  R(g, x, y, 16, 16, 24);
  for (let i = 0; i < 7; i++) { const a = Math.floor(r() * 15), b = Math.floor(r() * 15); R(g, x + a, y + b, 2, 1, r() < 0.5 ? 30 : 2); }
  if (r() < 0.6) { const a = 2 + Math.floor(r() * 10), b = 5 + Math.floor(r() * 8); R(g, x + a, y + b, 4, 3, 44); R(g, x + a, y + b, 3, 1, 5); P(g, x + a + 3, y + b + 2, 1); }
  if (!nb.u) {
    R(g, x, y, 16, 6, 30);
    for (let i = 0; i < 16; i++) { const d = 4 + ((i * 7 + v * 3) % 3); R(g, x + i, y + d, 1, 2, i % 3 ? 30 : 31); }
    R(g, x, y, 16, 3, 21); R(g, x, y, 16, 1, 22);
    for (let i = 0; i < 16; i += 2) { const d = 3 + ((i * 5 + v) % 3); R(g, x + i, y + 3, 1, d - 2, 20); }
    for (let i = 0; i < 5; i++) { const a = Math.floor(r() * 15); P(g, x + a, y + Math.floor(r() * 3), [32, 27, 33, 31][Math.floor(r() * 4)]); }
    for (let i = 1; i < 16; i += 5) P(g, x + i + (v % 2), y, 23);
    if (!nb.l) { R(g, x, y, 1, 7, 20); P(g, x, y, 22); }
    if (!nb.r) { R(g, x + 15, y + 1, 1, 6, 19); }
  }
  if (!nb.l) R(g, x, y + (nb.u ? 0 : 7), 1, nb.u ? 16 : 9, 30);
  if (!nb.r) R(g, x + 15, y + (nb.u ? 0 : 7), 1, nb.u ? 16 : 9, 1);
};

const ROCK_FACETS: [number, number[]][][] = [
  // slabs and boulders of the Patapsco's granite, 4 hand-cut patterns: [colour, polygon]
  [[6, [0, 0, 16, 0, 16, 5, 9, 9, 0, 7]], [5, [0, 7, 9, 9, 16, 5, 16, 16, 0, 16]], [4, [9, 9, 16, 5, 16, 16, 12, 16]]],
  [[6, [0, 0, 8, 0, 10, 6, 6, 10, 0, 9]], [5, [8, 0, 16, 0, 16, 8, 10, 6]], [4, [0, 9, 6, 10, 10, 6, 16, 8, 16, 16, 0, 16]]],
  [[5, [0, 0, 16, 0, 16, 4, 0, 6]], [6, [0, 6, 16, 4, 16, 9, 0, 11]], [4, [0, 11, 16, 9, 16, 16, 0, 16]]],
  [[6, [0, 0, 11, 0, 9, 16, 0, 16]], [5, [11, 0, 16, 0, 16, 16, 9, 16]], [4, [12, 6, 16, 4, 16, 16, 11, 16]]],
];
const rock: Painter = (g, x, y, _t, nb, v) => {
  // a granite outcrop: angular slabs, lit faces up-left, dark seams, mica specks, moss on top
  R(g, x, y, 16, 16, 5);
  const fs = ROCK_FACETS[v & 3];
  for (const [c, pts] of fs) poly(g, c, pts.map((p, i) => p + (i % 2 ? y : x)));
  for (const [, pts] of fs) for (let i = 0; i + 3 < pts.length; i += 2) {
    const ax = pts[i], ay = pts[i + 1], bx = pts[i + 2], by = pts[i + 3];
    const inner = !(ax === bx && (ax === 0 || ax === 16)) && !(ay === by && (ay === 0 || ay === 16));
    if (inner) L(g, x + Math.min(15, ax), y + Math.min(15, ay), x + Math.min(15, bx), y + Math.min(15, by), 3);
  }
  const r = rng(v * 29 + 11);
  for (let i = 0; i < 5; i++) P(g, x + 1 + Math.floor(r() * 14), y + 1 + Math.floor(r() * 14), i < 2 ? 42 : i < 4 ? 3 : 44);
  if (!nb.u) {
    R(g, x, y, 16, 2, 42); R(g, x, y, 16, 1, 43);
    for (let i = 0; i < 16; i++) if ((i + v) % 5 < 3) { P(g, x + i, y, 21); if ((i + v) % 5 === 1) { P(g, x + i, y + 1, 21); P(g, x + i, y + 2, 20); } }
    for (let i = 2; i < 16; i += 6) P(g, x + i + (v % 3), y, 22);
  }
  if (!nb.l) { R(g, x, y, 1, 16, 42); P(g, x + 1, y + 3 + v, 6); }
  if (!nb.r) { R(g, x + 15, y, 1, 16, 2); }
  if (!nb.d) R(g, x, y + 15, 16, 1, 2);
  if (nb.u && nb.l && nb.r && nb.ul && nb.ur) { g.globalAlpha = 0.3; R(g, x, y, 16, 16, 2); g.globalAlpha = 1; }
};

const bough: Painter = (g, x, y, _t, nb, v) => {
  // an oak bough: a branch under a clump of autumn leaves
  R(g, x, y + 5, 16, 3, 30); R(g, x, y + 5, 16, 1, 31); R(g, x, y + 7, 16, 1, 1);
  if (!nb.l) { R(g, x, y + 4, 2, 5, 30); }
  const r = rng(v * 13 + 5);
  for (let i = 0; i < 9; i++) {
    const a = Math.floor(r() * 14), b = Math.floor(r() * 4);
    R(g, x + a, y + b, 3, 2, i % 3 === 0 ? 26 : 32); P(g, x + a, y + b, i % 3 === 0 ? 27 : 33);
  }
  R(g, x, y + 4, 16, 1, 25);
  for (let i = 0; i < 16; i += 3) P(g, x + i + (v % 2), y + 9 + ((i + v) % 3), 31);
  if (!nb.r) { R(g, x + 14, y + 2, 2, 5, 26); P(g, x + 15, y + 8, 32); }
};

const ashlar: Painter = (g, x, y, _t, nb, v) => {
  const edge = !nb.u;
  courses(g, x, y, 16, 16, 8, v * 7 + 1, edge ? { face: 42, lit: 43, dark: 5, joint: 44, alt: 16 } : { face: 6, lit: 42, dark: 4, joint: 44, alt: 5 });
  if (!nb.u) { R(g, x, y, 16, 3, 43); R(g, x, y, 16, 1, 11); R(g, x, y + 3, 16, 1, 6); R(g, x, y + 4, 16, 1, 44); }
  if (!nb.l) R(g, x, y, 1, 16, 10);
  if (!nb.r) R(g, x + 15, y, 1, 16, 44);
  if (nb.u && nb.l && nb.ul) { // deep interior: darker, calmer
    g.globalAlpha = nb.r && nb.ur ? 0.5 : 0.3; R(g, x, y, 16, 16, 3); g.globalAlpha = 1;
  }
};

const street: Painter = (g, x, y, _t, nb, v) => {
  if (!nb.u) {
    // a brick sidewalk on a granite curb, then the terrace's granite retaining wall
    R(g, x, y, 16, 5, 31);
    for (let yy = 0; yy < 5; yy += 2) for (let xx = (yy / 2) % 2 ? 0 : 2; xx < 16; xx += 4) P(g, x + xx, y + yy + 1, 30);
    R(g, x, y + 1, 16, 1, 30); R(g, x, y + 3, 16, 1, 30);
    R(g, x, y, 16, 1, 9);
    for (let i = (v * 5) % 7; i < 16; i += 7) P(g, x + i, y, 32);
    R(g, x, y + 5, 16, 2, 43); R(g, x, y + 5, 16, 1, 10); R(g, x, y + 7, 16, 1, 44);
    courses(g, x, y + 8, 16, 8, 8, v * 11 + 2, { face: 5, lit: 6, dark: 3, joint: 2 });
  } else {
    courses(g, x, y, 16, 16, 8, v * 11 + 2, { face: 4, lit: 5, dark: 2, joint: 2, alt: 3 });
    if (nb.l && nb.r && nb.ul && nb.ur) { g.globalAlpha = 0.35; R(g, x, y, 16, 16, 1); g.globalAlpha = 1; }
  }
  if (!nb.l) { R(g, x, y, 1, 16, nb.u ? 6 : 10); if (!nb.u) R(g, x, y + 5, 1, 11, 42); }
  if (!nb.r) R(g, x + 15, y, 1, 16, 2);
};

const steps: Painter = (g, x, y, _t, _nb, v) => {
  // Church Road's granite steps rising to the right: four treads of 4 px
  for (let i = 0; i < 4; i++) {
    const sx = x + i * 4, sy = y + 12 - i * 4;
    R(g, sx, sy, 16 - i * 4, 16 - (12 - i * 4), 5);
    R(g, sx, sy, 4, 1, 43); R(g, sx, sy + 1, 4, 1, 42); R(g, sx, sy + 1, 1, 3, 6);
    R(g, sx + 3, sy + 2, 1, 2, 44);
  }
  courses(g, x, y + 14, 16, 2, 2, v, { face: 4, lit: 5, dark: 3, joint: 2 });
};

const rails: Painter = (g, x, y, _t, nb, v) => {
  courses(g, x, y + 6, 16, 10, 5, v * 3 + 9, { face: 42, lit: 43, dark: 5, joint: 44 });
  R(g, x, y + 4, 16, 2, 6); R(g, x, y + 6, 16, 1, 44);
  for (let i = (v % 2) * 2; i < 16; i += 5) { R(g, x + i, y + 2, 3, 2, 30); P(g, x + i, y + 2, 31); }
  R(g, x, y + 1, 16, 1, 43); R(g, x, y, 16, 1, 41); R(g, x, y + 2, 16, 1, 3);
  if (!nb.l) { R(g, x, y, 1, 16, 10); }
  if (!nb.r) { R(g, x + 15, y, 1, 16, 44); }
};

const tiber: Painter = (g, x, y, t, nb, v) => {
  // the Tiber's bed: cobbles under a shallow sheet of running water
  courses(g, x, y + 6, 16, 10, 5, v * 5 + 4, { face: 4, lit: 5, dark: 2, joint: 2 });
  if (!nb.u) {
    R(g, x, y, 16, 7, 14); R(g, x, y, 16, 1, 16); R(g, x, y + 6, 16, 1, 13);
    const s = Math.floor(t * 18);
    for (let i = 0; i < 4; i++) { const a = ((i * 5 + s + v * 3) % 18) - 2; R(g, x + a, y + 2 + (i % 3) * 1, 3, 1, i % 2 ? 17 : 41); }
  }
};

const slate = (dir: 0 | 1 | -1): Painter => (g, x, y, _t, nb, v) => {
  // a slate roof: courses of dark slate with a lit ridge; slopes cut on the diagonal
  const shape = (xx: number) => (dir === 1 ? 15 - xx : dir === -1 ? xx : 0);   // top row at column xx
  for (let xx = 0; xx < 16; xx++) {
    const top = shape(xx);
    R(g, x + xx, y + top, 1, 16 - top, 13);
    for (let yy = top + 2; yy < 16; yy += 3) P(g, x + xx, y + yy, (xx + yy + v) % 5 ? 12 : 14);
    if ((xx + Math.floor(top / 3) + v) % 4 === 0) R(g, x + xx, y + top + 2, 1, 14 - top, 12);
    P(g, x + xx, y + top, dir === 0 ? 16 : 15); if (top + 1 < 16) P(g, x + xx, y + top + 1, 14);
  }
  if (dir === 0 && !nb.u) { R(g, x, y, 16, 1, 17); }
  if (!nb.d) R(g, x, y + 15, 16, 1, 1);
};

const cupola: Painter = (g, x, y, _t, nb) => {
  // the station's cupola, two tiles wide: white posts, an arched louvered opening, a copper pyramid roof
  const left = !nb.l, right = !nb.r;
  if (!nb.u) {
    // the roof: each half slopes from its outer eave up to the finial over the middle
    for (let xx = 0; xx < 16; xx++) {
      const fromOuter = left ? xx : 15 - xx, top = Math.max(1, 13 - Math.round(fromOuter * 0.8));
      R(g, x + xx, y + top, 1, 15 - top, left ? 22 : 21); P(g, x + xx, y + top, left ? 23 : 22);
      if ((xx + top) % 3 === 0) R(g, x + xx, y + top + 2, 1, 13 - top, left ? 21 : 20);
    }
    R(g, x, y + 14, 16, 2, 41); R(g, x, y + 15, 16, 1, 43);
    if (right) { R(g, x, y - 0, 1, 2, 1); } else { R(g, x + 15, y, 1, 3, 1); P(g, x + 15, y, 33); }
    return;
  }
  R(g, x, y, 16, 16, 41);
  R(g, x + (left ? 0 : 12), y, 4, 16, left ? 41 : 43); if (left) R(g, x, y, 1, 16, 11); else R(g, x + 15, y, 1, 16, 42);
  // the arched opening (half per tile) with louvers
  const ox = left ? 5 : 0, ow = 11;
  R(g, x + ox, y + 4, ow, 10, 13);
  for (let i = 0; i < ow; i++) { const d = left ? ow - i : i + 1; const c = Math.max(0, 3 - Math.floor(d / 4)); R(g, x + ox + i, y + 4, 1, c, 41); }
  for (let i = 7; i < 14; i += 2) R(g, x + ox, y + i, ow, 1, 42);
  R(g, x, y + 14, 16, 2, 43); R(g, x, y + 15, 16, 1, 42);
};

const chimney: Painter = (g, x, y, t, nb, v) => {
  bricks(g, x + 3, y, 10, 16, v + 40);
  R(g, x + 3, y, 1, 16, 26); R(g, x + 12, y, 1, 16, 24);
  if (!nb.u) { R(g, x + 2, y, 12, 3, 43); R(g, x + 2, y, 12, 1, 11); R(g, x + 2, y + 2, 12, 1, 5); R(g, x + 5, y, 6, 1, 1); }
  void t;
};

const cornice: Painter = (g, x, y, _t, nb, v) => {
  // a bracketed cornice: a lit lip, the corona, dentils, brackets throwing shadows on the frieze below
  R(g, x, y, 16, 2, 43); R(g, x, y, 16, 1, 11);
  R(g, x, y + 2, 16, 2, 42); R(g, x, y + 4, 16, 1, 5);
  for (let i = 0; i < 16; i += 2) P(g, x + i, y + 5, 43);
  R(g, x, y + 6, 16, 1, 44);
  for (let i = (v % 2) * 4 + 1; i < 16; i += 8) { R(g, x + i, y + 5, 3, 5, 42); R(g, x + i, y + 5, 1, 5, 43); R(g, x + i + 3, y + 6, 1, 4, 1); P(g, x + i + 1, y + 9, 5); }
  if (!nb.l) { R(g, x, y, 1, 4, 10); }
  if (!nb.r) { R(g, x + 15, y, 1, 4, 5); }
};

const awning = (a: number, b: number, edge: number): Painter => (g, x, y, _t, nb, v) => {
  // a striped canvas awning over a shop's sign band; scalloped valance; the shadow of the belt course behind
  R(g, x, y, 16, 16, 2); R(g, x, y + 12, 16, 4, 1);
  for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 16; xx++) {
    const k = Math.floor((xx + 2) / 4) % 2;
    P(g, x + xx, y + yy + 1, yy < 2 ? (k ? 11 : edge) : k ? 10 : a);
  }
  R(g, x, y + 1, 16, 1, 11);
  for (let xx = 0; xx < 16; xx++) { const k = Math.floor((xx + 2) / 4) % 2, sc = (xx + 2) % 4; R(g, x + xx, y + 9, 1, sc === 0 || sc === 3 ? 1 : 2, k ? 9 : b); }
  for (let xx = 0; xx < 16; xx++) P(g, x + xx, y + 11, 1);
  if (!nb.l) { R(g, x, y + 1, 1, 10, 1); }
  if (!nb.r) { R(g, x + 15, y + 1, 1, 10, 1); L(g, x + 15, y + 9, x + 15, y + 15, 1); }
  void v;
};

const balcony: Painter = (g, x, y, _t, nb, v) => {
  // a cast-iron balcony in front of a dark doorway
  R(g, x, y, 16, 16, 44); R(g, x + 3, y + 1, 10, 15, 1); R(g, x + 4, y + 2, 8, 6, 13); P(g, x + 4, y + 2, 15);
  R(g, x, y, 16, 1, 6);
  R(g, x, y + 8, 16, 1, 42); R(g, x, y + 9, 16, 1, 1);
  for (let i = 1; i < 16; i += 3) { R(g, x + i, y + 10, 1, 5, 1); P(g, x + i, y + 10, 5); }
  for (let i = 2; i < 16; i += 6) { P(g, x + i + 1, y + 12, 6); P(g, x + i, y + 13, 1); P(g, x + i + 2, y + 13, 1); }
  R(g, x, y + 15, 16, 1, 42);
  if (!nb.l) R(g, x, y + 8, 1, 8, 1);
  if (!nb.r) R(g, x + 15, y + 8, 1, 8, 1);
  void v;
};

// facades: granite (Ellicott City's local stone, coursed rubble), brick, painted stucco
const graniteWall = (g: Ctx, x: number, y: number, v: number) => {
  R(g, x, y, 16, 16, 44);
  const r = rng(v * 37 + 2);
  for (let yy = 0; yy < 16; yy += 4) {
    let xx = -Math.floor(r() * 5);
    while (xx < 16) {
      const w = 3 + Math.floor(r() * 5), h = r() < 0.2 ? 7 : 3;
      const f = [5, 5, 6, 42][Math.floor(r() * 4)];
      R(g, x + Math.max(0, xx), y + yy, Math.min(w, 16 - Math.max(0, xx)) - (xx < 0 ? -xx : 0), Math.min(h, 16 - yy), f);
      if (xx >= 0) P(g, x + xx, y + yy, f === 42 ? 43 : 6);
      xx += w + 1;
    }
  }
};
const brickWall = (g: Ctx, x: number, y: number, v: number) => bricks(g, x, y, 16, 16, v * 41 + 1);
const stuccoWall = (g: Ctx, x: number, y: number, v: number) => {
  // painted stucco, warm cream in the last light, weathered
  R(g, x, y, 16, 16, 9);
  const r = rng(v * 3 + 77);
  for (let i = 0; i < 7; i++) P(g, x + Math.floor(r() * 16), y + Math.floor(r() * 16), r() < 0.5 ? 8 : 10);
  if (v === 2) R(g, x + 3 + Math.floor(r() * 8), y + 2, 1, 5, 8);
  R(g, x, y + 15, 16, 1, 8);
};
type Wall = (g: Ctx, x: number, y: number, v: number) => void;
const WALLS: Record<string, { wall: Wall; lintel: number; sill: number; shut: [number, number] }> = {
  granite: { wall: graniteWall, lintel: 43, sill: 42, shut: [20, 21] },
  brick: { wall: brickWall, lintel: 43, sill: 42, shut: [13, 14] },
  stucco: { wall: stuccoWall, lintel: 10, sill: 9, shut: [25, 26] },
};
/** A tall sash window with shutters; v picks lit (warm), dark, or curtained panes. */
function sash(g: Ctx, x: number, y: number, v: number, m: (typeof WALLS)[string]) {
  const wx = x + 5, wy = y + 3;
  R(g, wx - 1, wy - 2, 8, 2, m.lintel); R(g, wx - 1, wy - 2, 8, 1, 11);
  R(g, wx, wy, 6, 10, 41);
  const lit = v === 0 || v === 3, curt = v === 2;
  const pane = lit ? 33 : curt ? 26 : 13, pane2 = lit ? 11 : curt ? 27 : 15;
  R(g, wx + 1, wy + 1, 4, 4, pane); R(g, wx + 1, wy + 6, 4, 3, pane);
  P(g, wx + 1, wy + 1, pane2); P(g, wx + 1, wy + 6, pane2);
  if (lit) { R(g, wx + 1, wy + 1, 1, 4, 10); }
  if (curt) { R(g, wx + 1, wy + 1, 1, 8, 28); R(g, wx + 4, wy + 1, 1, 8, 28); }
  R(g, wx, wy + 10, 6, 1, m.sill); R(g, wx - 1, wy + 11, 8, 1, 2);
  // shutters, louvered
  for (const sx of [wx - 4, wx + 7]) {
    R(g, sx, wy, 3, 10, m.shut[0]);
    for (let i = 1; i < 10; i += 2) R(g, sx, wy + i, 3, 1, m.shut[1]);
    R(g, sx + 2, wy, 1, 10, 1);
  }
}

const shopWindow: Painter = (g, x, y, _t, nb, v) => {
  // a painted wooden shopfront: pilasters, a big lit display window of antiques, a panelled kickplate
  R(g, x, y, 16, 16, 20);
  R(g, x, y, 1, 16, 21);
  R(g, x + 1, y + 1, 14, 10, 32); R(g, x + 1, y + 1, 14, 1, 33);
  R(g, x + 1, y + 1, 2, 10, 11); P(g, x + 3, y + 2, 10);
  // goods in the window by variant: a lamp and books, a teapot, a cake stand, an old chair
  const r = rng(v * 19 + 6);
  if (v === 0) { R(g, x + 5, y + 6, 2, 5, 25); R(g, x + 4, y + 4, 4, 2, 11); R(g, x + 9, y + 8, 5, 3, 24); R(g, x + 9, y + 8, 5, 1, 26); R(g, x + 11, y + 6, 1, 2, 24); }
  else if (v === 1) { R(g, x + 5, y + 7, 6, 4, 13); R(g, x + 6, y + 6, 4, 1, 14); R(g, x + 11, y + 8, 2, 1, 13); R(g, x + 7, y + 5, 2, 1, 13); P(g, x + 6, y + 8, 15); }
  else if (v === 2) { R(g, x + 4, y + 9, 8, 1, 30); R(g, x + 7, y + 6, 1, 3, 30); R(g, x + 5, y + 4, 5, 2, 40); R(g, x + 5, y + 4, 5, 1, 41); P(g, x + 7, y + 3, 28); }
  else { R(g, x + 5, y + 4, 1, 7, 24); R(g, x + 5, y + 7, 5, 1, 24); R(g, x + 9, y + 7, 1, 4, 24); R(g, x + 5, y + 4, 3, 1, 26); P(g, x + 12, y + 5, 33); P(g, x + 12, y + 6, 11); }
  for (let i = 0; i < 3; i++) P(g, x + 4 + Math.floor(r() * 9), y + 2 + Math.floor(r() * 2), 33);
  R(g, x + 8, y + 1, 1, 10, 20);
  R(g, x, y + 11, 16, 1, 33); R(g, x, y + 12, 16, 4, 19); R(g, x + 2, y + 13, 5, 2, 20); R(g, x + 9, y + 13, 5, 2, 20);
  P(g, x + 2, y + 13, 21); P(g, x + 9, y + 13, 21);
  if (!nb.d) R(g, x, y + 15, 16, 1, 1);
};
const shopDoor: Painter = (g, x, y, _t, _nb, v) => {
  R(g, x, y, 16, 16, 20); R(g, x, y, 1, 16, 21);
  R(g, x + 3, y, 10, 16, 1);
  R(g, x + 4, y + 1, 8, 15, v % 2 ? 25 : 19); R(g, x + 4, y + 1, 1, 15, v % 2 ? 26 : 20);
  R(g, x + 5, y + 2, 6, 6, 33); R(g, x + 5, y + 2, 6, 1, 11); R(g, x + 8, y + 2, 1, 6, 30);
  R(g, x + 5, y + 10, 6, 4, v % 2 ? 24 : 1); P(g, x + 10, y + 9, 33);
  R(g, x + 2, y + 15, 12, 1, 43);
};
const shopFascia: Painter = (g, x, y, _t, _nb, v) => {
  // the sign band: dark wood with gilt letters (abstract strokes), a transom of small lit panes below
  R(g, x, y, 16, 16, 19); R(g, x, y, 16, 1, 21); R(g, x, y + 1, 16, 1, 20);
  R(g, x, y + 3, 16, 6, 1); R(g, x, y + 4, 16, 4, 19);
  const r = rng(v * 23 + 1);
  for (let i = 1; i < 15; i += 2) if (r() < 0.75) { const h = r() < 0.3 ? 3 : 2; R(g, x + i, y + 5 + (3 - h) - 1, 1, h, r() < 0.2 ? 11 : 33); }
  R(g, x, y + 10, 16, 5, 30); for (let i = 0; i < 16; i += 4) R(g, x + i + 1, y + 11, 2, 3, 33);
  for (let i = 0; i < 16; i += 4) P(g, x + i + 1, y + 11, 11);
  R(g, x, y + 15, 16, 1, 20);
};

const logs: Painter = (g, x, y, _t, nb, v) => {
  // the Thomas Isaac log cabin: squared logs with pale chinking
  for (let yy = 0; yy < 16; yy += 4) {
    R(g, x, y + yy, 16, 3, 30); R(g, x, y + yy, 16, 1, 31); R(g, x, y + yy + 3, 16, 1, 43);
    P(g, x + ((yy * 3 + v * 5) % 14) + 1, y + yy + 1, 24);
  }
  if (!nb.l) for (let yy = 0; yy < 16; yy += 4) { R(g, x, y + yy, 2, 3, 31); P(g, x, y + yy + 1, 32); }
  if (v === 1) { R(g, x + 5, y + 2, 6, 7, 1); R(g, x + 6, y + 3, 4, 5, 33); R(g, x + 6, y + 3, 4, 1, 11); R(g, x + 8, y + 3, 1, 5, 30); }
};

const culvert = (side: -1 | 1): Painter => (g, x, y, _t, _nb, v) => {
  // half of the Tiber's culvert arch: voussoirs round a dark mouth, moss on the stones
  graniteWall(g, x, y, v);
  const cx = side < 0 ? x + 16 : x, cy = y + 16;
  for (let yy = 0; yy < 16; yy++) for (let xx = 0; xx < 16; xx++) {
    const dx = x + xx + 0.5 - cx, dy = y + yy + 0.5 - cy, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 11) P(g, x + xx, y + yy, d < 8 ? 1 : 0);
    else if (d < 15) P(g, x + xx, y + yy, (Math.floor(Math.atan2(dy, dx) * 4) % 2 ? 43 : 42));
  }
  for (let i = 0; i < 4; i++) P(g, x + (side < 0 ? 6 + i * 2 : 2 + i * 2), y + 14 - i, 21);
};

const waterfall: Painter = (g, x, y, t, _nb, v) => {
  const s = Math.floor(t * 30);
  for (let xx = 0; xx < 16; xx++) {
    const lane = (xx * 7 + v) % 5;
    for (let yy = 0; yy < 16; yy++) {
      const k = (yy - s - lane * 3 + 64) % 9;
      P(g, x + xx, y + yy, k < 2 ? 41 : k < 4 ? 17 : k < 7 ? 15 : 14);
    }
  }
  R(g, x, y, 1, 16, 13);
};

const churchWall: Painter = (g, x, y, _t, nb, v) => {
  // St. Paul's: finely coursed granite, paler than Main Street's rubble
  courses(g, x, y, 16, 16, 4, v * 13 + 50, { face: 42, lit: 43, dark: 6, joint: 5 });
  if (!nb.d) { R(g, x, y + 13, 16, 3, 43); R(g, x, y + 13, 16, 1, 11); R(g, x, y + 15, 16, 1, 5); }
};
const lancet = (top: boolean): Painter => (g, x, y, t, nb, v) => {
  churchWall(g, x, y, t, nb, v);
  // a tall pointed window of stained glass, lit from inside for evensong
  const glass = (yy: number, xx: number) => [37, 28, 33, 36, 29][(xx + yy * 3 + v) % 5];
  if (top) {
    for (let yy = 4; yy < 16; yy++) {
      const half = Math.min(4, Math.floor((yy - 3) * 0.6));
      R(g, x + 8 - half - 1, y + yy, half * 2 + 2, 1, 44);
      for (let xx = -half; xx < half; xx++) P(g, x + 8 + xx, y + yy, glass(yy, xx));
    }
    P(g, x + 7, y + 3, 43); P(g, x + 8, y + 3, 43);
  } else {
    R(g, x + 3, y, 10, 13, 44);
    for (let yy = 0; yy < 12; yy++) for (let xx = -4; xx < 4; xx++) P(g, x + 8 + xx, y + yy, glass(yy, xx));
    R(g, x + 8, y, 1, 12, 44); R(g, x + 4, y + 6, 8, 1, 44);
    R(g, x + 3, y + 12, 10, 1, 43);
  }
};
const belfry: Painter = (g, x, y, _t, nb, v) => {
  // an open belfry bay: granite piers, a dark arch, louvers below
  R(g, x, y, 16, 16, 1);
  R(g, x, y, 3, 16, 42); R(g, x, y, 1, 16, 43); R(g, x + 13, y, 3, 16, 5);
  if (!nb.u || v === 0) { for (let xx = 3; xx < 13; xx++) { const h = Math.round(4 - Math.sqrt(Math.max(0, 25 - (xx - 8) * (xx - 8)))); R(g, x + xx, y, 1, Math.max(0, h + 1), 42); } }
  R(g, x + 4, y + 12, 8, 4, 2); for (let i = 12; i < 16; i += 2) R(g, x + 4, y + i, 8, 1, 3);
};

const water_top: Painter = (g, x, y, t, _nb, v) => {
  // the Patapsco at dusk: dark slate water, a rose sheen on the ripples
  R(g, x, y, 16, 16, 13);
  R(g, x, y + 4, 16, 12, 12);
  const s = t * 6;
  for (let i = 0; i < 3; i++) {
    const a = Math.floor(((i * 6 + v * 4 + s * (i % 2 ? 1 : -1)) % 20 + 20) % 20) - 3;
    R(g, x + a, y + 5 + i * 3, 4 + (i % 2) * 2, 1, i === 0 ? 28 : 14);
  }
  const k = Math.floor(t * 4 + v) % 4;
  for (let xx = 0; xx < 16; xx++) { const w = Math.round(Math.sin((xx + t * 10 + v * 4) * 0.7)); P(g, x + xx, y + 1 + w, k === xx % 4 ? 9 : 16); P(g, x + xx, y + 2 + w, 15); }
  R(g, x, y + 3, 16, 1, 14);
};
const water: Painter = (g, x, y, t, _nb, v) => {
  R(g, x, y, 16, 16, 12);
  const s = Math.floor(t * 3);
  for (let i = 0; i < 2; i++) { const a = (i * 9 + v * 5 + s) % 20 - 2; R(g, x + a, y + 4 + i * 7, 3, 1, 13); }
  if ((v + s) % 7 === 0) P(g, x + 8, y + 9, 14);
};
const spikes: Painter = (g, x, y) => {
  // broken glass and iron from the flood debris
  for (let i = 0; i < 4; i++) { poly(g, 42, [x + i * 4, y + 16, x + i * 4 + 2, y + 6 + (i % 2) * 3, x + i * 4 + 4, y + 16]); L(g, x + i * 4 + 1, y + 14, x + i * 4 + 2, y + 7 + (i % 2) * 3, 43); }
  R(g, x, y + 15, 16, 1, 3);
};
const bump: Painter = (g, x, y, t) => {
  // a granite block with a carved, glowing sling knot ('?'): hit it from below
  R(g, x, y, 16, 16, 1); R(g, x + 1, y + 1, 14, 14, 42); R(g, x + 1, y + 1, 14, 1, 43); R(g, x + 1, y + 1, 1, 14, 43);
  R(g, x + 2, y + 14, 13, 1, 5); R(g, x + 14, y + 2, 1, 13, 5);
  const glow = Math.floor(t * 3) % 3 === 0 ? 11 : 33;
  R(g, x + 6, y + 4, 4, 1, glow); R(g, x + 9, y + 5, 1, 2, glow); R(g, x + 7, y + 7, 2, 1, glow); R(g, x + 7, y + 8, 1, 1, glow); R(g, x + 7, y + 10, 1, 2, glow);
  P(g, x + 3, y + 3, 11); P(g, x + 12, y + 3, 6); P(g, x + 3, y + 12, 6); P(g, x + 12, y + 12, 6);
};
const bumpUsed: Painter = (g, x, y) => {
  R(g, x, y, 16, 16, 1); R(g, x + 1, y + 1, 14, 14, 5); R(g, x + 1, y + 1, 14, 1, 6); R(g, x + 2, y + 14, 13, 1, 3);
  P(g, x + 3, y + 3, 4); P(g, x + 12, y + 3, 4); P(g, x + 3, y + 12, 4); P(g, x + 12, y + 12, 4);
};
const ledge: Painter = (g, x, y, t, nb, v) => cornice(g, x, y, t, nb, v);

/** The B&O freight train on the bridge: a little 4-4-0 at the right end, cars behind (one-way tops). */
const train: Painter = (g, x, y, _t, nb, v) => {
  const head = !nb.r, tail = !nb.l;
  if (head) {
    // locomotive: boiler, cab at the back, stack and lamp at the front
    R(g, x, y + 5, 16, 8, 1);
    R(g, x + 1, y + 6, 10, 5, 13); R(g, x + 1, y + 6, 10, 1, 15); R(g, x + 1, y + 10, 10, 1, 12);
    R(g, x + 11, y + 4, 4, 7, 12); R(g, x + 12, y + 5, 2, 2, 33);
    R(g, x + 0, y + 1, 5, 6, 25); R(g, x + 0, y + 0, 6, 2, 1); R(g, x + 1, y + 2, 3, 3, 33);
    R(g, x + 7, y + 3, 2, 3, 1); R(g, x + 6, y + 2, 4, 1, 1);
    P(g, x + 15, y + 8, 11);
    R(g, x + 2, y + 12, 4, 4, 1); R(g, x + 9, y + 12, 4, 4, 1); P(g, x + 3, y + 13, 42); P(g, x + 10, y + 13, 42);
  } else {
    // a boxcar in B&O red with a lit roof walk
    R(g, x, y + 1, 16, 12, 1);
    R(g, x + (tail ? 1 : 0), y + 2, tail ? 15 : 16, 9, 25); R(g, x, y + 2, 16, 1, 26);
    for (let i = (tail ? 4 : 2); i < 16; i += 5) R(g, x + i, y + 3, 1, 8, 24);
    R(g, x + 5, y + 5, 4, 4, 24); R(g, x + 5, y + 5, 4, 1, 27);
    R(g, x, y, 16, 1, 43); R(g, x, y + 1, 16, 1, 42);
    R(g, x + 2, y + 12, 4, 4, 1); R(g, x + 10, y + 12, 4, 4, 1); P(g, x + 3, y + 13, 42); P(g, x + 11, y + 13, 42);
    if (v % 2) { P(g, x + 12, y + 4, 10); P(g, x + 13, y + 4, 10); }
  }
};

const fakeWall: Painter = (g, x, y, t, _nb, v) => {
  // looks like the terrace's retaining wall, but a hairline crack runs through it and it isn't there
  street(g, x, y, t, { u: true, d: true, l: false, r: true, ul: true, ur: true, dl: true, dr: true, variant: v }, v);
  L(g, x + 6, y, x + 9, y + 6, 2); L(g, x + 9, y + 6, x + 7, y + 11, 2); L(g, x + 7, y + 11, x + 10, y + 16, 2);
  P(g, x + 9, y + 5, 6);
};
const cellar: Painter = (g, x, y, _t, _nb, v) => {
  // a brick vault under the terrace, a candle stub
  bricks(g, x, y, 16, 16, v * 9 + 3, 24, 25, 2, 1);
  g.globalAlpha = 0.5; R(g, x, y, 16, 16, 1); g.globalAlpha = 1;
  if (v === 1) { R(g, x + 7, y + 10, 2, 4, 10); P(g, x + 7, y + 9, 11); }
};

const PAINTERS: Record<string, Painter> = {
  fake_wall: fakeWall, cellar,
  earth, rock, bough, ashlar, street, steps, rails, tiber,
  slate: slate(0), slate_up: slate(1), slate_down: slate(-1), cupola, chimney, cornice,
  awning: awning(27, 26, 28), awning_green: awning(22, 21, 23), balcony,
  granite_wall: (g, x, y, _t, _nb, v) => graniteWall(g, x, y, v),
  granite_window: (g, x, y, _t, _nb, v) => { graniteWall(g, x, y, v); sash(g, x, y, v, WALLS.granite); },
  brick_wall: (g, x, y, _t, _nb, v) => brickWall(g, x, y, v),
  brick_window: (g, x, y, _t, _nb, v) => { brickWall(g, x, y, v); sash(g, x, y, v, WALLS.brick); },
  stucco_wall: (g, x, y, _t, _nb, v) => stuccoWall(g, x, y, v),
  stucco_window: (g, x, y, _t, _nb, v) => { stuccoWall(g, x, y, v); sash(g, x, y, v, WALLS.stucco); },
  shop_window: shopWindow, shop_door: shopDoor, shop_fascia: shopFascia, logs,
  culvert_l: culvert(-1), culvert_r: culvert(1), waterfall,
  church_wall: churchWall, lancet: lancet(false), lancet_top: lancet(true), belfry,
  water_top, water, spikes, bump, bump_used: bumpUsed, ledge, solid: ashlar, train,
};

export function paintTile(g: Ctx, name: string, px: number, py: number, t: number, nb: Neighbors) {
  const p = PAINTERS[name];
  if (!p) return;
  p(g, Math.round(px), Math.round(py), t, nb, nb.variant ?? Math.floor(hash(sid(name), 1) * 4));
}
