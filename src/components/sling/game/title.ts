// Sling 2: the city's title card (a chapter intro). Over the city's own sky and parallax layers drifting
// slowly, darkened toward the edges: "CHAPTER n", the city's name in big hand-made letters that drop in one
// by one, a soft chime as the last lands, a ruled ornament with a smooth stone, the location and David's
// rating in stones, his review word for word, and the journey so far as a row of nodes. The app wipes it
// away into the first room (app.ts owns the wipe). Drawn at 320x180, whole pixels.
import { R, P, PAL, hash } from './pix';
import { SW, SH, T, type Ctx, type CityPack } from './api';
import type { City } from '../../../data/cities';
import { bigLayout, bigChar, bigW, BIG_H, small, smallW, label, labelW, wrapBalanced, SMALL_LH, type BigStyle } from './letters';
import { fallbackBackdrop } from './backdrops';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];

/** The smooth stone used as a rating mark: 7x6, filled to a fraction from the left. */
const STONE = ['..aaaa..', '.abbbcca', 'abbbbbca', 'adbbbbba', '.adddba.', '..aaaa..'];
export function ratingStone(g: Ctx, x: number, y: number, fill: number, dim = 5) {
  const cut = Math.round(fill * 8);
  STONE.forEach((r, j) => { for (let i = 0; i < 8; i++) {
    const k = r[i]; if (k === '.') continue;
    if (k === 'a') { P(g, x + i, y + j, i < cut ? 1 : dim); continue; }
    if (i < cut) P(g, x + i, y + j, k === 'b' ? 41 : k === 'c' ? 11 : 43);
    else P(g, x + i, y + j, 45);
  } });
}

/** Where a pack's camera starts: its start cell, held inside the first room's height. */
export function packCam(p: CityPack): [number, number] {
  let sx = 2, sy = p.map.length - 3;
  p.map.forEach((row, y) => { const i = row.indexOf('@'); if (i >= 0) { sx = i; sy = y; } });
  const h = p.map.length * T;
  return [Math.max(0, sx * T - 90), Math.max(0, Math.min(h - SH, (sy + 1) * T - 130))];
}

/** Paints a city's sky and parallax layers for a camera (the pack's own, or the stand-in). */
export function paintBackdrop(g: Ctx, id: string, pack: CityPack | undefined, camX: number, camY: number, t: number) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  R(g, 0, 0, SW, SH, 0);
  try {
    if (pack) {
      pack.sky(g, t, camX, camY);
      for (const l of pack.layers) l.paint(g, Math.round(camX * l.parallax), Math.round(camY * (l.parallaxY ?? 0.5 * l.parallax)), t);
      return;
    }
  } catch (e) { if (typeof console !== 'undefined') console.warn('sling2 title: backdrop failed', id, e); }
  const b = fallbackBackdrop(id);
  b.sky(g, t, camX, camY);
  for (const l of b.layers) l.paint(g, Math.round(camX * l.parallax), 0, t);
}

export interface TitleOpts { touch: boolean; resume?: boolean; journey?: { id: string; done: boolean; built: boolean }[]; demo?: boolean }

let shade: HTMLCanvasElement | null = null;
function shadeCanvas() {
  if (shade) return shade;
  shade = document.createElement('canvas'); shade.width = SW; shade.height = SH;
  const g = shade.getContext('2d')!;
  // the vignette: corners near black, the middle band a little darker for the text
  const rg = g.createRadialGradient(SW / 2, SH / 2, 40, SW / 2, SH / 2, 210);
  rg.addColorStop(0, 'rgba(15,17,29,0.42)'); rg.addColorStop(0.55, 'rgba(15,17,29,0.6)'); rg.addColorStop(1, 'rgba(10,11,19,0.94)');
  g.fillStyle = rg; g.fillRect(0, 0, SW, SH);
  const lg = g.createLinearGradient(0, 14, 0, 150);
  lg.addColorStop(0, 'rgba(15,17,29,0)'); lg.addColorStop(0.2, 'rgba(15,17,29,0.45)'); lg.addColorStop(0.8, 'rgba(15,17,29,0.5)'); lg.addColorStop(1, 'rgba(15,17,29,0)');
  g.fillStyle = lg; g.fillRect(0, 14, SW, 136);
  return shade;
}

interface Mote { x: number; y: number; vx: number; vy: number; ph: number }

export class TitleCard {
  t = 0;
  chimed = false;
  cam: [number, number];
  name: string;
  lines: string[];
  accent: number;
  mote: number;
  motes: Mote[] = [];
  sparks: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
  landed = 0;
  onChime: (() => void) | null = null;
  onLand: (() => void) | null = null;

  constructor(public city: City, public pack: CityPack | undefined, public n: number, public total: number, public o: TitleOpts) {
    this.cam = pack ? packCam(pack) : [0, 0];
    this.name = city.name.toUpperCase();
    this.lines = wrapBalanced('“' + city.review + '”', 236);
    const fb = fallbackBackdrop(city.id);
    this.accent = pack?.accent ?? fb.accent;
    this.mote = fb.mote;
    for (let i = 0; i < 26; i++) this.motes.push({ x: hash(i, 1) * SW, y: hash(i, 2) * SH, vx: 2 + hash(i, 3) * 4, vy: -1 - hash(i, 4) * 3, ph: hash(i, 5) * 6 });
  }
  /** Ready to leave: the review is in. */
  get ready() { return this.t > 1.5; }
  get layoutY() { return Math.max(-4, (4 - this.lines.length) * 6); }

  step(dt: number) {
    this.t += dt;
    for (const m of this.motes) { m.x = (m.x + m.vx * dt + SW) % SW; m.y += m.vy * dt; if (m.y < -2) m.y = SH + 2; }
    for (const s of this.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 60 * dt; s.life -= dt; }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    // letters land: a few sparks each, the chime with the last
    const L = bigLayout(this.name).filter((l) => l.ch !== ' ');
    const x0 = Math.round(SW / 2 - bigW(this.name) / 2), y0 = 33 + this.layoutY;
    L.forEach((l, i) => {
      const land = this.letterT(i) >= 1;
      if (land && i >= this.landed) {
        this.landed = i + 1;
        for (let k = 0; k < 4; k++) this.sparks.push({ x: x0 + l.x + l.w / 2 + (hash(i, k) - 0.5) * l.w, y: y0 + BIG_H, vx: (hash(k, i) - 0.5) * 50, vy: -20 - hash(i + k, 3) * 30, life: 0.3 + hash(k, i + 9) * 0.3 });
        this.onLand?.();
      }
    });
    if (!this.chimed && this.landed >= L.length) { this.chimed = true; this.onChime?.(); }
  }
  /** 0..1: how far the i-th letter has dropped in. */
  letterT(i: number) { return Math.max(0, Math.min(1, (this.t - 0.25 - i * 0.055) / 0.32)); }

  draw(g: Ctx) {
    const t = this.t, A = this.accent, yo = this.layoutY;
    const cx = Math.round(this.cam[0] + t * 7), cy = this.cam[1];
    paintBackdrop(g, this.city.id, this.pack, cx, cy, t);
    g.drawImage(shadeCanvas(), 0, 0);
    // motes drifting up through the light
    for (const m of this.motes) { const tw = Math.sin(t * 2 + m.ph); if (tw > -0.3) P(g, Math.round(m.x), Math.round(m.y), tw > 0.6 ? 41 : this.mote); }

    // CHAPTER n
    const a0 = Math.min(1, t / 0.4);
    const last = this.city.id === 'nyc';
    const chap = last ? 'THE LAST CITY' : 'CHAPTER ' + (ROMAN[this.n - 1] ?? String(this.n));
    g.globalAlpha = a0;
    const cw = labelW(chap, 3);
    label(g, chap, Math.round(SW / 2 - cw / 2), 21 + yo, 43, 0, 3);
    g.globalAlpha = 1;

    // the name: letters drop in from above with a little overshoot, cut from the top as they fall
    const st: BigStyle = { top: 11, mid: 10, foot: A, edge: 1, shadow: 0, glint: 41 };
    const sweepT = (t - 1.3) % 4.2;
    if (sweepT > 0 && sweepT < 1.2 && t > 1.3) st.sweep = -40 + sweepT * 330;
    const x0 = Math.round(SW / 2 - bigW(this.name) / 2), y0 = 33 + yo;
    let li = 0;
    for (const l of bigLayout(this.name)) {
      if (l.ch === ' ') continue;
      const u = this.letterT(li++);
      if (u <= 0) continue;
      const e = u < 1 ? 1 - Math.pow(1 - u, 3) : 1;
      const over = u < 1 ? Math.sin(u * Math.PI) * 2 : 0;
      const dy = Math.round(-14 * (1 - e) + over);
      bigChar(g, l.ch, x0 + l.x, y0 + dy, st, Math.min(1, u * 1.6));
    }
    for (const s of this.sparks) P(g, Math.round(s.x), Math.round(s.y), s.life > 0.25 ? 41 : 11);

    // the rule: grows out from the middle, a smooth stone at its heart
    const ru = Math.max(0, Math.min(1, (t - 0.75) / 0.45)), rw = Math.round(70 * (1 - Math.pow(1 - ru, 3)));
    const ry = y0 + BIG_H + 8;
    if (rw > 0) {
      R(g, SW / 2 - 6 - rw, ry + 2, rw, 1, A); R(g, SW / 2 + 6, ry + 2, rw, 1, A);
      R(g, SW / 2 - 6 - rw, ry + 3, rw, 1, 0); R(g, SW / 2 + 6, ry + 3, rw, 1, 0);
      P(g, SW / 2 - 8 - rw, ry + 2, 43); P(g, SW / 2 + 7 + rw, ry + 2, 43);
      ratingStone(g, SW / 2 - 4, ry - 1, 1);
    }

    // location · rating
    const lu = Math.max(0, Math.min(1, (t - 0.95) / 0.35));
    if (lu > 0) {
      g.globalAlpha = lu;
      const loc = this.city.location;
      const lw = labelW(loc, 2), rating = this.city.rating, rs = rating.toFixed(rating % 1 ? 1 : 0);
      const stonesW = 5 * 10 - 2, total = lw + 10 + stonesW + 4 + smallW(rs);
      let x = Math.round(SW / 2 - total / 2); const y = ry + 10;
      label(g, loc, x, y, 42, 0, 2); x += lw + 10;
      for (let i = 0; i < 5; i++) ratingStone(g, x + i * 10, y, Math.max(0, Math.min(1, rating - i)));
      x += stonesW + 4;
      small(g, rs, x, y, 43, 0);
      g.globalAlpha = 1;
    }

    // the review, line by line
    const ly0 = ry + 26;
    this.lines.forEach((ln, i) => {
      const u = Math.max(0, Math.min(1, (t - 1.15 - i * 0.12) / 0.35));
      if (u <= 0) return;
      g.globalAlpha = u;
      small(g, ln, Math.round(SW / 2 - smallW(ln) / 2), ly0 + i * (SMALL_LH + 1) + Math.round((1 - u) * 3), 41, 0);
      g.globalAlpha = 1;
    });

    // the journey so far: a dotted road of nodes, this city lit
    const J = this.o.journey;
    if (J && J.length > 1) {
      const gap = Math.min(12, Math.floor(220 / (J.length - 1))), jw = gap * (J.length - 1), jx = Math.round(SW / 2 - jw / 2), jy = SH - 12;
      const ju = Math.max(0, Math.min(1, (t - 0.5) / 0.6));
      g.globalAlpha = ju * 0.9;
      for (let x = jx; x < jx + jw; x += 2) P(g, x, jy, 44);
      J.forEach((c, i) => {
        const x = jx + i * gap, me = c.id === this.city.id;
        if (me) { const pulse = Math.floor(t * 3) % 2; R(g, x - 2, jy - 2, 5, 5, 1); R(g, x - 1, jy - 1, 3, 3, pulse ? 41 : A); }
        else { R(g, x - 1, jy - 1, 3, 3, 1); P(g, x, jy, c.done ? A : c.built ? 43 : 44); }
      });
      g.globalAlpha = 1;
    }

    // the prompt
    if (t > 1.7) {
      const msg = this.o.resume ? (this.o.touch ? 'TAP TO GO ON FROM THE LAMP' : 'PRESS ANY KEY TO GO ON FROM THE LAMP') : this.o.touch ? 'TAP TO BEGIN' : 'PRESS ANY KEY';
      const pa = 0.78 + 0.22 * Math.sin((t - 1.7) * 3);
      g.globalAlpha = Math.min(1, (t - 1.7) / 0.3) * pa;
      const w = labelW(msg, 2);
      label(g, msg, Math.round(SW / 2 - w / 2), SH - 30, 42, 0, 2);
      g.globalAlpha = 1;
    }
    void PAL;
  }
}
