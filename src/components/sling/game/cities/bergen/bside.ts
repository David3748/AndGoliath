// Bergen's B-side sky: Bryggen's passages in the 1890s, as an old photograph. Rain on the glass plate, the
// steep gables of the wharf houses crowding the alley, Fløyen in the cloud above, masts of the jakts at the
// quay, grain, a scratch, the vignette of an old print.
import type { Ctx } from '../../api';
import { R, P, poly, hash, dither } from '../../pix';

export function passagesSky(g: Ctx, t: number) {
  const bands: [number, number][] = [[10, 0], [33, 60], [32, 120]];
  for (let i = 0; i < bands.length; i++) {
    const y0 = bands[i][1], y1 = i + 1 < bands.length ? bands[i + 1][1] : 180;
    R(g, 0, y0, 320, y1 - y0, bands[i][0]);
    if (i + 1 < bands.length) dither(g, 0, y1 - 3, 320, 3, bands[i][0], bands[i + 1][0], 0.5);
  }
  // Fløyen in the cloud
  poly(g, 32, [0, 90, 60, 40, 130, 24, 210, 44, 320, 70, 320, 130, 0, 130]);
  for (let k = 0; k < 5; k++) { const cx = ((k * 83 + t * 3) % 400) - 40; R(g, Math.round(cx), 30 + (k % 3) * 10, 60, 6, 10); R(g, Math.round(cx) + 10, 26 + (k % 3) * 10, 36, 4, 10); }
  // masts of the jakts at the quay
  for (let k = 0; k < 6; k++) { const mx = 20 + k * 55 + Math.floor(hash(k, 3) * 20); R(g, mx, 50, 2, 90, 31); R(g, mx - 10, 66, 22, 1, 31); }
  // rain streaks on the plate, grain, a scratch
  for (let k = 0; k < 36; k++) { const x = Math.floor(hash(k, 1) * 320 + t * 20) % 320, y = Math.floor(hash(k, 2) * 180 + t * 160) % 180; R(g, x, y, 1, 4, 11); }
  const fr = Math.floor(t * 12);
  for (let k = 0; k < 60; k++) P(g, Math.floor(hash(k, fr) * 320), Math.floor(hash(fr, k) * 180), hash(k + 3, fr) < 0.5 ? 10 : 31);
  if (fr % 7 < 2) R(g, Math.floor(hash(fr, 1) * 320), 0, 1, 180, 33);
  for (let j = 0; j < 180; j += 2) {
    const dy = (j - 90) / 90, e = Math.round(Math.max(0, 22 - (1 - dy * dy) * 26));
    if (e > 0) { dither(g, 0, j, e, 2, 30, 24, 0.5); dither(g, 320 - e, j, e, 2, 30, 24, 0.5); }
  }
  dither(g, 0, 0, 320, 3, 30, 24, 0.5); dither(g, 0, 177, 320, 3, 30, 24, 0.5);
}
