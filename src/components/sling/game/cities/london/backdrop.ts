// London's backdrop: a blue-hour sky after rain (indigo to a sodium-orange horizon glow, torn cloud, a few
// stars), the far skyline in its true order west to east (the Palace of Westminster and the Elizabeth Tower,
// the London Eye across the river, the City's towers, the Shard south of the river, Tower Bridge), a mid
// layer of river frontage with lit windows and buses crossing, drizzle, river fog; underground, the Tube's
// tiled tunnels and the Jubilee box's concrete. The fore layer is the tunnel mouths the trains run into.
import type { Ctx, Layer } from '../../api';
import { SW, SH, T } from '../../api';
import { R, P, L, E, poly, dither, hash } from '../../pix';
import { MASKS } from './map';

// Underground: world rectangles (px) where the backdrop is the Tube, not the sky.
const UNDER: [number, number, number, number][] = [[24 * T, 22 * T, 96 * T, 36 * T], [124 * T, 22 * T, 150 * T, 36 * T], [96 * T, 24 * T, 124 * T, 36 * T]];

export function sky(g: Ctx, t: number, camX: number, camY: number) {
  // bands: deep indigo at the top to a warm city glow at the horizon (which sits lower as he climbs)
  const hz = 150 - Math.round(camY * 0.12);
  const bands = [0, 12, 13, 34, 14, 15, 26, 27];
  for (let y = 0; y < SH; y++) {
    const u = Math.max(0, Math.min(0.999, (y - (hz - 150)) / 160));
    const f = u * (bands.length - 1), i = Math.floor(f), w = f - i;
    for (let x = 0; x < SW; x += 1) {
      const B = [0, 2, 3, 1][((y & 1) * 2) + (x & 1)];
      P(g, x, y, (B + 0.5) / 4 < w ? bands[Math.min(bands.length - 1, i + 1)] : bands[i]);
    }
  }
  // stars between the clouds
  for (let k = 0; k < 26; k++) { const sx = Math.floor((hash(k, 3) * 640 - camX * 0.02) % SW + SW) % SW, sy = Math.floor(hash(k, 9) * 60); if ((Math.floor(t * 1.3 + k) % 7) !== 0) P(g, sx, sy, k % 5 ? 42 : 41); }
  // a low moon behind cloud
  E(g, 268 - Math.round(camX * 0.01) % 40, 34, 9, 9, 43); E(g, 266 - Math.round(camX * 0.01) % 40, 33, 8, 8, 11);
  // torn clouds drifting east
  for (let k = 0; k < 7; k++) {
    const cx = Math.floor(((hash(k, 1) * 900 + t * (3 + k)) - camX * 0.05) % 460 + 460) % 460 - 70, cy = 18 + Math.floor(hash(k, 2) * 60);
    const w = 40 + Math.floor(hash(k, 4) * 50);
    R(g, cx, cy, w, 3, 13); R(g, cx + 6, cy - 2, w - 16, 2, 14); R(g, cx + 4, cy + 3, w - 8, 1, 12); R(g, cx + 10, cy - 3, w - 30, 1, 15);
  }
}

// ── far skyline (0.12): landmarks placed by world x, so they sit in their true order ──
function far(g: Ctx, cx: number, cy: number, t: number) {
  const base = 150 - Math.round(cy) + 30;
  const X = (wx: number) => Math.round(wx * 0.12 - cx);
  // a continuous low city
  for (let k = -2; k < 60; k++) {
    const x = X(k * 60) , h = 12 + Math.floor(hash(k, 7) * 18);
    if (x < -70 || x > SW + 10) continue;
    R(g, x, base - h, 62, h + 60, 13);
    for (let j = 0; j < 4; j++) if (hash(k, j) > 0.4) P(g, x + 6 + j * 13, base - h + 5 + (j % 2) * 4, Math.floor(t * 0.5 + k + j) % 9 ? 10 : 13);
  }
  // Palace of Westminster and the Elizabeth Tower (west end)
  { const x = X(-200); R(g, x, base - 26, 160, 60, 14); for (let a = 0; a < 160; a += 8) R(g, x + a, base - 30, 3, 4, 14);
    R(g, x + 150, base - 92, 16, 70, 14); R(g, x + 152, base - 78, 12, 12, 33); E(g, x + 158, base - 72, 4, 4, 11); P(g, x + 158, base - 72, 1); poly(g, 14, [x + 148, base - 92, x + 158, base - 118, x + 168, base - 92]);
    R(g, x + 20, base - 70, 18, 46, 14); poly(g, 14, [x + 18, base - 70, x + 29, base - 84, x + 40, base - 70]); }
  // the London Eye (south bank, across from Westminster), turning slowly
  { const x = X(260), y = base - 52; for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2 + t * 0.02; P(g, x + Math.round(Math.cos(a) * 44), y + Math.round(Math.sin(a) * 44), 15); if (k % 4 === 0) { L(g, x, y, x + Math.round(Math.cos(a) * 44), y + Math.round(Math.sin(a) * 44), 13); R(g, x + Math.round(Math.cos(a) * 46) - 1, y + Math.round(Math.sin(a) * 46) - 1, 3, 2, 22); } } L(g, x - 10, base, x, y, 14, 2); L(g, x + 10, base, x, y, 14, 2); }
  // the City: Walkie-Talkie, Cheesegrater, Gherkin, and the Shard south of the river
  { const x = X(1500); poly(g, 14, [x, base, x + 4, base - 70, x + 30, base - 76, x + 34, base]); R(g, x + 6, base - 60, 2, 50, 15); }
  { const x = X(1700); poly(g, 14, [x, base, x, base - 84, x + 26, base]); }
  { const x = X(1950); E(g, x, base - 40, 13, 42, 14); poly(g, 14, [x - 12, base - 50, x, base - 86, x + 12, base - 50]); for (let k = 0; k < 6; k++) L(g, x - 10 + k * 4, base - 10, x - 4 + k * 3, base - 70, 15); }
  { const x = X(2650); poly(g, 15, [x - 22, base, x - 2, base - 150, x + 2, base - 150, x + 22, base]); L(g, x, base - 150, x + 6, base - 10, 16); P(g, x, base - 152, 38); }
  // Tower Bridge, far right, its two towers and the walkway
  { const x = X(3000); for (const a of [0, 70]) { R(g, x + a, base - 70, 16, 70, 14); poly(g, 14, [x + a - 2, base - 70, x + a + 8, base - 90, x + a + 18, base - 70]); } R(g, x + 14, base - 58, 58, 4, 14); L(g, x - 40, base - 20, x + 2, base - 60, 14, 2); L(g, x + 86, base - 60, x + 128, base - 20, 14, 2); }
}

// ── mid layer (0.35): the river and the frontage across it; buses crossing a far bridge ──
function mid(g: Ctx, cx: number, cy: number, t: number) {
  const top = 156 - Math.round(cy) + 46;
  // frontage
  for (let k = -2; k < 40; k++) {
    const x = Math.round(k * 46 - cx), h = 26 + Math.floor(hash(k, 31) * 30);
    if (x < -50 || x > SW + 4) continue;
    R(g, x, top - h, 44, h, k % 3 ? 2 : 3); R(g, x, top - h, 44, 2, 44);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const on = hash(k * 7 + i, j + Math.floor(t * 0.05 + k)) > 0.45; R(g, x + 4 + i * 10, top - h + 6 + j * 9, 4, 5, on ? (hash(i, k + j) > 0.6 ? 10 : 9) : 1); }
  }
  // the river: dark, its reflections broken
  R(g, 0, top, SW, SH, 19); R(g, 0, top, SW, 1, 22);
  for (let k = 0; k < 40; k++) { const x = Math.floor((hash(k, 5) * 900 - cx * 1.0) % SW + SW) % SW, y = top + 3 + Math.floor(hash(k, 6) * 26); R(g, x + Math.round(Math.sin(t * 1.5 + k) * 2), y, 3 + (k % 4), 1, k % 3 ? 20 : 9); }
  // buses on the embankment road, one each way
  for (const [sp, off, dir] of [[26, 0, 1], [21, 210, -1]] as const) {
    const x = Math.floor(((off + t * sp * dir - cx * 0.4) % 520 + 520) % 520) - 100, y = top - 13;
    R(g, x, y, 22, 12, 1); R(g, x + 1, y + 1, 20, 10, 26); R(g, x + 2, y + 2, 18, 2, 10); R(g, x + 2, y + 6, 18, 2, 10); P(g, x + (dir > 0 ? 21 : 0), y + 9, 11);
  }
  // fog lying on the water
  for (let y = 0; y < 10; y++) for (let x = (y & 1); x < SW; x += 2) if (((x + Math.floor(t * 4)) >> 4) % 3 !== 0 || y > 4) P(g, x, top + y - 4, y < 5 ? 15 : 13);
}

// ── the Underground: tiled tunnel walls, posters, the Jubilee box's columns (world-anchored) ──
function under(g: Ctx, cx: number, cy: number, t: number) {
  for (const [x0, y0, x1, y1] of UNDER) {
    const a = Math.max(0, x0 - cx), b = Math.min(SW, x1 - cx), c = Math.max(0, y0 - cy), d = Math.min(SH, y1 - cy);
    if (a >= b || c >= d) continue;
    g.save(); g.beginPath(); g.rect(a, c, b - a, d - c); g.clip();
    R(g, a, c, b - a, d - c, 12);
    const jub = x0 === 24 * T;
    for (let wx = Math.floor((cx + a) / 64) * 64; wx < cx + b + 64; wx += 64) {
      const x = wx - cx;
      if (jub && wx < 40 * T) {
        // the Jubilee box: board-marked concrete columns and steel struts in the gloom
        R(g, x + 20, c, 14, d - c, 13); R(g, x + 20, c, 2, d - c, 14); dither(g, x + 34, c, 6, d - c, 12, 0, 0.5);
        L(g, x, Math.round(y0 - cy + 40), x + 64, Math.round(y0 - cy + 70), 0, 2); R(g, x, Math.round(y0 - cy + 30), 64, 3, 0);
      } else {
        // a platform tunnel: curved, cream-tiled, a band of maroon, poster frames, a light every 64 px
        const yb = Math.round(36 * T - cy);
        R(g, x, yb - 150, 64, 120, 10); for (let k = 0; k < 64; k += 4) R(g, x + k, yb - 150, 1, 120, 43);
        for (let k = yb - 150; k < yb - 30; k += 4) R(g, x, k, 64, 1, 43);
        R(g, x, yb - 112, 64, 5, 25); R(g, x, yb - 72, 64, 3, 25);
        R(g, x + 8, yb - 100, 26, 24, 1); R(g, x + 9, yb - 99, 24, 22, [35, 22, 27, 33][Math.floor(hash(wx, 1) * 4)]); R(g, x + 11, yb - 96, 10, 4, 41); R(g, x + 11, yb - 88, 18, 2, 1);
        // the crown of the tunnel, darker toward the top
        dither(g, x, yb - 170, 64, 20, 12, 10, 0.25); R(g, x, yb - 190, 64, 20, 12);
        const f = Math.floor(t * 2 + wx) % 23 === 0;
        R(g, x + 44, yb - 140, 10, 3, f ? 13 : 11); for (let k = 0; k < 9; k++) P(g, x + 49 + Math.round(Math.cos(k * 0.7) * 9), yb - 136 + Math.round(Math.sin(k * 0.7) * 3 + 3), 9);
        R(g, x, yb - 30, 64, 30, 2);
      }
    }
    g.restore();
  }
}

// fore: the tunnel mouths that hide where each train comes from and goes to, and a light drizzle
function fore(g: Ctx, cx: number, cy: number, t: number) {
  for (const [x0, x1, yy] of MASKS) {
    const a = x0 * T - cx, b = x1 * T - cx, top = yy - cy;
    if (b < 0 || a > SW) continue;
    R(g, a, top, b - a, 36 * T - yy, 24);
    for (let j = 0; j < 36 * T - yy; j += 4) { R(g, a, top + j, b - a, 1, 1); for (let i = ((j >> 2) & 1) * 4; i < b - a; i += 8) R(g, a + i, top + j, 1, 4, 1); }
    // the arch's black mouth on the side the trains use
    const left = x0 === 30 || x0 === 116;
    const mx = left ? b - 14 : a; R(g, mx, top + 4, 14, 36 * T - yy, 0); R(g, mx, top + 2, 14, 2, 30);
    R(g, left ? b - 1 : a, top, 1, 36 * T - yy, 1);
  }
  // drizzle, only in the open air
  for (let k = 0; k < 36; k++) {
    const x = Math.floor((hash(k, 21) * SW + t * 30) % SW), y = Math.floor((hash(k, 22) * SH + t * 190) % SH);
    let inside = false; for (const [x0, y0, x1, y1] of UNDER) if (x + cx >= x0 && x + cx < x1 && y + cy >= y0 && y + cy < y1) inside = true;
    if (!inside) { P(g, x, y, 16); P(g, x - 1, y + 2, 15); }
  }
}

export const layers: Layer[] = [
  { parallax: 0.12, parallaxY: 0.08, paint: far },
  { parallax: 0.35, parallaxY: 0.2, paint: mid },
  { parallax: 1, parallaxY: 1, paint: under },
];
export const foreLayers: Layer[] = [{ parallax: 1, parallaxY: 1, paint: fore }];
