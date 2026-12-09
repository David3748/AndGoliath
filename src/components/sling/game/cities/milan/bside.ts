// The B-side's sky: the Duomo's roof in 1886 as an old sepia photograph: a pale washed-out sky, the
// city below in brown haze, the lens's vignette, grain that crawls and a scratch down the emulsion.
import type { Ctx } from '../../api';
import { R, P, dither, hash } from '../../pix';

export function fabSky(g: Ctx, t: number) {
  R(g, 0, 0, 320, 180, 10); R(g, 0, 0, 320, 30, 33); dither(g, 0, 30, 320, 4, 33, 10, 0.5);
  // the city below the roofline, in haze: rooftops and a far bell tower
  for (let k = 0; k < 40; k++) { const x = k * 9, h = 10 + Math.floor(hash(k, 3) * 16); R(g, x, 150 - h, 9, h + 40, 32); R(g, x, 150 - h, 9, 1, 33); }
  R(g, 236, 104, 8, 50, 32); R(g, 234, 100, 12, 4, 31); R(g, 239, 92, 2, 8, 31);
  R(g, 0, 150, 320, 30, 31); dither(g, 0, 146, 320, 4, 32, 31, 0.5);
  // a sun through the haze
  for (let j = -7; j <= 7; j++) { const w = Math.round(Math.sqrt(49 - j * j)); R(g, 70 - w, 44 + j, w * 2, 1, 11); }
  // the vignette
  for (let j = 0; j < 24; j++) { const w = 24 - j; R(g, 0, j, w * 3, 1, 31); R(g, 320 - w * 3, j, w * 3, 1, 31); R(g, 0, 179 - j, w * 3, 1, 30); R(g, 320 - w * 3, 179 - j, w * 3, 1, 30); }
  // grain and a scratch that comes and goes
  const f = Math.floor(t * 10);
  for (let i = 0; i < 70; i++) P(g, Math.floor(hash(i, f) * 320), Math.floor(hash(f, i + 99) * 180), i % 3 ? 32 : 11);
  if (f % 7 < 4) { const x = 30 + Math.floor(hash(Math.floor(f / 7), 5) * 260); R(g, x, 0, 1, 180, 31); if (f % 2) R(g, x + 1, 50, 1, 70, 11); }
}
