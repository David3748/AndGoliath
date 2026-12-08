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

  function dispose() { largo?.el.pause(); if (largo) largo.el.src = ''; stopDies(0.01); ctx?.close(); }
  return { setOn, update, dispose, get on() { return on; } };
}
