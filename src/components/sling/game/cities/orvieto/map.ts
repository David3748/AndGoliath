// Orvieto: a perfect little hill town on a cliff of golden tufa. From the station at the foot (Orvieto
// Scalo) up the funicular, Piazza Cahen and the Rocca, down St Patrick's Well and up its second stair,
// along the Corso under the Torre del Moro, over the roofs to Via della Cava, then the Duomo's striped
// flank and its golden façade. The one idea is the well's double helix: two stairs of diagonal ramps
// that cross without meeting, with windows onto the shaft.
import type { Entity, Room, TileRule } from '../../api';
import * as B from './rows';
import { caveSky } from './bside';

export const legend: Record<string, TileRule> = {
  t: { solid: 'full', tile: 'tufa' },        // the cliff's golden tufa, cut into blocks in town
  c: { solid: 'full', tile: 'cliff' },       // the raw cliff face, pocked with Etruscan niches
  v: { solid: 'full', tile: 'vineyard' },    // terraced vineyard at the foot
  s: { solid: 'full', tile: 'paving' },      // basalt-paved streets and tufa house walls
  b: { solid: 'full', tile: 'basalt' },      // the Duomo's dark stripes
  e: { solid: 'full', tile: 'trav' },        // and its pale travertine
  r: { solid: 'full', tile: 'roof' },        // terracotta coppi
  '/': { solid: 'slopeR', tile: 'rampR' },   // the well's brick ramps
  '\\': { solid: 'slopeL', tile: 'rampL' },
  n: { solid: 'oneway', tile: 'ledge' },     // travertine cornices and string courses
  p: { solid: 'oneway', tile: 'balcony' },   // iron balconies with geraniums
  x: { solid: 'oneway', tile: 'landing' },   // the well's brick landings and the bottom bridge
  f: { solid: 'none', tile: 'fake' },
  k: { solid: 'break', tile: 'rotten' },     // a loggia's rotten chestnut floor, knocked out from below
};

export const W = 200, H = 48;
const grid: string[][] = Array.from({ length: H }, () => Array<string>(W).fill(' '));
export const entities: Entity[] = [];

function room(name: string, x0: number, y0: number, rows: string[], spawn: [number, number], ents: Entity[] = []) {
  const w = rows[0].length, h = rows.length;
  rows.forEach((row, j) => { if (row.length !== w) throw new Error(`orvieto ${name}: row ${j} is ${row.length} wide, not ${w}`); for (let i = 0; i < w; i++) { const ch = row[i]; if (ch !== '.') grid[y0 + j][x0 + i] = ch; } });
  entities.push({ kind: 'room', x: x0, y: y0, w, h, sx: x0 + spawn[0], sy: y0 + spawn[1] });
  for (const e of ents) entities.push({ ...e, x: e.x + x0, y: e.y + y0 });
}
const decor = (x: number, y: number, name: string): Entity => ({ kind: 'decor', x, y, name });
const sign = (x: number, y: number, text: string): Entity => ({ kind: 'sign', x, y, text });

// 1 · Orvieto Scalo. Calm: vineyards at the foot of the cliff, the town golden on top. A stone up two old
// terrace walls to the left of the start (against habit).
room('scalo', 0, 36, B.scalo, [6, 8], [decor(14, 9, 'cypress'), decor(3, 9, 'cypress'), decor(18, 9, 'cypress')]);
// 2 · The funicular up the tufa. Nothing below but vineyard terraces: ride the car to the top station.
room('funicular', 20, 24, B.funicular, [1, 20], [{ kind: 'mover', x: 1, y: 21, w: 3, path: [12, -12], period: 7, tile: 'car' }, decor(1, 21, 'track'), decor(16, 9, 'station')]);
// 3 · Piazza Cahen. A breather by the Rocca's gate: the first lamp, a bench, and a low door into the
// Pozzo della Cava, the Etruscan caves under the town (B-side).
room('cahen', 40, 24, B.cahen, [1, 8], [decor(5, 9, 'bench'), sign(5, 8, 'Perfect. Small enough to walk end to end.'), { kind: 'door', x: 13, y: 8, to: 'cava' }, decor(1, 9, 'rocca')]);
// 4 · St Patrick's Well, the first stair (teach). A ramp down, a landing, a ramp back under it; a slip
// lands on the dry floor of the well-house. Nothing here hurts.
room('well1', 60, 24, B.well1, [1, 8], [{ kind: 'decor', x: 0, y: 0, name: 'wellA', big: true }]);
// 5 · The well's second stair (test, twist). A bridge over the water at the bottom, a ramp up, a window
// in the stair to jump, then a whirl over the shaft to the top. Or the Y from the bridge, straight up.
room('well2', 80, 24, B.well2, [1, 20], [{ kind: 'decor', x: 0, y: 0, name: 'wellB', big: true }]);
// 6 · Corso Cavour, under the Torre del Moro. Balconies of geraniums; a stone on the clock's ledge.
room('corso', 100, 24, B.corso, [1, 8], [decor(10, 9, 'moro'), decor(5, 9, 'shopfront'), decor(16, 9, 'shopfront')]);
// 7 · Over the roofs. Alleys between them drop to the street far below; a jackdaw from the cliff.
room('roofs', 120, 24, B.roofs, [1, 5], [decor(11, 5, 'chimney')]);
// 8 · Via della Cava. A breather at the cliff's edge: the second lamp and the valley at once.
// Above the bench, an old loggia hangs off a tower house; its chestnut floor has rotted through (a dark
// split, a hum): knock it out from the balcony below and the stone inside is yours (past a small secret).
room('cava', 140, 24, B.cava, [1, 8], [decor(9, 9, 'casa'), decor(4, 9, 'bench'), sign(4, 8, 'You can see the whole valley from the end of the street.'), decor(15, 9, 'geraniums')]);
// 9 · The Duomo's striped flank (set piece). Basalt and travertine courses; cornices up its side,
// jackdaws wheeling off the façade; a Y for anyone who would rather fly.
room('flank', 160, 12, B.flank, [2, 20], []);
// 10 · The façade. Two steps of cornice to the gable's top; the golden mosaics catch the sun.
// A pier on the right is hollow: a stone behind it (past a small secret).
room('facade', 180, 12, B.facade, [1, 8], [decor(10, 9, 'facadeArt')]);

export const map = grid.map((row) => row.join(''));
/** Big paintings drawn by a world layer (the engine culls decor whose anchor is far off screen). */
export const bigArt = entities.filter((e) => e.kind === 'decor' && e.big).map((e) => { e.kind = 'big' as Entity['kind']; return { x: e.x * 16, y: e.y * 16, name: String(e.name) }; });

// B-side: the Pozzo della Cava, wells and cisterns the Etruscans cut into the tufa, drawn like an old photograph.
export const rooms: Record<string, Room> = {
  cava: {
    map: B.cavaRows, sky: caveSky,
    legend: {
      t: { solid: 'full', tile: 'sepTufa' }, x: { solid: 'oneway', tile: 'sepLanding' },
      '/': { solid: 'slopeR', tile: 'sepRampR' }, '\\': { solid: 'slopeL', tile: 'sepRampL' },
      '~': { solid: 'water', tile: 'sepWater_top', animated: true }, w: { solid: 'water', tile: 'sepWater', animated: true },
    },
    entities: [
      { kind: 'room', x: 0, y: 0, w: 20, h: 12, sx: 2, sy: 8 },
      { kind: 'room', x: 20, y: 0, w: 20, h: 12, sx: 21, sy: 8 },
      { kind: 'room', x: 40, y: 0, w: 20, h: 12, sx: 41, sy: 8 },
      { kind: 'door', x: 2, y: 8, to: 'back' },
      { kind: 'door', x: 58, y: 3, to: 'back' },
    ],
  },
};
