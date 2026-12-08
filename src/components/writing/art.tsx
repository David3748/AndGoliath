// Panel art for the Writing pages, all drawn in SVG: ink outlines, halftone fills,
// cyan/pink misregistration and held (stepped) motion, after the homepage.
import { useId } from 'react';
import { rng } from './dusk';
import s from './Art.module.css';

const INK = '#0B0A14';
const uid = (id: string) => id.replace(/[^a-zA-Z0-9]/g, '');
// round coordinates so server and browser trig agree (hydration)
const f = (v: number) => Math.round(v * 100) / 100;

/** Halftone dot pattern defs; returns the pattern id. */
function Dots({ id, color, size = 6, r = 1.4, angle = 45 }: { id: string; color: string; size?: number; r?: number; angle?: number }) {
  return (
    <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse" patternTransform={`rotate(${angle})`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill={color} />
    </pattern>
  );
}

/** A comic burst with Bangers lettering. */
export function Burst({ text, color = '#F1FA8C', textColor = '#FF5555', className, points = 22, seed = 3 }: { text: string; color?: string; textColor?: string; className?: string; points?: number; seed?: number }) {
  const r = rng(seed);
  const pts = (inner: number, outer: number) => Array.from({ length: points * 2 }, (_, i) => {
    const a = (i / (points * 2)) * Math.PI * 2;
    const rad = i % 2 ? inner : outer + r() * 16;
    return `${(Math.cos(a) * rad * 1.25).toFixed(1)},${(Math.sin(a) * rad * 0.82).toFixed(1)}`;
  }).join(' ');
  const a = pts(40, 66), b = pts(44, 70);
  return (
    <span className={`${s.burst} ${className || ''}`} aria-hidden>
      <svg viewBox="-110 -80 220 160">
        <polygon points={b} fill="#8BE9FD" opacity=".75" transform="translate(-6 4)" />
        <polygon points={b} fill="#FF79C6" opacity=".7" transform="translate(6 -3)" />
        <polygon points={a} fill={color} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
      </svg>
      <b style={{ color: textColor }}>{text}</b>
    </span>
  );
}

/** The Sabbath card: a weekly dial with the seventh day lit, and two candles. */
export function SabbathDial({ hand, start, slice }: { hand: number; start: number; slice: number }) {
  const id = uid(useId());
  const cx = 200, cy = 132, R = 104;
  const pt = (deg: number, rad: number) => [f(cx + rad * Math.sin((deg * Math.PI) / 180)), f(cy - rad * Math.cos((deg * Math.PI) / 180))];
  const arc = (a0: number, a1: number, rad: number) => {
    const [x0, y0] = pt(a0, rad), [x1, y1] = pt(a1, rad);
    return `M${cx},${cy} L${x0.toFixed(2)},${y0.toFixed(2)} A${rad},${rad} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z`;
  };
  const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  return (
    <svg className={s.dial} viewBox="0 0 330 262" role="img" aria-label="Weekly clock with Sabbath slice highlighted">
      <defs>
        <radialGradient id={`${id}f`} cx="45%" cy="38%" r="70%">
          <stop offset="0" stopColor="#4a3a78" /><stop offset=".7" stopColor="#2a2048" /><stop offset="1" stopColor="#1b1430" />
        </radialGradient>
        <Dots id={`${id}d`} color="#0B0A14" size={5} r={1.25} />
        <Dots id={`${id}p`} color="#ffd6ea" size={5} r={1.1} angle={15} />
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFB2DD" /><stop offset="1" stopColor="#ff79c6" />
        </linearGradient>
        <clipPath id={`${id}c`}><circle cx={cx} cy={cy} r={R - 10} /></clipPath>
      </defs>
      {/* misregistered rim */}
      <circle cx={cx - 3} cy={cy + 1} r={R + 4} fill="none" stroke="#8BE9FD" strokeWidth="3" opacity=".55" />
      <circle cx={cx + 3} cy={cy - 1} r={R + 4} fill="none" stroke="#FF79C6" strokeWidth="3" opacity=".5" />
      <circle cx={cx} cy={cy} r={R + 4} fill="#F8F8F2" stroke={INK} strokeWidth="4" />
      <circle cx={cx} cy={cy} r={R - 6} fill={`url(#${id}f)`} stroke={INK} strokeWidth="3" />
      {/* day numerals on the paper bezel */}
      {days.map((d, i) => {
        const a = (i + 0.5) * (360 / 7);
        const [x, y] = pt(a, R - 1);
        return <text key={d} x={x} y={y} className={s.dayText} textAnchor="middle" dominantBaseline="central" transform={`rotate(${a > 90 && a < 270 ? a + 180 : a} ${x} ${y})`}>{d}</text>;
      })}
      <g clipPath={`url(#${id}c)`}>
        {/* shadow half of the face in halftone */}
        <path d={`M${cx - R},${cy} A${R},${R} 0 0 0 ${cx + R},${cy} Z`} fill={`url(#${id}d)`} opacity=".55" transform={`rotate(-30 ${cx} ${cy})`} />
        {/* the seventh day */}
        <path d={arc(start, start + slice, R)} fill={`url(#${id}s)`} />
        <path d={arc(start, start + slice, R)} fill={`url(#${id}p)`} opacity=".6" />
        <path d={arc(start, start + slice, R)} fill="none" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        {/* day spokes */}
        {days.map((_, i) => {
          const [x0, y0] = pt(i * (360 / 7), 24), [x1, y1] = pt(i * (360 / 7), R);
          return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke="#eee9ff" strokeOpacity=".22" strokeWidth="1" strokeDasharray="3 4" />;
        })}
        <circle cx={cx} cy={cy} r={R - 34} fill="none" stroke="#eee9ff" strokeOpacity=".16" strokeDasharray="2 5" />
      </g>
      {/* the hand: cyan, with a pink ghost, held to the minute */}
      <g className={s.hand} style={{ transform: `rotate(${hand}deg)`, transformOrigin: `${cx}px ${cy}px` }}>
        <path d={`M${cx},${cy - R + 18} L${cx + 7},${cy - 8} L${cx},${cy + 14} L${cx - 7},${cy - 8} Z`} fill="#FF79C6" opacity=".55" transform="translate(3 0)" />
        <path d={`M${cx},${cy - R + 18} L${cx + 7},${cy - 8} L${cx},${cy + 14} L${cx - 7},${cy - 8} Z`} fill="#8BE9FD" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
        <path d={`M${cx},${cy - R + 24} L${cx + 2.5},${cy - 10} L${cx},${cy - 4} Z`} fill="#F8F8F2" opacity=".8" />
      </g>
      <circle cx={cx} cy={cy} r="8" fill="#F8F8F2" stroke={INK} strokeWidth="3" />
      {/* two candles, flames held on twos */}
      {[0, 1].map((k) => {
        const x = 38 + k * 34, top = 168 - k * 12;
        return (
          <g key={k}>
            <rect x={x - 9} y={top} width="18" height={242 - top} fill="#F8F8F2" stroke={INK} strokeWidth="3" />
            <rect x={x + 2} y={top + 2} width="5" height={238 - top} fill={`url(#${id}d)`} opacity=".5" />
            <path d={`M${x - 9},${top + 10} q5 6 9 0 q5 -6 9 0`} fill="none" stroke={INK} strokeWidth="1.5" opacity=".35" />
            <line x1={x} y1={top} x2={x} y2={top - 7} stroke={INK} strokeWidth="2" />
            <g className={s.flame} style={{ animationDelay: `${k * -0.37}s`, transformOrigin: `${x}px ${top - 6}px` }}>
              <ellipse cx={x} cy={top - 22} rx="15" ry="20" fill="#FFC27D" opacity=".18" />
              <path d={`M${x},${top - 36} C${x + 9},${top - 22} ${x + 8},${top - 8} ${x},${top - 6} C${x - 8},${top - 8} ${x - 9},${top - 22} ${x},${top - 36} Z`} fill="#FFC27D" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
              <path d={`M${x},${top - 24} C${x + 4},${top - 16} ${x + 3},${top - 10} ${x},${top - 9} C${x - 3},${top - 10} ${x - 4},${top - 16} ${x},${top - 24} Z`} fill="#F8F8F2" />
            </g>
          </g>
        );
      })}
      <rect x="14" y="240" width="106" height="9" fill="#2a2048" stroke={INK} strokeWidth="3" />
    </svg>
  );
}

/** In defense of Goliath: the site's own giant, the &, taking the stone. */
export function GoliathAmp() {
  const id = uid(useId());
  return (
    <svg className={s.amp} viewBox="0 0 320 300" aria-hidden>
      <defs>
        <Dots id={`${id}d`} color="#0B0A14" size={6} r={1.7} />
        <Dots id={`${id}l`} color="#e8dcff" size={5} r={1.1} angle={20} />
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d6c8ff" /><stop offset=".55" stopColor="#B39DFF" /><stop offset="1" stopColor="#7d63d8" />
        </linearGradient>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#F8F8F2" stopOpacity="0" /><stop offset="1" stopColor="#F8F8F2" stopOpacity=".95" />
        </linearGradient>
      </defs>
      {/* radiating speed burst behind */}
      <g opacity=".5">
        {Array.from({ length: 26 }, (_, i) => {
          const a = (i / 26) * Math.PI * 2;
          return <line key={i} x1={f(196 + Math.cos(a) * 40)} y1={f(92 + Math.sin(a) * 40)} x2={f(196 + Math.cos(a) * 240)} y2={f(92 + Math.sin(a) * 240)} stroke="#FFB2DD" strokeWidth={i % 3 ? 1 : 2.4} opacity={i % 2 ? 0.5 : 0.9} />;
        })}
      </g>
      {/* the giant: misregistered plates, then key, shading and highlight */}
      <g className={s.ampGlyph}>
        <text x="182" y="276" textAnchor="middle" className={s.ampText} fill="#8BE9FD" opacity=".7" transform="translate(-7 3)">&amp;</text>
        <text x="182" y="276" textAnchor="middle" className={s.ampText} fill="#FF79C6" opacity=".65" transform="translate(6 -2)">&amp;</text>
        <text x="182" y="276" textAnchor="middle" className={s.ampText} fill={`url(#${id}g)`} stroke={INK} strokeWidth="5" paintOrder="stroke">&amp;</text>
        <text x="182" y="276" textAnchor="middle" className={s.ampText} fill={`url(#${id}g)`}>&amp;</text>
        <text x="182" y="276" textAnchor="middle" className={s.ampText} fill={`url(#${id}d)`} opacity=".5" style={{ clipPath: 'inset(55% 0 0 0)' }}>&amp;</text>
        <text x="182" y="276" textAnchor="middle" className={s.ampText} fill={`url(#${id}l)`} opacity=".55" style={{ clipPath: 'inset(0 0 70% 0)' }}>&amp;</text>
      </g>
      {/* the stone's flight: smear lines, then the stone */}
      <g className={s.stone}>
        {[0, 1, 2, 3].map((i) => <line key={i} x1={8 + i * 6} y1={150 - i * 15 + 4} x2={150 - i * 4} y2={104 - i * 2} stroke={`url(#${id}m)`} strokeWidth={4 - i * 0.6} strokeLinecap="round" opacity={0.8 - i * 0.15} />)}
        <path d="M18,152 L150,104" stroke={`url(#${id}m)`} strokeWidth="7" strokeLinecap="round" />
        <path d="M138,92 l14,-5 l12,6 l3,12 l-9,10 l-14,1 l-9,-9 z" fill="#c9c2d9" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M144,96 l8,-3 l6,3" fill="none" stroke="#F8F8F2" strokeWidth="2" strokeLinecap="round" />
        <path d="M150,113 l9,-1 l5,-6" fill="none" stroke={INK} strokeWidth="1.5" opacity=".4" />
      </g>
    </svg>
  );
}

function gearPath(cx: number, cy: number, teeth: number, r0: number, r1: number) {
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2, d = (Math.PI * 2) / teeth;
    const seq = [[a, r0], [a + d * 0.12, r1], [a + d * 0.42, r1], [a + d * 0.54, r0]];
    seq.forEach(([ang, rad]) => pts.push(`${(cx + Math.cos(ang) * rad).toFixed(1)},${(cy + Math.sin(ang) * rad).toFixed(1)}`));
  }
  return `M${pts.join('L')}Z`;
}

/** Mechanized humans: two gears meshing, stepping a tooth at a time. */
export function Gears() {
  const id = uid(useId());
  return (
    <svg className={s.gears} viewBox="0 0 200 120" aria-hidden>
      <defs><Dots id={`${id}d`} color="#0B0A14" size={4.5} r={1.1} /></defs>
      <g className={s.gearA} style={{ transformOrigin: '70px 62px' }}>
        <path d={gearPath(70, 62, 12, 38, 48)} fill="#8BE9FD" opacity=".5" transform="translate(-3 1)" />
        <path d={gearPath(70, 62, 12, 38, 48)} fill="#B39DFF" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d={gearPath(70, 62, 12, 38, 48)} fill={`url(#${id}d)`} opacity=".45" style={{ clipPath: 'inset(50% 0 0 0)' }} />
        <circle cx="70" cy="62" r="20" fill="#1d1630" stroke={INK} strokeWidth="3" />
        <circle cx="70" cy="62" r="7" fill="#F8F8F2" stroke={INK} strokeWidth="2.5" />
      </g>
      <g className={s.gearB} style={{ transformOrigin: '146px 46px' }}>
        <path d={gearPath(146, 46, 8, 22, 31)} fill="#FF79C6" opacity=".45" transform="translate(3 -1)" />
        <path d={gearPath(146, 46, 8, 22, 31)} fill="#FFB2DD" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="146" cy="46" r="9" fill="#1d1630" stroke={INK} strokeWidth="2.5" />
      </g>
    </svg>
  );
}

/** Stocks: a hand-inked candlestick chart over a halftone area. */
export function StockChart() {
  const id = uid(useId());
  const r = rng(321);
  let v = 0;
  const raw = Array.from({ length: 24 }, () => { const o = v; v += (r() - 0.45) * 16; return { o, c: v, w1: r() * 7, w2: r() * 7 }; });
  const lo = Math.min(...raw.map((k) => Math.min(k.o, k.c))) - 8, hi = Math.max(...raw.map((k) => Math.max(k.o, k.c))) + 8;
  const y = (val: number) => f(112 - ((val - lo) / (hi - lo)) * 100);
  const candles = raw.map((k, i) => ({ x: 16 + i * 12.4, o: y(k.o), c: y(k.c), hi: y(Math.max(k.o, k.c) + k.w1), lo: y(Math.min(k.o, k.c) - k.w2) }));
  const line = candles.map((k, i) => `${i ? 'L' : 'M'}${k.x},${k.c}`).join('');
  return (
    <svg className={s.chart} viewBox="0 0 316 120" preserveAspectRatio="none" aria-hidden>
      <defs><Dots id={`${id}d`} color="#FFB2DD" size={5} r={1.15} /></defs>
      {[24, 54, 84].map((yy) => <line key={yy} x1="0" x2="316" y1={yy} y2={yy} stroke="#eee9ff" strokeOpacity=".1" strokeDasharray="2 5" vectorEffect="non-scaling-stroke" />)}
      <path d={`${line}L${candles[candles.length - 1].x},120L${candles[0].x},120Z`} fill={`url(#${id}d)`} opacity=".5" />
      <path d={line} fill="none" stroke="#8BE9FD" strokeWidth="2" vectorEffect="non-scaling-stroke" opacity=".6" transform="translate(-2 1)" />
      <path d={line} fill="none" stroke="#FF79C6" strokeWidth="2" vectorEffect="non-scaling-stroke" opacity=".5" transform="translate(2 -1)" />
      {candles.map((k, i) => {
        const up = k.c < k.o;
        return (
          <g key={i}>
            <line x1={k.x} x2={k.x} y1={k.hi} y2={k.lo} stroke={INK} strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
            <rect x={k.x - 4} y={Math.min(k.o, k.c)} width="8" height={Math.max(2, f(Math.abs(k.o - k.c)))} fill={up ? '#7ddebf' : '#FF79C6'} stroke={INK} strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
          </g>
        );
      })}
    </svg>
  );
}

/** Experience: a figure on a ledge at dusk, thinking (the bubble trails from his head). */
export function Thinker() {
  const id = uid(useId());
  return (
    <svg className={s.thinker} viewBox="0 0 220 170" aria-hidden>
      <defs>
        <Dots id={`${id}d`} color="#0B0A14" size={4.5} r={1.15} />
      <g id={`${id}fig`}>
        {/* sitting in profile, knees up, arms around them, facing right */}
        <path d="M86,128 C84,112 86,96 92,84 C96,76 106,72 114,74 C122,76 126,84 126,92 L128,104 C136,100 148,98 158,102 L164,106 C166,112 162,118 156,118 L136,116 C138,122 138,126 136,128 Z" />
        {/* shin hanging over the ledge */}
        <path d="M150,112 C156,120 158,132 156,150 L148,150 C146,138 144,126 140,118 Z" />
        <path d="M146,150 h14 l2,6 h-18 z" />
        {/* head */}
        <circle cx="114" cy="56" r="15" />
        <path d="M102,50 C104,40 118,36 126,44 C122,44 114,46 110,52 Z" />
      </g>
      </defs>
      {/* ledge */}
      <path d="M-60,128 H1400 V240 H-60 Z" fill="#2a2048" stroke={INK} strokeWidth="3" />
      <path d="M-60,128 H1400 V138 H-60 Z" fill="#3d2e62" stroke={INK} strokeWidth="3" />
      <rect x="-60" y="140" width="1460" height="100" fill={`url(#${id}d)`} opacity=".55" />
      {/* misregistered figure ghosts */}
      <g transform="translate(-3 1)" opacity=".5"><use href={`#${id}fig`} fill="#8BE9FD" /></g>
      <g transform="translate(3 -1)" opacity=".45"><use href={`#${id}fig`} fill="#FF79C6" /></g>
      <use href={`#${id}fig`} fill="#141022" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {/* rim light from the dusk */}
      <path d="M121,46 C128,52 128,62 122,68" fill="none" stroke="#FFB2DD" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M124,86 L126,100" fill="none" stroke="#FFB2DD" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M160,104 C164,108 164,113 160,116" fill="none" stroke="#FFB2DD" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Books card: a shelf of spines in the books page's colours. */
export function SpineRow() {
  const spines = [
    ['#FFB86C', 64, 15], ['#FF5555', 72, 12], ['#50FA7B', 58, 18], ['#8BE9FD', 76, 14], ['#FF5555', 66, 20], ['#BD93F9', 54, 12],
    ['#FF5555', 70, 13], ['#50FA7B', 62, 16], ['#BD93F9', 74, 14], ['#50FA7B', 60, 12], ['#F8F8F2', 52, 15], ['#8BE9FD', 68, 13],
    ['#FFB86C', 58, 17], ['#8BE9FD', 72, 14], ['#BD93F9', 64, 19], ['#F1FA8C', 78, 24],
  ] as const;
  let x = 4;
  return (
    <svg className={s.spines} viewBox="0 0 280 86" preserveAspectRatio="xMinYMax meet" aria-hidden>
      {spines.map(([c, h, w], i) => {
        const g = (
          <g key={i} transform={i === 9 ? `rotate(12 ${x + w} 80)` : undefined}>
            <rect x={x} y={80 - h} width={w} height={h} fill={c} stroke={INK} strokeWidth="2.5" />
            <rect x={x + w * 0.62} y={80 - h + 1} width={w * 0.38 - 1} height={h - 2} fill={INK} opacity=".22" />
            <line x1={x + 2} x2={x + w - 2} y1={80 - h + 7} y2={80 - h + 7} stroke={INK} strokeWidth="1.5" opacity=".55" />
            <line x1={x + 2} x2={x + w - 2} y1={74} y2={74} stroke={INK} strokeWidth="1.5" opacity=".55" />
          </g>
        );
        x += w + (i === 8 ? 6 : 0);
        return g;
      })}
      <rect x="0" y="80" width="280" height="6" fill="#3b2f5d" stroke={INK} strokeWidth="2.5" />
    </svg>
  );
}

/** Cities card: a strip of skyline with a pin over it. */
export function CityStrip({ width = 320, seed = 77 }: { width?: number; seed?: number }) {
  const id = uid(useId());
  const r = rng(seed);
  const towers: { x: number; w: number; h: number; k: number }[] = [];
  let x = 0;
  while (x < width) { const w = 10 + r() * 22, h = 18 + r() * 46; towers.push({ x, w, h, k: r() }); x += w - 1; }
  return (
    <svg className={s.city} viewBox={`0 0 ${width} 84`} preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs><Dots id={`${id}d`} color="#0B0A14" size={4} r={1} /></defs>
      <g transform="translate(-2 1)" opacity=".45">{towers.map((t, i) => <rect key={i} x={t.x} y={84 - t.h} width={t.w} height={t.h} fill="#8BE9FD" />)}</g>
      {towers.map((t, i) => (
        <g key={i}>
          <rect x={t.x} y={84 - t.h} width={t.w} height={t.h} fill={i % 3 ? '#3d2e62' : '#4a3a78'} stroke={INK} strokeWidth="2" />
          {t.k < 0.3 && <rect x={t.x + t.w / 2 - 1} y={84 - t.h - 10} width="2" height="10" fill={INK} />}
          {Array.from({ length: Math.floor(t.h / 9) }, (_, j) => (r() < 0.35 ? <rect key={j} x={t.x + 3 + (j % 2) * (t.w / 2 - 2)} y={84 - t.h + 5 + j * 8} width="3" height="3.5" fill={r() < 0.2 ? '#8BE9FD' : r() < 0.5 ? '#FFB2DD' : '#FFC27D'} /> : null))}
        </g>
      ))}
      <rect x="0" y="60" width={width} height="24" fill={`url(#${id}d)`} opacity=".5" />
    </svg>
  );
}

/** Speed lines for a panel corner (Planes). */
export function SpeedLines({ className }: { className?: string }) {
  const r = rng(12);
  return (
    <svg className={className} viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden>
      {Array.from({ length: 18 }, (_, i) => {
        const y = 8 + r() * 184, len = 60 + r() * 160, x = 400 - len - r() * 60;
        return <line key={i} x1={x} x2={x + len} y1={y} y2={y} stroke="#F8F8F2" strokeWidth={0.6 + r() * 1.6} strokeLinecap="round" opacity={0.25 + r() * 0.5} />;
      })}
    </svg>
  );
}
