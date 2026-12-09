// Madrid tiles, painted in code in sample 03's palette. Light from the upper left (the low western sun):
// lit tops and left edges, shadowed right and bottom. Materials of the place: the Sierra's grey granite
// (berroqueña), Habsburg brick with granite quoins, ochre plaster, white Colmenar limestone, clipped box,
// the Retiro's sand, terracotta roofs, wrought-iron balconies, striped awnings, and the fountains' water.
import type { Ctx, Neighbors } from '../../api';
import { R, P, hash, dither } from '../../pix';

/** The camera, as the last parallax-1 layer (or a B-side room's sky) saw it: jets draw their columns down to it. */
export const CAM = { x: 0, y: 0, world: 'main' };

type Painter = (g: Ctx, x: number, y: number, t: number, nb: Neighbors) => void;

const tc = (v: number) => (((Math.round(v / 16)) % 2) + 2) % 2;   // the cell's column/row parity (chunks are 16 cells)

const granite: Painter = (g, x, y, _t, nb) => {
  const v = nb.variant;
  if (!nb.u) {
    // the walking surface: big berroqueña slabs, a lit kerb catching the low sun, the body dimming downward
    R(g, x, y, 16, 16, 42);
    dither(g, x, y + 10, 16, 6, 42, 16, 0.5); R(g, x, y + 14, 16, 2, 16);
    R(g, x, y, 16, 1, 1); R(g, x, y + 1, 16, 1, 41); R(g, x, y + 2, 16, 2, 43); R(g, x, y + 4, 16, 1, 16);
    const j = tc(x) ? 9 : 3; R(g, x + j, y + 2, 1, 2, 42); R(g, x + j, y + 5, 1, 6, 16); R(g, x + j + 1, y + 5, 1, 6, 43);
    R(g, x, y + 10, 16, 1, 16);
    for (let k = 0; k < 4; k++) { const h = hash(x + k * 7 + v, y + k); P(g, x + Math.floor(h * 15), y + 5 + Math.floor(hash(y, x + k) * 5), h < 0.5 ? 16 : 18); }
    if (v === 3) { R(g, x + 4, y + 6, 3, 1, 16); P(g, x + 5, y + 7, 15); }   // a worn hollow
  } else {
    // the mass below: dark ashlar in long courses, mica glints, the odd weathered block
    R(g, x, y, 16, 16, 16);
    const off = tc(y) ? 0 : 8;
    R(g, x, y + 7, 16, 1, 15); R(g, x, y + 15, 16, 1, 15);
    R(g, x + off, y, 1, 7, 15); R(g, x + ((off + 8) % 16), y + 8, 1, 7, 15);
    R(g, x + off + 1, y, 1, 7, 42); R(g, x + ((off + 8) % 16) + 1, y + 8, 1, 7, 42);
    R(g, x, y, 16, 1, 42); R(g, x, y + 8, 16, 1, 42);
    dither(g, x, y + 4, 16, 3, 16, 15, 0.2); dither(g, x, y + 12, 16, 3, 16, 15, 0.2);
    if (v === 1) dither(g, x + 2, y + 9, 6, 5, 16, 15, 0.5);
    for (let k = 0; k < 3; k++) { const h = hash(x + k * 5 + v, y + k * 3); P(g, x + Math.floor(h * 15), y + 1 + Math.floor(hash(y + k, x) * 14), h < 0.4 ? 43 : 15); }
  }
  if (!nb.l) { R(g, x, y, 1, 16, 1); R(g, x + 1, y + (nb.u ? 0 : 1), 1, nb.u ? 16 : 15, 16); if (!nb.u) R(g, x + 1, y + 1, 1, 3, 41); }
  if (!nb.r) { R(g, x + 15, y, 1, 16, 1); R(g, x + 14, y + (nb.u ? 0 : 4), 1, nb.u ? 16 : 12, 15); }
  if (!nb.d) { R(g, x, y + 15, 16, 1, 1); R(g, x, y + 14, 16, 1, 15); }
  // the shade a block above throws on the next one's top (inner corners)
  if (nb.u && !nb.ul && nb.l) R(g, x, y, 1, 3, 15);
};

const brick: Painter = (g, x, y, _t, nb) => {
  const v = nb.variant;
  R(g, x, y, 16, 16, 31);
  for (let r = 0; r < 4; r++) {
    R(g, x, y + r * 4 + 3, 16, 1, 30);
    for (let k = (r % 2) * 4; k < 16; k += 8) R(g, x + k, y + r * 4, 1, 3, 30);
    for (let k = 0; k < 16; k += 8) if (hash(x + k + v, y + r) < 0.35) R(g, x + k + (r % 2) * 4 + 1, y + r * 4, 3, 1, 32);
  }
  // granite quoins at the corners, as on the Plaza Mayor and the Debod park walls
  if (!nb.l) { for (let r = 0; r < 2; r++) R(g, x, y + r * 8, r % 2 ? 5 : 8, 7, 42); R(g, x, y, 1, 16, 43); }
  if (!nb.r) { for (let r = 0; r < 2; r++) R(g, x + 16 - (r % 2 ? 8 : 5), y + r * 8, r % 2 ? 8 : 5, 7, 16); }
  if (!nb.u) { R(g, x, y, 16, 3, 42); R(g, x, y, 16, 1, 41); R(g, x, y + 3, 16, 1, 30); }
};

const sandstone: Painter = (g, x, y, _t, nb) => {
  // the Temple of Debod's platform: Nubian sandstone in big dressed courses, warm in the low sun, with the
  // Egyptian torus moulding on its open corners and a cavetto lip on top
  const v = nb.variant, row = tc(y);
  R(g, x, y, 16, 16, 32);
  const off = row ? 4 : 12;
  R(g, x, y + 7, 16, 1, 31); R(g, x, y + 15, 16, 1, 31); R(g, x, y + 8, 16, 1, 33);
  R(g, x + off, y, 1, 7, 31); R(g, x + ((off + 8) % 16), y + 8, 1, 7, 31); R(g, x + off + 1, y, 1, 7, 33); R(g, x + ((off + 8) % 16) + 1, y + 8, 1, 7, 33);
  dither(g, x, y + 4, 16, 3, 32, 31, 0.2); dither(g, x, y + 12, 16, 3, 32, 31, 0.2);
  if (v === 2) { P(g, x + 5, y + 3, 30); P(g, x + 6, y + 4, 30); P(g, x + 11, y + 11, 30); }   // pitting
  if (v === 1) { R(g, x + 9, y + 2, 2, 3, 30); R(g, x + 9, y + 2, 1, 1, 31); }   // a worn glyph
  if (!nb.u) { R(g, x, y, 16, 1, 1); R(g, x, y + 1, 16, 1, 10); R(g, x, y + 2, 16, 2, 33); R(g, x, y + 4, 16, 1, 31); R(g, x, y + 5, 16, 1, 30); }
  if (!nb.l) { R(g, x, y, 1, 16, 1); R(g, x + 1, y + 1, 2, 15, 33); R(g, x + 1, y + 1, 1, 15, 10); }
  if (!nb.r) { R(g, x + 15, y, 1, 16, 1); R(g, x + 13, y + 1, 2, 15, 31); R(g, x + 13, y + 1, 1, 15, 30); }
  if (!nb.d) R(g, x, y + 15, 16, 1, 30);
};

const facade: Painter = (g, x, y, _t, nb) => {
  // Gran Vía and Alcalá plaster: ochre, a rusticated ground course look on every other row, a window per
  // second column with green persianas and a wrought-iron rail; pilasters between; shade under each sill
  const v = nb.variant, col = tc(x), row = tc(y);
  R(g, x, y, 16, 16, 32);
  dither(g, x, y + 12, 16, 4, 32, 31, 0.25);
  R(g, x, y + 15, 16, 1, 31);
  if (col === 0) { R(g, x + 6, y, 4, 16, 33); R(g, x + 6, y, 1, 16, 10); R(g, x + 9, y, 1, 16, 31); }   // a pilaster
  else if (nb.u && row === 1) {
    // the window: a stone frame, dark glass with the sky in it, shutters half open, a balcony rail
    R(g, x + 3, y + 1, 10, 12, 43); R(g, x + 4, y + 2, 8, 10, 2); R(g, x + 5, y + 3, 6, 8, 24); R(g, x + 5, y + 3, 2, 3, 16);
    R(g, x + 1, y + 2, 3, 10, 20); R(g, x + 12, y + 2, 3, 10, 20); R(g, x + 1, y + 2, 1, 10, 21); for (let k = y + 3; k < y + 12; k += 2) { R(g, x + 2, k, 2, 1, 19); R(g, x + 13, k, 2, 1, 19); }
    if (v % 2) { R(g, x + 2, y + 10, 12, 1, 1); for (let k = x + 3; k < x + 14; k += 2) R(g, k, y + 11, 1, 2, 1); R(g, x + 2, y + 13, 12, 1, 1); R(g, x + 2, y + 14, 12, 1, 31); }
    else { R(g, x + 2, y + 13, 12, 1, 43); R(g, x + 2, y + 14, 12, 1, 31); }
    if (v === 2) { R(g, x + 6, y + 9, 4, 2, 27); P(g, x + 7, y + 8, 21); P(g, x + 9, y + 8, 22); }   // geraniums
  }
  if (row === 0 && nb.u) { R(g, x, y + 2, 16, 1, 10); R(g, x, y + 3, 16, 1, 33); R(g, x, y + 4, 16, 1, 31); if (col) { R(g, x + 5, y + 8, 6, 3, 33); R(g, x + 6, y + 9, 4, 1, 31); } }
  if (v === 3) { P(g, x + 2, y + 4, 31); P(g, x + 3, y + 5, 31); }
  if (!nb.u) {
    // the cornice: a projecting moulding with modillions and a lit top
    R(g, x, y, 16, 1, 1); R(g, x, y + 1, 16, 1, 41); R(g, x, y + 2, 16, 2, 43); R(g, x, y + 4, 16, 1, 42); R(g, x, y + 5, 16, 1, 30);
    for (let k = 1; k < 16; k += 4) { R(g, x + k, y + 5, 2, 2, 42); P(g, x + k + 1, y + 7, 30); }
  }
  if (!nb.l) { R(g, x, y, 1, 16, 1); R(g, x + 1, y, 1, 16, 33); }
  if (!nb.r) { R(g, x + 15, y, 1, 16, 1); R(g, x + 14, y, 1, 16, 31); }
};

const marble: Painter = (g, x, y, _t, nb) => {
  // white Colmenar limestone: a bright dressed top, the face in long courses, cooler and greyer below
  const v = nb.variant;
  if (!nb.u) {
    R(g, x, y, 16, 16, 18); dither(g, x, y + 10, 16, 6, 18, 17, 0.5); R(g, x, y + 14, 16, 2, 17);
    R(g, x, y, 16, 1, 1); R(g, x, y + 1, 16, 1, 41); R(g, x, y + 2, 16, 2, 11); R(g, x, y + 4, 16, 1, 43); R(g, x, y + 5, 16, 1, 17);
    R(g, x + (tc(x) ? 10 : 2), y + 6, 1, 8, 43);
    if (v === 2) R(g, x + 3, y + 8, 4, 1, 11);
  } else {
    R(g, x, y, 16, 16, 17);
    const off = tc(y) ? 3 : 11;
    R(g, x, y + 7, 16, 1, 16); R(g, x, y + 15, 16, 1, 16); R(g, x, y + 8, 16, 1, 18);
    R(g, x + off, y, 1, 7, 16); R(g, x + ((off + 8) % 16), y + 8, 1, 7, 16); R(g, x + off + 1, y, 1, 7, 18);
    if (v === 1) { R(g, x + 9, y + 2, 3, 1, 43); P(g, x + 10, y + 3, 43); }   // a vein
    if (v === 3) dither(g, x + 1, y + 9, 7, 5, 17, 16, 0.3);
  }
  if (!nb.l) { R(g, x, y, 1, 16, 1); R(g, x + 1, y + 1, 1, 15, 11); }
  if (!nb.r) { R(g, x + 15, y, 1, 16, 1); R(g, x + 14, y + 4, 1, 12, 16); }
  if (!nb.d) { R(g, x, y + 15, 16, 1, 1); R(g, x, y + 14, 16, 1, 16); }
};

const rim: Painter = (g, x, y, _t, nb) => {
  R(g, x, y, 16, 16, 42);
  R(g, x, y + 8, 16, 1, 16); R(g, x + 5 + (nb.variant % 2) * 4, y + 9, 1, 7, 16);
  if (!nb.u) { R(g, x + 1, y, 14, 1, 41); R(g, x, y + 1, 16, 2, 43); R(g, x, y + 3, 16, 1, 18); R(g, x, y + 4, 16, 1, 16); R(g, x, y + 5, 16, 1, 15); }
  if (!nb.l) R(g, x, y + 1, 1, 15, 43);
  if (!nb.r) R(g, x + 15, y + 1, 1, 15, 15);
};

const hedge: Painter = (g, x, y, _t, nb) => {
  R(g, x, y, 16, 16, 21);
  for (let k = 0; k < 7; k++) { const a = hash(x + k, y) * 14, b = hash(y + k, x) * 13; R(g, x + a, y + b, 3, 2, k % 2 ? 22 : 20); P(g, x + a, y + b, 23); }
  if (!nb.u) { R(g, x, y, 16, 2, 22); R(g, x + 1, y, 14, 1, 23); }
};

const sand: Painter = (g, x, y, _t, nb) => {
  // the Retiro's raked albero: warm ochre sand, footprints and pebbles on top, packed and darker below
  R(g, x, y, 16, 16, nb.u ? 32 : 33);
  if (!nb.u) {
    dither(g, x, y + 8, 16, 8, 33, 32, 0.5);
    R(g, x, y, 16, 1, 1); R(g, x, y + 1, 16, 1, 11); R(g, x, y + 2, 16, 2, 10); R(g, x, y + 4, 16, 1, 9);
    for (let k = 0; k < 16; k += 5) if (hash(x + k, y) < 0.4) { R(g, x + k, y + 2, 2, 1, 9); }
  } else dither(g, x, y, 16, 16, 32, 31, 0.2);
  for (let k = 0; k < 6; k++) P(g, x + Math.floor(hash(x + k, y) * 16), y + 5 + Math.floor(hash(y, x + k) * 11), k % 2 ? 31 : 10);
  if (!nb.l) { R(g, x, y, 1, 16, 1); R(g, x + 1, y + 1, 1, 15, 10); }
  if (!nb.r) { R(g, x + 15, y, 1, 16, 1); R(g, x + 14, y + 2, 1, 14, 31); }
  if (!nb.d) R(g, x, y + 15, 16, 1, 31);
};

const tejado: Painter = (g, x, y, t, nb) => {
  facade(g, x, y, t, { ...nb, u: true });
  R(g, x, y, 16, 6, 30);
  for (let k = 0; k < 16; k += 4) { R(g, x + k, y, 3, 5, 32); P(g, x + k, y, 33); R(g, x + k + 2, y + 1, 1, 4, 31); }
  R(g, x, y + 5, 16, 1, 24); R(g, x, y + 6, 16, 1, 42);
};

const stair = (dir: number): Painter => (g, x, y) => {
  // four treads climbing the diagonal of the cell; marble risers
  for (let s = 0; s < 4; s++) {
    const sx = dir > 0 ? x + s * 4 : x + 12 - s * 4, sy = y + 12 - s * 4;
    R(g, sx, sy, 4, 16 - (12 - s * 4), 18); R(g, sx, sy, 4, 1, 41); R(g, sx, sy + 1, 4, 1, 11); R(g, dir > 0 ? sx : sx + 3, sy + 1, 1, 3, 43);
  }
};

const balcony: Painter = (g, x, y, _t, nb) => {
  R(g, x, y, 16, 3, 42); R(g, x, y, 16, 1, 43); R(g, x, y + 3, 16, 1, 15);
  R(g, x + 3, y + 4, 2, 3, 1); R(g, x + 11, y + 4, 2, 3, 1); L1(g, x + 3, y + 7, x + 5, y + 4); L1(g, x + 12, y + 7, x + 14, y + 4);
  if (nb.variant % 2 === 0) { R(g, x + 6, y + 4, 5, 3, 30); R(g, x + 6, y + 3, 5, 1, 31); P(g, x + 7, y + 2, 28); P(g, x + 9, y + 2, 26); P(g, x + 8, y + 1, 21); }
  if (!nb.l) R(g, x, y, 1, 3, 43);
  if (!nb.r) R(g, x + 15, y, 1, 3, 15);
};
function L1(g: Ctx, x: number, y: number, X: number, Y: number) { const m = Math.max(Math.abs(X - x), Math.abs(Y - y)); for (let j = 0; j <= m; j++) P(g, x + Math.round((X - x) * j / m), y + Math.round((Y - y) * j / m), 1); }

const cornice: Painter = (g, x, y, _t, nb) => {
  R(g, x, y, 16, 6, 42); R(g, x, y, 16, 1, 41); R(g, x, y + 1, 16, 1, 11); R(g, x, y + 4, 16, 1, 16); R(g, x, y + 5, 16, 1, 15);
  for (let k = 1; k < 16; k += 3) R(g, x + k, y + 6, 2, 2, 16);
  if (!nb.l) R(g, x, y, 1, 6, 11);
  if (!nb.r) R(g, x + 15, y, 1, 6, 15);
};

// a canvas awning: green and cream stripes, a scalloped valance
const awning = (open: boolean): Painter => (g, x, y, _t, nb) => {
  if (!open) {
    // rolled up into its box under the lintel: a thin cylinder and a pull cord
    R(g, x, y, 16, 3, 20); R(g, x, y, 16, 1, 22); for (let k = 0; k < 16; k += 4) R(g, x + k, y + 1, 2, 1, 11);
    if (!nb.r) R(g, x + 13, y + 3, 1, 6, 1);
    return;
  }
  for (let k = 0; k < 16; k += 4) { R(g, x + k, y, 2, 6, 20); R(g, x + k + 2, y, 2, 6, 11); }
  R(g, x, y, 16, 1, 22);
  for (let k = 0; k < 16; k += 4) { R(g, x + k, y + 6, 4, 1, k % 8 ? 11 : 20); R(g, x + k + 1, y + 7, 2, 1, k % 8 ? 10 : 19); }
  R(g, x, y + 5, 16, 1, 19);
  if (!nb.l) R(g, x, y, 1, 7, 19);
};

const shallow: Painter = (g, x, y, t, nb) => {
  // a few fingers of water over the basin floor (he wades, he doesn't drown)
  const w = Math.round(Math.sin(t * 2.5 + x * 0.2) * 1);
  R(g, x, y + 10 + w, 16, 6 - w, 22); R(g, x, y + 10 + w, 16, 1, 17);
  for (let k = 0; k < 16; k += 5) if ((k + Math.floor(t * 4) + x) % 7 === 0) R(g, x + k, y + 11 + w, 3, 1, 41);
  void nb;
};

const water = (top: boolean): Painter => (g, x, y, t, nb) => {
  // deep fountain water reads as deadly: the surface sunk below the rim, a dark body, a wavering bright line
  R(g, x, y, 16, 16, top ? 0 : 19);
  if (top) {
    R(g, x, y + 5, 16, 11, 19);
    for (let i = 0; i < 16; i++) { const w = Math.round(Math.sin((x + i) * 0.45 + t * 3) * 1.2); P(g, x + i, y + 5 + w, (x + i + Math.floor(t * 8)) % 9 === 0 ? 41 : 17); P(g, x + i, y + 6 + w, 22); }
  }
  for (let j = 0; j < 2; j++) { const a = (nb.variant * 5 + j * 9 + Math.floor(t * (1.6 + j * 0.4))) % 20 - 2; R(g, x + Math.max(0, a), y + (top ? 9 : 3) + j * 5, 3, 1, 20); }
  if (!top && (Math.floor(t * 2) + nb.variant) % 5 === 0) P(g, x + 4 + nb.variant * 2, y + 14 - Math.floor((t * 20) % 14), 21);
};

const fakeBrick: Painter = (g, x, y, t, nb) => {
  brick(g, x, y, t, { ...nb, u: true, l: true, r: true });
  // the hairline crack that gives it away
  P(g, x + 7, y + 2, 1); P(g, x + 8, y + 3, 1); P(g, x + 8, y + 4, 1); P(g, x + 7, y + 5, 1); P(g, x + 8, y + 7, 1); P(g, x + 9, y + 8, 1); P(g, x + 9, y + 10, 1);
};
const looseShutter: Painter = (g, x, y, _t, nb) => {
  R(g, x, y, 16, 16, 32);
  R(g, x + 2, y, 12, 16, 20);
  for (let k = 1; k < 16; k += 3) R(g, x + 2, y + k, 12, 1, 21);
  if (nb.variant === 0) { R(g, x + 13, y + 5, 1, 4, 1); }
  R(g, x + 2, y, 1, 16, 22);
};

const metroTile: Painter = (g, x, y, _t, nb) => {
  // Chamberí's white bevelled tiles, sepia like an old photograph
  R(g, x, y, 16, 16, 10);
  for (let r = 0; r < 4; r++) { R(g, x, y + r * 4 + 3, 16, 1, 9); for (let k = (r % 2) * 4; k < 16; k += 8) R(g, x + k, y + r * 4, 1, 3, 9); }
  for (let r = 0; r < 4; r++) for (let k = (r % 2) * 4 + 1; k < 16; k += 8) R(g, x + k, y + r * 4, 4, 1, 11);
  if (!nb.u) { R(g, x, y, 16, 3, 31); R(g, x, y, 16, 1, 33); }
  if (!nb.d) R(g, x, y + 15, 16, 1, 30);
  if (!nb.r) R(g, x + 15, y, 1, 16, 32);
};

const spikes: Painter = (g, x, y, t) => {
  // the third rail: a live steel rail on insulators that crackles
  R(g, x, y + 9, 16, 7, 30); R(g, x, y + 9, 16, 1, 31);
  R(g, x, y + 7, 16, 3, 43); R(g, x, y + 7, 16, 1, 41);
  for (let k = 2; k < 16; k += 7) R(g, x + k, y + 10, 3, 3, 32);
  if ((Math.floor(t * 10) + x) % 11 === 0) { P(g, x + 6, y + 6, 11); P(g, x + 7, y + 5, 41); P(g, x + 9, y + 6, 11); }
};

// the fountain's crown: a two-tile cap of white water you can stand on; its column falls to the basin
const jet: Painter = (g, x, y, t, nb) => {
  const base = CAM.world === 'anden' ? 11 * 16 - CAM.y : 21 * 16 + 6 - CAM.y;
  const bot = Math.max(y + 6, Math.min(200, base));
  // column (three bands, shimmering)
  R(g, x + (nb.l ? 0 : 3), y + 5, nb.l && nb.r ? 16 : 13, bot - y - 5, 17);
  for (let j = y + 6; j < bot; j += 3) { const o = (Math.floor(t * 18) + j + x) % 6; R(g, x + (nb.l ? 0 : 4) + o, j, 2, 2, 41); R(g, x + 8 + ((o + 3) % 6), j + 1, 1, 2, 18); }
  if (!nb.l) R(g, x + 3, y + 5, 1, bot - y - 5, 18);
  if (!nb.r) R(g, x + 12, y + 5, 1, bot - y - 5, 23);
  // crown: foam you stand on, with drops thrown up
  R(g, x, y, 16, 6, 18); R(g, x, y, 16, 2, 41);
  for (let k = 0; k < 16; k += 3) { const h = Math.round(Math.sin(t * 9 + k + x * 0.3) * 1.5); R(g, x + k, y - 1 - Math.max(0, h), 2, 1 + Math.max(0, h), 41); }
  if (!nb.l) { R(g, x, y + 2, 1, 4, 17); P(g, x - 1, y + 4 + Math.floor((t * 7) % 3), 41); }
  if (!nb.r) { R(g, x + 15, y + 2, 1, 4, 23); P(g, x + 16, y + 4 + Math.floor((t * 7 + 1) % 3), 41); }
  // the splash where it meets the water
  if (bot > y + 12) for (let k = -2; k < 18; k += 3) P(g, x + k, bot - 1 - ((Math.floor(t * 12) + k) % 3), 41);
};

const rowboat: Painter = (g, x, y, _t, nb) => {
  // the Retiro's blue rowboats
  R(g, x, y, 16, 2, 30); R(g, x, y, 16, 1, 32);
  R(g, x, y + 2, 16, 4, 14); R(g, x, y + 2, 16, 1, 16); R(g, x, y + 5, 16, 1, 13);
  if (!nb.l) { R(g, x, y + 2, 2, 3, 13); P(g, x, y + 5, 0); }
  if (!nb.r) { R(g, x + 14, y + 2, 2, 3, 13); P(g, x + 15, y + 5, 0); }
  if (!nb.l && !nb.r) return;
  if (nb.l && nb.r) { R(g, x + 3, y - 2, 10, 2, 31); R(g, x + 3, y - 2, 10, 1, 33); }
};

const PAINT: Record<string, Painter> = {
  granite, brick, sandstone, facade, marble, rim, hedge, sand, tejado, stairR: stair(1), stairL: stair(-1), balcony, cornice,
  awning: awning(true), shutter: awning(true), shutter_off: awning(false), shallow, water_top: water(true), water: water(false),
  fakeBrick, looseShutter, metroTile, spikes, jet, rowboat, ledge: cornice, solid: granite,
};

export function paintTile(g: Ctx, name: string, x: number, y: number, t: number, nb: Neighbors) {
  const p = PAINT[name]; if (p) p(g, x, y, t, nb);
}
