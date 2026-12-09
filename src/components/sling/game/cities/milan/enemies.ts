// Milan's nuisances: a tourist backing up for the perfect Duomo photo (selfie stick out), and the
// piazza's pigeons, who have seen it all.
import type { Ctx, EnemyDef } from '../../api';
import { sprite } from '../../pix';

const tInk: Record<string, number> = { k: 1, h: 30, s: 32, e: 0, c: 14, C: 13, p: 3, b: 2, m: 42, w: 41 };
const touristA = ['   hhh     ', '  hhhhh  m ', '  hssek m  ', '   sss m   ', '  cCCCcs    ', ' cCCwCCc    ', ' sCCCCC     ', '  CCCCC     ', '  ppppp     ', '  pp pp     ', '  pp pp     ', '  bb bb     '];
const touristB = ['   hhh     ', '  hhhhh  m ', '  hssek m  ', '   sss m   ', '  cCCCcs    ', ' cCCwCCc    ', ' sCCCCC     ', '  CCCCC     ', '  ppppp     ', '   ppp      ', '   pp       ', '   bbb      '];
const pInk: Record<string, number> = { k: 1, a: 14, b: 15, c: 42, d: 43, n: 21, g: 23, p: 27, h: 9, e: 11 };
const bird = [
  ['            kkk  ', '           kdbck ', '           kdbkeh', '           knggk ', ' kkkaaaa  kpnngk ', '  kabbbakbccggk  ', '   kadddbddcbk   ', '    kabbcbcbk    ', '     kackkkk     ', '      kkkh       '],
  ['    kkk     kkk  ', '   kddbk   kdbck ', '   kdddbk  kdbkeh', '    kddbak knggk ', '     kcbbakpnngk ', '  kkakbccbbdggk  ', '   kabbbccddcbk  ', '    kkabcbbbk    ', '      kkkkkk     ', '                 '],
  ['            kkk  ', '           kdbck ', '           kdbkeh', '          kknggk ', '  kkk    kcpnngk ', '   kabkkcbcddgk  ', '    kabbdbdcbk   ', '     kbbdbcbk    ', '     kbbddbk     ', '      kbddk      '],
];
const paintBird = (g: Ctx, x: number, y: number, f: number, face: number, _t: number, dead: boolean) => {
  const a = [0, 1, 2, 1][Math.abs(Math.floor(f / 2)) % 4];
  g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4);
  sprite(g, bird[a], pInk, -8, -10, face < 0); g.restore();
};
const paintTourist = (g: Ctx, x: number, y: number, f: number, face: number, _t: number, dead: boolean) => {
  g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4);
  sprite(g, Math.floor(f / 3) % 2 ? touristB : touristA, tInk, -5, -12, face < 0); g.restore();
};
export const enemies: Record<string, EnemyDef> = {
  T: { w: 8, h: 12, behavior: 'walker', speed: 18, stompable: true, paint: paintTourist },
  P: { w: 12, h: 9, behavior: 'flyer', speed: 28, stompable: true, paint: paintBird },
};
