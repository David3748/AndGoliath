/** The homepage's exposure sheet: camera splines and pose keys are separate tracks.
 * Units are normalized fall progress (after the ledge, before the landing).
 * No wall-clock randomness: scrubbing backwards reconstructs the same performance.
 */
import type { GoliathClip } from './goliathToon';

export interface FallKey {
  at: number;
  clip: GoliathClip;
  x: number;       // fraction of frame from centre, positive right
  y: number;       // fraction of frame from centre, positive down
  bank: number;   // radians about the head-down axis
  yaw: number;
  pitch: number;
  distance: number;
  fov?: number;
  portraitDistance?: number;
  portraitFov?: number;
  face?: number; // 0 chest framing, 1 follow the face for a character close-up
  /** Per-shot comp, as Imageworks dialled each shot: line weight, halftone and colour offset (1 = default). */
  finish?: { ink?: number; dots?: number; offset?: number };
}

export const FALL_KEYS: readonly FallKey[] = [
  // The homage is an extreme wide. The punchline is a push into a very big, very unheroic man.
  { at: 0,     clip: 'fall_a', x: -.08, y: .06, bank: -.10, yaw: .02,  pitch: .02, distance: 28, fov: 58, portraitDistance: 23, portraitFov: 50, finish: { ink: .85, offset: 1.25 } },
  { at: .10,   clip: 'fall_a', x: -.10, y: .08, bank: -.16, yaw: -.16, pitch: .12, distance: 32, fov: 64, portraitDistance: 26, portraitFov: 52, finish: { ink: .85, offset: 1.25 } },
  { at: .128,  clip: 'fall_c', x: -.10, y: .08, bank: -.05, yaw: .05,  pitch: .03, distance: 30, fov: 60, portraitDistance: 25, portraitFov: 52 },
  { at: .18,   clip: 'fall_face', x: .14,  y: .09, bank: -.20, yaw: -.30, pitch: .08, distance: 6.1,fov: 43, portraitDistance: 12, portraitFov: 50, face: .6, finish: { ink: 1.1, offset: .55 } },
  { at: .205,  clip: 'fall_a', x: -.14, y: .08, bank: -.10, yaw: .16,  pitch: .02, distance: 14.5, portraitDistance: 18.3 },
  { at: .32,   clip: 'fall_a', x: -.18, y: .07, bank: .22,  yaw: .28,  pitch: -.1, distance: 14.8, portraitDistance: 18.5 },
  // A long breath in darkness. The next push has somewhere to come from.
  { at: .40,   clip: 'fall_drift', x: -.12, y: .02, bank: .38,  yaw: .12,  pitch: .12, distance: 32, fov: 55, portraitDistance: 27, finish: { ink: .8, dots: .35, offset: .45 } },
  { at: .49,   clip: 'fall_wonder', x: .08,  y: .06, bank: -.18, yaw: -.18, pitch: .06, distance: 18, portraitDistance: 20 },
  // NYC: a wide lens close to the reaching hand, not another postcard-sized figure.
  { at: .60,   clip: 'fall_reach', x: .15,  y: .14, bank: -.34, yaw: -.24, pitch: .14, distance: 6.1,fov: 75, portraitDistance: 12, portraitFov: 57, finish: { ink: 1.2, dots: 1.35, offset: 1.4 } },
  { at: .715,  clip: 'fall_tumble', x: .18,  y: .05, bank: .18,  yaw: .35,  pitch: -.08,distance: 22, fov: 48, portraitDistance: 23, finish: { ink: .9, dots: .8, offset: .9 } },
  { at: .84,   clip: 'fall_brace', x: -.07, y: .12, bank: -.20, yaw: .24,  pitch: .06, distance: 12, fov: 48, portraitDistance: 16 },
  { at: .94,   clip: 'fall_c', x: 0,    y: .05, bank: .05,  yaw: 0,    pitch: 0,   distance: 9.5,fov: 46, portraitDistance: 14 },
  { at: 1,     clip: 'fall_a', x: 0,    y: 0,   bank: 0,    yaw: 0,    pitch: 0,   distance: 16.5, portraitDistance: 18.5 },
];
/** The acting track: anticipation and overshoot drawings keyed between the camera keys. They
 * change only which drawing he holds, never the camera, so the lens keeps its own spline. */
export const ACT_KEYS: readonly { at: number; clip: GoliathClip }[] = [
  { at: .148, clip: 'face_antic' },   // squash before the take
  { at: .165, clip: 'face_break' },   // the stretch between the squash and the take
  { at: .228, clip: 'look_antic' },   // first glance
  { at: .245, clip: 'look_antic' },   // starts to turn back
  { at: .264, clip: 'look_take' },    // recognition, elbows recoil
  { at: .279, clip: 'look_take' },    // let the audience catch up
  { at: .563, clip: 'reach_antic' },  // the wind-up: fist cocked, eyes to the lens first
  { at: .582, clip: 'reach_break' },  // the whip: elbow leads, the hand drags behind on a broken wrist
  { at: .628, clip: 'reach_over' },   // past the reach, then settling into the brace
];
const POSE_KEYS = [...FALL_KEYS.map(({ at, clip }) => ({ at, clip })), ...ACT_KEYS].sort((a, b) => a.at - b.at);

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function directFall(progress: number, portrait = false) {
  const p = clamp(Number.isFinite(progress) ? progress : 0);
  const index = Math.min(FALL_KEYS.length - 2, FALL_KEYS.findIndex((k, i) => i < FALL_KEYS.length - 1 && p <= FALL_KEYS[i + 1].at));
  const a = FALL_KEYS[Math.max(0, index)], b = FALL_KEYS[Math.max(0, index) + 1];
  const u = clamp((p - a.at) / (b.at - a.at));
  const camera = smooth(u);
  // A short hold, a breakdown, an arrival. Not an abrupt modulo pose substitution.
  const pose = smooth((u - 0.18) / 0.68);
  // which drawing he holds comes from the denser acting track
  const pi = Math.min(POSE_KEYS.length - 2, POSE_KEYS.findIndex((k, i) => i < POSE_KEYS.length - 1 && p <= POSE_KEYS[i + 1].at));
  const pa = POSE_KEYS[Math.max(0, pi)], pb = POSE_KEYS[Math.max(0, pi) + 1];
  // antic and overshoot are snappy: a short hold, then a fast move into the next drawing
  const pu = clamp((p - pa.at) / (pb.at - pa.at));
  const whip = pb.clip === 'look_take' || pb.clip === 'fall_reach' || pb.clip === 'fall_face';
  const longMove = pb.at - pa.at > .05;
  const act = whip ? smooth((pu - .15) / .72) : longMove ? smooth((pu - .06) / .87) : smooth((pu - .16) / .68);
  return {
    // Keep the secondary weight <= 0.5: Figure.pose caps mixes at .95, so asking
    // it for 100% of a secondary clip would leave a five-percent pop at every key.
    clip: act > 0.5 ? pb.clip : pa.clip, next: act > 0.5 ? pa.clip : pb.clip, mix: act > 0.5 ? 1 - act : act,
    x: lerp(a.x, b.x, camera) * (portrait ? 0.14 : 1),
    y: portrait ? Math.min(.12, lerp(a.y, b.y, camera) + .02) : lerp(a.y, b.y, camera),
    bank: lerp(a.bank, b.bank, pose), yaw: lerp(a.yaw, b.yaw, pose), pitch: lerp(a.pitch, b.pitch, pose),
    distance: portrait ? lerp(a.portraitDistance ?? 18.5, b.portraitDistance ?? 18.5, camera) : lerp(a.distance, b.distance, camera),
    fov: portrait ? lerp(a.portraitFov ?? 50, b.portraitFov ?? 50, camera) : lerp(a.fov ?? 50, b.fov ?? 50, camera),
    face: lerp(a.face ?? 0, b.face ?? 0, camera),
    ink: lerp(a.finish?.ink ?? 1, b.finish?.ink ?? 1, camera),
    dots: lerp(a.finish?.dots ?? 1, b.finish?.dots ?? 1, camera),
    offset: lerp(a.finish?.offset ?? 1, b.finish?.offset ?? 1, camera),
    // 'On ones' only through the energetic breakdown, not the held drawings either side.
    rate: (whip && pu > .16 && pu < .82) || (Math.abs(a.bank - b.bank) > .45 && u > .32 && u < .64) ? 24 : 12,
    breakdown: pa.clip === pb.clip ? 0 : Math.sin(act * Math.PI),
  };
}

// Return to the authored off-axis pose between the two looks at David.
// Keep both turns on the held drawing so the eyes never skate between poses.
export function gazeAt(progress: number) {
  const ramp = (a: number, b: number) => smooth((progress - a) / (b - a));
  const glance = ramp(.213, .228) * (1 - ramp(.233, .245));
  const take = ramp(.248, .26) * (1 - ramp(.283, .306));
  return .74 * glance + take;
}

/** The skyline hangs overhead until the joke punctures the homage. Finish before
 * the College Park blend: waveDavid's walkable ground must never rotate. */
export const worldRoll = (fp: number) => Math.PI * (1 - smooth((fp - .128) / .052));
export const cameraRoll = (p: number, reduced = false) => reduced ? 0 : worldRoll(clamp((p - .12) / .82)) * smooth((p - .055) / .065);

/** Alternate hand drawings switch on an exposure; they must not scale through each other.
 * Each side has its own set of clips that hold the open hand (the wind-up cocks a right fist). */
const OPEN_HAND: Record<'R' | 'L', readonly GoliathClip[]> = {
  R: ['fall_reach', 'reach_over', 'reach_break', 'fall_wonder', 'fall_brace'],
  L: ['fall_reach', 'reach_over', 'reach_antic', 'reach_break', 'fall_brace'],
};
export function usesReachHand(primary: GoliathClip, secondary: GoliathClip = primary, mix = 0, side: 'R' | 'L' = 'R') {
  const open = (c: GoliathClip) => OPEN_HAND[side].includes(c);
  if (primary === secondary) return open(primary);
  const amount = clamp(mix);
  return (open(primary) ? 1 - amount : 0) + (open(secondary) ? amount : 0) >= .5;
}

/** Real 12/24 Hz exposure times; the camera still renders on every display frame. */
export function exposureTime(seconds: number, rate = 12, reduced = false, previous = -1, allowRewind = false) {
  if (reduced) return 0;
  const held = Math.floor(Math.max(0, seconds) * rate) / rate;
  // A 24 -> 12 switch can round behind the last odd 24 Hz drawing. Hold it instead.
  // Explicit QA scrubbing is the exception: it must be able to run the clock backwards.
  return !allowRewind && held < previous && previous - held < 1 / 12 ? previous : held;
}

// ---------- pacing: how the fall follows the scroll and how sharply it draws ----------

/** Seconds the drawn progress takes to close 63% of its gap to the scroll. */
export const SCROLL_FOLLOW_TAU = 0.11;
/** Closing the gap to the scroll without overshoot. This is the exact solution of
 * dp/dt = (target - p) / tau for a target held over `dt`, so any frame rate that
 * sums to the same wall time lands on the same place (24, 60, 120, 144 Hz alike);
 * a fixed per-frame fraction would not. Snaps shut inside `epsilon`, so an idle page stops redrawing. */
export function followScroll(current: number, target: number, dtSeconds: number, tau = SCROLL_FOLLOW_TAU, epsilon = 1e-6) {
  const gap = target - current;
  if (!(Math.abs(gap) > epsilon)) return target;
  const dt = Math.min(0.25, Math.max(0, dtSeconds));
  return current + gap * (1 - Math.exp(-dt / tau));
}

/** Backing-store pixels (3D target and painted scenery alike) the fall will spend at most. A 14" MacBook at its
 * full Retina ratio is 5.9 M; a 27" 5K window would be 14.7 M, where the half-float target alone is over 100 MB. */
export const PIXEL_BUDGET = 7.5e6;
/** Pixel ratio the 3D layer and the painted scenery both draw at. A phone stays at 1.25; a desktop
 * draws 1:1 up to 2 (a Retina MacBook is exactly 2), which keeps the canvas pixel-for-pixel with the glass:
 * the old 1.5 cap stretched every edge by a third. `tier` steps down when the frame governor asks, and a big
 * viewport is held to the pixel budget (pass its CSS size) rather than drawing every device pixel. */
export const PIXEL_TIERS = 3;
export function fallPixelRatio(device: number, coarse: boolean, tier = 0, cssWidth = 0, cssHeight = 0, budget = PIXEL_BUDGET) {
  const d = Number.isFinite(device) && device > 0 ? device : 1;
  const ladder = [2, 1.5, 1.25];
  let r = coarse ? Math.min(d, 1.25) : Math.min(d, ladder[Math.max(0, Math.min(ladder.length - 1, Math.floor(tier)))]);
  const area = cssWidth * cssHeight;
  if (area > 0 && r * r * area > budget) r = Math.max(Math.min(d, 1), Math.sqrt(budget / area));
  return r;
}
/** Multisample count for the 3D render target. Edge aliasing shrinks with pixel density, while a four-sample
 * half-float target costs about 330 MB at 5.9 M pixels against 190 MB for two, so a desktop gets four only below
 * a ratio of 1.75 (a 1x or scaled display, where stairs show); a Retina one, a phone and the last tier get two. */
export function fallSamples(maxSamples: number, coarse: boolean, tier = 0, ratio = 1) {
  const want = coarse || tier >= 2 || ratio >= 1.75 ? 2 : 4;
  return Math.max(0, Math.min(want, Math.floor(maxSamples) || 0));
}
/** Seconds a followed point takes to close 63% of its gap to the head: slow enough to iron out the actor's
 * twos (a staircase every 1/12 s leaves about a seventh of each step as ripple), quick enough to keep the face framed. */
export const FACE_FOLLOW_TAU = 0.2;
/** The fraction of the fall's progress that React needs to know about. The page's text only changes at a
 * few thresholds, so the component re-renders there and not on every small step of the scroll. */
export const PROGRESS_STEPS = [0.012, 0.02, 0.03, 0.965] as const;
export function progressBucket(p: number) {
  let n = 0;
  for (const s of PROGRESS_STEPS) if (p > s) n++;
  return n;
}
/** A progress value standing for a bucket (any value inside it compares the same way against every threshold). */
export function bucketProgress(n: number) {
  const edges = [0, ...PROGRESS_STEPS, 1];
  const lo = edges[Math.max(0, Math.min(edges.length - 2, n))], hi = edges[Math.max(1, Math.min(edges.length - 1, n + 1))];
  return n === 0 ? 0 : (lo + hi) / 2;
}

/** A continuous shake: two incommensurate sines per axis in place of a hash that jumps every 1/12 s.
 * Same loudness, same decay, but the camera now moves on every display frame. */
export function shakeNoise(t: number, seed: number) {
  return Math.sin(t * 69.1 + seed * 12.9898) * 0.6 + Math.sin(t * 107.3 + seed * 78.233) * 0.4;
}

/** Steps the draw resolution down when the page really is slow. Feed it each frame the fall was scrolling
 * (`moving`) with that frame's milliseconds; idle frames, hidden-tab frames and lone hitches over 100 ms never
 * count. After `window` moving frames it asks for the next tier (1) if they averaged over the limit, else 0. The
 * limit follows the display: 1.6 frames of its refresh (the shortest frame seen), never under 12 ms nor over
 * 24 ms, so a 120/144 Hz panel that has fallen to ~70 fps steps down while a 60 Hz one is left alone until
 * ~42 fps. It never steps back up on its own, so it cannot oscillate. `slowMs` fixes the limit (tests). */
export function makeFrameGovernor(opts: { slowMs?: number; window?: number } = {}) {
  const win = opts.window ?? 60;
  let n = 0, sum = 0, refresh = Infinity;
  return {
    observe(dtMs: number, moving: boolean) {
      if (!moving || !(dtMs > 0) || dtMs > 100) return 0;
      if (dtMs >= 4) refresh = Math.min(refresh, dtMs);
      n++; sum += dtMs;
      if (n < win) return 0;
      const limit = opts.slowMs ?? Math.min(24, Math.max(12, 1.6 * (Number.isFinite(refresh) ? refresh : 16.7)));
      const slow = sum / n > limit;
      n = 0; sum = 0;
      return slow ? 1 : 0;
    },
    limit() { return opts.slowMs ?? Math.min(24, Math.max(12, 1.6 * (Number.isFinite(refresh) ? refresh : 16.7))); },
    reset() { n = 0; sum = 0; },
  };
}
