// Orvieto in the late afternoon: a pale gold sky over the Paglia valley, the Umbrian hills in layers of
// haze with cypress rows and farmhouses, the town on its rock seen from below (the Duomo's gables, its
// campanile, the Torre del Moro) and, climbing, the vineyards and the valley floor opening below.
// A world layer draws the well's interior; the foreground hides the façade's hollow pier.
import type { Ctx, Layer } from '../../api';
import { R, P, E, poly, dither, hash } from '../../pix';
import { map, bigArt } from './map';
import { paintTile } from './tiles';
import { paintDecor } from './decor';

const LH = 48 * 16;

export function sky(g: Ctx, t: number, camX: number, camY: number) {
  const lift = Math.round((LH - 180 - camY) * 0.05);
  const bands: [number, number][] = [[14, 0], [15, 30], [16, 56], [18, 80], [10, 104], [11, 132]];
  for (let i = 0; i < bands.length; i++) {
    const y0 = Math.max(0, bands[i][1] + lift), y1 = i + 1 < bands.length ? bands[i + 1][1] + lift : 180;
    if (y1 <= 0) continue;
    R(g, 0, y0, 320, Math.max(0, y1 - y0), bands[i][0]);
    if (i + 1 < bands.length && y1 > 3) dither(g, 0, y1 - 3, 320, 3, bands[i][0], bands[i + 1][0], 0.5);
  }
  const sx = 70 - Math.round(camX * 0.02), sy = 120 + lift;
  dither(g, sx - 30, sy - 20, 60, 34, 10, 11, 0.1); E(g, sx, sy, 10, 10, 11); E(g, sx - 2, sy - 2, 4, 4, 41);
  for (let k = 0; k < 3; k++) { const cx = ((k * 131 + Math.floor(t * 1.5) - Math.round(camX * 0.03)) % 440 + 440) % 440 - 60, cy = 24 + k * 22 + lift; R(g, cx, cy, 60, 3, 18); R(g, cx + 8, cy - 2, 34, 2, 41); R(g, cx + 4, cy + 3, 40, 1, 16); }
}

const hills: Layer = {
  parallax: 0.05, parallaxY: 0.04,
  paint(g, cx, cy, t) {
    const base = 150 - cy + Math.round((LH - 180) * 0.04);
    const ridge = (wx: number, k: number) => 20 + Math.sin(wx * 0.011 + k) * 8 + Math.sin(wx * 0.027 + k * 2) * 4;
    for (const [k, col, off] of [[0, 16, -18], [1, 15, -4], [2, 22, 10]] as [number, number, number][]) {
      for (let x = 0; x < 320; x++) { const wx = x + cx * (1 + k * 0.6); R(g, x, base + off - Math.round(ridge(wx, k)), 1, 200, col); }
    }
    for (let k = 0; k < 30; k++) { const wx = k * 53, x = ((wx - cx * 2.2) % 1590 + 1590) % 1590 - 30; if (x < -5 || x > 325) continue; const y = base + 10 - Math.round(ridge(x + cx * 2.2, 2)); for (let j = 0; j < 7; j++) R(g, x - (j > 1 && j < 6 ? 1 : 0), y - j, j > 1 && j < 6 ? 3 : 1, 1, 20); if (hash(k, 1) < 0.3) { R(g, x + 6, y - 4, 7, 4, 43); R(g, x + 6, y - 5, 7, 1, 26); } }
    for (let k = 0; k < 5; k++) { const a = t * 0.6 + k * 1.3; const x = Math.round(((k * 70 + t * 9) % 360) - 20 + Math.sin(a) * 10), y = Math.round(50 + k * 8 + Math.cos(a) * 5 - cy * 0.1); P(g, x, y, 1); P(g, x - 1, y - (Math.floor(t * 8 + k) % 2), 1); P(g, x + 1, y - (Math.floor(t * 8 + k) % 2), 1); }
  },
};

// The rock and the town on it, seen across the valley: a band of tufa cliff, the houses along its rim,
// the Duomo's three gables and campanile, the Torre del Moro.
const town: Layer = {
  parallax: 0.15, parallaxY: 0.3,
  paint(g, cx, cy) {
    const rim = 104 - cy + Math.round((LH - 180) * 0.3) - 60;
    // the tufa band (striated, pocked with niches), then olive groves and vines down to the valley
    for (let x = 0; x < 320; x++) { const wx = x + cx; const c = hash(Math.floor(wx / 3), 1) < 0.2 ? 30 : hash(Math.floor(wx / 5), 2) < 0.5 ? 31 : 32; R(g, x, rim, 1, 46, c); }
    dither(g, 0, rim, 320, 5, 33, 32, 0.4);
    for (let k = 0; k < 24; k++) { const x = ((k * 41 - cx) % 984 + 984) % 984 - 20; R(g, x, rim + 12 + (k % 3) * 9, 3, 4, 1); }
    R(g, 0, rim + 46, 320, 400, 21); dither(g, 0, rim + 46, 320, 6, 31, 21, 0.5);
    for (let k = 0; k < 60; k++) { const x = ((k * 23 - Math.round(cx * 1.3)) % 1380 + 1380) % 1380 - 20, yy = rim + 56 + (k % 5) * 9; E(g, x, yy, 4, 2, 22); P(g, x - 1, yy - 1, 23); }
    for (let k = 0; k < 70; k++) { const x = k * 13 - cx % 13 - 13; const h = 8 + Math.floor(hash(k + Math.floor(cx / 13), 7) * 12); R(g, x, rim - h, 12, h, 32); R(g, x, rim - h, 12, 1, 27); if (k % 3 === 0) P(g, x + 4, rim - h + 4, 30); }
    const dx = 520 - cx; if (dx > -80 && dx < 400) {
      R(g, dx - 30, rim - 40, 60, 40, 43); for (const [o, h] of [[-20, 22], [0, 34], [20, 22]]) poly(g, 43, [dx + o - 10, rim - 40, dx + o, rim - 40 - h, dx + o + 10, rim - 40]);
      for (let b = 0; b < 40; b += 4) R(g, dx + 30, rim - 40 + b, 50, 2, b % 8 ? 43 : 13);
      R(g, dx + 30, rim - 40, 50, 1, 41); R(g, dx + 54, rim - 70, 8, 30, 43); poly(g, 26, [dx + 54, rim - 70, dx + 58, rim - 80, dx + 62, rim - 70]);
      P(g, dx, rim - 72, 11);
    }
    const mx = 300 - cx; if (mx > -20 && mx < 340) { R(g, mx, rim - 60, 10, 60, 32); R(g, mx - 1, rim - 64, 12, 4, 31); R(g, mx + 2, rim - 70, 6, 6, 30); P(g, mx + 4, rim - 48, 41); }
  },
};

const world: Layer = {
  parallax: 1, parallaxY: 1,
  paint(g, cx, cy, t) {
    for (const b of bigArt) { const x = b.x - cx, y = b.y - cy; if (x > -320 && x < 320 && y > -384 && y < 180) paintDecor(g, b.name, x, y, t); }
  },
};
export const layers: Layer[] = [hills, town, world];

const fakeLayer: Layer = {
  parallax: 1, parallaxY: 1,
  paint(g, cx, cy, t) {
    const tx0 = Math.floor(cx / 16), ty0 = Math.floor(cy / 16);
    for (let ty = ty0; ty <= ty0 + 12; ty++) for (let tx = tx0; tx <= tx0 + 20; tx++) {
      const ch = map[ty]?.[tx];
      if (ch !== 'f' && !(ch === 'o' && (map[ty]?.[tx - 1] === 'f' || map[ty]?.[tx + 1] === 'f'))) continue;
      paintTile(g, (tx + ty) % 2 ? 'trav' : 'basalt', tx * 16 - cx, ty * 16 - cy, t, { u: true, d: true, l: true, r: true, ul: false, ur: false, dl: false, dr: false, variant: Math.floor(hash(tx, ty) * 4) });
      if (map[ty]?.[tx - 1] !== 'f' && ch === 'f') { const x = tx * 16 - cx + 2, y = ty * 16 - cy; P(g, x, y + 3, 12); P(g, x + 1, y + 5, 12); P(g, x, y + 8, 12); }
    }
  },
};
export const fore: Layer[] = [fakeLayer];
