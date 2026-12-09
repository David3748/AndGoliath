import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { FaGithub, FaLinkedin, FaCalendar } from '../comic/icons';
import { SITE_PAGES, isCurrent } from './pages';
import PaintedDusk from '../writing/DuskBackdrop';
import DuskSky from '../dusk/DuskSky';
import type { Mood as SkylineMood } from '../dusk/skyline';
import CityBackdrop, { MOODS, type Mood as CityMood, type Palette } from '../comic/DuskBackdrop';
import writing from '../writing/Shell.module.css';
import dusk from '../dusk/dusk.module.css';
import comic from '../comic/comic.module.css';
import f from './SiteFrame.module.css';

// The one frame every page sits in: the homepage's top bar (the "& GOLIATH" mark, a Pages ☰
// index of the site's pages), its footer rule, and a sky behind. The sky is the only part a
// page chooses:
//   painted  the canvas-painted dusk with the hanging city (Writing)
//   skyline  the hazed three-layer skyline, dusk or night (Projects, Gallery)
//   city     the painted city world, retintable by mood/palette (Favorites, Resume, &Go)
//   custom   the page draws its own world (Because)
// Each sky carries its page family's colour tokens, so page CSS keeps working unchanged.

export type Sky =
  | { kind: 'painted' }
  | { kind: 'skyline'; mood: SkylineMood }
  | {
      kind: 'city'; mood?: CityMood; palette?: Palette; clouds?: boolean; moon?: boolean; stars?: boolean;
      aurora?: boolean; seed?: number; reach?: number; moonAt?: [number, number];
    }
  | { kind: 'custom'; node: ReactNode; mood?: CityMood; palette?: Palette };

export type { Palette };

interface Props {
  title: string;
  description?: string;
  sky: Sky;
  /** the small mono label at the left of the footer; defaults to the current page's name */
  folio?: string;
  /** a reading-progress stone under the top bar */
  progress?: boolean;
  /** just the mark and the page: no index, no footer (Because) */
  bare?: boolean;
  className?: string;
  mainClassName?: string;
  children: ReactNode;
}

const BG = { painted: '#150f22', skyline: '#0F111D', city: '#0F111D', custom: '#0F111D' } as const;

export default function SiteFrame({ title, description, sky, folio, progress = false, bare = false, className, mainClassName, children }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState(0);
  const indexRef = useRef<HTMLElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { setOpen(false); }, [router.asPath]);

  // the page colour under overscroll and behind the address bar
  useEffect(() => {
    const html = document.documentElement, body = document.body;
    const prev = [html.style.background, body.style.background];
    html.style.background = BG[sky.kind]; body.style.background = BG[sky.kind];
    return () => { html.style.background = prev[0]; body.style.background = prev[1]; };
  }, [sky.kind]);

  // the index closes on Escape or a click outside it
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!indexRef.current?.contains(t) && !btnRef.current?.contains(t)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('pointerdown', onDown); };
  }, [open]);

  useEffect(() => {
    if (!progress) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setRead(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(tick); };
    tick();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, [progress]);

  const here = SITE_PAGES.find((p) => isCurrent(router.pathname, p.href));
  const label = folio ?? (here ? here.label.toUpperCase() : 'FIELD EDITION');

  // the page family's colour tokens, and its sky
  let tokens: string, mainTokens: string, style: React.CSSProperties | undefined, backdrop: ReactNode;
  if (sky.kind === 'painted') {
    tokens = writing.shell; mainTokens = writing.main; backdrop = <PaintedDusk />;
  } else if (sky.kind === 'skyline') {
    tokens = dusk.root; mainTokens = dusk.main;
    backdrop = <><DuskSky mood={sky.mood} /><div className={dusk.frame} aria-hidden /></>;
  } else {
    tokens = comic.shell; mainTokens = comic.main;
    const vars = { ...MOODS[sky.mood ?? 'dusk'], ...sky.palette };
    style = Object.fromEntries(Object.entries(vars).map(([k, v]) => [`--${k}`, v])) as React.CSSProperties;
    if (sky.kind === 'custom') backdrop = sky.node;
    else {
      const { mood = 'dusk', clouds, moon, stars, aurora, seed, reach, moonAt } = sky;
      backdrop = <CityBackdrop mood={mood} clouds={clouds ?? mood !== 'night'} moon={moon ?? true} stars={stars ?? true} aurora={aurora} seed={seed} reach={reach} moonAt={moonAt} />;
    }
  }

  return (
    <div className={`${f.frame} ${tokens} ${className || ''}`} style={style} data-sky={sky.kind}>
      <Head>
        <title>{title}</title>
        {description && <meta name="description" content={description} />}
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content={BG[sky.kind]} />
      </Head>
      {backdrop}
      {/* colour offset (misregistration) filters for printed pictures: url(#dusk-misreg), url(#dusk-misreg-hot) */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden focusable="false">
        <defs>
          {([['dusk-misreg', 1.6], ['dusk-misreg-hot', 4]] as const).map(([id, dx]) => (
            <filter key={id} id={id} colorInterpolationFilters="sRGB" x="-2%" y="0" width="104%" height="100%">
              <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
              <feOffset in="r" dx={-dx} dy="0" result="r2" />
              <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
              <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
              <feOffset in="b" dx={dx} dy="0" result="b2" />
              <feBlend mode="screen" in="r2" in2="g" result="rg" />
              <feBlend mode="screen" in="rg" in2="b2" />
            </filter>
          ))}
        </defs>
      </svg>

      <header className={f.top} data-bare={bare || undefined}>
        <a href="/" className={f.brand} aria-label="& Goliath, home"><i>&amp;</i> GOLIATH <span>/ DAVID LIEMAN</span></a>
        {!bare && (
          <button ref={btnRef} className={f.indexBtn} aria-expanded={open} aria-controls="site-index" onClick={() => setOpen((v) => !v)}>
            {open ? 'Close ×' : 'Pages ☰'}
          </button>
        )}
        {progress && (
          <div className={f.progress} aria-hidden>
            <span style={{ transform: `scaleX(${read})` }} />
            <b style={{ left: `${read * 100}%` }} />
          </div>
        )}
      </header>
      {open && !bare && (
        <nav ref={indexRef} id="site-index" className={f.index} aria-label="Pages">
          {SITE_PAGES.map((p) => {
            const on = isCurrent(router.pathname, p.href);
            return (
              <Link key={p.href} href={p.href} className={on ? f.on : undefined} aria-current={on ? 'page' : undefined}>
                {p.label}{on ? <small>you are here</small> : p.wip && <small>work in progress</small>}
              </Link>
            );
          })}
        </nav>
      )}

      <main className={`${f.main} ${mainTokens} ${mainClassName || ''}`}>{children}</main>

      {!bare && (
        <footer className={f.foot}>
          <span className={f.folio}>DL　/　{label}</span>
          <nav className={f.social} aria-label="Elsewhere">
            <a href="https://github.com/David3748" target="_blank" rel="noopener noreferrer" aria-label="GitHub"><FaGithub size={17} /></a>
            <a href="https://calendly.com/lieman/one-on-one" target="_blank" rel="noopener noreferrer" aria-label="Calendly"><FaCalendar size={16} /></a>
            <a href="https://www.linkedin.com/in/david-lieman/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><FaLinkedin size={17} /></a>
          </nav>
          <span>&copy; {new Date().getFullYear()} David Lieman.</span>
        </footer>
      )}
      {sky.kind === 'skyline' && <div className={dusk.grain} aria-hidden />}
    </div>
  );
}
