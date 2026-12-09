import type { Ctx, EnemyDef } from '../../api';
import { sprite } from '../../pix';
// San Francisco's hazards: a tech worker on an electric scooter, eyes on his phone, and a western gull
// that has seen your sandwich.
const bInk: Record<string, number> = { k: 1, h: 30, s: 32, f: 41, c: 14, C: 13, p: 2, w: 43, g: 20, e: 0, m: 21 };
const scootA = [
  '   hhh     ', '  hhhhh    ', '  hsse  m  ', '   sss m   ', '  cCfCc    ', ' cCCfCCs   ', ' sCCfCC    ',
  '  CCCCC    ', '  ppppp    ', '  pp pp   g', '  ww ww   g', 'gggggggggg ', ' k      k  ',
];
const scootB = [
  '   hhh     ', '  hhhhh    ', '  hsse   m ', '   sss  m  ', '  cCfCc    ', ' cCCfCCs   ', ' sCCfCC    ',
  '  CCCCC    ', '  ppppp    ', '  pp pp   g', '  ww ww   g', 'gggggggggg ', '  k    k   ',
];
const gInk: Record<string, number> = { k: 1, a: 41, b: 43, c: 42, d: 15, p: 33, e: 0, y: 10 };
const gull = [
  ['            kkk  ', '           kabak ', '           kaakey', '           kaak  ', ' kkkdddd  kaaak  ', '  kdccckkaaaak   ', '   kdbbbaaaak    ', '    kaaaaaak     ', '     kkpkpk      '],
  ['    kkk     kkk  ', '   kdddk   kabak ', '   kdccdk  kaakey', '    kdcbak kaak  ', '     kbbbakaaak  ', '  kkakaaaaaaak   ', '   kaaaaaaaak    ', '    kkkkkkkk     ', '                 '],
];
export const enemies: Record<string, EnemyDef> = {
  B: {
    w: 10, h: 13, behavior: 'walker', speed: 34, stompable: true,
    paint(g: Ctx, x, y, f, face, _t, dead) { g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4); sprite(g, Math.floor(f / 3) % 2 ? scootB : scootA, bInk, -5, -13, face < 0); g.restore(); },
  },
  S: {
    w: 12, h: 8, behavior: 'swooper', speed: 22, stompable: true,
    paint(g: Ctx, x, y, f, face, _t, dead) { g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4); sprite(g, gull[Math.floor(f / 4) % 2], gInk, -8, -9, face < 0); g.restore(); },
  },
};
