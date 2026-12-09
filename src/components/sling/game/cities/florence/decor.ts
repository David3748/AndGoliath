// Florence's props, painted at their anchor (x, y) = the top-left of their cell, or the goal's bottom-centre.
import type { Ctx } from '../../api';
import { R, P, L, E, poly, sprite, dither } from '../../pix';

// Michelangelo's David (the copy at the Palazzo Vecchio's door): contrapposto, the sling over his left
// shoulder, the stone in his right hand. White marble lit from the upper left, 15x40 on a plinth.
const davidRows = [
  '      kkkk      ',
  '     kwhhhk     ',
  '    kwwhhhhk    ',
  '    kwwwhhhk    ',
  '    kwwsssk     ',
  '     kwsssk     ',
  '      kwsk      ',
  '    kkwwwsskk   ',
  '   kwwwwwsssk   ',
  '  kwkwwwwssssk  ',
  '  kwkwwwwwsssk  ',
  '  kw kwwwwwsk k ',
  '  kw kwwwwwssk  ',
  '  kwkkwwwwwssk  ',
  '  kwwkwwwwwsk   ',
  '   kwwkwwwsk    ',
  '   kwkkwwwsk    ',
  '    k kwwwssk   ',
  '      kwwwsssk  ',
  '      kwwkwssk  ',
  '      kwwkkwsk  ',
  '     kwwk kwsk  ',
  '     kwwk kwsk  ',
  '     kwwk  kssk ',
  '     kwwk  kwsk ',
  '     kwsk  kwsk ',
  '    kwwsk  kwsk ',
  '    kwsk   kwsk ',
  '    kwsk   kwssk',
  '    kwsk    kwsk',
  '    kwsk    kwsk',
  '   kwwsk   kwwsk',
  '   kkkkk   kkkkk',
];
const davidKeys: Record<string, number> = { k: 44, w: 41, s: 43, h: 18 };

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  switch (name) {
    case 'lamp': case 'checkpoint': case 'checkpoint_lit': {
      // a Florentine iron lantern on a post: a hexagonal glass with a crown; lit, a warm flame and halo
      const lit = name !== 'checkpoint', ax = name === 'lamp' ? 8 : 0, base = name === 'lamp' ? 0 : 0;
      const X = ax, Y = base;
      r(X - 1, Y - 28, 3, 28, 1); r(X, Y - 28, 1, 28, 44); r(X - 3, Y - 3, 7, 3, 1); r(X - 2, Y - 3, 5, 1, 3);
      r(X - 3, Y - 30, 7, 2, 1);
      r(X - 4, Y - 40, 9, 10, 1); r(X - 3, Y - 39, 7, 8, lit ? 10 : 3); r(X - 3, Y - 39, 7, 1, lit ? 11 : 4); r(X, Y - 39, 1, 8, 1);
      if (lit) { const f = Math.floor(t * 8) % 3; r(X - 1, Y - 36 + (f === 1 ? 1 : 0), 3, 3, 11); d(X, Y - 37, 41); }
      r(X - 5, Y - 42, 11, 2, 1); r(X - 3, Y - 44, 7, 2, 1); r(X - 1, Y - 46, 3, 2, 1); d(X, Y - 47, 1);
      if (lit) { for (const [a, b] of [[-7, -36], [7, -36], [0, -50], [-5, -44], [5, -30]]) if ((Math.floor(t * 4) + a) % 3 !== 0) d(X + a, Y + b, 10); }
      break;
    }
    case 'bollard': { r(-3, -10, 8, 10, 42); r(-3, -10, 8, 1, 43); r(-3, -10, 1, 10, 43); r(4, -9, 1, 9, 15); r(-4, -12, 10, 2, 43); r(-4, -12, 10, 1, 41); break; }
    case 'pulley': {
      // Brunelleschi's hoist head: a timber beam, a turning wheel, the iron hook-plate
      r(-10, 4, 28, 4, 30); r(-10, 4, 28, 1, 32); r(-10, 7, 28, 1, 44);
      r(-12, 2, 3, 10, 30); r(-12, 2, 1, 10, 31);
      E(g, x + 8, y + 12, 5, 5, 30); E(g, x + 8, y + 12, 3, 3, 31);
      const a = t * 5; L(g, x + 8, y + 12, Math.round(x + 8 + Math.cos(a) * 4), Math.round(y + 12 + Math.sin(a) * 4), 32); L(g, x + 8, y + 12, Math.round(x + 8 - Math.cos(a) * 4), Math.round(y + 12 - Math.sin(a) * 4), 32);
      d(8, 12, 33);
      break;
    }
    case 'shopfront': {
      // a goldsmith's on the Ponte Vecchio: shutters folded open, a lit window of gold, a hanging sign
      const X = -24, Y = -40;
      r(X, Y, 48, 40, 30); r(X + 1, Y + 1, 46, 38, 24); r(X + 2, Y + 2, 44, 2, 31);
      r(X + 4, Y + 10, 40, 22, 1); r(X + 5, Y + 11, 38, 20, 19); dither(g, x + X + 5, y + Y + 11, 38, 6, 19, 30, 0.35);
      r(X + 5, Y + 26, 38, 5, 31); r(X + 5, Y + 26, 38, 1, 32);
      for (let k = 0; k < 9; k++) { const gl = (Math.floor(t * 3) + k * 2) % 7 === 0; d(X + 8 + k * 4, Y + 24 - (k % 2) * 3, gl ? 11 : 33); d(X + 9 + k * 4, Y + 25, 32); }
      r(X - 3, Y + 4, 6, 30, 21); r(X - 3, Y + 4, 1, 30, 22); r(X + 45, Y + 4, 6, 30, 21); r(X + 50, Y + 4, 1, 30, 20);
      for (let b = 6; b < 34; b += 4) { r(X - 2, Y + b, 4, 1, 20); r(X + 46, Y + b, 4, 1, 20); }
      r(X + 18, Y + 3, 12, 6, 31); r(X + 19, Y + 4, 10, 4, 10); r(X + 21, Y + 5, 6, 1, 30); r(X + 22, Y + 6, 4, 1, 30);
      break;
    }
    case 'boat': {
      // a renaiolo's flat boat, bobbing; the boatman leans on his pole
      const b = Math.round(Math.sin(t * 2) * 1);
      poly(g, 30, [x - 18, y - 4 + b, x + 20, y - 4 + b, x + 16, y + 2 + b, x - 14, y + 2 + b]);
      r(-18, -5 + b, 38, 1, 31); r(-14, 1 + b, 30, 1, 1);
      r(2, -18 + b, 4, 6, 14); r(2, -12 + b, 4, 7, 15); r(3, -21 + b, 3, 3, 32); r(2, -22 + b, 5, 1, 30);
      L(g, x + 7, y - 26 + b, x + 13, y + 6 + b, 31);
      break;
    }
    case 'bench': { r(-10, -6, 22, 2, 43); r(-10, -6, 22, 1, 41); r(-10, -4, 22, 1, 15); r(-8, -4, 3, 4, 42); r(7, -4, 3, 4, 42); break; }
    case 'david': {
      // on his plinth by the door; he looks to his left, toward the road he came by
      r(-12, -10, 24, 10, 43); r(-12, -10, 24, 1, 41); r(-12, -10, 1, 10, 41); r(11, -9, 1, 9, 15); r(-13, -12, 26, 2, 41); r(-13, -11, 26, 1, 42);
      sprite(g, davidRows, davidKeys, x - 8, y - 12 - davidRows.length);
      break;
    }
    case 'altana': {
      // a roof loggia: four posts, a little tiled roof, washing on a line
      r(0, -26, 48, 3, 27); r(0, -26, 48, 1, 9); r(-2, -23, 52, 2, 25);
      for (const a of [2, 16, 30, 44]) { r(a, -21, 2, 21, 42); r(a, -21, 1, 21, 41); }
      L(g, x + 4, y - 16, x + 44, y - 15, 43);
      const sw = Math.round(Math.sin(t * 2.5) * 1);
      r(9 + sw, -15, 5, 6, 41); r(22 + sw, -15, 4, 7, 21); r(34 + sw, -15, 6, 5, 8);
      break;
    }
    case 'campanile': {
      // Giotto's bell tower, 96 px wide: polychrome bands, the hexagonal reliefs, two bifora stages,
      // the tall trifora stage, the corbelled crown (the cornice tiles above are its top)
      const W2 = 48, top = -224;
      r(-W2, top, W2 * 2, 224, 41); dither(g, x + W2 - 26, y + top, 18, 224, 41, 43, 0.3);
      for (let k = 0; k < 6; k++) { const px = -W2 + 12 + k * 14; r(px, top + 4, 1, 212, 21); }
      // pilasters at the corners
      r(-W2, top, 8, 224, 41); r(W2 - 8, top, 8, 224, 43); r(-W2 + 7, top, 1, 224, 21); r(W2 - 8, top, 1, 224, 21);
      // horizontal bands
      const bands = [-12, -44, -80, -122, -168, -208];
      for (const b of bands) { r(-W2, b, W2 * 2, 4, 21); r(-W2, b, W2 * 2, 1, 22); r(-W2, b + 4, W2 * 2, 1, 28); }
      // lower stages: hexagonal reliefs in white on pink
      for (let k = 0; k < 4; k++) { const cx = x - 30 + k * 20; E(g, cx, y - 28, 5, 6, 8); E(g, cx, y - 28, 3, 4, 41); P(g, cx, y - 29, 43); }
      for (let k = 0; k < 4; k++) { const cx = x - 30 + k * 20; r(cx - x - 3, -66, 7, 10, 28); r(cx - x - 2, -65, 5, 8, 41); }
      // two bifora stages and the trifora
      const win = (wy: number, h: number, lights: number) => {
        const ww = 26; r(-ww / 2, wy, ww, h, 21); r(-ww / 2 + 2, wy + 4, ww - 4, h - 4, 1);
        for (let k = 1; k < lights; k++) r(-ww / 2 + 2 + Math.round(((ww - 4) * k) / lights), wy + 6, 1, h - 6, 43);
        r(-ww / 2, wy, ww, 2, 8); poly(g, 21, [x - ww / 2, y + wy, x, y + wy - 8, x + ww / 2, y + wy]); poly(g, 41, [x - ww / 2 + 3, y + wy - 1, x, y + wy - 6, x + ww / 2 - 3, y + wy - 1]);
      };
      win(-116, 28, 2); win(-160, 30, 2); win(-204, 36, 3);
      // the bells' glow behind the top windows
      dither(g, x - 9, y - 196, 18, 8, 1, 33, 0.25);
      for (let a = -W2 + 2; a < W2; a += 6) d(a, top - 2, 43);
      break;
    }
    case 'balustrade': {
      r(-20, -14, 56, 2, 41); r(-20, -12, 56, 1, 42);
      for (let a = -18; a < 36; a += 5) { r(a, -11, 3, 11, 43); r(a, -11, 1, 11, 41); r(a - 1, -7, 5, 2, 43); }
      break;
    }
    case 'lanternBody': {
      // Brunelleschi's lantern: an octagon of white marble, buttresses curling into volutes, a ribbed cone
      const X = 8;
      r(X - 26, -2, 52, 2, 43);
      r(X - 18, -50, 36, 48, 41); r(X - 18, -50, 2, 48, 43); r(X + 16, -50, 2, 48, 42);
      for (const a of [-10, -2, 6]) { r(X + a, -44, 5, 30, 1); poly(g, 1, [x + X + a, y - 44, x + X + a + 2.5, y - 48, x + X + a + 5, y - 44]); r(X + a + 1, -42, 1, 28, 14); }
      for (const s of [-1, 1]) {
        const bx = X + s * 20;
        r(bx - 3, -40, 6, 38, 43); r(bx - 3, -40, 2, 38, 41);
        E(g, x + bx + s * 3, y - 8, 4, 4, 41); E(g, x + bx + s * 3, y - 8, 2, 2, 42);
        E(g, x + bx, y - 40, 3, 3, 41);
      }
      r(X - 20, -54, 40, 4, 43); r(X - 20, -54, 40, 1, 41);
      poly(g, 41, [x + X - 16, y - 54, x + X, y - 82, x + X + 16, y - 54]);
      poly(g, 43, [x + X + 1, y - 80, x + X + 16, y - 54, x + X + 4, y - 54]);
      for (const a of [-8, 0, 8]) L(g, x + X + a, y - 54, x + X + Math.round(a / 4), y - 78, 42);
      break;
    }
    case 'goal': {
      // the gilded copper ball and cross above the lantern's cone, catching the last sun
      const gl = Math.floor(t * 3) % 6;
      r(-1, -96, 2, 14, 33);
      E(g, x, y - 102, 6, 6, 32); E(g, x - 1, y - 103, 4, 4, 33); d(-3, -105, gl === 0 ? 41 : 11); d(-2, -106, 11);
      r(-1, -118, 3, 12, 33); r(-4, -114, 9, 2, 33); d(0, -118, 11);
      if (gl < 2) { d(-9, -102, 11); d(8, -110, 10); d(0, -124, 11); }
      break;
    }
    case 'sign': {
      // a small pietra serena plaque on an iron post
      r(-1, -10, 2, 10, 1); r(-6, -18, 12, 8, 15); r(-5, -17, 10, 6, 42); r(-5, -17, 10, 1, 43); r(-4, -15, 7, 1, 15); r(-4, -13, 5, 1, 15);
      break;
    }
    case 'door': {
      // the Vasari Corridor's door: an arched opening in grey stone, a crack of warm light under it
      r(-8, -24, 16, 24, 15); r(-7, -23, 14, 23, 42);
      poly(g, 30, [x - 5, y, x - 5, y - 16, x, y - 21, x + 5, y - 16, x + 5, y]);
      r(-5, -15, 10, 1, 31); r(-1, -18, 1, 18, 1); d(2, -8, 33);
      r(-4, -1, 8, 1, 10);
      break;
    }
  }
}
