// Chicago's sky and parallax: a summer evening, the sun down behind the West Side, the sky going from peach
// over the prairie to lavender over the lake. Far: the skyline in slate (the Willis Tower's black stepped
// tubes and twin antennas, the Hancock's tapered X-braced shaft, the Aon's white slab, the Trump's glass
// setbacks), lights coming on. Mid: nearer towers with lit windows, the river's bridges, water towers on
// the roofs. Near: the L's lattice trestle running the length of the course, a train's lit windows
// crossing now and then. Layers are pre-rendered once into wide strips and animated on top.
import { SW, SH, T, type Ctx, type Layer } from '../../api';
import { R, P, E, poly, dither } from '../../pix';
import { map } from './map';

const MAP_W = map[0].length, MAP_H = map.length;
const WORLD_W = MAP_W * T, WORLD_H = MAP_H * T;
const camMaxY = WORLD_H - SH;

function strip(w: number, h: number, paint: (g: Ctx) => void) {
  let c: HTMLCanvasElement | null = null;
  return () => {
    if (!c && typeof document !== 'undefined') {
      c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); if (g) paint(g);
    }
    return c;
  };
}
const rnd = (s: number) => { let x = s >>> 0 || 1; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; };
/** Where a world x (tiles) lands in a layer of parallax p, centred when the camera is centred there. */
const lx = (tilesX: number, p: number) => Math.round(tilesX * T * p + (SW / 2) * (1 - p));

// ── sky ─────────────────────────────────────────────────────────────────────────────────────
const SKY: [number, number][] = [[0, 13], [20, 34], [44, 35], [66, 7], [86, 8], [104, 9], [120, 10], [134, 11]];
const skyStrip = strip(SW, SH + 80, (g) => {
  for (let i = 0; i < SKY.length; i++) {
    const [y, c] = SKY[i];
    R(g, 0, y, SW, SH + 80 - y, c);
    if (i) dither(g, 0, y - 3, SW, 6, SKY[i - 1][1], c, 0.5);
  }
  const r = rnd(11);
  for (let i = 0; i < 30; i++) P(g, Math.floor(r() * SW), Math.floor(r() * 30), r() < 0.3 ? 37 : 36);
  // long summer clouds, lit from below
  const streak = (x: number, y: number, w: number) => {
    R(g, x, y, w, 2, 6); R(g, x + 5, y - 1, w - 14, 1, 6); R(g, x + 2, y + 2, w - 4, 1, 28); R(g, x + 9, y + 3, w - 22, 1, 9);
  };
  streak(20, 52, 100); streak(170, 40, 110); streak(90, 78, 80); streak(240, 70, 90); streak(-10, 96, 70);
  // the sun's afterglow, low in the west (left: the course runs west to east)
  for (let k = 0; k < 6; k++) E(g, 40, 176, 70 - k * 10, 22 - k * 3, [8, 9, 9, 10, 10, 11][k]);
});
function sky(g: Ctx, t: number, _camX: number, camY: number) {
  const c = skyStrip();
  const oy = -Math.round((camY / Math.max(1, camMaxY)) * 40);
  if (c) g.drawImage(c, 0, oy); else R(g, 0, 0, SW, SH, 13);
  // a plane's blinking light crossing slowly toward O'Hare
  const px = SW - ((t * 6) % (SW + 40)), on = Math.floor(t * 2) % 2 === 0;
  P(g, Math.round(px), 30, on ? 28 : 36); P(g, Math.round(px) + 1, 30, 36);
}

// ── far: the skyline ────────────────────────────────────────────────────────────────────────
const FAR_P = 0.12, FAR_PY = 0.06;
const farW = Math.ceil(WORLD_W * FAR_P + SW + 8), farH = 240, FAR_BASE = 200;
function windows(g: Ctx, x: number, y: number, w: number, h: number, r: () => number, lit: number, dens: number) {
  for (let j = y + 3; j < y + h - 2; j += 3) for (let i = x + 1; i < x + w - 1; i += 2) if (r() < dens) P(g, i, j, lit);
}
const farStrip = strip(farW, farH, (g) => {
  const r = rnd(5);
  // a dense band of mid-rise towers
  for (let x = 0; x < farW; ) {
    const w = 8 + Math.floor(r() * 14), h = 30 + Math.floor(r() * 50);
    R(g, x, FAR_BASE - h, w, h + 40, r() < 0.5 ? 14 : 13);
    windows(g, x, FAR_BASE - h, w, h, r, 33, 0.18);
    x += w + Math.floor(r() * 3);
  }
  // the landmarks, at the rooms they rise over
  const willis = lx(160, FAR_P), hancock = lx(196, FAR_P), aon = lx(214, FAR_P), trump = lx(112, FAR_P);
  // Willis (Sears) Tower: bundled black tubes stepping back, two white antennas
  const base = FAR_BASE;
  R(g, willis - 14, base - 118, 28, 160, 1);
  R(g, willis - 14, base - 140, 18, 30, 1); R(g, willis - 4, base - 160, 14, 50, 1); R(g, willis - 9, base - 172, 10, 20, 1);
  for (const bx of [willis - 12, willis - 2, willis + 8]) for (let j = base - 112; j < base; j += 18) R(g, bx - 2, j, 6, 1, 2);
  windows(g, willis - 13, base - 168, 26, 168, r, 33, 0.12);
  R(g, willis - 6, base - 196, 1, 24, 42); R(g, willis + 1, base - 192, 1, 20, 42);
  P(g, willis - 6, base - 197, 28); P(g, willis + 1, base - 193, 28);
  // the Hancock: a dark tapered shaft, X braces, two antennas
  poly(g, 1, [hancock - 14, base + 40, hancock + 14, base + 40, hancock + 9, base - 140, hancock - 9, base - 140]);
  for (let j = base - 130; j < base + 20; j += 30) { const hw = 9 + ((j - (base - 140)) / 180) * 5; for (let s = 0; s < 30; s += 2) { P(g, Math.round(hancock - hw + (s / 30) * 2 * hw), j + s, 3); P(g, Math.round(hancock + hw - (s / 30) * 2 * hw), j + s, 3); } }
  R(g, hancock - 5, base - 162, 1, 22, 42); R(g, hancock + 4, base - 162, 1, 22, 42);
  // the Aon: a tall pale slab with fine vertical fins
  R(g, aon - 9, base - 130, 18, 170, 43); for (let i = aon - 8; i < aon + 9; i += 2) R(g, i, base - 130, 1, 170, 16);
  // Trump Tower: glass setbacks and a spire, catching the last light
  R(g, trump - 10, base - 90, 20, 130, 15); R(g, trump - 8, base - 116, 16, 30, 15); R(g, trump - 5, base - 138, 10, 24, 15); R(g, trump, base - 158, 1, 22, 18);
  for (let j = base - 136; j < base; j += 4) R(g, trump - 4, j, 1, 3, 18);
  dither(g, 0, FAR_BASE - 4, farW, 8, 13, 14, 0.3);
  R(g, 0, FAR_BASE + 4, farW, farH - FAR_BASE - 4, 13);
});
const far: Layer = {
  parallax: FAR_P, parallaxY: FAR_PY,
  paint(g, cx, cy, t) {
    const c = farStrip();
    const oy = 30 - cy;
    if (c) g.drawImage(c, -cx, oy);
    // the Willis Tower's antenna lights blink
    if (Math.floor(t * 1.5) % 2 === 0) { const wx = lx(160, FAR_P) - cx; P(g, wx - 6, FAR_BASE - 197 + oy, 39); P(g, wx + 1, FAR_BASE - 193 + oy, 39); }
  },
};

// ── mid: nearer towers, water towers, the river's bascule bridges ───────────────────────────────
const MID_P = 0.35, MID_PY = 0.18;
const midW = Math.ceil(WORLD_W * MID_P + SW + 8), midH = 300, MID_BASE = 250;
const midStrip = strip(midW, midH, (g) => {
  const r = rnd(23);
  for (let x = 0; x < midW; ) {
    const w = 16 + Math.floor(r() * 26), h = 40 + Math.floor(r() * 80);
    const c = r() < 0.5 ? 3 : 4;
    R(g, x, MID_BASE - h, w, h + 60, c); R(g, x, MID_BASE - h, w, 1, 5);
    windows(g, x + 1, MID_BASE - h, w - 2, h, r, r() < 0.5 ? 33 : 11, 0.22);
    if (r() < 0.35) { // a wooden water tower on the roof
      const wx = x + 4 + Math.floor(r() * (w - 10));
      R(g, wx, MID_BASE - h - 10, 7, 7, 30); R(g, wx - 1, MID_BASE - h - 12, 9, 2, 31); P(g, wx + 3, MID_BASE - h - 13, 31);
      R(g, wx, MID_BASE - h - 3, 1, 3, 1); R(g, wx + 6, MID_BASE - h - 3, 1, 3, 1);
    }
    x += w + Math.floor(r() * 4);
  }
  // Marina City's twin cobs over the river
  const mc = lx(110, MID_P);
  for (const ox of [-14, 14]) {
    R(g, mc + ox - 9, MID_BASE - 150, 18, 200, 42);
    for (let j = MID_BASE - 150; j < MID_BASE; j += 4) { R(g, mc + ox - 10, j, 20, 2, 41); R(g, mc + ox - 9, j + 2, 18, 1, 16); }
    E(g, mc + ox, MID_BASE - 150, 9, 3, 41);
  }
  // the Wrigley Building's white clock tower on Michigan Avenue
  const wb = lx(190, MID_P);
  R(g, wb - 20, MID_BASE - 70, 40, 120, 41); R(g, wb - 7, MID_BASE - 110, 14, 40, 41); R(g, wb - 4, MID_BASE - 124, 8, 14, 41); R(g, wb - 1, MID_BASE - 132, 2, 8, 42);
  E(g, wb, MID_BASE - 100, 4, 4, 11); P(g, wb, MID_BASE - 102, 1); P(g, wb + 1, MID_BASE - 100, 1);
  for (let j = MID_BASE - 64; j < MID_BASE; j += 6) for (let i = wb - 18; i < wb + 18; i += 4) R(g, i, j, 2, 3, 33);
  R(g, 0, MID_BASE + 10, midW, midH - MID_BASE - 10, 3);
});
const mid: Layer = {
  parallax: MID_P, parallaxY: MID_PY,
  paint(g, cx, cy) {
    const c = midStrip();
    if (c) g.drawImage(c, -cx, 20 - cy);
  },
};

// ── near: the L's trestle and a train going by ──────────────────────────────────────────────
const NEAR_P = 0.62, NEAR_PY = 0.4;
const near: Layer = {
  parallax: NEAR_P, parallaxY: NEAR_PY,
  paint(g, cx, cy, t) {
    const y0 = 150 - cy;
    if (y0 > SH + 40 || y0 < -60) return;
    // the deck girder
    R(g, 0, y0, SW, 6, 19); R(g, 0, y0, SW, 1, 20); R(g, 0, y0 + 6, SW, 1, 1);
    for (let x = -((cx) % 8); x < SW; x += 8) P(g, x, y0 + 3, 21);
    // lattice columns every 48 px
    for (let x = -((cx) % 48); x < SW; x += 48) {
      R(g, x, y0 + 7, 6, 120, 19); R(g, x, y0 + 7, 1, 120, 1); R(g, x + 5, y0 + 7, 1, 120, 1);
      for (let j = y0 + 9; j < y0 + 127; j += 5) { P(g, x + 2, j, 20); P(g, x + 3, j + 2, 20); }
    }
    // a Brown Line train every ~9 s
    const per = 9, u = (t % per) / per, tx = Math.round(-200 + u * (SW + 400));
    if (u < 0.75) for (let k = 0; k < 3; k++) {
      const x = tx + k * 60;
      R(g, x, y0 - 14, 56, 14, 16); R(g, x, y0 - 14, 56, 1, 42); R(g, x, y0 - 4, 56, 1, 26);
      for (let i = 4; i < 52; i += 8) R(g, x + i, y0 - 11, 5, 4, 33);
    }
  },
};

export const SKY_FN = sky;
export const LAYERS: Layer[] = [far, mid, near];
