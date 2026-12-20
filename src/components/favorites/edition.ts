import { useEffect, useState } from 'react';
import { entries } from '../../data/illustrations';
import { shuffle } from './reader';
import type { plates } from './registry';
import paper from './theme.json';

const dracula = {
  ...paper,
  key: 'dracula',
  paper: '#0f111d',
  ink: '#f8f8f2',
  ink2: '#c9baff',
  acc: '#ff79c6',
  acc2: '#8be9fd',
  fill: 'rgba(15,17,29,.96)',
  glass: 'rgba(15,17,29,.82)',
};

function readTheme() {
  const key = new URLSearchParams(location.search).get('theme');
  if (key) return key === paper.key ? paper : dracula;
  try {
    return JSON.parse(localStorage.getItem('im.theme') ?? 'null') === paper.key ? paper : dracula;
  } catch {
    return dracula;
  }
}

export type Plate = (typeof plates)[string];
const original = entries.map((_, i) => i);
let shuffled: number[] | undefined;

// Share one order across the reader and gallery for this document's lifetime.
// The server and the first hydration pass use the same deterministic markup.
export function useEdition() {
  const [theme, setTheme] = useState(dracula);
  const [order, setOrder] = useState(original);
  const [art, setArt] = useState<typeof plates>({});
  useEffect(() => {
    setTheme(readTheme());
    let mounted = true;
    shuffled ??= shuffle(entries.length);
    setOrder(shuffled);
    import('./plates').then((module) => {
      if (mounted) setArt(module.plates);
    });
    return () => {
      mounted = false;
    };
  }, []);
  function toggleTheme() {
    const next = theme === paper ? dracula : paper;
    setTheme(next);
    try {
      localStorage.setItem('im.theme', JSON.stringify(next.key));
    } catch {
      // The URL also carries the choice when storage is unavailable.
    }
    const url = new URL(location.href);
    url.searchParams.set('theme', next.key);
    replaceUrl(url);
  }

  return { order, art, ready: order !== original, theme, toggleTheme };
}

export function hashIndex(order: number[]) {
  return Math.max(
    0,
    order.findIndex((i) => '#' + entries[i].id === location.hash),
  );
}

export function bookmark(id: string) {
  const url = new URL(location.href);
  url.hash = id;
  replaceUrl(url);
}

function replaceUrl(url: URL) {
  if (url.href === location.href) return;
  const as = url.pathname + url.search + url.hash;
  history.replaceState({ ...history.state, as }, '', as);
}
