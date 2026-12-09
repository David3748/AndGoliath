// Florence at the golden hour: a mauve-to-apricot sky with the sun low over the Arno, shafts of light,
// swifts wheeling; far off the hills of Fiesole with cypresses and villas; the city's skyline (the dome,
// Giotto's campanile, the Palazzo Vecchio's tower, Santa Croce, Orsanmichele) in rose silhouette; and
// near, the Lungarno's palazzi with lit windows over the river. Climbing, the near city sinks away and
// the far hills open up. The foreground layer hides the fake walls (only their hairline cracks show).
import type { Ctx, Layer } from '../../api';
import { R, P, E, poly, dither, hash } from '../../pix';
import { map, bigArt } from './map';
import { paintDecor } from './decor';
import { paintTile } from './tiles';

const LH = 53 * 16; // level height, px

export function sky(g: Ctx, t: number, camX: number, camY: number) {
  // bands from mauve at the zenith to apricot at the horizon, dithered seams; they shift with height
  const lift = Math.round((LH - 180 - camY) * 0.06);
  const bands: [number, number][] = [[6, 0], [7, 34], [8, 62], [29, 88], [9, 108], [10, 130], [11, 152]];
  for (let i = 0; i < bands.length; i++) {
    const y0 = Math.max(0, bands[i][1] + lift), y1 = i + 1 < bands.length ? bands[i + 1][1] + lift : 180;
    if (y1 <= 0) continue;
    R(g, 0, y0, 320, Math.max(0, y1 - y0), bands[i][0]);
    if (i + 1 < bands.length && y1 > 3) dither(g, 0, y1 - 3, 320, 3, bands[i][0], bands[i + 1][0], 0.5);
  }
  // the sun, low and to the west (right), and its shafts through the haze
  const sx = 262 - Math.round(camX * 0.02), sy = 150 + lift;
  E(g, sx, sy, 15, 15, 10); E(g, sx, sy, 12, 12, 11); E(g, sx - 3, sy - 3, 5, 5, 41);
  // a soft glow around it
  dither(g, sx - 34, sy - 22, 68, 30, 10, 11, 0.08);
  // thin cloud bars, lit from below
  for (let k = 0; k < 4; k++) {
    const cx = ((k * 97 + Math.floor(t * 2) - Math.round(camX * 0.03)) % 420 + 420) % 420 - 60, cy = 30 + k * 17 + lift;
    R(g, cx, cy, 46 + k * 8, 2, 8); R(g, cx + 6, cy + 2, 30 + k * 6, 1, 9); R(g, cx + 10, cy - 1, 18, 1, 7);
  }
}

// a deterministic swift's flight: two short wing strokes
function swift(g: Ctx, x: number, y: number, ph: number) {
  const up = Math.floor(ph) % 2 === 0;
  P(g, x, y, 3); P(g, x - 1, y + (up ? -1 : 0), 3); P(g, x + 1, y + (up ? -1 : 0), 3); P(g, x - 2, y + (up ? -2 : 1), 3); P(g, x + 2, y + (up ? -2 : 1), 3);
}

const hills: Layer = {
  parallax: 0.06, parallaxY: 0.05,
  paint(g, cx, cy, t) {
    const base = 138 - cy + Math.round((LH - 180) * 0.05);
    for (let x = 0; x < 320; x++) {
      const wx = x + cx;
      const h = 22 + Math.sin(wx * 0.013) * 9 + Math.sin(wx * 0.031 + 1) * 5 + Math.sin(wx * 0.004) * 8;
      R(g, x, base - Math.round(h), 1, 180, 7);
      const h2 = 10 + Math.sin(wx * 0.02 + 2) * 6 + Math.sin(wx * 0.05) * 2;
      R(g, x, base - Math.round(h2) + 8, 1, 180, 6);
    }
    // cypresses and villas on the ridge (Fiesole)
    for (let k = 0; k < 40; k++) {
      const wx = k * 37 + 11, x = ((wx - cx) % 1480 + 1480) % 1480 - 40; if (x < -10 || x > 330) continue;
      const h = 22 + Math.sin(wx * 0.013) * 9 + Math.sin(wx * 0.031 + 1) * 5 + Math.sin(wx * 0.004) * 8, y = base - Math.round(h);
      if (hash(k, 3) < 0.55) { const ch = 6 + Math.floor(hash(k, 4) * 5); for (let j = 0; j < ch; j++) R(g, x - (j > 1 && j < ch - 1 ? 1 : 0), y - j, j > 1 && j < ch - 1 ? 3 : 1, 1, 5); }
      else { R(g, x - 4, y - 5, 9, 5, 8); R(g, x - 4, y - 6, 9, 1, 26); P(g, x - 2, y - 3, 10); P(g, x + 2, y - 3, 10); }
    }
    // the swifts
    for (let k = 0; k < 7; k++) {
      const a = t * (0.5 + k * 0.07) + k * 1.7;
      swift(g, Math.round(((k * 53 + t * 14 * (k % 2 ? 1 : -1)) % 360 + 360) % 360 - 20 + Math.sin(a) * 18), Math.round(40 + k * 9 + Math.cos(a * 1.3) * 7 - cy * 0.2), t * 9 + k);
    }
  },
};

// The skyline, west to east as the level runs: Santo Spirito, the Palazzo Vecchio's tower, Orsanmichele,
// the campanile and the dome, Santa Croce. Rose-grey silhouettes with a lit western edge.
const skyline: Layer = {
  parallax: 0.16, parallaxY: 0.14,
  paint(g, cx, cy) {
    const base = 150 - cy + Math.round((LH - 180) * 0.14);
    const col = 26, lit = 27, dark = 25;
    const at = (wx: number) => wx - cx;
    // the roofscape: a broken line of houses
    for (let k = 0; k < 90; k++) {
      const wx = k * 14, x = at(wx); if (x < -16 || x > 330) continue;
      const h = 10 + Math.floor(hash(k, 9) * 14);
      R(g, x, base - h, 15, 180, col); R(g, x, base - h, 15, 1, lit); R(g, x + 14, base - h, 1, h, dark);
      if (hash(k, 2) < 0.4) { P(g, x + 4, base - h + 4, 9); P(g, x + 9, base - h + 4, 9); }
    }
    // Palazzo Vecchio's tower (Arnolfo's), crenellated, with its jutting gallery
    { const x = at(330); R(g, x, base - 38, 26, 38, col); R(g, x - 2, base - 40, 30, 3, dark); for (let a = 0; a < 30; a += 4) R(g, x - 2 + a, base - 43, 2, 3, col);
      R(g, x + 9, base - 86, 8, 46, col); R(g, x + 9, base - 86, 1, 46, lit); R(g, x + 7, base - 90, 12, 5, col); for (let a = 0; a < 12; a += 3) R(g, x + 7 + a, base - 93, 2, 3, col); R(g, x + 11, base - 101, 4, 8, col); R(g, x + 12, base - 107, 2, 6, col); P(g, x + 12, base - 76, 10); }
    // the dome and the campanile
    { const x = at(760);
      R(g, x - 4, base - 64, 14, 64, col); R(g, x - 4, base - 64, 1, 64, lit); R(g, x - 6, base - 67, 18, 3, dark); for (const b of [20, 36, 50]) R(g, x - 4, base - b, 14, 1, dark);
      const dx = x + 70; R(g, dx - 40, base - 40, 80, 40, col); R(g, dx - 34, base - 52, 68, 12, col);
      for (let j = 0; j < 44; j++) { const w = Math.round(34 * Math.sqrt(1 - Math.pow(j / 46, 1.6))); R(g, dx - w, base - 52 - j, w * 2, 1, j % 9 === 0 ? dark : col); }
      for (const a of [-20, 0, 20]) for (let j = 0; j < 40; j += 2) { const w = Math.round(34 * Math.sqrt(1 - Math.pow(j / 46, 1.6))); P(g, dx + Math.round((a / 34) * w), base - 52 - j, lit); }
      R(g, dx - 4, base - 106, 8, 10, col); R(g, dx - 1, base - 114, 2, 8, col); P(g, dx, base - 116, 10);
      R(g, dx - 34, base - 52, 1, 12, lit); }
    // Santa Croce's façade and campanile
    { const x = at(1100); R(g, x, base - 34, 30, 34, col); poly(g, col, [x, base - 34, x + 15, base - 46, x + 30, base - 34]); R(g, x + 36, base - 58, 8, 58, col); poly(g, col, [x + 36, base - 58, x + 40, base - 70, x + 44, base - 58]); P(g, x + 15, base - 38, 10); }
    // Orsanmichele's block
    { const x = at(560); R(g, x, base - 44, 24, 44, col); R(g, x - 1, base - 46, 26, 2, dark); R(g, x, base - 44, 1, 44, lit); }
  },
};

// The Lungarno's palazzi above the river: warm plaster fronts, green shutters, windows lighting up.
const lungarno: Layer = {
  parallax: 0.42, parallaxY: 0.4,
  paint(g, cx, cy, t) {
    const base = 128 - cy + Math.round((LH - 180) * 0.4);
    if (base < -20) return;
    const fronts = [33, 32, 9, 10, 33, 8];
    for (let k = 0; k < 60; k++) {
      const wx = k * 40, x = wx - cx; if (x < -48 || x > 330) continue;
      const h = 44 + Math.floor(hash(k, 5) * 26), w = 36 + Math.floor(hash(k, 6) * 6), c = fronts[k % fronts.length];
      dither(g, x, base - h, w, h, c, 31, 0.5);
      R(g, x, base - h - 3, w + 2, 3, 30); R(g, x, base - h - 3, w + 2, 1, 27);
      for (let fy = base - h + 6; fy < base - 10; fy += 12) for (let fx = x + 4; fx < x + w - 6; fx += 9) {
        const on = hash(k * 13 + fx, fy) < 0.3 + 0.1 * Math.sin(t * 0.5 + k);
        R(g, fx, fy, 4, 6, on ? 10 : 30); if (!on) { P(g, fx - 1, fy, 21); P(g, fx + 4, fy, 21); }
      }
    }
    // the river below them, with the sun's road on it
    R(g, 0, base, 320, 40, 21); dither(g, 0, base, 320, 3, 23, 21, 0.5);
    for (let j = 0; j < 9; j++) { const yy = base + 4 + j * 3, w = 10 + j * 3, xx = 262 - Math.round(cx * 0.02) - w / 2 + Math.round(Math.sin(t * 2 + j) * 2); R(g, xx, yy, w, 1, j % 2 ? 33 : 10); }
  },
};

// Big set pieces painted in world space (the campanile), drawn just behind the tiles
const world: Layer = {
  parallax: 1, parallaxY: 1,
  paint(g, cx, cy, t) { for (const b of bigArt) { const x = b.x - cx, y = b.y - cy; if (x > -200 && x < 520 && y > -60 && y < 480) paintDecor(g, b.name, x, y, t); } },
};
export const layers: Layer[] = [hills, skyline, lungarno, world];

// The foreground: fake walls, painted over David and the stones they hide (with a hairline crack)
const fakeLayer: Layer = {
  parallax: 1, parallaxY: 1,
  paint(g, cx, cy, t) {
    const tx0 = Math.floor(cx / 16), ty0 = Math.floor(cy / 16);
    for (let ty = ty0; ty <= ty0 + 12; ty++) for (let tx = tx0; tx <= tx0 + 20; tx++) {
      const ch = map[ty]?.[tx];
      if (ch !== 'f' && !(ch === 'o' && (map[ty]?.[tx - 1] === 'f' || map[ty]?.[tx + 1] === 'f'))) continue;
      const nearM = map[ty + 1]?.[tx] === 'm' || map[ty]?.[tx + 1] === 'm' || map[ty - 1]?.[tx] === 'm';
      const is = (a: number, b: number) => map[b]?.[a] === 'f' || map[b]?.[a] === (nearM ? 'm' : 's');
      paintTile(g, nearM ? 'marble' : 'pietra', tx * 16 - cx, ty * 16 - cy, t, { u: is(tx, ty - 1), d: is(tx, ty + 1), l: is(tx - 1, ty), r: is(tx + 1, ty), ul: false, ur: false, dl: false, dr: false, variant: Math.floor(hash(tx, ty) * 4) });
      // the hairline crack
      if (map[ty]?.[tx + 1] !== 'f') { const x = tx * 16 - cx + 13, y = ty * 16 - cy; P(g, x, y + 3, 30); P(g, x + 1, y + 4, 30); P(g, x, y + 5, 30); P(g, x + 1, y + 7, 30); P(g, x + 1, y + 8, 44); }
    }
  },
};
export const fore: Layer[] = [fakeLayer];
