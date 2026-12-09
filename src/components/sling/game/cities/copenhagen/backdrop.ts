// Copenhagen on a bright, cold afternoon: a high pale-blue northern sky with the sun low in the south and
// long thin clouds; far off the copper spires (Christiansborg's tower, the Marble Church's dome, Our
// Saviour's corkscrew spire, the Stock Exchange's dragon tails) in blue-grey silhouette with verdigris
// tips; nearer, a row of Nyhavn's gabled houses in their colours. Climbing, the city sinks away.
import type { Ctx, Layer } from '../../api';
import { R, P, E, dither, hash } from '../../pix';

const LH = 24 * 16;

export function sky(g: Ctx, t: number, _camX: number, camY: number) {
  const lift = Math.round((LH - 180 - camY) * 0.08);
  const bands: [number, number][] = [[15, 0], [16, 44], [17, 84], [18, 118], [11, 150]];
  for (let i = 0; i < bands.length; i++) {
    const y0 = Math.max(0, bands[i][1] + lift), y1 = i + 1 < bands.length ? bands[i + 1][1] + lift : 180;
    if (y1 <= 0) continue;
    R(g, 0, y0, 320, Math.max(0, y1 - y0), bands[i][0]);
    if (i + 1 < bands.length && y1 > 3) dither(g, 0, y1 - 3, 320, 3, bands[i][0], bands[i + 1][0], 0.5);
  }
  // the low winter sun ("makes you appreciate the Sun")
  const sx = 70, sy = 120 + lift;
  dither(g, sx - 30, sy - 20, 60, 40, 17, 11, 0.12);
  E(g, sx, sy, 14, 14, 10); E(g, sx, sy, 11, 11, 11); E(g, sx - 2, sy - 2, 4, 4, 41);
  for (let k = 0; k < 5; k++) {
    const cx = Math.round(((k * 97 + t * (2 + k)) % 420) - 50), cy = 22 + k * 17 + lift * 0.5;
    R(g, cx, Math.round(cy), 44 + k * 9, 2, 18); R(g, cx + 8, Math.round(cy) + 2, 30, 1, 17);
  }
}

const spires: Layer = {
  parallax: 0.12, parallaxY: 0.06,
  paint(g, cx, cy) {
    const base = 150 - cy + Math.round((LH - 180) * 0.06);
    for (let x = 0; x < 320; x++) { const wx = x + cx; const h = 10 + Math.round(Math.sin(wx * 0.05) * 3 + hash(Math.floor(wx / 9), 1) * 6); R(g, x, base - h, 1, 200, 14); }
    const marks: [number, string][] = [[60, 'church'], [190, 'dome'], [320, 'spiral'], [450, 'tower'], [560, 'dragon'], [700, 'spiral'], [820, 'dome']];
    for (const [mx, kind] of marks) {
      const x = ((mx - cx) % 900 + 900) % 900 - 60; if (x < -40 || x > 360) continue;
      const y = base - 10;
      if (kind === 'dome') { R(g, x - 14, y - 22, 28, 22, 13); E(g, x, y - 22, 26, 18, 22); R(g, x - 1, y - 38, 2, 8, 21); }
      else if (kind === 'spiral') { R(g, x - 7, y - 30, 14, 30, 13); for (let j = 0; j < 30; j++) { const w = Math.max(1, Math.round(6 - j / 6)); R(g, x - w, y - 30 - j, w * 2, 1, 21); if (j % 4 === 0) P(g, x + (j % 8 ? w - 1 : -w), y - 30 - j, 33); } }
      else if (kind === 'tower') { R(g, x - 6, y - 44, 12, 44, 13); R(g, x - 8, y - 46, 16, 3, 22); for (let j = 0; j < 14; j++) R(g, x - Math.round(6 - j / 3), y - 46 - j, Math.max(1, Math.round(12 - j / 1.5)), 1, 22); P(g, x, y - 62, 33); }
      else if (kind === 'dragon') { R(g, x - 30, y - 14, 60, 14, 13); R(g, x - 30, y - 18, 60, 4, 22); for (let j = 0; j < 18; j++) R(g, x - 1 + ((j >> 1) % 2), y - 18 - j, 2, 1, 21); }
      else { R(g, x - 16, y - 18, 32, 18, 13); R(g, x - 4, y - 34, 8, 16, 13); R(g, x - 2, y - 44, 4, 10, 22); }
    }
  },
};

const HOUSES = [[33, 32], [27, 26], [15, 14], [10, 33], [22, 21], [28, 27], [9, 32]];
const nyhavn: Layer = {
  parallax: 0.35, parallaxY: 0.25,
  paint(g, cx, cy) {
    const base = 176 - cy + Math.round((LH - 180) * 0.25);
    const off = Math.floor(cx / 30);
    for (let i = -1; i < 13; i++) {
      const k = off + i, x = k * 30 - cx, c = HOUSES[((k % 7) + 7) % 7], h = 44 + Math.floor(hash(k, 5) * 20);
      R(g, x, base - h, 30, h, c[0]); R(g, x + 29, base - h, 1, h, c[1]);
      // a stepped or pointed gable
      if (hash(k, 9) < 0.5) { for (let s = 0; s < 3; s++) R(g, x + 4 + s * 4, base - h - 4 - s * 4, 22 - s * 8, 4, c[0]); }
      else { for (let s = 0; s < 10; s++) R(g, x + s * 1.5, base - h - s, 30 - s * 3, 1, 26); }
      for (let fy = base - h + 6; fy < base - 8; fy += 11) for (let fx = x + 4; fx < x + 26; fx += 8) { R(g, fx, fy, 4, 6, 41); R(g, fx + 1, fy + 1, 2, 4, 13); }
    }
  },
};

export const layers: Layer[] = [spires, nyhavn];
