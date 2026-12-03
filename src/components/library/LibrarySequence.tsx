import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { createG, resize, step, RunState } from './engine';
import { Painter } from './gl';
import { paintFrame, setCalm } from './paintSpec';
import { SHADERS } from './shaders';
import { SCENES, STARTS, TOTAL, sceneAt } from './scenes';
import { Nav } from './nav';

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

// The music runs this far ahead of sequence time: it starts with the click, the sequence
// 2.6 s later, out of the dark.
const AUDIO_LEAD = 2.6;
const HINT_KEY = 'library-hint-seen';

// Keys the viewer (or a filming script, through __lib.key) drives the clock with.
function navKey(nav: Nav, key: string) {
  if (key === 'ArrowRight' || key === 'PageDown') nav.book(1);
  else if (key === 'ArrowLeft' || key === 'PageUp') nav.book(-1);
  else if (key === 'ArrowDown') nav.scroll(110);
  else if (key === 'ArrowUp') nav.scroll(-110);
  else if (key === ' ' || key === 'Spacebar') nav.toggle();
  else return false;
  return true;
}

export default function LibrarySequence({ audio, onClose, debug }: { audio: HTMLAudioElement | null; onClose: () => void; debug?: LibraryDebug }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paintRef = useRef<HTMLCanvasElement>(null);
  const navRef = useRef<Nav | null>(null);
  const [scene, setScene] = useState(0);
  const [intro, setIntro] = useState(true);
  const [ended, setEnded] = useState(false);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(!debug?.freeze);
  const [hint, setHint] = useState<'' | 'fine' | 'touch'>('');
  const [box, setBox] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    if (audio) fadeVolume(audio, 0, 700, () => audio.pause());
    onClose();
  }, [audio, onClose]);

  const replay = useCallback(() => {
    navRef.current?.seek(0);
    setEnded(false);
  }, []);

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
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => { html.style.overflow = prev; };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    setCalm(reduced);
    const small = Math.min(window.innerWidth, window.innerHeight) < 600;
    const g = createG(canvas, small ? 1600 : 3200, reduced);
    const nav = new Nav(debug ? Math.max(0, debug.t) : -2.6, reduced, !!debug?.freeze);
    navRef.current = nav;
    const base = debug?.t ?? 0;   // the painter's clock: monotonic, whatever the viewer does to time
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
    const paint = (i: number, lt: number) => {
      // the pointer, for the particles (CSS px) and the painter (-1..1, y up)
      const p = nav.ptr;
      g.ptr = p.a > 0.005 ? { x: (p.x * 0.5 + 0.5) * g.W, y: (0.5 - p.y * 0.5) * g.H, a: p.a } : undefined;
      if (!painter) return;
      const sc = SCENES[i];
      // the painted layer never fades through black between books: the painter carries one
      // scene into the next. Only the very first scene fades up from the dark.
      const fade = i === 0 && !trans0 ? Math.min(1, lt / 1.6) : 1;
      if (i !== 0) trans0 = true;
      const pf = paintFrame(sc.id, lt, fade, g.W / g.H);
      pf.overlay = canvas;
      pf.pointer = [p.x, p.y, p.a];
      painter.draw(pf, base + nav.clock);
    };
    const advance = (dt: number) => {
      const sdt = nav.update(dt);
      const t = Math.max(0, nav.t), i = sceneAt(t), lt = t - STARTS[i];
      // scrubbing faster than life: no velocity streaks, or the dust smears into rain
      if (sdt > dt * 1.5 + 1e-3) run.streak = 0;
      step(g, SCENES[i], lt, sdt, run);   // sdt 0 holds the frame; the pointer still parts the dust
      paint(i, lt);
      return { t, i, lt };
    };

    const run: RunState = { trail: 0.5, streak: 0.5 };
    let raf = 0, prev = performance.now(), last = performance.now(), shown = -1, endedShown = false, introShown = true, boxShown = false;
    let playShown = nav.mode !== 'paused', hintShown: '' | 'fine' | 'touch' = '';
    let hintOk = false;
    try { hintOk = !debug && !localStorage.getItem(HINT_KEY); } catch { /* private mode */ }

    // Render mode (?library=<seconds>&render): no clock of our own. A script drives everything
    // through window.__lib, in sequence time, and screenshots in between, so the film is exact
    // however slow the machine drawing it:
    //   __lib.ready()            true once the current scene's shader has compiled (poll before a shot)
    //   __lib.advance(dt)        advance dt seconds and draw one frame; returns { t, scene, lt, mode }
    //   __lib.sync()             hold CSS animations (title cards) at the scene's own time; call after advance
    //   __lib.pointer(x, y, a?)  move the viewer's pointer to x, y in -1..1 (y up), strength a (default 1,
    //                            0 = pointer gone); it eases there over the following advance() calls
    //   __lib.scroll(dy)         a wheel/drag scroll of dy CSS px (positive = forward), glided by advance()
    //   __lib.key(name)          'ArrowRight' | 'ArrowLeft' (next/previous book), 'ArrowDown' | 'ArrowUp'
    //                            (scrub ±1.2 s), ' ' (pause/play); exactly what the keyboard does live
    //   __lib.state()            { t, scene, lt, mode, clock } without drawing
//   __lib.hero()             debug: [[u, v, area], [u, v, area]] of the outgoing and incoming hero the
//                            last transition's morph found (area 0 = that scene sets no gHero)
    // Untouched, auto-play runs as before; after a scroll the frame holds and plays on after 3.5 s
    // of advanced time. Nothing is random: the same calls give the same film.
    if (debug?.render) {
      if (painter && debug.scale) painter.setScale(Math.max(0.28, Math.min(0.8, debug.scale)));
      let shown = -1, boxShown = false;
      const state = () => { const t = Math.max(0, nav.t), i = sceneAt(t); return { t, scene: SCENES[i].id, lt: t - STARTS[i], mode: nav.mode, clock: nav.clock }; };
      const show = (dt: number) => {
        const { t, i, lt } = advance(dt);
        if (i !== shown) { shown = i; setScene(i); }
        const bx = SCENES[i].box, boxOn = !!bx && lt >= bx.from && lt < bx.to;
        if (boxOn !== boxShown) { boxShown = boxOn; setBox(boxOn); }
        setIntro(false);
        setEnded(t > TOTAL - 4);
        if (progressRef.current) progressRef.current.style.transform = `scaleX(${Math.min(1, t / TOTAL)})`;
        return state();
      };
      (window as unknown as { __lib: unknown }).__lib = {
        ready: () => { const i = sceneAt(Math.max(0, nav.t)); const id = SCENES[i].id; return !painter || painter.broken.has(id) || painter.isReady(id, SHADERS[id]); },
        advance: (dt: number) => show(dt),
        pointer: (x: number, y: number, a = 1) => { nav.point(x, y, a); return state(); },
        scroll: (dy: number) => { nav.scroll(dy); return state(); },
        key: (name: string) => { navKey(nav, name); return state(); },
        state,
        // debug: where the morph found each hero at the last transition ([u, v, area] outgoing, incoming)
        hero: () => painter?.heroStats() ?? [],
        sync: () => {
          const lt = (Math.max(0, nav.t) - STARTS[sceneAt(Math.max(0, nav.t))]) * 1000;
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
      return () => { window.removeEventListener('resize', onResize); painter?.dispose(); navRef.current = null; };
    }

    // Review mode (?library=<seconds>[&freeze]): fast-forward offscreen, optionally hold the frame.
    if (debug) {
      const mode = nav.mode;
      nav.mode = 'auto';
      nav.t = Math.max(0, debug.t - 3);
      for (let k = 0; k < 180; k++) {
        const t = nav.t, i = sceneAt(t);
        step(g, SCENES[i], t - STARTS[i], 1 / 60, run);
        nav.t += 1 / 60;
      }
      nav.mode = mode;
      const t = nav.t, i = sceneAt(t);
      paint(i, t - STARTS[i]);
    }

    // The music follows the clock. Playing, it is kept in step (a hair of playback rate for
    // small drift, a quiet re-seek for large); scrubbing or paused, it ducks out rather than
    // scratching, and comes back in at the right bar when play resumes.
    const VOL_IN_FIRST = VOLUME / 5, VOL_IN = VOLUME / 1.4, VOL_OUT = VOLUME / 0.35, VOL_END = VOLUME / 9;
    let vol = 0, seekPending = false, lastJumps = nav.jumps, wasPlaying = true, warmedUp = false;
    const music = (dt: number, t: number) => {
      if (!audio) return;
      const end = t > TOTAL - 4;
      const want = nav.mode === 'auto' && !nav.scrubbing && !end;
      if (nav.jumps !== lastJumps) { lastJumps = nav.jumps; seekPending = true; }
      if (!want && wasPlaying && !end) seekPending = true;
      wasPlaying = want;
      const goal = want && !seekPending ? VOLUME : 0;
      if (goal > vol) { vol = Math.min(goal, vol + (warmedUp ? VOL_IN : VOL_IN_FIRST) * dt); if (vol >= VOLUME - 1e-3) warmedUp = true; }
      else vol = Math.max(goal, vol - (end ? VOL_END : VOL_OUT) * dt);
      if (vol <= 1e-3) {
        if (seekPending && want && audio.readyState >= 1) {
          try { audio.currentTime = Math.max(0, nav.t + AUDIO_LEAD); } catch { /* not seekable yet */ }
          audio.playbackRate = 1;
          seekPending = false;
          audio.play().catch(() => {});
        } else if (!want && !audio.paused) audio.pause();
      }
      if (want && !seekPending && !audio.paused && audio.readyState >= 3) {
        const drift = audio.currentTime - (nav.t + AUDIO_LEAD);
        if (Math.abs(drift) > 0.75) seekPending = true;
        else audio.playbackRate = 1 - Math.max(-0.04, Math.min(0.04, drift * 0.25));
      }
      audio.volume = Math.max(0, Math.min(1, vol));
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const { t, i, lt } = advance(dt);
      music(dt, t);
      painter?.adapt(SCENES[i].id, (now - prev), now);
      prev = now;

      if (i !== shown) { shown = i; setScene(i); }
      const bx = SCENES[i].box;
      const boxOn = !!bx && lt >= bx.from && lt < bx.to;
      if (boxOn !== boxShown) { boxShown = boxOn; setBox(boxOn); }
      if (introShown && nav.t > 0) { introShown = false; setIntro(false); }
      const isEnded = t > TOTAL - 4;
      if (isEnded !== endedShown) { endedShown = isEnded; setEnded(isEnded); }
      const isPlaying = nav.mode !== 'paused';
      if (isPlaying !== playShown) { playShown = isPlaying; setPlaying(isPlaying); }
      // a first-time hint, once the prologue has found its feet; gone at the first touch
      const h = hintOk && !nav.touched && nav.t > 1.5 && nav.t < 10 ? (fine ? 'fine' : 'touch') : '';
      if (h !== hintShown) {
        if (!h && hintShown) { hintOk = false; try { localStorage.setItem(HINT_KEY, '1'); } catch { /* private mode */ } }
        hintShown = h; setHint(h);
      }
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${Math.min(1, t / TOTAL)})`;
    };
    raf = requestAnimationFrame(frame);

    // Input. The wheel scrubs (a horizontal swipe turns the page), a drag scrubs on touch
    // screens and a sideways swipe turns the page, and a fine pointer leans the camera.
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;   // pinch-zoom stays the browser's
      e.preventDefault();
      const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) nav.swipe(e.deltaX * k);
      else nav.scroll(e.deltaY * k);
    };
    let drag: { id: number; x0: number; y0: number; y: number; axis: '' | 'x' | 'y' } | null = null;
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element | null)?.closest?.('button')) return;
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, y: e.clientY, axis: '' };
    };
    const onMove = (e: PointerEvent) => {
      if (fine && e.pointerType !== 'touch') nav.point((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.axis && Math.hypot(dx, dy) > 10) drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (drag.axis === 'y') nav.scroll((drag.y - e.clientY) * 2);   // drag up = forward, as scrolling down
      drag.y = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x0;
      if (drag.axis === 'x' && Math.abs(dx) > 60) nav.book(dx < 0 ? 1 : -1);
      drag = null;
    };
    const onLeave = () => nav.point(nav.ptr.x, nav.ptr.y, 0);
    const root = canvas.parentElement!;
    root.addEventListener('wheel', onWheel, { passive: false });
    root.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      painter?.dispose();
      navRef.current = null;
    };
  }, [audio, debug]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'm' || e.key === 'M') setMuted((m) => !m);
      else if (debug?.render || !navRef.current || !navKey(navRef.current, e.key)) return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close, debug]);

  useEffect(() => { if (audio) audio.muted = muted; }, [muted, audio]);

  const s = SCENES[scene];
  return (
    <div
      className="library"
      role="dialog"
      aria-label="The Library: scenes from favorite books"
    >
      <canvas ref={paintRef} className="library-canvas" aria-hidden />
      <canvas ref={canvasRef} className="library-canvas" aria-hidden />

      <div className={`library-intro ${intro ? 'is-on' : ''}`}>Best with sound</div>

      <div className="library-top">
        <div className="library-count">{ROMAN[scene] && <>{ROMAN[scene]} <span>/ VII</span></>}</div>
        <div className="library-controls">
          <button type="button" onClick={() => navRef.current?.toggle()} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? 'pause' : 'play'}
          </button>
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

      <div className={`library-hint ${hint ? 'is-on' : ''}`} aria-hidden>
        {hint === 'touch'
          ? <><span>drag ↕ to scrub</span><span>swipe ↔ for books</span></>
          : <><span>scroll to scrub</span><span><kbd>←</kbd> <kbd>→</kbd> books</span><span><kbd>space</kbd> pause</span></>}
      </div>

      <div className="library-progress"><div ref={progressRef} /></div>
    </div>
  );
}
