// Bergen's props at their anchors (the top-left of their cell; the goal at its bottom-centre): Bryggen's
// gabled wharf houses, the fish market's stalls and crates, bollards, the funicular's track and stations,
// birches, a troll in the Fløyen wood, the gas lamp, and the flag at the viewpoint (the goal).
import type { Ctx } from '../../api';
import { R, P, E, poly, dither } from '../../pix';

function house(g: Ctx, x: number, y: number, wall: number, lit: number, shade: number) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  // a tall timber gable, boards running up, the steep roof, a loft hoist and a window lit in the fog
  r(0, -58, 52, 58, wall); for (let a = 0; a < 52; a += 3) r(a, -58, 1, 58, shade);
  r(0, -58, 1, 58, lit);
  poly(g, 1, [x - 2, y - 57, x + 26, y - 84, x + 54, y - 57]);
  poly(g, 2, [x + 1, y - 58, x + 26, y - 81, x + 51, y - 58]);
  r(23, -76, 6, 8, 1); r(24, -75, 4, 6, 10); r(26, -66, 1, 8, 1);
  for (const [a, b] of [[8, -48], [32, -48], [8, -28], [32, -28]]) { r(a, b, 10, 9, 1); r(a + 1, b + 1, 8, 7, (a + b) % 3 ? 13 : 10); r(a + 5, b + 1, 1, 7, 1); }
  r(18, -16, 14, 16, 1); r(19, -15, 12, 15, 24);
}

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  switch (name) {
    case 'houseRed': house(g, x, y, 25, 27, 24); break;
    case 'houseOchre': house(g, x, y, 32, 33, 31); break;
    case 'houseWhite': house(g, x, y, 43, 41, 42); break;
    case 'stall': {
      r(0, -14, 2, 14, 1); r(28, -14, 2, 14, 1); r(0, -16, 30, 3, 31);
      r(2, -8, 26, 8, 30); r(2, -8, 26, 1, 32);
      for (let k = 0; k < 6; k++) { E(g, x + 5 + k * 4, y - 10, 2, 1, k % 2 ? 42 : 27); d(6 + k * 4, -11, 41); }
      break;
    }
    case 'crates': {
      for (const [a, b] of [[-8, -10], [2, -10], [-3, -20]]) { r(a, b, 10, 10, 31); r(a, b, 10, 1, 32); r(a, b + 9, 10, 1, 24); r(a + 1, b + 3, 8, 2, 17); }
      break;
    }
    case 'bollard': { r(2, -8, 8, 8, 1); r(3, -9, 6, 8, 14); r(3, -9, 6, 1, 16); r(1, -6, 10, 2, 12); break; }
    case 'umbrellaStand': { r(0, -12, 10, 12, 1); r(1, -11, 8, 11, 24); for (const [a, c] of [[1, 26], [4, 14], [7, 21]]) { r(a, -18, 2, 7, 1); r(a - 1, -19, 4, 2, c); } break; }
    case 'bench': { r(-10, -6, 22, 2, 31); r(-10, -6, 22, 1, 32); r(-10, -11, 22, 2, 30); r(-8, -4, 3, 4, 1); r(7, -4, 3, 4, 1); break; }
    case 'birch': {
      const X = 6; r(X, -40, 3, 40, 43); for (let j = 0; j < 40; j += 5) r(X, -40 + j + (j % 2), 2, 1, 1);
      for (let k = 0; k < 18; k++) { const a = Math.sin(k * 1.7) * 10, b = -46 + k * 1.6; E(g, x + X + Math.round(a), y + Math.round(b), 3, 2, k % 3 ? 21 : 22); }
      break;
    }
    case 'troll': {
      // a moss-covered troll carved in a stump, one of Fløyen's
      r(-6, -20, 14, 20, 30); r(-6, -20, 14, 2, 21); E(g, x + 1, y - 22, 6, 3, 21);
      d(-3, -14, 41); d(3, -14, 41); d(-3, -14, 41); r(-2, -12, 5, 4, 31); r(-1, -8, 3, 1, 1);
      r(-9, -10, 3, 6, 30); r(8, -10, 3, 6, 30);
      break;
    }
    case 'track': case 'track2': {
      // the funicular's rails and sleepers up the mountain, and the cable between them
      const n = name === 'track' ? 13 : 9;
      for (let k = 0; k < n * 16; k += 2) { d(k, -k + 9, 44); d(k + 2, -k + 9, 44); if (k % 6 === 0) { d(k, -k + 10, 1); d(k + 1, -k + 10, 1); d(k + 2, -k + 10, 1); } }
      break;
    }
    case 'stationHut': {
      // Fløyen's top station: a white timber house with a red roof and a sign
      r(0, -26, 44, 26, 43); r(0, -26, 1, 26, 41); for (let a = 0; a < 44; a += 4) r(a, -26, 1, 26, 42);
      poly(g, 25, [x - 3, y - 25, x + 22, y - 38, x + 47, y - 25]);
      r(6, -18, 10, 12, 1); r(7, -17, 8, 10, 10); r(26, -20, 12, 20, 1); r(27, -19, 10, 19, 14);
      r(10, -34, 24, 5, 1); r(11, -33, 22, 3, 41); for (let a = 13; a < 32; a += 3) r(a, -32, 2, 1, 14);
      break;
    }
    case 'flag': {
      // the Norwegian flag at the viewpoint, flapping in the wet wind
      r(0, -48, 2, 48, 43); r(0, -48, 1, 48, 41);
      for (let a = 0; a < 22; a++) { const w = Math.round(Math.sin(t * 5 + a * 0.4) * 1.5); for (let b = 0; b < 14; b++) { const cross = (a >= 6 && a <= 9) || (b >= 5 && b <= 8); const inner = (a === 7 || a === 8) || (b === 6 || b === 7); d(2 + a, -48 + b + w, cross ? (inner ? 14 : 41) : 26); } }
      break;
    }
    case 'door': {
      // a low tarred door into the passages behind the wharf houses (or, in the photograph, home); (x, y) = foot
      r(-8, -24, 16, 24, 1); r(-7, -23, 14, 23, 30); r(-7, -23, 14, 1, 31); for (let a = -5; a < 7; a += 4) r(a, -22, 1, 22, 24);
      r(-9, -27, 18, 3, 24); r(-9, -27, 18, 1, 31); d(4, -12, 44);
      break;
    }
    case 'oldHouses': {
      // the gables of the wharf houses behind the passage, sepia, leaning on each other
      for (let k = 0; k < 4; k++) { const hx = -60 + k * 34, hh = 70 + (k % 2) * 12; r(hx, -hh, 30, hh, k % 2 ? 31 : 30); for (let j = 0; j < 14; j++) r(hx + j, -hh - j, 30 - j * 2, 1, 24); for (const wy of [-hh + 10, -hh + 30, -hh + 50]) { r(hx + 6, wy, 6, 8, 24); r(hx + 18, wy, 6, 8, 24); } }
      break;
    }
    case 'oldCrane': {
      // the crane house's hoist: a timber jib over the slip, its rope swinging
      r(0, -120, 4, 120, 30); r(0, -120, 1, 120, 32); r(-20, -120, 40, 3, 30);
      const sw = Math.round(Math.sin(t * 1.2) * 3); for (let j = 0; j < 30; j++) P(g, x - 18 + Math.round(sw * j / 30), y - 117 + j, 24); r(-20 + sw, -88, 4, 3, 24);
      break;
    }
    case 'checkpoint': case 'checkpoint_lit': {
      // a Bergen street lamp, green iron, its glass beaded with rain
      const lit = name === 'checkpoint_lit';
      r(-1, -28, 3, 28, 19); r(-3, -3, 7, 3, 1); r(-4, -38, 9, 10, 1); r(-3, -37, 7, 8, lit ? 10 : 15); r(-5, -40, 11, 2, 19); r(-2, -42, 5, 2, 1);
      if (lit) { r(-1, -34, 3, 3, 11); dither(g, x - 8, y - 42, 17, 16, 10, 10, 0.08); }
      break;
    }
    case 'goal': {
      // the viewpoint's railing and a telescope over the city
      r(-12, -12, 24, 2, 1); r(-12, -10, 2, 10, 1); r(10, -10, 2, 10, 1);
      r(-2, -22, 4, 10, 15); r(-5, -26, 10, 5, 14); r(-5, -26, 10, 1, 17); r(4, -25, 3, 3, 1);
      if (Math.floor(t * 3) % 6 < 2) d(6, -24, 11);
      break;
    }
    case 'sign': { r(-1, -10, 2, 10, 1); r(-6, -18, 12, 8, 30); r(-5, -17, 10, 6, 32); r(-4, -15, 7, 1, 30); r(-4, -13, 5, 1, 30); break; }
  }
}
