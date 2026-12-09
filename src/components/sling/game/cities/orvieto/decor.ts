// Orvieto's props at their anchors (the top-left of their cell; the goal at its bottom-centre).
import type { Ctx } from '../../api';
import { R, P, L, E, poly, dither } from '../../pix';

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  switch (name) {
    case 'cypress': {
      const X = 8; r(X, -4, 1, 4, 30);
      for (let j = 0; j < 30; j++) { const w = Math.round(Math.sin((j / 30) * Math.PI) * 4 + (j < 4 ? 1 : 0)); r(X - w, -4 - j, w * 2 + 1, 1, j % 5 === 0 ? 20 : 19); if (j % 3 === 1) d(X - w, -4 - j, 21); }
      break;
    }
    case 'track': {
      // the funicular's rails and sleepers up the cliff
      for (let k = 0; k < 13 * 16; k += 2) { d(k, -k, 30); d(k + 1, -k + 4, 30); if (k % 8 === 0) { d(k, -k + 1, 31); d(k + 1, -k + 2, 31); d(k + 2, -k + 3, 31); } }
      break;
    }
    case 'station': {
      // the top station: a little tufa house, a clock, the cable wheel
      r(4, -30, 52, 30, 32); r(4, -30, 52, 2, 33); r(2, -33, 56, 3, 26); r(2, -33, 56, 1, 27);
      r(12, -22, 10, 16, 1); r(13, -21, 8, 14, 20); r(36, -22, 12, 10, 1); r(37, -21, 10, 8, 10);
      E(g, x + 29, y - 26, 3, 3, 41); d(29, -27, 1); d(30, -26, 1);
      break;
    }
    case 'bench': { r(-10, -6, 22, 2, 31); r(-10, -6, 22, 1, 32); r(-8, -4, 3, 4, 1); r(7, -4, 3, 4, 1); break; }
    case 'rocca': {
      // the Rocca Albornoz's gate: a squat tufa arch with a crenellated top
      r(0, -48, 40, 48, 31); r(0, -48, 40, 2, 32); for (let a = 0; a < 40; a += 6) r(a, -53, 4, 5, 31);
      poly(g, 1, [x + 12, y, x + 12, y - 22, x + 20, y - 30, x + 28, y - 22, x + 28, y]);
      r(0, -48, 1, 48, 33);
      break;
    }
    case 'wellA': case 'wellB': {
      // inside St Patrick's Well: a brick cylinder lit from the opening far above, windows onto the shaft
      // all the way down; the other stair's ramps glimpsed through them
      const W = 320, H = 384;
      r(0, 0, W, H, 44); dither(g, x, y, W, H, 44, 30, 0.35);
      for (let b = 0; b < H; b += 6) for (let a = (b / 6) % 2 ? 0 : 8; a < W; a += 16) { r(a, b + 5, 15, 1, 1); d(a, b, 30); }
      // light falling down the shaft from the top
      dither(g, x + 120, y, 80, H, 44, 31, 0.3); dither(g, x + 140, y, 40, H, 31, 32, 0.25);
      // windows (arched openings onto the shaft), staggered like the stair's turns
      for (let k = 0; k < 8; k++) {
        const wx = 30 + ((k * 97) % 260), wy = 20 + k * 46;
        r(wx, wy, 18, 26, 1); E(g, x + wx + 9, y + wy, 9, 6, 1); r(wx + 2, wy + 2, 14, 24, 0); dither(g, x + wx + 2, y + wy + 2, 14, 24, 0, 12, 0.3);
        r(wx - 1, wy + 26, 20, 2, 32);
      }
      // the other helix, seen through the brick as dark diagonals
      for (let k = 0; k < 4; k++) { const sx = name === 'wellA' ? 300 : 20, dir = name === 'wellA' ? -1 : 1; for (let j = 0; j < 120; j++) { d(sx + dir * j, 40 + k * 90 + j * 0.6, 1); d(sx + dir * j, 41 + k * 90 + j * 0.6, 30); } }
      break;
    }
    case 'moro': {
      // the Torre del Moro: a tall tufa tower, its clock face, the bell cage on top
      const X = 8; r(X - 18, -170, 36, 170, 31); r(X - 18, -170, 2, 170, 33); r(X + 16, -170, 2, 170, 30);
      for (let b = -160; b < 0; b += 14) r(X - 16, b, 32, 1, 30);
      E(g, x + X, y - 120, 10, 10, 41); E(g, x + X, y - 120, 8, 8, 43); const a = t * 0.3; L(g, x + X, y - 120, Math.round(x + X + Math.cos(a) * 6), Math.round(y - 120 + Math.sin(a) * 6), 1); L(g, x + X, y - 120, x + X, y - 126, 1);
      r(X - 14, -186, 28, 16, 30); r(X - 10, -184, 20, 12, 1); E(g, x + X, y - 178, 4, 5, 33); r(X - 16, -188, 32, 2, 31);
      r(X - 10, -60, 6, 12, 1); r(X + 4, -60, 6, 12, 1); r(X - 10, -95, 6, 12, 1); r(X + 4, -95, 6, 12, 1);
      break;
    }
    case 'shopfront': {
      r(-16, -30, 32, 30, 30); r(-15, -29, 30, 28, 24); r(-12, -22, 24, 16, 1); r(-11, -21, 22, 14, 19);
      for (let k = 0; k < 5; k++) { d(-9 + k * 4, -9, 26); d(-8 + k * 4, -10, 33); }
      r(-14, -28, 28, 4, 31); r(-12, -27, 24, 2, 10);
      break;
    }
    case 'chimney': { r(2, -14, 10, 14, 31); r(1, -16, 12, 3, 30); r(2, -16, 10, 1, 32); const s = Math.floor(t * 4) % 4; d(6 + s % 2, -19 - s, 43); d(7, -22 - s, 42); break; }
    case 'geraniums': { for (let k = 0; k < 3; k++) { r(-12 + k * 9, -5, 7, 5, 30); r(-13 + k * 9, -9, 9, 4, 21); d(-11 + k * 9, -10, 26); d(-9 + k * 9, -10, 27); } break; }
    case 'facadeArt': {
      // the Duomo's façade behind the steps: three gables, pinnacles, the rose window, gold mosaics
      const X = 8, top = -150;
      r(X - 150, top + 50, 300, 100, 43);
      for (const [cx, h] of [[-100, 70], [0, 110], [100, 70]] as [number, number][]) {
        poly(g, 42, [x + X + cx - 42, y + top + 120 - h + 40, x + X + cx, y + top + 120 - h, x + X + cx + 42, y + top + 120 - h + 40]);
        poly(g, 33, [x + X + cx - 30, y + top + 120 - h + 36, x + X + cx, y + top + 124 - h, x + X + cx + 30, y + top + 120 - h + 36]);
        poly(g, 13, [x + X + cx - 25, y + top + 120 - h + 34, x + X + cx, y + top + 129 - h, x + X + cx + 25, y + top + 120 - h + 34]);
        for (let k = 0; k < 9; k++) { const fx = x + X + cx - 12 + (k % 3) * 12, fy = y + top + 132 - h + Math.floor(k / 3) * 8; if (fy < y + top + 120 - h + 32) { R(g, fx, fy, 3, 5, 33); P(g, fx + 1, fy - 1, 10); } }
        const gl = (Math.floor(t * 2) + cx) % 5 === 0; d(X + cx, top + 130 - h, gl ? 11 : 10);
      }
      for (const px of [-150, -50, 50, 150]) { r(X + px - 4, top - 10, 8, 160, 41); poly(g, 41, [x + X + px - 4, y + top - 10, x + X + px, y + top - 26, x + X + px + 4, y + top - 10]); }
      E(g, x + X, y + top + 72, 20, 20, 42); E(g, x + X, y + top + 72, 17, 17, 1); for (let k = 0; k < 12; k++) L(g, x + X, y + top + 72, Math.round(x + X + Math.cos(k * 0.52) * 16), Math.round(y + top + 72 + Math.sin(k * 0.52) * 16), 33); E(g, x + X, y + top + 72, 4, 4, 10);
      for (const cx of [-100, 100]) { r(X + cx - 20, top + 96, 40, 30, 33); r(X + cx - 18, top + 98, 36, 26, 13); for (let k = 0; k < 4; k++) { r(X + cx - 14 + k * 8, top + 104, 4, 12, 33); P(g, x + X + cx - 13 + k * 8, y + top + 103, 10); } }
      for (let b = 0; b < 4; b++) r(X - 150, top + 150 - 8 - b * 2, 300, 1, b % 2 ? 13 : 43);
      break;
    }
    case 'checkpoint': case 'checkpoint_lit': {
      const lit = name === 'checkpoint_lit';
      r(-1, -28, 3, 28, 1); r(-3, -3, 7, 3, 1); r(-4, -38, 9, 10, 1); r(-3, -37, 7, 8, lit ? 10 : 3); r(-5, -40, 11, 2, 1); r(-2, -42, 5, 2, 1);
      if (lit) { r(-1, -34, 3, 3, 11); for (const [a, b] of [[-7, -34], [7, -34], [0, -47]]) if ((Math.floor(t * 4) + a) % 3) d(a, b, 10); }
      break;
    }
    case 'goal': {
      // the gold mosaic at the top of the central gable, and the bronze angel above it
      const gl = Math.floor(t * 3) % 6;
      r(-6, -28, 12, 16, 33); dither(g, x - 6, y - 28, 12, 16, 33, 10, 0.4); r(-6, -28, 12, 1, 11);
      r(-1, -40, 3, 12, 30); poly(g, 31, [x - 9, y - 38, x, y - 34, x + 9, y - 38, x + 1, y - 30]); E(g, x, y - 42, 2, 2, 31);
      if (gl < 2) { d(-8, -24, 11); d(7, -20, 11); d(0, -46, 11); }
      break;
    }
    case 'sign': { r(-1, -10, 2, 10, 1); r(-6, -18, 12, 8, 30); r(-5, -17, 10, 6, 32); r(-4, -15, 7, 1, 30); r(-4, -13, 5, 1, 30); break; }
    case 'door': {
      r(-8, -22, 16, 22, 30); poly(g, 1, [x - 5, y, x - 5, y - 13, x, y - 18, x + 5, y - 13, x + 5, y]);
      r(-4, -1, 8, 1, 10); d(2, -7, 33);
      break;
    }
  }
}
