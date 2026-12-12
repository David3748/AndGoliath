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
}

export const FALL_KEYS: readonly FallKey[] = [
  { at: 0,     clip: 'fall_a', x: 0,     y: 0,    bank: 0.04,  yaw: 0.02,  pitch: 0.02, distance: 16.5 },
  { at: 0.10,  clip: 'fall_a', x: -0.03, y: 0.05, bank: -0.26, yaw: -0.16, pitch: 0.12, distance: 15.5 },
  { at: 0.205, clip: 'fall_c', x: -0.14, y: 0.08, bank: -0.1,  yaw: 0.16,  pitch: 0.02, distance: 15.3 },
  { at: 0.32,  clip: 'fall_a', x: -0.13, y: 0.07, bank: 0.22,  yaw: 0.28,  pitch: -0.1, distance: 14.8 },
  { at: 0.40,  clip: 'fall_c', x: 0,     y: 0.08, bank: 0.38,  yaw: 0.12,  pitch: 0.12, distance: 17.4 },
  { at: 0.49,  clip: 'fall_a', x: 0.08,  y: 0.09, bank: -0.18, yaw: -0.18, pitch: 0.06, distance: 16.2 },
  { at: 0.60,  clip: 'fall_a', x: 0.16,  y: 0.05, bank: -0.34, yaw: -0.24, pitch: 0.14, distance: 14.7 },
  { at: 0.715, clip: 'fall_c', x: 0.14,  y: 0.08, bank: 0.24,  yaw: 0.15,  pitch: -0.08,distance: 15.8 },
  { at: 0.84,  clip: 'fall_a', x: -0.04, y: 0.06, bank: -0.20, yaw: 0.24,  pitch: 0.06, distance: 15.0 },
  { at: 0.94,  clip: 'fall_c', x: 0,     y: 0,    bank: 0.05,  yaw: 0,     pitch: 0,    distance: 16.5 },
  { at: 1,     clip: 'fall_a', x: 0,     y: 0,    bank: 0,     yaw: 0,     pitch: 0,    distance: 16.5 },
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
    x: lerp(a.x, b.x, camera) * (portrait ? 0.18 : 1),
    y: lerp(a.y, b.y, camera) + (portrait ? 0.03 : 0),
    bank: lerp(a.bank, b.bank, pose), yaw: lerp(a.yaw, b.yaw, pose), pitch: lerp(a.pitch, b.pitch, pose),
    distance: portrait ? 18.5 + (lerp(a.distance, b.distance, camera) - 16.5) * 0.4 : lerp(a.distance, b.distance, camera),
    // 'On ones' only through the energetic breakdown, not the held drawings either side.
    rate: Math.abs(a.bank - b.bank) > 0.45 && u > 0.32 && u < 0.64 ? 24 : 12,
    breakdown: Math.sin(pose * Math.PI),
  };
}

/** Real 12/24 Hz exposure times; the camera still renders on every display frame. */
export function exposureTime(seconds: number, rate = 12, reduced = false, previous = -1, allowRewind = false) {
  if (reduced) return 0;
  const held = Math.floor(Math.max(0, seconds) * rate) / rate;
  // A 24 -> 12 switch can round behind the last odd 24 Hz drawing. Hold it instead.
  // Explicit QA scrubbing is the exception: it must be able to run the clock backwards.
  return !allowRewind && held < previous && previous - held < 1 / 12 ? previous : held;
}
