// Pixel helpers shared by the engine and the city packs: sample 03's palette (46 colours, by index) and
// whole-pixel drawing on a low-res context. Use palette indices so every city stays in one family.
import type { Ctx } from './api';

export const PAL: string[] = ['101322','242038','33283f','42344e','534058','66506a','8b6a84','af7b91','d89698','eeb19c','f5d9b6','fff0ce','232a46','323b58','4b5876','67768d','83949a','a4b5ac','c6cbb5','223640','314950','416260','597977','80a09a','513044','713e56','99546b','bc6c80','df8690','f1aca8','734f46','996955','cb906c','f5b889','68558e','846bc0','b39dff','e1cbff','ae407c','ff79c6','ffd2e8','f8f8f2','9793a5','bdb0ae','58465e','1b1d30'].map((h: string) => '#' + h);
// handy indices (see /workspace/sling-art/03-16bit-astra.png): 0 deep navy, 1 near-black outline,
// 10-11 warm highlights, 12-18 slate blues, 19-23 teals/greens, 24-29 plums to pinks, 30-33 skin/browns,
// 34-38 lavenders (37 = the logo's #B39DFF), 39 pink #FF79C6, 40 light pink, 41 white #F8F8F2.

export function R(g: Ctx, x: number, y: number, w: number, h: number, i: number) {
  g.fillStyle = PAL[i]; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
export function P(g: Ctx, x: number, y: number, i: number) { R(g, x, y, 1, 1, i); }
export function L(g: Ctx, x: number, y: number, X: number, Y: number, i: number, w = 1) {
  const m = Math.max(1, Math.abs(X - x), Math.abs(Y - y));
  for (let j = 0; j <= m; j++) R(g, x + (X - x) * j / m, y + (Y - y) * j / m, w, w, i);
}
/** Filled ellipse, scanline by scanline. */
export function E(g: Ctx, x: number, y: number, w: number, h: number, i: number) {
  for (let j = -h; j <= h; j++) { const z = Math.floor(w * Math.sqrt(Math.max(0, 1 - (j * j) / (h * h)))); R(g, x - z, y + j, z * 2 + 1, 1, i); }
}
/** A filled polygon by scanlines (crisp). pts: x0,y0,x1,y1,... */
export function poly(g: Ctx, i: number, pts: number[]) {
  const ys = pts.filter((_, k) => k % 2 === 1); const y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  for (let y = y0; y < y1; y++) {
    const hits: number[] = [];
    for (let k = 0; k < pts.length; k += 2) {
      const j = (k + 2) % pts.length, ya = pts[k + 1], yb = pts[j + 1];
      if ((ya <= y + 0.5 && yb > y + 0.5) || (yb <= y + 0.5 && ya > y + 0.5)) hits.push(pts[k] + ((pts[j] - pts[k]) * (y + 0.5 - ya)) / (yb - ya));
    }
    hits.sort((a, b) => a - b);
    for (let k = 0; k + 1 < hits.length; k += 2) { const x = Math.ceil(hits[k] - 0.5); R(g, x, y, Math.ceil(hits[k + 1] - 0.5) - x, 1, i); }
  }
}
/** A sprite from rows of key letters (' ' transparent) and a key -> palette index map. */
export function sprite(g: Ctx, rows: string[], keys: Record<string, number>, x: number, y: number, flip = false) {
  const w = rows[0].length;
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const k = row[i]; if (k !== ' ' && keys[k] !== undefined) P(g, x + (flip ? w - 1 - i : i), y + j, keys[k]); } });
}
/** 2x2 ordered dither between two palette colours at strength u (0..1). */
export function dither(g: Ctx, x: number, y: number, w: number, h: number, a: number, b: number, u: number) {
  const B = [0, 2, 3, 1];
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) P(g, x + xx, y + yy, (B[((y + yy) & 1) * 2 + ((x + xx) & 1)] + 0.5) / 4 < u ? b : a);
}
/** Stable small hash for tile variants and scatter. */
export const hash = (x: number, y: number) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
