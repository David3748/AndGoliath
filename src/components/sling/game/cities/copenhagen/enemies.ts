import type { Ctx, EnemyDef } from '../../api';
import { sprite } from '../../pix';
// A cyclist in a hurry (walker, stompable) and a herring gull (flyer). Both face right in the art.
const cInk: Record<string, number> = { k: 1, h: 33, s: 32, j: 15, J: 16, p: 2, w: 41, f: 42 };
const cyclist = [
  ['    kkk     ', '   khhhk    ', '   ksssk    ', '    kjjk    ', '   kjjJjkk  ', '   kjJjjk   ', '   kpppk    ', ' kk kp kk kk', 'kffk kpk kffk', 'kwfk kk  kfwk', ' kk       kk '],
  ['    kkk     ', '   khhhk    ', '   ksssk    ', '    kjjk    ', '   kjjJjkk  ', '   kjJjjk   ', '   kpppk    ', ' kk  kpkk kk', 'kfwk kpk kwfk', 'kffk  kk kffk', ' kk       kk '],
];
const gInk: Record<string, number> = { k: 1, w: 41, g: 42, y: 33, d: 44 };
const gull = [
  ['           ', ' kk     kk ', 'kddk   kddk', '  kgk kgk  ', '   kwwwkyy ', '    kkk    '],
  ['           ', '           ', 'kkgggwwwkyy', '  kgwwwk   ', '   kkkk    ', '           '],
];
export const enemies: Record<string, EnemyDef> = {
  C: {
    w: 12, h: 14, behavior: 'walker', speed: 28, stompable: true,
    paint(g: Ctx, x, y, f, face, _t, dead) {
      g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4);
      sprite(g, cyclist[Math.floor(f / 4) % 2], cInk, -7, -11, face < 0); g.restore();
    },
  },
  M: {
    w: 12, h: 8, behavior: 'flyer', speed: 26, stompable: true,
    paint(g: Ctx, x, y, f, face, _t, dead) {
      g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4);
      sprite(g, gull[Math.floor(f / 4) % 2], gInk, -6, -7, face < 0); g.restore();
    },
  },
};
