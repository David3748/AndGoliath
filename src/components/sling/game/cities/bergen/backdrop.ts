// Bergen in the rain: a low grey-blue sky, fog drifting across, the seven mountains in layers of mist,
// the harbor's masts and the roofs of the town below Fløyen, and rain falling in front of it all (the
// city's ambient particle, ≤40 streaks). As he climbs, the town drops away and the fjord shows.
import type { Ctx, Layer } from '../../api';
import { R, P, E, dither, hash } from '../../pix';

const LH = 36 * 16;

export function sky(g: Ctx, t: number, _camX: number, camY: number) {
  const lift = Math.round((LH - 180 - camY) * 0.06);
  const bands: [number, number][] = [[13, 0], [14, 34], [15, 64], [16, 96], [17, 128]];
  for (let i = 0; i < bands.length; i++) {
    const y0 = Math.max(0, bands[i][1] + lift), y1 = i + 1 < bands.length ? bands[i + 1][1] + lift : 180;
    if (y1 <= 0) continue;
    R(g, 0, y0, 320, Math.max(0, y1 - y0), bands[i][0]);
    if (i + 1 < bands.length && y1 > 3) dither(g, 0, y1 - 3, 320, 3, bands[i][0], bands[i + 1][0], 0.5);
  }
  // heavy cloud lumps rolling over the mountain tops
  for (let k = 0; k < 6; k++) { const cx = ((k * 97 + Math.floor(t * 4)) % 420 + 420) % 420 - 60, cy = 14 + (k % 3) * 14 + lift; E(g, cx, cy, 34, 7, 15); E(g, cx + 20, cy - 3, 22, 6, 16); E(g, cx - 10, cy + 2, 18, 4, 14); }
}

const mountains: Layer = {
  parallax: 0.06, parallaxY: 0.05,
  paint(g, cx, cy) {
    const base = 160 - cy + Math.round((LH - 180) * 0.05);
    const ridge = (wx: number, k: number) => 34 + Math.sin(wx * 0.008 + k) * 18 + Math.sin(wx * 0.021 + k * 2) * 7;
    for (const [k, col, off] of [[0, 15, -26], [1, 14, -6]] as [number, number, number][]) {
      for (let x = 0; x < 320; x++) { const wx = x + cx * (1 + k * 0.7); R(g, x, base + off - Math.round(ridge(wx, k)), 1, 240, col); }
    }
    // the fjord, pewter, at the foot
    R(g, 0, base + 30, 320, 200, 16); for (let k = 0; k < 14; k++) R(g, (k * 41 - cx) % 320 + (k * 41 - cx < 0 ? 320 : 0), base + 34 + (k % 4) * 5, 14, 1, 17);
  },
};

// The town under Fløyen: pale and dark gables climbing the slope, the harbor's masts, the Rosenkrantz
// tower, and windows lit in the gloom. Fog banks lie across it.
const town: Layer = {
  parallax: 0.2, parallaxY: 0.3,
  paint(g, cx, cy, t) {
    const base = 150 - cy + Math.round((LH - 180) * 0.3) - 30;
    for (let k = 0; k < 80; k++) {
      const x = k * 11 - (cx % 11) - 11, wk = k + Math.floor(cx / 11);
      const h = 12 + Math.floor(hash(wk, 3) * 16) + Math.floor(Math.sin(wk * 0.15) * 6);
      const c = [43, 42, 27, 32, 43][Math.floor(hash(wk, 5) * 5)];
      R(g, x, base - h, 10, h + 60, c); R(g, x, base - h, 1, h, 41);
      for (let j = 0; j < 5; j++) P(g, x + 5 - Math.floor(j / 1), base - h - j, 1);
      for (let j = 0; j < 5; j++) R(g, x + 5 - j, base - h - 5 + j, j * 2 + 1, 1, 1);
      if (hash(wk, 9) < 0.4) P(g, x + 3, base - h + 5, Math.floor(t * 0.5 + wk) % 7 ? 10 : 11);
    }
    const rx = 260 - cx; if (rx > -40 && rx < 360) { R(g, rx, base - 50, 22, 50, 42); R(g, rx, base - 50, 22, 2, 43); R(g, rx + 7, base - 64, 8, 14, 42); for (let a = 0; a < 22; a += 5) R(g, rx + a, base - 54, 3, 4, 42); }
    for (let k = 0; k < 9; k++) { const x = ((k * 37 - Math.round(cx * 1.1)) % 400 + 400) % 400 - 40; R(g, x, base - 4 - 30, 1, 34, 1); R(g, x - 6, base - 24, 13, 1, 1); }
    dither(g, 0, base - 10, 320, 14, 17, 18, 0.35);
  },
};

// Fog banks drifting across the play band (low contrast) and rain in front: ≤40 streaks.
const fog: Layer = {
  parallax: 0.5, parallaxY: 0.5,
  paint(g, cx, cy, t) {
    for (let k = 0; k < 3; k++) { const x = ((k * 173 + Math.floor(t * (6 + k * 2)) - cx) % 520 + 520) % 520 - 140, y = 60 + k * 34 + ((Math.round(-cy * 0.2) % 30) + 30) % 30; dither(g, x, y, 140, 8, 17, 17, 0.12); dither(g, x + 20, y - 4, 90, 4, 18, 18, 0.1); }
  },
};
const rain: Layer = {
  parallax: 0,
  paint(g, _cx, _cy, t) {
    for (let k = 0; k < 38; k++) {
      const sp = 220 + hash(k, 1) * 80, x0 = hash(k, 2) * 360;
      const y = ((t * sp + hash(k, 3) * 200) % 200) - 10, x = Math.round(x0 - y * 0.25) % 330;
      R(g, x, Math.round(y), 1, 4, k % 3 ? 17 : 18); P(g, x - 1, Math.round(y) + 4, 16);
    }
  },
};

export const layers: Layer[] = [mountains, town, fog];
export const fore: Layer[] = [rain];
