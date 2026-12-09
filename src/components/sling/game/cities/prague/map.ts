// Prague: the Orloj's beat. Old Town Square at dusk in Advent, up the Old Town Hall tower round the
// astronomical dial, over the roofs to the river, across Charles Bridge to Malá Strana and up the
// castle steps to St. Vitus. One idea, from the real clock: things that happen on the clock's beat.
// The apostles step into their windows one after another (a wave you ride), the dial's hand lights
// its hour plaques round the circle (a ring you climb), and two sets of shutters swap on the tick
// (a lethal rhythm over the Vltava). Coordinates are tiles; rows 14-25 are the street band.
import type { Entity, Room, TileRule } from '../../api';

export const legend: Record<string, TileRule> = {
  c: { solid: 'full', tile: 'cobble' }, a: { solid: 'full', tile: 'arcade' }, u: { solid: 'full', tile: 'tower' },
  s: { solid: 'full', tile: 'embank' }, b: { solid: 'full', tile: 'deck' }, p: { solid: 'full', tile: 'plinth' },
  r: { solid: 'full', tile: 'roof' }, '/': { solid: 'slopeR', tile: 'roofR' }, '\\': { solid: 'slopeL', tile: 'roofL' },
  h: { solid: 'full', tile: 'chimney' }, f: { solid: 'none', tile: 'fakeTower' }, l: { solid: 'climb', tile: 'ladder' },
  m: { solid: 'bouncy', tile: 'awning' }, e: { solid: 'oneway', tile: 'cornice' }, k: { solid: 'full', tile: 'castle' },
  x: { solid: 'full', tile: 'facade' }, t: { solid: 'full', tile: 'steps' }, z: { solid: 'full', tile: 'court' },
};

const W = 280, H = 26;
const grid = Array.from({ length: H }, () => Array<string>(W).fill(' '));
const put = (x: number, y: number, ch: string) => { if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = ch; };
const run = (x: number, end: number, y: number, ch: string) => { for (let i = x; i <= end; i++) put(i, y, ch); };
const fill = (x: number, end: number, y: number, bottom: number, ch: string) => { for (let j = y; j <= bottom; j++) run(x, end, j, ch); };
const floor = (x: number, end: number, y: number, ch: string) => fill(x, end, y, H - 1, ch);
const at = (ch: string, pts: number[][]) => pts.forEach(([x, y]) => put(x, y, ch));
const river = (x: number, end: number) => { run(x, end, 23, '~'); fill(x, end, 24, 25, 'w'); };

export const entities: Entity[] = [];
const ent = (e: Entity) => entities.push(e);
// every room reaches the map's top (a big fling never leaves it); rooms set on the street band run to the bottom
const room = (x: number, y: number, w: number, h: number, sx: number, sy: number) => ent({ kind: 'room', x, y: 0, w, h: h + y, sx, sy });
const decor = (x: number, y: number, name: string) => ent({ kind: 'decor', x, y, name });
/** A blinking platform on the clock: `tile` carries its timing so the painter can warn before it goes. */
const beat = (x: number, y: number, w: number, kind: string, period: number, phase: number, duty: number) =>
  ent({ kind: 'blink', x, y, w, period, phase, duty, tile: `${kind}|${period}|${phase}|${duty}` });

// ── 1 · Old Town Square (0-19): Advent market stalls, the Hus memorial. Calm. Against habit, up-left
//    on the arcade roof, the first stone (bounce on the stall's awning to reach it).
floor(0, 19, 23, 'c');
fill(0, 2, 19, 22, 'a'); put(1, 18, 'o');
run(4, 5, 21, 'm'); run(9, 10, 21, 'm');
fill(13, 15, 20, 22, 'p');
put(7, 22, '@');
room(0, 14, 20, 12, 7, 22);
decor(4, 23, 'stall'); decor(9, 23, 'stall'); decor(14, 20, 'hus'); decor(17, 23, 'tree');

// ── 2 · The apostles (20-39): the windows open one after another, a rising stair you ride to the
//    tower ledge. The court floor is flat and safe: miss and walk back.
floor(20, 39, 23, 'c');
fill(36, 39, 17, 22, 'u');
[[24, 21], [27, 20], [30, 19], [33, 18]].forEach(([x, y], i) => beat(x, y, 2, 'apostle', 4, -0.15 * i, 0.45));
room(20, 14, 20, 12, 21, 22);

// ── 3 · The dial (40-59, tall): the hour plaques light clockwise round the astronomical dial; climb
//    the circle to the gallery; the clockmaker's ladder reaches a corbel halfway round, a rest. Under
//    the dial is the drop to the square (a miss is a quick retry from the tower top). Behind the cracked
//    masonry at the foot of the tower, the clockmaker's niche holds a stone.
fill(40, 42, 17, 19, 'u'); fill(40, 42, 20, 22, 'u');
fill(40, 41, 20, 22, ' '); fill(42, 42, 20, 22, 'f'); put(40, 22, 'o');
floor(40, 44, 23, 'u'); // the tower's foot; under the dial, the long drop to the square
fill(43, 43, 12, 22, 'l'); run(41, 42, 12, 'e'); // the clockmaker's ladder up to a corbel: a rest halfway round the dial
fill(55, 59, 9, 10, 'u');
const dial: number[][] = [[46, 16], [45, 14], [44, 12], [45, 10], [47, 8], [49, 7], [52, 8]];
dial.forEach(([x, y], i) => beat(x, y, 2, 'hour', 6, -i / 12, 0.4));
room(40, 2, 20, 24, 41, 16);

// ── 4 · The tower gallery (60-79, upper): a breather above the roofs. Lamp, bench, a thought; the
//    little door in the wall leads inside the clock (the B-side).
fill(56, 79, 11, 25, 'u'); fill(55, 59, 9, 10, 'u');
put(63, 10, 'K');
room(60, 2, 20, 12, 62, 10);
ent({ kind: 'door', x: 73, y: 10, to: 'orloj' });
ent({ kind: 'sign', x: 67, y: 10, text: 'From up here every roof is a different red.' });
decor(65, 11, 'bench'); decor(77, 11, 'flag');

// ── 5 · Roofs of Karlova (80-99, tall): slide the tiles down to the river, hop the chimneys and the
//    lanes (a lane is a long drop). A pigeon walks the ridge.
// a house: its roof slope cells, two courses of tiles under them, plaster walls below
const roofL = (x0: number, row: number, n: number) => { for (let i = 0; i < n; i++) { put(x0 + i, row + i, '\\'); fill(x0 + i, x0 + i, row + i + 1, row + i + 2, 'r'); fill(x0 + i, x0 + i, row + i + 3, 25, 'x'); } };
fill(80, 81, 12, 13, 'r'); fill(80, 81, 14, 25, 'x'); roofL(82, 12, 4);
fill(88, 93, 15, 15, 'r'); fill(88, 93, 16, 25, 'x'); fill(91, 91, 13, 14, 'h');
roofL(95, 17, 4);
fill(99, 99, 21, 21, 'r'); fill(99, 99, 22, 25, 'x');
put(93, 14, 'q');
room(80, 2, 20, 24, 80, 11);
decor(85, 23, 'lane'); decor(94, 23, 'lane');

// ── 6 · The weir (100-119): two sets of shutters swap on the tick over the Vltava. Jump just before
//    yours goes dark.
fill(100, 103, 21, 25, 's'); river(104, 114); fill(115, 119, 21, 25, 's');
beat(105, 20, 2, 'shutA', 2.4, 0, 0.56); beat(108, 19, 2, 'shutB', 2.4, -0.5, 0.56); beat(111, 20, 2, 'shutA', 2.4, 0, 0.56);
room(100, 14, 20, 12, 101, 20);
decor(102, 21, 'weir');

// ── 7 · The bridge tower (120-139): whirl the whole river arm and land on the shutter as it opens,
//    then up to the gate.
fill(120, 123, 21, 25, 's'); river(124, 134); fill(135, 139, 18, 25, 's');
beat(131, 19, 3, 'shutA', 2.4, 0, 0.5);
room(120, 14, 20, 12, 121, 20);

// ── 8 · Charles Bridge (140-179): the deck is under repair; statues on their pedestals, open
//    gaps over the river to whirl. St. John of Nepomuk keeps a stone over the second gap.
fill(140, 146, 21, 25, 'b'); river(147, 152); fill(153, 160, 21, 25, 'b'); river(161, 167); fill(168, 179, 21, 25, 'b');
fill(135, 139, 18, 20, 's'); fill(140, 141, 18, 20, 's');
fill(143, 144, 19, 20, 'p'); fill(156, 157, 18, 20, 'p'); fill(174, 175, 19, 20, 'p');
put(164, 15, 'o');
put(172, 17, 'j');
room(140, 14, 40, 12, 142, 20);
decor(143, 19, 'statue'); decor(156, 18, 'nepomuk'); decor(174, 19, 'statue2');
decor(150, 21, 'arch'); decor(164, 21, 'arch');

// ── 9 · Charles Bridge, the far half (180-219): the shutters swap above the river, then a whirl
//    off the shutter to a pier's cutwater, jackdaws over the deck, and the lamplighter's wave of lanterns.
fill(180, 184, 21, 25, 'b'); river(185, 198); fill(195, 196, 20, 25, 'p'); // a pier's cutwater, a rest mid-river
beat(186, 19, 2, 'shutA', 3.2, 0, 0.62); beat(190, 17, 3, 'shutB', 3.2, -0.5, 0.62);
fill(199, 207, 21, 25, 'b'); river(208, 214); fill(215, 221, 21, 25, 'b');
[[209, 20], [212, 19]].forEach(([x, y], i) => beat(x, y, 2, 'lantern', 3.2, -0.2 * i, 0.62));
fill(203, 204, 19, 20, 'p');
put(205, 15, 'j');
room(180, 14, 40, 12, 181, 20);
decor(203, 19, 'statue'); decor(192, 21, 'arch'); decor(211, 21, 'arch');

// ── 10 · Malá Strana (220-239): off the bridge under the tower, a breather. Lamp, a bench, a
//    thought. An awning bounce finds the balcony and, above the screen, a stone.
floor(222, 239, 23, 'c');
put(224, 22, 'K');
run(231, 232, 21, 'm'); run(233, 235, 17, 'e'); run(237, 239, 14, 'e'); put(238, 13, 'o');
room(220, 14, 20, 12, 223, 22);
ent({ kind: 'sign', x: 229, y: 22, text: 'Bells somewhere, always. This is how a city should sound.' });
decor(231, 23, 'stall');

// ── 11 · The castle steps (240-259, tall): a Y at the foot of the wall, plant, pull, and fly the
//    whole rampart.
floor(240, 249, 23, 't');
fill(250, 259, 11, 25, 'k');
put(243, 22, 'y');
// the old way up for those without a Y: the rampart's broken cornices, a jump apart
run(246, 248, 20, 'e'); run(243, 245, 17, 'e'); run(246, 248, 14, 'e');
room(240, 2, 20, 24, 241, 22);

// ── 12 · St. Vitus (260-279, upper): the third courtyard, the Golden Gate. The goal.
fill(260, 279, 11, 25, 'z');
put(273, 10, 'G');
room(260, 2, 20, 12, 261, 10);

// sparks: trails that never lie
at('*', [
  [10, 19], [11, 18], [12, 18], [16, 19], [17, 20],
  [25, 19], [28, 18], [31, 17], [34, 16],
  [47, 14], [45, 12], [45, 10], [46, 8], [48, 6], [50, 5], [53, 6],
  [44, 22], [43, 19],
  [70, 9], [75, 9],
  [84, 10], [90, 12], [96, 14],
  [106, 18], [109, 17], [112, 18],
  [125, 18], [127, 16], [129, 16], [131, 17],
  [148, 18], [150, 17], [152, 18], [162, 17], [167, 18],
  [187, 17], [191, 15], [194, 16], [197, 17], [210, 18], [213, 17],
  [233, 18], [235, 15],
  [245, 18], [248, 13], [252, 9],
  [265, 9], [268, 9],
]);
export const map = grid.map((row) => row.join(''));

// ── B-side: inside the Orloj (sepia, like an old photograph). Four rooms, the city's three ideas
//    faster and lethal: swapping cogs over the escapement teeth, the pendulum, the apostles' parade
//    over the pit, then the hour ring at double speed to the clockmaker's shelf (stone 5).
const OW = 80, OH = 12;
const og = Array.from({ length: OH }, () => Array<string>(OW).fill(' '));
const oput = (x: number, y: number, ch: string) => { if (x >= 0 && x < OW && y >= 0 && y < OH) og[y][x] = ch; };
const orun = (x: number, end: number, y: number, ch: string) => { for (let i = x; i <= end; i++) oput(i, y, ch); };
orun(0, OW - 1, 0, 'u'); orun(0, OW - 1, 11, 'u'); for (let y = 0; y < OH; y++) { oput(0, y, 'u'); oput(OW - 1, y, 'u'); }
// ground (top row 9) and the pits between, brass teeth in their beds
const ground = (a: number, b: number) => { for (let y = 9; y <= 10; y++) orun(a, b, y, 'u'); };
const pit = (a: number, b: number) => orun(a, b, 10, '^');
ground(0, 4); pit(5, 14); ground(15, 21); pit(22, 36); ground(37, 41); pit(42, 55); ground(56, 61); pit(62, 76); ground(77, 79);
orun(73, 76, 5, 'e'); oput(75, 4, 'o');
// a beam over the parade, and the clock's frame posts between rooms
orun(20, 21, 1, 'u'); orun(40, 41, 1, 'u'); orun(60, 61, 1, 'u');
for (const [x, y] of [[4, 7], [10, 5], [15, 6], [26, 6], [30, 5], [34, 6], [44, 6], [47, 5], [50, 4], [53, 5], [63, 6], [65, 4], [68, 3], [71, 4], [76, 3]]) oput(x, y, '*');
const orl = og.map((row) => row.join(''));
const bl = (x: number, y: number, w: number, kind: string, period: number, phase: number, duty: number): Entity =>
  ({ kind: 'blink', x, y, w, period, phase, duty, tile: `${kind}|${period}|${phase}|${duty}` });
const orlEnts: Entity[] = [
  { kind: 'room', x: 0, y: 0, w: 20, h: 12, sx: 2, sy: 8 }, { kind: 'room', x: 20, y: 0, w: 20, h: 12, sx: 20, sy: 8 },
  { kind: 'room', x: 40, y: 0, w: 20, h: 12, sx: 40, sy: 8 }, { kind: 'room', x: 60, y: 0, w: 20, h: 12, sx: 60, sy: 8 },
  { kind: 'door', x: 2, y: 8, to: 'back' }, { kind: 'door', x: 78, y: 8, to: 'back' },
  // 1 · the cogs swap fast
  bl(6, 8, 2, 'cogA', 1.6, 0, 0.55), bl(9, 7, 2, 'cogB', 1.6, -0.5, 0.55), bl(12, 8, 2, 'cogA', 1.6, 0, 0.55),
  // 2 · the pendulum swings across the pit, then a cog to the far bed
  { kind: 'mover', x: 23, y: 9, w: 3, path: [7, 0], period: 3.2, tile: 'bob' },
  bl(33, 8, 2, 'cogB', 1.6, -0.5, 0.6),
  // 3 · the apostles' parade: the windows open in a wave over the teeth
  ...[[43, 8], [46, 7], [49, 6], [52, 7]].map(([x, y], i) => bl(x, y, 2, 'apostleOld', 3, -0.14 * i, 0.45)),
  // 4 · the ring: plaques chase round at double speed, up to the shelf
  ...[[62, 8], [64, 6], [67, 5], [70, 6]].map(([x, y], i) => bl(x, y, 2, 'hourOld', 3, -i / 8, 0.36)),
  { kind: 'decor', x: 30, y: 9, name: 'gearwall' },
];
export const rooms: Record<string, Room> = {
  orloj: {
    map: orl, entities: orlEnts,
    legend: { u: { solid: 'full', tile: 'works' }, e: { solid: 'oneway', tile: 'shelf' } },
  },
};
