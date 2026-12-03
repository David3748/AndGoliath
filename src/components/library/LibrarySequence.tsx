import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { createG, resize, step, RunState } from './engine';
import { Painter } from './gl';
import { paintFrame, setCalm } from './paintSpec';
import { SHADERS } from './shaders';
import { SCENES, STARTS, TOTAL, sceneAt } from './scenes';

// Dvořák, Symphony No. 9, II. Largo — public-domain recording, streamed from Wikimedia Commons.
const LARGO = 'https://upload.wikimedia.org/wikipedia/commons/c/c3/Antonin_Dvorak_-_symphony_no._9_in_e_minor_%27from_the_new_world%27%2C_op._95_-_ii._largo.ogg';
const LARGO_MP3 = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c3/Antonin_Dvorak_-_symphony_no._9_in_e_minor_%27from_the_new_world%27%2C_op._95_-_ii._largo.ogg/Antonin_Dvorak_-_symphony_no._9_in_e_minor_%27from_the_new_world%27%2C_op._95_-_ii._largo.ogg.mp3';
const VOLUME = 0.8;

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', ''];

// Title cards set every letter on its own: words stay whole, letters carry their index.
function splitTitle(title: string) {
  let i = 0;
  return title.split(' ').map((w) => Array.from(w).map((c) => ({ c, i: i++ })));
}

// Must be called inside a click handler so the browser lets the music play.
export function startLargo(): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  const audio = new Audio();
  const probe = audio.canPlayType('audio/mpeg');
  audio.src = probe ? LARGO_MP3 : LARGO;
  audio.preload = 'auto';
  audio.volume = 0;
  audio.play().catch(() => { /* blocked or offline: the sequence still runs silently */ });
  return audio;
}

function fadeVolume(audio: HTMLAudioElement, to: number, ms: number, done?: () => void) {
  const from = audio.volume, t0 = performance.now();
  const tick = () => {
    const u = Math.min(1, (performance.now() - t0) / ms);
    audio.volume = Math.max(0, Math.min(1, from + (to - from) * u));
    if (u < 1) requestAnimationFrame(tick); else done?.();
  };
  requestAnimationFrame(tick);
}

export interface LibraryDebug { t: number; freeze: boolean; render?: boolean; scale?: number }

export default function LibrarySequence({ audio, onClose, debug }: { audio: HTMLAudioElement | null; onClose: () => void; debug?: LibraryDebug }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paintRef = useRef<HTMLCanvasElement>(null);
  const clock = useRef({ t: -2.6, paused: false, jump: null as number | null });
  const [scene, setScene] = useState(0);
  const [intro, setIntro] = useState(true);
  const [ended, setEnded] = useState(false);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [box, setBox] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    if (audio) fadeVolume(audio, 0, 700, () => audio.pause());
    onClose();
  }, [audio, onClose]);

  const go = useCallback((delta: number) => {
    const c = clock.current;
    const i = Math.max(0, Math.min(SCENES.length - 1, sceneAt(Math.max(0, c.t)) + delta));
    c.jump = STARTS[i] + 0.01;
  }, []);

  const replay = useCallback(() => {
    clock.current.jump = 0;
    setEnded(false);
    if (audio) {
      audio.currentTime = 0;
      audio.volume = 0;
      audio.play().catch(() => {});
      fadeVolume(audio, muted ? 0 : VOLUME, 4000);
    }
  }, [audio, muted]);

  // Load the Hebrew face for timshel, only the four letters it needs.
  useEffect(() => {
    const id = 'library-hebrew-font';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@500&text=${encodeURIComponent('תמשל')}&display=block`;
    document.head.appendChild(link);
    link.onload = () => { document.fonts?.load('500 100px "Frank Ruhl Libre"', 'תמשל'); };
  }, []);

  useEffect(() => {
    if (audio) fadeVolume(audio, VOLUME, 5000);
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => { html.style.overflow = prev; };
  }, [audio]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setCalm(reduced);
    const small = Math.min(window.innerWidth, window.innerHeight) < 600;
    const g = createG(canvas, small ? 1600 : 3200, reduced);
    let painter: Painter | null = null;
    try {
      painter = new Painter(paintRef.current!);
      const all = Object.entries(SHADERS).map(([key, shader]) => ({ key, shader }));
      const first = sceneAt(Math.max(0, debug?.t ?? 0));
      // a frame-by-frame render only needs the scene it starts in and the next
      painter.warm(debug?.render ? all.filter((s) => s.key === SCENES[first].id || s.key === SCENES[Math.min(first + 1, SCENES.length - 1)].id) : all);
    } catch (e) {
      console.warn('[library] painted layer unavailable', e);
    }
    // With the painter alive the particle canvas is never shown: it is handed to the print
    // pass as a texture. Without WebGL2 it is the whole show, as before.
    canvas.style.opacity = painter ? '0' : '1';
    const size = () => ({ w: window.innerWidth, h: window.innerHeight });
    const fit = () => {
      resize(g, canvas, painter ? 1 : 2);
      const { w, h } = size();
      painter?.resize(w, h, window.devicePixelRatio || 1);
    };
    fit();
    const onResize = fit;
    window.addEventListener('resize', onResize);
    let trans0 = false;   // after the first book, returning to the prologue arrives by transition
    const paint = (i: number, lt: number, now: number) => {
      if (!painter) return;
      const sc = SCENES[i];
      // the painted layer never fades through black between books: the painter carries one
      // scene into the next. Only the very first scene fades up from the dark.
      const fade = i === 0 && !trans0 ? Math.min(1, lt / 1.6) : 1;
      if (i !== 0) trans0 = true;
      const pf = paintFrame(sc.id, lt, fade, g.W / g.H);
      pf.overlay = canvas;
      painter.draw(pf, now / 1000);
    };

    const run: RunState = { trail: 0.5, streak: 0.5 };
    let raf = 0, prev = performance.now(), last = performance.now(), shown = -1, endedShown = false, introShown = true, boxShown = false;
    let fadeOutStarted = false;

    // Render mode (?library=<seconds>&render): no clock of our own. A script calls
    // __lib.advance(dt) for every frame and screenshots in between, so the film can be
    // captured exactly, however slow the machine drawing it.
    if (debug?.render) {
      const c = clock.current;
      c.t = Math.max(0, debug.t); c.paused = true;
      // a film runs at one fixed scene resolution: there is no frame clock to adapt to
      if (painter && debug.scale) painter.setScale(Math.max(0.28, Math.min(0.8, debug.scale)));
      let shown = -1, boxShown = false;
      const show = (dt: number) => {
        const t = c.t, i = sceneAt(t), lt = t - STARTS[i];
        step(g, SCENES[i], lt, dt, run);
        paint(i, lt, t * 1000);
        if (i !== shown) { shown = i; setScene(i); }
        const bx = SCENES[i].box, boxOn = !!bx && lt >= bx.from && lt < bx.to;
        if (boxOn !== boxShown) { boxShown = boxOn; setBox(boxOn); }
        setIntro(false);
        setEnded(t > TOTAL - 4);
        if (progressRef.current) progressRef.current.style.transform = `scaleX(${Math.min(1, t / TOTAL)})`;
        return { t, scene: SCENES[i].id, lt };
      };
      (window as unknown as { __lib: unknown }).__lib = {
        ready: () => { const i = sceneAt(c.t); const id = SCENES[i].id; return !painter || painter.broken.has(id) || painter.isReady(id, SHADERS[id]); },
        advance: (dt: number) => { c.t += dt; return show(dt); },
        // hold every CSS animation at the scene's own time, so title cards film in step
        sync: () => {
          const lt = (c.t - STARTS[sceneAt(c.t)]) * 1000;
          for (const a of document.getAnimations()) {
            const el = (a.effect as KeyframeEffect | null)?.target as Element | null;
            if (!el?.closest?.('.library')) continue;
            a.pause();
            a.currentTime = el.closest('.library-card, .library-caption') ? lt : 1e6;
          }
          return lt;
        },
      };
      show(1 / 60);
      return () => { window.removeEventListener('resize', onResize); painter?.dispose(); };
    }

    // Review mode (?library=<seconds>[&freeze]): fast-forward offscreen, optionally hold the frame.
    if (debug) {
      const c = clock.current;
      c.t = Math.max(0, debug.t - 3);
      for (let k = 0; k < 180; k++) {
        const t = c.t, i = sceneAt(t);
        step(g, SCENES[i], t - STARTS[i], 1 / 60, run);
        c.t += 1 / 60;
      }
      const t = c.t, i = sceneAt(t);
      paint(i, t - STARTS[i], performance.now());
      c.paused = debug.freeze;
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const c = clock.current;
      if (c.jump !== null) { c.t = c.jump; c.jump = null; fadeOutStarted = false; }
      if (!c.paused) c.t += dt;

      const t = Math.max(0, c.t);
      const i = sceneAt(t);
      const lt = t - STARTS[i];
      if (!c.paused) { step(g, SCENES[i], lt, dt, run); paint(i, lt, now); } else paint(i, lt, now);
      painter?.adapt(SCENES[i].id, (now - prev), now);
      prev = now;

      if (i !== shown) { shown = i; setScene(i); }
      const bx = SCENES[i].box;
      const boxOn = !!bx && lt >= bx.from && lt < bx.to;
      if (boxOn !== boxShown) { boxShown = boxOn; setBox(boxOn); }
      if (introShown && c.t > 0) { introShown = false; setIntro(false); }
      const isEnded = t > TOTAL - 4;
      if (isEnded !== endedShown) { endedShown = isEnded; setEnded(isEnded); }
      if (isEnded && !fadeOutStarted && audio) {
        fadeOutStarted = true;
        fadeVolume(audio, 0, 9000, () => audio.pause());
      }
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${Math.min(1, t / TOTAL)})`;
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      painter?.dispose();
    };
  }, [audio, debug]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'm' || e.key === 'M') setMuted((m) => !m);
      else if (e.key === ' ') { e.preventDefault(); setPaused((p) => !p); }
      else return;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close, go]);

  useEffect(() => {
    if (debug?.freeze && !paused) return;
    clock.current.paused = paused;
    if (!audio) return;
    if (paused) audio.pause(); else if (!ended) audio.play().catch(() => {});
  }, [paused, audio, ended, debug]);

  useEffect(() => { if (audio) audio.muted = muted; }, [muted, audio]);

  // Swipe between books on touch screens.
  const touch = useRef<number | null>(null);

  const s = SCENES[scene];
  return (
    <div
      className="library"
      role="dialog"
      aria-label="The Library: scenes from favorite books"
      onPointerDown={(e) => { touch.current = e.clientX; }}
      onPointerUp={(e) => {
        if (touch.current === null) return;
        const dx = e.clientX - touch.current;
        touch.current = null;
        if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
      }}
    >
      <canvas ref={paintRef} className="library-canvas" aria-hidden />
      <canvas ref={canvasRef} className="library-canvas" aria-hidden />

      <div className={`library-intro ${intro ? 'is-on' : ''}`}>Best with sound</div>

      <div className="library-top">
        <div className="library-count">{ROMAN[scene] && <>{ROMAN[scene]} <span>/ VII</span></>}</div>
        <div className="library-controls">
          <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Unmute' : 'Mute'}>
            {muted ? 'sound off' : 'sound on'}
          </button>
          <button type="button" onClick={close} aria-label="Close"><kbd>esc</kbd></button>
        </div>
      </div>

      {s.title && (
        <div className={`library-card ${s.title.length > 24 ? 'is-long' : ''}`} key={scene} style={{ '--accent': s.accent || '#b39dff' } as CSSProperties}>
          <div className="library-numeral" aria-hidden>{ROMAN[scene]}</div>
          <div className="library-dots" aria-hidden />
          <h2 className="library-title" aria-label={s.title}>
            {splitTitle(s.title).map((word, wi) => (
              <span className="w" key={wi} aria-hidden>
                {word.map((ch) => <span className="l" key={ch.i} style={{ '--i': ch.i } as CSSProperties}>{ch.c}</span>)}
              </span>
            ))}
          </h2>
          <div className="library-rule" aria-hidden />
          {s.author && <div className="library-author">{s.author}</div>}
        </div>
      )}
      {s.title && (
        <div className="library-caption" key={`c${scene}`}>
          <span>{s.title}</span>{s.author && <em>{s.author}</em>}
        </div>
      )}
      {s.box && (
        <div className={`library-box ${box ? 'is-on' : ''}`} key={`b${scene}`} style={{ '--accent': s.accent || '#b39dff' } as CSSProperties}>
          <span>{s.box.text}</span>
        </div>
      )}

      <div className={`library-end ${ended ? 'is-on' : ''}`}>
        <button type="button" onClick={replay}>again</button>
        <span>·</span>
        <button type="button" onClick={close}>return</button>
      </div>

      <div className="library-progress"><div ref={progressRef} /></div>
    </div>
  );
}
