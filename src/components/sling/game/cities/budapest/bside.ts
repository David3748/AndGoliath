// The B-side's backdrop: the Labyrinth under Castle Hill as an old sepia photograph: a warm brown
// cave wall lit from a lamp somewhere, darker at the edges (the lens's vignette), with grain that
// crawls and a scratch or two down the emulsion.
import type { Ctx } from '../../api';
import { R, P, dither, hash } from '../../pix';

export function labSky(g: Ctx, t: number) {
  R(g, 0, 0, 320, 180, 30);
  // the lit middle of the frame
  R(g, 40, 24, 240, 132, 31); dither(g, 20, 14, 280, 10, 30, 31, 0.5); dither(g, 20, 156, 280, 10, 31, 30, 0.5);
  dither(g, 20, 24, 20, 132, 30, 31, 0.5); dither(g, 280, 24, 20, 132, 31, 30, 0.5);
  // the vignette's dark corners
  for (let j = 0; j < 22; j++) { const w = 22 - j; R(g, 0, j, w * 3, 1, 1); R(g, 320 - w * 3, j, w * 3, 1, 1); R(g, 0, 179 - j, w * 3, 1, 1); R(g, 320 - w * 3, 179 - j, w * 3, 1, 1); }
  // rough cave strata behind the play layer
  for (let k = 0; k < 14; k++) { const y = 18 + k * 11, x = Math.floor(hash(k, 9) * 200); R(g, x, y, 40 + Math.floor(hash(k, 4) * 80), 1, 30); }
  // grain (re-rolled ten times a second) and a scratch that comes and goes
  const f = Math.floor(t * 10);
  for (let i = 0; i < 70; i++) P(g, Math.floor(hash(i, f) * 320), Math.floor(hash(f, i + 99) * 180), i % 3 ? 32 : 10);
  if (f % 7 < 4) { const x = 30 + Math.floor(hash(Math.floor(f / 7), 5) * 260); R(g, x, 0, 1, 180, 32); if (f % 2) R(g, x + 1, 40, 1, 60, 10); }
}
