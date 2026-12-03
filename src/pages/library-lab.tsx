// Dev-only lab: renders one painted scene full screen.
// /library-lab?scene=anna&t=12          frozen at t=12
// /library-lab?scene=anna&t=12&play     plays from t=12
import { useEffect, useRef, useState } from 'react';
import Head from 'next/head';
import { Painter } from '../components/library/gl';
import { paintFrame } from '../components/library/paintSpec';

export default function LibraryLab() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const id = q.get('scene') || 'prologue';
    const t0 = Number(q.get('t') || 0);
    const play = q.has('play');
    const canvas = ref.current!;
    let painter: Painter;
    try { painter = new Painter(canvas); } catch (e) { setStatus(`webgl2 unavailable: ${e}`); return; }
    const fit = () => painter.resize(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio || 1);
    fit();
    if (q.get('scale')) painter.setScale(Number(q.get('scale')));
    window.addEventListener('resize', fit);
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@500&text=${encodeURIComponent('תמשל')}&display=block`;
    document.head.appendChild(link);

    const from = q.get('from'), ft = Number(q.get('ft') || 0), tr = Number(q.get('tr') || 0.5);
    let fromDone = false;
    let raf = 0, benched = false, frames = 0, lastReport = performance.now();
    const start = performance.now();
    const frame = () => {
      raf = requestAnimationFrame(frame);
      frames++;
      const now = performance.now();
      if (!benched && now - lastReport > 2000 && painter.isReady(id, paintFrame(id, 0, 1, 1).shader)) {
        const fps = (frames * 1000) / (now - lastReport);
        (window as unknown as { __labFps: number }).__labFps = fps;
        setStatus(`${id} t=${t0}${play ? ' playing' : ''} · ${fps.toFixed(1)} fps`);
        frames = 0; lastReport = now;
      } else if (now - lastReport > 2000) { frames = 0; lastReport = now; }
      const t = play ? t0 + (performance.now() - start) / 1000 : t0;
      const aspect = canvas.clientWidth / canvas.clientHeight;
      // transition review: ?from=anna&ft=23&scene=red-rising&t=0.5&tr=0.4 holds the cut at 40%
      if (from && !fromDone) {
        const ready = painter.isReady(from, paintFrame(from, 0, 1, 1).shader);
        painter.draw(paintFrame(from, ft, 1, aspect), 0);
        if (ready && painter.isReady(id, paintFrame(id, 0, 1, 1).shader)) { fromDone = true; painter.draw(paintFrame(id, t, 1, aspect), 100); }
        return;
      }
      const dur = paintFrame(id, 0, 1, aspect).trans?.dur ?? 3;
      const time = from ? 100 + (play ? (performance.now() - start) / 1000 : tr * dur) : t;
      painter.draw(paintFrame(id, t, 1, aspect), time);
      if (q.has('bench') && !benched && painter.isReady(id, paintFrame(id, 0, 1, 1).shader)) {
        // GPU-synced timing: readPixels forces each frame to finish before the clock stops.
        benched = true;
        const gl = (painter as unknown as { gl: WebGL2RenderingContext }).gl;
        const px = new Uint8Array(4), ms: number[] = [];
        for (let k = 0; k < 8; k++) {
          const a = performance.now();
          painter.draw(paintFrame(id, t + k * 0.1, 1, canvas.clientWidth / canvas.clientHeight), t);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          ms.push(performance.now() - a);
        }
        ms.sort((x, y) => x - y);
        (window as unknown as { __bench: number }).__bench = ms[4];
        setStatus(`${id} bench median ${ms[4].toFixed(1)} ms (${canvas.width}x${canvas.height})`);
      }
      if (painter.broken.has(id)) { setStatus('shader failed: see console'); cancelAnimationFrame(raf); }
    };
    // wait a beat for fonts so text masks are right
    const go = () => { setStatus(`${id} t=${t0}${play ? ' playing' : ''}`); frame(); };
    (document.fonts?.ready ?? Promise.resolve()).then(() => setTimeout(go, 300));
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', fit); painter.dispose(); };
  }, []);

  return (
    <>
      <Head><title>library lab</title></Head>
      <canvas ref={ref} style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', display: 'block', background: '#000' }} />
      <div id="lab-status" style={{ position: 'fixed', left: 8, top: 6, font: '10px ui-monospace, monospace', color: '#888' }}>{status}</div>
    </>
  );
}
