// NYC's enemies, hand-placed sprites facing right (flipped by facing): a subway rat, Pizza Rat with his
// slice, a pigeon off the cables, and a delivery rider on an e-bike. Hitboxes are smaller than the art.
import type { Ctx, EnemyDef } from '../../api';
import { sprite, R, P } from '../../pix';

const ratInk = { k: 1, a: 3, b: 4, c: 5, e: 38, p: 28, t: 27, w: 42 };
const rat = [
  [
    '                 ',
    '          kk  kk ',
    '   kkkkkkkkpkkkpk',
    '  kabbbbbbbbbbbck',
    'tkabbbbbbbbbbbbek',
    ' kaabbbbbbbbbbbbw',
    '  kkaaaaaaaaaakk ',
    '   kk k   k kk   ',
  ],
  [
    '                 ',
    '          kk  kk ',
    't  kkkkkkkkpkkkpk',
    ' tkabbbbbbbbbbbck',
    '  kabbbbbbbbbbbek',
    '  kaabbbbbbbbbbbw',
    '   kkaaaaaaaaaakk',
    '    k kk   kk k  ',
  ],
];
const ratDead = ['                 ', '                 ', '                 ', '                 ', '                 ', 'tkkkkkkkkkkkkkkk ', 'kabbbbbbbbbbbbbek', 'kkkkkkkkkkkkkkkk '];

// Pizza Rat: the same rat hauling a slice bigger than he is
const sliceInk = { ...ratInk, s: 33, h: 10, r: 26, o: 31 };
const slice = ['ooo     ', 'shsso   ', 'srhssso ', 'sshsrsso', 'srssshss', 'sssrssso'];

const pigeonInk = { k: 1, a: 14, b: 15, c: 16, d: 42, n: 21, g: 22, h: 32, e: 33, w: 43 };
const pigeon = [
  [
    '        kkk  ',
    '       kddck ',
    '       kdkeh ',
    '  kkk  kngk  ',
    ' kaabkkkngk  ',
    'kaabbbcbcbk  ',
    ' kkabbbbbk   ',
    '   kkkkkk    ',
    '     h h     ',
  ],
  [
    '  kk    kkk  ',
    ' kabk  kddck ',
    ' kaabk kdkeh ',
    '  kaabkkngk  ',
    '   kabbcngk  ',
    '  kkabbbcbk  ',
    '   kkabbbk   ',
    '     kkkk    ',
    '     h h     ',
  ],
  [
    '        kkk  ',
    '       kddck ',
    '  kkkkkkdkeh ',
    ' kaaabbbngk  ',
    'kkkaabbcngk  ',
    '   kkabbcbk  ',
    '     kkkkk   ',
    '    kkk      ',
    '   kk        ',
  ],
];

// the delivery rider: teal insulated bag, a helmet, an e-bike with a lit headlamp
const riderInk = { k: 1, h: 13, l: 15, s: 31, f: 30, j: 3, J: 4, g: 2, b: 20, B: 21, t: 22, w: 42, e: 11, y: 33, r: 38 };
const rider = [
  '       kkkk          ',
  '      khhlhk         ',
  ' kkkk khhhhkk        ',
  'kbBBtk kssfk         ',
  'kbbBBk kjjJk         ',
  'kbbbbkkjjjJJk        ',
  'kbbbbkjjjjkJJk       ',
  ' kkkk kjjjk kssk     ',
  '      kgggk  kk      ',
  '      kgggkk         ',
  '       kgggkk        ',
  '    kkkkkkkkkkkkkkk  ',
  '   kk  kwwwk   kkkey ',
];
function wheel(g: Ctx, cx: number, cy: number, f: number) {
  for (let a = 0; a < 12; a++) { const th = (a / 12) * Math.PI * 2; P(g, Math.round(cx + Math.cos(th) * 3.5), Math.round(cy + Math.sin(th) * 3.5), 1); }
  const th = f * 0.8; P(g, Math.round(cx + Math.cos(th) * 2), Math.round(cy + Math.sin(th) * 2), 15); P(g, Math.round(cx - Math.cos(th) * 2), Math.round(cy - Math.sin(th) * 2), 15);
  P(g, cx, cy, 14);
}

export const enemies: Record<string, EnemyDef> = {
  r: {
    w: 12, h: 6, behavior: 'walker', speed: 42, stompable: true,
    paint(g, x, y, frame, facing, _t, dead) {
      const rows = dead ? ratDead : rat[(frame >> 1) % 2];
      sprite(g, rows, ratInk, x - 8, y - 8, facing < 0);
    },
  },
  x: {
    w: 12, h: 8, behavior: 'hopper', speed: 60, stompable: true,
    paint(g, x, y, frame, facing, _t, dead) {
      sprite(g, dead ? ratDead : rat[frame % 2], ratInk, x - 8, y - 8, facing < 0);
      if (!dead) sprite(g, slice, sliceInk, facing < 0 ? x - 13 : x + 5, y - 12 - (frame % 2), facing < 0);
    },
  },
  v: {
    w: 9, h: 7, behavior: 'swooper', speed: 70, stompable: true,
    paint(g, x, y, frame, facing, _t, dead) {
      const rows = dead ? pigeon[2] : pigeon[Math.floor(frame / 2) % 3];
      sprite(g, rows, pigeonInk, x - 6, y - 9, facing < 0);
      if (dead) for (let k = 0; k < 3; k++) P(g, x - 4 + k * 4, y - 12 - k, 42);
    },
  },
  e: {
    w: 14, h: 18, behavior: 'roller', speed: 96, stompable: false,
    paint(g, x, y, frame, facing, t, dead) {
      const flip = facing < 0, ox = x - 10;
      const wx = (dx: number) => (flip ? x + 10 - dx : ox + dx);
      wheel(g, wx(4), y - 4, frame * (dead ? 0 : 1));
      wheel(g, wx(16), y - 4, frame * (dead ? 0 : 1));
      sprite(g, rider, riderInk, ox, y - 17 - (frame % 4 === 0 ? 1 : 0), flip);
      if (!dead && Math.floor(t * 6) % 2) { const hx = flip ? x - 11 : x + 10; P(g, hx, y - 5, 11); P(g, hx + (flip ? -1 : 1), y - 5, 10); }
      if (!dead) R(g, flip ? x + 9 : x - 11, y - 6, 1, 1, 38);
    },
  },
};
