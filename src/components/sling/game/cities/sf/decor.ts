// San Francisco's props at their anchors (top-left of their cell; the goal at its bottom-centre).
import type { Ctx } from '../../api';
import { R, P, L, E, poly } from '../../pix';

function victorian(g: Ctx, x: number, y: number, body: number, trim: number, roof: number) {
  // a Painted Lady: a steep gable, a bay window, gingerbread trim, stairs up to the door
  R(g, x, y - 60, 30, 60, body); R(g, x, y - 60, 1, 60, trim); R(g, x + 29, y - 60, 1, 60, 1);
  poly(g, roof, [x - 2, y - 60, x + 15, y - 80, x + 32, y - 60]);
  L(g, x - 2, y - 60, x + 15, y - 80, trim); L(g, x + 15, y - 80, x + 32, y - 60, trim);
  R(g, x + 11, y - 72, 8, 7, 11); R(g, x + 12, y - 71, 6, 5, 15); R(g, x + 14, y - 72, 2, 7, trim);
  for (const yy of [y - 54, y - 34]) { R(g, x + 3, yy, 12, 14, trim); R(g, x + 4, yy + 1, 10, 12, 15); R(g, x + 4, yy + 1, 10, 2, 11); R(g, x + 8, yy + 1, 1, 12, trim); R(g, x + 2, yy - 2, 14, 2, trim); }
  R(g, x + 19, y - 54, 8, 12, 15); R(g, x + 19, y - 54, 8, 1, trim); R(g, x + 19, y - 34, 8, 20, 2); R(g, x + 20, y - 33, 6, 19, roof);
  for (let k = 0; k < 5; k++) R(g, x + 17 - k, y - 14 + k * 3, 12 + k, 2, 43);
  for (let a = 0; a < 30; a += 3) P(g, x + a, y - 58, trim);
}

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  switch (name) {
    case 'ferry': {
      // the Ferry Building's arcade and its clock tower (after the Giralda), the clock telling the time
      r(-40, -36, 96, 36, 43); r(-40, -36, 96, 2, 41); r(-40, -6, 96, 6, 42);
      for (let k = 0; k < 8; k++) { r(-36 + k * 12, -28, 8, 20, 15); r(-36 + k * 12, -28, 8, 3, 42); }
      r(-2, -100, 20, 64, 43); r(-2, -100, 1, 64, 41); r(17, -100, 1, 64, 42);
      for (let j = -94; j < -40; j += 10) r(3, j, 10, 6, 15);
      E(g, x + 8, y - 78, 6, 6, 41); E(g, x + 8, y - 78, 5, 5, 11);
      const a = (t * 0.1) % (Math.PI * 2); L(g, x + 8, y - 78, x + 8 + Math.round(Math.cos(a) * 4), y - 78 + Math.round(Math.sin(a) * 4), 1);
      L(g, x + 8, y - 78, x + 8, y - 82, 1);
      r(-4, -104, 24, 4, 42); r(0, -112, 16, 8, 43); r(3, -118, 10, 6, 42); r(7, -124, 2, 6, 1);
      if (Math.floor(t * 2) % 2) d(8, -125, 33);
      break;
    }
    case 'palm': {
      const sw = Math.round(Math.sin(t * 0.9 + x) * 1.5);
      for (let j = 0; j < 44; j++) r(3 + Math.round(j * j / 600) + (j > 30 ? sw * (j - 30) / 14 : 0), -j, 3, 1, j % 4 ? 30 : 31);
      const tx = 6 + sw, ty = -46;
      for (const [dx, dy] of [[-14, 6], [14, 6], [-10, -6], [12, -6], [0, -10], [-16, 0], [16, 0]]) L(g, x + tx, y + ty, x + tx + dx, y + ty + dy, 20, 2);
      for (const [dx, dy] of [[-14, 6], [14, 6], [-16, 0], [16, 0]]) d(tx + dx, ty + dy + 1, 21);
      d(tx, ty + 1, 30); d(tx + 1, ty + 2, 30);
      break;
    }
    case 'flats': {
      // Edwardian flats stacked up the grade, each a step higher
      for (let k = 0; k < 4; k++) { const bx = -60 + k * 26, by = -k * 12; R(g, x + bx, y + by - 40, 24, 40, [18, 8, 32, 17][k]); for (const wy of [-34, -20]) { R(g, x + bx + 3, y + by + wy, 7, 9, 15); R(g, x + bx + 14, y + by + wy, 7, 9, 15); R(g, x + bx + 3, y + by + wy, 7, 2, 11); R(g, x + bx + 14, y + by + wy, 7, 2, 11); } R(g, x + bx, y + by - 42, 24, 2, 43); }
      break;
    }
    case 'hydrant': { r(3, -10, 6, 10, 27); r(2, -11, 8, 2, 26); r(1, -7, 10, 2, 26); r(4, -13, 4, 2, 41); r(3, -9, 1, 8, 28); break; }
    case 'turntable': { r(-4, -2, 40, 2, 42); r(-4, 0, 40, 1, 1); for (let a = 0; a < 36; a += 6) d(a, -1, 3); break; }
    case 'bench': { r(0, -8, 20, 2, 30); r(0, -12, 20, 2, 31); r(1, -6, 2, 6, 1); r(17, -6, 2, 6, 1); r(0, -12, 20, 1, 32); break; }
    case 'grace': {
      // Grace Cathedral's twin towers and rose window, up on the top of Nob Hill
      for (const ox of [-16, 24]) { r(ox, -112, 18, 112, 43); r(ox, -112, 1, 112, 41); r(ox + 17, -112, 1, 112, 42); for (let j = -104; j < -10; j += 18) { r(ox + 6, j, 6, 12, 15); poly(g, 15, [x + ox + 6, y + j, x + ox + 9, y + j - 4, x + ox + 12, y + j]); } r(ox - 2, -116, 22, 4, 42); }
      r(2, -86, 22, 86, 43); E(g, x + 13, y - 68, 8, 8, 42); E(g, x + 13, y - 68, 7, 7, 36); E(g, x + 13, y - 68, 3, 3, 10);
      for (let a = 0; a < 8; a++) d(13 + Math.round(Math.cos(a * 0.785) * 5), -68 + Math.round(Math.sin(a * 0.785) * 5), 26);
      poly(g, 15, [x + 6, y, x + 6, y - 26, x + 13, y - 34, x + 20, y - 26, x + 20, y]);
      break;
    }
    case 'hedges': {
      // Lombard's hydrangeas and boxwood on the switchbacks
      for (let k = 0; k < 5; k++) { E(g, x + k * 14 - 20, y - 2 + (k % 2) * 6, 6, 3, 20); E(g, x + k * 14 - 20, y - 3 + (k % 2) * 6, 4, 2, 21); d(k * 14 - 22, -3 + (k % 2) * 6, [27, 36, 28][k % 3]); d(k * 14 - 18, -2 + (k % 2) * 6, [36, 27, 28][k % 3]); }
      break;
    }
    case 'stop': { r(0, -36, 2, 36, 42); r(-4, -44, 10, 8, 20); r(-3, -43, 8, 6, 41); r(-2, -41, 6, 1, 20); r(-2, -39, 4, 1, 20); break; }
    case 'ladies': {
      // the Painted Ladies of Steiner Street, the row the postcards show
      const cols: [number, number, number][] = [[28, 11, 26], [17, 41, 14], [33, 41, 30], [8, 11, 25], [23, 41, 22]];
      cols.forEach(([b, tr, rf], k) => victorian(g, x - 70 + k * 32, y, b, tr, rf));
      break;
    }
    case 'towerBase': {
      // the bottom of the Golden Gate's south tower rising out of its pier
      for (const ox of [-6, 26]) { r(ox, -150, 10, 150, 31); r(ox, -150, 2, 150, 32); r(ox + 8, -150, 2, 150, 30); for (let j = -146; j < 0; j += 12) r(ox + 2, j, 6, 1, 30); }
      for (let j = -140; j < 0; j += 34) { r(4, j, 22, 4, 31); r(4, j, 22, 1, 32); }
      break;
    }
    case 'tower': {
      // the north tower and the main cable sweeping down to the deck
      for (const ox of [-2, 24]) { r(ox, -160, 9, 160, 31); r(ox, -160, 2, 160, 32); r(ox + 7, -160, 2, 160, 30); }
      for (let j = -150; j < -10; j += 30) { r(7, j, 17, 4, 31); r(7, j, 17, 1, 32); }
      for (let k = 0; k < 280; k += 2) { const yy = -150 + Math.round((k / 280) ** 1.6 * 136); P(g, x + 30 + k, y + yy, 30); P(g, x + 30 + k, y + yy + 1, 31); if (k % 16 === 0) R(g, x + 30 + k, y + yy + 2, 1, Math.max(0, -yy - 10), 30); }
      break;
    }
    case 'railing': { for (let a = 0; a < 320; a += 8) { r(a, -10, 2, 10, 31); } r(0, -11, 320, 2, 32); break; }
    case 'checkpoint': case 'checkpoint_lit': {
      // a San Francisco street lamp, the cast-iron kind on Nob Hill
      const lit = name === 'checkpoint_lit';
      r(-1, -30, 3, 30, 1); r(-3, -3, 7, 3, 1); r(-4, -40, 9, 10, 1); r(-3, -39, 7, 8, lit ? 10 : 15); r(-5, -42, 11, 2, 1); r(-1, -45, 3, 3, 1);
      if (lit) { r(-1, -36, 3, 3, 11); for (const [a, b] of [[-7, -36], [7, -36], [0, -49]]) if ((Math.floor(t * 4) + a) % 3) d(a, b, 10); }
      break;
    }
    case 'goal': {
      // the vista point flag at the north end of the bridge, Marin ahead
      const fl = Math.floor(t * 4) % 2;
      r(0, -44, 2, 44, 42); r(-1, -46, 4, 2, 33);
      for (let j = 0; j < 8; j++) r(2, -44 + j, 14 + (fl && j > 3 ? 1 : 0) - (j % 2), 1, j < 4 ? 26 : 41);
      r(-6, -2, 14, 2, 43);
      break;
    }
    case 'door': {
      // a Victorian garden door in the main street (the B-side), or a sepia one home in it; (x, y) = its foot
      r(-8, -26, 16, 26, 1); r(-7, -25, 14, 25, 26); r(-7, -25, 14, 1, 27); r(-1, -25, 1, 25, 24);
      r(-5, -22, 4, 8, 24); r(1, -22, 4, 8, 24); r(-5, -11, 4, 8, 24); r(1, -11, 4, 8, 24);
      r(-9, -30, 18, 4, 41); r(-9, -30, 18, 1, 43); d(3, -13, 33);
      break;
    }
    case 'bayHouse': {
      // the tall Lady the bay window belongs to: her body from the street up to the bay, sash windows, a stoop
      r(0, -64, 64, 64, 17); r(0, -64, 1, 64, 41); r(63, -64, 1, 64, 1);
      for (const wy of [-58, -36]) for (const wx of [6, 26, 46]) { r(wx, wy, 10, 14, 26); r(wx + 1, wy + 1, 8, 12, 15); r(wx + 1, wy + 1, 8, 2, 11); r(wx + 4, wy + 1, 1, 12, 26); }
      for (let a = 0; a < 64; a += 3) d(a, -40, 26);
      for (let k = 0; k < 5; k++) r(22 - k, -14 + k * 3, 14 + k * 2, 2, 43);
      r(24, -30, 10, 16, 26); r(25, -29, 8, 15, 24);
      break;
    }
    case 'oldRuin': {
      // a front that the quake left standing: a brick shell with empty windows, a wisp of smoke above
      r(-10, -58, 34, 58, 30); r(-10, -58, 1, 58, 32); r(23, -58, 1, 58, 24);
      for (const wy of [-50, -32, -14]) for (const wx of [-6, 8]) { r(wx, wy, 8, 10, 24); r(wx, wy, 8, 1, 1); }
      r(-10, -62, 14, 4, 30); r(12, -64, 12, 6, 30);
      for (let k = 0; k < 6; k++) { const u = (t * 0.6 + k / 6) % 1; E(g, x + 4 + Math.round(Math.sin(u * 6 + k) * 3 + u * 12), y - 70 - Math.round(u * 40), 3 + Math.round(u * 4), 2 + Math.round(u * 2), u < 0.5 ? 31 : 32); }
      break;
    }
    default: return;
  }
}
