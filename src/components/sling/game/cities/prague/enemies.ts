// Prague's pests: the Old Town's pigeons, bobbing along the ridges, and the castle's jackdaws, which
// hang in the air over the bridge and dive at you. Hand-placed frames, facing right.
import type { Ctx, EnemyDef } from '../../api';
import { sprite } from '../../pix';

const pigeonInk = { k: 1, a: 14, b: 15, c: 42, d: 43, n: 22, g: 23, e: 33, f: 32 };
const pigeon = [
  ['       kkk  ', '      kcdkk ', '      kcked ', '  kk  knggk ', ' kabkkbngk  ', 'kabbbbbbbk  ', ' kaabcbbk   ', '  kkkkkk    ', '    f f     ', '    f  f    '],
  ['            ', '       kkk  ', '      kcdkk ', '  kk  kcked ', ' kabkknggk  ', 'kabbbbbngk  ', ' kaabcbbk   ', '  kkkkkk    ', '    f f     ', '   f   f    '],
  ['            ', '            ', '        kkk ', '  kk   kcdkk', ' kabkkkkcked', 'kabbbbbnggk ', ' kaabcbbbk  ', '  kkkkkkk   ', '    f f     ', '    f f     '],
];
const dawInk = { k: 1, a: 45, b: 2, c: 3, e: 18, f: 42, g: 15 };
const daw = [
  ['  kk         ', ' kbbk        ', ' kbbbk   kkk ', '  kbbbk kbbek', 'kkkbbbbbbbbkf', 'kaaabbbbbbk  ', ' kkaaabbkk   ', '    kkkk     '],
  ['             ', '             ', '         kkk ', 'kk      kbbek', 'kabkkkkbbbbkf', ' kabbbbbbbk  ', '  kkabbbbk   ', '   kkbbbk    ', '     kk      '],
  ['             ', '             ', '         kkk ', '        kbbek', ' kkkkkkbbbbkf', 'kabbbbbbbbk  ', ' kbbbbbbk    ', '  kbbbk      ', '   kkk       '],
];

export const enemies: Record<string, EnemyDef> = {
  q: {
    w: 11, h: 9, behavior: 'walker', speed: 14, stompable: true,
    paint(g: Ctx, x, y, f, face, _t, dead) {
      const fr = dead ? pigeon[0] : pigeon[[0, 1, 0, 2][Math.floor(f / 2) % 4]];
      g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4);
      sprite(g, fr, pigeonInk, -6, -10, face < 0); g.restore();
    },
  },
  j: {
    w: 12, h: 8, behavior: 'swooper', speed: 22, stompable: true,
    paint(g: Ctx, x, y, f, face, _t, dead) {
      const fr = daw[[0, 1, 2, 1][Math.floor(f / 1.5) % 4]];
      g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, -1);
      sprite(g, fr, dawInk, -6, -9, face < 0); g.restore();
    },
  },
};
