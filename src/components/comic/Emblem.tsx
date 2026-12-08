import React from 'react';

// Inked emblems for the favourite categories, drawn like comic props: ink line,
// flat colour, halftone shadow, a white glint, and the cyan/pink plate offset.

export const CATEGORY_INK: Record<string, string> = {
  fiction: '#B39DFF',
  'non-fiction': '#8BE9FD',
  'songs-artists': '#FF79C6',
  movies: '#FFB86C',
  'tv-shows': '#50FA7B',
  words: '#F1FA8C',
  videos: '#FF5555',
  articles: '#8BE9FD',
  poems: '#FFB2DD',
  paintings: '#FFB86C',
  random: '#50FA7B',
  quotes: '#F1FA8C',
  plays: '#FF5555',
};

const INK = '#07080f';
const PAPER = '#F8F8F2';

function art(id: string, c: string, dots: string): React.ReactNode {
  const L = { stroke: INK, strokeWidth: 4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const thin = { ...L, strokeWidth: 2.6 };
  const D = { fill: `url(#${dots})` };
  switch (id) {
    case 'fiction':
      return (
        <g>
          <path d="M14 88 L14 40 Q36 30 60 42 Q84 30 106 40 L106 88 Q84 78 60 90 Q36 78 14 88 Z" fill={c} {...L} />
          <path d="M20 82 L20 44 Q38 36 58 46 L58 84 Q38 74 20 82 Z" fill={PAPER} {...thin} />
          <path d="M100 82 L100 44 Q82 36 62 46 L62 84 Q82 74 100 82 Z" fill={PAPER} {...thin} />
          <path d="M62 84 Q82 74 100 82 L100 60 Q80 56 62 66 Z" {...D} />
          <path d="M26 52 Q38 47 52 53 M26 60 Q38 55 52 61 M26 68 Q38 63 46 67 M68 53 Q82 47 94 52 M68 61 Q82 55 94 60" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" opacity=".55" />
          <path d="M60 42 L60 90" {...L} />
          {/* the story getting out */}
          <path d="M60 10 l3.5 8 8 3.5 -8 3.5 -3.5 8 -3.5 -8 -8 -3.5 8 -3.5 z" fill="#F1FA8C" {...thin} />
          <path d="M88 18 l2 4.5 4.5 2 -4.5 2 -2 4.5 -2 -4.5 -4.5 -2 4.5 -2 z" fill={PAPER} {...thin} />
          <path d="M34 22 l1.6 3.6 3.6 1.6 -3.6 1.6 -1.6 3.6 -1.6 -3.6 -3.6 -1.6 3.6 -1.6 z" fill="#8BE9FD" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        </g>
      );
    case 'non-fiction':
      return (
        <g>
          <rect x="18" y="78" width="84" height="20" rx="3" fill={c} {...L} />
          <rect x="26" y="58" width="72" height="20" rx="3" fill="#FF79C6" {...L} />
          <rect x="14" y="38" width="80" height="20" rx="3" fill="#F1FA8C" {...L} />
          <rect x="30" y="14" width="56" height="24" rx="3" fill="#B39DFF" {...L} transform="rotate(-6 58 26)" />
          <path d="M84 78 h18 v20 h-18 z M80 58 h18 v20 h-18 z M76 38 h18 v20 h-18z" {...D} />
          <path d="M30 78 v20 M40 78 v20 M38 58 v20 M28 38 v20 M36 38 v20 M88 38 v20" stroke={INK} strokeWidth="3" />
          <path d="M50 86 h26 M52 66 h24 M46 46 h22" stroke={PAPER} strokeWidth="3" strokeLinecap="round" opacity=".85" />
          <path d="M40 22 h30" stroke={PAPER} strokeWidth="3" strokeLinecap="round" transform="rotate(-6 58 26)" />
        </g>
      );
    case 'songs-artists':
      return (
        <g>
          <circle cx="52" cy="66" r="40" fill="#1A1D2E" {...L} />
          <circle cx="52" cy="66" r="31" fill="none" stroke="#3b2f5d" strokeWidth="2" />
          <circle cx="52" cy="66" r="23" fill="none" stroke="#3b2f5d" strokeWidth="2" />
          <path d="M28 44 A33 33 0 0 1 60 34" fill="none" stroke={PAPER} strokeWidth="3.5" strokeLinecap="round" opacity=".7" />
          <circle cx="52" cy="66" r="13" fill={c} {...thin} />
          <circle cx="52" cy="66" r="2.5" fill={INK} />
          <path d="M84 20 L84 72" {...L} />
          <path d="M84 20 Q100 26 106 40 Q98 34 84 34" fill={c} {...L} />
          <ellipse cx="76" cy="74" rx="11" ry="8.5" transform="rotate(-24 76 74)" fill="#F1FA8C" {...L} />
          <path d="M71 71 q3-3 7-3" stroke={PAPER} strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'movies':
      return (
        <g>
          <rect x="16" y="50" width="88" height="54" rx="4" fill="#1A1D2E" {...L} />
          <path d="M16 50 h88 v14 h-88 z" fill={PAPER} {...L} />
          <path d="M28 50 l-8 14 M46 50 l-8 14 M64 50 l-8 14 M82 50 l-8 14 M100 50 l-8 14" stroke={INK} strokeWidth="6" />
          <g transform="rotate(-16 18 46)">
            <path d="M16 30 h88 v16 h-88 z" fill={c} {...L} />
            <path d="M30 30 l-9 16 M50 30 l-9 16 M70 30 l-9 16 M90 30 l-9 16" stroke={INK} strokeWidth="6" />
          </g>
          <circle cx="20" cy="47" r="4" fill={INK} />
          <path d="M28 76 h40 M28 88 h28" stroke={c} strokeWidth="4" strokeLinecap="round" />
          <path d="M80 70 h20 v30 h-20 z" {...D} />
        </g>
      );
    case 'tv-shows':
      return (
        <g>
          <path d="M44 32 L30 10 M64 32 L84 8" {...L} />
          <circle cx="30" cy="10" r="4" fill="#FF79C6" {...thin} />
          <circle cx="84" cy="8" r="4" fill="#8BE9FD" {...thin} />
          <rect x="12" y="30" width="96" height="70" rx="12" fill={c} {...L} />
          <rect x="22" y="40" width="62" height="50" rx="10" fill="#2a2350" {...L} />
          <path d="M22 76 Q40 66 52 74 Q66 84 84 70 L84 80 Q84 90 74 90 L32 90 Q22 90 22 80 Z" {...D} />
          <path d="M30 52 Q32 46 40 46" stroke={PAPER} strokeWidth="4" strokeLinecap="round" fill="none" />
          <circle cx="96" cy="50" r="5" fill={INK} />
          <circle cx="96" cy="66" r="5" fill={INK} />
          <path d="M92 80 h8 M92 86 h8" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M28 100 l-6 10 M92 100 l6 10" {...L} />
        </g>
      );
    case 'words':
      return (
        <g>
          <path d="M14 22 H106 Q112 22 112 28 V74 Q112 80 106 80 H50 L28 102 L32 80 H14 Q8 80 8 74 V28 Q8 22 14 22 Z" fill={c} {...L} />
          <path d="M70 80 H106 Q112 80 112 74 V48 Q100 70 70 80 Z" {...D} />
          <path d="M24 38 h58 M24 52 h72 M24 66 h40" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <path d="M14 30 Q14 26 20 26" stroke={PAPER} strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'videos':
      return (
        <g>
          <rect x="10" y="22" width="100" height="70" rx="14" fill={c} {...L} />
          <path d="M72 92 H96 Q110 92 110 78 V50 Q96 82 72 92 Z" {...D} />
          <path d="M48 40 L80 57 L48 74 Z" fill={PAPER} {...L} />
          <path d="M20 104 h80" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          <path d="M20 104 h34" stroke="#F1FA8C" strokeWidth="5" strokeLinecap="round" />
          <circle cx="56" cy="104" r="6" fill={PAPER} {...thin} />
          <path d="M20 34 Q20 30 26 30" stroke={PAPER} strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'articles':
      return (
        <g>
          <path d="M22 20 H98 V100 H30 Q22 100 22 92 Z" fill={PAPER} {...L} />
          <path d="M98 40 H108 V92 Q108 100 100 100 H98 Z" fill={c} {...L} />
          <rect x="32" y="30" width="56" height="12" fill={INK} />
          <rect x="32" y="50" width="26" height="22" fill={c} {...thin} />
          <path d="M64 52 h24 M64 60 h24 M64 68 h18 M32 80 h56 M32 88 h44" stroke={INK} strokeWidth="3" strokeLinecap="round" />
          <path d="M70 76 H98 V100 H62 Z" {...D} />
        </g>
      );
    case 'poems':
      return (
        <g>
          <path d="M30 78 H74 L80 106 H24 Z" fill="#2a2350" {...L} />
          <path d="M24 78 H80 V70 H24 Z" fill={INK} />
          <path d="M60 80 L80 106 H62 Z" {...D} />
          <path d="M98 8 Q72 14 58 40 Q48 58 46 80 Q58 66 70 58 Q92 44 98 8 Z" fill={c} {...L} />
          <path d="M98 8 Q76 34 46 80" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M64 34 l8 4 M60 44 l9 3 M56 54 l8 2" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M84 22 Q78 30 72 34" stroke={PAPER} strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M14 104 Q30 96 44 104" stroke="#8BE9FD" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'paintings':
      return (
        <g>
          <path d="M60 18 C92 18 112 36 110 60 C108 80 88 80 82 88 C76 98 86 106 66 106 C30 106 10 86 10 60 C10 34 32 18 60 18 Z" fill="#E8C9A0" {...L} />
          <circle cx="76" cy="82" r="8" fill="#1A1D2E" {...thin} />
          <path d="M66 106 C30 106 10 86 10 60 C24 84 50 96 74 92 Z" {...D} />
          <circle cx="34" cy="50" r="9" fill="#FF5555" {...thin} />
          <circle cx="58" cy="36" r="9" fill="#F1FA8C" {...thin} />
          <circle cx="84" cy="44" r="9" fill="#8BE9FD" {...thin} />
          <circle cx="40" cy="78" r="9" fill={c === '#FFB86C' ? '#B39DFF' : c} {...thin} />
          <path d="M112 8 L70 66" stroke={INK} strokeWidth="9" strokeLinecap="round" />
          <path d="M112 8 L70 66" stroke="#FF79C6" strokeWidth="4" strokeLinecap="round" />
          <path d="M72 62 L62 76 Q58 80 60 72 L66 60 Z" fill={INK} />
        </g>
      );
    case 'random':
      return (
        <g>
          <g transform="rotate(-14 42 66)">
            <rect x="12" y="38" width="58" height="58" rx="10" fill={PAPER} {...L} />
            <path d="M70 60 V86 Q70 96 60 96 H34 Q58 86 70 60 Z" {...D} />
            <circle cx="28" cy="54" r="5" fill={INK} /><circle cx="41" cy="67" r="5" fill={INK} /><circle cx="54" cy="80" r="5" fill={INK} />
          </g>
          <g transform="rotate(12 84 46)">
            <rect x="58" y="16" width="52" height="52" rx="9" fill={c} {...L} />
            <circle cx="72" cy="30" r="4.5" fill={INK} /><circle cx="96" cy="30" r="4.5" fill={INK} />
            <circle cx="72" cy="54" r="4.5" fill={INK} /><circle cx="96" cy="54" r="4.5" fill={INK} />
            <path d="M64 24 Q64 20 70 20" stroke={PAPER} strokeWidth="3" strokeLinecap="round" fill="none" />
          </g>
          <path d="M18 18 l6 6 M14 30 l8 1 M30 12 l1 8" stroke="#FF79C6" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'quotes':
      return (
        <g>
          <path d="M14 56 Q14 26 46 20 L50 30 Q32 36 32 52 H48 V86 H14 Z" fill={c} {...L} />
          <path d="M64 56 Q64 26 96 20 L100 30 Q82 36 82 52 H98 V86 H64 Z" fill={c} {...L} />
          <path d="M14 70 H48 V86 H14 Z M64 70 H98 V86 H64 Z" {...D} />
          <path d="M20 50 Q22 36 34 30" stroke={PAPER} strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M70 50 Q72 36 84 30" stroke={PAPER} strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'plays':
      return (
        <g>
          <g transform="rotate(14 82 58)">
            <path d="M58 28 Q82 20 106 28 Q108 62 82 92 Q56 62 58 28 Z" fill="#8BE9FD" {...L} />
            <path d="M68 46 q6 -5 11 1 M86 47 q5 -6 11 -1" fill="none" {...thin} />
            <path d="M70 72 Q82 62 94 72" fill="none" {...L} />
            <path d="M82 92 Q100 70 106 28 Q108 62 82 92 Z" {...D} />
          </g>
          <g transform="rotate(-12 40 54)">
            <path d="M14 24 Q40 14 66 24 Q68 60 40 92 Q12 60 14 24 Z" fill={c} {...L} />
            <path d="M24 42 q6 6 12 0 M44 42 q6 6 12 0" fill="none" {...thin} />
            <path d="M26 60 Q40 80 54 60 Z" fill={INK} />
            <path d="M22 30 Q30 24 40 24" stroke={PAPER} strokeWidth="3" strokeLinecap="round" fill="none" />
          </g>
          <path d="M40 92 Q30 104 18 102 M82 94 Q94 106 106 100" stroke="#FF79C6" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </g>
      );
    default:
      return <circle cx="60" cy="60" r="34" fill={c} {...L} />;
  }
}

interface Props { id: string; className?: string; uid: string; color?: string }

const Emblem: React.FC<Props> = ({ id, className, uid, color }) => {
  const c = color || CATEGORY_INK[id] || '#B39DFF';
  const dots = `emdots-${uid}`;
  const g = `emg-${uid}`;
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <defs>
        <pattern id={dots} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="2.5" cy="2.5" r="1.35" fill={INK} opacity=".62" />
        </pattern>
        <g id={g}>{art(id, c, dots)}</g>
        <filter id={`${g}-c`}><feFlood floodColor="#8BE9FD" /><feComposite in2="SourceAlpha" operator="in" /></filter>
        <filter id={`${g}-p`}><feFlood floodColor="#FF79C6" /><feComposite in2="SourceAlpha" operator="in" /></filter>
      </defs>
      <use href={`#${g}`} transform="translate(-3 1.5)" opacity=".55" filter={`url(#${g}-c)`} />
      <use href={`#${g}`} transform="translate(3 -1)" opacity=".5" filter={`url(#${g}-p)`} />
      <use href={`#${g}`} />
    </svg>
  );
};

export default Emblem;
