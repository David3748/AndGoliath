import { useEffect, useState, type ReactNode } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { FaGithub, FaLinkedin, FaCalendar } from 'react-icons/fa';
import DuskBackdrop from './DuskBackdrop';
import styles from './Shell.module.css';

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
  children: ReactNode;
  /** small mono label at the right of the footer */
  folio?: string;
  /** show a reading-progress stone under the top bar */
  progress?: boolean;
}

// The Writing pages' frame: the homepage's top bar and footer rule over a still dusk.
export default function WritingShell({ title, description, children, folio = 'WRITING', progress = false }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState(0);

  useEffect(() => { setOpen(false); }, [router.asPath]);

  useEffect(() => {
    document.documentElement.classList.add(styles.htmlBg);
    return () => document.documentElement.classList.remove(styles.htmlBg);
  }, []);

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

  const active = (href: string) => router.pathname === href || (href === '/writing' && router.pathname.startsWith('/writing'));

  return (
    <div className={styles.shell}>
      <Head>
        <title>{title}</title>
        {description && <meta name="description" content={description} />}
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#150f22" />
      </Head>
      <DuskBackdrop />

      <header className={styles.top}>
        <Link href="/" className={styles.brand} aria-label="& Goliath, home">
          <i>&amp;</i> GOLIATH <span>/ DAVID LIEMAN</span>
        </Link>
        <nav className={styles.nav} aria-label="Pages">
          {PAGES.map((p) => (
            <Link key={p.href} href={p.href} className={active(p.href) ? styles.on : undefined} aria-current={active(p.href) ? 'page' : undefined}>{p.label}</Link>
          ))}
        </nav>
        <button className={styles.indexBtn} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? 'Close ×' : 'Page index ☰'}
        </button>
        {progress && (
          <div className={styles.progress} aria-hidden>
            <span style={{ transform: `scaleX(${read})` }} />
            <b style={{ left: `${read * 100}%` }} />
          </div>
        )}
      </header>
      {open && (
        <nav className={styles.index} aria-label="Pages">
          {PAGES.map((p) => (
            <Link key={p.href} href={p.href} className={active(p.href) ? styles.on : undefined}>
              <b>{p.label}</b><span>{active(p.href) ? 'you are here' : '↗'}</span>
            </Link>
          ))}
        </nav>
      )}

      <main className={styles.main}>{children}</main>

      <footer className={styles.foot}>
        <span>DL　/　{folio}</span>
        <div className={styles.social}>
          <a href="https://github.com/David3748" target="_blank" rel="noopener noreferrer" aria-label="GitHub"><FaGithub /></a>
          <a href="https://calendly.com/lieman/one-on-one" target="_blank" rel="noopener noreferrer" aria-label="Calendly"><FaCalendar /></a>
          <a href="https://www.linkedin.com/in/david-lieman/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><FaLinkedin /></a>
        </div>
        <span>&copy; {new Date().getFullYear()} David Lieman.</span>
      </footer>
    </div>
  );
}
