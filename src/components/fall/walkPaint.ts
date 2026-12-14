// David's walking figure, painted from a pose. He is the 02b "Linen" David of Sling (src/components/sling/game/david-linen.ts):
// the head, curls, wire glasses and beard are the 'stand' frame's own rows 0-9 (carried up or down with the bob);
// everything from the shoulders down is drawn here, limb by limb, in the same palette letters (teal linen with rolled
// sleeves, brown belt with a silver buckle, brown trousers, shoes, a dark plum outline).
//
// Coordinates are the stand sprite's: 26 columns, column 12 the body's centre, the last outline row y = 25 under the
// soles, a planted sole's centre at y = 24, the knees at y = 20, the near (left) shoulder (10, 11 + bob) and hip
// (11, 17 + bob), the far (right) shoulder (15, 11 + bob) and hip (14, 17 + bob). A leg is two pixels wide with
// its centre column at x - 1 .. x (the stand's legs are columns 10-11 and 13-14); a shoe is three wide, columns
// x - 1 .. x + 1, toe to the right; a far arm is two wide, columns x .. x + 1 (the near arm hangs from the outside
// of its shoulder and ends in columns x - 1 .. x); a fist is a 2 x 2 block with rows y - 1 .. y, the near one's
// bottom-right pixel being the hand point the sling hangs from.
//
// The frame returned always has 27 rows: the bob can lift him one row above the stand's top, so every pixel is
// drawn one row lower (stand row y is row y + 1) and the soles stay bottom-anchored, the last row being the
// outline under them.
//
// Depth is the order things are drawn in, back to front: far arm, far leg, trunk, head, near leg, near arm. The far
// limbs take the next darker tone of each material, the near ones are lit from the upper right, and every part
// has a one-pixel outline that cuts across whatever is behind it.

export interface WalkPose {
  bob: number;                  // -1 .. 1: the whole upper body (head included) moves this many rows down
  nearKnee: [number, number];
  nearShoe: [number, number];   // centre of the sole
  farKnee: [number, number];
  farShoe: [number, number];
  nearElbow: [number, number];
  nearHand: [number, number];
  farElbow: [number, number];
  farHand: [number, number];
}

type XY = [number, number];
type Mask = Set<number>;

const W = 26, H = 27, DY = 1;   // output size; stand row y is output row y + DY

const key = (x: number, y: number) => (y + 8) * 128 + (x + 8);
const kx = (k: number) => (k & 127) - 8;
const ky = (k: number) => (k >> 7) - 8;

/** Two-wide stroke along a line. off = -1: columns x-1..x (legs), 0: columns x..x+1 (arms). */
function stroke(a: XY, b: XY, off: number): Mask {
  const m: Mask = new Set();
  const dx = b[0] - a[0], dy = b[1] - a[1];
  if (Math.abs(dy) * 1.6 >= Math.abs(dx)) {
    const xAt = (y: number) => (dy === 0 ? a[0] : a[0] + dx * Math.min(1, Math.max(0, (y - a[1]) / dy)));
    for (let y = Math.round(Math.min(a[1], b[1])); y <= Math.round(Math.max(a[1], b[1])); y++) {
      const p = xAt(y - 0.5), q = xAt(y + 0.5);
      for (let x = Math.round(Math.min(p, q)) + off; x <= Math.round(Math.max(p, q)) + off + 1; x++) m.add(key(x, y));
    }
  } else {
    const yAt = (x: number) => (dx === 0 ? a[1] : a[1] + dy * Math.min(1, Math.max(0, (x - a[0]) / dx)));
    for (let x = Math.round(Math.min(a[0], b[0])); x <= Math.round(Math.max(a[0], b[0])) + 1; x++) {
      const p = yAt(x - 1), q = yAt(x);
      for (let y = Math.round(Math.min(p, q)) - 1; y <= Math.round(Math.max(p, q)); y++) m.add(key(x + off, y));
    }
  }
  return m;
}

const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function paintStride(stand: string[], pose: WalkPose): string[] {
  const g: string[][] = Array.from({ length: H }, () => Array(W).fill('.'));
  const set = (x: number, y: number, c: string) => { const r = y + DY; if (r >= 0 && r < H && x >= 0 && x < W) g[r][x] = c; };
  const at = (x: number, y: number) => { const r = y + DY; return r >= 0 && r < H && x >= 0 && x < W ? g[r][x] : '.'; };
  const bob = Math.max(-1, Math.min(1, Math.round(pose.bob)));
  const hipY = 17 + bob;

  /** outline a mask (cells touching it by an edge), then fill it; skip(x, y) keeps an outline cell off the drawing */
  const layer = (mask: Mask, fill: (x: number, y: number, tone: number) => string, skip?: (x: number, y: number) => boolean) => {
    const has = (x: number, y: number) => mask.has(key(x, y));
    const rim: number[] = [];
    mask.forEach((k) => { for (const [dx, dy] of N4) { const x = kx(k) + dx, y = ky(k) + dy; if (!has(x, y)) rim.push(key(x, y)); } });
    for (const k of rim) if (!skip || !skip(kx(k), ky(k))) set(kx(k), ky(k), 'o');
    mask.forEach((k) => {
      const x = kx(k), y = ky(k);
      // lit from the upper right: right and top edges are light, left and bottom edges dark
      const s = (has(x + 1, y) ? 0 : 1) + (has(x, y - 1) ? 0 : 1) - (has(x - 1, y) ? 0 : 1) - (has(x, y + 1) ? 0 : 1);
      set(x, y, fill(x, y, s >= 1 ? 1 : s <= -1 ? -1 : 0));
    });
  };

  // ---- the trunk: shoulders, chest, belt, hips (his stand rows, kept as the stand has them) ----
  const trunkRows: Record<number, [number, string]> = {   // row -> first column, letters
    10: [9, 'tuvkvvu'],
    11: [10, 'TvtvvT'],
    12: [11, 'utvu'],
    13: [11, 'utTu'],
    14: [11, 'tvut'],
    15: [11, 'Lzll'],
    16: [11, 'qrrs'],
    17: [11, 'rsPr'],
    18: [11, 'rPPq'],
  };
  const trunk: Mask = new Set();
  const trunkLetter = new Map<number, string>();
  for (const r of Object.keys(trunkRows)) {
    const y = +r, [x0, s] = trunkRows[y];
    for (let i = 0; i < s.length; i++) { trunk.add(key(x0 + i, y + bob)); trunkLetter.set(key(x0 + i, y + bob), s[i]); }
  }
  // garment folds follow the legs: the shirt hem and the belt buckle turn with the stride
  const lead = pose.nearShoe[0] - pose.farShoe[0];   // > 0: the near leg is the one in front
  const hemFold = lead >= 1 ? key(12, 14 + bob) : lead <= -1 ? key(13, 14 + bob) : -1;
  if (hemFold >= 0) trunkLetter.set(hemFold, 'T');
  if (Math.abs(lead) >= 4) {   // the hips turn with a long stride: the buckle slides a column to the front, a crease shows under the belt
    const row = 15 + bob;
    trunkLetter.set(key(12, row), 'L'); trunkLetter.set(key(13, row), 'z'); trunkLetter.set(key(14, row), 'l');
    trunkLetter.set(key(lead > 0 ? 12 : 13, 16 + bob), 'P');
  }
  // the head row above the shoulders is the stand's, so the trunk draws no outline over its chin
  const trunkSkip = (x: number, y: number) => y > 18 + bob || y < 10 + bob;

  // ---- arms ----
  const arm = (shoulder: XY, elbow: XY, hand: XY, far: boolean) => {
    const sleeve = far ? ['T', 'T', 't'] : ['t', 't', 'u'];
    const cuff = far ? ['t', 't', 'u'] : ['u', 'v', 'v'];
    const skin = far ? ['k', 'k', 'm'] : ['m', 'n', 'n'];
    // the near arm hangs from the outside of the shoulder (the stand's columns 8-9) and its hand, columns x-1..x, is
    // the one the sling hangs from (the point is its bottom-right pixel); the far arm is columns x..x+1
    const off = far ? 0 : -1;
    const from: XY = far ? shoulder : [shoulder[0] - 1, shoulder[1]];
    const upper = stroke(from, elbow, off), fore = stroke(elbow, hand, off);
    const fist: Mask = new Set([key(hand[0] + off, hand[1]), key(hand[0] + off + 1, hand[1]), key(hand[0] + off, hand[1] - 1), key(hand[0] + off + 1, hand[1] - 1)]);
    const mask: Mask = new Set(); upper.forEach((k) => mask.add(k)); fore.forEach((k) => mask.add(k)); fist.forEach((k) => mask.add(k));
    const dist = (k: number, p: XY) => Math.hypot(kx(k) - p[0], ky(k) - p[1]);
    layer(mask, (x, y, t) => {
      const k = key(x, y);
      if (fist.has(k)) return t > 0 ? (far ? 'n' : 'p') : skin[t + 1];
      if (fore.has(k)) return skin[t + 1];
      return dist(k, elbow) <= 1.5 && dist(k, from) >= 1.5 ? cuff[t + 1] : sleeve[t + 1];
    }, far
      ? (x, y) => x >= 15 && trunk.has(key(x, y))
      : (x, y) => trunk.has(key(x, y)) && Math.hypot(x - shoulder[0], y - shoulder[1]) <= 2.3);
  };

  // ---- legs ----
  const leg = (hipX: number, knee: XY, shoe: XY, far: boolean) => {
    const sx = shoe[0], sy = Math.min(24, shoe[1]);
    const cloth = far ? ['q', 'q', 'r'] : ['r', 'r', 's'];
    const ankle: XY = [sx, sy - 1];
    const hip: XY = [hipX, hipY];
    const keep = (m: Mask, lo: number, hi: number) => { m.forEach((k) => { if (ky(k) < lo || ky(k) > hi) m.delete(k); }); return m; };
    const thigh = keep(stroke(hip, knee, -1), hipY + 1, 99);
    const shin = keep(stroke(knee, ankle, -1), -99, sy - 1);
    const mask: Mask = new Set(); thigh.forEach((k) => mask.add(k)); shin.forEach((k) => mask.add(k));
    // the shoe: flat when planted; lifted, the toe pushes off the ground behind the hip or the heel reaches it ahead
    const lift = 24 - sy, dx = sx - hipX;
    const shoeCells: XY[] = [];
    let kind: 'flat' | 'toe' | 'heel' = 'flat';
    if (lift >= 1) kind = dx <= 0 || lift >= 3 && dx <= 2 ? 'toe' : lift <= 2 ? 'heel' : 'flat';
    if (kind === 'flat') shoeCells.push([sx - 1, sy], [sx, sy], [sx + 1, sy]);
    else if (kind === 'toe') shoeCells.push([sx - 1, sy], [sx, sy], [sx, sy + 1], [sx + 1, sy + 1]);
    else shoeCells.push([sx - 1, sy], [sx, sy], [sx + 1, sy], [sx - 1, sy + 1], [sx, sy + 1]);
    const shoeMask: Mask = new Set(shoeCells.map(([x, y]) => key(x, y)));
    shoeMask.forEach((k) => mask.add(k));
    // the knee's bend: the kneecap catches the light in front, a crease shadows the back
    const front = knee[0] - (hip[0] + ankle[0]) / 2;
    const crease = Math.abs(front) >= 1.5 ? (() => {
      let best = -1, bx = 0;
      mask.forEach((k) => { if (ky(k) === knee[1] + 1 && !shoeMask.has(k)) { const x = kx(k); if (best < 0 || (front > 0 ? x < bx : x > bx)) { best = k; bx = x; } } });
      return best;
    })() : -1;
    let cap = -1;
    if (Math.abs(front) >= 1.5) { let bx = -99; mask.forEach((k) => { if (ky(k) === knee[1] && !shoeMask.has(k) && (front > 0 ? kx(k) > bx : -kx(k) > bx)) { bx = front > 0 ? kx(k) : -kx(k); cap = k; } }); }
    const toeTop = kind === 'flat' ? key(sx + 1, sy) : kind === 'toe' ? key(sx + 1, sy + 1) : key(sx + 1, sy);
    layer(mask, (x, y, t) => {
      const k = key(x, y);
      if (shoeMask.has(k)) return far ? 'x' : k === toeTop ? 'y' : 'x';
      if (k === crease) return 'P';
      if (k === cap) return far ? 'r' : 's';
      return cloth[t + 1];
    }, !far ? (x, y) => y <= 18 + bob && trunk.has(key(x, y)) : undefined);
  };

  // far side first, then the trunk and head, then the near side
  arm([15, 11 + bob], pose.farElbow, pose.farHand, true);
  leg(14, pose.farKnee, pose.farShoe, true);
  layer(trunk, (x, y) => trunkLetter.get(key(x, y)) || 't', trunkSkip);
  // head: the stand's own rows 0-9
  for (let y = 0; y < 10; y++) for (let x = 0; x < W; x++) { const c = stand[y]?.[x]; if (c && c !== '.') set(x, y + bob, c); }
  leg(11, pose.nearKnee, pose.nearShoe, false);
  // the crotch's outline under the hips, where the legs leave a gap
  for (let x = 11; x <= 14; x++) if (at(x, 19 + bob) === '.') set(x, 19 + bob, 'o');
  arm([10, 11 + bob], pose.nearElbow, pose.nearHand, false);

  return g.map((r) => r.join(''));
}
