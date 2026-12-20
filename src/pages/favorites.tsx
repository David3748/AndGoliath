import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, type CSSProperties } from 'react';
import SiteFrame from '../components/site/SiteFrame';
import PetalSong from '../components/comic/PetalSong';
import ThemeToggle from '../components/favorites/ThemeToggle';
import { useReader } from '../components/favorites/useReader';
import { entries, type Entry } from '../data/illustrations';
import f from '../styles/ComicFavorites.module.css';

const petals = [
  { d: 'M12 22 C6 22 2 11 11 3 Q12 6 13 3 C22 11 18 22 12 22Z' },
  { d: 'M14 22 C7 22 4 10 13 3 Q14 6 15 3 C21 10 19 22 14 22Z' },
  { d: 'M12 20 C8 20 5 13 12 5 C19 13 16 20 12 20Z' },
];
const fills = ['#ffb7cf', '#ffd2e1', '#ff9ec1', '#ffe8f0'];
const last = entries.length - 1;
const number = (n: number) => String(n).padStart(2, '0');

function Credit({ entry }: { entry: Entry }) {
  return (
    <span className={f.credit}>
      {entry.by && <em>{entry.by}</em>}
      <span>{entry.kind}</span>
    </span>
  );
}

function Lettering({ active, order, go }: { active: number; order: number[]; go: (n: number) => void }) {
  const start = Math.max(0, active - 3);
  return (
    <div className={f.lettering}>
      {order.slice(start, active + 4).map((source, offset) => {
        const entry = entries[source];
        const index = start + offset;
        const distance = index - active;
        const current = distance === 0;
        const length = entry.title.length;
        const style = {
          '--position': index,
          '--size': length > 35 ? 0.54 : length > 25 ? 0.65 : length > 18 ? 0.81 : 1,
        } as CSSProperties;
        const title = <span className={f.name}>{entry.title}</span>;
        return (
          <div
            key={entry.id}
            className={f.row}
            style={style}
            data-distance={Math.abs(distance)}
            aria-hidden={!current}
          >
            <span className={f.numeral} aria-hidden>
              {number(index + 1)}
            </span>
            {current ? (
              <div aria-live="polite" aria-atomic="true">
                <h2>
                  {entry.links.length ? (
                    <a href={entry.links[0]} target="_blank" rel="noopener noreferrer">
                      {title}
                      <span className={f.external}>↗</span>
                    </a>
                  ) : (
                    title
                  )}
                </h2>
                <Credit entry={entry} />
                {entry.links.slice(1).map((url) => (
                  <a key={url} className={f.alt} href={url} target="_blank" rel="noopener noreferrer">
                    Second recording ↗
                  </a>
                ))}
              </div>
            ) : (
              <button onClick={() => go(index)} tabIndex={-1}>
                {title}
                <Credit entry={entry} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function Favorites() {
  const router = useRouter();
  const { rail, spread, illustration, active, order, go, theme, toggleTheme } = useReader();
  const entry = entries[order[active]];

  useEffect(() => {
    const navigate = (event: KeyboardEvent) => {
      if (
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        (event.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]') ||
        document.getElementById('site-index')
      )
        return;
      const key = event.key;
      if (['ArrowDown', 'PageDown', 'j'].includes(key)) go(active + 1);
      else if (['ArrowUp', 'PageUp', 'k'].includes(key)) go(active - 1);
      else if (key === 'Home') go(0);
      else if (key === 'End') go(last);
      else if (key === 'o' && entry.links.length) window.open(entry.links[0], '_blank', 'noopener,noreferrer');
      else if (key === 'i') router.push('/favorites/all');
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', navigate);
    return () => window.removeEventListener('keydown', navigate);
  });

  return (
    <SiteFrame
      title="&Goliath | My Favorite Things"
      sky={{ kind: 'custom', node: null }}
      className={f.page}
      mainClassName={f.main}
    >
      <div ref={rail} className={f.rail} style={{ '--steps': last } as CSSProperties}>
        <div className={f.reader}>
          <div className={f.hero}>
            <h1 className={f.title}>
              <PetalSong fills={fills} shapes={petals} />
            </h1>
            <div className={f.tools}>
              <ThemeToggle theme={theme.key} toggle={toggleTheme} />
              <Link
                className={f.tool}
                href="/favorites/all"
                title="All favorites (I)"
                aria-label="Index of all favorites"
              >
                <svg width="18" height="16" viewBox="0 0 18 16" aria-hidden>
                  <path d="M1 3h2m3 0h11M1 8h2m3 0h11M1 13h2m3 0h11" />
                </svg>
                Index
              </Link>
            </div>
          </div>
          <section className={f.sheet} data-theme={theme.key} aria-label="Illustrated favorites">
            <div ref={spread} className={f.spread}>
              <div className={f.illustration} ref={illustration} aria-hidden>
                <canvas />
                <canvas />
              </div>
              <Lettering active={active} order={order} go={go} />
            </div>
            <div className={f.controls}>
              <div className={f.navigation}>
                <button aria-label="Previous favorite" disabled={!active} onClick={() => go(active - 1)}>
                  ↑
                </button>
                <span>
                  {number(active + 1)} <em>/</em> {entries.length}
                </span>
                <button aria-label="Next favorite" disabled={active === last} onClick={() => go(active + 1)}>
                  ↓
                </button>
                <small>Scroll to browse</small>
              </div>
              <Link className={f.galleryLink} href={'/favorites/compare?theme=' + theme.key + '#' + entry.id}>
                <svg width="17" height="17" viewBox="0 0 17 17" aria-hidden>
                  <path d="M1 1h6v6H1zM10 1h6v6h-6zM1 10h6v6H1zM10 10h6v6h-6z" />
                </svg>
                Illustrations
              </Link>
            </div>
          </section>
        </div>
      </div>
    </SiteFrame>
  );
}
