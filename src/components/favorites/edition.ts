import { useEffect, useState } from 'react';
import { entries } from '../../data/illustrations';
import themes from './themes.json';
import type { plates } from './registry';

export { themes };
export type Theme = (typeof themes)[number];
export type Plate = (typeof plates)[string];

function readTheme() {
  try {
    return JSON.parse(localStorage.getItem('im.theme') ?? 'null');
  } catch {
    return null;
  }
}

function saveTheme(value: string) {
  try {
    localStorage.setItem('im.theme', JSON.stringify(value));
  } catch {
    // Private browsing may only allow choices for the life of this page.
  }
}

export function hashIndex() {
  return Math.max(
    0,
    entries.findIndex((entry) => '#' + entry.id === location.hash),
  );
}

export function bookmark(index: number, theme?: Theme) {
  const url = new URL(location.href);
  if (theme) url.searchParams.set('theme', theme.key);
  url.hash = entries[index].id;
  // Keep the Pages router's key and route intact for Back/Forward navigation.
  const as = url.pathname + url.search + url.hash;
  history.replaceState({ ...history.state, as }, '', as);
}

export function useEdition() {
  const [art, setArt] = useState<typeof plates>({});
  const [theme, setTheme] = useState(themes[0]);

  useEffect(() => {
    let mounted = true;
    const load = () => {
      const query = new URLSearchParams(location.search).get('theme');
      const saved = readTheme();
      setTheme(themes.find((t) => t.key === query) ?? themes.find((t) => t.key === saved) ?? themes[0]);
    };
    load();
    import('./plates').then((module) => {
      if (mounted) setArt(module.plates);
    });
    window.addEventListener('pageshow', load);
    return () => {
      mounted = false;
      window.removeEventListener('pageshow', load);
    };
  }, []);

  function chooseTheme(next: Theme) {
    saveTheme(next.key);
    setTheme(next);
  }

  return { art, theme, chooseTheme };
}
