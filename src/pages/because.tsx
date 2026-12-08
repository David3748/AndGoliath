import type { NextPage } from 'next';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { galleryPhotos } from '../data/galleryPhotos';
import SiteFrame from '../components/site/SiteFrame';
import b from '../styles/ComicBecause.module.css';

const backgroundTextPhrase = "We're here because ";
const wordsPerLine = 10;
const lines = 30; // Reduced lines for performance

// Re-print one of David's gallery photos as a comic panel: a dot screen whose dots
// grow with the light, tinted into the site's dusk (deep violet → lavender → peach),
// with the cyan and pink plates slightly off register and a sprinkle of Ben-Day.
function printHalftone(canvas: HTMLCanvasElement, img: HTMLImageElement) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth, H = window.innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const cell = W < 700 ? 6.5 : 8;
  const cols = Math.ceil(W / cell) + 2, rows = Math.ceil(H / cell) + 2;
  // sample the photo with object-fit: cover
  const sc = document.createElement('canvas');
  sc.width = cols; sc.height = rows;
  const sx = sc.getContext('2d');
  if (!sx) return;
  const ar = img.width / img.height, vr = cols / rows;
  let dw = cols, dh = rows, ox = 0, oy = 0;
  if (ar > vr) { dw = rows * ar; ox = (cols - dw) / 2; } else { dh = cols / ar; oy = (rows - dh) / 2; }
  sx.imageSmoothingEnabled = true;
  sx.drawImage(img, ox, oy, dw, dh);
  const px = sx.getImageData(0, 0, cols, rows).data;

  // auto-levels: stretch the photo's 4th–96th percentile of light to the full range,
  // so a night shot and a bright beach both print with a full set of dots
  const hist = new Uint32Array(256);
  for (let i = 0; i < px.length; i += 4) hist[Math.round(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2])]++;
  const total = px.length / 4;
  let acc = 0, lo = 0, hi = 255;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= total * 0.04) { lo = v; break; } }
  acc = 0;
  for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= total * 0.04) { hi = v; break; } }
  const span = Math.max(40, hi - lo);

  // paper: the dusk the homepage falls through
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#15142a');
  g.addColorStop(0.6, '#241d44');
  g.addColorStop(1, '#2e2250');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const stops: [number, [number, number, number]][] = [
    [0, [38, 30, 76]], [0.35, [110, 86, 178]], [0.62, [179, 157, 255]], [0.82, [255, 178, 221]], [1, [255, 226, 180]],
  ];
  const tint = (L: number): [number, number, number] => {
    for (let i = 1; i < stops.length; i++) {
      if (L <= stops[i][0]) {
        const [a, ca] = stops[i - 1], [bb, cb] = stops[i];
        const t = (L - a) / (bb - a);
        return [ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t];
      }
    }
    return stops[stops.length - 1][1];
  };

  // the screen is rotated 22°, like a real halftone plate
  const ang = (22 * Math.PI) / 180, ca = Math.cos(ang), sa = Math.sin(ang);
  const cx = W / 2, cy = H / 2;
  const R = Math.hypot(W, H) / 2 + cell * 2;
  const plates: [string, number, number, number][] = [['rgba(139,233,253,0.38)', -1.6, 0.8, 1.04], ['rgba(255,121,198,0.34)', 1.6, -0.6, 1.02], ['', 0, 0, 1]];
  for (const [ink, dx, dy, k] of plates) {
    for (let v = -R; v < R; v += cell) {
      for (let u = -R; u < R; u += cell) {
        const x = cx + u * ca - v * sa, y = cy + u * sa + v * ca;
        if (x < -cell || y < -cell || x > W + cell || y > H + cell) continue;
        const i = (Math.min(rows - 1, Math.max(0, Math.floor(y / cell))) * cols + Math.min(cols - 1, Math.max(0, Math.floor(x / cell)))) * 4;
        const L = Math.min(1, Math.max(0, (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2] - lo) / span));
        // tone-map into a printable range so the dots never merge and the paper always shows
        const Lc = 0.06 + 0.84 * Math.pow(L, 1.15);
        const r = cell * 0.47 * Math.sqrt(Lc) * k;
        if (r < 0.35) continue;
        if (ink) ctx.fillStyle = ink;
        else {
          const [tr, tg, tb] = tint(Lc);
          // keep a little of the photo's own hue
          ctx.fillStyle = `rgb(${Math.round(tr * 0.82 + px[i] * 0.18)},${Math.round(tg * 0.82 + px[i + 1] * 0.18)},${Math.round(tb * 0.82 + px[i + 2] * 0.18)})`;
        }
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

const Because: NextPage = () => {
  const backgroundTextRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [wordPositions, setWordPositions] = useState< { x: number, y: number, index: number }[] >([]);
  const [mousePosition, setMousePosition] = useState< { x: number, y: number } | null >(null);
  const [printed, setPrinted] = useState(false);
  const pointerAt = useRef(0);

  useEffect(() => {
    const photo = galleryPhotos[Math.floor(Math.random() * galleryPhotos.length)];
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = `/gallery/thumb/${photo.filename}`;
    let raf = 0;
    const draw = () => {
      if (canvasRef.current) { printHalftone(canvasRef.current, img); setPrinted(true); }
    };
    img.onload = draw;
    let lastW = window.innerWidth;
    const onResize = () => {
      if (!img.complete || Math.abs(window.innerWidth - lastW) < 2) return;
      lastW = window.innerWidth;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    };
    window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('resize', onResize); cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => {
    const generateBackgroundText = () => {
      if (!backgroundTextRef.current) return;
      let text = "";
      for (let i = 0; i < lines; i++) {
        text += backgroundTextPhrase.repeat(wordsPerLine) + "\n";
      }
      // Create spans for each word for individual styling
      const words = text.split(/\s+/); // Split by spaces and newlines
      backgroundTextRef.current.innerHTML = words.map((word, index) => `<span key=${index} data-index=${index} style="opacity: 0; display: inline-block; margin-right: 5px; margin-bottom: 3px;">${word}</span>`).join(" ");

      // Calculate initial word positions after rendering
      setTimeout(() => { // Wait for rendering
        if (!backgroundTextRef.current) return;
        const spans = Array.from(backgroundTextRef.current.querySelectorAll('span'));
        const positions = spans.map((span, index) => {
          const rect = span.getBoundingClientRect();
          const sectionRect = sectionRef.current?.getBoundingClientRect();
          return {
            x: rect.left - (sectionRect?.left || 0) + rect.width / 2, // Center of word relative to section
            y: rect.top - (sectionRect?.top || 0) + rect.height / 2,  // Center of word relative to section
            index: parseInt(span.dataset.index || String(index), 10)
          };
        });
        setWordPositions(positions);
      }, 100); // Short delay to allow rendering
    };

    generateBackgroundText();
  }, []);

  // With no mouse (a phone, or a visitor who hasn't moved yet) a searchlight drifts
  // slowly over the words on its own, on twos.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0, last = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 1000 / 12) return;
      last = now;
      if (now - pointerAt.current < 2500) return;
      const el = sectionRef.current;
      if (!el) return;
      const t = (now - t0) / 1000;
      const w = el.clientWidth, h = el.clientHeight;
      setMousePosition({
        x: w * (0.5 + 0.36 * Math.sin(t * 0.23) * Math.cos(t * 0.07)),
        y: h * (0.5 + 0.34 * Math.sin(t * 0.17 + 1.3)),
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleMouseMove = (event: React.MouseEvent<HTMLElement>) => {
    const sectionElement = sectionRef.current;
    if (!sectionElement) return;
    pointerAt.current = performance.now();
    const sectionRect = sectionElement.getBoundingClientRect();
    setMousePosition({
      x: event.clientX - sectionRect.left, // Mouse X relative to section
      y: event.clientY - sectionRect.top   // Mouse Y relative to section
    });
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLElement>) => {
    const sectionElement = sectionRef.current;
    const touch = event.touches[0];
    if (!sectionElement || !touch) return;
    pointerAt.current = performance.now();
    const sectionRect = sectionElement.getBoundingClientRect();
    setMousePosition({ x: touch.clientX - sectionRect.left, y: touch.clientY - sectionRect.top });
  };

  useEffect(() => {
    if (!backgroundTextRef.current || !mousePosition) return;
    const spans = backgroundTextRef.current.querySelectorAll('span');
    spans.forEach((span, index) => {
      const wordPos = wordPositions[index]?.index === index ? wordPositions[index] : wordPositions.find(pos => pos.index === index);
      if (!wordPos) return;

      const distance = Math.sqrt(
        (mousePosition.x - wordPos.x) ** 2 + (mousePosition.y - wordPos.y) ** 2
      );

      const maxDistance = 150; // Radius of visibility
      let opacity = 0;
      if (distance < maxDistance) {
        opacity = 1 - (distance / maxDistance); // Closer is more opaque
      }

      // held steps rather than a smooth ramp, like ink coming through in passes
      span.style.opacity = String(Math.round(opacity * 5) / 5);
    });
    if (sectionRef.current) {
      sectionRef.current.style.setProperty('--lx', `${mousePosition.x}px`);
      sectionRef.current.style.setProperty('--ly', `${mousePosition.y}px`);
    }
  }, [mousePosition, wordPositions]);


  const handleMouseLeave = () => {
    setMousePosition(null); // Reset mouse position to hide all
    pointerAt.current = 0;
    if (backgroundTextRef.current) {
      const spans = backgroundTextRef.current.querySelectorAll('span');
      spans.forEach(span => {
        span.style.opacity = '0'; // Hide all words on mouse leave
      });
    }
  };


  return (
    <SiteFrame
      title="&Goliath | Because"
      bare
      sky={{ kind: 'custom', node: <div className={b.world} aria-hidden><canvas ref={canvasRef} className={`${b.print} ${printed ? b.printed : ''}`} /><div className={b.grain} /><div className={b.vignette} /></div> }}
      mainClassName={b.main}
    >
      <section
        className={b.section}
        ref={sectionRef}
        onMouseMove={handleMouseMove} // Track mouse move
        onMouseLeave={handleMouseLeave}
        onTouchStart={handleTouchMove}
        onTouchMove={handleTouchMove}
      >
        <div className={b.light} aria-hidden />
        <div
          ref={backgroundTextRef}
          className={b.words}
        >
          {/* Text will be dynamically generated here */}
        </div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, ease: (t: number) => Math.round(t * 6) / 6 }}
          className={b.caption}
        >
          <h1 className={b.title}>
            We&apos;re here <Link href="/" className={b.because}>because</Link>
          </h1>
        </motion.div>
      </section>
    </SiteFrame>
  );
};

export default Because;
