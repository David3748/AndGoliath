// San Francisco's B-side sky: Powell Street in April 1906, as an old photograph. A cream sky going brown at
// the edges, the hills still smoking, the Ferry Building's tower (it stood) and the Call Building's shell
// far off, film grain, a scratch or two, and the vignette of an old print.
import type { Ctx } from '../../api';
import { R, P, E, poly, hash, dither } from '../../pix';

export function quakeSky(g: Ctx, t: number) {
  const bands: [number, number][] = [[11, 0], [10, 40], [33, 84], [32, 130]];
  for (let i = 0; i < bands.length; i++) {
    const y0 = bands[i][1], y1 = i + 1 < bands.length ? bands[i + 1][1] : 180;
    R(g, 0, y0, 320, y1 - y0, bands[i][0]);
    if (i + 1 < bands.length) dither(g, 0, y1 - 3, 320, 3, bands[i][0], bands[i + 1][0], 0.5);
  }
  // the smoke of the fire, leaning east on the wind, in slow billows
  for (let s = 0; s < 3; s++) {
    const bx = 50 + s * 110;
    for (let k = 0; k < 14; k++) {
      const u = ((t * 0.05 + k / 14) % 1), w = 6 + u * 26;
      E(g, Math.round(bx + u * 70 + Math.sin(k * 1.7 + t * 0.4) * 4), Math.round(120 - u * 110), Math.round(w), Math.round(w * 0.45), u < 0.35 ? 31 : u < 0.7 ? 32 : 33);
    }
  }
  // the hills and the shells of the city on them
  poly(g, 31, [0, 180, 0, 128, 40, 116, 90, 122, 150, 106, 210, 114, 260, 102, 320, 112, 320, 180]);
  for (let k = 0; k < 16; k++) { const x = 6 + k * 20 + Math.floor(hash(k, 4) * 8), h = 10 + Math.floor(hash(k, 9) * 18), top = 128 - h - Math.round(Math.sin(k * 0.6) * 8); R(g, x, top, 12, 60, 30); for (let j = top + 3; j < top + h; j += 6) { P(g, x + 3, j, 32); P(g, x + 8, j, 32); } }
  // the Ferry Building's tower, still standing, and the Call Building's dome
  R(g, 262, 74, 10, 60, 30); R(g, 264, 66, 6, 8, 30); R(g, 266, 60, 2, 6, 30); E(g, 267, 86, 2, 2, 32);
  R(g, 120, 70, 16, 64, 30); E(g, 128, 70, 8, 5, 30); for (let j = 76; j < 130; j += 7) R(g, 123, j, 10, 2, 24);
  // film grain and scratches, a new pattern every few frames, like an old print
  const fr = Math.floor(t * 12);
  for (let k = 0; k < 70; k++) P(g, Math.floor(hash(k, fr) * 320), Math.floor(hash(fr, k) * 180), hash(k + 3, fr) < 0.5 ? 10 : 31);
  if (fr % 7 < 2) R(g, Math.floor(hash(fr, 1) * 320), 0, 1, 180, 33);
  // the vignette: a dithered brown edge, solid at the corners
  for (let j = 0; j < 180; j += 2) {
    const dy = (j - 90) / 90, e = Math.round(Math.max(0, 26 - (1 - dy * dy) * 30));
    if (e > 0) { dither(g, 0, j, e, 2, 30, 24, 0.5); dither(g, 320 - e, j, e, 2, 30, 24, 0.5); }
  }
  dither(g, 0, 0, 320, 4, 30, 24, 0.5); dither(g, 0, 176, 320, 4, 30, 24, 0.5);
}
