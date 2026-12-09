// Sling 2 playtest, the page side: ?render&city=<id>&bot=<mode>&seed=<n> hands the autoplay to a test bot
// (test/sim.ts) and exposes window.__sling = { game, ctl, state(), fails(), trace(), rooms(), events(),
// snapshot(), restore(s), explore(opts) } for the headless runner. ?bot=replay plays window.__slingReplay
// (a run.ts-format trace set before the page loads, e.g. with Playwright's addInitScript).
import type { Sling2Game } from '../engine';
import { RUNS } from '../engine-runs';
import { Ctl, snapshot, restore, explore, type Mode, type Trace, type RefRun } from './sim';

export function testBot(g: Sling2Game): Ctl | null {
  if (typeof window === 'undefined' || typeof location === 'undefined') return null;
  const q = new URLSearchParams(location.search);
  const mode = q.get('bot') as Mode | null;
  if (!mode) return null;
  const w = window as unknown as { __slingReplay?: Trace; __slingRef?: RefRun; __sling?: unknown };
  const run = mode === 'replay' ? w.__slingReplay || [] : RUNS[g.pack.id] || null;
  const ctl = new Ctl(g, mode, Number(q.get('seed') || 1), run, w.__slingRef || null);
  w.__sling = {
    game: g, ctl,
    state: () => ({ ...g.state(), frame: ctl.frame, done: ctl.done, goalF: ctl.goalF }),
    fails: () => ctl.fails, trace: () => ctl.trace(), rooms: () => ctl.rooms, events: () => ctl.events,
    snapshot: () => snapshot(g, ctl), restore: (s: ReturnType<typeof snapshot>) => restore(g, ctl, s),
    explore: (o: Parameters<typeof explore>[2]) => explore(g, ctl, o),
  };
  return ctl;
}
