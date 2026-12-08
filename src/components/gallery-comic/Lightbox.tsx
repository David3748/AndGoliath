import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSwipeable } from 'react-swipeable';
import { FaTimes, FaChevronLeft, FaChevronRight, FaMapMarkerAlt } from 'react-icons/fa';
import { PHOTOS, pad } from './data';
import s from './lightbox.module.css';

// Clicking a printed panel opens the photo as it came out of the camera: full colour, full
// resolution, no halftone, line art or colour offset. Only the frame around it is comic.
export type LbVariant = 'page' | 'news' | 'verse' | 'quiet';

export function useLightbox() {
  const [at, setAt] = useState<number | null>(null);
  return { at, open: (i: number) => setAt(i), close: () => setAt(null), go: (d: number) => setAt((v) => (v === null ? v : (v + d + PHOTOS.length) % PHOTOS.length)) };
}

export default function Lightbox({ at, close, go, variant }: { at: number | null; close: () => void; go: (d: number) => void; variant: LbVariant }) {
  const photo = at === null ? null : PHOTOS[at];
  const [loaded, setLoaded] = useState(false);
  const img = useRef<HTMLImageElement>(null);

  useEffect(() => { setLoaded(!!img.current?.complete && !!img.current?.naturalWidth); }, [at]);

  const onKey = useCallback((e: KeyboardEvent) => {
    if (at === null) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === 'ArrowLeft') go(-1);
  }, [at, close, go]);
  useEffect(() => { window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey); }, [onKey]);

  useEffect(() => {
    if (at === null) return;
    const root = document.documentElement, prev = root.style.overflow;
    root.style.overflow = 'hidden';
    [1, -1].forEach((d) => { const im = new Image(); im.src = PHOTOS[(at + d + PHOTOS.length) % PHOTOS.length].full; });
    return () => { root.style.overflow = prev; };
  }, [at]);

  const swipe = useSwipeable({ onSwipedLeft: () => go(1), onSwipedRight: () => go(-1), onSwipedDown: close, preventScrollOnSwipe: true, trackMouse: false });

  if (!photo || typeof document === 'undefined') return null;
  // portalled to the body, so it sits over the site's fixed top bar
  return createPortal(
    <div className={`${s.lb} ${s[variant]}`} role="dialog" aria-modal="true" aria-label={`${photo.location}, original photo`} onClick={close} {...swipe}>
      <div className={s.back} style={{ backgroundImage: `url(${photo.thumb})` }} aria-hidden />
      <div className={s.screen} aria-hidden />
      <button className={s.close} onClick={close} aria-label="Close">Close <FaTimes aria-hidden /></button>
      <button className={`${s.nav} ${s.prev}`} onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="Previous photo"><FaChevronLeft aria-hidden /></button>
      <button className={`${s.nav} ${s.next}`} onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="Next photo"><FaChevronRight aria-hidden /></button>

      <figure key={photo.id} className={s.fig} onClick={(e) => e.stopPropagation()}>
        <div className={`${s.shot} ${loaded ? s.on : ''}`}>
          {!loaded && <span className={s.wait} aria-hidden />}
          <img ref={img} src={photo.full} alt={photo.location} onLoad={() => setLoaded(true)} />
        </div>
        <figcaption className={s.cap}>
          <span className={s.loc}><FaMapMarkerAlt aria-hidden /> {photo.location}</span>
          <span className={s.meta}><em>Original photo</em> · {pad(photo.i + 1)} / {pad(PHOTOS.length)}</span>
        </figcaption>
      </figure>
    </div>,
    document.body,
  );
}
