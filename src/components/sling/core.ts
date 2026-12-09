// Shared bits for the three city prototypes (/proto/sling, /proto/platformer, /proto/world):
// the site's palette, the little David from the Library game (drawHero) with a cold rim in the
// logo's lavender, the stone he carries as the one light, the city review card, Goliath, dust,
// and a few synthesized sounds. Code-drawn, 2D canvas, 1280x720 logical.
import { Hero, drawHero, clamp, lerp, smooth, easeOut, rgba, mixHex, rng } from './libgame-core';
import type { City } from '../../data/cities';

export { Hero, clamp, lerp, smooth, easeOut, rgba, mixHex, rng };
export type C = CanvasRenderingContext2D;
export const W = 1280, H = 720, DT = 1 / 60;

// The site's colours: the logo's lavender sling, pink bands and white stone, on the site's navy.
export const PAL = {
  bg: '#0F111D', line: '#1A1D2E', deep: '#151829', haze: '#262a42', fogLight: '#3a3f5e', comment: '#6272A4',
  purple: '#B39DFF', pink: '#FF79C6', fg: '#F8F8F2', grey: '#9b9aa8', sil: '#07080d', ink: '#0a0b13',
};
export const SERIF = '"Crimson Text", Georgia, serif';
export const SANS = 'Inter, system-ui, sans-serif';

// ── input ───────────────────────────────────────────────────────────────────────────────
export interface Ptr { id: number; x: number; y: number; x0: number; y0: number; fresh: boolean; touch: boolean }
export interface InputState {
  keys: Set<string>;          // held
  pressed: Set<string>;       // went down this step
  ptrs: Ptr[];                // pointers down now (logical coords)
  released: Ptr[];            // pointers that came up this step
  touch: boolean;             // the last input was a finger
  hover: [number, number] | null;
}
export const emptyInput = (): InputState => ({ keys: new Set(), pressed: new Set(), ptrs: [], released: [], touch: false, hover: null });
export const anyPress = (i: InputState) => i.pressed.size > 0 || i.ptrs.some((p) => p.fresh);

export interface ProtoGame {
  demo: boolean;
  /** Sounds to play this step: the shell drains it. */
  sfx: string[];
  step(dt: number, inp: InputState): void;
  draw(c: C): void;
  state(): unknown;
  /** A link the game wants to open (a door, the end card). */
  nav?: string | null;
}

// ── the figure ──────────────────────────────────────────────────────────────────────────
let off: HTMLCanvasElement | null = null, tint: HTMLCanvasElement | null = null;
const OS = 220, OX = 110, OY = 150, OK = 2;   // offscreen size, feet at (OX, OY), drawn at 2x
/** David as in the Library (curls, tunic), a near-black figure with a thin cold rim toward the light. */
export function drawDavid(c: C, h: Hero, t: number, rim = PAL.purple, rimA = 0.6, lx = -1, ly = -1) {
  if (!off) { off = document.createElement('canvas'); off.width = off.height = OS * OK; tint = document.createElement('canvas'); tint.width = tint.height = OS * OK; }
  const o = off.getContext('2d')!, tc = tint!.getContext('2d')!;
  o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, OS * OK, OS * OK); o.setTransform(OK, 0, 0, OK, 0, 0);
  const x = h.x, y = h.y, em = h.ember; h.x = OX; h.y = OY; h.ember = 0;
  drawHero(o, h, t);
  h.x = x; h.y = y; h.ember = em;
  tc.setTransform(1, 0, 0, 1, 0, 0); tc.globalCompositeOperation = 'source-over'; tc.clearRect(0, 0, OS * OK, OS * OK);
  tc.drawImage(off, 0, 0); tc.globalCompositeOperation = 'source-in'; tc.fillStyle = rim; tc.fillRect(0, 0, OS * OK, OS * OK);
  const d = 1.3;
  c.save();
  c.globalAlpha = rimA; c.drawImage(tint!, x - OX + lx * d, y - OY + ly * d, OS, OS);
  c.globalAlpha = 1; c.drawImage(off, x - OX, y - OY, OS, OS);
  c.restore();
}

export function glow(c: C, x: number, y: number, r: number, col: string, a: number) {
  if (a <= 0.001 || r <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(0.3, rgba(col, a * 0.4)); g.addColorStop(1, rgba(col, 0));
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
/** The stone: the logo's white stone, glowing, with the bands' pink in its halo. */
export function drawStone(c: C, x: number, y: number, t: number, k = 1, big = 1) {
  const fl = 0.92 + 0.08 * Math.sin(t * 9.3) * Math.sin(t * 3.1 + 1);
  glow(c, x, y, 150 * big, PAL.purple, 0.12 * k * fl);
  glow(c, x, y, 40 * big, PAL.pink, 0.32 * k * fl);
  glow(c, x, y, 8 * big, '#ffffff', 0.95 * k);
  c.fillStyle = rgba('#fffdf6', Math.min(1, k)); c.beginPath(); c.arc(x, y, 2.2 * big, 0, Math.PI * 2); c.fill();
}
/** Where the stone sits in his hand. */
export const stoneAt = (h: Hero): [number, number] => h.emberPos();

// ── particles ───────────────────────────────────────────────────────────────────────────
export interface Part { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; col: string; g: number; add: boolean }
export class Parts {
  list: Part[] = [];
  r = rng(7);
  dust(x: number, y: number, n: number, sp = 120, col: string = PAL.comment, up = 1) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (this.r() - 0.5) * 2.6 * up;
      const s = sp * (0.3 + this.r() * 0.7);
      this.list.push({ x: x + (this.r() - 0.5) * 10, y, vx: Math.cos(a) * s * 1.4, vy: Math.sin(a) * s * 0.5, life: 0, max: 0.4 + this.r() * 0.5, r: 1.5 + this.r() * 2.5, col, g: 120, add: false });
    }
  }
  spark(x: number, y: number, n: number, sp = 160, col: string = PAL.pink) {
    for (let i = 0; i < n; i++) {
      const a = this.r() * Math.PI * 2, s = sp * (0.3 + this.r() * 0.7);
      this.list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: 0.35 + this.r() * 0.45, r: 1 + this.r() * 1.6, col, g: 60, add: true });
    }
  }
  step(dt: number) {
    for (const p of this.list) { p.life += dt; p.vy += p.g * dt; p.vx *= 1 - 3 * dt; p.vy *= 1 - 1.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.list = this.list.filter((p) => p.life < p.max);
  }
  draw(c: C) {
    for (const p of this.list) {
      const u = 1 - p.life / p.max;
      if (p.add) glow(c, p.x, p.y, p.r * 4, p.col, 0.6 * u);
      else { c.fillStyle = rgba(p.col, 0.45 * u); c.beginPath(); c.arc(p.x, p.y, p.r * (0.6 + 0.6 * (1 - u)), 0, Math.PI * 2); c.fill(); }
    }
  }
}

// ── text ────────────────────────────────────────────────────────────────────────────────
export function wrap(c: C, text: string, maxW: number): string[] {
  const words = text.split(/\s+/), lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
function spaced(c: C, s: string, x: number, y: number, sp: number) {
  // letter-spaced small caps labels (canvas letterSpacing isn't everywhere)
  let cx = x;
  for (const ch of Array.from(s)) { c.fillText(ch, cx, y); cx += c.measureText(ch).width + sp; }
  return cx - x;
}
/** Five small stones, filled to the rating. */
export function drawRating(c: C, x: number, y: number, rating: number, a = 1) {
  for (let i = 0; i < 5; i++) {
    const cx = x + i * 17, f = clamp(rating - i);
    c.strokeStyle = rgba(PAL.purple, 0.5 * a); c.lineWidth = 1; c.beginPath(); c.arc(cx, y, 5.2, 0, Math.PI * 2); c.stroke();
    if (f > 0) {
      c.save(); c.beginPath(); c.rect(cx - 6, y - 6, 12 * f, 12); c.clip();
      c.fillStyle = rgba(PAL.fg, 0.95 * a); c.beginPath(); c.arc(cx, y, 5.2, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  }
  c.font = `500 13px ${SANS}`; c.fillStyle = rgba(PAL.grey, a); c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(rating.toFixed(1), x + 5 * 17 + 4, y + 0.5);
}

/**
 * The review card that opens each city: its name, where it is, his rating and his review in his own
 * words. `u` is how far it has come in (0..1), `out` how far it has gone (0..1). `bg` draws behind it
 * (the city's skyline, faint) when given.
 */
export function drawCard(c: C, city: City, n: number, total: number, u: number, out: number, t: number, hint: string, bg?: (c: C, a: number) => void) {
  const a = easeOut(u) * (1 - smooth(0, 1, out));
  if (a <= 0.001) return;
  c.save();
  c.fillStyle = rgba(PAL.bg, 0.96 * Math.min(1, a * 1.4)); c.fillRect(0, 0, W, H);
  if (bg) bg(c, a);
  const col = 560, x = (W - col) / 2;
  const ph = (k: number) => easeOut(clamp((u * 1.6) - k * 0.12)) * (1 - smooth(0, 1, out));   // each line arrives in turn
  const rise = (k: number) => (1 - ph(k)) * 14;
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  c.font = `500 11px ${SANS}`; c.fillStyle = rgba(PAL.comment, ph(0));
  spaced(c, `${String(n).padStart(2, '0')} / ${String(total).padStart(2, '0')}`, x, 214 + rise(0), 2.2);
  c.font = `600 64px ${SERIF}`; c.fillStyle = rgba(PAL.fg, ph(1));
  c.fillText(city.name, x - 2, 282 + rise(1));
  c.font = `500 11px ${SANS}`; c.fillStyle = rgba(PAL.grey, ph(2));
  spaced(c, city.location.toUpperCase(), x, 312 + rise(2), 2);
  drawRating(c, x + 5, 342 + rise(3), city.rating, ph(3));
  c.strokeStyle = rgba(PAL.fg, 0.14 * ph(3)); c.lineWidth = 1; c.beginPath(); c.moveTo(x, 370.5 + rise(3)); c.lineTo(x + col, 370.5 + rise(3)); c.stroke();
  c.font = `400 25px ${SERIF}`; c.fillStyle = rgba('#c9c6d6', ph(4));
  const lines = wrap(c, city.review, col);
  lines.forEach((l, i) => c.fillText(l, x, 412 + i * 34 + rise(4)));
  const hy = 412 + lines.length * 34 + 40;
  const ha = smooth(0.75, 1, u) * (0.45 + 0.2 * Math.sin(t * 2.6)) * (1 - smooth(0, 0.4, out));
  c.font = `500 12px ${SANS}`; c.fillStyle = rgba(PAL.purple, ha);
  c.fillText(hint, x, Math.max(hy, 560));
  c.restore();
}

/** A small mono label, top left: where you are. */
export function hudLabel(c: C, s: string, x: number, y: number, a = 0.55, align: CanvasTextAlign = 'left') {
  c.save(); c.font = `500 11px ${SANS}`; c.fillStyle = rgba(PAL.fg, a); c.textBaseline = 'middle'; c.textAlign = 'left';
  if (align === 'right') { const w = Array.from(s).reduce((s2, ch) => s2 + c.measureText(ch).width + 1.6, 0); spaced(c, s, x - w, y, 1.6); }
  else spaced(c, s, x, y, 1.6);
  c.restore();
}

export function vignette(c: C, a = 0.5) {
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(3,4,10,${a})`);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
export function fogBand(c: C, y: number, h: number, col: string, a: number) {
  const g = c.createLinearGradient(0, y - h, 0, y + h);
  g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.5, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.fillRect(0, y - h, W, h * 2);
}

// ── the logo's sling ────────────────────────────────────────────────────────────────────
/** The Y of the logo (purple), its two pink bands meeting at (px, py). Base at (x, y), height s. */
export function drawSlingY(c: C, x: number, y: number, s: number, px: number, py: number, a: number, ang = 0) {
  if (a <= 0.01) return;
  c.save(); c.translate(x, y); c.rotate(ang);
  const pl: [number, number] = [-0.3 * s, -s], pr: [number, number] = [0.3 * s, -s];
  c.strokeStyle = rgba(PAL.purple, 0.85 * a); c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -0.45 * s); c.lineTo(pl[0], pl[1]); c.moveTo(0, -0.45 * s); c.lineTo(pr[0], pr[1]); c.stroke();
  c.restore();
  // the bands, in world space
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const w = (p: [number, number]): [number, number] => [x + p[0] * ca - p[1] * sa, y + p[0] * sa + p[1] * ca];
  const L = w(pl), R = w(pr);
  c.save(); c.strokeStyle = rgba(PAL.pink, 0.9 * a); c.lineWidth = 1.6; c.setLineDash([2, 3]); c.lineCap = 'round';
  c.beginPath(); c.moveTo(L[0], L[1]); c.lineTo(px, py); c.lineTo(R[0], R[1]); c.stroke();
  c.restore();
}

// ── Goliath ─────────────────────────────────────────────────────────────────────────────
/** Goliath at distance: a giant in a crested helm with a spear, a silhouette in the haze. Feet at (x, y),
 *  height hgt; fall 0..1 topples him backward about his heels; `lit` lights the brow where he's struck. */
export function drawGoliath(c: C, x: number, y: number, hgt: number, t: number, col: string, fall = 0, lit = 0) {
  const s = hgt / 100;
  c.save(); c.translate(x, y); c.rotate(-easeOutIn(fall) * 1.45); c.scale(s, s);
  const br = Math.sin(t * 0.7) * 0.6;
  c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  // legs, greaves
  c.lineWidth = 6.5; c.beginPath(); c.moveTo(-5, -46); c.lineTo(-8, -24); c.lineTo(-9, 0); c.moveTo(5, -46); c.lineTo(9, -24); c.lineTo(11, 0); c.stroke();
  c.beginPath(); c.ellipse(-10, -0.5, 6, 2, 0, 0, Math.PI * 2); c.ellipse(12, -0.5, 6, 2, 0, 0, Math.PI * 2); c.fill();
  // skirt of mail
  c.beginPath(); c.moveTo(-11, -56); c.lineTo(11, -56); c.lineTo(14, -40); c.lineTo(-14, -40); c.closePath(); c.fill();
  // torso, a broad chest
  c.beginPath(); c.moveTo(-10, -56); c.quadraticCurveTo(-15, -70, -16, -80 + br); c.lineTo(16, -80 + br); c.quadraticCurveTo(15, -70, 10, -56); c.closePath(); c.fill();
  // shield on his back arm
  c.beginPath(); c.ellipse(-19, -66 + br, 7, 13, 0.1, 0, Math.PI * 2); c.fill();
  // spear arm: the spear upright, the size of a weaver's beam
  c.lineWidth = 5; c.beginPath(); c.moveTo(14, -78 + br); c.lineTo(22, -64); c.lineTo(24, -54); c.stroke();
  c.lineWidth = 2.2; c.beginPath(); c.moveTo(25, -2); c.lineTo(25, -112); c.stroke();
  c.beginPath(); c.moveTo(25, -124); c.lineTo(28.5, -112); c.lineTo(21.5, -112); c.closePath(); c.fill();
  // head, helm with a crest
  c.beginPath(); c.arc(0, -86 + br, 6.2, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.moveTo(-7, -88 + br); c.quadraticCurveTo(0, -101 + br, 7, -88 + br); c.closePath(); c.fill();
  c.lineWidth = 2; c.beginPath(); c.moveTo(-5, -95 + br); c.quadraticCurveTo(0, -102 + br, 9, -97 + br); c.stroke();
  c.restore();
  if (lit > 0) {
    // the brow, where the stone sank in
    const a = -easeOutIn(fall) * 1.45, ca = Math.cos(a), sa = Math.sin(a);
    glow(c, x + 2 * s * ca + 86 * s * sa, y + 2 * s * sa - 86 * s * ca, 22 * s, PAL.fg, 0.6 * lit);
  }
}
const easeOutIn = (u: number) => { u = clamp(u); return u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; };

// ── sound ───────────────────────────────────────────────────────────────────────────────
// Small synthesized sounds under soft envelopes: quiet, low. Created on the first gesture only.
export class Sfx {
  ctx: AudioContext | null = null;
  out: GainNode | null = null;
  on = true;
  noise: AudioBuffer | null = null;
  constructor() { try { this.on = localStorage.getItem('proto-mute') !== '1'; } catch { /* private mode */ } }
  gesture() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC(); this.ctx = ctx;
      const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
      this.out = ctx.createGain(); this.out.gain.value = this.on ? 0.5 : 0; this.out.connect(comp);
      const n = ctx.sampleRate; const b = ctx.createBuffer(1, n, n); const d = b.getChannelData(0);
      let last = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = last * 3.5 + w * 0.15; }
      this.noise = b;
    } catch { this.ctx = null; }
  }
  toggle() { this.on = !this.on; try { localStorage.setItem('proto-mute', this.on ? '0' : '1'); } catch { /* */ } if (this.out) this.out.gain.value = this.on ? 0.5 : 0; }
  private tone(f0: number, f1: number, dur: number, vol: number, type: OscillatorType = 'sine', delay = 0) {
    const ctx = this.ctx!, t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.out!); o.start(t); o.stop(t + dur + 0.05);
  }
  private hiss(dur: number, vol: number, f0: number, f1: number, q = 0.8, delay = 0) {
    const ctx = this.ctx!, t = ctx.currentTime + delay;
    const s = ctx.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 1;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.out!); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  play(name: string, k = 1) {
    if (!this.ctx || !this.out || !this.noise) return;
    switch (name) {
      case 'stretch': this.tone(180, 260, 0.18, 0.05 * k, 'triangle'); break;
      case 'launch': this.hiss(0.32, 0.5 * k, 900, 2600, 0.7); this.tone(420, 160, 0.12, 0.12 * k, 'triangle'); break;
      case 'jump': this.hiss(0.14, 0.18, 700, 1700, 0.9); this.tone(240, 360, 0.09, 0.06, 'triangle'); break;
      case 'land': this.hiss(0.16, 0.35 * k, 500, 180, 0.9); this.tone(110, 60, 0.12, 0.2 * k); break;
      case 'step': this.hiss(0.05, 0.08, 900, 600, 1.4); break;
      case 'bump': this.tone(150, 90, 0.1, 0.15 * k); this.hiss(0.08, 0.15 * k, 1200, 500); break;
      case 'pickup': this.tone(988, 1320, 0.22, 0.08, 'sine'); this.tone(1480, 1480, 0.3, 0.035, 'sine', 0.06); break;
      case 'card': [523, 659, 784].forEach((f, i) => this.tone(f, f, 1.4, 0.035, 'sine', i * 0.09)); break;
      case 'goal': [392, 523, 659, 784].forEach((f, i) => this.tone(f, f * 1.001, 1.2, 0.05, 'triangle', i * 0.07)); break;
      case 'door': this.tone(330, 240, 0.25, 0.08, 'triangle'); this.hiss(0.3, 0.12, 400, 900); break;
      case 'fall': this.hiss(0.6, 0.18, 1800, 300, 0.6); break;
      case 'whirl': this.hiss(0.18, 0.2, 1400, 2200, 1.2); break;
      case 'hit': this.tone(90, 40, 0.7, 0.35); this.hiss(0.5, 0.5, 600, 120, 0.6); break;
      case 'topple': this.hiss(2.2, 0.35, 300, 60, 0.5); this.tone(60, 32, 2.2, 0.3); break;
      case 'enter': this.tone(392, 392, 0.9, 0.04, 'sine'); this.tone(587, 587, 1.1, 0.03, 'sine', 0.12); break;
    }
  }
}
