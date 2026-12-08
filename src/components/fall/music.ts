// Music for the fall. Muted by default; nothing loads or plays until the visitor unmutes.
//
//  public/sounds/new-world-largo.mp3
//    Dvořák, Symphony No. 9 "From the New World", II. Largo (first 4 minutes, 112 kbps).
//    Recording: Musopen, via Wikimedia Commons, public domain (composition PD-old, recording PD-author).
//    https://commons.wikimedia.org/wiki/File:Antonin_Dvorak_-_symphony_no._9_in_e_minor_%27from_the_new_world%27,_op._95_-_ii._largo.ogg
//    Musopen asks, as a courtesy, for credit: given in the end card.
//  public/sounds/lacrimosa.mp3
//    Mozart, Requiem K. 626, Lacrimosa (112 kbps). Recording: IMSLP, via Wikimedia Commons, CC BY-SA 3.0.
//    https://commons.wikimedia.org/wiki/File:PMLP02751-S002-07-Mozart_Requiem_Mass.ogg
//    Credited in the end card, as the licence requires.
//
// The mix follows the scroll: the Largo thins and fades as the ground comes up, everything goes silent
// for a held beat at the impact, then the Lacrimosa comes in under the landing. Scrolling back up
// returns to the Largo.

export const MUTE_KEY = 'andgoliath:music';

export interface Mix { largo: number; lacrimosa: number; largoTone: number } // gains 0..1, tone 0..1 (1 = open)

export function makeMusic() {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  const tracks: { el: HTMLAudioElement; gain: GainNode; filter?: BiquadFilterNode }[] = [];
  let on = false;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const add = (src: string, loop: boolean, withFilter: boolean) => {
      const el = new Audio(src); el.loop = loop; el.preload = 'auto'; el.crossOrigin = 'anonymous';
      const node = ctx!.createMediaElementSource(el);
      const gain = ctx!.createGain(); gain.gain.value = 0;
      let filter: BiquadFilterNode | undefined;
      if (withFilter) { filter = ctx!.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 18000; node.connect(filter); filter.connect(gain); }
      else node.connect(gain);
      gain.connect(master!);
      tracks.push({ el, gain, filter });
    };
    add('/sounds/new-world-largo.mp3', true, true);
    add('/sounds/lacrimosa.mp3', false, false);
  }

  function setOn(v: boolean) {
    on = v;
    if (v) {
      init();
      ctx!.resume();
      tracks[0].el.play().catch(() => {});
      master!.gain.cancelScheduledValues(ctx!.currentTime);
      master!.gain.setTargetAtTime(0.8, ctx!.currentTime, 0.9); // fade in
    } else if (ctx && master) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      window.setTimeout(() => { if (!on) tracks.forEach((t) => t.el.pause()); }, 700);
    }
  }

  let lacriArmed = true;
  function update(m: Mix) {
    if (!on || !ctx) return;
    const now = ctx.currentTime;
    const [largo, lacri] = tracks;
    largo.gain.gain.setTargetAtTime(m.largo, now, 0.12);
    if (largo.filter) largo.filter.frequency.setTargetAtTime(300 + Math.pow(m.largoTone, 2) * 17700, now, 0.15);
    if (m.largo > 0.001 && largo.el.paused) largo.el.play().catch(() => {});
    lacri.gain.gain.setTargetAtTime(m.lacrimosa, now, m.lacrimosa > lacri.gain.gain.value ? 0.9 : 0.2);
    if (m.lacrimosa > 0.001) {
      if (lacriArmed) { lacriArmed = false; lacri.el.currentTime = 0; }
      if (lacri.el.paused) lacri.el.play().catch(() => {});
    } else if (m.lacrimosa <= 0 && !lacriArmed && lacri.gain.gain.value < 0.01) {
      lacri.el.pause(); lacriArmed = true;           // next landing starts it from the top
    }
  }

  function dispose() { tracks.forEach((t) => { t.el.pause(); t.el.src = ''; }); ctx?.close(); }
  return { setOn, update, dispose, get on() { return on; } };
}
