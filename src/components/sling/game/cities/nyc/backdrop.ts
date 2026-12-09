// NYC backdrops: a cold December night sky, then the harbor (Statue of Liberty, Lower Manhattan, Jersey
// City), the near shores (DUMBO's Clocktower and Jane's Carousel, the Seaport's tall ship, the Municipal
// Building, City Hall, the Woolworth, the Colgate Clock), the rooftops, and a structure layer at the tiles'
// own depth (the towers' Gothic arches, the web of stays, the subway's tiled walls and its light shafts).
// Static parts are painted once into strips; the animated details are painted over them every frame.
import type { Ctx, Layer } from '../../api';
import { T, SW, SH } from '../../api';
import { R, P, L, E, poly, dither, hash } from '../../pix';
import { W as MW, H as MH, OY, map } from './map';
import { setWorldCam } from './tiles';

// extra sky rows above the original layout (OY grew from 2): keep the backdrops where they were drawn for
const DY = (OY - 2) * T;
type Cv = { c: HTMLCanvasElement; g: Ctx };
function canvas(w: number, h: number): Cv {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; return { c, g };
}
function lazy(make: () => Cv) { let v: Cv | null = null; return () => (v ??= make()); }

// a 3x5 pixel font for the station tablets and signs
const FONT: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', E: '111100110100111', H: '101101111101101',
  I: '111010010010111', L: '100100100100111', M: '101111111101101', R: '110101110101101', S: '011100010001110',
  T: '111010010010010', Y: '101101010010010', N: '110101101101101', O: '010101101101010', G: '011100101101011',
  D: '110101101101110', K: '101101110101101', '6': '011100110101010', ' ': '000000000000000', '.': '000000000000010',
};
export function text(g: Ctx, s: string, x: number, y: number, c: number) {
  for (const ch of s) { const f = FONT[ch] ?? FONT[' ']; for (let k = 0; k < 15; k++) if (f[k] === '1') P(g, x + (k % 3), y + ((k / 3) | 0), c); x += 4; }
}

// ── the sky ─────────────────────────────────────────────────────────────────────────────────────
const skyCv = lazy(() => {
  const s = canvas(SW, SH), g = s.g;
  const bands: [number, number][] = [[0, 45], [24, 0], [50, 12], [76, 13], [100, 3], [118, 4], [132, 5], [146, 44]];
  for (let i = 0; i < bands.length; i++) {
    const [y, c] = bands[i]; R(g, 0, y, SW, SH - y, c);
    if (i) for (let j = -2; j < 3; j++) for (let x = 0; x < SW; x++) if ((x * 3 + ((y + j) % 2) * 4) % 8 < j + 3) P(g, x, y + j, c); else P(g, x, y + j, bands[i - 1][1]);
  }
  // stars: few, and only high up (the city washes the rest out)
  let seed = 7121; const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 46; i++) { const x = (rnd() * SW) | 0, y = (rnd() * 62) | 0; P(g, x, y, i % 4 ? 14 : 42); if (i % 15 === 0) { P(g, x - 1, y, 13); P(g, x + 1, y, 13); P(g, x, y - 1, 13); P(g, x, y + 1, 13); P(g, x, y, 41); } }
  // a waning crescent
  E(g, 262, 30, 7, 7, 10); E(g, 259, 28, 7, 7, 0); P(g, 268, 31, 11); P(g, 267, 34, 11); P(g, 268, 28, 11);
  // a long stratus bank, lit from below by the city
  const bank = (x: number, y: number, w: number, c: number, lit: number) => {
    for (let k = 0; k < w; k++) { const h = Math.round(3 + 2 * Math.sin(k / 9) + Math.sin(k / 3.3)); R(g, x + k, y - h, 1, h, c); P(g, x + k, y, lit); }
  };
  bank(-10, 86, 150, 13, 4); bank(170, 70, 120, 12, 13); bank(60, 110, 190, 3, 5); bank(240, 104, 110, 3, 5);
  return s;
});
export function sky(g: Ctx) { g.drawImage(skyCv().c, 0, 0); }

// ── the far layer: the harbor and the skylines (parallax 0.1) ──────────────────────────────────────
const FAR_W = 720, FAR_HZ = 128;
const farCv = lazy(() => {
  const s = canvas(FAR_W, SH), g = s.g;
  // Brooklyn Heights and Red Hook, low, with the terminal's cranes
  for (let x = 0; x < 170; x += 6) { const h = 6 + ((hash(x, 1) * 10) | 0); R(g, x, FAR_HZ - h, 6, h, 13); if (hash(x, 2) < 0.6) P(g, x + 2, FAR_HZ - h + 2, hash(x, 3) < 0.4 ? 33 : 4); }
  for (const cx of [120, 142]) { L(g, cx, FAR_HZ - 4, cx, FAR_HZ - 22, 13); L(g, cx - 8, FAR_HZ - 20, cx + 10, FAR_HZ - 20, 13); L(g, cx, FAR_HZ - 22, cx - 8, FAR_HZ - 20, 13); }
  // Governors Island, a wooded hump with Castle Williams
  for (let x = 180; x < 250; x++) { const h = Math.round(5 * Math.sin(((x - 180) / 70) * Math.PI)) + 1; R(g, x, FAR_HZ - h, 1, h, 19); }
  E(g, 196, FAR_HZ - 3, 5, 2, 13);
  // the Statue of Liberty on her island
  const sx = 300;
  R(g, sx - 10, FAR_HZ - 2, 20, 2, 19); R(g, sx - 5, FAR_HZ - 9, 10, 7, 14); R(g, sx - 3, FAR_HZ - 15, 6, 6, 15); R(g, sx - 5, FAR_HZ - 9, 10, 1, 15);
  R(g, sx - 2, FAR_HZ - 26, 4, 11, 22); R(g, sx - 1, FAR_HZ - 29, 3, 3, 22); P(g, sx - 1, FAR_HZ - 30, 23); P(g, sx + 1, FAR_HZ - 30, 23);
  R(g, sx + 2, FAR_HZ - 34, 1, 8, 22); P(g, sx - 3, FAR_HZ - 22, 21); R(g, sx - 2, FAR_HZ - 22, 1, 6, 21);
  // Lower Manhattan: a dense cluster, One World Trade Center rising out of it
  for (let x = 350; x < 560; x += 5) {
    const d = Math.abs(x - 455), h = Math.max(10, 52 - d * 0.32 + ((hash(x, 5) * 18) | 0) - 6);
    R(g, x, FAR_HZ - h, 5, h, hash(x, 6) < 0.5 ? 13 : 14); R(g, x, FAR_HZ - h, 1, h, 14);
    for (let wy = FAR_HZ - h + 3; wy < FAR_HZ - 2; wy += 3) for (let wx = x + 1; wx < x + 4; wx += 2) if (hash(wx, wy) < 0.18) P(g, wx, wy, hash(wy, wx) < 0.5 ? 4 : 33);
  }
  // 8 Spruce's rippled steel and One WTC
  for (let y = FAR_HZ - 70; y < FAR_HZ; y++) { const w = 6 + Math.round(Math.sin(y / 3) * 1); R(g, 405, y, w, 1, 15); P(g, 405, y, 16); }
  poly(g, 14, [440, FAR_HZ, 470, FAR_HZ, 467, FAR_HZ - 96, 443, FAR_HZ - 96]);
  poly(g, 15, [455, FAR_HZ, 470, FAR_HZ, 467, FAR_HZ - 96, 455, FAR_HZ - 96]);
  L(g, 443, FAR_HZ - 96, 455, FAR_HZ - 40, 16); L(g, 467, FAR_HZ - 96, 455, FAR_HZ - 40, 13);
  R(g, 446, FAR_HZ - 99, 18, 3, 16); R(g, 454, FAR_HZ - 118, 2, 19, 15); P(g, 454, FAR_HZ - 118, 42);
  for (let y = FAR_HZ - 90; y < FAR_HZ - 4; y += 4) for (let x = 445; x < 466; x += 3) if (hash(x, y) < 0.2) P(g, x, y, 33);
  // Jersey City across the Hudson
  for (let x = 575; x < FAR_W; x += 7) { const h = 10 + ((hash(x, 9) * 34) | 0); R(g, x, FAR_HZ - h, 6, h, 13); R(g, x, FAR_HZ - h, 6, 1, 14); for (let wy = FAR_HZ - h + 3; wy < FAR_HZ - 2; wy += 3) if (hash(x, wy) < 0.35) P(g, x + 2 + ((wy >> 1) % 3), wy, 4); }
  // the water of the harbor, with a fog line where it meets the land
  R(g, 0, FAR_HZ, FAR_W, SH - FAR_HZ, 13);
  for (let x = 0; x < FAR_W; x++) { P(g, x, FAR_HZ, 14); if (x % 3 !== 1) P(g, x, FAR_HZ + 1, 12); }
  dither(g, 0, FAR_HZ - 5, FAR_W, 5, 0, 14, 0); for (let x = 0; x < FAR_W; x += 2) P(g, x + ((FAR_HZ - 3) % 2), FAR_HZ - 3, 14);
  for (let i = 0; i < 160; i++) { const x = (hash(i, 31) * FAR_W) | 0, y = FAR_HZ + 3 + ((hash(i, 32) * 40) | 0); R(g, x, y, 2 + ((hash(i, 33) * 6) | 0), 1, i % 5 ? 12 : 14); }
  return s;
});
const far: Layer = {
  parallax: 0.1, parallaxY: 0.05,
  paint(g, cx, cy, t) {
    const y0 = 4 - cy + Math.round(DY * 0.05), x0 = -cx;
    g.drawImage(farCv().c, x0, y0);
    // torch, One WTC's beacon, a ferry crossing the harbor
    const flick = hash(Math.floor(t * 8), 3) < 0.3 ? 11 : 33;
    P(g, x0 + 302, y0 + FAR_HZ - 35, flick); P(g, x0 + 302, y0 + FAR_HZ - 36, 10);
    if ((t % 2) < 0.9) { P(g, x0 + 454, y0 + FAR_HZ - 119, 28); P(g, x0 + 454, y0 + FAR_HZ - 120, 38); }
    const fx = x0 + ((t * 4) % (FAR_W + 40)) - 20;
    R(g, fx, y0 + FAR_HZ + 4, 9, 2, 32); R(g, fx + 1, y0 + FAR_HZ + 3, 6, 1, 33); P(g, fx + 2, y0 + FAR_HZ + 4, 11); P(g, fx + 5, y0 + FAR_HZ + 4, 11);
    R(g, fx - 2, y0 + FAR_HZ + 7, 12, 1, 31);
  },
};

// ── the mid layer: the shores, the landmarks (parallax 0.3) ─────────────────────────────────────────
const MID_W = 1520, MID_HZ = 140;
function windows(g: Ctx, x: number, y: number, w: number, h: number, p: number, lit = 33) {
  for (let wy = y + 3; wy < y + h - 2; wy += 4) for (let wx = x + 2; wx < x + w - 2; wx += 3) if (hash(wx, wy) < p) P(g, wx, wy, hash(wy, wx) < 0.25 ? 10 : lit);
}
const midCv = lazy(() => {
  const s = canvas(MID_W, SH), g = s.g;
  // the river, all the way across, under everything
  R(g, 0, MID_HZ, MID_W, SH - MID_HZ, 12);
  for (let i = 0; i < 420; i++) { const x = (hash(i, 41) * MID_W) | 0, y = MID_HZ + 2 + ((hash(i, 42) * 38) | 0); R(g, x, y, 2 + ((hash(i, 43) * 7) | 0), 1, i % 4 ? 13 : 0); }
  // DUMBO: warehouses, the Clocktower, Jane's Carousel in its glass box by the water
  const block = (x: number, w: number, h: number, c: number, p: number) => { R(g, x, MID_HZ - h, w, h, c); R(g, x, MID_HZ - h, w, 1, c + 1); windows(g, x, MID_HZ - h, w, h, p); };
  block(0, 34, 46, 2, 0.22); block(36, 28, 38, 3, 0.2); block(66, 40, 52, 2, 0.24);
  block(108, 30, 84, 3, 0.18);                                        // the Clocktower Building
  R(g, 112, MID_HZ - 98, 22, 14, 3); poly(g, 3, [112, MID_HZ - 98, 123, MID_HZ - 108, 134, MID_HZ - 98]);
  E(g, 123, MID_HZ - 91, 5, 5, 10); E(g, 123, MID_HZ - 91, 4, 4, 11); L(g, 123, MID_HZ - 91, 123, MID_HZ - 95, 1); L(g, 123, MID_HZ - 91, 126, MID_HZ - 90, 1);
  block(140, 46, 40, 2, 0.2); block(188, 36, 30, 3, 0.25);
  R(g, 228, MID_HZ - 14, 40, 14, 18); R(g, 228, MID_HZ - 15, 40, 1, 41); for (let x = 230; x < 268; x += 4) R(g, x, MID_HZ - 14, 1, 14, 17);   // the carousel's glass box
  E(g, 248, MID_HZ - 7, 12, 4, 33); for (let x = 238; x < 260; x += 3) R(g, x, MID_HZ - 9, 1, 5, x % 2 ? 41 : 28);
  // the river: the Seaport's tall ship and Pier 17 on the far (Manhattan) shore
  R(g, 560, MID_HZ - 6, 70, 6, 3); R(g, 560, MID_HZ - 6, 70, 1, 42); windows(g, 560, MID_HZ - 6, 70, 6, 0.6);
  poly(g, 1, [600, MID_HZ - 2, 650, MID_HZ - 2, 655, MID_HZ - 8, 596, MID_HZ - 8]);
  for (const mx of [610, 625, 640]) { R(g, mx, MID_HZ - 48, 1, 40, 1); for (let k = 0; k < 3; k++) R(g, mx - 5 + k, MID_HZ - 40 + k * 10, 11 - k * 2, 1, 2); }
  L(g, 596, MID_HZ - 8, 610, MID_HZ - 48, 2); L(g, 640, MID_HZ - 48, 656, MID_HZ - 8, 2);
  // Manhattan's shore: the FDR on its viaduct, the Municipal Building with Civic Fame on top
  R(g, 650, MID_HZ - 10, 870, 10, 2); R(g, 650, MID_HZ - 10, 870, 1, 3);
  for (let x = 652; x < 1500; x += 9) R(g, x, MID_HZ - 9, 2, 9, 1);
  block(660, 30, 40, 3, 0.25);
  const mb = 700;
  R(g, mb, MID_HZ - 92, 56, 92, 42); R(g, mb, MID_HZ - 92, 2, 92, 43); R(g, mb + 50, MID_HZ - 92, 6, 92, 6); windows(g, mb, MID_HZ - 92, 56, 80, 0.32, 10);
  for (let x = mb + 4; x < mb + 54; x += 5) R(g, x, MID_HZ - 22, 2, 22, 43);
  R(g, mb + 14, MID_HZ - 112, 28, 20, 42); R(g, mb + 14, MID_HZ - 112, 1, 20, 43); for (let x = mb + 16; x < mb + 41; x += 4) R(g, x, MID_HZ - 109, 1, 14, 6);
  R(g, mb + 20, MID_HZ - 124, 16, 12, 43); R(g, mb + 24, MID_HZ - 132, 8, 8, 42); R(g, mb + 27, MID_HZ - 137, 2, 5, 33); P(g, mb + 27, MID_HZ - 139, 10); P(g, mb + 28, MID_HZ - 140, 33);
  // City Hall: white marble, a cupola with a clock, floodlit
  const ch = 840;
  R(g, ch, MID_HZ - 30, 90, 30, 43); R(g, ch, MID_HZ - 30, 90, 2, 41); R(g, ch, MID_HZ - 28, 90, 1, 42);
  for (let x = ch + 4; x < ch + 88; x += 6) { R(g, x, MID_HZ - 24, 3, 6, 15); R(g, x, MID_HZ - 13, 3, 6, hash(x, 1) < 0.4 ? 33 : 15); }
  R(g, ch + 34, MID_HZ - 40, 22, 10, 43); R(g, ch + 34, MID_HZ - 40, 22, 1, 41); poly(g, 42, [ch + 32, MID_HZ - 40, ch + 45, MID_HZ - 47, ch + 58, MID_HZ - 40]);
  R(g, ch + 40, MID_HZ - 58, 10, 11, 43); E(g, ch + 45, MID_HZ - 53, 2, 2, 10); E(g, ch + 45, MID_HZ - 61, 5, 4, 42); R(g, ch + 44, MID_HZ - 69, 2, 4, 33);
  // the Woolworth Building: the cathedral of commerce, its copper crown
  const wb = 1000;
  R(g, wb, MID_HZ - 70, 50, 70, 42); windows(g, wb, MID_HZ - 70, 50, 70, 0.3, 10);
  R(g, wb + 12, MID_HZ - 118, 26, 48, 43); for (let x = wb + 13; x < wb + 38; x += 4) R(g, x, MID_HZ - 118, 1, 48, 42);
  R(g, wb + 15, MID_HZ - 130, 20, 12, 43); for (let x = wb + 14; x < wb + 38; x += 6) { R(g, x, MID_HZ - 122, 2, 6, 10); P(g, x, MID_HZ - 123, 33); }
  poly(g, 22, [wb + 15, MID_HZ - 130, wb + 25, MID_HZ - 150, wb + 35, MID_HZ - 130]); poly(g, 23, [wb + 15, MID_HZ - 130, wb + 25, MID_HZ - 150, wb + 25, MID_HZ - 130]);
  R(g, wb + 24, MID_HZ - 156, 2, 6, 33);
  // Tribeca: cast-iron lofts with water towers on the roofs
  for (let x = 1060; x < 1270; x += 34) {
    const h = 30 + ((hash(x, 7) * 30) | 0); block(x, 32, h, hash(x, 8) < 0.5 ? 2 : 3, 0.26);
    if (hash(x, 10) < 0.7) { const tx = x + 8 + ((hash(x, 11) * 12) | 0), ty = MID_HZ - h; R(g, tx, ty - 12, 8, 7, 30); poly(g, 30, [tx - 1, ty - 12, tx + 4, ty - 17, tx + 9, ty - 12]); for (let k = 0; k < 2; k++) R(g, tx + 1 + k * 5, ty - 5, 1, 5, 1); R(g, tx, ty - 9, 8, 1, 1); }
  }
  // the Hudson and Jersey City, the Colgate Clock on the far shore
  for (let x = 1300; x < MID_W; x += 9) { const h = 8 + ((hash(x, 12) * 22) | 0); R(g, x, MID_HZ - h, 8, h, 13); windows(g, x, MID_HZ - h, 8, h, 0.3, 4); }
  E(g, 1400, MID_HZ - 26, 13, 13, 1); E(g, 1400, MID_HZ - 26, 12, 12, 38); E(g, 1400, MID_HZ - 26, 11, 11, 2);
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; P(g, 1400 + Math.round(Math.cos(a) * 9), MID_HZ - 26 + Math.round(Math.sin(a) * 9), 28); }
  text(g, 'COLGATE', 1386, MID_HZ - 10, 28);
  R(g, 1398, MID_HZ - 13, 2, 3, 1);
  return s;
});
const mid: Layer = {
  parallax: 0.3, parallaxY: 0.15,
  paint(g, cx, cy, t) {
    const x0 = -cx, y0 = 14 - cy + Math.round(DY * 0.15);
    g.drawImage(midCv().c, x0, y0);
    // the Clocktower's hands, the carousel turning, the Colgate Clock's hands, window lights going on and off
    const a = t * 0.2; L(g, x0 + 123, y0 + MID_HZ - 91, x0 + 123 + Math.round(Math.cos(a) * 3), y0 + MID_HZ - 91 + Math.round(Math.sin(a) * 3), 1);
    for (let k = 0; k < 7; k++) P(g, x0 + 238 + ((k * 3 + Math.floor(t * 6)) % 21), y0 + MID_HZ - 9, k % 2 ? 41 : 28);
    L(g, x0 + 1400, y0 + MID_HZ - 26, x0 + 1400 + Math.round(Math.cos(t * 0.05) * 7), y0 + MID_HZ - 26 + Math.round(Math.sin(t * 0.05) * 7), 41);
    for (let k = 0; k < 6; k++) { const i = Math.floor(t / 3) * 6 + k, wx = (hash(i, 77) * MID_W) | 0, wy = MID_HZ - 6 - ((hash(i, 78) * 40) | 0); P(g, x0 + wx, y0 + wy, k % 2 ? 2 : 10); }
  },
};

// ── the near layer: rooftops and the water tower skyline, fog on the rivers (parallax 0.6) ────────────
const NEAR_W = 2720, NEAR_HZ = 152;
const nearCv = lazy(() => {
  const s = canvas(NEAR_W, SH), g = s.g;
  const roofs = (x0: number, x1: number, lo: number, hi: number, seed: number) => {
    for (let x = x0; x < x1;) {
      const w = 24 + ((hash(x, seed) * 30) | 0), h = lo + ((hash(x, seed + 1) * (hi - lo)) | 0);
      R(g, x, NEAR_HZ - h, w, h + 40, 45); R(g, x, NEAR_HZ - h, w, 1, 12);
      for (let wy = NEAR_HZ - h + 4; wy < NEAR_HZ + 30; wy += 5) for (let wx = x + 3; wx < x + w - 3; wx += 4) if (hash(wx, wy) < 0.16) { R(g, wx, wy, 2, 2, hash(wy, wx) < 0.3 ? 10 : 32); }
      if (hash(x, seed + 2) < 0.55) {   // a water tower
        const tx = x + 4 + ((hash(x, seed + 3) * (w - 14)) | 0), ty = NEAR_HZ - h;
        R(g, tx, ty - 16, 10, 9, 1); poly(g, 1, [tx - 1, ty - 16, tx + 5, ty - 22, tx + 11, ty - 16]); for (const lx of [1, 4, 8]) R(g, tx + lx, ty - 7, 1, 7, 1); R(g, tx, ty - 12, 10, 1, 12);
      }
      if (hash(x, seed + 4) < 0.3) { R(g, x + w - 6, NEAR_HZ - h - 6, 3, 6, 45); }   // chimney
      x += w + ((hash(x, seed + 5) * 4) | 0);
    }
  };
  roofs(0, 560, 22, 46, 3);                                           // DUMBO
  // over the East River: open water, a ferry tied up at Pier 11, fog low on the river
  R(g, 560, NEAR_HZ + 4, 700, SH, 12);
  for (let i = 0; i < 300; i++) { const x = 560 + ((hash(i, 51) * 700) | 0), y = NEAR_HZ + 6 + ((hash(i, 52) * 20) | 0); R(g, x, y, 2 + ((hash(i, 53) * 5) | 0), 1, i % 3 ? 13 : 0); }
  roofs(1250, 2020, 30, 64, 9);                                       // Lower Manhattan, Tribeca
  R(g, 2020, NEAR_HZ + 4, NEAR_W - 2020, SH, 12);
  for (let i = 0; i < 300; i++) { const x = 2020 + ((hash(i, 61) * 700) | 0), y = NEAR_HZ + 6 + ((hash(i, 62) * 20) | 0); R(g, x, y, 2 + ((hash(i, 63) * 5) | 0), 1, i % 3 ? 13 : 0); }
  R(g, 2030, NEAR_HZ - 6, 90, 10, 45); R(g, 2030, NEAR_HZ - 6, 90, 1, 13); for (let x = 2034; x < 2118; x += 8) P(g, x, NEAR_HZ - 3, 33);   // Pier 25's shed
  return s;
});
const near: Layer = {
  parallax: 0.6, parallaxY: 0.3,
  paint(g, cx, cy, t) {
    const x0 = -cx, y0 = 20 - cy + Math.round(DY * 0.3);
    g.drawImage(nearCv().c, x0, y0);
    // a tug pushing a barge up the East River, smoke from DUMBO chimneys, fog drifting on the water
    const tx = x0 + 700 + ((t * 9) % 520);
    R(g, tx, y0 + NEAR_HZ + 2, 40, 4, 2); R(g, tx, y0 + NEAR_HZ + 1, 40, 1, 13);
    R(g, tx + 42, y0 + NEAR_HZ - 1, 12, 7, 26); R(g, tx + 44, y0 + NEAR_HZ - 5, 6, 4, 41); P(g, tx + 45, y0 + NEAR_HZ - 4, 10); R(g, tx + 50, y0 + NEAR_HZ - 9, 2, 4, 1);
    for (let k = 0; k < 5; k++) { const ph = (t * 0.7 + k / 5) % 1; E(g, tx + 51 + Math.round(ph * 8), y0 + NEAR_HZ - 10 - Math.round(ph * 14), 1 + Math.round(ph * 2), 1 + Math.round(ph), ph < 0.5 ? 43 : 42); }
    for (let band = 0; band < 2; band++) {
      const fy = y0 + NEAR_HZ + 4 - band * 5, off = Math.floor(t * (6 + band * 3));
      for (let x = 0; x < SW; x += 2) if (((x + off) >> 4) % 3 !== 2) P(g, x + ((fy + band) & 1), fy, band ? 13 : 14);
    }
  },
};

// ── the structure layer, at the tiles' depth (parallax 1) ─────────────────────────────────────────
const SH_W = MW * T, SH_H = MH * T;
const CAB: number[] = [];   // the cable's top y (px) per column, from the map
for (let x = 0; x < MW; x++) {
  let top = -1;
  for (let y = 0; y < MH; y++) { const c = map[y][x], dy = y - OY; if (c === '-') top = dy * T; if (c === '/' || c === '\\') top = dy * T + 8; }
  CAB.push(top);
}
function towerFace(g: Ctx, x0: number) {
  const X = x0 * T, Y = 5 * T, w = 6 * T, h = 4 * T;
  R(g, X, Y, w, h, 5);
  for (let r = 0; r < h; r += 8) { R(g, X, Y + r, w, 1, 4); for (let k = ((r / 8) % 2) * 8; k < w; k += 16) R(g, X + k, Y + r, 1, 8, 4); }
  R(g, X, Y, 3, h, 6); R(g, X + w - 3, Y, 3, h, 44);
  // the pointed arch through the tower, the walkway running into the dark, a lantern
  const ax = X + 14, aw = w - 28;
  for (let y = 0; y < h; y++) {
    const u = Math.min(1, (y + 4) / 26), half = Math.round((aw / 2) * Math.sqrt(1 - (1 - u) * (1 - u)));
    if (y + 4 >= 0) { R(g, ax + aw / 2 - half - 2, Y + y, 2, 1, 42); R(g, ax + aw / 2 - half, Y + y, half * 2, 1, 45); R(g, ax + aw / 2 + half, Y + y, 2, 1, 4); }
  }
  dither(g, ax + 6, Y + h - 10, aw - 12, 10, 45, 1, 0.5);
  R(g, X + w / 2 - 1, Y + 6, 2, 6, 1);
}
const structCv = lazy(() => {
  const s = canvas(SH_W, SH_H), g = s.g;
  g.translate(0, OY * T);   // below, y is in design rows (the map's rows minus OY)
  // the far side's cable, a little up and back, and its suspenders; then this side's suspenders
  for (let x = 44; x < 128; x++) {
    const top = CAB[x]; if (top < 0) continue;
    for (let k = 0; k < 16; k++) {
      const px = x * T + k, ty = top + (map[top / T | 0]?.[x] === '/' ? 15 - k - 8 : map[top / T | 0]?.[x] === '\\' ? k - 8 : 0);
      R(g, px, ty - 4, 1, 3, 13); P(g, px, ty - 4, 14);
      if (k % 6 === 3) R(g, px, ty - 1, 1, 9 * T - ty, 13);
      if (k % 6 === 0) { R(g, px, ty + 5, 1, 9 * T - ty - 5, 2); }
    }
  }
  // where the main cable runs into the Brooklyn anchorage (behind: the gap is open to drop through)
  for (let px = 44 * T; px < 46 * T; px++) { P(g, px, 6 * T - 1, 1); P(g, px, 6 * T, 15); P(g, px, 6 * T + 1, 14); R(g, px, 6 * T + 2, 1, 2, 13); P(g, px, 6 * T + 4, 1); if (px % 8 === 0) R(g, px, 6 * T, 1, 4, 16); }
  // the web of diagonal stays from each tower top down to the deck
  for (const [tx, dir] of [[52, -1], [58, 1], [114, -1], [120, 1]] as [number, number][]) {
    for (let d = 2; d <= 24; d += 3) L(g, tx * T + (dir < 0 ? 0 : -1), 3 * T + 2, tx * T + dir * d * T, 9 * T - 1, d % 2 ? 12 : 13);
  }
  towerFace(g, 52); towerFace(g, 114);
  // the promenade's railing and its lamps
  for (let x = 26 * T; x < 128 * T; x++) {
    if (map[9 + OY][x / T | 0] !== 'P') continue;
    P(g, x, 9 * T - 9, 14); if (x % 8 === 0) R(g, x, 9 * T - 8, 1, 8, 2);
    if (x % 4 === 2) P(g, x, 9 * T - 4, 12);
  }
  for (const lx of [30, 47, 63, 84, 100, 124]) { const X = lx * T + 8; R(g, X, 9 * T - 26, 1, 26, 1); R(g, X - 2, 9 * T - 29, 5, 3, 2); R(g, X - 1, 9 * T - 28, 3, 2, 10); }
  // City Hall Park's iron fence
  for (let x = 140 * T; x < 149 * T; x++) { P(g, x, 9 * T - 7, 1); if (x % 3 === 0) { R(g, x, 9 * T - 8, 1, 8, 1); P(g, x, 9 * T - 9, 13); } }
  // the subway: tiled walls, a mosaic frieze, station tablets, steel columns, the mosaic niche
  const SX0 = 149 * T, SX1 = 188 * T, SY0 = 10 * T, SY1 = 15 * T;
  R(g, SX0, SY0, SX1 - SX0, SY1 - SY0, 16);
  for (let y = SY0; y < SY1; y += 3) R(g, SX0, y, SX1 - SX0, 1, 15);
  for (let x = SX0; x < SX1; x += 6) R(g, x, SY0, 1, SY1 - SY0, 15);
  R(g, SX0, SY0 + 4, SX1 - SX0, 5, 26); for (let x = SX0; x < SX1; x += 4) { P(g, x, SY0 + 5, 33); P(g, x + 2, SY0 + 7, 21); P(g, x + 1, SY0 + 6, 27); }
  R(g, SX0, SY0 + 4, SX1 - SX0, 1, 24); R(g, SX0, SY0 + 9, SX1 - SX0, 1, 24);
  R(g, SX0, 13 * T - 10, SX1 - SX0, 10, 25); R(g, SX0, 13 * T - 10, SX1 - SX0, 1, 26); for (let x = SX0; x < SX1; x += 8) R(g, x, 13 * T - 9, 1, 9, 24);
  // the pit: darker, sooty, with conduits
  R(g, 161 * T, 13 * T, 20 * T, 2 * T, 13); for (let y = 13 * T + 4; y < 15 * T; y += 6) R(g, 161 * T, y, 20 * T, 1, 12); R(g, 161 * T, 13 * T + 2, 20 * T, 1, 2);
  for (const [tx, name] of [[155, 'BROOKLYN BRIDGE'], [181, 'CHAMBERS ST']] as [number, string][]) {
    const w = name.length * 4 + 5, X = tx * T, Y = SY0 + 14;
    R(g, X - 1, Y - 1, w + 2, 9, 32); R(g, X, Y, w, 7, 30); R(g, X + 1, Y + 1, w - 2, 5, 41); text(g, name, X + 3, Y + 1, 1);
  }
  for (const cx of [156, 166, 176, 183]) { const X = cx * T + 7; R(g, X, SY0, 3, 3 * T, 13); R(g, X, SY0, 1, 3 * T, 15); R(g, X - 1, SY0, 5, 2, 14); for (let y = SY0 + 6; y < 13 * T; y += 8) P(g, X + 1, y, 16); }
  const nx = 169 * T, ny = 10 * T;
  R(g, nx - 3, ny - 2, 22, 19, 22); R(g, nx - 1, ny, 18, 17, 45); poly(g, 22, [nx - 3, ny - 2, nx + 8, ny - 9, nx + 19, ny - 2]); poly(g, 45, [nx - 1, ny, nx + 8, ny - 6, nx + 17, ny]);
  for (let k = 0; k < 18; k += 2) P(g, nx - 1 + k, ny + 16, 21);
  // the DUMBO warehouse's ground floor behind its fake wall: crates and a lit window
  R(g, 11 * T, 11 * T, 4 * T, 2 * T, 24); for (let x = 11 * T; x < 15 * T; x += 8) R(g, x, 11 * T, 1, 2 * T, 25);
  R(g, 11 * T + 4, 12 * T + 2, 12, 14, 31); R(g, 11 * T + 4, 12 * T + 2, 12, 1, 32); L(g, 11 * T + 4, 12 * T + 2, 11 * T + 15, 12 * T + 15, 30);
  R(g, 13 * T + 2, 11 * T + 3, 8, 6, 33); R(g, 13 * T + 5, 11 * T + 3, 1, 6, 32); R(g, 13 * T + 2, 11 * T + 6, 8, 1, 32);
  // the pier's dark underside
  R(g, 200 * T, 12 * T, 19 * T, 2 * T, 45); for (let x = 200 * T; x < 219 * T; x += 2) P(g, x, 12 * T, 1);
  return s;
});

const structure: Layer = {
  parallax: 1, parallaxY: 1,
  paint(g, cx, cy, t) {
    setWorldCam(cx);
    const sx = Math.max(0, cx), sw = Math.min(SW, SH_W - sx);
    if (sw > 0) g.drawImage(structCv().c, sx, Math.max(0, cy), sw, SH, sx - cx, Math.max(0, cy) - cy, sw, SH);
    // light shafts from the gratings and the stairwells into the tunnel, breathing a little
    for (const [a, b] of [[149, 152], [161, 164], [171, 177], [184, 186]]) {
      const X = a * T - cx, Y = (10 + OY) * T - cy, w = (b - a + 1) * T;
      if (X > SW || X + w + 40 < 0) continue;
      const pulse = 0.18 + 0.05 * Math.sin(t * 1.3 + a);
      for (let y = 0; y < 76; y++) for (let x = 0; x < w; x += 1) {
        const px = X + x + Math.round(y * 0.45), py = Y + y;
        if (((px + py * 3) & 7) === 0 && hash(x + a, y) < pulse * (1 - y / 90)) P(g, px, py, 18);
      }
    }
    // lanterns in the tower arches
    for (const tx of [52, 114]) { const X = tx * T + 48 - cx, Y = (5 + OY) * T + 12 - cy; if (X < -20 || X > SW + 20) continue; R(g, X - 2, Y, 4, 4, 33); P(g, X - 1, Y + 1, 11); if (hash(Math.floor(t * 5), tx) < 0.8) { P(g, X - 3, Y + 2, 32); P(g, X + 2, Y + 2, 32); P(g, X - 1, Y + 5, 32); } }
    // the station tablets' fluorescent flicker
    if (hash(Math.floor(t * 12), 5) < 0.06) R(g, 176 * T - cx, (10 + OY) * T - cy, 2 * T, 2, 41);
  },
};

// ── in front: a light December snow ──────────────────────────────────────────────────────────────
const snow: Layer = {
  parallax: 1, parallaxY: 1,
  paint(g, cx, cy, t) {
    for (let i = 0; i < 46; i++) {
      const depth = i % 3 === 0 ? 1 : 0.6, sp = 10 + hash(i, 1) * 10;
      const x = ((hash(i, 2) * 400 + Math.sin(t * 0.8 + i) * 6 - cx * depth + t * 6) % 400 + 400) % 400 - 40;
      const y = ((hash(i, 3) * 220 + t * sp * depth - cy * depth) % 220 + 220) % 220 - 20;
      if (depth === 1) { R(g, x, y, 2, 2, 41); P(g, x + 1, y + 1, 18); } else P(g, x, y, hash(i, 4) < 0.5 ? 18 : 42);
    }
  },
};

export const layers: Layer[] = [far, mid, near, structure];
export const fore: Layer[] = [snow];

// ── the B-side's backdrop: the old City Hall station's vaults and skylights ────────────────────────
const vaultCv = lazy(() => {
  const s = canvas(SW, SH), g = s.g;
  R(g, 0, 0, SW, SH, 24);
  for (let y = 0; y < SH; y += 2) for (let x = (y >> 1) % 2 ? 2 : 0; x < SW; x += 4) { R(g, x, y, 3, 1, 30); }
  // three Guastavino arches with lit ribs, receding
  for (const [cx, rw] of [[60, 70], [160, 70], [260, 70]]) {
    for (let a = 0; a <= 64; a++) {
      const th = Math.PI * (a / 64), x = cx - Math.cos(th) * rw, y = 120 - Math.sin(th) * 96;
      R(g, Math.round(x), Math.round(y), 3, 3, 32); P(g, Math.round(x), Math.round(y), 33);
      R(g, Math.round(x), Math.round(y) + 3, 3, 2, 1);
    }
    E(g, cx, 26, 16, 6, 36); E(g, cx, 26, 14, 5, 37); for (let k = -14; k <= 14; k += 4) R(g, cx + k, 21, 1, 11, 34);
    R(g, cx - 14, 26, 29, 1, 34);
  }
  // shafts of light from the skylights
  for (const cx of [60, 160, 260]) for (let y = 32; y < 160; y++) for (let x = -10; x <= 10; x++) {
    const px = cx + x + Math.round((y - 32) * 0.25); if (((px + y * 3) & 5) === 0 && hash(px, y) < 0.35 * (1 - (y - 32) / 140)) P(g, px, y, 37);
  }
  R(g, 0, 150, SW, 30, 1);
  return s;
});
export function vaultSky(g: Ctx, t: number) {
  g.drawImage(vaultCv().c, 0, 0);
  for (let i = 0; i < 8; i++) { const x = (hash(i, 9) * SW) | 0, y = 40 + (((hash(i, 10) * 100) + t * 4) % 100); P(g, x + Math.round(Math.sin(t + i) * 2), y, 11); }
}
