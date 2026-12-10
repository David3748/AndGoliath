// Sling 2 playtest: the bots, the per-frame monitor, snapshots and the explorer. Pure (no DOM), so the
// same code drives the game in the page (?render&bot=<mode>&seed=<n>, through the hook in engine-bot.ts)
// and in node (test/node/*, a bundle of the real engine). Nothing here changes how the game plays.
//
// Bot modes: fuzz (random inputs: mashing, holds, wrong timings, idling, backtracking, sling misfires,
// stake spam), greedy (heads for the goal with noise; jumps, whirls, stakes and climbs when blocked),
// sloppy (a human-ish player: follows a reference run with reaction delay and timing jitter, room by
// room, falling back to greedy), run (the city's recorded run, exactly) and replay (a trace to reproduce).
// Every bot records what it pressed as a trace in the run.ts format ([seconds, '+k -k'][]), which the
// replay mode reproduces frame for frame.
import { T } from '../api';
import { type Intent } from '../player';
import { cell, isBlock, isTop, S_WATER, S_HAZARD, S_CLIMB } from '../physics2';
import type { Sling2Game } from '../engine';

export type Mode = 'fuzz' | 'greedy' | 'sloppy' | 'run' | 'replay' | 'script';
export type Trace = [number, string][];
export interface Fail { kind: string; frame: number; t: number; room: string; x: number; y: number; msg: string; state?: Record<string, unknown> }
export interface RoomStat { deaths: number; enterF: number; clearF: number; attempts: number; at?: string[] }
export interface RefRun { full?: Trace; rooms?: Record<string, Trace> }

const KEYS = ['l', 'r', 'u', 'd', 'j', 's', 'k'];

export function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Frame-indexed key sets -> run.ts events. Frame n (1-based) is written at (n - 0.5) / 60 s. */
export function toTrace(frames: string[], from = 0): Trace {
  const out: Trace = [];
  let prev = '';
  for (let i = 0; i < frames.length; i++) {
    const cur = frames[i], ev: string[] = [];
    for (const k of KEYS) { const a = prev.includes(k), b = cur.includes(k); if (b && !a) ev.push('+' + k); else if (a && !b) ev.push('-' + k); }
    if (ev.length) out.push([+((from + i + 0.5) / 60).toFixed(4), ev.join(' ')]);
    prev = cur;
  }
  return out;
}
/** run.ts events -> per-frame key strings (n frames). */
export function fromTrace(run: Trace, n: number): string[] {
  const keys = new Set<string>(), out: string[] = [];
  let ri = 0;
  for (let f = 1; f <= n; f++) {
    while (ri < run.length && run[ri][0] <= f / 60 + 1e-6) for (const tok of run[ri++][1].split(' ')) { if (!tok) continue; if (tok[0] === '+') keys.add(tok.slice(1)); else keys.delete(tok.slice(1)); }
    out.push(KEYS.filter((k) => keys.has(k)).join(''));
  }
  return out;
}

// ── snapshots: a deep clone of the game's mutable state (pack, art, sound and caches are shared) ──
const SHARE_KEYS = new Set(['pack', 'legend', 'rule', 'map', 'def', 'e', 'decor', 'goliath', 'paint']);
const SKIP = new Set(['packs', 'pack', 'city', 'chip', 'detach', 'lo', 'juice', 'cache', 'sfx', 'nav', 'bot', 'held', 'signA', 'coarse', 'render', 'sheet', 'demo', 'touchSeen', 'pending', 'lastIntent', 'fight', 'fightBot']);
function clone<V>(v: V, memo: Map<unknown, unknown>): V {
  if (v === null || typeof v !== 'object') return v;
  const m = memo.get(v); if (m !== undefined) return m as V;
  const o = v as unknown as object;
  if (ArrayBuffer.isView(o)) { const c = (o as unknown as Uint8Array).slice(); memo.set(v, c); return c as unknown as V; }
  if (Array.isArray(o)) { const c: unknown[] = []; memo.set(v, c); for (const x of o) c.push(clone(x, memo)); return c as unknown as V; }
  if (o instanceof Map) { const c = new Map(); memo.set(v, c); o.forEach((x, k) => c.set(k, clone(x, memo))); return c as unknown as V; }
  if (o instanceof Set) { const c = new Set(); memo.set(v, c); o.forEach((x) => c.add(clone(x, memo))); return c as unknown as V; }
  if (typeof HTMLElement !== 'undefined' && o instanceof HTMLElement) return v;
  const c = Object.create(Object.getPrototypeOf(o)); memo.set(v, c);
  for (const k of Object.keys(o)) { const x = (o as Record<string, unknown>)[k]; c[k] = SHARE_KEYS.has(k) || typeof x === 'function' ? x : clone(x, memo); }
  return c;
}
export interface Snap { g: Record<string, unknown>; frame: number; keys: string }
export function snapshot(g: Sling2Game, ctl: Ctl): Snap {
  const memo = new Map(), out: Record<string, unknown> = {};
  const gg = g as unknown as Record<string, unknown>;
  for (const k of Object.keys(gg)) if (!SKIP.has(k) && typeof gg[k] !== 'function') out[k] = clone(gg[k], memo);
  return { g: out, frame: ctl.frame, keys: ctl.held };
}
export function restore(g: Sling2Game, ctl: Ctl, s: Snap) {
  const memo = new Map(), gg = g as unknown as Record<string, unknown>;
  for (const k of Object.keys(s.g)) gg[k] = clone(s.g[k], memo);
  (g as unknown as { cache: Map<unknown, unknown> }).cache.clear();
  gg.pending = null;
  ctl.frame = s.frame; ctl.held = s.keys;
}

// ── static checks of a spot ──
type G = Sling2Game & Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export function inSolid(g: Sling2Game, x: number, y: number) {
  const W = g.world;
  for (const yy of [y - 15, y - 9, y - 3]) for (const xx of [x - 3, x, x + 3]) if (isBlock(cell(W, Math.floor(xx / T), Math.floor(yy / T)))) return true;
  return false;
}
/** What is under a spawn: 'ground' | 'water' | 'hazard' | 'void' (nothing to land on below in the world). */
export function under(g: Sling2Game, x: number, y: number) {
  const W = g.world;
  for (let ty = Math.floor((y - 1) / T); ty < W.h; ty++) {
    for (const xx of [x - 3, x + 3]) {
      const c = cell(W, Math.floor(xx / T), ty);
      if (c === S_WATER) return 'water';
      if (c === S_HAZARD) return 'hazard';
      if (isTop(c) || c === 3 || c === 4 || c === S_CLIMB) return ty * T - y > 2 * T ? 'high' : 'ground';
    }
  }
  return 'void';
}

// ── the controller: a bot, the monitor and the trace ──
export class Ctl {
  frame = 0;
  held = '';
  frames: string[] = [];
  fails: Fail[] = [];
  rooms: Record<string, RoomStat> = {};
  events: { f: number; k: string; room: string; x: number; y: number; a?: string }[] = [];
  done = false;           // reached the tally
  goalF = -1;
  rand: () => number;
  forced: string | null = null;    // the explorer's keys for this frame
  monitor = true;
  // monitor state
  lastP: unknown = null;
  lastDeaths = 0;
  spawnF = 0;
  spawnKey = '';
  quick = 0;
  quickSince: number[] = [];
  quickIdle: boolean[] = [];
  pressedSinceSpawn = false;
  pos: [number, number][] = [];
  keysWin: string[] = [];
  solidF = 0; outF = 0; oobF = 0; aboveF = 0;
  failKinds = new Set<string>();
  curRoom = '';
  // policy state
  seg = 0; segKeys = ''; segJ = 0; segS = 0;
  stuckT = 0; lastX = 0; plan: string[] = []; strat = 0; progressX = 0; noProg = 0;
  ref: Trace | null = null; refFrames: string[] = []; refI = 0; refDelay = 0;
  jitter: number[] = [];

  constructor(public g: Sling2Game, public mode: Mode, public seed = 1, public run: Trace | null = null, public refRun: RefRun | null = null) {
    this.rand = rng(seed * 7919 + 13);
    if ((mode === 'run' || mode === 'replay') && run) this.refFrames = fromTrace(run, Math.ceil((run[run.length - 1]?.[0] ?? 0) * 60) + 2);
    if (mode === 'sloppy') this.startRef(refRun?.full || run, true);
  }

  intent(dt: number): Intent {
    void dt;
    this.frame++;
    if (this.monitor) this.observe();
    let k: string;
    if (this.forced !== null) k = this.forced;
    else switch (this.mode) {
      case 'fuzz': k = this.fuzz(); break;
      case 'greedy': k = this.greedy(); break;
      case 'sloppy': k = this.sloppy(); break;
      case 'run': case 'replay': k = this.refFrames[this.frame - 1] ?? ''; break;
      default: k = '';
    }
    const prev = this.held;
    this.held = k;
    if (k) this.pressedSinceSpawn = true;
    this.frames.push(k);
    return { l: k.includes('l'), r: k.includes('r'), u: k.includes('u'), d: k.includes('d'), jump: k.includes('j'), jumpP: k.includes('j') && !prev.includes('j'), sling: k.includes('s'), stakeP: k.includes('k') && !prev.includes('k') };
  }
  trace(): Trace { return toTrace(this.frames); }

  roomName() { const g = this.g as G; return g.world === g.main ? String(g.room) : g.world.name; }
  fail(kind: string, msg: string, once = true) {
    if (once && this.failKinds.has(kind)) return;
    this.failKinds.add(kind);
    const g = this.g as G, p = g.p;
    this.fails.push({ kind, frame: this.frame, t: +(this.frame / 60).toFixed(3), room: this.roomName(), x: Math.round(p.b.x), y: Math.round(p.b.y), msg, state: { ...g.state(), vx: p.b.vx, vy: p.b.vy, gameRoom: g.room, roomSpawn: g.roomSpawn, st: p.st } });
  }

  // ── the monitor: runs at the start of every frame of play ──
  observe() {
    const g = this.g as G, p = g.p, b = p.b, W = g.world, f = this.frame;
    const room = this.roomName();
    if (room !== this.curRoom) {
      if (this.curRoom && this.rooms[this.curRoom] && this.rooms[this.curRoom].clearF < 0) this.rooms[this.curRoom].clearF = f;
      this.curRoom = room;
      if (!this.rooms[room]) this.rooms[room] = { deaths: 0, enterF: f, clearF: -1, attempts: 1 };
      this.events.push({ f, k: 'room', room, x: b.x, y: b.y });
      if (this.mode === 'sloppy') this.onRoom();
    }
    if ((g.phase === 'tally' || p.st === 'goal') && !this.done) { this.done = true; this.goalF = f; const rs = this.rooms[room]; if (rs && rs.clearF < 0) rs.clearF = f; }
    if (![b.x, b.y, b.vx, b.vy].every(Number.isFinite)) this.fail('nan', `position/velocity not finite: ${b.x},${b.y},${b.vx},${b.vy}`);
    // deaths and respawns
    if (g.deathsCity > this.lastDeaths) {
      this.lastDeaths = g.deathsCity;
      const rs = this.rooms[room]; if (rs) { rs.deaths++; (rs.at ||= []).push(`${Math.floor(b.x / T)},${Math.floor((b.y - 1) / T)} ${p.deathKind}`); }
      const since = f - this.spawnF;
      const nearSpawn = this.spawnF > 0 && since < 60;
      this.events.push({ f, k: 'death', room, x: b.x, y: b.y, a: p.deathKind });
      if (nearSpawn) { this.quick++; this.quickSince.push(since); this.quickIdle.push(!this.pressedSinceSpawn); } else { this.quick = 0; this.quickSince = []; this.quickIdle = []; }
      if (this.quick >= 3) {
        const q = this.quickSince.slice(-3), qi = this.quickIdle.slice(-3), instant = q.some((x, i) => x <= 18 && qi[i]);
        this.fail(instant ? 'respawn-loop' : 'spawn-near-danger', `3 deaths each within 1 s of respawning at ${this.spawnKey} (frames after respawn: ${q.join(', ')}; last death: ${p.deathKind}; keys then: '${this.held}')`);
      }
    }
    if (this.lastP !== p) {
      if (this.lastP) {
        const key = `${W.name}:${Math.round(b.x)},${Math.round(b.y)}`;
        if (key !== this.spawnKey) { this.quick = Math.min(this.quick, 1); this.quickSince = this.quickSince.slice(-1); }
        this.spawnKey = key; this.spawnF = f; this.pressedSinceSpawn = false;
        this.events.push({ f, k: 'respawn', room, x: b.x, y: b.y });
        const rs = this.rooms[room]; if (rs) rs.attempts++;
        const u = under(g, b.x, b.y);
        if (u === 'water' || u === 'hazard' || u === 'void') this.fail('spawn-' + u, `respawned at ${key} above ${u}`);
        if (inSolid(g, b.x, b.y)) this.fail('spawn-in-solid', `respawned inside solid at ${key}`);
        if (cell(W, Math.floor(b.x / T), Math.floor((b.y - 5) / T)) === S_WATER || b.y - 5 > W.floodLevel()) this.fail('spawn-in-water', `respawned in water at ${key}`);
        if (this.mode === 'sloppy') this.onRespawn();
      }
      this.lastP = p;
    }
    if (p.st === 'dead' || p.st === 'goal' || g.phase !== 'play') { this.pos.length = 0; this.keysWin.length = 0; return; }
    // stuck inside solids
    if (inSolid(g, b.x, b.y) && p.st !== 'door') { if (++this.solidF > 15) this.fail('in-solid', `inside a solid tile for 0.25 s at ${Math.round(b.x)},${Math.round(b.y)} (st ${p.st})`); } else this.solidF = 0;
    // outside the level / outside every room
    if (b.x < 0 || b.x > W.w * T || b.y > W.h * T + 40 || b.y < -400) { if (++this.oobF > 30) this.fail('out-of-bounds', `outside the level at ${Math.round(b.x)},${Math.round(b.y)}`); } else this.oobF = 0;
    if (b.y < 0) { if (++this.aboveF > 90) this.fail('above-map', `above the top of the map for 1.5 s at ${Math.round(b.x)},${Math.round(b.y)} (off screen)`); } else this.aboveF = 0;
    if (!g.slide && W.rooms.length && b.y >= 0 && W.roomAt(b.x, b.y - 9) < 0) { if (++this.outF > 30) this.fail('outside-rooms', `in no room for 0.5 s at ${Math.round(b.x)},${Math.round(b.y)} (camera held in room ${g.room}; he is off screen)`); } else this.outF = 0;
    // stuck: unmoved for 8 s while pressing left, right and jump
    this.pos.push([b.x, b.y]); this.keysWin.push(this.held);
    if (this.pos.length > 480) { this.pos.shift(); this.keysWin.shift(); }
    if (this.pos.length === 480 && f % 30 === 0) {
      let mx = 0; const [x0, y0] = this.pos[0];
      for (const [x, y] of this.pos) mx = Math.max(mx, Math.abs(x - x0), Math.abs(y - y0));
      // a fair try: >= 0.5 s each of left alone and right alone, and 3+ jump presses
      let nl = 0, nr = 0, nj = 0;
      this.keysWin.forEach((k, i) => { if (k.includes('l') && !k.includes('r')) nl++; if (k.includes('r') && !k.includes('l')) nr++; if (k.includes('j') && !(this.keysWin[i - 1] || '').includes('j')) nj++; });
      if (mx < 6 && nl >= 30 && nr >= 30 && nj >= 3) this.fail('stuck', `unmoved (<6 px) for 8 s while pressing left, right and jump, at ${Math.round(b.x)},${Math.round(b.y)} st ${p.st}`);
    }
  }

  // ── fuzz: random segments of inputs ──
  fuzz(): string {
    const R = this.rand;
    if (this.seg <= 0) {
      const u = R();
      this.seg = u < 0.5 ? 2 + Math.floor(R() * 18) : u < 0.85 ? 20 + Math.floor(R() * 40) : 60 + Math.floor(R() * 120);
      const d = R();
      let k = d < 0.45 ? 'r' : d < 0.7 ? 'l' : '';
      if (R() < 0.1) k += 'u';
      if (R() < 0.08) k += 'd';
      this.segJ = R() < 0.4 ? 1 + Math.floor(R() * Math.min(this.seg, 30)) : 0;
      this.segS = R() < 0.15 ? 5 + Math.floor(R() * 110) : 0;
      if (R() < 0.08) k += 'k';
      if (R() < 0.05) { k = ''; this.segJ = 0; this.segS = 0; }       // stand still
      if (R() < 0.05) k = 'mash';
      this.segKeys = k;
    }
    this.seg--;
    if (this.segKeys === 'mash') { let k = ''; for (const c of ['l', 'r', 'j', 's', 'k']) if (R() < 0.35) k += c; return k; }
    let k = this.segKeys.replace('k', this.held.includes('k') ? '' : 'k');
    if (this.segJ > 0) { this.segJ--; k += 'j'; }
    if (this.segS > 0) { this.segS--; k += 's'; }
    return k;
  }

  // ── greedy: head for the goal; when blocked try jumps, whirls, stakes, climbs, backing up ──
  dirToGoal(): number {
    const g = this.g as G, W = g.world;
    if (W !== g.main) { const d = W.doors.find((q: { to: string }) => q.to === 'back'); return d ? Math.sign(d.x - g.p.b.x) || 1 : 1; }
    return W.goal ? Math.sign(W.goal.x - g.p.b.x) || 1 : 1;
  }
  greedy(): string {
    const g = this.g as G, p = g.p, b = p.b, W = g.world, R = this.rand;
    if (this.plan.length) return this.plan.shift()!;
    const dir = this.dirToGoal(), D = dir > 0 ? 'r' : 'l', B = dir > 0 ? 'l' : 'r';
    if (p.st === 'whirl') { const [, , good] = p.flingDir(); return (good && p.tier() >= 2) || p.whirlT > 1.6 ? D : 's' + D; }
    if (p.st === 'band') return p.stretch < 26 + R() * 8 ? (p.stake!.face > 0 ? 'l' : 'r') : '';
    if (p.st === 'climb') return (R() < 0.97 ? 'u' : 'j') + (R() < 0.3 ? D : '');
    // progress toward the goal
    const px = b.x * dir;
    if (px > this.progressX + 4) { this.progressX = px; this.noProg = 0; } else this.noProg++;
    if (W !== g.main && W.doors.some((q: { to: string; x: number; y: number }) => q.to === 'back' && Math.abs(q.x - b.x) < 8 && Math.abs(q.y - b.y) < 6) && b.ground) return 'u';
    if (this.noProg > 90) {
      this.noProg = 0; this.progressX = -1e9;
      const s = this.strat++ % 7;
      const rep = (k: string, n: number) => Array(n).fill(k) as string[];
      if (s === 0) this.plan = rep(D + 'j', 26);
      else if (s === 1) this.plan = [...rep(B, 18 + Math.floor(R() * 20)), ...rep(D, 12), ...rep(D + 'j', 24)];
      else if (s === 2) this.plan = [...rep('s', 56 + Math.floor(R() * 30))];
      else if (s === 3) this.plan = [...rep('k', 2), ...rep('', 28), ...rep(D, 8), ...rep(B, 40), ''];
      else if (s === 4) this.plan = [...rep('u', 40), ...rep('uj', 2)];
      else if (s === 5) this.plan = [...rep(D + 'j', 14), ...rep(D + 's', 40), ...rep(D, 10)];
      else this.plan = rep(B, 60 + Math.floor(R() * 90));
      return this.plan.shift()!;
    }
    if (R() < 0.02) this.plan = Array(4 + Math.floor(R() * 10)).fill(R() < 0.5 ? B : '');
    const ahead = (dx: number, dy: number) => cell(W, Math.floor((b.x + dx * dir) / T), Math.floor((b.y + dy) / T));
    let k = D;
    if (b.ground) {
      const wall = isBlock(ahead(10, -8)) || isBlock(ahead(10, -20));
      let gap = 0;
      for (let d = 8; d < 120; d += 8) { const c = ahead(d, 2); if (isTop(c) || (c >= 3 && c <= 4)) break; gap = d; }
      const water = ahead(24, 8) === S_WATER || ahead(24, 24) === S_WATER;
      const haz = ahead(14, -4) === S_HAZARD || ahead(14, 4) === S_HAZARD;
      if ((gap > 64 || water) && R() < 0.5) this.plan = Array(56 + Math.floor(R() * 20)).fill('s');
      else if (wall || gap > 8 || haz || water) { this.plan = Array(8 + Math.floor(R() * 18)).fill(D + 'j'); }
      if (codeAt2(W, b.x, b.y - 14) === S_CLIMB && R() < 0.3) this.plan = Array(30).fill('u');
    } else {
      if (this.held.includes('j') && b.vy < 0) k += 'j';
      // over a gap or water and falling: float with a whirl
      if (b.vy > 60 && p.whirlAvail && R() < 0.08) { let fl = true; for (let d = 0; d < 80; d += 16) { const c = cell(W, Math.floor(b.x / T), Math.floor((b.y + d) / T)); if (isTop(c)) fl = false; } if (fl) this.plan = Array(30 + Math.floor(R() * 30)).fill('s' + D); }
    }
    return k;
  }

  // ── sloppy: a reference run played with reaction delay and timing jitter, room by room ──
  startRef(run: Trace | null | undefined, first: boolean) {
    const R = this.rand;
    if (!run || !run.length) { this.ref = null; return; }
    this.ref = run;
    const n = Math.ceil(run[run.length - 1][0] * 60) + 2;
    const fr = fromTrace(run, n);
    // jitter each key change by N(0, 2.5 frames), clipped to +-6; reaction 0.15-0.3 s at the start of a retry
    const out: string[] = [];
    let i = 0;
    while (i < fr.length) {
      let j = i; while (j < fr.length && fr[j] === fr[i]) j++;
      let len = j - i;
      const jit = Math.max(-6, Math.min(6, Math.round(gauss(R) * 2.5)));
      len = Math.max(1, len + jit);
      for (let k = 0; k < len; k++) out.push(fr[i]);
      i = j;
    }
    this.refDelay = first ? 0 : 9 + Math.floor(R() * 9);
    this.refFrames = out; this.refI = 0;
  }
  onRoom() { /* the reference keeps going across rooms */ }
  onRespawn() {
    const rr = this.refRun?.rooms?.[this.roomName()];
    if (rr) this.startRef(rr, false); else { this.ref = null; this.refFrames = []; }
  }
  sloppy(): string {
    if (this.refDelay > 0) { this.refDelay--; return ''; }
    if (this.ref && this.refI < this.refFrames.length) return this.refFrames[this.refI++];
    return this.greedy();
  }
}
function gauss(R: () => number) { let u = 0, v = 0; while (u === 0) u = R(); while (v === 0) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function codeAt2(W: Sling2Game['world'], x: number, y: number) { return cell(W, Math.floor(x / T), Math.floor(y / T)); }

// ── the explorer: go-explore over snapshots (cells = room, 16 px position, stakes, ground) ──
export interface ExploreOut {
  cells: number; iters: number; frames: number;
  rooms: Record<string, { firstF: number; path: string[] | null; from: string[] }>;
  goal: { f: number; frames: string[] } | null;
  lamps: { x: number; y: number; lit: boolean }[];
  fails: Fail[];
}
interface Cell { snap: Snap; parent: number; seq: string[]; n: number; score: number; room: string; depth: number }

const rep = (k: string, n: number) => Array(Math.max(0, n)).fill(k) as string[];
export function macro(R: () => number, face: number): string[] {
  const D = R() < 0.62 ? (face > 0 ? 'r' : 'l') : face > 0 ? 'l' : 'r';
  const n = (a: number, b: number) => a + Math.floor(R() * (b - a));
  const u = R();
  if (u < 0.16) return rep(D, n(6, 40));
  if (u < 0.42) { const h = n(3, 24); return [...rep(R() < 0.8 ? D + 'j' : 'j', h), ...rep(R() < 0.75 ? D : '', n(4, 40))]; }
  if (u < 0.55) { const w = n(4, 80); return [...rep(R() < 0.3 ? D + 's' : 's', w), ...rep(R() < 0.5 ? D : '', n(6, 40))]; }
  if (u < 0.66) { const h = n(4, 20); return [...rep(D + 'j', h), ...rep(R() < 0.5 ? D : '', n(0, 20)), ...rep('s', n(10, 70)), ...rep(R() < 0.5 ? D : '', n(6, 40))]; }
  if (u < 0.72) { const B = D === 'r' ? 'l' : 'r'; return ['k', 'k', ...rep('', 28), ...rep(D, n(4, 14)), ...rep(B, n(10, 50)), ...rep('', n(10, 50))]; }
  if (u < 0.8) return [...rep(R() < 0.5 ? 'u' : 'd', n(10, 60)), ...rep(R() < 0.5 ? D + 'u' : 'u', n(0, 30))];
  if (u < 0.84) return ['u', 'u', ...rep('', 50)];
  if (u < 0.9) return rep('', n(5, 50));
  return rep(D + 'j', n(10, 26)).concat(rep(D, n(10, 30)));
}

/** Explore from the current state for `iters` macro-steps. Pure stepping: no drawing. */
export function explore(g: Sling2Game, ctl: Ctl, opts: { iters: number; seed: number; ms?: number; stopAtGoal?: boolean; maxDepth?: number }): ExploreOut {
  const G2 = g as G, R = rng(opts.seed * 31 + 7), t0 = Date.now();
  const NONE = { keys: new Set<string>(), pressed: new Set<string>(), ptrs: [], released: [], touch: false, hover: null };
  const key = () => { const p = G2.p, b = p.b; return `${G2.world.name}|${G2.room}|${Math.floor(b.x / 16)}|${Math.floor(b.y / 16)}|${p.stakes}|${p.stake ? 1 : 0}|${b.ground ? 1 : 0}|${p.st === 'climb' ? 1 : 0}`; };
  const cells: Cell[] = [];
  const index = new Map<string, number>();
  const rooms: ExploreOut['rooms'] = {};
  const room0 = ctl.roomName();
  const add = (parent: number, seq: string[], depth: number) => {
    const k = key(); if (index.has(k)) return;
    const rn = ctl.roomName();
    index.set(k, cells.length);
    cells.push({ snap: snapshot(g, ctl), parent, seq, n: 0, score: 0, room: rn, depth });
    if (!rooms[rn]) rooms[rn] = { firstF: ctl.frame, path: null, from: [] };
  };
  const pathOf = (ci: number, extra: string[] = []) => { const parts: string[][] = [extra]; let c = ci; while (c >= 0) { parts.push(cells[c].seq); c = cells[c].parent; } return parts.reverse().flat(); };
  const lampsLit = new Set<number>();
  ctl.monitor = false;
  add(-1, [], 0);
  rooms[room0].path = [];
  const deaths0 = g.deathsCity;
  let frames = 0, it = 0, goal: ExploreOut['goal'] = null;
  const fails: Fail[] = [];
  const failSeen = new Set<string>();
  for (; it < opts.iters; it++) {
    if (opts.ms && Date.now() - t0 > opts.ms) break;
    // choose a cell: fewer visits first, rooms reached later and deeper cells favoured a little
    let ci = 0, best = -1;
    for (let k = 0; k < 24; k++) {
      const c = Math.floor(R() * cells.length), C = cells[c];
      const s = 1 / Math.sqrt(1 + C.n) + 0.15 * Math.min(1, C.depth / 40) + R() * 0.2;
      if (s > best) { best = s; ci = c; }
    }
    const C = cells[ci]; C.n++;
    if (opts.maxDepth && C.depth >= opts.maxDepth) continue;
    restore(g, ctl, C.snap);
    const seq = macro(R, G2.p.face);
    const done: string[] = [];
    const d0 = g.deathsCity;
    let parent = ci, solidN = 0, outN = 0;
    const w0 = G2.world;
    for (let i = 0; i < seq.length; i++) {
      // through a door: let go of the keys while the fade finishes (held ↑ would walk straight back out)
      if ((G2.world !== w0 || G2.p.st === 'door') && seq[i] !== '') seq.splice(i, seq.length - i, ...rep('', 60));
      ctl.forced = seq[i];
      g.step(1 / 60, NONE as never); frames++;
      (g as unknown as { sfx: string[] }).sfx.length = 0;
      done.push(seq[i]);
      const p = G2.p, b = p.b;
      if (![b.x, b.y, b.vx, b.vy].every(Number.isFinite)) { fails.push({ kind: 'nan', frame: ctl.frame, t: ctl.frame / 60, room: ctl.roomName(), x: b.x, y: b.y, msg: 'not finite (explorer)', state: { trace: toTrace(pathOf(parent, done)) } }); break; }
      if (g.deathsCity !== d0) break;
      if (p.st !== 'door' && inSolid(g, b.x, b.y)) solidN++; else solidN = 0;
      if (!G2.slide && G2.world.rooms.length && b.y >= 0 && G2.world.roomAt(b.x, b.y - 9) < 0) outN++; else outN = 0;
      for (const [kind, n, need] of [['in-solid', solidN, 15], ['outside-rooms', outN, 30]] as [string, number, number][]) {
        const fk = kind + '|' + ctl.roomName();
        if (n >= need && !failSeen.has(fk)) { failSeen.add(fk); fails.push({ kind, frame: ctl.frame, t: ctl.frame / 60, room: ctl.roomName(), x: b.x, y: b.y, msg: `${kind === 'in-solid' ? 'inside a solid tile' : 'in no room (off screen)'} for ${need} frames at ${Math.round(b.x)},${Math.round(b.y)} st ${p.st} (explorer)`, state: { trace: toTrace(pathOf(parent, done)) } }); }
      }
      if (g.phase === 'tally' || p.st === 'goal') { if (!goal) goal = { f: ctl.frame, frames: pathOf(parent, done) }; break; }
      G2.world.checks.forEach((c: { lit: boolean }, j: number) => { if (c.lit && G2.world === G2.main) lampsLit.add(j); });
      if (i % 6 === 5 && !G2.slide && !G2.pending && G2.fadeDir === 0 && p.st !== 'door' && p.st !== 'dead') {
        const k = key();
        if (!index.has(k)) {
          const rn = ctl.roomName();
          const newRoom = !rooms[rn];
          add(parent, done.splice(0), C.depth + 1);
          parent = cells.length - 1;
          if (newRoom) { rooms[rn].path = pathOf(parent); rooms[rn].from.push(cells[ci].room); }
          else if (!rooms[rn].from.includes(cells[ci].room) && rn !== cells[ci].room) rooms[rn].from.push(cells[ci].room);
        }
      }
    }
    if (goal && opts.stopAtGoal) break;
  }
  void deaths0;
  ctl.forced = null; ctl.monitor = true;
  const W = G2.main;
  return { cells: cells.length, iters: it, frames, rooms, goal, lamps: W.checks.map((c: { x: number; y: number }, j: number) => ({ x: c.x, y: c.y, lit: lampsLit.has(j) })), fails };
}
