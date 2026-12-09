// Boston's B-side sky: the harbor frozen over in February 1918, as an old photograph. A pale overcast going
// brown at the edges, the Custom House Tower (three years old then) over the wharves, schooners locked in
// the ice, the ice field running out to them, snow drifting, film grain and the vignette of an old print.
import type { Ctx } from '../../api';
import { R, P, E, poly, hash, dither } from '../../pix';

export function harborSky(g: Ctx, t: number) {
  const bands: [number, number][] = [[11, 0], [10, 50], [33, 100]];
  for (let i = 0; i < bands.length; i++) {
    const y0 = bands[i][1], y1 = i + 1 < bands.length ? bands[i + 1][1] : 180;
    R(g, 0, y0, 320, y1 - y0, bands[i][0]);
    if (i + 1 < bands.length) dither(g, 0, y1 - 3, 320, 3, bands[i][0], bands[i + 1][0], 0.5);
  }
  // the city across the ice: wharf sheds, the Custom House Tower, chimneys and their smoke
  poly(g, 32, [0, 128, 0, 112, 60, 112, 60, 106, 130, 106, 130, 114, 210, 114, 210, 104, 320, 104, 320, 128]);
  for (let k = 0; k < 12; k++) { const x = 8 + k * 27, h = 6 + Math.floor(hash(k, 2) * 10); R(g, x, 104 - h, 3, h, 31); for (let j = 0; j < 5; j++) { const u = (t * 0.15 + j / 5 + k * 0.13) % 1; E(g, Math.round(x + 1 + u * 16), Math.round(100 - h - u * 22), 2 + Math.round(u * 4), 1 + Math.round(u * 2), u < 0.5 ? 32 : 33); } }
  R(g, 150, 46, 16, 64, 31); R(g, 152, 40, 12, 6, 31); poly(g, 31, [150, 40, 158, 26, 166, 40]); R(g, 154, 54, 8, 8, 33); P(g, 158, 58, 24);
  for (let j = 64; j < 108; j += 6) { R(g, 153, j, 3, 3, 30); R(g, 160, j, 3, 3, 30); }
  // the ice field and the schooners locked in it
  R(g, 0, 128, 320, 52, 10); for (let k = 0; k < 30; k++) { const x = Math.floor(hash(k, 7) * 320), y = 130 + Math.floor(hash(k, 8) * 46); R(g, x, y, 6 + Math.floor(hash(k, 9) * 14), 1, 33); }
  for (const [sx, s] of [[40, 1], [240, 0.8]] as [number, number][]) {
    poly(g, 30, [sx - 22 * s, 128, sx + 26 * s, 128, sx + 20 * s, 134, sx - 16 * s, 134]);
    R(g, sx - 4, 128 - 52 * s, 2, 52 * s, 30); R(g, sx + 10 * s, 128 - 44 * s, 2, 44 * s, 30);
    R(g, sx - 12 * s, 128 - 40 * s, 22 * s, 1, 30);
  }
  // snow drifting down, and film grain
  for (let k = 0; k < 40; k++) { const x = (hash(k, 1) * 320 + Math.sin(t * 0.8 + k) * 6 + t * 4) % 320, y = (hash(k, 2) * 180 + t * (10 + k % 5 * 3)) % 180; P(g, Math.floor(x), Math.floor(y), 11); }
  const fr = Math.floor(t * 12);
  for (let k = 0; k < 60; k++) P(g, Math.floor(hash(k, fr) * 320), Math.floor(hash(fr, k) * 180), hash(k + 3, fr) < 0.5 ? 10 : 31);
  if (fr % 7 < 2) R(g, Math.floor(hash(fr, 1) * 320), 0, 1, 180, 33);
  for (let j = 0; j < 180; j += 2) {
    const dy = (j - 90) / 90, e = Math.round(Math.max(0, 22 - (1 - dy * dy) * 26));
    if (e > 0) { dither(g, 0, j, e, 2, 30, 24, 0.5); dither(g, 320 - e, j, e, 2, 30, 24, 0.5); }
  }
  dither(g, 0, 0, 320, 3, 30, 24, 0.5); dither(g, 0, 177, 320, 3, 30, 24, 0.5);
}
