// Sling 2: David. Run and jump tuned tight (acceleration, skid, variable jump, coyote time, a jump
// buffer, a little hang at the apex, stomp bounces), the shepherd's sling (hold to whirl it overhead,
// let go to be flung along the pouch's path: tiers by whirl time, one per airtime, a float while
// whirling in the air) and the staked Y (hammer it in, walk into its band, hold back, let go).
// Pure: the engine reads `ev` for sounds and particles after each step.
import { T } from './api';
import { moveBody, newHit, codeAt, S_WATER, S_CLIMB, S_BOUNCY, S_BREAK, S_BUMP, isTop, isBlock, cell, type Body, type Plat, type Hit } from './physics2';
import type { World } from './engine-world';

export interface Intent { l: boolean; r: boolean; u: boolean; d: boolean; jump: boolean; jumpP: boolean; sling: boolean; stakeP: boolean }
export const NO_INTENT: Intent = { l: false, r: false, u: false, d: false, jump: false, jumpP: false, sling: false, stakeP: false };

// ── tuning (px, px/s, px/s²) ──
export const TUNE = {
  run: 132, accG: 760, decG: 980, skid: 1700, accA: 560, decA: 160,
  jumpV: 312, gUp: 860, gCut: 2300, gDown: 1180, gApex: 0.5, apexV: 46, maxFall: 340,
  coyote: 0.1, buffer: 0.12, stomp: 240, stompHold: 345,
  // the shepherd's sling: rad/s at the start and at full speed, time to full speed, tiers, launch speeds
  om0: 5.2, om1: 11.4, ramp: 0.8, tier1: 0.35, tier2: 0.9, vTier: [175, 268, 362], gFling: 830, rad: 11,
  // aiming: the neutral launch's angle above forward, a forward launch's lift on the ground, how long a
  // direction let go of just before the release still counts, and how long one key of a held diagonal may
  // come up first (two keys never lift on the same frame) before the aim drops to the key still held
  aimNeutral: 1.0, aimFlat: 0.32, aimGrace: 0.08, aimDiagGrace: 0.1,
  // the staked Y
  stakeMax: 34, stakeV: 652, stakeAng: Math.PI / 3, plantT: 0.42,
  hurtT: 0.35, invuln: 1.4, climb: 64,
};

export type PState = 'move' | 'whirl' | 'fling' | 'climb' | 'plant' | 'band' | 'hurt' | 'dead' | 'goal' | 'door';
export interface Stake { x: number; y: number; face: number; plat: Plat | null; sink: number; wob: number; p: Plat; t: number }
export interface PEvent { k: string; x: number; y: number; a?: number; b?: number }

export class Player {
  b: Body = { x: 0, y: 0, w: 8, h: 18, vx: 0, vy: 0, ground: true, plat: null, slope: false };
  st: PState = 'move';
  stT = 0;
  face = 1;
  coyote = 0;
  buffer = 0;
  jumping = false;      // a jump in progress (variable height)
  whirlAvail = true;
  whirlT = 0;
  phi = 0;              // the pouch's angle (screen radians, about his hand)
  om = 0;
  flingTier = 0;
  flingT = 0;
  stake: Stake | null = null;
  stakes = 0;           // Y stakes carried
  stretch = 0;
  bandHome = 0;
  invuln = 0;
  squash = 0;           // + squashed (landing), - stretched (jump)
  runPh = 0;
  idleT = 0;
  landT = 1;
  skidding = false;
  wasGround = true;
  airT = 0;
  hitWall = 0;
  ev: PEvent[] = [];
  deathKind = '';
  lastHit: Hit = newHit();
  pullDir = 0;
  windX = 0;

  constructor(x: number, y: number) { this.b.x = x; this.b.y = y; }

  get x() { return this.b.x; }
  get y() { return this.b.y; }
  emit(k: string, x = this.b.x, y = this.b.y, a?: number, b?: number) { this.ev.push({ k, x, y, a, b }); }
  setState(s: PState) { this.st = s; this.stT = 0; }

  /** The whirl's centre (above his head) and the pouch, screen px. */
  hand(): [number, number] { return [this.b.x + this.face * 1, this.b.y - 22]; }
  pouch(): [number, number] { const [cx, cy] = this.hand(); return [cx + Math.cos(this.phi) * TUNE.rad, cy + Math.sin(this.phi) * TUNE.rad]; }
  /** The direction he'd be flung now (unit), and whether it's a good one (up and forward). */
  flingDir(): [number, number, boolean] {
    const s = this.face > 0 ? 1 : -1;
    // he whirls so the pouch moves forward over the top: tangent of the circle in his facing's sense
    let dx = -Math.sin(this.phi) * s, dy = Math.cos(this.phi) * s;
    if (s < 0) { dx = Math.sin(this.phi); dy = -Math.cos(this.phi); }
    const ang = Math.atan2(-dy, dx * this.face);     // above the forward horizontal
    const good = ang > 0.38 && ang < 1.25;
    return [dx, dy, good];
  }
  tier() { return this.whirlT >= TUNE.tier2 ? 2 : this.whirlT >= TUNE.tier1 ? 1 : 0; }
  // ── aim: the direction held while winding (and at release) picks the launch, 8 ways ──
  aimX = 0; aimY = 0;   // -1/0/1 each; (0, 0) = no direction held: up-forward
  aimAge = 9;           // seconds since a direction was last held (a hair of grace at release)
  /** The launch direction (unit) the current aim gives: neutral = up-forward (~57°), a forward diagonal 45°,
   *  straight forward (lifted ~18° on the ground so he leaves it), straight up, down-forward and a straight
   *  drop in the air (on the ground those fall back to forward and neutral). */
  aimDir(): [number, number] {
    const gr = this.b.ground;
    let ax = this.aimX, ay = this.aimY;
    if (ax !== 0) this.face = ax;
    const f = this.face;
    if (gr && ay > 0) { ay = 0; if (ax === 0) return [Math.cos(TUNE.aimNeutral) * f, -Math.sin(TUNE.aimNeutral)]; }
    if (ax === 0 && ay === 0) return [Math.cos(TUNE.aimNeutral) * f, -Math.sin(TUNE.aimNeutral)];
    if (ax === 0) return ay < 0 ? [0, -1] : [0, 1];
    if (ay === 0) { const a = gr ? TUNE.aimFlat : 0; return [Math.cos(a) * ax, -Math.sin(a)]; }
    return [Math.SQRT1_2 * ax, Math.SQRT1_2 * ay];
  }
  aimSubT = 0;          // how long one key of the aimed diagonal has been up (the diagonal holds meanwhile)
  private readAim(I: Intent, dt: number) {
    const x = (I.r ? 1 : 0) - (I.l ? 1 : 0), y = (I.d ? 1 : 0) - (I.u ? 1 : 0);
    if (x !== 0 || y !== 0) {
      // letting go of a diagonal: one key always comes up a frame or two before the other (and a thumb
      // sliding off a diagonal crosses a cardinal); the diagonal holds until the cardinal is meant
      const diag = this.aimX !== 0 && this.aimY !== 0;
      const sub = diag && ((x === this.aimX && y === 0) || (y === this.aimY && x === 0));
      if (sub) { this.aimSubT += dt; if (this.aimSubT <= TUNE.aimDiagGrace) { this.aimAge = 0; return; } }
      this.aimSubT = 0;
      this.aimX = x; this.aimY = y; this.aimAge = 0;
    }
    else { this.aimAge += dt; if (this.aimAge > TUNE.aimGrace) { this.aimX = 0; this.aimY = 0; this.aimSubT = 0; } }
  }

  step(W: World, I: Intent, dt: number) {
    this.ev.length = 0;
    this.stT += dt;
    if (this.invuln > 0) this.invuln -= dt;
    this.squash *= Math.pow(0.0001, dt);
    this.landT += dt;
    const b = this.b;
    const dir = (I.r ? 1 : 0) - (I.l ? 1 : 0);
    if (I.jumpP) this.buffer = TUNE.buffer; else this.buffer = Math.max(0, this.buffer - dt);
    this.stakeBuf = Math.max(0, this.stakeBuf - dt);
    // ride a platform
    if (b.ground && b.plat) { b.x += b.plat.dx; b.y = b.plat.y; if (b.plat.carry) b.x += b.plat.carry * dt; }
    if (this.stake) this.stepStake(dt);

    switch (this.st) {
      case 'dead': case 'goal': case 'door': this.stepFrozen(W, dt); return;
      case 'hurt': this.gravity(dt, false); this.move(W, dt); if (this.stT > TUNE.hurtT && b.ground) this.setState('move'); else if (this.stT > TUNE.hurtT * 2) this.setState('move'); break;
      case 'plant': this.stepPlant(W, I, dt); break;
      case 'band': this.stepBand(W, I, dir, dt); break;
      case 'climb': this.stepClimb(W, I, dir, dt); break;
      case 'whirl': this.stepWhirl(W, I, dir, dt); break;
      default: this.stepMove(W, I, dir, dt); break;
    }
    this.afterMove(W, I, dt);
  }

  private stepFrozen(W: World, dt: number) {
    const b = this.b;
    if (this.st === 'goal') { b.vx *= Math.pow(0.02, dt); this.gravity(dt, false); this.move(W, dt); }
    if (this.st === 'dead' && this.deathKind === 'pit') { b.vy = Math.min(TUNE.maxFall, b.vy + TUNE.gDown * dt); b.y += b.vy * dt; }
    if (this.st === 'dead' && this.deathKind === 'water') { b.vy = 30; b.y += b.vy * dt; }
  }

  private gravity(dt: number, holdJump: boolean) {
    const b = this.b;
    let g = TUNE.gDown;
    if (b.vy < 0) {
      if (this.st === 'fling') g = TUNE.gFling;
      else if (this.jumping && !holdJump) g = TUNE.gCut;
      else g = TUNE.gUp;
    }
    if (Math.abs(b.vy) < TUNE.apexV && holdJump && this.jumping) g *= TUNE.gApex;
    b.vy = Math.min(TUNE.maxFall, b.vy + g * dt);
  }

  private move(W: World, dt: number) {
    const b = this.b;
    // wind
    let wx = 0, wy = 0;
    for (const w of W.winds) {
      if (b.x < w.x || b.x > w.x + w.w || b.y - 9 < w.y || b.y - 9 > w.y + w.h) continue;
      const gust = w.period > 0 ? 0.35 + 0.65 * Math.max(0, Math.sin((W.t * 2 * Math.PI) / w.period)) : 1;
      wx += w.fx * gust; wy += w.fy * gust;
    }
    this.windX = wx;
    if (!b.ground || this.st === 'fling') b.vx += wx * dt; else b.vx += wx * dt * 0.35;
    b.vy += wy * dt;
    const wasG = b.ground, ox = b.x, oy = b.y;
    const h = moveBody(W, b, dt, newHit(), { corner: true });
    // never inside a block: nudge out, else back where he was
    if (boxHits(W, b.x, b.y, 4, 18)) {
      let fixed = false;
      for (const [dx, dy] of [[0, -2], [2, 0], [-2, 0], [0, -4], [4, 0], [-4, 0], [0, -8], [0, 2], [6, -6], [-6, -6]]) if (!boxHits(W, b.x + dx, b.y + dy, 4, 18)) { b.x += dx; b.y += dy; fixed = true; break; }
      if (!fixed && !boxHits(W, ox, oy, 4, 18)) { b.x = ox; b.y = oy; b.vx = 0; b.vy = Math.max(0, b.vy); }
    }
    if (b.y - b.h < -24) { b.y = b.h - 24; if (b.vy < 0) b.vy = 0; }
    this.lastHit = h;
    if (h.wall) this.hitWall = h.wall;
    if (!wasG && b.ground) this.onLand(W, h);
    if (wasG && !b.ground && b.vy >= 0 && this.st === 'move' && !this.jumping) this.coyote = TUNE.coyote;
    for (const [tx, ty] of h.head) this.bonk(W, tx, ty, h.vyBefore);
    if (this.st === 'fling' && h.wall && h.wallTile && Math.abs(h.vyBefore) >= 0) {
      const [tx, ty] = h.wallTile;
      if (cell(W, tx, ty) === S_BREAK) this.emit('break', tx * T + 8, ty * T + 8, tx, ty);
    }
    if (h.hazard) this.emit('hazard');
  }

  private onLand(W: World, h: Hit) {
    const b = this.b, v = h.vyBefore;
    this.jumping = false;
    this.whirlAvail = true;
    if (h.landTile === S_BOUNCY) {
      b.vy = -Math.max(400, Math.min(520, v * 1.05)); b.ground = false; b.plat = null; this.jumping = false;
      this.squash = 0.6; this.emit('bounce'); this.whirlAvail = true;
      if (this.st === 'fling') this.setState('move');
      return;
    }
    if (this.st === 'fling') { this.setState('move'); this.emit('land', b.x, b.y, Math.min(1, v / 300) + 0.4); }
    else if (v > 120) this.emit('land', b.x, b.y, Math.min(1, v / 340));
    this.squash = Math.min(1, v / 340);
    this.landT = 0;
    this.airT = 0;
    void W;
  }

  private bonk(W: World, tx: number, ty: number, vy: number) {
    const c = cell(W, tx, ty);
    if (c === S_BUMP) this.emit('bump', tx * T + 8, ty * T + 8, tx, ty);
    else if (c === S_BREAK && (vy < -150 || this.st === 'fling')) this.emit('break', tx * T + 8, ty * T + 8, tx, ty);
    else this.emit('bonk', this.b.x, this.b.y - this.b.h);
  }

  private stepMove(W: World, I: Intent, dir: number, dt: number) {
    const b = this.b, fl = this.st === 'fling';
    if (fl) this.flingT += dt;
    // horizontal
    if (b.ground && !fl) {
      if (dir !== 0) {
        if (b.vx * dir < 0) { b.vx += dir * TUNE.skid * dt; this.skidding = Math.abs(b.vx) > 40; }
        else { b.vx += dir * TUNE.accG * dt; if (Math.abs(b.vx) > TUNE.run) b.vx = Math.sign(b.vx) * Math.max(TUNE.run, Math.abs(b.vx) - TUNE.decG * dt); this.skidding = false; }
        this.face = dir;
      } else { const d = TUNE.decG * dt; b.vx = Math.abs(b.vx) <= d ? 0 : b.vx - Math.sign(b.vx) * d; this.skidding = false; }
    } else {
      const acc = fl ? 300 : TUNE.accA;
      if (dir !== 0) {
        if (Math.abs(b.vx) < TUNE.run || b.vx * dir < 0) b.vx += dir * acc * dt * (b.vx * dir < 0 && fl ? 1.4 : 1);
        if (!fl && Math.abs(b.vx) > TUNE.run && b.vx * dir > 0) b.vx = Math.sign(b.vx) * Math.max(TUNE.run, Math.abs(b.vx) - 400 * dt);
        if (!fl) this.face = dir;
      } else if (!fl) { const d = TUNE.decA * dt; b.vx = Math.abs(b.vx) <= d ? 0 : b.vx - Math.sign(b.vx) * d; }
      if (fl && Math.abs(b.vx) > 20) this.face = Math.sign(b.vx);
      this.skidding = false;
    }
    if (b.ground) { this.coyote = TUNE.coyote; this.airT = 0; } else { this.coyote = Math.max(0, this.coyote - dt); this.airT += dt; }
    // jump
    if (this.buffer > 0 && (b.ground || this.coyote > 0) && !fl) {
      if (b.plat) { b.vx += b.plat.dx * 60 + b.plat.carry; }
      b.vy = -TUNE.jumpV - Math.min(30, Math.abs(b.vx) * 0.12) + (b.plat ? Math.min(0, b.plat.dy * 60) : 0); b.ground = false; b.plat = null; this.jumping = true; this.buffer = 0; this.coyote = 0;
      this.squash = -0.7; this.emit('jump');
    }
    this.gravity(dt, I.jump);
    this.move(W, dt);
    // start whirling
    if (I.sling && (b.ground || this.whirlAvail) && !this.slingHeldBlock) {
      this.setState('whirl'); this.whirlT = 0; this.om = TUNE.om0; this.phi = Math.PI / 2;
      this.aimX = 0; this.aimY = 0; this.aimAge = 9; this.aimSubT = 0; this.readAim(I, 0);
      if (!b.ground) this.whirlAvail = false;
      this.emit('whirlStart');
    }
    if (!I.sling) this.slingHeldBlock = false;
    // plant a Y
    if (I.stakeP) this.stakeBuf = TUNE.buffer;
    if (this.stakeBuf > 0 && b.ground && !fl) { this.stakeBuf = 0; this.tryPlant(W); }
    // climb
    if ((I.u || (I.d && !b.ground)) && this.onClimb(W)) { this.setState('climb'); b.vx = 0; b.vy = 0; this.jumping = false; }
    // the band: walk into it from behind
    const s = this.stake;
    if (s && b.ground && !fl && Math.abs(b.y - s.y) < 3 && dir === s.face) {
      const d = (s.x - b.x) * s.face;
      if (d > 2 && d < 11) { this.setState('band'); this.bandHome = s.x - s.face * 8; this.stretch = 0; b.vx = 0; this.face = s.face; this.emit('grab'); }
    }
  }
  slingHeldBlock = false;
  stakeBuf = 0;
  relBuf = 0;
  counted = false;
  hair: [number, number][] = [];
  charged = true;
  rechargeT = 1;

  private stepWhirl(W: World, I: Intent, dir: number, dt: number) {
    const b = this.b;
    this.whirlT += dt;
    const k = Math.min(1, this.whirlT / TUNE.ramp), e = k * k * (3 - 2 * k);
    this.om = TUNE.om0 + (TUNE.om1 - TUNE.om0) * e;
    this.phi += this.om * dt * this.face;
    if (dir !== 0 && dir !== this.face) { this.face = dir; this.phi = Math.PI - this.phi; }
    this.readAim(I, dt);
    if (b.ground) { const d = 900 * dt; b.vx = Math.abs(b.vx) <= d ? 0 : b.vx - Math.sign(b.vx) * d; }
    else {
      // the float: whirling slows his fall
      b.vx *= Math.pow(0.4, dt);
      b.vy = b.vy < 0 ? b.vy + TUNE.gDown * dt : Math.min(42, b.vy + 260 * dt);
    }
    const t0 = this.tier();
    this.move(W, dt);
    if (this.tier() !== t0) this.emit('tier', b.x, b.y, this.tier());
    if (b.ground) this.whirlAvail = true;
    if (!I.sling) { this.relBuf = 0; this.release(); }
    else if (I.jumpP && b.ground) { this.relBuf = 0; this.setState('move'); this.buffer = TUNE.buffer; this.slingHeldBlock = true; }
    else this.relBuf = 0;
  }

  release() {
    const b = this.b;
    // the direction held picks the launch (not the pouch's angle): see aimDir()
    const [dx, dy] = this.aimDir();
    const good = true;
    const tier = this.tier();
    const v = TUNE.vTier[tier];
    b.vx = dx * v; b.vy = dy * v;
    // off a moving platform, its speed carries into the fling
    if (b.plat) { b.vx += b.plat.dx * 60 + b.plat.carry; b.vy += Math.min(0, b.plat.dy * 60); }
    if (dx * this.face < 0) this.face = -this.face;
    this.aimX = 0; this.aimY = 0; this.aimAge = 9; this.aimSubT = 0;
    if (b.ground) { b.ground = false; b.plat = null; b.y -= 1; }
    this.flingTier = tier; this.flingT = 0;
    this.whirlAvail = false;
    this.jumping = false;
    this.setState('fling');
    this.squash = -1;
    this.emit('fling', b.x, b.y - 12, tier, good ? 1 : 0);
  }

  private tryPlant(W: World) {
    const b = this.b;
    if (this.stakes <= 0) { this.emit('noStake'); return; }
    const sx = Math.round(b.x + this.face * 12);
    // the ground there must be at his feet's height
    const c = cell(W, Math.floor(sx / T), Math.floor((b.y + 1) / T));
    const onPlat = b.plat && sx > b.plat.x + 2 && sx < b.plat.x + b.plat.w - 2;
    if (!onPlat && !(isTop(c) && Math.abs(Math.floor((b.y + 1) / T) * T - b.y) < 1) && !b.slope) { this.emit('noStake'); return; }
    if (!onPlat && isBlock(cell(W, Math.floor(sx / T), Math.floor((b.y - 4) / T)))) { this.emit('noStake'); return; }
    this.stakes--;
    if (this.stake) { this.emit('unstake', this.stake.x, this.stake.y); this.removeStakePlat(W); }
    const p: Plat = { x: sx - 3, y: b.y - 12, w: 7, dx: 0, dy: 0, carry: 0, on: false, kind: 'stake', ridden: false };
    W.plats.push(p);
    this.stake = { x: sx, y: b.y, face: this.face, plat: onPlat ? b.plat : null, sink: 0, wob: 0, p, t: 0 };
    b.vx = 0;
    this.setState('plant');
  }
  removeStakePlat(W: World) { if (this.stake) { const i = W.plats.indexOf(this.stake.p); if (i >= 0) W.plats.splice(i, 1); } this.stake = null; }

  private stepStake(dt: number) {
    const s = this.stake!;
    s.t += dt;
    if (s.plat) { s.x += s.plat.dx; s.y += s.plat.dy; }
    if (s.wob > 0) s.wob = Math.max(0, s.wob - dt * 30);
    s.p.x = s.x - 3; s.p.y = s.y - 12 + Math.round(3 - s.sink); s.p.dx = s.plat ? s.plat.dx : 0; s.p.dy = s.plat ? s.plat.dy : 0;
    s.p.on = this.st !== 'plant' && this.st !== 'band';
  }

  private stepPlant(W: World, I: Intent, dt: number) {
    const s = this.stake!, t = this.stT, b = this.b;
    b.vx = 0;
    for (const w of [0.12, 0.24, 0.36]) if (t - dt < w && t >= w) { s.sink = Math.min(3, s.sink + 1); s.wob = 6; this.emit('hammer', s.x, s.y, s.sink); }
    this.gravity(dt, false); this.move(W, dt);
    if (t >= TUNE.plantT) { s.sink = 3; this.setState('move'); }
    if (I.jumpP) { s.sink = 3; this.setState('move'); this.buffer = TUNE.buffer; }
  }

  private stepBand(W: World, I: Intent, dir: number, dt: number) {
    const s = this.stake!, b = this.b;
    this.face = s.face;
    const back = dir === -s.face;
    if (I.jumpP) { this.stretch = 0; this.setState('move'); this.buffer = TUNE.buffer; return; }
    if (back) this.stretch = Math.min(TUNE.stakeMax, this.stretch + dt * 58);
    const home = s.x - s.face * 8;
    let nx = home - s.face * this.stretch * 0.8;
    // keep his feet on ground while he leans back
    const c = cell(W, Math.floor(nx / T), Math.floor((s.y + 1) / T));
    const blocked = (x: number) => x < 4 || x > W.w * T - 4 || boxHits(W, x, s.y, 4, 18);
    if ((!isTop(c) && !(s.plat && nx > s.plat.x && nx < s.plat.x + s.plat.w)) || blocked(nx)) {
      this.stretch = Math.max(0, this.stretch - dt * 58); nx = home - s.face * this.stretch * 0.8;
      if (blocked(nx)) { nx = home; this.stretch = 0; }
      // the stake rode its platform under something (a ring of the Tower Subway's tube over the car roof): even
      // standing at the band he'd be in it, so he lets go where he stands, and ordinary movement takes over
      if (blocked(nx)) { this.stretch = 0; b.vx = 0; b.vy = 0; this.setState('move'); return; }
    }
    b.x = nx; b.y = s.y; b.vx = 0; b.vy = 0; b.ground = true; b.plat = s.plat;
    if (back && Math.floor(this.stretch / 8) !== Math.floor((this.stretch - dt * 58) / 8)) this.emit('stretch', b.x, b.y, this.stretch / TUNE.stakeMax);
    if (!back) {
      if (this.stretch > 6) this.launch();
      else if (dir === 0 && this.stT > 0.25 && this.stretch === 0) { /* stays in the band, ready */ }
      else this.stretch = Math.max(0, this.stretch - dt * 120);
    }
    void W;
  }

  private launch() {
    const s = this.stake!, b = this.b, u = this.stretch / TUNE.stakeMax;
    const v = TUNE.stakeV * (0.25 + 0.75 * u);
    b.vx = Math.cos(TUNE.stakeAng) * v * s.face; b.vy = -Math.sin(TUNE.stakeAng) * v;
    if (s.plat) { b.vx += s.plat.dx * 60; b.vy += Math.min(0, s.plat.dy * 60); }
    b.ground = false; b.plat = null; b.y -= 1;
    this.stretch = 0;
    this.whirlAvail = true;      // a whirl is still his after a launch
    this.flingTier = u > 0.75 ? 3 : 2; this.flingT = 0;
    s.wob = 14;
    this.setState('fling');
    this.squash = -1;
    this.emit('launch', b.x, b.y - 10, u);
  }

  private onClimb(W: World) { const b = this.b; return codeAt(W, b.x, b.y - 4) === S_CLIMB || codeAt(W, b.x, b.y - 14) === S_CLIMB; }
  private stepClimb(W: World, I: Intent, dir: number, dt: number) {
    const b = this.b;
    b.vx = dir * TUNE.climb * 0.7; b.vy = ((I.d ? 1 : 0) - (I.u ? 1 : 0)) * TUNE.climb;
    if (dir) this.face = dir;
    this.move(W, dt);
    this.whirlAvail = true;
    if (I.jumpP) { this.setState('move'); b.vy = -TUNE.jumpV * 0.85; this.jumping = true; this.emit('jump'); return; }
    if (!this.onClimb(W) || (b.ground && I.d)) { this.setState('move'); }
  }

  private afterMove(W: World, I: Intent, dt: number) {
    const b = this.b;
    // the sling's charge shows in his curls: ready (on the ground, or a whirl still his) or spent
    const ch = b.ground || this.whirlAvail || this.st === 'climb' || this.st === 'band';
    if (ch && !this.charged) { this.rechargeT = 0; if (!b.ground || this.airT > 0) this.emit('recharge'); }
    this.charged = ch; this.rechargeT += dt;
    this.stepHair(dt);
    if (b.ground && Math.abs(b.vx) > 10) this.runPh += Math.abs(b.vx) * dt / 9;
    if (this.st === 'move' && b.ground && Math.abs(b.vx) < 5) this.idleT += dt; else this.idleT = 0;
    void I;
    // water and pits
    const water = W.floodLevel();
    if (codeAt(W, b.x, b.y - 5) === S_WATER || b.y - 5 > water) this.die('water');
    else if (b.y > W.h * T + 24) this.die('pit');
  }

  /** His curls: a short chain of nodes trailing from the back of his head. */
  stepHair(dt: number) {
    const b = this.b, f = this.face;
    const head: [number, number] = [b.x - f * 2, b.y - 19];
    if (this.hair.length === 0) for (let i = 0; i < 5; i++) this.hair.push([head[0] - f * i * 1.5, head[1] + i * 0.6]);
    this.hair[0] = head;
    // at rest the curls hang just behind and down; speed streams them back, a rise pulls them down
    const drift: [number, number] = [-f * 0.28 - b.vx * 0.0022, 0.62 - b.vy * 0.0014];
    for (let i = 1; i < this.hair.length; i++) {
      const p = this.hair[i], q = this.hair[i - 1];
      p[0] += drift[0] * dt * 60; p[1] += drift[1] * dt * 60;
      const dx = p[0] - q[0], dy = p[1] - q[1], d = Math.hypot(dx, dy), max = 1.5;
      if (d > max) { p[0] = q[0] + (dx / d) * max; p[1] = q[1] + (dy / d) * max; }
    }
  }

  die(kind: string) { if (this.st === 'dead') return; this.deathKind = kind; this.setState('dead'); this.b.vx = 0; this.b.vy = kind === 'pit' ? 0 : 0; this.emit(kind === 'water' ? 'splash' : 'pit'); }

  hurt(fromX: number) {
    if (this.invuln > 0 || this.st === 'dead' || this.st === 'goal') return false;
    const b = this.b, s = b.x < fromX ? -1 : 1;
    if (this.st === 'band' || this.st === 'plant') { /* knocked out of it */ }
    b.vx = s * 150; b.vy = -190; b.ground = false; b.plat = null;
    this.invuln = TUNE.invuln; this.jumping = false;
    this.setState('hurt');
    this.emit('hurt');
    return true;
  }

  stompBounce(hold: boolean) {
    const b = this.b; b.vy = -(hold ? TUNE.stompHold : TUNE.stomp); b.ground = false; this.jumping = hold; this.whirlAvail = true;
    if (this.st === 'fling' || this.st === 'whirl') this.setState('move');
    this.squash = -0.6;
  }
}
export { S_WATER };
/** Does a box (feet at x, y; half-width hw, height h) overlap a block or the level's sides? */
function boxHits(W: World, x: number, y: number, hw: number, h: number) {
  for (let ty = Math.floor((y - h + 1) / T); ty <= Math.floor((y - 1) / T); ty++) for (let tx = Math.floor((x - hw + 0.5) / T); tx <= Math.floor((x + hw - 0.5) / T); tx++) if (isBlock(cell(W, tx, ty))) return true;
  return false;
}
