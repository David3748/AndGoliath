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
}

export const FALL_KEYS: readonly FallKey[] = [
  // The homage is an extreme wide. The punchline is a push into a very big, very unheroic man.
  { at: 0,     clip: 'fall_a', x: -.08, y: .06, bank: -.10, yaw: .02,  pitch: .02, distance: 28, fov: 58, portraitDistance: 23, portraitFov: 50 },
  { at: .10,   clip: 'fall_a', x: -.10, y: .08, bank: -.16, yaw: -.16, pitch: .12, distance: 32, fov: 64, portraitDistance: 26, portraitFov: 52 },
  { at: .128,  clip: 'fall_c', x: -.10, y: .08, bank: -.05, yaw: .05,  pitch: .03, distance: 30, fov: 60, portraitDistance: 25, portraitFov: 52 },
  { at: .18,   clip: 'fall_face', x: .14,  y: .09, bank: -.20, yaw: -.30, pitch: .08, distance: 6.1,fov: 43, portraitDistance: 12, portraitFov: 50, face: .6 },
  { at: .205,  clip: 'fall_a', x: -.14, y: .08, bank: -.10, yaw: .16,  pitch: .02, distance: 14.5, portraitDistance: 18.3 },
  { at: .32,   clip: 'fall_a', x: -.18, y: .07, bank: .22,  yaw: .28,  pitch: -.1, distance: 14.8, portraitDistance: 18.5 },
  // A long breath in darkness. The next push has somewhere to come from.
  { at: .40,   clip: 'fall_c', x: -.12, y: .02, bank: .38,  yaw: .12,  pitch: .12, distance: 32, fov: 55, portraitDistance: 27 },
  { at: .49,   clip: 'fall_a', x: .08,  y: .06, bank: -.18, yaw: -.18, pitch: .06, distance: 18, portraitDistance: 20 },
  // NYC: a wide lens close to the reaching hand, not another postcard-sized figure.
  { at: .60,   clip: 'fall_reach', x: .15,  y: .14, bank: -.34, yaw: -.24, pitch: .14, distance: 6.1,fov: 75, portraitDistance: 12, portraitFov: 57 },
  { at: .715,  clip: 'fall_c', x: .18,  y: .05, bank: .18,  yaw: .35,  pitch: -.08,distance: 22, fov: 48, portraitDistance: 23 },
  { at: .84,   clip: 'fall_a', x: -.07, y: .12, bank: -.20, yaw: .24,  pitch: .06, distance: 12, fov: 48, portraitDistance: 16 },
  { at: .94,   clip: 'fall_c', x: 0,    y: .05, bank: .05,  yaw: 0,    pitch: 0,   distance: 9.5,fov: 46, portraitDistance: 14 },
  { at: 1,     clip: 'fall_a', x: 0,    y: 0,   bank: 0,    yaw: 0,    pitch: 0,   distance: 16.5, portraitDistance: 18.5 },
];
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
  return {
    // Keep the secondary weight <= 0.5: Figure.pose caps mixes at .95, so asking
    // it for 100% of a secondary clip would leave a five-percent pop at every key.
    clip: pose > 0.5 ? b.clip : a.clip, next: pose > 0.5 ? a.clip : b.clip, mix: pose > 0.5 ? 1 - pose : pose,
    x: lerp(a.x, b.x, camera) * (portrait ? 0.14 : 1),
    y: portrait ? Math.min(.12, lerp(a.y, b.y, camera) + .02) : lerp(a.y, b.y, camera),
    bank: lerp(a.bank, b.bank, pose), yaw: lerp(a.yaw, b.yaw, pose), pitch: lerp(a.pitch, b.pitch, pose),
    distance: portrait ? lerp(a.portraitDistance ?? 18.5, b.portraitDistance ?? 18.5, camera) : lerp(a.distance, b.distance, camera),
    fov: portrait ? lerp(a.portraitFov ?? 50, b.portraitFov ?? 50, camera) : lerp(a.fov ?? 50, b.fov ?? 50, camera),
    face: lerp(a.face ?? 0, b.face ?? 0, camera),
    // 'On ones' only through the energetic breakdown, not the held drawings either side.
    rate: Math.abs(a.bank - b.bank) > 0.45 && u > 0.32 && u < 0.64 ? 24 : 12,
    breakdown: Math.sin(pose * Math.PI),
  };
}

/** The skyline hangs overhead until the joke punctures the homage. Finish before
 * the College Park blend: waveDavid's walkable ground must never rotate. */
export const worldRoll = (fp: number) => Math.PI * (1 - smooth((fp - .128) / .052));
export const cameraRoll = (p: number, reduced = false) => reduced ? 0 : worldRoll(clamp((p - .12) / .82)) * smooth((p - .055) / .065);

/** Alternate hand drawings switch on an exposure; they must not scale through each other. */
export function usesReachHand(primary: GoliathClip, secondary: GoliathClip = primary, mix = 0) {
  if (primary === secondary) return primary === 'fall_reach';
  const amount = clamp(mix);
  const weight = primary === 'fall_reach' ? 1 - amount : secondary === 'fall_reach' ? amount : 0;
  return weight >= .5;
}

/** Real 12/24 Hz exposure times; the camera still renders on every display frame. */
export function exposureTime(seconds: number, rate = 12, reduced = false, previous = -1, allowRewind = false) {
  if (reduced) return 0;
  const held = Math.floor(Math.max(0, seconds) * rate) / rate;
  // A 24 -> 12 switch can round behind the last odd 24 Hz drawing. Hold it instead.
  // Explicit QA scrubbing is the exception: it must be able to run the clock backwards.
  return !allowRewind && held < previous && previous - held < 1 / 12 ? previous : held;
}
