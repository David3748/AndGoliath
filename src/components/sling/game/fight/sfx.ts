// Sling 2: the fight's sounds, synthesized on the game's Chip (its context, output and pulse waves):
// a distinct cue for each of his tells (a bronze scrape for the javelin, a rumble for the stomp, a
// grunt for the rubble), the glint's ting, his roar, the clang off bronze, the hit on the brow.
import type { Chip } from '../sfx2';

type Wave = 'p12' | 'p25' | 'p50' | 'tri' | 'saw';
export class FightSfx {
  constructor(public chip: Chip | null) {}
  private ok() { const c = this.chip; return !!(c && c.ctx && c.out && !c.muted); }
  private osc(type: Wave, f0: number, f1: number, t0: number, dur: number, vol: number) {
    const c = this.chip!, ctx = c.ctx!, o = ctx.createOscillator(), g = ctx.createGain();
    if (type === 'tri') o.type = 'triangle'; else if (type === 'saw') o.type = 'sawtooth'; else o.setPeriodicWave(c.pulse[type === 'p12' ? '0.125' : type === 'p25' ? '0.25' : '0.5']);
    o.frequency.setValueAtTime(f0, t0); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, dur * 0.2)); g.gain.setValueAtTime(vol, t0 + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.out!); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  private nz(t0: number, dur: number, vol: number, f0: number, f1: number, q = 1) {
    const c = this.chip!, ctx = c.ctx!; if (!c.noise) return;
    const s = ctx.createBufferSource(); s.buffer = c.noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(c.out!); s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.02);
  }
  play(name: string) {
    if (!this.ok()) return;
    const now = this.chip!.ctx!.currentTime;
    switch (name) {
      case 'jump': this.osc('p25', 260, 620, now, 0.12, 0.08); break;
      case 'land': this.osc('tri', 140, 60, now, 0.08, 0.12); break;
      case 'stake': this.nz(now, 0.05, 0.3, 2400, 900, 2); this.osc('p25', 300, 900, now + 0.04, 0.14, 0.08); break;
      case 'whirl': this.nz(now, 0.12, 0.1, 900, 1800, 2); break;
      case 'tick': this.nz(now, 0.07, 0.06, 1200, 2400, 3); break;
      case 'release': this.nz(now, 0.25, 0.28, 700, 3200, 0.9); this.osc('p50', 640, 200, now, 0.14, 0.07); break;
      // his tells: each its own sound, at the start of the tell
      case 'teleThrust': this.nz(now, 0.5, 0.22, 3000, 6000, 6); this.osc('saw', 180, 240, now, 0.5, 0.05); break;
      case 'teleStomp': this.osc('tri', 70, 40, now, 0.7, 0.35); this.nz(now, 0.7, 0.25, 200, 80, 1); break;
      case 'teleRubble': this.osc('saw', 110, 80, now, 0.35, 0.09); this.nz(now, 0.4, 0.18, 600, 300, 1.5); break;
      case 'thrust': this.nz(now, 0.3, 0.3, 4000, 900, 1.2); break;
      case 'jav': this.osc('tri', 220, 90, now, 0.12, 0.2); this.nz(now, 0.1, 0.25, 1800, 600, 2); break;
      case 'stomp': this.osc('tri', 90, 30, now, 0.6, 0.5); this.nz(now, 0.6, 0.5, 400, 60, 0.8); break;
      case 'break': this.nz(now, 0.4, 0.4, 1200, 200, 0.7); this.osc('p50', 160, 50, now, 0.2, 0.08); break;
      case 'rock': this.nz(now, 0.2, 0.2, 500, 900, 1); break;
      case 'rockLand': this.osc('tri', 120, 50, now, 0.2, 0.3); this.nz(now, 0.25, 0.35, 900, 200, 1); break;
      case 'splash': this.nz(now, 0.4, 0.3, 1800, 300, 0.6); break;
      case 'glint': this.osc('p12', 2600, 2600, now, 0.09, 0.05); this.osc('p12', 3500, 3500, now + 0.08, 0.14, 0.04); break;
      case 'roar': this.osc('saw', 95, 70, now, 0.55, 0.12); this.osc('saw', 98, 72, now, 0.55, 0.08); this.nz(now, 0.55, 0.3, 500, 250, 0.7); break;
      case 'clang': this.osc('p25', 1400, 1300, now, 0.25, 0.08); this.osc('tri', 2100, 1900, now, 0.35, 0.08); this.osc('p50', 700, 650, now, 0.18, 0.05); break;
      case 'brow': this.osc('p50', 520, 80, now, 0.5, 0.18); this.nz(now, 0.6, 0.5, 3000, 200, 0.6); this.osc('tri', 1800, 1700, now, 0.6, 0.1); break;
      case 'topple': this.osc('saw', 80, 35, now, 2.4, 0.14); this.nz(now + 2.0, 1.4, 0.6, 1500, 100, 0.5); this.osc('tri', 60, 25, now + 2.0, 1.2, 0.5); break;
      case 'hurt': this.osc('p50', 440, 110, now, 0.3, 0.12); this.osc('p25', 466, 117, now + 0.03, 0.28, 0.06); break;
      case 'fell': this.nz(now, 0.45, 0.4, 1800, 300, 0.6); break;
      case 'gloat': this.osc('saw', 120, 90, now, 0.25, 0.1); this.osc('saw', 120, 90, now + 0.3, 0.25, 0.1); this.osc('saw', 110, 70, now + 0.6, 0.5, 0.1); break;
      case 'enter': this.osc('tri', 50, 40, now, 1.5, 0.3); this.nz(now, 1.6, 0.25, 600, 150, 0.8); break;
    }
  }
}
