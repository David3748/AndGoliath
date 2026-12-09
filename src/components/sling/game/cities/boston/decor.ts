// Boston's props at their anchors (top-left of their cell; the goal at its bottom-centre).
import type { Ctx } from '../../api';
import { R, P, L, E, poly } from '../../pix';

function snowcap(g: Ctx, x: number, y: number, w: number) { R(g, x, y - 2, w, 3, 41); for (let a = 1; a < w; a += 4) P(g, x + a, y + 1, 41); }

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  switch (name) {
    case 'bandstand': {
      // the Parkman Bandstand: a ring of columns under a shallow dome, all under snow
      r(-30, -6, 76, 6, 43); r(-30, -6, 76, 1, 41);
      for (let k = 0; k < 7; k++) r(-26 + k * 11, -34, 3, 28, 43);
      r(-32, -40, 80, 6, 42); snowcap(g, x - 32, y - 40, 80);
      poly(g, 42, [x - 28, y - 42, x + 8, y - 56, x + 44, y - 42]); snowcap(g, x - 10, y - 50, 36); r(7, -62, 2, 6, 1);
      break;
    }
    case 'elm': {
      r(4, -40, 4, 40, 30); r(4, -40, 1, 40, 31);
      for (const [dx, dy] of [[-14, -20], [16, -24], [-8, -12], [12, -10], [0, -22]]) { L(g, x + 6, y - 30, x + 6 + dx, y - 30 + dy, 30); P(g, x + 6 + dx, y - 31 + dy, 41); }
      break;
    }
    case 'trailSign': { r(0, -24, 2, 24, 1); r(-6, -32, 14, 9, 26); r(-5, -31, 12, 7, 41); r(-4, -29, 10, 1, 26); r(-4, -27, 8, 1, 26); snowcap(g, x - 6, y - 32, 14); break; }
    case 'skaters': {
      // two skaters gliding on the pond below the ice line
      for (const [k, c] of [[0, 26], [1, 14]] as [number, number][]) { const sx = Math.round(-60 + ((t * 18 + k * 70) % 140)); r(sx, -38, 4, 4, 32); r(sx - 1, -40, 6, 2, c); r(sx - 1, -34, 6, 8, c); r(sx, -26, 1, 4, 2); r(sx + 3, -26, 1, 4, 2); r(sx - 1, -22, 6, 1, 42); }
      break;
    }
    case 'statehouse': {
      // the Massachusetts State House: Bulfinch's red-brick front, white columns, the gold dome
      r(-40, -50, 90, 50, 25); r(-40, -50, 90, 1, 26);
      for (let k = 0; k < 8; k++) { r(-36 + k * 11, -46, 6, 10, 15); r(-36 + k * 11, -46, 6, 1, 41); }
      r(-18, -40, 46, 40, 41); for (let k = 0; k < 6; k++) r(-16 + k * 8, -36, 3, 36, 43);
      r(-20, -44, 50, 4, 43); snowcap(g, x - 20, y - 44, 50);
      r(-10, -54, 30, 10, 41);
      for (let j = 0; j < 22; j++) { const w = Math.round(18 * Math.sqrt(1 - (j / 22) ** 2)); r(5 - w, -54 - j, w * 2, 1, j > 16 ? 10 : 33); }
      r(-1, -58, 3, 2, 10); r(4, -80, 2, 6, 33); E(g, x + 5, y - 82, 2, 2, 10);
      if (Math.floor(t * 2) % 3 === 0) { d(-6, -66, 11); d(12, -60, 11); }
      break;
    }
    case 'brownstone': {
      r(-10, -70, 40, 70, 30); r(-10, -70, 1, 70, 31);
      for (const wy of [-62, -44, -26]) { r(-6, wy, 8, 12, 15); r(12, wy, 8, 12, 15); r(-7, wy - 2, 10, 2, 43); r(11, wy - 2, 10, 2, 43); snowcap(g, x - 7, y + wy - 2, 10); snowcap(g, x + 11, y + wy - 2, 10); }
      r(-12, -72, 44, 2, 1); snowcap(g, x - 12, y - 72, 44);
      break;
    }
    case 'oldStateHouse': {
      // the Old State House: brick, a stepped gable, the lion and the unicorn, the tower above, among glass
      r(-16, -96, 20, 96, 15); r(40, -110, 26, 110, 16);
      r(0, -60, 40, 60, 26); r(0, -60, 1, 60, 27);
      for (const wy of [-52, -30]) for (let k = 0; k < 3; k++) { r(4 + k * 12, wy, 6, 12, 1); r(5 + k * 12, wy + 1, 4, 10, 15); }
      r(14, -16, 12, 16, 1); r(15, -15, 10, 15, 30);
      poly(g, 27, [x, y - 60, x + 20, y - 74, x + 40, y - 60]); snowcap(g, x + 6, y - 66, 28);
      r(2, -66, 4, 6, 33); r(34, -66, 4, 6, 41);
      r(14, -94, 12, 20, 41); r(16, -90, 8, 8, 1); r(12, -96, 16, 3, 43); r(17, -104, 6, 8, 41); r(19, -110, 2, 6, 33);
      break;
    }
    case 'bench': { r(0, -8, 20, 2, 30); r(0, -12, 20, 2, 31); r(1, -6, 2, 6, 1); r(17, -6, 2, 6, 1); snowcap(g, x, y - 12, 20); break; }
    case 'faneuil': {
      // Faneuil Hall, brick with arched windows, and its gilded grasshopper weathervane
      r(-20, -70, 60, 70, 26); r(-20, -70, 1, 70, 27);
      for (let k = 0; k < 4; k++) for (const wy of [-60, -36]) { r(-14 + k * 14, wy, 8, 14, 15); E(g, x - 10 + k * 14, y + wy, 4, 2, 15); }
      r(-22, -74, 64, 4, 41);
      r(4, -92, 12, 18, 41); r(6, -88, 8, 8, 15); r(8, -100, 4, 8, 41); r(9, -104, 2, 4, 33);
      const sw = Math.round(Math.sin(t) * 1); r(7 + sw, -106, 6, 2, 33);
      break;
    }
    case 'oldNorth': {
      // Old North Church: brick tower, the white steeple, two lanterns lit in the window
      r(-12, -80, 28, 80, 26); r(-12, -80, 1, 80, 27);
      for (const wy of [-70, -46, -22]) { r(-2, wy, 8, 14, 1); E(g, x + 2, y + wy, 4, 2, 1); }
      r(-10, -100, 24, 20, 41); r(-6, -96, 16, 12, 43); r(-2, -94, 8, 8, 1);
      const on = Math.floor(t * 1.5) % 4 !== 0;
      if (on) { r(-1, -92, 2, 3, 10); r(4, -92, 2, 3, 10); }
      r(-6, -112, 16, 12, 41); poly(g, 41, [x - 4, y - 112, x + 2, y - 150, x + 8, y - 112]); r(1, -158, 2, 8, 33);
      snowcap(g, x - 12, y - 80, 28); snowcap(g, x - 10, y - 100, 24);
      break;
    }
    case 'constitution': {
      // USS Constitution at the Charlestown pier: black hull, white stripe, three masts
      r(-50, -14, 64, 14, 1); r(-50, -10, 64, 2, 41); r(-52, -16, 68, 2, 2);
      for (const mx of [-40, -20, 0]) { r(mx, -80, 2, 66, 30); r(mx - 10, -70, 22, 1, 30); r(mx - 8, -52, 18, 1, 30); r(mx - 12, -36, 26, 1, 30); }
      L(g, x - 40, y - 80, x - 56, y - 16, 2); L(g, x, y - 80, x + 14, y - 16, 2);
      const fl = Math.floor(t * 4) % 2; r(0, -86, 8 + fl, 4, 26); r(0, -86, 3, 2, 14);
      break;
    }
    case 'monument': {
      // the Bunker Hill Monument: a granite obelisk, 221 feet of it
      r(-6, -140, 16, 140, 16); r(-6, -140, 2, 140, 18); r(8, -140, 2, 140, 15);
      poly(g, 17, [x - 6, y - 140, x + 2, y - 154, x + 10, y - 140]);
      for (let j = -130; j < 0; j += 12) r(-4, j, 12, 1, 15);
      r(-12, -6, 28, 6, 16); snowcap(g, x - 12, y - 6, 28);
      break;
    }
    case 'door': {
      // a door down to the wharf (the B-side) or, in the photograph, the wharf's gate home; (x, y) = its foot
      r(-8, -26, 16, 26, 1); r(-7, -25, 14, 25, 30); r(-7, -25, 14, 1, 31); r(-1, -25, 1, 25, 24);
      for (let b = -22; b < -2; b += 5) r(-6, b, 12, 1, 24);
      r(-9, -30, 18, 4, 41); r(-9, -30, 18, 1, 43); snowcap(g, x - 9, y - 30, 18); d(4, -13, 33);
      break;
    }
    case 'oldWalkers': {
      // people walking out on the frozen harbor, far off, in the photograph's browns
      for (let k = 0; k < 4; k++) { const sx = Math.round(-120 + ((t * 4 + k * 70) % 260)); r(sx, -14, 3, 3, 24); r(sx - 1, -11, 5, 7, 24); r(sx, -4, 1, 4, 24); r(sx + 2, -4, 1, 4, 24); }
      break;
    }
    case 'oldMast': {
      // the schooner's mast from the deck past the yard, its stays, a rime of frost
      r(0, -96, 3, 96, 30); r(0, -96, 1, 96, 32);
      L(g, x + 1, y - 92, x - 50, y, 24); L(g, x + 1, y - 92, x + 60, y, 24);
      r(-2, -100, 7, 4, 30); d(1, -101, 10);
      break;
    }
    case 'checkpoint': case 'checkpoint_lit': {
      // a Beacon Hill gas lamp, the kind that burns all day
      const lit = name === 'checkpoint_lit';
      r(-1, -30, 3, 30, 1); r(-3, -3, 7, 3, 1); r(-4, -40, 9, 10, 1); r(-3, -39, 7, 8, lit ? 10 : 15); r(-5, -42, 11, 2, 1); snowcap(g, x - 5, y - 42, 11);
      if (lit) { r(-1, -36, 3, 3, 11); for (const [a, b] of [[-7, -36], [7, -36], [0, -49]]) if ((Math.floor(t * 4) + a) % 3) d(a, b, 10); }
      break;
    }
    case 'goal': {
      // the last bronze Freedom Trail marker, and a flag at the monument's foot
      const fl = Math.floor(t * 4) % 2;
      r(0, -44, 2, 44, 42);
      for (let j = 0; j < 8; j++) r(2, -44 + j, 14 + (fl && j > 3 ? 1 : 0) - (j % 2), 1, j < 4 ? 14 : j % 2 ? 26 : 41);
      E(g, x - 6, y - 1, 5, 2, 33); E(g, x - 6, y - 1, 3, 1, 32);
      break;
    }
    default: return;
  }
}
