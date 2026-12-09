// Sling 2: the autoplay for ?demo / ?render. A recorded run (a list of inputs by time, per city) when
// the city has one; otherwise a simple runner that heads right, jumps walls and gaps and whirls over the
// wide ones. Deterministic, so a filmed run is the same every time.
import { T } from './api';
import { NO_INTENT, type Intent } from './player';
import { cell, isTop, isBlock, S_WATER } from './physics2';
import type { Sling2Game } from './engine';
import { RUNS } from './engine-runs';
import { testBot } from './test/page';   // [playtest hook] ?bot=<mode>: the playtest bots drive him (test/)

export class Bot {
  t = 0;
  hold = 0;
  slingT = 0;
  stuck = 0;
  lastX = 0;
  run: [number, string][] | null;
  ri = 0;
  keys = new Set<string>();
  test: { intent(dt: number): Intent } | null;   // [playtest hook]
  constructor(public g: Sling2Game) { this.run = RUNS[g.pack.id] || null; this.test = testBot(g); }

  intent(dt: number): Intent {
    if (this.test) return this.test.intent(dt);   // [playtest hook]
    this.t += dt;
    if (this.run) return this.replay();
    const g = this.g, p = g.p, W = g.world, b = p.b;
    const I: Intent = { ...NO_INTENT, r: true };
    const ahead = (dx: number, dy: number) => cell(W, Math.floor((b.x + dx) / T), Math.floor((b.y + dy) / T));
    if (p.st === 'whirl') {
      // wind to full power, aiming up-forward (right + up held), and let go
      I.sling = p.tier() < 2 && p.whirlT < 1.6;
      I.u = true;
      return I;
    }
    if (Math.abs(b.x - this.lastX) < 0.5 && b.ground) this.stuck += dt; else this.stuck = 0;
    this.lastX = b.x;
    if (b.ground) {
      const wall = isBlock(ahead(10, -8)) || isBlock(ahead(10, -20));
      let gap = 0;
      for (let d = 8; d < 120; d += 8) { const c = ahead(d, 2); if (isTop(c) || (c >= 3 && c <= 4)) break; gap = d; }
      const water = ahead(24, 8) === S_WATER;
      if (gap > 56 || water || this.stuck > 0.4) { I.sling = true; I.r = false; }
      else if (wall || gap > 8) { I.jump = true; I.jumpP = this.hold === 0; }
    } else if (this.hold > 0 && this.hold < 0.3) I.jump = true;
    this.hold = I.jump ? this.hold + dt : 0;
    return I;
  }

  private replay(): Intent {
    const run = this.run!;
    const pressed = new Set<string>();
    while (this.ri < run.length && run[this.ri][0] <= this.t + 1e-6) {
      const [, ev] = run[this.ri++];
      for (const tok of ev.split(' ')) {
        if (!tok) continue;
        const k = tok.slice(1);
        if (tok[0] === '+') { this.keys.add(k); pressed.add(k); } else this.keys.delete(k);
      }
    }
    const k = this.keys;
    return { l: k.has('l'), r: k.has('r'), u: k.has('u'), d: k.has('d'), jump: k.has('j'), jumpP: pressed.has('j'), sling: k.has('s'), stakeP: pressed.has('k') };
  }
}
