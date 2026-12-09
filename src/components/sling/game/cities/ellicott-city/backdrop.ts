// Ellicott City's sky and parallax: an autumn dusk in the Patapsco valley. A rose-gold sky over the low sun,
// the valley's wooded ridges going violet with distance, granite outcrops, the Oella mill by the river, the
// Patapsco Female Institute's ruin and the courthouse cupola on the hill, Main Street's back walls and
// roofs stepping up the hill; river mist, god rays from the low sun, chimney smoke, lit windows, a heron,
// falling leaves. Layers are pre-rendered once into wide strips (crisp, whole pixels) and animated on top.
import { SW, SH, T, type Ctx, type Layer } from '../../api';
import { R, P, E, poly, dither, hash, PAL } from '../../pix';
import { ROOMS, MAP_W, MAP_H } from './map';

const WORLD_W = MAP_W * T, WORLD_H = MAP_H * T;
const camMaxY = WORLD_H - SH;
/** The camera's top at the start (the first room), where each layer's horizon is placed by eye. */
const startCamY = Math.min(camMaxY, (ROOMS.oella.y + ROOMS.oella.h) * T - SH);
/** A layer's vertical offset: its horizon at `atStart` on screen in the first room, sinking as he climbs. */
const dropY = (py: number, cy: number) => Math.round(startCamY * py - cy);

/** A strip canvas for one layer, painted once on first use (browser only). */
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

/** Where a world x (tiles) lands in a layer of parallax p, so it is centred when the camera is centred there. */
const lx = (tilesX: number, p: number) => Math.round(tilesX * T * p + (SW / 2) * (1 - p));
const roomMid = (id: string) => { const r = ROOMS[id]; return r ? r.x + r.w / 2 : 0; };

// ── sky ─────────────────────────────────────────────────────────────────────────────────────
const SKY: [number, number][] = [[0, 12], [22, 13], [44, 24], [62, 25], [80, 26], [96, 27], [110, 28], [122, 9], [134, 10]];
const skyStrip = strip(SW, SH + 60, (g) => {
  for (let i = 0; i < SKY.length; i++) {
    const [y, c] = SKY[i];
    R(g, 0, y, SW, SH + 60 - y, c);
    if (i) dither(g, 0, y - 3, SW, 6, SKY[i - 1][1], c, 0.5);
  }
  const r = rnd(7);
  // stars in the top bands, the evening star brighter
  for (let i = 0; i < 46; i++) { const x = Math.floor(r() * SW), y = Math.floor(r() * 40); P(g, x, y, r() < 0.3 ? 16 : 15); }
  R(g, 236, 14, 1, 5, 18); R(g, 234, 16, 5, 1, 18); P(g, 236, 16, 11);
  // a thin crescent moon
  E(g, 70, 22, 5, 5, 18); E(g, 72, 20, 5, 5, 12); P(g, 66, 22, 11);
  // long cloud streaks, lit gold beneath, plum above
  const streak = (x: number, y: number, w: number) => {
    R(g, x, y, w, 2, 25); R(g, x + 4, y - 1, w - 12, 1, 25); R(g, x + 2, y + 2, w - 3, 1, 28); R(g, x + 8, y + 3, w - 20, 1, 9);
    for (let k = 0; k < w; k += 7) P(g, x + k, y, 26);
  };
  streak(10, 70, 90); streak(150, 58, 120); streak(60, 92, 70); streak(220, 86, 110); streak(-20, 104, 60); streak(120, 112, 140);
  // the low sun's glow behind the valley (towards the right: west, up the hill)
  for (let k = 0; k < 6; k++) E(g, 250, 168, 60 - k * 9, 18 - k * 2, [28, 29, 9, 10, 10, 11][k]);
});

function sky(g: Ctx, t: number, _camX: number, camY: number) {
  const c = skyStrip();
  // the sky drifts down a little as he climbs (we see more of the high sky)
  const oy = Math.round(-60 * Math.min(1, Math.max(0, camY / camMaxY)));
  if (c) g.drawImage(c, 0, oy); else R(g, 0, 0, SW, SH, 25);
  // a skein of geese crossing very far away
  const gx = ((t * 6) % (SW + 120)) - 60;
  for (let i = 0; i < 7; i++) { const x = Math.round(SW - gx - i * 5), y = 40 + Math.abs(i - 3) * 3 + oy * 0.3; P(g, x, y, 1); P(g, x - 1, y - (Math.floor(t * 4 + i) % 2), 1); P(g, x + 1, y - (Math.floor(t * 4 + i) % 2), 1); }
}

// ── far: the valley's ridges, both sides, violet with distance ──────────────────────────────
const FAR_P = 0.1, FAR_PY = 0.05;
const farW = Math.ceil(WORLD_W * FAR_P + SW + 4), farH = 260;
const farStrip = strip(farW, farH, (g) => {
  const r = rnd(11);
  const ridge = (base: number, amp: number, c: number, cTop: number, seed: number, crowns: boolean) => {
    for (let x = 0; x < farW; x++) {
      const y = Math.round(base + amp * Math.sin(x / 61 + seed) + amp * 0.5 * Math.sin(x / 23 + seed * 2) + 3 * Math.sin(x / 7.3 + seed));
      R(g, x, y, 1, farH - y, c);
      if (crowns && (x + seed) % 5 < 3) P(g, x, y - 1, c);
      if ((x * 7 + seed) % 11 === 0) P(g, x, y, cTop);
    }
  };
  ridge(120, 10, 7, 8, 1, true);
  ridge(140, 8, 6, 7, 4, true);
  // haze at their feet
  for (let y = 150; y < farH; y += 1) dither(g, 0, y, farW, 1, 6, 7, Math.max(0, 0.6 - (y - 150) / 40));
  // granite faces catching the last light
  for (let i = 0; i < 14; i++) { const x = Math.floor(r() * farW), y = 140 + Math.floor(r() * 16); poly(g, 8, [x, y, x + 5, y - 6, x + 9, y + 2]); P(g, x + 5, y - 5, 9); }
  // a few far lights in the hills
  for (let i = 0; i < 22; i++) { const x = Math.floor(r() * farW), y = 146 + Math.floor(r() * 20); P(g, x, y, 33); }
});
const far: Layer = {
  parallax: FAR_P, parallaxY: FAR_PY,
  paint(g, cx, cy, t) {
    const c = farStrip();
    const oy = -25 + dropY(FAR_PY, cy);
    if (c) g.drawImage(c, -cx, oy);
    // the low sun's rays through a notch in the far ridge
    for (let k = 0; k < 5; k++) {
      const a = 0.55 + k * 0.12, x0 = 250 - (cx % 1);
      const len = 120 + 10 * Math.sin(t * 0.3 + k);
      for (let s = 0; s < len; s += 2) { const x = Math.round(x0 - Math.cos(a) * s), y = Math.round(150 + oy - Math.sin(a) * s * 0.55); if (((x + y) & 3) === 0) P(g, x, y, 9); }
    }
  },
};

// ── mid: the wooded valley wall, outcrops, the Oella mill, the Institute's ruin, the courthouse ────
const MID_P = 0.3, MID_PY = 0.15;
const midW = Math.ceil(WORLD_W * MID_P + SW + 4), midH = 420;
const midTop = 200;
function tree(g: Ctx, x: number, y: number, s: number, seed: number) {
  // an autumn crown: dark body, lit top-left clusters (rust, gold, plum), a sliver of trunk
  const r = rnd(seed);
  const pal = [[4, 25, 26], [4, 30, 31], [3, 24, 25], [20, 21, 22]][Math.floor(r() * 4)];
  R(g, x, y + s, 1, 4, 2);
  E(g, x, y, s, Math.max(2, Math.round(s * 0.8)), pal[0]);
  for (let i = 0; i < s * 2; i++) { const a = r() * Math.PI * 2, d = r() * s * 0.7; const px = Math.round(x + Math.cos(a) * d - s * 0.2), py = Math.round(y + Math.sin(a) * d * 0.8 - s * 0.25); R(g, px, py, 2, 1, Math.sin(a) < 0 ? pal[2] : pal[1]); }
}
const midStrip = strip(midW, midH, (g) => {
  const r = rnd(23);
  // the hill line climbs to the west, as the town does
  const hill = (x: number) => Math.round(midTop - x * 0.018 + 10 * Math.sin(x / 47) + 5 * Math.sin(x / 13));
  for (let x = 0; x < midW; x++) { const y = hill(x); R(g, x, y, 1, midH - y, 4); }
  // trees along the line and scattered below
  for (let x = 0; x < midW; x += 4 + Math.floor(r() * 4)) tree(g, x, hill(x) - 2, 4 + Math.floor(r() * 3), x * 3 + 1);
  for (let i = 0; i < midW / 9; i++) { const x = Math.floor(r() * midW); tree(g, x, hill(x) + 10 + Math.floor(r() * 60), 3 + Math.floor(r() * 3), i + 99); }
  // granite outcrops on the valley wall
  for (let i = 0; i < midW / 120; i++) {
    const x = Math.floor(r() * midW), y = hill(x) + 16 + Math.floor(r() * 30), w = 14 + Math.floor(r() * 14);
    poly(g, 5, [x, y + 10, x + 3, y, x + w * 0.6, y - 4, x + w, y + 3, x + w, y + 12]);
    poly(g, 6, [x + 3, y, x + w * 0.6, y - 4, x + w * 0.5, y + 4, x + 4, y + 5]);
    R(g, x + 4, y - 1, Math.round(w * 0.4), 1, 42);
  }
  // the Oella mill (brick, by the river at the start): a long block, a stair tower, rows of tall windows
  {
    const x = lx(roomMid('oella') + 8, MID_P), y = hill(x) + 6;
    R(g, x, y, 92, 44, 25); R(g, x, y, 92, 2, 26); R(g, x + 92, y, 2, 44, 24);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 13; i++) { const lit = (i * 7 + k * 3) % 5 === 0; R(g, x + 4 + i * 7, y + 6 + k * 12, 3, 6, lit ? 33 : 13); P(g, x + 4 + i * 7, y + 6 + k * 12, lit ? 11 : 14); }
    R(g, x + 38, y - 18, 12, 18, 25); poly(g, 3, [x + 36, y - 18, x + 44, y - 28, x + 52, y - 18]); R(g, x + 42, y - 13, 4, 6, 33);
    R(g, x + 80, y - 34, 6, 34, 24); R(g, x + 80, y - 34, 2, 34, 26); R(g, x + 79, y - 35, 8, 2, 3);
    R(g, x - 6, y + 44, 110, 3, 3);
  }
  // the Patapsco Female Institute (1837) on the hill: a granite ruin with its portico columns
  {
    const x = lx(roomMid('tonge') + 4, MID_P), y = hill(x) - 4;
    R(g, x, y, 60, 30, 6); R(g, x, y, 60, 1, 42); R(g, x + 60, y, 2, 30, 5);
    for (let i = 0; i < 8; i++) R(g, x + 4 + i * 7, y + 6, 3, 9, 3);
    for (let i = 0; i < 6; i++) { R(g, x + 14 + i * 6, y + 18, 2, 12, 42); P(g, x + 14 + i * 6, y + 18, 43); }
    poly(g, 6, [x + 10, y, x + 30, y - 10, x + 50, y]); R(g, x + 12, y - 2, 36, 2, 42);
    // its roof is long gone: sky through the top windows
    for (let i = 0; i < 8; i += 2) R(g, x + 4 + i * 7, y + 6, 3, 3, 27);
  }
  // the Howard County courthouse (1843): granite, a white cupola
  {
    const x = lx(roomMid('caplans') + 2, MID_P), y = hill(x) + 2;
    R(g, x, y, 46, 26, 42); R(g, x, y, 46, 1, 43); R(g, x + 46, y, 2, 26, 6);
    for (let i = 0; i < 5; i++) { R(g, x + 4 + i * 9, y + 6, 3, 7, (i % 2) ? 33 : 13); R(g, x + 4 + i * 9, y + 16, 3, 7, 13); }
    poly(g, 6, [x - 2, y, x + 23, y - 9, x + 48, y]);
    R(g, x + 19, y - 19, 8, 10, 41); R(g, x + 19, y - 19, 2, 10, 43); R(g, x + 21, y - 16, 4, 4, 13); poly(g, 22, [x + 18, y - 19, x + 23, y - 25, x + 28, y - 19]);
  }
  // houses up the hill with their porch lights
  for (let i = 0; i < midW / 70; i++) {
    const x = Math.floor(r() * midW), y = hill(x) + 6 + Math.floor(r() * 24);
    R(g, x, y, 12, 9, 5); poly(g, 3, [x - 1, y, x + 6, y - 5, x + 13, y]); R(g, x + 2, y + 3, 2, 3, r() < 0.6 ? 33 : 13); R(g, x + 8, y + 3, 2, 3, r() < 0.5 ? 33 : 13);
  }
});
const midLights: [number, number][] = [];
const mid: Layer = {
  parallax: MID_P, parallaxY: MID_PY,
  paint(g, cx, cy, t) {
    const c = midStrip();
    const oy = -92 + dropY(MID_PY, cy);
    if (c) g.drawImage(c, -cx, oy);
    // mist lying in the valley, drifting
    const my = Math.round(midTop + 26 + oy);
    for (let b = 0; b < 3; b++) {
      const y = my + b * 9, off = Math.round(t * (3 + b)) % 64;
      for (let x = -64; x < SW + 64; x += 64) { R(g, x + off - 32, y, 40 - b * 6, 1, 7); R(g, x + off - 20, y + 1, 22, 1, 6); }
    }
    void midLights;
  },
};

// ── near: Main Street's back walls and roofs stepping up the hill; the river's far bank ─────────
const NEAR_P = 0.6, NEAR_PY = 0.3;
const nearW = Math.ceil(WORLD_W * NEAR_P + SW + 4), nearH = 560;
const NEAR_BASE = 330;
const nearStrip = strip(nearW, nearH, (g) => {
  const r = rnd(41);
  // the ground line: low by the river, climbing steeply along Main Street
  const floodX = lx(ROOMS.flood1.x, NEAR_P);
  const gl = (x: number) => Math.round(NEAR_BASE - Math.max(0, x - lx(ROOMS.tonge.x, NEAR_P)) * 0.05 - Math.max(0, x - floodX) * 0.4);
  for (let x = 0; x < nearW; x++) { const y = gl(x); R(g, x, y, 1, nearH - y, 3); }
  // the far bank of the Patapsco by the start: dark trees
  for (let x = 0; x < lx(ROOMS.station.x, NEAR_P); x += 5) tree(g, x, gl(x) - 6 - Math.floor(r() * 6), 6 + Math.floor(r() * 4), x + 5);
  // the backs of Main Street: brick and granite blocks, gables, chimneys, dormers, a few lit windows
  let x = lx(ROOMS.station.x + 4, NEAR_P);
  while (x < nearW) {
    const w = 22 + Math.floor(r() * 26), h = 26 + Math.floor(r() * 30), y = gl(x) - h;
    const brick = r() < 0.5;
    R(g, x, y, w, h + 40, brick ? 24 : 4);
    R(g, x, y, 1, h, brick ? 25 : 5);
    if (r() < 0.5) poly(g, 2, [x - 2, y, x + w / 2, y - 10 - Math.floor(r() * 6), x + w + 2, y]);
    else R(g, x - 1, y - 2, w + 2, 2, 2);
    if (r() < 0.7) { const cxh = x + 3 + Math.floor(r() * (w - 6)); R(g, cxh, y - 14, 4, 12, brick ? 24 : 2); R(g, cxh - 1, y - 15, 6, 2, 2); }
    for (let k = 0; k < Math.floor(h / 10); k++) for (let i = 0; i < Math.floor(w / 8); i++) {
      if (r() < 0.55) continue;
      const lit = r() < 0.35;
      R(g, x + 3 + i * 8, y + 4 + k * 10, 3, 5, lit ? 32 : 2); if (lit) P(g, x + 3 + i * 8, y + 4 + k * 10, 33);
    }
    x += w + (r() < 0.2 ? 6 + Math.floor(r() * 10) : 0);
    if (r() < 0.15) { tree(g, x - 2, gl(x) - 30, 7, x); }
  }
});
const near: Layer = {
  parallax: NEAR_P, parallaxY: NEAR_PY,
  paint(g, cx, cy, t) {
    const c = nearStrip();
    const oy = -180 + dropY(NEAR_PY, cy);
    if (c) g.drawImage(c, -cx, oy);
    // smoke from a few chimneys
    for (let i = 0; i < 5; i++) {
      const sx = ((i * 211 + 90) % (nearW - 40)) - cx, sy = NEAR_BASE - 50 + oy - i * 4;
      if (sx < -20 || sx > SW + 20) continue;
      for (let k = 0; k < 6; k++) { const u = (t * 0.6 + k / 6 + i * 0.13) % 1; P(g, Math.round(sx + u * 10 + Math.sin(u * 6 + t) * 2), Math.round(sy - u * 30), u < 0.5 ? 6 : 5); }
    }
  },
};

// ── in front of David: the bridge's granite pylons (they hide the train's ends), the oak's canopy, leaves ──
function pylon(g: Ctx, x: number, y: number, h: number) {
  R(g, x, y, 28, h, 1); R(g, x + 1, y, 26, h, 5);
  for (let k = 0; k < h; k += 8) { R(g, x + 1, y + k, 26, 1, 3); R(g, x + ((k / 8) % 2 ? 9 : 14), y + k, 1, 8, 3); }
  R(g, x + 1, y, 2, h, 6); R(g, x + 25, y, 2, h, 2);
  R(g, x - 2, y - 4, 32, 4, 1); R(g, x - 1, y - 4, 30, 2, 42); R(g, x - 1, y - 4, 30, 1, 43);
  // a signal lamp on top
  R(g, x + 12, y - 12, 4, 8, 1); P(g, x + 13, y - 10, 28);
}
const fore: Layer = {
  parallax: 1, parallaxY: 1,
  paint(g, cx, cy, t) {
    const b = ROOMS.bridge;
    // short granite towers on the bridge's ends (the deck's rails are row 3 of the room)
    for (const tx of [b.x - 0.25, b.x + 9.9]) {
      const x = Math.round(tx * T - cx), y = Math.round((b.y + 0.6) * T - cy);
      if (x > -40 && x < SW + 10) pylon(g, x, y, Math.round(2.4 * T + 4));
    }
    // the oak on St. Paul Street: its canopy hides the boughs and a stone
    const s = ROOMS.stpaul;
    const ox = Math.round((s.x + 4.5) * T - cx), oy = Math.round((s.y + 4) * T - cy);
    if (ox > -120 && ox < SW + 120) oakCanopy(g, ox, oy, t);
    // a few leaves falling, drifting with the wind (the city's ambient particle)
    for (let i = 0; i < 14; i++) {
      const u = (t * (0.05 + (i % 5) * 0.01) + i * 0.137) % 1;
      const x = Math.round(((i * 97 + t * 14 + Math.sin(t * 1.3 + i) * 12) % (SW + 20)) - 10);
      const y = Math.round(u * (SH + 20) - 10);
      const c = [32, 31, 27, 33, 26][i % 5];
      P(g, x, y, c); if (Math.floor(t * 4 + i) % 2) P(g, x + 1, y, c); else P(g, x, y + 1, c);
    }
  },
};
function oakCanopy(g: Ctx, x: number, y: number, t: number) {
  const sway = Math.round(Math.sin(t * 0.8) * 1);
  const blobs: [number, number, number, number][] = [[0, 0, 44, 26], [-34, 18, 26, 16], [36, 14, 26, 16], [-14, -18, 30, 16], [18, -22, 24, 14], [0, 30, 36, 12]];
  for (const [dx, dy, w, h] of blobs) E(g, x + dx + sway, y + dy, w, h, 20);
  for (const [dx, dy, w, h] of blobs) E(g, x + dx + sway - 2, y + dy - 2, w - 4, h - 4, 25);
  const r = rnd(5);
  for (let i = 0; i < 140; i++) {
    const a = r() * Math.PI * 2, d = r();
    const px = Math.round(x + Math.cos(a) * d * 60 + sway), py = Math.round(y + Math.sin(a) * d * 34 - 4);
    R(g, px, py, 2, 1, Math.sin(a) < -0.2 ? 31 : Math.sin(a) < 0.3 ? 26 : 24);
    if (r() < 0.12) P(g, px, py - 1, 32);
  }
  // the stone's glint shows through the leaves now and then
  if (Math.floor(t * 1.5) % 4 === 0) { P(g, x - 8, y - 22, 11); P(g, x - 7, y - 23, 41); }
}

export const SKY_FN = sky;
export const LAYERS: Layer[] = [far, mid, near];
export const FORE: Layer[] = [fore];
void PAL; void hash;
