// Vienna's pests: the Mozarts in powdered wigs who pace the squares selling concert tickets, and the
// Prater's pigeons. Hand-placed frames, facing right.
import type { Ctx, EnemyDef } from '../../api';
import { sprite } from '../../pix';

// a ticket tout in a red frock coat and a white wig, a fan of tickets held out
const mozInk = { k: 1, w: 11, x: 42, s: 33, f: 32, r: 26, d: 25, g: 10, b: 2 };
const moz = [
  ['   kkkk   ', '  kwwwwk  ', ' kwxwwxwk ', ' kwkffkwk ', '  kfffk   ', '  kkfkk   ', ' krrxrrk  ', 'krrrxrrrkg', 'kdrrxrrkgg', ' kdrrrdk  ', ' kdrrrdk  ', '  kbkbk   ', '  kb kb   ', ' kkk kkk  '],
  ['   kkkk   ', '  kwwwwk  ', ' kwxwwxwk ', ' kwkffkwk ', '  kfffk   ', '  kkfkk   ', ' krrxrrk  ', 'krrrxrrrkg', 'kdrrxrrkgg', ' kdrrrdk  ', ' kdrrrdk  ', '  kbkbk   ', '  kbkb    ', '  kkkk    '],
];
const pigInk = { k: 1, a: 14, b: 15, c: 42, d: 43, n: 22, g: 23, e: 33, f: 32 };
const pig = [
  ['       kkk  ', '      kcdkk ', '      kcked ', '  kk  knggk ', ' kabkkbngk  ', 'kabbbbbbbk  ', ' kaabcbbk   ', '  kkkkkk    ', '    f f     ', '    f  f    '],
  ['            ', '       kkk  ', '      kcdkk ', '  kk  kcked ', ' kabkknggk  ', 'kabbbbbngk  ', ' kaabcbbk   ', '  kkkkkk    ', '    f f     ', '   f   f    '],
];

export const enemies: Record<string, EnemyDef> = {
  m: {
    w: 10, h: 14, behavior: 'walker', speed: 12, stompable: true,
    paint(g: Ctx, x, y, f, face, _t, dead) {
      const fr = moz[Math.floor(f / 2) % 2];
      g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.35);
      sprite(g, fr, mozInk, -5, -14, face < 0); g.restore();
    },
  },
  // a pigeon: 'P' on the map ('q' is the canal quay, and a legend letter wins, so as 'q' it never appeared)
  P: {
    w: 11, h: 9, behavior: 'walker', speed: 14, stompable: true,
    paint(g: Ctx, x, y, f, face, _t, dead) {
      const fr = pig[Math.floor(f / 2) % 2];
      g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4);
      sprite(g, fr, pigInk, -6, -10, face < 0); g.restore();
    },
  },
};
