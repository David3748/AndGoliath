import f from '../../styles/ComicFavorites.module.css';

export default function ThemeToggle({ theme, toggle }: { theme: string; toggle: () => void }) {
  const dark = theme === 'dracula';
  return (
    <button
      className={f.themeToggle}
      type="button"
      aria-label="Dracula theme"
      aria-pressed={dark}
      title={dark ? 'Switch to paper' : 'Switch to Dracula'}
      onClick={toggle}
    >
      <svg width="17" height="17" viewBox="0 0 20 20" aria-hidden>
        <path d="M16.9 13.7A8 8 0 0 1 6.3 3.1a8 8 0 1 0 10.6 10.6Z" />
        <path d="M13.6 1.8q.4 3.6 3.8 3.9-3.4.3-3.8 3.9-.3-3.6-3.8-3.9 3.5-.3 3.8-3.9Z" />
      </svg>
      <span>Dracula</span>
    </button>
  );
}
