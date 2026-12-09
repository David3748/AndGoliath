// Rome at the end of the day: an orange-to-plum sky going out like a lamp, starlings in murmuration over
// the rooftops (the city's own weather), the skyline of domes with St Peter's far off and the Vittoriano
// (the "wedding cake") gleaming too white, umbrella pines, and near, the Forum's broken walls.
import type { Ctx, Layer } from '../../api';
import { R, P, E, poly, dither, hash } from '../../pix';
import { bigArt, map } from './map';
import { paintTile } from './tiles';
import { paintDecor } from './decor';

const LH = 56 * 16;

export function sky(g: Ctx, t: number, camX: number, camY: number) {
  const lift = Math.round((LH - 180 - camY) * 0.05);
  const bands: [number, number][] = [[3, 0], [4, 26], [5, 50], [6, 72], [7, 92], [8, 112], [9, 132], [33, 152]];
  for (let i = 0; i < bands.length; i++) {
    const y0 = Math.max(0, bands[i][1] + lift), y1 = i + 1 < bands.length ? bands[i + 1][1] + lift : 180;
    if (y1 <= 0) continue;
    R(g, 0, y0, 320, Math.max(0, y1 - y0), bands[i][0]);
    if (i + 1 < bands.length && y1 > 3) dither(g, 0, y1 - 3, 320, 3, bands[i][0], bands[i + 1][0], 0.5);
  }
  for (let k = 0; k < 18; k++) { const sx = (k * 71) % 320, sy = (k * 37) % 50 + lift - 10; if (sy > 0 && (Math.floor(t * 2) + k) % 7) P(g, sx, sy, 37); }
  // the murmuration: a shape that breathes, made of a few hundred dots
  const mx = 200 + Math.sin(t * 0.13) * 50 - camX * 0.04, my = 44 + lift + Math.sin(t * 0.21) * 10;
  for (let k = 0; k < 160; k++) {
    const a = k * 2.399, rr = Math.sqrt(k) * 2.6;
    const px = mx + Math.cos(a + t * 0.3) * rr * (1.6 + Math.sin(t * 0.5) * 0.5), py = my + Math.sin(a) * rr * (0.6 + Math.cos(t * 0.4) * 0.25);
    P(g, Math.round(px), Math.round(py), 2);
  }
}

const skyline: Layer = {
  parallax: 0.08, parallaxY: 0.06,
  paint(g, cx, cy) {
    const base = 150 - cy + Math.round((LH - 180) * 0.06);
    const col = 25, lit = 26;
    for (let k = 0; k < 80; k++) { const x = k * 12 - (cx % 12); const h = 8 + Math.floor(hash(k + Math.floor(cx / 12), 3) * 10); R(g, x, base - h, 12, 200, col); R(g, x, base - h, 12, 1, lit); }
    // St Peter's, far off (the review's other target), and a scatter of church domes
    const sp = 900 - cx; if (sp > -60 && sp < 380) { R(g, sp - 30, base - 30, 60, 30, col); for (let j = 0; j < 30; j++) { const w = Math.round(22 * Math.sqrt(1 - (j / 30) ** 2)); R(g, sp - w, base - 30 - j, w * 2, 1, col); } R(g, sp - 3, base - 66, 6, 8, col); R(g, sp - 1, base - 72, 2, 6, col); P(g, sp, base - 74, 10); }
    for (const [wx, s] of [[150, 10], [420, 8], [640, 12], [1150, 9]]) { const x = wx - cx; if (x < -20 || x > 340) continue; R(g, x - s, base - 22, s * 2, 22, col); for (let j = 0; j < s; j++) { const w = Math.round(s * Math.sqrt(1 - (j / s) ** 2)); R(g, x - w, base - 22 - j, w * 2, 1, col); } R(g, x - 1, base - 22 - s - 4, 2, 4, col); }
    // the Vittoriano, too white
    const vx = 300 - cx; if (vx > -80 && vx < 400) { R(g, vx - 50, base - 36, 100, 36, 18); for (let k = 0; k < 14; k++) R(g, vx - 46 + k * 7, base - 34, 2, 24, 43); R(g, vx - 52, base - 40, 104, 4, 41); for (const s of [-1, 1]) { R(g, vx + s * 44 - 4, base - 54, 8, 14, 18); P(g, vx + s * 44, base - 56, 33); } }
  },
};

// Umbrella pines and the broken walls of the Forum, nearer
const pines: Layer = {
  parallax: 0.3, parallaxY: 0.3,
  paint(g, cx, cy, t) {
    const base = 150 - cy + Math.round((LH - 180) * 0.3);
    if (base < -30) return;
    for (let k = 0; k < 40; k++) {
      const wx = k * 70 + Math.floor(hash(k, 4) * 30), x = wx - cx; if (x < -40 || x > 360) continue;
      if (hash(k, 9) < 0.55) {
        const h = 40 + Math.floor(hash(k, 2) * 16); R(g, x, base - h, 2, h, 24);
        const sway = Math.round(Math.sin(t * 0.7 + k) * 1);
        E(g, x + 1 + sway, base - h - 4, 18, 6, 19); E(g, x - 3 + sway, base - h - 7, 12, 4, 20); for (let a = -14; a < 16; a += 4) P(g, x + a + sway, base - h - 9 + Math.abs(a) / 5, 21);
      } else {
        const h = 26 + Math.floor(hash(k, 5) * 20), w = 30 + Math.floor(hash(k, 6) * 20);
        poly(g, 26, [x, base, x, base - h, x + 6, base - h - 4, x + 12, base - h + 2, x + w * 0.6, base - h - 8, x + w, base - h + 6, x + w, base]);
        for (let j = base - h + 8; j < base; j += 9) R(g, x + 4, j, w - 8, 4, 25);
      }
    }
  },
};

const world: Layer = {
  parallax: 1, parallaxY: 1,
  paint(g, cx, cy, t) { for (const b of bigArt) { const x = b.x - cx, y = b.y - cy; if (x > -360 && x < 520 && y > -400 && y < 560) paintDecor(g, b.name, x, y, t); } },
};
export const layers: Layer[] = [skyline, pines, world];

// The foreground hides the Colosseum's walled-up arch (a stone behind it); only a hairline crack shows
const fakeLayer: Layer = {
  parallax: 1, parallaxY: 1,
  paint(g, cx, cy, t) {
    const tx0 = Math.floor(cx / 16), ty0 = Math.floor(cy / 16);
    for (let ty = ty0; ty <= ty0 + 12; ty++) for (let tx = tx0; tx <= tx0 + 20; tx++) {
      const ch = map[ty]?.[tx];
      if (ch !== 'f' && !(ch === 'o' && (map[ty]?.[tx - 1] === 'f' || map[ty]?.[tx + 1] === 'f'))) continue;
      paintTile(g, 'ruin', tx * 16 - cx, ty * 16 - cy, t, { u: true, d: true, l: tx > 0, r: true, ul: false, ur: false, dl: false, dr: false, variant: (tx * 3 + ty) % 4 === 2 ? 0 : (tx * 3 + ty) % 4 });
      if (map[ty]?.[tx + 1] !== 'f' && map[ty]?.[tx + 1] !== 'o') { const x = tx * 16 - cx + 14, y = ty * 16 - cy; P(g, x, y + 2, 1); P(g, x + 1, y + 4, 1); P(g, x, y + 6, 1); P(g, x + 1, y + 9, 1); }
    }
  },
};
export const fore: Layer[] = [fakeLayer];
