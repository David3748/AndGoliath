// Shared choreography between the painted layer (shaders) and the particle overlay.
// Scene units: p = (pixel - centre) / viewportHeight, y up; height spans -0.5..0.5,
// width spans ±aspect/2. Every position both layers must agree on lives here.
import { HOUSE_STYLE, type Beat, type PaintFrame, type Style, type Transition } from './gl';
import { SHADERS } from './shaders';

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a: number, b: number, x: number) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };

export const toPx = (W: number, H: number, x: number, y: number): [number, number] => [W / 2 + x * H, H / 2 - y * H];

// ── Anna Karenina ──
// Mirrors an_cam / an_zf in shaders/anna.ts: world metres, rails along +z, the engine comes toward -z.
type AKV3 = [number, number, number];
const akMix = (a: AKV3, b: AKV3, e: number): AKV3 => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];
const akAdd = (a: AKV3, b: AKV3): AKV3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const akNorm = (a: AKV3): AKV3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const akDot = (a: AKV3, b: AKV3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const akCross = (a: AKV3, b: AKV3): AKV3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const ss = (u: number) => u * u * (3 - 2 * u);
export const ANNA = {
  cut: [5.5, 11, 15.5, 19.4],
  shot: (t: number) => (t < 5.5 ? 1 : t < 11 ? 2 : t < 15.5 ? 3 : t < 19.4 ? 4 : 5),
  zf: (t: number) => 3 + 260 * Math.pow(1 - clamp((t - 1) / 17.7), 2.2),
  approach: (t: number) => clamp((t - 1) / 17.7),
  cam(t: number) {
    const zf = ANNA.zf(t);
    let ro: AKV3, ta: AKV3, f = 1.05, roll = 0;
    if (t < 5.5) {
      const e = 1 - (1 - t / 5.5) ** 2;
      ro = akMix([-2.2, 1.75, -17], [-2.15, 1.65, -13], e); ta = akAdd(ro, [0.07, -0.03, 1]);
    } else if (t < 11) {
      const e = ss((t - 5.5) / 5.5);
      ro = akMix([0.06, 0.52, -3], [0, 0.34, -1], e); ta = akAdd(ro, [-0.012, 0.06, 1]); f = 2.4 + (2.05 - 2.4) * e;
    } else if (t < 15.5) {
      const e = ss((t - 11) / 4.5);
      ro = [3.5, 1.05 + 0.1 * e, zf + 3.6 + 1.6 * e]; ta = akAdd(ro, [-1, 0.06, 0.22 - 0.1 * e]); f = 0.95; roll = -0.03;
    } else {
      const u = clamp((t - 15.5) / 3.3), e = 1 - (1 - u) ** 2;
      ro = akMix([3.3, 0.42, -1.2], [3.5, 0.5, 0.1], e); ta = [0.2, 2.4 + 0.2 * u * u, zf + 3]; f = 0.76; roll = 0.04 + 0.04 * e;
    }
    return { ro, ta, f, roll };
  },
  // world point -> scene units [x, y] and view depth
  project(t: number, P: AKV3): [number, number, number] {
    const { ro, ta, f, roll } = ANNA.cam(t);
    const fw = akNorm([ta[0] - ro[0], ta[1] - ro[1], ta[2] - ro[2]]);
    const rt = akNorm(akCross([0, 1, 0], fw)), up = akCross(fw, rt);
    const v: AKV3 = [P[0] - ro[0], P[1] - ro[1], P[2] - ro[2]];
    const z = Math.max(akDot(v, fw), 0.05);
    const qx = (f * akDot(v, rt)) / z, qy = (f * akDot(v, up)) / z;
    const c = Math.cos(roll), s = Math.sin(roll);
    return [c * qx + s * qy, -s * qx + c * qy, z];
  },
  lamp: (t: number) => {
    const tt = Math.min(t, 18.8);
    const [x, y, z] = ANNA.project(tt, [0, 3.42, ANNA.zf(tt) + 0.45]);
    return { x, y, r: (0.27 * ANNA.cam(tt).f) / z, z };
  },
  // up like a struck match, then light dying: fast to dark with a long amber tail
  flash: (t: number) => (t < 18.72 ? 0 : t < 18.86 ? 1 : 0.72 * Math.exp(-(t - 18.86) * 5.5) + 0.28 * Math.exp(-(t - 18.86) * 1.3)),
  candle: (t: number) => smooth(19.5, 20.6, t) * (1 - smooth(22.3, 23.3, t)),
  candlePos: { x: 0, y: -0.06 },
};

// ── Red Rising: the Iron Rain ── (shot cuts and the landfall live in shaders/ironRain.ts)
export const RR_SHOTS = { cuts: [6, 11, 17], hit: 19.9, impacts: [17.5, 18.35, 19.15] };

// ── Epilogue: David and Goliath ──
// World choreography shared with shaders/epilogue.ts (keep the constants in step).
type V3 = [number, number, number];
const v3 = {
  sub: (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mix: (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u],
  dot: (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
const twos = (t: number) => Math.floor(t * 12) / 12;
export const ELAH = {
  sx: (aspect: number) => Math.min(1, aspect / 1.6),
  release: 7, flight: 1.15, hit: 8.15, land: 10.75,
  cuts: [3.6, 7, 8.95, 13.6],
  F: [0, 2.775, 0.178] as V3,        // Goliath's forehead, where the stone lands
  FS: [-0.12, 0.06] as [number, number], // the forehead on screen in the stone shot
  cu: 7.65,                           // S3 cuts from the stone's flight to the close-up on his face
  H0: [-2.82, 1.78, 20.55] as V3,     // the stone at release
  landS: [-0.05, -0.12] as [number, number], // where the dust rises on screen in the fall shot
  // the stone shot's camera (same as the shader's)
  cam3(u: number) {
    const ro = v3.add(ELAH.path(u), v3.mix([-0.45, 0.3, 1.7], [-0.45, -0.45, 2.4], u));
    const fw = v3.norm(v3.sub(ELAH.F, ro)), rt = v3.norm(v3.cross([0, 1, 0], fw)), up = v3.cross(fw, rt);
    return { ro, fw, rt, up };
  },
  path: (u: number): V3 => v3.add(v3.mix(ELAH.H0, ELAH.F, u), [0, 1.1 * u * (1 - u), 0]),
  stone(t: number, _aspect: number) {
    const target = { x: ELAH.FS[0], y: ELAH.FS[1] };
    if (t < ELAH.release || t >= ELAH.cuts[2]) return { x: target.x, y: target.y, visible: 0, angle: 0, target, sub: 0 };
    if (t >= ELAH.cu) {
      // the close-up: held on his face, then the stone whips in from screen right on a slight arc
      const k = clamp((t - 7.9) / (ELAH.hit - 7.9));
      const at = (kk: number) => { const e = kk * kk * (1.6 - 0.6 * kk); return [0.95 + (ELAH.FS[0] - 0.95) * e, 0.03 + (ELAH.FS[1] - 0.03) * e + 0.05 * Math.sin(Math.PI * e), e]; };
      const [x, y, e] = at(k), [xp, yp] = at(Math.max(0, k - 0.05));
      const ang = Math.atan2(y - yp, x - xp);
      return { x, y, visible: k > 0 && k < 1 ? 2.4 - 1.2 * e : 0, angle: ang, target, sub: 1 };
    }
    const u = clamp((t - ELAH.release) / ELAH.flight);
    const c = ELAH.cam3(u);
    const proj = (w: V3) => {
      const d = v3.sub(w, c.ro), z = Math.max(v3.dot(d, c.fw), 0.05);
      return [(v3.dot(d, c.rt) / z) * 1.6 + ELAH.FS[0], (v3.dot(d, c.up) / z) * 1.6 + ELAH.FS[1]];
    };
    const [x, y] = proj(ELAH.path(u));
    const [x0, y0] = proj(ELAH.path(Math.max(0, u - 0.03)));
    return { x, y, visible: u < 1 ? 1 : 0, angle: Math.atan2(y - y0, x - x0), target, sub: 0 };
  },
  // Goliath's fall about his toes (radians, on twos): recoil from the stone, a slow tip, then the ground
  fall(t: number) {
    t = twos(t);
    if (t < ELAH.hit) return 0;
    if (t < 8.7) return -0.07 * Math.sin((Math.PI * (t - ELAH.hit)) / 0.55);
    if (t < ELAH.land) return 1.4 * Math.pow((t - 8.7) / (ELAH.land - 8.7), 2.6);
    return 1.4 - 0.04 * Math.sin(Math.PI * clamp((t - ELAH.land) / 0.35));
  },
  spear: (t: number) => (Math.PI / 2 - 0.03) * Math.pow(smooth(8.9, 10.4, twos(t)), 2.5),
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
// ── The "&" (prologue): camera and burn, shared by shaders/prologue.ts (through uV0/uV1) and its embers in scenes.ts ──
type AV3 = [number, number, number];
let ampPix: { d: Uint8ClampedArray; w: number; h: number; key: string } | null = null;
export const AMP = {
  // the burn climbs from the bottom edge: ABN points at the burnt side (world xy; world = (scene - AC0) * 2 at D 3.2)
  ABN: [0.4472, -0.8944] as [number, number],
  cam: (t: number) => ({
    yaw: -0.4 + 0.26 * smooth(0, 10, t) + 0.05 * smooth(10, 14, t),
    D: 1.9 - 0.32 * smooth(0, 10, t) - 0.06 * smooth(10, 14, t),
  }),
  front: (t: number) => (t < 9.6 ? -9 : 0.5 - 1.2 * clamp((t - 9.6) / 3.8) ** 1.1),
  act: (t: number) => smooth(9.6, 10.1, t),
  light: (t: number) => 0.12 + 0.88 * smooth(0, 3.5, t),
  key: (t: number) => 0.25 + 0.75 * smooth(1.5, 4.5, t),
  sweep: (t: number) => (t > 4 && t < 8.6 ? -0.9 + 1.8 * smooth(4, 8.5, t) : -9),
  smoke: (t: number) => 0.85 + 0.35 * smooth(10, 12, t),
  // world point to scene units through the camera at time t
  project(t: number, w: AV3): [number, number, number] {
    const { yaw, D } = AMP.cam(t);
    const ro: AV3 = [Math.sin(yaw) * D, 0.22 * Math.sin(yaw * 0.7), -Math.cos(yaw) * D];
    const l = Math.hypot(ro[0], ro[1], ro[2]);
    const fw: AV3 = [-ro[0] / l, -ro[1] / l, -ro[2] / l];
    const rl = Math.hypot(fw[2], fw[0]) || 1;
    const rt: AV3 = [fw[2] / rl, 0, -fw[0] / rl];
    const up: AV3 = [fw[1] * rt[2] - fw[2] * rt[1], fw[2] * rt[0] - fw[0] * rt[2], fw[0] * rt[1] - fw[1] * rt[0]];
    const d: AV3 = [w[0] - ro[0], w[1] - ro[1], w[2] - ro[2]];
    const z = Math.max(d[0] * fw[0] + d[1] * fw[1] + d[2] * fw[2], 0.01);
    return [(d[0] * rt[0] + d[1] * rt[1] + d[2] * rt[2]) * 1.6 / z, 0.02 + (d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) * 1.6 / z, z];
  },
  // is world xy (on the glyph plane) inside the & ?
  inside(x: number, y: number): boolean {
    if (typeof document === 'undefined') return false;
    const m = ampMask();
    if (!ampPix || ampPix.key !== m.key) {
      const c = m.canvas, ctx = c.getContext('2d');
      if (!ctx) return false;
      ampPix = { d: ctx.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height, key: m.key };
    }
    const sx = x / 2, sy = y / 2 + 0.02;
    const u = (sx - AMP_RECT[0]) / (AMP_RECT[2] * 2) + 0.5, v = (sy - AMP_RECT[1]) / (AMP_RECT[3] * 2) + 0.5;
    if (u < 0 || v < 0 || u >= 1 || v >= 1) return false;
    const px = Math.floor(u * ampPix.w), py = Math.floor((1 - v) * ampPix.h);
    return ampPix.d[(py * ampPix.w + px) * 4] > 127;
  },
};
const timshelMask = () => textMask('timshel', 'תמשל', '500 560px "Frank Ruhl Libre", "Times New Roman", serif', 2048, 700);

// ── Transitions: how each scene arrives from the one before ──
// focus is in scene units (converted to uv per aspect); flow is a uv-space direction.
// radial 1: the camera flies into a light and the new world blooms out of it.
// radial 0: the old painting bleeds away along the flow like wet ink.
type Arrival = { focus: [number, number]; tint: [number, number, number]; radial: number; flow: [number, number]; dur: number; lead?: number };
const ARRIVALS: Record<string, Arrival> = {
  // the ampersand burns through and its embers become the station's gaslight
  anna: { focus: [0, 0.02], tint: [1.6, 0.75, 0.45], radial: 1, flow: [0, 0.4], dur: 3.2 },
  // the candle's last smoke rises and the sky above it is already on fire
  // (the candle has just gone out, so the fire starts climbing at once: lead, shorter)
  'red-rising': { focus: [0, -0.06], tint: [1.8, 0.9, 0.3], radial: 0, flow: [0, 1], dur: 2.6, lead: 0.3 },
  // the falling gold gathers into the four letters of timshel
  eden: { focus: [0, 0.17], tint: [1.9, 1.4, 0.55], radial: 1, flow: [0, -0.3], dur: 3.4 },
  // dusk in the Salinas Valley sinks into a rain-soaked city night
  worm: { focus: [0, 0], tint: [0.55, 0.6, 1.1], radial: 0, flow: [0, -1], dur: 3.6 },
  // the moon over Brockton Bay widens into the Wheel's hub
  wheel: { focus: [0.09, 0.24], tint: [1.1, 0.95, 1.8], radial: 1, flow: [0, 0], dur: 3.4 },
  // through the Wheel's hub and out of the gate into the battle room
  ender: { focus: [0, 0.12], tint: [0.6, 1.4, 1.8], radial: 1, flow: [0, 0], dur: 3 },
  // the enemy's gate opens onto Azkaban, and the light that comes through is a Patronus
  // (Ender ends in white-out, so the shaft opens at once rather than holding on white)
  hpmor: { focus: [0, 0.1], tint: [1.6, 1.6, 1.9], radial: 1, flow: [0, 0], dur: 2.4, lead: 0.3 },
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

// ── HPMOR: four shots in one world (floor y = 0, shaft round the y axis, Harry at the origin facing +z) ──
type HV3 = [number, number, number];
const l3 = (a: HV3, b: HV3, u: number): HV3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
export const HPMOR = {
  cuts: [4.5, 10, 17],
  focal: [0.9, 1.2, 1.05, 1],
  cam(t: number): { ro: HV3; ta: HV3; roll: number; shot: number } {
    if (t < 4.5) {
      const u = smooth(0, 4.5, t), a = 0.5 - 0.6 * u;
      return { ro: l3([-0.5, 0.2, -0.55], [-0.42, 0.32, -0.62], u), ta: [6 * Math.sin(a), 24, 6 * Math.cos(a)], roll: 0.1 - 0.16 * u, shot: 0 };
    }
    if (t < 10) {
      const u = smooth(4.5, 10, t);
      return { ro: l3([0.8, 0.72, -1.75], [0.68, 0.7, -1.4], u), ta: l3([-0.7, 2.2, 4], [-0.6, 2.05, 4], u), roll: 0, shot: 1 };
    }
    if (t < 17) {
      const u = smooth(10, 17, t);
      return { ro: l3([1.35, 0.3, -3.3], [1.15, 0.5, -2.8], u), ta: l3([-0.35, 1.6, 3], [-0.3, 1.75, 3], u), roll: -0.04 + 0.04 * u, shot: 2 };
    }
    const u = smooth(17, 24, t);
    return { ro: l3([4.6, 2.6, 4.0], [6.4, 6.2, 5.4], u), ta: l3([0, 1.5, 0.9], [0, 1.1, 0.9], u), roll: 0.03 * u, shot: 3 };
  },
  // the Patronus' heart (matches gL in the shader)
  heart(t: number): HV3 {
    const g = smooth(10, 12.4, t), sc = 0.05 + 0.95 * (1 - (1 - g) ** 3) + 0.05 * Math.sin(g * Math.PI);
    const c = l3([0.12, 1.5, 0.5], [0, 1.65, 1.75], smooth(0, 0.6, g));
    return [c[0], c[1] + 0.726 * sc, c[2]];
  },
  // world point to scene units (x, y) and depth, through shot t's camera
  project(t: number, w: HV3): [number, number, number] {
    const { ro, ta, roll, shot } = HPMOR.cam(t);
    const n = (v: HV3): HV3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
    const W = n([ta[0] - ro[0], ta[1] - ro[1], ta[2] - ro[2]]);
    const u0 = n([W[2], 0, -W[0]]);
    const v0: HV3 = [W[1] * u0[2] - W[2] * u0[1], W[2] * u0[0] - W[0] * u0[2], W[0] * u0[1] - W[1] * u0[0]];
    const c = Math.cos(roll), s = Math.sin(roll);
    const U: HV3 = [u0[0] * c + v0[0] * s, u0[1] * c + v0[1] * s, u0[2] * c + v0[2] * s];
    const V: HV3 = [v0[0] * c - u0[0] * s, v0[1] * c - u0[1] * s, v0[2] * c - u0[2] * s];
    const d: HV3 = [w[0] - ro[0], w[1] - ro[1], w[2] - ro[2]];
    const z = d[0] * W[0] + d[1] * W[1] + d[2] * W[2], f = HPMOR.focal[shot];
    return [(d[0] * U[0] + d[1] * U[1] + d[2] * U[2]) / Math.max(z, 0.01) * f, (d[0] * V[0] + d[1] * V[1] + d[2] * V[2]) / Math.max(z, 0.01) * f, z];
  },
};

// ── Print styles: every book is pulled on its own press ──
const S = (o: Partial<Style>): Style => ({ ...HOUSE_STYLE, ...o });
export const STYLES: Record<string, Style> = {
  // gilt and enamel under glass: soft steps, a pink second plate
  prologue: S({ ink: [0.03, 0.02, 0.09], inkAmt: 0.7, inner: 0.3, accent: [1, 0.47, 0.78], cell: 5, hard: 0.6, tone: 0.34, misreg: 0.35 }),
  // 1878: a steel engraving, tone carried by ruled lines
  anna: S({ screen: 1, cell: 4.2, angle: -0.6, hard: 0.8, tone: 0.42, ink: [0.02, 0.02, 0.045], accent: [1, 0.62, 0.3], relief: 0.36 }),
  // pulp sci-fi cover: fat dots, a plate printed hot and out of true
  'red-rising': S({ cell: 6, angle: 0.26, hard: 0.85, tone: 0.44, ink: [0.07, 0.012, 0.02], accent: [1, 0.85, 0.35], misreg: 1.4, sat: 0.94, bloom: 0.42 }),
  // gouache on board: barely screened, the brush does the work
  eden: S({ thin: 1, thinW: 0.04, cell: 5, hard: 0.35, tone: 0.3, ink: [0.09, 0.045, 0.03], inkAmt: 0.72, accent: [1, 0.78, 0.4], relief: 0.5, sat: 1.15 }),
  // a comic: heavy blacks, hard dots, cyan under the black
  worm: S({ cell: 5.5, angle: 0.52, hard: 0.92, tone: 0.48, ink: [0.012, 0.014, 0.035], inkAmt: 0.92, accent: [0.35, 0.75, 1], misreg: 1.5 }),
  // a woodcut map-margin: lines again, cut the other way
  wheel: S({ thin: 1, thinW: 0.04, screen: 1, cell: 4.6, angle: 0.35, hard: 0.72, tone: 0.4, ink: [0.02, 0.02, 0.06], accent: [1, 0.85, 0.5] }),
  // clean vector sci-fi: fine square-on dots, almost no impasto
  ender: S({ cell: 4.5, angle: 0, hard: 0.9, tone: 0.4, ink: [0.01, 0.02, 0.06], accent: [0.3, 0.95, 1], misreg: 1.6, relief: 0.16 }),
  // silverpoint: cold lines
  hpmor: S({ screen: 1, cell: 4.2, angle: 0.9, hard: 0.72, tone: 0.42, ink: [0.02, 0.025, 0.05], accent: [0.75, 0.85, 1], sat: 1.05 }),
  // a gilded plate from an old Bible
  epilogue: S({ thin: 0.8, thinW: 0.03, cell: 5.5, hard: 0.8, tone: 0.42, ink: [0.07, 0.03, 0.02], accent: [1, 0.8, 0.35], sat: 1.15 }),
};

// ── Beats: impact frames, shake and plate slip, all drawn on twos ──
let calm = false;   // prefers-reduced-motion: no flashes, no shake
export const setCalm = (v: boolean) => { calm = v; };
const hash = (n: number) => { const v = Math.sin(n * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };
const IMPACT = [1, 0.55, 1, 0.5, 0.16];   // paper-white drawing, its negative, white again, then out
const impactAt = (t: number, t0: number) => (t < t0 ? 0 : IMPACT[Math.floor((t - t0) * 12)] ?? 0);
const jolt = (t: number, t0: number, amp: number, decay: number): [number, number] => {
  if (t < t0) return [0, 0];
  const e = amp * Math.exp(-(t - t0) * decay), k = Math.floor(t * 24);
  return [(hash(k * 1.7 + t0) - 0.5) * 2 * e, (hash(k * 3.1 + t0 + 9) - 0.5) * 2 * e];
};
const rumble = (t: number, amp: number): [number, number] => {
  const k = Math.floor(t * 24);
  return [(hash(k * 2.3) - 0.5) * 2 * amp, (hash(k * 4.9 + 5) - 0.5) * 2 * amp];
};
const slipAt = (t: number, t0: number, decay = 5) => (t < t0 ? 0 : Math.exp(-(t - t0) * decay));
const uvOf = (x: number, y: number, aspect: number): [number, number] => [0.5 + x / aspect, 0.5 + y];
const add = (a: [number, number], b: [number, number]): [number, number] => [a[0] + b[0], a[1] + b[1]];

export function beat(id: string, t: number, aspect: number): Beat {
  const b: Beat = { impact: 0, at: [0.5, 0.5], shake: [0, 0], slip: 0 };
  if (calm) return b;
  if (id === 'prologue') {
    b.slip = slipAt(t, 9.7, 2.5) * 0.45;                     // the leaf catches
  } else if (id === 'anna') {
    const l = ANNA.lamp(t);
    b.at = uvOf(l.x, l.y, aspect);
    const sh = ANNA.shot(t);
    if (t < 19.4) {
      const amp = sh === 3 ? 0.0022 : sh === 4 ? 0.0012 + 0.004 * smooth(15.5, 18.7, t) ** 2 : 0.0012 * smooth(8, 11, t);
      b.shake = rumble(t, amp);                               // the rails hum, then the ground shakes
      b.impact = impactAt(t, 18.72);
      b.slip = sh === 4 ? smooth(16, 18.7, t) * 0.5 : 0;
    } else b.slip = slipAt(t, 19.4, 3) * 0.5;
  } else if (id === 'red-rising') {
    const R = RR_SHOTS;
    b.at = uvOf(0.07, -0.09, aspect);                        // where he lands
    b.impact = impactAt(t, R.hit);
    if (t >= R.cuts[0] && t < R.cuts[1]) b.shake = rumble(t, 0.0035);   // buffeting through the air
    else if (t >= R.cuts[2]) b.shake = add(add(jolt(t, R.impacts[0], 0.002, 5), jolt(t, R.impacts[1], 0.0035, 5)),
      add(jolt(t, R.impacts[2], 0.005, 5), jolt(t, R.hit, 0.012, 4)));
    b.slip = Math.max(slipAt(t, R.cuts[0], 4) * 0.6, slipAt(t, R.cuts[1], 4) * 0.4, slipAt(t, R.cuts[2], 4) * 0.4, slipAt(t, R.hit, 3));
  } else if (id === 'worm') {
    if (t < 17) {                                            // the strike
      b.at = uvOf(0.12, -0.05, aspect);
      b.impact = impactAt(t, 13.75);
      b.shake = jolt(t, 13.75, 0.011, 3.5);
      b.slip = slipAt(t, 13.75, 2.5);
    } else {                                                 // the lightning
      b.at = uvOf(-0.6, 0.15, aspect);                       // no impact frame: the bolt itself silhouettes it
      b.shake = jolt(t, 19, 0.004, 4);
      b.slip = slipAt(t, 19, 3) * 0.6;
    }
  } else if (id === 'wheel') {
    b.at = uvOf(0, 0.16, aspect);                            // the eye tears open overhead
    b.impact = impactAt(t, 11);
    b.shake = add(rumble(t, 0.0015 * smooth(10.2, 11, t) * (1 - smooth(13.4, 14.2, t))), jolt(t, 11, 0.006, 4));
    b.slip = Math.max(slipAt(t, 11, 2.5), slipAt(t, 14.2, 3) * 0.5, slipAt(t, 20, 3) * 0.3);
  } else if (id === 'ender') {
    b.at = [0.5, 0.55];
    b.impact = impactAt(t, 20.35);                           // through the gate
    b.slip = Math.max(slipAt(t, 12.6, 2) * 0.6, smooth(18, 20.4, t) * (1 - smooth(20.6, 21.6, t)));
    b.shake = add(jolt(t, 12.6, 0.004, 4), rumble(t, 0.003 * smooth(16, 20.4, t) ** 2 * (1 - smooth(20.5, 21, t))));
  } else if (id === 'hpmor') {
    const h = HPMOR.project(t, HPMOR.heart(t));
    b.at = uvOf(h[0], h[1], aspect);
    b.impact = impactAt(t, 10);  // the Patronus ignites (the 13 s burn keeps its jolt and slip, not a second impact frame: its speed lines read anime)
    b.shake = add(jolt(t, 10, 0.006, 4), jolt(t, 13, 0.004, 3.5));
    b.slip = Math.max(slipAt(t, 10, 2.5), slipAt(t, 13, 3) * 0.7);
  } else if (id === 'epilogue') {
    b.at = uvOf(ELAH.FS[0], ELAH.FS[1], aspect);
    b.impact = impactAt(t, ELAH.hit);
    b.shake = add(jolt(t, ELAH.hit, 0.011, 5), jolt(t, ELAH.land, 0.012, 4));   // the stone, then the earth
    b.slip = Math.max(slipAt(t, ELAH.hit, 3), slipAt(t, ELAH.land, 4) * 0.6, slipAt(t, 14, 2) * 0.4);
  }
  return b;
}

// Build the painter input for a scene at local time t.
export function paintFrame(id: string, t: number, fade: number, aspect: number): PaintFrame {
  const f: PaintFrame = { key: id, shader: SHADERS[id], t, fade, trans: arrival(id, aspect), style: STYLES[id], beat: beat(id, t, aspect) };
  if (id === 'prologue' || id === 'epilogue') {
    const m = ampMask(); f.mask = m.canvas; f.maskKey = m.key; f.maskRect = AMP_RECT;
  }
  if (id === 'prologue') {
    const c = AMP.cam(t);
    f.v0 = [c.yaw, c.D, AMP.front(t), AMP.act(t)];
    f.v1 = [AMP.light(t), AMP.key(t), AMP.sweep(t), AMP.smoke(t)];
  }
  if (id === 'eden') {
    const m = timshelMask(); f.mask = m.canvas; f.maskKey = m.key; f.maskRect = TIMSHEL_RECT;
  }
  if (id === 'anna') {
    const l = ANNA.lamp(t);
    f.v0 = [l.x, l.y, l.r, ANNA.flash(t)];
    f.v1 = [ANNA.approach(t), ANNA.candle(t), t >= 19.4 ? 1 : 0, l.z];
  }
  if (id === 'hpmor') {
    const c = HPMOR.cam(t);
    f.v0 = [c.ro[0], c.ro[1], c.ro[2], c.roll];
    f.v1 = [c.ta[0], c.ta[1], c.ta[2], c.shot];
  }
  if (id === 'epilogue') {
    const s = ELAH.stone(t, aspect);
    f.v0 = [s.x, s.y, s.visible, s.angle];
    f.v1 = [ELAH.fall(t), ELAH.impact(t), ELAH.sx(aspect), ELAH.spear(t)];
  }
  return f;
}
