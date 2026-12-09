// Bergen: "miraculously its own weather event". From Bryggen's wooden wharf houses along the Vågen, past
// the fish market and over the harbor, up the Fløibanen funicular to the top of Mount Fløyen. The one idea:
// rain on stone. Wet slabs and boardwalks are slick: the water runs off them and carries you along (they
// are conveyors), so you jump off before the edge or ride the slide into the next jump. The funicular car
// climbs the mountain as a moving platform, and in the last climb you whirl off it near the top.
import type { Entity, Room, TileRule } from '../../api';

export const legend: Record<string, TileRule> = {
  d: { solid: 'full', tile: 'wharf' },       // Bryggen's tarred timber wharf
  s: { solid: 'full', tile: 'cobble' },      // the grey granite setts of Torget and the old town
  m: { solid: 'full', tile: 'rock' },        // Fløyen's mossy gneiss
  t: { solid: 'full', tile: 'station' },     // the funicular stations' concrete platforms
  r: { solid: 'oneway', tile: 'gable' },     // the wharf houses' gable eaves and loft beams
  p: { solid: 'oneway', tile: 'pier' },      // a timber jetty
  a: { solid: 'bouncy', tile: 'awning' },    // the fish market's striped awnings
  F: { solid: 'none', tile: 'rockFake' },    // a slab of the mountainside that isn't: a hairline crack, walk in
  h: { solid: 'full', tile: 'loft' },        // a wharf house's loft hatch and hoist beam, up on its gable
  k: { solid: 'break', tile: 'loftCrack' },  // the hatch's rotten sill: knock it out from below
};

export const W = 200, H = 36;
const grid: string[][] = Array.from({ length: H }, () => Array<string>(W).fill(' '));
export const entities: Entity[] = [];

function room(name: string, x0: number, y0: number, rows: string[], spawn: [number, number], ents: Entity[] = []) {
  const w = rows[0].length, h = rows.length;
  rows.forEach((row, j) => { if (row.length !== w) throw new Error(`bergen ${name}: row ${j} is ${row.length} wide, not ${w}`); for (let i = 0; i < w; i++) { const ch = row[i]; if (ch !== '.') grid[y0 + j][x0 + i] = ch; } });
  entities.push({ kind: 'room', x: x0, y: y0, w, h, sx: x0 + spawn[0], sy: y0 + spawn[1] });
  for (const e of ents) entities.push({ ...e, x: e.x + x0, y: e.y + y0 });
}
const decor = (x: number, y: number, name: string): Entity => ({ kind: 'decor', x, y, name });
const sign = (x: number, y: number, text: string): Entity => ({ kind: 'sign', x, y, text });
const wet = (x: number, y: number, w: number, speed: number): Entity => ({ kind: 'conveyor', x, y, w, speed, tile: speed < 0 ? 'wetL' : 'wetR' });

// 1 · Bryggen. Calm: the row of wharf houses, red, ochre and white, leaning on each other. A stone on the
// gable to the left of the start (against habit).
room('bryggen', 0, 24, [
  '....................',
  '....................',
  '....................',
  'o...................',
  'rr..................',
  '....................',
  '..rr................',
  '....................',
  '.....@.........*....',
  'dddddddddddddddddddd',
  'dddddddddddddddddddd',
  'dddddddddddddddddddd',
], [5, 8], [decor(1, 9, 'houseRed'), decor(6, 9, 'houseOchre'), decor(11, 9, 'houseWhite'), decor(16, 9, 'houseRed'), { kind: 'door', x: 10, y: 8, to: 'passages' }]);

// 2 · Torget, the fish market. Striped awnings to bounce on, a dock of harbor water to hop.
room('torget', 20, 24, [
  '....................',
  '....................',
  '....................',
  '....................',
  '.........*.*........',
  '....................',
  '........*...*.......',
  '....................',
  '...aa..........aa...',
  'ssssssss~~~~ssssssss',
  'sssssssswwwwssssssss',
  'ssssssssssssssssssss',
], [1, 8], [decor(3, 9, 'stall'), decor(15, 9, 'stall'), decor(10, 9, 'crates')]);

// 3 · Vågen, the harbor. Seven tiles of cold water between the jetties: whirl it. A stone hangs high
// over the water (the visible dare), and a gull works the jetty.
room('vagen', 40, 24, [
  '....................',
  '....................',
  '..........o.........',
  '....................',
  '....................',
  '........*.*.*.......',
  '......*.......*.....',
  '....................',
  '....................',
  'ddddddd~~~~~~~dddddd',
  'dddddddwwwwwwwdddddd',
  'dddddddwwwwwwwdddddd',
], [2, 8], [decor(17, 9, 'bollard'), decor(3, 9, 'bollard')]);

// 4 · Rain on the old stone (teach, can't kill). A wet slab over a dry dip runs with water and carries
// him back; walk against it, or hop off the end.
room('rain', 60, 24, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '.........*.*........',
  '....................',
  '....................',
  'ssssss........ssssss',
  'ssssss........ssssss',
  'ssssssssssssssssssss',
], [2, 8], [wet(6, 9, 8, -1.5), sign(3, 8, 'It rains here 240 days a year. The stone never dries.'), decor(17, 9, 'umbrellaStand')]);

// 5 · Øvregaten. A breather: the first lamp, a bench, the fog. The white house's loft hatch has a rotten
// sill (a small secret): knock it out with a jump from below; the stone sits in the hatch.
room('ovregaten', 80, 24, [
  '....................',
  '....................',
  '....................',
  '....................',
  '..............hhhh..',
  '..............ho.h..',
  '..............hkhh..',
  '....................',
  '..........K....*....',
  'ssssssssssssssssssss',
  'ssssssssssssssssssss',
  'ssssssssssssssssssss',
], [2, 8], [decor(5, 9, 'bench'), sign(5, 8, 'Miraculously its own weather event. Today the event is fog.'), decor(14, 9, 'houseWhite')]);

// 6 · Fløibanen, the lower station (tall, teach). The car climbs the mountainside; the slope below is
// grass and nothing hurts. Two cars pass each other halfway, as the real ones do. Ride one to the top.
// High left, a slab of the mountainside has a hairline crack and isn't there: a stone in the hollow behind.
room('floibanen', 100, 12, [
  '....................',
  '....................',
  '....................',
  '....................',
  'mmmm................',
  'm.oF................',
  'm..F................',
  'mmmm............*...',
  '..............*.....',
  '................tttt',
  '................mmmm',
  '................mmmm',
  '................mmmm',
  '................mmmm',
  '...............mmmmm',
  '..............mmmmmm',
  '.............mmmmmmm',
  '............mmmmmmmm',
  '...........mmmmmmmmm',
  '..........mmmmmmmmmm',
  '.........mmmmmmmmmmm',
  'tttttttttmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
], [7, 20], [{ kind: 'mover', x: 1, y: 21, w: 3, path: [12, -12], period: 6, tile: 'car' }, { kind: 'mover', x: 1, y: 21, w: 3, path: [12, -12], period: 6, phase: 0.5, tile: 'car' }, decor(1, 21, 'track'), decor(17, 9, 'stationHut'), sign(5, 20, 'Fløibanen: up the mountain since 1918.')]);

// 7 · Fjellveien in the rain (test). Wet slabs over a drop: the first carries him to its edge, the
// second pushes him back. Keep jumping.
room('fjellveien', 120, 12, [
  '....................',
  '....................',
  '....................',
  '....................',
  '.........*..........',
  '.......*....*.......',
  '....................',
  '....................',
  '....................',
  'mmmm............mmmm',
  'mmmm............mmmm',
  'mmmm............mmmm',
], [1, 8], [wet(6, 8, 4, 2), wet(12, 7, 3, -2), decor(18, 9, 'birch'), decor(1, 9, 'birch')]);

// 8 · The upper line (tall, set piece). The car stops short of the top in the rain; whirl off it to
// the slick summit ledge. A gull rides the updraft.
room('upper', 140, 0, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  'mmm.................',
  'mmm.................',
  'mmm.........*.......',
  '..........*.........',
  '................mmmm',
  '................mmmm',
  '................mmmm',
  '................mmmm',
  '................mmmm',
  '.......g........mmmm',
  '................mmmm',
  '................mmmm',
  '...............mmmmm',
  '..............mmmmmm',
  '.............mmmmmmm',
  '............mmmmmmmm',
  'ttttttt....mmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
], [1, 20], [{ kind: 'mover', x: 4, y: 21, w: 3, path: [8, -8], period: 5, tile: 'car' }, { kind: 'mover', x: 4, y: 21, w: 3, path: [8, -8], period: 5, phase: 0.5, tile: 'car' }, decor(4, 21, 'track2')]);

// 9 · Fløyen's trail. A breather: the second lamp, the trolls in the wood, the city under the cloud.
room('trail', 160, 0, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '.....K..........*...',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
], [2, 8], [decor(9, 9, 'troll'), sign(12, 8, 'The fog lifts for a minute. Fjords in every direction.'), decor(15, 9, 'birch')]);

// 10 · The top of Fløyen. Easy: a last wet boardwalk, the viewpoint and its flagpole (the goal).
room('floyen', 180, 0, [
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '....................',
  '...........*...G....',
  'mmmmm..mmmmmmmmmmmmm',
  'mmmmm..mmmmmmmmmmmmm',
  'mmmmmmmmmmmmmmmmmmmm',
], [1, 8], [wet(8, 8, 3, 1), decor(17, 9, 'flag')]);

export const map = grid.map((row) => row.join(''));

// ── B-side · Bryggen's passages, 1890s (three rooms, 60x12), drawn like an old photograph: the narrow
//    timber alleys behind the wharf houses and the loading slips over the Vågen. The slick idea, harder:
//    short wet planks over the water that throw you both ways, a rowing boat to a slab that pushes you
//    back off it, and the crane loft's slick boards up to the stone. Doors home at both ends.
const bq: string[][] = Array.from({ length: 12 }, () => Array<string>(60).fill('.'));
const bfill = (x0: number, x1: number, y0: number, y1: number, ch: string) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) bq[y][x] = ch; };
bfill(0, 59, 10, 10, 'W'); bfill(0, 59, 11, 11, 'V');
bfill(0, 3, 9, 11, 'D');                         // 1: the slip at the alley's end
bfill(20, 22, 9, 11, 'D');                       // 2: a jetty, a rowing boat
bfill(40, 42, 8, 11, 'D');                       // 3: the crane house's foot, its loft, the far quay
bfill(49, 51, 4, 4, 'E'); bq[3][50] = 'o';
bfill(54, 59, 9, 11, 'D');
for (const [x, y] of [[6, 7], [11, 6], [16, 7], [26, 7], [30, 7], [36, 6], [45, 5], [47, 3], [52, 6]]) bq[y][x] = '*';
const plank = (x: number, y: number, w: number, speed: number): Entity => ({ kind: 'conveyor', x, y, w, speed, tile: speed < 0 ? 'oldWetL' : 'oldWetR' });
export const rooms: Record<string, Room> = {
  passages: {
    map: bq.map((r) => r.join('')),
    legend: {
      D: { solid: 'full', tile: 'oldWharf' }, E: { solid: 'oneway', tile: 'oldGable' },
      W: { solid: 'water', tile: 'oldWaterTop', animated: true }, V: { solid: 'water', tile: 'oldWater', animated: true },
    },
    entities: [
      { kind: 'room', x: 0, y: 0, w: 20, h: 12, sx: 1, sy: 8 },
      { kind: 'room', x: 20, y: 0, w: 20, h: 12, sx: 21, sy: 8 },
      { kind: 'room', x: 40, y: 0, w: 20, h: 12, sx: 41, sy: 7 },
      { kind: 'door', x: 1, y: 8, to: 'back' }, { kind: 'door', x: 58, y: 8, to: 'back' },
      plank(5, 9, 3, 2.5), plank(10, 8, 3, -2.5), plank(15, 9, 3, 2.5),
      { kind: 'boat', x: 23, y: 9, w: 3, path: [8, 0], period: 3.6, tile: 'oldBoat' },
      plank(35, 8, 4, -3),
      plank(44, 7, 3, 2),
      { kind: 'sign', x: 3, y: 8, text: 'Bryggen, 1890s. Every alley smelled of stockfish and tar.' },
      { kind: 'decor', x: 10, y: 10, name: 'oldHouses' }, { kind: 'decor', x: 30, y: 10, name: 'oldHouses' }, { kind: 'decor', x: 48, y: 8, name: 'oldCrane' },
    ],
  },
};
