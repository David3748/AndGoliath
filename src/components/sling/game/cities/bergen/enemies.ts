import type { Ctx, EnemyDef } from '../../api';
import { sprite } from '../../pix';
// A herring gull off the Vågen: white with a grey back and black wingtips, a yellow bill. It hovers over
// the water, then dives at you and climbs back.
const ink: Record<string, number> = { k: 1, a: 42, b: 41, c: 43, d: 15, n: 41, g: 43, p: 33, h: 33, e: 11 };
const bird = [
  ['            kkk  ', '           kbbck ', '           kbbkeh', '           knggk ', ' kkkaaaa  kpnngk ', '  kabbbakbccggk  ', '   kadddbddcbk   ', '    kabbcbcbk    ', '     kackkkk     ', '      kkkh       '],
  ['    kkk     kkk  ', '   kddbk   kbbck ', '   kdddbk  kbbkeh', '    kddbak knggk ', '     kcbbakpnngk ', '  kkakbccbbdggk  ', '   kabbbccddcbk  ', '    kkabcbbbk    ', '      kkkkkk     ', '                 '],
  ['            kkk  ', '           kbbck ', '           kbbkeh', '          kknggk ', '  kkk    kcpnngk ', '   kabkkcbcddgk  ', '    kabbdbdcbk   ', '     kbbdbcbk    ', '     kbbddbk     ', '      kbddk      '],
];
const paintGull = (g: Ctx, x: number, y: number, f: number, face: number, _t: number, dead: boolean) => {
  const a = [0, 1, 2, 1][Math.abs(Math.floor(f / 2)) % 4];
  g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4);
  sprite(g, bird[a], ink, -8, -10, face < 0); g.restore();
};
export const enemies: Record<string, EnemyDef> = {
  g: { w: 12, h: 9, behavior: 'swooper', speed: 20, stompable: true, paint: paintGull },
};
