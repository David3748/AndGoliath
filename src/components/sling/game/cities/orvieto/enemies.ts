import type { Ctx, EnemyDef } from '../../api';
import { sprite } from '../../pix';
// A pigeon of the Corso, and a jackdaw from the tufa cliff (they nest in its Etruscan holes): black with
// a grey nape and a pale eye; it hovers, then dives at you and climbs back.
const pInk: Record<string, number> = { k: 1, a: 14, b: 15, c: 42, d: 43, n: 21, g: 23, p: 27, h: 9, e: 11 };
const jInk: Record<string, number> = { k: 1, a: 1, b: 2, c: 3, d: 44, n: 15, g: 16, p: 2, h: 3, e: 18 };
const bird = [
  ['            kkk  ', '           kdbck ', '           kdbkeh', '           knggk ', ' kkkaaaa  kpnngk ', '  kabbbakbccggk  ', '   kadddbddcbk   ', '    kabbcbcbk    ', '     kackkkk     ', '      kkkh       '],
  ['    kkk     kkk  ', '   kddbk   kdbck ', '   kdddbk  kdbkeh', '    kddbak knggk ', '     kcbbakpnngk ', '  kkakbccbbdggk  ', '   kabbbccddcbk  ', '    kkabcbbbk    ', '      kkkkkk     ', '                 '],
  ['            kkk  ', '           kdbck ', '           kdbkeh', '          kknggk ', '  kkk    kcpnngk ', '   kabkkcbcddgk  ', '    kabbdbdcbk   ', '     kbbdbcbk    ', '     kbbddbk     ', '      kbddk      '],
];
const paintBird = (ink: Record<string, number>) => (g: Ctx, x: number, y: number, f: number, face: number, _t: number, dead: boolean) => {
  const a = [0, 1, 2, 1][Math.abs(Math.floor(f / 2)) % 4];
  g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4);
  sprite(g, bird[a], ink, -8, -10, face < 0); g.restore();
};
export const enemies: Record<string, EnemyDef> = {
  P: { w: 12, h: 9, behavior: 'flyer', speed: 30, stompable: true, paint: paintBird(pInk) },
  J: { w: 12, h: 9, behavior: 'swooper', speed: 20, stompable: true, paint: paintBird(jInk) },
};
