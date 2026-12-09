// Rome: a series of monuments that used to mean something. From the Via dei Fori Imperiali through the
// Forum (the Temple of Saturn's eight columns, the Arch of Titus) to the Colosseum's three orders and its
// broken arena floor over the hypogeum, then the Pantheon's portico, up the coffers of its dome and out
// through the oculus, across the roof to the Spanish Steps and Trinità dei Monti. The one idea: ruins that
// fall. Column drums, cornices and floorboards crumble a moment after you land on them (and come back
// when you try again), so you keep moving.
import type { Entity, Room, TileRule } from '../../api';
import * as B from './rows';
import { vatSky } from './bside';

export const legend: Record<string, TileRule> = {
  s: { solid: 'full', tile: 'ruin' },        // Roman brick faced with travertine, the ground of the Forum
  n: { solid: 'oneway', tile: 'cornice' },   // travertine cornices
  k: { solid: 'full', tile: 'coffer' },      // the Pantheon's coffered concrete
  q: { solid: 'full', tile: 'porphyry' },    // its floor of porphyry and giallo antico discs
  // under the falling coffers and the Ionic cornice the floor is one-way, so a faller that carries him down
  // (landing on one late, already fast) takes him through and out rather than into the stone
  Q: { solid: 'oneway', tile: 'porphyryO' },
  S: { solid: 'oneway', tile: 'ruinO' },
  l: { solid: 'full', tile: 'lead', animated: true },        // the dome's lead roof, and the rooftops beyond
  r: { solid: 'full', tile: 'step' },        // travertine steps
  '/': { solid: 'slopeR', tile: 'stepR' },
  h: { solid: 'full', tile: 'gallery' },     // the Vatican's galleries (B-side, sepia)
  f: { solid: 'none', tile: 'fake' },        // a walled-up arch that isn't (the fore layer paints it)
  b: { solid: 'break', tile: 'cracked' },    // a coffer with a crack in it: knock it out from below
};

export const W = 180, H = 56;
const grid: string[][] = Array.from({ length: H }, () => Array<string>(W).fill(' '));
export const entities: Entity[] = [];

function room(name: string, x0: number, y0: number, rows: string[], spawn: [number, number], ents: Entity[] = []) {
  const w = rows[0].length, h = rows.length;
  rows.forEach((row, j) => { if (row.length !== w) throw new Error(`rome ${name}: row ${j} is ${row.length} wide, not ${w}`); for (let i = 0; i < w; i++) { const ch = row[i]; if (ch !== '.') grid[y0 + j][x0 + i] = ch; } });
  entities.push({ kind: 'room', x: x0, y: y0, w, h, sx: x0 + spawn[0], sy: y0 + spawn[1] });
  for (const e of ents) entities.push({ ...e, x: e.x + x0, y: e.y + y0 });
}
const decor = (x: number, y: number, name: string): Entity => ({ kind: 'decor', x, y, name });
const big = (x: number, y: number, name: string): Entity => ({ kind: 'decor', x, y, name, big: true });
const sign = (x: number, y: number, text: string): Entity => ({ kind: 'sign', x, y, text });
const falls = (x: number, y: number, w: number, tile: string): Entity => ({ kind: 'faller', x, y, w, tile });

// 1 · Via dei Fori Imperiali at dusk. Calm. A souvenir stand; a stone on a broken pedestal to the left.
room('fori', 0, 44, B.fori, [5, 8], [decor(11, 9, 'stand'), decor(16, 9, 'umbrellaPine'), decor(1, 6, 'pedestal')]);
// 2 · The Forum. Teach: a row of column drums laid over an excavation trench. They give way a moment
// after you step on them; the trench is shallow and dry, so walking on is the lesson.
room('forum', 20, 44, B.forum, [2, 8], [falls(6, 9, 2, 'drum'), falls(8, 9, 2, 'drum'), falls(10, 9, 2, 'drum'), falls(12, 9, 2, 'drum'), decor(3, 9, 'brokenColumn'), decor(17, 9, 'brokenColumn')]);
// 3 · The Temple of Saturn. Test: drums over a deep dig, each a jump apart. Keep moving.
room('saturn', 40, 44, B.saturn, [0, 8], [falls(5, 8, 2, 'drum'), falls(9, 7, 2, 'drum'), falls(13, 8, 2, 'drum'), big(10, 9, 'saturnCols'), decor(10, 12, 'trench')]);
// 4 · The Arch of Titus. A breather: the first lamp, a bench, a remark.
room('titus', 60, 44, B.titus, [2, 8], [big(5, 9, 'arch'), decor(14, 9, 'bench'), sign(14, 8, "It all meant something once. Now it's a backdrop for selfies.")]);
// 5 · The Colosseum's outer ring (tall). Up the Doric, Ionic and Corinthian cornices; one section of
// the Ionic has had enough and goes the moment you land.
room('colosseum', 80, 32, B.colosseum, [1, 20], [big(10, 21, 'colosseumArt'), falls(11, 12, 4, 'cornice')]);
// 6 · The arena. The reconstructed boards over the hypogeum crack under you; a gladiator (photos, ten
// euros) patrols the far side.
room('arena', 100, 29, B.arena, [1, 8], [falls(5, 9, 2, 'boards'), falls(9, 9, 2, 'boards'), falls(13, 9, 2, 'boards'), big(10, 12, 'hypogeum')]);
// 7 · The Pantheon's portico. A breather: the second lamp, the bronze doors, and the Vatican's queue
// (B-side door).
room('portico', 120, 29, B.portico, [1, 8], [big(10, 9, 'porticoArt'), sign(9, 8, 'Two thousand years, and the roof still holds. Everything else fell.'), { kind: 'door', x: 16, y: 8, to: 'vatican' }, decor(16, 9, 'vaticanSign')]);
// 8 · Inside the Pantheon (set piece, tall). Up the coffered dome by its ledges, two of them crumbling,
// through the shaft of light, and out of the oculus. A Y on the porphyry for anyone who'd rather fly.
room('pantheon', 140, 17, B.pantheon, [1, 20], [big(0, 0, 'rotunda'), falls(1, 12, 3, 'coffer'), falls(16, 12, 3, 'coffer'), falls(5, 6, 3, 'coffer')]);
// 9 · On the Pantheon's roof, out of the oculus. A stone above the opening (the visible dare).
room('roof', 140, 5, B.roof, [14, 10], [decor(3, 11, 'chimneyPots'), decor(17, 11, 'chimneyPots')]);
// 10 · The Spanish Steps up to Trinità dei Monti. The last room, easy: a rose seller and the twin towers.
room('steps', 160, 5, B.steps, [1, 10], [big(15, 4, 'trinita'), decor(2, 11, 'barcaccia')]);

export const map = grid.map((row) => row.join(''));
/** Big paintings drawn by a world layer (the engine culls decor whose anchor is far off screen). */
export const bigArt = entities.filter((e) => e.kind === 'decor' && e.big).map((e) => { e.kind = 'big' as Entity['kind']; return { x: e.x * 16, y: e.y * 16, name: String(e.name) }; });

// B-side: the Vatican Museums, "quite bad at running a museum": the Gallery of Maps, a crowd moving the
// wrong way, gaps where the floor is "under restoration", and arrows that lie. Drawn like an old photograph.
export const rooms: Record<string, Room> = {
  vatican: {
    map: B.vaticanRows,
    sky: vatSky,
    legend: { n: { solid: 'oneway', tile: 'galleryLedge' } },
    entities: [
      { kind: 'room', x: 0, y: 0, w: 20, h: 12, sx: 2, sy: 8 },
      { kind: 'room', x: 20, y: 0, w: 20, h: 12, sx: 29, sy: 8 },
      { kind: 'room', x: 40, y: 0, w: 20, h: 12, sx: 43, sy: 8 },
      { kind: 'door', x: 2, y: 8, to: 'back' },
      { kind: 'door', x: 58, y: 3, to: 'back' },
      falls(8, 9, 2, 'galleryFall'), falls(10, 9, 2, 'galleryFall'),
      falls(38, 9, 2, 'galleryFall'),
      { kind: 'sign', x: 4, y: 8, text: 'Sistine Chapel this way. Probably.' },
      { kind: 'sign', x: 30, y: 8, text: 'You are here. So is everyone.' },
      { kind: 'decor', x: 14, y: 9, name: 'arrowLeft' }, { kind: 'decor', x: 34, y: 9, name: 'arrowRight' },
    ],
  },
};
