// Sling 2: the soundtrack (22 chiptune tracks: one per city plus title and Goliath, in public/sling/music, streamed with HTMLAudioElement,
// looped, crossfaded between scenes) and the shell's few UI sounds (the title card's chime, menu ticks),
// synthesized. Nothing plays before the first key or tap (browsers forbid it); M mutes everything.
export const TRACKS = {
  title: '00-title-largo',
  ellicott: '01-ellicott-city-simple-gifts',
  baltimore: '02-baltimore-star-spangled-banner',
  collegePark: '03-college-park-gaudeamus',
  washington: '04-washington-dc-washington-post',
  nyc: '05-nyc-new-world',
  goliath: '06-goliath-mountain-king',
  goliathWins: '07-goliath-wins-lacrimosa',
  chicago: '08-chicago-streets-of-cairo',
  sf: '09-sf-oh-susanna',
  boston: '10-boston-yankee-doodle',
  london: '11-london-land-of-hope-and-glory',
  bergen: '12-bergen-morning-mood',
  copenhagen: '13-copenhagen-der-er-et-yndigt-land',
  prague: '14-prague-vltava',
  vienna: '15-vienna-blue-danube',
  budapest: '16-budapest-hungarian-dance-5',
  madrid: '17-madrid-passa-calle',
  milan: '18-milan-va-pensiero',
  orvieto: '19-orvieto-funiculi-funicula',
  rome: '20-rome-e-lucevan-le-stelle',
  florence: '21-florence-o-mio-babbino-caro',
} as const;
export type Track = (typeof TRACKS)[keyof typeof TRACKS];

/** Each city's own track: a public-domain melody tied to the place, soft triangle lead over a held bass. */
export const CITY_TRACK: Record<string, Track> = {
  'ellicott-city': TRACKS.ellicott,
  baltimore: TRACKS.baltimore,
  'college-park': TRACKS.collegePark,
  'washington-dc': TRACKS.washington,
  chicago: TRACKS.chicago,         // The Streets of Cairo: the hit of the 1893 World's Fair midway
  sf: TRACKS.sf,                   // Oh! Susanna: what the forty-niners sang on the way to the Gold Rush
  boston: TRACKS.boston,           // Yankee Doodle: the redcoats' taunt in occupied Boston, taken back after Lexington and Concord
  london: TRACKS.london,           // Land of Hope and Glory (Elgar), sung every Last Night of the Proms
  bergen: TRACKS.bergen,           // Morning Mood: Grieg, Bergen's own composer
  copenhagen: TRACKS.copenhagen,   // Der er et yndigt land, Denmark's anthem
  prague: TRACKS.prague,           // Vltava (Smetana): the river through Prague
  vienna: TRACKS.vienna,           // The Blue Danube (Strauss II)
  budapest: TRACKS.budapest,       // Brahms, Hungarian Dance No. 5
  madrid: TRACKS.madrid,           // Boccherini, Night Music of the Streets of Madrid: Passa calle
  milan: TRACKS.milan,             // Va, pensiero: Nabucco, La Scala 1842
  orvieto: TRACKS.orvieto,         // Funiculi, Funicula: for Orvieto's funicular up the cliff
  rome: TRACKS.rome,               // E lucevan le stelle: Tosca, set in Rome, ends at Castel Sant'Angelo
  florence: TRACKS.florence,       // O mio babbino caro: Lauretta's Florence, the Ponte Vecchio
  nyc: TRACKS.nyc,
};
export const trackFor = (id: string): Track => CITY_TRACK[id] ?? TRACKS.title;

const BASE = '/sling/music/';
const FADE = 1.4;   // seconds

interface Deck { el: HTMLAudioElement; track: Track; vol: number; target: number }

export class Music {
  private decks: Deck[] = [];
  private want: Track | null = null;
  private unlocked = false;
  volume = 0.7;
  muted = false;
  ctx: AudioContext | null = null;
  private ui: GainNode | null = null;
  sfxVolume = 0.8;
  readonly enabled: boolean;

  constructor(enabled = true) { this.enabled = enabled && typeof window !== 'undefined' && typeof Audio !== 'undefined'; }

  /** Call on every key/tap: the first one unlocks audio. */
  gesture() {
    if (!this.enabled) return;
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AC(); this.ui = this.ctx.createGain(); this.ui.gain.value = 1; this.ui.connect(this.ctx.destination);
      } catch { /* */ }
    } else if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => null);
    if (this.unlocked) return;
    this.unlocked = true;
    if (this.want) { const w = this.want; this.want = null; this.play(w); }
  }

  /** Crossfade to a track (a no-op if it's already the one playing). */
  play(track: Track | null) {
    if (!this.enabled) return;
    if (!this.unlocked) { this.want = track; return; }
    const cur = this.decks.find((d) => d.target > 0);
    if (cur && cur.track === track) return;
    for (const d of this.decks) d.target = 0;
    if (!track) return;
    let d = this.decks.find((x) => x.track === track);
    if (!d) {
      const el = new Audio(BASE + track + '.mp3');
      el.loop = true; el.preload = 'auto'; el.volume = 0;
      d = { el, track, vol: 0, target: 1 };
      this.decks.push(d);
    }
    d.target = 1;
    if (d.vol <= 0.001) { try { d.el.currentTime = 0; } catch { /* */ } }
    d.el.play().catch(() => null);
  }
  current(): Track | null { return this.decks.find((d) => d.target > 0)?.track ?? this.want; }

  /** Each frame: ease the decks' volumes, drop silent ones. */
  tick(dt: number) {
    if (!this.enabled) return;
    const master = this.muted ? 0 : this.volume;
    for (const d of this.decks) {
      const step = dt / FADE;
      d.vol = d.target > d.vol ? Math.min(d.target, d.vol + step) : Math.max(d.target, d.vol - step);
      const v = Math.max(0, Math.min(1, d.vol * d.vol * master));   // eased
      if (Math.abs(d.el.volume - v) > 0.002) d.el.volume = v;
    }
    for (const d of this.decks.slice()) if (d.target === 0 && d.vol <= 0) { d.el.pause(); this.decks.splice(this.decks.indexOf(d), 1); d.el.removeAttribute('src'); d.el.load(); }
  }
  stopAll() { for (const d of this.decks) { d.el.pause(); } this.decks = []; }

  // ── UI sounds ──
  private tone(freq: number, t0: number, dur: number, vol: number, type: OscillatorType = 'sine') {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.ui!); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  sound(name: 'chime' | 'move' | 'select' | 'back' | 'locked' | 'wipe' | 'unlock') {
    if (!this.ctx || !this.ui || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + 0.01, v = 0.12 * this.sfxVolume;
    switch (name) {
      case 'chime': {   // a soft bell: E6 and B6 over a low fifth, the partials of a struck glass
        [[1318.5, 1.6, 1], [1975.5, 1.2, 0.5], [2637, 0.7, 0.25], [659.3, 1.8, 0.35]].forEach(([f, d, a], i) => this.tone(f, t + i * 0.012, d, v * a));
        [[987.8, 1.3, 0.6], [1479.98, 1.0, 0.3]].forEach(([f, d, a]) => this.tone(f, t + 0.16, d, v * a));
        break;
      }
      case 'unlock': [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, t + i * 0.07, 0.5, v * 0.7, 'triangle')); break;
      case 'move': this.tone(880, t, 0.07, v * 0.45, 'triangle'); break;
      case 'select': this.tone(1046.5, t, 0.12, v * 0.6, 'triangle'); this.tone(1568, t + 0.05, 0.2, v * 0.5, 'triangle'); break;
      case 'back': this.tone(660, t, 0.1, v * 0.5, 'triangle'); this.tone(440, t + 0.05, 0.14, v * 0.4, 'triangle'); break;
      case 'locked': this.tone(196, t, 0.16, v * 0.6, 'square'); break;
      case 'wipe': {
        const c = this.ctx, n = c.sampleRate * 0.5, b = c.createBuffer(1, n, c.sampleRate), dd = b.getChannelData(0);
        for (let i = 0; i < n; i++) dd[i] = (Math.random() * 2 - 1) * Math.sin((i / n) * Math.PI);
        const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
        s.buffer = b; f.type = 'bandpass'; f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(3200, t + 0.45); f.Q.value = 0.8;
        g.gain.value = v * 0.5; s.connect(f); f.connect(g); g.connect(this.ui); s.start(t);
        break;
      }
    }
  }
}
