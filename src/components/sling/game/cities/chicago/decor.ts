// Chicago's decor: Fulton Market's docks, crates and a hydrant; the L's station sign and platform canopies;
// the Riverwalk's railing and a bench; Marina City's cob crowns; Crown Fountain's faces; a Divvy dock, a
// bike, a lifeguard chair, flowers on Michigan Avenue, Lower Wacker's sodium lamps; the checkpoint (a
// Chicago star flag) and the goal (the harbor light at the end of the breakwater). (x, y) is the foot of
// the tile the decor stands in.
import type { Ctx } from '../../api';
import { R, P, E, L } from '../../pix';

/** A six-pointed Chicago star, red, at (x, y), radius 2. */
function star(g: Ctx, x: number, y: number, c = 26) {
  R(g, x - 1, y - 2, 3, 5, c); R(g, x - 2, y - 1, 5, 3, c); P(g, x, y, c);
}
function flag(g: Ctx, x: number, y: number, t: number, lit: boolean) {
  R(g, x + 1, y - 30, 1, 30, 1);
  const w = Math.round(Math.sin(t * 4) * 1);
  R(g, x + 2, y - 30, 14, 10, 41);
  R(g, x + 2, y - 28 + w, 14, 1, 18); R(g, x + 2, y - 23 + w, 14, 1, 18);
  if (lit) for (let i = 0; i < 4; i++) star(g, x + 4 + i * 3, y - 25 + w, 26);
  else R(g, x + 4, y - 26, 10, 2, 16);
}

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  // the engine gives a decor's cell top-left, and the checkpoint's and goal's foot centre
  if (name === 'checkpoint' || name === 'checkpoint_lit' || name === 'goal') x -= 8; else y += 16;
  switch (name) {
    case 'checkpoint': flag(g, x + 6, y, t, false); break;
    case 'checkpoint_lit': flag(g, x + 6, y, t, true); break;
    case 'goal': { // the Chicago Harbor Light: a red-capped white tower on the breakwater
      R(g, x + 2, y - 34, 12, 34, 41); R(g, x + 2, y - 34, 2, 34, 42);
      R(g, x + 1, y - 38, 14, 4, 26); R(g, x + 4, y - 46, 8, 8, 1); R(g, x + 5, y - 45, 6, 6, Math.floor(t * 2) % 2 ? 11 : 33);
      R(g, x + 3, y - 49, 10, 3, 26); P(g, x + 8, y - 50, 26);
      R(g, x + 6, y - 16, 4, 6, 1);
      break;
    }
    case 'hydrant': R(g, x + 5, y - 9, 6, 9, 26); R(g, x + 4, y - 10, 8, 2, 27); R(g, x + 3, y - 6, 10, 2, 26); P(g, x + 7, y - 8, 28); break;
    case 'crates': for (const [dx, dy] of [[0, 0], [9, 0], [4, -8]]) { R(g, x + dx, y - 8 + dy, 8, 8, 31); R(g, x + dx, y - 8 + dy, 8, 1, 32); L(g, x + dx, y - 8 + dy, x + dx + 7, y - 1 + dy, 30); } break;
    case 'dock': R(g, x, y - 4, 14, 4, 2); R(g, x + 2, y - 12, 1, 8, 1); R(g, x + 11, y - 12, 1, 8, 1); R(g, x, y - 13, 14, 2, 17); break;
    case 'stationSign': { // a CTA station sign: white on dark, the line colours beneath
      R(g, x - 10, y - 28, 36, 10, 1); R(g, x - 9, y - 27, 34, 8, 0);
      for (let i = 0; i < 6; i++) R(g, x - 6 + i * 5, y - 25, 3, 3, 41);
      R(g, x - 9, y - 18, 8, 2, 19); R(g, x - 1, y - 18, 8, 2, 31); R(g, x + 7, y - 18, 8, 2, 35); R(g, x + 15, y - 18, 10, 2, 26);
      R(g, x + 7, y - 16, 1, 16, 1);
      break;
    }
    case 'canopyL': { // a station's platform canopy on a post
      R(g, x - 6, y - 30, 28, 3, 19); R(g, x - 6, y - 27, 28, 1, 1); R(g, x + 7, y - 27, 2, 27, 20);
      R(g, x - 4, y - 26, 2, 2, 33); R(g, x + 14, y - 26, 2, 2, 33);
      break;
    }
    case 'riverRail': for (let i = 0; i < 16; i += 4) R(g, x + i, y - 8, 1, 8, 1); R(g, x, y - 9, 16, 1, 16); break;
    case 'bench': R(g, x, y - 6, 16, 2, 31); R(g, x, y - 10, 16, 2, 30); R(g, x + 1, y - 4, 1, 4, 1); R(g, x + 14, y - 4, 1, 4, 1); break;
    case 'bollard': R(g, x + 5, y - 8, 6, 8, 1); R(g, x + 4, y - 9, 8, 2, 2); break;
    case 'cobW': case 'cobE': { // Marina City's crown: a ring of roof railing and a mast light
      R(g, x - 4, y - 4, 24, 2, 41); for (let i = -4; i < 20; i += 3) R(g, x + i, y - 8, 1, 4, 16);
      R(g, x + 8, y - 16, 1, 12, 16); P(g, x + 8, y - 17, Math.floor(t * 1.3 + (name === 'cobE' ? 1 : 0)) % 2 ? 28 : 39);
      break;
    }
    case 'face': { // a Crown Fountain tower: a glass block showing a face; it purses its lips to spout
      R(g, x - 2, y - 40, 20, 40, 15); R(g, x - 1, y - 39, 18, 38, 16);
      const blink = Math.floor(t * 0.7 + x) % 6 === 0;
      E(g, x + 8, y - 22, 6, 9, 32);
      R(g, x + 4, y - 26, 3, blink ? 1 : 2, 1); R(g, x + 10, y - 26, 3, blink ? 1 : 2, 1);
      const spout = (t * 0.5 + x / 50) % 3 < 1;
      if (spout) { E(g, x + 8, y - 17, 1, 1, 1); for (let k = 0; k < 8; k++) P(g, x + 8 + k * 2, y - 17 + Math.round(k * k * 0.15), 18); }
      else R(g, x + 6, y - 17, 5, 1, 27);
      break;
    }
    case 'bike': R(g, x, y - 5, 1, 1, 1); E(g, x + 3, y - 4, 3, 3, 1); E(g, x + 12, y - 4, 3, 3, 1); E(g, x + 3, y - 4, 2, 2, 15); E(g, x + 12, y - 4, 2, 2, 15); L(g, x + 3, y - 4, x + 8, y - 9, 26); L(g, x + 8, y - 9, x + 12, y - 4, 26); L(g, x + 6, y - 9, x + 11, y - 9, 26); break;
    case 'divvy': { // a Divvy dock: blue bikes in a row
      R(g, x - 2, y - 2, 34, 2, 16);
      for (let i = 0; i < 3; i++) { const bx = x + i * 10; E(g, bx + 2, y - 4, 2, 2, 1); E(g, bx + 8, y - 4, 2, 2, 1); L(g, bx + 2, y - 4, bx + 5, y - 8, 22); L(g, bx + 5, y - 8, bx + 8, y - 4, 22); R(g, bx + 4, y - 9, 4, 1, 22); }
      R(g, x + 30, y - 14, 3, 14, 22); R(g, x + 29, y - 15, 5, 2, 41);
      break;
    }
    case 'lifeguard': R(g, x + 2, y - 20, 12, 3, 26); R(g, x + 3, y - 17, 1, 17, 41); R(g, x + 12, y - 17, 1, 17, 41); R(g, x + 3, y - 10, 10, 1, 41); R(g, x + 4, y - 26, 8, 6, 41); P(g, x + 8, y - 24, 26); break;
    case 'flowers': for (let i = 0; i < 16; i += 3) { R(g, x + i, y - 5, 1, 5, 21); P(g, x + i, y - 6, [26, 33, 39, 11][(i / 3) % 4]); } R(g, x - 1, y - 2, 18, 2, 31); break;
    case 'sodium': { const on = Math.floor(t * 7) % 23 !== 0; R(g, x + 4, y - 16, 8, 2, 1); R(g, x + 5, y - 14, 6, 2, on ? 33 : 30); if (on) { R(g, x + 3, y - 12, 10, 1, 32); R(g, x + 1, y - 11, 14, 1, 31); } break; }
    default: break;
  }
}
