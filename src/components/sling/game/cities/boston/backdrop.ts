// Boston on a winter afternoon after the snow: a low grey-lilac sky, snow falling slow and steady, the
// Back Bay skyline (the Hancock tower's glass, the Pru) far off, the Zakim Bridge's cables over the
// Charles, and nearer, Beacon Hill's brick rowhouses with snow on every sill.
import type { Ctx, Layer } from '../../api';
import { R, P, poly, dither, hash, L } from '../../pix';

export function sky(g: Ctx) {
  const bands: [number, number][] = [[13, 0], [14, 34], [42, 70], [15, 100], [43, 126]];
  for (let i = 0; i < bands.length; i++) {
    const y0 = bands[i][1], y1 = i + 1 < bands.length ? bands[i + 1][1] : 180;
    R(g, 0, y0, 320, y1 - y0, bands[i][0]);
    if (i + 1 < bands.length) dither(g, 0, y1 - 2, 320, 2, bands[i][0], bands[i + 1][0], 0.5);
  }
}

const skyline: Layer = {
  parallax: 0.08, parallaxY: 0.05,
  paint(g, cx) {
    const base = 136, c = 14, lit = 15;
    for (let k = 0; k < 60; k++) { const x = k * 14 - (cx % 14); const h = 10 + Math.floor(hash(k + Math.floor(cx / 14), 5) * 22); R(g, x, base - h, 14, 60, c); R(g, x, base - h, 14, 1, lit); }
    const hx = 120 - cx; if (hx > -40 && hx < 360) { R(g, hx, base - 86, 16, 86, 16); R(g, hx, base - 86, 2, 86, 17); for (let j = base - 80; j < base; j += 6) R(g, hx + 3, j, 12, 1, 15); }
    const px = 60 - cx; if (px > -40 && px < 360) { R(g, px, base - 64, 14, 64, c); R(g, px - 2, base - 68, 18, 4, lit); R(g, px + 6, base - 74, 2, 6, c); }
    const zx = 380 - cx; if (zx > -120 && zx < 440) { for (const o of [0, 90]) { poly(g, 17, [zx + o - 4, base, zx + o, base - 60, zx + o + 4, base]); for (let k = -6; k <= 6; k++) L(g, zx + o, base - 56 + Math.abs(k) * 2, zx + o + k * 7, base - 6, 17); } R(g, zx - 30, base - 8, 150, 2, 16); }
  },
};

const rowhouses: Layer = {
  parallax: 0.3, parallaxY: 0.2,
  paint(g, cx) {
    const base = 152;
    for (let k = 0; k < 90; k++) {
      const x = k * 24 - cx; if (x < -30 || x > 340) continue;
      const hill = Math.round(Math.sin(k * 0.25) * 10), h = 40 + Math.floor(hash(k, 3) * 14), top = base - hill - h;
      const body = hash(k, 7) < 0.6 ? 24 : 2;
      R(g, x, top, 22, 200, body); R(g, x + 21, top, 1, 200, 1);
      for (let j = top + 6; j < base; j += 12) { R(g, x + 3, j, 6, 7, 3); R(g, x + 13, j, 6, 7, 3); R(g, x + 3, j + 7, 6, 1, 42); R(g, x + 13, j + 7, 6, 1, 42); }
      R(g, x, top - 2, 22, 2, 42);
    }
  },
};
export const layers: Layer[] = [skyline, rowhouses];

// Snow, falling slow and steady in front of everything (≤40 flakes)
const snow: Layer = {
  parallax: 0, parallaxY: 0,
  paint(g, _cx, _cy, t) {
    for (let k = 0; k < 40; k++) {
      const sp = 14 + (k % 5) * 5, x = Math.round((k * 53 + Math.sin(t * 0.8 + k) * 6 + t * 6) % 320), y = Math.round((k * 37 + t * sp) % 190) - 5;
      P(g, x, y, 41); if (k % 3 === 0) P(g, x + 1, y, 18);
    }
  },
};
export const fore: Layer[] = [snow];
