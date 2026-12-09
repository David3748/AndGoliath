// Sling 2: a level built from a city pack's ASCII map (or one of its rooms): the tile grid, the
// collectibles, bump blocks, checkpoints, the goal, the enemies and the moving things. Pure (no DOM).
import { T, type CityPack, type TileRule, type Entity, type EnemyDef, type Room } from './api';
import { hash } from './pix';
import { SOLID_CODE, S_NONE, S_WATER, S_BUMP, S_FULL, S_ONEWAY, S_HAZARD, cell, isBlock, isTop, moveBody, newHit, type Grid, type Plat, type Body } from './physics2';

export interface Item { kind: 'stone' | 'spark' | 'y' | 'heart'; x: number; y: number; got: boolean; t: number; vy?: number; pop?: boolean; key: string }
export interface Bump { tx: number; ty: number; content: 'sparks' | 'y'; used: boolean; anim: number }
export interface Check { x: number; y: number; lit: boolean; t: number }
export interface Enemy {
  def: EnemyDef; ch: string; x: number; y: number; x0: number; y0: number; vx: number; vy: number;
  face: number; alive: boolean; dead: number; squash: boolean; t: number; frame: number; ground: boolean;
  st: number; timer: number; tx: number; ty: number;
}
export interface PlatEnt { e: Entity; p: Plat; x0: number; y0: number; tile: string; fall?: { t: number; vy: number; down: boolean; gone: number } }
export interface Wind { x: number; y: number; w: number; h: number; fx: number; fy: number; period: number }
export interface Flood { startX: number; speed: number; maxY: number; level: number; base: number; active: boolean }
export interface Door { x: number; y: number; to: string }
export interface Sign { x: number; y: number; text: string }
export interface RoomBox { i: number; x: number; y: number; w: number; h: number; spawn: { x: number; y: number } | null }

export const RULES: Record<string, TileRule> = {
  '~': { solid: 'water', tile: 'water_top', animated: true },
  'w': { solid: 'water', tile: 'water', animated: true },
  '^': { solid: 'hazard', tile: 'spikes' },
  '=': { solid: 'oneway', tile: 'ledge' },
  '#': { solid: 'full', tile: 'solid' },
  '?': { solid: 'bump', tile: 'bump' },
  '!': { solid: 'bump', tile: 'bump' },
};

export class World implements Grid {
  w: number; h: number;
  code: Uint8Array;
  rule: (TileRule | null)[];
  plats: Plat[] = [];
  platEnts: PlatEnt[] = [];
  items: Item[] = [];
  bumps = new Map<number, Bump>();
  checks: Check[] = [];
  goal: { x: number; y: number } | null = null;
  start = { x: 24, y: 64 };
  enemies: Enemy[] = [];
  winds: Wind[] = [];
  floods: Flood[] = [];
  doors: Door[] = [];
  signs: Sign[] = [];
  decor: Entity[] = [];
  goliath: Entity | null = null;
  conveyors: Plat[] = [];
  rooms: RoomBox[] = [];
  legend: Record<string, TileRule>;
  dirty = new Set<number>();         // cells whose cached paint changed (broken blocks)
  stonesTotal = 0;
  t = 0;
  map: string[];

  constructor(public pack: CityPack, public name: string, room?: Room) {
    const map = room ? room.map : pack.map;
    this.legend = { ...pack.legend, ...(room?.legend || {}) };
    this.h = map.length;
    this.w = Math.max(...map.map((r) => r.length));
    this.map = map.map((r) => r.padEnd(this.w, ' '));
    this.code = new Uint8Array(this.w * this.h);
    this.rule = new Array(this.w * this.h).fill(null);
    const warned = new Set<string>();
    for (let ty = 0; ty < this.h; ty++) for (let tx = 0; tx < this.w; tx++) {
      const ch = this.map[ty][tx], i = ty * this.w + tx;
      const cx = tx * T + T / 2, cy = ty * T + T / 2, key = `${name}:${tx},${ty}`;
      if (ch === ' ' || ch === '.') continue;
      if (ch === '@') { this.start = { x: cx, y: (ty + 1) * T }; continue; }
      if (ch === 'o') { this.items.push({ kind: 'stone', x: cx, y: cy, got: false, t: 0, key }); this.stonesTotal++; continue; }
      if (ch === '*') { this.items.push({ kind: 'spark', x: cx, y: cy, got: false, t: 0, key }); continue; }
      if (ch === 'y') { this.items.push({ kind: 'y', x: cx, y: cy, got: false, t: 0, key }); continue; }
      if (ch === 'K') { this.checks.push({ x: cx, y: (ty + 1) * T, lit: false, t: 0 }); continue; }
      if (ch === 'G') { this.goal = { x: cx, y: (ty + 1) * T }; continue; }
      const def = pack.enemies[ch];
      if (def && !this.legend[ch]) { this.spawnEnemy(def, ch, cx, (ty + 1) * T); continue; }
      const rule = RULES[ch] && !this.legend[ch] ? RULES[ch] : this.legend[ch] || RULES[ch];
      if (!rule) { if (!warned.has(ch)) { warned.add(ch); console.warn(`[sling2] ${pack.id}: no legend for '${ch}'`); } continue; }
      this.code[i] = SOLID_CODE[rule.solid] ?? S_NONE;
      this.rule[i] = rule;
      if (ch === '?' || ch === '!' || (rule.solid === 'bump')) this.bumps.set(i, { tx, ty, content: ch === '!' ? 'y' : 'sparks', used: false, anim: 0 });
    }
    for (const e of room ? room.entities || [] : pack.entities) this.addEntity(e);
    if (!this.rooms.length) {
      // no rooms given: every 20-tile slice (full height) is one; a short last slice joins the one before
      const n = Math.max(1, Math.floor(this.w / 20));
      for (let k = 0; k < n; k++) { const x0 = k * 20, x1 = k === n - 1 ? this.w : x0 + 20; this.rooms.push({ i: k, x: x0 * T, y: 0, w: (x1 - x0) * T, h: this.h * T, spawn: null }); }
      if (room) this.rooms = [{ i: 0, x: 0, y: 0, w: this.w * T, h: this.h * T, spawn: null }];
    }
    // an explicit spawn must be somewhere he can stand: fix up (and say so) when it isn't
    for (const r of this.rooms) if (r.spawn && !this.safeAt(r.spawn.x, r.spawn.y, 1)) {
      const fix = this.nearestSafe(r.spawn.x, r.spawn.y, r);
      if (typeof console !== 'undefined') console.warn(`[sling2] ${pack.id}/${name}: room ${r.i} spawn (${(r.spawn.x - 8) / T}, ${r.spawn.y / T - 1}) is unsafe; using ${fix ? `(${(fix.x - 8) / T}, ${fix.y / T - 1})` : 'the room entry'}`);
      r.spawn = fix;
    }
  }
  /** Can he safely stand with his feet at (x, y)? Static ground under both feet edges, no water, hazard
   *  or block in his body, no hazard or water right beside him, above any flood. */
  safeAt(x: number, y: number, margin = 1): boolean {
    if (!(y > 0 && y < this.h * T && x > 0 && x < this.w * T)) return false;
    const ty = Math.floor(y / T);
    if (Math.abs(ty * T - y) > 0.5) return false;
    for (const fx of [x - 3, x + 3]) { const c = this.at(Math.floor(fx / T), ty); if (!(c === S_FULL || c === S_ONEWAY || c === S_BUMP || c === 9)) return false; }
    // no water or hazard within `margin` tiles (feet level and body), no block in the body
    const m = 10 + (margin - 1) * T;
    for (let yy = y - 18; yy <= y + 4; yy += 6) for (let xx = x - m; xx <= x + m; xx += 5) {
      const c = this.at(Math.floor(xx / T), Math.floor(yy / T));
      if (c === S_WATER || c === S_HAZARD) return false;
      if (yy < y && Math.abs(xx - x) <= 4 && isBlock(c)) return false;
    }
    // nowhere an enemy starts (they reset there when he respawns) or stands now
    for (const e of this.enemies) if ((Math.abs(e.x0 - x) < 40 && Math.abs(e.y0 - y) < 40) || (e.alive && Math.abs(e.x - x) < 40 && Math.abs(e.y - y) < 40)) return false;
    if (y - 18 > this.floodLevel()) return false;
    return true;
  }
  /** The nearest safe standing spot to (x, y) inside a room (px), or null. */
  nearestSafe(x: number, y: number, r: RoomBox): { x: number; y: number } | null {
    return this.nearestSafeM(x, y, r, 2) || this.nearestSafeM(x, y, r, 1);
  }
  nearestSafeM(x: number, y: number, r: RoomBox, margin: number): { x: number; y: number } | null {
    let best: { x: number; y: number } | null = null, bd = Infinity;
    for (let ty = Math.floor(r.y / T) + 2; ty < Math.ceil((r.y + r.h) / T); ty++) for (let tx = Math.floor(r.x / T); tx < Math.ceil((r.x + r.w) / T); tx++) {
      const px = tx * T + T / 2, py = ty * T;
      if (!this.safeAt(px, py, margin)) continue;
      const d = Math.hypot(px - x, (py - y) * 1.5);
      if (d < bd) { bd = d; best = { x: px, y: py }; }
    }
    return best;
  }
  /** The room holding a point (px), preferring `cur` when rooms overlap. */
  roomAt(x: number, y: number, cur = -1): number {
    const inR = (r: RoomBox) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
    if (cur >= 0 && this.rooms[cur] && inR(this.rooms[cur])) return cur;
    for (const r of this.rooms) if (inR(r)) return r.i;
    return -1;
  }

  spawnEnemy(def: EnemyDef, ch: string, x: number, y: number) {
    this.enemies.push({ def, ch, x, y, x0: x, y0: y, vx: 0, vy: 0, face: -1, alive: true, dead: 0, squash: false, t: hash(x, y) * 3, frame: 0, ground: true, st: 0, timer: hash(y, x) * 0.8, tx: 0, ty: 0 });
  }

  addEntity(e: Entity) {
    const n = (k: string, d = 0) => (typeof e[k] === 'number' ? (e[k] as number) : d);
    const x = e.x * T, y = e.y * T;
    switch (e.kind) {
      case 'mover': case 'faller': case 'train': case 'boat': case 'blink': {
        const p: Plat = { x, y, w: Math.max(1, n('w', 2)) * T, dx: 0, dy: 0, carry: 0, on: true, kind: e.kind, ridden: false };
        this.plats.push(p);
        this.platEnts.push({ e, p, x0: x, y0: y, tile: typeof e.tile === 'string' ? e.tile : e.kind, fall: e.kind === 'faller' ? { t: 0, vy: 0, down: false, gone: 0 } : undefined });
        break;
      }
      case 'conveyor': {
        const p: Plat = { x, y, w: n('w', 2) * T, dx: 0, dy: 0, carry: n('speed', 2) * T, on: true, kind: 'conveyor', ridden: false };
        this.plats.push(p); this.conveyors.push(p);
        this.platEnts.push({ e, p, x0: x, y0: y, tile: typeof e.tile === 'string' ? e.tile : 'conveyor' });
        break;
      }
      case 'wind': this.winds.push({ x, y, w: n('w', 4) * T, h: n('h', 4) * T, fx: n('fx', 0), fy: n('fy', 0), period: n('period', 0) }); break;
      case 'flood': { const base = this.h * T + 8; this.floods.push({ startX: n('startX', e.x) * T, speed: n('speed', 0.5) * T, maxY: n('maxY', 2) * T, level: base, base, active: false }); break; }
      case 'sign': this.signs.push({ x: x + T / 2, y: y + T, text: String(e.text || '') }); break;
      case 'door': this.doors.push({ x: x + T / 2, y: y + T, to: String(e.to || 'back') }); break;
      case 'decor': this.decor.push(e); break;
      case 'goliath': this.goliath = e; break;
      case 'room': {
        const sp = typeof e.sx === 'number' && typeof e.sy === 'number' ? { x: (e.sx as number) * T + T / 2, y: ((e.sy as number) + 1) * T } : null;
        this.rooms.push({ i: this.rooms.length, x, y, w: n('w', 20) * T, h: n('h', 12) * T, spawn: sp });
        break;
      }
    }
  }

  at(tx: number, ty: number) { return cell(this, tx, ty); }
  ruleAt(tx: number, ty: number) { return tx < 0 || ty < 0 || tx >= this.w || ty >= this.h ? null : this.rule[ty * this.w + tx]; }
  setCell(tx: number, ty: number, c: number, rule: TileRule | null) {
    const i = ty * this.w + tx; this.code[i] = c; this.rule[i] = rule;
    for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) this.dirty.add((ty + j) * this.w + tx + k);
  }
  floodLevel() { let l = Infinity; for (const f of this.floods) l = Math.min(l, f.level); return l; }

  /** Move the moving things one step. `riderOn(p)` says whether David stands on p (fallers). */
  stepEntities(dt: number, px: number) {
    this.t += dt;
    const t = this.t;
    for (const pe of this.platEnts) {
      const { e, p } = pe;
      const n = (k: string, d = 0) => (typeof e[k] === 'number' ? (e[k] as number) : d);
      const ox = p.x, oy = p.y;
      const orb = e.orbit as { r?: number; period?: number; phase?: number } | undefined;
      if (e.kind === 'mover' && orb && typeof orb === 'object') {
        // an orbit: (x, y) is the centre; the platform's top-left goes round it (Ferris wheel cabins, clock gears)
        const a = (2 * Math.PI * t) / (orb.period || 6) + 2 * Math.PI * (orb.phase || 0), r = (orb.r || 2) * T;
        p.x = pe.x0 + r * Math.cos(a) - p.w / 2; p.y = pe.y0 + r * Math.sin(a);
      } else if (e.kind === 'mover' || e.kind === 'boat') {
        const path = (Array.isArray(e.path) ? e.path : [0, 0]) as number[];
        const per = n('period', 4), u = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / per + n('phase', 0) * 2 * Math.PI);
        p.x = pe.x0 + path[0] * T * u; p.y = pe.y0 + path[1] * T * u;
        if (e.kind === 'boat') p.y += Math.round(Math.sin(t * 2.2 + pe.x0) * 1.5);
      } else if (e.kind === 'train') {
        const sp = n('speed', 4) * T, per = n('period', 10);
        const u = ((t + n('phase', 0) * per) % per + per) % per;
        p.x = pe.x0 + sp * u;
      } else if (e.kind === 'blink') {
        const per = n('period', 2), ph = n('phase', 0), duty = n('duty', 0.6);
        p.on = (((t / per + ph) % 1) + 1) % 1 < duty;
      } else if (e.kind === 'faller' && pe.fall) {
        const f = pe.fall;
        if (f.gone > 0) { f.gone -= dt; if (f.gone <= 0) { p.x = pe.x0; p.y = pe.y0; p.on = true; f.t = 0; f.vy = 0; f.down = false; } }
        else if (f.down) { f.vy = Math.min(420, f.vy + 900 * dt); p.y += f.vy * dt; if (p.y > this.h * T + 40) { p.on = false; f.gone = 2.5; } }
        else if (p.ridden || f.t > 0) { f.t += dt; if (f.t > 0.45) f.down = true; }
      }
      p.dx = p.x - ox; p.dy = p.y - oy;
      // a train that wraps back to its start leaves its rider where he is rather than dragging him back
      if (e.kind === 'train' && Math.abs(p.dx) > T) p.dx = 0;
      p.ridden = false;
    }
    for (const f of this.floods) {
      if (!f.active && px >= f.startX) f.active = true;
      if (f.active) f.level = Math.max(f.maxY, f.level - f.speed * dt);
    }
    for (const b of Array.from(this.bumps.values())) if (b.anim > 0) b.anim = Math.max(0, b.anim - dt);
    for (const c of this.checks) c.t += dt;
    for (const it of this.items) {
      it.t += dt;
      if (it.pop && it.vy !== undefined) { it.vy += 700 * dt; it.y += it.vy * dt; if (it.vy > 0 && it.t > 0.5) it.got = true; }
    }
  }

  /** Enemies near the camera move by their behaviour; the player's feet are at (px, py). */
  stepEnemies(dt: number, camX: number, px: number, py: number) {
    for (const e of this.enemies) {
      if (!e.alive) {
        if (e.dead > 0) { e.dead -= dt; if (!e.squash) { e.vy += 900 * dt; e.x += e.vx * dt; e.y += e.vy * dt; } }
        continue;
      }
      if (e.x < camX - 64 || e.x > camX + 320 + 64) continue;
      e.t += dt;
      const d = e.def, sp = d.speed;
      if (e.st === 0 && d.behavior !== 'flyer' && d.behavior !== 'swooper') { e.face = px < e.x ? -1 : 1; e.st = 1; }
      switch (d.behavior) {
        case 'walker': case 'crab': {
          let k = 1;
          // a crab's rhythm, synced to its art (frame = floor(t * 8)): scuttle 0-9, claws up 10-15,
          // a lunge 16-19 at twice the speed, settle 20-23
          if (d.behavior === 'crab') { const ph = Math.floor(e.t * 8) % 24; k = ph < 10 ? 1 : ph < 16 ? 0 : ph < 20 ? 2 : 0; }
          e.vx = e.face * sp * k;
          this.walk(e, dt, true);
          break;
        }
        case 'roller': { e.vx = e.face * sp; this.walk(e, dt, false); break; }
        case 'hopper': {
          if (e.ground) {
            e.vx = 0; e.timer -= dt;
            if (e.timer <= 0) {
              if (!this.safeAhead(e, 20)) e.face = -e.face;
              e.vy = -250; e.vx = e.face * sp; e.ground = false; e.timer = 0.55 + hash(e.x0, Math.floor(e.t)) * 0.6;
            }
          }
          this.walk(e, dt, false);
          break;
        }
        case 'flyer': {
          const ox = e.x;
          e.x = e.x0 + Math.sin(e.t * sp / 48) * 48; e.y = e.y0 + Math.sin(e.t * 3.1) * 4;
          e.face = e.x > ox ? 1 : -1;
          break;
        }
        case 'swooper': {
          // hover, then dive at where he is, then climb back
          if (e.st <= 1) {
            e.x = e.x0 + Math.sin(e.t * 1.3) * 20; e.y = e.y0 + Math.sin(e.t * 2.7) * 3;
            e.face = px < e.x ? -1 : 1;
            e.timer -= dt;
            if (e.timer <= 0 && Math.abs(px - e.x) < 100 && py > e.y + 10) { e.st = 2; e.tx = px; e.ty = py - 8; e.timer = 0; }
          } else if (e.st === 2) {
            e.timer += dt; const u = Math.min(1, e.timer / 0.9);
            const sx = e.x0 + Math.sin((e.t - e.timer) * 1.3) * 20;
            e.x = sx + (e.tx - sx) * u * 1.6; e.y = e.y0 + (e.ty - e.y0) * Math.sin(Math.min(1, u * 1.1) * Math.PI);
            e.face = e.tx < sx ? -1 : 1;
            if (u >= 1) { e.st = 3; e.timer = 0; e.tx = e.x; }
          } else {
            e.timer += dt; const u = Math.min(1, e.timer / 1.1);
            e.x = e.tx + (e.x0 - e.tx) * u; e.y = e.y0 + (e.y - e.y0) * (1 - u);
            if (u >= 1) { e.st = 1; e.timer = 1.4; }
          }
          break;
        }
      }
      e.frame = Math.floor(e.t * 8);
      if (e.y > this.h * T + 32) { e.alive = false; e.dead = 0; }
    }
  }

  private safeAhead(e: Enemy, ahead: number) {
    const fx = e.x + e.face * ahead, tx = Math.floor(fx / T), ty = Math.floor((e.y + 2) / T);
    return isTop(this.at(tx, ty)) && !isBlock(this.at(tx, ty - 1));
  }
  private walk(e: Enemy, dt: number, turnAtLedge: boolean) {
    const b: Body = { x: e.x, y: e.y, w: e.def.w, h: e.def.h, vx: e.vx, vy: e.vy, ground: e.ground, plat: null, slope: false };
    b.vy = Math.min(400, b.vy + 900 * dt);
    // logs float on the water's surface
    const wc = this.at(Math.floor(b.x / T), Math.floor((b.y - 2) / T));
    if (e.def.behavior === 'roller' && wc === S_WATER) { b.vy = Math.min(b.vy, 0); b.y -= 20 * dt; }
    const h = moveBody(this, b, dt, newHit(), { noPlats: true });
    if (h.wall) e.face = -h.wall;
    if (turnAtLedge && b.ground && e.vx !== 0) {
      const fx = b.x + e.face * (b.w / 2 + 2);
      const c = this.at(Math.floor(fx / T), Math.floor((b.y + 2) / T));
      if (!isTop(c) && !(c >= 3 && c <= 4)) e.face = -e.face;
    }
    const wc2 = this.at(Math.floor(b.x / T), Math.floor((b.y - 1) / T));
    if (e.def.behavior === 'roller' && wc2 === S_WATER && b.vy >= 0) { const top = Math.floor((b.y - 1) / T) * T; if (this.at(Math.floor(b.x / T), Math.floor((b.y - 1) / T) - 1) !== S_WATER) { b.y = Math.min(b.y, top + 6); b.vy = 0; b.ground = true; } }
    e.x = b.x; e.y = b.y; e.vx = b.vx; e.vy = b.vy; e.ground = b.ground;
  }
}

export { S_FULL, S_ONEWAY, S_HAZARD, S_BUMP };
