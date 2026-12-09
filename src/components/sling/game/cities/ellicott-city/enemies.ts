// Ellicott City's creatures, hand-placed pixel sprites: a Canada goose (walks, honks; stomp it), an eastern
// gray squirrel (hops along roofs and boughs), and a floating log on the Patapsco and the Tiber (rides the
// current; a stomp bounces you off it). Sprites face right; feet sit at (x, y).
import type { Ctx, EnemyDef } from '../../api';
import { sprite, R, P } from '../../pix';

// keys: o outline, k black neck, w white cheek, b body (brown-grey), B light breast, d dark wing, f feet/bill
const GK = { o: 1, k: 0, w: 41, b: 42, B: 43, d: 44, f: 2, e: 11 };
const GOOSE = [
  [ // walk A
    '          oo    ',
    '         okko   ',
    '        okwkkoo ',
    '        okkkkkfo',
    '         okkoo  ',
    '          okko  ',
    '          okko  ',
    '   oooo   okko  ',
    ' oobbbboooBBko  ',
    'odddbbbbbbBBBo  ',
    ' oddddbbbbBBo   ',
    '  ooddddbbbo    ',
    '    oofoofo     ',
    '     of  fo     ',
    '    off  ffo    ',
  ],
  [ // walk B
    '          oo    ',
    '         okko   ',
    '        okwkkoo ',
    '        okkkkkfo',
    '         okkoo  ',
    '          okko  ',
    '          okko  ',
    '   oooo   okko  ',
    ' oobbbboooBBko  ',
    'odddbbbbbbBBBo  ',
    ' oddddbbbbBBo   ',
    '  ooddddbbbo    ',
    '     ofoofo     ',
    '    of    fo    ',
    '   off    ffo   ',
  ],
  [ // honk: head low and forward, bill open
    '                ',
    '                ',
    '                ',
    '                ',
    '           oo   ',
    '          okkoo ',
    '   oooo  okwkkfo',
    ' oobbbboookkkoff',
    'odddbbbbbokkoo  ',
    'odddbbbbbBBo    ',
    ' oddddbbbBBo    ',
    '  ooddddbbbo    ',
    '    oofoofo     ',
    '     of  fo     ',
    '    off  ffo    ',
  ],
];
const GOOSE_FLAT = [
  '  oooooooooooo  ',
  ' odddbbbbbBBkko ',
  'oooooooooooooooo',
];

// squirrel: g grey, G light grey, w belly, t tail, T tail light, e eye
const SK = { o: 1, g: 42, G: 43, w: 41, t: 6, T: 43, e: 0, n: 28 };
const SQUIRREL = [
  [ // sit, tail up
    ' ooo        ',
    'oTTTo   oo  ',
    'otTTTo ogGo ',
    'ottTTooggeoo',
    ' otTtoggggno',
    ' ottoGggwo  ',
    '  otoggwwo  ',
    '  oogggwwo  ',
    '   ogggwo   ',
    '   oogoogo  ',
  ],
  [ // leap, tail streaming
    '            ',
    'ooo     oo  ',
    'oTTooo ogGo ',
    'otTTTTooggeo',
    ' oottTgggggn',
    '   oogggwwo ',
    '    ogggwo  ',
    '   ogoooogo ',
    '  oo     oo ',
    '            ',
  ],
];

const LK = { o: 1, b: 30, B: 31, r: 32, R: 33, m: 21, d: 24 };
const LOG = [
  '  oooooooooooooooooo ',
  ' oBBBBBBBBBBBBBBBBBRo',
  'obbbbbdbbbbbbbdbbbrRo',
  'obbdbbbbbbbdbbbbbbrro',
  ' oddddddddddddddddRo ',
  '  oooooooooooooooooo ',
];

export const ENEMIES: Record<string, EnemyDef> = {
  g: {
    w: 12, h: 12, behavior: 'walker', speed: 24, stompable: true,
    paint(g: Ctx, x: number, y: number, frame: number, facing: number, t: number, dead: boolean) {
      const fx = Math.round(x) - 8, fy = Math.round(y);
      if (dead) { sprite(g, GOOSE_FLAT, GK, fx, fy - 3, facing < 0); return; }
      const honk = Math.floor(t * 0.7 + x * 0.01) % 5 === 0 && (t * 0.7) % 1 < 0.4;
      const f = honk ? GOOSE[2] : GOOSE[(frame >> 1) & 1];
      sprite(g, f, GK, fx, fy - 15, facing < 0);
      if (honk) { const hx = facing < 0 ? fx - 3 : fx + 17; for (let i = 0; i < 3; i++) P(g, hx + (facing < 0 ? -i : i), fy - 10 - i * 2 + (i % 2), 11); }
    },
  },
  s: {
    w: 9, h: 9, behavior: 'hopper', speed: 46, stompable: true,
    paint(g: Ctx, x: number, y: number, frame: number, facing: number, t: number, dead: boolean) {
      const fx = Math.round(x) - 6, fy = Math.round(y);
      if (dead) { R(g, fx + 1, fy - 3, 10, 2, 42); R(g, fx, fy - 1, 12, 1, 1); R(g, fx - 2, fy - 4, 4, 3, 43); return; }
      const leap = Math.abs(Math.sin(t * 3 + x)) > 0.98 || frame % 6 > 3;
      sprite(g, leap ? SQUIRREL[1] : SQUIRREL[0], SK, fx, fy - 10, facing < 0);
      // a twitching tail tip
      if (!leap && Math.floor(t * 5) % 3 === 0) P(g, facing < 0 ? fx + 10 : fx + 1, fy - 10, 43);
    },
  },
  l: {
    w: 18, h: 6, behavior: 'roller', speed: 14, stompable: true,
    paint(g: Ctx, x: number, y: number, _frame: number, facing: number, t: number) {
      const bob = Math.round(Math.sin(t * 2.4 + x * 0.05) * 1.2);
      const fx = Math.round(x) - 10, fy = Math.round(y) + bob;
      sprite(g, LOG, LK, fx, fy - 5, facing < 0);
      // moss and a ring on the cut end, a ripple at the waterline
      P(g, fx + 6, fy - 5, 21); P(g, fx + 7, fy - 5, 22); P(g, fx + 13, fy - 5, 21);
      const k = Math.floor(t * 6) % 4;
      R(g, fx - 2 + k, fy + 1, 3, 1, 16); R(g, fx + 18 - k, fy + 1, 3, 1, 16);
    },
  },
};
