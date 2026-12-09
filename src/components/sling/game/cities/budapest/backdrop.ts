// Budapest at dusk: a violet sky going to gold behind Buda's hill, a moon, the Parliament's long
// neo-Gothic front and red dome reflected in the Danube, Castle Hill's palace and the Bastion's white
// turrets far off, the Chain Bridge's chains strung with lights, and steam drifting up from the baths
// (the ambient particle).
import type { Ctx, Layer } from '../../api';
import { R, P, E, dither, hash } from '../../pix';

export function sky(g: Ctx, t: number, _camX: number, camY: number) {
  const lift = Math.round((24 * 16 - 180 - camY) * 0.05);
  const bands: [number, number][] = [[45, 0], [3, 24], [4, 48], [34, 70], [5, 92], [6, 112], [7, 130], [8, 148]];
  for (let i = 0; i < bands.length; i++) {
    const y0 = Math.max(0, bands[i][1] + lift), y1 = i + 1 < bands.length ? bands[i + 1][1] + lift : 180;
    if (y1 <= 0) continue;
    R(g, 0, y0, 320, Math.max(0, y1 - y0), bands[i][0]);
    if (i + 1 < bands.length && y1 > 3) dither(g, 0, y1 - 3, 320, 3, bands[i][0], bands[i + 1][0], 0.5);
  }
  for (let k = 0; k < 22; k++) { const sx = (k * 83) % 320, sy = (k * 29) % 60 + lift; if (sy > 0 && (Math.floor(t * 1.5) + k) % 9) P(g, sx, sy, k % 3 ? 37 : 41); }
  E(g, 262, 30 + lift, 9, 9, 11); E(g, 265, 28 + lift, 7, 7, 10);
}

// far: the Parliament across the river (on the Pest stretch) and Castle Hill's skyline (on the Buda end)
const far: Layer = {
  parallax: 0.1, parallaxY: 0.06,
  paint(g, cx, cy) {
    const base = 150 - cy + Math.round((24 * 16 - 180) * 0.06);
    const col = 35, lit = 36;
    const px = 160 - cx;
    if (px > -200 && px < 520) {
      // the Parliament: a long Gothic front of pinnacles, two wings and the ribbed red dome with its spire
      R(g, px - 150, base - 30, 300, 30, col); R(g, px - 150, base - 30, 300, 1, lit);
      for (let a = -148; a < 150; a += 10) { R(g, px + a, base - 38, 2, 8, col); P(g, px + a, base - 40, col); }
      for (const s of [-1, 1]) { R(g, px + s * 80 - 10, base - 50, 20, 20, col); for (let a = 0; a < 4; a++) R(g, px + s * 80 - 9 + a * 6, base - 58, 2, 8, col); }
      for (let j = 0; j < 26; j++) { const w = Math.round(22 * Math.sqrt(1 - (j / 26) ** 2)); R(g, px - w, base - 44 - j, w * 2, 1, j < 4 ? lit : 25); }
      R(g, px - 24, base - 46, 48, 16, col); R(g, px - 1, base - 90, 2, 20, col); P(g, px, base - 92, 33);
      for (let a = -140; a < 140; a += 14) if (hash(a, 2) > 0.3) P(g, px + a, base - 20, 33);
    }
    const bx = 2500 - cx;
    if (bx > -300 && bx < 620) {
      for (let a = -260; a < 260; a += 4) { const h = 30 + Math.round(10 * Math.cos(a / 120)); R(g, bx + a, base - h, 4, h, col); }
      for (let j = 0; j < 14; j++) { const w = Math.round(14 * Math.sqrt(1 - (j / 14) ** 2)); R(g, bx - 60 - w, base - 54 - j, w * 2, 1, 20); }
      for (const o of [80, 110, 140]) { for (let j = 0; j < 14; j++) R(g, bx + o - Math.round(j / 2), base - 44 - (14 - j), j + 1, 1, 41); }
    }
  },
};

// mid: the Danube with the city's lights in it and the Chain Bridge's chains of bulbs
const river: Layer = {
  parallax: 0.3, parallaxY: 0.3,
  paint(g, cx, cy, t) {
    const base = 156 - cy + Math.round((24 * 16 - 180) * 0.3);
    if (base > 200) return;
    R(g, 0, base, 320, 40, 13); R(g, 0, base, 320, 1, 15);
    for (let k = 0; k < 30; k++) { const x = ((k * 53 - cx * 0.3 + Math.sin(t + k) * 3) % 320 + 320) % 320; R(g, Math.round(x), base + 3 + (k % 5) * 4, 3 + (k % 3), 1, k % 4 ? 15 : 33); }
    const bx = 1500 * 0.3 - cx;
    if (bx > -400 && bx < 700) for (let i = 0; i < 60; i++) { const a = i / 59; const x = bx - 160 + a * 320, y = base - 30 + Math.round(Math.abs(Math.sin(a * Math.PI * 2)) * -0 + 18 * (1 - Math.abs(Math.cos(a * Math.PI * 2)))); if ((i + Math.floor(t * 2)) % 3) P(g, Math.round(x), y, 33); }
  },
};

// near: steam drifting up from the city (≤40 wisps)
const wisps: Layer = {
  parallax: 0.6, parallaxY: 0.6,
  paint(g, cx, cy, t) {
    for (let k = 0; k < 30; k++) {
      const life = (t * 0.08 + hash(k, 5)) % 1; const x = ((hash(k, 1) * 640 - cx * 0.6 + Math.sin(t * 0.7 + k) * 8) % 320 + 320) % 320;
      const y = 180 - life * 200 + ((cy * 0) | 0);
      if (life > 0.85) continue; R(g, Math.round(x), Math.round(y), 2, 1, life < 0.5 ? 16 : 15);
    }
  },
};
export const layers: Layer[] = [far, river, wisps];
