// Copenhagen: a breather between harder cities. Nyhavn's coloured quay and its moored boats, the bike lanes
// (conveyors: ride with the traffic, lean against it), Queen Louise's Bridge over the Lakes, up the Round
// Tower's ramp to its observatory, over the copper roofs of Strøget, through Tivoli on the old wooden coaster's
// cars and rails, down past the Tivoli lake to Langelinie and the Little Mermaid on her rock.
import type { Ctx, Entity, Room, TileRule } from '../../api';
import { R, P, dither, hash } from '../../pix';

export const legend: Record<string, TileRule> = {
  q: { solid: 'full', tile: 'quay' },        // granite quay and cobbles
  h: { solid: 'full', tile: 'house' },       // Nyhavn's painted facades
  c: { solid: 'oneway', tile: 'sill' },      // gables, sills and awnings
  k: { solid: 'oneway', tile: 'deck' },      // a moored boat's deck
  n: { solid: 'full', tile: 'hull' },        // its hull
  p: { solid: 'full', tile: 'street' },      // pavement
  b: { solid: 'full', tile: 'brick' },       // the Round Tower's red brick
  m: { solid: 'oneway', tile: 'ramp' },      // the tower's ramp, in steps
  g: { solid: 'full', tile: 'copper' },      // verdigris copper roofs
  t: { solid: 'oneway', tile: 'rail' },      // Tivoli's wooden coaster rails
  s: { solid: 'full', tile: 'rock' },        // Langelinie's boulders
  f: { solid: 'none', tile: 'fakebrick' },   // the Round Tower's cracked brick: walk through it
  d: { solid: 'none', tile: 'culvert' },     // an old harbour drain bricked over, only half
};

export const W = 180, H = 24;
const grid: string[][] = Array.from({ length: H }, () => Array<string>(W).fill(' '));
export const entities: Entity[] = [];

function room(name: string, x0: number, y0: number, rows: string[], spawn: [number, number], ents: Entity[] = []) {
  const w = rows[0].length, h = rows.length;
  rows.forEach((row, j) => { if (row.length !== w) throw new Error(`copenhagen ${name}: row ${j} is ${row.length} wide, not ${w}`); for (let i = 0; i < w; i++) { const ch = row[i]; if (ch !== '.') grid[y0 + j][x0 + i] = ch; } });
  entities.push({ kind: 'room', x: x0, y: y0, w, h, sx: x0 + spawn[0], sy: y0 + spawn[1] });
  for (const e of ents) entities.push({ ...e, x: e.x + x0, y: e.y + y0 });
}
const decor = (x: number, y: number, name: string): Entity => ({ kind: 'decor', x, y, name });
const sign = (x: number, y: number, text: string): Entity => ({ kind: 'sign', x, y, text });
const lane = (x: number, y: number, w: number, speed: number): Entity => ({ kind: 'conveyor', x, y, w, speed, tile: speed > 0 ? 'lane_e' : 'lane_w' });

// 1 · Nyhavn, the sunny side. Calm: the painted houses, a mast, and the gables. Stone (against habit):
// on a sill to the LEFT of where he starts, a little too high for a jump (a small whirl).
room('nyhavn', 0, 12, [
  '....................',
  '....................',
  '....................',
  '....................',
  'o............ccc....',
  'cc..................',
  '.........cc.........',
  '....................',
  '..@....*.*.*........',
  'qqqqqqqqqqqqqqqqqqqq',
  'qqqqqqqqqqqqqqqqqqqq',
  'qqqqqqqqqqqqqqqqqqqq',
], [2, 8], [decor(5, 9, 'lamp'), decor(11, 9, 'bench'), decor(17, 9, 'bollard')]);

// 2 · The canal. Hop the moored boats across Nyhavn's water.
room('canal', 20, 12, [
  '....................',
  '....................',
  '....................',
  '....................',
  '..........*.........',
  '....................',
  '.....*...*.....*....',
  '....................',
  '.....kkkk..kkkk.....',
  'qqqq.nnnn~~nnnn~~~qq',
  'qqqqwwwwwwwwwwwwwwqq',
  'qqqqwwwwwwwwwwwwwwqq',
], [1, 8], [decor(7, 8, 'mast'), decor(13, 8, 'mast')]);

// 3 · The bike lane (teach). Step on and the traffic carries you; solid street under it, nothing can hurt.
// Past the lamp, the old Klampenborg line's door: the B-side, Bakken.
room('lane', 40, 12, [
  '....................',
  '....................',
  '....................',
  '....................',
  '......*..*..*.......',
  '....................',
  '....................',
  '....................',
  '................K...',
  'pppp............pppp',
  'pppppppppppppppppppp',
  'pppppppppppppppppppp',
], [1, 8], [lane(4, 9, 12, 3), sign(2, 8, 'An almost perfectly designed city.'), decor(9, 9, 'bikes'), { kind: 'door', x: 18, y: 8, to: 'bakken' }, decor(18, 6, 'bakkenSign')]);

// 4 · Queen Louise's Bridge over the Lakes. The low lane runs against you; the high one runs with you,
// and a stone hangs over it.
room('bridge', 60, 12, [
  '....................',
  '....................',
  '....................',
  '..........o.........',
  '....................',
  '........*.*.*.......',
  '....................',
  '....................',
  '....................',
  'qqq..............qqq',
  'qqq~~~~~~~~~~~~~~qqq',
  'qqqwwwwwwwwwwwwwwqqq',
], [1, 8], [lane(3, 9, 14, -1), lane(6, 6, 9, 3)]);

// 5 · The Round Tower (tall). Christian IV's ramp, in steps up the inside, to Tycho's observatory deck.
// Stone (behind a fake wall): sparks run off the end of the middle ramp into cracked brick; it's hollow.
room('tower', 80, 0, [
  'bb..................',
  'bb..................',
  'bb..................',
  'bb..................',
  'bb..................',
  'bb..............*...',
  'bb..................',
  'bb..................',
  'bb............K.....',
  'bbmmm......bbbbbbbbb',
  'bb.........bbbbbbbbb',
  'bb........*......bbb',
  'bbmmmmmmm........bbb',
  'bb...............f.b',
  'bb.....*......**.fob',
  'bb........mmmmmmmbbb',
  'bb...............bbb',
  'bb...........*...bbb',
  '..bmmmmmm........bbb',
  '.................bbb',
  '.................bbb',
  'bbbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbbbbbbbbbb',
], [2, 20], [sign(14, 8, "The best cafes I've ever been to."), decor(15, 9, 'observatory')]);

// 6 · Over Strøget's copper roofs: a cyclist on the ridge, a short gap, the spires all round. A brick
// chimney stack keeps him on his stretch of ridge (he turns at it), so the start is a safe place to wind up.
room('roofs', 100, 0, [
  '....................',
  '....................',
  '....................',
  '....................',
  '.............*.*....',
  '....................',
  '.....*..............',
  '.....b.....*....*...',
  '.....b..C...........',
  'gggggggggggg..gggggg',
  'gggggggggggg..gggggg',
  'gggggggggggg..gggggg',
], [1, 8], [decor(5, 7, 'chimney'), sign(16, 8, 'Ruinously expensive.')]);

// 7 · Tivoli: the Rutschebanen. Ride a coaster car over the gardens, or hop its rails; a stone up high.
room('tivoli', 120, 0, [
  '....................',
  '..........o.........',
  '....................',
  '....................',
  '.........ttt........',
  '....................',
  '.....ttt.....ttt....',
  '.......*.....*......',
  '....................',
  'ggg..............ggg',
  'ggg..............ggg',
  'ggg..............ggg',
], [1, 8], [{ kind: 'mover', x: 3, y: 9, w: 3, path: [11, 0], period: 5, tile: 'car' }, decor(1, 9, 'gate')]);

// 8 · Tivoli's lake (tall): down the coaster's trestles to the harbour path. Stone (just past a small
// secret): a little ledge by the old harbour wall, and the wall's half-bricked drain is open behind it.
room('lake', 140, 0, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '..........M.........',
  '....................',
  '....................',
  'gggg................',
  'gggg................',
  'bb..................',
  'bb....tttt..........',
  'bb.......*..........',
  'bbb.................',
  'b.d.......tttt......',
  'bod.................',
  'bbbtt...............',
  'bb.....ttt....ttt...',
  'bb..................',
  'bb..................',
  'bb.............ppppp',
  '~~~~~~~~~~~~~~~ppppp',
  'wwwwwwwwwwwwwwwppppp',
], [1, 8], []);

// 9 · Langelinie and the Little Mermaid on her rock.
room('mermaid', 160, 12, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '...........*........',
  '..............G.....',
  '.............sssssss',
  '.......*.....sssssss',
  'qqqqqqqqqq...sssssss',
  'qqqqqqqqqq~~~sssssss',
  'qqqqqqqqqqwwwsssssss',
], [1, 8], [sign(4, 8, 'Makes you appreciate the Sun.'), decor(7, 9, 'lamp')]);

export const map = grid.map((row) => row.join(''));

// B-side · Dyrehavsbakken, 1932 (3 rooms, 60x12), drawn like an old photograph: the world's oldest
// amusement park in the deer park north of the city, and its wooden Rutschebanen. The lanes and the coaster
// remixed harder: short lanes against you over the drop, a quicker car, a gull, and up the lift hill's
// rails to stone E on the top of the hill.
const bakken = [
  '............................................................',
  '........................................................o...',
  '.......................................................TTT..',
  '............................................................',
  '..............................M.............................',
  '..........*.................TTT....*.............*.TTT......',
  '..................................TTT.......................',
  '......*..........*.........*...*............*.TTT......*....',
  '............................................................',
  'WWWWW..........WWWWWWWWW...............WWWWW............WWWW',
  'WWWWW..........WWWWWWWWW...............WWWWW............WWWW',
  'WWWWW..........WWWWWWWWW...............WWWWW............WWWW',
];
export const rooms: Record<string, Room> = {
  bakken: {
    map: bakken,
    legend: { W: { solid: 'full', tile: 'oldwood' }, T: { solid: 'oneway', tile: 'oldrail' } },
    sky: bakkenSky,
    entities: [
      { kind: 'room', x: 0, y: 0, w: 20, h: 12, sx: 2, sy: 8 },
      { kind: 'room', x: 20, y: 0, w: 20, h: 12, sx: 21, sy: 8 },
      { kind: 'room', x: 40, y: 0, w: 20, h: 12, sx: 41, sy: 8 },
      { kind: 'door', x: 1, y: 8, to: 'back' },
      { kind: 'conveyor', x: 5, y: 9, w: 4, speed: -3, tile: 'oldlane' },
      { kind: 'conveyor', x: 11, y: 9, w: 4, speed: -3, tile: 'oldlane' },
      { kind: 'mover', x: 25, y: 9, w: 3, path: [11, 0], period: 3.4, tile: 'oldcar' },
      { kind: 'sign', x: 17, y: 8, text: 'Grandfather rode this one. Same rails.' },
      { kind: 'door', x: 58, y: 8, to: 'back' },
    ],
  },
};
/** The B-side's sky: an old photograph, sepia, the coaster's lattice far off, the edges burnt dark. */
function bakkenSky(g: Ctx, t: number) {
  R(g, 0, 0, 320, 180, 32); R(g, 0, 0, 320, 60, 33); dither(g, 0, 54, 320, 12, 33, 32, 0.5);
  dither(g, 0, 120, 320, 60, 32, 31, 0.35);
  // the old wooden coaster's lattice and the beech woods, far and flat
  for (let k = 0; k < 6; k++) { const x0 = k * 60 - 10; R(g, x0, 118 - (k % 3) * 14, 50, 2, 31); for (let a = 0; a < 50; a += 6) R(g, x0 + a, 118 - (k % 3) * 14, 1, 62, 31); }
  for (let x = 0; x < 320; x += 8) R(g, x, 150 + Math.round(Math.sin(x * 0.11) * 4), 9, 30, 30);
  // grain and a burnt vignette
  for (let k = 0; k < 40; k++) { const gx = Math.floor(hash(k, Math.floor(t * 12)) * 320), gy = Math.floor(hash(k + 77, Math.floor(t * 12)) * 180); P(g, gx, gy, k & 1 ? 33 : 30); }
  dither(g, 0, 0, 320, 8, 30, 31, 0.5); dither(g, 0, 172, 320, 8, 30, 31, 0.5);
  dither(g, 0, 0, 10, 180, 30, 31, 0.5); dither(g, 310, 0, 10, 180, 30, 31, 0.5);
}
