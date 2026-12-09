// Budapest: Pest's embankment under the Parliament, the Széchenyi baths in City Park (the steam that
// lifts you is the idea), across the Chain Bridge between its lions, the Gellért's hot pools under the
// hill, up Castle Hill by the Sikló funicular, along Buda Castle's walls and over Fisherman's Bastion's
// turrets to the Matthias Church. The one idea: thermal-bath steam. Vents breathe hot air straight up;
// stand in the plume and it lifts you, fling through it and it bends the arc upward.
import type { Entity, Room, TileRule } from '../../api';
import { labSky } from './bside';

export const legend: Record<string, TileRule> = {
  e: { solid: 'full', tile: 'embank' },     // the Pest embankment's granite
  t: { solid: 'full', tile: 'bathtile' },   // the baths' yellow neo-baroque stone and tiled pool edges
  v: { solid: 'full', tile: 'vent', animated: true }, // a bronze grate over a hot spring
  d: { solid: 'full', tile: 'deck' },       // the Chain Bridge's deck
  k: { solid: 'full', tile: 'rock' },       // Castle Hill's limestone
  m: { solid: 'full', tile: 'bastion' },    // Fisherman's Bastion's white stone
  n: { solid: 'oneway', tile: 'cornice' },  // cornices and balustrades
  f: { solid: 'none', tile: 'fake' },       // a bath-house wall that isn't (fake.ts paints it over him)
};

export const W = 200, H = 24;
const grid: string[][] = Array.from({ length: H }, () => Array<string>(W).fill(' '));
export const entities: Entity[] = [];

function room(name: string, x0: number, y0: number, rows: string[], spawn: [number, number], ents: Entity[] = []) {
  const w = rows[0].length, h = rows.length;
  rows.forEach((row, j) => { if (row.length !== w) throw new Error(`budapest ${name}: row ${j} is ${row.length} wide, not ${w}`); for (let i = 0; i < w; i++) { const ch = row[i]; if (ch !== '.') grid[y0 + j][x0 + i] = ch; } });
  entities.push({ kind: 'room', x: x0, y: y0, w, h, sx: x0 + spawn[0], sy: y0 + spawn[1] });
  for (const e of ents) entities.push({ ...e, x: e.x + x0, y: e.y + y0 });
}
const decor = (x: number, y: number, name: string): Entity => ({ kind: 'decor', x, y, name });
const sign = (x: number, y: number, text: string): Entity => ({ kind: 'sign', x, y, text });
// a steam plume over a vent: x, w in tiles, from the vent's top (row y) up h tiles; period > 0 = it breathes
const steam = (x: number, y: number, w: number, h: number, period = 0, fy = -1400): Entity[] => [
  { kind: 'wind', x, y: y - h, w, h, fx: 0, fy, period },
  decor(x, y - h, `steam|${w}|${h}|${period}`),
];

// 1 · The Pest embankment at dusk, the Parliament across the frame. Calm. A stone up the steps to the left.
room('pest', 0, 12, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  'o...................',
  'ee..................',
  '....................',
  '...n.....@.......*..',
  'eeeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeeee',
  'eeeeeeeeeeeeeeeeeeee',
], [9, 8], [decor(13, 9, 'tram'), decor(5, 9, 'lamppost'), decor(17, 9, 'lamppost')]);

// 2 · Széchenyi's gate. Teach: a wall too tall to jump and a grate breathing steam beside it. It can't hurt.
room('gate', 20, 12, [
  '....................',
  '....................',
  '....................',
  '............tttttttt',
  '............tttttttt',
  '.........*..tttttttt',
  '............tttttttt',
  '.........*..tttttttt',
  '..@.........tttttttt',
  'ttttttttvvtttttttttt',
  'tttttttttttttttttttt',
  'tttttttttttttttttttt',
], [2, 8], [...steam(8, 9, 2, 6), decor(3, 9, 'chess')]);

// 3 · The outdoor pools. Test: steam over an island lifts you across the warm water. The bank is 5 wide
// so the respawn stands 3.5 tiles from the water (bots walked straight in after respawning).
room('pools', 40, 12, [
  '....................',
  '..........o.........',
  '....................',
  '....................',
  '....................',
  '.................ttt',
  '...........*.....ttt',
  '.................ttt',
  '.@...............ttt',
  'ttttt~~~vv~~~~~~~ttt',
  'tttttwwwttwwwwwwwttt',
  'tttttwwwttwwwwwwwttt',
], [1, 8], [...steam(8, 9, 2, 6), decor(13, 10, 'bather')]);

// 4 · Between the pools, the chess players. A breather: the first lamp and a remark. The bath house's
// wall at the left has a hairline crack: it isn't there, and a stone waits inside (behind a fake wall).
room('chess', 60, 12, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  'ttt.................',
  'ttt.................',
  'tff.................',
  'tof.......K.........',
  'tttttttttttttttttttt',
  'tttttttttttttttttttt',
  'tttttttttttttttttttt',
], [4, 8], [decor(14, 9, 'chess'), decor(5, 9, 'bench'), sign(6, 8, "Everyone here is in hot water and nobody minds. That's the trick.")]);

// 5 · The Chain Bridge. A span of the deck is up for repair: whirl across the Danube between the lions.
room('bridge', 80, 12, [
  '....................',
  '....................',
  '....................',
  '.......*...*........',
  '....................',
  '.....*.......*......',
  '...............P....',
  '....................',
  '..@.................',
  'dddddd.......ddddddd',
  '~~~~~~~~~~~~~~~~~~~~',
  'wwwwwwwwwwwwwwwwwwww',
], [2, 8], [decor(1, 9, 'lion'), decor(19, 9, 'lion'), decor(10, 9, 'tower')]);

// 6 · The Gellért's hot pools under the hill. Twist: the first vent breathes in and out; catch it on the out-breath, then the steady one carries you up.
// Past a small secret: high above the screen, the baths' roof terrace (a full whirl straight up off the top of
// the steady plume; one spark at the top of the screen and the stone's hum give it away).
room('gellert', 100, 0, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '...........o........',
  '.........nnnnn......',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '............*.......',
  '....................',
  '....................',
  '.................ttt',
  '.................ttt',
  '.................ttt',
  '.................ttt',
  '.@...............ttt',
  'tttt~~~v~~~~v~~~~ttt',
  'ttttwwwtwwwwtwwwwttt',
  'ttttwwwtwwwwtwwwwttt',
], [1, 20], [...steam(7, 21, 1, 5, 2.4, -1500), ...steam(12, 21, 1, 7, 0, -1500), decor(9, 18, 'gellertArch'), decor(11.5, 6, 'roofTerrace')]);

// 7 · The Sikló, up Castle Hill (tall). The funicular car climbs the hillside; ride it to the top station.
const sikloRows: string[] = [];
for (let j = 0; j < 24; j++) {
  let row = '';
  for (let i = 0; i < 20; i++) {
    const hill = i >= 4 && i <= 14 ? 21 - (i - 3) : i > 14 ? 9 : 20;
    row += j >= hill + (i > 14 ? 0 : 1) ? 'k' : '.';
  }
  sikloRows.push(row);
}
sikloRows[9] = sikloRows[9].slice(0, 15) + 'kkkkk';
for (let i = 0; i < 3; i++) sikloRows[21] = sikloRows[21].slice(0, i) + 'e' + sikloRows[21].slice(i + 1);
sikloRows[20] = '.@' + sikloRows[20].slice(2);
room('siklo', 120, 0, sikloRows, [1, 20], [
  { kind: 'mover', x: 3, y: 19, w: 3, path: [11, -11], period: 7, tile: 'car' },
  decor(0, 21, 'station'), sign(2, 20, 'The Sikló: 1870, still running, still the slow way up.'),
]);

// 8 · Buda Castle's walls. A breather: the second lamp; a vent from the old cellars lifts you to a ledge
// and a low iron door in the rock: the way into the Labyrinth under Castle Hill (the B-side).
room('castle', 140, 0, [
  '....................',
  '....................',
  '....................',
  '....................',
  'kkk.................',
  '....................',
  '....................',
  '....................',
  '.........K..........',
  'kkkkvkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkkkkkk',
], [2, 8], [...steam(4, 9, 1, 5), decor(12, 9, 'palace'), sign(10, 8, 'Prague did castles on hills better. This one has a better river.'), { kind: 'door', x: 1, y: 3, to: 'labyrinth' }]);

// 9 · Fisherman's Bastion (set piece). White turrets over a long drop to the Danube; steam from the
// hill's springs breathes up between them.
room('bastion', 160, 0, [
  '....................',
  '....................',
  '..........mm........',
  '..........mm........',
  '..........mm........',
  '..........mm........',
  '.....mm...mm...mm...',
  '.....mm...mm...mm...',
  '.@...mm...mm...mm...',
  'mmm..mm...mm...mm.mm',
  'mmm..mm...mm...mm.mm',
  'mmm..mm...mm...mm.mm',
], [1, 8], [...steam(7, 12, 3, 12, 0, -1500), decor(10, 2, 'cone'), decor(5, 6, 'cone'), decor(15, 6, 'cone'), decor(12, 12, 'danubeFar')]);

// 10 · The Matthias Church. Easy, the goal at its door under the diamond-tiled roof.
room('matthias', 180, 0, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '.@..............G...',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
], [1, 8], [decor(12, 9, 'matthias')]);

// Castle Hill's rock below the high rooms (no voids), except under the bastion's drop.
const solidBelow = (i: number) => i < 160 ? 'k' : [0, 1, 2, 5, 6, 10, 11, 15, 16, 18, 19].includes(i - 160) || i >= 180 ? 'm' : '';
for (let j = 12; j < H; j++) for (let i = 140; i < W; i++) { const c = solidBelow(i); if (c) grid[j][i] = c; }

// only one '@' (the first room's) is David's start; the others mark spawns in the rows above and go
grid.forEach((row, j) => row.forEach((ch, i) => { if (ch === '@' && !(j === 20 && i === 9)) row[i] = ' '; }));
export const map = grid.map((row) => row.join(''));

// ── B-side: the Labyrinth under Castle Hill, drawn like an old photograph (sepia, grain, a scratch or
//    two). Caves the hot springs carved, where the Turks kept wine and Dracula was supposedly a prisoner.
//    The steam again, harder: a vent on a pillar between stalagmites, two that breathe over a bed of
//    them, and a last plume to whirl off up to the stone's shelf. Doors home at both ends.
const lab = [
  'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
  'c..........................*....*..........................c',
  'c.............................*...*.............*....o.....c',
  'c..........*.*......................................ccc....c',
  'c........*......*........*.........cccccccc........*.......c',
  'c..................................cccccccc............*...c',
  'c.......*....ccccccccc.............cccccccc................c',
  'c............ccccccccc.............cccccccc..*...........*.c',
  'c.@..........ccccccccc.....g.......cccccccc.......xxxxxx...c',
  'cccccxxxgxxxxccccccccc.....c....g..cccccccccccccgccccccccccc',
  'ccccccccccccccccccccccxxxxxcxxxxcxxccccccccccccccccccccccccc',
  'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
];
const labEnts: Entity[] = [
  { kind: 'room', x: 0, y: 0, w: 20, h: 12, sx: 2, sy: 8 }, { kind: 'room', x: 20, y: 0, w: 20, h: 12, sx: 20, sy: 5 }, { kind: 'room', x: 40, y: 0, w: 20, h: 12, sx: 41, sy: 3 },
  { kind: 'door', x: 2, y: 8, to: 'back' }, { kind: 'door', x: 57, y: 8, to: 'back' },
  ...steam(8, 9, 1, 6, 0, -1500),
  ...steam(27, 8, 1, 6, 2.4, -1500), ...steam(32, 9, 1, 7, 2.4, -1500),
  ...steam(48, 9, 1, 5, 0, -1500),
  decor(5, 9, 'labLamp'), decor(24, 6, 'labLamp'), decor(54, 9, 'labLamp'), decor(44, 9, 'labWine'),
  sign(4, 8, 'Somebody chalked a name on the wall: Vlad. Of course they did.'),
];
for (const e of labEnts) if (e.kind === 'decor' && String(e.name).startsWith('steam|')) e.name = 'steamOld' + String(e.name).slice(5);
export const rooms: Record<string, Room> = { labyrinth: { map: lab, legend: { c: { solid: 'full', tile: 'caveOld' }, g: { solid: 'full', tile: 'ventOld', animated: true }, x: { solid: 'hazard', tile: 'stalag' } }, entities: labEnts, sky: labSky } };
