// San Francisco in the afternoon: a pale blue sky with the marine layer pouring over the hills, the bay
// with Alcatraz and its lighthouse, the Marin Headlands, the Golden Gate far off, the Transamerica
// Pyramid and Coit Tower on the skyline, and nearer, rows of bay-windowed houses stepping up the hills.
// In front of it all the fog itself: banks that roll in over the street, hide it, and burn off again.
import type { Ctx, Layer } from '../../api';
import { PAL, R, P, E, poly, dither, hash } from '../../pix';

export function sky(g: Ctx, t: number) {
  const bands: [number, number][] = [[14, 0], [15, 30], [16, 58], [17, 84], [18, 106], [43, 124]];
  for (let i = 0; i < bands.length; i++) {
    const y0 = bands[i][1], y1 = i + 1 < bands.length ? bands[i + 1][1] : 180;
    R(g, 0, y0, 320, y1 - y0, bands[i][0]);
    if (i + 1 < bands.length) dither(g, 0, y1 - 2, 320, 2, bands[i][0], bands[i + 1][0], 0.5);
  }
  // high clouds drifting in from the Pacific (left)
  for (let k = 0; k < 6; k++) { const cx = ((k * 83 + t * 4) % 420) - 50, cy = 16 + (k * 19) % 40; E(g, Math.round(cx), cy, 22, 3, 41); E(g, Math.round(cx) + 8, cy - 2, 12, 2, 41); }
}

const bay: Layer = {
  parallax: 0.08, parallaxY: 0.05,
  paint(g, cx, _cy, t) {
    const base = 132;
    // the bay
    R(g, 0, base, 320, 60, 22); for (let k = 0; k < 30; k++) { const x = (k * 47 + Math.floor(t * 6)) % 320; P(g, x, base + 3 + (k * 7) % 40, 23); }
    // Marin Headlands, green-grey
    poly(g, 19, [0 - cx * 0.5 % 1, base, 30, base - 26, 80, base - 40, 140, base - 22, 200, base - 34, 260, base - 18, 320, base - 28, 320, base]);
    // Golden Gate far off (to the right), two towers and a cable
    const gx = 260 - cx; if (gx > -120 && gx < 420) {
      for (const ox of [0, 70]) { R(g, gx + ox, base - 44, 3, 44, 30); R(g, gx + ox + 5, base - 44, 3, 44, 30); R(g, gx + ox, base - 38, 8, 1, 30); R(g, gx + ox, base - 26, 8, 1, 30); }
      for (let k = -40; k < 110; k++) { const u = (k - 35) / 35; P(g, gx + k, base - 6 - Math.round(36 * Math.max(0, 1 - u * u * 0.9) ) + (k < 0 || k > 70 ? 0 : 0), 30); }
      R(g, gx - 40, base - 8, 150, 1, 31);
    }
    // Alcatraz: the rock, the cellhouse and the lighthouse
    const ax = 120 - cx; if (ax > -60 && ax < 380) {
      poly(g, 16, [ax - 26, base + 6, ax - 16, base - 4, ax + 20, base - 8, ax + 30, base + 6]);
      R(g, ax - 10, base - 14, 28, 8, 42); for (let a = -8; a < 16; a += 3) P(g, ax + a, base - 11, 15);
      R(g, ax + 14, base - 26, 3, 14, 43); if (Math.floor(t * 1.5) % 3 === 0) R(g, ax + 13, base - 28, 5, 2, 11);
    }
    // Transamerica Pyramid and Coit Tower
    const tx = 520 - cx; if (tx > -40 && tx < 360) { poly(g, 42, [tx - 9, base, tx, base - 78, tx + 9, base]); R(g, tx - 1, base - 86, 2, 8, 42); }
    const ct = 380 - cx; if (ct > -40 && ct < 360) { poly(g, 20, [ct - 30, base, ct, base - 20, ct + 30, base]); R(g, ct - 4, base - 46, 8, 28, 43); R(g, ct - 5, base - 48, 10, 3, 42); }
  },
};

const hills: Layer = {
  parallax: 0.3, parallaxY: 0.2,
  paint(g, cx) {
    const base = 150;
    for (let k = 0; k < 90; k++) {
      const wx = k * 22, x = wx - cx; if (x < -30 || x > 340) continue;
      const hill = Math.round(Math.sin(k * 0.35) * 18 + Math.sin(k * 0.11) * 12);
      const h = 14 + Math.floor(hash(k, 3) * 12), top = base - 4 - Math.round(hill * 0.6) - h;
      const body = [15, 16, 43, 17][Math.floor(hash(k, 5) * 4)];
      R(g, x, top, 20, 200, body); R(g, x, top, 20, 2, 42); R(g, x + 19, top, 1, 200, 15);
      for (let j = top + 6; j < base + 10; j += 11) { R(g, x + 3, j, 6, 6, 14); R(g, x + 11, j, 6, 6, 14); R(g, x + 3, j, 6, 1, 18); R(g, x + 11, j, 6, 1, 18); }
    }
  },
};
// ── The fog (Karl). Banks are painted once into small offscreen plates as ordered-dither pixels (4x4 Bayer)
// in two whites over a billowing top edge, with wisps torn off the top and trailing behind; each frame just
// slides the plates. Behind the tiles a thick marine layer pours over the hills; in front, only thin
// drifting banks (at most about a quarter of their pixels set, and half transparent), kept high, so a
// landing is never hidden.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const FOG_RGB: Record<number, [number, number, number]> = { 41: [248, 248, 242], 43: [189, 176, 174], 18: [198, 203, 181] };
type Plate = HTMLCanvasElement | null;
const plates = new Map<string, Plate>();
/** One fog bank `w` x `h` px: density from a lumpy top edge down into a fading base, wisps above it. */
function fogPlate(key: string, w: number, h: number, seed: number, dens: number, core: number, edge: number): Plate {
  if (plates.has(key)) return plates.get(key)!;
  if (typeof document === 'undefined') { plates.set(key, null); return null; }
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); if (!g) { plates.set(key, null); return null; }
  const im = g.createImageData(w, h), D = im.data;
  const top = (x: number) => h * 0.42 - (Math.sin(x * 0.021 + seed) * 0.5 + Math.sin(x * 0.053 + seed * 2.3) * 0.3 + Math.sin(x * 0.11 + seed * 5.1) * 0.2) * h * 0.3;
  for (let x = 0; x < w; x++) {
    // the bank fades in and out at its ends so the plates tile without a seam
    const end = Math.min(1, x / (w * 0.18), (w - 1 - x) / (w * 0.18));
    const t0 = top(x);
    for (let y = 0; y < h; y++) {
      let d = 0;
      if (y >= t0) { const u = (y - t0) / (h - t0); d = Math.min(1, (y - t0) / 6) * (1 - u * u) * dens; }
      // wisps: thin streaks torn off the top, trailing to the left (the wind is off the Pacific)
      const wy = t0 - 3 - ((Math.floor(x / 37) * 5 + seed * 7) % 9);
      if (Math.abs(y - wy) < 1 && ((x + seed * 13) % 37) < 22) d = Math.max(d, dens * 0.55 * (((x + seed * 13) % 37) / 22));
      d *= end;
      const th = BAYER[(y & 3) * 4 + (x & 3)];
      if (d > th) {
        const col = FOG_RGB[d > th + 0.35 ? core : edge], k = (y * w + x) * 4;
        D[k] = col[0]; D[k + 1] = col[1]; D[k + 2] = col[2]; D[k + 3] = 255;
      }
    }
  }
  g.putImageData(im, 0, 0); plates.set(key, c); return c;
}
function slide(g: Ctx, pl: Plate, x: number, y: number, alpha = 1) {
  if (!pl) return;
  const w = pl.width; let x0 = ((Math.round(x) % w) + w) % w - w;
  if (alpha < 1) { g.save(); g.globalAlpha = alpha; }
  for (; x0 < 320; x0 += w) g.drawImage(pl, x0, Math.round(y));
  if (alpha < 1) g.restore();
}

// the marine layer behind the play band, pouring over the hills from Nob Hill on
const marine: Layer = {
  parallax: 0.3, parallaxY: 0.2,
  paint(g, cx, _cy, t) {
    const at = cx / 0.3, k = Math.max(0, Math.min(1, (at - 600) / 500));
    if (k <= 0) return;
    const u = 0.5 + 0.5 * Math.sin(t * 0.35);
    slide(g, fogPlate('m1', 420, 64, 1, 0.95, 41, 43), -cx * 0.4 - t * 6, 92 - u * 10, k);
    slide(g, fogPlate('m2', 380, 48, 2, 0.8, 41, 18), -cx * 0.7 - t * 9, 118 - u * 6, k);
  },
};
export const layers: Layer[] = [bay, hills, marine];


// The fog in front: thin banks rolling through from Nob Hill to Crissy Field, thicker on a slow breath,
// drifting faster than the street (they are nearer); never dense enough to hide a ledge.
const fog: Layer = {
  parallax: 1, parallaxY: 1,
  paint(g, cx, cy, t) {
    const room = Math.floor((cx + 160) / 320);
    if (room < 3 || room > 7) return;   // in from Nob Hill to Crissy Field
    const u = 0.5 + 0.5 * Math.sin(t * 0.7);   // ~9 s breath: rolls in, thins out
    const a = 0.25 + 0.3 * u;
    slide(g, fogPlate('f1', 360, 40, 3, 0.32, 41, 43), -cx * 1.25 - t * 14, 6 - cy * 0.05, a);
    slide(g, fogPlate('f2', 300, 30, 4, 0.26, 41, 43), -cx * 1.4 - t * 22, 48 + Math.sin(t * 0.3) * 6, a * 0.8);
    slide(g, fogPlate('f3', 260, 22, 5, 0.22, 43, 43), -cx * 1.5 - t * 30, 160, a * 0.6);
  },
};
export const fore: Layer[] = [fog];
