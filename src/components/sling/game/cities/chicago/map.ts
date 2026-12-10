// Chicago: west to east on a summer evening. Fulton Market, the Lake Street L across the river, the
// Riverwalk, Marina City, the Loop elevated (Wabash, Tower 18), Michigan Avenue, Millennium Park and
// the lakefront trail to the harbor light. The gimmick is the L: cars that pull into a station, wait
// a breath and pull out again (movers), carrying David over gaps no jump spans. Rooms are 20x12 unless
// noted; the map is 24 rows: street rooms sit in rows 12-23, the elevated Loop in rows 0-11, and the two
// tall rooms (Marina City, Michigan Avenue) use all 24.
import type { Entity, Room, TileRule } from '../../api';
import { wackerSky } from './bside';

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
  p: { solid: 'full', tile: 'pavilion' },     // Pritzker Pavilion's curled stainless-steel headdress
  z: { solid: 'break', tile: 'pavilionCrack' }, // a headdress panel sprung loose: fling into it and it gives
  '%': { solid: 'none', tile: 'pavilion' },   // the loose panel's upper half, only hanging there
  '-': { solid: 'oneway', tile: 'gallery' },    // Tower 18's steel gallery, where the leverman stepped out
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
], 5, 9, [decor(8, 9, 'hydrant'), decor(1, 9, 'dock'), decor(16, 6, 'stationSign'), decor(6, 9, 'crates')]);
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
// one rhythm (both at the bridge house together) and the bridge house's roof is a wider landing; the
// cars are five long after playtests, so a late jump still lands.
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
], 0, 5, [car(1, 4, 3, 4.6, 0.5, 5), car(11, 4, 4, 4.6, 0.0, 5)]);
for (const [x, y] of [[48, 14], [52, 13], [55, 14]]) grid[y][x] = '*';

// 4 · Wells Street. Test: lower car to upper car (they pass each other), then the upper station. Eased
// after playtests: slower cars, a lower platform seven wide with the respawn at its west end, and a wider upper station that a running jump from
// the lower car's far stop also reaches (the safer line; the upper car is the quick one).
// Stone (a visible dare): over the river past the lower car's stop; leap for it, whirl up to the station.
room(60, 12, [
  '....................',
  '....................',
  '....................',
  '........hhhhhhhhssss',
  '....................',
  '..............o.....',
  'ssssssshhhhhhhhhhhhh',
  '.n....n......n....n.',
  '......n......n......',
  '~~~~~~~~~~~~~~~~~~~~',
  'wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww',
], 0, 5, [car(3, 4, 6, 5.2, 0.5), car(8, 1, 5, 5.2, 0.0)]);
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
], 1, 2, [decor(11, 8, 'bench'), { kind: 'sign', x: 12, y: 8, text: 'In summer the whole city comes down to the water.' }, { kind: 'door', x: 17, y: 8, to: 'wacker' }, decor(3, 8, 'riverRail'), decor(7, 8, 'riverRail'), decor(13, 8, 'riverRail'), decor(19, 8, 'riverRail')]);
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
], 0, 20, [decor(3, 6, 'core'), decor(3, 10, 'core'), decor(3, 14, 'core'), decor(13, 3, 'core'), decor(13, 7, 'core'), decor(13, 11, 'core'), decor(13, 12, 'core'),
  decor(4, 17, 'cobW'), decor(15, 15, 'cobE'), decor(1, 20, 'bollard')]);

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
], 1, 2, [car(3, 6, 8, 5.4, 0.5, 5)]);
for (const [x, y] of [[135, 5], [136, 3], [138, 1]]) grid[y][x] = '*';

// 8 · Tower 18, the set piece: the busiest junction on the Loop, where the Lake Street L crosses the Wabash
// line. Four cars on three levels, each pulling in and out on its own rhythm. Two rooms (20x12 each), split at
// the junction's signal tower, Tower 18 itself: a lit cabin on a steel gallery, the room's halfway point and its
// second respawn. 8a: up onto the high car (a whirl up), along, and down onto the tower's gallery. 8b: from the
// gallery drop onto the low car as it passes under, a whirl up to the last car, and off at Randolph/Wabash.
room(140, 0, [
  '....................',
  '....................',
  '....................',
  'ssss................',
  '.n..................',
  '.n.........hhhhhhhhh',
  '.n..................',
  '.n..................',
  'hhhhhhhhhhhh........',
  '.n.....n.....n.....n',
  '.n.....n.....n.....n',
  '.n.....n..hhhhhhhhhh',
], 1, 2, [car(4, 6, 7, 4.6, 0.5, 5), car(13, 3, 6, 4.2, 0.0, 5)]);
room(160, 0, [
  '....................',
  '....................',
  '....................',
  '....................',
  '................ssss',
  'h...................',
  '....................',
  '-----....hhhhhhhhh..',
  '..n..............n..',
  '.....n.....n.....n..',
  '.....n.....n.....n..',
  'hhhhhhh....n.....n..',
], 2, 6, [car(0, 9, 8, 5.0, 0.5, 5), car(9, 5, 4, 4.2, 0.0, 5),
  decor(0, 6, 'tower18'), { kind: 'sign', x: 3, y: 6, text: 'Tower 18. Every train in the Loop crosses right here.' }]);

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
], 2, 3, [decor(9, 20, 'bench'), { kind: 'sign', x: 10, y: 20, text: 'Bike by the lake if you can. Everyone does.' }, decor(16, 20, 'flowers'), decor(4, 20, 'flowers')]);
grid[20][195] = 'K';
// the bridge house's west wall below the Loop: nothing under Tower 18 is a room, so a fling west off the
// lower ledges meets granite instead of leaving the screen
for (let y = 12; y <= 20; y++) grid[y][180] = 'g';

// 10 · Millennium Park. Flow: over Cloud Gate; Crown Fountain's faces spout. Stone (just past a small
// secret): the spout throws him onto Pritzker's trellis, where a curl of the Pavilion's steel headdress
// hangs off its west end; one of its panels has sprung loose (its seams don't line up): hop on the spout,
// whirl up onto the trellis, fling into the panel and it gives, and the stone is inside the curl.
room(200, 12, [
  '....................',
  '....................',
  '....................',
  'xxxxxxx.............',
  '.............*......',
  '............*.*.....',
  '............vBBV....',
  '...........vBBBBV...',
  '..........vBBBBBBV..',
  'gggggggjgggggggggggg',
  'gggggggggggggggggggg',
  'gggggggggggggggggggg',
], 1, 8, [decor(4, 8, 'crown'), decor(9, 8, 'crown'), decor(2, 8, 'bike')]);
grid[20][218] = 'P';
// the headdress curl on the trellis's west end: a 2x2 pocket, its east panel loose
for (const [x, y, ch] of [[200, 12, 'p'], [201, 12, 'p'], [202, 12, 'p'], [203, 12, 'p'], [200, 13, 'p'], [203, 13, '%'], [200, 14, 'p'], [203, 14, 'z']] as const) grid[y][x] = ch;
grid[14][201] = 'o';

// 11 · The lakefront (40x12). Victory lap into the wind off the lake: the trail, the revetment
// steps, cyclists, a short hop over the water to the breakwater and the harbor light. Eased after
// playtests: gentler gusts and a three-tile hop, so it ends on a high.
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
  'lllllllllllllllllllllllllllll~~~kkkkkkkk',
  'lllllllllllllllllllllllllllllwwwkkkkkkkk',
  'lllllllllllllllllllllllllllllwwwkkkkkkkk',
], 1, 8, [
  { kind: 'wind', x: 14, y: 0, w: 22, h: 12, fx: -110, fy: 0, period: 2.6 },
  decor(6, 8, 'lifeguard'), decor(19, 8, 'divvy'),
]);
grid[20][234] = 'C'; grid[20][246] = 'C';
grid[20][257] = 'G';
for (const [x, y] of [[249, 18], [250, 17], [252, 18]]) grid[y][x] = '*';

// Cloud Gate: each of its cells gets a letter of its own, so its painter knows where in the Bean it is and
// draws the whole mirror as one smooth shape (sky, skyline and plaza bent across it) over the 45° slopes.
{
  const pool = '0123456789ADEFHIJLMNOQRTUWXY';
  let k = 0;
  for (let ty = 18; ty <= 20; ty++) for (let tx = 210; tx <= 217; tx++) {
    const ch = grid[ty][tx]; const rule = legend[ch]; if (!rule || !rule.tile.startsWith('bean')) continue;
    const id = pool[k++]; legend[id] = { solid: rule.solid, tile: `bean@${tx - 210},${ty - 18}`, animated: true }; grid[ty][tx] = id;
  }
}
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
    legend: { i: { solid: 'full', tile: 'wacker' } }, sky: wackerSky,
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
