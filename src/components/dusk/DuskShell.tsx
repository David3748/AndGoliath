import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { FaGithub, FaLinkedin, FaCalendar } from 'react-icons/fa';
import DuskSky from './DuskSky';
import type { Mood } from './skyline';
import s from './dusk.module.css';

// The frame shared by the dusk-comic pages: the homepage's small "& GOLIATH" mark top-left,
// the site's pages on the right (a Page index on phones), the painted sky behind, print grain
// over everything, and the site's footer links.

const NAV = [
  { href: '/favorites', label: 'Favorites' },
  { href: '/gallery', label: 'Gallery' },
  { href: '/writing', label: 'Writing' },
  { href: '/projects', label: 'Projects' },
  { href: '/resume', label: 'Resume' },
];

interface Props { title: string; description?: string; mood: Mood; children: React.ReactNode; className?: string }

export default function DuskShell({ title, description, mood, children, className }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [router.pathname]);
  useEffect(() => {
    const html = document.documentElement, prev = [html.style.background, document.body.style.background];
    html.style.background = '#0F111D'; document.body.style.background = '#0F111D';
    return () => { html.style.background = prev[0]; document.body.style.background = prev[1]; };
  }, []);

  return (
    <div className={`${s.root} ${className || ''}`} data-mood={mood}>
      <Head>
        <title>{title}</title>
        {description && <meta name="description" content={description} />}
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#0F111D" />
      </Head>
      <DuskSky mood={mood} />
      {/* colour offset (misregistration) filters for printed pictures: url(#dusk-misreg), url(#dusk-misreg-hot) */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden focusable="false">
        <defs>
          {[['dusk-misreg', 1.6], ['dusk-misreg-hot', 4]].map(([id, dx]) => (
            <filter key={id as string} id={id as string} colorInterpolationFilters="sRGB" x="-2%" y="0" width="104%" height="100%">
              <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
              <feOffset in="r" dx={-(dx as number)} dy="0" result="r2" />
              <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
              <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
              <feOffset in="b" dx={dx as number} dy="0" result="b2" />
              <feBlend mode="screen" in="r2" in2="g" result="rg" />
              <feBlend mode="screen" in="rg" in2="b2" />
            </filter>
          ))}
        </defs>
      </svg>
      <div className={s.frame} aria-hidden />

      <header className={s.top}>
        <Link href="/" className={s.brand} aria-label="& Goliath, home"><i>&amp;</i> GOLIATH <span>/ DAVID LIEMAN</span></Link>
        <nav className={s.nav} aria-label="Pages">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={router.pathname === n.href ? s.on : undefined} aria-current={router.pathname === n.href ? 'page' : undefined}>{n.label}</Link>
          ))}
        </nav>
        <button className={s.indexBtn} aria-expanded={open} aria-controls="dusk-index" onClick={() => setOpen((v) => !v)}>{open ? 'Close ×' : 'Page index ☰'}</button>
      </header>
      {open && (
        <nav id="dusk-index" className={s.index} aria-label="Pages">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={router.pathname === n.href ? s.on : undefined} onClick={() => setOpen(false)}>{n.label}</Link>
          ))}
        </nav>
      )}

      <main className={s.main}>{children}</main>

      <footer className={s.foot}>
        <div className={s.social}>
          <a href="https://github.com/David3748" target="_blank" rel="noopener noreferrer" aria-label="GitHub"><FaGithub size={18} /></a>
          <a href="https://calendly.com/lieman/one-on-one" target="_blank" rel="noopener noreferrer" aria-label="Calendly"><FaCalendar size={17} /></a>
          <a href="https://www.linkedin.com/in/david-lieman/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><FaLinkedin size={18} /></a>
        </div>
        <span>&copy; {new Date().getFullYear()} David Lieman.</span>
      </footer>
      <div className={s.grain} aria-hidden />
    </div>
  );
}
