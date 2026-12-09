// Madrid: an afternoon crossing the city west to east, Templo de Debod to the Retiro's Crystal Palace.
// The one gimmick: Madrid keeps a slow clock. Fountains breathe (jets rise and fall: stand still and the
// water lifts you; jump while it surges and it throws you higher), and in the Gran Vía the siesta shutters
// open and close. Rows 12-23 are the street band; the Gran Vía climb and the Círculo roof use rows 0-23.
import type { Entity, Room, TileRule } from '../../api';
import { stationSky } from './decor';

export const legend: Record<string, TileRule> = {
  g: { solid: 'full', tile: 'granite' },        // berroqueña: the Sierra's grey granite paving and plinths
  b: { solid: 'full', tile: 'sandstone' },      // the Temple of Debod's sandstone platform
  f: { solid: 'full', tile: 'facade' },         // ochre plaster façades (Gran Vía, Alcalá)
  m: { solid: 'full', tile: 'marble' },         // white limestone (palace, Cibeles, Alcalá gate, Alfonso XII)
  r: { solid: 'full', tile: 'rim' },            // a fountain basin's granite rim
  h: { solid: 'full', tile: 'hedge' },          // clipped box hedges (Sabatini, Retiro)
  s: { solid: 'full', tile: 'sand' },           // the Retiro's sand paths
  t: { solid: 'full', tile: 'tejado' },         // terracotta roof
  c: { solid: 'full', tile: 'cypress' },        // the Crystal Palace pond's swamp cypress trunks
  e: { solid: 'slopeR', tile: 'stairR' },       // Calle Mayor's stair (down to the right uses slopeL)
  d: { solid: 'slopeL', tile: 'stairL' },
  k: { solid: 'oneway', tile: 'balcony' },      // wrought-iron balconies
  n: { solid: 'oneway', tile: 'cornice' },      // stone cornices and lintels (Debod's gates, the palace)
  a: { solid: 'oneway', tile: 'awning' },       // a canvas awning that stays open
  v: { solid: 'none', tile: 'shallow' },        // a dry-ish basin's shallow water: wade, don't drown
  x: { solid: 'none', tile: 'fakeBrick' },      // a bricked-up arch under the Cuchilleros stair you can walk through
  z: { solid: 'none', tile: 'looseShutter' },   // a closed shutter that isn't there
};

export const W = 240, H = 24;
const grid = Array.from({ length: H }, () => Array<string>(W).fill(' '));
const put = (x: number, y: number, ch: string) => { if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = ch; };
const run = (x: number, end: number, y: number, ch: string) => { for (let i = x; i <= end; i++) put(i, y, ch); };
const fill = (x: number, end: number, y: number, bottom: number, ch: string) => { for (let j = y; j <= bottom; j++) run(x, end, j, ch); };
const floor = (x: number, end: number, y: number, ch: string) => fill(x, end, y, H - 1, ch);
const at = (ch: string, pts: number[][]) => pts.forEach(([x, y]) => put(x, y, ch));

/** Jets: a fountain's crown is a two-tile platform that rises h tiles from (x, low) and falls back on its
 *  period. The column is drawn down to its nozzle (row base). Listed here so tiles.ts can draw the water. */
export interface Jet { world: string; x: number; w: number; base: number; low: number; h: number; period: number; phase: number }
export const JETS: Jet[] = [];
const ents: Entity[] = [];
function jet(x: number, low: number, h: number, period: number, phase: number, base = low, world = 'main', list = ents, w = 2) {
  JETS.push({ world, x, w, base, low, h, period, phase });
  list.push({ kind: 'mover', x, y: low, w, path: [0, -h], period, phase, tile: 'jet' });
}
function basin(x: number, end: number, top: number, lethal: boolean) {
  // granite rims either side, water (or shallow water over a floor) between
  floor(x, x, top, 'r'); floor(end, end, top, 'r');
  if (lethal) { run(x + 1, end - 1, top, '~'); fill(x + 1, end - 1, top + 1, H - 1, 'w'); }
  else { run(x + 1, end - 1, top, 'v'); floor(x + 1, end - 1, top + 1, 'r'); }
}

// ── 1 · Templo de Debod (0-19): a calm start on the hill; the temple's two gates are low steps.
floor(0, 19, 21, 'g');
fill(0, 2, 18, 20, 'b');                              // the temple's base, left of the start (stone A on top)
put(1, 17, 'o');
put(5, 20, '@');
run(9, 11, 18, 'n'); run(14, 16, 17, 'n');           // the gates' lintels

// ── 2 · Plaza de España (20-39): the Cervantes fountain. A wall too tall to jump; stand on the water.
floor(20, 28, 21, 'g');
basin(28, 33, 21, false);
jet(31, 22, 8, 5.2, 0);
floor(33, 39, 14, 'g');

// ── 3 · Palacio Real, the Sabatini gardens (40-59): two fountains in a row; the second never comes down.
floor(40, 42, 14, 'g');
floor(43, 59, 21, 'h'); run(43, 59, 21, 's');
basin(45, 48, 21, false); jet(46, 22, 5, 4.0, 0.25);
basin(48, 53, 21, false); jet(51, 17, 4, 4.0, 0.75, 22);
floor(53, 59, 13, 'm');

// ── 4 · Plaza Mayor (60-79): down the Calle Mayor's steps and over the Arco de Cuchilleros into the
// square. Lamp, bench, and a bricked-up arch under the stair with stone C behind it.
for (let i = 0; i < 4; i++) floor(60 + i, 60 + i, 14 + i, 'g');
run(64, 66, 17, 'g');                                  // the arch's top
fill(61, 63, 19, 20, ' '); put(61, 20, 'o');           // the vault under the stair
fill(64, 64, 19, 20, 'x'); put(64, 18, 'g');           // its bricked-up arch
floor(64, 79, 21, 'g');
fill(72, 75, 19, 20, 'g');                             // Philip III's plinth
put(69, 20, 'K');

// ── 5 · Puerta del Sol (80-99): the two round fountains, deep now. Ride their crowns across. (Eased after
// playtests: the crowns rise three tiles, never out of a jump's reach from the rims, on a slower breath. Dec 9:
// the crowns are three wide and the basins five, so every hop is one tile and the rims are two-wide stands.)
floor(80, 84, 21, 'g');
basin(85, 91, 21, true); jet(87, 21, 3, 3.8, 0, 21, 'main', ents, 3);
basin(92, 98, 21, true); jet(94, 21, 3, 3.8, 0.5, 21, 'main', ents, 3);
floor(99, 99, 21, 'g');
put(89, 15, 'o');                                      // stone B: a dare over the first basin

// ── 6 · Gran Vía (100-119, rows 0-23): the siesta shutters open and close; climb to the Metrópolis roof.
floor(100, 111, 21, 'g');
floor(111, 119, 7, 'f');
fill(100, 100, 0, 15, 'f');
run(103, 105, 18, 'a');
run(109, 110, 12, 'k');                                // a fixed balcony beside the shutters: a rest on the climb

// ── 7 · Círculo de Bellas Artes (120-139, rows 0-23): the roof terrace, Minerva, lamp 2; balconies
// down to Calle de Alcalá. A loose shutter in the façade hides stone D.
floor(120, 128, 7, 'f'); run(120, 128, 7, 't');
fill(126, 128, 12, 13, 'z'); put(126, 13, 'o');
put(122, 6, 'K');
run(130, 132, 11, 'k'); run(129, 130, 14, 'k'); run(133, 135, 16, 'k');
floor(129, 139, 21, 'g');

// ── 8 · Cibeles (140-159): the goddess in her lion chariot in a deep basin, a jet either side of her.
floor(140, 143, 21, 'g');
basin(144, 155, 21, true);
fill(149, 150, 18, 23, 'm');
jet(146, 21, 4, 3.6, 0);
jet(152, 21, 6, 3.6, 0.5);
floor(156, 159, 16, 'm');

// ── 9 · Puerta de Alcalá (160-179): a breather under the gate; lamp 3.
floor(160, 161, 16, 'm');
for (let i = 0; i < 4; i++) floor(162 + i, 162 + i, 17 + i, 'g');
floor(166, 179, 21, 'g');
put(169, 20, 'K');

// ── 10 · The Retiro's Estanque Grande (180-219, 40 wide): rowboats and the lake's jet; Alfonso XII.
floor(180, 184, 21, 's');
fill(185, 209, 21, 21, '~'); fill(185, 209, 22, 23, 'w');
jet(198, 21, 5, 4.2, 0);
for (let i = 0; i < 5; i++) { put(210 + i, 20 - i, 'e'); floor(210 + i, 210 + i, 21 - i, 'm'); }   // the monument's stair
floor(215, 219, 16, 'm');

// ── 11 · Palacio de Cristal (220-239): down the steps to the pond (shallow: its swamp cypresses stand in
// it), and the pond's jet lifts him, doing nothing at all, up to the glass palace. The goal is its door.
floor(220, 221, 16, 'm');
for (let i = 0; i < 5; i++) { put(222 + i, 16 + i, 'd'); floor(222 + i, 222 + i, 17 + i, 'm'); }
floor(227, 228, 21, 's');
basin(228, 234, 21, false);

jet(232, 22, 6, 4.4, 0);
floor(234, 239, 17, 'm');
put(237, 16, 'G');

// sparks: guide lines (they never lead into death)
at('*', [
  [8, 19], [12, 16], [15, 15],
  [26, 19], [31, 18], [31, 16], [32, 14], [36, 12],
  [44, 18], [46, 16], [48, 15], [50, 13], [54, 11],
  [61, 12], [63, 14], [65, 16], [76, 19],
  [83, 19], [86, 17], [89, 17], [92, 17], [95, 17], [98, 19],
  [138, 19], [145, 19], [148, 16], [151, 16], [154, 13],
  [166, 16], [172, 19],
  [196, 17], [203, 18], [212, 16],
  [227, 18], [230, 17], [234, 16],
]);

export const map = grid.map((row) => row.join(''));

const room = (x: number, y: number, w: number, h: number, sx: number, sy: number): Entity => ({ kind: 'room', x, y, w, h, sx, sy });
export const entities: Entity[] = [
  room(0, 12, 20, 12, 5, 20),
  room(20, 12, 20, 12, 21, 20),
  room(40, 12, 20, 12, 41, 13),
  room(60, 12, 20, 12, 60, 13),
  room(80, 12, 20, 12, 81, 20),
  room(100, 0, 20, 24, 101, 20),
  room(120, 0, 20, 24, 121, 6),
  room(140, 12, 20, 12, 141, 20),
  room(160, 12, 20, 12, 160, 15),
  room(180, 12, 40, 12, 181, 20),
  room(220, 12, 20, 12, 221, 15),
  ...ents,
  // the siesta shutters on the Gran Vía façades: open (a ledge) for most of their beat, then rolled up
  { kind: 'blink', x: 106, y: 15, w: 3, period: 3.2, phase: 0, duty: 0.72, tile: 'shutter' },
  { kind: 'blink', x: 103, y: 12, w: 3, period: 3.2, phase: 0.5, duty: 0.72, tile: 'shutter' },
  { kind: 'blink', x: 106, y: 9, w: 3, period: 3.2, phase: 0, duty: 0.72, tile: 'shutter' },
  // the Retiro's rowboats
  { kind: 'boat', x: 186, y: 21, w: 3, path: [8, 0], period: 6.5, tile: 'rowboat' },
  { kind: 'boat', x: 201, y: 21, w: 3, path: [5, 0], period: 5.5, phase: 0.5, tile: 'rowboat' },
  { kind: 'door', x: 102, y: 20, to: 'anden' },
  // the landmarks and props, behind the tiles (feet on the cell's top edge)
  ...([
    [2.6, 21, 'temple'], [9, 21, 'debodGate'], [14, 21, 'debodGateT'], [18, 21, 'cat'],
    [25, 21, 'cervantes'], [36, 14, 'bench'],
    [46.5, 22, 'halo'], [51.5, 18, 'halo'], [56, 13, 'pigeons'],
    [73.5, 19, 'felipe'], [77, 21, 'bench'], [66, 21, 'pigeons'], [78, 21, 'cat'],
    [81.5, 21, 'oso'], [88, 21, 'halo'], [96, 21, 'halo'],
    [127.5, 7, 'minerva'], [137, 21, 'bench'],
    [150, 18, 'cibeles'], [147, 21, 'halo'], [153, 21, 'halo'],
    [172.5, 21, 'alcala'], [176, 21, 'bench'], [176, 21, 'cat'],
    [199, 21, 'halo'],
    [237.5, 18, 'glassPalace'], [229.6, 22, 'cypress'], [231.2, 22, 'cypressS'], [233, 22, 'halo'],
  ] as [number, number, string][]).map(([x, y, name]) => ({ kind: 'decor', x, y, name } as Entity)),
  { kind: 'sign', x: 76, y: 20, text: 'Nobody in this square is in a hurry. I tried it. It works.' },
  { kind: 'sign', x: 124, y: 6, text: 'Up here everyone is just looking. So I looked.' },
];

// ── B-side · Andén 0: the ghost station at Chamberí, closed since 1966, drawn like an old photograph.
// Burst mains over the track pit, the ticket windows' shutters, and stone E on the old Metro sign.
const bmap: string[] = (() => {
  const B = Array.from({ length: 12 }, () => Array<string>(60).fill(' '));
  const p = (x: number, y: number, ch: string) => { B[y][x] = ch; };
  const r = (x: number, e: number, y: number, ch: string) => { for (let i = x; i <= e; i++) p(i, y, ch); };
  const f = (x: number, e: number, y: number, ch: string) => { for (let j = y; j < 12; j++) r(x, e, j, ch); };
  // room B1: platform, the pit and its third rail, two burst mains, the far platform higher up
  f(0, 4, 9, 'T'); p(1, 8, '@');
  f(5, 15, 11, '^'); f(16, 19, 7, 'T');
  // room B2: the ticket hall: shutters over the pit, a main between them
  f(20, 22, 7, 'T'); f(23, 36, 11, '^'); f(37, 39, 6, 'T');
  // room B3: down the stair to the old sign; the stone above it
  f(40, 44, 6, 'T'); f(45, 50, 11, '^'); f(51, 59, 9, 'T');
  r(47, 48, 4, 'n'); p(47, 3, 'o');
  r(0, 59, 0, 'T');
  return B.map((row) => row.join(''));
})();
const bents: Entity[] = [
  { kind: 'room', x: 0, y: 0, w: 20, h: 12, sx: 2, sy: 8 },
  { kind: 'room', x: 20, y: 0, w: 20, h: 12, sx: 21, sy: 6 },
  { kind: 'room', x: 40, y: 0, w: 20, h: 12, sx: 41, sy: 5 },
  { kind: 'door', x: 1, y: 8, to: 'back' },
  { kind: 'door', x: 57, y: 8, to: 'back' },
  { kind: 'decor', x: 48, y: 9, name: 'oldSign' }, { kind: 'decor', x: 9, y: 7, name: 'poster0' }, { kind: 'decor', x: 30, y: 5, name: 'poster1' },
  { kind: 'blink', x: 25, y: 7, w: 2, period: 2.4, phase: 0, duty: 0.55, tile: 'shutter' },
  { kind: 'blink', x: 33, y: 6, w: 2, period: 2.4, phase: 0.5, duty: 0.55, tile: 'shutter' },
];
jet(7, 9, 3, 2.6, 0, 11, 'anden', bents);
jet(11, 9, 4, 2.6, 0.5, 11, 'anden', bents);
jet(29, 8, 4, 2.4, 0.25, 11, 'anden', bents);
jet(47, 8, 3, 2.2, 0, 11, 'anden', bents);

export const rooms: Record<string, Room> = {
  anden: { map: bmap, legend: { T: { solid: 'full', tile: 'metroTile' } }, entities: bents, sky: stationSky },
};
