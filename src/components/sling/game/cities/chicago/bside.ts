// The B-side's sky: Lower Wacker Drive in 1926, the year the double-decked street opened, as an old sepia
// photograph: the upper deck's beams overhead, rows of concrete columns marching into the dark, the river's
// glare through the openings on the left, delivery trucks' headlamps far off, the lens's vignette, grain
// that crawls and a scratch down the emulsion.
import type { Ctx } from '../../api';
import { R, P, dither, hash } from '../../pix';

export function wackerSky(g: Ctx, t: number) {
  R(g, 0, 0, 320, 180, 31); dither(g, 0, 0, 320, 60, 30, 31, 0.45);
  // daylight off the river through the openings, far away, hazy
  for (let k = 0; k < 6; k++) { const x = 8 + k * 54; R(g, x, 46, 30, 62, 32); dither(g, x, 46, 30, 8, 31, 32, 0.5); R(g, x + 4, 58, 22, 40, 33); dither(g, x + 4, 90, 22, 8, 33, 32, 0.5); }
  // the far row of columns and the beams between them
  for (let k = 0; k < 12; k++) { const x = k * 28 + 4; R(g, x, 40, 6, 90, 30); R(g, x, 40, 1, 90, 32); R(g, x - 3, 40, 12, 3, 30); }
  R(g, 0, 34, 320, 7, 30); R(g, 0, 41, 320, 1, 1); for (let x = 0; x < 320; x += 14) R(g, x, 34, 2, 7, 1);
  // the near columns, bigger, darker, flared at the head like mushrooms
  for (let k = 0; k < 5; k++) { const x = k * 72 + 30; R(g, x, 30, 12, 150, 30); R(g, x, 30, 2, 150, 32); R(g, x - 6, 26, 24, 5, 30); R(g, x - 6, 26, 24, 1, 32); R(g, x - 3, 31, 18, 2, 1); dither(g, x + 7, 30, 5, 150, 30, 1, 0.5); }
  // the roadway ends at the docks' edge: below it the drop to Lower Lower Wacker, into the dark
  R(g, 0, 126, 320, 2, 33); R(g, 0, 128, 320, 6, 30); for (let x = 6; x < 320; x += 24) R(g, x, 127, 10, 1, 11);
  R(g, 0, 134, 320, 46, 1); dither(g, 0, 134, 320, 10, 30, 1, 0.5); for (let x = 0; x < 320; x += 18) R(g, x + 4, 134, 4, 30, 30);
  // a truck's headlamps far down the street, swinging past
  const hx = Math.round(((t * 22) % 400) - 40); R(g, hx, 118, 2, 2, 11); R(g, hx + 8, 118, 2, 2, 11); dither(g, hx - 6, 116, 22, 6, 31, 33, 0.3);
  // the vignette
  for (let j = 0; j < 26; j++) { const w = 26 - j; R(g, 0, j, w * 3, 1, 1); R(g, 320 - w * 3, j, w * 3, 1, 1); R(g, 0, 179 - j, w * 3, 1, 1); R(g, 320 - w * 3, 179 - j, w * 3, 1, 1); }
  // grain and a scratch that comes and goes
  const f = Math.floor(t * 10);
  for (let i = 0; i < 80; i++) P(g, Math.floor(hash(i, f) * 320), Math.floor(hash(f, i + 99) * 180), i % 3 ? 30 : 10);
  if (f % 7 < 4) { const x = 30 + Math.floor(hash(Math.floor(f / 7), 5) * 260); R(g, x, 0, 1, 180, 10); if (f % 2) R(g, x + 1, 50, 1, 70, 32); }
}
