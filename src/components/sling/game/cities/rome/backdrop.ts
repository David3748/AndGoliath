// Rome at the end of the day: an orange-to-plum sky going out like a lamp, starlings in murmuration over
// the rooftops (the city's own weather), the skyline of domes with St Peter's far off and the Vittoriano
// (the "wedding cake") gleaming too white, umbrella pines, and near, the Forum's broken walls.
import type { Ctx, Layer } from '../../api';
import { R, P, E, L, poly, dither, hash } from '../../pix';
import { bigArt, map } from './map';
import { paintTile } from './tiles';
import { paintDecor } from './decor';

const LH = 56 * 16;

export function sky(g: Ctx, t: number, camX: number, camY: number) {
  const lift = Math.round((LH - 180 - camY) * 0.05);
  const bands: [number, number][] = [[3, 0], [4, 26], [5, 50], [6, 72], [7, 92], [8, 112], [9, 132], [33, 152]];
  for (let i = 0; i < bands.length; i++) {
    const y0 = i === 0 ? 0 : Math.max(0, bands[i][1] + lift), y1 = i + 1 < bands.length ? bands[i + 1][1] + lift : 180;
    if (y1 <= 0) continue;
    R(g, 0, y0, 320, Math.max(0, y1 - y0), bands[i][0]);
    if (i + 1 < bands.length && y1 > 3) dither(g, 0, y1 - 3, 320, 3, bands[i][0], bands[i + 1][0], 0.5);
  }
  for (let k = 0; k < 18; k++) { const sx = (k * 71) % 320, sy = (k * 37) % 50 + lift - 10; if (sy > 0 && (Math.floor(t * 2) + k) % 7) P(g, sx, sy, 37); }
  // the sun going down behind the domes, low on the left: a disc, a halo, light catching the clouds
  const sx = 64 - Math.round(camX * 0.02) % 40, sy = 146 + lift;
  for (let j = -22; j <= 22; j++) { const w = Math.round(Math.sqrt(484 - j * j)); if (sy + j > 0) dither(g, sx - w, sy + j, w * 2, 1, j < 0 ? 9 : 33, 10, 0.3); }
  for (let j = -10; j <= 10; j++) { const w = Math.round(Math.sqrt(100 - j * j)); R(g, sx - w, sy + j, w * 2, 1, j < -4 ? 11 : 10); }
  // long thin clouds, their bellies lit from the sun below-left
  for (let k = 0; k < 7; k++) {
    const w = 50 + Math.floor(hash(k, 1) * 70), cy = 40 + k * 14 + lift, cx = ((k * 97 + t * (1 + k * 0.3) - camX * 0.03) % 440 + 440) % 440 - 60;
    if (cy < -4 || cy > 176) continue;
    R(g, cx, cy, w, 2, k < 3 ? 5 : 7); R(g, cx + 6, cy - 1, w - 16, 1, k < 3 ? 5 : 7); R(g, cx + 4, cy + 2, w - 12, 1, k < 3 ? 7 : 9);
    dither(g, cx - 6, cy, 6, 2, k < 3 ? 5 : 7, k < 3 ? 4 : 6, 0.5);
  }
  // the murmuration: a shape that breathes, made of a few hundred dots
  const mx = 200 + Math.sin(t * 0.13) * 50 - camX * 0.04, my = 44 + lift + Math.sin(t * 0.21) * 10;
  for (let k = 0; k < 160; k++) {
    const a = k * 2.399, rr = Math.sqrt(k) * 2.6;
    const px = mx + Math.cos(a + t * 0.3) * rr * (1.6 + Math.sin(t * 0.5) * 0.5), py = my + Math.sin(a) * rr * (0.6 + Math.cos(t * 0.4) * 0.25);
    P(g, Math.round(px), Math.round(py), 2);
  }
}

// a dome in silhouette: drum, cap, lantern; lit on its left shoulder
function dome(g: Ctx, x: number, base: number, s: number, col: number, lit: number, drum = 0.9) {
  const dh = Math.round(s * drum);
  R(g, x - s, base - dh, s * 2, dh + 2, col);
  for (let k = 0; k < 4; k++) R(g, x - s + 2 + k * Math.round(s / 2), base - dh + 2, 1, dh - 4, lit);
  R(g, x - s - 2, base - dh - 2, s * 2 + 4, 2, col);
  for (let j = 0; j < s; j++) { const w = Math.round(s * Math.sqrt(1 - (j / s) ** 2)); R(g, x - w, base - dh - 2 - j, w * 2, 1, col); if (j < s * 0.8) P(g, x - w, base - dh - 2 - j, lit); }
  for (let k = -2; k <= 2; k++) { const a = Math.round(k * s * 0.35); L(g, x + a, base - dh - 3, x + Math.round(a * 0.3), base - dh - s, lit); }
  R(g, x - 2, base - dh - s - 6, 4, 6, col); R(g, x - 1, base - dh - s - 9, 2, 3, col); P(g, x, base - dh - s - 10, lit);
}

const skyline: Layer = {
  parallax: 0.08, parallaxY: 0.06,
  paint(g, cx, cy, t) {
    const base = 148 + Math.round((43 - cy) * 0.2);
    const col = 25, lit = 26, far = 7;
    // a far, hazier band first: the hills beyond (the Janiculum, Monte Mario) with tiny pines
    for (let x = 0; x < 320; x++) { const wx = x + cx * 0.6; const h = 18 + Math.round(Math.sin(wx * 0.013) * 7 + Math.sin(wx * 0.041) * 3); R(g, x, base - h - 10, 1, h + 10, far); if (Math.floor(wx) % 23 === 0) { R(g, x - 2, base - h - 13, 5, 2, 6); R(g, x, base - h - 11, 1, 2, 6); } }
    dither(g, 0, base - 12, 320, 4, far, col, 0.5);
    // roofs of the centro storico: tiled roofs, altane, campanili; lit windows come on one by one
    for (let k = 0; k < 40; k++) {
      const kk = k + Math.floor(cx / 12), x = k * 12 - (cx % 12) - 12; const h = 10 + Math.floor(hash(kk, 3) * 12);
      R(g, x, base - h, 12, 200, col); R(g, x, base - h, 12, 1, lit); R(g, x, base - h, 1, h, lit);
      if (hash(kk, 7) < 0.18) { R(g, x + 3, base - h - 14, 6, 14, col); R(g, x + 3, base - h - 14, 1, 14, lit); R(g, x + 4, base - h - 11, 2, 3, 1); poly(g, col, [x + 2, base - h - 14, x + 6, base - h - 19, x + 10, base - h - 14]); }
      for (let w = 0; w < 3; w++) { const on = hash(kk, w + 11) < 0.5 && (Math.floor(t * 0.5 + hash(kk, w) * 20) % 9) > 1; if (on) P(g, x + 2 + w * 4, base - h + 4 + (w % 2) * 3, hash(kk, w) < 0.3 ? 11 : 10); }
    }
    // St Peter's, far off over the river (the review's other target), and a scatter of church domes
    const sp = 900 - cx; if (sp > -70 && sp < 390) {
      R(g, sp - 34, base - 28, 68, 28, col); R(g, sp - 34, base - 28, 68, 1, lit); for (let k = 0; k < 8; k++) R(g, sp - 30 + k * 8, base - 26, 1, 20, lit);
      dome(g, sp, base - 28, 22, col, lit, 0.7); dome(g, sp - 30, base - 28, 6, col, lit); dome(g, sp + 30, base - 28, 6, col, lit);
    }
    for (const [wx, sz] of [[150, 10], [420, 8], [640, 12], [1150, 9], [1400, 11], [1700, 8]]) { const x = wx - cx; if (x < -20 || x > 340) continue; R(g, x - sz - 4, base - 16, sz * 2 + 8, 16, col); dome(g, x, base - 16, sz, col, lit); }
    // the Vittoriano, too white: colonnade, the two quadrigas, the sun catching it
    const vx = 300 - cx; if (vx > -80 && vx < 400) {
      R(g, vx - 52, base - 36, 104, 36, 43); R(g, vx - 52, base - 36, 104, 2, 41); R(g, vx + 40, base - 36, 12, 36, 42);
      for (let k = 0; k < 15; k++) { R(g, vx - 48 + k * 7, base - 33, 3, 22, 41); R(g, vx - 46 + k * 7, base - 33, 1, 22, 42); }
      R(g, vx - 54, base - 40, 108, 4, 41); R(g, vx - 56, base - 10, 112, 10, 42); for (let k = 0; k < 6; k++) R(g, vx - 56 + k * 3, base - 10 + k * 2, 112 - k * 6, 1, 43);
      for (const sgn of [-1, 1]) { const qx = vx + sgn * 44; R(g, qx - 5, base - 52, 10, 12, 43); R(g, qx - 5, base - 52, 2, 12, 41); R(g, qx - 4, base - 57, 8, 5, 31); P(g, qx - 3, base - 59, 32); P(g, qx + 2, base - 59, 32); P(g, qx, base - 60, 33); }
    }
    dither(g, 0, base - 4, 320, 6, col, 8, 0.25);
  },
};

// Umbrella pines, cypresses and the broken arches of an aqueduct, nearer; a warm haze at their feet
const pines: Layer = {
  parallax: 0.3, parallaxY: 0.3,
  paint(g, cx, cy, t) {
    const base = 160 + Math.round((215 - cy) * 0.1);
    if (base > 220) return;
    // the aqueduct's arches (brick, lit on the left), in broken runs; the sky shows through the openings
    const ax0 = Math.floor((cx - 40) / 30);
    for (let k = ax0; k < ax0 + 13; k++) {
      if (hash(Math.floor(k / 4), 21) < 0.45) continue;
      const x = k * 30 - cx, top = base - 44 + (k % 4 === 3 ? 10 : 0) + Math.floor(hash(k, 22) * 3), os = base - 26;
      R(g, x, top, 30, os - top, 24); R(g, x, top, 30, 1, 25);
      for (let j = top + 4; j < os; j += 4) R(g, x, j, 30, 1, 1);
      for (let j = 0; j < 11; j++) { const w = Math.round(11 * Math.sqrt(1 - (j / 11) ** 2)); R(g, x + 15 - w, os - j, w * 2, 1 + (j === 0 ? 1 : 0), 8); }
      dither(g, x + 4, os - 11, 22, 4, 8, 24, 0.3);
      R(g, x, os, 4, base - os + 4, 24); R(g, x + 26, os, 4, base - os + 4, 24); R(g, x, os, 1, base - os, 25); R(g, x + 26, os, 1, base - os, 25);
      R(g, x + 4, os + 1, 22, base - os + 3, 8); dither(g, x + 4, base - 8, 22, 12, 8, 9, 0.35);
    }
    for (let k = 0; k < 44; k++) {
      const wx = k * 64 + Math.floor(hash(k, 4) * 30), x = wx - cx; if (x < -50 || x > 370) continue;
      const kind = hash(k, 9);
      if (kind < 0.55) {
        // an umbrella pine: a bare leaning trunk and a flat cloud of a crown, lit from above-left
        const h = 52 + Math.floor(hash(k, 2) * 18), lean = hash(k, 3) < 0.5 ? -1 : 1;
        const sway = Math.round(Math.sin(t * 0.7 + k) * 1);
        for (let j = 0; j < h; j++) { const ox = Math.round((j / h) ** 2 * 8 * lean); R(g, x + ox, base - j, 3, 1, 30); P(g, x + ox, base - j, 31); }
        const tx = x + 8 * lean + sway, ty = base - h;
        L(g, x + Math.round(6 * lean), ty + 10, tx - 12, ty + 2, 30); L(g, x + Math.round(6 * lean), ty + 10, tx + 12, ty + 2, 30);
        E(g, tx, ty, 26, 7, 19); E(g, tx - 6, ty - 3, 18, 5, 20); E(g, tx + 8, ty - 2, 14, 4, 20);
        for (let a = -24; a < 24; a += 3) { P(g, tx + a, ty - 5 + Math.round(Math.abs(a) / 6) + ((a + k) % 2), a < 4 ? 22 : 21); }
        dither(g, tx - 24, ty + 3, 48, 4, 19, 1, 0.45);
      } else if (kind < 0.8) {
        // a cypress, a dark flame
        const h = 40 + Math.floor(hash(k, 5) * 20);
        for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round(5 * Math.sin(Math.PI * Math.min(1, (j + 4) / (h * 0.75))) * (1 - j / h * 0.5))); R(g, x - w, base - j, w * 2, 1, 19); if (j % 3 === 0) P(g, x - w, base - j, 20); }
      } else {
        // a broken wall, brick with a travertine course
        const h = 26 + Math.floor(hash(k, 5) * 20), w = 30 + Math.floor(hash(k, 6) * 20);
        poly(g, 24, [x, base, x, base - h, x + 6, base - h - 4, x + 12, base - h + 2, x + w * 0.6, base - h - 8, x + w, base - h + 6, x + w, base]);
        R(g, x, base - h + 8, w, 2, 26); R(g, x, base - h, 1, h, 25);
        for (let j = base - h + 12; j < base; j += 5) R(g, x + 2, j, w - 4, 1, 1);
      }
    }
    dither(g, 0, base - 6, 320, 8, 24, 8, 0.2);
    R(g, 0, base + 2, 320, 180, 24); dither(g, 0, base + 2, 320, 3, 24, 1, 0.4);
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
