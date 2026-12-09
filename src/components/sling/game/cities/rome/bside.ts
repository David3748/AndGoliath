// The B-side's sky: the Vatican's Gallery of Maps as an old sepia photograph: the long barrel vault in
// one-point perspective, gilded frames on the ceiling, the painted maps of Italy down both walls between
// the windows, a bright door at the far end that never gets nearer; the lens's vignette, crawling grain
// and a scratch down the emulsion.
import type { Ctx } from '../../api';
import { R, P, poly, dither, hash } from '../../pix';

const VX = 160, VY = 88;
const sec = (z: number) => ({ l: VX - 230 / z, r: VX + 230 / z, t: VY - 120 / z, b: VY + 100 / z });

export function vatSky(g: Ctx, t: number) {
  R(g, 0, 0, 320, 180, 31);
  const zs = [1, 1.35, 1.8, 2.4, 3.2, 4.3, 5.8, 7.8, 10.5];
  for (let i = 0; i + 1 < zs.length; i++) {
    const a = sec(zs[i]), b = sec(zs[i + 1]);
    // the vault: alternate gilded frames and painted panels
    poly(g, i % 2 ? 32 : 33, [a.l, a.t, a.r, a.t, b.r, b.t, b.l, b.t]);
    poly(g, i % 2 ? 31 : 32, [a.l + (b.l - a.l) * 0.3, a.t + (b.t - a.t) * 0.3, a.r - (a.r - b.r) * 0.3, a.t + (b.t - a.t) * 0.3, b.r + (a.r - b.r) * 0.2, b.t - (b.t - a.t) * 0.2, b.l - (b.l - a.l) * 0.2, b.t - (b.t - a.t) * 0.2]);
    // left wall in shadow, right wall lit by the windows
    poly(g, 30, [a.l, a.t, b.l, b.t, b.l, b.b, a.l, a.b]);
    poly(g, 32, [a.r, a.t, b.r, b.t, b.r, b.b, a.r, a.b]);
    // a map on each wall: a frame and a coastline
    const m = (p: number) => [a.l + (b.l - a.l) * p, a.t + (b.t - a.t) * p + (a.b - a.t) * 0.18 * (1 - p * 0.3), a.b + (b.b - a.b) * p - (a.b - a.t) * 0.12];
    const [x0, y0, y1] = m(0.15), [x1, y2, y3] = m(0.85);
    poly(g, 10, [x0, y0, x1, y2, x1, y3, x0, y1]);
    poly(g, 33, [x0 + 1, y0 + 2, x1 - 1, y2 + 1, x1 - 1, y3 - 1, x0 + 1, y1 - 2]);
    for (let k = 0; k < 6; k++) { const u = 0.2 + k * 0.1, x = x0 + (x1 - x0) * u, yt = y0 + (y2 - y0) * u, yb = y1 + (y3 - y1) * u; P(g, x, yt + (yb - yt) * (0.3 + 0.4 * hash(i, k)), 30); P(g, x, yt + (yb - yt) * (0.35 + 0.4 * hash(i, k)), 30); }
    const rx0 = 2 * VX - x0, rx1 = 2 * VX - x1;
    if (i % 2) {
      poly(g, 10, [rx0, y0, rx1, y2, rx1, y3, rx0, y1]); poly(g, 11, [rx0 - 1, y0 + 2, rx1 + 1, y2 + 1, rx1 + 1, y3 - 1, rx0 - 1, y1 - 2]);
    } else {
      poly(g, 10, [rx0, y0, rx1, y2, rx1, y3, rx0, y1]); poly(g, 33, [rx0 - 1, y0 + 2, rx1 + 1, y2 + 1, rx1 + 1, y3 - 1, rx0 - 1, y1 - 2]);
      for (let k = 0; k < 6; k++) { const u = 0.2 + k * 0.12, x = rx0 + (rx1 - rx0) * u, yt = y0 + (y2 - y0) * u, yb = y1 + (y3 - y1) * u; P(g, x, yt + (yb - yt) * (0.4 + 0.3 * hash(k, i)), 31); }
    }
    // pilasters between the bays
    poly(g, 31, [a.l, a.t, a.l + 6 / zs[i], a.t, a.l + 6 / zs[i], a.b, a.l, a.b]);
    poly(g, 10, [a.r - 6 / zs[i], a.t, a.r, a.t, a.r, a.b, a.r - 6 / zs[i], a.b]);
    R(g, a.l, a.t, a.r - a.l, 1, 10);
  }
  // the far door, bright, and the crowd's heads in front of it
  const e = sec(zs[zs.length - 1]);
  R(g, e.l, e.t, e.r - e.l, e.b - e.t, 31); R(g, VX - 6, VY - 6, 12, e.b - VY + 6, 11); R(g, VX - 4, VY - 9, 8, 3, 11);
  for (let k = 0; k < 16; k++) { const x = VX - 18 + k * 2.4 + Math.sin(t * 1.3 + k) * 0.6; R(g, x, e.b - 3 - (k % 3), 2, 6, 30); }
  // the floor, in light and shadow
  poly(g, 30, [0, sec(1).b, 320, sec(1).b, e.r, e.b, e.l, e.b]);
  dither(g, 0, Math.round(e.b), 320, 180 - Math.round(e.b), 30, 31, 0.25);
  // the vignette
  for (let j = 0; j < 26; j++) { const w = 26 - j; R(g, 0, j, w * 3, 1, 30); R(g, 320 - w * 3, j, w * 3, 1, 30); R(g, 0, 179 - j, w * 3, 1, 30); R(g, 320 - w * 3, 179 - j, w * 3, 1, 30); }
  // grain and a scratch that comes and goes
  const f = Math.floor(t * 10);
  for (let i = 0; i < 70; i++) P(g, Math.floor(hash(i, f) * 320), Math.floor(hash(f, i + 99) * 180), i % 3 ? 30 : 11);
  if (f % 7 < 4) { const x = 30 + Math.floor(hash(Math.floor(f / 7), 5) * 260); R(g, x, 0, 1, 180, 30); if (f % 2) R(g, x + 1, 50, 1, 70, 11); }
}
