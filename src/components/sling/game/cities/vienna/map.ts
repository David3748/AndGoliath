// Vienna: everything turns. From the Opera along Kärntner Straße to St. Stephen's, over its tiled
// roof, across the Danube Canal to the Prater and up the Riesenrad (1897). One idea from the place:
// things that go round, in three-four time. Little Christmas-market wheels teach it over safe ground,
// two wheels over the U-Bahn works develop it, a paddle steamer's wheel over the canal tests it, two
// counter-turning wheels and a fling off a rising cabin twist it, and the Riesenrad is the set piece.
// Coordinates in tiles; rows 14-25 are the street band.
import type { Entity, Room, TileRule } from '../../api';

export const legend: Record<string, TileRule> = {
  p: { solid: 'full', tile: 'paving' }, a: { solid: 'full', tile: 'opera' }, s: { solid: 'full', tile: 'stone' },
  q: { solid: 'full', tile: 'quay' }, g: { solid: 'full', tile: 'grass' }, k: { solid: 'full', tile: 'kerb' },
  r: { solid: 'full', tile: 'tiles' }, '/': { solid: 'slopeR', tile: 'tilesR' }, '\\': { solid: 'slopeL', tile: 'tilesL' },
  e: { solid: 'oneway', tile: 'cornice' }, c: { solid: 'oneway', tile: 'cloud' }, i: { solid: 'oneway', tile: 'girder' },
  f: { solid: 'none', tile: 'fakeSlab' }, l: { solid: 'climb', tile: 'ladder' }, x: { solid: 'full', tile: 'facade' },
  t: { solid: 'oneway', tile: 'station' }, h: { solid: 'full', tile: 'column' },
};

const W = 200, H = 26;
const grid = Array.from({ length: H }, () => Array<string>(W).fill(' '));
const put = (x: number, y: number, ch: string) => { if (x >= 0 && x < W && y >= 0 && y < H) grid[y][x] = ch; };
const run = (x: number, end: number, y: number, ch: string) => { for (let i = x; i <= end; i++) put(i, y, ch); };
const fill = (x: number, end: number, y: number, bottom: number, ch: string) => { for (let j = y; j <= bottom; j++) run(x, end, j, ch); };
const floor = (x: number, end: number, y: number, ch: string) => fill(x, end, y, H - 1, ch);
const at = (ch: string, pts: number[][]) => pts.forEach(([x, y]) => put(x, y, ch));
const canal = (x: number, end: number) => { run(x, end, 23, '~'); fill(x, end, 24, 25, 'w'); };

export const entities: Entity[] = [];
const ent = (e: Entity) => entities.push(e);
// every room reaches the map's top (a big fling never leaves it); rooms on the street band run to the bottom
const room = (x: number, y: number, w: number, h: number, sx: number, sy: number) => ent({ kind: 'room', x, y: 0, w, h: h + y, sx, sy });
const decor = (x: number, y: number, name: string) => ent({ kind: 'decor', x, y, name });
/** A wheel: n cabins (w tiles) round a centre (cx, cy) at radius r; period < 0 turns the other way. */
const wheel = (cx: number, cy: number, r: number, n: number, period: number, tile: string, w = 2, phase0 = 0) => {
  for (let i = 0; i < n; i++) ent({ kind: 'mover', x: cx, y: cy, w, orbit: { r, period, phase: phase0 + i / n }, tile });
  decor(cx, cy, `hub${r}`);
};

// ── 1 · The Opera (0-19): the Ringstraße front of the Staatsoper at evening. Calm. Against habit, up
//    left on the loggia's balcony (hop the advertising column), the first stone.
floor(0, 19, 23, 'p');
fill(0, 2, 17, 22, 'a'); put(1, 16, 'o'); put(2, 16, 'P');   // a pigeon paces the balcony by the stone: stomp it or time it
fill(5, 5, 20, 22, 'h');
fill(13, 16, 21, 22, 'k');
put(8, 22, '@');
room(0, 14, 20, 12, 8, 22);
decor(5, 20, 'litfass'); decor(17, 23, 'lamp');

// ── 2 · The Christmas market at Am Hof (20-39): a little wheel turns over the stalls; ride a cabin up
//    to the palace ledge. The square is flat: miss, and wait for the next cabin.
floor(20, 39, 23, 'p');
fill(35, 39, 16, 22, 's');
wheel(30, 18.5, 2.5, 4, 6, 'cabinS');
room(20, 14, 20, 12, 22, 22);
decor(22, 23, 'stall'); decor(25, 23, 'stall');

// ── 3 · The Graben (40-59): the U-Bahn works open a pit under two wheels in step; hop from one to the
//    other where they meet. The Plague Column's baroque clouds rise beside them.
fill(40, 42, 16, 25, 's'); floor(57, 59, 23, 'p');
wheel(46, 18.5, 2.5, 4, 6, 'cabinS');
wheel(53, 18.5, 2.5, 4, 6, 'cabinS', 2, 0.5);
room(40, 14, 20, 12, 41, 15);
decor(49, 23, 'works');

// ── 4 · Stephansplatz (60-79): a breather under the cathedral's south tower. Lamp, bench, a thought,
//    a ticket seller in a powdered wig. A cracked slab over the catacombs hides a stone; the kiosk of
//    the old sewer stair is the B-side.
floor(60, 79, 23, 'p');
put(63, 22, 'K');
put(68, 23, 'f'); put(69, 23, 'f'); fill(68, 69, 24, 24, ' '); put(68, 24, 'o'); run(66, 70, 25, 's'); decor(68, 24, 'crypt');
put(75, 22, 'm');
room(60, 14, 20, 12, 61, 22);
ent({ kind: 'sign', x: 65, y: 22, text: 'A Mozart in a powdered wig is selling concert tickets again.' });
ent({ kind: 'door', x: 71, y: 22, to: 'sewer' });
decor(66, 23, 'bench');

// ── 5 · St. Stephen's roof (80-99, tall): up the zig-zag tiles to the ridge, a wheel of the roof's
//    crane at the top, and down the far side toward the canal.
for (let i = 0; i < 9; i++) { put(80 + i, 22 - i, '/'); fill(80 + i, 80 + i, 23 - i, 25, 'r'); }
fill(89, 92, 13, 25, 'r');
for (let i = 0; i < 6; i++) { put(93 + i, 13 + i, '\\'); fill(93 + i, 93 + i, 14 + i, 25, 'r'); }
fill(99, 99, 19, 25, 'r');
room(80, 2, 20, 24, 80, 22);
decor(90, 13, 'eagle');

// ── 6 · The Danube Canal (100-119): a paddle steamer's wheel turns over the water; ride a paddle up
//    and over, off at the top.
fill(100, 102, 21, 25, 'q'); canal(103, 116); fill(117, 119, 21, 25, 'q');
wheel(109.5, 20, 3, 4, 5, 'paddle');
room(100, 14, 20, 12, 101, 20);

// ── 7 · The Prater gate (120-139): two wheels turn against each other over the pond; the last cabin
//    rises and you fling off it to the high gate.
fill(120, 122, 21, 25, 'g'); canal(123, 134); fill(135, 139, 16, 25, 's');
wheel(126.5, 18.5, 2.5, 4, 6, 'cabinS');
wheel(131.5, 17.5, 2.5, 4, -6, 'cabinB', 2, 0.25);
room(120, 14, 20, 12, 121, 20);

// ── 8 · The Wurstelprater (140-159): a breather among the stalls; the Riesenrad fills the sky.
//    Lamp, a thought.
fill(140, 159, 16, 25, 'g');
put(143, 15, 'K');
room(140, 14, 20, 12, 141, 15);
ent({ kind: 'sign', x: 149, y: 15, text: 'The music is for tourists. The wheel is for everyone.' });
decor(146, 16, 'bench'); decor(154, 16, 'carousel');

// ── 9 · The Riesenrad (160-179, tall): board at the station, ride the red cabins round and step
//    across between them to the top, then off onto the gantry.
fill(160, 165, 16, 25, 'g'); fill(166, 167, 20, 25, 's'); run(166, 168, 20, 't');
wheel(170, 12, 7, 8, 16, 'cabin', 2);
run(177, 179, 5, 'i');
put(37, 15, 'm'); // a tout on the palace ledge over the market
room(160, 2, 20, 24, 161, 15);

// ── 10 · The gantry (180-199, upper): the top of the Prater, all of Vienna. The goal.
run(180, 199, 5, 'i'); fill(180, 199, 6, 6, 'i');
fill(180, 199, 16, 25, 'g'); fill(181, 181, 7, 15, 'l');
put(192, 4, 'G');
room(180, 2, 20, 24, 181, 4);
decor(196, 5, 'flag');

// the dare over the paddle wheel: stand on a paddle as it tops out and jump
put(109, 15, 'o');
// past a small secret: above the Wurstelprater, out of sight over the screen, a stray baroque cloud
// (a straight-up full whirl from the lamp finds it; one spark at the top of the screen hints)
run(144, 146, 8, 'c'); put(145, 7, 'o'); put(145, 11, '*');

at('*', [
  [9, 19], [10, 18], [11, 18], [14, 19],
  [27, 17], [29, 15], [31, 14], [33, 14],
  [44, 15], [47, 14], [50, 16], [53, 14], [56, 16],
  [67, 22], [69, 22],
  [82, 19], [85, 16], [88, 13], [91, 11], [95, 13],
  [104, 19], [107, 17], [110, 16], [113, 17], [116, 19],
  [125, 15], [129, 14], [132, 13], [134, 13],
  [166, 18], [168, 14], [171, 7], [174, 4],
  [185, 3], [188, 3],
]);
export const map = grid.map((row) => row.join(''));

// ── B-side: the sewers (black and white, like a still from The Third Man). Torchlight, the river of
//    the Wien under the city; a harder remix: tight wheels over the flood, a counter-wheel, a fling.
const sw = [
  'ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss',
  's                                                          s',
  's                                                          s',
  's                                              o           s',
  's                                            iiiii         s',
  's                                                          s',
  's                                                          s',
  's                                                          s',
  's                                                          s',
  'sssss              sssss                         sssssssssss',
  'sssss~~~~~~~~~~~~~~sssss~~~~~~~~~~~~~~~~~~~~~~~~~sssssssssss',
  'ssssswwwwwwwwwwwwwwssssswwwwwwwwwwwwwwwwwwwwwwwwwsssssssssss',
];
const swEnts: Entity[] = [
  { kind: 'room', x: 0, y: 0, w: 20, h: 12, sx: 2, sy: 8 }, { kind: 'room', x: 20, y: 0, w: 40, h: 12, sx: 21, sy: 8 },
  { kind: 'door', x: 2, y: 8, to: 'back' }, { kind: 'door', x: 57, y: 8, to: 'back' },
  ...[0, 1, 2].map((i) => ({ kind: 'mover', x: 9, y: 7.5, w: 2, orbit: { r: 2.5, period: 3.6, phase: i / 3 }, tile: 'cabinB' } as Entity)),
  ...[0, 1, 2].map((i) => ({ kind: 'mover', x: 14.5, y: 7.5, w: 2, orbit: { r: 2.5, period: -3.6, phase: i / 3 + 0.5 }, tile: 'cabinS' } as Entity)),
  ...[0, 1, 2, 3].map((i) => ({ kind: 'mover', x: 30, y: 7, w: 2, orbit: { r: 3, period: 4, phase: i / 4 }, tile: 'cabinB' } as Entity)),
  ...[0, 1, 2, 3].map((i) => ({ kind: 'mover', x: 39, y: 6, w: 2, orbit: { r: 3, period: -4, phase: i / 4 }, tile: 'cabinS' } as Entity)),
];
export const rooms: Record<string, Room> = { sewer: { map: sw, entities: swEnts } };
