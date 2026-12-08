import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { FaGithub, FaLinkedin, FaCalendar } from './icons';
import DuskBackdrop, { Mood } from './DuskBackdrop';
import s from './comic.module.css';

// Page chrome in the homepage's comic style: the small '& Goliath' mark top left,
// the site's pages on the right (an index button on a phone), the painted world
// behind, and the original footer links.

export type Palette = Partial<Record<'sky0' | 'sky1' | 'sky2' | 'sky3' | 'glow' | 'far' | 'mid' | 'near' | 'accent' | 'accent2', string>>;

export const MOODS: Record<string, Palette> = {
  // the homepage's lavender dusk
  dusk: { sky0: '#1c1a33', sky1: '#4b3f7d', sky2: '#a996d8', sky3: '#dcc4ea', glow: '#ff9ed2', far: '#7f71b6', mid: '#4a3f7a', near: '#1b1a30', accent: '#B39DFF', accent2: '#FF79C6' },
  // deep night over the city
  night: { sky0: '#0b0c18', sky1: '#191b38', sky2: '#3a3268', sky3: '#5d4a8a', glow: '#b39dff', far: '#352f62', mid: '#221f42', near: '#0e0f1c', accent: '#8BE9FD', accent2: '#FF79C6' },
  // coming down: a warmer horizon
  haze: { sky0: '#1a1830', sky1: '#3e3572', sky2: '#9180c6', sky3: '#eab8cb', glow: '#ffb86c', far: '#8a78bb', mid: '#51457f', near: '#1a1930', accent: '#B39DFF', accent2: '#FF79C6' },
};

const PAGES = [
  { href: '/favorites', label: 'Favorites' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/writing', label: 'Writing' },
  { href: '/projects', label: 'Projects' },
  { href: '/resume', label: 'Resume' },
];

interface Props {
  title: string;
  description?: string;
  mood?: Mood;
  palette?: Palette;
  clouds?: boolean;
  moon?: boolean;
  stars?: boolean;
  aurora?: boolean;
  seed?: number;
  reach?: number;
  moonAt?: [number, number];
  /** no nav or footer: just the mark and the page (Because) */
  bare?: boolean;
  /** draw your own world behind the page instead of the dusk city */
  world?: React.ReactNode;
  className?: string;
  mainClassName?: string;
  children: React.ReactNode;
}

const ComicShell: React.FC<Props> = ({ title, description, mood = 'dusk', palette, clouds, moon, stars, aurora, seed, reach, moonAt, bare, world, className, mainClassName, children }) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [router.asPath]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const vars = { ...MOODS[mood], ...palette };
  const style = Object.fromEntries(Object.entries(vars).map(([k, v]) => [`--${k}`, v])) as React.CSSProperties;
  const on = (href: string) => router.pathname === href || router.pathname.startsWith(href + '/');

  return (
    <div className={`${s.shell} ${className || ''}`} style={style}>
      <Head>
        <title>{title}</title>
        {description && <meta name="description" content={description} />}
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#0F111D" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      {world ?? <DuskBackdrop mood={mood} clouds={clouds ?? mood !== 'night'} moon={moon ?? true} stars={stars ?? true} aurora={aurora} seed={seed} reach={reach} moonAt={moonAt} />}

      <header className={s.top} style={bare ? { background: 'none', backdropFilter: 'none', WebkitBackdropFilter: 'none' } : undefined}>
        <div className={s.topInner} style={bare ? { borderBottom: 0 } : undefined}>
          <Link href="/" className={s.brand}><i>&amp;</i> GOLIATH <span>/ DAVID LIEMAN</span></Link>
          {!bare && (
            <>
              <nav className={s.nav} aria-label="Pages">
                {PAGES.map((p) => <Link key={p.href} href={p.href} className={on(p.href) ? s.on : undefined}>{p.label}</Link>)}
              </nav>
              <button className={s.indexBtn} aria-expanded={open} onClick={() => setOpen((v) => !v)}>{open ? 'Close ×' : 'Page index ☰'}</button>
            </>
          )}
        </div>
      </header>
      {open && !bare && (
        <nav className={s.indexPanel} aria-label="Pages">
          {PAGES.map((p, i) => (
            <Link key={p.href} href={p.href} className={on(p.href) ? s.on : undefined}>{p.label}<small>{String(i + 1).padStart(2, '0')}</small></Link>
          ))}
        </nav>
      )}

      <main className={`${s.main} ${mainClassName || ''}`}>{children}</main>

      {!bare && (
        <footer className={s.foot}>
          <nav aria-label="Elsewhere">
            <a href="https://github.com/David3748" target="_blank" rel="noopener noreferrer" aria-label="GitHub"><FaGithub size={20} /></a>
            <a href="https://calendly.com/lieman/one-on-one" target="_blank" rel="noopener noreferrer" aria-label="Calendly"><FaCalendar size={20} /></a>
            <a href="https://www.linkedin.com/in/david-lieman/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><FaLinkedin size={20} /></a>
          </nav>
          <span>&copy; {new Date().getFullYear()} David Lieman.</span>
        </footer>
      )}
    </div>
  );
};

export default ComicShell;
