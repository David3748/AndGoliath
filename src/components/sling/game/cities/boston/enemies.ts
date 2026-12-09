import type { Ctx, EnemyDef } from '../../api';
import { sprite } from '../../pix';
// Boston's hazard: a commuter in a Bruins toque and a parka, iced coffee in January, walking fast and
// not moving for anyone.
const ink: Record<string, number> = { k: 1, t: 10, T: 1, s: 32, e: 0, p: 3, P: 2, c: 33, w: 41, j: 13 };
const a = ['   TtT    ', '  TtTtT   ', '  sss e   ', '   sss  w ', '  pPpPp  c', ' pPpPpPp c', ' sPpPpPs  ', '  pPpPp   ', '  jjjjj   ', '  jj jj   ', '  jj jj   ', '  kk kk   '];
const b = ['   TtT    ', '  TtTtT   ', '  sss e   ', '   sss  w ', '  pPpPp  c', ' pPpPpPp c', ' sPpPpPs  ', '  pPpPp   ', '  jjjjj   ', '   jjj    ', '   jj     ', '   kkk    '];
export const enemies: Record<string, EnemyDef> = {
  C: {
    w: 9, h: 12, behavior: 'walker', speed: 24, stompable: true,
    paint(g: Ctx, x, y, f, face, _t, dead) { g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4); sprite(g, Math.floor(f / 3) % 2 ? b : a, ink, -5, -12, face < 0); g.restore(); },
  },
};
