// Florence: south bank to the lantern. Rooms are drawn as screen-sized ASCII blocks and placed on one
// map at their true relative positions: the Lungarno and the Ponte Vecchio low on the river, the Uffizi
// and the Signoria, the rooftops of Via dei Calzaiuoli, Giotto's campanile, the cathedral's roof, the
// drum and the dome, the lantern. The one idea is Brunelleschi's hoist: rope-hung pallets that rise
// and fall on a cycle. Ride one, step off at the top, and finally plant a Y on one and launch from its peak.
import type { Entity, Room, TileRule } from '../../api';

export const legend: Record<string, TileRule> = {
  s: { solid: 'full', tile: 'pietra' },      // pietra forte: embankments, palazzi
  u: { solid: 'full', tile: 'sand' },        // the Arno's dry gravel bank
  b: { solid: 'full', tile: 'bridge' },      // the Ponte Vecchio's masonry
  H: { solid: 'full', tile: 'shop' },        // goldsmiths' shops on the bridge (shutters, ochre plaster)
  h: { solid: 'oneway', tile: 'backshop' },  // the back-shops hung over the river on timber brackets
  c: { solid: 'oneway', tile: 'cornice' },   // stone cornices and balconies
  r: { solid: 'full', tile: 'roof' },        // terracotta coppi
  '/': { solid: 'slopeR', tile: 'roofR' },
  '\\': { solid: 'slopeL', tile: 'roofL' },
  m: { solid: 'full', tile: 'marble' },      // white Carrara
  g: { solid: 'full', tile: 'marbleG' },     // green Prato serpentine
  q: { solid: 'full', tile: 'marbleQ' },     // pink Maremma
  t: { solid: 'oneway', tile: 'plank' },     // scaffold boards
  l: { solid: 'climb', tile: 'scaffold' },   // scaffold ladders
  d: { solid: 'full', tile: 'dome' },        // the dome's herringbone brick under coppi
  z: { solid: 'full', tile: 'rib' },         // the dome's white marble ribs
  f: { solid: 'none', tile: 'fake' },        // a wall that isn't (a hairline crack)
};

export const W = 224, H = 53;
const grid: string[][] = Array.from({ length: H }, () => Array<string>(W).fill(' '));
export const entities: Entity[] = [];
export const roomBoxes: { x: number; y: number; w: number; h: number; name: string }[] = [];

/** Place a room: its rows, its top-left in tiles, its spawn (local tile of his feet's cell), local entities. */
function room(name: string, x0: number, y0: number, rows: string[], spawn: [number, number], ents: Entity[] = []) {
  const w = rows[0].length, h = rows.length;
  rows.forEach((row, j) => { if (row.length !== w) throw new Error(`florence ${name}: row ${j} is ${row.length} wide, not ${w}`); for (let i = 0; i < w; i++) { const ch = row[i]; if (ch !== '.') grid[y0 + j][x0 + i] = ch; } });
  entities.push({ kind: 'room', x: x0, y: y0, w, h, sx: x0 + spawn[0], sy: y0 + spawn[1] });
  roomBoxes.push({ x: x0, y: y0, w, h, name });
  for (const e of ents) entities.push({ ...e, x: e.x + x0, y: e.y + y0 });
}
/** A hoist: a pallet w tiles wide whose top rides between rows yBot and yTop (local), period s, phase 0..1. */
const hoist = (x: number, yBot: number, yTop: number, w: number, period: number, phase = 0): Entity =>
  ({ kind: 'mover', x, y: yBot, w, path: [0, yTop - yBot], period, phase, tile: 'pallet' });
const decor = (x: number, y: number, name: string): Entity => ({ kind: 'decor', x, y, name });
const sign = (x: number, y: number, text: string): Entity => ({ kind: 'sign', x, y, text });

// 1 · Lungarno Torrigiani, evening. Calm. Two old steps to the left hold the first stone (against habit).
room('lungarno', 0, 41, [
  '....................',
  '....................',
  '....................',
  '.o..................',
  'ccc.................',
  '....................',
  '..cc......*.........',
  '....................',
  '....@........*.*....',
  'ssssssssssssss..ssss',
  'ssssssssssssss..ssss',
  'ssssssssssssssuussss',
], [4, 8], [decor(7, 9, 'lamp'), decor(12, 9, 'bollard'), decor(18, 9, 'lamp')]);

// 2 · The goldsmiths' hoist. The shops close the bridge; the pallet takes you up. Nothing here can hurt.
room('hoist', 20, 41, [
  '....................',
  '....................',
  '....................',
  '..............HHHHHH',
  '............*.HHHHHH',
  '..............HHHHHH',
  '............*.HHHHHH',
  '..............HHHHHH',
  '..............HHHHHH',
  'bbbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbbbbbbbbbb',
], [2, 8], [hoist(12, 9, 3, 2, 4.4), decor(13, 0, 'pulley'), decor(4, 9, 'shopfront'), decor(9, 9, 'shopfront')]);

// 3 · Over the Arno. The back-shops hang off the bridge on brackets; a hoist swings goods up from a boat.
// The respawn stands on the last shop roofs, four tiles back from the river's edge.
room('arno', 40, 41, [
  '....................',
  '....................',
  '....................',
  'HHHHH...........HHHH',
  'HHHHH...........HHHH',
  'HHHHH....*......HHHH',
  'HHHHH..hhh......HHHH',
  'HHHHH...........HHHH',
  'HHHHH...........HHHH',
  'bbbbb...........bbbb',
  'bbbbb~~~~~~~~~~~bbbb',
  'bbbbbwwwwwwwwwwwbbbb',
], [1, 2], [hoist(11, 7, 2, 2, 4.2, 0.5), decor(12, 0, 'pulley'), decor(9, 10, 'boat')]);

// 4 · The Uffizi colonnade. A breather: a lamp, a bench, and the Vasari Corridor's door (B-side).
room('uffizi', 60, 41, [
  '....................',
  '....................',
  '....................',
  'HHH.................',
  'HHH.................',
  'HHHss...............',
  'HHHss...............',
  'HHHssss.............',
  'HHHssss.....K....*..',
  'ssssssssssssssssssss',
  'ssssssssssssssssssss',
  'ssssssssssssssssssss',
], [1, 2], [decor(9, 9, 'bench'), sign(9, 8, "Everyone came for the same view. Fair enough."), { kind: 'door', x: 17, y: 8, to: 'vasari' }]);

// 5 · Piazza della Signoria. Two hoists out of step climb the Palazzo Vecchio's flank; Michelangelo's
// David (the copy) keeps the door. A tourist backs up for a photo (so a retry starts up on the cornice, out of his way). The Loggia's back wall hides a stone.
room('signoria', 80, 41, [
  '....................',
  '..............ssssss',
  '..............ssssss',
  '..............ssssss',
  'cccc..........ssssss',
  'fff...........ssssss',
  'fff...........ssssss',
  'fo*..*........ssssss',
  'fff.....T.....ssssss',
  'ssssssssssssssssssss',
  'ssssssssssssssssssss',
  'ssssssssssssssssssss',
], [1, 3], [hoist(5, 9, 5, 2, 4, 0), hoist(9, 6, 1, 2, 4, 0.5), decor(12, 9, 'david'), sign(11, 8, "Same sling. He has been aiming for five hundred years.")]);

// 6 · Via dei Calzaiuoli, over the roofs. A street-deep gap: ride the hoist when it's high, or whirl
// the whole seven tiles. The stone hangs over the street, a dare above the hoist's peak.
room('roofs', 100, 41, [
  '....................',
  '.........o..........',
  '....................',
  'rrrrr\\..............',
  'sssssr\\......../rrrr',
  'ssssssr......*/rssss',
  'ssssssr.......rsssss',
  'ssssssr.......rsssss',
  'ssssssr.......rsssss',
  'ssssssr.......rsssss',
  'ssssssr.......rsssss',
  'ssssssr.......rsssss',
], [2, 2], [hoist(8, 8, 3, 2, 3.6, 0.25), decor(9, 0, 'pulley'), { kind: 'decor', x: 16, y: 3, name: 'altana' }]);

// 7 · Giotto's campanile (a tall room). Its string-course cornices step up the striped marble; the top
// stage is too tall to jump, so a restorers' hoist runs up its face to the terrace; a last scaffold board by the
// tower's edge catches a short fling and is a jump from the top of the shaft.
room('campanile', 120, 29, [
  '....................',
  '....................',
  '....................',
  '....................',
  '.....cccccccccc.....',
  '....................',
  '..........*.......mm',
  '..........*.......mm',
  '..........*.......mm',
  '....tttt......ttttmm',
  '..................mm',
  '...........*......mm',
  '..........tttt....mm',
  '..................mm',
  '......*...........mm',
  '....tttt..........mm',
  'sss...............mm',
  'sss...............mm',
  'ssssssssssssssssssmm',
  'ssssssssssssssssssmm',
  'ssssssssssssssssssmm',
  'ssssssssssssssssssmm',
  'ssssssssssssssssssmm',
  'ssssssssssssssssssmm',
], [1, 15], [hoist(8, 9, 3, 2, 4.2, 0), decor(9, 2, 'pulley'), { kind: 'decor', x: 10, y: 18, name: 'campanile', big: true }]);

// 8 · On the cathedral's roof. A breather: the second lamp, and the dome fills the sky.
room('nave', 140, 29, [
  '....................',
  '....................',
  '....................',
  '....................',
  '.......*....K.......',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
], [2, 4], [decor(6, 5, 'bench'), sign(6, 4, 'The trap was the view. I walked right into it.'), decor(16, 5, 'balustrade')]);

// 9 · The drum. A wide pallet hauls marble up the octagon; the gallery is out of a jump's reach from its
// peak. Plant the Y on the pallet, ride it up, launch at the top; or wind a whirl at the peak and follow the sparks
// to the gallery's cornice (it juts two tiles out over the shaft). A cracked panel on the left hides a stone.
room('drum', 160, 17, [
  '....................',
  '....................',
  '............*.......',
  '............ccmmmmmm',
  'ff.........*..mmmmmm',
  'ff........*...mmmmmm',
  'fo............mmmmmm',
  'ccc.*.........mmmmmm',
  '..............mmmmmm',
  '..............mmmmmm',
  '..............mmmmmm',
  '..............mmmmmm',
  '..............mmmmmm',
  '..............mmmmmm',
  '..............mmmmmm',
  '..............mmmmmm',
  '...y..........mmmmmm',
  'mmmmmm........mmmmmm',
  'mmmmmm........mmmmmm',
  'mmmmmm........mmmmmm',
  'mmmmmmrrrrrrrrmmmmmm',
  'mmmmmmrrrrrrrrmmmmmm',
  'mmmmmmrrrrrrrrmmmmmm',
  'mmmmmmrrrrrrrrmmmmmm',
], [3, 16], [hoist(7, 17, 7, 4, 4.6, 0), decor(9, 2, 'pulley'), decor(10, 2, 'pulley')]);

// 10 · The dome (set piece). A hoist over the drop, Brunelleschi's unfinished gallery, a second hoist up
// the steep shell, a jump off its peak, then the coppi slopes up toward the lantern with gulls on the wind.
room('dome', 180, 0, [
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '................P.......',
  '........................',
  '........................',
  '.............*/ddddddddd',
  '............*/dddddddddd',
  '............dddddddddddd',
  '............dddddddddddd',
  '............dddddddddddd',
  '............dddddddddddd',
  '............dddddddddddd',
  '............dddddddddddd',
  '............dddddddddddd',
  '........mmmmdddddddddddd',
  '........mmmmdddddddddddd',
  '........mmmmdddddddddddd',
  'mmmm....mmmmdddddddddddd',
  'mmmm....mmmmdddddddddddd',
  'mmmm....mmmmdddddddddddd',
  'mmmm....mmmmdddddddddddd',
], [1, 19], [hoist(5, 21, 16, 2, 3.4, 0), hoist(10, 17, 11, 2, 3.6, 0.5), decor(6, 6, 'pulley'), decor(11, 2, 'pulley')]);

// 11 · The lantern. A cool-down: two steps of marble and the gilded ball.
room('lantern', 204, 0, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '...........G........',
  '.........mmmmm......',
  '.......mmmmmmmmm....',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
], [1, 7], [decor(11, 6, 'lanternBody')]);

export const map = grid.map((row) => row.join(''));
/** Big paintings drawn by a world layer (the engine culls decor whose anchor is far off screen). */
export const bigArt = entities.filter((e) => e.kind === 'decor' && e.big).map((e) => { e.kind = 'big' as Entity['kind']; return { x: e.x * 16, y: e.y * 16, name: String(e.name) }; });

// B-side: the Vasari Corridor, the Medici's private passage over the shops, drawn like an old photograph.
// Three rooms: the boards have gone in places and the river shows through; hoists through the floor.
const vasari = [
  'vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv',
  'vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv',
  '............................................................',
  '.........................................................o.v',
  '...........................................................v',
  '...........*.....................*.........................v',
  '...........................................................v',
  '.........*...*..................*..*.......................v',
  '..@...........................................c.c.c........v',
  'vvvvvvv....vvv.......vvvvv........vvvv..vvv..............vvv',
  'vvvvvvv~~~~vvv~~~~~~~vvvvv~~~~~~~~vvvv~~vvv~~~~~~~~~~~~~~vvv',
  'vvvvvvvwwwwvvvwwwwwwwvvvvvwwwwwwwwvvvvwwvvvwwwwwwwwwwwwwwvvv',
];
export const rooms: Record<string, Room> = {
  vasari: {
    map: vasari,
    legend: { v: { solid: 'full', tile: 'corridor' }, c: { solid: 'oneway', tile: 'corbel' } },
    entities: [
      { kind: 'room', x: 0, y: 0, w: 20, h: 12, sx: 2, sy: 8 },
      { kind: 'room', x: 20, y: 0, w: 20, h: 12, sx: 23, sy: 8 },
      { kind: 'room', x: 40, y: 0, w: 20, h: 12, sx: 41, sy: 8 },
      { kind: 'door', x: 2, y: 8, to: 'back' },
      hoist(15, 10, 5, 2, 3.2, 0.2),
      hoist(28, 10, 4, 2, 2.8, 0),
      hoist(31, 4, 10, 2, 2.8, 0),
      hoist(55, 9, 4, 2, 3, 0.3),
      { kind: 'door', x: 57, y: 8, to: 'back' },
    ],
  },
};
