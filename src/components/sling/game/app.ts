// Sling 2: the whole game around the engine. Title screen → journey map → a city's title card → the
// engine's level (Sling2Game, wrapped, not changed) → its tally → the next city's card (or the map) and,
// after New York, Goliath. Saves progress (save.ts), plays the soundtrack (music.ts), pauses (Esc / P /
// the top-centre button), and resumes a city at its last lit lamp.
// URL: ?city=<id> starts at that city's card, ?map opens the map, ?unlock opens every built city for the
// visit, ?demo plays itself, ?render films frame by frame (no sound, nothing saved).
import { SW, SH, type Ctx } from './api';
import { R, PAL } from './pix';
import type { C, InputState, ProtoGame } from '../core';
import { W as LW, H as LH, anyPress } from '../core';
import { cities, type City } from '../../../data/cities';
import { JOURNEY, PACKS, PACK_BY_ID } from './cities';
import { Sling2Game } from './engine';
import { Player } from './player';
import { Save } from './save';
import { Music, TRACKS, trackFor } from './music';
import { TitleCard } from './title';
import { Menu, nav, panel, menuItem } from './menu';
import { label, labelW } from './letters';

type Phase = 'menu' | 'card' | 'play' | 'pause' | 'settings';

export interface AppOpts { render?: boolean; demo?: boolean; city?: string | null; map?: boolean; unlock?: boolean; seed?: number }

const cityOf = (id: string): City => cities.find((c) => c.id === id) ?? { id, name: id, location: '', latitude: 0, longitude: 0, region: 'us', nearHome: false, review: '', rating: 0 };

export class SlingApp implements ProtoGame {
  demo = false;
  sfx: string[] = [];
  nav: string | null = null;
  phase: Phase = 'menu';
  save: Save;
  music: Music;
  menu: Menu;
  game: Sling2Game | null = null;
  card: TitleCard | null = null;
  cityId: string | null = null;
  wipe = -1;               // the card wiping into the first room: 0..1
  fadeIn = 0;              // a short fade from black at the start of a scene
  lo: HTMLCanvasElement | null = null;
  cardLo: HTMLCanvasElement | null = null;
  // a phone shows its touch hints from the start (not "ARROWS + ENTER" until the first tap)
  touchSeen = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
  t = 0;
  // engine watching
  private lastPhase = '';
  private tallySnap = { stones: 0, deaths: 0, time: 0 };
  private seenDeaths = 0;
  private lastLamp = -1;
  private pauseSel = 0;
  private pauseBoxes: [number, number, number, number][] = [];
  private chipVol = -1;

  constructor(public o: AppOpts = {}) {
    this.demo = !!o.demo;
    this.save = new Save(!o.render);
    if (o.unlock) this.save.s.openAll = true;
    this.music = new Music(!o.render);
    this.applySettings();
    this.menu = new Menu(this.save, this.music, {
      play: (id, lamp) => this.startCity(id, lamp),
      touch: () => this.touchSeen,
      settingsChanged: () => this.applySettings(),
      closeSettings: () => { this.phase = 'pause'; },
    });
    const start = o.city && PACK_BY_ID[o.city] ? o.city : null;
    if (start) this.startCity(start, false);
    else if (o.map || o.city) { this.menu.openMap(); if (o.city) this.menu.jumpTo(JOURNEY.indexOf(o.city)); this.music.play(TRACKS.title); }
    else if (this.demo) { const id = this.save.continueTo(); if (id) this.startCity(id, false); }
    else this.music.play(TRACKS.title);
  }

  /** Every key or tap: unlocks audio on the first. */
  gesture() { this.music.gesture(); }
  applySettings() {
    const S = this.save.s;
    this.music.volume = S.music; this.music.muted = S.mute; this.music.sfxVolume = S.sfx;
    this.chipVol = -1;
  }
  toggleMute() { this.save.s.mute = !this.save.s.mute; this.save.write(); this.applySettings(); return !this.save.s.mute; }

  // ── scenes ──
  startCity(id: string, fromLamp: boolean) {
    const pack = PACK_BY_ID[id];
    if (!pack) return;
    this.dropGame();
    const level = Math.max(0, PACKS.indexOf(pack));
    const g = new Sling2Game(PACKS, { level, seed: this.o.seed ?? 1, render: this.o.render, demo: this.demo });
    // the shell plays the orchestral soundtrack; the engine's own chiptune stays quiet
    g.chip.playSong = () => {};
    g.stonesKept = this.save.totalStones();
    const run = fromLamp ? this.save.city(id).run : null;
    if (run) this.resumeAtLamp(g, run);
    else this.save.clearRun(id);
    this.game = g; this.cityId = id;
    this.lastPhase = g.phase; this.seenDeaths = g.deathsCity; this.lastLamp = run ? run.lamp : -1;
    const journey = JOURNEY.map((j) => ({ id: j, done: this.save.city(j).done, built: !!PACK_BY_ID[j] }));
    this.card = new TitleCard(cityOf(id), pack, JOURNEY.indexOf(id) + 1, JOURNEY.length, { touch: this.touchSeen, resume: !!run, journey, demo: this.demo });
    this.card.onChime = () => this.music.sound('chime');
    this.wipe = -1; this.phase = 'card'; this.fadeIn = 0;
    this.music.play(trackFor(id));
    this.save.begin(id);
  }
  /** Show a city's title card alone (for stills of cities whose pack isn't built yet too). */
  showCard(id: string) {
    this.dropGame();
    const journey = JOURNEY.map((j) => ({ id: j, done: this.save.city(j).done, built: !!PACK_BY_ID[j] }));
    this.card = new TitleCard(cityOf(id), PACK_BY_ID[id], JOURNEY.indexOf(id) + 1, JOURNEY.length, { touch: this.touchSeen, journey });
    this.cityId = id; this.wipe = -1; this.phase = 'card'; this.fadeIn = 1;
  }
  private resumeAtLamp(g: Sling2Game, run: { lamp: number; stones: number[]; time: number; deaths: number; sparks: number }) {
    const W = g.main, k = W.checks[run.lamp];
    if (!k) return;
    k.lit = true; k.t = 9;
    g.respawnAt = { x: k.x, y: k.y };
    g.p = new Player(k.x, k.y); g.p.stakes = 0;
    g.room = Math.max(0, W.roomAt(k.x, k.y - 9));
    g.roomSpawn = { x: k.x, y: k.y };
    const stones = W.items.filter((it) => it.kind === 'stone');
    for (const i of run.stones) if (stones[i]) stones[i].got = true;
    g.stones = run.stones.length; g.time = run.time; g.deathsCity = run.deaths; g.sparksCity = run.sparks;
    g.snapCam();
  }
  private dropGame() { if (this.game) { try { this.game.detach(); this.game.chip.stopMusic(); } catch { /* */ } } this.game = null; }
  toMenu(map: boolean) {
    this.dropGame(); this.card = null; this.phase = 'menu';
    if (map) this.menu.openMap(); else this.menu.openTitle();
    this.music.play(TRACKS.title);
  }

  // ── stepping ──
  step(dt: number, inp: InputState) {
    this.t += dt;
    if (inp.touch || inp.ptrs.some((p) => p.touch)) this.touchSeen = true;
    if (inp.pressed.size || inp.ptrs.some((p) => p.fresh)) this.gesture();
    this.music.tick(dt);
    if (this.fadeIn < 1) this.fadeIn = Math.min(1, this.fadeIn + dt * 3);
    switch (this.phase) {
      case 'menu': this.menu.step(dt, inp); break;
      case 'card': this.stepCard(dt, inp); break;
      case 'play': this.stepPlay(dt, inp); break;
      case 'pause': this.stepPause(inp); break;
      case 'settings': this.menu.step(dt, inp); if (this.menu.mode !== 'settings' && this.menu.mode !== 'erase') this.phase = 'pause'; break;
    }
    this.syncChip();
  }
  private syncChip() {
    const ch = this.game?.chip;
    if (!ch || !ch.out || !ch.ctx) return;
    const v = this.save.s.mute ? 0 : 0.42 * this.save.s.sfx;
    if (Math.abs(ch.out.gain.value - v) > 0.001 && (this.chipVol !== v || Math.floor(this.t * 2) !== Math.floor((this.t - 1 / 60) * 2))) { ch.out.gain.value = v; ch.muted = this.save.s.mute; this.chipVol = v; }
  }

  private stepCard(dt: number, inp: InputState) {
    const card = this.card!, g = this.game;
    if (!g) { card.step(dt); if (card.ready && anyPress(inp)) this.toMenu(true); return; }
    if (this.wipe < 0) {
      card.step(dt);
      card.o.touch = this.touchSeen;
      const go = (card.ready && anyPress(inp) && !this.demo) || (this.demo && card.t > 4.2);
      if (go) { this.wipe = 0; g.phase = 'play'; g.pt = 0; this.music.sound('wipe'); }
      // Esc on the card goes back to the map
      if (nav(inp).back && !this.demo) { this.music.sound('back'); this.toMenu(true); }
      return;
    }
    card.step(dt);
    this.wipe += dt / 0.7;
    if (this.wipe >= 1) { this.wipe = -1; this.card = null; this.phase = 'play'; }
  }

  private pauseHit(inp: InputState) {
    const f = inp.ptrs.find((p) => p.fresh);
    return !!f && f.x / 4 > SW / 2 - 12 && f.x / 4 < SW / 2 + 12 && f.y / 4 < 14;
  }
  private stepPlay(dt: number, inp: InputState) {
    const g = this.game!;
    if (!this.demo && (inp.pressed.has('Escape') || inp.pressed.has('KeyP') || this.pauseHit(inp)) && g.phase === 'play') {
      this.phase = 'pause'; this.pauseSel = 0; this.music.sound('back'); return;
    }
    g.step(dt, inp);
    this.watch();
  }
  /** Read the engine's state after each step: deaths, lamps, the tally's end, Goliath. */
  private watch() {
    const g = this.game!, id = this.cityId!;
    if (g.deathsCity > this.seenDeaths) { for (let i = this.seenDeaths; i < g.deathsCity; i++) this.save.died(id); this.seenDeaths = g.deathsCity; }
    // a lamp lit: remember it (and the stones kept before it)
    if (g.world === g.main && g.respawnAt) {
      const k = g.main.checks.findIndex((c) => c.lit && c.x === g.respawnAt!.x && c.y === g.respawnAt!.y);
      if (k >= 0 && k !== this.lastLamp) {
        this.lastLamp = k;
        const stones = g.main.items.filter((it) => it.kind === 'stone');
        const kept = stones.map((it, i) => (it.got && !g.carry.includes(it) ? i : -1)).filter((i) => i >= 0);
        this.save.lamp(id, { lamp: k, stones: kept, time: g.time, deaths: g.deathsCity, sparks: g.sparksCity });
      }
    }
    if (g.phase === 'tally') this.tallySnap = { stones: g.stones, deaths: g.deathsCity, time: g.time };
    if (this.lastPhase === 'tally' && g.phase !== 'tally') this.finished();
    else if (g.phase === 'fight' || g.phase === 'end') {
      // Goliath: the fight plays Mountain King; once the engine says he won (goliathOutcome = 'lost',
      // David lost), the loss card plays Lacrimosa
      const out = (g as unknown as { goliathOutcome?: string }).goliathOutcome;
      this.music.play(out === 'lost' ? TRACKS.goliathWins : g.phase === 'fight' || out === 'won' ? TRACKS.goliath : this.music.current() ?? TRACKS.goliath);
    }
    this.lastPhase = g.phase;
  }
  private finished() {
    const id = this.cityId!, g = this.game!;
    const wasOpen = new Set(JOURNEY.filter((j) => this.save.unlocked(j)));
    this.save.finish(id, this.tallySnap);
    if (id === 'nyc' || g.phase === 'fight' || g.phase === 'end') {
      // New York leads on to Goliath: the engine carries on into the fight (its own phases)
      this.music.play(TRACKS.goliath);
      this.lastPhase = g.phase;
      if (g.phase === 'card') this.toMenu(true);
      return;
    }
    const next = JOURNEY.slice(JOURNEY.indexOf(id) + 1).find((j) => PACK_BY_ID[j]);
    const fresh = JOURNEY.filter((j) => this.save.unlocked(j) && !wasOpen.has(j));
    if (fresh.length) this.music.sound('unlock');
    if (next && this.save.unlocked(next)) this.startCity(next, false);
    else this.toMenu(true);
  }

  private pauseItems() { return ['RESUME', 'RESTART THE CITY', 'THE JOURNEY MAP', 'SETTINGS', this.save.s.mute ? 'SOUND ON' : 'SOUND OFF']; }
  private stepPause(inp: InputState) {
    const n = nav(inp), items = this.pauseItems();
    if (n.back || inp.pressed.has('KeyP')) { this.phase = 'play'; return; }
    if (n.up) { this.pauseSel = (this.pauseSel + items.length - 1) % items.length; this.music.sound('move'); }
    if (n.down) { this.pauseSel = (this.pauseSel + 1) % items.length; this.music.sound('move'); }
    const inB = (p: [number, number] | null, b: number[]) => !!p && p[0] >= b[0] && p[0] < b[0] + b[2] && p[1] >= b[1] && p[1] < b[1] + b[3];
    if (n.hover) this.pauseBoxes.forEach((b, i) => { if (inB(n.hover, b)) this.pauseSel = i; });
    let go = n.ok;
    if (n.tap) this.pauseBoxes.forEach((b, i) => { if (inB(n.tap, b)) { this.pauseSel = i; go = true; } });
    if (!go) return;
    this.music.sound('select');
    switch (this.pauseSel) {
      case 0: this.phase = 'play'; break;
      case 1: { const id = this.cityId!; this.save.clearRun(id); this.startCity(id, false); break; }
      case 2: this.toMenu(true); break;
      case 3: this.menu.openSettings(true); this.phase = 'settings'; break;
      case 4: this.toggleMute(); break;
    }
  }

  state() {
    const gs = this.game ? (this.game.state() as Record<string, unknown>) : {};
    return { app: this.phase, menu: this.menu.mode, city: this.cityId, card: this.card ? +this.card.t.toFixed(2) : null, ...gs, music: this.music.current() };
  }

  // ── drawing ──
  private low(): [HTMLCanvasElement, Ctx] {
    if (!this.lo) { this.lo = document.createElement('canvas'); this.lo.width = SW; this.lo.height = SH; }
    const g = this.lo.getContext('2d')!; g.imageSmoothingEnabled = false; g.setTransform(1, 0, 0, 1, 0, 0);
    return [this.lo, g];
  }
  draw(c: C) {
    c.imageSmoothingEnabled = false;
    if (this.phase === 'menu') {
      const [lo, g] = this.low();
      this.menu.draw(g);
      c.drawImage(lo, 0, 0, LW, LH);
    } else if (this.phase === 'card') {
      const card = this.card!;
      if (!this.cardLo) { this.cardLo = document.createElement('canvas'); this.cardLo.width = SW; this.cardLo.height = SH; }
      const cg = this.cardLo.getContext('2d')!; cg.imageSmoothingEnabled = false; cg.setTransform(1, 0, 0, 1, 0, 0);
      card.draw(cg);
      if (this.wipe >= 0) { this.game!.draw(c); this.drawWipe(c, this.cardLo, this.wipe); }
      else c.drawImage(this.cardLo, 0, 0, LW, LH);
    } else {
      this.game!.draw(c);
      const [lo, g] = this.low();
      g.clearRect(0, 0, SW, SH);
      if (this.phase === 'play' && this.game!.phase === 'play' && !this.demo) this.drawPauseButton(g);
      if (this.phase === 'pause') this.drawPause(g);
      if (this.phase === 'settings') { g.globalAlpha = 0.6; R(g, 0, 0, SW, SH, 0); g.globalAlpha = 1; this.menu.drawSettings(g, false); }
      c.drawImage(lo, 0, 0, LW, LH);
    }
    if (this.fadeIn < 1) { c.fillStyle = PAL[0]; c.globalAlpha = 1 - this.fadeIn; c.fillRect(0, 0, LW, LH); c.globalAlpha = 1; }
  }
  /**
   * The wipe: the card slides away to the left behind a stepped diagonal edge (8 px steps on the low-res
   * grid), a bright seam in the city's accent riding the edge.
   */
  private drawWipe(c: C, card: HTMLCanvasElement, u: number) {
    const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const slant = 60, edge = Math.round((SW + slant + 8) * (1 - e)) - slant;   // the edge's x at the top row
    const acc = PAL[this.card?.accent ?? 37];
    for (let y = 0; y < SH; y += 4) {
      const x = Math.max(0, edge + Math.floor((y / SH) * slant / 4) * 4);
      if (x > 0) c.drawImage(card, 0, y, Math.min(SW, x), 4, 0, y * 4, Math.min(SW, x) * 4, 16);
      if (x > 0 && x < SW) { c.fillStyle = acc; c.fillRect(x * 4, y * 4, 4, 16); c.fillStyle = PAL[41]; c.fillRect(x * 4 + 4, y * 4, 4, 16); }
    }
  }
  private drawPauseButton(g: Ctx) {
    const x = SW / 2 - 5, y = 2;
    g.globalAlpha = 0.55;
    R(g, x, y, 11, 9, 1); R(g, x + 3, y + 2, 2, 5, 41); R(g, x + 6, y + 2, 2, 5, 41);
    g.globalAlpha = 1;
  }
  private drawPause(g: Ctx) {
    g.globalAlpha = 0.62; R(g, 0, 0, SW, SH, 0); g.globalAlpha = 1;
    const items = this.pauseItems(), w = 150, h = 26 + items.length * 13, x = Math.round(SW / 2 - w / 2), y = Math.round(SH / 2 - h / 2);
    panel(g, x, y, w, h);
    const city = this.cityId ? cityOf(this.cityId).name : '';
    label(g, city, Math.round(SW / 2 - labelW(city, 2) / 2), y + 7, 42, 0, 2);
    this.pauseBoxes = items.map((s, i) => menuItem(g, s, SW / 2, y + 21 + i * 13, i === this.pauseSel, this.t));
  }
}
