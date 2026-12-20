import { useEffect, useRef, type CSSProperties } from 'react';
import { draw } from './draw';
import type { Plate, Theme } from './edition';
import f from '../../styles/ComicFavorites.module.css';

export function inks(theme: Theme) {
  return {
    '--stock': theme.paper,
    '--print': theme.ink,
    '--sub': theme.ink2,
    '--spot': theme.acc,
    '--wash': theme.acc2,
    '--letter': theme.title,
  } as CSSProperties;
}

interface Props {
  plate?: Plate;
  theme: Theme;
  index: number;
  preview?: boolean;
  centered?: boolean;
}

export default function Illustration({ plate, theme, index, preview, centered }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const face = useRef(0);
  useEffect(() => {
    const el = container.current;
    if (!el || !plate) return;
    const pages = el.querySelectorAll('canvas');
    const observer = new ResizeObserver(
      ([
        {
          contentRect: { width, height },
        },
      ]) => {
        if (!width || !height) return;
        const next = preview ? 0 : 1 - face.current;
        const dpr = Math.min(2, Math.max(1, window.devicePixelRatio), (preview ? 900 : 3200) / width);
        const portrait = centered || (!preview && matchMedia('(max-aspect-ratio: 1/1)').matches);
        draw(pages[next], plate, theme, index, width, height, portrait, dpr);
        pages[face.current].removeAttribute('data-active');
        pages[next].setAttribute('data-active', '');
        face.current = next;
      },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [plate, theme, index, preview, centered]);

  return (
    <div ref={container} className={f.illustration} aria-hidden>
      <canvas />
      {!preview && <canvas />}
    </div>
  );
}
