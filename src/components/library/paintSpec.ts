// Shared choreography between the painted layer (shaders) and the particle overlay.
// Scene units: p = (pixel - centre) / viewportHeight, y up; height spans -0.5..0.5,
// width spans ±aspect/2. Every position both layers must agree on lives here.
import type { PaintFrame, Transition } from './gl';
import { SHADERS } from './shaders';

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };

export const toPx = (W: number, H: number, x: number, y: number): [number, number] => [W / 2 + x * H, H / 2 - y * H];

// ── Anna Karenina ──
export const ANNA = {
  horizon: 0.02,
  approach: (t: number) => clamp((t - 3) / 16),
  z: (t: number) => 1.1 + 40 * Math.pow(1 - clamp((t - 3) / 16), 2.6),
  // world metres -> scene units. X sideways, Y up, z distance.
  project: (X: number, Y: number, z: number): [number, number] => [X * 0.3 / z, 0.02 + (Y - 1.6) * 0.3 / z],
  lamp: (t: number) => {
    const z = ANNA.z(t);
    const [x, y] = ANNA.project(0, 3.0, z);
    return { x, y, r: 0.25 * 0.3 / z, z };
  },
  flash: (t: number) => smooth(18.5, 19.25, t) * (1 - smooth(19.3, 21.5, t)),
  candle: (t: number) => smooth(19.8, 21, t) * (1 - smooth(22.3, 23.3, t)),
  candlePos: { x: 0, y: -0.06 },   // base of the flame
};

// ── Red Rising: the Iron Rain ──
export const RAIN = {
  ground: (x: number) => -0.235 + 0.012 * Math.sin(x * 7 + 1) + 0.008 * Math.sin(x * 19),
  ship: (s: number, t: number) => ({
    x: [-0.62, -0.08, 0.38][s] + 0.006 * t,
    y: [0.41, 0.375, 0.34][s],
    len: [0.5, 0.42, 0.34][s],
  }),
};

// ── Epilogue: David and Goliath ──
export const ELAH = {
  sx: (aspect: number) => Math.min(1, aspect / 1.6),
  groundY: -0.3,
  david: (aspect: number) => ({ x: -0.55 * ELAH.sx(aspect), y: -0.3, h: 0.17 }),
  goliath: (aspect: number) => ({ x: 0.48 * ELAH.sx(aspect), y: -0.3, h: 0.66 }),
  release: 7, flight: 1.15, hit: 8.15,
  spin: (t: number) => Math.pow(Math.max(0, t - 3.4), 2) * 2.4,
  stone(t: number, aspect: number) {
    const d = ELAH.david(aspect), gl = ELAH.goliath(aspect);
    const hand = { x: d.x + 0.035, y: d.y + d.h * 0.98 };
    const r = 0.04 * smooth(3.4, 4.4, t);
    const at = (tt: number) => {
      const a = ELAH.spin(tt);
      return { x: hand.x + Math.cos(a) * r, y: hand.y + 0.03 + Math.sin(a) * r * 0.45 };
    };
    const target = { x: gl.x - 0.01, y: gl.y + gl.h * 0.9 };
    if (t < ELAH.release) return { ...at(t), visible: t > 3 ? 1 : 0, angle: ELAH.spin(t), hand, target };
    const q = at(ELAH.release);
    const u = clamp((t - ELAH.release) / ELAH.flight);
    return {
      x: q.x + (target.x - q.x) * u,
      y: q.y + (target.y - q.y) * u + 0.12 * 4 * u * (1 - u),
      visible: u < 1 ? 1 : 0, angle: ELAH.spin(ELAH.release), hand, target,
    };
  },
  fall: (t: number) => Math.pow(smooth(8.3, 11, t), 2),
  impact: (t: number) => (t < 8.15 ? 0 : Math.exp(-(t - 8.15) * 3)),
};

// ── Masks (text rendered once to a canvas, sampled by the shader) ──
const maskCache = new Map<string, HTMLCanvasElement>();
function textMask(key: string, text: string, font: string, w: number, h: number) {
  const ready = document.fonts ? document.fonts.check(font, text) : true;
  const k = `${key}:${ready}`;
  let c = maskCache.get(k);
  if (c) return { canvas: c, key: k };
  c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d')!;
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#fff'; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, w / 2, h / 2 + h * 0.04);
  maskCache.set(k, c);
  return { canvas: c, key: k };
}
export const AMP_RECT: [number, number, number, number] = [0, 0.02, 0.3, 0.3];
export const TIMSHEL_RECT: [number, number, number, number] = [0, 0.17, 0.4, 0.137];
const ampMask = () => textMask('amp', '&', 'italic 600 800px "Crimson Text", Georgia, serif', 1024, 1024);
const timshelMask = () => textMask('timshel', 'תמשל', '500 560px "Frank Ruhl Libre", "Times New Roman", serif', 2048, 700);

// ── Transitions: how each scene arrives from the one before ──
// focus is in scene units (converted to uv per aspect); flow is a uv-space direction.
// radial 1: the camera flies into a light and the new world blooms out of it.
// radial 0: the old painting bleeds away along the flow like wet ink.
type Arrival = { focus: [number, number]; tint: [number, number, number]; radial: number; flow: [number, number]; dur: number };
const ARRIVALS: Record<string, Arrival> = {
  // the ampersand burns through and its embers become the station's gaslight
  anna: { focus: [0, 0.02], tint: [1.6, 0.75, 0.45], radial: 1, flow: [0, 0.4], dur: 3.2 },
  // the candle's last smoke rises and the sky above it is already on fire
  'red-rising': { focus: [0, -0.06], tint: [1.8, 0.9, 0.3], radial: 0, flow: [0, 1], dur: 3.4 },
  // the falling gold gathers into the four letters of timshel
  eden: { focus: [0, 0.17], tint: [1.9, 1.4, 0.55], radial: 1, flow: [0, -0.3], dur: 3.4 },
  // dusk in the Salinas Valley sinks into a rain-soaked city night
  worm: { focus: [0, 0], tint: [0.55, 0.6, 1.1], radial: 0, flow: [0, -1], dur: 3.6 },
  // the moon over Brockton Bay widens into the Wheel's hub
  wheel: { focus: [0.09, 0.24], tint: [1.1, 0.95, 1.8], radial: 1, flow: [0, 0], dur: 3.4 },
  // through the Wheel's hub and out of the gate into the battle room
  ender: { focus: [0, 0.12], tint: [0.6, 1.4, 1.8], radial: 1, flow: [0, 0], dur: 3 },
  // the enemy's gate opens onto Azkaban, and the light that comes through is a Patronus
  hpmor: { focus: [0, 0.1], tint: [1.6, 1.6, 1.9], radial: 1, flow: [0, 0], dur: 3.2 },
  // the Patronus' light becomes the low sun over the Valley of Elah
  epilogue: { focus: [0, 0], tint: [1.9, 1.35, 0.8], radial: 1, flow: [0.25, 0], dur: 3.6 },
  // again: the last ampersand folds back into the first
  prologue: { focus: [0, 0.02], tint: [0.8, 0.65, 1.6], radial: 1, flow: [0, 0], dur: 2.6 },
};
function arrival(id: string, aspect: number): Transition | undefined {
  const a = ARRIVALS[id];
  if (!a) return undefined;
  return { ...a, focus: [0.5 + a.focus[0] / aspect, 0.5 + a.focus[1]] };
}

// Build the painter input for a scene at local time t.
export function paintFrame(id: string, t: number, fade: number, aspect: number): PaintFrame {
  const f: PaintFrame = { key: id, shader: SHADERS[id], t, fade, trans: arrival(id, aspect) };
  if (id === 'prologue' || id === 'epilogue') {
    const m = ampMask(); f.mask = m.canvas; f.maskKey = m.key; f.maskRect = AMP_RECT;
  }
  if (id === 'eden') {
    const m = timshelMask(); f.mask = m.canvas; f.maskKey = m.key; f.maskRect = TIMSHEL_RECT;
  }
  if (id === 'anna') {
    const l = ANNA.lamp(t);
    f.v0 = [l.x, l.y, l.r, ANNA.flash(t)];
    f.v1 = [ANNA.approach(t), ANNA.candle(t), t > 19.25 ? 1 : 0, l.z];
  }
  if (id === 'epilogue') {
    const s = ELAH.stone(t, aspect);
    f.v0 = [s.x, s.y, s.visible, s.angle];
    f.v1 = [ELAH.fall(t), ELAH.impact(t), ELAH.sx(aspect), 0];
  }
  return f;
}
