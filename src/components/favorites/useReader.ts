import { useEffect, useRef, useState } from 'react';
import { entries } from '../../data/illustrations';
import { bookmark, hashIndex, useEdition } from './edition';
import { draw } from './draw';
import { follow } from './reader';

const last = entries.length - 1;
const clamp = (index: number) => Math.min(last, Math.max(0, index));

export function useReader() {
  const { order, art, ready, theme, toggleTheme } = useEdition();
  const rail = useRef<HTMLDivElement>(null);
  const spread = useRef<HTMLDivElement>(null);
  const illustration = useRef<HTMLDivElement>(null);
  const stride = useRef(0);
  const [active, setActive] = useState(0);

  function go(index: number) {
    const target = clamp(index);
    window.scrollTo(0, target * stride.current);
    bookmark(entries[order[target]].id);
  }

  useEffect(() => {
    const track = rail.current;
    const reader = track?.firstElementChild;
    const page = spread.current;
    const box = illustration.current;
    if (!track || !reader || !page || !box || !ready) return;
    const layers = box.querySelectorAll('canvas');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const portrait = window.matchMedia('(max-aspect-ratio: 1/1)');
    const path = location.pathname;
    let width = box.clientWidth;
    let height = box.clientHeight;
    let frame = 0;
    let timer = 0;
    let previousTime = 0;
    let position = 0;
    let visible = -1;
    const read = () => clamp(window.scrollY / stride.current);

    // Only adjacent drawings are live. Their animation phase is based on
    // the original entry index so shuffling never changes the selected scene.
    function paint(index: number) {
      const canvas = layers[index % 2];
      const offset = position - index;
      const distance = Math.abs(offset);
      const source = order[index];
      const plate = index <= last && art[entries[source].id];
      if (!plate || distance >= 0.78) {
        canvas.style.opacity = '0';
        return;
      }
      const density = Math.min(2, devicePixelRatio, 2600 / width);
      draw(canvas, plate, theme, source, width, height, portrait.matches, density, source + offset);
      // Fade residual ink that some drawings keep even when nearly off-page.
      const opacity = Math.min(1, (0.78 - distance) / 0.56);
      canvas.style.opacity = String(opacity * opacity * (3 - 2 * opacity));
    }

    const tick = (now: number) => {
      frame = 0;
      const target = reduced.matches ? Math.round(read()) : read();
      const elapsed = previousTime ? now - previousTime : 1000 / 60;
      position = reduced.matches ? target : follow(position, target, elapsed);
      const nearest = Math.round(position);
      if (visible !== nearest) {
        visible = nearest;
        setActive(nearest);
      }
      page.style.setProperty('--progress', String(position));
      page.style.setProperty('--edge-shift', String(Math.max(0, position - last + 1) - Math.max(0, 1 - position)));
      paint(Math.floor(position));
      paint(Math.floor(position) + 1);
      previousTime = position === target ? 0 : now;
      if (position !== target) frame = requestAnimationFrame(tick);
    };

    const request = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const seek = () => {
      position = hashIndex(order);
      window.scrollTo(0, position * stride.current);
      request();
    };
    const resize = () => {
      const next = (track.offsetHeight - reader.clientHeight) / last;
      if (next <= 0 || location.pathname !== path) return;
      width = box.clientWidth;
      height = box.clientHeight;
      if (!stride.current) {
        stride.current = next;
        seek();
      } else if (next !== stride.current) {
        const index = read();
        stride.current = next;
        window.scrollTo(0, index * next);
      }
      request();
    };
    const scroll = () => {
      request();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (location.pathname === path) bookmark(entries[order[Math.round(read())]].id);
      }, 160);
    };
    resize();
    position = read();
    const observer = new ResizeObserver(resize);
    observer.observe(track);
    observer.observe(box);
    reduced.addEventListener('change', request);
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('hashchange', seek);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      observer.disconnect();
      reduced.removeEventListener('change', request);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('hashchange', seek);
    };
  }, [ready, order, art, theme]);

  return { rail, spread, illustration, active, order, go, theme, toggleTheme };
}
