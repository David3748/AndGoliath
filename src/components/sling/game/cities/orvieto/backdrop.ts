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
  // late afternoon over the Paglia valley: a soft blue overhead warming through peach to the honey haze
  // around a low sun on the left; long streaks of cloud lit gold from below
  const lift = Math.round((LH - 180 - camY) * 0.05);
  const bands: [number, number][] = [[15, 0], [16, 22], [17, 40], [43, 56], [9, 72], [33, 92], [10, 108], [11, 128]];
  for (let i = 0; i < bands.length; i++) {
    const y0 = Math.max(0, bands[i][1] + lift), y1 = i + 1 < bands.length ? bands[i + 1][1] + lift : 180;
    if (y1 <= 0) continue;
    R(g, 0, y0, 320, Math.max(0, y1 - y0), bands[i][0]);
    if (i + 1 < bands.length && y1 > 4) { dither(g, 0, y1 - 4, 320, 2, bands[i][0], bands[i + 1][0], 0.25); dither(g, 0, y1 - 2, 320, 2, bands[i][0], bands[i + 1][0], 0.6); }
  }
  const sx = 64 - Math.round(camX * 0.02), sy = 112 + lift;
  for (const [rr, u] of [[40, 0.1], [26, 0.25], [16, 0.5]] as [number, number][]) for (let j = -rr; j <= rr; j++) { const w = Math.round(Math.sqrt(rr * rr - j * j) * 1.4); dither(g, sx - w, sy + j, w * 2, 1, 10, 11, u); }
  E(g, sx, sy, 11, 11, 11); E(g, sx, sy, 8, 8, 41); P(g, sx - 3, sy - 4, 11);
  for (let k = 0; k < 4; k++) {
    const cx = ((k * 137 + Math.floor(t * 1.2) - Math.round(camX * 0.03)) % 460 + 460) % 460 - 70, cy = 18 + k * 17 + lift, w = 50 + (k % 3) * 18;
    R(g, cx + 6, cy - 2, w - 22, 2, k < 2 ? 18 : 10); R(g, cx, cy, w, 3, k < 2 ? 17 : 43); R(g, cx + 4, cy + 3, w - 10, 1, k < 2 ? 43 : 9); R(g, cx + 10, cy + 4, w - 26, 1, 33);
  }
}

const hills: Layer = {
  parallax: 0.05, parallaxY: 0.04,
  paint(g, cx, cy, t) {
    // the Umbrian hills in three ridges of haze, the nearest with cypress rows, vines and farmhouses
    const base = 150 - cy + Math.round((LH - 180) * 0.04);
    const ridge = (wx: number, k: number) => 20 + Math.sin(wx * 0.011 + k) * 8 + Math.sin(wx * 0.027 + k * 2) * 4;
    for (const [k, col, off, lit] of [[0, 43, -18, 9], [1, 17, -4, 18], [2, 22, 10, 23]] as [number, number, number, number][]) {
      for (let x = 0; x < 320; x++) { const wx = x + cx * (1 + k * 0.6); const h = Math.round(ridge(wx, k)), hp = Math.round(ridge(wx - 1, k)); const yy = base + off - h; R(g, x, yy, 1, 200, col); if (h >= hp) R(g, x, yy, 1, 2, lit); }
      if (k === 2) for (let row = 0; row < 5; row++) for (let x = (row * 3) % 6; x < 320; x += 6) { const wx = x + cx * 2.2; const yy = base + off - Math.round(ridge(wx, k)) + 8 + row * 5; P(g, x, yy, 21); P(g, x + 1, yy, 21); }
      if (k === 1) dither(g, 0, base + off + 4, 320, 30, col, 22, 0.12);
    }
    for (let k = 0; k < 30; k++) { const wx = k * 53, x = ((wx - cx * 2.2) % 1590 + 1590) % 1590 - 30; if (x < -5 || x > 325) continue; const y = base + 10 - Math.round(ridge(x + cx * 2.2, 2)); for (let j = 0; j < 9; j++) { const w = j > 1 && j < 7 ? 3 : 1; R(g, x - (w > 1 ? 1 : 0), y - j, w, 1, 20); } P(g, x - 1, y - 5, 21); if (hash(k, 1) < 0.35) { R(g, x + 6, y - 5, 9, 5, 43); R(g, x + 6, y - 5, 2, 5, 11); R(g, x + 5, y - 7, 11, 2, 26); P(g, x + 10, y - 3, 1); } }
    for (let k = 0; k < 5; k++) { const a = t * 0.6 + k * 1.3; const x = Math.round(((k * 70 + t * 9) % 360) - 20 + Math.sin(a) * 10), y = Math.round(50 + k * 8 + Math.cos(a) * 5 - cy * 0.1); P(g, x, y, 1); P(g, x - 1, y - (Math.floor(t * 8 + k) % 2), 1); P(g, x + 1, y - (Math.floor(t * 8 + k) % 2), 1); }
  },
};

// The rock and the town on it, seen across the valley in haze: a band of striated tufa cliff lit from the
// left, the houses along its rim, the Duomo's three gables with their gold glints and its campanile,
// the Torre del Moro; olive groves on the talus below. Climbing, it sinks behind the play band.
const town: Layer = {
  parallax: 0.15, parallaxY: 0.3,
  paint(g, cx, cy, t) {
    const rim = 70 - cy + Math.round((LH - 180) * 0.3);
    if (rim > 200) return;
    const L0 = -40 - cx, L1 = 860 - cx;
    // olive groves on the talus, then the valley
    R(g, 0, rim + 40, 320, 200, 22); dither(g, 0, rim + 40, 320, 4, 32, 22, 0.4);
    for (let k = 0; k < 80; k++) { const x = ((k * 23 - Math.round(cx * 1.3)) % 1840 + 1840) % 1840 - 20, yy = rim + 48 + (k % 5) * 7; E(g, x, yy, 3, 2, 21); P(g, x - 1, yy - 1, 23); P(g, x, yy + 2, 20); }
    // the cliff: vertical fissures, lit faces left of each, shadowed niches
    const x0 = Math.max(0, L0), x1 = Math.min(320, L1);
    for (let x = x0; x < x1; x++) {
      const wx = x + cx, col = Math.floor(wx / 7), f = hash(col, 1);
      const c = wx % 7 === 0 ? 31 : wx % 7 < 2 && f < 0.6 ? 33 : f < 0.25 ? 31 : 32;
      const top = rim - (hash(Math.floor(wx / 3), 4) < 0.15 ? 1 : 0), bot = rim + 40 + Math.round(Math.sin(wx * 0.07) * 3);
      R(g, x, top, 1, bot - top, c);
    }
    dither(g, x0, rim + 26, x1 - x0, 16, 32, 31, 0.3);
    for (let k = 0; k < 30; k++) { const x = ((k * 29 + 13) - cx); if (x < x0 || x > x1 - 4) continue; R(g, x, rim + 10 + (k % 3) * 8, 3, 4, 30); P(g, x, rim + 10 + (k % 3) * 8, 31); }
    // houses along the rim: tufa walls, coppi roofs, windows catching the sun
    for (let k = 0; k * 11 < 900; k++) {
      const hx = -40 + k * 11 - cx; if (hx < -12 || hx > 320) continue;
      const h = 6 + Math.floor(hash(k, 7) * 10), c = hash(k, 9) < 0.5 ? 32 : 43;
      R(g, hx, rim - h, 11, h, c); R(g, hx, rim - h, 2, h, c === 32 ? 33 : 11); R(g, hx - 1, rim - h - 2, 13, 2, 26); R(g, hx - 1, rim - h - 2, 13, 1, 27);
      if (h > 9) { P(g, hx + 4, rim - h + 3, 30); P(g, hx + 8, rim - h + 3, 30); }
    }
    // the Duomo: travertine and basalt flank, three gables with gold, the rose, the campanile
    const dx = 600 - cx; if (dx > -80 && dx < 420) {
      for (let b = 0; b < 30; b += 3) R(g, dx + 26, rim - 30 + b, 58, 2, b % 6 ? 43 : 14);
      R(g, dx + 26, rim - 31, 58, 1, 11); poly(g, 26, [dx + 24, rim - 31, dx + 55, rim - 42, dx + 86, rim - 31]);
      R(g, dx - 30, rim - 40, 56, 40, 43); R(g, dx - 30, rim - 40, 3, 40, 11);
      for (const [o, h] of [[-19, 18], [0, 30], [19, 18]] as [number, number][]) { poly(g, 43, [dx + o - 9, rim - 40, dx + o, rim - 40 - h, dx + o + 9, rim - 40]); poly(g, 33, [dx + o - 5, rim - 41, dx + o, rim - 37 - h, dx + o + 5, rim - 41]); if ((Math.floor(t * 1.5) + o) % 4 === 0) P(g, dx + o, rim - 34 - h, 11); }
      for (const o of [-28, -10, 10, 26]) { R(g, dx + o, rim - 52, 2, 52, 41); P(g, dx + o, rim - 54, 41); }
      E(g, dx - 2, rim - 26, 5, 5, 42); E(g, dx - 2, rim - 26, 3, 3, 14); P(g, dx - 2, rim - 26, 10);
      for (const o of [-20, 0, 18]) { R(g, dx + o - 3, rim - 12, 6, 12, 14); P(g, dx + o - 3, rim - 13, 33); }
      R(g, dx + 78, rim - 64, 8, 34, 43); R(g, dx + 78, rim - 64, 2, 34, 11); R(g, dx + 80, rim - 58, 4, 5, 14); poly(g, 26, [dx + 77, rim - 64, dx + 82, rim - 76, dx + 87, rim - 64]);
    }
    // the Torre del Moro over the Corso
    const mx = 420 - cx; if (mx > -20 && mx < 340) { R(g, mx, rim - 58, 9, 58, 32); R(g, mx, rim - 58, 2, 58, 33); R(g, mx + 7, rim - 58, 2, 58, 31); R(g, mx - 1, rim - 62, 11, 4, 31); R(g, mx + 2, rim - 68, 5, 6, 30); P(g, mx + 4, rim - 70, 1); E(g, mx + 4, rim - 46, 2, 2, 41); }
    // haze over the far town
    dither(g, Math.max(0, L0), rim + 30, Math.min(320, L1) - Math.max(0, L0), 10, 22, 17, 0.15);
  },
};

// Near the play band in town: the street's own houses at half speed, tufa fronts in shade with green
// shutters, coppi eaves, arched doors, pots of geraniums and a line of washing; a bell tower now and then.
const street: Layer = {
  parallax: 0.5, parallaxY: 1,
  paint(g, cx, cy, t) {
    const base = 33 * 16 - cy; if (base < -10 || base > 320) return;
    for (let k = 0; k < 40; k++) {
      const w = 34 + Math.floor(hash(k, 3) * 26), hx0 = 420 + k * 34 + Math.floor(hash(k, 5) * 6);
      if (hx0 > 1430) break;
      const hx = hx0 - cx; if (hx > 330 || hx + w < -10) continue;
      const h = 46 + Math.floor(hash(k, 4) * 40) + (k % 7 === 3 ? 34 : 0), top = base - h, tower = k % 7 === 3;
      const c = hash(k, 6) < 0.3 ? 30 : 31;
      R(g, hx, top, w, h, c); dither(g, hx, top + h - 18, w, 18, c, 30, 0.25); R(g, hx, top, 2, h, c === 31 ? 32 : 31); R(g, hx + w - 2, top, 2, h, c === 31 ? 30 : 24);
      for (let b = top + 7; b < base; b += 7) for (let a = hx + ((b >> 3) & 1) * 5; a < hx + w - 3; a += 10) R(g, a, b, 6, 1, c === 31 ? 30 : 24);
      if (tower) { for (let b = 0; b < 3; b++) { R(g, hx + 8 + b * 8, top + 6, 5, 9, 1); poly(g, 1, [hx + 8 + b * 8, top + 6, hx + 10 + b * 8, top + 3, hx + 13 + b * 8, top + 6]); } if (Math.floor(t * 0.5 + k) % 3 === 0) P(g, hx + 18, top + 10, 10); R(g, hx - 1, top - 2, w + 2, 2, 31); }
      else { R(g, hx - 2, top - 3, w + 4, 3, 26); R(g, hx - 2, top - 3, w + 4, 1, 27); R(g, hx - 1, top, w + 2, 1, 25); for (let a = hx; a < hx + w; a += 4) P(g, a, top - 2, 25); }
      for (let fl = 0; fl < Math.floor((h - 26) / 18); fl++) for (let wx = hx + 6; wx < hx + w - 10; wx += 13) {
        const wy = top + 8 + fl * 18; const open = hash(wx + k, fl) < 0.35;
        R(g, wx, wy, 8, 11, 1); if (open) { R(g, wx - 3, wy, 3, 11, 20); R(g, wx + 8, wy, 3, 11, 20); P(g, wx + 3, wy + 4, 10); } else { R(g, wx, wy, 8, 11, 20); R(g, wx + 4, wy, 1, 11, 19); for (let b = 1; b < 11; b += 2) R(g, wx, wy + b, 8, 1, 19); }
        R(g, wx - 1, wy + 11, 10, 1, 43);
        if (hash(wx, fl + k) < 0.3) { R(g, wx, wy + 12, 8, 2, 30); P(g, wx + 1, wy + 11, 27); P(g, wx + 4, wy + 10, 26); P(g, wx + 6, wy + 11, 27); R(g, wx, wy + 11, 8, 1, 21); }
      }
      const dxp = hx + Math.floor(w / 2) - 5; R(g, dxp, base - 15, 10, 15, 1); E(g, dxp + 5, base - 15, 5, 4, 1); R(g, dxp - 1, base - 16, 12, 1, c === 31 ? 32 : 31);
      if (k % 5 === 1) { const y0 = top + 20; for (let a = 0; a < 34; a++) P(g, hx + w - 4 + a, y0 + Math.round(Math.sin(a / 34 * Math.PI) * 4), 2); for (let q = 0; q < 4; q++) { const qx = hx + w + 2 + q * 8, qy = y0 + 2 + Math.round(Math.sin((qx - hx - w + 4) / 34 * Math.PI) * 4); const sw = Math.round(Math.sin(t * 2 + q) * 1); R(g, qx + sw, qy, 4, 5, [41, 10, 15, 27][q]); } }
    }
  },
};

const world: Layer = {
  parallax: 1, parallaxY: 1,
  paint(g, cx, cy, t) {
    for (const b of bigArt) { const x = b.x - cx, y = b.y - cy; if (x > -320 && x < 320 && y > -384 && y < 180) paintDecor(g, b.name, x, y, t); }
  },
};
export const layers: Layer[] = [hills, town, street, world];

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
