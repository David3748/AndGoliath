// Prague's props: the Advent market's stalls and its tree, the Hus memorial, Charles Bridge's
// statues (St. John of Nepomuk with his five stars), gas lamps (the lamps you light), benches, the
// castle's flag, the Golden Gate's glow at the goal, the sign posts and the little door into the clock.
import type { Ctx } from '../../api';
import { R, P, E, L, poly, hash } from '../../pix';

function statue(g: Ctx, x: number, y: number, pose: number) {
  // a blackened baroque saint on a pedestal top (feet at y): robe folds, a raised arm, a halo
  const k = 1, a = 2, b = 3, c = 44;
  R(g, x - 6, y - 4, 12, 4, k); R(g, x - 5, y - 4, 10, 3, b);
  poly(g, k, [x - 7, y - 4, x + 7, y - 4, x + 4, y - 26, x - 4, y - 26]);
  poly(g, a, [x - 6, y - 5, x + 6, y - 5, x + 3, y - 25, x - 3, y - 25]);
  L(g, x - 3, y - 6, x - 1, y - 22, b); L(g, x + 2, y - 6, x + 1, y - 18, b); L(g, x - 5, y - 8, x - 3, y - 18, c);
  E(g, x, y - 29, 3, 4, k); E(g, x, y - 29, 2, 3, b); P(g, x - 1, y - 30, c);
  if (pose === 0) { L(g, x + 3, y - 22, x + 8, y - 32, k, 2); L(g, x + 8, y - 32, x + 8, y - 40, k); R(g, x + 6, y - 38, 5, 1, k); }
  else { L(g, x - 3, y - 22, x - 9, y - 18, k, 2); R(g, x - 11, y - 20, 4, 6, k); }
  // gold on the halo, and snow on the shoulders
  for (let i = 0; i < 9; i++) { const ang = Math.PI + (i / 8) * Math.PI; P(g, x + Math.round(Math.cos(ang) * 5), y - 30 + Math.round(Math.sin(ang) * 5), 32); }
  R(g, x - 4, y - 26, 3, 1, 43); R(g, x + 1, y - 26, 3, 1, 18);
}

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  switch (name) {
    case 'stall': {
      // under the awning (painted by the tile), a wooden booth: gingerbread, mulled wine steam
      r(-1, -32 + 8, 34, 22, 30); r(-1, -24, 34, 1, 24); r(0, -23, 32, 21, 31);
      for (let i = 2; i < 30; i += 5) r(i, -23, 1, 21, 30);
      r(2, -14, 28, 3, 24); r(2, -15, 28, 1, 32);
      for (let i = 4; i < 28; i += 4) { E(g, x + i, y - 18, 1, 2, 32); P(g, x + i, y - 19, 11); }
      r(0, -2, 32, 2, 1);
      for (let k = 0; k < 3; k++) { const s = (t * 0.5 + k / 3) % 1; P(g, x + 22 + Math.round(Math.sin(t * 2 + k) * 2), y - 18 - s * 18, s < 0.5 ? 43 : 15); }
      break;
    }
    case 'tree': {
      // the square's great Christmas tree, its lights twinkling (never the reserved pink)
      r(-1, -6, 3, 6, 30);
      for (let j = 0; j < 7; j++) { const w = 4 + j * 3, yy = -88 + j * 12; poly(g, 20, [x - w, y + yy + 16, x + w, y + yy + 16, x, y + yy]); L(g, x - w, y + yy + 16, x + w, y + yy + 16, 21); }
      for (let k = 0; k < 30; k++) { const j = hash(k, 1), w = 3 + j * 21; const lx = x + Math.round((hash(k, 2) - 0.5) * w * 1.6), ly = y - 80 + Math.round(j * 76); P(g, lx, ly, (Math.floor(t * 2) + k) % 4 === 0 ? 10 : k % 3 ? 33 : 11); }
      E(g, x, y - 92, 2, 2, 11); P(g, x, y - 95, 33);
      break;
    }
    case 'hus': {
      // the Jan Hus memorial: the reformer standing tall and calm over a surge of bronze figures (the
      // exiles and the faithful), verdigris lit from the upper left, snow on the shoulders
      poly(g, 19, [x - 22, y, x + 30, y, x + 24, y - 10, x + 14, y - 18, x - 4, y - 16, x - 16, y - 8]);
      for (let i = -18; i < 28; i += 5) { const hy = y - 8 - ((i * 7) & 3) - (i > 0 && i < 18 ? 4 : 0); E(g, x + i, hy, 2, 3, 20); P(g, x + i - 1, hy - 2, 22); R(g, x + i - 1, hy + 3, 3, 4, 19); }
      // Hus himself, a long robe, head bowed a little
      poly(g, 19, [x + 2, y - 16, x + 14, y - 16, x + 12, y - 50, x + 5, y - 50]);
      L(g, x + 5, y - 18, x + 6, y - 48, 21); L(g, x + 6, y - 18, x + 7, y - 46, 22); L(g, x + 12, y - 20, x + 11, y - 48, 20);
      E(g, x + 8, y - 54, 3, 4, 19); P(g, x + 7, y - 56, 22); P(g, x + 6, y - 55, 21);
      R(g, x + 5, y - 51, 3, 1, 18); R(g, x + 9, y - 50, 3, 1, 43); R(g, x + 7, y - 59, 3, 1, 18);
      // snow along the stone base and the inscription band
      for (let i = 0; i < 7; i++) R(g, x - 20 + i * 7, y - 2, 4, 1, i & 1 ? 18 : 43);
      R(g, x - 10, y + 1, 30, 2, 2); R(g, x - 8, y + 1, 26, 1, 22);
      break;
    }
    case 'bench': {
      r(-10, -8, 22, 2, 30); r(-10, -8, 22, 1, 32); r(-10, -4, 22, 2, 31); r(-9, -6, 2, 6, 1); r(9, -6, 2, 6, 1); r(-10, -12, 22, 1, 30);
      r(-9, -9, 6, 1, 18); r(3, -9, 5, 1, 43);
      break;
    }
    case 'flag': {
      // the castle's standard over the tower gallery
      r(1, -40, 2, 40, 1); r(1, -41, 1, 40, 42); E(g, x + 1, y - 42, 1, 1, 33);
      for (let i = 0; i < 14; i++) { const dy = Math.round(Math.sin(i * 0.4 - t * 5) * Math.min(1, i / 5)); for (let j = 0; j < 8; j++) R(g, x + 3 + i, y - 39 + j + dy, 1, 1, j < 4 ? 18 : 26); if (i < 7) for (let j = 0; j < 8; j++) if (Math.abs(j - 3.5) < 4 - i * 0.57) R(g, x + 3 + i, y - 39 + j + dy, 1, 1, 14); }
      break;
    }
    case 'statue': statue(g, x + 16, y, 0); break;
    case 'statue2': statue(g, x + 16, y, 1); break;
    case 'nepomuk': {
      // St. John of Nepomuk: the cross held to his chest, five gold stars round his head
      statue(g, x + 16, y, 1);
      const cx = x + 16, cy = y - 30;
      for (let k = 0; k < 5; k++) { const a = Math.PI + (k / 4) * Math.PI; const sx = cx + Math.round(Math.cos(a) * 8), sy = cy + Math.round(Math.sin(a) * 8); const tw = Math.floor(t * 3 + k) % 5 === 0; P(g, sx, sy, tw ? 11 : 33); P(g, sx - 1, sy, 32); P(g, sx + 1, sy, 32); P(g, sx, sy - 1, 32); P(g, sx, sy + 1, 32); }
      R(g, cx + 1, cy + 4, 1, 9, 32); R(g, cx - 1, cy + 6, 5, 1, 32);
      // the bronze plaque polished bright by every passing hand
      R(g, cx - 5, y + 6, 10, 6, 30); R(g, cx - 2, y + 8, 4, 2, 33);
      break;
    }
    case 'weir': {
      // the Old Town water tower by the weir: gothic ashlar, a clock, a renaissance gallery and a
      // tall copper-green spire; its windows lit; the mill race foams at its foot
      const bx = x - 6, top = y - 104;
      R(g, bx, top, 26, 104, 3); R(g, bx, top, 2, 104, 44); R(g, bx + 23, top, 3, 104, 2);
      for (let j = top + 4; j < y; j += 7) { R(g, bx + 2, j, 21, 1, 2); P(g, bx + 6 + ((j >> 3) & 1) * 7, j + 3, 44); }
      for (let j = top + 20; j < y - 10; j += 22) { R(g, bx + 10, j, 6, 10, 1); R(g, bx + 10, j - 2, 6, 2, 1); R(g, bx + 11, j, 4, 9, hash(j, 3) < 0.6 ? 33 : 13); R(g, bx + 12, j, 1, 9, 1); }
      // the clock
      E(g, bx + 13, top + 10, 6, 6, 1); E(g, bx + 13, top + 10, 5, 5, 10); L(g, bx + 13, top + 10, bx + 13 + Math.round(Math.cos(t * 0.2) * 4), top + 10 + Math.round(Math.sin(t * 0.2) * 4), 1); P(g, bx + 13, top + 6, 1);
      // gallery and spire
      R(g, bx - 3, top - 3, 32, 3, 44); R(g, bx - 3, top - 3, 32, 1, 5); for (let i = bx - 2; i < bx + 29; i += 3) R(g, i, top - 8, 1, 5, 2); R(g, bx - 3, top - 9, 32, 1, 44);
      poly(g, 20, [bx + 1, top - 9, bx + 25, top - 9, bx + 16, top - 30, bx + 10, top - 30]); L(g, bx + 1, top - 9, bx + 10, top - 30, 22);
      E(g, bx + 13, top - 33, 4, 4, 20); E(g, bx + 12, top - 34, 2, 2, 22); poly(g, 20, [bx + 11, top - 36, bx + 15, top - 36, bx + 13, top - 60]); L(g, bx + 12, top - 37, bx + 13, top - 58, 22); P(g, bx + 13, top - 61, 33);
      // foam of the mill race at its foot
      for (let k = 0; k < 10; k++) { const fx = bx + 38 + ((k * 5 + Math.floor(t * 8)) % 24), fy = y + 33 + ((k * 3) % 3); P(g, fx, fy, k & 1 ? 41 : 18); }
      break;
    }
    case 'gearwall': {
      // B-side: the escapement's anchor rocking over its wheel, sepia brass
      const a = Math.sin(t * Math.PI / 0.8) * 0.35, cx = x, cy = y - 120;
      for (let k = 0; k < 20; k++) { const u = t * 0.8 + (k / 20) * Math.PI * 2; const ex = cx + Math.cos(u) * 34, ey = cy + 70 + Math.sin(u) * 34; R(g, ex - 1, ey - 1, 3, 3, 32); }
      for (let u = 0; u < Math.PI * 2; u += 0.03) P(g, cx + Math.cos(u) * 31, cy + 70 + Math.sin(u) * 31, 31);
      const arm = (s: number) => { const u = Math.PI / 2 + a + s * 0.7; L(g, cx, cy, cx + Math.cos(u) * 40, cy + Math.sin(u) * 40, 32, 2); };
      arm(-1); arm(1); L(g, cx, cy, cx + Math.cos(Math.PI / 2 + a) * 24, cy + Math.sin(Math.PI / 2 + a) * 24, 30, 2);
      E(g, cx, cy, 4, 4, 30); E(g, cx, cy, 2, 2, 33);
      break;
    }
    case 'checkpoint': case 'checkpoint_lit': {
      // a Prague gas lamp: a fluted iron post, a four-sided lantern with a crown
      const lit = name === 'checkpoint_lit';
      r(-2, -3, 5, 3, 1); r(-1, -26, 3, 24, 1); r(0, -26, 1, 24, 14);
      r(-3, -27, 7, 2, 1); r(-4, -38, 9, 11, 1); r(-3, -37, 7, 9, lit ? 33 : 2); r(-1, -37, 3, 9, lit ? 11 : 3);
      r(-5, -40, 11, 2, 1); r(-2, -43, 5, 3, 1); P(g, x, y - 44, 1);
      if (lit) {
        const f = Math.floor(t * 8) % 3;
        r(0, -35 + (f === 1 ? 1 : 0), 1, 3, 10);
        for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; P(g, x + Math.round(Math.cos(a) * (12 + (f & 1))), y - 33 + Math.round(Math.sin(a) * 10), k % 2 ? 32 : 31); }
        for (let k = 0; k < 4; k++) { const s = (t * 0.3 + k / 4) % 1; P(g, x + Math.round(Math.sin(t + k * 2) * 8), y - 36 - s * 14, s < 0.5 ? 33 : 31); }
      }
      break;
    }
    case 'goal': {
      // the Golden Gate's glow: a gilded star set in the paving under the mosaic, the bell above
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + t * 0.4; L(g, x, y - 28, x + Math.round(Math.cos(a) * 14), y - 28 + Math.round(Math.sin(a) * 14), k % 2 ? 32 : 33); }
      E(g, x, y - 28, 6, 6, 33); E(g, x, y - 28, 4, 4, 11); E(g, x, y - 28, 2, 2, 10);
      r(-8, -2, 17, 2, 32); r(-6, -3, 13, 1, 33);
      break;
    }
    case 'sign': {
      // a cast-iron street sign on a post (red-bordered enamel, as Prague's are)
      r(-1, -14, 3, 14, 1); r(0, -14, 1, 14, 14);
      r(-9, -23, 19, 10, 1); r(-8, -22, 17, 8, 26); r(-7, -21, 15, 6, 10);
      r(-5, -19, 6, 1, 13); r(2, -19, 4, 1, 13); r(-5, -17, 9, 1, 13);
      break;
    }
    case 'door': {
      // a low oak door into the clock's works, iron studs
      r(-7, -22, 14, 22, 1); r(-6, -21, 12, 21, 30); poly(g, 1, [x - 7, y - 22, x + 7, y - 22, x, y - 28]); poly(g, 30, [x - 6, y - 22, x + 6, y - 22, x, y - 27]);
      for (let j = -18; j < -2; j += 5) { P(g, x - 4, y + j, 1); P(g, x + 3, y + j, 1); }
      r(-1, -21, 1, 21, 31); P(g, x + 3, y - 10, 33);
      break;
    }
  }
}
