// Boston after a nor'easter: the Freedom Trail's red brick line under the snow, from Boston Common and
// the frozen Frog Pond up Beacon Hill to the State House's gold dome, down the hill on the snow, past the
// Old State House and Faneuil Hall's iced-over cobbles, to Old North Church ("one if by land"), over the
// harbor's ice floes to Charlestown and up to the Bunker Hill Monument, where the trail ends. The one
// idea: ice and snow. Sheets of ice carry you along whether you like it or not; snowbanks are slopes.
import type { Entity, Room, TileRule } from '../../api';

export const legend: Record<string, TileRule> = {
  p: { solid: 'full', tile: 'brick' },       // brick sidewalk with the Freedom Trail's red line, snow on top
  g: { solid: 'full', tile: 'granite' },     // Quincy granite: the hill, quays and the monument's base
  '/': { solid: 'slopeR', tile: 'snowR' },   // snowbanks rising to the right
  '\\': { solid: 'slopeL', tile: 'snowL' },  // and falling
  n: { solid: 'oneway', tile: 'rail' },      // iron railings and wharf timbers
  f: { solid: 'none', tile: 'pond', animated: true },   // the Frog Pond's dark water under the floes
  c: { solid: 'full', tile: 'balcony' },     // the Old State House's balcony front, up on the facade
  F: { solid: 'none', tile: 'balconyFake' }, // its shutter that isn't: a hairline crack, walk through
  h: { solid: 'full', tile: 'steeple' },     // Old North's white steeple boards, round the lantern window
  k: { solid: 'break', tile: 'steepleCrack' }, // the window's rotten sill: knock it out from below
};

export const W = 180, H = 12;
const grid: string[][] = Array.from({ length: H }, () => Array<string>(W).fill(' '));
export const entities: Entity[] = [];

function room(name: string, x0: number, rows: string[], spawn: [number, number], ents: Entity[] = []) {
  const w = rows[0].length, h = rows.length;
  if (h !== H) throw new Error(`boston ${name}: ${h} rows, not ${H}`);
  rows.forEach((row, j) => { if (row.length !== w) throw new Error(`boston ${name}: row ${j} is ${row.length} wide, not ${w}`); for (let i = 0; i < w; i++) { const ch = row[i]; if (ch !== '.') grid[j][x0 + i] = ch; } });
  entities.push({ kind: 'room', x: x0, y: 0, w, h, sx: x0 + spawn[0], sy: spawn[1] });
  for (const e of ents) entities.push({ ...e, x: e.x + x0 });
}
const decor = (x: number, y: number, name: string): Entity => ({ kind: 'decor', x, y, name });
const sign = (x: number, y: number, text: string): Entity => ({ kind: 'sign', x, y, text });
const ice = (x: number, y: number, w: number, speed: number): Entity => ({ kind: 'conveyor', x, y, w, speed, tile: 'ice' });
const floe = (x: number, y: number, dx: number, period: number): Entity => ({ kind: 'boat', x, y, w: 3, path: [dx, 0], period, tile: 'floe' });
const BRICK = 'pppppppppppppppppppp';

// 1 · Boston Common. Calm: the Parkman Bandstand, bare elms, a stone on the Common's railing to the left.
room('common', 0, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  'o...................',
  'nn..................',
  '....................',
  '...@.......*.*.*....',
  BRICK, BRICK, BRICK,
], [3, 8], [decor(10, 9, 'bandstand'), decor(16, 9, 'elm'), decor(5, 9, 'trailSign')]);

// 2 · The Frog Pond, frozen. Teach: the ice carries you; it's a shallow pond, so there's nothing to lose.
room('frogpond', 20, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '.......*..*..*......',
  '....................',
  '....................',
  '....................',
  'pppp............pppp',
  'ppppffffffffffffpppp',
  'ppppffffffffffffpppp',
], [1, 8], [ice(4, 9, 12, 3), decor(10, 11, 'skaters')]);

// 3 · Beacon Hill. Up the snowbank to the State House steps.
room('beacon', 40, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '.........*..........',
  '......./ggggggg\\....',
  '....../ggggggggg\\...',
  '...../ggggggggggg\\..',
  BRICK, BRICK, BRICK,
], [1, 8], [decor(12, 6, 'statehouse')]);

// 4 · Down Beacon Street on the snow. Test: the slide ends in an iced gap; a snowball kid on patrol.
room('slide', 60, [
  '....................',
  '....................',
  '....................',
  '..........*.........',
  '...............*....',
  '..../gg\\............',
  '.../gggg\\...........',
  '../gggggg\\..........',
  './gggggggg\\.........',
  'pppppppppppp...ppppp',
  'pppppppppppp...ppppp',
  'pppppppppppp...ppppp',
], [0, 8], [decor(16, 9, 'brownstone')]);

// 5 · The Old State House. A breather: the first lamp, the balcony where the Declaration was read. Hop
// up to the balcony's rail: its right shutter has a hairline crack, and isn't there (a stone behind it).
room('oldstate', 80, [
  '....................',
  '....................',
  '....................',
  '...ccccc............',
  '...c...F............',
  '...c.o.F............',
  '...cccccnn..........',
  '....................',
  '..........K.........',
  BRICK, BRICK, BRICK,
], [2, 8], [decor(4, 9, 'oldStateHouse'), decor(13, 9, 'bench'), sign(13, 8, 'In some ways the most European of American cities. Colder, though.')]);

// 6 · Faneuil Hall's cobbles over a flooded dig. Test: two floes of ice on the water, a gap between, keep your feet.
room('faneuil', 100, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '.......*....*.......',
  '....................',
  '....................',
  '....................',
  'ppppp..........ppppp',
  'ppppp~~~~~~~~~~ppppp',
  'pppppwwwwwwwwwwppppp',
], [1, 8], [ice(5, 9, 4, 2), ice(11, 9, 4, 2), decor(15, 9, 'faneuil')]);

// 7 · Old North Church. A breather: the second lamp, two lanterns in the steeple. The lantern window's sill
// is rotten (a small secret): knock it out with a jump from below, the stone is by the lantern. The door to
// the wharf on the right is the B-side: the harbor frozen over, February 1918.
room('oldnorth', 120, [
  '....................',
  '....................',
  '....................',
  '..........hhhh......',
  '..........h.oh......',
  '..........hhkh......',
  '....................',
  '....................',
  '..K.................',
  BRICK, BRICK, BRICK,
], [1, 8], [decor(12, 9, 'oldNorth'), decor(6, 9, 'bench'), sign(6, 8, 'One if by land, two if by sea. I came by bus.'), { kind: 'door', x: 18, y: 8, to: 'harbor1918' }]);

// 8 · The harbor. The set piece: ride a floe across the Charles to Charlestown; a stone over the water.
room('harbor', 140, [
  '....................',
  '....................',
  '....................',
  '....................',
  '.........o..........',
  '........*.*.........',
  '.......*...*........',
  '....................',
  '....................',
  'ggggg..........ggggg',
  'ggggg~~~~~~~~~~ggggg',
  'gggggwwwwwwwwwwggggg',
], [1, 8], [floe(5, 9, 7, 6), decor(17, 9, 'constitution')]);

// 9 · Bunker Hill. Easy: up the snowbank to the monument where the trail ends.
room('bunker', 160, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '..........*.*.......',
  '............C....G..',
  '......../gggggggggg.',
  '......./gggggggggggg',
  BRICK, BRICK, BRICK,
], [1, 8], [decor(14, 7, 'monument')]);

export const map = grid.map((row) => row.join(''));

// ── B-side · Boston Harbor, February 1918 (three rooms, 60x12), drawn like an old photograph: the winter
//    the harbor froze and people walked out on it. Ice, harder: floes drifting on open water, short sheets
//    that throw you toward the water both ways, and a schooner locked in the ice, the stone up on its yard.
const bq: string[][] = Array.from({ length: 12 }, () => Array<string>(60).fill('.'));
const bfill = (x0: number, x1: number, y0: number, y1: number, ch: string) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) bq[y][x] = ch; };
bfill(0, 59, 10, 10, 'W'); bfill(0, 59, 11, 11, 'V');
bfill(0, 3, 9, 11, 'R');                        // 1: the wharf ('R': 'G' is the engine's goal marker, which left the wharf empty)
bfill(20, 23, 9, 11, 'J');                      // 2: an ice shelf, three short sheets
bfill(40, 42, 9, 11, 'J');                      // 3: the pack ice, a floe, the schooner
bfill(53, 59, 6, 11, 'S'); bfill(54, 58, 2, 2, 'n'); bq[1][56] = 'o';
for (const [x, y] of [[7, 7], [11, 6], [15, 7], [25, 7], [30, 7], [35, 7], [46, 7], [50, 5], [52, 4], [56, 0]]) bq[y][x] = '*';
const sheet = (x: number, w: number, speed: number): Entity => ({ kind: 'conveyor', x, y: 9, w, speed, tile: 'oldIce' });
const drift = (x: number, dx: number, period: number, phase = 0): Entity => ({ kind: 'boat', x, y: 9, w: 3, path: [dx, 0], period, phase, tile: 'oldFloe' });
export const rooms: Record<string, Room> = {
  harbor1918: {
    map: bq.map((r) => r.join('')),
    legend: {
      R: { solid: 'full', tile: 'oldGranite' }, J: { solid: 'full', tile: 'oldPack' }, S: { solid: 'full', tile: 'oldHull' },
      n: { solid: 'oneway', tile: 'oldYard' },
      W: { solid: 'water', tile: 'oldWaterTop', animated: true }, V: { solid: 'water', tile: 'oldWater', animated: true },
    },
    entities: [
      { kind: 'room', x: 0, y: 0, w: 20, h: 12, sx: 1, sy: 8 },
      { kind: 'room', x: 20, y: 0, w: 20, h: 12, sx: 21, sy: 8 },
      { kind: 'room', x: 40, y: 0, w: 20, h: 12, sx: 41, sy: 8 },
      { kind: 'door', x: 1, y: 8, to: 'back' }, { kind: 'door', x: 58, y: 5, to: 'back' },
      drift(4, 5, 2.8), drift(12, 5, 2.4, 0.5),
      sheet(26, 3, 3), sheet(31, 3, -3), sheet(36, 4, 3),
      drift(43, 6, 3.2),
      { kind: 'sign', x: 3, y: 8, text: 'February 1918. The harbor froze solid and people walked out to the ships.' },
      { kind: 'decor', x: 30, y: 10, name: 'oldWalkers' }, { kind: 'decor', x: 56, y: 6, name: 'oldMast' },
    ],
  },
};
