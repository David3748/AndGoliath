// San Francisco: from the Embarcadero under the Ferry Building's clock tower, up California Street's
// grade, onto the Powell Street cable car over the cut, Nob Hill in the afternoon fog, Lombard Street's
// crooked block, the Hyde Street car over the drop, the Painted Ladies on Alamo Square, Crissy Field's
// beach and the water before the Golden Gate, then across the deck to the north tower. Alcatraz sits in
// the bay behind it all. The one idea: steep slopes, cable cars, and fog banks that roll in and hide
// the street, then burn off and show it again.
import type { Entity, Room, TileRule } from '../../api';

export const legend: Record<string, TileRule> = {
  p: { solid: 'full', tile: 'street' },      // asphalt with the cable slot, a granite curb on top
  b: { solid: 'full', tile: 'hill' },        // the hill under the houses: stucco foundations, stairs
  '/': { solid: 'slopeR', tile: 'slopeR' },  // the grade, rising to the right
  '\\': { solid: 'slopeL', tile: 'slopeL' }, // and falling
  n: { solid: 'oneway', tile: 'deck' },      // the bridge deck, International Orange
  r: { solid: 'full', tile: 'tower' },       // the south tower's concrete pier
  s: { solid: 'full', tile: 'sand' },        // Crissy Field
  c: { solid: 'full', tile: 'grace' },       // Grace Cathedral's cast-concrete masonry, up on the facade
  F: { solid: 'none', tile: 'graceFake' },   // the sacristy door that isn't: a hairline crack in the masonry
  h: { solid: 'full', tile: 'bay' },         // a Painted Lady's bay window, up on the facade
  k: { solid: 'break', tile: 'bayCrack' },   // its cracked sill: knock it out from below
};

export const W = 180, H = 12;
const grid: string[][] = Array.from({ length: H }, () => Array<string>(W).fill(' '));
export const entities: Entity[] = [];

function room(name: string, x0: number, rows: string[], spawn: [number, number], ents: Entity[] = []) {
  const w = rows[0].length, h = rows.length;
  if (h !== H) throw new Error(`sf ${name}: ${h} rows, not ${H}`);
  rows.forEach((row, j) => { if (row.length !== w) throw new Error(`sf ${name}: row ${j} is ${row.length} wide, not ${w}`); for (let i = 0; i < w; i++) { const ch = row[i]; if (ch !== '.') grid[j][x0 + i] = ch; } });
  entities.push({ kind: 'room', x: x0, y: 0, w, h, sx: x0 + spawn[0], sy: spawn[1] });
  for (const e of ents) entities.push({ ...e, x: e.x + x0 });
}
const decor = (x: number, y: number, name: string): Entity => ({ kind: 'decor', x, y, name });
const sign = (x: number, y: number, text: string): Entity => ({ kind: 'sign', x, y, text });
const car = (x: number, y: number, dx: number, period: number): Entity => ({ kind: 'mover', x, y, w: 3, path: [dx, 0], period, tile: 'cablecar' });
const STREET = 'pppppppppppppppppppp';

// 1 · The Embarcadero. Calm: the Ferry Building's clock, a palm, a stone on the pier rail to the left.
room('embarcadero', 0, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  'o...................',
  'nn..................',
  '....................',
  '...@.......*.*.*....',
  STREET, STREET, STREET,
], [3, 8], [decor(9, 9, 'ferry'), decor(16, 9, 'palm'), decor(5, 9, 'palm')]);

// 2 · California Street. Teach: the grade. Walk up it, run down it; nothing here can hurt you.
room('california', 20, [
  '....................',
  '....................',
  '....................',
  '..........*.*.......',
  '....................',
  '....................',
  '......./bbbbb\\......',
  '....../bbbbbbb\\.....',
  '...../bbbbbbbbb\\....',
  STREET, STREET, STREET,
], [1, 8], [decor(10, 6, 'flats'), decor(2, 9, 'hydrant')]);

// 3 · Powell Street. Teach: the cable car rides over the cut; fall in and you just climb out.
room('powell', 40, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '.......*...*........',
  '....................',
  '....................',
  '....................',
  'pppppp........pppppp',
  'pppppp........pppppp',
  STREET,
], [1, 8], [car(6, 9, 5, 5), decor(1, 9, 'turntable')]);

// 4 · Nob Hill. A breather: the first lamp, a bench, the fog coming in. Up on Grace Cathedral's front, a
// ledge (whirl to it) and a sacristy door that isn't one: a hairline crack, walk through, a stone inside.
room('nobhill', 60, [
  '....................',
  '....................',
  '.............ccccc..',
  '.............F...c..',
  '.............F.o.c..',
  '...........nnccccc..',
  '....................',
  '....................',
  '......K.............',
  STREET, STREET, STREET,
], [2, 8], [decor(15, 9, 'grace'), decor(9, 9, 'bench'), sign(9, 8, 'The fog comes in every afternoon. Locals call it Karl.')]);

// 5 · Lombard Street. Test: up the crooked block and down the other side; a scooter rider on top.
room('lombard', 80, [
  '....................',
  '....................',
  '.........*..*.......',
  '..........B.........',
  '......./bbbb\\.......',
  '....../bbbbbb\\......',
  '...../bbbbbbbb\\.....',
  '..../bbbbbbbbbb\\....',
  '.../bbbbbbbbbbbb\\...',
  STREET, STREET, STREET,
], [1, 8], [decor(8, 4, 'hedges')]);

// 6 · Hyde Street. The lethal cut: the car is the only way over, and the fog hides where it is.
room('hyde', 100, [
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
  'ppppp..........ppppp',
  'ppppp..........ppppp',
], [1, 8], [car(5, 9, 7, 6), decor(17, 9, 'stop')]);

// 7 · Alamo Square. A breather: the second lamp and the Painted Ladies, the skyline behind them. A bay
// window's sill is cracked (a small secret): knock it out with a jump from below and the stone in the bay
// is yours. The garden door on the right is the B-side: Powell Street in 1906, after the quake.
room('alamo', 120, [
  '....................',
  '....................',
  '....................',
  '..............hhhh..',
  '..............ho.h..',
  '..............hkhh..',
  '....................',
  '....................',
  '.........K..........',
  STREET, STREET, STREET,
], [2, 8], [decor(11, 9, 'ladies'), decor(4, 9, 'bench'), sign(4, 8, 'Heaven on earth, with a two-year wait for a one-bedroom.'), { kind: 'door', x: 18, y: 8, to: 'quake' }, decor(14, 9, 'bayHouse')]);

// 8 · Crissy Field. The set piece: whirl over the bay to the south tower's pier; a gull on patrol.
// A stone hangs over the water on the arc.
room('crissy', 140, [
  '....................',
  '....................',
  '....................',
  '....................',
  '.........o..........',
  '........*.*.........',
  '.......*...*........',
  '....................',
  '....................',
  'ssssss.......rrrrrrr',
  'ssssss~~~~~~~rrrrrrr',
  'sssssswwwwwwwrrrrrrr',
], [1, 8], [decor(16, 9, 'towerBase')]);

// 9 · The Golden Gate. An easy finish across the deck to the north tower.
room('gate', 160, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '........*.*.*.......',
  '.................G..',
  'nnnnnnnnnnnnnnnnnnnn',
  '~~~~~~~~~~~~~~~~~~~~',
  'wwwwwwwwwwwwwwwwwwww',
], [1, 8], [decor(3, 9, 'tower'), decor(0, 9, 'railing')]);

export const map = grid.map((row) => row.join(''));

// ── B-side · Powell Street, April 1906 (three rooms, 60x12), drawn like an old photograph: the street
//    broken by the quake, the cars running again over the cracks, smoke on the hills. The same three
//    ideas, harder: a car over a wider cut, two cars climbing a broken grade over the drop, and a fast car
//    under a ruined cornice where the stone waits. Doors home at both ends.
const B_H = 12, B_W = 60;
const bq: string[][] = Array.from({ length: B_H }, () => Array<string>(B_W).fill('.'));
const bput = (x: number, y: number, ch: string) => { bq[y][x] = ch; };
const bfill = (x0: number, x1: number, y0: number, y1: number, ch: string) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) bput(x, y, ch); };
// 1 (0-19): the broken street; a car over a seven-tile crack; up the buckled grade
bfill(0, 5, 9, 11, 'P'); bfill(13, 19, 9, 11, 'P');
bput(14, 8, '/'); bfill(15, 19, 8, 8, 'H'); bput(15, 7, '/'); bfill(16, 19, 7, 7, 'H'); bput(16, 6, '/'); bfill(17, 19, 6, 6, 'H');
// 2 (20-39): over the drop on two cars, the second climbing the grade to the far ledge
bfill(20, 22, 6, 11, 'H'); bfill(37, 39, 4, 11, 'H');
// 3 (40-59): down the rubble, a fast car over the last cut, the stone on the cornice above it
for (let i = 0; i < 5; i++) { bput(43 + i, 4 + i, '\\'); bfill(43 + i, 43 + i, 5 + i, 11, 'H'); }
bfill(40, 42, 4, 11, 'H'); bfill(48, 50, 9, 11, 'P'); bfill(57, 59, 9, 11, 'P');
bfill(52, 54, 3, 3, 'n'); bput(53, 2, 'o');
for (const [x, y] of [[8, 6], [10, 5], [12, 6], [25, 3], [29, 3], [33, 2], [52, 6], [54, 6], [56, 7]]) bput(x, y, '*');
export const rooms: Record<string, Room> = {
  quake: {
    map: bq.map((r) => r.join('')),
    legend: {
      P: { solid: 'full', tile: 'oldStreet' }, H: { solid: 'full', tile: 'oldHill' },
      '/': { solid: 'slopeR', tile: 'oldSlopeR' }, '\\': { solid: 'slopeL', tile: 'oldSlopeL' },
      n: { solid: 'oneway', tile: 'oldCornice' },
    },
    entities: [
      { kind: 'room', x: 0, y: 0, w: 20, h: 12, sx: 2, sy: 8 },
      { kind: 'room', x: 20, y: 0, w: 20, h: 12, sx: 21, sy: 5 },
      { kind: 'room', x: 40, y: 0, w: 20, h: 12, sx: 41, sy: 3 },
      { kind: 'door', x: 1, y: 8, to: 'back' }, { kind: 'door', x: 58, y: 8, to: 'back' },
      { kind: 'mover', x: 6, y: 9, w: 3, path: [4, 0], period: 2.6, tile: 'oldCar' },
      { kind: 'mover', x: 23, y: 6, w: 3, path: [5, 0], period: 2.4, tile: 'oldCar' },
      { kind: 'mover', x: 29, y: 6, w: 3, path: [5, -2], period: 2.8, phase: 0.5, tile: 'oldCar' },
      { kind: 'mover', x: 51, y: 9, w: 3, path: [3, 0], period: 1.8, tile: 'oldCar' },
      { kind: 'sign', x: 3, y: 8, text: 'Powell Street, 1906. The city burned for three days. The cars came back.' },
      { kind: 'decor', x: 9, y: 9, name: 'oldRuin' }, { kind: 'decor', x: 30, y: 11, name: 'oldRuin' }, { kind: 'decor', x: 50, y: 9, name: 'oldRuin' },
    ],
  },
};
