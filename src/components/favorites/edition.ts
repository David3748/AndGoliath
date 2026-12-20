import { useEffect, useState } from 'react';
import { entries } from '../../data/illustrations';
import { shuffle } from './reader';
import type { plates } from './registry';

export type Plate = (typeof plates)[string];
const original = entries.map((_, i) => i);
let shuffled: number[] | undefined;

// Share one order across the reader and gallery for this document's lifetime.
// The server and the first hydration pass use the same deterministic markup.
export function useEdition() {
  const [order, setOrder] = useState(original);
  const [art, setArt] = useState<typeof plates>({});
  useEffect(() => {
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
  return { order, art, ready: order !== original };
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
  if (url.href === location.href) return;
  const as = url.pathname + url.search + url.hash;
  history.replaceState({ ...history.state, as }, '', as);
}
