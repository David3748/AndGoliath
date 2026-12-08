import { useEffect, useRef } from 'react';
import { grainTile, paintDusk } from './dusk';
import styles from './Shell.module.css';

// Fixed dusk behind every Writing page. The plates are painted once per screen size;
// scrolling only moves them (transform), so the page stays cheap to scroll.
export default function DuskBackdrop() {
  const rootRef = useRef<HTMLDivElement>(null);
  const grainRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let plates: { el: HTMLCanvasElement; depth: number }[] = [];
    let lastW = 0, lastH = 0, raf = 0, timer = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const paint = () => {
      const w = window.innerWidth;
      // phones resize as the address bar hides: keep the tallest height we've seen at this width
      const h = Math.max(window.innerHeight, w === lastW ? lastH : 0);
      if (w === lastW && Math.abs(h - lastH) < 120 && plates.length) return;
      lastW = w; lastH = h;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const painted = paintDusk(w, h, dpr);
      root.querySelectorAll('canvas').forEach((c) => c.remove());
      plates = painted.map(({ canvas, depth }) => {
        canvas.className = styles.plate;
        canvas.style.height = `${h}px`;
        root.insertBefore(canvas, grainRef.current);
        return { el: canvas, depth };
      });
      root.dataset.ready = '1';
      move();
    };

    const move = () => {
      raf = 0;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, window.scrollY / max);
      // the ground rises as you read down the page; far plates barely move
      plates.forEach(({ el, depth }) => {
        if (!depth) return;
        const y = reduced ? 0 : (1 - p) * 70 * depth - 10 * depth;
        el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(move); };
    const onResize = () => { window.clearTimeout(timer); timer = window.setTimeout(paint, 160); };

    if (grainRef.current) grainRef.current.style.backgroundImage = `url(${grainTile()})`;
    paint();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(raf); window.clearTimeout(timer);
    };
  }, []);

  return (
    <div ref={rootRef} className={styles.backdrop} aria-hidden>
      <div ref={grainRef} className={styles.grain} />
      <div className={styles.vignette} />
    </div>
  );
}
