// The Tower Subway B-side's backdrop: an iron tube under the Thames, drawn like an old photograph (sepia,
// grain, a vignette), the cast-iron rings marching away, a lamp swinging on the car's rope.
import type { Ctx } from '../../api';
import { SW, SH } from '../../api';
import { R, P, E, hash } from '../../pix';

export function subwaySky(g: Ctx, t: number) {
  R(g, 0, 0, SW, SH, 30);
  // the tube's inner curve: concentric rings receding to a vanishing point
  for (let k = 9; k >= 1; k--) { const s = k * 22; E(g, SW / 2, SH / 2 + 6, s + 6, Math.round((s + 6) * 0.62), k % 2 ? 31 : 24); E(g, SW / 2, SH / 2 + 6, s, Math.round(s * 0.62), k % 2 ? 30 : 31); }
  E(g, SW / 2, SH / 2 + 6, 10, 6, 33); E(g, SW / 2, SH / 2 + 6, 5, 3, 10);
  // the rope and a lamp swinging
  R(g, 0, 26, SW, 1, 24);
  const sw = Math.round(Math.sin(t * 1.7) * 3); R(g, 160 + sw, 27, 1, 10, 24); E(g, 160 + sw, 40, 3, 3, 33); P(g, 160 + sw, 40, 11);
  // grain and a vignette
  for (let k = 0; k < 120; k++) P(g, Math.floor(hash(k, Math.floor(t * 12)) * SW), Math.floor(hash(Math.floor(t * 12), k) * SH), k % 2 ? 32 : 24);
  for (let y = 0; y < SH; y++) { const e = Math.max(0, 26 - Math.min(y, SH - y)); if (e > 0) for (let x = 0; x < SW; x += 2) if (((x + y) & 3) === 0) P(g, x, y, 24); R(g, 0, y, 6, 1, 24); R(g, SW - 6, y, 6, 1, 24); }
}
