// Milan at the end of a clear winter afternoon, the rare day the Alps show behind the city: a deep
// indigo sky warming to amber at the horizon (kept darker and warmer than the marble, so every white
// ledge you can stand on reads against it), the snowy Alpine line in shadow, the skyline (the Duomo's forest of spires, Torre
// Velasca's mushroom, the Pirelli tower), swifts wheeling, and nearer, ochre palazzi with green shutters.
// The light motif: low gold sun on marble. The ambient particle: motes of haze drifting in the light.
import type { Ctx, Layer } from '../../api';
import { R, P, dither, hash, poly } from '../../pix';

const LH = 24 * 16;

export function sky(g: Ctx, t: number, camX: number, camY: number) {
  const lift = Math.round((LH - 180 - camY) * 0.06);
  const bands: [number, number][] = [[45, 0], [1, 26], [12, 50], [3, 72], [24, 94], [30, 114], [31, 134], [32, 154]];
  for (let i = 0; i < bands.length; i++) {
    const y0 = Math.max(0, bands[i][1] + lift), y1 = i + 1 < bands.length ? bands[i + 1][1] + lift : 180;
    if (y1 <= 0) continue;
    R(g, 0, y0, 320, Math.max(0, y1 - y0), bands[i][0]);
    if (i + 1 < bands.length && y1 > 3) dither(g, 0, y1 - 3, 320, 3, bands[i][0], bands[i + 1][0], 0.5);
  }
  // the low sun, and a few thin clouds
  const sx = 260 - Math.round(camX * 0.01), sy = 116 + lift;
  for (let j = -9; j <= 9; j++) { const w = Math.round(Math.sqrt(81 - j * j)); R(g, sx - w, sy + j, w * 2, 1, 32); }
  for (let j = -6; j <= 6; j++) { const w = Math.round(Math.sqrt(36 - j * j)); R(g, sx - w, sy + j, w * 2, 1, j < -2 ? 11 : 33); }
  for (let k = 0; k < 4; k++) { const cx = Math.round(((k * 97 + t * 3 - camX * 0.02) % 420 + 420) % 420) - 50, cy = 18 + k * 13 + lift; R(g, cx, cy, 34 + k * 6, 2, 24); R(g, cx + 6, cy - 1, 18, 1, k > 1 ? 31 : 44); }
  // swifts
  for (let k = 0; k < 5; k++) { const a = t * 0.6 + k * 1.3; const bx = Math.round(120 + Math.cos(a) * (60 + k * 9) - camX * 0.03), by = Math.round(50 + lift + Math.sin(a * 1.7) * 14); P(g, bx - 1, by, 45); P(g, bx, by + 1, 45); P(g, bx + 1, by, 45); }
}

// the Alps, faint, then the skyline
const far: Layer = {
  parallax: 0.05, parallaxY: 0.04,
  paint(g, cx, cy) {
    const base = 132 - cy + Math.round((LH - 180) * 0.04);
    for (let a = 0; a < 320; a += 2) { const wx = a + cx; const h = 18 + Math.round(10 * Math.sin(wx * 0.021) + 7 * Math.sin(wx * 0.057 + 1) + 4 * Math.sin(wx * 0.13)); R(g, a, base - h, 2, h + 60, 44); if (h > 22) R(g, a, base - h, 2, Math.min(4, h - 22), 43); }
  },
};
const skyline: Layer = {
  parallax: 0.12, parallaxY: 0.1,
  paint(g, cx, cy) {
    const base = 158 - cy + Math.round((LH - 180) * 0.1);
    const col = 3, lit = 5;
    for (let k = 0; k < 70; k++) { const x = k * 10 - (cx % 10); const h = 8 + Math.floor(hash(k + Math.floor(cx / 10), 7) * 12); R(g, x, base - h, 10, 200, col); R(g, x, base - h, 10, 1, lit); }
    // the Duomo far off: a long nave bristling with spires, the main spire and its gold dot
    const dx = 520 - cx; if (dx > -120 && dx < 440) { R(g, dx - 60, base - 30, 120, 30, col); for (let k = -56; k <= 56; k += 8) { R(g, dx + k, base - 40, 2, 10, col); P(g, dx + k, base - 41, lit); } R(g, dx - 4, base - 62, 8, 32, col); R(g, dx - 2, base - 72, 4, 10, col); P(g, dx, base - 74, 33); poly(g, col, [dx - 64, base - 30, dx - 60, base - 50, dx - 56, base - 30]); poly(g, col, [dx + 56, base - 30, dx + 60, base - 50, dx + 64, base - 30]); }
    // Torre Velasca (the mushroom) and the Pirelli tower
    const vx = 200 - cx; if (vx > -30 && vx < 350) { R(g, vx - 6, base - 50, 12, 50, 2); R(g, vx - 10, base - 66, 20, 16, 2); for (let k = 0; k < 4; k++) R(g, vx - 10 + k * 6, base - 52, 1, 2, 2); }
    const px = 820 - cx; if (px > -30 && px < 350) { poly(g, 2, [px - 14, base, px - 10, base - 70, px + 10, base - 70, px + 14, base]); R(g, px - 10, base - 72, 20, 2, lit); }
  },
};
// ochre palazzi with green shutters and balconies, nearer
const palazzi: Layer = {
  parallax: 0.35, parallaxY: 0.3,
  paint(g, cx, cy, t) {
    const base = 170 - cy + Math.round((LH - 180) * 0.3);
    if (base < -40) return;
    for (let k = 0; k < 40; k++) {
      const wx = k * 54, x = wx - cx; if (x < -60 || x > 360) continue;
      const h = 46 + Math.floor(hash(k, 3) * 26), w = 50, c = [30, 24, 31, 25][k % 4];
      R(g, x, base - h, w, h + 80, c); R(g, x, base - h, w, 2, 1); R(g, x - 1, base - h - 2, w + 2, 2, 1);
      for (let j = base - h + 8; j < base; j += 14) for (let a = x + 5; a < x + w - 6; a += 11) { R(g, a, j, 5, 8, 1); R(g, a - 1, j, 1, 8, 19); R(g, a + 5, j, 1, 8, 19); if (hash(a + wx, j) < 0.22) R(g, a, j + 1, 5, 6, 32); if (hash(a, j) < 0.2) R(g, a, j, 5, 8, 19); R(g, a - 2, j + 8, 9, 1, 0); }
      if (k % 3 === 1) { const f = Math.round(Math.sin(t * 2 + k)); R(g, x + 20, base - h - 14, 1, 12, 1); R(g, x + 21, base - h - 14, 5, 3, 22); R(g, x + 26, base - h - 14 + f, 3, 3, 41); R(g, x + 29, base - h - 14, 3, 3, 26); }
    }
  },
};
// motes of haze in the sun (≤ 30)
const motes: Layer = {
  parallax: 0.6, parallaxY: 0.6,
  paint(g, cx, cy, t) {
    for (let k = 0; k < 28; k++) { const x = Math.round((k * 53 + t * (4 + (k % 3)) - cx) % 320 + 320) % 320, y = Math.round((k * 31 + Math.sin(t * 0.5 + k) * 8 - cy) % 180 + 180) % 180; if ((k + Math.floor(t)) % 4) P(g, x, y, 11); }
  },
};
export const layers: Layer[] = [far, skyline, palazzi, motes];
