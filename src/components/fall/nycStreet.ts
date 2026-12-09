// New York's street at the foot of the near block: the far sidewalk under the shopfronts, a parking
// lane with a Con Ed stack, the avenue both ways and a red bus lane, the near sidewalk with its subway
// stair. Cabs, cars, buses and trucks are painted once as sprites (ink line, cel shade, rim light, a
// misregistered pink and cyan plate) and slid along their lanes; steam is drawn every frame.
// Street units: x as on the frame, y down from the far sidewalk's top, which is the near block's base.
import { NY_STREET, nyUnit } from './nyc';

type Ctx = CanvasRenderingContext2D;
type Pt = [number, number];
const INK = '#0F111D', MOON = '#a49fd6';
function random(seed: number) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function canvas(w: number, h: number) { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; }
function line(c: Ctx, col: string, w: number, ...p: number[]) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
function glow(c: Ctx, x: number, y: number, r: number, col: string, a: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col.replace('A', String(a))); g.addColorStop(1, col.replace('A', '0'));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

// ---------- the vehicles ----------
type Kind = 'vic' | 'camry' | 'van' | 'town' | 'suv' | 'sedan' | 'bus' | 'truck';
interface Car { L: number; H: number; body: Pt[]; glass: Pt[][]; wheels: number[]; wr: number; belt: number; head: number; tail: number; pal: string[]; kind: Kind }
const YELLOW = ['#F7C548', '#FFE58C', '#C98A2C', '#ff8fd0'];   // base, light, shade, rim
const PALS: Record<string, string[]> = {
  black: ['#252848', '#4d5288', '#15172e', '#8BE9FD'],
  maroon: ['#7a3148', '#a8566e', '#4e1d34', '#FF79C6'],
  slate: ['#3f5a8f', '#6f8cc4', '#273b66', '#8BE9FD'],
  white: ['#d6d0ee', '#f6f2ff', '#9993c6', '#FF79C6'],
  silver: ['#8e8bb8', '#bdb9e4', '#5d5a8a', '#8BE9FD'],
};
function carDef(kind: Kind, pal: string[]): Car {
  switch (kind) {
    case 'vic': return { kind, pal, L: 30, H: 9.2, belt: 4.7, head: 3.9, tail: 4.0, wr: 2, wheels: [.19, .79],
      body: [[0, 1.5], [0, 4.2], [.03, 4.65], [.2, 4.8], [.29, 7.55], [.33, 7.85], [.56, 7.85], [.61, 7.5], [.72, 4.8], [.95, 4.4], [1, 3.9], [1, 1.5]],
      glass: [[[.235, 5.05], [.305, 7.3], [.455, 7.35], [.455, 5.05]], [[.475, 5.05], [.475, 7.35], [.555, 7.35], [.68, 5.05]]] };
    case 'camry': return { kind, pal, L: 28.5, H: 10.4, belt: 5.0, head: 4.0, tail: 4.6, wr: 2, wheels: [.2, .8],
      body: [[0, 1.5], [0, 4.4], [.02, 5.05], [.15, 5.2], [.29, 7.45], [.36, 7.95], [.55, 7.95], [.63, 7.4], [.76, 5.05], [.95, 4.4], [1, 3.6], [1, 1.5]],
      glass: [[[.21, 5.35], [.3, 7.25], [.46, 7.4], [.46, 5.35]], [[.48, 5.35], [.48, 7.4], [.56, 7.4], [.7, 5.35]]] };
    case 'van': return { kind, pal, L: 25.5, H: 11.4, belt: 5.6, head: 4.6, tail: 5.6, wr: 2, wheels: [.17, .79],
      body: [[0, 1.6], [0, 9.8], [.02, 10.25], [.68, 10.25], [.74, 9.8], [.87, 6.1], [.97, 5.4], [1, 4.4], [1, 1.6]],
      glass: [[[.05, 6], [.05, 9.5], [.36, 9.5], [.36, 6]], [[.38, 6], [.38, 9.5], [.66, 9.5], [.79, 6]]] };
    case 'town': return { kind, pal, L: 32, H: 7.6, belt: 4.6, head: 3.8, tail: 3.9, wr: 2, wheels: [.18, .8],
      body: [[0, 1.5], [0, 4.1], [.03, 4.55], [.21, 4.65], [.3, 7.2], [.34, 7.45], [.57, 7.45], [.62, 7.1], [.73, 4.65], [.96, 4.25], [1, 3.8], [1, 1.5]],
      glass: [[[.24, 4.9], [.31, 6.95], [.455, 7.0], [.455, 4.9]], [[.475, 4.9], [.475, 7.0], [.565, 7.0], [.69, 4.9]]] };
    case 'suv': return { kind, pal, L: 30, H: 9.4, belt: 5.9, head: 4.9, tail: 6.0, wr: 2.3, wheels: [.18, .8],
      body: [[0, 1.9], [0, 8.9], [.02, 9.3], [.66, 9.3], [.75, 6.1], [.96, 5.5], [1, 4.8], [1, 1.9]],
      glass: [[[.03, 6.3], [.03, 8.85], [.24, 8.85], [.24, 6.3]], [[.26, 6.3], [.26, 8.85], [.45, 8.85], [.45, 6.3]], [[.47, 6.3], [.47, 8.85], [.645, 8.85], [.715, 6.3]]] };
    case 'sedan': return { kind, pal, L: 27, H: 7.8, belt: 4.8, head: 3.9, tail: 4.2, wr: 1.9, wheels: [.2, .8],
      body: [[0, 1.5], [0, 4.3], [.03, 4.8], [.17, 4.95], [.3, 7.5], [.36, 7.8], [.55, 7.8], [.62, 7.3], [.74, 4.95], [.95, 4.4], [1, 3.7], [1, 1.5]],
      glass: [[[.21, 5.15], [.31, 7.3], [.46, 7.4], [.46, 5.15]], [[.48, 5.15], [.48, 7.4], [.56, 7.4], [.69, 5.15]]] };
    case 'bus': return { kind, pal, L: 62, H: 18, belt: 9, head: 4, tail: 5, wr: 2.6, wheels: [.17, .82],
      body: [[0, 1.8], [0, 16.2], [.012, 16.9], [.975, 16.9], [.995, 16.2], [1, 13], [1, 1.8]],
      glass: [[[.03, 9.4], [.03, 14.8], [.44, 14.8], [.44, 9.4]], [[.53, 9.4], [.53, 14.8], [.8, 14.8], [.8, 9.4]], [[.905, 5], [.905, 15.2], [.992, 15.2], [.998, 5]]] };
    case 'truck': return { kind, pal, L: 40, H: 16.4, belt: 6, head: 4.6, tail: 4.4, wr: 2.4, wheels: [.16, .83],
      body: [[0, 2.4], [0, 16.4], [.74, 16.4], [.74, 12.6], [.89, 12.6], [.955, 8.6], [1, 7.8], [1, 2.2]],
      glass: [[[.77, 8.4], [.77, 12], [.885, 12], [.94, 8.4]]] };
  }
}
const pathOf = (c: Ctx, d: Car, pts: Pt[], dx = 0, dy = 0) => { c.beginPath(); pts.forEach(([f, h], i) => (i ? c.lineTo(f * d.L + dx, -h + dy) : c.moveTo(f * d.L + dx, -h + dy))); c.closePath(); };

// One vehicle, facing +x, rear wheel's ground at the origin's height, in car units (y up is negative).
function paintBody(c: Ctx, d: Car) {
  const { L, pal, belt } = d, [base, light, shade, rim] = pal;
  // the shadow it sits in
  c.fillStyle = 'rgba(6,7,18,.6)'; c.beginPath(); c.ellipse(L / 2, .2, L * .56, 1.25, 0, 0, 7); c.fill();
  // misregistration: the pink plate a hair right, the cyan a hair left
  pathOf(c, d, d.body, .65, 0); c.fillStyle = 'rgba(255,121,198,.55)'; c.fill();
  pathOf(c, d, d.body, -.55, .25); c.fillStyle = 'rgba(139,233,253,.4)'; c.fill();
  // the body: rim light where the city catches its top edge, the cel-shaded paint inside it
  pathOf(c, d, d.body); c.fillStyle = rim; c.fill();
  c.save(); pathOf(c, d, d.body); c.clip();
  pathOf(c, d, d.body, -.5, .55); c.fillStyle = base; c.fill();
  c.fillStyle = light; c.globalAlpha = .9; c.fillRect(-1, -belt - .25, L + 2, .55); c.globalAlpha = 1;            // the crease along the beltline
  c.fillStyle = light; c.globalAlpha = .35; c.fillRect(-1, -d.H, L + 2, d.H - belt - .3); c.globalAlpha = 1;      // hood, roof and deck in the sky's light
  c.fillStyle = shade; c.fillRect(-1, -2.9, L + 2, 4);                                                               // the rocker in shadow
  c.fillStyle = shade; for (let y = 3.05; y < 4.1; y += .55) for (let x = ((y * 1.8) % 1.1); x < L; x += 1.1) { const r = .26 * (1 - (y - 3.05) / 1.1); if (r > .05) { c.beginPath(); c.arc(x, -y, r, 0, 7); c.fill(); } }   // halftone into the light
  c.fillStyle = 'rgba(15,17,29,.22)'; c.fillRect(-1, -belt + .5, L + 2, .35);                                       // the street, reflected in a hard line
  if (d.kind === 'vic') {   // the checker band
    for (let x = L * .25, k = 0; x < L * .69; x += .8, k++) { c.fillStyle = k % 2 ? INK : '#f3efff'; c.fillRect(x, -3.75, .8, .55); c.fillStyle = k % 2 ? '#f3efff' : INK; c.fillRect(x, -3.2, .8, .55); }
  }
  if (d.kind === 'camry' || d.kind === 'van') { c.fillStyle = INK; c.globalAlpha = .7; c.fillRect(L * .3, -3.4, L * .4, .5); c.globalAlpha = 1; }
  if (d.kind === 'bus') {   // MTA: a blue band low, a darker skirt, a lit route stripe
    c.fillStyle = '#2f62c4'; c.fillRect(-1, -6.4, L + 2, 2.6); c.fillStyle = '#5c8ff0'; c.fillRect(-1, -6.4, L + 2, .5);
    c.fillStyle = '#3c416e'; c.fillRect(-1, -2.9, L + 2, 1.2);
  }
  if (d.kind === 'truck') { c.fillStyle = '#ff8a3d'; c.fillRect(-1, -7.4, L * .74 + 1, 1.3); c.fillStyle = shade; c.fillRect(L * .74 - .5, -16.4, .9, 14); }
  // door seams and handles
  c.strokeStyle = 'rgba(15,17,29,.55)'; c.lineWidth = .2;
  const seams = d.kind === 'bus' ? [] : d.kind === 'truck' ? [.76, .9] : d.kind === 'van' ? [.37, .66] : [.25, .47, .69];
  for (const f of seams) { c.beginPath(); c.moveTo(L * f, -1.8); c.lineTo(L * f, -belt - .1); c.stroke(); }
  if (d.kind !== 'bus' && d.kind !== 'truck') for (const f of [.43, .64]) { c.fillStyle = INK; c.fillRect(L * f, -belt + .7, 1, .3); }
  c.restore();
  // glass: dark, a band of sky, a slash of glint, the heads of whoever's inside
  d.glass.forEach((g, gi) => {
    c.save(); pathOf(c, d, g); c.fillStyle = d.kind === 'bus' ? '#3a2f45' : '#171a36'; c.fill(); c.clip();
    if (d.kind === 'bus' && gi < 2) {
      const ys = -9.4, ye = -14.8; const gr = c.createLinearGradient(0, ye, 0, ys); gr.addColorStop(0, '#ffe7b0'); gr.addColorStop(1, '#ffb86c');
      c.fillStyle = gr; c.globalAlpha = .9; c.fillRect(0, ye, L, ys - ye); c.globalAlpha = 1;
      for (let x = (gi ? L * .55 : L * .05); x < (gi ? L * .78 : L * .42); x += 3.1) { if (((x * 7) | 0) % 3 === 0) continue; c.fillStyle = '#3a2440'; c.beginPath(); c.arc(x, -12.2, .9, 0, 7); c.fill(); c.fillRect(x - 1.3, -11.4, 2.6, 2.2); }
      for (let x = L * .03 + 6; x < L * .8; x += 6.4) { c.fillStyle = INK; c.fillRect(x, -15, .55, 6); }
    } else {
      c.fillStyle = 'rgba(92,96,160,.55)'; c.fillRect(0, -d.H, L, 1.4 + (d.H - belt) * .25);
      if (d.kind !== 'bus' && d.kind !== 'truck') {
        const heads = gi === d.glass.length - 1 ? [.6] : ((d.L * 7) | 0) % 2 ? [.36] : [];
        for (const f of heads) { c.fillStyle = '#0b0c18'; c.beginPath(); c.ellipse(L * f, -belt - 1.7, .95, 1.15, 0, 0, 7); c.fill(); c.fillRect(L * f - 1.2, -belt - .9, 2.4, 1.2); }
      }
    }
    c.fillStyle = 'rgba(200,196,255,.28)'; c.beginPath(); const gx = L * (g[0][0] + .06); c.moveTo(gx, 0); c.lineTo(gx + 1.6, 0); c.lineTo(gx + 6.6, -20); c.lineTo(gx + 5, -20); c.fill();
    c.restore();
    pathOf(c, d, g); c.strokeStyle = INK; c.lineWidth = .3; c.stroke();
  });
  // lamps, bumpers, mirror
  c.fillStyle = '#fffbe2'; c.fillRect(L - .7, -d.head - .35, .9, 1.1);
  c.fillStyle = '#ff3d5a'; c.fillRect(-.2, -d.tail - .5, .8, 1.4);
  c.fillStyle = '#9a96c8'; c.fillRect(L - 1.3, -2.6, 1.6, 1.1); c.fillRect(-.3, -2.6, 1.6, 1.1);
  c.fillStyle = INK; c.fillRect(L - 1.3, -1.55, 1.6, .3); c.fillRect(-.3, -1.55, 1.6, .3);
  if (d.kind !== 'bus' && d.kind !== 'truck') { const mx = d.glass[d.glass.length - 1][3][0] * L; c.fillStyle = d.pal[2]; c.fillRect(mx - .2, -belt - 1, 1, .8); }
  // the ink line around it all
  pathOf(c, d, d.body); c.strokeStyle = INK; c.lineWidth = .5; c.lineJoin = 'round'; c.stroke();
  // what rides on the roof: a cab's medallion light, a hybrid's ad screen, a bus's sign and air units
  if (d.kind === 'vic' || d.kind === 'van') {
    const rx = L * (d.kind === 'van' ? .4 : .405), ry = -(d.kind === 'van' ? 10.25 : 7.85);
    c.fillStyle = INK; c.fillRect(rx - .3, ry - .5, L * .1 + .6, .6);
    c.fillStyle = '#fff3c0'; c.beginPath(); c.moveTo(rx, ry - .4); c.lineTo(rx + L * .1, ry - .4); c.lineTo(rx + L * .09, ry - 1.6); c.lineTo(rx + L * .01, ry - 1.6); c.fill();
    c.strokeStyle = INK; c.lineWidth = .25; c.stroke();
  }
  if (d.kind === 'camry') {
    const ax = L * .34, aw = L * .26, ay = -8.2;
    line(c, INK, .35, ax + 2, -7.9, ax + 2, ay); line(c, INK, .35, ax + aw - 2, -7.9, ax + aw - 2, ay);
    const g = c.createLinearGradient(ax, 0, ax + aw, 0); g.addColorStop(0, '#FF79C6'); g.addColorStop(1, '#8BE9FD');
    c.fillStyle = INK; c.fillRect(ax - .3, ay - 2.5, aw + .6, 2.6); c.fillStyle = g; c.fillRect(ax + .3, ay - 2.1, aw - .6, 1.8);
    c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(ax + aw * .2, ay - 1.45, aw * .45, .45);
  }
  if (d.kind === 'bus') {
    c.fillStyle = '#ffb000'; c.fillRect(L * .915, -16.6, L * .075, 1.1);
    c.fillStyle = '#c9c4e6'; c.fillRect(L * .25, -18, L * .3, 1.2); c.strokeStyle = INK; c.lineWidth = .3; c.strokeRect(L * .25, -18, L * .3, 1.2);
    for (const f of [.45, .82]) { c.fillStyle = '#ffe3a8'; c.fillRect(L * f + .3, -9, L * .07, 7); c.fillStyle = INK; c.fillRect(L * f + .3 + L * .035, -9, .3, 7); c.strokeStyle = INK; c.lineWidth = .3; c.strokeRect(L * f + .3, -9, L * .07, 7); }
    line(c, '#8a87bd', .5, L + .1, -3.2, L + 1.4, -3.2, L + 1.4, -6);
  }
  // wheels
  for (const f of d.wheels) {
    const x = f * L, y = -d.wr;
    c.fillStyle = INK; c.beginPath(); c.arc(x, y - .1, d.wr + .55, Math.PI, 0); c.fill();
    c.fillStyle = '#0b0c18'; c.beginPath(); c.arc(x, y, d.wr, 0, 7); c.fill();
    c.strokeStyle = '#2a2d4a'; c.lineWidth = .3; c.beginPath(); c.arc(x, y, d.wr * .82, Math.PI * 1.1, Math.PI * 1.7); c.stroke();
    c.fillStyle = d.kind === 'town' || d.kind === 'suv' ? '#3c416e' : '#6a6ea6'; c.beginPath(); c.arc(x, y, d.wr * .52, 0, 7); c.fill();
    c.fillStyle = '#c9c4ee'; c.beginPath(); c.arc(x - .25, y - .25, d.wr * .2, 0, 7); c.fill();
  }
}
// What it shines: headlight beam and pool, tail glow, roof light, the wet road's streaks under each lamp.
function paintGlow(c: Ctx, d: Car) {
  const { L } = d, hy = -d.head;
  const b = c.createLinearGradient(L, 0, L * 2.1 + 10, 0); b.addColorStop(0, 'rgba(255,240,205,.34)'); b.addColorStop(1, 'rgba(255,240,205,0)');
  c.fillStyle = b; c.beginPath(); c.moveTo(L, hy - .6); c.lineTo(L * 2.1 + 10, hy - 2.2); c.lineTo(L * 2.1 + 10, 1.4); c.lineTo(L, hy + .8); c.fill();
  c.save(); c.translate(L * 1.45 + 4, .4); c.scale(1, .14); glow(c, 0, 0, L * .45 + 4, 'rgba(255,236,190,A)', .32); c.restore();
  glow(c, L, hy, 3.2, 'rgba(255,250,225,A)', .95);
  glow(c, 0, -d.tail, 2.6, 'rgba(255,60,90,A)', .75);
  const st = (x: number, top: number, col: string, a: number) => { const g = c.createLinearGradient(0, top, 0, top + 6); g.addColorStop(0, col.replace('A', String(a))); g.addColorStop(1, col.replace('A', '0')); c.fillStyle = g; c.fillRect(x - .45, top, .9, 6); };
  st(L - .3, .6, 'rgba(255,246,210,A)', .45); st(.3, .6, 'rgba(255,70,100,A)', .4);
  if (d.kind === 'vic' || d.kind === 'van') glow(c, L * .45, -(d.kind === 'van' ? 11.3 : 8.9), 3.4, 'rgba(255,240,180,A)', .7);
  if (d.kind === 'camry') glow(c, L * .47, -9.4, 4.5, 'rgba(255,121,198,A)', .4);
  if (d.kind === 'bus') { c.fillStyle = 'rgba(255,190,110,.13)'; c.fillRect(L * .02, -16, L * .8, 8); glow(c, L * .95, -16, 3.5, 'rgba(255,176,0,A)', .6); }
}

interface Sprite { body: HTMLCanvasElement; glow: HTMLCanvasElement; d: Car; px: number }
const PAD = 3;
function makeSprite(kind: Kind, pal: string[], px: number): Sprite {
  const d = carDef(kind, pal);
  const body = canvas((d.L + PAD * 2) * px, (d.H + PAD * 2) * px), g = body.getContext('2d')!;
  g.scale(px, px); g.translate(PAD, d.H + PAD); paintBody(g, d);
  const gw = d.L * 2.1 + 10 + 6 + 4, gh = d.H + 12;
  const glowCv = canvas(gw * px, gh * px), h = glowCv.getContext('2d')!;
  h.scale(px, px); h.translate(6, d.H + 4); paintGlow(h, d);
  return { body, glow: glowCv, d, px };
}

// ---------- the street, painted once per size ----------
// The avenue is seen from high up through a wide lens: everything nearer the viewer is drawn larger and
// spread wider from the frame's centre, so lanes, crosswalk bars and slab joints all converge on it.
interface Lane { y: number; dir: 1 | -1; sp: number; s: number; cars: { sp: Sprite; at: number }[]; span: number }
interface Walker { x: number; y: number; dir: number; sp: number; s: number; col: string; ph: number; front: boolean }
interface Vent { x: number; y: number; kind: number; after: number; s: number }
interface Street { key: string; back: HTMLCanvasElement; front: HTMLCanvasElement; x0: number; y0: number; W: number; H: number; lanes: Lane[]; u: number; vents: Vent[]; walkers: Walker[] }
let cache: Street | null = null;
let puffs: HTMLCanvasElement[] | null = null;

function lamp(c: Ctx, x: number, y: number, h: number, s: number, near: boolean) {
  // a cobra-head street light: octagonal pole, a flared base, an arm arching out over the street
  const top = y - h, dark = near ? '#090a14' : '#1a1c36';
  c.fillStyle = dark; c.fillRect(x - 1.3 * s, y - 3 * s, 2.6 * s, 3 * s); c.fillRect(x - .7 * s, top, 1.4 * s, h);
  c.fillStyle = MOON; c.globalAlpha = near ? .55 : .4; c.fillRect(x + .2 * s, top + 1, .45 * s, h - 3 * s); c.globalAlpha = 1;
  c.strokeStyle = dark; c.lineWidth = 1.1 * s; c.beginPath(); c.moveTo(x, top + 1); c.quadraticCurveTo(x, top - 3.5 * s, x + 7 * s, top - 3.2 * s); c.stroke();
  c.fillStyle = dark; c.beginPath(); c.ellipse(x + 8.5 * s, top - 2.8 * s, 3.2 * s, 1.2 * s, .08, 0, 7); c.fill();
  c.fillStyle = '#ffe2a6'; c.beginPath(); c.ellipse(x + 8.6 * s, top - 2.1 * s, 2.3 * s, .55 * s, .08, 0, 7); c.fill();
}
function lampGlow(c: Ctx, x: number, y: number, h: number, s: number, pool: number) {
  const lx = x + 8.6 * s, ly = y - h - 2 * s;
  c.globalCompositeOperation = 'lighter';
  const cone = c.createLinearGradient(0, ly, 0, y + pool * .4); cone.addColorStop(0, 'rgba(255,196,120,.22)'); cone.addColorStop(1, 'rgba(255,196,120,0)');
  c.fillStyle = cone; c.beginPath(); c.moveTo(lx - 2 * s, ly); c.lineTo(lx + 2 * s, ly); c.lineTo(lx + 16 * s, y + pool * .4); c.lineTo(lx - 16 * s, y + pool * .4); c.fill();
  glow(c, lx, ly, 7 * s, 'rgba(255,214,150,A)', .75);
  c.save(); c.translate(lx, y + pool * .2); c.scale(1, .28); glow(c, 0, 0, 20 * s, 'rgba(255,184,108,A)', .35); c.restore();
  c.globalCompositeOperation = 'source-over';
}
function signal(c: Ctx, x: number, y: number, h: number, s: number, near: boolean, names: [string, string]) {
  const dark = near ? '#090a14' : '#1a1c36', top = y - h;
  c.fillStyle = dark; c.fillRect(x - 1.4 * s, y - 3 * s, 2.8 * s, 3 * s); c.fillRect(x - .8 * s, top, 1.6 * s, h);
  c.fillStyle = MOON; c.globalAlpha = .4; c.fillRect(x + .25 * s, top, .45 * s, h - 3 * s); c.globalAlpha = 1;
  // the mast arm reaching over the avenue, two heads hung from it
  line(c, dark, 1.3 * s, x, top + 2 * s, x + 26 * s, top + 1 * s);
  line(c, dark, .5 * s, x, top + 8 * s, x + 10 * s, top + 1.6 * s);
  for (const hx of [x + 13 * s, x + 23 * s]) {
    c.fillStyle = '#d8a51e'; c.fillRect(hx - 1.7 * s, top + 1.3 * s, 3.4 * s, 9 * s);
    c.strokeStyle = INK; c.lineWidth = .5 * s; c.strokeRect(hx - 1.7 * s, top + 1.3 * s, 3.4 * s, 9 * s);
    for (let k = 0; k < 3; k++) { c.fillStyle = k === 2 ? '#7dffb2' : '#2a2034'; c.beginPath(); c.arc(hx, top + 3 * s + k * 2.7 * s, 1 * s, 0, 7); c.fill(); }
  }
  // a walk signal on the pole: the orange hand
  c.fillStyle = INK; c.fillRect(x + .8 * s, top + 18 * s, 4 * s, 4 * s); c.fillStyle = '#ff9a3c'; c.beginPath(); c.arc(x + 2.8 * s, top + 20 * s, 1.1 * s, 0, 7); c.fill();
  // the green street-name blades
  c.font = `700 ${(1.9 * s).toFixed(2)}px Inter, "Arial Narrow", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = dark; c.fillRect(x - .4 * s, top - 7.4 * s, .8 * s, 7.6 * s);
  names.forEach((n, k) => {
    const bw = c.measureText(n).width + 2.4 * s, by = top - 2.6 * s - k * 3.2 * s, bx = x + (k ? -bw * .18 : bw * .18);
    c.fillStyle = '#1f6b47'; c.fillRect(bx - bw / 2, by - 1.3 * s, bw, 2.6 * s); c.strokeStyle = '#e9f5ee'; c.lineWidth = .3 * s; c.strokeRect(bx - bw / 2 + .4 * s, by - .9 * s, bw - .8 * s, 1.8 * s);
    c.fillStyle = '#f2fff6'; c.fillText(n, bx, by + .1 * s);
  });
}
function signalGlow(c: Ctx, x: number, y: number, h: number, s: number) {
  c.globalCompositeOperation = 'lighter';
  for (const hx of [x + 13 * s, x + 23 * s]) glow(c, hx, y - h + 8.4 * s, 4.5 * s, 'rgba(90,255,170,A)', .55);
  glow(c, x + 2.8 * s, y - h + 20 * s, 3 * s, 'rgba(255,150,60,A)', .5);
  c.globalCompositeOperation = 'source-over';
}


function build(w: number, px: number): Street {
  const u = nyUnit(w), r = random(2207), narrow = w < 760;
  const x0 = -170, x1 = w + 170, y0 = -80 * u, y1 = 160 * u, W = x1 - x0, H = y1 - y0;
  const cx = w / 2, sc = (y: number) => 1 + .0076 * y / u, P = (x: number, y: number) => cx + (x - cx) * sc(y);
  const corners = NY_STREET.L ? NY_STREET.corners.slice() : [w * (narrow ? .56 : .5)];
  const shops = NY_STREET.L ? NY_STREET.shops : [];
  const Y = { side: 11 * u, curb: 12.6 * u, park: 31 * u, yel: 53 * u, bus: 83 * u, road: 110 * u, near: 112 * u, nearEnd: 142 * u };
  const xw = corners[0] ?? w * .5;          // the corner where the block gives way to the waterfront
  const cw0 = xw + 5 * u, cw1 = xw + 23 * u; // the crosswalk, in far-curb units

  const back = canvas(W * px, H * px), c = back.getContext('2d')!;
  c.scale(px, px); c.translate(-x0, -y0);
  const quad = (col: string, xa: number, xb: number, ya: number, yb: number) => { c.fillStyle = col; c.beginPath(); c.moveTo(P(xa, ya), ya); c.lineTo(P(xb, ya), ya); c.lineTo(P(xb, yb), yb); c.lineTo(P(xa, yb), yb); c.fill(); };
  // the far sidewalk: concrete slabs, the building's dark foot
  c.fillStyle = '#3a3d68'; c.fillRect(x0, 0, W, Y.side);
  c.fillStyle = '#141730'; c.fillRect(x0, 0, W, 1.2 * u);
  c.strokeStyle = 'rgba(15,17,29,.35)'; c.lineWidth = .5;
  for (let x = x0 - 200; x < x1 + 200; x += 9 * u) { c.beginPath(); c.moveTo(P(x, 1.2 * u), 1.2 * u); c.lineTo(P(x, Y.side), Y.side); c.stroke(); }
  c.fillStyle = 'rgba(15,17,29,.35)'; c.fillRect(x0, 6 * u, W, .4);
  // the waterfront stretch past the corner: a railing along the river instead of shops
  const railFrom = xw + 30 * u, railTo = corners[1] ?? x1;
  if (railTo > railFrom) {
    c.fillStyle = INK; c.fillRect(railFrom, -6 * u, railTo - railFrom, .8 * u); c.fillRect(railFrom, -2.6 * u, railTo - railFrom, .5 * u);
    for (let x = railFrom; x < railTo; x += 4 * u) c.fillRect(x, -6 * u, .7 * u, 6.4 * u);
    c.fillStyle = MOON; c.globalAlpha = .5; c.fillRect(railFrom, -6.3 * u, railTo - railFrom, .4); c.globalAlpha = 1;
  }
  // the curb, the gutter
  c.fillStyle = '#8f8ac0'; c.fillRect(x0, Y.side - .8 * u, W, .8 * u);
  c.fillStyle = '#1a1c33'; c.fillRect(x0, Y.side, W, Y.curb - Y.side);
  // the asphalt: two tones of tar, patches, seams, manholes
  const asph = c.createLinearGradient(0, Y.curb, 0, Y.road); asph.addColorStop(0, '#282b52'); asph.addColorStop(1, '#1c1f3e');
  c.fillStyle = asph; c.fillRect(x0, Y.curb, W, Y.road - Y.curb);
  for (let k = 0; k < W / 30; k++) { const y = Y.curb + r() * (Y.road - Y.curb), s = sc(y); c.fillStyle = r() < .5 ? 'rgba(15,17,29,.16)' : 'rgba(120,116,180,.06)'; c.fillRect(x0 + r() * W, y, (8 + r() * 40) * u * s, (2 + r() * 5) * u * s * .6); }
  c.strokeStyle = 'rgba(10,11,22,.45)'; c.lineWidth = .6;
  for (let k = 0; k < W / 110; k++) { let x = x0 + r() * W, y = Y.curb + r() * (Y.road - Y.curb); c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (4 + r() * 8) * u * sc(y); y += (r() - .5) * 2.4 * u; c.lineTo(x, y); } c.stroke(); }
  for (let k = 0; k < W / 240; k++) {
    const my = Y.curb + (8 + r() * 85) * u, s = sc(my), mx = x0 + r() * W;
    c.fillStyle = '#15172d'; c.beginPath(); c.ellipse(mx, my, 4.4 * u * s, 1.3 * u * s, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(164,159,214,.35)'; c.lineWidth = .5; c.beginPath(); c.ellipse(mx, my, 3.4 * u * s, .9 * u * s, 0, 0, 7); c.stroke();
  }
  // lane paint, foreshortened: the parking line, white dashes, the double yellow, the terracotta bus lane
  c.fillStyle = 'rgba(233,228,250,.5)'; c.fillRect(x0, Y.park, W, .6 * u * sc(Y.park));
  const dashes = (y: number) => { const s = sc(y); for (let x = x0 - 400; x < x1 + 400; x += 24 * u) { if (x > cw0 - 12 * u && x < cw1 + 8 * u) continue; quad('rgba(233,228,250,.55)', x, x + 11 * u, y, y + .7 * u * s); } };
  dashes(Y.park + 11 * u);
  c.fillStyle = '#d9b23a'; c.fillRect(x0, Y.yel, W, .7 * u * sc(Y.yel)); c.fillRect(x0, Y.yel + 1.5 * u * sc(Y.yel), W, .7 * u * sc(Y.yel));
  dashes(Y.yel + 15 * u);
  c.fillStyle = 'rgba(233,228,250,.6)'; c.fillRect(x0, Y.bus - .9 * u, W, .8 * u * sc(Y.bus));
  c.fillStyle = 'rgba(170,64,60,.6)'; c.fillRect(x0, Y.bus, W, Y.road - Y.bus);
  c.save(); const busY = (Y.bus + Y.road) / 2, bs = sc(busY);
  c.font = `800 ${(8 * u * bs).toFixed(2)}px Inter, "Arial Narrow", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(240,236,255,.4)';
  for (let x = narrow ? w * .3 : w * .22; x < x1; x += (narrow ? 600 : 700) * u) if (Math.abs(x - P(xw, busY)) > 90 * u) { c.save(); c.translate(x, busY); c.scale(1, .4); c.fillText('BUS ONLY', 0, 0); c.restore(); }
  c.restore();
  // the crosswalk: ladder bars across the avenue, widening toward us; stop lines either side
  for (let y = Y.curb + 1.4 * u; y < Y.road - 1.6 * u; y += 4.4 * u * sc(y)) quad('rgba(240,236,255,.74)', cw0, cw1, y, y + 2.3 * u * sc(y));
  quad('rgba(240,236,255,.6)', cw1 + 5 * u, cw1 + 6.2 * u, Y.curb + .8 * u, Y.yel - .5 * u);
  quad('rgba(240,236,255,.6)', cw0 - 6.2 * u, cw0 - 5 * u, Y.yel + 2.6 * u, Y.road - .8 * u);
  quad('#d9b23a', cw0 + 2 * u, cw1 - 2 * u, Y.side - 2.4 * u, Y.side - .8 * u);
  // the near curb and sidewalk
  c.fillStyle = '#8f8ac0'; c.fillRect(x0, Y.road, W, .9 * u);
  c.fillStyle = '#5d6092'; c.fillRect(x0, Y.road + .9 * u, W, Y.near - Y.road - .9 * u);
  const ns = c.createLinearGradient(0, Y.near, 0, Y.nearEnd); ns.addColorStop(0, '#30335c'); ns.addColorStop(1, '#1f2242');
  c.fillStyle = ns; c.fillRect(x0, Y.near, W, Y.nearEnd - Y.near);
  quad('#d9b23a', cw0 + 2 * u, cw1 - 2 * u, Y.near + .4 * u, Y.near + 2.4 * u);
  c.strokeStyle = 'rgba(15,17,29,.4)'; c.lineWidth = .6;
  for (let x = x0 - 300; x < x1 + 300; x += 11 * u) { c.beginPath(); c.moveTo(P(x, Y.near), Y.near); c.lineTo(P(x, Y.nearEnd), Y.nearEnd); c.stroke(); }
  c.fillStyle = 'rgba(15,17,29,.4)'; c.fillRect(x0, Y.near + 13 * u, W, .6);
  const nb = c.createLinearGradient(0, Y.nearEnd, 0, y1); nb.addColorStop(0, '#141730'); nb.addColorStop(1, INK);
  c.fillStyle = nb; c.fillRect(x0, Y.nearEnd, W, y1 - Y.nearEnd);

  // light: each lit shop throws a warm wedge across the sidewalk and a long smear down the wet street
  c.globalCompositeOperation = 'lighter';
  for (const s of shops) {
    if (!s.lit) continue;
    const m = s.col.match(/^#(..)(..)(..)$/); const rgb = m ? [1, 2, 3].map((i) => parseInt(m[i], 16)).join(',') : '255,200,140';
    const sp = c.createLinearGradient(0, 0, 0, Y.side); sp.addColorStop(0, `rgba(${rgb},.42)`); sp.addColorStop(1, `rgba(${rgb},.08)`);
    c.fillStyle = sp; c.beginPath(); c.moveTo(s.x + 2 * u, 0); c.lineTo(s.x + s.w - 2 * u, 0); c.lineTo(P(s.x + s.w + 4 * u, Y.side), Y.side); c.lineTo(P(s.x - 4 * u, Y.side), Y.side); c.fill();
    for (let k = 0; k < 3; k++) {
      const sx = s.x + s.w * (.2 + r() * .6), sw = (1.2 + r() * 2.2) * u, len = (16 + r() * 22) * u;
      const g = c.createLinearGradient(0, Y.curb, 0, Y.curb + len); g.addColorStop(0, `rgba(${rgb},.13)`); g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g; c.beginPath(); c.moveTo(P(sx, Y.curb), Y.curb); c.lineTo(P(sx + sw, Y.curb), Y.curb); c.lineTo(P(sx + sw, Y.curb + len), Y.curb + len); c.lineTo(P(sx, Y.curb + len), Y.curb + len); c.fill();
    }
  }
  c.globalCompositeOperation = 'source-over';

  // furniture on the far sidewalk: lamps, hydrants, trash baskets, newspaper boxes; the far signal
  const fs = sc(Y.side);
  const farLamps: number[] = [];
  for (let x = x0 + 60 + r() * 60; x < x1; x += (150 + r() * 60) * u) if (Math.abs(x - xw) > 40 * u) farLamps.push(x);
  for (const x of farLamps) lamp(c, P(x, Y.side), Y.side - 1.5 * u, 46 * u, u * fs, false);
  for (let x = x0 + r() * 80; x < x1; x += (70 + r() * 90) * u) {
    if (Math.abs(x - xw - 14 * u) < 24 * u || (x > railFrom && x < railTo)) continue;
    const k = r(), y = Y.side - 1.6 * u, q = u * fs; x = P(x, y);
    if (k < .33) { c.fillStyle = '#b8b4dc'; c.fillRect(x - 1.2 * q, y - 4 * q, 2.4 * q, 4 * q); c.fillRect(x - 1.8 * q, y - 3 * q, 3.6 * q, 1 * q); c.fillStyle = '#e9e4ff'; c.fillRect(x - 1.2 * q, y - 4.6 * q, 2.4 * q, .8 * q); }
    else if (k < .66) { c.fillStyle = '#2f5a48'; c.fillRect(x - 2 * q, y - 5.4 * q, 4 * q, 5.4 * q); c.strokeStyle = INK; c.lineWidth = .35; for (let j = 0; j < 4; j++) { c.beginPath(); c.moveTo(x - 2 * q + j * 1.3 * q, y - 5.4 * q); c.lineTo(x - 2 * q + j * 1.3 * q, y); c.stroke(); } }
    else { for (const [j, col] of [[0, '#3a5cc8'], [1, '#c83a4a'], [2, '#e2b23a']] as const) { c.fillStyle = col; c.fillRect(x + j * 3.6 * q, y - 6 * q, 3.2 * q, 6 * q); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x + j * 3.6 * q + .5 * q, y - 5.2 * q, 2.2 * q, 1.6 * q); } }
  }
  if (corners.length) signal(c, P(xw - 2 * u, Y.side), Y.side - 1.5 * u, 44 * u, u * fs, false, ['WATER ST', 'DOVER ST']);
  for (const x of farLamps) lampGlow(c, P(x, Y.side), Y.side - 1.5 * u, 46 * u, u * fs, 30 * u);
  if (corners.length) signalGlow(c, P(xw - 2 * u, Y.side), Y.side - 1.5 * u, 44 * u, u * fs);

  // the parking lane: cars at the curb, dark, nose to tail; and a Con Ed stack venting
  const parked: Kind[] = ['sedan', 'suv', 'town', 'sedan', 'vic', 'sedan', 'suv', 'camry'];
  const palList = Object.values(PALS);
  const ps = sc(Y.park - 2 * u), pg = Y.park - 2.4 * u;
  const stackX = w * (narrow ? .2 : .3);
  for (let x = x0 + r() * 60; x < x1;) {
    const kind = parked[Math.floor(r() * parked.length)], d = carDef(kind, kind === 'vic' || kind === 'camry' ? YELLOW : palList[Math.floor(r() * palList.length)]);
    const len = d.L * u * ps, cwx0 = P(cw0, pg), cwx1 = P(cw1, pg);
    if ((x + len > cwx0 - 22 * u && x < cwx1 + 10 * u) || (x + len > stackX - 18 * u && x < stackX + 18 * u)) { x += 30 * u; continue; }
    if (r() < .25) { x += (20 + r() * 30) * u; continue; }
    const flip = r() < .5;
    c.save(); c.translate(flip ? x + len : x, pg); c.scale(u * ps * (flip ? -1 : 1), u * ps); paintBody(c, d); c.restore();
    c.fillStyle = 'rgba(15,17,29,.2)'; c.fillRect(x, pg - d.H * u * ps, len, d.H * u * ps);
    x += len + (3 + r() * 6) * u;
  }
  {
    const s = ps * u, sx = stackX, sy = pg, sh = 20 * s, sw = 4.6 * s;
    c.fillStyle = 'rgba(6,7,18,.5)'; c.beginPath(); c.ellipse(sx, sy + .5, 9 * s, 1.4 * s, 0, 0, 7); c.fill();
    c.fillStyle = '#ff7a2e'; c.beginPath(); c.moveTo(sx - 5.5 * s, sy); c.lineTo(sx + 5.5 * s, sy); c.lineTo(sx + sw / 2, sy - 4 * s); c.lineTo(sx - sw / 2, sy - 4 * s); c.fill();
    for (let k = 0; k < 5; k++) { const yy = sy - 4 * s - (k + 1) * (sh - 4 * s) / 5; c.fillStyle = k % 2 ? '#f4f0ff' : '#ff7a2e'; c.fillRect(sx - sw / 2, yy, sw, (sh - 4 * s) / 5 + .2); }
    c.fillStyle = 'rgba(160,50,20,.55)'; c.fillRect(sx + sw * .15, sy - sh, sw * .35, sh - 4 * s);
    c.fillStyle = '#ffd2b0'; c.fillRect(sx - sw / 2, sy - sh, .8 * s, sh - 4 * s);
    c.fillStyle = '#ff7a2e'; c.beginPath(); c.moveTo(sx - sw / 2, sy - sh); c.lineTo(sx + sw / 2, sy - sh); c.lineTo(sx + sw * .8, sy - sh - 2.4 * s); c.lineTo(sx - sw * .8, sy - sh - 2.4 * s); c.fill();
    c.strokeStyle = INK; c.lineWidth = .7; c.strokeRect(sx - sw / 2, sy - sh, sw, sh - 4 * s);
    c.beginPath(); c.moveTo(sx - sw / 2, sy - sh); c.lineTo(sx - sw * .8, sy - sh - 2.4 * s); c.lineTo(sx + sw * .8, sy - sh - 2.4 * s); c.lineTo(sx + sw / 2, sy - sh); c.stroke();
    for (const cx2 of [sx - 9 * s, sx + 9 * s]) { c.fillStyle = '#ff7a2e'; c.beginPath(); c.moveTo(cx2 - 1.6 * s, sy + .4 * s); c.lineTo(cx2 + 1.6 * s, sy + .4 * s); c.lineTo(cx2, sy - 4.5 * s); c.fill(); c.fillStyle = '#f4f0ff'; c.fillRect(cx2 - .8 * s, sy - 2.4 * s, 1.6 * s, .8 * s); c.strokeStyle = INK; c.lineWidth = .4; c.stroke(); }
  }
  // grates in the far sidewalk and the near one, lit from the subway below
  const grate = (g: CanvasRenderingContext2D, gx: number, gy: number, s: number) => {
    g.globalCompositeOperation = 'lighter'; g.save(); g.translate(gx, gy); g.scale(1, .35); glow(g, 0, 0, 16 * s, 'rgba(255,170,90,A)', .4); g.restore(); g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#ffb86c'; g.fillRect(gx - 7 * s, gy - 1.2 * s, 14 * s, 2.4 * s);
    g.fillStyle = INK; for (let k = 0; k <= 14; k += 1.4) g.fillRect(gx - 7 * s + k * s, gy - 1.2 * s, .55 * s, 2.4 * s);
    g.strokeStyle = INK; g.lineWidth = .5; g.strokeRect(gx - 7 * s, gy - 1.2 * s, 14 * s, 2.4 * s);
  };
  const farGrate = w * (narrow ? .82 : .09), nearGrate = w * (narrow ? .42 : .86), ngY = Y.near + 6 * u;
  grate(c, farGrate, 6.4 * u, u * fs); grate(c, nearGrate, ngY, u * sc(ngY));
  if (!narrow) grate(c, w * .62, ngY, u * sc(ngY));

  // ---- the near side, over the traffic: tall lamps, the signal's twin, a subway stair with its green globes
  const front = canvas(W * px, H * px), f = front.getContext('2d')!;
  f.scale(px, px); f.translate(-x0, -y0);
  const nyG = Y.near + 14 * u, nsc = sc(nyG), nq = u * nsc;
  {
    const subX = w * (narrow ? .7 : .24), sw = 18 * nq, sx = subX - sw / 2, sy = Y.near + 4 * u;
    f.globalCompositeOperation = 'lighter'; f.save(); f.translate(subX, sy + 6 * nq); f.scale(1, .4); glow(f, 0, 0, 22 * nq, 'rgba(210,255,230,A)', .25); f.restore(); f.globalCompositeOperation = 'source-over';
    const gm = f.createLinearGradient(0, sy, 0, sy + 12 * nq); gm.addColorStop(0, '#0c0e1c'); gm.addColorStop(1, '#cfe9e0');
    f.fillStyle = gm; f.fillRect(sx, sy, sw, 12 * nq);
    f.fillStyle = 'rgba(15,17,29,.6)'; for (let k = 1; k < 8; k++) f.fillRect(sx, sy + k * 1.5 * nq, sw, .5 * nq);
    f.fillStyle = INK; f.fillRect(sx - 1 * nq, sy - 6 * nq, 1 * nq, 18 * nq); f.fillRect(sx + sw, sy - 6 * nq, 1 * nq, 18 * nq); f.fillRect(sx - 1 * nq, sy - 6 * nq, sw + 2 * nq, .8 * nq);
    for (let x = sx; x < sx + sw; x += 1.8 * nq) f.fillRect(x, sy - 6 * nq, .4 * nq, 6 * nq);
    f.fillStyle = MOON; f.globalAlpha = .6; f.fillRect(sx - 1 * nq, sy - 6.3 * nq, sw + 2 * nq, .5); f.globalAlpha = 1;
    for (const gx of [sx - .5 * nq, sx + sw + .5 * nq]) {
      f.fillStyle = INK; f.fillRect(gx - .5 * nq, sy - 15 * nq, 1 * nq, 9 * nq);
      f.globalCompositeOperation = 'lighter'; glow(f, gx, sy - 16.5 * nq, 7 * nq, 'rgba(80,250,140,A)', .55); f.globalCompositeOperation = 'source-over';
      f.fillStyle = '#6dffa6'; f.beginPath(); f.arc(gx, sy - 16.5 * nq, 2 * nq, 0, 7); f.fill();
      f.fillStyle = '#e8fff0'; f.beginPath(); f.arc(gx - .6 * nq, sy - 17.1 * nq, .7 * nq, 0, 7); f.fill();
      f.strokeStyle = INK; f.lineWidth = .6; f.beginPath(); f.arc(gx, sy - 16.5 * nq, 2 * nq, 0, 7); f.stroke();
    }
  }
  const nearLamps = narrow ? [w * .1] : [w * .07, w * .93];
  for (const x of nearLamps) lamp(f, x, nyG, 52 * u, nq, true);
  for (const x of nearLamps) lampGlow(f, x, nyG, 52 * u, nq, 12 * u);
  if (corners.length) { const sx = P(cw1 + 10 * u, nyG); signal(f, sx, nyG, 50 * u, nq, true, ['DOVER ST', 'WATER ST']); signalGlow(f, sx, nyG, 50 * u, nq); }
  { const mx = w * (narrow ? .9 : .56), my = nyG;
    f.fillStyle = '#2a4aa8'; f.fillRect(mx - 3 * nq, my - 9 * nq, 6 * nq, 8 * nq); f.beginPath(); f.ellipse(mx, my - 9 * nq, 3 * nq, 1.6 * nq, 0, Math.PI, 0); f.fill();
    f.fillStyle = '#4d74e0'; f.fillRect(mx - 3 * nq, my - 9 * nq, 1 * nq, 8 * nq); f.fillStyle = INK; f.fillRect(mx - 2.6 * nq, my - 1 * nq, 1 * nq, 1.4 * nq); f.fillRect(mx + 1.6 * nq, my - 1 * nq, 1 * nq, 1.4 * nq);
    f.strokeStyle = INK; f.lineWidth = .6; f.strokeRect(mx - 3 * nq, my - 9 * nq, 6 * nq, 8 * nq); }

  // ---- traffic, lane by lane, in screen space: each lane scaled and sped up by its nearness
  const mixes: Kind[] = ['vic', 'vic', 'camry', 'camry', 'van', 'town', 'suv', 'sedan', 'sedan', 'truck', 'vic', 'camry'];
  const sprites = new Map<string, Sprite>();
  const sprite = (kind: Kind, palName: string, s: number) => { const k = kind + palName; if (!sprites.has(k)) sprites.set(k, makeSprite(kind, palName === 'yellow' ? YELLOW : PALS[palName], px * u * 1.9)); return sprites.get(k)!; };
  const palNames = Object.keys(PALS);
  const lanes: Lane[] = [[50, -1, 46], [78, 1, 54], [106, 1, 30]].map(([gy, dir, sp]) => ({ y: gy * u, dir: dir as 1 | -1, sp: sp * u * sc(gy * u), s: sc(gy * u), cars: [], span: 0 }));
  lanes.forEach((ln, li) => {
    let at = 0;
    while (at < W + 260) {
      let kind: Kind = li === 2 ? (r() < .5 ? 'bus' : r() < .5 ? 'vic' : 'camry') : mixes[Math.floor(r() * mixes.length)];
      if (li === 2 && ln.cars.length && ln.cars[ln.cars.length - 1].sp.d.kind === 'bus' && kind === 'bus') kind = 'vic';
      const cab = kind === 'vic' || kind === 'camry' || kind === 'van';
      const pal = cab ? 'yellow' : kind === 'bus' || kind === 'truck' ? 'white' : kind === 'town' || kind === 'suv' ? (r() < .8 ? 'black' : 'silver') : palNames[Math.floor(r() * palNames.length)];
      const sp = sprite(kind, pal, ln.s);
      ln.cars.push({ sp, at });
      at += (sp.d.L * u + (li === 2 ? 50 + r() * 150 : 22 + r() * 80) * u) * ln.s;
    }
    ln.span = at;
  });
  const vents: Vent[] = [
    { x: stackX, y: pg - 22 * ps * u, kind: 2, after: 0, s: ps },
    { x: farGrate, y: 6 * u, kind: 0, after: 0, s: fs },
    { x: w * (narrow ? .46 : .7), y: 46 * u, kind: 1, after: 1, s: sc(46 * u) },
    { x: nearGrate, y: ngY, kind: 0, after: 3, s: sc(ngY) },
  ];
  const walkers: Walker[] = [];
  const coats = ['#5b4a7a', '#3c5a7a', '#7a3a4a', '#2b2f52', '#8a6a3a', '#1f2a3a', '#6a2c5a', '#40604e'];
  for (let k = 0; k < W / 70; k++) { const y = (4 + r() * 6) * u; walkers.push({ x: x0 + r() * W, y, dir: r() < .5 ? -1 : 1, sp: (5 + r() * 5) * u * sc(y), s: u * sc(y) * (.95 + r() * .12), col: coats[Math.floor(r() * coats.length)], ph: r() * 6, front: false }); }
  for (let k = 0; k < W / 160; k++) { const y = Y.near + (7 + r() * 20) * u; walkers.push({ x: x0 + r() * W, y, dir: r() < .5 ? -1 : 1, sp: (5 + r() * 5) * u * sc(y), s: u * sc(y) * (.95 + r() * .1), col: coats[Math.floor(r() * coats.length)], ph: r() * 6, front: true }); }
  walkers.sort((a, b) => a.y - b.y);
  return { key: '', back, front, x0, y0, W, H, lanes, u, vents, walkers };
}

// ---------- steam ----------
function makePuffs() {
  const out: HTMLCanvasElement[] = [];
  for (let v = 0; v < 3; v++) {
    const S = 128, cv = canvas(S, S), g = cv.getContext('2d')!, r = random(91 + v * 13);
    const lobes: [number, number, number][] = [[64, 70, 40]];
    for (let k = 0; k < 4; k++) { const a = r() * 7; lobes.push([64 + Math.cos(a) * 20, 64 + Math.sin(a) * 16, 20 + r() * 14]); }
    // soft halo, then a crisper cel body, then the lit crown, then the cool shadow side
    for (const [x, y, rr] of lobes) { const gr = g.createRadialGradient(x, y, 0, x, y, rr * 1.3); gr.addColorStop(0, 'rgba(222,214,250,.5)'); gr.addColorStop(.7, 'rgba(206,196,244,.22)'); gr.addColorStop(1, 'rgba(206,196,244,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
    g.fillStyle = 'rgba(232,226,255,.3)'; g.beginPath(); for (const [x, y, rr] of lobes) { g.moveTo(x + rr * .78, y); g.arc(x, y, rr * .78, 0, 7); } g.fill();
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,170,220,.22)'; g.beginPath(); for (const [x, y, rr] of lobes) { g.moveTo(x + rr * .8 - 4, y - 4); g.arc(x - 4, y - 4, rr * .8, 0, 7); } g.rect(0, 0, S, S); g.fill('evenodd'); g.restore();
    for (const [x, y, rr] of lobes) { const gr = g.createRadialGradient(x - rr * .3, y - rr * .35, 0, x - rr * .3, y - rr * .35, rr * .7); gr.addColorStop(0, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
    for (const [x, y, rr] of lobes) { const gr = g.createRadialGradient(x + rr * .35, y + rr * .3, 0, x + rr * .35, y + rr * .3, rr * .8); gr.addColorStop(0, 'rgba(110,100,170,.22)'); gr.addColorStop(1, 'rgba(110,100,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
    out.push(cv);
  }
  // the warm version, underlit by the grate
  const wv = canvas(128, 128), g = wv.getContext('2d')!;
  g.drawImage(out[0], 0, 0); g.globalCompositeOperation = 'source-atop';
  const gr = g.createLinearGradient(0, 20, 0, 120); gr.addColorStop(0, 'rgba(255,200,140,0)'); gr.addColorStop(1, 'rgba(255,160,90,.75)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  out.push(wv);
  return out;
}
function plume(c: Ctx, v: { x: number; y: number; kind: number }, t: number, u: number, a0: number, vi: number) {
  const P = puffs!, n = v.kind === 2 ? 20 : 16, rise = (v.kind === 2 ? 150 : v.kind === 1 ? 105 : 120) * u, period = v.kind === 2 ? 3.6 : 4.4;
  for (let k = 0; k < n; k++) {
    const life = ((t / period + k / n + vi * .31) % 1 + 1) % 1;
    const lift = 1 - Math.pow(1 - life, 1.6);
    const y = v.y - rise * lift;
    const x = v.x + 30 * u * Math.pow(life, 1.5) + Math.sin(life * 4 + k * 1.9 + t * .5) * 5 * u * life;
    const sz = (v.kind === 2 ? 9 : 11) * u + 72 * u * Math.pow(life, .7);
    const a = a0 * (v.kind === 2 ? 1 : .85) * smooth(0, .1, life) * Math.pow(1 - life, 1.15);
    if (a < .01) continue;
    c.globalAlpha = a * (1 - smooth(.1, .5, life) * .9) ; c.drawImage(P[3], x - sz / 2, y - sz / 2, sz, sz * .9);
    c.globalAlpha = a * smooth(.05, .4, life); c.drawImage(P[(k + vi) % 3], x - sz / 2, y - sz / 2, sz, sz * .9);
  }
}

function walker(c: Ctx, w: Walker, t: number, span: number, x0: number) {
  const x = x0 + ((((w.x - x0) + w.dir * w.sp * t) % span) + span) % span, s = w.s, ph = t * 7 * (w.sp / (7 * s)) + w.ph;
  const sw = Math.sin(ph) * 1.6 * s, y = w.y, bob = Math.abs(Math.cos(ph)) * .25 * s;
  c.lineCap = 'round';
  line(c, INK, .9 * s, x, y - 4.2 * s - bob, x + sw, y); line(c, INK, .9 * s, x, y - 4.2 * s - bob, x - sw, y);
  c.fillStyle = w.col; c.beginPath(); c.moveTo(x - 1.5 * s, y - 3.6 * s - bob); c.lineTo(x + 1.5 * s, y - 3.6 * s - bob); c.lineTo(x + 1.1 * s, y - 8 * s - bob); c.lineTo(x - 1.1 * s, y - 8 * s - bob); c.fill();
  c.fillStyle = '#ffcf9a'; c.globalAlpha *= .7; c.fillRect(x + (w.dir > 0 ? .7 : -1.1) * s, y - 7.9 * s - bob, .4 * s, 4 * s); c.globalAlpha /= .7;
  c.fillStyle = '#20172a'; c.beginPath(); c.arc(x, y - 9 * s - bob, 1.05 * s, 0, 7); c.fill();
  c.strokeStyle = INK; c.lineWidth = .3 * s; c.beginPath(); c.moveTo(x - 1.5 * s, y - 3.6 * s - bob); c.lineTo(x + 1.5 * s, y - 3.6 * s - bob); c.lineTo(x + 1.1 * s, y - 8 * s - bob); c.lineTo(x - 1.1 * s, y - 8 * s - bob); c.closePath(); c.stroke();
}

// B: the near block's base on the frame; approach and drift: the atlas's own scale and sideways slide for that plate.
// B: the near block's base on the frame; approach and drift: the atlas's own scale and sideways slide for that plate.
export function drawNYStreet(c: Ctx, w: number, B: number, approach: number, drift: number, t: number) {
  if (B > 1000) return;
  const m = c.getTransform(), px = Math.min(3, Math.max(1, Math.hypot(m.a, m.b) * approach));
  const key = `${Math.round(w)}/${px.toFixed(2)}/${NY_STREET.L}/${NY_STREET.corners.join(',')}/${NY_STREET.shops.length}`;
  if (!cache || cache.key !== key) { cache = build(w, px); cache.key = key; }
  if (!puffs) puffs = makePuffs();
  const S = cache, u = S.u, a0 = c.globalAlpha;
  c.save();
  c.translate(w / 2, B); c.scale(approach, approach); c.translate(-w / 2 + drift, 0);
  c.fillStyle = INK; c.fillRect(S.x0, S.y0 + S.H - 2, S.W, 1200);
  c.drawImage(S.back, S.x0, S.y0, S.W, S.H);
  const lx0 = S.x0 - 40, lspan = S.W + 80;
  const drawLane = (ln: Lane) => {
    for (const car of ln.cars) {
      const sp = car.sp, d = sp.d, k = u * ln.s, len = d.L * k;
      const pos = (((car.at + ln.dir * ln.sp * t) % ln.span) + ln.span) % ln.span;
      const x = S.x0 - 120 + pos;
      if (x > S.x0 + S.W + 10 || x + len < S.x0 - 10) continue;
      const bob = Math.sin(t * 9 + car.at) * .1;
      c.save(); c.translate(ln.dir > 0 ? x : x + len, ln.y); c.scale(ln.dir * k, k); c.translate(0, bob);
      // a smear frame trailing it, then the car, then what it shines
      c.globalAlpha = a0 * .14; c.drawImage(sp.body, -PAD - 2.2, -d.H - PAD, d.L + PAD * 2, d.H + PAD * 2);
      c.globalAlpha = a0; c.drawImage(sp.body, -PAD, -d.H - PAD, d.L + PAD * 2, d.H + PAD * 2);
      c.globalCompositeOperation = 'lighter';
      c.drawImage(sp.glow, -6, -d.H - 4, d.L * 2.1 + 20, d.H + 12);
      const tl = c.createLinearGradient(0, 0, -24, 0); tl.addColorStop(0, 'rgba(255,60,90,.5)'); tl.addColorStop(1, 'rgba(255,60,90,0)');
      c.fillStyle = tl; c.fillRect(-24, -d.tail - .3, 24, .6);
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = 'rgba(164,159,214,.3)'; c.fillRect(-15, -d.H * .32, 10, .25); c.fillRect(-11, -d.H * .62, 7, .25);
      c.restore();
    }
  };
  const vent = (after: number) => { S.vents.forEach((v, vi) => { if (v.after === after) plume(c, v, t, u * v.s, a0, vi); }); c.globalAlpha = a0; };
  c.globalAlpha = a0;
  for (const wk of S.walkers) if (!wk.front) walker(c, wk, t, lspan, lx0);
  vent(0);
  drawLane(S.lanes[0]); vent(1);
  drawLane(S.lanes[1]); drawLane(S.lanes[2]);
  c.globalAlpha = a0;
  for (const wk of S.walkers) if (wk.front) walker(c, wk, t, lspan, lx0);
  c.drawImage(S.front, S.x0, S.y0, S.W, S.H);
  vent(3);
  c.restore();
  c.globalAlpha = a0;
}
