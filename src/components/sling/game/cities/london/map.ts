// London, west to east along the river: Westminster Bridge, down into the Tube under the Embankment,
// up at St Paul's, under the City again at Bank, out at Tower Hill, and over Tower Bridge to its high
// walkway. The city's one new thing is the Underground (trains as platforms: on the roof, then inside);
// Tower Bridge's bascule leaves are its set piece. Rooms are listed in DESIGN.md.
import type { Entity, Room, TileRule } from '../../api';
import { T } from '../../api';

export const legend: Record<string, TileRule> = {
  r: { solid: 'full', tile: 'road' },          // asphalt over a granite deck (Westminster Bridge, streets)
  c: { solid: 'full', tile: 'concrete' },      // the Jubilee box, stair fills
  e: { solid: 'slopeL', tile: 'escDown' },     // escalator / stairs falling to the right
  u: { solid: 'slopeR', tile: 'escUp' },       // escalator / stairs rising to the right
  p: { solid: 'full', tile: 'platform' },      // Tube platform: tiled edge, yellow line
  t: { solid: 'full', tile: 'bed' },           // track bed: ballast and sleepers
  z: { solid: 'hazard', tile: 'rail' },        // the live rail
  k: { solid: 'full', tile: 'tunnel' },        // Victorian tunnel brick
  s: { solid: 'full', tile: 'portland' },      // St Paul's Portland stone
  d: { solid: 'oneway', tile: 'gallery' },     // the dome's galleries (balustrade tops)
  g: { solid: 'full', tile: 'granite' },       // Tower Bridge piers, Cornish granite
  h: { solid: 'full', tile: 'shingle' },       // the foreshore at low tide
  n: { solid: 'oneway', tile: 'lampTop' },     // a Westminster Bridge lamp's crown
  B: { solid: 'oneway', tile: 'busRoof' },     // the parked double-decker's roof
  v: { solid: 'oneway', tile: 'walkway' },     // Tower Bridge's high walkway
  l: { solid: 'oneway', tile: 'landing' },     // stair landings inside the south tower
  q: { solid: 'full', tile: 'roman' },         // the Roman wall on Tower Hill
  f: { solid: 'none', tile: 'romanCrack' },    // ...where it's only a crack and a shadow
  x: { solid: 'full', tile: 'bank' },          // the Bank of England's blank curtain wall
  j: { solid: 'none', tile: 'truss' },         // the steel truss under an escalator or a stair (open: a planted Y can't pull him into it)
  b: { solid: 'full', tile: 'barrier' },       // the platform-end gate: stops a run before the live rail
  a: { solid: 'full', tile: 'clay' },          // London clay under the streets, with old brick sewers and cables
  L: { solid: 'climb', tile: 'ladder' },       // the bascule chamber's iron ladder
  Q: { solid: 'climb', tile: 'slab' },         // a cracked 'slab' over the bascule chamber: it gives way (the ladder's top)
  S: { solid: 'oneway', tile: 'starling' },    // a pier's granite starling, just above the river
  H: { solid: 'oneway', tile: 'roadJoin' },    // where a stair or an escalator meets the street: the same paving, open below
  O: { solid: 'oneway', tile: 'platformJoin' },// ...and where one meets a platform
};

export const W = 220, H = 36;
const grid = Array.from({ length: H }, () => Array<string>(W).fill(' '));
const put = (x: number, y: number, ch: string) => { if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = ch; };
const run = (x: number, end: number, y: number, ch: string) => { for (let i = x; i <= end; i++) put(i, y, ch); };
const fill = (x: number, end: number, y: number, bottom: number, ch: string) => { for (let j = y; j <= bottom; j++) run(x, end, j, ch); };
const at = (ch: string, pts: number[][]) => pts.forEach(([x, y]) => put(x, y, ch));

// ── R1 Westminster Bridge (0-19): calm. The road, a parked No. 11 at the stop, the lamps. Stone left of the start.
fill(0, 23, 21, 23, 'r');
put(1, 18, 'n'); put(1, 17, 'o');
run(10, 14, 18, 'B');
put(6, 20, '@');
at('*', [[3, 19], [9, 19], [11, 17], [13, 17], [16, 19], [18, 20]]);

// ── R2 Westminster station (20-39, tall): the escalators down through the concrete box to a mezzanine.
for (let i = 0; i < 10; i++) { put(24 + i, 21 + i, 'e'); put(24 + i, 22 + i, 'j'); fill(24 + i, 24 + i, 23 + i, 35, 'c'); }
run(28, 39, 21, 'c');                       // the street slab over the box
fill(40, 40, 12, 23, 'c');                  // the station's end wall: the way on is down
fill(34, 39, 31, 35, 'c');                  // mezzanine over the westbound tunnel mouth
at('*', [[25, 20], [27, 22], [29, 24], [31, 26], [33, 28], [36, 29]]);

// ── R3 Westminster, District line (40-59): the train's roof carries you over the trough (no live rail here).
fill(40, 46, 33, 35, 'p');
run(47, 54, 35, 't');
fill(55, 61, 33, 35, 'p');
run(40, 61, 24, 'k');                       // tunnel crown
at('*', [[44, 31], [48, 30], [51, 30], [54, 29], [57, 28]]);

// ── R4 Live rail (60-79): ride the roof over the live rail; step up before the next platform's face.
fill(60, 63, 33, 35, 'p'); put(63, 32, 'b');      // the spawn's safe strip and the platform-end gate (the train passes above it)
run(64, 71, 35, 't'); run(64, 71, 34, 'z');
fill(72, 77, 33, 35, 'p');
fill(78, 79, 24, 27, 'k');                  // the tunnel's brick lintel: duck under it onto Embankment's platform
fill(78, 79, 33, 35, 'p');
run(60, 79, 24, 'k');
put(75, 32, 'M');
at('*', [[64, 29], [67, 29], [70, 29]]);

// ── R5 Embankment (80-99, tall): lamp, a thought, the stairs up to the street.
fill(80, 85, 33, 35, 'p'); fill(86, 95, 31, 35, 'p');
for (let i = 0; i < 10; i++) { put(86 + i, 30 - i, 'u'); for (let j = 31 - i; j <= 30; j++) put(86 + i, j, 'j'); }
fill(96, 99, 21, 35, 'a'); run(96, 99, 21, 'r');
run(80, 85, 24, 'k'); fill(79, 79, 12, 23, 'k');   // the tunnel's portal wall
put(82, 32, 'K');
at('*', [[88, 27], [90, 25], [92, 23], [94, 21]]);

// ── R6 St Paul's (100-119, tall): the churchyard, a fork over the nave, the dome's galleries above the screen.
fill(100, 123, 21, 35, 'r'); fill(100, 123, 22, 35, 'a');
run(102, 104, 18, 'd'); run(103, 104, 15, 'd');   // the west portico's two storeys: a way up for those without a Y
fill(105, 116, 12, 20, 's');
run(108, 114, 8, 'd'); run(110, 112, 4, 'd'); put(111, 3, 'o');
at('y', [[101, 20], [103, 20]]);
put(115, 10, 'P');
at('*', [[106, 10], [108, 9], [111, 7], [111, 5], [111, 1]]);
at('*', [[114, 11], [117, 14], [118, 17]]);

// ── R7 Bank (120-139, tall): down the shaft; the tunnel's too low for the roof: ride inside.
fill(126, 139, 0, 21, 'x');                 // the Bank's windowless wall, up past the sky
fill(124, 128, 33, 35, 'p');           // both platforms reach a tile further out than they used to: four tiles of live rail
run(129, 132, 35, 't'); run(129, 132, 34, 'z');   // between them, not six (never a five), and wider landings either side
fill(130, 131, 22, 30, 'k');
fill(133, 141, 33, 35, 'p');
at('*', [[124, 26], [125, 30], [127, 32], [132, 32], [135, 32]]);

// ── R8 Tower Hill (140-159, tall): the stairs up, the Roman wall (a crack), lamp, the Tower Subway's kiosk.
for (let i = 0; i < 12; i++) { put(138 + i, 32 - i, 'u'); if (138 + i >= 142) { put(138 + i, 33 - i, 'j'); fill(138 + i, 138 + i, 34 - i, 35, 'a'); } }
fill(150, 159, 21, 35, 'r'); fill(150, 159, 22, 35, 'a');
fill(153, 155, 18, 20, 'q'); put(153, 19, 'f'); put(153, 20, 'f'); put(154, 19, ' '); put(154, 20, 'o');
put(151, 20, 'K');
put(158, 20, 'R');
at('*', [[144, 25], [147, 22], [152, 17], [154, 16], [156, 17]]);

// ── R9 Low tide (160-179): the first bascule leaf, over the foreshore: it can't drown you here.
fill(160, 165, 21, 35, 'r');
fill(166, 171, 24, 35, 'h');
fill(172, 183, 16, 35, 'g');
at('*', [[163, 20], [168, 20], [170, 18], [171, 16], [173, 14]]);

// ── R10 Tower Bridge (180-219, 40x24): the main span over the Thames, both leaves; then up the south tower to the walkway.
fill(184, 195, 22, 22, '~'); fill(184, 195, 23, 23, 'w');
run(184, 187, 21, 'S'); run(192, 195, 21, 'S');   // the piers' starlings, four wide (only four tiles of open river between them): a miss lands on one, and a whirl takes him back up
fill(196, 219, 16, 23, 'g');
run(180, 206, 7, 'v');
run(203, 206, 13, 'l'); run(199, 202, 10, 'l');
put(190, 6, 'G');
// the bascule chamber (a small secret): a cracked slab in the pier's deck east of the tower that gives
// way underfoot; take the stone, climb the iron ladder back out
fill(211, 216, 17, 20, ' '); put(214, 16, 'Q'); for (let j = 17; j <= 20; j++) put(214, j, 'L'); put(212, 20, 'o');
at('*', [[210, 15], [212, 15]]);
put(190, 3, 'U');
at('*', [[186, 14], [188, 13], [192, 13], [194, 14], [204, 12], [200, 9], [196, 6], [193, 6]]);

// where the escalators and stairs meet flat ground, the flat cell is one-way (same art): a Y planted on the
// slope pulls him level, and that must never sink him into a full block
put(23, 21, 'H'); put(34, 31, 'O'); run(86, 95, 31, 'O'); put(96, 21, 'H'); run(138, 141, 33, 'O'); put(150, 21, 'H');
export const map = grid.map((row) => row.join(''));

// ── the moving things ──
// A bascule leaf: one 1-tile mover per cell, each moving along the chord of its rotation about the hinge, so
// together they stay a straight, tilting leaf (cos-eased, like every mover). dir +1: hinge on the left.
// Cells are painted in order; the painter reads the leaf's slope from neighbouring cells (tiles.ts).
let leafN = 0;
function leaf(hx: number, y: number, n: number, dir: 1 | -1, deg: number, period: number, phase = 0): Entity[] {
  const id = leafN++, th = (deg * Math.PI) / 180, out: Entity[] = [];
  for (let i = 0; i < n; i++) {
    const r = i + 0.5, cx = dir > 0 ? hx + r : hx - r;
    const dx = dir * r * (Math.cos(th) - 1), dy = -r * Math.sin(th);
    out.push({ kind: 'mover', x: cx - 0.5, y, w: 1, path: [dx, dy], period, phase, tile: `leaf:${id}:${i}:${n}:${dir}` });
  }
  return out;
}
// A Tube train: its roof and its floor, two platforms moving together; the roof's painter draws the car.
function train(x: number, w: number, speed: number, period: number, roofY: number, floorY: number, phase = 0): Entity[] {
  return [
    { kind: 'train', x, y: floorY, w, speed, period, phase, tile: 'trainFloor' },
    { kind: 'train', x, y: roofY, w, speed, period, phase, tile: `train:${w}:${Math.round((floorY - roofY) * T)}` },
  ];
}
// Room geometry, in tiles: left, top, width, height, spawn column, spawn feet row.
const roomBoxes: number[][] = [
  [0, 12, 20, 12, 6, 20], [20, 12, 20, 24, 21, 20], [40, 24, 20, 12, 41, 32], [60, 24, 20, 12, 60, 32],
  [80, 0, 20, 36, 81, 32], [100, 0, 20, 24, 101, 20], [120, 12, 20, 24, 121, 20], [140, 12, 20, 24, 151, 20],
  [160, 0, 20, 25, 161, 20], [180, 0, 40, 24, 181, 15],
];
export const MASKS = [[30, 40, 497], [78, 88, 497], [116, 124, 489], [142, 151, 489]];   // fore layer: tunnel mouths [x0, x1) tiles, from y px down
export const entities: Entity[] = [
  ...roomBoxes.map(([x, y, w, h, sx, sy]) => ({ kind: 'room' as const, x, y, w, h, sx, sy })),
  train(31, 6, 5, 9, 31.25, 33)[1],             // Westminster's District train: only its roof carries you (no floor to be swept off)
  { kind: 'train', x: 117, y: 33, w: 4, speed: 5, period: 5, tile: 'trainIn:4:36' },   // Bank: too low for the roof, ride inside
  ...leaf(166, 21, 6, 1, 55, 6),
  ...leaf(184, 16, 6, 1, 12, 9), ...leaf(196, 16, 6, -1, 12, 9),   // the main span's leaves: a 12-degree lift on a slow cycle (at 20 the tips parted wider than he is), so the deck lies near flat long enough to cross
  { kind: 'door', x: 157, y: 20, to: 'subway' },
  { kind: 'sign', x: 84, y: 30, text: 'Every exit is somewhere I want to be.' },
  { kind: 'sign', x: 156, y: 20, text: 'So much going on. I could stay for years.' },
  { kind: 'sign', x: 42, y: 32, text: 'Mind the gap.' },
  ...[[1, 21], [8, 21], [16, 21], [97, 21], [121, 21], [159, 21], [162, 21]].map(([x, y]) => ({ kind: 'decor' as const, x, y, name: 'blamp' })),
  { kind: 'decor', x: 10, y: 21, name: 'bus' },
  { kind: 'decor', x: 30, y: 21, name: 'roundel' }, { kind: 'decor', x: 124, y: 21, name: 'roundel' }, { kind: 'decor', x: 147, y: 21, name: 'roundel' },
  { kind: 'decor', x: 45, y: 33, name: 'tubeSign' }, { kind: 'decor', x: 75, y: 31, name: 'tubeSign' }, { kind: 'decor', x: 137, y: 33, name: 'tubeSign' },
  { kind: 'decor', x: 105, y: 12, name: 'spTower' }, { kind: 'decor', x: 111.5, y: 8, name: 'spDome' },
  { kind: 'decor', x: 177.5, y: 16, name: 'tower' }, { kind: 'decor', x: 202.5, y: 16, name: 'tower' },
  { kind: 'decor', x: 157, y: 21, name: 'kiosk' },
  { kind: 'decor', x: 211, y: 17, name: 'chamber' },
];

// ── B-side: the Tower Subway, 1870. An iron tube under the river; a cable car; the Thames seeping in.
// Drawn like an old photograph. Three rooms: the shaft down, the car (ride inside; the rings scrape the roof),
// the far shaft with the stone. Doors back at both ends.
const sub = Array.from({ length: 12 }, () => Array<string>(60).fill(' '));
const sp = (x: number, y: number, ch: string) => { sub[y][x] = ch; };
const sr = (x: number, e: number, y: number, ch: string) => { for (let i = x; i <= e; i++) sp(i, y, ch); };
const sf = (x: number, e: number, y: number, b: number, ch: string) => { for (let j = y; j <= b; j++) sr(x, e, j, ch); };
sf(0, 59, 0, 0, 'k'); sf(0, 0, 0, 11, 'k'); sf(59, 59, 0, 11, 'k');
// B1 (0-19): down the spiral; a flooded sump to whirl over.
sf(1, 5, 9, 11, 'k'); sp(3, 8, '@');
sf(6, 12, 10, 10, '~'); sf(6, 12, 11, 11, 'w');
sf(13, 21, 9, 11, 'k');
sr(9, 10, 5, 'g');
// B2 (20-39): the car runs the tube; iron rings hang to just above its windows; water underneath.
sf(22, 41, 10, 10, '~'); sf(22, 41, 11, 11, 'w');
for (const x of [26, 31, 36]) sf(x, x, 1, 5, 'k');
// B3 (40-59): the far shaft: a ladder of ledges up to the stone; a door home.
sf(42, 44, 9, 11, 'k'); sf(45, 51, 10, 10, '~'); sf(45, 51, 11, 11, 'w'); sf(52, 58, 9, 11, 'k');   // the Thames seeps in here too
sr(47, 48, 6, 'g'); sr(52, 53, 3, 'g'); sp(53, 2, 'o');   // staging over the seep; the stone on the top plank
at('*', []);
for (const [x, y] of [[7, 6], [9, 4], [11, 6], [24, 8], [28, 8], [33, 8], [38, 8], [46, 6], [48, 5], [50, 3]]) sp(x, y, '*');
export const rooms: Record<string, Room> = {
  subway: {
    map: sub.map((r) => r.join('')),
    legend: { k: { solid: 'full', tile: 'ironOld' }, g: { solid: 'full', tile: 'ledgeOld' } },
    entities: [
      { kind: 'room', x: 0, y: 0, w: 20, h: 12, sx: 3, sy: 8 }, { kind: 'room', x: 20, y: 0, w: 20, h: 12, sx: 20, sy: 8 }, { kind: 'room', x: 40, y: 0, w: 20, h: 12, sx: 43, sy: 8 },
      { kind: 'door', x: 3, y: 8, to: 'back' }, { kind: 'door', x: 57, y: 8, to: 'back' },
      { kind: 'mover', x: 21, y: 8, w: 3, path: [16, 0], period: 7, tile: 'carFloor' },
      { kind: 'mover', x: 21, y: 5.75, w: 3, path: [16, 0], period: 7, tile: 'carRoof' },
      { kind: 'sign', x: 4, y: 8, text: 'Tower Subway, 1870. Mind your head.' },
    ],
  },
};
