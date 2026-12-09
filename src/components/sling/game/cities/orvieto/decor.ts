// Orvieto's props at their anchors (the top-left of their cell; the goal at its bottom-centre).
import type { Ctx } from '../../api';
import { R, P, L, E, poly, dither, hash } from '../../pix';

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
    case 'casa': {
      // a medieval tower house of tufa behind the street, its loggia up top (the play tiles are its piers
      // and floor), shuttered windows, an arched door; the sun on its left edge
      r(0, -150, 96, 150, 31); dither(g, x, y - 150, 96, 150, 31, 30, 0.15); r(0, -150, 3, 150, 32); r(93, -150, 3, 150, 30);
      for (let b = -146; b < 0; b += 8) for (let a = ((b / 8) & 1) * 6; a < 96; a += 12) r(a, b, 11, 1, 30);
      r(32, -134, 32, 38, 2); E(g, x + 48, y - 134, 16, 8, 2); r(34, -122, 28, 26, 1); E(g, x + 48, y - 122, 14, 6, 1);
      dither(g, x + 34, y - 120, 28, 22, 1, 3, 0.15);
      for (const [wx, wy] of [[14, -80], [62, -80], [14, -48], [62, -48]] as [number, number][]) {
        r(wx - 1, wy - 1, 22, 20, 30); r(wx, wy, 20, 18, 1); r(wx, wy, 6, 18, 21); r(wx + 14, wy, 6, 18, 21); r(wx, wy, 6, 1, 22); r(wx + 14, wy, 6, 1, 22);
        for (let k = 2; k < 18; k += 3) { r(wx + 1, wy + k, 4, 1, 20); r(wx + 15, wy + k, 4, 1, 20); }
        r(wx - 2, wy + 18, 24, 2, 43); if (wy === -48) { r(wx + 3, wy + 13, 14, 4, 30); d(wx + 5, wy + 12, 27); d(wx + 9, wy + 11, 26); d(wx + 13, wy + 12, 27); r(wx + 4, wy + 12, 12, 1, 21); }
      }
      r(40, -26, 16, 26, 30); E(g, x + 48, y - 26, 8, 6, 30); r(42, -24, 12, 24, 24); E(g, x + 48, y - 24, 6, 4, 24); r(47, -24, 1, 24, 25); d(51, -12, 10);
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
      // the Duomo's façade: marble pilasters with spired pinnacles, three gables of gold-ground mosaic that
      // glint in the low sun, the rose window in its square of mosaic under a row of apostles, mosaic panels,
      // and the three portals with their bronze doors at the foot
      const X = 8, top = -150, O = x + X, B = y + top;
      r(X - 150, top + 50, 300, 100, 43); dither(g, O - 150, B + 50, 300, 100, 43, 42, 0.08); dither(g, O + 90, B + 50, 60, 100, 43, 42, 0.25);
      const mosaic = (mx: number, my: number, w: number, h: number) => { R(g, mx, my, w, h, 33); dither(g, mx, my, w, h, 33, 10, 0.35); for (let k = 0; k < (w * h) / 60; k++) { const gx = mx + Math.floor(hash(k, mx) * w), gy = my + Math.floor(hash(my, k) * h); if ((Math.floor(t * 3) + k) % 9 === 0) P(g, gx, gy, 11); } };
      for (const [cx, h] of [[-100, 70], [0, 110], [100, 70]] as [number, number][]) {
        const gx = O + cx, gb = B + top * 0 + 160 - h, ty = B + 120 - h;
        poly(g, 41, [gx - 44, ty + 42, gx, ty - 2, gx + 44, ty + 42]);
        poly(g, 42, [gx + 1, ty, gx + 44, ty + 42, gx + 40, ty + 42]);
        // the gold mosaic in the gable, a blue-robed figure under a halo
        for (let j = 0; j < 34; j++) { const w = Math.round(j * 1.0); mosaic(gx - w, ty + 6 + j, w * 2 + 1, 1); }
        R(g, gx - 4, ty + 22, 9, 18, 13); R(g, gx - 3, ty + 22, 2, 18, 14); E(g, gx, ty + 19, 3, 3, 9); E(g, gx, ty + 14, 5, 5, 10); E(g, gx, ty + 15, 2, 2, 9); P(g, gx, ty + 24, 26);
        for (let k = -2; k <= 2; k++) P(g, gx + k * 13, ty + 40, 26);
        // crockets up the gable's edges
        for (let j = 4; j < 42; j += 6) { P(g, gx - 44 + j, ty + 42 - j - 1, 10); P(g, gx + 44 - j, ty + 42 - j - 1, 10); }
        void gb;
      }
      // pilasters with pinnacles and gold finials
      for (const px of [-150, -50, 50, 150]) {
        r(X + px - 5, top - 6, 10, 156, 41); r(X + px + 2, top - 6, 3, 156, 43); r(X + px - 5, top - 6, 1, 156, 11);
        for (let b = top + 4; b < 0; b += 12) { r(X + px - 4, b, 8, 1, 42); P(g, O + px - 2, b + 5, 43); P(g, O + px + 1, b + 7, 42); }
        poly(g, 41, [O + px - 5, B - 6, O + px, B - 30, O + px + 5, B - 6]); poly(g, 43, [O + px + 1, B - 26, O + px + 5, B - 6, O + px + 2, B - 6]);
        for (let j = 0; j < 22; j += 5) { P(g, O + px - 4 + Math.floor(j / 5), B - 8 - j, 10); P(g, O + px + 4 - Math.floor(j / 5), B - 8 - j, 10); }
        E(g, O + px, B - 32, 2, 2, 10); P(g, O + px - 1, B - 33, 11);
      }
      // the rose window in its square of mosaic, the twelve apostles in niches above
      mosaic(O - 26, B + 46, 52, 52); R(g, O - 26, B + 46, 52, 1, 11); R(g, O - 26, B + 97, 52, 1, 42);
      for (let k = 0; k < 12; k++) { const ax = O - 33 + k * 6; R(g, ax, B + 36, 4, 8, 1); E(g, ax + 2, B + 36, 2, 1, 1); R(g, ax + 1, B + 38, 2, 6, 42); P(g, ax + 1, B + 37, 43); }
      R(g, O - 35, B + 44, 72, 1, 41);
      E(g, O, B + 72, 22, 22, 41); E(g, O, B + 72, 20, 20, 42); E(g, O, B + 72, 18, 18, 1);
      for (let k = 0; k < 22; k++) { const a = k * Math.PI * 2 / 22; L(g, O, B + 72, Math.round(O + Math.cos(a) * 17), Math.round(B + 72 + Math.sin(a) * 17), 43); }
      E(g, O, B + 72, 12, 12, 42); for (let k = 0; k < 22; k += 2) { const a = k * Math.PI * 2 / 22; E(g, Math.round(O + Math.cos(a) * 15), Math.round(B + 72 + Math.sin(a) * 15), 1, 1, 13); }
      E(g, O, B + 72, 6, 6, 41); E(g, O, B + 72, 4, 4, 10); P(g, O - 1, B + 71, 11);
      // mosaic panels either side of the rose
      for (const cx of [-100, 100]) { R(g, O + cx - 22, B + 94, 44, 34, 41); mosaic(O + cx - 20, B + 96, 40, 30); for (let k = 0; k < 3; k++) { const fx = O + cx - 13 + k * 11; R(g, fx, B + 106, 5, 16, k === 1 ? 26 : 13); E(g, fx + 2, B + 104, 2, 2, 9); E(g, fx + 2, B + 102, 3, 2, 10); } }
      // the portals at the foot: stepped archivolts, bronze doors
      for (const [cx, w, h] of [[0, 30, 46], [-100, 20, 34], [100, 20, 34]] as [number, number, number][]) {
        for (let k = 3; k >= 0; k--) { const ww = w + k * 4, hh = h + k * 3; R(g, O + cx - ww / 2, y - hh + ww / 2, ww, hh - ww / 2, k % 2 ? 13 : 41); E(g, O + cx, y - hh + ww / 2, ww / 2, ww / 2, k % 2 ? 13 : 41); }
        R(g, O + cx - w / 2, y - h + w / 2, w, h - w / 2, 30); E(g, O + cx, y - h + w / 2, w / 2, w / 2, 30);
        mosaic(O + cx - w / 2 + 2, y - h + 3, w - 4, w / 2 - 3);
        R(g, O + cx - w / 2 + 2, y - h + w / 2 + 2, w - 4, h - w / 2 - 2, 31); R(g, O + cx, y - h + w / 2 + 2, 1, h - w / 2 - 2, 30);
        for (let b = y - h + w / 2 + 6; b < y - 2; b += 6) { R(g, O + cx - w / 2 + 3, b, w / 2 - 4, 1, 32); R(g, O + cx + 2, b, w / 2 - 4, 1, 32); }
      }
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
