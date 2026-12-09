// Chicago's sky and parallax: a summer evening, the sun down behind the West Side, the sky going from peach
// over the prairie to lavender over the lake. The light comes low from the west (upper left): every tower's
// west face catches it, its east face falls into shadow. Far: the skyline in slate (the Willis Tower's black
// stepped tubes and twin antennas, the Board of Trade's pyramid and Ceres, the Hancock's tapered X-braced
// shaft, the Aon's white slab, Two Prudential's spire, the Trump's glass setbacks), lights coming on. Mid:
// nearer brick and terracotta towers with lit windows and wooden water tanks, Marina City's corn cobs over
// the river, the Tribune's Gothic crown, the Wrigley Building's white clock tower; then, east of Michigan
// Avenue, Lake Michigan to the horizon, Navy Pier's wheel and sails. Near: the L's riveted girder and lattice
// columns running over the Loop rooms, a Brown Line train's lit windows crossing now and then; past it, Grant
// Park's elms, then the open lake with the breakwater's lights. Gulls over the water. Layers are pre-rendered
// once into wide strips and animated on top.
import { SW, SH, T, type Ctx, type Layer } from '../../api';
import { R, P, E, poly, dither, hash } from '../../pix';
import { map } from './map';

const MAP_W = map[0].length, MAP_H = map.length;
const WORLD_W = MAP_W * T, WORLD_H = MAP_H * T;
const camMaxY = WORLD_H - SH;
const LAKE_X = 199; // the world tile where the city gives way to Grant Park and the lake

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
  // long summer clouds, lit from below and from the west
  const streak = (x: number, y: number, w: number) => {
    R(g, x + 3, y - 2, w - 22, 1, 34); R(g, x, y, w, 2, 6); R(g, x + 5, y - 1, w - 14, 1, 6);
    R(g, x + 2, y + 2, w - 4, 1, 28); R(g, x + 9, y + 3, w - 22, 1, 9); R(g, x, y, 6, 2, 9);
    dither(g, x + w - 18, y, 18, 2, 6, 7, 0.5);
  };
  streak(20, 52, 100); streak(170, 40, 110); streak(90, 78, 80); streak(240, 70, 90); streak(-10, 96, 70); streak(200, 104, 60);
  // the sun's afterglow, low in the west (left: the course runs west to east)
  for (let k = 0; k < 6; k++) E(g, 40, 176, 70 - k * 10, 22 - k * 3, [8, 9, 9, 10, 10, 11][k]);
});
function sky(g: Ctx, t: number, camX: number, camY: number) {
  const c = skyStrip();
  const oy = -Math.round((camY / Math.max(1, camMaxY)) * 40);
  if (c) g.drawImage(c, 0, oy); else R(g, 0, 0, SW, SH, 13);
  // a plane's blinking light crossing slowly toward O'Hare
  const px = SW - ((t * 6) % (SW + 40)), on = Math.floor(t * 2) % 2 === 0;
  P(g, Math.round(px), 30, on ? 28 : 36); P(g, Math.round(px) + 1, 30, 36);
  // gulls over the lake, drifting and flapping
  const lake = camX / T - LAKE_X + 14;
  if (lake > 0) for (let k = 0; k < 5; k++) {
    const a = t * 0.35 + k * 1.9;
    const bx = Math.round(((k * 83 + t * (6 + k) - camX * 0.05) % 380 + 380) % 380) - 30, by = Math.round(58 + k * 9 + Math.sin(a * 2) * 6 + oy * 0.5);
    const up = Math.floor(t * 4 + k) % 2 === 0;
    P(g, bx, by, 41); P(g, bx - 1, by - (up ? 1 : 0), 42); P(g, bx + 1, by - (up ? 1 : 0), 42); P(g, bx - 2, by - (up ? 2 : -1), 42); P(g, bx + 2, by - (up ? 2 : -1), 42);
  }
}

// ── far: the skyline ────────────────────────────────────────────────────────────────────────
const FAR_P = 0.12, FAR_PY = 0.06;
const farW = Math.ceil(WORLD_W * FAR_P + SW + 8), farH = 260, FAR_BASE = 200;
function windows(g: Ctx, x: number, y: number, w: number, h: number, r: () => number, lit: number, dens: number) {
  for (let j = y + 3; j < y + h - 2; j += 3) for (let i = x + 1; i < x + w - 1; i += 2) if (r() < dens) P(g, i, j, lit);
}
/** A tower lit from the west: body, a lit west edge, a shadowed east third, a cap. */
function tower(g: Ctx, x: number, top: number, w: number, base: number, body: number, lit: number, shade: number) {
  R(g, x, top, w, base - top, body);
  R(g, x, top, 1, base - top, lit); R(g, x, top, w, 1, lit);
  const sw = Math.max(1, Math.floor(w / 3)); dither(g, x + w - sw, top + 1, sw, base - top - 1, body, shade, 0.5);
}
const farStrip = strip(farW, farH, (g) => {
  const r = rnd(5);
  // a far haze band of low-rises
  for (let x = 0; x < farW; x += 6) { const h = 10 + Math.floor(hash(x, 9) * 14); R(g, x, FAR_BASE - h, 6, h + 60, 15); }
  // a dense band of mid-rise towers, west faces lit
  for (let x = 0; x < farW; ) {
    const w = 8 + Math.floor(r() * 14), h = 30 + Math.floor(r() * 50);
    tower(g, x, FAR_BASE - h, w, FAR_BASE + 40, r() < 0.5 ? 14 : 13, 16, 12);
    if (r() < 0.3) { R(g, x + 2, FAR_BASE - h - 6, w - 4, 6, 14); R(g, x + 2, FAR_BASE - h - 6, 1, 6, 16); }
    if (r() < 0.25) R(g, x + Math.floor(w / 2), FAR_BASE - h - 12, 1, 12, 15);
    windows(g, x, FAR_BASE - h, w, h, r, 33, 0.18);
    x += w + Math.floor(r() * 3);
  }
  // the landmarks, at the rooms they rise over
  const willis = lx(160, FAR_P), hancock = lx(206, FAR_P), aon = lx(222, FAR_P), trump = lx(112, FAR_P), cbot = lx(150, FAR_P), pru = lx(232, FAR_P);
  const base = FAR_BASE;
  // the Board of Trade: an Art Deco slab with a steep pyramid roof and Ceres on top
  tower(g, cbot - 8, base - 96, 16, base + 40, 15, 17, 14); poly(g, 14, [cbot - 7, base - 96, cbot + 7, base - 96, cbot, base - 108]); R(g, cbot, base - 114, 1, 6, 33); P(g, cbot, base - 115, 11);
  for (let j = base - 92; j < base; j += 4) R(g, cbot - 6, j, 12, 1, 14);
  // Willis (Sears) Tower: bundled black tubes stepping back, two white antennas
  R(g, willis - 14, base - 118, 28, 160, 1);
  R(g, willis - 14, base - 140, 18, 30, 1); R(g, willis - 4, base - 160, 14, 50, 1); R(g, willis - 9, base - 172, 10, 20, 1);
  R(g, willis - 14, base - 140, 1, 180, 2); R(g, willis - 9, base - 172, 1, 34, 2); R(g, willis - 4, base - 160, 1, 22, 2);
  for (const bx of [willis - 12, willis - 2, willis + 8]) for (let j = base - 112; j < base; j += 18) R(g, bx - 2, j, 6, 1, 2);
  windows(g, willis - 13, base - 168, 26, 168, r, 33, 0.12);
  R(g, willis - 6, base - 196, 1, 24, 42); R(g, willis + 1, base - 192, 1, 20, 42);
  // Trump Tower: glass setbacks and a spire, catching the last light
  R(g, trump - 10, base - 90, 20, 130, 15); R(g, trump - 8, base - 116, 16, 30, 15); R(g, trump - 5, base - 138, 10, 24, 15); R(g, trump, base - 158, 1, 22, 18);
  R(g, trump - 10, base - 90, 2, 130, 17); R(g, trump - 8, base - 116, 2, 30, 17); R(g, trump - 5, base - 138, 2, 24, 17);
  for (let j = base - 136; j < base; j += 4) R(g, trump - 4, j, 1, 3, 18);
  dither(g, trump + 4, base - 136, 6, 170, 15, 14, 0.5);
  // the Hancock: a dark tapered shaft, X braces, two antennas
  poly(g, 1, [hancock - 14, base + 40, hancock + 14, base + 40, hancock + 9, base - 140, hancock - 9, base - 140]);
  for (let j = base - 130; j < base + 20; j += 30) { const hw = 9 + ((j - (base - 140)) / 180) * 5; for (let s = 0; s < 30; s += 2) { P(g, Math.round(hancock - hw + (s / 30) * 2 * hw), j + s, 3); P(g, Math.round(hancock + hw - (s / 30) * 2 * hw), j + s, 3); } }
  for (let j = base - 140; j < base + 40; j++) P(g, Math.round(hancock - 9 - ((j - (base - 140)) / 180) * 5), j, 2);
  R(g, hancock - 5, base - 162, 1, 22, 42); R(g, hancock + 4, base - 162, 1, 22, 42);
  // the Aon: a tall pale slab with fine vertical fins
  R(g, aon - 9, base - 130, 18, 170, 43); for (let i = aon - 8; i < aon + 9; i += 2) R(g, i, base - 130, 1, 170, 16);
  R(g, aon - 9, base - 130, 1, 170, 41); dither(g, aon + 3, base - 130, 6, 170, 43, 16, 0.5);
  // Two Prudential: a stepped chevron crown and a needle spire
  R(g, pru - 8, base - 104, 16, 150, 14); R(g, pru - 8, base - 104, 1, 150, 16);
  for (let k = 0; k < 4; k++) poly(g, 14, [pru - 8 + k * 2, base - 104 - k * 5, pru + 8 - k * 2, base - 104 - k * 5, pru, base - 112 - k * 5]);
  R(g, pru, base - 140, 1, 16, 18);
  dither(g, 0, FAR_BASE - 4, farW, 8, 13, 14, 0.3);
  R(g, 0, FAR_BASE + 4, farW, farH - FAR_BASE - 4, 13);
});
const FAR_OY = -26;
const far: Layer = {
  parallax: FAR_P, parallaxY: FAR_PY,
  paint(g, cx, cy, t) {
    const c = farStrip();
    const oy = FAR_OY - cy;
    if (c) g.drawImage(c, -cx, oy);
    // the Willis Tower's antenna lights blink; the Hancock's too, off the beat
    const wx = lx(160, FAR_P) - cx, hx = lx(206, FAR_P) - cx;
    if (Math.floor(t * 1.5) % 2 === 0) { P(g, wx - 6, FAR_BASE - 197 + oy, 28); P(g, wx + 1, FAR_BASE - 193 + oy, 28); }
    if (Math.floor(t * 1.5 + 1) % 2 === 0) { P(g, hx - 5, FAR_BASE - 163 + oy, 28); P(g, hx + 4, FAR_BASE - 163 + oy, 28); }
  },
};

// ── mid: nearer towers, water tanks, Marina City, the Tribune, the Wrigley; then the lake ─────────
const MID_P = 0.35, MID_PY = 0.18;
const midW = Math.ceil(WORLD_W * MID_P + SW + 8), midH = 320, MID_BASE = 250;
const LAKE_MID = lx(LAKE_X, MID_P);
const midStrip = strip(midW, midH, (g) => {
  const r = rnd(23);
  for (let x = 0; x < LAKE_MID - 10; ) {
    const w = 16 + Math.floor(r() * 26), h = 40 + Math.floor(r() * 80);
    const kind = r();
    const body = kind < 0.3 ? 24 : kind < 0.7 ? 4 : 3, lit = kind < 0.3 ? 26 : 5, shade = kind < 0.3 ? 44 : 2;
    tower(g, x, MID_BASE - h, w, MID_BASE + 70, body, lit, shade);
    // a cornice and stone banding (the old Loop's terracotta)
    R(g, x - 1, MID_BASE - h, w + 2, 2, lit); R(g, x - 1, MID_BASE - h + 2, w + 2, 1, 1);
    for (let j = MID_BASE - h + 14; j < MID_BASE; j += 22) R(g, x, j, w, 1, shade);
    windows(g, x + 1, MID_BASE - h + 2, w - 2, h, r, r() < 0.6 ? 32 : 33, 0.13);
    if (r() < 0.35) { // a wooden water tank on the roof, on its steel legs
      const wx = x + 4 + Math.floor(r() * (w - 10)), ty = MID_BASE - h;
      R(g, wx, ty - 10, 7, 7, 30); R(g, wx, ty - 10, 1, 7, 32); R(g, wx + 5, ty - 10, 2, 7, 24);
      R(g, wx, ty - 8, 7, 1, 1); R(g, wx, ty - 5, 7, 1, 1);
      poly(g, 31, [wx - 1, ty - 10, wx + 8, ty - 10, wx + 3.5, ty - 14]);
      R(g, wx, ty - 3, 1, 3, 1); R(g, wx + 6, ty - 3, 1, 3, 1); R(g, wx + 3, ty - 3, 1, 3, 1);
    }
    x += w + Math.floor(r() * 4);
  }
  // Marina City's twin cobs over the river: a round core and petal balconies, floor on floor
  const mc = lx(110, MID_P);
  for (const ox of [-15, 15]) {
    const top = MID_BASE - 150;
    R(g, mc + ox - 9, top, 18, 220, 42);
    for (let j = top + 30; j < MID_BASE + 60; j += 4) {
      for (let k = 0; k < 6; k++) { const px = mc + ox - 11 + k * 4; R(g, px, j, 3, 2, 41); P(g, px + 3, j, 43); }
      R(g, mc + ox - 10, j + 2, 20, 1, 16); R(g, mc + ox + 4, j + 2, 6, 1, 15);
      if (hash(j, ox) < 0.4) R(g, mc + ox - 6 + Math.floor(hash(ox, j) * 10), j + 1, 2, 1, 33);
    }
    for (let j = top; j < top + 30; j += 3) { R(g, mc + ox - 9, j, 18, 1, 43); R(g, mc + ox - 9, j + 1, 1, 1, 41); }
    E(g, mc + ox, top, 9, 3, 41); R(g, mc + ox - 9, top, 1, 220, 41); dither(g, mc + ox + 4, top + 1, 5, 220, 42, 16, 0.5);
  }
  // the Tribune Tower: a Gothic crown of flying buttresses over a pale limestone shaft
  const tb = lx(184, MID_P);
  tower(g, tb - 12, MID_BASE - 96, 24, MID_BASE + 70, 43, 41, 16);
  for (let i = tb - 10; i < tb + 12; i += 4) R(g, i, MID_BASE - 94, 1, 100, 42);
  R(g, tb - 8, MID_BASE - 122, 16, 26, 43); R(g, tb - 8, MID_BASE - 122, 1, 26, 41);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const bx = tb + s * (10 - k * 3); R(g, bx - 1, MID_BASE - 126 + k * 6, 2, 16, 42); P(g, bx, MID_BASE - 128 + k * 6, 41); }
  for (let i = tb - 7; i < tb + 8; i += 3) { R(g, i, MID_BASE - 128, 1, 6, 43); P(g, i, MID_BASE - 129, 41); }
  // the Wrigley Building's white clock tower on Michigan Avenue, floodlit
  const wb = lx(193, MID_P);
  tower(g, wb - 20, MID_BASE - 70, 40, MID_BASE + 70, 41, 11, 43);
  R(g, wb - 7, MID_BASE - 110, 14, 40, 41); R(g, wb - 4, MID_BASE - 124, 8, 14, 41); R(g, wb - 1, MID_BASE - 132, 2, 8, 42);
  R(g, wb - 7, MID_BASE - 110, 1, 40, 11); dither(g, wb + 3, MID_BASE - 110, 4, 40, 41, 43, 0.5);
  E(g, wb, MID_BASE - 100, 4, 4, 11); R(g, wb - 4, MID_BASE - 100, 9, 1, 33); P(g, wb, MID_BASE - 102, 1); P(g, wb + 1, MID_BASE - 100, 1);
  for (let j = MID_BASE - 64; j < MID_BASE; j += 6) for (let i = wb - 18; i < wb + 18; i += 4) R(g, i, j, 2, 3, 33);
  R(g, 0, MID_BASE + 10, LAKE_MID, midH - MID_BASE - 10, 3);
  // Lake Michigan to the horizon, darker and bluer away from the shore, the evening laid on it in bands
  const hz = MID_BASE - 62;
  R(g, LAKE_MID - 10, hz, midW - LAKE_MID + 10, midH - hz, 14);
  for (let j = 0; j < 4; j++) dither(g, LAKE_MID - 10, hz + 2 + j * 10, midW - LAKE_MID + 10, 10, [15, 14, 14, 13][j], [14, 14, 13, 13][j], 0.35 + j * 0.1);
  R(g, LAKE_MID - 10, hz, midW - LAKE_MID + 10, 1, 43); R(g, LAKE_MID - 10, hz + 1, midW - LAKE_MID + 10, 1, 16);
  for (let k = 0; k < 220; k++) { const x = LAKE_MID + Math.floor(hash(k, 1) * (midW - LAKE_MID)), y = hz + 3 + Math.floor(hash(k, 2) * 60); R(g, x, y, 2 + Math.floor(hash(k, 3) * 5), 1, y < hz + 20 ? 9 : 34); }
  // Navy Pier: the long pier and its wheel, out on the water to the north
  const np = lx(214, MID_P);
  R(g, np - 40, hz - 4, 80, 4, 30); R(g, np - 40, hz - 4, 80, 1, 32); R(g, np + 30, hz - 12, 14, 12, 31); R(g, np + 30, hz - 12, 1, 12, 33);
  for (let a = 0; a < 24; a++) { const q = (a / 24) * Math.PI * 2; P(g, Math.round(np + Math.cos(q) * 14), Math.round(hz - 22 + Math.sin(q) * 14), 42); }
  for (let a = 0; a < 8; a++) { const q = (a / 8) * Math.PI; const dx = Math.round(Math.cos(q) * 14), dy = Math.round(Math.sin(q) * 14); for (let s = -14; s <= 14; s += 2) P(g, np + Math.round(dx * s / 14), hz - 22 + Math.round(dy * s / 14), 16); }
  R(g, np - 1, hz - 22, 2, 18, 16); P(g, np - 6, hz - 8, 16); P(g, np + 6, hz - 8, 16);
});
const MID_OY = -44;
const mid: Layer = {
  parallax: MID_P, parallaxY: MID_PY,
  paint(g, cx, cy, t) {
    const c = midStrip();
    const oy = MID_OY - cy;
    if (c) g.drawImage(c, -cx, oy);
    // the lake glitters, and sailboats lean out past the breakwater
    const hz = MID_BASE - 62 + oy, lake0 = LAKE_MID - cx;
    if (lake0 < SW) {
      for (let k = 0; k < 26; k++) {
        const x = Math.max(lake0, 0) + Math.floor(hash(k, Math.floor(t * 2 + k)) * SW), y = hz + 4 + Math.floor(hash(k, 7) * 40);
        if (x >= lake0 && (Math.floor(t * 3) + k) % 3 === 0) R(g, x, y, 2, 1, y < hz + 16 ? 11 : 37);
      }
      for (let k = 0; k < 3; k++) {
        const x = lx(222 + k * 14, MID_P) - cx + Math.round(Math.sin(t * 0.2 + k) * 6), y = hz + 8 + k * 7 + Math.round(Math.sin(t * 1.3 + k));
        if (x < lake0 - 4 || x > SW + 10) continue;
        R(g, x - 5, y, 10, 2, 41); R(g, x - 4, y + 2, 8, 1, 16); R(g, x, y - 12, 1, 12, 1);
        poly(g, 41, [x + 1, y - 12, x + 1, y - 1, x + 7, y - 1]); poly(g, 43, [x - 1, y - 9, x - 1, y - 1, x - 5, y - 1]);
      }
    }
  },
};

// ── near: the L's girder and columns, a train going by; Grant Park's elms; the open lake ─────────
const NEAR_P = 0.62, NEAR_PY = 0.4;
const L_END = lx(194, NEAR_P), ELMS_END = lx(222, NEAR_P);
const near: Layer = {
  parallax: NEAR_P, parallaxY: NEAR_PY,
  paint(g, cx, cy, t) {
    const y0 = 150 - cy;
    if (y0 > SH + 40 || y0 < -60) return;
    const endX = Math.min(SW, L_END - cx);
    if (endX > 0) {
      // a Brown Line train every ~9 s, behind the girder's lip
      const per = 9, u = (t % per) / per, tx = Math.round(-200 + u * (SW + 400));
      if (u < 0.75) for (let k = 0; k < 3; k++) {
        const x = tx + k * 60; if (x > endX) continue;
        R(g, x, y0 - 14, 56, 14, 5); R(g, x, y0 - 14, 56, 1, 6); R(g, x, y0 - 14, 1, 14, 6); R(g, x + 52, y0 - 13, 4, 13, 4);
        R(g, x, y0 - 4, 56, 1, 24);
        for (let i = 4; i < 52; i += 8) { R(g, x + i, y0 - 11, 5, 4, 32); P(g, x + i, y0 - 11, 33); }
        R(g, x - 4, y0 - 16, 4, 2, 1);
      }
      // the plate girder, in the dusk's shadow so the play layer's steel reads over it: a lit top flange,
      // riveted web, stiffeners, the dark bottom flange
      R(g, 0, y0, endX, 8, 2); R(g, 0, y0, endX, 1, 5); R(g, 0, y0 + 1, endX, 1, 3); R(g, 0, y0 + 7, endX, 1, 45);
      for (let x = -(cx % 4); x < endX; x += 4) P(g, x, y0 + 3, 4);
      for (let x = -(cx % 16); x < endX; x += 16) { R(g, x, y0 + 2, 1, 5, 3); R(g, x + 1, y0 + 2, 1, 5, 45); }
      // lattice columns every 48 px, X-braced, the last light on the west flange
      for (let x = -(cx % 48); x < endX - 4; x += 48) {
        R(g, x, y0 + 8, 6, 130, 2); R(g, x, y0 + 8, 1, 130, 4); R(g, x + 5, y0 + 8, 1, 130, 45);
        for (let j = y0 + 10; j < y0 + 136; j += 6) { P(g, x + 1, j, 3); P(g, x + 2, j + 1, 3); P(g, x + 3, j + 2, 3); P(g, x + 4, j + 3, 3); P(g, x + 4, j, 3); P(g, x + 3, j + 1, 3); }
        R(g, x - 3, y0 + 8, 12, 2, 2); R(g, x - 3, y0 + 8, 12, 1, 4);
        for (let s = 0; s < 6; s++) { P(g, x - 1 - s, y0 + 14 - s, 2); P(g, x + 6 + s, y0 + 14 - s, 2); }
      }
    }
    // Grant Park's elms, round and dark against the lake, the last light on their west sides
    const e0 = Math.max(0, L_END - cx), e1 = Math.min(SW + 30, ELMS_END - cx);
    if (e1 > e0 - 30) {
      for (let k = 0; k < 30; k++) {
        const wx = L_END + 20 + k * 22, x = wx - cx; if (x < -30 || x > SW + 30 || wx > ELMS_END) continue;
        const h = 10 + Math.floor(hash(k, 4) * 10), ty = y0 + 30 - h;
        R(g, x - 2, ty + 10, 4, h + 40, 1); R(g, x - 2, ty + 10, 1, h + 40, 30);
        E(g, x + 3, ty + 6, 14, 9, 45); E(g, x, ty, 16, 13, 19); E(g, x - 3, ty - 3, 11, 8, 20); E(g, x - 7, ty - 5, 5, 4, 21);
        for (let j = 0; j < 6; j++) P(g, x - 10 + Math.floor(hash(k, j) * 20), ty - 6 + Math.floor(hash(j, k) * 14), 45);
        const sway = Math.round(Math.sin(t * 1.2 + k)); P(g, x - 12 + sway, ty - 2, 21); P(g, x + 11 + sway, ty + 1, 19);
      }
    }
    // past the park: the breakwater far out, its little lights
    const b0 = ELMS_END - cx;
    if (b0 < SW) { const by = y0 + 52; R(g, Math.max(0, b0), by, SW, 2, 15); for (let x = Math.max(0, b0) + ((-cx % 40) + 40) % 40; x < SW; x += 40) P(g, x, by - 1, Math.floor(t * 2 + x) % 3 ? 33 : 28); }
  },
};

export const SKY_FN = sky;
export const LAYERS: Layer[] = [far, mid, near];
