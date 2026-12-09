// Music for the fall. Muted by default; nothing loads or plays until the visitor unmutes.
//
//  public/sounds/new-world-largo.mp3
//    Dvořák, Symphony No. 9 "From the New World", II. Largo (first 4 minutes, 112 kbps).
//    Recording: Musopen, via Wikimedia Commons, public domain (composition PD-old, recording PD-author).
//    https://commons.wikimedia.org/wiki/File:Antonin_Dvorak_-_symphony_no._9_in_e_minor_%27from_the_new_world%27,_op._95_-_ii._largo.ogg
//    Musopen asks, as a courtesy, for credit: given in the end card.
//  public/sounds/dies-irae.mp3
//    Verdi, Messa da Requiem, II. Dies irae (from its first hammer-blow chord to the end of the track, 112 kbps).
//    Recording: La voce del padrone (HMV Italy), digitised by the Istituto centrale per i beni sonori ed
//    audiovisivi (ICBSA), via Wikimedia Commons, CC BY-SA 4.0.
//    https://commons.wikimedia.org/wiki/File:ICBSA_Verdi_-_Messa_da_requiem_parte_03,_Dies_irae.ogg
//    Changes: trimmed to start on the first chord, hiss reduced, and a crash cymbal and a low drum boom
//    (synthesised for this site, no samples) mixed under the first chord. This adapted clip is shared under
//    the same licence, CC BY-SA 4.0. Credited in the end card, as the licence requires.
//
// The mix follows the scroll: the Largo thins and fades out as the ground comes up, a silent held beat
// in the slow-motion just above it, then the Dies irae's first chord (with the cymbal crash) lands on the
// impact frame. Its next hammer blows (DIES_HITS) are where Goliath bounces and the ground shakes again.
// Scrolling back up above the impact stops it and returns to the Largo; coming down again re-fires it.

export const MUTE_KEY = 'andgoliath:music';
/** Seconds after the impact at which the Dies irae's hammer blows fall (the first is the impact itself). */
export const DIES_HITS = [0, 0.765, 1.485, 2.165];
const DIES_START = 0.025; // the clip's first chord begins this far in

export interface Mix {
  largo: number;      // gain 0..1
  largoTone: number;  // 0..1, 1 = open
  landed: number;     // seconds since the impact, or -1 above it
}

export function makeMusic() {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let largo: { el: HTMLAudioElement; gain: GainNode; filter: BiquadFilterNode } | null = null;
  let dies: AudioBuffer | null = null, diesLoading = false;
  let diesGain: GainNode | null = null;
  let diesSrc: AudioBufferSourceNode | null = null;
  let landed = -1;
  let on = false;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const el = new Audio('/sounds/new-world-largo.mp3'); el.loop = true; el.preload = 'auto'; el.crossOrigin = 'anonymous';
    const node = ctx.createMediaElementSource(el);
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 18000;
    const gain = ctx.createGain(); gain.gain.value = 0;
    node.connect(filter); filter.connect(gain); gain.connect(master);
    largo = { el, gain, filter };
    diesGain = ctx.createGain(); diesGain.gain.value = 0; diesGain.connect(master);
    // decoded up front (not streamed) so its first chord starts on the exact frame of the impact
    diesLoading = true;
    fetch('/sounds/dies-irae.mp3').then((r) => r.arrayBuffer()).then((b) => new Promise<AudioBuffer>((res, rej) => ctx!.decodeAudioData(b, res, rej)))
      .then((buf) => { dies = buf; diesLoading = false; if (landed >= 0) sync(); })
      .catch(() => { diesLoading = false; });
  }

  function stopDies(fade: number) {
    if (!diesSrc || !ctx || !diesGain) return;
    const s = diesSrc; diesSrc = null;
    diesGain.gain.cancelScheduledValues(ctx.currentTime);
    diesGain.gain.setTargetAtTime(0, ctx.currentTime, fade);
    try { s.stop(ctx.currentTime + fade * 5); } catch { /* already stopped */ }
  }

  // start (or stop) the Dies irae to match where the visitor is
  function sync() {
    if (!ctx || !diesGain) return;
    if (!on || landed < 0) { stopDies(0.08); return; }
    if (diesSrc || !dies) return;
    const offset = DIES_START + landed;          // landed ~0 on the impact frame; later if unmuted after it
    if (offset > dies.duration - 0.5) return;
    const s = ctx.createBufferSource(); s.buffer = dies; s.connect(diesGain);
    diesGain.gain.cancelScheduledValues(ctx.currentTime);
    // straight in on the hit; eased in if joining it part-way through
    if (landed < 0.2) diesGain.gain.setValueAtTime(0.95, ctx.currentTime);
    else { diesGain.gain.setValueAtTime(0, ctx.currentTime); diesGain.gain.setTargetAtTime(0.95, ctx.currentTime, 0.4); }
    s.start(ctx.currentTime, offset);
    s.onended = () => { if (diesSrc === s) diesSrc = null; };
    diesSrc = s;
  }

  function setOn(v: boolean) {
    on = v;
    if (v) {
      init();
      ctx!.resume();
      largo!.el.play().catch(() => {});
      master!.gain.cancelScheduledValues(ctx!.currentTime);
      master!.gain.setTargetAtTime(0.8, ctx!.currentTime, 0.9); // fade in
      sync();
    } else if (ctx && master) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      window.setTimeout(() => { if (!on) { largo?.el.pause(); stopDies(0.02); } }, 700);
    }
  }

  function update(m: Mix) {
    const was = landed;
    landed = m.landed;
    if (!on || !ctx || !largo) return;
    const now = ctx.currentTime;
    largo.gain.gain.setTargetAtTime(m.largo, now, m.largo < 0.02 ? 0.05 : 0.12);
    largo.filter.frequency.setTargetAtTime(300 + Math.pow(m.largoTone, 2) * 17700, now, 0.15);
    if (m.largo > 0.001 && largo.el.paused) largo.el.play().catch(() => {});
    if ((was < 0) !== (landed < 0) || (landed >= 0 && !diesSrc && !diesLoading)) sync();
  }

  // ---- the stone's hit, synthesised (no samples): a stone cracking on a bronze helmet, over a low thud ----
  let sfxBus: GainNode | null = null, noiseBuf: AudioBuffer | null = null;
  function sfx() {
    if (!ctx) return null;
    if (!sfxBus) {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -12; comp.knee.value = 6; comp.ratio.value = 5; comp.attack.value = 0.001; comp.release.value = 0.25;
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9;
      sfxBus.connect(comp); comp.connect(ctx.destination);           // straight out, not under the music's fade-in
      noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.2), ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return { c: ctx, bus: sfxBus, noise: noiseBuf! };
  }
  const env = (c: AudioContext, t: number, peak: number, decay: number, attack = 0.002) => {
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    return g;
  };
  const noise = (c: AudioContext, buf: AudioBuffer, t: number, dur: number) => {
    const s = c.createBufferSource(); s.buffer = buf; s.start(t, Math.random() * 0.4, dur); return s;
  };
  /** the stone's rush through the air, for `dur` seconds before it lands */
  function whoosh(dur: number) {
    const o = sfx(); if (!o) return; const { c, bus, noise: buf } = o;
    const t = c.currentTime + 0.01;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(320, t); bp.frequency.exponentialRampToValueAtTime(2400, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + dur * 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.04);
    noise(c, buf, t, dur + 0.06).connect(bp); bp.connect(g); g.connect(bus);
  }
  /** the hit itself, now */
  function strike() {
    const o = sfx(); if (!o) return; const { c, bus, noise: buf } = o;
    const t = c.currentTime + 0.005;
    // the thud: a sine dropping from a knock to a sub-bass, driven a little for weight
    const thud = c.createOscillator(); thud.type = 'sine';
    thud.frequency.setValueAtTime(150, t); thud.frequency.exponentialRampToValueAtTime(52, t + 0.09); thud.frequency.exponentialRampToValueAtTime(36, t + 0.6);
    const drive = c.createWaveShaper(); const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; curve[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); }
    drive.curve = curve;
    thud.connect(drive); drive.connect(env(c, t, 0.95, 0.62, 0.003)).connect(bus);
    thud.start(t); thud.stop(t + 0.75);
    // the crack: a bright, very short noise burst where stone meets metal
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1400;
    const pk = c.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 3200; pk.gain.value = 8; pk.Q.value = 1;
    noise(c, buf, t, 0.12).connect(hp); hp.connect(pk); pk.connect(env(c, t, 0.75, 0.055, 0.001)).connect(bus);
    // the stone's grit: a duller burst that rings on a moment longer
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 1.1;
    noise(c, buf, t, 0.35).connect(bp); bp.connect(env(c, t, 0.7, 0.2, 0.002)).connect(bus);
    // the helmet: a few inharmonic partials of a thick bronze shell, damped fast (a clank, not a bell)
    ([[392, 0.16, 0.32], [941, 0.11, 0.22], [1523, 0.07, 0.15], [2288, 0.05, 0.1], [3307, 0.03, 0.07]] as const).forEach(([f, a, d]) => {
      const p = c.createOscillator(); p.type = 'sine'; p.frequency.setValueAtTime(f * 1.012, t); p.frequency.exponentialRampToValueAtTime(f, t + 0.05);
      p.connect(env(c, t, a, d, 0.001)).connect(bus); p.start(t); p.stop(t + d + 0.05);
    });
  }

  function dispose() { largo?.el.pause(); if (largo) largo.el.src = ''; stopDies(0.01); ctx?.close(); }
  return { setOn, update, dispose, whoosh, strike, get on() { return on; }, get diesReady() { return !!dies || !diesLoading; } };   // (a failed load counts as ready: nothing to wait for)
}
