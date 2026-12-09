// Milan: from the Piazza del Duomo through the Galleria Vittorio Emanuele II, across a Naviglio on the
// No. 1 tram, over Sforza Castle's Filarete tower, then up onto the Duomo's roof: the marble terraces,
// the flying buttresses (slopes to run up and down) and the forest of pinnacles (to whirl between), up
// the spire ledges to the Madonnina, gilded, at the top. "If you can go on the roof of the cathedral, do so."
import type { Entity, Room, TileRule } from '../../api';
import { fabSky } from './bside';

export const legend: Record<string, TileRule> = {
  s: { solid: 'full', tile: 'paving' },      // the piazza's granite and the Galleria's mosaic floor
  m: { solid: 'full', tile: 'marble' },      // Candoglia marble, the cathedral's body
  r: { solid: 'full', tile: 'roof' },        // the roof terraces' marble slabs
  p: { solid: 'full', tile: 'pinnacle' },    // a pinnacle (guglia), crowned by a saint
  n: { solid: 'oneway', tile: 'gallery' },   // the spire's tracery galleries
  b: { solid: 'full', tile: 'brick' },       // Sforza Castle's red brick
  c: { solid: 'full', tile: 'crenel' },      // its swallowtail battlements
  '/': { solid: 'slopeR', tile: 'buttR' },   // flying buttresses
  '\\': { solid: 'slopeL', tile: 'buttL' },
  f: { solid: 'none', tile: 'fake' },        // a postern that isn't there (fake.ts paints the brick over him)
};

export const W = 180, H = 24;
const grid: string[][] = Array.from({ length: H }, () => Array<string>(W).fill(' '));
export const entities: Entity[] = [];

function room(name: string, x0: number, y0: number, rows: string[], spawn: [number, number], ents: Entity[] = []) {
  const w = rows[0].length, h = rows.length;
  rows.forEach((row, j) => { if (row.length !== w) throw new Error(`milan ${name}: row ${j} is ${row.length} wide, not ${w}`); for (let i = 0; i < w; i++) { const ch = row[i]; if (ch !== '.') grid[y0 + j][x0 + i] = ch; } });
  entities.push({ kind: 'room', x: x0, y: y0, w, h, sx: x0 + spawn[0], sy: y0 + spawn[1] });
  for (const e of ents) entities.push({ ...e, x: e.x + x0, y: e.y + y0 });
}
const decor = (x: number, y: number, name: string): Entity => ({ kind: 'decor', x, y, name });
const sign = (x: number, y: number, text: string): Entity => ({ kind: 'sign', x, y, text });

// 1 · Piazza del Duomo, morning. Calm: pigeons, the equestrian statue. A stone on a ledge left of the start.
room('piazza', 0, 12, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  'o...................',
  'mm..........*.*.....',
  '....................',
  '.....@..............',
  'ssssssssssssssssssss',
  'ssssssssssssssssssss',
  'ssssssssssssssssssss',
], [5, 8], [decor(10, 9, 'statue'), decor(16, 9, 'pigeons'), decor(3, 9, 'pigeons')]);

// 2 · The Galleria Vittorio Emanuele II: under the glass vault, balconies, a tourist spinning on the bull.
// Past a small secret: out of sight above the vault, the walkway over the glass roofs (a full whirl
// straight up off the balcony; one spark at the top of the screen and the stone's hum give it away).
room('galleria', 20, 0, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '..........o.........',
  '........nnnnn.......',
  '..........*.........',
  '....................',
  '..............nn....',
  '.........*.*........',
  '........nnnnn.......',
  '....................',
  '....................',
  '............T.......',
  'ssssssssssssssssssss',
  'ssssssssssssssssssss',
  'ssssssssssssssssssss',
], [1, 20], [decor(0, 12, 'vault'), decor(10, 21, 'bull'), sign(4, 20, 'Spin on the bull three times for luck. Everyone does.'), decor(10.5, 12, 'highline')]);

// 3 · Via, a Naviglio and the No. 1 tram, the old orange Ventotto, as a ferry. Or whirl over it.
room('tram', 40, 12, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '........*..*........',
  '....................',
  '....................',
  'ssssss........ssssss',
  'ssssss~~~~~~~~ssssss',
  'sssssswwwwwwwwssssss',
], [1, 8], [{ kind: 'mover', x: 6, y: 9, w: 3, path: [5, 0], period: 4, tile: 'tram' }, decor(0, 0, 'wires')]);

// 4 · Sforza Castle: up the battlements and over the Filarete tower, the moat below. The first tower's
// postern is bricked up, or looks it: a hairline crack, and a stone inside (behind a fake wall).
room('castle', 60, 12, [
  '....................',
  '....................',
  '.........**.........',
  '........bbbb........',
  '........bbbb........',
  '........bbbb........',
  '....ccc.bbbb.cc.....',
  '....ffb.bbbb.bb.....',
  '....fob.bbbb.bb.....',
  'ssssbbb~bbbb~bbsssss',
  'ssssbbbwbbbbwbbsssss',
  'ssssssssssssssssssss',
], [1, 8], [decor(10, 3, 'filarete')]);

// 5 · The cathedral's flank: up the first buttresses onto the roof terrace. A lamp. (Slopes can't kill.)
room('flank', 80, 12, [
  '....................',
  '....................',
  '....................',
  '.................*..',
  '...............K....',
  '............/rrrrrrr',
  '.........../rrrrrrrr',
  '........../rrrrrrrrr',
  '........./rrrrrrrrrr',
  'ssssssssssssssssssss',
  'ssssssssssssssssssss',
  'ssssssssssssssssssss',
], [1, 8], [decor(4, 9, 'sacristyDoor')]);

// 6 · Across the nave roof: whirl to the pinnacles, then slide down a flying buttress.
room('buttress', 100, 12, [
  '....................',
  '....................',
  '......*..*..........',
  '....*......*........',
  '....................',
  'rrrr.......pp\\......',
  'rrrr.......ppm\\.....',
  'rrrr.......ppmm\\....',
  'rrrr.......ppmmm\\...',
  'rrrr.......ppmmmmrrr',
  'rrrr.......ppmmmmrrr',
  'rrrr.......ppmmmmrrr',
], [1, 4], [decor(5, 12, 'naveRoof')]);

// 7 · The roof terrace. A breather: a lamp, the review, a saint on his pinnacle, and a little Gothic door
// in the stair turret: the Fabbrica's way onto the roof as it was in 1886, under scaffolding (the B-side).
room('terrace', 120, 12, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....pp..............',
  '....pp..............',
  '....pp..............',
  '....pp..............',
  '.........K......*...',
  'rrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrr',
], [1, 8], [sign(12, 8, 'If you can go on the roof of the cathedral, do so.'), decor(16, 9, 'bench'), { kind: 'door', x: 18, y: 8, to: 'fabbrica' }]);

// 8 · The tiburio and the main spire (set piece, tall): up the tracery galleries between the pinnacles.
// The visible dare: a stone on a gallery stub out over the drop on the left.
room('spire', 140, 0, [
  '....................',
  '....................',
  '....................',
  '....................',
  '.....P..........*...',
  '....................',
  '............rrrrrrrr',
  '....................',
  '..........*.........',
  '.......nnnn.........',
  '....................',
  '..o.................',
  '.nn..........nnnn...',
  '....................',
  '....................',
  '........nnnn........',
  '....................',
  '....................',
  '.............nnnn...',
  '....................',
  '....................',
  'rrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrr',
], [1, 20], [decor(3, 21, 'spireL'), decor(18, 21, 'spireR'), decor(10, 21, 'tiburio')]);

// 9 · The Madonnina: a few easy buttress steps to the top of the guglia maggiore.
room('madonnina', 160, 0, [
  '....................',
  '....................',
  '..............G.....',
  '............/rrr....',
  '...p......./rrrr....',
  '...p....../rrrrr....',
  'rrrrrrrrrrrrrrrrrrrr',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
], [1, 5], [decor(17, 6, 'spireR')]);

export const map = grid.map((row) => row.join(''));

// ── B-side: the roof in 1886, the Fabbrica still finishing it, drawn like an old photograph (sepia, grain,
//    a scratch). The same ideas, harder: a buttress up and a long whirl over the masons' iron spikes,
//    scaffold planks that give way under you, then pinnacles still without their saints, the stone on
//    the tallest. Doors home at both ends.
const fab = [
  'R.....................................................*....R',
  'R...............................................*...*...o..R',
  'R............*.*.............................*..........PP.R',
  'R................*................................PP....PP.R',
  'R..........*.............*...*...*..*.........PP..PP....PP.R',
  'R.................RRRRRR......................PP..PP....PP.R',
  'R......../RR......RRRRRR.............RRRRRRR..PP..PP....PP.R',
  'R......./RRR......RRRRRR.............RRRRRRR..PP..PP....PP.R',
  'R.@..../RRRR......RRRRRR.............RRRRRRR..PP..PP....PP.R',
  'RRRRRRRRRRRR......RRRRRR.............RRRRRRRxxPPxxPPxxRRRRRR',
  'RRRRRRRRRRRRxxxxxxRRRRRRxxxxxxxxxxxxxRRRRRRRRRRRRRRRRRRRRRRR',
  'RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR',
];
const fabEnts: Entity[] = [
  { kind: 'room', x: 0, y: 0, w: 20, h: 12, sx: 2, sy: 8 }, { kind: 'room', x: 20, y: 0, w: 20, h: 12, sx: 20, sy: 4 }, { kind: 'room', x: 40, y: 0, w: 20, h: 12, sx: 41, sy: 5 },
  { kind: 'door', x: 2, y: 8, to: 'back' }, { kind: 'door', x: 54, y: 8, to: 'back' },
  { kind: 'faller', x: 25, y: 6, w: 2, tile: 'plank' }, { kind: 'faller', x: 29, y: 6, w: 2, tile: 'plank' }, { kind: 'faller', x: 33, y: 6, w: 2, tile: 'plank' },
  decor(20, 5, 'scaffold'), decor(38, 6, 'scaffold'), decor(47, 4, 'crane'),
  sign(4, 8, '1886. They said it would never be finished. It still isn\'t.'),
];
export const rooms: Record<string, Room> = {
  fabbrica: {
    map: fab,
    legend: { R: { solid: 'full', tile: 'roofOld' }, P: { solid: 'full', tile: 'pinnOld' }, '/': { solid: 'slopeR', tile: 'buttROld' }, x: { solid: 'hazard', tile: 'ironSpikes' } },
    entities: fabEnts, sky: fabSky,
  },
};
