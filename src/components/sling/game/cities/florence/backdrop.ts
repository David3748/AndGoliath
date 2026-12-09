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
    const y0 = i === 0 ? 0 : Math.max(0, bands[i][1] + lift), y1 = i + 1 < bands.length ? bands[i + 1][1] + lift : 180;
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
    // the city's roofs far below, seen once he is high on the cathedral: rows of hipped coppi
    for (let row = 0; row < 7; row++) {
      const y = base - 2 + row * 5; if (y > 182) break; if (y < -6) continue;
      for (let k = -1; k < 48; k++) {
        const wx = k * 8 + row * 3 + Math.floor(cx * 0.4) * 0, x = ((wx - Math.round(cx * (0.3 + row * 0.05))) % 384 + 384) % 384 - 32;
        const hh = hash(k, row + 40);
        R(g, x, y, 8, 5, hh < 0.5 ? 26 : 7); R(g, x + 1, y, 6, 1, 27); R(g, x, y + 3, 8, 2, hh < 0.3 ? 9 : 8); if (hh > 0.8) P(g, x + 3, y + 3, 10);
      }
    }
    // the swifts
    for (let k = 0; k < 7; k++) {
      const a = t * (0.5 + k * 0.07) + k * 1.7;
      swift(g, Math.round(((k * 53 + t * 14 * (k % 2 ? 1 : -1)) % 360 + 360) % 360 - 20 + Math.sin(a) * 18), Math.round(40 + k * 9 + Math.cos(a * 1.3) * 7 - cy * 0.2), t * 9 + k);
    }
  },
};

// The skyline across the river, west to east as the level runs: Arnolfo's tower on the Palazzo Vecchio,
// Orsanmichele, Giotto's campanile, Brunelleschi's dome on its drum and tribunes, the Bargello, Santa
// Croce. Hazed rose silhouettes, lit on their western (left) edges by the low sun; the dome's coppi and
// white ribs, the campanile's marble bands and the gilded ball read even this far off.
function dome(g: Ctx, cx: number, B: number, R0: number, H: number) {
  // the cathedral's body and apse under it: nave roof, the tribunes' half-domes, the drum with its oculi
  R(g, cx - R0 * 2 - 6, B - 26, R0 * 2 + 6, 26, 26); R(g, cx - R0 * 2 - 6, B - 26, R0 * 2 + 6, 1, 27);
  poly(g, 25, [cx - R0 * 2 - 6, B - 26, cx - R0 - 8, B - 33, cx - R0, B - 26]);
  for (const s of [-1, 1]) { const tx = cx + s * (R0 + 2); E(g, tx, B - 28, 9, 8, 26); E(g, tx - 1, B - 29, 6, 5, s < 0 ? 27 : 26); R(g, tx - 10, B - 27, 21, 27, 26); R(g, tx - 10, B - 27, 1, 27, 27); }
  const dy = B - 46;
  R(g, cx - R0 + 2, dy, R0 * 2 - 4, 20, 8); R(g, cx - R0 + 2, dy, 2, 20, 9); R(g, cx + R0 - 6, dy, 4, 20, 7);
  for (const a of [-R0 + 8, -8, 8, R0 - 12]) { R(g, cx + a, dy + 3, 1, 14, 22); }
  for (const a of [-R0 / 2 - 1, R0 / 2 - 1]) { E(g, cx + Math.round(a), dy + 9, 2, 2, 25); }
  R(g, cx - R0 + 1, dy - 2, R0 * 2 - 2, 2, 9); R(g, cx - R0 + 1, dy - 1, R0 * 2 - 2, 1, 7);
  // the pointed dome: coppi rows, lit from the upper left, eight white ribs (five show)
  for (let j = 0; j < H; j++) {
    const w = Math.max(1, Math.round(R0 * Math.pow(1 - Math.pow(j / H, 1.7), 0.55))), y = dy - 3 - j;
    R(g, cx - w, y, w * 2, 1, 27); R(g, cx - w, y, Math.max(1, Math.round(w * 0.45)), 1, 28); R(g, cx + Math.round(w * 0.55), y, w - Math.round(w * 0.55), 1, 26);
    if (j % 3 === 1) for (let a = -w + ((j >> 1) & 1); a < w; a += 2) P(g, cx + a, y, a < -w * 0.4 ? 27 : a > w * 0.5 ? 25 : 26);
    for (const f of [-0.72, -0.36, 0, 0.36, 0.72]) P(g, cx + Math.round(f * w), y, f < 0 ? 10 : f === 0 ? 9 : 8);
    if (j === 0) { R(g, cx - w, y, w * 2, 1, 9); }
  }
  // the lantern, its cone and the gilded ball
  const ly = dy - 3 - H;
  R(g, cx - 5, ly - 9, 10, 9, 9); R(g, cx - 5, ly - 9, 2, 9, 10); R(g, cx + 3, ly - 9, 2, 9, 8);
  for (const a of [-2, 1]) R(g, cx + a, ly - 7, 1, 5, 26);
  R(g, cx - 6, ly - 10, 12, 1, 10);
  poly(g, 9, [cx - 4, ly - 10, cx, ly - 19, cx + 4, ly - 10]); poly(g, 8, [cx, ly - 19, cx + 4, ly - 10, cx + 1, ly - 10]);
  R(g, cx - 1, ly - 22, 3, 3, 33); P(g, cx - 1, ly - 22, 11); R(g, cx, ly - 26, 1, 4, 33); R(g, cx - 1, ly - 25, 3, 1, 33);
}
function campanile(g: Ctx, x: number, B: number, h: number) {
  // Giotto's bell tower: white marble, rose and green bands, the stages of windows, the corbelled top
  const w = 13;
  R(g, x, B - h, w, h, 43); R(g, x, B - h, 2, h, 10); R(g, x + w - 2, B - h, 2, h, 42);
  for (let b = 10; b < h - 4; b += 13) { R(g, x, B - b, w, 1, 23); R(g, x, B - b - 1, w, 1, 8); }
  for (const [wy, wh] of [[h - 30, 7], [h - 44, 7], [h - 62, 11]] as [number, number][]) { R(g, x + 4, B - wy - wh, 5, wh, 44); P(g, x + 6, B - wy - wh, 43); if (wh > 8) { R(g, x + 6, B - wy - wh + 2, 1, wh - 2, 42); } }
  R(g, x - 1, B - h - 3, w + 2, 3, 42); R(g, x - 1, B - h - 3, w + 2, 1, 10); for (let a = 0; a < w + 2; a += 2) P(g, x - 1 + a, B - h, 44);
}
function palazzoVecchio(g: Ctx, x: number, B: number) {
  // the palace's crenellated block and Arnolfo's tower, off-centre, its gallery jutting out at the top
  const col = 26, lit = 27, dk = 25;
  R(g, x, B - 46, 40, 46, col); R(g, x, B - 46, 2, 46, lit); R(g, x + 36, B - 46, 4, 46, dk);
  for (let b = 14; b < 46; b += 11) for (let a = 5; a < 36; a += 6) R(g, x + a, B - b - 4, 2, 3, dk);
  R(g, x - 1, B - 50, 42, 4, col); R(g, x - 1, B - 50, 42, 1, lit); for (let a = 0; a < 42; a += 3) P(g, x - 1 + a, B - 47, dk);
  for (let a = 0; a < 42; a += 4) R(g, x - 1 + a, B - 53, 2, 3, col);
  const tx = x + 22;
  R(g, tx, B - 96, 9, 46, col); R(g, tx, B - 96, 2, 46, lit); R(g, tx + 7, B - 96, 2, 46, dk);
  E(g, tx + 4, B - 70, 2, 2, 9); P(g, tx + 4, B - 70, 30);
  R(g, tx - 2, B - 102, 13, 6, col); R(g, tx - 2, B - 102, 13, 1, lit); for (let a = 0; a < 13; a += 2) P(g, tx - 2 + a, B - 96, dk);
  for (let a = 0; a < 13; a += 3) R(g, tx - 2 + a, B - 104, 2, 2, col);
  R(g, tx + 1, B - 112, 1, 8, col); R(g, tx + 7, B - 112, 1, 8, col); R(g, tx + 1, B - 113, 7, 1, col);
  R(g, tx + 3, B - 110, 3, 5, 9);
  poly(g, col, [tx, B - 113, tx + 4, B - 121, tx + 9, B - 113]); R(g, tx + 4, B - 126, 1, 5, col); P(g, tx + 3, B - 124, col); P(g, tx + 5, B - 124, col);
}

const skyline: Layer = {
  parallax: 0.16, parallaxY: 0.14,
  paint(g, cx, cy) {
    const base = 130 - cy + Math.round((LH - 180) * 0.14);
    if (base > 300) return;
    const at = (wx: number) => wx - cx;
    // the roofscape: hipped roofs of coppi over rose walls, a few lit windows, chimneys
    for (let k = 0; k < 70; k++) {
      const wx = k * 13 - 20, x = at(wx); if (x < -16 || x > 330) continue;
      const h = 14 + Math.floor(hash(k, 9) * 12);
      R(g, x, base - h, 14, h + 60, 7); R(g, x + 12, base - h, 2, h + 60, 6);
      R(g, x - 1, base - h - 2, 16, 2, 26); R(g, x, base - h - 3, 14, 1, 27);
      if (hash(k, 2) < 0.45) { P(g, x + 4, base - h + 5, 9); P(g, x + 9, base - h + 9, 10); }
      if (hash(k, 5) < 0.4) R(g, x + 3 + Math.floor(hash(k, 6) * 8), base - h - 6, 2, 3, 26);
    }
    palazzoVecchio(g, at(118), base);
    { const x = at(196); R(g, x, base - 52, 22, 52, 26); R(g, x, base - 52, 2, 52, 27); R(g, x + 19, base - 52, 3, 52, 25); R(g, x - 1, base - 55, 24, 3, 25); for (let a = 4; a < 20; a += 6) R(g, x + a, base - 44, 3, 8, 25); }
    campanile(g, at(232), base, 92);
    dome(g, at(300), base, 30, 44);
    { const x = at(392); R(g, x, base - 64, 9, 64, 26); R(g, x, base - 64, 1, 64, 27); R(g, x - 1, base - 68, 11, 4, 26); for (let a = 0; a < 11; a += 3) R(g, x - 1 + a, base - 70, 2, 2, 26); poly(g, 26, [x + 1, base - 70, x + 4, base - 80, x + 8, base - 70]); }
    { const x = at(470); R(g, x, base - 40, 34, 40, 26); R(g, x, base - 40, 2, 40, 27); poly(g, 26, [x, base - 40, x + 17, base - 52, x + 34, base - 40]); poly(g, 27, [x, base - 40, x + 17, base - 52, x + 17, base - 50, x + 3, base - 40]); E(g, x + 17, base - 32, 3, 3, 9); E(g, x + 17, base - 32, 1, 1, 25);
      R(g, x + 42, base - 70, 8, 70, 26); R(g, x + 42, base - 70, 1, 70, 27); poly(g, 26, [x + 42, base - 70, x + 46, base - 82, x + 50, base - 70]); }
    { const x = at(600); R(g, x, base - 58, 5, 58, 26); poly(g, 26, [x - 1, base - 58, x + 2, base - 74, x + 6, base - 58]); }
  },
};

// The far bank's Lungarno: palazzi in ochre, sienna and cream stucco, green persiane in pietra serena
// frames, the deep gronda under hipped coppi, chimneys with their own little roofs, an altana here and a
// tower house there; under them the embankment and the Arno, holding their lights and the sun's road.
type Casa = { x: number; w: number; h: number; c: number; kind: 0 | 1 | 2; s: number };
const casas: Casa[] = (() => { const out: Casa[] = []; let x = -40, k = 0;
  while (x < 2600) { const s = hash(k, 71), tower = s < 0.12; const w = tower ? 14 : 28 + Math.floor(hash(k, 72) * 18), h = tower ? 56 + Math.floor(hash(k, 73) * 10) : 30 + Math.floor(hash(k, 74) * 18);
    out.push({ x, w, h, c: [33, 32, 10, 9, 33, 32, 29][Math.floor(hash(k, 75) * 7)], kind: tower ? 2 : s > 0.75 ? 1 : 0, s: k }); x += w; k++; }
  return out; })();
const SHADE: Record<number, number> = { 33: 32, 32: 31, 10: 33, 9: 8, 29: 28, 31: 30 }, LIT: Record<number, number> = { 33: 10, 32: 33, 10: 11, 9: 10, 29: 9, 31: 32 };
function casa(g: Ctx, b: Casa, x: number, base: number, t: number) {
  const { w, h, s } = b, top = base - h;
  const wall = b.kind === 2 ? 31 : b.c, sh = SHADE[wall], lt = LIT[wall];
  R(g, x, top, w, h, wall); R(g, x, top, 1, h, lt); R(g, x + w - 3, top, 3, h, sh);
  if (hash(s, 3) < 0.6) dither(g, x + 3 + Math.floor(hash(s, 4) * (w - 12)), top + 6 + Math.floor(hash(s, 5) * 14), 7, 8, wall, sh, 0.15);
  if (b.kind === 2) {
    // a medieval tower house in pietra forte: courses, slits, corbels and merlons
    for (let y = top + 3; y < base; y += 3) R(g, x + 1, y, w - 4, 1, 30);
    for (let y = top + 10; y < base - 12; y += 14) { R(g, x + 5, y, 3, 6, 1); P(g, x + 6, y, 30); }
    R(g, x - 1, top - 3, w + 2, 3, 31); R(g, x - 1, top - 3, w + 2, 1, 32); for (let a = 0; a < w + 2; a += 2) P(g, x - 1 + a, top, 30);
    for (let a = 0; a < w + 2; a += 4) R(g, x - 1 + a, top - 6, 2, 3, 31);
  } else {
    // ground floor: rusticated arches, a café or a shop lit in some
    R(g, x, base - 11, w - 3, 1, 43);
    for (let a = 3; a + 6 < w; a += 10) { const on = hash(s * 7 + a, 9) < 0.45; R(g, x + a, base - 8, 6, 8, on ? 10 : 44); R(g, x + a + 1, base - 9, 4, 1, on ? 10 : 44); if (on) R(g, x + a, base - 3, 6, 1, 33); }
    // the piani: string courses, persiane closed or open on a lit room
    const cols = Math.max(2, Math.floor((w - 6) / 8)), ox = x + Math.floor((w - 3 - (cols - 1) * 8 - 3) / 2);
    for (let y = base - 22, fl = 0; y > top + 4; y -= 10, fl++) {
      R(g, x + 1, y + 7, w - 4, 1, lt);
      for (let j = 0; j < cols; j++) {
        const wx = ox + j * 8, q = hash(s * 31 + j, fl * 7 + 1), lit = q < 0.22 + 0.06 * Math.sin(t * 0.4 + s);
        R(g, wx - 1, y - 1, 5, 7, 43);
        if (lit) { R(g, wx, y, 3, 6, 11); R(g, wx, y + 3, 3, 1, 10); P(g, wx - 2, y, 21); P(g, wx - 2, y + 3, 21); P(g, wx + 4, y, 21); P(g, wx + 4, y + 3, 21); R(g, wx - 2, y, 1, 6, 21); R(g, wx + 4, y, 1, 6, 20); }
        else if (q < 0.85) { R(g, wx, y, 3, 6, 21); P(g, wx, y + 1, 20); P(g, wx + 2, y + 1, 20); P(g, wx, y + 3, 20); P(g, wx + 2, y + 3, 20); P(g, wx + 1, y, 22); }
        else R(g, wx, y, 3, 6, 44);
      }
    }
    // the gronda's shadow and rafters, then the hipped roof
    R(g, x - 1, top - 1, w + 2, 2, 30); for (let a = 1; a < w; a += 3) P(g, x + a, top + 1, sh);
    poly(g, 26, [x - 2, top - 1, x + w + 2, top - 1, x + w - 4, top - 5, x + 4, top - 5]);
    R(g, x + 3, top - 5, w - 6, 1, 28); for (let a = 4; a < w - 3; a += 3) P(g, x + a, top - 3, 25);
    poly(g, 27, [x - 2, top - 1, x + 4, top - 5, x + 6, top - 5, x + 1, top - 1]);
    for (const f of [0.2, 0.75]) if (hash(s, f * 10) < 0.5) { const c = x + Math.round(w * f); R(g, c, top - 9, 3, 5, wall); R(g, c + 2, top - 9, 1, 5, sh); R(g, c - 1, top - 10, 5, 1, 27); R(g, c - 1, top - 11, 5, 1, 28); }
    if (b.kind === 1) { const ax = x + Math.floor(w * 0.3), aw = 14; R(g, ax, top - 13, aw, 8, wall); R(g, ax, top - 13, 1, 8, lt); for (let a = 2; a < aw - 2; a += 4) { const on = hash(s, a) < 0.3; R(g, ax + a, top - 11, 2, 5, on ? 10 : 44); }
      poly(g, 26, [ax - 2, top - 13, ax + aw + 2, top - 13, ax + aw - 2, top - 16, ax + 2, top - 16]); R(g, ax + 2, top - 16, aw - 4, 1, 28); }
  }
}
const lungarno: Layer = {
  parallax: 0.42, parallaxY: 0.4,
  paint(g, cx, cy, t) {
    const base = 114 - cy + Math.round((LH - 180) * 0.4);
    if (base < -20 || base > 260) return;
    for (const b of casas) { const x = b.x - cx; if (x < -b.w - 4 || x > 324) continue; casa(g, b, x, base, t); }
    // the embankment: the parapet of pietra forte, then the river wall's courses
    R(g, 0, base, 320, 2, 32); R(g, 0, base, 320, 1, 33); R(g, 0, base + 2, 320, 6, 31); R(g, 0, base + 7, 320, 1, 30);
    for (let a = -((cx >> 0) % 12); a < 320; a += 12) { R(g, a, base + 2, 1, 5, 30); R(g, a + 6, base + 5, 1, 2, 30); }
    // the Arno, holding the palazzi and the sun's road
    R(g, 0, base + 8, 320, 60, 21); dither(g, 0, base + 8, 320, 2, 20, 21, 0.5);
    for (const b of casas) { const x = b.x - cx; if (x < -b.w || x > 320) continue;
      for (let j = 0; j < 7; j++) { const wob = Math.round(Math.sin(t * 1.6 + j * 1.3 + b.s) * 1.5); R(g, x + 2 + wob, base + 10 + j * 2, Math.max(2, b.w - 6 - j * 2), 1, j < 3 ? 22 : 20); }
      if (hash(b.s, 41) < 0.5) R(g, x + Math.floor(b.w / 2) + Math.round(Math.sin(t * 2 + b.s) * 1), base + 12 + (b.s % 3) * 2, 2, 1, 33); }
    for (let j = 0; j < 8; j++) { const yy = base + 10 + j * 3, w = 10 + j * 3, xx = 262 - Math.round(cx * 0.02) - w / 2 + Math.round(Math.sin(t * 2 + j) * 2); R(g, xx, yy, w, 1, j % 2 ? 33 : 10); }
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
