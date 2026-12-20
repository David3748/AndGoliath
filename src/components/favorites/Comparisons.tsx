import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { entries } from '../../data/illustrations';
import SiteFrame from '../site/SiteFrame';
import { bookmark, hashIndex, themes, useEdition, type Theme } from './edition';
import Illustration, { inks } from './Illustration';
import ThemePicker from './ThemePicker';
import f from '../../styles/ComicFavorites.module.css';

interface Props {
  backgrounds?: boolean;
}

function useVisible() {
  const row = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!row.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: '350px',
    });
    observer.observe(row.current);
    return () => observer.disconnect();
  }, []);
  return { row, visible };
}

interface RowProps extends Props {
  index: number;
  edition: ReturnType<typeof useEdition>;
  select: (index: number) => void;
}

function ComparisonRow({ index, edition, backgrounds, select }: RowProps) {
  const { row, visible } = useVisible();
  const { theme, art, selected, choosePlate, chooseTheme } = edition;
  const entry = entries[index];
  const current = selected(entry.id);
  const options = backgrounds
    ? (art[entry.id]?.map((plate) => ({ plate, ink: theme })) ?? [])
    : themes.map((ink) => ({ plate: current, ink }));

  return (
    <section ref={row} id={entry.id} className={f.group}>
      <h2>
        <Link href={'/favorites#' + entry.id}>{entry.title} ↗</Link>
        <em>{entry.by}</em>
      </h2>
      <div className={f.samples}>
        {options.map(({ plate, ink }, i) => (
          <button
            key={backgrounds ? plate?.id : ink.key}
            style={inks(ink)}
            aria-pressed={backgrounds ? current === plate : theme === ink}
            onClick={() => {
              if (backgrounds && plate) choosePlate(entry.id, plate);
              else chooseTheme(ink);
              select(index);
              bookmark(index, ink);
            }}
          >
            <span className={f.sample} data-theme={ink.key}>
              {visible && <Illustration preview plate={plate} theme={ink} index={index} />}
              <span>{entry.title}</span>
            </span>
            {backgrounds ? i + 1 + ' · ' + plate?.label : ink.label}
          </button>
        ))}
      </div>
    </section>
  );
}

export default function Comparisons({ backgrounds }: Props) {
  const edition = useEdition();
  const [index, setIndex] = useState(0);
  const heading = backgrounds ? 'Compare backgrounds' : 'Compare themes';

  const jump = (next: number) => {
    setIndex(next);
    if (backgrounds) document.getElementById(entries[next].id)?.scrollIntoView();
  };
  useEffect(() => {
    if (!edition.art[entries[0].id]) return;
    const follow = () => jump(hashIndex());
    if (location.hash) follow();
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, [edition.art]);

  const apply = (theme: Theme) => {
    edition.chooseTheme(theme);
    bookmark(index, theme);
  };
  const id = entries[index].id;
  return (
    <SiteFrame title={'&Goliath | ' + heading} sky={{ kind: 'custom', node: null }} className={f.page}>
      <div className={f.comparisons}>
        <div className={f.actions}>
          <Link href={'/favorites#' + id}>← Favorites</Link>
          <Link href={'/favorites/' + (backgrounds ? 'themes' : 'compare') + '#' + id}>
            {backgrounds ? 'Compare themes' : 'Compare backgrounds'}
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
              jump(next);
              bookmark(next);
            }}
          >
            {entries.map((item, i) => (
              <option key={item.id} value={i}>
                {item.title} · {item.kind}
              </option>
            ))}
          </select>
          {backgrounds && <ThemePicker entry={id} theme={edition.theme} onSelect={apply} />}
        </div>
        {backgrounds ? (
          entries.map((entry, i) => (
            <ComparisonRow key={entry.id} index={i} backgrounds edition={edition} select={setIndex} />
          ))
        ) : (
          <ComparisonRow index={index} edition={edition} select={setIndex} />
        )}
      </div>
    </SiteFrame>
  );
}
