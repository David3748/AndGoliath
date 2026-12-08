import type { GetStaticProps, NextPage } from 'next';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSwipeable } from 'react-swipeable';
import { FaTimes, FaChevronLeft, FaChevronRight, FaMapMarkerAlt } from 'react-icons/fa';
import SiteFrame from '../components/site/SiteFrame';
import { FALL_PANELS } from '../components/fall/content';
import d from '../components/dusk/dusk.module.css';
import s from '../components/dusk/gallery.module.css';
import { galleryPhotos } from '../data/galleryPhotos';

interface Photo {
  id: string;
  blur: string;
  thumb: string;
  full: string;
  location: string;
}

const photos: Photo[] = galleryPhotos.map((photo, index) => ({
  id: String(index + 1),
  blur: `/gallery/blur/${photo.filename}`,
  thumb: `/gallery/thumb/${photo.filename}`,
  full: `/gallery/full/${photo.filename}`,
  location: photo.location,
}));

const ISSUE = FALL_PANELS.find((p) => p.id === 'gallery');
const pad = (n: number) => String(n).padStart(2, '0');

// Panel shapes for the comic page: portrait photos stand two rows tall, and every fourth
// landscape (from the second) becomes a splash panel.
type Shape = 'wide' | 'tall' | 'splash';
function shapes(aspects: number[]): Shape[] {
  let wides = 0;
  return aspects.map((a) => {
    if (a < 1) return 'tall';
    wides += 1;
    return wides % 4 === 2 ? 'splash' : 'wide';
  });
}
const SIZE: Record<Shape, [number, number]> = { wide: [1, 1], tall: [1, 2], splash: [2, 2] };

// Lay the panels out in cells (a cell is two grid columns by one row), first-fit like a comic
// letterer would, and hand back every hole left in the page so a drawn panel can fill it.
interface Slot { c: number; r: number; w: number; h: number }
function pack(list: Shape[], cols: number) {
  const used: boolean[][] = [];
  const free = (c: number, r: number, w: number, h: number) => {
    if (c + w > cols) return false;
    for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (used[y]?.[x]) return false;
    return true;
  };
  const take = (c: number, r: number, w: number, h: number) => {
    for (let y = r; y < r + h; y++) { used[y] = used[y] || []; for (let x = c; x < c + w; x++) used[y][x] = true; }
  };
  const slots: Slot[] = list.map((sh) => {
    const [w0, h] = SIZE[sh];
    const w = Math.min(w0, cols);
    for (let r = 0; ; r++) for (let c = 0; c + w <= cols; c++) if (free(c, r, w, h)) { take(c, r, w, h); return { c, r, w, h }; }
  });
  const rows = used.length;
  const holes: Slot[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (used[r]?.[c]) continue;
    let w = 1; while (c + w < cols && !used[r]?.[c + w]) w++;
    take(c, r, w, 1);
    const above = holes.find((h) => h.c === c && h.w === w && h.r + h.h === r);
    if (above) above.h += 1; else holes.push({ c, r, w, h: 1 });
  }
  return { slots, holes };
}
const place = (d6: Slot, d4: Slot) => ({
  ['--c6' as string]: `${d6.c * 2 + 1} / span ${d6.w * 2}`, ['--r6' as string]: `${d6.r + 1} / span ${d6.h}`,
  ['--c4' as string]: `${d4.c * 2 + 1} / span ${d4.w * 2}`, ['--r4' as string]: `${d4.r + 1} / span ${d4.h}`,
});

// One photo panel on the page
const Plate: React.FC<{ photo: Photo; index: number; shape: Shape; pos: React.CSSProperties; onOpen: () => void }> = ({ photo, index, shape, pos, onOpen }) => {
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => { if (ref.current?.complete) setLoaded(true); }, []);
  return (
    <button
      type="button"
      className={`${s.plate} ${s[shape]} ${loaded ? s.loaded : ''}`}
      style={{ ...pos, ['--tilt' as string]: `${[-0.6, 0.45, -0.3, 0.6, -0.45, 0.3][index % 6]}deg`, animationDelay: `${0.08 + index * 0.05}s` }}
      onClick={onOpen}
      aria-label={`Open photo ${index + 1} of ${photos.length}: ${photo.location}`}
    >
      <span className={s.frame}>
        <img
          ref={ref}
          src={photo.thumb}
          srcSet={`${photo.thumb} 800w, ${photo.full} 1600w`}
          sizes={shape === 'splash' ? '(max-width: 700px) 92vw, (max-width: 1100px) 92vw, 62vw' : '(max-width: 700px) 92vw, (max-width: 1100px) 46vw, 31vw'}
          alt={photo.location}
          loading={index < 6 ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
        />
        <span className={s.dots} aria-hidden />
      </span>
      <span className={s.tag}>
        <small>Plate {pad(index + 1)}</small>
        <span><FaMapMarkerAlt aria-hidden /> {photo.location}</span>
      </span>
    </button>
  );
};

// A drawn panel that closes the page's last row: the camera's flash, in the homepage's burst lettering.
const FlashPanel: React.FC<{ pos: React.CSSProperties; only4?: boolean; only6?: boolean }> = ({ pos, only4, only6 }) => (
  <div className={`${s.flash} ${only4 ? s.only4 : ''} ${only6 ? s.only6 : ''}`} style={pos} aria-hidden>
    <span className={s.flashRays} />
    <span className={`${d.sfx} ${s.flashBurst}`}>
      <svg viewBox="-110 -90 220 180">
        {[[-6, 5, '#8BE9FD'], [6, -4, '#FF79C6']].map(([x, y, c]) => (
          <polygon key={c as string} transform={`translate(${x} ${y})`} fill={c as string} opacity=".75" points={Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * Math.PI * 2, r = i % 2 ? 40 : 76 + ((i * 37) % 19); return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r * 0.78).toFixed(1)}`; }).join(' ')} />
        ))}
        <polygon fill="#F1FA8C" stroke="#0F111D" strokeWidth="5" strokeLinejoin="round" points={Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * Math.PI * 2, r = i % 2 ? 36 : 70 + ((i * 37) % 19); return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r * 0.78).toFixed(1)}`; }).join(' ')} />
      </svg>
      <b>{ISSUE?.sfx || 'KA-CHIK'}!</b>
    </span>
  </div>
);

// Lightbox image - shows a developing halftone, then the photo
const LightboxImage: React.FC<{
  src: string;
  alt: string;
}> = ({ src, alt }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setIsLoaded(!!ref.current?.complete);
  }, [src]);

  return (
    <div className={`${s.lbImage} ${isLoaded ? s.loaded : ''}`}>
      {!isLoaded && <div className={s.developing} aria-hidden />}
      <img ref={ref} src={src} alt={alt} onLoad={() => setIsLoaded(true)} />
    </div>
  );
};

interface GalleryProps { aspects: number[] }

const Gallery: NextPage<GalleryProps> = ({ aspects }) => {
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [kick, setKick] = useState(0);
  const lay = shapes(aspects);
  const p6 = pack(lay, 3), p4 = pack(lay, 2);
  const none: Slot = { c: 0, r: 0, w: 1, h: 1 };

  const open = (index: number) => { setSelectedIndex(index); setSelectedPhoto(photos[index]); setKick((k) => k + 1); };

  const navigatePhoto = useCallback((direction: number) => {
    const newIndex = (selectedIndex + direction + photos.length) % photos.length;
    setSelectedIndex(newIndex);
    setSelectedPhoto(photos[newIndex]);
    setKick((k) => k + 1);
  }, [selectedIndex]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!selectedPhoto) return;
    if (e.key === 'Escape') setSelectedPhoto(null);
    else if (e.key === 'ArrowRight') navigatePhoto(1);
    else if (e.key === 'ArrowLeft') navigatePhoto(-1);
  }, [selectedPhoto, navigatePhoto]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // hold the page still under the lightbox, and fetch the neighbours ahead of a swipe
  useEffect(() => {
    if (!selectedPhoto) return;
    const root = document.documentElement, prev = root.style.overflow;
    root.style.overflow = 'hidden';
    [1, -1].forEach((dir) => { const im = new Image(); im.src = photos[(selectedIndex + dir + photos.length) % photos.length].full; });
    return () => { root.style.overflow = prev; };
  }, [selectedPhoto, selectedIndex]);

  const swipe = useSwipeable({
    onSwipedLeft: () => navigatePhoto(1),
    onSwipedRight: () => navigatePhoto(-1),
    onSwipedDown: () => setSelectedPhoto(null),
    preventScrollOnSwipe: true,
    trackMouse: false,
  });

  return (
    <SiteFrame title="&Goliath | Gallery" sky={{ kind: 'skyline', mood: 'night' }}>
      <header className={`${d.cover} ${s.cover}`}>
        <div className={d.micro}>{ISSUE?.kicker}</div>
        <h1 className={d.title} data-text="Gallery">Gallery</h1>
        {ISSUE && <p className={d.dek}>{ISSUE.caption}</p>}
        <p className={s.count}>{pad(photos.length)} plates · {Array.from(new Set(photos.map((p) => p.location))).length} places</p>
      </header>

      <section className={s.wrap} aria-label="Photos"><div className={s.page}>
        {photos.map((photo, index) => (
          <Plate key={photo.id} photo={photo} index={index} shape={lay[index]} pos={place(p6.slots[index], p4.slots[index])} onOpen={() => open(index)} />
        ))}
        {p6.holes.map((h, i) => <FlashPanel key={`h6-${i}`} pos={place(h, none)} only6 />)}
        {p4.holes.map((h, i) => <FlashPanel key={`h4-${i}`} pos={place(none, h)} only4 />)}
      </div></section>

      {/* Lightbox */}
      {selectedPhoto && (
        <div
          className={s.lightbox}
          role="dialog"
          aria-modal="true"
          aria-label={selectedPhoto.location}
          onClick={() => setSelectedPhoto(null)}
          {...swipe}
        >
          <div className={s.lbPhoto} style={{ backgroundImage: `url(${selectedPhoto.thumb})` }} />
          <div className={s.lbFilter} />

          <button className={s.close} onClick={() => setSelectedPhoto(null)} aria-label="Close">
            Close <FaTimes aria-hidden />
          </button>

          <button className={`${s.navBtn} ${s.prev}`} onClick={(e) => { e.stopPropagation(); navigatePhoto(-1); }} aria-label="Previous photo">
            <FaChevronLeft aria-hidden />
          </button>
          <button className={`${s.navBtn} ${s.next}`} onClick={(e) => { e.stopPropagation(); navigatePhoto(1); }} aria-label="Next photo">
            <FaChevronRight aria-hidden />
          </button>

          <figure key={`${selectedPhoto.id}-${kick}`} className={s.lbFigure} onClick={(e) => e.stopPropagation()}>
            <LightboxImage src={selectedPhoto.full} alt={selectedPhoto.location} />
            <figcaption className={s.lbCaption}>
              <span className={s.lbLoc}><FaMapMarkerAlt aria-hidden /> {selectedPhoto.location}</span>
              <span className={s.lbCount}>
                {selectedIndex + 1} / {photos.length}
              </span>
            </figcaption>
          </figure>
        </div>
      )}
    </SiteFrame>
  );
};

// Each photo's shape, read from its JPEG header at build time, so the page lays out before any loads.
export const getStaticProps: GetStaticProps<GalleryProps> = async () => {
  const fs = await import('fs');
  const path = await import('path');
  const size = (file: string) => {
    try {
      const b = fs.readFileSync(file);
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        const len = b.readUInt16BE(i + 2);
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return b.readUInt16BE(i + 7) / b.readUInt16BE(i + 5);
        i += 2 + len;
      }
    } catch {}
    return 1.5;
  };
  const aspects = galleryPhotos.map((p) => size(path.join(process.cwd(), 'public', 'gallery', 'thumb', p.filename)));
  return { props: { aspects } };
};

export default Gallery;
