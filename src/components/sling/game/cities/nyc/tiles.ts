// NYC tiles, painted pixel by pixel in sample 03's palette. Light from the upper left: lit tops and left
// edges, shadowed right and bottom. Each tile kind has variants (nb.variant) and joins its neighbours.
import type { Ctx, Neighbors } from '../../api';
import { R, P, hash } from '../../pix';

type Painter = (g: Ctx, x: number, y: number, t: number, nb: Neighbors) => void;

// ── stone and brick ─────────────────────────────────────────────────────────────────────────────
// Granite ashlar of the bridge: two courses per tile, blocks staggered, a few weathered stones.
const granite: Painter = (g, x, y, _t, nb) => {
  const v = nb.variant;
  R(g, x, y, 16, 16, 5);
  for (let c = 0; c < 2; c++) {
    const cy = y + c * 8, off = (c + v) % 2 ? 0 : 8;
    for (let b = -1; b < 2; b++) {
      const bx = x + off + b * 16, x0 = Math.max(x, bx), x1 = Math.min(x + 16, bx + 15);
      if (x1 <= x0) continue;
      const weathered = hash(v * 7 + c, b + 3) < 0.25;
      R(g, x0, cy, x1 - x0, 7, weathered ? 6 : 42);
      R(g, x0, cy, x1 - x0, 1, weathered ? 42 : 43);                      // lit block top
      if (bx >= x) R(g, bx, cy, 1, 7, weathered ? 42 : 43);               // lit block left
      R(g, x0, cy + 6, x1 - x0, 1, 6);                                    // shaded block bottom
      if (hash(x0 + v, cy) < 0.5) P(g, x0 + 3 + ((v * 5) % 7), cy + 3, 6); // tooling marks
    }
  }
  // rain streaks down the stone (weathering) on some tiles, so big walls never read as one flat sheet
  if (v === 3 || (v === 1 && nb.u && nb.d)) { const sx = x + 3 + ((v * 5) % 9); for (let k = 0; k < 16; k += 1) if (hash(sx, y + k) < 0.7) P(g, sx, y + k, k % 8 === 7 ? 5 : 6); }
  if (!nb.u) { R(g, x, y, 16, 1, 11); R(g, x, y + 1, 16, 1, 43); R(g, x, y + 2, 16, 1, 10); R(g, x, y + 3, 16, 1, 6); }
  if (!nb.l) { R(g, x, y, 1, 16, 43); }
  if (!nb.r) { R(g, x + 15, y, 1, 16, 4); R(g, x + 14, y + (nb.u ? 0 : 3), 1, 16 - (nb.u ? 0 : 3), 5); }
  if (!nb.d) R(g, x, y + 15, 16, 1, 4);
};

// DUMBO warehouse: Empire Stores brick, arched windows, a corbelled parapet.
const warehouse: Painter = (g, x, y, _t, nb) => {
  const v = nb.variant;
  R(g, x, y, 16, 16, 25);
  for (let r = 0; r < 4; r++) {
    R(g, x, y + r * 4 + 3, 16, 1, 24);
    for (let k = (r % 2) * 4; k < 16; k += 8) R(g, x + k, y + r * 4, 1, 3, 24);
    for (let k = 0; k < 16; k += 8) if (hash(x + k + v, r + v * 3) < 0.3) R(g, x + k + (r % 2) * 4 + 1, y + r * 4, 3, 1, 26);
  }
  const top = !nb.u;
  if (!top) {
    // arched window, lit warm in some
    const lit = v === 0, wx = x + 5, wy = y + 3;
    R(g, wx, wy + 1, 6, 9, 1); R(g, wx + 1, wy, 4, 1, 1);
    R(g, wx + 1, wy + 1, 4, 8, lit ? 33 : 2); R(g, wx + 2, wy + 1, 2, 1, lit ? 10 : 3);
    if (lit) { R(g, wx + 1, wy + 5, 4, 1, 32); R(g, wx + 3, wy + 1, 1, 8, 32); P(g, wx + 1, wy + 2, 11); }
    else { R(g, wx + 3, wy + 1, 1, 8, 1); R(g, wx + 1, wy + 5, 4, 1, 1); P(g, wx + 1, wy + 2, 13); }
    R(g, wx - 1, wy + 10, 8, 1, 43); R(g, wx, wy + 11, 6, 1, 24);       // granite sill
    R(g, wx, wy - 1, 6, 1, 26);                                          // brick arch
  } else {
    R(g, x, y, 16, 3, 26); R(g, x, y, 16, 1, 28); R(g, x, y + 3, 16, 1, 1);
    for (let k = 1; k < 16; k += 4) { R(g, x + k, y + 4, 2, 2, 26); P(g, x + k, y + 4, 27); }
    R(g, x, y + 6, 16, 1, 24);
  }
  if (!nb.l) R(g, x, y + (top ? 1 : 0), 1, 16, 27);
  if (!nb.r) R(g, x + 15, y, 1, 16, 24);
  if (!nb.d) R(g, x, y + 14, 16, 2, 24);
};

// Manhattan tenement: brown brick, stone lintels, lit and curtained windows, a pressed-metal cornice.
const tenement: Painter = (g, x, y, _t, nb) => {
  const v = nb.variant;
  R(g, x, y, 16, 16, 30);
  for (let r = 0; r < 4; r++) {
    R(g, x, y + r * 4 + 3, 16, 1, 24);
    for (let k = (r % 2) * 4 + 2; k < 16; k += 8) R(g, x + k, y + r * 4, 1, 3, 24);
    if (hash(x + v, y + r) < 0.35) R(g, x + ((r * 5 + v * 3) % 12), y + r * 4, 3, 1, 31);
  }
  if (!nb.u) {
    // cornice: a lit lip, dentils, brackets, and its shadow on the brick
    R(g, x, y, 16, 2, 43); R(g, x, y, 16, 1, 10); R(g, x, y + 2, 16, 1, 42);
    for (let k = 0; k < 16; k += 2) P(g, x + k, y + 3, 43), P(g, x + k + 1, y + 3, 5);
    R(g, x, y + 4, 16, 1, 5); R(g, x, y + 5, 16, 1, 1);
    for (let k = 3; k < 16; k += 8) { R(g, x + k, y + 4, 2, 3, 42); P(g, x + k, y + 4, 43); }
  } else {
    const kind = (v + (hash(x, y) < 0.5 ? 1 : 0)) % 4;   // 0 lit, 1 dark, 2 curtain, 3 tv-blue
    const wx = x + 4, wy = y + 3;
    R(g, wx - 1, wy - 1, 9, 2, 43); P(g, wx - 1, wy, 42); P(g, wx + 7, wy, 42);   // lintel
    R(g, wx, wy + 1, 7, 9, 1);
    const glass = [33, 2, 26, 14][kind], hi = [10, 13, 27, 15][kind];
    R(g, wx + 1, wy + 1, 5, 8, glass); R(g, wx + 1, wy + 1, 2, 1, hi);
    R(g, wx + 1, wy + 5, 5, 1, kind === 0 ? 32 : 1);                             // sash
    if (kind === 0) { P(g, wx + 4, wy + 7, 31); R(g, wx + 2, wy + 7, 2, 2, 31); }  // a plant on the sill
    if (kind === 2) { R(g, wx + 1, wy + 1, 1, 8, 27); R(g, wx + 5, wy + 1, 1, 8, 27); }
    R(g, wx - 1, wy + 10, 9, 1, 43); R(g, wx, wy + 11, 7, 1, 24);                 // sill
  }
  if (!nb.l) R(g, x, y, 1, 16, 31);
  if (!nb.r) R(g, x + 15, y, 1, 16, 24);
};

// ── the bridge ──────────────────────────────────────────────────────────────────────────────────
// The promenade: boards on a riveted steel stringer.
const promenade: Painter = (g, x, y, _t, nb) => {
  const v = nb.variant;
  R(g, x, y, 16, 2, 32); R(g, x, y, 16, 1, 33);
  for (let k = (v * 5) % 6; k < 16; k += 6) P(g, x + k, y + 1, 31);
  R(g, x, y + 2, 16, 2, 30); for (let k = (v * 3) % 4; k < 16; k += 4) P(g, x + k, y + 2, 1);
  R(g, x, y + 4, 16, 1, 1);
  R(g, x, y + 5, 16, 9, 13); R(g, x, y + 5, 16, 1, 14);
  for (let k = 2; k < 16; k += 4) { P(g, x + k, y + 7, 15); P(g, x + k, y + 11, 12); }
  R(g, x, y + 14, 16, 2, 12);
};

// The roadway truss under the promenade: a steel lattice with traffic streaking through it.
let worldX = 0;   // set by the structure layer each frame (its parallax is 1)
export function setWorldCam(cx: number) { worldX = cx; }
const CARS = [ // [phase px, speed px/s, colour, lane, kind]  kind 0 taxi, 1 car, 2 bus
  [0, 46, 33, 0, 0], [380, 46, 33, 0, 0], [900, 46, 15, 0, 1], [1500, 46, 33, 0, 0], [2100, 46, 27, 0, 1], [2600, 46, 33, 0, 2],
  [200, -38, 33, 1, 0], [700, -38, 16, 1, 1], [1300, -38, 33, 1, 0], [1900, -38, 26, 1, 1], [2400, -38, 33, 1, 0],
];
const truss: Painter = (g, x, y, t, nb) => {
  const bottom = !nb.d;
  R(g, x, y, 16, 16, 45);
  // the far side's lattice, dim
  for (let k = 0; k < 16; k++) { const p = (k + (bottom ? 8 : 0)) % 16; P(g, x + k, y + p, 12); P(g, x + k, y + 15 - p, 12); }
  // traffic: headlights/taillights and cab roofs, moving in world space
  const wx = Math.round(x + worldX), road = bottom ? y + 9 : -999;
  if (bottom) for (const [ph, sp, col, lane, kind] of CARS) {
    const span = 4300, cx = ((((ph + sp * t) % span) + span) % span) - 50, len = kind === 2 ? 22 : 12;
    const sx = cx - wx;
    if (sx + len < 0 || sx > 16) continue;
    const yy = road - (lane ? 1 : 0), dir = sp > 0 ? 1 : -1;
    for (let i = 0; i < len; i++) {
      const px = sx + i; if (px < 0 || px > 15) continue;
      const roofTop = kind === 2 ? 6 : (i > 2 && i < len - 3 ? 4 : 2);
      R(g, x + px, yy - roofTop, 1, roofTop, lane ? 13 : (col as number));
      if (kind !== 2 && i > 3 && i < len - 4 && i % 3 !== 0) P(g, x + px, yy - 3, lane ? 12 : 1);   // windows
      if (kind === 2 && i % 3 === 1) P(g, x + px, yy - 4, 33);
      if (kind === 0 && i === (len >> 1)) P(g, x + px, yy - 5, 10);                               // TAXI light
      const front = dir > 0 ? i === len - 1 : i === 0, back = dir > 0 ? i === 0 : i === len - 1;
      if (front) P(g, x + px, yy - 2, lane ? 9 : 11);
      if (back) P(g, x + px, yy - 2, 38);
      if (i === 2 || i === len - 3) P(g, x + px, yy, 1);
    }
  }
  // near lattice: heavy chords and diagonals
  const D = bottom ? 8 : 0;
  for (let k = 0; k < 16; k++) {
    const p = (k + D) % 16;
    R(g, x + k, y + p, 1, 2, 2); P(g, x + k, y + p, 14);
    R(g, x + k, y + 15 - p, 1, 2, 2); P(g, x + k, y + 15 - p, 13);
  }
  R(g, x + ((16 - D) % 16), y, 2, 16, 2); P(g, x + ((16 - D) % 16), y, 14);
  if (!bottom) { R(g, x, y, 16, 3, 13); R(g, x, y, 16, 1, 14); R(g, x, y + 3, 16, 1, 1); for (let k = 1; k < 16; k += 4) P(g, x + k, y + 1, 15); }
  else { R(g, x, y + 11, 16, 5, 13); R(g, x, y + 11, 16, 1, 15); R(g, x, y + 15, 16, 1, 1); for (let k = 3; k < 16; k += 4) P(g, x + k, y + 13, 14); R(g, x, y + 10, 16, 1, 2); }
};

// The main cable: a fat wire rope, lit along its top, with clamp bands every 8 px.
function cableAt(g: Ctx, x: number, top: number, k: number, wx: number) {
  P(g, x, top - 1, 1);
  P(g, x, top, 15); P(g, x, top + 1, 14); R(g, x, top + 2, 1, 2, 13); P(g, x, top + 4, 12); P(g, x, top + 5, 1);
  if (((wx + k) & 7) === 0) { R(g, x, top, 1, 5, 16); P(g, x, top, 18); P(g, x, top + 5, 2); }
  else if (((wx + k) & 7) === 3) P(g, x, top + 1, 42);
}
const cableFlat: Painter = (g, x, y, _t, nb) => { for (let k = 0; k < 16; k++) cableAt(g, x + k, y + 1, k, nb.variant * 3); };
const cableUp: Painter = (g, x, y, _t, nb) => { for (let k = 0; k < 16; k++) cableAt(g, x + k, y + 15 - k, k, nb.variant * 3); };
const cableDown: Painter = (g, x, y, _t, nb) => { for (let k = 0; k < 16; k++) cableAt(g, x + k, y + k, k, nb.variant * 3); };

// Steps cut in granite (rising right) and the mirrored ramp steps (falling right).
function steps(g: Ctx, x: number, y: number, up: boolean, face: number, lit: number, nose: number, shade: number) {
  for (let s = 0; s < 4; s++) {
    const sx = up ? x + s * 4 : x + 12 - s * 4, sy = y + 12 - s * 4;
    R(g, sx, sy, 4, y + 16 - sy, face);
    R(g, sx, sy, 4, 1, nose); R(g, sx, sy + 1, 4, 1, lit);
    R(g, up ? sx : sx + 3, sy, 1, y + 16 - sy, up ? lit : shade);
    P(g, sx + (up ? 3 : 0), sy + 2, shade);
  }
}
const stairs: Painter = (g, x, y) => steps(g, x, y, true, 42, 43, 10, 6);
const ramp: Painter = (g, x, y) => steps(g, x, y, false, 42, 43, 10, 6);
const subwayUp: Painter = (g, x, y) => steps(g, x, y, true, 15, 16, 33, 14);
const subwayDown: Painter = (g, x, y) => steps(g, x, y, false, 15, 16, 33, 14);

// ── streets ─────────────────────────────────────────────────────────────────────────────────────
// Belgian-block cobbles with an old freight rail through them (Washington St, DUMBO).
const cobble: Painter = (g, x, y, _t, nb) => {
  const v = nb.variant;
  R(g, x, y, 16, 16, 12);
  if (!nb.u) {
    for (let r = 0; r < 3; r++) for (let k = -((r * 3 + v) % 5); k < 16; k += 5) {
      const bx = Math.max(x, x + k), bw = Math.min(x + 16, x + k + 4) - bx; if (bw <= 0) continue;
      R(g, bx, y + r * 3, bw, 2, r === 0 ? 15 : 14); P(g, bx, y + r * 3, r === 0 ? 16 : 15);
    }
    R(g, x, y + 4, 16, 1, 42); R(g, x, y + 5, 16, 1, 13);            // the old rail, catching the light
    earth(g, x, y, 9, v);
  } else {
    earth(g, x, y, 0, v);
  }
};

const street: Painter = (g, x, y, _t, nb) => {
  const v = nb.variant;
  R(g, x, y, 16, 16, 45);
  if (!nb.u) {
    R(g, x, y, 16, 1, 18); R(g, x, y + 1, 16, 3, 43); R(g, x, y + 4, 16, 1, 42);   // sidewalk slabs
    R(g, x + ((v * 7) % 8) + 4, y + 1, 1, 4, 42);
    if (v === 2) { R(g, x + 3, y + 2, 2, 1, 42); }                                   // gum
    R(g, x, y + 5, 16, 1, 15); R(g, x, y + 6, 16, 3, 13); R(g, x, y + 9, 16, 1, 12);
    if (nb.d) earth(g, x, y, 10, v);
  }
  if (!nb.d) {   // the tunnel ceiling: a concrete lip and a cage light
    R(g, x, y + 12, 16, 4, 14); R(g, x, y + 12, 16, 1, 15); R(g, x, y + 15, 16, 1, 1);
    if (v < 2) { R(g, x + 6, y + 15, 4, 1, 2); R(g, x + 7, y + 15, 2, 1, 11); }
  }
  if (nb.u && nb.d) earth(g, x, y, 0, v);
};

// City Hall Park lawn: frosted December grass over dark soil.
const park: Painter = (g, x, y, _t, nb) => {
  const v = nb.variant;
  R(g, x, y, 16, 16, 45);
  if (!nb.u) {
    R(g, x, y, 16, 3, 20); R(g, x, y, 16, 1, 22);
    for (let k = v; k < 16; k += 3) { P(g, x + k, y, 23); P(g, x + k + 1, y + 1, 21); }
    for (let k = (v * 3) % 5; k < 16; k += 5) P(g, x + k, y, 18);       // frost
    R(g, x, y + 3, 16, 2, 19); R(g, x, y + 5, 16, 1, 2);
    earth(g, x, y, 6, v);
    for (let k = (v * 2) % 7; k < 16; k += 7) R(g, x + k, y + 7, 2, 1, 3);
  } else earth(g, x, y, 0, v);
};

// ── subway ──────────────────────────────────────────────────────────────────────────────────────
const platform: Painter = (g, x, y, _t, nb) => {
  const v = nb.variant;
  R(g, x, y, 16, 16, 13);
  if (!nb.u) {
    R(g, x, y, 16, 3, 33); R(g, x, y, 16, 1, 10);
    for (let k = 1; k < 16; k += 2) P(g, x + k, y + 1, 32);             // tactile dots
    R(g, x, y + 3, 16, 3, 42); R(g, x, y + 3, 16, 1, 43); R(g, x, y + 6, 16, 1, 15);
    R(g, x, y + 7, 16, 1, 1);
  }
  if (nb.u) for (let k = 0; k < 2; k++) P(g, x + ((v * 7 + k * 9) % 16), y + ((v * 3 + k * 7) % 16), 14);
  if (!nb.r) R(g, x + 15, y + (nb.u ? 0 : 7), 1, 16, 12);
  if (!nb.l) R(g, x, y + (nb.u ? 0 : 7), 1, 16, 14);
};
const thirdRail: Painter = (g, x, y, t) => {
  // drawn low: the cover board, the live rail, sparks; the running rails on their ties
  R(g, x, y + 7, 16, 2, 31); R(g, x, y + 7, 16, 1, 32); R(g, x, y + 9, 16, 1, 1);
  R(g, x, y + 10, 16, 2, 15); R(g, x, y + 10, 16, 1, 42);
  R(g, x, y + 13, 16, 3, 2); R(g, x, y + 13, 16, 1, 16); R(g, x, y + 14, 16, 1, 14);
  for (let k = 0; k < 3; k++) {
    const s = hash(Math.floor(t * 9) + k * 13, x * 3 + 1);
    if (s < 0.2) { const sx = x + Math.floor(hash(k, Math.floor(t * 9)) * 15); P(g, sx, y + 10, 11); P(g, sx + 1, y + 9, 37); P(g, sx - 1, y + 8, 36); }
  }
};
const trackbed: Painter = (g, x, y, _t, nb) => {
  R(g, x, y, 16, 16, 2);
  for (let k = 0; k < 16; k += 4) R(g, x + k + 1, y, 2, 3, 30);
  for (let k = 0; k < 6; k++) P(g, x + ((nb.variant * 5 + k * 7) % 16), y + 3 + ((k * 5) % 12), k % 2 ? 4 : 3);
};

// ── the river and the pier ───────────────────────────────────────────────────────────────────────
const waterTop: Painter = (g, x, y, t) => {
  R(g, x, y + 3, 16, 13, 12);
  for (let k = 0; k < 16; k++) {
    const wv = Math.round(Math.sin((x + worldX + k) * 0.35 + t * 2.4) * 1.2);
    P(g, x + k, y + 3 + wv, 14); P(g, x + k, y + 4 + wv, 13);
  }
  // broken reflections of city lights
  for (let k = 0; k < 2; k++) {
    const ph = Math.floor(t * 3 + k * 1.7), sx = Math.floor(hash(Math.floor((x + worldX) / 16) * 5 + k, ph) * 13);
    if (hash(ph, k + Math.floor((x + worldX) / 16)) < 0.55) R(g, x + sx, y + 7 + k * 4, 3, 1, k ? 33 : 36);
  }
};
const water: Painter = (g, x, y, t) => {
  R(g, x, y, 16, 16, 0);
  const cx = Math.floor((x + worldX) / 16);
  for (let k = 0; k < 2; k++) {
    const ph = Math.floor(t * 2 + k * 2.3), sx = Math.floor(hash(cx * 3 + k, ph) * 12), sy = 3 + k * 7;
    if (hash(ph + 9, cx + k) < 0.5) R(g, x + sx, y + sy, 2 + (ph % 3), 1, k ? 12 : 34);
  }
};
const pier: Painter = (g, x, y, _t, nb) => {
  const v = nb.variant;
  R(g, x, y, 16, 3, 32); R(g, x, y, 16, 1, 33);
  for (let k = (v * 4) % 5; k < 16; k += 5) P(g, x + k, y + 1, 31);
  R(g, x, y + 3, 16, 5, 42); R(g, x, y + 3, 16, 1, 43); R(g, x, y + 7, 16, 1, 15);
  R(g, x, y + 8, 16, 8, 2); R(g, x, y + 8, 16, 1, 1);
  if (!nb.r) { R(g, x + 14, y + 3, 2, 13, 2); }
};
const piling: Painter = (g, x, y, _t, nb) => {
  R(g, x + 6, y, 4, 16, 30); R(g, x + 6, y, 1, 16, 31); R(g, x + 9, y, 1, 16, 24);
  if (nb.variant % 2) { for (let k = 0; k < 16; k++) P(g, x + k, y + 3 + (k >> 1), 2); }
  R(g, x + 6, y + 13, 4, 3, 20); P(g, x + 7, y + 12, 21);
};
// The old pile field: clusters of timber piles, iron-banded, weed at the waterline, a plank cap.
const pile: Painter = (g, x, y, _t, nb) => {
  const v = nb.variant;
  for (let p = 0; p < 2; p++) {
    const px = x + 1 + p * 8 + ((v + p) % 2);
    R(g, px, y, 6, 16, 30); R(g, px, y, 2, 16, 31); P(g, px + 1, y + 4 + p * 3, 32); R(g, px + 5, y, 1, 16, 24);
    R(g, px, y + 7 + ((v * 3) % 5), 6, 1, 1); R(g, px, y + 6 + ((v * 3) % 5), 6, 1, 14);
    for (let k = 0; k < 3; k++) P(g, px + 2 + (k % 3), y + ((v * 5 + k * 6 + p * 3) % 16), 24);
  }
  if (!nb.u) { R(g, x, y, 16, 3, 32); R(g, x, y, 16, 1, 33); R(g, x, y + 3, 16, 1, 1); if (!nb.l) P(g, x, y, 1); if (!nb.r) P(g, x + 15, y, 1); }
  if (!nb.d) { R(g, x, y + 10, 16, 6, 20); for (let k = v; k < 16; k += 3) R(g, x + k, y + 8 + (k % 3), 1, 3, 21); }
};
const riprap: Painter = (g, x, y, _t, nb) => {
  const v = nb.variant;
  R(g, x, y + (nb.u ? 0 : 5), 16, 16 - (nb.u ? 0 : 5), 1);
  const rocks = [[0, 2, 7, 6], [6, 0, 6, 7], [11, 3, 5, 6], [2, 8, 6, 7], [8, 7, 8, 6], [0, 13, 5, 3], [5, 12, 7, 4], [12, 11, 4, 5]];
  for (let i = 0; i < rocks.length; i++) { const [rx, ry, rw, rh] = rocks[i];
    const ox = (rx + v * 3) % 16, oy = ry + (nb.u ? 0 : 5);
    if (oy >= 16) continue;
    const w = Math.min(rw, 16 - ox), h = Math.min(rh, 16 - oy);
    R(g, x + ox, y + oy, w, h, i % 3 ? 14 : 15); R(g, x + ox, y + oy, w, 1, i % 3 ? 15 : 16); R(g, x + ox, y + oy, 1, h, 16);
    R(g, x + ox + w - 1, y + oy + 1, 1, h - 1, 13);
  }
};

// ── rooftops ────────────────────────────────────────────────────────────────────────────────────
const fireEscape: Painter = (g, x, y, _t, nb) => {
  R(g, x, y, 16, 1, 14); R(g, x, y + 1, 16, 1, 1);
  for (let k = 0; k < 16; k += 2) P(g, x + k, y + 2, 1);
  R(g, x, y + 3, 16, 1, 2);
  if (!nb.l) { for (let k = 0; k < 6; k++) P(g, x + 1 + k, y + 4 + k, 1); }
  if (!nb.r) { for (let k = 0; k < 6; k++) P(g, x + 14 - k, y + 4 + k, 1); R(g, x + 14, y + 3, 2, 8, 1); }
};
const ladder: Painter = (g, x, y) => {
  R(g, x + 3, y, 1, 16, 1); R(g, x + 12, y, 1, 16, 1); P(g, x + 3, y, 14); P(g, x + 12, y, 14);
  for (let k = 2; k < 16; k += 4) { R(g, x + 4, y + k, 8, 1, 2); R(g, x + 4, y + k, 8, 1, 13); P(g, x + 4, y + k + 1, 1); }
};
// Wooden water tank: staves and hoops, a conical roof with a finial.
const tank: Painter = (g, x, y, _t, nb) => {
  const top = !nb.u, bot = !nb.d, left = !nb.l;
  const y0 = top ? 7 : 0;
  for (let k = 0; k < 16; k++) R(g, x + k, y + y0, 1, 16 - y0, k % 3 === 0 ? 30 : k % 3 === 1 ? 31 : 32);
  if (left) R(g, x, y + y0, 2, 16 - y0, 31); else R(g, x + 14, y + y0, 2, 16 - y0, 24);
  if (top) {
    // the cone: two tiles make one roof, its peak on their shared edge, a finial on top
    for (let r = 0; r < 7; r++) {
      const w = r * 2 + 3;
      if (left) { R(g, x + 16 - w, y + r, w, 1, r === 6 ? 1 : 2); P(g, x + 16 - w, y + r, 14); }
      else { R(g, x, y + r, w, 1, r === 6 ? 1 : 3); P(g, x + w - 1, y + r, 2); }
    }
    if (left) { P(g, x + 15, y - 2, 1); P(g, x + 15, y - 1, 13); }
  }
  for (const hy of top ? [9, 13] : bot ? [3, 9] : [4, 12]) { R(g, x, y + hy, 16, 1, 1); R(g, x, y + hy - 1, 16, 1, 14); }
  if (bot) { R(g, x, y + 14, 16, 2, 2); R(g, x, y + 14, 16, 1, 13); }
};
const tankLegs: Painter = (g, x, y) => {
  for (const px of [2, 12]) { R(g, x + px, y, 2, 16, 1); P(g, x + px, y, 13); }
  for (let k = 0; k < 9; k++) { P(g, x + 4 + k, y + 2 + k, 2); P(g, x + 11 - k, y + 2 + k, 2); }
  R(g, x, y + 1, 16, 1, 2);
};

// ── the old City Hall station (B-side) ──────────────────────────────────────────────────────────
// Guastavino tile in herringbone, glazed, with lit rib edges.
const vault: Painter = (g, x, y, _t, nb) => {
  R(g, x, y, 16, 16, 30);
  for (let r = 0; r < 16; r += 2) for (let k = 0; k < 16; k += 4) {
    const o = (r >> 1) % 2 ? 2 : 0; R(g, x + k + o, y + r, 3, 1, 31); P(g, x + k + o, y + r + 1, 24);
  }
  if (hash(x, y) < 0.4) R(g, x + (nb.variant * 4) % 12, y + 6, 3, 1, 32);
  if (!nb.d) { R(g, x, y + 13, 16, 3, 32); R(g, x, y + 13, 16, 1, 33); R(g, x, y + 15, 16, 1, 24); }
  if (!nb.r) R(g, x + 14, y, 2, 16, 24);
  if (!nb.l) R(g, x, y, 2, 16, 32);
};
const skylightLedge: Painter = (g, x, y) => {
  R(g, x, y, 16, 2, 33); R(g, x, y, 16, 1, 10); R(g, x, y + 2, 16, 1, 31); R(g, x, y + 3, 16, 1, 1);
  for (let k = 0; k < 16; k += 4) { R(g, x + k, y + 4, 1, 3, 31); }
};

// ── platform entities ───────────────────────────────────────────────────────────────────────────
// The uptown 6: stainless car, lit windows with riders, the green 6 bullet at its nose. Drawn 3 tiles
// tall from its roof cell down (the roof is the one-way top he rides).
const subwayCar = (dark: boolean): Painter => (g, x, y, t, nb) => {
  const v = nb.variant, front = !nb.r, back = !nb.l;
  R(g, x, y, 16, 3, 16); R(g, x, y, 16, 1, 18); R(g, x, y + 3, 16, 1, 15);      // roof
  R(g, x, y + 4, 16, 36, 17);
  for (let k = 1; k < 16; k += 2) R(g, x + k, y + 22, 1, 14, 16);                 // ribbed skirt
  R(g, x, y + 8, 16, 11, 1);                                                      // window band
  for (let w = 0; w < 2; w++) {
    const wx = x + 1 + w * 8;
    R(g, wx, y + 9, 6, 8, dark ? 2 : 10); R(g, wx, y + 9, 6, 2, dark ? 3 : 11);
    if (dark) { if (hash(Math.floor(t * 3), wx) < 0.08) R(g, wx, y + 9, 6, 1, 15); continue; }
    const rider = hash(Math.floor((x + worldX) / 16) * 2 + w, 7) * 4 | 0;
    if (rider === 1) { R(g, wx + 2, y + 12, 3, 5, 3); R(g, wx + 2, y + 11, 3, 2, 30); }
    if (rider === 2) { R(g, wx + 1, y + 13, 3, 4, 25); R(g, wx + 1, y + 12, 3, 1, 1); R(g, wx + 4, y + 14, 1, 3, 3); }
    if (rider === 3) { R(g, wx + 3, y + 13, 2, 4, 14); P(g, wx + 3, y + 12, 31); }
  }
  if (v % 2 === 0) { R(g, x + 7, y + 6, 2, 30, 15); R(g, x + 7, y + 8, 2, 11, 1); P(g, x + 7, y + 6, 42); }   // door seam
  R(g, x, y + 36, 16, 4, 2); R(g, x, y + 36, 16, 1, 15);
  R(g, x + 2, y + 40, 4, 4, 1); R(g, x + 10, y + 40, 4, 4, 1); P(g, x + 3, y + 41, 14); P(g, x + 11, y + 41, 14);
  if (front) {
    R(g, x + 14, y + 2, 2, 38, 15); R(g, x + 15, y + 4, 1, 34, 1);
    R(g, x + 9, y + 10, 5, 5, 21); R(g, x + 10, y + 9, 3, 7, 21); R(g, x + 10, y + 11, 2, 3, 41); P(g, x + 11, y + 12, 21);   // the 6
    R(g, x + 13, y + 30, 2, 2, 11); P(g, x + 15, y + 30, 10);
    if ((t * 4 | 0) % 2) P(g, x + 13, y + 1, 21);
  }
  if (back) { R(g, x, y + 2, 2, 38, 15); P(g, x, y + 30, 38); P(g, x + 1, y + 30, 38); }
};
// A brass chandelier: the bar he lands on, arms and bulbs below, a chain up into the dark.
const chandelier: Painter = (g, x, y, t, nb) => {
  R(g, x + 7, y - 24, 2, 24, 31); for (let k = -24; k < 0; k += 3) P(g, x + 7, y + k, 33);
  R(g, x, y, 16, 2, 33); R(g, x, y, 16, 1, 10); R(g, x, y + 2, 16, 1, 31); R(g, x, y + 3, 16, 1, 1);
  for (const bx of [2, 8, 13]) {
    R(g, x + bx, y + 4, 1, 4, 31);
    const flick = hash(bx + (nb.l ? 0 : 50), Math.floor(t * 6)) < 0.15;
    P(g, x + bx, y + 8, flick ? 10 : 11); P(g, x + bx - 1, y + 8, 33); P(g, x + bx + 1, y + 8, 33); P(g, x + bx, y + 9, 9);
  }
};

// ── common tiles in NYC's materials ─────────────────────────────────────────────────────────────
const bump: Painter = (g, x, y, t) => {
  // a steel freight box with a glowing amber ?
  R(g, x, y, 16, 16, 1); R(g, x + 1, y + 1, 14, 14, 26); R(g, x + 1, y + 1, 14, 1, 28); R(g, x + 1, y + 1, 1, 14, 27);
  R(g, x + 14, y + 2, 1, 13, 24); R(g, x + 2, y + 14, 13, 1, 24);
  for (const [px, py] of [[2, 2], [13, 2], [2, 13], [13, 13]]) P(g, x + px, y + py, 29);
  const glow = (Math.floor(t * 3) % 4) === 0 ? 11 : 33;
  R(g, x + 6, y + 4, 4, 1, glow); P(g, x + 5, y + 5, glow); P(g, x + 10, y + 5, glow); P(g, x + 9, y + 6, glow); P(g, x + 8, y + 7, glow); R(g, x + 7, y + 8, 2, 1, glow); R(g, x + 7, y + 11, 2, 2, glow);
  P(g, x + 7, y + 9, 24); P(g, x + 8, y + 13, 24);
};
const bumpUsed: Painter = (g, x, y) => {
  R(g, x, y, 16, 16, 1); R(g, x + 1, y + 1, 14, 14, 4); R(g, x + 1, y + 1, 14, 1, 5);
  for (const [px, py] of [[2, 2], [13, 2], [2, 13], [13, 13]]) P(g, x + px, y + py, 44);
};
const spikes: Painter = (g, x, y) => {
  // broken glass on a curb
  R(g, x, y + 13, 16, 3, 13); R(g, x, y + 13, 16, 1, 15);
  for (let k = 1; k < 16; k += 4) { R(g, x + k, y + 9, 2, 4, 23); P(g, x + k, y + 8, 18); P(g, x + k + 1, y + 10, 21); }
};

// The warehouse's fake wall: the same brick, but a hairline crack runs through it.
const fakeBrick: Painter = (g, x, y, t, nb) => {
  warehouse(g, x, y, t, { ...nb, u: true, d: true, l: true, r: false });
  const k = nb.variant;
  for (let j = 0; j < 16; j++) P(g, x + 6 + ((j * 7 + k) % 3) - 1, y + j, j % 4 === 3 ? 24 : 1);
  P(g, x + 9, y + 5, 26);
};
// A riveters' scaffold hung in the hole: planks on two steel hangers going up into the deck.
const scaffold: Painter = (g, x, y, _t, nb) => {
  R(g, x, y, 16, 2, 32); R(g, x, y, 16, 1, 33); R(g, x, y + 2, 16, 1, 30); R(g, x, y + 3, 16, 1, 1);
  for (let k = (nb.variant * 3) % 5; k < 16; k += 5) P(g, x + k, y + 1, 31);
  const hx = nb.l ? 13 : 2; R(g, x + hx, y - 48, 1, 48, 1); P(g, x + hx, y - 1, 14);
};

// Blind lancet arches in the anchorages' granite: a pointed head, then the shaft, deep in shadow.
const lancet = (top: boolean): Painter => (g, x, y, t, nb) => {
  granite(g, x, y, t, { ...nb, u: true, d: true, l: true, r: true });
  for (let r = 0; r < 16; r++) {
    const half = top ? Math.min(5, Math.round(Math.sqrt(Math.max(0, r - 3) * 4.2))) : 5;
    if (half <= 0) continue;
    R(g, x + 8 - half - 1, y + r, 1, 1, 43); R(g, x + 8 - half, y + r, half * 2, 1, r < 6 && top ? 4 : 3); R(g, x + 8 + half, y + r, 1, 1, 6);
    R(g, x + 8 - half, y + r, 2, 1, 2);
  }
  if (!top && !nb.d) { /* the sill */ }
};

// Earth under the streets: packed fill with strata and buried stones, so it never reads as night sky.
function earth(g: Ctx, x: number, y: number, y0: number, v: number) {
  R(g, x, y + y0, 16, 16 - y0, 2);
  for (let r = y0 + 3; r < 16; r += 5) for (let k = 0; k < 16; k++) if (((k + r * 3 + v) % 7) < 5) P(g, x + k, y + r, 3);
  for (let k = 0; k < 3; k++) { const sx = x + ((v * 5 + k * 6) % 13), sy = y + y0 + 1 + ((k * 7 + v * 3) % Math.max(1, 13 - y0)); R(g, sx, sy, 3, 2, 4); P(g, sx, sy, 5); P(g, sx + 2, sy + 1, 1); }
}

const PAINTERS: Record<string, Painter> = {
  lancet_top: lancet(true), lancet: lancet(false),
  fake_brick: fakeBrick, scaffold, cobble_top: (g, x, y, t, nb) => cobble(g, x, y, t, { ...nb, u: false }),
  granite, warehouse, tenement, promenade, truss, cable: cableFlat, cable_up: cableUp, cable_down: cableDown,
  stairs, ramp, subway_up: subwayUp, subway_down: subwayDown, cobble, street, park, platform,
  third_rail: thirdRail, trackbed, water_top: waterTop, water, pier, piling, pile, riprap,
  fire_escape: fireEscape, ladder, tank, tank_legs: tankLegs, vault, skylight_ledge: skylightLedge,
  subway: subwayCar(false), subway_dark: subwayCar(true), chandelier, bump, bump_used: bumpUsed, spikes, solid: granite,
};

export function paintTile(g: Ctx, name: string, px: number, py: number, t: number, nb: Neighbors) {
  const p = PAINTERS[name];
  if (p) p(g, px, py, t, nb);
}
