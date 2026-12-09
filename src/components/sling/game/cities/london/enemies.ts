// London's creatures: a Tube mouse, St Paul's pigeons, a Tower raven, a Thames gull. Hitboxes sit inside the art.
import type { EnemyDef } from '../../api';
import { sprite, R } from '../../pix';

const mouse = [
  ['    ii     ', '   iaai  ii', ' iiaaaaaiii', 'iwaaaaaaai ', ' iaaaaaai  ', '  i i i i  '],
  ['    ii     ', '   iaai   i', ' iiaaaaaii ', 'iwaaaaaaai ', ' iaaaaaai  ', '   i i i   '],
];
const pigeon = [
  ['   ii    ', '  iwbi   ', ' ibbbbii ', 'ibbccbbbi', ' iccbbbi ', '  ibbbi  ', '   o o   '],
  ['   ii    ', '  iwbi   ', ' ibbbbi  ', 'iiccbbbii', 'ibbbbbbbi', ' ii   ii ', '   o o   '],
];
const raven = [
  ['    iii   ', '   iiwii  ', '  iiiiiio ', ' iiiiiii  ', 'iiiiiiii  ', ' iiiiiii  ', '   i  i   ', '   o  o   '],
  ['    iii   ', '   iiwii  ', '  iiiiiio ', 'iiiiiiii  ', ' iiiiiiii ', '  iiiiii  ', '  i    i  ', '  o    o  '],
];
const gull = [
  ['ii        ii', ' iwi    iwi ', '  iwwiiwwi  ', '   iwwwwo   ', '    iiii    '],
  ['            ', '            ', 'iiiwwiiwwiii', '  iiwwwwo   ', '    iiii    '],
];

export const enemies: Record<string, EnemyDef> = {
  M: { w: 9, h: 5, behavior: 'walker', speed: 34, stompable: true, paint(g, x, y, f, face, _t, dead) {
    sprite(g, mouse[(f >> 1) & 1], { i: 1, a: dead ? 42 : 16, w: 41 }, Math.round(x - 5), Math.round(y - 6), face < 0);
  } },
  P: { w: 9, h: 7, behavior: 'swooper', speed: 40, stompable: true, paint(g, x, y, f, face, _t, dead) {
    sprite(g, pigeon[(f >> 1) & 1], { i: 1, w: 41, b: dead ? 42 : 15, c: 22, o: 28 }, Math.round(x - 4), Math.round(y - 7), face > 0);
  } },
  R: { w: 9, h: 8, behavior: 'hopper', speed: 46, stompable: true, paint(g, x, y, f, face, _t, dead) {
    sprite(g, raven[(f >> 2) & 1], { i: dead ? 44 : 1, w: 33, o: 31 }, Math.round(x - 5), Math.round(y - 8), face < 0);
    if (!dead) R(g, Math.round(x + (face < 0 ? -3 : 2)), Math.round(y - 7), 1, 1, 12);
  } },
  U: { w: 10, h: 5, behavior: 'flyer', speed: 44, stompable: true, paint(g, x, y, f, face, _t, dead) {
    sprite(g, gull[(f >> 2) & 1], { i: dead ? 42 : 15, w: 41, o: 33 }, Math.round(x - 6), Math.round(y - 5), face < 0);
  } },
};
