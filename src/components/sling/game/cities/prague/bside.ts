// The B-side, inside the Orloj, drawn like an old photograph: sepia, a vignette, the great wheels of
// the 1410 movement turning behind the swapping cogs, the pendulum's shadow.
import type { Ctx } from '../../api';
import { R, P, E, L, hash } from '../../pix';

function wheel(g: Ctx, cx: number, cy: number, r: number, teeth: number, a: number, c: number, d: number) {
  for (let k = 0; k < teeth; k++) { const u = a + (k / teeth) * Math.PI * 2; R(g, cx + Math.cos(u) * (r + 2) - 1, cy + Math.sin(u) * (r + 2) - 1, 3, 3, c); }
  for (let u = 0; u < Math.PI * 2; u += 0.02) { P(g, cx + Math.cos(u) * r, cy + Math.sin(u) * r, c); P(g, cx + Math.cos(u) * (r - 1), cy + Math.sin(u) * (r - 1), d); }
  for (let k = 0; k < 4; k++) { const u = a + (k / 4) * Math.PI * 2; L(g, cx, cy, cx + Math.cos(u) * r, cy + Math.sin(u) * r, d); }
  E(g, cx, cy, 3, 3, c);
}
export function orlojSky(g: Ctx, t: number) {
  R(g, 0, 0, 320, 180, 30);
  for (let j = 0; j < 180; j += 6) R(g, 0, j, 320, 1, 24);
  wheel(g, 70, 70, 46, 28, t * 0.3, 31, 24);
  wheel(g, 150, 40, 22, 14, -t * 0.62, 31, 24);
  wheel(g, 250, 90, 58, 34, t * 0.24, 31, 24);
  wheel(g, 200, 150, 18, 12, -t * 0.8, 32, 24);
  // dust in the shafts of light from the louvres
  for (let k = 0; k < 24; k++) { const x = (hash(k, 1) * 320 + t * 3) % 320, y = (hash(k, 2) * 180 + Math.sin(t + k) * 6 + 180) % 180; P(g, x, y, 33); }
  g.save(); g.globalAlpha = 0.12; for (let k = 0; k < 3; k++) { const x0 = 40 + k * 110; for (let j = 0; j < 180; j++) R(g, x0 + j * 0.35, j, 18, 1, 10); } g.restore();
  // vignette like an old print, with the speckle and scratches of an old plate (rasterized once)
  if (!vig) {
    vig = document.createElement('canvas'); vig.width = 320; vig.height = 180; const c = vig.getContext('2d')!;
    for (let j = 0; j < 180; j++) for (let i = 0; i < 320; i += 1) { const dx = (i - 160) / 160, dy = (j - 90) / 90; const d = dx * dx + dy * dy; if (d > 1.05 && ((i + j) & 1) === 0) P(c, i, j, 24); if (d > 1.4) P(c, i, j, 1); }
    for (let k = 0; k < 60; k++) P(c, hash(k, 7) * 320, hash(k, 8) * 180, k % 3 ? 24 : 10);
    for (let k = 0; k < 3; k++) { const x = 40 + hash(k, 9) * 240; for (let j = 0; j < 180; j += 1) if (hash(k, j) < 0.8) P(c, x + Math.round(Math.sin(j / 30 + k) * 2), j, 31); }
  }
  g.drawImage(vig, 0, 0);
  // the plate flickers, as an old film does
  if (Math.floor(t * 12) % 23 === 0) { g.save(); g.globalAlpha = 0.08; R(g, 0, 0, 320, 180, 10); g.restore(); }
}
let vig: HTMLCanvasElement | null = null;
