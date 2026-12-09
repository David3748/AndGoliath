// The B-side's backdrop: the Pozzo della Cava as an old sepia photograph taken by magnesium flash: the
// tufa chamber's chisel-scarred walls, a shaft of daylight from the well-head, an Etruscan niche and
// amphorae, the lens's vignette, grain that crawls and a scratch down the emulsion.
import type { Ctx } from '../../api';
import { R, P, E, dither, hash } from '../../pix';

export function caveSky(g: Ctx, t: number) {
  R(g, 0, 0, 320, 180, 31); dither(g, 0, 0, 320, 180, 31, 30, 0.25);
  // chisel marks in courses across the cut tufa (the photograph flattens them to two browns)
  for (let b = 6; b < 180; b += 9) for (let a = (b % 18 ? 0 : 7); a < 320; a += 14) { R(g, a, b, 8, 1, 30); P(g, a + 8, b - 1, 32); }
  // the well-head's daylight falling in a slanted shaft, dust turning in it
  for (let j = 0; j < 180; j++) { const x0 = 196 - Math.round(j * 0.35); dither(g, x0, j, 34, 1, 32, 43, j < 60 ? 0.5 : 0.3); }
  for (let i = 0; i < 14; i++) { const ph = t * 0.15 + i * 0.7; const y = Math.floor((i * 37 + t * 6) % 170), x = 190 - Math.round(y * 0.35) + Math.round(Math.sin(ph * 3) * 8) + (i % 4) * 6; P(g, x, y, i % 3 ? 10 : 43); }
  // Etruscan niches and a row of amphorae on a cut shelf
  for (const [nx, ny] of [[40, 52], [110, 40], [262, 60]] as [number, number][]) { R(g, nx, ny, 16, 20, 30); E(g, nx + 8, ny, 8, 5, 30); R(g, nx + 2, ny + 2, 12, 17, 2); R(g, nx, ny + 20, 16, 2, 32); }
  R(g, 60, 112, 70, 3, 32); R(g, 60, 115, 70, 1, 2);
  for (let k = 0; k < 5; k++) { const ax = 66 + k * 13; E(g, ax, 104, 4, 6, 30); R(g, ax - 1, 96, 3, 3, 30); P(g, ax - 2, 102, 32); P(g, ax - 3, 103, 32); }
  // the vignette, heavier at the corners
  for (let j = 0; j < 30; j++) { const w = 30 - j; R(g, 0, j, w * 3, 1, 2); R(g, 320 - w * 3, j, w * 3, 1, 2); R(g, 0, 179 - j, w * 3, 1, 2); R(g, 320 - w * 3, 179 - j, w * 3, 1, 2); }
  // grain and a scratch that comes and goes
  const f = Math.floor(t * 10);
  for (let i = 0; i < 60; i++) P(g, Math.floor(hash(i, f) * 320), Math.floor(hash(f, i + 99) * 180), i % 3 ? 30 : 43);
  if (f % 7 < 4) { const x = 30 + Math.floor(hash(Math.floor(f / 7), 5) * 260); R(g, x, 0, 1, 180, 30); if (f % 2) R(g, x + 1, 50, 1, 70, 43); }
}
