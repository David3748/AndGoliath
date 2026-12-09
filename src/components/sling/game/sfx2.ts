// Sling 2: chiptune-style sounds, synthesized (pulse, triangle and noise voices under short envelopes),
// and a small looping player for a city's CityPack.music. Starts on the first key or touch; follows the
// page's mute (M or the speaker button, stored as 'proto-mute').

const NOTE: Record<string, number> = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
export function noteHz(n: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(n.trim());
  if (!m) return 0;
  const s = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12;
  return 440 * Math.pow(2, s / 12);
}

export class Chip {
  ctx: AudioContext | null = null;
  out: GainNode | null = null;
  mus: GainNode | null = null;
  noise: AudioBuffer | null = null;
  pulse: Record<string, PeriodicWave> = {};
  muted = false;
  musicOn = true;
  private song: { bpm: number; voices: string[][] } | null = null;
  private songStep = 0;
  private nextT = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastCheck = 0;

  attach() {
    if (typeof window === 'undefined') return () => {};
    const go = () => this.start();
    const key = (e: KeyboardEvent) => { if (e.code === 'KeyM') setTimeout(() => this.readMute(), 30); go(); };
    window.addEventListener('keydown', key); window.addEventListener('pointerdown', go);
    this.readMute();
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', go); this.stopMusic(); };
  }
  readMute() {
    try { this.muted = localStorage.getItem('proto-mute') === '1'; } catch { /* */ }
    if (this.out && this.ctx) this.out.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
  }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC(); this.ctx = ctx;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.connect(ctx.destination);
      this.out = ctx.createGain(); this.out.gain.value = this.muted ? 0 : 0.42; this.out.connect(comp);
      this.mus = ctx.createGain(); this.mus.gain.value = 0.32; this.mus.connect(this.out);
      const n = ctx.sampleRate; const b = ctx.createBuffer(1, n, n); const d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.noise = b;
      for (const duty of [0.125, 0.25, 0.5]) {
        const N = 32, re = new Float32Array(N), im = new Float32Array(N);
        for (let k = 1; k < N; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
        this.pulse[String(duty)] = ctx.createPeriodicWave(re, im);
      }
      if (this.song) this.kick();
    } catch { this.ctx = null; }
  }

  private osc(type: 'p12' | 'p25' | 'p50' | 'tri', f0: number, f1: number, t0: number, dur: number, vol: number, dest?: AudioNode, slide = 'exp') {
    const ctx = this.ctx!, o = ctx.createOscillator(), g = ctx.createGain();
    if (type === 'tri') o.type = 'triangle'; else o.setPeriodicWave(this.pulse[type === 'p12' ? '0.125' : type === 'p25' ? '0.25' : '0.5']);
    o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) { if (slide === 'exp') o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur); else o.frequency.linearRampToValueAtTime(f1, t0 + dur); }
    g.gain.setValueAtTime(vol, t0); g.gain.setValueAtTime(vol, t0 + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || this.out!); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  private nz(t0: number, dur: number, vol: number, f0: number, f1: number, q = 1, dest?: AudioNode) {
    const ctx = this.ctx!, s = ctx.createBufferSource(); s.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.out!); s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.02);
  }
  private arp(notes: string[], step: number, dur: number, vol: number, type: 'p12' | 'p25' | 'p50' | 'tri' = 'p25', delay = 0) {
    const t = this.ctx!.currentTime + delay;
    notes.forEach((n, i) => { const f = noteHz(n); if (f) this.osc(type, f, f, t + i * step, dur, vol); });
  }

  play(name: string, k = 0) {
    if (!this.ctx || !this.out || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastCheck > 1) { this.lastCheck = now; this.readMute(); }
    switch (name) {
      case 'jump': this.osc('p25', 260, 620, now, 0.13, 0.09, undefined, 'lin'); break;
      case 'land': this.nz(now, 0.08, 0.25 * (0.4 + k), 500, 160, 1.2); this.osc('tri', 140, 60, now, 0.08, 0.18 * (0.4 + k)); break;
      case 'whirlStart': this.nz(now, 0.12, 0.1, 900, 1800, 2); break;
      case 'whirlTick': this.nz(now, 0.09, 0.07 + 0.05 * k, 700 + 900 * k, 1600 + 1600 * k, 3); this.osc('p12', 200 + 260 * k, 240 + 300 * k, now, 0.05, 0.02); break;
      case 'tier': this.arp(k >= 2 ? ['E5', 'B5'] : ['C5', 'G5'], 0.05, 0.08, 0.07, 'p12'); break;
      case 'fling': this.nz(now, 0.3, 0.3, 700, 3200, 0.9); this.osc('p50', 520 + 120 * k, 180, now, 0.16, 0.08); break;
      case 'hammer': this.nz(now, 0.05, 0.3, 2400, 900, 2); this.osc('tri', 220 - 30 * k, 90, now, 0.07, 0.2); break;
      case 'grab': this.osc('tri', 330, 440, now, 0.06, 0.08); break;
      case 'stretch': this.osc('p12', 160 + 260 * k, 200 + 280 * k, now, 0.07, 0.05); break;
      case 'launch': this.osc('p25', 880, 140, now, 0.22, 0.1); this.nz(now, 0.35, 0.32, 800, 3600, 0.8); this.osc('tri', 110, 55, now, 0.2, 0.25); break;
      case 'stomp': this.osc('p50', 560, 140, now, 0.1, 0.12); this.nz(now, 0.06, 0.2, 1500, 400); break;
      case 'kick': this.osc('p25', 300, 900, now, 0.12, 0.1); this.nz(now, 0.1, 0.2, 2000, 600); break;
      case 'hurt': this.osc('p50', 440, 110, now, 0.3, 0.12); this.osc('p25', 466, 117, now + 0.03, 0.28, 0.06); break;
      case 'spark': this.arp(['B5', 'E6'], 0.055, 0.16, 0.06, 'p25'); break;
      case 'stone': this.arp(['C5', 'E5', 'G5', 'C6', 'E6'], 0.06, 0.22, 0.08, 'p25'); this.arp(['G6'], 0, 0.5, 0.03, 'p12', 0.3); break;
      case 'ypick': this.arp(['G4', 'D5', 'G5'], 0.07, 0.18, 0.08, 'p50'); break;
      case 'heart': this.arp(['E5', 'G5', 'E6', 'C6', 'D6', 'G6'], 0.08, 0.14, 0.07, 'p25'); break;
      case 'bump': this.osc('tri', 180, 90, now, 0.1, 0.22); this.osc('p50', 120, 80, now, 0.06, 0.05); break;
      case 'bonk': this.osc('tri', 150, 80, now, 0.07, 0.15); break;
      case 'break': this.nz(now, 0.3, 0.4, 1200, 200, 0.7); this.osc('p50', 200, 60, now, 0.15, 0.08); break;
      case 'bounce': this.osc('tri', 180, 520, now, 0.16, 0.2, undefined, 'lin'); this.osc('p12', 300, 700, now, 0.14, 0.04); break;
      case 'checkpoint': this.arp(['G4', 'C5', 'E5', 'G5', 'C6'], 0.06, 0.3, 0.07, 'p25'); break;
      case 'goal': this.arp(['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6', 'G6'], 0.09, 0.3, 0.08, 'p50'); this.arp(['C3', 'G3', 'C4', 'C3'], 0.18, 0.35, 0.18, 'tri'); break;
      case 'tally': this.osc('p12', 1200, 1200, now, 0.03, 0.04); break;
      case 'splash': this.nz(now, 0.45, 0.4, 1800, 300, 0.6); this.osc('tri', 300, 80, now, 0.2, 0.12); break;
      case 'pit': this.osc('p25', 700, 120, now, 0.6, 0.08, undefined, 'lin'); break;
      case 'door': this.arp(['C4', 'G4', 'C5'], 0.06, 0.12, 0.06, 'tri'); break;
      case 'noStake': this.osc('p12', 140, 110, now, 0.08, 0.05); break;
      case 'unstake': this.nz(now, 0.08, 0.15, 1000, 600); break;
      case 'card': this.arp(['C4', 'E4', 'G4', 'C5'], 0.11, 0.5, 0.05, 'tri'); break;
      case 'hum': this.osc('tri', 523, 523, now, 0.5, 0.025); this.osc('tri', 784, 784, now + 0.05, 0.45, 0.015); break;
      case 'die': this.nz(now, 0.25, 0.3, 2400, 400, 0.8); this.osc('p25', 660, 90, now, 0.25, 0.08); break;
      case 'recharge': this.arp(['A5', 'E6'], 0.04, 0.08, 0.05, 'p12'); break;
      case 'respawn': this.arp(['C5', 'G4', 'C5'], 0.07, 0.12, 0.05, 'p25'); break;
    }
  }

  // ── music ──
  playSong(m: { bpm: number; voices: string[] } | undefined) {
    this.stopMusic();
    if (!m || !m.voices.length) return;
    this.song = { bpm: m.bpm, voices: m.voices.map((v) => v.trim().split(/\s+/)) };
    this.songStep = 0;
    if (this.ctx) this.kick();
  }
  private kick() {
    if (!this.ctx || !this.song) return;
    this.nextT = this.ctx.currentTime + 0.1;
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => this.sched(), 40);
  }
  private sched() {
    const ctx = this.ctx, s = this.song;
    if (!ctx || !s || !this.mus) return;
    const dt = 60 / s.bpm / 2;   // eighth notes
    const len = Math.max(...s.voices.map((v) => v.length));
    while (this.nextT < ctx.currentTime + 0.25) {
      if (!this.muted && this.musicOn) s.voices.forEach((v, vi) => {
        const n = v[this.songStep % v.length];
        if (!n || n === '-' || n === '.' || n === '=') return;
        let hold = 1; for (let j = 1; j < 8 && v[(this.songStep + j) % v.length] === '='; j++) hold++;
        const f = noteHz(n); if (!f) return;
        const type = vi === 0 ? 'p25' : vi === 1 ? 'tri' : 'p12';
        this.osc(type, f, f, this.nextT, dt * hold * 0.92, vi === 1 ? 0.22 : vi === 0 ? 0.07 : 0.05, this.mus!);
      });
      this.songStep = (this.songStep + 1) % len;
      this.nextT += dt;
    }
  }
  stopMusic() { if (this.timer) clearInterval(this.timer); this.timer = null; this.song = null; }
}
