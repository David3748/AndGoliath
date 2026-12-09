// College Park's locals, hand-placed sprites facing right (flipped for left): the grey squirrel that owns
// McKeldin Mall, a leaping one in the elms, a Canada goose with opinions, a student on a rented e-scooter.
import type { Ctx, EnemyDef } from '../../api';
import { sprite, P } from '../../pix';

const pad = (a: string[]) => { const w = Math.max(...a.map((r) => r.length)); return a.map((r) => r.padEnd(w)); };
const SQ = { k: 1, a: 15, b: 16, c: 42, d: 43, e: 18, n: 30, w: 41 };
const squirrel = ([
  [ // run 1: tail up in a question mark
    '  kkk         ',
    ' kbbak        ',
    ' kbaak    kk  ',
    ' kbak    kbbk ',
    '  kbak  kbwkbk',
    '  kbbakkbbbbnk',
    '   kbbbbbaadk ',
    '   kabbbbadek ',
    '    kabbaadk  ',
    '    kk kk kk  ',
  ],
  [ // run 2: tail flicked, legs stretched
    '   kkk        ',
    '  kbbak       ',
    '  kbaak   kk  ',
    '  kbak   kbbk ',
    '  kbak  kbwkbk',
    '   kbakkbbbbnk',
    '   kbbbbbbaadk',
    '  kkabbbbbadek',
    ' kk  kaaadkkk ',
    '      kk   kk ',
  ],
] as string[][]).map(pad);

const GO = { k: 1, a: 45, b: 2, w: 41, c: 44, d: 42, e: 43, f: 6, o: 32, y: 33 };
const goose = ([
  [ // walking, head up
    '         kkk   ',
    '        kaaak  ',
    '        kawwak ',
    '        kakwkoo',
    '        kak  k ',
    '        kak    ',
    '        kak    ',
    '  kkkk  kak    ',
    ' kccccckkaak   ',
    'kdccdcdccccak  ',
    'kecdcdddccccak ',
    ' kedddddcccck  ',
    '  keeeeeeekk   ',
    '   kk  ok      ',
    '     ok o      ',
    '     oo oo     ',
  ],
  [ // the hiss: neck out low, wings half open
    '               ',
    '               ',
    '               ',
    '               ',
    '          kkk  ',
    '  kkk    kaaakk',
    ' kcdck  kawwkoo',
    'kcdcdckkak  k  ',
    'kdccdcdkak     ',
    'kdccdcdcaak    ',
    'kecdcdddccak   ',
    ' kedddddccck   ',
    '  keeeeeeekk   ',
    '   ko  kk      ',
    '   oo  ok      ',
    '  oo   oo      ',
  ],
] as string[][]).map(pad);

const SC = { k: 1, h: 30, s: 32, t: 33, r: 26, q: 27, j: 14, J: 15, m: 16, n: 18, g: 21, G: 22, l: 11, w: 41 };
const scooter = pad([
  '     kkkk     ',
  '    khhhhk    ',
  '    khhstk    ',
  '     ksskk    ',
  '    krqrrk    ',
  '   krqrrrrk   ',
  '   krqrrrkssk ',
  '   krqrrk kk  ',
  '    krrrk  k  ',
  '    kjJjk  kmk',
  '    kjJjjk kmk',
  '    kj kjk kmk',
  '   kjk  kjk kmk',
  '   kkk  kkk kmk',
  '  kGGGGGGGGGGkl',
  '  kkkkkkkkkkkk ',
  ' kmk       kmk ',
  '  k         k  ',
]);

function at(g: Ctx, x: number, y: number, dead: boolean, draw: () => void) {
  g.save(); g.translate(Math.round(x), Math.round(y)); if (dead) g.scale(1, 0.4); draw(); g.restore();
}

export const ENEMIES: Record<string, EnemyDef> = {
  q: {
    w: 10, h: 8, behavior: 'walker', speed: 34, stompable: true,
    paint(g, x, y, f, face, _t, dead) { at(g, x, y, dead, () => sprite(g, squirrel[Math.floor(f / 4) % 2], SQ, -7, -10, face < 0)); },
  },
  j: {
    w: 10, h: 8, behavior: 'hopper', speed: 60, stompable: true,
    paint(g, x, y, f, face, _t, dead) { at(g, x, y, dead, () => sprite(g, squirrel[Math.floor(f / 3) % 2 === 0 ? 1 : 0], SQ, -7, -10, face < 0)); },
  },
  u: {
    w: 12, h: 13, behavior: 'walker', speed: 22, stompable: true,
    paint(g, x, y, f, face, t, dead) {
      const hiss = !dead && Math.floor(t * 0.8 + x * 0.013) % 3 === 0;
      at(g, x, y, dead, () => sprite(g, goose[hiss ? 1 : 0], GO, -7, -16 - (!hiss && Math.floor(f / 6) % 2 ? 1 : 0), face < 0));
    },
  },
  z: {
    w: 12, h: 16, behavior: 'walker', speed: 48, stompable: true,   // patrols its lane, turning at the median and the water
    paint(g, x, y, f, face, t, dead) {
      at(g, x, y, dead, () => {
        sprite(g, scooter, SC, -7, -18, face < 0);
        if (!dead && Math.floor(t * 4) % 2 === 0) { const hx = face < 0 ? -8 : 7; P(g, hx, -4, 41); P(g, hx + (face < 0 ? -1 : 1), -4, 11); }
        if (f % 2 === 0) { P(g, face < 0 ? 4 : -5, -1, 18); }
      });
    },
  },
};
