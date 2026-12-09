// Sling 2: game feel. Whole-pixel particles (dust, sparkles, debris, splash drops, poofs), expanding
// rings (fling burst, checkpoint flare), floating score text, and the screen shake.
import { P, R } from './pix';
import type { Ctx } from './api';
import { text } from './hud';

interface Part { x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; cols: number[]; size: number; drag: number }
interface Ring { x: number; y: number; r0: number; r1: number; life: number; max: number; col: number }
interface Float { x: number; y: number; s: string; life: number; col: number }

let seed = 12345;
export function rnd() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
export function reseed(s: number) { seed = s >>> 0 || 1; }

export class Juice {
  parts: Part[] = [];
  rings: Ring[] = [];
  floats: Float[] = [];
  shakeA = 0; shakeT = 0;
  burst(x: number, y: number, n: number, sp: number, cols: number[], o: { up?: number; g?: number; life?: number; size?: number; spread?: number; dir?: number; drag?: number } = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.dir !== undefined ? o.dir + (rnd() - 0.5) * (o.spread ?? 1) : rnd() * Math.PI * 2;
      const s = sp * (0.35 + rnd() * 0.65);
      this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (o.up ?? 0) * rnd(), g: o.g ?? 300, life: 0, max: (o.life ?? 0.5) * (0.6 + rnd() * 0.6), cols, size: o.size ?? 1, drag: o.drag ?? 2 });
    }
  }
  dust(x: number, y: number, n = 6, sp = 50, cols = [43, 42, 16]) { this.burst(x, y - 1, n, sp, cols, { dir: -Math.PI / 2, spread: 2.6, g: 60, life: 0.45, up: 10, drag: 4 }); }
  sparkle(x: number, y: number, n = 8, cols = [11, 10, 41, 9]) { this.burst(x, y, n, 70, cols, { g: 0, life: 0.45, drag: 5 }); }
  debris(x: number, y: number, cols: number[]) { this.burst(x, y, 10, 150, cols, { dir: -Math.PI / 2, spread: 2.4, g: 700, life: 0.9, size: 2, up: 60, drag: 0.5 }); }
  splash(x: number, y: number) { this.burst(x, y, 18, 160, [41, 18, 17, 15], { dir: -Math.PI / 2, spread: 1.3, g: 600, life: 0.8, up: 60, drag: 0.6 }); }
  poof(x: number, y: number) { this.burst(x, y, 10, 60, [43, 42, 41], { g: -20, life: 0.4, drag: 5, size: 2 }); }
  ring(x: number, y: number, r0: number, r1: number, col: number, max = 0.3) { this.rings.push({ x, y, r0, r1, life: 0, max, col }); }
  float(x: number, y: number, s: string, col = 41) { this.floats.push({ x, y, s, life: 0, col }); }
  shake(a: number, t = 0.2) { if (a >= this.shakeA) { this.shakeA = a; this.shakeT = t; } }
  offset(): [number, number] {
    if (this.shakeT <= 0) return [0, 0];
    const a = Math.ceil(this.shakeA * Math.min(1, this.shakeT * 6));
    return [Math.round((rnd() * 2 - 1) * a), Math.round((rnd() * 2 - 1) * a)];
  }
  step(dt: number) {
    for (const p of this.parts) { p.life += dt; p.vy += p.g * dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.parts = this.parts.filter((p) => p.life < p.max);
    for (const r of this.rings) r.life += dt;
    this.rings = this.rings.filter((r) => r.life < r.max);
    for (const f of this.floats) { f.life += dt; f.y -= 18 * dt; }
    this.floats = this.floats.filter((f) => f.life < 0.8);
    if (this.shakeT > 0) this.shakeT -= dt; else this.shakeA = 0;
  }
  draw(g: Ctx, cx: number, cy: number) {
    for (const p of this.parts) {
      const u = p.life / p.max, c = p.cols[Math.min(p.cols.length - 1, Math.floor(u * p.cols.length))];
      const s = p.size > 1 && u < 0.5 ? p.size : 1;
      R(g, Math.round(p.x - cx), Math.round(p.y - cy), s, s, c);
    }
    for (const r of this.rings) {
      const u = r.life / r.max, rad = r.r0 + (r.r1 - r.r0) * (1 - (1 - u) * (1 - u));
      const n = Math.max(8, Math.round(rad * 5));
      for (let i = 0; i < n; i++) { if (u > 0.6 && i % 2) continue; const a = (i / n) * Math.PI * 2; P(g, Math.round(r.x - cx + Math.cos(a) * rad), Math.round(r.y - cy + Math.sin(a) * rad), r.col); }
    }
    for (const f of this.floats) if (f.life < 0.6 || Math.floor(f.life * 20) % 2) text(g, f.s, Math.round(f.x - cx - f.s.length * 2), Math.round(f.y - cy), f.col, 1);
  }
}
