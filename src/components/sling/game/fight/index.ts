// Sling 2: the Goliath fight as one self-contained piece the game drops in after NYC.
//
//   const fight = new GoliathFight({ stones, chip, demo, seed });
//   each step:  const nav = fight.step(dt, intent, inp);    // intent: Sling 2's Intent (l r jump jumpP sling stakeP)
//               if (nav) game.nav = nav;                    // the end card's links (/projects, /writing, /books)
//   draw:       fight.draw(g);                              // the whole 320x180 low-res screen
//               fight.drawCard(c);                          // after the low-res is scaled up: the end card on 1280x720
//   fight.result: 'win' | 'lose' | null; Try again resets it in place.
//
// It owns David here too (Sling 2's run and jump on the pier), the sling, the camera shake, the
// hitstop and flash, its own sounds (on the game's Chip) and the end cards.
import type { C, InputState } from '../../core';
import { SERIF, SANS, rgba, easeOut, clamp as clamp01 } from '../../core';
import type { Ctx } from '../api';
import type { Chip } from '../sfx2';
import { Juice } from '../juice';
import { Fight, Mover, Bot, NO_INPUT, GX, WATER, type FightInput, type Beat } from './logic';
import { drawArena } from './art';
import { FightSfx } from './sfx';

export interface FightOpts { stones: number; seed?: number; chip?: Chip | null; demo?: false | 'perfect' | 'human' | 'careless' }
interface Item { label: string; to: string }

export class GoliathFight {
  f!: Fight; m!: Mover; bot: Bot | null = null;
  juice = new Juice();
  sfx: FightSfx;
  t = 0; hitstop = 0; flash = 0; cardT = -1; sel = 0; hover = -1; seed: number;
  boxes: [number, number, number, number][] = [];
  constructor(public o: FightOpts) { this.seed = o.seed ?? 1; this.sfx = new FightSfx(o.chip ?? null); this.reset(); }
  get result() { return this.f.result; }
  reset() {
    this.f = new Fight(this.o.stones, this.seed); this.m = new Mover(this.f.floors);
    this.bot = this.o.demo ? new Bot(this.o.demo, this.seed) : null;
    this.cardT = -1; this.sel = 0; this.hitstop = 0; this.flash = 0;
  }
  items(): Item[] {
    return [{ label: this.f.result === 'win' ? 'Play again' : 'Try again', to: 'retry' }, { label: 'Home', to: '/' }, { label: 'Writing', to: '/writing' }, { label: 'Books', to: '/writing/Books2026' }];
  }

  /** One step. Returns a link to open when the player picks one on the end card. */
  step(dt: number, I: Partial<FightInput>, inp?: InputState): string | null {
    this.t += dt; this.juice.step(dt);
    if (this.flash > 0) this.flash -= dt * 2.5;
    if (this.splashAt > 0 && this.t >= this.splashAt) {
      // he hits the river: a wall of water, the whole screen shakes
      this.splashAt = -1; this.juice.shake(5, 0.8);
      for (let k = -40; k <= 40; k += 8) this.juice.splash(GX + 40 + k, WATER);
      this.juice.burst(GX + 40, WATER, 40, 220, [41, 18, 17, 15], { dir: -Math.PI / 2, spread: 1.2, g: 500, life: 1.4, up: 120, size: 2, drag: 0.4 });
    }
    if (this.cardT >= 0) { this.f.step(dt, NO_INPUT, this.m.state()); this.f.beats.length = 0; return this.stepCard(dt, I, inp); }
    if (this.hitstop > 0) { this.hitstop -= dt; return null; }
    const f = this.f, m = this.m;
    const In: FightInput = this.bot ? this.bot.act(f, m.state()) : { ...NO_INPUT, ...I };
    const mv = m.step(dt, f.result ? NO_INPUT : In, f.whirling);
    if (mv === 'fell') { f.fell(); this.juice.splash(m.x, WATER); }
    if (mv === 'jump') this.sfx.play('jump');
    if (mv === 'land') { this.sfx.play('land'); this.juice.dust(m.x, m.y, 4); }
    if (mv === 'stake') { this.sfx.play('stake'); this.juice.dust(m.x, m.y, 8); }
    const o = f.step(dt, In, m.state());
    if (o.knock) m.knock(o.knock);
    for (const b of f.beats) this.beat(b);
    f.beats.length = 0;
    if (f.result && this.cardT < 0 && f.resultT > (f.result === 'win' ? 5.2 : 1.8)) this.cardT = 0;
    return null;
  }
  private beat(b: Beat) {
    const f = this.f, J = this.juice;
    this.sfx.play(b);
    switch (b) {
      case 'stomp': J.shake(3, 0.35); J.splash(GX - 6, WATER); break;
      case 'break': { const pr = f.floors[0]; J.debris(pr.x1 + 4, pr.y, [31, 30, 1]); J.shake(2, 0.2); break; }
      case 'clang': if (f.clangAt) J.sparkle(f.clangAt.x, f.clangAt.y, 6, [41, 11, 16]); this.hitstop = Math.max(this.hitstop, 0.05); break;
      case 'brow': if (f.hitAt) { J.sparkle(f.hitAt[0], f.hitAt[1], 24, [41, 40, 11, 39]); J.ring(f.hitAt[0], f.hitAt[1], 2, 26, 41, 0.5); } this.hitstop = 0.4; this.flash = 1; J.shake(4, 0.5); break;
      case 'hurt': J.burst(this.m.x, this.m.y - 9, 10, 90, [39, 40, 41], { g: 200, life: 0.5 }); J.shake(3, 0.25); this.hitstop = 0.08; break;
      case 'rockLand': J.debris(f.rock.x, f.rock.y, [16, 15, 1]); J.shake(1, 0.15); break;
      case 'splash': J.splash(f.stone.on ? f.stone.x : f.rock.x, WATER); break;
      case 'jav': J.debris(f.jav.x, f.jav.y, [31, 30]); break;
      case 'roar': J.shake(1, 0.3); break;
      case 'topple': J.shake(2, 2.6); break;
      case 'release': { const [px, py] = f.pouch(this.m); J.sparkle(px, py, 4, [41, 11]); break; }
    }
    // the topple's splash: when he hits the water
    if (b === 'topple') this.splashAt = this.t + 2.1;
  }
  splashAt = -1;

  private stepCard(dt: number, I: Partial<FightInput>, inp?: InputState): string | null {
    this.cardT += dt;
    const items = this.items();
    if (this.bot || this.cardT < 0.8) return null;
    if (inp) {
      const pr = (...k: string[]) => k.some((x) => inp.pressed.has(x));
      if (pr('ArrowRight', 'KeyD', 'ArrowDown', 'KeyS', 'Tab')) { this.sel = (this.sel + 1) % items.length; this.sfx.play('tick'); }
      if (pr('ArrowLeft', 'KeyA', 'ArrowUp', 'KeyW')) { this.sel = (this.sel + items.length - 1) % items.length; this.sfx.play('tick'); }
      this.hover = -1;
      const at = (x: number, y: number) => this.boxes.findIndex(([bx, by, bw, bh]) => x >= bx - 8 && x <= bx + bw + 8 && y >= by - 10 && y <= by + bh + 10);
      if (inp.hover) { const k = at(inp.hover[0], inp.hover[1]); if (k >= 0) { this.hover = k; this.sel = k; } }
      for (const p of inp.released) { const k = at(p.x, p.y); if (k >= 0) return this.pick(items[k]); }
      if (pr('Enter', 'Space', 'KeyX', 'KeyZ', 'KeyJ')) return this.pick(items[this.sel]);
    } else if (I.jumpP || I.stakeP) return this.pick(items[this.sel]);
    return null;
  }
  private pick(it: Item): string | null { if (it.to === 'retry') { this.reset(); this.sfx.play('enter'); return null; } return it.to; }

  /** The whole low-res screen. */
  draw(g: Ctx) {
    const [sx, sy] = this.juice.offset();
    drawArena(g, this.f, this.m, { t: this.t, flash: this.flash }, sx, sy);
    g.translate(-sx, -sy); this.juice.draw(g, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
    // the slow dark of the end
    if (this.f.result) { const a = clamp01((this.f.resultT - (this.f.result === 'win' ? 4.2 : 1.0)) / 1.2) * 0.55; if (a > 0) { g.globalAlpha = a; g.fillStyle = '#101322'; g.fillRect(0, 0, 320, 180); g.globalAlpha = 1; } }
  }

  /** The end card, on the full-size canvas (1280x720), once the fight is over. */
  drawCard(c: C) {
    if (this.cardT < 0) return;
    const u = easeOut(clamp01(this.cardT / 0.9)), win = this.f.result === 'win';
    const ph = (k: number) => easeOut(clamp01(this.cardT * 1.6 - k * 0.25));
    c.save();
    c.fillStyle = rgba('#0F111D', 0.78 * u); c.fillRect(0, 0, 1280, 720);
    const x = 360, col = 560;
    c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    c.font = `500 11px ${SANS}`; c.fillStyle = rgba('#6272A4', ph(0));
    c.fillText(win ? 'THE HUDSON, NEW YORK' : 'PIER 26, NEW YORK', x, 250);
    c.font = `600 52px ${SERIF}`; c.fillStyle = rgba('#F8F8F2', ph(1));
    const lines = win ? ['He fell.'] : ['Goliath wins, what did you', 'think would happen?'];
    lines.forEach((l, i) => c.fillText(l, x - 2, 312 + i * 58));
    let y = 312 + lines.length * 58;
    c.font = `400 23px ${SERIF}`; c.fillStyle = rgba('#c9c6d6', ph(2));
    const sub = win
      ? ['One smooth stone, the one bare inch of him, and the giant went', 'down into the river. Thank you for coming all this way with me.']
      : [this.f.hurtBy.length && this.f.hearts <= 0 ? 'He usually does.' : 'Every stone, and the giant still standing.'];
    sub.forEach((l, i) => c.fillText(l, x, y + i * 32)); y += sub.length * 32 + 44;
    // the choices
    const items = this.items(); this.boxes = [];
    let ix = x;
    items.forEach((it, i) => {
      const first = i === 0, on = i === this.sel && this.cardT > 0.8;
      c.font = first ? `500 15px ${SANS}` : `400 21px ${SERIF}`;
      const w = c.measureText(it.label).width;
      c.fillStyle = rgba(first ? '#FF79C6' : '#F8F8F2', ph(3) * (on ? 1 : 0.72));
      c.fillText(it.label, ix, y);
      if (on) { c.fillStyle = rgba(first ? '#FF79C6' : '#B39DFF', ph(3)); c.fillRect(ix, y + 7, w, 1.5); }
      this.boxes.push([ix, y - 18, w, 24]);
      ix += w + (first ? 48 : 30);
    });
    c.restore();
  }

  state() { const f = this.f; return { phase: 'fight', gs: f.gs, cycle: f.cycle, hearts: f.hearts, stones: f.stones, result: f.result, t: +f.t.toFixed(2), x: Math.round(this.m.x), card: this.cardT >= 0 }; }
}
export { Fight, Mover, Bot } from './logic';
