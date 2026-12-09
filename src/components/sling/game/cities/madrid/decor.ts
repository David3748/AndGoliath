// Madrid's props: the fernandina lamp (checkpoint), the Crystal Palace's door (goal), blue azulejo street
// plaques (signs), the Metro's red diamond over Antonio Palacios' kiosk (the B-side door), the Debod
// pylons, Philip III on his horse, the Cervantes monument, the Cibeles chariot, Minerva on the Círculo,
// the Puerta de Alcalá, the Crystal Palace and its cypresses, benches, napping cats, a Madrid sun.
import type { Ctx } from '../../api';
import { R, P, E, L, poly, hash, dither } from '../../pix';
import { CAM } from './tiles';

function lamp(g: Ctx, x: number, y: number, lit: boolean, t: number) {
  // the fernandina: fluted iron post, a crowned four-sided lantern
  R(g, x - 1, y - 30, 3, 30, 1); R(g, x, y - 30, 1, 28, 2); R(g, x - 3, y - 4, 7, 4, 1); R(g, x - 2, y - 4, 5, 1, 3);
  R(g, x - 3, y - 12, 7, 2, 1);
  R(g, x - 4, y - 40, 9, 10, 1); R(g, x - 3, y - 39, 7, 8, lit ? 10 : 2); if (lit) { R(g, x - 2, y - 38, 5, 6, 11); R(g, x - 1, y - 37, 3, 3, 41); }
  R(g, x - 5, y - 42, 11, 2, 1); poly(g, 1, [x - 3, y - 42, x, y - 46, x + 4, y - 42]); P(g, x, y - 47, lit ? 11 : 1);
  if (lit) { g.globalAlpha = 0.18 + Math.sin(t * 3) * 0.03; E(g, x, y - 35, 14, 12, 11); g.globalAlpha = 1; }
}

function glassPalace(g: Ctx, x: number, y: number, t: number) {
  // the Palacio de Cristal (1887): iron and glass, a barrel vault and a glass dome, on a brick base
  const gl = (a: number, b: number, w: number, h: number) => { R(g, a, b, w, h, 17); for (let k = a; k < a + w; k += 4) R(g, k, b, 1, h, 42); for (let j = b; j < b + h; j += 5) R(g, a, j, w, 1, 42); };
  gl(x - 64, y - 46, 128, 30);
  poly(g, 18, [x - 64, y - 46, x - 50, y - 60, x + 50, y - 60, x + 64, y - 46]);
  for (let k = x - 48; k < x + 50; k += 6) L(g, k, y - 60, k + (k - x) * 0.25, y - 46, 42);
  E(g, x, y - 66, 22, 18, 17); for (let k = -18; k <= 18; k += 6) L(g, x + k, y - 50, x + Math.round(k * 0.2), y - 82, 42); R(g, x - 22, y - 66, 44, 2, 42);
  R(g, x - 2, y - 90, 4, 8, 42); P(g, x, y - 92, 11);
  // sun glancing off the glass
  const s = Math.floor(t * 0.6) % 6; R(g, x - 50 + s * 18, y - 44, 2, 26, 41);
  R(g, x - 66, y - 16, 132, 16, 31); for (let k = x - 64; k < x + 66; k += 8) R(g, k, y - 14, 4, 12, 30);
  // the portico and its door: the goal
  R(g, x - 12, y - 52, 24, 52, 18); poly(g, 43, [x - 14, y - 52, x, y - 62, x + 14, y - 52]); R(g, x - 8, y - 40, 16, 40, 0); R(g, x - 7, y - 39, 14, 39, 17);
  for (let j = y - 36; j < y; j += 6) R(g, x - 7, j, 14, 1, 42);
}

function cypress(g: Ctx, x: number, y: number, h: number) {
  // the swamp cypresses standing in the pond: rust-green spires on flared trunks
  R(g, x - 3, y - 6, 7, 6, 30); R(g, x - 2, y - 14, 5, 8, 30);
  poly(g, 20, [x - 7, y - 10, x, y - h, x + 7, y - 10]); poly(g, 21, [x - 5, y - 14, x - 1, y - h + 6, x + 2, y - 14]);
  for (let j = y - h + 8; j < y - 12; j += 5) P(g, x + 2, j, 22);
}

function felipe(g: Ctx, x: number, y: number) {
  // Philip III on his horse (Giambologna and Tacca), bronze gone dark, on the plinth's top
  const k = { k: 1, b: 2, c: 3, h: 15 };
  const rows = ['        kk     ', '       kbbk    ', '       kbk     ', '      kbbk  kk ', '   kkkbbbbkkbbk', '  kbbbbbbbbbbk ', ' kbbcbbbbbbbk  ', ' kbk kbk kbk   ', ' kbk kbk  kbk  ', ' kk  kk    kk  '];
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== ' ') P(g, x - 7 + i, y - rows.length + j, (k as Record<string, number>)[r[i]]); });
  P(g, x + 1, y - 9, 15);
}

function cibelesStatue(g: Ctx, x: number, y: number) {
  // Cybele in her chariot drawn by two lions, white marble
  R(g, x - 14, y - 10, 28, 10, 43); R(g, x - 14, y - 10, 28, 1, 41);
  E(g, x - 8, y - 14, 6, 5, 18); E(g, x - 10, y - 18, 3, 3, 18); R(g, x - 14, y - 11, 3, 3, 18);
  E(g, x + 3, y - 15, 5, 5, 18); E(g, x + 6, y - 20, 3, 3, 18);
  R(g, x + 6, y - 30, 8, 18, 43); R(g, x + 6, y - 30, 2, 18, 41); E(g, x + 10, y - 33, 3, 3, 18); R(g, x + 7, y - 38, 6, 3, 42);
  E(g, x + 12, y - 12, 6, 6, 42); E(g, x + 12, y - 12, 4, 4, 43);
}

function cervantes(g: Ctx, x: number, y: number) {
  // the Cervantes monument; in front, Don Quixote on Rocinante and Sancho on his donkey
  R(g, x - 10, y - 70, 20, 70, 43); R(g, x - 10, y - 70, 2, 70, 41); R(g, x - 14, y - 20, 28, 20, 42); R(g, x - 6, y - 84, 12, 14, 18); E(g, x, y - 88, 4, 4, 42);
  R(g, x - 2, y - 50, 5, 12, 16); E(g, x, y - 54, 3, 3, 16);
  // Quixote: tall and thin on a thin horse; Sancho: round on a donkey
  R(g, x - 40, y - 12, 14, 6, 1); R(g, x - 40, y - 6, 1, 6, 1); R(g, x - 28, y - 6, 1, 6, 1); R(g, x - 26, y - 16, 2, 6, 1);
  R(g, x - 35, y - 26, 2, 14, 1); P(g, x - 34, y - 27, 1); L(g, x - 37, y - 30, x - 30, y - 20, 1);
  R(g, x + 22, y - 9, 10, 5, 1); R(g, x + 22, y - 4, 1, 4, 1); R(g, x + 31, y - 4, 1, 4, 1); E(g, x + 27, y - 13, 3, 3, 1); P(g, x + 27, y - 17, 1); R(g, x + 32, y - 12, 2, 4, 1);
}

function debodGate(g: Ctx, x: number, y: number, h: number) {
  // a pylon gate of the Temple of Debod: two sandstone posts, 48 px apart outside, under the lintel (the
  // lintel is the platform). Lit on the west face, shadowed east; course lines, a battered foot, a torus
  for (const dx of [0, 39]) {
    const px = x + dx;
    R(g, px - 1, y - h, 11, h, 30); R(g, px, y - h, 9, h, 32); R(g, px, y - h, 2, h, 33); R(g, px + 7, y - h, 2, h, 31);
    for (let j = y - h + 5; j < y - 4; j += 6) { R(g, px, j, 9, 1, 31); P(g, px + 1, j, 32); }
    R(g, px - 2, y - 5, 13, 5, 31); R(g, px - 2, y - 5, 13, 1, 33); R(g, px - 2, y - 4, 2, 4, 32);
    R(g, px - 1, y - h + 1, 11, 2, 33); R(g, px - 1, y - h + 3, 11, 1, 30);
    // carved reliefs, worn: a figure's profile and a column of glyphs
    for (let j = y - h + 10; j < y - 12; j += 4) { P(g, px + 4, j, 30); if (hash(px, j) < 0.6) P(g, px + 5, j + 1, 30); }
  }
  // the shadow the lintel throws on the gravel, long and to the right
  g.globalAlpha = 0.25; R(g, x + 4, y - 1, 56, 1, 1); g.globalAlpha = 1;
}
function temple(g: Ctx, x: number, y: number, t: number) {
  // the temple itself (2nd c. BC, given by Egypt in 1968): battered sandstone walls, a cavetto cornice
  // with its torus moulding, a winged sun disc over the dark doorway; it stands over its reflecting pool
  poly(g, 31, [x - 2, y, x + 3, y - 54, x + 67, y - 54, x + 72, y]);
  poly(g, 32, [x, y, x + 5, y - 52, x + 63, y - 52, x + 68, y]);
  poly(g, 33, [x, y, x + 5, y - 52, x + 9, y - 52, x + 5, y]);
  for (let j = y - 46; j < y; j += 6) { R(g, x + 4, j, 60, 1, 31); for (let k = x + 8 + ((j / 6) % 2) * 6; k < x + 62; k += 12) R(g, k, j - 5, 1, 5, 31); }
  R(g, x + 2, y - 56, 66, 2, 33); R(g, x + 1, y - 58, 68, 2, 32); R(g, x, y - 62, 70, 4, 33); R(g, x - 1, y - 63, 72, 1, 10); R(g, x, y - 59, 70, 1, 30);
  for (let k = x + 2; k < x + 68; k += 3) P(g, k, y - 60, 31);
  // the doorway and the light inside it
  R(g, x + 25, y - 36, 20, 36, 30); R(g, x + 27, y - 34, 16, 34, 0); R(g, x + 28, y - 33, 3, 33, 2);
  R(g, x + 24, y - 38, 22, 2, 33);
  // winged sun disc
  E(g, x + 35, y - 45, 2, 2, 27); R(g, x + 26, y - 46, 7, 1, 30); R(g, x + 38, y - 46, 7, 1, 30); R(g, x + 28, y - 45, 4, 1, 30); R(g, x + 39, y - 45, 4, 1, 30);
  // the reflecting pool in front, catching the sky
  R(g, x - 10, y, 90, 3, 16); R(g, x - 10, y, 90, 1, 18);
  const s = Math.floor(t * 2) % 30; R(g, x - 6 + s * 3, y + 1, 4, 1, 41);
}
function oso(g: Ctx, x: number, y: number, t: number) {
  // El Oso y el Madroño: the bear on its hind legs at the strawberry tree, bronze, on a granite plinth
  R(g, x - 12, y - 14, 24, 14, 42); R(g, x - 12, y - 14, 24, 1, 41); R(g, x - 12, y - 13, 2, 13, 43); R(g, x + 10, y - 13, 2, 13, 15);
  R(g, x - 13, y - 16, 26, 2, 43); R(g, x - 13, y - 16, 26, 1, 41); R(g, x - 4, y - 10, 8, 4, 16);
  // the madroño: a twisted trunk and a round crown with red fruit
  R(g, x + 4, y - 40, 3, 24, 30); R(g, x + 5, y - 40, 1, 24, 31); P(g, x + 3, y - 30, 30);
  E(g, x + 5, y - 46, 12, 9, 20); E(g, x + 2, y - 48, 8, 6, 21); for (let k = 0; k < 8; k++) P(g, x - 5 + Math.floor(hash(k, 4) * 20), y - 52 + Math.floor(hash(4, k) * 12), k % 2 ? 27 : 26);
  // the bear: reaching up the trunk
  const kk = { k: 1, b: 30, c: 31 };
  const rows = ['  kk    ', ' kbbk kk', ' kbbbkck', 'kbbbbbk ', 'kbbcbbk ', 'kbbbbbk ', ' kbbbbk ', ' kbbbbk ', ' kbbbbk ', ' kbk kbk', ' kk  kk '];
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== ' ') P(g, x - 5 + i, y - 16 - rows.length + j, (kk as Record<string, number>)[r[i]]); });
  void t;
}
function stationSky(g: Ctx, t: number) {
  // Andén 0, Chamberí (closed 1966), as an old photograph: the tiled barrel vault, a row of bare bulbs,
  // enamel ads in their tiled frames, brown haze, the lens's vignette, grain and a scratch
  CAM.world = 'anden'; CAM.y = 0;
  R(g, 0, 0, 320, 180, 9);
  for (let j = 0; j < 60; j++) { const w = Math.round(160 * Math.sqrt(Math.max(0, 1 - (60 - j) * (60 - j) / 3600))); R(g, 160 - w, j, w * 2, 1, j < 20 ? 31 : j < 40 ? 32 : 33); }
  for (let y = 66; y < 150; y += 6) { R(g, 0, y, 320, 1, 32); for (let x = (y / 6) % 2 ? 0 : 6; x < 320; x += 12) R(g, x, y - 5, 1, 5, 32); }
  for (let k = 0; k < 4; k++) { const x = 30 + k * 80; R(g, x, 78, 44, 30, 30); R(g, x + 2, 80, 40, 26, k % 2 ? 33 : 10); R(g, x + 6, 84, 14, 14, k % 2 ? 31 : 32); R(g, x + 24, 86, 14, 2, 31); R(g, x + 24, 92, 12, 1, 31); }
  for (let k = 0; k < 6; k++) { const x = 26 + k * 54, on = (Math.floor(t * 9) + k * 5) % 37 !== 0; R(g, x, 22, 1, 10, 30); E(g, x, 34, 2, 2, on ? 11 : 31); if (on) { g.globalAlpha = 0.12; E(g, x, 36, 18, 10, 11); g.globalAlpha = 1; } }
  R(g, 0, 150, 320, 30, 31); dither(g, 0, 146, 320, 4, 32, 31, 0.5);
  for (let j = 0; j < 24; j++) { const w = 24 - j; R(g, 0, j, w * 3, 1, 30); R(g, 320 - w * 3, j, w * 3, 1, 30); R(g, 0, 179 - j, w * 3, 1, 30); R(g, 320 - w * 3, 179 - j, w * 3, 1, 30); }
  const f = Math.floor(t * 10);
  for (let i = 0; i < 60; i++) P(g, Math.floor(hash(i, f) * 320), Math.floor(hash(f, i + 99) * 180), i % 3 ? 31 : 11);
  if (f % 7 < 4) { const x = 30 + Math.floor(hash(Math.floor(f / 7), 5) * 260); R(g, x, 0, 1, 180, 30); }
}
export { stationSky };

function minerva(g: Ctx, x: number, y: number) {
  // Minerva on the Círculo's roof: helmet, spear, a tall pedestal
  R(g, x - 5, y - 26, 10, 26, 42); R(g, x - 5, y - 26, 2, 26, 43); R(g, x - 7, y - 28, 14, 3, 43);
  R(g, x - 2, y - 44, 5, 16, 1); E(g, x, y - 47, 3, 3, 1); R(g, x - 3, y - 52, 6, 3, 1); P(g, x + 3, y - 53, 1);
  R(g, x + 5, y - 58, 1, 30, 1); R(g, x - 6, y - 40, 4, 8, 1);
}

function alcala(g: Ctx, x: number, y: number) {
  // the Puerta de Alcalá: five openings (three arches, two square), the attic with its coat of arms
  R(g, x - 72, y - 80, 144, 80, 18); R(g, x - 72, y - 80, 2, 80, 41); R(g, x + 70, y - 80, 2, 80, 43);
  R(g, x - 76, y - 84, 152, 4, 41); R(g, x - 76, y - 80, 152, 2, 43);
  for (const [dx, w, arch] of [[-60, 14, 0], [-34, 20, 1], [-10, 20, 1], [14, 20, 1], [46, 14, 0]] as [number, number, number][]) {
    R(g, x + dx, y - 44, w, 44, 13);
    if (arch) E(g, x + dx + w / 2, y - 44, w / 2, 8, 13);
    R(g, x + dx + 2, y - 40, 2, 40, 14);
  }
  for (const dx of [-46, -16, 14, 44]) R(g, x + dx - 2, y - 76, 4, 30, 43);
  R(g, x - 26, y - 104, 52, 20, 18); R(g, x - 26, y - 104, 52, 2, 41); E(g, x, y - 96, 8, 6, 43); E(g, x, y - 96, 4, 4, 32);
  R(g, x - 34, y - 108, 8, 6, 42); R(g, x + 26, y - 108, 8, 6, 42);
}

function bench(g: Ctx, x: number, y: number) {
  R(g, x - 10, y - 7, 20, 2, 30); R(g, x - 10, y - 7, 20, 1, 32); R(g, x - 10, y - 12, 20, 2, 30); R(g, x - 10, y - 12, 20, 1, 32);
  R(g, x - 9, y - 5, 2, 5, 1); R(g, x + 7, y - 5, 2, 5, 1); R(g, x - 9, y - 12, 1, 7, 1); R(g, x + 8, y - 12, 1, 7, 1);
}
function cat(g: Ctx, x: number, y: number, t: number) {
  // a madrileño (they're called gatos) asleep in the sun; the tail flicks now and then
  E(g, x, y - 3, 5, 3, 1); E(g, x - 5, y - 4, 3, 2, 1); P(g, x - 7, y - 7, 1); P(g, x - 4, y - 7, 1);
  E(g, x, y - 3, 4, 2, 31); P(g, x - 5, y - 5, 31);
  const f = Math.floor(t * 1.3) % 5 === 0 ? 1 : 0; R(g, x + 5, y - 2 - f, 4, 1, 1); P(g, x + 9, y - 3 - f * 2, 1);
}
function pigeons(g: Ctx, x: number, y: number, t: number) {
  for (let k = 0; k < 3; k++) { const bx = x + k * 9, peck = Math.floor(t * 3 + k * 1.7) % 3 === 0 ? 1 : 0; E(g, bx, y - 3, 3, 2, 15); P(g, bx + 3, y - 5 + peck, 16); P(g, bx + 4, y - 5 + peck, 33); P(g, bx - 1, y - 1, 33); P(g, bx + 1, y - 1, 33); }
}

function metroKiosk(g: Ctx, x: number, y: number, t: number) {
  // the Metro's red diamond on its post over the stair down (Gran Vía station's entrance)
  R(g, x - 10, y - 2, 20, 2, 1); R(g, x - 8, y - 8, 16, 6, 0); for (let j = 0; j < 3; j++) R(g, x - 7 + j * 2, y - 7 + j * 2, 14 - j * 4, 1, 2);
  R(g, x - 10, y - 14, 1, 12, 1); R(g, x + 9, y - 14, 1, 12, 1); R(g, x - 10, y - 14, 20, 1, 1);
  R(g, x - 1, y - 36, 2, 22, 1);
  const on = Math.floor(t * 1.5) % 7 !== 0;
  poly(g, 1, [x, y - 50, x + 11, y - 40, x, y - 30, x - 11, y - 40]); poly(g, on ? 27 : 26, [x, y - 48, x + 9, y - 40, x, y - 32, x - 9, y - 40]);
  R(g, x - 9, y - 42, 18, 4, 13); R(g, x - 6, y - 41, 12, 2, 41);
}
function oldSign(g: Ctx, x: number, y: number) {
  // the 1919 enamel sign: CHAMBERÍ, sepia
  R(g, x - 24, y - 10, 48, 10, 30); R(g, x - 23, y - 9, 46, 8, 11);
  for (let k = 0; k < 8; k++) R(g, x - 19 + k * 5, y - 7, 3, 4, 31);
}
function poster(g: Ctx, x: number, y: number, k: number) {
  // a tiled advertisement panel in the old station
  R(g, x - 12, y - 18, 24, 18, 31); R(g, x - 11, y - 17, 22, 16, k % 2 ? 9 : 33);
  E(g, x - 3, y - 10, 4, 4, k % 2 ? 26 : 30); R(g, x + 2, y - 14, 7, 2, 30); R(g, x + 2, y - 9, 6, 1, 30); R(g, x + 2, y - 6, 7, 1, 30);
}

function plaque(g: Ctx, x: number, y: number) {
  // a Madrid street plaque: blue and white azulejos with a painted scene, on a short post
  R(g, x, y - 10, 2, 10, 1);
  R(g, x - 7, y - 20, 16, 11, 1); R(g, x - 6, y - 19, 14, 9, 41); R(g, x - 5, y - 18, 12, 7, 14);
  R(g, x - 4, y - 17, 10, 2, 41); R(g, x - 3, y - 14, 8, 1, 11); P(g, x + 4, y - 13, 26);
  R(g, x - 6, y - 19, 14, 1, 43);
}

function sunHalo(g: Ctx, x: number, y: number, t: number) {
  // a fountain's misty halo, catching the low sun
  g.globalAlpha = 0.12 + 0.04 * Math.sin(t * 2); E(g, x, y, 22, 8, 11); g.globalAlpha = 1;
}

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  switch (name) {
    case 'checkpoint': lamp(g, x, y, false, t); return;
    case 'checkpoint_lit': lamp(g, x, y, true, t); return;
    case 'goal': {
      // the door of the glass palace glows; a gold sun-wreath over it
      R(g, x - 7, y - 30, 14, 30, 10); R(g, x - 6, y - 29, 12, 29, 11); for (let j = y - 26; j < y; j += 6) R(g, x - 6, j, 12, 1, 33);
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + t * 0.6; P(g, x + Math.round(Math.cos(a) * 9), y - 38 + Math.round(Math.sin(a) * 5), 11); }
      E(g, x, y - 38, 3, 2, 33);
      return;
    }
    case 'sign': plaque(g, x, y); return;
    case 'door': metroKiosk(g, x, y, t); return;
    case 'temple': temple(g, x, y, t); return;
    case 'debodGate': debodGate(g, x, y, 48); return;
    case 'debodGateT': debodGate(g, x, y, 64); return;
    case 'oso': oso(g, x, y, t); return;
    case 'cervantes': cervantes(g, x, y); return;
    case 'felipe': felipe(g, x, y); return;
    case 'cibeles': cibelesStatue(g, x, y); return;
    case 'minerva': minerva(g, x, y); return;
    case 'alcala': alcala(g, x, y); return;
    case 'glassPalace': glassPalace(g, x, y, t); return;
    case 'cypress': cypress(g, x, y, 40); return;
    case 'cypressS': cypress(g, x, y, 30); return;
    case 'bench': bench(g, x, y); return;
    case 'cat': cat(g, x, y, t); return;
    case 'pigeons': pigeons(g, x, y, t); return;
    case 'oldSign': oldSign(g, x, y); return;
    case 'poster0': poster(g, x, y, 0); return;
    case 'poster1': poster(g, x, y, 1); return;
    case 'halo': sunHalo(g, x, y, t); return;
    case 'andenSky': CAM.world = 'anden'; CAM.y = 12; return;
  }
  void hash;
}
