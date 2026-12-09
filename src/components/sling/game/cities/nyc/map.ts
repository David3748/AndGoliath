// NYC: Brooklyn to the Hudson at night, looking south (Brooklyn on the left, the Hudson on the right).
// A chain of rooms, each one small idea (see DESIGN.md beside this file). Everything is placed by hand
// in tile coordinates; the helpers below only fill rectangles. Design rows run from -2 (sky above the
// bridge towers) to 15 (the river bed); OY shifts them into the map's rows 0..17.
import type { Entity, TileRule } from '../../api';

export const OY = 6;
export const W = 268, H = 22;
const rows = Array.from({ length: H }, () => Array<string>(W).fill('.'));
const put = (x: number, y: number, c: string) => { y += OY; if (x >= 0 && x < W && y >= 0 && y < H) rows[y][x] = c; };
const fill = (x0: number, x1: number, y0: number, y1: number, c: string) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, c); };
const at = (x: number, y: number) => rows[y + OY]?.[x];
const spark = (x: number, y: number) => { if (at(x, y) === '.') put(x, y, '*'); };
const sparks = (pts: number[][]) => pts.forEach(([x, y]) => spark(x, y));

const rooms: Entity[] = [];
const room = (name: string, x: number, y: number, w: number, h: number, sx: number, sy: number) =>
  rooms.push({ kind: 'room', name, x, y, w, h, sx, sy });
const TALL = [-6, 22] as const;   // a full-height room: from the sky above the towers to the river bed

// ── R1 Washington St, DUMBO (0-19): a calm open. Run, jump, a fire escape to the roof, a water tower.
//    STONE (behind a fake wall): sparks along the street end at the warehouse's cracked brick ──
room('washington-st', 0, TALL[0], 20, TALL[1], 3, 12);
fill(0, 21, 13, 15, 'c'); fill(9, 15, 13, 13, 'k');      // (the street's top course runs under the warehouse too)
fill(9, 15, 7, 12, 'B');                                 // the warehouse
fill(7, 8, 10, 10, 'F');                                 // its fire escape
fill(11, 12, 2, 3, 'W'); fill(11, 12, 4, 6, 'l'); fill(13, 13, 2, 6, 'L');
fill(11, 14, 11, 12, '.'); fill(15, 15, 11, 12, 'H');   // the ground floor behind a fake wall
put(12, 12, 'o');
put(11, 1, 'y');
put(5, 9, '?'); put(17, 9, '?');
sparks([[7, 9], [8, 8], [9, 6], [10, 6], [14, 6], [13, 1], [12, 0], [16, 12], [17, 12], [18, 12], [14, 12]]);
put(14, 6, 'r');

// ── R2 The stairs and the approach (20-43): slopes, a hopping pizza rat, a step up onto the anchorage ──
room('the-approach', 20, TALL[0], 24, TALL[1], 20, 12);
put(22, 12, 's'); put(23, 11, 's'); put(24, 10, 's'); put(25, 9, 's');
fill(22, 22, 13, 15, 'S'); fill(23, 23, 12, 15, 'S'); fill(24, 24, 11, 15, 'S'); fill(25, 25, 10, 15, 'S');
fill(26, 33, 9, 9, 'P'); fill(26, 33, 10, 15, 'S');
fill(34, 43, 6, 15, 'S');                                // the Brooklyn anchorage
for (const x of [36, 40]) { put(x, 9, 'O'); put(x, 10, 'X'); put(x, 11, 'X'); }   // its blind lancet arches
put(29, 6, '!');
sparks([[22, 11], [23, 10], [24, 9], [25, 8], [31, 7], [32, 6], [33, 6], [36, 5], [38, 5]]);
put(31, 8, 'x');

// ── the bridge: towers at 52-57 and 114-119, the deck between, the main cable as 45° runs and flats ──
// (the arch passage, rows 5-8, is painted by the structure layer so he walks through it)
const tower = (x0: number) => { fill(x0, x0 + 5, 3, 4, 'S'); fill(x0, x0 + 5, 9, 9, 'P'); fill(x0, x0 + 5, 10, 15, 'S'); };
tower(52); tower(114);
fill(128, 137, 6, 15, 'S');                              // the Manhattan anchorage
for (const x of [130, 133, 136]) { put(x, 9, 'O'); put(x, 10, 'X'); put(x, 11, 'X'); put(x, 12, 'X'); }
for (let x = 44; x <= 127; x++) if (x < 52 || (x > 57 && x < 114) || x > 119) { put(x, 9, 'P'); put(x, 10, 'D'); put(x, 11, 'D'); }
const cable: [number, number, string][] = [];
// (a flat at the top of a rising run is solid 'N': walking up a slope onto a one-way top drops through it)
const flat = (a: number, b: number, y: number, c = '-') => { for (let x = a; x <= b; x++) cable.push([x, y, c]); };
// (the cable leaves the anchorage over a 2-tile gap: jump to it, or drop to the deck below)
cable.push([46, 5, '/']); flat(47, 48, 5, 'N'); cable.push([49, 4, '/'], [50, 3, '/']); flat(51, 51, 3, 'N');
cable.push([58, 3, '\\']); flat(59, 60, 4); cable.push([61, 4, '\\']); flat(62, 63, 5); cable.push([64, 5, '\\']);
flat(65, 106, 6);                                        // mid-span: the cable sags to 3 tiles over the planks
cable.push([107, 5, '/']); flat(108, 109, 5, 'N'); cable.push([110, 4, '/']); flat(111, 112, 4, 'N'); cable.push([113, 3, '/']);
cable.push([120, 3, '\\'], [121, 4, '\\']); flat(122, 123, 5); cable.push([124, 5, '\\']); flat(125, 127, 6);
for (const [x, y, c] of cable) put(x, y, c);
fill(44, 51, 13, 15, 'R'); fill(120, 127, 13, 15, 'R');  // riprap shores under the deck
for (let x = 58; x <= 113; x++) { put(x, 14, '~'); put(x, 15, 'w'); }

// ── R3 The Brooklyn tower (44-63): teach the cable. Up its 45° run to the tower top; low road through the arch ──
room('brooklyn-tower', 44, TALL[0], 20, TALL[1], 45, 8);
put(55, 2, 'y');
sparks([[44, 4], [45, 4], [46, 4], [48, 4], [49, 3], [50, 2], [51, 2], [53, 2], [56, 2], [58, 2], [60, 3], [62, 4]]);

// ── R4 The first gap (64-83): a 4-wide hole in the deck, an e-bike coming; jump it or take the cable.
//    STONE (against habit): sparks lead down INTO the hole, onto a riveters' scaffold hung under the deck ──
room('the-first-gap', 64, TALL[0], 20, TALL[1], 65, 8);
fill(72, 75, 9, 11, '.');
fill(73, 74, 12, 12, 'C');
put(73, 11, 'o');
put(67, 3, '?'); put(69, 3, '?');
sparks([[72, 9], [72, 10], [74, 11], [78, 5], [80, 5]]);
put(79, 8, 'e');   // at 79, not 81: from the headwind room's camera it stays asleep, so it can't wake facing his respawn and ride into it

// ── R5 Headwind (84-103): gusts down the span, a 6-wide gap only the cable crosses, pigeons on it.
//    STONE (the visible dare): high over the cable, a sparks column: tier-2 whirl straight up in a lull ──
room('headwind', 84, TALL[0], 20, TALL[1], 85, 8);
fill(89, 94, 9, 11, '.');
for (let y = -1; y <= 4; y += 1) put(98, y, '*');
put(98, -2, 'o');
sparks([[87, 5], [89, 5], [91, 5], [93, 5], [95, 5]]);

// ── R6 The Manhattan tower (104-123): the promenade is out before the tower (a 6-wide hole, a whirl gap);
//    or climb the cable with pigeons diving. The hardest room before the set piece ──
room('manhattan-tower', 104, TALL[0], 20, TALL[1], 105, 8);
fill(108, 113, 9, 11, '.');
put(116, 2, 'y');
sparks([[106, 5], [108, 4], [109, 4], [111, 3], [112, 3], [113, 2], [115, 2], [118, 2], [120, 2]]);
put(119, -1, 'v');
put(105, 3, '!');

// ── R7 City Hall Park (124-147): slide down to the anchorage, a ramp into the park. A breather: a bench,
//    the lamp, plane trees, and in the lawn a faint skylight (↑): the B-side, the old City Hall station ──
room('city-hall-park', 124, TALL[0], 24, TALL[1], 125, 8);
put(138, 6, 'j'); put(139, 7, 'j'); put(140, 8, 'j'); fill(138, 138, 7, 15, 'S'); fill(139, 139, 8, 15, 'S'); fill(140, 140, 9, 15, 'S');
fill(141, 148, 9, 15, 'g');
put(142, 8, 'K');
sparks([[121, 3], [122, 4], [123, 4], [125, 5], [127, 5], [130, 5], [133, 5], [136, 5], [144, 6], [145, 5], [146, 6]]);
put(143, 4, 'v');

// ── R8 Chambers St (148-191): the set piece, two routes. Below: down the kiosk stairs, ride the uptown 6
//    across a 20-tile third-rail pit (STONE 4 in a niche over it, only from the train's roof). Above: a fire
//    escape, tenement roofs, a 4-wide alley, then a 7-wide alley only a tier-2 fling clears ──
room('chambers-st', 148, TALL[0], 44, TALL[1], 148, 8);
put(149, 9, 'd'); put(150, 10, 'd'); put(151, 11, 'd'); put(152, 12, 'd');
fill(149, 149, 10, 15, 'a'); fill(150, 150, 11, 15, 'a'); fill(151, 151, 12, 15, 'a'); fill(152, 152, 13, 15, 'a');
fill(153, 160, 13, 15, 'M');                             // Brooklyn Bridge-City Hall platform
fill(161, 180, 14, 14, 'Z'); fill(161, 180, 15, 15, 'T');  // the third rail on its track bed
fill(181, 187, 12, 15, 'M');                             // Chambers St platform, level with the car's roof
put(184, 11, 'u'); put(185, 10, 'u'); put(186, 9, 'u');
fill(185, 185, 11, 11, 'M'); fill(186, 186, 10, 11, 'M');
fill(153, 183, 9, 9, 'a');                               // the street over the tunnel
fill(161, 164, 9, 9, '.'); fill(171, 177, 9, 9, '.');    // gratings over the alleys, open to the tunnel
fill(150, 152, 6, 6, 'F');
fill(153, 160, 4, 8, 'b'); fill(165, 170, 5, 8, 'b'); fill(178, 183, 2, 8, 'b');
fill(166, 167, 1, 2, 'W'); fill(166, 167, 3, 4, 'l'); fill(168, 168, 1, 4, 'L');
put(166, 0, 'y');
put(169, 10, 'o');                                       // STONE (just past a small secret): the niche
put(180, 1, 'y');
fill(187, 197, 9, 15, 'a');                              // West St
sparks([[154, 12], [156, 12], [163, 11], [165, 11], [167, 11], [173, 11], [175, 11], [177, 11],
  [151, 5], [155, 3], [157, 3], [159, 3], [162, 2], [163, 2], [172, 3], [173, 2], [174, 1], [176, 1], [177, 1]]);
put(158, 12, 'r'); put(158, 3, 'r');

// ── R9 West St and Pier 26 (192-211): the greenway, steps down to the pier, a lamp and a bench ──
room('pier-26', 192, TALL[0], 20, TALL[1], 193, 8);
put(198, 9, 'j'); put(199, 10, 'j'); fill(198, 198, 10, 15, 'S'); fill(199, 199, 11, 15, 'S');
fill(200, 218, 11, 11, 'Q');
for (let x = 201; x <= 218; x += 3) fill(x, x, 12, 13, 'q');
put(203, 10, 'K');
put(206, 7, '!');
sparks([[190, 8], [193, 7], [195, 8], [201, 10], [205, 9], [207, 9], [209, 10]]);

// ── R10 The pile field (212-235): an easy victory lap over the old timber piles to the last one, where he
//    waits. Beyond (236-267), the rest of the pile field: Goliath's arena, his spot in the river ──
room('the-pile-field', 212, TALL[0], 24, TALL[1], 213, 10);
room('the-arena', 236, TALL[0], 32, TALL[1], 238, 6);
for (let x = 200; x < W; x++) { if (at(x, 14) === '.') put(x, 14, '~'); if (at(x, 15) === '.') put(x, 15, 'w'); }
const piles: [number, number, number][] = [[221, 222, 9], [225, 227, 7], [230, 233, 8], [238, 240, 7], [244, 245, 9], [249, 251, 6], [255, 256, 9]];
for (const [a, b, top] of piles) fill(a, b, top, 13, 'I');
put(232, 7, 'G');
sparks([[219, 9], [220, 8], [223, 7], [224, 6], [228, 6], [229, 6]]);
put(2, 12, '@');

export const map = rows.map((r) => r.join(''));

export const legend: Record<string, TileRule> = {
  c: { solid: 'full', tile: 'cobble' },
  k: { solid: 'full', tile: 'cobble_top' },
  O: { solid: 'full', tile: 'lancet_top' },
  X: { solid: 'full', tile: 'lancet' },
  B: { solid: 'full', tile: 'warehouse' },
  b: { solid: 'full', tile: 'tenement' },
  S: { solid: 'full', tile: 'granite' },
  P: { solid: 'full', tile: 'promenade' },
  D: { solid: 'full', tile: 'truss', animated: true },
  '-': { solid: 'oneway', tile: 'cable' },
  N: { solid: 'full', tile: 'cable' },
  '/': { solid: 'slopeR', tile: 'cable_up' },
  '\\': { solid: 'slopeL', tile: 'cable_down' },
  s: { solid: 'slopeR', tile: 'stairs' },
  j: { solid: 'slopeL', tile: 'ramp' },
  F: { solid: 'oneway', tile: 'fire_escape' },
  L: { solid: 'climb', tile: 'ladder' },
  W: { solid: 'full', tile: 'tank' },
  l: { solid: 'none', tile: 'tank_legs' },
  a: { solid: 'full', tile: 'street' },
  g: { solid: 'full', tile: 'park' },
  d: { solid: 'slopeL', tile: 'subway_down' },
  u: { solid: 'slopeR', tile: 'subway_up' },
  M: { solid: 'full', tile: 'platform' },
  Z: { solid: 'hazard', tile: 'third_rail', animated: true },
  T: { solid: 'full', tile: 'trackbed' },
  Q: { solid: 'full', tile: 'pier' },
  q: { solid: 'none', tile: 'piling' },
  I: { solid: 'full', tile: 'pile' },
  R: { solid: 'full', tile: 'riprap' },
  H: { solid: 'none', tile: 'fake_brick' },
  C: { solid: 'oneway', tile: 'scaffold' },
};

const ents: Entity[] = [
  ...rooms,
  { kind: 'sign', x: 3, y: 12, text: "He's waiting on the Hudson. Over the bridge, then." },
  { kind: 'sign', x: 143, y: 8, text: 'One breath on this bench. Every city is behind me now.' },
  { kind: 'sign', x: 208, y: 10, text: 'The river is wider than the brook. The stones are the same.' },
  { kind: 'wind', x: 84, y: -2, w: 20, h: 12, fx: -110, fy: 0, period: 3.2 },
  // the 6 shuttles between the platforms, easing into each one (a mover: there and back)
  { kind: 'mover', x: 161, y: 12, w: 5, path: [15, 0], period: 10, tile: 'subway' },
  { kind: 'door', x: 145, y: 8, to: 'cityhall' },
  { kind: 'goliath', x: 236, y: 10, arena: [236, 267], spot: [263, 15] },
  // decor
  { kind: 'decor', x: 1, y: 12, name: 'lamp' }, { kind: 'decor', x: 19, y: 12, name: 'lamp' },
  { kind: 'decor', x: 27, y: 8, name: 'lamp' },
  { kind: 'decor', x: 54.5, y: 2, name: 'flag' }, { kind: 'decor', x: 116.5, y: 2, name: 'flag' },
  { kind: 'decor', x: 52, y: 2, name: 'beacon' }, { kind: 'decor', x: 119, y: 2, name: 'beacon' },
  { kind: 'decor', x: 71, y: 8, name: 'barrier' }, { kind: 'decor', x: 88, y: 8, name: 'barrier' }, { kind: 'decor', x: 107, y: 8, name: 'barrier' },
  { kind: 'decor', x: 141.5, y: 8, name: 'tree' }, { kind: 'decor', x: 147, y: 8, name: 'tree' },
  { kind: 'decor', x: 143, y: 8, name: 'bench' },
  { kind: 'decor', x: 145, y: 8, name: 'skylight' },
  { kind: 'decor', x: 148.5, y: 8, name: 'globe' }, { kind: 'decor', x: 188.5, y: 8, name: 'globe' },
  { kind: 'decor', x: 193, y: 8, name: 'steam' },
  { kind: 'decor', x: 156, y: 3, name: 'antenna' },
  { kind: 'decor', x: 208, y: 10, name: 'bench' },
  { kind: 'decor', x: 200.5, y: 10, name: 'pierlamp' }, { kind: 'decor', x: 217.5, y: 10, name: 'pierlamp' },
];
const shift = (e: Entity): Entity => {
  const o: Entity = { ...e, y: e.y + OY };
  if (typeof e.sy === 'number') o.sy = e.sy + OY;
  if (Array.isArray(e.spot)) o.spot = [(e.spot as number[])[0], (e.spot as number[])[1] + OY];
  return o;
};
export const entities: Entity[] = ents.map(shift);

// ── B-side: the old City Hall station (closed 1945), three rooms, a harder remix with the lights off:
//    the loop track's third rail under Guastavino vaults; brass chandeliers and the 6, running dark ──
//    BR1 the platform: ride a swinging chandelier over the rail.  BR2 the loop: the dark 6 is the only
//    floor; hop off before it turns.  BR3 the skylight: up the chandeliers to the leaded glass → STONE.
const B = Array.from({ length: 13 }, () => Array<string>(60).fill('.'));
const bput = (x: number, y: number, c: string) => { B[y][x] = c; };
const bfill = (x0: number, x1: number, y0: number, y1: number, c: string) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) bput(x, y, c); };
bfill(0, 59, 0, 0, 'V'); bfill(0, 0, 0, 12, 'V'); bfill(59, 59, 0, 12, 'V');
bfill(0, 59, 10, 12, 'M');
for (const [a, b] of [[7, 12], [24, 35]]) { bfill(a, b, 10, 10, '.'); bfill(a, b, 11, 11, 'Z'); bfill(a, b, 12, 12, 'T'); }
bfill(30, 33, 1, 2, 'V');                                  // a hanging vault rib over the loop
bfill(43, 48, 3, 3, 'k'); bput(45, 2, 'o');                // the skylight ledge and the STONE
for (const [x, y] of [[7, 7], [8, 6], [9, 6], [10, 6], [11, 7], [26, 8], [28, 8], [30, 8], [32, 8], [44, 6], [46, 6], [50, 3], [51, 4], [55, 8]]) bput(x, y, '*');
bput(57, 8, 'y'); bput(2, 9, '@');
export const roomMap = B.map((r) => r.join(''));
export const roomLegend: Record<string, TileRule> = {
  V: { solid: 'full', tile: 'vault' },
  k: { solid: 'oneway', tile: 'skylight_ledge' },
  M: { solid: 'full', tile: 'platform' },
  Z: { solid: 'hazard', tile: 'third_rail', animated: true },
  T: { solid: 'full', tile: 'trackbed' },
};
export const roomEntities: Entity[] = [
  { kind: 'room', x: 0, y: 0, w: 20, h: 13, sx: 2, sy: 9 },
  { kind: 'room', x: 20, y: 0, w: 20, h: 13, sx: 21, sy: 9 },
  { kind: 'room', x: 40, y: 0, w: 20, h: 13, sx: 41, sy: 9 },
  { kind: 'door', x: 2, y: 9, to: 'back' },
  { kind: 'door', x: 57, y: 9, to: 'back' },
  { kind: 'sign', x: 4, y: 9, text: 'City Hall station. Closed 1945. The 6 still loops through, lights off.' },
  { kind: 'mover', x: 7, y: 8, w: 2, path: [4, 0], period: 3.2, tile: 'chandelier' },
  { kind: 'mover', x: 24, y: 9, w: 4, path: [8, 0], period: 6, tile: 'subway_dark' },
  { kind: 'mover', x: 44, y: 7, w: 2, path: [3, 0], period: 3, tile: 'chandelier' },
  { kind: 'mover', x: 49, y: 6, w: 2, path: [0, -2], period: 2.6, tile: 'chandelier' },
];
