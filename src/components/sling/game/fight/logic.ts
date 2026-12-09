// Sling 2: the fight with Goliath, the logic (pure: no DOM, so the bots run headless in node).
// Ported from the old engine's sling/fight.ts (8e8ab6c) to Sling 2's 320x180 pixels: the same rules,
// timings and bots, on its own arena at the end of Pier 26 on the Hudson at night.
//
// David runs and jumps on the pier and two old timber piles; Goliath wades in the river, huge. His brow
// is the only place a stone can hurt him, and it is covered (shield, helm) except for a short window
// after each of his attacks, when he pushes up his helm and roars (a glint at the brow warns 0.25 s
// before). The weapon is the shepherd's sling: hold to whirl it overhead (it speeds up to a cap), let go
// and the stone flies along the pouch's path at that instant. It takes ~0.5 s to get there, so you let
// go before the window opens, at the right point of the circle, from the right place, while dodging him.
// One stone in the brow wins; the rest clang off bronze. He gets faster every cycle, and from the
// fifth cycle he chains two attacks before he bares his brow, three from the ninth: a big bag of stones
// doesn't buy the win, the hearts run out first.
//
// Every hit on David is fair: each attack has a tell of at least 0.5 s with its own sound, and hurts only
// inside hitboxes smaller than the art.
import { TUNE as PT } from '../player';

// ── the arena (screen px = world px; the camera is fixed) ──
export const SW = 320, SH = 180;
export const WATER = 158;                       // the river's surface
export interface Floor { x0: number; x1: number; y: number; name: string }
/** The floors as they stand at the start (each fight copies them: his stomps break them). */
export const FLOORS0: Floor[] = [
  { x0: 0, x1: 124, y: 140, name: 'pier' },     // the end of Pier 26
  { x0: 140, x1: 151, y: 131, name: 'pile' },   // two old timber piles
  { x0: 165, x1: 175, y: 122, name: 'pile' },
];
export const PIER_Y = 140;
export const START: [number, number] = [44, 140];
// Goliath: his feet on the riverbed (below the screen); the sprite's units -> px
export const GX = 268, GY = 206, GS = 1.8;
const HIP: [number, number] = [0, -48];

/** Tuning, all in one place (the bots' win rates are measured against these). */
export const TUNE = {
  browR: 1.0,                        // the weak spot: radius in px (a lit pixel or two)
  sway: [4.5, 2.5] as [number, number], // his head moves a little while he roars (a person aims at where it sits)
  window: [0.3, 0.22] as [number, number], // how long the brow is bare: first cycle .. later cycles
  om0: 4.5, om1: 9, ramp: 1.45,      // the whirl: rad/s at the start, at the cap; seconds to the cap
  vk: 66,                            // stone speed per rad/s of whirl (9 rad/s -> ~600 px/s)
  rad: 11,                           // the pouch's circle, px
  speedUp: 0.93, speedMin: 0.6,      // his durations shrink by this each cycle, to this
  combo2: 5, combo3: 9,              // from these cycles he chains two, three attacks before a window
  breakFrom: 2, breakW: 24,          // from this cycle each stomp breaks the piles, then this much of the pier's end
  teleMin: 0.5,                      // no tell is ever shorter than this
};
export function retune(t: Partial<typeof TUNE>) { Object.assign(TUNE, t); }
export const STONE_G = 375, HEARTS = 3, STAKES = 2, MIN_STONES = 3;
/** His attacks hurt only inside these, smaller than they're drawn. */
export const HIT = { spear: 4.5, rock: 4.5, wave: 1 };
export const WAVE_V = 180, JAV_V = 900, ROCK_T = 1.05;

export type GState = 'enter' | 'idle' | 'tele' | 'strike' | 'recover' | 'glint' | 'roar' | 'hurt' | 'fall' | 'gloat';
export type Attack = 'thrust' | 'stomp' | 'rubble';
export interface FightInput { l: boolean; r: boolean; jump: boolean; jumpP: boolean; sling: boolean; stakeP: boolean }
export const NO_INPUT: FightInput = { l: false, r: false, jump: false, jumpP: false, sling: false, stakeP: false };
export interface DavidState { x: number; y: number; vx: number; vy: number; ground: boolean }   // his feet
/** Beats the host makes felt (shake, hitstop, flash, particles) and sounds. */
export type Beat = 'break' | 'stomp' | 'clang' | 'brow' | 'thrust' | 'rock' | 'rockLand' | 'release' | 'hurt' | 'fell' | 'splash' | 'jav' | 'roar' | 'glint' | 'teleThrust' | 'teleStomp' | 'teleRubble' | 'enter' | 'topple' | 'gloat' | 'jump' | 'land' | 'stake' | 'whirl' | 'tick';

/** A tiny seeded rng. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const gauss = (r: () => number) => { const u = Math.max(1e-9, r()), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const ease = (u: number) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
function rotAbout(p: [number, number], c: [number, number], a: number): [number, number] {
  const dx = p[0] - c[0], dy = p[1] - c[1], ca = Math.cos(a), sa = Math.sin(a);
  return [c[0] + dx * ca - dy * sa, c[1] + dx * sa + dy * ca];
}
/** The topple's angle for fall 0..1 (eased in and out): backward, into the river. */
export const fallAngle = (fall: number) => { const u = clamp(fall); return (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2) * 1.45; };
/** A point of his body (sprite units, feet at 0,0, upper body leaning about the hip) in px. */
export function bodyPx(u: number, v: number, lean: number, lift: number, fall = 0): [number, number] {
  const [a, b] = v < -46 ? rotAbout([u, v], HIP, -lean) : [u, v];
  const px = a * GS, py = b * GS, ang = Math.round(fallAngle(fall) / 0.06) * 0.06, ca = Math.cos(ang), sa = Math.sin(ang);
  return [GX + px * ca - py * sa, GY + lift + px * sa + py * ca];
}

/** The whirl's angular speed after holding for w seconds. */
export const omega = (w: number) => lerp(TUNE.om0, TUNE.om1, ease(w / TUNE.ramp));
/** Where the sling turns: just above his head (he always faces Goliath, to the right). */
export const pivotOf = (d: { x: number; y: number }): [number, number] => [d.x + 1, d.y - 22];

export class Fight {
  t = 0;
  r: () => number;
  hearts = HEARTS; stones: number; stones0: number;
  inv = 0;                      // invulnerable after a hit
  result: 'win' | 'lose' | null = null;
  resultT = 0;
  beats: Beat[] = [];           // drained by the host each step
  d: DavidState = { x: START[0], y: START[1], vx: 0, vy: 0, ground: true };
  floors: Floor[] = FLOORS0.map((f) => ({ ...f }));
  broke: { x0: number; x1: number; y: number; t: number; pile: boolean }[] = [];   // pieces falling into the river (for the art)
  // the sling: whirling, for how long, the pouch's angle (y down: increasing turns clockwise), its speed
  whirling = false; wT = 0; phi = Math.PI / 2; om = 0;
  relT = -1;                    // time since the last release
  // Goliath
  gs: GState = 'enter'; gt = 0; gd = 2.2;
  atk: Attack = 'thrust';
  cycle = 0;
  chain = 0;                    // attacks left before the window, this cycle
  speed = 1;
  target: [number, number] = [0, 0];
  last: Attack[] = [];
  wave = { x: 0, on: false, prev: 0, breaks: false };
  rock = { x: 0, y: 0, vx: 0, vy: 0, on: false, tx: 0, ty: 0, t: 0 };
  jav = { x: 0, y: 0, ux: 0, uy: 0, on: false, stuck: 0, hx: 0, hy: 0 };
  stone = { x: 0, y: 0, vx: 0, vy: 0, on: false, t: 0, clang: 0 };
  clangAt: { x: number; y: number; t: number } | null = null;
  hitAt: [number, number] | null = null;
  heroHit = 0;
  throws = 0; clangs = 0; hurtBy: string[] = [];
  minD = 1e9; misses: number[] = [];

  constructor(stones = 5, seed = 1) { this.stones0 = this.stones = Math.max(MIN_STONES, stones); this.r = rng(seed); this.beats.push('enter'); }

  // ── Goliath's body ──
  pose(gs = this.gs, u = this.gd > 0 ? this.gt / this.gd : 1, atk = this.atk): { lean: number; lift: number; guard: number; spear: number; foot: number; scoop: number } {
    const P = (lean: number, lift = 0, guard = 1, spear = 0, foot = 0, scoop = 0) => ({ lean, lift, guard, spear, foot, scoop });
    switch (gs) {
      case 'enter': return P(0.04, lerp(46, 0, ease(u / 0.8)));
      case 'idle': return P(0.04);
      case 'tele':
        if (atk === 'thrust') return P(lerp(0.04, -0.07, ease(u)), 0, 1, -ease(u));
        if (atk === 'stomp') return P(lerp(0.04, -0.03, ease(u)), -6.5 * ease(u), 1, 0, ease(u));
        return P(lerp(0.04, 0.16, ease(u)), 0, 1, 0, 0, ease(u));
      case 'strike':
        if (atk === 'thrust') return P(lerp(-0.07, 0.12, ease(u * 2)), 0, 1, lerp(-1, 1, ease(u * 2.2)));
        if (atk === 'stomp') return P(0, lerp(-6.5, 1.5, ease(u * 3)), 1, 0, 1 - ease(u * 3));
        return P(lerp(0.16, -0.04, ease(u * 2)), 0, 1, 0, 0, 1 - ease(u * 2));
      case 'recover': {
        const p0 = this.pose('strike', 1, atk);
        return P(lerp(p0.lean, 0, ease(u)), lerp(p0.lift, 0, ease(u)), 1, lerp(p0.spear, 0, ease(u)));
      }
      case 'glint': return P(lerp(0, -0.06, ease(u)), 0, 1 - ease(u));
      case 'roar': return P(-0.06, 0, 0);
      case 'hurt': return P(-0.06 - 0.1 * ease(u), 0, 0);
      case 'fall': return P(-0.16, 0, 0);
      case 'gloat': return P(lerp(0.04, -0.03, ease(u)) + Math.sin(this.t * 14) * 0.012 * (1 - ease(u * 0.5)), 0, 0.6);
    }
  }
  helmUp() { return this.gs === 'roar' || this.gs === 'hurt' || this.gs === 'fall' ? 1 : this.gs === 'glint' ? clamp(this.gt / this.gd) : 0; }
  /** 0..1 how far he's toppled. */
  fall() { return this.gs === 'fall' ? clamp(this.gt / 2.6) : 0; }
  /** The brow in px for a lean/lift at time t (it sways a little). */
  browFor(lean: number, lift: number, t: number, fall = 0): [number, number] {
    const [x, y] = bodyPx(-4.5, -89.5, lean, lift, fall);
    return [x + Math.sin(t * 2.3) * TUNE.sway[0], y + Math.cos(t * 1.9) * TUNE.sway[1]];
  }
  brow(): [number, number] { const p = this.pose(); return this.browFor(p.lean, p.lift, this.t, this.fall()); }
  /** Where the brow will be at time t during a roar (for whoever plans a shot). */
  roarBrow(t: number): [number, number] { return this.browFor(-0.06, 0, t); }
  /** Where it sits on average while he roars (what a person aims at: the sway is too quick to read). */
  roarBrowMean(): [number, number] { return bodyPx(-4.5, -89.5, -0.06, 0); }
  /** His right hand at the shoulder, where he holds the javelin before he hurls it (and the rubble). */
  spearHand(): [number, number] { const p = this.pose(); return bodyPx(4, -84, p.lean, p.lift); }
  windowLen() { return lerp(TUNE.window[0], TUNE.window[1], clamp(this.cycle / 8)); }
  strikeLen(a: Attack) { return a === 'thrust' ? 0.26 : a === 'stomp' ? 0.2 : 0.18; }
  teleLen(a: Attack) { return Math.max(TUNE.teleMin, (a === 'thrust' ? 0.78 : a === 'stomp' ? 0.82 : 0.62) * this.speed); }
  dur(gs: GState): number {
    const f = this.speed;
    switch (gs) {
      case 'idle': return (0.55 + this.r() * 0.35) * f;
      case 'tele': return this.teleLen(this.atk);
      case 'strike': return this.strikeLen(this.atk);
      case 'recover': return 0.34 * f;
      case 'glint': return 0.25;
      case 'roar': return this.windowLen();
      case 'hurt': return 1.1;
      case 'fall': return 3.0;
      case 'gloat': return 2.0;
      default: return 2.2;
    }
  }
  go(gs: GState) { this.gs = gs; this.gt = 0; this.gd = this.dur(gs); this.onEnter(gs); }
  /** When the next window opens and closes (absolute), once his schedule fixes it (null mid-chain). */
  nextWindow(): { t0: number; t1: number } | null {
    const left = this.gd - this.gt, rd = this.windowLen(), rec = 0.34 * this.speed;
    if (this.gs === 'roar') return { t0: this.t - this.gt, t1: this.t + left };
    if (this.gs === 'glint') return { t0: this.t + left, t1: this.t + left + rd };
    if (this.chain > 0) return null;
    if (this.gs === 'recover') return { t0: this.t + left + 0.25, t1: this.t + left + 0.25 + rd };
    if (this.gs === 'strike') return { t0: this.t + left + rec + 0.25, t1: this.t + left + rec + 0.25 + rd };
    if (this.gs === 'tele') { const t0 = this.t + left + this.strikeLen(this.atk) + rec + 0.25; return { t0, t1: t0 + rd }; }
    return null;
  }
  onEnter(gs: GState) {
    const d = this.d;
    if (gs === 'tele') {
      const opts: Attack[] = ['thrust', 'stomp', 'rubble'];
      let a = opts[Math.floor(this.r() * 3)];
      if (this.last.length >= 2 && this.last[0] === a && this.last[1] === a) a = opts[(opts.indexOf(a) + 1 + Math.floor(this.r() * 2)) % 3];
      if (this.last.length && this.chain < this.chainLen() - 1 && this.last[0] === a) a = opts[(opts.indexOf(a) + 1 + Math.floor(this.r() * 2)) % 3];
      this.atk = a; this.last.unshift(a); this.last.length = Math.min(this.last.length, 3);
      this.gd = this.dur('tele');
      this.target = [d.x, d.y - 8];
      this.beats.push(a === 'thrust' ? 'teleThrust' : a === 'stomp' ? 'teleStomp' : 'teleRubble');
    }
    if (gs === 'strike') {
      if (this.atk === 'stomp') { this.wave = { x: GX - 12, on: true, prev: GX - 12, breaks: this.cycle >= TUNE.breakFrom }; this.beats.push('stomp'); }
      if (this.atk === 'rubble') {
        const [hx, hy] = this.spearHand(), [tx, ty] = this.target, T = ROCK_T, sx = hx - 5;
        this.rock = { x: sx, y: hy, vx: (tx - sx) / T, vy: (ty - hy - 0.5 * STONE_G * T * T) / T, on: true, tx, ty: ty + 8, t: 0 };
        this.beats.push('rock');
      }
      if (this.atk === 'thrust') {
        const [hx, hy] = this.spearHand(), [tx, ty] = this.target, dx = tx - hx, dy = ty - hy, L = Math.hypot(dx, dy) || 1;
        this.jav = { x: hx + (dx / L) * 2, y: hy + (dy / L) * 2, ux: dx / L, uy: dy / L, on: true, stuck: 0, hx, hy };
        this.beats.push('thrust');
      }
    }
    if (gs === 'glint') this.beats.push('glint');
    if (gs === 'roar') this.beats.push('roar');
    if (gs === 'idle') { this.cycle++; this.speed = Math.max(TUNE.speedMin, this.speed * TUNE.speedUp); this.chain = this.chainLen() - 1; }
  }
  chainLen() { return this.cycle >= TUNE.combo3 ? 3 : this.cycle >= TUNE.combo2 ? 2 : 1; }

  // ── the sling ──
  pouch(d: { x: number; y: number } = this.d): [number, number] { const [cx, cy] = pivotOf(d); return [cx + Math.cos(this.phi) * TUNE.rad, cy + Math.sin(this.phi) * TUNE.rad]; }
  /** The stone's launch if he let go now: from the pouch, along its path, at the whirl's speed. */
  launchNow(d: { x: number; y: number } = this.d, phi = this.phi, om = this.om): { x: number; y: number; vx: number; vy: number } {
    const [cx, cy] = pivotOf(d), v = om * TUNE.vk;
    return { x: cx + Math.cos(phi) * TUNE.rad, y: cy + Math.sin(phi) * TUNE.rad, vx: -Math.sin(phi) * v, vy: Math.cos(phi) * v };
  }
  stepSling(dt: number, inp: FightInput) {
    this.relT = this.relT >= 0 ? this.relT + dt : -1;
    const can = this.stones > 0 && !this.stone.on && !this.result;
    if (inp.sling && can) {
      if (!this.whirling) { this.whirling = true; this.wT = 0; this.phi = Math.PI / 2; this.beats.push('whirl'); }
      this.wT += dt; this.om = omega(this.wT);
      const p0 = this.phi; this.phi += this.om * dt;
      if (Math.floor(p0 / (Math.PI * 2)) !== Math.floor(this.phi / (Math.PI * 2))) this.beats.push('tick');
    } else if (this.whirling && this.wT < 0.12 && can) {
      // let go too soon: the release is kept until the sling has gone round enough to throw
      this.wT += dt; this.om = omega(this.wT); this.phi += this.om * dt;
    } else if (this.whirling) {
      // let go: the stone flies along the pouch's path
      this.whirling = false;
      if (can) {
        const L = this.launchNow();
        this.stone = { x: L.x, y: L.y, vx: L.vx, vy: L.vy, on: true, t: 0, clang: 0 };
        this.stones--; this.throws++; this.relT = 0; this.beats.push('release');
      }
      this.wT = 0; this.om = 0;
    }
  }

  // ── a step ──
  step(dt: number, inp: FightInput, d: DavidState): { hurt: string | null; knock: [number, number] | null } {
    this.t += dt; this.d = d;
    const out = { hurt: null as string | null, knock: null as [number, number] | null };
    if (this.result) { this.resultT += dt; this.stepGoliath(dt); this.stepStone(dt); this.stepAttacks(dt, out, true); this.whirling = false; return out; }
    this.inv = Math.max(0, this.inv - dt); this.heroHit = Math.max(0, this.heroHit - dt * 2.5);
    this.stepSling(dt, inp);
    this.stepGoliath(dt);
    this.stepStone(dt);
    this.stepAttacks(dt, out, false);
    if (!this.result && this.hearts <= 0) this.lose();
    if (!this.result && this.stones <= 0 && !this.stone.on) this.lose();
    return out;
  }
  pier() { return this.floors[0]; }
  stepGoliath(dt: number) {
    for (const b of this.broke) b.t += dt;
    this.broke = this.broke.filter((b) => b.t < 3);
    this.gt += dt;
    if (this.gt < this.gd) return;
    if (this.gs === 'hurt') { this.go('fall'); this.beats.push('topple'); return; }
    if (this.gs === 'fall' || this.gs === 'gloat') { this.gt = this.gd; return; }
    if (this.gs === 'recover' && this.chain > 0) { this.chain--; this.go('tele'); return; }
    const next: Record<string, GState> = { enter: 'idle', idle: 'tele', tele: 'strike', strike: 'recover', recover: 'glint', glint: 'roar', roar: 'idle' };
    this.go(next[this.gs]);
  }
  onFloor(x: number, y0: number, y1: number): Floor | null {
    for (const f of this.floors) if (f.x1 > f.x0 && x >= f.x0 && x <= f.x1 && y0 <= f.y && y1 >= f.y) return f;
    return null;
  }
  stepAttacks(dt: number, out: { hurt: string | null; knock: [number, number] | null }, over: boolean) {
    const d = this.d, cx = d.x, cy = d.y - 8;
    const j = this.jav;
    if (j.on) {
      if (j.stuck > 0) { j.stuck += dt; if (j.stuck > 0.9) j.on = false; }
      else {
        const n = 3;
        for (let i = 0; i < n && j.stuck === 0; i++) {
          const px = j.x, py = j.y; j.x += j.ux * JAV_V * dt / n; j.y += j.uy * JAV_V * dt / n;
          const tl: [number, number] = [j.x - j.ux * 24, j.y - j.uy * 24];
          if (!over && segDist(cx, cy, tl[0], tl[1], j.x, j.y) < HIT.spear) this.hurt('thrust', out);
          const f = this.onFloor(j.x, py, j.y);
          if (f && px < GX - 40) { j.y = f.y; j.stuck = 1e-6; this.beats.push('jav'); }
          else if (j.y >= WATER + 1) { j.stuck = 1e-6; this.beats.push('splash'); }
          else if (j.x < -40) j.on = false;
        }
      }
    }
    if (this.wave.on) {
      const x0 = this.wave.x; this.wave.prev = x0; this.wave.x -= WAVE_V * dt;
      if (this.wave.breaks) for (const fl of this.floors) if (fl.x1 > fl.x0 && x0 > fl.x1 && this.wave.x <= fl.x1) {
        // the swell breaks what it reaches: a pile goes whole, the pier loses its end
        const pile = fl.name === 'pile', nx = pile ? fl.x0 : Math.max(fl.x0, fl.x1 - TUNE.breakW);
        this.broke.push({ x0: nx, x1: fl.x1, y: fl.y, t: 0, pile }); fl.x1 = nx; this.beats.push('break');
        if (!pile) this.wave.breaks = false;
      }
      const f = d.ground ? this.onFloor(cx, d.y - 1, d.y + 1) : null;
      if (!over && f && cx <= x0 + HIT.wave && cx >= this.wave.x - HIT.wave) this.hurt('stomp', out);
      if (this.wave.x < -20) this.wave.on = false;
    }
    if (this.rock.on) {
      const r = this.rock, px = r.x, py = r.y;
      r.t += dt; r.vy += STONE_G * dt; r.x += r.vx * dt; r.y += r.vy * dt;
      if (!over && segDist(cx, cy, px, py, r.x, r.y) < HIT.rock) { this.hurt('rubble', out); r.on = false; this.beats.push('rockLand'); }
      const f = r.vy > 0 ? this.onFloor(r.x, py, r.y) : null;
      if (r.on && f) { r.on = false; r.y = f.y; this.beats.push('rockLand'); }
      else if (r.on && r.y > WATER) { r.on = false; r.y = WATER; this.beats.push('splash'); }
    }
  }
  stepStone(dt: number) {
    const s = this.stone;
    if (this.clangAt) { this.clangAt.t += dt; if (this.clangAt.t > 0.4) this.clangAt = null; }
    if (!s.on) { if (this.minD < 1e9) { this.misses.push(this.minD); this.minD = 1e9; } return; }
    const n = 4;
    for (let i = 0; i < n && s.on; i++) {
      const h = dt / n, px = s.x, py = s.y;
      s.vy += STONE_G * h; s.x += s.vx * h; s.y += s.vy * h; s.t += h;
      if (s.clang) { if (s.y > WATER) { s.on = false; this.beats.push('splash'); } continue; }
      const p = this.pose(), [bx, by] = this.browFor(p.lean, p.lift, this.t, this.fall());
      const dd = segDist(bx, by, px, py, s.x, s.y); if (dd < this.minD) this.minD = dd;
      // the brow first (the stone comes from his right, the face side)
      if (dd < TUNE.browR && p.guard < 0.05 && !this.result && this.gs === 'roar') { s.on = false; this.minD = 1e9; this.win(bx, by); return; }
      // the shield before his face while he guards, the helm, the face guard below, his body
      const shield = p.guard > 0.05 && segDist(bx - 3.5, by + 4.5, px, py, s.x, s.y) < 11.5 * Math.max(0.3, p.guard);
      const helm = segDist(bx + 5.5, by - 6, px, py, s.x, s.y) < 6.5;
      const cheek = segDist(bx + 1.5, by + 7.5, px, py, s.x, s.y) < 3.5;
      const body = s.x > GX - 32 && s.x < GX + 27 && s.y > by + 11.5 && s.y < WATER;
      if (shield || helm || cheek || body) { s.clang = 1; s.vx = -Math.abs(s.vx) * 0.25 - 15; s.vy = -30; this.clangAt = { x: s.x, y: s.y, t: 0 }; this.clangs++; this.beats.push('clang'); }
      if (s.y > WATER) { s.on = false; this.beats.push('splash'); }
      else if (s.x > GX + 100 || s.t > 3) s.on = false;
    }
  }
  hurt(by: string, out: { hurt: string | null; knock: [number, number] | null }) {
    if (this.result || this.inv > 0) return;
    this.hearts--; this.hurtBy.push(by); this.inv = 1.1; this.heroHit = 1; this.whirling = false; this.wT = 0;
    this.beats.push('hurt');
    out.hurt = by; out.knock = [-80, -150];
  }
  /** The host tells the fight David fell in the river (it puts him back on the pier). */
  fell() { if (this.result) return; if (this.inv <= 0 || this.pier().x1 < 14) { this.hearts = this.pier().x1 < 14 ? 0 : this.hearts - 1; this.hurtBy.push('fall'); } this.inv = 1.1; this.heroHit = 1; this.whirling = false; this.beats.push('fell'); }
  win(bx: number, by: number) { this.result = 'win'; this.resultT = 0; this.hitAt = [bx, by]; this.go('hurt'); this.beats.push('brow'); this.rock.on = false; this.wave.on = false; }
  lose() { this.result = 'lose'; this.resultT = 0; this.go('gloat'); this.beats.push('gloat'); }
  ready() { return !this.stone.on && this.stones > 0 && !this.result; }
}

export function segDist(x: number, y: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const u = l2 > 0 ? clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1) : 0;
  return Math.hypot(x - (ax + dx * u), y - (ay + dy * u));
}

// ── David on the arena: Sling 2's run and jump (player.ts's TUNE), the floors, the river ──────────
export const STAKE_V = 430;
export class Mover {
  constructor(public floors: Floor[] = FLOORS0.map((f) => ({ ...f }))) {}
  x = START[0]; y = START[1]; vx = 0; vy = 0; ground = true;
  coyote = 0; buffer = 0; jumping = false;
  stakes = STAKES;
  planted: { x: number; y: number; t: number }[] = [];
  squash = 0; landT = 1; runPh = 0; face = 1; hurtT = 0; airT = 0;
  state(): DavidState { return { x: this.x, y: this.y, vx: this.vx, vy: this.vy, ground: this.ground }; }
  floorAt(x: number, y: number) { for (const f of this.floors) if (f.x1 > f.x0 && x >= f.x0 - 3 && x <= f.x1 + 3 && Math.abs(y - f.y) < 0.5) return f; return null; }
  /** One step; returns 'fell' when he drops in the river (he's put back on the pier). */
  step(dt: number, I: FightInput, whirling: boolean): 'fell' | 'jump' | 'land' | 'stake' | null {
    let ev: 'fell' | 'jump' | 'land' | 'stake' | null = null;
    const dir = (I.r ? 1 : 0) - (I.l ? 1 : 0);
    this.hurtT = Math.max(0, this.hurtT - dt); this.landT += dt;
    this.squash *= Math.pow(0.0001, dt);
    const run = PT.run * (whirling ? 0.75 : 1);
    if (I.jumpP) this.buffer = PT.buffer; else this.buffer = Math.max(0, this.buffer - dt);
    if (this.hurtT <= 0) {
      if (this.ground) {
        if (dir !== 0) {
          if (this.vx * dir < 0) this.vx += dir * PT.skid * dt;
          else { this.vx += dir * PT.accG * dt; if (Math.abs(this.vx) > run) this.vx = Math.sign(this.vx) * Math.max(run, Math.abs(this.vx) - PT.decG * dt); }
        } else { const k = PT.decG * dt; this.vx = Math.abs(this.vx) <= k ? 0 : this.vx - Math.sign(this.vx) * k; }
      } else if (dir !== 0) { if (Math.abs(this.vx) < run || this.vx * dir < 0) this.vx += dir * PT.accA * dt; }
      else { const k = PT.decA * dt; this.vx = Math.abs(this.vx) <= k ? 0 : this.vx - Math.sign(this.vx) * k; }
      if (this.ground) this.coyote = PT.coyote; else this.coyote = Math.max(0, this.coyote - dt);
      if (this.buffer > 0 && (this.ground || this.coyote > 0)) { this.vy = -PT.jumpV; this.ground = false; this.jumping = true; this.buffer = 0; this.coyote = 0; ev = 'jump'; this.squash = -0.6; }
      if (I.stakeP && this.ground && this.stakes > 0) {
        this.stakes--; this.planted.push({ x: this.x + 3, y: this.y, t: 0 });
        this.vy = -STAKE_V; this.ground = false; this.jumping = false; ev = 'stake'; this.squash = -1;
      }
    }
    for (const p of this.planted) p.t += dt;
    // gravity (Sling 2's: variable jump, a hang at the apex)
    let g = PT.gDown;
    if (this.vy < 0) g = this.jumping && !I.jump ? PT.gCut : PT.gUp;
    if (Math.abs(this.vy) < PT.apexV && I.jump && this.jumping) g *= PT.gApex;
    if (!this.ground) this.vy = Math.min(PT.maxFall, this.vy + g * dt);
    if (Math.abs(this.vx) > 10 && this.ground) this.runPh += Math.abs(this.vx) * dt / 7;
    const py = this.y;
    this.x += this.vx * dt;
    if (this.x < 4) { this.x = 4; this.vx = 0; }
    if (this.x > 200) { this.x = 200; this.vx = 0; }
    if (this.ground) { if (!this.floorAt(this.x, this.y)) { this.ground = false; this.coyote = PT.coyote; } }
    else {
      this.y += this.vy * dt; this.airT += dt;
      if (this.vy >= 0) for (const f of this.floors) if (f.x1 > f.x0 && this.x >= f.x0 - 3 && this.x <= f.x1 + 3 && py <= f.y + 0.01 && this.y >= f.y) {
        const v = this.vy; this.y = f.y; this.vy = 0; this.ground = true; this.jumping = false; this.landT = 0; this.airT = 0;
        this.squash = Math.min(1, v / 340); if (!ev) ev = 'land'; break;
      }
    }
    if (this.y > WATER + 8) {
      this.x = Math.max(6, Math.min(START[0], this.floors[0].x1 - 12)); this.y = START[1]; this.vx = 0; this.vy = 0; this.ground = true; this.jumping = false;
      return 'fell';
    }
    return ev;
  }
  knock(k: [number, number]) { this.vx = k[0]; this.vy = k[1]; this.ground = false; this.jumping = false; this.hurtT = 0.3; }
}

/** His feet's height above the floor t seconds after a jump with the button held `hold` s (Sling 2's jump). */
export function jumpProfile(hold: number): number[] {
  const m = new Mover(); m.x = 60; m.y = PIER_Y;
  const out: number[] = [0];
  for (let i = 0; i < 90; i++) {
    const t = i / 60, inp = { ...NO_INPUT, jump: t < hold, jumpP: i === 0 };
    m.step(1 / 60, inp, false);
    out.push(m.y - PIER_Y);
    if (m.ground && i > 2) break;
  }
  return out;
}

// ── bots ────────────────────────────────────────────────────────────────────────────────
export interface BotParams { react: number; reactSd: number; timeSd: number; relSd: number; posSd: number; jumpSd: number; dodge: number; careless?: boolean }
export const BOTS: Record<string, BotParams> = {
  // exact timing, exact placement: proves the fight can be won by skill
  perfect: { react: 0, reactSd: 0, timeSd: 0, relSd: 0, posSd: 0, jumpSd: 0, dodge: 1 },
  // a very good player: sees his tells ~200 ms late, reads the window to ~70 ms, lets go of the sling
  // within ~30 ms of the moment he means (at full whirl ~20 degrees), stands within ~3 px of the spot,
  // and aims at where the brow sits, not where its sway will have taken it
  human: { react: 0.2, reactSd: 0.06, timeSd: 0.07, relSd: 0.03, posSd: 3, jumpSd: 0.05, dodge: 0.97 },
  careless: { react: 0.3, reactSd: 0.12, timeSd: 0.3, relSd: 0.06, posSd: 15, jumpSd: 0.15, dodge: 0.6, careless: true },
};

interface Shot { at: number; x: number; whirlAt: number }
const PROFILES = new Map<number, number[]>();
const profile = (hold: number) => { let p = PROFILES.get(hold); if (!p) { p = jumpProfile(hold); PROFILES.set(hold, p); } return p; };

/**
 * A player as a policy over the same input: watches Goliath (with a reaction delay), jumps or runs out of
 * each attack, whirls early, and plans the release: for each moment it could let go (the whirl's angle
 * and speed are known in advance), where it must stand on the pier for the stone to meet the brow during
 * the window; it picks one it can reach, goes there and lets go then. Noise on all of it.
 */
export class Bot {
  r: () => number;
  seen = new Set<string>();
  goal: number | null = null;
  jumps: { at: number; until: number; hold: number }[] = [];
  shot: Shot | null = null;
  dodgeAt = -1; dodgeTo = 0; planAt = -1; guessAt = -1;
  prevJump = false;
  waveLead = -1;
  tapped = 0;
  constructor(public kind: string, seed: number) { this.r = rng(seed * 7919 + 13); }
  get P() { return BOTS[this.kind] || BOTS.human; }
  delay() { const P = this.P; return Math.max(0.08, P.react + gauss(this.r) * P.reactSd); }
  addJump(at: number, hold: number) { this.jumps.push({ at, until: at + hold, hold }); }

  act(f: Fight, d: DavidState): FightInput {
    const P = this.P, inp: FightInput = { ...NO_INPUT };
    if (f.result) return inp;
    const key = `${f.cycle}:${f.chain}:${f.gs}`;
    if (!this.seen.has(key)) {
      this.seen.add(key);
      const dl = this.delay();
      if (f.gs === 'tele' && f.atk === 'thrust' && this.r() < P.dodge) {
        // jump the javelin as it comes
        this.addJump(Math.max(f.t + dl, f.t + f.gd - 0.04 + gauss(this.r) * P.jumpSd), 0.35);
      }
      if (f.gs === 'tele' && f.atk === 'rubble' && this.r() < P.dodge) {
        // get away from where the rock will land
        const pr = f.pier(), tx = f.target[0], dir = tx - pr.x0 < 42 || tx + 45 > pr.x1 - 8 ? (tx - pr.x0 < 42 ? 1 : -1) : -1;
        this.dodgeTo = clamp(tx + dir * (37 + this.r() * 12), pr.x0 + 8, Math.max(pr.x0 + 8, pr.x1 - 8));
        this.dodgeAt = f.t + dl;
      }
      // jump the wave as it comes along the boards: it should reach him ~0.2 s after he leaves them
      if (f.gs === 'strike' && f.atk === 'stomp') this.waveLead = this.r() < P.dodge ? 0.2 + gauss(this.r) * P.jumpSd : -1;
      if (f.gs === 'tele' || (P.careless && f.gs === 'recover')) { this.planAt = f.t + dl + (f.gs === 'tele' && f.atk === 'stomp' && !P.careless ? f.gd : 0); this.shot = null; }
      if ((f.gs === 'recover' || f.gs === 'glint') && !this.shot && !P.careless) this.planAt = f.t + dl;
      if (f.gs === 'glint' && !this.shot && !P.careless && P.relSd > 0) this.guessAt = f.t + 0.05;
    }
    if (this.dodgeAt >= 0 && f.t >= this.dodgeAt) { this.goal = this.dodgeTo; this.dodgeAt = -1; }
    if (this.planAt >= 0 && f.t >= this.planAt && f.ready()) { this.planAt = -1; this.shot = this.plan(f, d); if (this.shot) this.goal = this.shot.x; else if (!P.careless && !f.whirling) this.planAt = f.t + 0.1; }
    // whirl from the planned moment (or, guessing, now); let go at the planned moment
    if (f.ready() && ((this.shot && f.t + 1e-9 >= this.shot.whirlAt) || this.guessAt >= 0 || f.whirling)) inp.sling = true;
    if (this.shot && f.t + 1e-9 >= this.shot.at) { inp.sling = false; this.shot = null; this.goal = null; this.guessAt = -1; }
    // no plan for this window: let fly anyway when the pouch is heading up toward him (a guess)
    if (this.guessAt >= 0 && f.t >= this.guessAt + 0.5 && f.whirling) {
      const L = f.launchNow(); const a = Math.atan2(-L.vy, L.vx);
      if (a > 0.4 && a < 0.7) { inp.sling = false; this.guessAt = -1; }
      if (f.t > this.guessAt + 1.2) this.guessAt = -1;
    }
    if (f.wave.on && this.waveLead >= 0 && d.ground && f.wave.x > d.x && (f.wave.x - d.x) / WAVE_V <= this.waveLead) { this.addJump(f.t, 0.3); this.waveLead = -1; }
    this.jumps = this.jumps.filter((j) => f.t <= j.until + 0.5);
    inp.jump = this.jumps.some((j) => f.t >= j.at && f.t <= j.until);
    inp.jumpP = inp.jump && !this.prevJump; this.prevJump = inp.jump;
    if (this.goal !== null && d.ground) {
      // bang-bang on the arrows, as a player would: stop when the skid would carry him onto the spot
      const e = this.goal - d.x, stop = (d.vx * Math.abs(d.vx)) / (2 * PT.decG);
      if (Math.abs(e - stop) > 0.6) { if (e - stop > 0) inp.r = true; else inp.l = true; }
      else if (Math.abs(d.vx) < 1 && Math.abs(e) > 0.2 && !(this.tapped++ & 1)) { if (e > 0) inp.r = true; else inp.l = true; }   // a tap to nudge onto it
    }
    return inp;
  }

  /** Find the release moment and the place to stand for the next window. */
  plan(f: Fight, d: DavidState): Shot | null {
    const P = this.P;
    const pr = f.pier(), safe1 = Math.max(pr.x0 + 8, pr.x1 - (f.cycle >= TUNE.breakFrom - 1 ? TUNE.breakW + 6 : 5));
    if (P.careless) return { at: f.t + 0.4 + this.r() * 1.2, x: clamp(d.x + gauss(this.r) * 15, pr.x0 + 8, safe1), whirlAt: f.t };
    const w = f.nextWindow();
    if (!f.ready() || !w) return null;
    const err = gauss(this.r) * P.timeSd;
    const w0 = w.t0 + err, w1 = w.t1 + err;
    const avoid = f.gs === 'tele' && f.atk === 'rubble' ? f.target[0] : null;
    const best = this.search(f, d, w0, w1, avoid, safe1);
    if (!best) return null;
    const at = best.at + (P.relSd ? gauss(this.r) * P.relSd : 0);
    const x = best.x + (P.posSd ? gauss(this.r) * P.posSd : 0);
    return { at: Math.max(at, best.whirlAt + 0.13), x: clamp(x, pr.x0 + 5, safe1), whirlAt: best.whirlAt };
  }
  /** Feet height at time t given the jumps it means to make. */
  feetY(t: number, T0: number) {
    // the jump starts on the first step whose time reaches j.at; after the step at time t he has made k steps of it
    for (const j of this.jumps) {
      const js = Math.ceil((j.at - T0) * 60 - 1e-6), k = Math.round((t - T0) * 60) - js;
      if (k <= 0) continue;
      const prof = profile(j.hold);
      if (k < prof.length) return PIER_Y + prof[k];
    }
    return PIER_Y;
  }
  /** Every whirl start and release in the next ~2.5 s, and where it must stand on the pier for each to meet the brow in [w0, w1]. */
  search(f: Fight, d: DavidState, w0: number, w1: number, avoid: number | null, x1 = f.pier().x1 - 5) {
    const mid = (w0 + w1) / 2, dt = 1 / 60, T0 = f.t;
    const knows = !this.P.relSd;
    let best: { at: number; x: number; whirlAt: number; score: number } | null = null;
    // start whirling on step s0 (or keep the whirl going), let go on step r (steps counted from now)
    const sMax = f.whirling ? 0 : 90;
    for (let s0 = 0; s0 <= sMax; s0 += 1) {
      let phi = f.whirling ? f.phi : Math.PI / 2, wT = f.whirling ? f.wT : 0;
      for (let r = s0 + 1; r <= s0 + 160; r++) {
        wT += dt; const om = omega(wT); phi += om * dt;
        const tLaunch = T0 + (r + 1) * dt;
        if (tLaunch + 0.2 > w1 || wT < 0.12) continue;
        if (tLaunch + 1.3 < w0) continue;
        const L = f.launchNow({ x: 0, y: this.feetY(tLaunch, T0) }, phi, om);
        if (L.vx <= 12 || L.vy > 0) continue;
        let x = L.x, yy = L.y, vx = L.vx, vy = L.vy, prevY = yy, prevX = x;
        for (let i = 1; i <= 80 * 4; i++) {
          const h = 1 / 240; vy += STONE_G * h; x += vx * h; yy += vy * h;
          const ta = tLaunch + (i - 1) * h;
          if (ta > w1 - 0.02) break;
          if (ta >= w0 + 0.02) {
            const [bx, by] = knows ? f.roarBrow(ta) : f.roarBrowMean();
            if ((prevY - by) * (yy - by) <= 0 && prevY !== yy) {
              const u = (by - prevY) / (yy - prevY), sx = bx - (prevX + (x - prevX) * u);
              const ok = sx >= 5 && sx <= x1 && (avoid === null || Math.abs(sx - avoid) > 35);
              if (ok && Math.abs(sx - d.x) / (PT.run * 0.65) + 0.25 <= r * dt) {
                const score = Math.abs(ta - mid) * 2 + Math.abs(sx - d.x) / 125 + s0 * dt * 0.01;
                if (!best || score < best.score) best = { at: T0 + r * dt, x: sx, whirlAt: T0 + s0 * dt, score };
              }
            }
          }
          prevY = yy; prevX = x;
        }
      }
    }
    return best;
  }
}

/** One headless fight with a bot. */
export function runFight(kind: string, seed: number, stones = 5, maxT = 180) {
  const f = new Fight(stones, seed), bot = new Bot(kind, seed), m = new Mover(f.floors);
  while (!f.result && f.t < maxT) {
    const inp = bot.act(f, m.state());
    if (m.step(1 / 60, inp, f.whirling) === 'fell') f.fell();
    const o = f.step(1 / 60, inp, m.state());
    if (o.knock) m.knock(o.knock);
    f.beats.length = 0;
  }
  return { f, m };
}
/** Fight many times headless; the win rate and how fights ended. */
export function simulateFights(kind: string, n: number, seed0 = 1, stones = 5, maxT = 180) {
  let wins = 0; const causes: Record<string, number> = {}; let totalT = 0, throws = 0, clangs = 0;
  const winSeeds: number[] = [], miss: number[] = [];
  for (let i = 0; i < n; i++) {
    const seed = seed0 + i, { f } = runFight(kind, seed, stones, maxT);
    totalT += f.t; throws += f.throws; clangs += f.clangs; miss.push(...f.misses);
    if (f.result === 'win') { wins++; winSeeds.push(seed); }
    else { const c = f.hearts <= 0 ? 'hearts:' + (f.hurtBy[f.hurtBy.length - 1] || '?') : f.stones <= 0 ? 'stones' : 'time'; causes[c] = (causes[c] || 0) + 1; }
  }
  miss.sort((a, b) => a - b);
  return { kind, n, stones, wins, rate: wins / n, causes, meanT: +(totalT / n).toFixed(1), throwsPerFight: +(throws / n).toFixed(2), clangsPerFight: +(clangs / n).toFixed(2), winSeeds: winSeeds.slice(0, 12), missQ: [0.05, 0.1, 0.25, 0.5].map((q) => +(miss[Math.floor(q * miss.length)] ?? -1).toFixed(1)) };
}
