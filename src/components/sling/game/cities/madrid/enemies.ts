// Madrid's pests: the monk parakeets (cotorras) that took over the city's parks, loud and green, diving
// at anyone near their nests; and the Plaza's pigeons, strutting. Both stompable; hitboxes smaller than art.
import type { Ctx, EnemyDef } from '../../api';
import { sprite } from '../../pix';

const parrotInk = { k: 1, g: 20, G: 21, l: 22, y: 10, b: 15, o: 32, e: 41 };
const parrot = [
  ['      kkk    ', '     kGGlk   ', '    kGekGlko ', '    kGGGlkoo ', ' kk kyyGGk   ', 'kbgkGyyGGk   ', ' kbgGGGGk    ', '  kkgGGgk    ', '    kkbbk    ', '      kbbk   ', '       kk    '],
  ['   kkkk      ', '  kgGGGk kk  ', '   kkGGGkGlk ', '     kGGekGlo', '     kyyGGlko', '    kyyGGGk  ', '   kgGGGGk   ', '  kgGGggk    ', '   kkkbbk    ', '      kbbk   ', '       kk    '],
];
const pigeonInk = { k: 1, a: 14, b: 15, c: 16, d: 43, n: 22, p: 26, f: 33 };
const pigeon = [
  ['      kk  ', '     kcck ', '     kckfk', '     knk  ', ' kkkkbnk  ', 'kbbbbbbk  ', ' kdbbbbk  ', '  kkkkk   ', '   f f    '],
  ['          ', '      kk  ', '  kkkkcck ', ' kbbbbckfk', 'kbbbbbnk  ', ' kdbbbbk  ', '  kkkkk   ', '   f  f   ', '          '],
];

export const enemies: Record<string, EnemyDef> = {
  q: {
    w: 11, h: 9, behavior: 'swooper', speed: 24, stompable: true,
    paint(g: Ctx, x, y, f, face, t, dead) {
      const fr = parrot[Math.floor(t * 10) % 2];
      g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4);
      sprite(g, fr, parrotInk, -6, -11, face < 0); g.restore(); void f;
    },
  },
  p: {
    w: 9, h: 7, behavior: 'walker', speed: 14, stompable: true,
    paint(g: Ctx, x, y, f, face, t, dead) {
      const fr = pigeon[Math.floor(t * 4) % 2];
      g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4);
      sprite(g, fr, pigeonInk, -5, -9, face < 0); g.restore(); void f;
    },
  },
};
