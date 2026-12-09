// The page around Sling (/sling): a full-screen 16:9 canvas letterboxed in black, a fixed 60 Hz step,
// keys / mouse / multi-touch gathered into one InputState, the soundtrack unlocked on the first gesture,
// M (or the speaker) mutes, and a small way back to &Goliath. ?render exposes window.__proto for filming
// frame by frame: { ready(), advance(dt), state(), press(code), tap(x, y) }.
import { useEffect, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { W, H, DT, emptyInput, type InputState } from '../core';
import { SlingApp, type AppOpts } from './app';

export default function PlayShell({ title, opts, wip }: { title: string; opts?: (q: URLSearchParams) => AppOpts; wip?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const appRef = useRef<SlingApp | null>(null);
  const [audible, setAudible] = useState(true);
  const [chrome, setChrome] = useState(true);
  const [playing, setPlaying] = useState(false);
  // iPhone Safari can't make a page full screen; there, Add to Home Screen opens it full screen (a tip shows on the menus)
  const [iosTip, setIosTip] = useState(false);
  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext('2d')!;
    const q = new URLSearchParams(window.location.search);
    const render = q.has('render');
    const base: AppOpts = {
      render, demo: q.has('demo') && !q.has('play'),
      city: q.get('city'), map: q.has('map'), unlock: q.has('unlock'), seed: Number(q.get('seed') || 1),
    };
    const app = new SlingApp(opts ? { ...base, ...opts(q) } : base);
    appRef.current = app;
    setAudible(!app.save.s.mute);
    if (render) setChrome(false);
    const nav = window.navigator as Navigator & { standalone?: boolean };
    const ios = /iP(hone|od|ad)/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
    const standalone = nav.standalone === true || window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
    if (ios && !standalone && !render) setIosTip(true);
    // on the first touch, go full screen where the browser allows it (Android Chrome and others) and hold landscape
    let triedFull = false;
    const goFull = () => {
      if (triedFull || render) return; triedFull = true;
      const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
      try {
        const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : (el.webkitRequestFullscreen?.(), undefined);
        Promise.resolve(p).then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.('landscape')).catch(() => {});
      } catch { /* not allowed here */ }
    };
    // the page's own links hide while a room is being played (Esc pauses; the pause menu has the way out)
    const poll = window.setInterval(() => setPlaying(app.phase === 'play' && app.game?.phase === 'play'), 250);

    const fit = () => {
      const dpr = render ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr);
    };
    fit(); window.addEventListener('resize', fit);
    const draw = () => {
      c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      c.fillStyle = '#0F111D'; c.fillRect(0, 0, W, H);
      app.draw(c);
    };

    const inp: InputState = emptyInput();
    const upNext: number[] = [];
    const toLogical = (e: PointerEvent): [number, number] => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
    };
    const kd = (e: KeyboardEvent) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      app.gesture();
      if (e.code === 'KeyM' && !e.repeat) setAudible(app.toggleMute());
      if (!e.repeat) inp.pressed.add(e.code);
      inp.keys.add(e.code); inp.touch = false;
    };
    const ku = (e: KeyboardEvent) => inp.keys.delete(e.code);
    const pd = (e: PointerEvent) => {
      app.gesture();
      const [x, y] = toLogical(e);
      inp.touch = e.pointerType === 'touch';
      if (inp.touch) goFull();
      inp.ptrs.push({ id: e.pointerId, x, y, x0: x, y0: y, fresh: true, touch: inp.touch });
      try { canvas.setPointerCapture(e.pointerId); } catch { /* */ }
      e.preventDefault();
    };
    const pm = (e: PointerEvent) => {
      const [x, y] = toLogical(e);
      const p = inp.ptrs.find((p2) => p2.id === e.pointerId);
      if (p) { p.x = x; p.y = y; }
      if (e.pointerType === 'mouse') inp.hover = [x, y];
    };
    const pu = (e: PointerEvent) => {
      const i = inp.ptrs.findIndex((p) => p.id === e.pointerId);
      if (i >= 0) {
        const [x, y] = toLogical(e); const p = inp.ptrs[i]; p.x = x; p.y = y;
        if (p.fresh) upNext.push(p.id); else { inp.released.push(p); inp.ptrs.splice(i, 1); }
      }
    };
    const blur = () => { inp.keys.clear(); inp.ptrs.length = 0; };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', blur);
    canvas.addEventListener('pointerdown', pd); canvas.addEventListener('pointermove', pm);
    canvas.addEventListener('pointerup', pu); canvas.addEventListener('pointercancel', pu);

    const tick = (i: InputState) => {
      app.step(DT, i);
      i.pressed.clear(); i.released.length = 0; for (const p of i.ptrs) p.fresh = false;
      for (const id of upNext.splice(0)) { const k = i.ptrs.findIndex((p) => p.id === id); if (k >= 0) { i.released.push(i.ptrs[k]); i.ptrs.splice(k, 1); } }
      if (app.nav && !render) { const to = app.nav; app.nav = null; window.location.href = to; }
    };
    const cleanup = () => {
      window.removeEventListener('resize', fit); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', blur);
      canvas.removeEventListener('pointerdown', pd); canvas.removeEventListener('pointermove', pm); canvas.removeEventListener('pointerup', pu); canvas.removeEventListener('pointercancel', pu);
    };
    if (render) {
      // filming: scripted presses and taps land on the next step
      const film = emptyInput();
      let tapId = 1000;
      (window as unknown as { __proto: unknown }).__proto = {
        ready: () => true,
        advance: (dt: number) => { const n = Math.round(dt / DT); for (let k = 0; k < n; k++) tick(film); draw(); },
        press: (code: string) => { film.pressed.add(code); },
        hold: (code: string, on: boolean) => { if (on) film.keys.add(code); else film.keys.delete(code); },
        tap: (x: number, y: number, touch = true) => { film.touch = touch; film.ptrs.push({ id: tapId, x, y, x0: x, y0: y, fresh: true, touch }); upNext.push(tapId++); },
        state: () => app.state(),
        app,
      };
      draw();
      return () => { cleanup(); window.clearInterval(poll); };
    }
    (window as unknown as { __proto: unknown }).__proto = { state: () => app.state(), app };
    let raf = 0, last = performance.now(), acc = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      acc += Math.min(0.1, (now - last) / 1000); last = now;
      while (acc >= DT) { tick(inp); acc -= DT; }
      draw();
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); cleanup(); window.clearInterval(poll); app.music.stopAll(); };
  }, [opts]);
  return (
    <div style={{ position: 'fixed', inset: 0, height: '100dvh', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', overscrollBehavior: 'none' }}>
      <Head>
        <title>{title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
        <meta name="description" content="Sling: David's journey through nineteen cities to Goliath, a pixel platformer." />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Sling" />
        <meta name="theme-color" content="#000000" />
        <link rel="manifest" href="/sling/manifest.webmanifest" />
      </Head>
      <style>{'nextjs-portal{display:none!important} .pr-rotate{display:none} @media (orientation: portrait) and (max-width: 700px){.pr-rotate{display:flex}} .sl-exit{opacity:.38;transition:opacity .2s} .sl-exit:hover,.sl-exit:focus-visible{opacity:.9}'}</style>
      <div className="pr-rotate" style={{ position: 'absolute', left: 0, right: 0, bottom: '14vh', justifyContent: 'center', color: 'rgba(255,255,255,0.55)', font: '500 13px Inter, system-ui, sans-serif', letterSpacing: '0.04em', pointerEvents: 'none' }}>turn your phone sideways to play</div>
      <canvas ref={ref} style={{ width: 'min(100vw, 177.78dvh)', height: 'min(56.25vw, 100dvh)', display: 'block', touchAction: 'none', imageRendering: 'pixelated' }} />
      {chrome && !playing && iosTip && (
        <div style={{ position: 'absolute', left: 'max(8px, env(safe-area-inset-left))', bottom: 'max(10px, env(safe-area-inset-bottom))', width: 64, color: 'rgba(255,255,255,0.42)', font: '500 10px/1.35 Inter, system-ui, sans-serif', letterSpacing: '0.02em', pointerEvents: 'none' }}>
          Full screen: Share, then Add to Home Screen
        </div>
      )}
      {chrome && !playing && (
        <div style={{ position: 'absolute', left: 'max(10px, env(safe-area-inset-left))', top: 'max(8px, env(safe-area-inset-top))', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Link href="/" className="sl-exit" aria-label="Back to &Goliath" style={{ padding: '6px 8px', color: '#fff', font: '500 12px Inter, system-ui, sans-serif', letterSpacing: '0.04em', textDecoration: 'none' }}>
            ← &amp;Goliath
          </Link>
          {wip && <span style={{ padding: '2px 6px', border: '1px solid rgba(255,255,255,0.22)', borderRadius: 3, color: 'rgba(255,255,255,0.45)', font: '600 9px/1.2 "IBM Plex Mono", ui-monospace, monospace', letterSpacing: '0.12em', textTransform: 'uppercase', pointerEvents: 'none' }}>Work in progress</span>}
        </div>
      )}
      {chrome && !playing && (
        <button
          type="button" tabIndex={-1} aria-label={audible ? 'Mute (M)' : 'Sound on (M)'}
          onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
          onClick={(e) => { e.currentTarget.blur(); const a = appRef.current; if (a) { a.gesture(); setAudible(a.toggleMute()); } }}
          style={{ position: 'absolute', right: 'max(10px, env(safe-area-inset-right))', top: 'max(6px, env(safe-area-inset-top))', width: 34, height: 34, padding: 8, border: 0, background: 'transparent', color: '#fff', opacity: audible ? 0.42 : 0.28, cursor: 'pointer' }}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" stroke="none" />
            {audible ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
          </svg>
        </button>
      )}
    </div>
  );
}
