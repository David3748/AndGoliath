// College Park's decor: things bigger than a tile or alive (billboard faces, signals cycling, Testudo,
// lamps, steam, wind flags, the weathervane). Decor entities are painted behind the tiles at their cell's
// top-left; checkpoint, goal, sign and door are painted at their cell's bottom-centre.
import type { Ctx } from '../../api';
import { R, P, L, E, poly, sprite } from '../../pix';

// a 3x5 pixel font for signs and billboards
const F: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '101111111111101', O: '010101101101010',
  P: '110101110100100', Q: '010101101111011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110',
  '4': '101101111001001', '5': '111100110001110', '6': '011100110101010', '7': '111001010010010', '8': '010101010101010',
  '9': '010101011001110', ' ': '000000000000000', '-': '000000111000000', '.': '000000000000010', "'": '010010000000000',
  '&': '010101010101011', '!': '010010010000010',
};
export function txt(g: Ctx, s: string, x: number, y: number, c: number, shadow = -1) {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const f = F[ch] || F[' '];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (f[j * 3 + i] === '1') { if (shadow >= 0) P(g, cx + i + 1, y + j + 1, shadow); P(g, cx + i, y + j, c); }
    cx += 4;
  }
}
export const txtW = (s: string) => s.length * 4 - 1;

/** Sparse ordered-dither glow: lights pixels of colour c in a disc fading out (stays in the palette). */
export function glow(g: Ctx, cx: number, cy: number, rad: number, c: number, k = 0.5) {
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
    const d = Math.sqrt(x * x + y * y) / rad; if (d > 1) continue;
    const u = (1 - d) * (1 - d) * k;
    const X = Math.round(cx + x), Y = Math.round(cy + y);
    if (u * 16 > B[((Y & 3) << 2) | (X & 3)] + 0.5) P(g, X, Y, c);
  }
}

// Testudo, the bronze terrapin: patina greens on bronze, a nose rubbed gold
const TESTUDO = [
  '      aaaaaa        ',
  '    aabbcbbbaa      ',
  '   abccbbbbcbba     ',
  '  abcbbdbbdbbcba aa ',
  '  abbbdbbbbdbbbbaeea',
  ' abdbbbbddbbbbbbaeen',
  ' abbbbbdbbbbdbbbaeea',
  'aaabbbbbbbbbbbbaaaa ',
  'affaaaaaaaaaaaaaff  ',
  ' aa            aa   ',
];
const TK = { a: 1, b: 30, c: 22, d: 23, e: 31, f: 30, n: 11 };

function testudo(g: Ctx, x: number, y: number, t: number, big: boolean) {
  // x, y: bottom-centre of where he sits
  if (big) {
    g.save(); g.translate(x - 20, y - 20); g.scale(2, 2);
    sprite(g, TESTUDO, TK, 0, 0);
    g.restore();
    // the nose, rubbed gold by every student before an exam, gleams
    const k = Math.floor(t * 2) % 6;
    if (k === 0) { P(g, x + 19, y - 12, 41); P(g, x + 20, y - 11, 11); P(g, x + 18, y - 11, 11); P(g, x + 19, y - 14, 41); P(g, x + 21, y - 12, 41); }
  } else {
    sprite(g, TESTUDO, TK, x - 10, y - 10);
    if (Math.floor(t * 1.5) % 5 === 0) P(g, x + 9, y - 6, 41);
  }
}

/** The water tower's gusts: the engine's gust curve (0.35..1), for flags. */
const gust = (t: number, period: number) => 0.35 + 0.65 * Math.max(0, Math.sin((t * 2 * Math.PI) / period));

function lampPost(g: Ctx, x: number, y: number, lit: boolean, t: number) {
  // a black campus lamppost with an acorn globe; x: centre, y: the ground
  R(g, x - 3, y - 3, 7, 3, 1); R(g, x - 2, y - 4, 5, 1, 2);
  R(g, x - 1, y - 34, 3, 31, 1); R(g, x, y - 34, 1, 31, 3);
  R(g, x - 3, y - 36, 7, 2, 1);
  E(g, x, y - 41, 3, 5, 1);
  E(g, x, y - 41, 2, 4, lit ? 11 : 14);
  if (lit) { R(g, x - 1, y - 43, 2, 2, 41); glow(g, x, y - 40, 16, 33, 0.35 + 0.05 * Math.sin(t * 3)); glow(g, x, y - 40, 7, 11, 0.4); }
  R(g, x - 1, y - 47, 3, 2, 1); P(g, x, y - 48, 1);
}

function signal(g: Ctx, x: number, y: number, t: number, ph: number) {
  // a three-light head; x, y: its top-left. Green 2.6 s, amber 0.8, red 2.6.
  const u = ((t + ph) % 6 + 6) % 6, s = u < 2.6 ? 2 : u < 3.4 ? 1 : 0;
  R(g, x - 1, y - 1, 8, 17, 1); R(g, x, y, 6, 15, 32); R(g, x, y, 1, 15, 33); R(g, x + 5, y, 1, 15, 30);
  const lamps: [number, number][] = [[28, 25], [33, 32], [23, 21]];
  for (let i = 0; i < 3; i++) {
    const on = s === i;
    R(g, x + 1, y + 1 + i * 5, 4, 4, 1); R(g, x + 2, y + 2 + i * 5, 2, 2, on ? lamps[i][0] : 2); if (on) { R(g, x + 1, y + 2 + i * 5, 1, 2, lamps[i][0]); R(g, x + 4, y + 2 + i * 5, 1, 2, lamps[i][1]); R(g, x + 2, y + 1 + i * 5, 2, 1, lamps[i][0]); P(g, x + 2, y + 2 + i * 5, 41); }
  }
  if (s === 0) glow(g, x + 3, y + 3, 8, 28, 0.3); else if (s === 1) glow(g, x + 3, y + 8, 8, 33, 0.3); else glow(g, x + 3, y + 13, 8, 22, 0.3);
}

function puff(g: Ctx, x: number, y: number, t: number, n = 4) {
  for (let i = 0; i < n; i++) {
    const u = ((t * 0.7 + i / n) % 1);
    const px = x + Math.sin(u * 6 + i) * 3 + u * 4, py = y - u * 30, r = 1 + Math.floor(u * 4);
    E(g, Math.round(px), Math.round(py), r, Math.max(1, r - 1), u < 0.5 ? 42 : 43);
    if (u < 0.7) P(g, Math.round(px) - 1, Math.round(py) - 1, 41);
  }
}

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  switch (name) {
    case 'checkpoint': case 'checkpoint_lit':
      lampPost(g, x, y, name === 'checkpoint_lit', t);
      if (name === 'checkpoint_lit') { const k = Math.floor(t * 8) % 8; if (k < 2) P(g, x + 4 - k * 8, y - 50, 11); }
      return;
    case 'goal':
      testudo(g, x, y, t, true);
      return;
    case 'testudo': testudo(g, x + 8, y + 16, t, false); return;
    case 'sign': {               // a green College Park street-sign plate on a post (the engine draws the words)
      R(g, x - 1, y - 18, 2, 18, 15); P(g, x - 1, y - 18, 17);
      R(g, x - 7, y - 22, 14, 6, 1); R(g, x - 6, y - 21, 12, 4, 21); R(g, x - 6, y - 21, 12, 1, 22);
      R(g, x - 4, y - 20, 2, 1, 41); R(g, x - 1, y - 20, 4, 1, 41); R(g, x + 4, y - 19, 1, 1, 41);
      return;
    }
    case 'door': {               // a manhole cover, warm at the rim, steam escaping
      E(g, x, y - 1, 7, 2, 1); E(g, x, y - 1, 6, 1, 13); R(g, x - 4, y - 1, 8, 1, 15); P(g, x - 3, y - 2, 32); P(g, x + 4, y - 1, 32);
      return;
    }
    case 'manhole': case 'steam': puff(g, x + 8, y + 14, t, name === 'steam' ? 6 : 4); return;
    case 'hydrant': {
      const b = y + 16;
      R(g, x + 5, b - 11, 6, 11, 1); R(g, x + 6, b - 10, 4, 9, 26); R(g, x + 6, b - 10, 1, 9, 27);
      R(g, x + 4, b - 13, 8, 3, 1); R(g, x + 5, b - 12, 6, 1, 41); R(g, x + 3, b - 8, 10, 3, 1); R(g, x + 4, b - 7, 8, 1, 26);
      R(g, x + 4, b - 1, 8, 1, 1);
      return;
    }
    case 'lamp': lampPost(g, x + 8, y + 16, true, t); return;
    case 'lamp_top': {           // the footbridge lamp: a glowing lantern under the cap
      R(g, x + 5, y + 4, 6, 6, 1); R(g, x + 6, y + 5, 4, 4, 11); P(g, x + 6, y + 5, 41);
      glow(g, x + 8, y + 7, 18, 33, 0.3); glow(g, x + 8, y + 7, 8, 11, 0.35);
      return;
    }
    case 'bench': {
      const b = y + 16;
      R(g, x, b - 8, 22, 2, 31); R(g, x, b - 8, 22, 1, 32); R(g, x, b - 13, 22, 2, 30); R(g, x, b - 13, 22, 1, 31);
      R(g, x + 1, b - 6, 2, 6, 1); R(g, x + 19, b - 6, 2, 6, 1); R(g, x + 1, b - 13, 2, 5, 1); R(g, x + 19, b - 13, 2, 5, 1);
      // someone left a coffee
      R(g, x + 15, b - 12, 3, 4, 41); R(g, x + 15, b - 12, 3, 1, 30);
      if (Math.floor(t * 2) % 3 === 0) P(g, x + 16, b - 14, 43);
      return;
    }
    case 'board_turtle': case 'board_bagel': {
      const w = name === 'board_turtle' ? 64 : 48, top = y + 5, h = name === 'board_turtle' ? 27 : 26;
      R(g, x, top, w, h, 1); R(g, x + 1, top + 1, w - 2, h - 2, name === 'board_turtle' ? 0 : 24);
      if (name === 'board_turtle') {
        // FEAR THE TURTLE, red and gold, a shell
        R(g, x + 2, top + 2, w - 4, 1, 25);
        txt(g, 'FEAR THE', x + 4, top + 5, 33, 1); txt(g, 'TURTLE', x + 4, top + 12, 27, 1);
        E(g, x + 53, top + 12, 7, 6, 30); E(g, x + 53, top + 12, 6, 5, 31);
        for (const [a, b] of [[50, 10], [55, 10], [52, 14], [57, 14], [48, 14]]) R(g, x + a, top + b, 2, 2, 33);
        E(g, x + 61, top + 15, 2, 2, 31);
        R(g, x + 4, top + 20, 30, 1, 25); txt(g, 'GO TERPS', x + 4, top + 21 - 1, 41);
      } else {
        // BAGELS OPEN TIL 3, the neon flickering
        const on = Math.floor(t * 7) % 23 !== 0;
        txt(g, 'BAGELS', x + 4, top + 4, on ? 33 : 30, 1);
        E(g, x + 38, top + 7, 5, 4, on ? 32 : 30); E(g, x + 38, top + 7, 2, 1, 24);
        txt(g, 'OPEN TIL 3', x + 4, top + 13, on ? 28 : 26, 1);
        R(g, x + 3, top + 21, w - 6, 1, 25);
      }
      // two lamps light it from above
      for (const a of [8, w - 10]) { P(g, x + a, top + 1, 11); glow(g, x + a, top + 3, 6, 10, 0.25); }
      return;
    }
    case 'signal': {             // the median's signal: a pole and a head that cycles
      R(g, x + 7, y + 6, 2, 42, 1); P(g, x + 7, y + 6, 3);
      signal(g, x + 5, y - 10, t, 0);
      return;
    }
    case 'signal_hang': signal(g, x + 5, y + 1, t, 0); signal(g, x + 25, y + 1, t, 0); return;
    case 'catenary': {           // poles at both platforms and the wire, sparking now and then
      const wy = y - 40;
      for (const a of [6, 14 * 16 + 6]) { R(g, x + a, wy - 4, 3, 44, 1); R(g, x + a + 1, wy - 4, 1, 44, 15); R(g, x + a - 6, wy - 2, 14, 2, 1); }
      R(g, x + 2, wy, 14 * 16 + 12, 1, 15); R(g, x + 2, wy - 5, 14 * 16 + 12, 1, 14);
      for (let i = 16; i < 14 * 16; i += 32) L(g, x + i, wy - 5, x + i + 2, wy, 14);
      const k = Math.floor(t * 9);
      if (k % 13 === 0) { const sx = x + 20 + ((k * 37) % 190); P(g, sx, wy - 1, 41); P(g, sx + 1, wy - 2, 37); P(g, sx - 1, wy + 1, 36); glow(g, sx, wy, 5, 37, 0.6); }
      return;
    }
    case 'stub_l': case 'stub_r': {   // the unfinished bridge's girder ends, rebar showing
      const d = name === 'stub_l' ? 1 : -1, ox = name === 'stub_l' ? x : x + 16;
      for (let i = 0; i < 9; i++) { const a = ox + d * i; R(g, a, y + 18, 1, 5 - Math.floor(i / 3), 14); P(g, a, y + 18, 16); }
      for (const k of [3, 7]) { L(g, ox + d * (8 + k / 2), y + 18 + k / 3, ox + d * (11 + k / 2), y + 16 + k / 3, 31); }
      return;
    }
    case 'braces': {             // the tower's cross-bracing between its two legs (9 tiles apart)
      const x0 = x + 9, x1 = x + 9 * 16 + 7;
      for (const [a, b] of [[0, 64], [64, 128]]) { L(g, x0, y + a, x1, y + b, 15); L(g, x1, y + a, x0, y + b, 15); R(g, x0, y + a, x1 - x0, 2, 14); R(g, x0, y + a, x1 - x0, 1, 16); }
      // the central riser pipe
      R(g, x + 4 * 16 + 4, y - 16, 6, 128, 16); R(g, x + 4 * 16 + 4, y - 16, 2, 128, 17); R(g, x + 4 * 16 + 9, y - 16, 1, 128, 14);
      return;
    }
    case 'tank_cap': {          // the tank's conical roof above and its bowl below (the tank is 8 tiles wide, 4 tall)
      const w = 128, cx = x + 64;
      poly(g, 18, [x - 2, y + 16, cx, y + 4, x + w + 2, y + 16]);
      L(g, x - 2, y + 15, cx, y + 4, 41); L(g, cx, y + 4, x + w + 2, y + 15, 16);
      poly(g, 16, [cx, y + 4, x + w + 2, y + 16, cx + 20, y + 16]);
      R(g, x - 3, y + 15, w + 6, 2, 1); R(g, cx - 1, y + 1, 3, 4, 15);
      // the bowl under the tank
      const by = y + 5 * 16;
      for (let j = 0; j < 14; j++) { const hw = Math.round(64 * Math.sqrt(Math.max(0, 1 - (j * j) / 196))); R(g, cx - hw, by + j, hw * 2, 1, j < 3 ? 17 : 16); R(g, cx - hw, by + j, 3, 1, 18); R(g, cx + hw - 3, by + j, 3, 1, 15); }
      R(g, cx - 64, by, 128, 1, 1); E(g, cx, by + 14, 6, 2, 15);
      return;
    }
    case 'beacon': {
      R(g, x + 7, y + 6, 2, 10, 1);
      const on = Math.floor(t * 1.2) % 2 === 0;
      R(g, x + 6, y + 3, 4, 3, on ? 27 : 25); if (on) { P(g, x + 7, y + 3, 28); glow(g, x + 8, y + 4, 10, 27, 0.4); }
      return;
    }
    case 'flag': {               // a pennant on the catwalk rail: it streams west, longer in the gust
      const b = y + 16, u = gust(t, 3), len = 6 + Math.round(u * 10), flap = Math.round(Math.sin(t * (6 + u * 10)) * (1 + u));
      R(g, x + 8, b - 18, 1, 18, 1);
      poly(g, 27, [x + 8, b - 18, x + 8 - len, b - 15 + flap, x + 8, b - 12]);
      L(g, x + 8, b - 18, x + 8 - len, b - 15 + flap, 28);
      return;
    }
    case 'vane': {               // the weathervane: a rooster turning with the tailwind
      const u = gust(t, 2.2), lean = Math.round(u * 3);
      R(g, x + 15, y + 6, 2, 12, 1); P(g, x + 16, y + 6, 33);
      L(g, x + 9, y + 10, x + 24, y + 10 - lean, 32);
      poly(g, 32, [x + 21, y + 7 - lean, x + 26, y + 10 - lean, x + 21, y + 13 - lean]);
      sprite(g, [' aa  ', 'aabbb', ' bbbb', '  b b'], { a: 33, b: 32 }, x + 13, y + 1);
      return;
    }
    case 'portico': {            // McKeldin's portico: a pediment over four columns standing on the top step
      const base = y + 16, top = base - 9 * 16;
      poly(g, 43, [x - 4, top + 6, x + 40, top - 12, x + 84, top + 6]); poly(g, 42, [x + 6, top + 4, x + 40, top - 9, x + 74, top + 4]);
      L(g, x - 4, top + 6, x + 40, top - 12, 41); E(g, x + 40, top - 1, 4, 3, 18);
      R(g, x - 6, top + 6, 92, 3, 41); R(g, x - 6, top + 9, 92, 3, 43); R(g, x - 6, top + 12, 92, 1, 16);
      for (let i = 0; i < 4; i++) {
        const cx = x + 6 + i * 20;
        R(g, cx - 2, top + 13, 10, 3, 43); R(g, cx, top + 16, 6, base - top - 19, 43); R(g, cx, top + 16, 2, base - top - 19, 41); R(g, cx + 5, top + 16, 1, base - top - 19, 18);
        for (let j = top + 20; j < base - 6; j += 7) P(g, cx + 3, j, 18);
        R(g, cx - 2, base - 3, 10, 3, 42);
      }
      // the doors, lit
      R(g, x + 30, base - 34, 20, 31, 1); R(g, x + 32, base - 32, 16, 29, 32); R(g, x + 32, base - 32, 7, 29, 33); R(g, x + 40, base - 32, 1, 29, 30);
      glow(g, x + 40, base - 10, 22, 33, 0.25);
      return;
    }
    case 'hatch': {             // the ladder up to the hatch home, light falling through it
      R(g, x + 3, y + 4, 2, 7 * 16 - 4, 15); R(g, x + 11, y + 4, 2, 7 * 16 - 4, 15);
      for (let j = y + 8; j < y + 7 * 16; j += 5) R(g, x + 5, j, 6, 1, 16);
      R(g, x, y, 16, 4, 1); R(g, x + 2, y + 1, 12, 2, 11);
      glow(g, x + 8, y + 12, 26, 33, 0.35); glow(g, x + 8, y + 6, 10, 11, 0.4);
      return;
    }
    case 'bulb': {               // a caged bulb in the tunnels, flickering
      R(g, x + 8, y, 1, 6, 1);
      const on = (Math.floor(t * 13) % 17) > 1;
      E(g, x + 8, y + 8, 2, 2, on ? 11 : 30); R(g, x + 6, y + 6, 5, 1, 1); R(g, x + 6, y + 10, 5, 1, 1);
      if (on) { glow(g, x + 8, y + 8, 22, 32, 0.28); glow(g, x + 8, y + 8, 9, 33, 0.35); }
      return;
    }
  }
}
