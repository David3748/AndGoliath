import { Fragment, useEffect, useRef } from 'react';
import s from './PetalSong.module.css';

/*
 * The lyric lines are spelled out of the page's own falling petals. They
 * swirl in from the sky and settle into the letters left to right, and the
 * ink follows them in as they land. Then a gust lifts the line off, left to
 * right, and the same petals spell the next. On the last line the few that
 * stayed on the letters let go and fall with the rest of the page.
 */

const LINES = [
  'Raindrops on roses and whiskers on kittens',
  'Bright copper kettles and warm woolen mittens',
  'Brown paper packages tied up with strings',
  'These are a few of my favorite things',
];
const FINAL = LINES[LINES.length - 1];

type Shape = { d: string; stroke?: boolean };
type Props = { fills: string[]; shapes: Shape[]; className?: string };

const FLY = 1.05; // seconds a petal's flight takes
const SPREAD = 0.8; // the left-to-right sweep across a line
const JITTER = 0.16;
const SETTLE = 0.4; // a landed petal melting into the ink
const HOLD = 1.45; // the whole line in ink before the gust
const START = 0.3;
const SOFT = 0.12; // the ink's leading edge, as a share of the line's width
const MAX_PETALS = 1500;

type Petal = {
  x: number; y: number; // root-relative, where it is now
  fx: number; fy: number; // where this flight started
  ti: number; // target in the current line, -1 = sitting this one out
  delay: number; swirl: number; rot: number; rot0: number; spin: number; flip: number;
  size: number; color: number; shape: number; linger: boolean; a: number; on: boolean;
  vx: number; vy: number; wob: number;
};

const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export default function PetalSong({ fills, shapes, className }: Props) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const look = useRef({ fills, shapes });
  look.current = { fills, shapes };

  useEffect(() => {
    const root = rootRef.current;
    const cv = canvasRef.current;
    if (!root || !cv) return;
    const ctx = cv.getContext('2d')!;
    const lines = Array.from(root.querySelectorAll<HTMLElement>('[data-line]'));

    // Show a line's ink between two x positions (root px), with soft edges.
    const ink = (i: number, from: number, to: number, soft: number) => {
      const el = lines[i];
      const w = el.offsetWidth;
      let m = '';
      if (to <= from - soft || to < -soft || from > w + soft) { el.style.opacity = '0'; m = 'none'; }
      else {
        el.style.opacity = '1';
        if (from < -soft && to > w + soft) m = 'none';
        else m = `linear-gradient(90deg, transparent ${from - soft}px, #000 ${from}px, #000 ${to}px, transparent ${to + soft}px)`;
      }
      if (el.dataset.mask !== m) {
        el.dataset.mask = m;
        el.style.maskImage = m;
        (el.style as any).webkitMaskImage = m;
      }
    };

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finish = () => {
      lines.forEach((_, i) => ink(i, i === lines.length - 1 ? -1e4 : 1e4, i === lines.length - 1 ? 1e4 : -1e4, 1));
      cv.width = cv.height = 1;
    };
    if (reduced.matches) return finish();
    lines.forEach((_, i) => ink(i, 1e4, -1e4, 1));

    let raf = 0;
    let dead = false;
    let targets: { x: number; y: number }[][] = [];
    let widths: number[] = [];
    let step = 4;
    let fontPx = 60;

    // Spell each line on an offscreen canvas exactly where its words sit, and sample the ink.
    const sample = () => {
      const o = root.getBoundingClientRect();
      const pad = 24;
      const W = Math.ceil(o.width) + pad * 2, H = Math.ceil(o.height) + pad * 2;
      const oc = document.createElement('canvas');
      oc.width = W; oc.height = H;
      const g = oc.getContext('2d', { willReadFrequently: true })!;
      widths = lines.map((l) => {
        let r = 0;
        l.querySelectorAll<HTMLElement>('[data-word]').forEach((w) => { r = Math.max(r, w.getBoundingClientRect().right - o.left); });
        return Math.max(1, r);
      });
      targets = lines.map((line) => {
        const cs = getComputedStyle(line);
        fontPx = parseFloat(cs.fontSize);
        step = Math.max(2.3, fontPx / 19);
        g.clearRect(0, 0, W, H);
        g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        (g as any).letterSpacing = cs.letterSpacing;
        g.textBaseline = 'alphabetic';
        g.fillStyle = '#000'; g.strokeStyle = '#000'; g.lineWidth = fontPx * 0.035; g.lineJoin = 'round';
        line.querySelectorAll<HTMLElement>('[data-word]').forEach((w) => {
          const r = w.getBoundingClientRect();
          const txt = w.textContent || '';
          const base = r.top - o.top + pad + g.measureText(txt).fontBoundingBoxAscent;
          g.fillText(txt, r.left - o.left + pad, base);
          g.strokeText(txt, r.left - o.left + pad, base); // thickens the serif's hairlines
        });
        const px = g.getImageData(0, 0, W, H).data;
        let pts: { x: number; y: number }[] = [];
        for (let y = 0, row = 0; y < H; y += step, row++) {
          for (let x = row % 2 ? step / 2 : 0; x < W; x += step) {
            const jx = x + rnd(-0.3, 0.3) * step, jy = y + rnd(-0.3, 0.3) * step;
            const ix = Math.round(clamp(jx, 0, W - 1)), iy = Math.round(clamp(jy, 0, H - 1));
            if (px[(iy * W + ix) * 4 + 3] > 110) pts.push({ x: jx - pad, y: jy - pad });
          }
        }
        if (pts.length > MAX_PETALS) {
          for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
          pts = pts.slice(0, MAX_PETALS);
        }
        return pts;
      });
    };

    let dpr = 1;
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
      cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
    };

    let paths: Path2D[] = [];
    const petals: Petal[] = [];

    // When a petal bound for x (root px) in line li takes off.
    const sweep = (li: number, x: number) => clamp(x / widths[li]) * SPREAD;

    // Hand each petal a spot in the next line: both sorted left to right, so the flock flows.
    const assign = (li: number, t: number) => {
      const tg = targets[li].map((p, i) => ({ i, k: p.x + rnd(-1, 1) * fontPx * 0.5 })).sort((a, b) => a.k - b.k);
      const ps = petals.map((p, i) => ({ i, k: p.x + rnd(-1, 1) * fontPx * 0.5 })).sort((a, b) => a.k - b.k);
      const M = tg.length, N = ps.length;
      const used = new Uint8Array(N);
      for (let j = 0; j < M; j++) {
        const pi = ps[Math.min(N - 1, Math.floor((j * N) / M))].i;
        if (used[pi]) continue;
        used[pi] = 1;
        const p = petals[pi];
        p.on = p.ti >= 0;
        p.ti = tg[j].i;
        // Petals on the letters leave as the gust reaches them; the rest by where they're headed.
        const x = p.on ? p.x : targets[li][p.ti].x;
        p.delay = t + sweep(Math.max(0, li - (p.on ? 1 : 0)), x) + rnd(0, JITTER);
        p.fx = p.x; p.fy = p.y; p.rot0 = p.rot;
        p.swirl = rnd(0.2, 0.65) * (Math.random() < 0.5 ? -1 : 1);
        p.spin = rnd(1.5, 3.5) * (Math.random() < 0.5 ? -1 : 1);
      }
      petals.forEach((p, i) => {
        if (used[i]) return;
        if (p.ti >= 0) { p.on = true; p.delay = t + sweep(Math.max(0, li - 1), p.x) + rnd(0, JITTER); p.vx = rnd(20, 60); p.vy = rnd(-50, -10); }
        else p.on = false;
        p.ti = -1;
      });
    };

    // The timeline: when each line starts forming and when the gust takes it.
    const per = SPREAD + JITTER + FLY + SETTLE + SOFT * SPREAD + HOLD;
    const plan = LINES.map((_, i) => ({ form: START + i * per, leave: START + (i + 1) * per }));
    const fallAt = plan[plan.length - 1].leave - HOLD + 1.0;

    let t0 = 0, lastT = 0;
    let line = -1;
    let falling = false;

    const tick = (now: number) => {
      if (dead) return;
      const t = (now - t0) / 1000;
      const dt = clamp(t - lastT, 0, 0.05); lastT = t;
      const o = root.getBoundingClientRect();
      const W = innerWidth, H = innerHeight;

      const want = plan.findIndex((p, i) => t >= p.form && (i === plan.length - 1 || t < plan[i + 1].form));
      if (want !== line && want >= 0) { line = want; assign(line, plan[line].form); }
      if (!falling && t >= fallAt) {
        falling = true;
        petals.forEach((p) => { p.vx = rnd(-10, 24); p.vy = rnd(-24, 6); });
      }

      // The ink: comes in behind the landing petals, goes out ahead of the gust.
      lines.forEach((_, i) => {
        const w = widths[i], soft = SOFT * w;
        const inFront = ((t - plan[i].form - FLY - JITTER - SETTLE * 0.6) / SPREAD) * w;
        const outFront = i < lines.length - 1 ? ((t - plan[i].leave - 0.04) / SPREAD) * w : -1e4;
        ink(i, outFront, inFront, soft);
      });

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      const { fills: fl } = look.current;

      for (const p of petals) {
        let x: number, y: number, size = p.size, alpha: number, flip = p.flip;
        if (falling) {
          // Let go: drift down like the rest of the page's petals.
          p.vy += 46 * dt; p.vx *= 1 - 0.3 * dt;
          p.x += (p.vx + Math.sin(t * 2 + p.wob) * 16) * dt; p.y += p.vy * dt;
          p.rot += p.spin * 0.5 * dt;
          p.a = Math.max(0, p.a - dt * (p.linger ? 0.4 : 3));
          x = p.x; y = p.y; alpha = p.a; flip = p.flip + t * 2.4;
        } else if (p.ti >= 0 && line >= 0) {
          const tgt = targets[line][p.ti % targets[line].length];
          const k = clamp((t - p.delay) / FLY);
          const e = ease(k);
          const dx = tgt.x - p.fx, dy = tgt.y - p.fy;
          const bow = Math.sin(Math.PI * e) * p.swirl;
          x = p.fx + dx * e - dy * bow * 0.35;
          y = p.fy + dy * e + dx * bow * 0.35 - Math.sin(Math.PI * e) * fontPx * 0.55;
          p.rot = p.rot0 + p.spin * (1 - (1 - k) * (1 - k)) * 2.2;
          flip = p.flip + Math.sin(Math.PI * k) * 5;
          size = p.size * (1 + (1 - e) * 1.5);
          if (k >= 1) { x += Math.sin(t * 3.1 + p.wob) * 0.3; y += Math.cos(t * 2.7 + p.wob) * 0.3; }
          p.x = x; p.y = y;
          // Appear: from the sky, a quick fade in; off the letters, the instant the gust lifts them.
          const appear = p.on ? (k > 0 ? 1 : 0) : clamp(k * 4);
          // Melt into the ink once landed (a few stay on as specks).
          const melt = p.linger ? 0 : clamp((t - p.delay - FLY) / SETTLE);
          p.a = appear * (1 - melt * 0.985);
          alpha = p.a;
          if (!p.linger) size *= 1 - melt * 0.3;
        } else if (p.on) {
          // Not needed for this line: blown off the letters as the gust passes, then gone.
          if (t >= p.delay) {
            p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 30 * dt;
            p.rot += p.spin * dt;
            p.a = t - p.delay < 0.05 ? 1 : Math.max(0, p.a - dt * 1.6);
          } else p.a = 0;
          x = p.x; y = p.y; alpha = p.a; flip = p.flip + t * 3;
        } else {
          p.a = Math.max(0, p.a - dt * 2);
          x = p.x; y = p.y; alpha = p.a;
        }
        if (alpha <= 0.01) continue;
        const vx = o.left + x, vy = o.top + y;
        if (vx < -40 || vy < -40 || vx > W + 40 || vy > H + 40) continue;
        // translate · rotate · scale (the flip foreshortens it, a petal tumbling) · centre the 24px shape
        const sc = size / 24;
        const sx = sc * (0.35 + 0.65 * Math.abs(Math.cos(flip))), sy = sc;
        const cr = Math.cos(p.rot), sr = Math.sin(p.rot);
        const a = dpr * cr * sx, b = dpr * sr * sx, c = -dpr * sr * sy, d = dpr * cr * sy;
        ctx.setTransform(a, b, c, d, dpr * vx - 12 * (a + c), dpr * vy - 12 * (b + d));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = fl[p.color % fl.length];
        const path = paths[p.shape % paths.length];
        ctx.fill(path);
        if (size > step * 2.6) { ctx.lineWidth = 1.3; ctx.strokeStyle = '#07080f'; ctx.stroke(path); }
      }
      ctx.globalAlpha = 1;

      if (!falling || petals.some((p) => p.a > 0.01)) raf = requestAnimationFrame(tick);
      else stop();
    };

    const go = () => {
      if (dead) return;
      resize();
      sample();
      paths = look.current.shapes.filter((sh) => !sh.stroke).map((sh) => new Path2D(sh.d));
      if (!paths.length) paths = [new Path2D('M12 2 C18 8 18 16 12 22 C6 16 6 8 12 2 Z')];
      const o = root.getBoundingClientRect();
      const N = Math.max(...targets.map((tg) => tg.length));
      for (let i = 0; i < N; i++) {
        // Start up in the sky over the hero, part of the page's fall.
        const sx = rnd(-0.1, 1.2) * o.width;
        const sy = -o.top - rnd(10, 240) + Math.random() * o.top * 0.5;
        petals.push({
          x: sx, y: sy, fx: sx, fy: sy, ti: -1, delay: 0, swirl: 0, rot: rnd(0, 6.28), rot0: 0, spin: 0,
          flip: rnd(0, 6.28), size: step * rnd(1.35, 1.75), color: Math.floor(rnd(0, 4)), shape: Math.floor(rnd(0, 4)),
          linger: Math.random() < 0.08, a: 0, on: false, vx: 0, vy: 0, wob: rnd(0, 6.28),
        });
      }
      t0 = performance.now(); lastT = 0;
      raf = requestAnimationFrame(tick);
    };

    const onResize = () => { if (paths.length) { resize(); sample(); } };
    const stop = () => {
      dead = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      reduced.removeEventListener('change', stop);
      finish();
    };
    reduced.addEventListener('change', stop);
    window.addEventListener('resize', onResize);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(go);
    return stop;
  }, []);

  return (
    <span ref={rootRef} className={`${s.root} ${className ?? ''}`}>
      <span className={s.sr}>{FINAL}</span>
      <span className={s.stack} aria-hidden="true">
        {LINES.map((ln, li) => (
          <span key={li} data-line className={s.line}>
            {ln.split(' ').map((w, wi, all) => (
              <Fragment key={wi}>
                <span data-word className={s.word}>{w}</span>
                {wi < all.length - 1 ? ' ' : ''}
              </Fragment>
            ))}
          </span>
        ))}
      </span>
      <canvas ref={canvasRef} className={s.canvas} aria-hidden="true" />
    </span>
  );
}
