import type { Ctx, EnemyDef } from '../../api';
import { sprite } from '../../pix';
// Rome's hazards are mostly social: a gladiator who charges for photos (helmet crest, red cloak, plastic
// sword), the Vatican's crowd walking the wrong way, a pigeon, and a yellow-legged gull that dives for
// whatever you're holding.
const xInk: Record<string, number> = { k: 1, h: 43, H: 42, c: 26, C: 27, s: 32, S: 31, a: 33, b: 30, m: 41, e: 0, r: 25 };
const gladA = [
  '    CCCC    ', '   CChhhC   ', '    hhhhh   ', '   hhssse   ', '   hHsss  m ', '    ksk   m ',
  '  rrcaaarr m ', ' rrcaaaaarrm ', ' r caaaaasm  ', ' r SbbbbSs   ', '   bbbbbb   ', '   kssks    ',
  '   ks  ks   ', '   ks  ks   ', '  kbb  kbb  ',
];
const gladB = [
  '    CCCC    ', '   CChhhC   ', '    hhhhh   ', '   hhssse   ', '   hHsss  m ', '    ksk   m ',
  '  rrcaaarr m ', ' rrcaaaaarrm ', ' r caaaaasm  ', ' r SbbbbSs   ', '   bbbbbb   ', '    kssk    ',
  '    kssk    ', '    ksk     ', '   kbbk     ',
];
// the Vatican's crowd lives only in the B-side's photograph, so it is sepia too (and the audio-guide is gold)
const cInk: Record<string, number> = { k: 1, h: 30, s: 32, c: 31, C: 30, p: 30, w: 10, e: 0, b: 1, g: 33 };
const crowdA = ['   hhh   ', '  hhhhh  ', '  hssek  ', '   sss g ', '  cCCCcgg', ' cCCwCCc ', ' sCCCCCs ', '  CCCCC  ', '  ppppp  ', '  pp pp  ', '  pp pp  ', '  bb bb  '];
const crowdB = ['   hhh   ', '  hhhhh  ', '  hssek  ', '   sss g ', '  cCCCcgg', ' cCCwCCc ', ' sCCCCCs ', '  CCCCC  ', '  ppppp  ', '   ppp   ', '   pp    ', '   bbb   '];
const pInk: Record<string, number> = { k: 1, a: 14, b: 15, c: 42, d: 43, n: 21, g: 23, p: 27, h: 9, e: 11 };
const gInk: Record<string, number> = { k: 1, a: 42, b: 43, c: 41, d: 41, n: 41, g: 18, p: 33, h: 33, e: 11 };
const bird = [
  ['            kkk  ', '           kdbck ', '           kdbkeh', '           knggk ', ' kkkaaaa  kpnngk ', '  kabbbakbccggk  ', '   kadddbddcbk   ', '    kabbcbcbk    ', '     kackkkk     ', '      kkkh       '],
  ['    kkk     kkk  ', '   kddbk   kdbck ', '   kdddbk  kdbkeh', '    kddbak knggk ', '     kcbbakpnngk ', '  kkakbccbbdggk  ', '   kabbbccddcbk  ', '    kkabcbbbk    ', '      kkkkkk     ', '                 '],
  ['            kkk  ', '           kdbck ', '           kdbkeh', '          kknggk ', '  kkk    kcpnngk ', '   kabkkcbcddgk  ', '    kabbdbdcbk   ', '     kbbdbcbk    ', '     kbbddbk     ', '      kbddk      '],
];
const paintBird = (ink: Record<string, number>, s = 1) => (g: Ctx, x: number, y: number, f: number, face: number, _t: number, dead: boolean) => {
  const a = [0, 1, 2, 1][Math.abs(Math.floor(f / 2)) % 4];
  g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4); if (s !== 1) g.scale(s, s);
  sprite(g, bird[a], ink, -8, -10, face < 0); g.restore();
};
const walker = (a: string[], b: string[], ink: Record<string, number>, w: number) => (g: Ctx, x: number, y: number, f: number, face: number, _t: number, dead: boolean) => {
  g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4);
  sprite(g, Math.floor(f / 3) % 2 ? b : a, ink, -Math.floor(w / 2), -a.length, face < 0); g.restore();
};
export const enemies: Record<string, EnemyDef> = {
  X: { w: 10, h: 15, behavior: 'walker', speed: 26, stompable: true, paint: walker(gladA, gladB, xInk, 12) },
  C: { w: 8, h: 12, behavior: 'walker', speed: 18, stompable: true, paint: walker(crowdA, crowdB, cInk, 9) },
  P: { w: 12, h: 9, behavior: 'flyer', speed: 30, stompable: true, paint: paintBird(pInk) },
  // the gull: 'V' on the map ('S' is the ruins' one-way cornice, and a legend letter wins, so as 'S' it never flew)
  V: { w: 12, h: 9, behavior: 'swooper', speed: 20, stompable: true, paint: paintBird(gInk) },
};
