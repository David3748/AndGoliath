// Sling 2: the game. Five city packs (cities/index.ts) played on one tile engine at 320x180, scaled x4
// crisp: the review card before each city, then the level (run, jump, whirl the shepherd's sling, plant
// the Y), a tally at the goal, and Goliath after NYC. ?level=n starts at a city, ?seed=n fixes the dice,
// ?demo / ?render plays itself (engine-bot.ts).
import { W as LW, H as LH, drawCard, anyPress, type C, type InputState, type ProtoGame } from '../core';
import { cities, type City } from '../../../data/cities';
import { T, SW, SH, type CityPack, type Ctx } from './api';
import { R, P, L, PAL } from './pix';
import { World, type Enemy, type Item } from './engine-world';
import { Player, TUNE, NO_INTENT, type Intent } from './player';
import { moveBody, newHit, S_FULL, S_BREAK, S_NONE, S_CLIMB, S_HAZARD, codeAt, cell, isBlock, type Body } from './physics2';
import { TileCache, paintPlat, drawCheckpoint, drawGoal, drawItem, drawStakeSprite, drawBandRest, drawBandPulled, drawPouch, drawCord, drawSlingRest, paintCell, packPaints } from './engine-art';
import * as linen from './david-linen';
import * as pixel from './player-art';

/** David's sprite module (drawDavidFrame, handOf, curlOf, RUN, setCurlTint, drawCurlTrail): one place to switch it.
 *  02b Linen is David's pick; player-art.ts is the fallback (?sprite=pixel). */
let ART: typeof linen = linen;
export function useSprite(name: string) { ART = name === 'pixel' ? (pixel as unknown as typeof linen) : linen; }
import { Juice, reseed, rnd } from './juice';
import { drawHud, drawTouch, touchHeld, touchAim, freshTouch, bubble, text, textW, stoneIcon, sparkIcon } from './hud';
import { Chip } from './sfx2';
import { Bot } from './engine-bot';
import { GoliathFight } from './fight';

type Phase = 'card' | 'play' | 'tally' | 'fight' | 'end';
type TileRuleRef = import('./api').TileRule | null;

export interface GameOpts { level?: number; seed?: number; render?: boolean; sheet?: boolean; demo?: boolean }

export class Sling2Game implements ProtoGame {
  demo = false;
  sfx: string[] = [];
  nav: string | null = null;
  chip = new Chip();
  detach: () => void = () => {};
  render: boolean;
  phase: Phase = 'card';
  pt = 0;                // time in the phase
  cardOut = -1;
  li = 0;
  pack!: CityPack;
  city!: City;
  world!: World;
  main!: World;
  rooms = new Map<string, World>();
  cache = new Map<World, TileCache>();
  p!: Player;
  cam = { x: 0, y: 0, look: 0, gy: 0 };
  juice = new Juice();
  hearts = 3;
  stones = 0;               // this city
  stonesKept = 0;           // all cities: Goliath ammo
  sparks = 0;
  sparksCity = 0;
  time = 0;
  hitstop = 0;
  flash = 0;
  fade = 0;                 // 0..1 black
  fadeDir = 0;
  respawnAt: { x: number; y: number } | null = null;
  pending: (() => void) | null = null;
  doorReturn: { x: number; y: number } | null = null;
  flashStone = 0; flashSpark = 0;
  t = 0;
  bot: Bot | null = null;
  held = new Set<string>();
  touchSeen = false;
  lastIntent: Intent = NO_INTENT;
  prevJump = false;
  prevPhiTop = 0;
  signA = new Map<number, number>();
  tallyT = 0;
  lo: HTMLCanvasElement | null = null;
  enemyBox = { prevBottom: 0 };
  sheet: boolean;
  // rooms (the Celeste bar): the camera is held in one, slides to the next; death respawns at its spawn
  room = 0;
  roomSpawn: { x: number; y: number } | null = null;
  slide: { t: number; x0: number; y0: number } | null = null;
  roomStakes = 0;
  roomPicked: Item[] = [];
  /** What to put back when he dies in this room (broken blocks, used bump blocks): plain data, so states snapshot. */
  roomUndo: ({ cell: [number, number, number]; rule: TileRuleRef } | { bump: number; n0: number })[] = [];
  forced: Intent | null = null;
  /** NYC's ending: the fight with Goliath (fight/), and how it ended (the shell plays Lacrimosa on 'lost'). */
  fight: GoliathFight | null = null;
  goliathOutcome: 'lost' | 'won' | null = null;   // the planner's input for this step (engine-plan.ts)
  carry: Item[] = [];
  safeT = 0;
  lastSafe: { x: number; y: number } | null = null;   // the last safe ground he stood on in this room
  respawnedT = 99;
  stillT = 0;
  quickDeaths = 0;
  mainSnap: { room: number; spawn: { x: number; y: number } | null; safe: { x: number; y: number } | null } | null = null;
  deaths = 0;
  deathsCity = 0;

  constructor(public packs: CityPack[], o: GameOpts = {}) {
    this.render = !!o.render;
    this.sheet = !!o.sheet;
    this.demo = !!o.demo;
    reseed(o.seed ?? 1);
    if (!this.render && typeof window !== 'undefined') this.detach = this.chip.attach();
    this.load(Math.max(0, Math.min(packs.length - 1, o.level ?? 0)));
  }

  // ── loading ──
  load(i: number) {
    this.li = i;
    this.pack = this.packs[i];
    this.city = cities.find((c) => c.id === this.pack.id) || { id: this.pack.id, name: this.pack.title, location: 'A test level', latitude: 0, longitude: 0, region: 'us', nearHome: true, review: 'The engine, before the cities.', rating: 3 };
    this.main = new World(this.pack, 'main');
    this.world = this.main;
    this.rooms.clear(); this.cache.clear();
    this.p = new Player(this.main.start.x, this.main.start.y);
    this.p.stakes = 0;
    this.respawnAt = { ...this.main.start };
    this.room = Math.max(0, this.main.roomAt(this.p.x, this.p.y - 9));
    this.roomSpawn = this.main.rooms[this.room]?.spawn || { ...this.main.start }; this.lastSafe = null; this.quickDeaths = 0; this.respawnedT = 99; this.roomStakes = 0; this.roomPicked = []; this.carry = []; this.slide = null;
    this.stones = 0; this.sparksCity = 0; this.time = 0; this.deathsCity = 0;
    this.hearts = Math.max(3, this.hearts);
    this.phase = 'card'; this.pt = 0; this.cardOut = -1;
    this.snapCam();
    this.bot = this.demo ? new Bot(this) : null;
    this.chip.stopMusic();
  }
  tiles(w = this.world) { let c = this.cache.get(w); if (!c) { c = new TileCache(w); this.cache.set(w, c); } return c; }
  snapCam() {
    const p = this.p;
    this.cam.gy = p.y; this.cam.look = 40;
    const [x, y] = this.camTarget(this.room);
    this.cam.x = x; this.cam.y = y;
  }
  /** Where the camera wants to be for a room: on David (with his lookahead), held inside the room. */
  camTarget(ri: number): [number, number] {
    const W = this.world, r = W.rooms[ri] || W.rooms[0], p = this.p, c = this.cam;
    let x = p.x + c.look - SW / 2, y = c.gy - 112;
    const sy = p.y - c.y;
    if (sy < 52) y = Math.min(y, p.y - 52);
    if (sy > 150) y = Math.max(y, p.y - 150);
    const fx = x, fy = y;
    x = r.w <= SW ? r.x + (r.w - SW) / 2 : Math.max(r.x, Math.min(r.x + r.w - SW, x));
    y = r.h <= SH ? r.y + r.h - SH : Math.max(r.y, Math.min(r.y + r.h - SH, y));
    // flung out of every room (over a room's top, say): the camera follows him so he's never off screen
    if (W.roomAt(p.x, p.y - 9) < 0) {
      if (p.y - 30 < y) y = Math.min(y, Math.max(fy, p.y - 60));
      if (p.x < x + 16 || p.x > x + SW - 16) x = fx;
    }
    return [this.clampX(x), this.clampY(y)];
  }
  clampX(x: number) { return Math.max(0, Math.min(this.world.w * T - SW, x)); }
  clampY(y: number) { return Math.max(0, Math.min(this.world.h * T - SH, y)); }

  // ── input ──
  intent(inp: InputState): Intent {
    const k = (...c: string[]) => c.some((x) => inp.keys.has(x));
    const pr = (...c: string[]) => c.some((x) => inp.pressed.has(x));
    if (inp.touch || inp.ptrs.some((p) => p.touch)) this.touchSeen = true;
    const h = touchHeld(inp); this.held = h;
    const nearUp = this.nearClimbOrDoor();
    const upKeys = ['ArrowUp', 'KeyW'];
    // while winding the sling, Up aims (it doesn't jump)
    const jumpKeys = ['Space', 'KeyZ'].concat(nearUp || this.p.st === 'whirl' ? [] : upKeys);
    const ta = touchAim(inp);   // dragging the finger that holds SLING aims it
    return {
      l: k('ArrowLeft', 'KeyA') || h.has('l') || !!ta?.l, r: k('ArrowRight', 'KeyD') || h.has('r') || !!ta?.r,
      u: k(...upKeys) || !!ta?.u, d: k('ArrowDown', 'KeyS') || !!ta?.d,
      jump: k(...jumpKeys) || h.has('jump'), jumpP: pr(...jumpKeys) || freshTouch(inp, 'jump'),
      sling: k('KeyX', 'KeyJ') || h.has('sling'), stakeP: pr('KeyC', 'KeyK') || freshTouch(inp, 'stake'),
    };
  }
  nearClimbOrDoor() {
    const p = this.p, W = this.world;
    if (codeAt(W, p.x, p.y - 4) === S_CLIMB || codeAt(W, p.x, p.y - 14) === S_CLIMB || p.st === 'climb') return true;
    return W.doors.some((d) => Math.abs(d.x - p.x) < 10 && Math.abs(d.y - p.y) < 6);
  }

  // ── step ──
  step(dt: number, inp: InputState) {
    this.t += dt; this.pt += dt;
    this.juice.step(dt);
    if (this.flash > 0) this.flash -= dt;
    if (this.flashStone > 0) this.flashStone -= dt;
    if (this.flashSpark > 0) this.flashSpark -= dt;
    if (this.fadeDir) {
      this.fade = Math.max(0, Math.min(1, this.fade + this.fadeDir * dt * 3.2));
      if (this.fade >= 1 && this.fadeDir > 0) { const f = this.pending; this.pending = null; this.fadeDir = -1; if (f) f(); }
      else if (this.fade <= 0 && this.fadeDir < 0) this.fadeDir = 0;
    }
    if (this.phase === 'card') return this.stepCard(inp);
    if (this.phase === 'tally') return this.stepTally(inp);
    if (this.phase === 'fight' || this.phase === 'end') return this.stepEnd(inp);
    const I = this.forced ?? (this.demo && this.bot ? this.bot.intent(dt) : this.intent(inp));
    this.lastIntent = I;
    if (this.hitstop > 0) { this.hitstop--; return; }
    this.stepPlay(dt, I);
  }

  private stepCard(inp: InputState) {
    if (this.cardOut < 0) {
      if (this.pt > 0.15 && this.pt - 1 / 60 <= 0.15) this.chip.play('card');
      if ((this.pt > 0.8 && anyPress(inp) && !this.demo) || (this.demo && this.pt > 3.4)) { this.cardOut = 0; }
    } else {
      this.cardOut += 1 / 60;
      if (this.cardOut >= 0.55) { this.phase = 'play'; this.pt = 0; this.chip.playSong(this.pack.music); }
    }
  }

  private stepPlay(dt: number, I: Intent) {
    const W = this.world, p = this.p;
    if (this.slide) {
      // the room slide: the world holds still while the camera eases across
      this.slide.t += dt;
      const u = Math.min(1, this.slide.t / 0.35), e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
      const [tx, ty] = this.camTarget(this.room);
      this.cam.x = this.slide.x0 + (tx - this.slide.x0) * e; this.cam.y = this.slide.y0 + (ty - this.slide.y0) * e;
      if (u >= 1) this.slide = null;
      return;
    }
    this.time += dt;
    W.stepEntities(dt, p.x);
    const prevBottom = p.y, prevVy = p.b.vy, prevSt = p.st;
    p.step(W, I, dt);
    // the whirl's tick each time the pouch passes over the top
    if (p.st === 'whirl') {
      const top = Math.floor((p.phi * p.face + Math.PI / 2) / (Math.PI * 2));
      if (top !== this.prevPhiTop) { this.prevPhiTop = top; this.chip.play('whirlTick', (p.om - TUNE.om0) / (TUNE.om1 - TUNE.om0)); }
    }
    for (const e of p.ev) this.onEvent(e.k, e.x, e.y, e.a ?? 0, e.b ?? 0);
    if (p.st === 'fling' && (p.flingT < 0.5 || Math.hypot(p.b.vx, p.b.vy) > 200) && Math.floor(this.t * 60) % 2 === 0) this.juice.parts.push({ x: p.x - p.b.vx * 0.02, y: p.y - 9, vx: 0, vy: 0, g: 0, life: 0, max: 0.25, cols: [41, 38, 37, 35], size: 1, drag: 0 });
    W.stepEnemies(dt, this.cam.x, p.x, p.y);
    // footfalls: a puff behind his heels as he runs; a stone near him hums softly
    const fr = Math.floor(this.t * 60);
    if (p.st === 'move' && p.b.ground && Math.abs(p.b.vx) > 100 && fr % 14 === 0) this.juice.dust(p.x - Math.sign(p.b.vx) * 4, p.y, 2, 24);
    if (fr % 50 === 0) { const near = W.items.some((it) => it.kind === 'stone' && !it.got && Math.hypot(it.x - p.x, it.y - p.y) < 72); if (near) this.chip.play('hum'); }
    if (p.st !== 'dead' && p.st !== 'goal' && p.st !== 'door') {
      this.collideEnemies(prevBottom, prevVy, I);
      this.pickups();
      this.touchThings(I);
    }
    if (p.st === 'dead' && !p.counted) this.kill(p.deathKind);
    if (p.st !== 'dead' && p.st !== 'goal' && p.st !== 'door') this.roomsAndHazards();
    if (p.st === 'dead' && p.stT > 0.42) this.respawn();
    if (p.st === 'goal' && p.stT > 1.6 && this.phase === 'play') { this.phase = 'tally'; this.pt = 0; this.tallyT = 0; }
    void prevSt;
    this.stepCam(dt);
  }

  private onEvent(k: string, x: number, y: number, a: number, b: number) {
    const J = this.juice, p = this.p;
    switch (k) {
      case 'jump': this.chip.play('jump'); J.dust(x, y, 4, 40); break;
      case 'land': this.chip.play('land', a); J.dust(x, y, 3 + Math.round(a * 6), 40 + a * 50); if (a > 0.9) J.shake(1, 0.12); break;
      case 'bounce': this.chip.play('bounce'); J.poof(x, y); break;
      case 'whirlStart': this.chip.play('whirlStart'); this.prevPhiTop = Math.floor((p.phi * p.face + Math.PI / 2) / (Math.PI * 2)); break;
      case 'tier': { this.chip.play('tier', a); const [hx, hy] = p.hand(); J.ring(hx, hy, 4, a >= 2 ? 16 : 12, a >= 2 ? 39 : 37, 0.25); break; }
      case 'fling': this.chip.play('fling', a); J.ring(x, y, 3, 12 + a * 5, b ? 39 : 37, 0.25); J.burst(x, y + 8, 6 + a * 3, 70, [43, 42, 16], { g: 80, life: 0.35 }); if (a >= 2) { J.shake(2, 0.15); this.hitstop = 2; } break;
      case 'hammer': this.chip.play('hammer', a); J.dust(x, y, 5, 50, [43, 42, 31]); J.shake(1, 0.08); this.hitstop = 1; break;
      case 'grab': this.chip.play('grab'); break;
      case 'stretch': this.chip.play('stretch', a); break;
      case 'launch': this.chip.play('launch'); J.ring(x, y, 4, 22, 39, 0.3); J.dust(x, y + 10, 8, 80); J.shake(2 + Math.round(a), 0.2); this.hitstop = 3; break;
      case 'bump': this.bumpBlock(a, b); break;
      case 'break': this.breakBlock(a, b); break;
      case 'bonk': this.chip.play('bonk'); break;
      case 'hazard': break;
      case 'recharge': { const hh = p.hair[0] || [x, y - 19]; this.juice.sparkle(hh[0], hh[1], 6, [41, 40, 39]); this.chip.play('recharge'); break; }
      case 'splash': this.chip.play('splash'); J.splash(x, Math.min(this.world.floodLevel(), Math.floor((y - 4) / T) * T + 4)); break;
      case 'pit': this.chip.play('pit'); break;
      case 'die': break;
      case 'hurt': this.chip.play('hurt'); J.shake(3, 0.25); this.flash = 0.12; break;
      case 'noStake': this.chip.play('noStake'); J.float(x, y - 26, this.p.stakes <= 0 ? 'NO Y' : 'NOT HERE', 43); break;
      case 'unstake': this.chip.play('unstake'); J.poof(x, y - 6); break;
    }
  }

  private bumpBlock(tx: number, ty: number) {
    const W = this.world, i = ty * W.w + tx, b = W.bumps.get(i);
    this.chip.play('bump');
    if (!b) return;
    b.anim = 0.18;
    for (const e of W.enemies) if (e.alive && Math.abs(e.x - (tx * T + 8)) < 12 && Math.abs(e.y - ty * T) < 3) this.killEnemy(e, true);
    if (b.used) return;
    b.used = true;
    this.roomUndo.push({ bump: i, n0: W.items.length });
    const x = tx * T + 8, y = ty * T - 4;
    if (b.content === 'y') { W.items.push({ kind: 'y', x, y, got: false, t: 0, key: '' }); const it = W.items[W.items.length - 1]; it.vy = -160; this.chip.play('ypick'); }
    else for (let k = 0; k < 3; k++) { this.addSparks(1, x, y - 6 - k * 6, k * 0.07); }
    this.juice.sparkle(x, y, 6);
  }
  private breakBlock(tx: number, ty: number) {
    const W = this.world;
    if (W.at(tx, ty) !== S_BREAK) return;
    const code = W.at(tx, ty), rule = W.ruleAt(tx, ty);
    W.setCell(tx, ty, S_NONE, null);
    this.roomUndo.push({ cell: [tx, ty, code], rule });
    this.chip.play('break');
    this.juice.debris(tx * T + 8, ty * T + 8, [43, 31, 30, 16]);
    this.juice.shake(1, 0.1);
    for (const e of W.enemies) if (e.alive && Math.abs(e.x - (tx * T + 8)) < 12 && Math.abs(e.y - ty * T) < 3) this.killEnemy(e, true);
  }
  addSparks(n: number, x: number, y: number, delay = 0) {
    this.sparks += n; this.sparksCity += n; this.flashSpark = 0.2;
    this.chip.play('spark');
    this.juice.float(x, y - delay * 40, '+' + n, 11);
    if (this.sparks % 100 === 0) { this.chip.play('heart'); this.juice.float(this.p.x, this.p.y - 30, this.sparks + ' SPARKS', 39); this.juice.ring(this.p.x, this.p.y - 12, 4, 24, 39, 0.4); }
  }

  private pickups() {
    const W = this.world, p = this.p, px = p.x, py = p.y - 9;
    for (const it of W.items) {
      if (it.got || it.pop) continue;
      const r = it.kind === 'stone' ? 11 : it.kind === 'y' ? 10 : 9;
      if (Math.abs(it.x - px) < r && Math.abs(it.y - py) < r + 4) {
        if (it.vy !== undefined && it.t < 0.25) continue;
        it.got = true;
        if (it.kind === 'spark') { this.addSparks(1, it.x, it.y); this.juice.sparkle(it.x, it.y, 5); }
        else if (it.kind === 'stone') { this.carry.push(it); this.safeT = 0; this.chip.play('ypick'); this.juice.sparkle(it.x, it.y, 10, [41, 11, 37]); this.hitstop = 2; }
        else if (it.kind === 'y') { if (p.stakes < 3) p.stakes++; this.roomPicked.push(it); this.chip.play('ypick'); this.juice.sparkle(it.x, it.y, 8, [37, 39, 41]); this.juice.float(it.x, it.y - 10, '+Y', 37); }
      }
    }
  }

  private touchThings(I: Intent) {
    const W = this.world, p = this.p;
    for (const c of W.checks) {
      if (!c.lit && Math.abs(c.x - p.x) < 12 && p.y > c.y - 40 && p.y <= c.y + 4) {
        c.lit = true; c.t = 0; this.respawnAt = { x: c.x, y: c.y };
        this.chip.play('checkpoint'); this.juice.ring(c.x, c.y - 31, 4, 26, 11, 0.45); this.juice.sparkle(c.x, c.y - 31, 12, [11, 10, 9]);
        this.juice.float(c.x, c.y - 48, 'LAMP LIT', 11);
      }
    }
    if (W.goal && p.st !== 'goal' && Math.abs(W.goal.x - p.x) < 10 && p.y > W.goal.y - 72 && p.y <= W.goal.y + 4) {
      p.setState('goal'); this.chip.stopMusic(); this.chip.play('goal');
      this.juice.ring(W.goal.x, W.goal.y - 40, 4, 40, 11, 0.6); this.juice.sparkle(W.goal.x, W.goal.y - 40, 24, [41, 11, 37, 39]); this.juice.shake(1, 0.2);
    }
    if (I.u && p.b.ground && (p.st === 'move')) {
      const d = W.doors.find((q) => Math.abs(q.x - p.x) < 10 && Math.abs(q.y - p.y) < 6);
      if (d) this.enterDoor(d.to, d.x, d.y);
    }
  }

  enterDoor(to: string, x: number, y: number) {
    const p = this.p;
    p.setState('door'); p.b.vx = 0;
    this.chip.play('door');
    this.fadeDir = 1;
    this.pending = () => {
      const from = this.world;
      if (p.stake) p.removeStakePlat(from);
      p.stake = null;
      let at: { x: number; y: number };
      if (to === 'back') {
        this.world = this.main;
        at = this.doorReturn || this.main.start;
        const snap = this.mainSnap;
        this.room = Math.max(0, this.main.roomAt(at.x, at.y - 9));
        this.roomSpawn = snap && snap.room === this.room && snap.spawn ? snap.spawn : (this.main.safeAt(at.x, at.y) ? { ...at } : this.main.rooms[this.room]?.spawn || null);
        this.lastSafe = snap && snap.room === this.room ? snap.safe : null;
      } else {
        const room = this.pack.rooms?.[to];
        if (!room) { p.setState('move'); return; }
        let w = this.rooms.get(to);
        if (!w) { w = new World(this.pack, to, room); this.rooms.set(to, w); }
        this.doorReturn = { x, y };
        this.mainSnap = { room: this.room, spawn: this.roomSpawn, safe: this.lastSafe };
        this.world = w;
        const back = w.doors.find((d) => d.to === 'back');
        at = back ? { x: back.x, y: back.y } : w.start;
        this.room = Math.max(0, w.roomAt(at.x, at.y - 9));
        const rs = w.rooms[this.room]?.spawn;
        this.roomSpawn = rs || (w.safeAt(at.x, at.y) ? { ...at } : null);
        this.lastSafe = null;
      }
      p.b.x = at.x; p.b.y = at.y;
      p.b.vx = 0; p.b.vy = 0; p.b.ground = true; p.b.plat = null;
      p.whirlAvail = true;
      p.setState('move');
      this.roomStakes = p.stakes; this.roomPicked = []; this.roomUndo = []; this.slide = null; this.quickDeaths = 0;
      this.snapCam();
    };
  }

  private collideEnemies(prevBottom: number, prevVy: number, I: Intent) {
    const W = this.world, p = this.p, b = p.b;
    const pl = b.x - 4, pr = b.x + 4, pt = b.y - 17, pb = b.y;
    for (const e of W.enemies) {
      if (!e.alive) continue;
      const d = e.def, el = e.x - d.w / 2, er = e.x + d.w / 2, et = e.y - d.h, eb = e.y;
      if (pr <= el || pl >= er || pb <= et || pt >= eb) continue;
      // forgiving: only the art's core (2 px in on every side) hurts; the full box still counts for a stomp
      const fast = p.st === 'fling' && Math.hypot(b.vx, b.vy) > 170;
      if (fast && d.stompable) { this.killEnemy(e, true); continue; }
      const falling = (b.vy > 0 || prevVy > 0) && prevBottom <= et + 6;
      if (falling && d.stompable) {
        if (d.behavior === 'crab') { e.alive = false; e.dead = 0.9; e.squash = false; e.vy = -170; e.vx = 0; } else this.killEnemy(e, false);
        p.stompBounce(I.jump);
        b.y = et;
        this.chip.play('stomp'); this.juice.poof(e.x, et); this.hitstop = 3; this.juice.float(e.x, et - 8, 'STOMP', 41);
        continue;
      }
      if (pr > el + 2 && pl < er - 2 && pb > et + 3 && pt < eb - 2) this.kill('hit');
    }
  }
  killEnemy(e: Enemy, kicked: boolean) {
    e.alive = false; e.dead = kicked ? 1.2 : 0.45; e.squash = !kicked;
    if (kicked) { e.vy = -220; e.vx = (e.x < this.p.x ? -1 : 1) * 90; this.chip.play('kick'); this.juice.ring(e.x, e.y - e.def.h / 2, 3, 12, 41, 0.2); this.hitstop = 2; }
  }


  /** Rooms: slide into the next one at its edge; fall out of the bottom of the last one and it's a death.
   *  Hazard tiles kill in their lower 10 px (inset 3); a carried stone is kept once he stands safely. */
  private roomsAndHazards() {
    const W = this.world, p = this.p, r = W.rooms[this.room];
    if (r) this.containInRoom(r);
    const px = p.x, py = p.y - 9;
    if (r && (px < r.x || px >= r.x + r.w || py < r.y || py >= r.y + r.h)) {
      const ni = W.roomAt(px, py, -1);
      if (ni >= 0 && ni !== this.room) {
        const up = W.rooms[ni].y + W.rooms[ni].h <= r.y + 1;
        this.room = ni; this.slide = { t: 0, x0: this.cam.x, y0: this.cam.y };
        this.roomSpawn = W.rooms[ni].spawn; this.roomStakes = p.stakes; this.roomPicked = []; this.roomUndo = []; this.lastSafe = null; this.quickDeaths = 0;
        if (!p.whirlAvail && p.st !== 'whirl') { p.whirlAvail = true; p.ev.push({ k: 'recharge', x: p.x, y: p.y }); this.onEvent('recharge', p.x, p.y, 0, 0); }
        if (up && p.b.vy < 0) p.b.vy = Math.min(p.b.vy, -250);   // a lift through the floor of the room above
        if (p.st === 'band') p.setState('move');
        return;
      }
      if (ni < 0 && py > r.y + r.h + 4) { this.kill('pit'); return; }
    }
    // safe ground: the room's fallback spawn and the guard's last safe spot (never water, hazards, platforms)
    if (p.b.ground && p.st === 'move' && !p.b.plat && Math.abs(p.b.vx) < 5) this.stillT += 1 / 60; else this.stillT = 0;
    if (this.stillT > 0.3 && W.safeAt(p.x, p.y, 2) && r && p.x >= r.x && p.x < r.x + r.w) {
      this.lastSafe = { x: p.x, y: p.y };
      if (!this.roomSpawn) this.roomSpawn = { x: p.x, y: p.y };
    }
    this.respawnedT += 1 / 60;
    if (this.respawnedT > 1.2) this.quickDeaths = 0;
    // hazards
    const b = p.b, l = b.x - 3, rr = b.x + 3, t = b.y - 15, bt = b.y;
    for (let ty = Math.floor(t / T); ty <= Math.floor((bt - 0.01) / T); ty++) for (let tx = Math.floor(l / T); tx <= Math.floor(rr / T); tx++) {
      if (cell(W, tx, ty) !== S_HAZARD) continue;
      const kl = tx * T + 3, kr = tx * T + 13, kt = ty * T + 6, kb = ty * T + 16;
      if (rr > kl && l < kr && bt > kt && t < kb) { this.kill('hazard'); return; }
    }
    // a carried stone is his once he stands safely for a moment
    if (this.carry.length) {
      if (p.b.ground && p.st === 'move' && !p.b.plat && W.safeAt(p.x, p.y)) this.safeT += 1 / 60; else this.safeT = 0;
      if (this.safeT > 0.3) {
        for (const it of this.carry) {
          this.stones++; this.stonesKept++;
          this.juice.float(p.x, p.y - 30, `STONE ${this.stones}/5`, 41);
        }
        this.carry = [];
        this.flashStone = 1; this.chip.play('stone');
        this.juice.sparkle(p.x, p.y - 24, 16, [41, 11, 37, 39]); this.juice.ring(p.x, p.y - 20, 4, 22, 41, 0.4);
      }
    }
  }

  /** A room's edges that aren't exits hold him in (a soft wall at a side, a ceiling at the top), so a big
   *  sling can't throw him out of every room and off screen. An edge is an exit where a room lies just past it
   *  at his height (a side) or above him (the top); the bottom stays open (a pit). Every fling, air whirl and jump
   *  (the bots found small flings and air whirls over a room's top, off screen, too). */
  private containInRoom(r: { x: number; y: number; w: number; h: number }) {
    const W = this.world, p = this.p, b = p.b, hw = b.w / 2, cy = b.y - 9;
    if (p.st === 'climb' || p.st === 'door' || p.st === 'dead' || p.st === 'goal') return;
    if (b.x < r.x - hw || b.x >= r.x + r.w + hw || cy >= r.y + r.h) return;   // not in this room (a door, a respawn)
    if (b.x + hw > r.x + r.w && W.roomAt(r.x + r.w + 1, cy) < 0 && r.x + r.w < W.w * T) {
      b.x = r.x + r.w - hw; if (b.vx > 0) b.vx = 0;
    } else if (b.x - hw < r.x && W.roomAt(r.x - 1, cy) < 0 && r.x > 0) {
      b.x = r.x + hw; if (b.vx < 0) b.vx = 0;
    }
    if (!b.ground && b.y - b.h < r.y && W.roomAt(b.x, r.y - 1) < 0 && !isBlock(codeAt(W, b.x, r.y + 1))) {
      b.y = r.y + b.h; if (b.vy < 0) b.vy = 0;
      b.ground = false;
    }
  }

  /** Death, Celeste-style: a burst, and he's back at the room's start a moment later. Never punishing. */
  kill(kind: string) {
    const p = this.p;
    if (p.st === 'dead' && p.counted) return;
    if (p.st !== 'dead') p.die(kind === 'pit' ? 'pit' : kind === 'water' ? 'water' : 'hit');
    p.counted = true;
    this.deaths++; this.deathsCity++;
    this.chip.play('die');
    const x = p.x, y = p.y - 10;
    this.juice.ring(x, y, 2, 18, 41, 0.3); this.juice.ring(x, y, 2, 11, 39, 0.25);
    this.juice.burst(x, y, 14, 140, [41, 40, 39, 37], { g: 0, life: 0.35, drag: 6, size: 2 });
    this.juice.shake(2, 0.18);
    this.hitstop = 3;
  }

  private respawn() {
    const p = this.p, W = this.world;
    const r = W.rooms[this.room];
    // dying again and again within a second of coming back means the spawn is bad: fall back
    if (this.respawnedT < 0.5) this.quickDeaths++; else this.quickDeaths = 0;
    let at = this.roomSpawn || (r ? this.entryPoint(r) : W.start);
    if (this.quickDeaths >= 2) {
      const far = (q: { x: number; y: number } | null) => q && Math.hypot(q.x - at.x, q.y - at.y) > 24 ? q : null;
      const alt = far(r ? this.entryPoint(r) : null) || far(this.lastSafe) || (r ? W.nearestSafeM(r.x + r.w / 2, r.y + r.h, r, 2) : null) || W.start;
      if (typeof console !== 'undefined') console.warn('[sling2] respawn loop at', at, '-> fallback', alt);
      at = alt; this.roomSpawn = alt; this.quickDeaths = 0;
    }
    if (r && !W.safeAt(at.x, at.y, 1)) { const fix = W.nearestSafe(at.x, at.y, r); if (fix) at = fix; }
    this.respawnedT = 0;
    if (p.stake) p.removeStakePlat(W);
    for (const it of this.carry) it.got = false;
    this.carry = [];
    for (const it of this.roomPicked) it.got = false;
    this.roomPicked = [];
    for (const u of this.roomUndo.reverse()) {
      if ('cell' in u) W.setCell(u.cell[0], u.cell[1], u.cell[2], u.rule);
      else { const bb = W.bumps.get(u.bump); if (bb) bb.used = false; W.items.splice(u.n0); }
    }
    this.roomUndo = [];
    this.p = new Player(at.x, at.y);
    this.p.stakes = this.roomStakes;
    this.p.face = p.face;
    for (const e of W.enemies) { e.alive = true; e.x = e.x0; e.y = e.y0; e.vx = 0; e.vy = 0; e.st = 0; e.dead = 0; e.t = 0; }
    for (const f of W.floods) { if (f.active) f.level = Math.max(f.maxY, Math.min(f.base, at.y + 5 * T)); }
    for (const pe of W.platEnts) if (pe.fall) { pe.p.x = pe.x0; pe.p.y = pe.y0; pe.p.on = true; pe.fall.t = 0; pe.fall.vy = 0; pe.fall.down = false; pe.fall.gone = 0; }
    this.juice.ring(at.x, at.y - 10, 16, 2, 41, 0.25);
    this.juice.sparkle(at.x, at.y - 10, 8, [41, 40]);
    this.chip.play('respawn');
    this.cam.gy = at.y;
  }
  /** A room with no spawn and no ground found yet: its first standable cell from the side he came in. */
  private entryPoint(r: { x: number; y: number; w: number; h: number }) {
    const W = this.world;
    for (let tx = Math.floor(r.x / T); tx < Math.floor((r.x + r.w) / T); tx++) for (let ty = Math.floor(r.y / T) + 2; ty < Math.floor((r.y + r.h) / T); ty++) {
      if (W.safeAt(tx * T + 8, ty * T, 2)) return { x: tx * T + 8, y: ty * T };
    }
    for (let tx = Math.floor(r.x / T); tx < Math.floor((r.x + r.w) / T); tx++) for (let ty = Math.floor(r.y / T) + 2; ty < Math.floor((r.y + r.h) / T); ty++) {
      if (W.safeAt(tx * T + 8, ty * T, 1)) return { x: tx * T + 8, y: ty * T };
    }
    return W.start;
  }

  /** After a fall, at least one Y if the level needs them and he has none (no soft-locks). */
  respawnStakes() { return this.main.items.some((i) => i.kind === 'y') ? 1 : 0; }

  private stepCam(dt: number) {
    const p = this.p, c = this.cam;
    const moving = Math.abs(p.b.vx) > 30;
    const want = moving ? Math.sign(p.b.vx) * 44 : c.look;
    c.look += (want - c.look) * Math.min(1, dt * 2.2);
    if (p.b.ground || p.st === 'climb' || p.st === 'band') c.gy = p.y;
    if (p.st === 'dead') return;
    const [tx, ty] = this.camTarget(this.room);
    c.x += (tx - c.x) * Math.min(1, dt * 7);
    c.y += (ty - c.y) * Math.min(1, dt * (p.b.ground ? 4.5 : 6));
  }

  private stepTally(inp: InputState) {
    this.tallyT += 1 / 60;
    const n = Math.floor(this.tallyT * 30);
    if (n % 3 === 0 && this.tallyT < 1.6 && this.tallyT > 0.4) this.chip.play('tally');
    if ((this.tallyT > 1.8 && anyPress(inp)) || (this.demo && this.tallyT > 3.4) || this.tallyT > 9) {
      if (this.pack.id === 'nyc' || this.main.goliath) this.startFight();
      else if (this.li + 1 < this.packs.length) { const h = this.hearts; this.load(this.li + 1); this.hearts = h; }
      else { this.phase = 'end'; this.pt = 0; }
    }
  }
  startFight() {
    this.phase = 'fight'; this.pt = 0; this.goliathOutcome = null;
    this.chip.stopMusic();
    this.fight = new GoliathFight({ stones: this.stonesKept, chip: this.chip, demo: this.demo ? 'perfect' : false, seed: 1 });
  }
  private stepEnd(inp: InputState) {
    if (this.phase !== 'fight' || !this.fight) return;
    const I = this.demo && this.bot ? NO_INTENT : this.intent(inp);
    const nav = this.fight.step(1 / 60, I, inp);
    if (nav) this.nav = nav;
    const r = this.fight.f.result;
    this.goliathOutcome = r === 'win' ? 'won' : r === 'lose' ? 'lost' : null;
  }

  state() {
    const p = this.p;
    return { phase: this.phase, city: this.pack.id, x: Math.round(p.x), y: Math.round(p.y), st: p.st, hearts: this.hearts, stones: this.stones, kept: this.stonesKept, sparks: this.sparks, stakes: p.stakes, t: +this.time.toFixed(2), room: this.world.name, deaths: this.deathsCity };
  }

  // ── drawing ──
  draw(c: C) {
    if (!this.lo) { this.lo = document.createElement('canvas'); this.lo.width = SW; this.lo.height = SH; }
    const g = this.lo.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    if (this.phase === 'fight' && this.fight) {
      this.fight.draw(g); c.imageSmoothingEnabled = false; c.drawImage(this.lo, 0, 0, LW, LH); this.fight.drawCard(c); return;
    }
    if (this.sheet) { this.drawSheet(g); }
    else if (this.phase === 'end') this.drawEnd(g);
    else this.drawWorld(g);
    c.imageSmoothingEnabled = false;
    if (this.phase === 'card') {
      const u = Math.min(1, this.pt / 0.7), out = this.cardOut < 0 ? 0 : this.cardOut / 0.55;
      c.drawImage(this.lo, 0, 0, LW, LH);
      drawCard(c, this.city, this.li + 1, this.packs.length, u, out, this.t, this.touchSeen ? 'tap to begin' : 'press any key', (cc, a) => { cc.save(); cc.globalAlpha = 0.22 * a; cc.imageSmoothingEnabled = false; cc.drawImage(this.lo!, 0, 0, LW, LH); cc.restore(); });
      return;
    }
    c.drawImage(this.lo, 0, 0, LW, LH);
  }

  drawWorld(g: Ctx) {
    const W = this.world, p = this.p, t = this.t;
    const [sx, sy] = this.juice.offset();
    const cx = Math.round(this.cam.x) - sx, cy = Math.round(this.cam.y) - sy;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = PAL[0]; g.fillRect(0, 0, SW, SH);
    const room = W !== this.main ? this.pack.rooms?.[W.name] : undefined;
    if (room?.sky) room.sky(g, t); else this.pack.sky(g, t, cx, cy);
    if (!room) for (const l of this.pack.layers) l.paint(g, Math.round(cx * l.parallax), Math.round(cy * (l.parallaxY ?? 0.5 * l.parallax)), t);
    // decor behind the tiles
    if (this.pack.paintDecor) for (const d of W.decor) { const x = Math.round(d.x * T - cx), y = Math.round(d.y * T - cy); if (x > -64 && x < SW + 64 && y > -64 && y < SH + 96) this.pack.paintDecor(g, String(d.name), x, y, t); }
    this.tiles(W).draw(g, cx, cy, t);
    // platforms
    for (const pe of W.platEnts) {
      const pl = pe.p; if (pl.x - cx > SW + 16 || pl.x + pl.w - cx < -16) continue;
      if (!pl.on && pe.e.kind === 'blink') { if (packPaints(this.pack, pe.tile + '_off')) paintPlat(g, W, pe.tile + '_off', Math.round(pl.x - cx), Math.round(pl.y - cy), pl.w, t); continue; }
      if (!pl.on) continue;
      let ox = 0; if (pe.fall && pe.fall.t > 0 && !pe.fall.down) ox = Math.floor(t * 30) % 2 ? 1 : -1;
      paintPlat(g, W, pe.tile, Math.round(pl.x - cx) + ox, Math.round(pl.y - cy), pl.w, t);
    }
    // signs, doors, checkpoints, goal
    for (const s of W.signs) this.drawSignPost(g, s.x - cx, s.y - cy);
    for (const d of W.doors) this.drawDoor(g, d.x - cx, d.y - cy, d.to);
    for (const k of W.checks) drawCheckpoint(g, W, Math.round(k.x - cx), Math.round(k.y - cy), k.lit, t);
    if (W.goal) drawGoal(g, W, Math.round(W.goal.x - cx), Math.round(W.goal.y - cy), t, p.st === 'goal');
    // items
    for (const it of W.items) if (!it.got) { const x = it.x - cx, y = it.y - cy; if (x > -16 && x < SW + 16 && y > -16 && y < SH + 16) drawItem(g, it.kind, x, y, t, it.x * 0.07); }
    // the planted Y (and its band unless he holds it)
    const s = p.stake;
    if (s) { drawStakeSprite(g, Math.round(s.x - cx), Math.round(s.y - cy), s.sink, s.wob, s.face); if (p.st !== 'band') drawBandRest(g, Math.round(s.x - cx), Math.round(s.y - cy), s.sink); }
    // enemies
    for (const e of W.enemies) {
      if (!e.alive && e.dead <= 0) continue;
      const x = Math.round(e.x - cx), y = Math.round(e.y - cy);
      if (x < -32 || x > SW + 32) continue;
      if (!e.alive && e.squash) { g.save(); g.translate(x, y); g.scale(1, 0.4); e.def.paint(g, 0, 0, e.frame, e.face, t, true); g.restore(); }
      else e.def.paint(g, x, y, e.frame, e.face, t, !e.alive);
    }
    this.drawDavid(g, cx, cy);
    // flood water in front
    const fl = W.floodLevel();
    if (fl < W.h * T + 4) this.drawFlood(g, fl, cx, cy);
    this.juice.draw(g, cx, cy);
    if (!room) for (const l of this.pack.fore || []) l.paint(g, Math.round(cx * l.parallax), Math.round(cy * (l.parallaxY ?? 0.5 * l.parallax)), t);
    // sign bubbles
    W.signs.forEach((sg, i) => {
      const near = Math.abs(sg.x - p.x) < 28 && Math.abs(sg.y - p.y) < 40;
      const a = Math.max(0, Math.min(1, (this.signA.get(i) || 0) + (near ? 1 : -1) / 10)); this.signA.set(i, a);
      if (a > 0) bubble(g, sg.text, sg.x - cx, sg.y - cy - 22, a);
    });
    if (this.flash > 0) { g.globalAlpha = 0.5; g.fillStyle = PAL[41]; g.fillRect(0, 0, SW, SH); g.globalAlpha = 1; }
    if (this.phase === 'play' || this.phase === 'tally') {
      drawHud(g, { hearts: 0, maxHearts: 0, stones: this.stones, stonesTotal: 5, sparks: this.sparks, stakes: p.stakes, title: this.pack.title, accent: this.pack.accent ?? 37, time: this.time, flashStone: this.flashStone, flashSpark: this.flashSpark });
      if (this.pt < 3.5 && this.phase === 'play') { const a = this.pt < 3 ? 1 : (3.5 - this.pt) * 2; if (a > 0.5) text(g, this.pack.title, Math.round(SW / 2 - textW(this.pack.title) / 2), 22, 41, 1); }
      if ((this.touchSeen || this.isCoarse()) && !this.demo) drawTouch(g, this.held, p.stakes);
    }
    if (this.phase === 'tally') this.drawTally(g);
    if (this.fade > 0) { g.globalAlpha = Math.min(1, this.fade); g.fillStyle = PAL[0]; g.fillRect(0, 0, SW, SH); g.globalAlpha = 1; }
  }
  private coarse: boolean | null = null;
  isCoarse() { if (this.coarse === null) this.coarse = typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(pointer: coarse)').matches; return this.coarse; }

  private drawFlood(g: Ctx, level: number, cx: number, cy: number) {
    const W = this.world;
    const top = Math.round(level - cy);
    if (top > SH) return;
    const x0 = Math.floor(cx / T);
    const useWater = packPaints(this.pack, 'water_top');
    for (let i = 0; i <= SW / T + 1; i++) {
      const tx = x0 + i, px = tx * T - cx;
      if (useWater) {
        const nb = { u: false, d: true, l: true, r: true, ul: false, ur: false, dl: true, dr: true, variant: tx & 3 };
        this.pack.paintTile(g, 'water_top', px, top - 3, this.t, nb);
        for (let y = top - 3 + T; y < SH; y += T) this.pack.paintTile(g, 'water', px, y, this.t, { ...nb, u: true, ul: true, ur: true });
      } else {
        R(g, px, top, T, SH - top, 13);
        for (let k = 0; k < T; k++) { const w = Math.round(Math.sin((tx * T + k) * 0.35 + this.t * 4) * 1.4); P(g, px + k, top + w, 18); P(g, px + k, top + w + 1, 15); }
      }
    }
    // the rising edge foams
    for (let k = 0; k < SW; k += 3) if ((k + Math.floor(this.t * 20)) % 9 === 0) P(g, k, top - 1 + Math.round(Math.sin(k + this.t * 6)), 41);
    void W;
  }

  private drawSignPost(g: Ctx, x: number, y: number) {
    x = Math.round(x); y = Math.round(y);
    if (packPaints(this.pack, 'sign', true)) { this.pack.paintDecor!(g, 'sign', x, y, this.t); return; }
    R(g, x - 1, y - 12, 3, 12, 1); R(g, x, y - 12, 1, 12, 31);
    R(g, x - 8, y - 20, 17, 10, 1); R(g, x - 7, y - 19, 15, 8, 32); R(g, x - 7, y - 19, 15, 1, 33); R(g, x - 7, y - 12, 15, 1, 31);
    R(g, x - 5, y - 17, 11, 1, 30); R(g, x - 5, y - 15, 8, 1, 30);
  }
  private drawDoor(g: Ctx, x: number, y: number, to: string) {
    x = Math.round(x); y = Math.round(y);
    if (packPaints(this.pack, 'door', true)) { this.pack.paintDecor!(g, 'door', x, y, this.t); }
    else {
      R(g, x - 7, y - 22, 14, 22, 1); R(g, x - 6, y - 21, 12, 21, 0); R(g, x - 5, y - 24, 10, 2, 1);
      if (to === 'back') R(g, x - 6, y - 21, 12, 1, 14);
    }
    const p = this.p;
    if (Math.abs(p.x - (x + this.cam.x)) < 12 && Math.abs(p.y - (y + this.cam.y)) < 8 && Math.floor(this.t * 3) % 2 === 0) { const ax = x, ay = y - 32; R(g, ax, ay, 1, 5, 41); P(g, ax - 1, ay + 1, 41); P(g, ax + 1, ay + 1, 41); }
  }

  // ── David ──
  /** One frame of David: his curls' trail first (from the back of his curls, along the hair chain), then him. */
  private body(g: Ctx, frame: string, x: number, y: number, f: number, sy = 1) {
    const p = this.p;
    if (p.hair.length > 1) {
      const [hx, hy] = ART.curlOf(frame), ax = x + hx * f, ay = y - 2 + hy;
      const pts: [number, number][] = [];
      for (let i = 1; i < Math.min(5, p.hair.length); i++) pts.push([ax + (p.hair[i][0] - p.hair[0][0]) * 1.1, ay + (p.hair[i][1] - p.hair[0][1]) * 1.1]);
      ART.drawCurlTrail(g, pts);
    }
    ART.drawDavidFrame(g, frame, x, y, f, sy);
  }
  private drawDavid(g: Ctx, cx: number, cy: number) {
    const p = this.p, b = p.b, t = this.t;
    if (p.st === 'dead' && p.stT > 0.06) return;   // he bursts; the respawn brings him back
    if (p.invuln > 0 && p.st !== 'hurt' && Math.floor(t * 20) % 2 === 0) return;
    // his curls: their own brown on the ground, pink-white in the air while a whirl is still his, dull once it's spent,
    // a white flash the moment it comes back
    ART.setCurlTint(p.rechargeT < 0.1 ? 'flash' : !p.charged ? 'spent' : b.ground ? 'normal' : 'ready');
    // carried stones circle him until he stands safe
    this.carry.forEach((it, i) => { const a = t * 5 + i * 2.1; drawItem(g, 'stone', b.x - cx + Math.cos(a) * 12, b.y - cy - 12 + Math.sin(a) * 6, t, 0); });
    const x = Math.round(b.x - cx), y = Math.round(b.y - cy), f = p.face;
    const sq = p.squash;
    const sy = sq > 0.15 && b.ground ? 1 - sq * 0.22 : sq < -0.2 && !b.ground ? 1 + Math.min(0.15, -sq * 0.15) : 1;
    let frame = 'stand';
    switch (p.st) {
      case 'whirl': return this.drawWhirl(g, x, y);
      case 'fling': {
        if (p.flingT < 0.12) frame = 'flingOut';
        else if (b.vy > 60 && this.nearGround()) frame = 'fall';
        else { const q = ((Math.floor(p.flingT * 14) % 4) + 4) % 4; frame = 'tuck' + (f > 0 ? q : (4 - q) % 4); }
        break;
      }
      case 'plant': {
        const tt = p.stT, ph = tt % 0.12;
        frame = tt > 0.38 ? 'stand' : ph < 0.05 ? 'hammerUp' : ph < 0.08 ? 'hammerMid' : 'hammerDown';
        this.body(g, frame, x, y, f);
        const [hx, hy] = ART.handOf(frame);
        const mx = x + hx * f, my = y - 2 + hy;
        R(g, mx - 2, my - 3, 5, 4, 1); R(g, mx - 1, my - 2, 3, 2, 16); P(g, mx - 1, my - 2, 18);
        return;
      }
      case 'band': {
        const s = p.stake!, u = p.stretch / TUNE.stakeMax;
        frame = u > 0.6 ? 'pullHard' : 'pull';
        const [hx, hy] = ART.handOf(frame);
        const ax = x + hx * f, ay = y - 2 + hy;
        const tense = u > 0.95, j = tense && Math.floor(t * 30) % 2 ? 1 : 0;
        drawBandPulled(g, Math.round(s.x - cx), Math.round(s.y - cy), s.sink, ax - j * f, ay, tense, true);
        this.body(g, frame, x - j * f, y, f);
        drawBandPulled(g, Math.round(s.x - cx), Math.round(s.y - cy), s.sink, ax - j * f, ay, tense, false);
        if (u > 0.1) this.drawLaunchPreview(g, cx, cy, u);
        return;
      }
      case 'climb': frame = Math.floor((b.y + b.x) / 6) % 2 ? 'climb0' : 'climb1'; break;
      case 'hurt': frame = 'hurt'; break;
      case 'dead': frame = p.deathKind === 'water' ? 'fall' : 'hurt'; break;
      case 'goal': { const k = p.stT; frame = k < 0.3 ? 'squash' : Math.floor(k * 4) % 2 ? 'cheer1' : 'cheer0'; break; }
      default: {
        if (!b.ground) frame = b.vy < -90 ? 'jumpUp' : b.vy < 70 ? 'peak' : 'fall';
        else if (p.landT < 0.08) frame = 'squash';
        else if (p.skidding) frame = 'skid';
        else if (Math.abs(b.vx) > 10) frame = ART.RUN[Math.floor(p.runPh) % 6];
        else { const k = p.idleT % 3.2; frame = k > 3.0 ? 'blink' : Math.floor(p.idleT * 1.5) % 2 ? 'breathe' : 'stand'; }
      }
    }
    this.body(g, frame, x, y, f, sy);
    if (!frame.startsWith('tuck') && frame !== 'flingOut') drawSlingRest(g, x, y, f, Math.round(Math.sin(t * 5) * 0.6 + (b.vx * f > 40 ? -1 : 0)));
    if (p.st === 'move' && b.ground && p.skidding && Math.floor(t * 30) % 3 === 0) this.juice.dust(b.x + f * 4, b.y, 1, 30);
  }
  private nearGround() {
    const p = this.p, b: Body = { ...p.b, plat: null };
    for (let i = 0; i < 10; i++) { b.vy = Math.min(TUNE.maxFall, b.vy + TUNE.gDown / 60); moveBody(this.world, b, 1 / 60, newHit()); if (b.ground) return true; }
    return false;
  }

  private drawWhirl(g: Ctx, x: number, y: number) {
    const p = this.p, f = p.face, t = this.t;
    const air = !p.b.ground;
    const frame = air ? 'braceAir' : 'brace';
    const [hx0, hy0] = ART.handOf(frame);
    const hx = x + hx0 * f, hy = y - 2 + hy0;
    const ccx = hx, ccy = hy - 1;
    const sp = (p.om - TUNE.om0) / (TUNE.om1 - TUNE.om0);
    const rad = TUNE.rad;
    const good = p.tier() >= 2;   // the pouch glows at full power (the aim, not the timing, picks the direction)
    const tier = p.tier();
    // the path he'd fly if he let go now (every city, every tier), drawn behind the whirl
    this.drawFlingPreview(g, tier);
    // the blur: the cord's afterimages and the pouch's trail
    const N = Math.round(3 + sp * 15);
    for (let k = 3; k >= 1; k--) { const ph = p.phi - k * p.om / 60 * 1.0 * f; for (let j = 3 + ((k + Math.floor(t * 60)) & 1); j < rad - 1; j += 2) P(g, Math.round(ccx + Math.cos(ph) * j), Math.round(ccy + Math.sin(ph) * j), k === 1 ? 11 : k === 2 ? 10 : 9); }
    for (let a = N; a >= 1; a--) {
      const ph = p.phi - a * 0.085 * f, px = Math.round(ccx + Math.cos(ph) * rad), py = Math.round(ccy + Math.sin(ph) * rad);
      const c = a < 5 ? 41 : a < 9 ? 11 : a < 13 ? 10 : 9;
      if (a >= 11 && (a + Math.floor(t * 60)) % 2) continue;
      if (a < 7) R(g, px - 1, py - 1, 2, 2, c); else P(g, px, py, c);
    }
    // the aim: an arrow from the whirl toward where he'll go (the held direction, else up-forward),
    // longer and brighter with each tier
    {
      const [ax, ay] = p.aimDir();
      const c = tier >= 2 ? 39 : tier >= 1 ? 37 : 43, r0 = rad + 3, r1 = r0 + 7 + tier * 4;
      for (let r = r0; r <= r1; r += 2) P(g, Math.round(ccx + ax * r), Math.round(ccy + ay * r), c);
      const tx = ccx + ax * (r1 + 1), ty = ccy + ay * (r1 + 1);
      for (let k = 1; k <= 3; k++) for (const sgn of [-1, 1]) {
        const bx = tx - ax * k + -ay * sgn * k, by = ty - ay * k + ax * sgn * k;
        P(g, Math.round(bx), Math.round(by), c);
      }
      R(g, Math.round(tx) - 1, Math.round(ty) - 1, 2, 2, c);
    }
    // tier pips over his head
    for (let i = 0; i < 2; i++) { const on = tier > i; R(g, x - 3 + i * 5, y - 44 - rad, 3, 2, on ? (tier >= 2 ? 39 : 37) : 3); }
    const [pxp, pyp] = [ccx + Math.cos(p.phi) * rad, ccy + Math.sin(p.phi) * rad];
    const back = Math.sin(p.phi) < -0.2 && Math.cos(p.phi) * f < 0;
    if (back) { drawCord(g, hx, hy, pxp, pyp); drawPouch(g, pxp, pyp, good); }
    this.body(g, frame, x + (air ? 0 : Math.round(Math.cos(p.phi) * 0.6)), y, f);
    if (!back) { drawCord(g, hx, hy, pxp, pyp); drawPouch(g, pxp, pyp, good); }
  }
  /** Fly a body from where he stands (as release() would launch him), with wind; points every frame
   *  (x, y of his middle) and how it ends: 'land' on something, 'die' in water, a hazard or the pit, or 'air'. */
  private simulate(vx: number, vy: number, steps: number, gUp: number, wind = false): { pts: number[]; end: 'land' | 'die' | 'air' } {
    const W = this.world, p = this.p;
    const b: Body = { x: p.x, y: p.y - (p.b.ground ? 1 : 0), w: 8, h: 18, vx, vy, ground: false, plat: null, slope: false };
    const pts: number[] = [];
    let end: 'land' | 'die' | 'air' = 'air';
    for (let i = 0; i < steps; i++) {
      b.vy = Math.min(TUNE.maxFall, b.vy + (b.vy < 0 ? gUp : TUNE.gDown) / 60);
      if (wind) for (const w of W.winds) {
        if (b.x < w.x || b.x > w.x + w.w || b.y - 9 < w.y || b.y - 9 > w.y + w.h) continue;
        const t = W.t + i / 60, gust = w.period > 0 ? 0.35 + 0.65 * Math.max(0, Math.sin((t * 2 * Math.PI) / w.period)) : 1;
        b.vx += (w.fx * gust) / 60; b.vy += (w.fy * gust) / 60;
      }
      const h = moveBody(W, b, 1 / 60, newHit(), { corner: true });
      pts.push(b.x, b.y - 9);
      if (h.hazard || codeAt(W, b.x, b.y - 5) === 6 || b.y - 5 > W.floodLevel() || b.y > W.h * T + 24) { end = 'die'; break; }
      if (b.ground) { end = 'land'; break; }
    }
    return { pts, end };
  }
  /** The aim guide: the whole path he'd fly if he let go now (dots that march along it, brighter with each
   *  tier), where it ends (a bracket on the ground, or a red cross over water, a hazard or a drop), and, until
   *  the sling is at full power, a faint trace of the full-power path to show what winding longer buys. */
  private drawFlingPreview(g: Ctx, tier: number) {
    const p = this.p;
    const [dx, dy] = p.aimDir();
    const cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    const carry = (v: number): [number, number] => {
      let vx = dx * v, vy = dy * v;
      if (p.b.ground && p.b.plat) { vx += p.b.plat.dx * 60 + p.b.plat.carry; vy += Math.min(0, p.b.plat.dy * 60); }
      return [vx, vy];
    };
    // dots at even steps along the path (not per frame: a fast shot would leave wide gaps)
    const along = (pts: number[], gap: number, from: number, put: (x: number, y: number, d: number) => void) => {
      let acc = gap - from, d = 0;
      for (let i = 2; i < pts.length; i += 2) {
        const sx = pts[i] - pts[i - 2], sy = pts[i + 1] - pts[i - 1], len = Math.hypot(sx, sy);
        let u = 0;
        while (acc + len - u >= gap) { u += gap - acc; acc = 0; d += gap; const k = u / (len || 1); put(Math.round(pts[i - 2] + sx * k - cx), Math.round(pts[i - 1] + sy * k - cy), d); }
        acc += len - u;
      }
    };
    if (tier < 2) {
      const [gx, gy] = carry(TUNE.vTier[2]);
      along(this.simulate(gx, gy, 150, TUNE.gFling, true).pts, 9, 0, (x, y, d) => { if (d > 14) P(g, x, y, 42); });
    }
    const [vx, vy] = carry(TUNE.vTier[tier]);
    const { pts, end } = this.simulate(vx, vy, 150, TUNE.gFling, true);
    const col = tier >= 2 ? 39 : tier >= 1 ? 41 : 43;   // grey, white, then pink at full power
    const n = pts.length / 2;
    // the dots creep forward along the path; fatter near him, where the angle is read
    along(pts, 6, (this.t * 30) % 6, (x, y, d) => {
      if (d < 12) return;
      const h = d < 40 ? 2 : 1;
      R(g, x, y + h, 2, 1, 1); R(g, x, y, 2, h, col);
    });
    if (n < 2) return;
    const ex = Math.round(pts[(n - 1) * 2] - cx), ey = Math.round(pts[(n - 1) * 2 + 1] - cy);
    if (end === 'land') {
      // feet on the ground: a little bracket either side of where he'll stand (a dark edge under it)
      const fy = ey + 9;
      for (const [o, c] of [[1, 1], [0, col]] as const) for (const s of [-1, 1]) {
        const vx0 = ex + s * 6;
        R(g, vx0, fy - 4 + o, 1, 4, c); R(g, s > 0 ? vx0 - 2 : vx0 + 1, fy - 1 + o, 2, 1, c);
      }
    } else if (end === 'die') {
      // a fall below the screen: the cross sits where the path leaves it
      let qx = ex, qy = ey;
      if (qy > SH - 4) { for (let k = 0; k < n; k++) if (pts[k * 2 + 1] - cy > SH - 4) { qx = Math.round(pts[k * 2] - cx); break; } qy = SH - 4; }
      for (const [o, c] of [[1, 1], [0, 38]] as const) for (let k = -2; k <= 2; k++) { P(g, qx + k, qy + k + o, c); P(g, qx + k, qy - k + o, c); }
    }
  }
  private drawLaunchPreview(g: Ctx, cx: number, cy: number, u: number) {
    const s = this.p.stake!, v = TUNE.stakeV * (0.25 + 0.75 * u);
    const pts = this.simulate(Math.cos(TUNE.stakeAng) * v * s.face, -Math.sin(TUNE.stakeAng) * v, 14, TUNE.gFling).pts;
    for (let i = 4; i < pts.length; i += 4) P(g, Math.round(pts[i] - cx), Math.round(pts[i + 1] - cy), (i >> 2) & 1 ? 41 : 40);
  }

  private drawTally(g: Ctx) {
    const u = Math.min(1, this.tallyT / 0.4);
    const w = 150, h = 74, x = Math.round(SW / 2 - w / 2), y = Math.round(SH / 2 - h / 2 + (1 - u) * 10);
    g.globalAlpha = u;
    R(g, x + 1, y, w - 2, h, 1); R(g, x, y + 1, w, h - 2, 1); R(g, x + 1, y + 1, w - 2, h - 2, 45); R(g, x + 1, y + 1, w - 2, 1, 13);
    const title = this.pack.title.toUpperCase();
    text(g, title.length > 34 ? title.slice(0, 34) : title, x + Math.round(w / 2 - textW(title.slice(0, 34)) / 2), y + 6, 41);
    const k = (d: number) => Math.min(1, Math.max(0, (this.tallyT - d) / 0.6));
    for (let i = 0; i < 5; i++) stoneIcon(g, x + 52 + i * 8, y + 20, i < Math.round(this.stones * k(0.4)) );
    text(g, 'STONES', x + 10, y + 20, 43);
    sparkIcon(g, x + 52, y + 32); text(g, 'SPARKS', x + 10, y + 32, 43); text(g, String(Math.round(this.sparksCity * k(0.7))), x + 60, y + 32, 41);
    const tm = this.time * k(1.0), ms = `${Math.floor(tm / 60)}:${String(Math.floor(tm % 60)).padStart(2, '0')}`;
    text(g, 'TIME', x + 10, y + 44, 43); text(g, ms, x + 52, y + 44, 41);
    if (this.tallyT > 1.8 && Math.floor(this.t * 2.5) % 2 === 0) { const m = this.li + 1 < this.packs.length ? 'ON TO THE NEXT CITY' : 'ON TO GOLIATH'; text(g, m, x + Math.round(w / 2 - textW(m) / 2), y + 60, 37); }
    g.globalAlpha = 1;
  }
  private drawEnd(g: Ctx) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PAL[0]; g.fillRect(0, 0, SW, SH);
    const m = 'THE END OF THE ROAD. GOLIATH WAITS.';
    text(g, m, Math.round(SW / 2 - textW(m) / 2), 80, 41);
    stoneIcon(g, SW / 2 - 12, 96, true); text(g, 'x' + this.stonesKept, SW / 2 - 4, 96, 41);
  }

  private drawSheet(g: Ctx) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PAL[15]; g.fillRect(0, 0, SW, SH);
    const names = ['stand', 'blink', 'breathe', ...ART.RUN, 'skid', 'jumpUp', 'peak', 'fall', 'squash', 'brace', 'braceAir', 'flingOut', 'tuck0', 'tuck1', 'tuck2', 'tuck3', 'hammerUp', 'hammerMid', 'hammerDown', 'pull', 'pullHard', 'climb0', 'climb1', 'hurt', 'cheer0', 'cheer1'];
    names.forEach((n, i) => { const x = 14 + (i % 12) * 25, y = 40 + Math.floor(i / 12) * 50; R(g, x - 10, y, 20, 1, 13); ART.drawDavidFrame(g, n, x, y, 1); text(g, n.slice(0, 5), x - 9, y + 3, 41); });
    drawStakeSprite(g, 290, 170, 3, 0); drawPouch(g, 270, 160, false); drawPouch(g, 260, 160, true);
    void rnd; void S_FULL; void L; void paintCell;
  }
}
