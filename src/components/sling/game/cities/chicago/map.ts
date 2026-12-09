// Chicago: west to east on a summer evening. Fulton Market, the Lake Street L across the river, the
// Riverwalk, Marina City, the Loop elevated (Wabash, Tower 18), Michigan Avenue, Millennium Park and
// the lakefront trail to the harbor light. The gimmick is the L: cars that pull into a station, wait
// a breath and pull out again (movers), carrying David over gaps no jump spans. Rooms are 20x12 unless
// noted; the map is 24 rows: street rooms sit in rows 12-23, the elevated Loop in rows 0-11, and the two
// tall rooms (Marina City, Michigan Avenue) use all 24.
import type { Entity, Room, TileRule } from '../../api';

export const legend: Record<string, TileRule> = {
  b: { solid: 'full', tile: 'brick' },        // Fulton Market warehouse brick
  c: { solid: 'full', tile: 'street' },       // asphalt and curb
  s: { solid: 'oneway', tile: 'platform' },   // L station platform: planks on steel
  S: { solid: 'slopeR', tile: 'stairR' },     // station stairs going up to the right
  Z: { solid: 'slopeL', tile: 'stairL' },     // stairs going down to the right
  '|': { solid: 'full', tile: 'stairFill' },
  n: { solid: 'none', tile: 'column' },       // L trestle column (behind)
  h: { solid: 'none', tile: 'track' },        // the elevated track: rails, ties, the glowing third rail
  t: { solid: 'oneway', tile: 'truss' },      // bridge-house roof, tower tops
  q: { solid: 'none', tile: 'tender' },       // bridge tender house body (behind)
  r: { solid: 'full', tile: 'walk' },         // Riverwalk limestone
  m: { solid: 'full', tile: 'marina' },       // Marina City concrete
  u: { solid: 'oneway', tile: 'scallop' },    // Marina City's scalloped balconies
  f: { solid: 'none', tile: 'fakeMarina' },   // a garage opening that's only painted shut
  v: { solid: 'slopeR', tile: 'beanR' },      // Cloud Gate
  V: { solid: 'slopeL', tile: 'beanL' },
  B: { solid: 'full', tile: 'bean' },
  x: { solid: 'oneway', tile: 'trellis' },    // Pritzker Pavilion's steel trellis
  j: { solid: 'bouncy', tile: 'jet' },        // Crown Fountain's spout
  l: { solid: 'full', tile: 'revetment' },    // lakefront limestone steps
  a: { solid: 'full', tile: 'sand' },
  k: { solid: 'full', tile: 'pier' },         // harbor breakwater concrete
  g: { solid: 'full', tile: 'granite' },      // Michigan Avenue bridge house / plaza
  e: { solid: 'oneway', tile: 'canopy' },     // loading-dock canopy (Fulton Market)
  d: { solid: 'full', tile: 'landing' },      // the stair landing (a full block, so the stairs hand him on)
};

const W = 260, H = 24;
const grid = Array.from({ length: H }, () => Array<string>(W).fill(' '));
export const entities: Entity[] = [];
interface Blit { x: number; y: number; rows: string[] }
const blit = ({ x, y, rows }: Blit) => rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch !== '.') grid[y + j][x + i] = ch; } });
/** A room: its rows (local), spawn (local tile his feet stand in), entities in local tiles. */
function room(x: number, y: number, rows: string[], sx: number, sy: number, ents: Entity[] = []) {
  blit({ x, y, rows });
  const w = rows[0].length, h = rows.length;
  // street rooms (rows 12-23) get 6 rows of headroom above them, so a high fling stays on screen
  const head = y === 12 ? 6 : 0;
  entities.push({ kind: 'room', x, y: y - head, w, h: h + head, sx: x + sx, sy: y + sy });
  for (const e of ents) entities.push({ ...e, x: e.x + x, y: e.y + y });
}
const car = (x: number, y: number, dx: number, period: number, phase = 0, w = 4, dy = 0): Entity =>
  ({ kind: 'mover', x, y, w, path: [dx, dy], period, phase, tile: w >= 8 ? 'lcar' : 'lcar' });
const decor = (x: number, y: number, name: string): Entity => ({ kind: 'decor', x, y, name });

// 1 · Fulton Market. Calm. Brick docks, a canopy; the station stairs climb to the right.
// Stone (against habit): up the dock to the left of where he starts.
room(0, 12, [
  '....................',
  '....................',
  '....................',
  '.o..................',
  'bbb.................',
  'bbb.................',
  'bbb..........Sdsssss',
  'bbbee.......S|.n..n.',
  'bbb........S||.n..n.',
  'bbb..@....S|||.n..n.',
  'cccccccccc||||cccccc',
  'cccccccccccccccccccc',
], 5, 9, [decor(8, 10, 'hydrant'), decor(1, 10, 'dock'), decor(16, 6, 'stationSign'), decor(6, 10, 'crates')]);
for (const [x, y] of [[7, 20], [9, 19], [12, 17], [16, 16]]) grid[y][x] = '*';

// 2 · Morgan. Teach: the gap is nine tiles; a car slides along the platform, stops, and goes.
// Nothing here can kill: below is Lake Street, and the stairs go back up.
room(20, 12, [
  '....................',
  '....................',
  '....................',
  '.......*..*..*......',
  '....................',
  '....................',
  'sssssshhhhhhhhhsssss',
  '.n..n.....n.....n..n',
  '.n..n.....n.....n..n',
  '.n..n.....n.....n..n',
  'cccccccccccccccccccc',
  'cccccccccccccccccccc',
], 2, 5, [car(1, 4, 11, 6.4, 0.5), decor(3, 6, 'canopyL'), decor(17, 6, 'canopyL')]);

// 3 · Lake Street bridge. Develop: two cars, the bridge house between them; the river below. The station
// platform runs six tiles out from the respawn, so a retry isn't a step from the river; the two cars keep
// one rhythm (both at the bridge house together) and the bridge house's roof is a wider landing.
room(40, 12, [
  '....................',
  '....................',
  '........tttt........',
  '.........qq.........',
  '.........qq.........',
  '.........qq.........',
  'sssssshhhqqhhhhhssss',
  '.n.......qq.......n.',
  '.........qq.........',
  '~~~~~~~~~~~~~~~~~~~~',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
], 0, 5, [car(1, 4, 4, 4.4, 0.5), car(11, 4, 5, 4.4, 0.0)]);
for (const [x, y] of [[48, 14], [52, 13], [55, 14]]) grid[y][x] = '*';

// 4 · Wells Street. Test: lower car to upper car (they pass each other), then the upper station. Eased
// after playtests: slower cars, a wider lower platform, and a wider upper station that a running jump from
// the lower car's far stop also reaches (the safer line; the upper car is the quick one).
// Stone (a visible dare): over the river past the lower car's stop; leap for it, whirl up to the station.
room(60, 12, [
  '....................',
  '....................',
  '....................',
  '........hhhhhhhhssss',
  '....................',
  '..............o.....',
  'ssssshhhhhhhhhhhhhhh',
  '.n....n......n....n.',
  '......n......n......',
  '~~~~~~~~~~~~~~~~~~~~',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
], 1, 5, [car(3, 4, 6, 5.2, 0.5), car(8, 1, 5, 5.2, 0.0)]);
for (const [x, y] of [[71, 14], [72, 12], [75, 12]]) grid[y][x] = '*';

// 5 · The Riverwalk. Breather: down the stairs to the water, a bench, the lamp, and a door under
// Wacker Drive (the B-side).
room(80, 12, [
  '....................',
  '....................',
  '....................',
  'sssdZ...............',
  '.n..|Z..............',
  '.n..||Z.............',
  '.n..|||Z............',
  '....||||Z...........',
  '....|||||Z..........',
  'rrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrr',
], 1, 2, [decor(11, 9, 'bench'), { kind: 'sign', x: 12, y: 8, text: 'In summer the whole city comes down to the water.' }, { kind: 'door', x: 17, y: 8, to: 'wacker' }, decor(3, 9, 'riverRail'), decor(7, 9, 'riverRail')]);
grid[20][94] = 'K';

// 6 · Marina City (20x24). The twin corn cobs; their scalloped floors alternate tower to tower, and
// the last crossing, to the east cob's crown, is too wide for a jump. Stone (behind a fake wall): the
// west cob's parking ramp has an opening that's only painted shut, at the waterline.
room(100, 0, [
  '....................',
  '....................',
  '.............*......',
  '..............uuuuuu',
  '..........*.........',
  '.........*..........',
  '.uuuuuuu............',
  '....................',
  '....................',
  '...........uuuuuuuu.',
  '....................',
  '....................',
  '.uuuuuuu............',
  '....................',
  '....................',
  '...........uuuuuuuu.',
  '.............mmmm...',
  '.............mmmm...',
  '..mmmmmmm....mmmm...',
  '..f....mm....mmmm...',
  '..f..o.mm....mmmm...',
  'rrmmmmmmm~~~~mmmm~~~',
  'rrmmmmmmmwwwwmmmmwww',
  'rrmmmmmmmwwwwmmmmwww',
], 0, 20, [decor(4, 18, 'cobW'), decor(15, 16, 'cobE'), decor(1, 21, 'bollard')]);

// 7 · Lake and Wabash. Twist: the car can't reach the State/Lake platform, four tiles up; whirl off
// its roof as it slows. Below is the street, a long way down.
room(120, 0, [
  '....................',
  '....................',
  '................ssss',
  'ssss................',
  '.n..................',
  '.n..............n...',
  '.n..............n...',
  '.n..............n...',
  'hhhhhhhhhhhhhhhhhhhh',
  '.n.....n.....n....n.',
  '.n.....n.....n....n.',
  '.n.....n.....n....n.',
], 1, 2, [car(3, 6, 9, 5.0, 0.5)]);
for (const [x, y] of [[135, 5], [136, 3], [138, 1]]) grid[y][x] = '*';

// 8 · Tower 18 (40x12), the set piece: the busiest junction on the Loop. Four cars on three levels,
// each pulling in and out on its own rhythm: up, down, a whirl up, and off at Randolph/Wabash.
room(140, 0, [
  '........................................',
  '........................................',
  '........................................',
  'ssss....................................',
  '.n..................................ssss',
  '.n.........hhhhhhhhhhh..................',
  '.n......................................',
  '.n.......................hhhhhhhhhh..n..',
  'hhhhhhhhhhhh.........................n..',
  '.n.....n.....n.....n.....n.....n.....n..',
  '.n.....n.....n.....n.....n.....n.....n..',
  '.n.....n..hhhhhhhhhhhhhhhhhh...n.....n..',
], 1, 2, [car(4, 6, 7, 4.0, 0.5), car(13, 3, 6, 3.6, 0.0), car(20, 9, 8, 4.4, 0.5), car(28, 5, 4, 3.0, 0.0)]);

// 9 · Michigan Avenue (20x24). Breather: down from the L, ledge by ledge, past the bridge house to the
// plaza: the Wrigley Building's clock, the Tribune's buttresses. The second lamp, a bench, a thought.
room(180, 0, [
  '....................',
  '....................',
  '....................',
  '....................',
  'ssss................',
  '.n..................',
  '.n...ttttt..........',
  '.n..................',
  '.n..................',
  '.n........ttttt.....',
  '.n..................',
  '.n..................',
  '.n...ttttt..........',
  '.n..................',
  '.n..................',
  '.n........ttttt.....',
  '.n..................',
  '.n..................',
  '.n..................',
  '.n..................',
  '....................',
  'gggggggggggggggggggg',
  'gggggggggggggggggggg',
  'gggggggggggggggggggg',
], 2, 3, [decor(9, 21, 'bench'), { kind: 'sign', x: 10, y: 20, text: 'Bike by the lake if you can. Everyone does.' }, decor(16, 21, 'flowers')]);
grid[20][195] = 'K';

// 10 · Millennium Park. Flow: over Cloud Gate; Crown Fountain's faces spout. Stone (just past a small
// secret): the far spout throws him onto Pritzker's trellis, where a stone waits at its end.
room(200, 12, [
  '..o.................',
  'xxxxxxx.............',
  '....................',
  '....................',
  '.............*......',
  '............*.*.....',
  '............vBBV....',
  '...........vBBBBV...',
  '..........vBBBBBBV..',
  'gggggggjgggggggggggg',
  'gggggggggggggggggggg',
  'gggggggggggggggggggg',
], 1, 8, [decor(5, 9, 'face'), decor(9, 9, 'face'), decor(2, 9, 'bike')]);
grid[20][218] = 'P';

// 11 · The lakefront (40x12). Victory lap into the wind off the lake: the trail, the revetment
// steps, cyclists, a short hop over the water to the breakwater and the harbor light.
room(220, 12, [
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
  '...........................ll...........',
  '......................lll..ll...........',
  'lllllllllllllllllllllllllllll~~~~kkkkkkk',
  'lllllllllllllllllllllllllllllwwwwkkkkkkk',
  'lllllllllllllllllllllllllllllwwwwkkkkkkk',
], 1, 8, [
  { kind: 'wind', x: 14, y: 0, w: 22, h: 12, fx: -150, fy: 0, period: 2.6 },
  decor(6, 9, 'lifeguard'), decor(19, 9, 'divvy'),
]);
grid[20][234] = 'C'; grid[20][246] = 'C';
grid[20][257] = 'G';
for (const [x, y] of [[249, 18], [251, 17], [253, 18]]) grid[y][x] = '*';

export const map = grid.map((r) => r.join(''));
// B-side · Lower Wacker Drive (3 rooms, 60x12), drawn like an old photograph: the double-decked street
// under the street, sodium lamps, delivery trucks backing in and out of the docks over the drop to
// Lower Lower Wacker. The L idea remixed harder: shorter roofs, quicker rhythms, a low ceiling.
const wacker = [
  'iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii',
  'iiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiii',
  '............................................................',
  '...........................................................',
  '.........*......................*......................o...',
  '..............................*...*..................iiii..',
  '.......................................................i...',
  '...........................................*...........i...',
  '.@.............................................*.......i...',
  'iiiiii........iiiiii..............iiiiii...........iiiiiiiii',
  'iiiiii........iiiiii..............iiiiii...........iiiiiiiii',
  'iiiiii........iiiiii..............iiiiii...........iiiiiiiii',
].map((r) => r.padEnd(60, '.'));
export const rooms: Record<string, Room> = {
  wacker: {
    map: wacker,
    legend: { i: { solid: 'full', tile: 'wacker' } },
    entities: [
      { kind: 'room', x: 0, y: 0, w: 16, h: 12, sx: 1, sy: 8 },
      { kind: 'room', x: 16, y: 0, w: 20, h: 12, sx: 17, sy: 8 },
      { kind: 'room', x: 36, y: 0, w: 24, h: 12, sx: 37, sy: 8 },
      { kind: 'door', x: 1, y: 8, to: 'back' },
      { kind: 'door', x: 58, y: 8, to: 'back' },
      { kind: 'mover', x: 6, y: 6, w: 3, path: [5, 0], period: 3.0, phase: 0, tile: 'truck' },
      { kind: 'mover', x: 20, y: 6, w: 4, path: [6, 0], period: 3.4, phase: 0.5, tile: 'truck' },
      { kind: 'mover', x: 28, y: 4, w: 3, path: [4, 0], period: 3.0, phase: 0, tile: 'truck' },
      { kind: 'mover', x: 40, y: 7, w: 3, path: [8, 0], period: 3.2, phase: 0.5, tile: 'truck' },
      { kind: 'decor', x: 10, y: 2, name: 'sodium' }, { kind: 'decor', x: 30, y: 2, name: 'sodium' }, { kind: 'decor', x: 50, y: 2, name: 'sodium' },
      { kind: 'sign', x: 3, y: 8, text: 'Lower Wacker. The city under the city.' },
    ],
  },
};
