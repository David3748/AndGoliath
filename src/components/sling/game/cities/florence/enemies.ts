import type { Ctx, EnemyDef } from '../../api';
import { sprite } from '../../pix';
// A tourist walking backwards for the photo (selfie stick up, sun hat, a camera strap), and a
// Florentine pigeon. Both face right in the art; only the bodies' cores hurt (the engine insets 2 px).
const tInk: Record<string, number> = { k: 1, h: 10, H: 33, s: 32, S: 31, c: 21, C: 22, d: 20, p: 14, P: 15, w: 41, b: 30, m: 42, e: 0 };
const tA = [
  '            m ',
  '            m ',
  '    HHHH   mm ',
  '  hhhhhhhh m  ',
  '   kSsssk  m  ',
  '   ksesek  m  ',
  '    sssk  ss  ',
  '   kcCCck sk  ',
  '  kcCCCCCcs   ',
  '  kcCwCCck    ',
  '  ksCCCCk     ',
  '   kcCCCk     ',
  '   kpppPk     ',
  '   kpPkpk     ',
  '   kpk kpk    ',
  '   kpk  kpk   ',
  '   ks    ks   ',
  '  kbb   kbb   ',
];
const tB = [
  '            m ',
  '            m ',
  '    HHHH   mm ',
  '  hhhhhhhh m  ',
  '   kSsssk  m  ',
  '   ksesek  m  ',
  '    sssk  ss  ',
  '   kcCCck sk  ',
  '  kcCCCCCcs   ',
  '  kcCwCCck    ',
  '  ksCCCCk     ',
  '   kcCCCk     ',
  '   kpppPk     ',
  '    kpPk      ',
  '    kppk      ',
  '    kpkk      ',
  '    kspk      ',
  '   kbbbb      ',
];
const bInk: Record<string, number> = { k: 1, a: 14, b: 15, c: 42, d: 43, n: 21, g: 23, p: 27, h: 9, e: 11 };
const pigeon = [
  ['            kkk  ', '           kdbck ', '           kdbkeh', '           knggk ', ' kkkaaaa  kpnngk ', '  kabbbakbccggk  ', '   kadddbddcbk   ', '    kabbcbcbk    ', '     kackkkk     ', '      kkkh       '],
  ['    kkk     kkk  ', '   kddbk   kdbck ', '   kdddbk  kdbkeh', '    kddbak knggk ', '     kcbbakpnngk ', '  kkakbccbbdggk  ', '   kabbbccddcbk  ', '    kkabcbbbk    ', '      kkkkkk     ', '                 '],
  ['            kkk  ', '           kdbck ', '           kdbkeh', '          kknggk ', '  kkk    kcpnngk ', '   kabkkcbcddgk  ', '    kabbdbdcbk   ', '     kbbdbcbk    ', '     kbbddbk     ', '      kbddk      '],
];
export const enemies: Record<string, EnemyDef> = {
  T: {
    w: 10, h: 17, behavior: 'walker', speed: 22, stompable: true,
    paint(g: Ctx, x, y, f, face, _t, dead) {
      g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4);
      // he walks backwards, so the art faces away from where he goes
      sprite(g, Math.floor(f / 3) % 2 ? tB : tA, tInk, -7, -18, face > 0);
      g.restore();
    },
  },
  P: {
    w: 12, h: 9, behavior: 'flyer', speed: 30, stompable: true,
    paint(g: Ctx, x, y, f, face, _t, dead) {
      const a = [0, 1, 2, 1][Math.abs(Math.floor(f / 2)) % 4];
      g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4);
      sprite(g, pigeon[a], bInk, -8, -10, face < 0); g.restore();
    },
  },
};
