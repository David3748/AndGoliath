import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { entries } from '../../data/illustrations';
import SiteFrame from '../site/SiteFrame';
import { bookmark, hashIndex, themes, useEdition, type Plate, type Theme } from './edition';
import Illustration, { inks } from './Illustration';
import ThemePicker from './ThemePicker';
import f from '../../styles/ComicFavorites.module.css';

interface PreviewProps {
  index: number;
  theme: Theme;
  plate?: Plate;
  gallery?: boolean;
}

function Preview({ index, theme, plate, gallery }: PreviewProps) {
  const box = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: '350px',
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  return (
    <span ref={box} className={gallery ? f.print : f.sample} style={inks(theme)} data-theme={theme.key}>
      {visible && <Illustration preview centered={gallery} plate={plate} theme={theme} index={index} />}
      {!gallery && <span>{entries[index].title}</span>}
    </span>
  );
}

export default function Comparisons({ gallery = false }: { gallery?: boolean }) {
  const { art, theme, chooseTheme } = useEdition();
  const [index, setIndex] = useState(0);
  const heading = gallery ? 'Illustrations' : 'Compare themes';

  useEffect(() => {
    const follow = () => {
      const next = hashIndex();
      setIndex(next);
      if (gallery && location.hash) document.getElementById(entries[next].id)?.scrollIntoView();
    };
    follow();
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, [gallery]);

  function apply(choice: Theme) {
    chooseTheme(choice);
    bookmark(index, choice);
  }
  const id = entries[index].id;
  return (
    <SiteFrame title={'&Goliath | ' + heading} sky={{ kind: 'custom', node: null }} className={f.page}>
      <div className={f.comparisons}>
        <div className={f.actions}>
          <Link href={'/favorites#' + id}>← Favorites</Link>
          <Link href={'/favorites/' + (gallery ? 'themes' : 'compare') + '#' + id}>
            {gallery ? 'Compare themes' : 'Illustrations'}
          </Link>
        </div>
        <h1>{heading}</h1>
        <div className={f.options}>
          <Link href={'/favorites#' + id} aria-label="Back to illustrated favorites">
            ←
          </Link>
          <select
            aria-label="Favorite"
            value={index}
            onChange={(event) => {
              const next = Number(event.target.value);
              setIndex(next);
              if (gallery) document.getElementById(entries[next].id)?.scrollIntoView();
              bookmark(next);
            }}
          >
            {entries.map((item, i) => (
              <option key={item.id} value={i}>
                {item.title} · {item.kind}
              </option>
            ))}
          </select>
          {gallery && <ThemePicker entry={id} theme={theme} onSelect={apply} />}
        </div>
        <div className={f.samples}>
          {gallery
            ? entries.map((entry, i) => (
                <Link id={entry.id} key={entry.id} href={'/favorites#' + entry.id}>
                  <Preview gallery index={i} theme={theme} plate={art[entry.id]} />
                  {entry.title}
                  {entry.by && <em>{entry.by}</em>}
                </Link>
              ))
            : themes.map((ink) => (
                <button key={ink.key} aria-pressed={theme === ink} onClick={() => apply(ink)}>
                  <Preview index={index} theme={ink} plate={art[id]} />
                  {ink.label}
                </button>
              ))}
        </div>
      </div>
    </SiteFrame>
  );
}
