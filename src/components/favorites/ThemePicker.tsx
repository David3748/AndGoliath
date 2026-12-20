import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { themes, type Theme } from './edition';
import { inks } from './Illustration';
import f from '../../styles/ComicFavorites.module.css';

interface Props {
  theme: Theme;
  entry: string;
  onSelect: (choice: Theme) => void;
}

export default function ThemePicker({ theme, entry, onSelect }: Props) {
  const picker = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = (event: PointerEvent) => {
      const el = picker.current;
      if (el && !el.contains(event.target as Node)) el.open = false;
    };
    const escape = (event: KeyboardEvent) => {
      const el = picker.current;
      if (el?.open && event.key === 'Escape') {
        el.open = false;
        el.querySelector('summary')?.focus();
      }
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', escape);
    };
  }, []);

  return (
    <details ref={picker} className={f.picker}>
      <summary className={f.tool} title="Theme (T)" aria-label={'Theme, ' + theme.label}>
        <i className={f.swatch} style={inks(theme)} />
        <span>{theme.label}</span>
        <svg width="11" height="7" viewBox="0 0 11 7" aria-hidden>
          <path d="m1 1 4.5 4.5L10 1" />
        </svg>
      </summary>
      <div className={f.choices}>
        {themes.map((choice) => (
          <button
            key={choice.key}
            aria-pressed={choice === theme}
            onClick={() => {
              onSelect(choice);
              if (picker.current) picker.current.open = false;
            }}
          >
            <i className={f.swatch} style={inks(choice)} />
            {choice.label}
          </button>
        ))}
        <Link href={'/favorites/themes#' + entry}>Compare themes →</Link>
      </div>
    </details>
  );
}
