import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { entries } from '../../data/illustrations';
import SiteFrame from '../../components/site/SiteFrame';
import { bookmark, hashIndex, useEdition, type Plate } from '../../components/favorites/edition';
import { draw } from '../../components/favorites/draw';
import ThemeToggle from '../../components/favorites/ThemeToggle';
import f from '../../styles/ComicFavorites.module.css';

function Print({
  index,
  plate,
  theme,
}: {
  index: number;
  plate?: Plate;
  theme: ReturnType<typeof useEdition>['theme'];
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !plate) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) draw(canvas, plate, theme, index, 800, 680, true, 1);
        else canvas.width = canvas.height = 1;
      },
      { rootMargin: '350px' },
    );
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [index, plate, theme]);
  return <canvas ref={ref} className={f.print} aria-hidden />;
}

export default function Illustrations() {
  const { art, order, ready, theme, toggleTheme } = useEdition();
  const [index, setIndex] = useState(0);
  const id = entries[order[index]].id;

  useEffect(() => {
    if (!ready) return;
    const follow = () => {
      const next = hashIndex(order);
      setIndex(next);
      if (location.hash) document.getElementById(entries[order[next]].id)?.scrollIntoView();
    };
    follow();
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, [ready, order]);

  return (
    <SiteFrame title="&Goliath | Illustrations" sky={{ kind: 'custom', node: null }} className={f.page}>
      <div className={f.comparisons} data-theme={theme.key}>
        <h1>Illustrations</h1>
        <div className={f.options}>
          <Link href={'/favorites?theme=' + theme.key + '#' + id}>← Favorites</Link>
          <select
            aria-label="Favorite"
            value={index}
            onChange={(event) => {
              const next = Number(event.target.value);
              const slug = entries[order[next]].id;
              setIndex(next);
              document.getElementById(slug)?.scrollIntoView();
              bookmark(slug);
            }}
          >
            {order.map((source, i) => (
              <option key={source} value={i}>
                {entries[source].title} · {entries[source].kind}
              </option>
            ))}
          </select>
          <ThemeToggle theme={theme.key} toggle={toggleTheme} />
        </div>
        <div className={f.samples}>
          {order.map((source) => {
            const entry = entries[source];
            return (
              <Link id={entry.id} key={entry.id} href={'/favorites?theme=' + theme.key + '#' + entry.id}>
                <Print theme={theme} index={source} plate={art[entry.id]} />
                {entry.title}
                {entry.by && <em>{entry.by}</em>}
              </Link>
            );
          })}
        </div>
      </div>
    </SiteFrame>
  );
}
