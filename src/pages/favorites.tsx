import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import SiteFrame from '../components/site/SiteFrame';
import PetalSong from '../components/comic/PetalSong';
import Illustration, { inks } from '../components/favorites/Illustration';
import ThemePicker from '../components/favorites/ThemePicker';
import { bookmark, hashIndex, themes, useEdition, type Theme } from '../components/favorites/edition';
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

function Lettering({ active, go }: { active: number; go: (n: number) => void }) {
  const start = Math.max(0, active - 3);
  return (
    <div className={f.lettering} data-first={active === 0} data-last={active === last}>
      {entries.slice(start, active + 4).map((entry, offset) => {
        const index = start + offset;
        const distance = index - active;
        const current = distance === 0;
        const length = entry.title.length;
        const style = {
          '--position': distance,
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
  const rail = useRef<HTMLDivElement>(null);
  const stride = useRef(1);
  const [active, setActive] = useState(0);
  const { art, selected, theme, chooseTheme, choosePlate } = useEdition();
  const entry = entries[active];
  const plate = selected(entry.id);

  function go(index: number) {
    const target = Math.min(last, Math.max(0, index));
    window.scrollTo(0, target * stride.current);
    setActive(target);
    bookmark(target);
  }

  function changeTheme(choice: Theme) {
    chooseTheme(choice);
    bookmark(active, choice);
  }

  useEffect(() => {
    const track = rail.current;
    const reader = track?.firstElementChild;
    if (!track || !reader || !router.isReady) return;
    const path = location.pathname;
    let frame = 0;
    let timer = 0;
    const read = () => Math.min(last, Math.max(0, Math.round(window.scrollY / stride.current)));
    const resize = () => {
      const index = read();
      // The stride uses svh so collapsing mobile toolbars don't move the selection.
      const next = (track.offsetHeight - reader.clientHeight) / last;
      if (next <= 0 || next === stride.current || location.pathname !== path) return;
      const initial = stride.current === 1;
      stride.current = next;
      if (initial && !location.hash) setActive(read());
      else go(initial ? hashIndex() : index);
    };
    const onScroll = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          setActive(read());
        });
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (location.pathname === path) bookmark(read());
      }, 160);
    };
    const onHash = () => go(hashIndex());
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(track);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('hashchange', onHash);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('hashchange', onHash);
    };
  }, [router.isReady]);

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
      else if (key === 't') changeTheme(themes[(themes.indexOf(theme) + 1) % themes.length]);
      else if (/^[1-3]$/.test(key)) {
        const choice = art[entry.id]?.[Number(key) - 1];
        if (choice) choosePlate(entry.id, choice);
      } else return;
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
              <ThemePicker theme={theme} entry={entry.id} onSelect={changeTheme} />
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
          <section
            className={f.sheet}
            style={inks(theme)}
            data-theme={theme.key}
            aria-label="Illustrated favorites"
          >
            <div className={f.spread}>
              <Illustration plate={plate} theme={theme} index={active} />
              <Lettering active={active} go={go} />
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
              <div className={f.variants} role="group" aria-label="Background">
                {art[entry.id]?.map((option, i) => (
                  <button
                    key={option.id}
                    aria-pressed={option === plate}
                    title={option.label}
                    aria-label={option.label}
                    onClick={() => choosePlate(entry.id, option)}
                  >
                    <b>{i + 1}</b>
                    <span>{option.label}</span>
                  </button>
                ))}
                <Link
                  href={'/favorites/compare#' + entry.id}
                  title="Compare backgrounds"
                  aria-label="Compare backgrounds"
                >
                  <svg width="17" height="17" viewBox="0 0 17 17" aria-hidden>
                    <path d="M1 1h6v6H1zM10 1h6v6h-6zM1 10h6v6H1zM10 10h6v6h-6z" />
                  </svg>
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </SiteFrame>
  );
}
