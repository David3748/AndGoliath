import React, { useEffect, useMemo, useRef } from 'react';
import { makeCloud, makeLayer, SKY_H, SKY_W } from './skyline';
import s from './comic.module.css';

// The fixed painted world behind a page: sky, cel-shaded clouds, a moon, three
// layers of city in the dusk haze (Copenhagen gables, New York water towers,
// Washington's obelisk, London's clock tower, Florence's dome), halftone, grain.
// Colours come from CSS variables on the shell so a page can retint it.

export type Mood = 'dusk' | 'night' | 'haze';

export type Palette = Partial<Record<'sky0' | 'sky1' | 'sky2' | 'sky3' | 'glow' | 'far' | 'mid' | 'near' | 'accent' | 'accent2', string>>;

// the moods, as CSS variables the frame sets on the page (site/SiteFrame)
export const MOODS: Record<Mood, Palette> = {
  // the homepage's lavender dusk
  dusk: { sky0: '#1c1a33', sky1: '#4b3f7d', sky2: '#a996d8', sky3: '#dcc4ea', glow: '#ff9ed2', far: '#7f71b6', mid: '#4a3f7a', near: '#1b1a30', accent: '#B39DFF', accent2: '#FF79C6' },
  // deep night over the city
  night: { sky0: '#0b0c18', sky1: '#191b38', sky2: '#3a3268', sky3: '#5d4a8a', glow: '#b39dff', far: '#352f62', mid: '#221f42', near: '#0e0f1c', accent: '#8BE9FD', accent2: '#FF79C6' },
  // coming down: a warmer horizon
  haze: { sky0: '#1a1830', sky1: '#3e3572', sky2: '#9180c6', sky3: '#eab8cb', glow: '#ffb86c', far: '#8a78bb', mid: '#51457f', near: '#1a1930', accent: '#B39DFF', accent2: '#FF79C6' },
};

interface Props {
  mood?: Mood;
  clouds?: boolean;
  moon?: boolean;
  stars?: boolean;
  aurora?: boolean;
  seed?: number;
  /** how far up the screen the city reaches (0..1 of the viewport height) */
  reach?: number;
  /** where the moon hangs, [left %, top %] */
  moonAt?: [number, number];
}

const FAR = { minH: 150, maxH: 330, minW: 60, maxW: 150, gap: 0, windows: 0.05, pitch: [16, 22] as [number, number], win: [5, 7] as [number, number] };
const MID = { minH: 90, maxH: 250, minW: 70, maxW: 170, gap: 4, windows: 0.12, pitch: [15, 20] as [number, number], win: [6, 8] as [number, number] };
const NEAR = { minH: 50, maxH: 190, minW: 90, maxW: 210, gap: 6, windows: 0.2, pitch: [16, 21] as [number, number], win: [7, 9] as [number, number] };

const CLOUDS = [
  { x: 6, y: 18, w: 300, seed: 3, dur: 210, o: 0.95 },
  { x: 58, y: 12, w: 220, seed: 11, dur: 260, o: 0.8 },
  { x: 80, y: 30, w: 360, seed: 23, dur: 190, o: 0.9 },
  { x: 30, y: 34, w: 180, seed: 41, dur: 240, o: 0.7 },
  { x: 44, y: 22, w: 140, seed: 57, dur: 300, o: 0.6 },
];

const STARS = Array.from({ length: 46 }, (_, i) => {
  const a = Math.sin(i * 91.7) * 43758.5453;
  const b = Math.sin(i * 12.9) * 15731.743;
  return { x: Math.round((a - Math.floor(a)) * 1000) / 10, y: Math.round((b - Math.floor(b)) * 460) / 10, r: i % 7 === 0 ? 1.6 : i % 3 === 0 ? 1.1 : 0.7, tw: i % 5 === 0 };
});

const DuskBackdrop: React.FC<Props> = ({ mood = 'dusk', clouds = true, moon = true, stars = true, aurora = false, seed = 1, reach = 0.46, moonAt }) => {
  const farRef = useRef<HTMLDivElement>(null);
  const midRef = useRef<HTMLDivElement>(null);
  const nearRef = useRef<HTMLDivElement>(null);
  const cloudRef = useRef<HTMLDivElement>(null);

  const layers = useMemo(() => ({
    far: makeLayer({ seed: seed * 7 + 1, ...FAR, landmarks: ['dome', 'clock', 'obelisk', 'spire'] }),
    mid: makeLayer({ seed: seed * 7 + 2, ...MID, landmarks: ['gable', 'gable', 'water', 'dome', 'clock'] }),
    near: makeLayer({ seed: seed * 7 + 3, ...NEAR, landmarks: ['water', 'gable', 'setback'] }),
  }), [seed]);
  const cloudPaths = useMemo(() => CLOUDS.map((c) => makeCloud(c.seed + seed, c.w)), [seed]);

  // a slow descent: as the page scrolls the city rises a little, nearer layers faster
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const apply = () => {
      raf = 0;
      const y = window.scrollY;
      const max = window.innerHeight * 0.09;
      const t = (k: number) => `translate3d(0, ${(-Math.min(y * k, max * k * 12)).toFixed(1)}px, 0)`;
      if (farRef.current) farRef.current.style.transform = t(0.012);
      if (midRef.current) midRef.current.style.transform = t(0.03);
      if (nearRef.current) nearRef.current.style.transform = t(0.06);
      if (cloudRef.current) cloudRef.current.style.transform = `translate3d(0, ${(Math.min(y * 0.05, 80)).toFixed(1)}px, 0)`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(apply); };
    window.addEventListener('scroll', onScroll, { passive: true });
    apply();
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);

  const city = (key: 'far' | 'mid' | 'near', ref: React.RefObject<HTMLDivElement>, h: number) => {
    const L = layers[key];
    return (
      <div ref={ref} className={`${s.city} ${s['city_' + key]}`} style={{ height: `${(h * 100).toFixed(1)}vh` }}>
        <svg viewBox={`0 0 ${SKY_W} ${SKY_H}`} preserveAspectRatio="xMidYMax slice" aria-hidden>
          {key === 'near' && (
            <>
              {/* misregistered plates: the cyan and pink ghosts of the near city */}
              <path d={L.body} className={s.ghostC} transform="translate(-5 -2)" />
              <path d={L.body} className={s.ghostP} transform="translate(5 1)" />
            </>
          )}
          <path d={L.body} className={s.body} />
          <path d={L.shade} fill={`url(#ht-${key}-${seed})`} className={s.shade} />
          <path d={L.windows.warm} className={s.wWarm} />
          <path d={L.windows.lav} className={s.wLav} />
          <path d={L.windows.pink} className={s.wPink} />
          <path d={L.windows.cyan} className={s.wCyan} />
          <path d={L.rim} className={s.rim} />
          <rect x="0" y={SKY_H * 0.35} width={SKY_W} height={SKY_H * 0.65} fill={`url(#fog-${key}-${seed})`} />
          <defs>
            <pattern id={`ht-${key}-${seed}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <circle cx="3.5" cy="3.5" r={key === 'near' ? 2.1 : 1.7} className={s.htDot} />
            </pattern>
            <linearGradient id={`fog-${key}-${seed}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" className={s.fog0} />
              <stop offset="1" className={s[`fog1_${key}`]} />
            </linearGradient>
          </defs>
        </svg>
      </div>
    );
  };

  return (
    <div className={`${s.world} ${s['mood_' + mood]}`} aria-hidden>
      <div className={s.sky} />
      {aurora && <div className={s.aurora}><i /><i /></div>}
      {stars && (
        <svg className={s.stars} viewBox="0 0 100 100" preserveAspectRatio="none">
          {STARS.map((st, i) => (
            <circle key={i} cx={st.x} cy={st.y} r={Math.round(st.r * 12) / 100} className={st.tw ? s.twinkle : undefined} style={st.tw ? { animationDelay: `${(i % 9) * 0.37}s` } : undefined} />
          ))}
        </svg>
      )}
      {moon && (
        <svg className={s.moon} viewBox="-60 -60 120 120" style={moonAt ? { left: `${moonAt[0]}%`, top: `${moonAt[1]}%`, right: 'auto' } : undefined}>
          <defs>
            <mask id={`moonmask-${seed}`}>
              <rect x="-60" y="-60" width="120" height="120" fill="#fff" />
              <circle cx="17" cy="-11" r="30" fill="#000" />
            </mask>
            <pattern id={`moondots-${seed}`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
              <circle cx="2.5" cy="2.5" r="1.1" fill="#b39dff" opacity="0.55" />
            </pattern>
          </defs>
          <circle r="44" className={s.moonGlow} />
          <g mask={`url(#moonmask-${seed})`}>
            <circle r="30" cx="-2" cy="1" fill="#8BE9FD" opacity="0.5" />
            <circle r="30" cx="2" cy="-1" fill="#FF79C6" opacity="0.45" />
            <circle r="30" fill="#FFF4DC" />
            <circle r="30" fill={`url(#moondots-${seed})`} />
          </g>
        </svg>
      )}
      {clouds && (
        <div ref={cloudRef} className={s.cloudLayer}>
          {CLOUDS.map((c, i) => (
            <svg key={i} className={s.cloud} viewBox={`${-c.w * 0.1} ${-c.w * 0.62} ${c.w * 1.2} ${c.w * 0.64}`}
              style={{ left: `${c.x}%`, top: `${c.y}%`, width: `clamp(${Math.round(c.w * 0.45)}px, ${(c.w / 14).toFixed(1)}vw, ${Math.round(c.w * 1.1)}px)`, opacity: c.o, animationDuration: `${c.dur}s`, animationDelay: `${-i * 37}s` }}>
              <defs>
                <clipPath id={`cl-${seed}-${i}`}><rect x={-c.w} y={-c.w * 2} width={c.w * 3} height={c.w * 2} /></clipPath>
                <clipPath id={`cs-${seed}-${i}`}><rect x={-c.w} y={-c.w * 0.13} width={c.w * 3} height={c.w} /></clipPath>
                <pattern id={`cd-${seed}-${i}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <circle cx="3" cy="3" r="1.5" className={s.cloudDot} />
                </pattern>
              </defs>
              <g clipPath={`url(#cl-${seed}-${i})`}>
                <path d={cloudPaths[i]} className={s.cloudRim} />
                <path d={cloudPaths[i]} className={s.cloudLit} transform={`translate(${c.w * 0.012} ${c.w * 0.022})`} />
                <g clipPath={`url(#cs-${seed}-${i})`}>
                  <path d={cloudPaths[i]} className={s.cloudShade} />
                  <path d={cloudPaths[i]} fill={`url(#cd-${seed}-${i})`} />
                </g>
              </g>
            </svg>
          ))}
        </div>
      )}
      <div className={s.haze} />
      {city('far', farRef, reach)}
      {city('mid', midRef, reach * 0.78)}
      {city('near', nearRef, reach * 0.56)}
      <div className={s.halftone} />
      <div className={s.grain} />
      <div className={s.vignette} />
    </div>
  );
};

export default DuskBackdrop;
