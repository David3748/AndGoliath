import React, { useEffect, useMemo, useRef } from 'react';
import { makeSkyline, cloudPath, type Mood } from './skyline';
import s from './dusk.module.css';

// The fixed backdrop behind the dusk pages: a painted sky, cel-shaded clouds (dusk) or moon and
// stars (night), and three hazed skyline layers that drift at different speeds as you scroll.

const PAL = {
  dusk: { far: ['#9d8fcf', '#9384c6'], mid: ['#5f50a0', '#44397c'], near: ['#2a2551', '#161430'], haze: '#c4b2e2', rim: ['#ffc6e4', '#ff9ccf', '#ff79c6'], dots: '#2b2457' },
  night: { far: ['#2f2a58', '#28244d'], mid: ['#2b2650', '#211d42'], near: ['#17152f', '#0c0b1c'], haze: '#54468a', rim: ['#8BE9FD', '#9fd7ff', '#B39DFF'], dots: '#0b0b1c' },
};

const CLOUDS = [
  { x: 120, y: 560, s: 0.9 }, { x: 700, y: 470, s: 0.62 }, { x: 1230, y: 300, s: 1.25 },
  { x: 1520, y: 470, s: 0.72 }, { x: 960, y: 200, s: 0.48 }, { x: 420, y: 600, s: 0.5 },
];

// integer LCG + rounding, so the server and the browser draw the same sky (no hydration drift)
const STARS = (() => {
  let seed = 1234567;
  const r = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  return Array.from({ length: 70 }, (_, i) => ({ x: Math.round(r() * 1600), y: Math.round(r() * 560), r: i % 9 === 0 ? 1.6 : i % 3 === 0 ? 1.1 : 0.7, tw: i % 7 === 0 }));
})();

export default function DuskSky({ mood }: { mood: Mood }) {
  const sky = useMemo(() => makeSkyline(mood), [mood]);
  const pal = PAL[mood];
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const upperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const speeds = [0.025, 0.06, 0.11];
    const apply = () => {
      raf = 0;
      const y = Math.min(window.scrollY, 4000);
      layerRefs.current.forEach((el, i) => { if (el) el.style.transform = `translate3d(0, ${Math.min(y * speeds[i], 140).toFixed(1)}px, 0)`; });
      if (upperRef.current) upperRef.current.style.transform = `translate3d(0, ${(-Math.min(y * 0.04, 90)).toFixed(1)}px, 0)`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(apply); };
    window.addEventListener('scroll', onScroll, { passive: true });
    apply();
    return () => { window.removeEventListener('scroll', onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);

  const fills = [pal.far, pal.mid, pal.near];
  const ALPHA = [0.22, 0.34, 0];
  const vb = `0 0 ${sky.width} ${sky.height}`;

  return (
    <div className={s.sky} data-mood={mood} aria-hidden>
      {/* upper sky: clouds or moon + stars */}
      <div ref={upperRef} className={s.upper}>
        <svg viewBox="0 0 1600 620" preserveAspectRatio="xMidYMin slice">
          <defs>
            <pattern id={`dots-${mood}`} width="7" height="7" patternUnits="userSpaceOnUse">
              <circle cx="3.5" cy="3.5" r="1.25" fill={pal.dots} />
            </pattern>
            <linearGradient id={`aur-${mood}`} x1="0" x2="1">
              <stop offset="0" stopColor="#8BE9FD" stopOpacity="0" />
              <stop offset=".3" stopColor="#8BE9FD" stopOpacity=".55" />
              <stop offset=".62" stopColor="#B39DFF" stopOpacity=".5" />
              <stop offset="1" stopColor="#FF79C6" stopOpacity="0" />
            </linearGradient>
            <radialGradient id={`halo-${mood}`}>
              <stop offset="0" stopColor="#d9ccff" stopOpacity=".28" />
              <stop offset=".45" stopColor="#B39DFF" stopOpacity=".1" />
              <stop offset="1" stopColor="#B39DFF" stopOpacity="0" />
            </radialGradient>
            <mask id={`crescent-${mood}`}>
              <circle cx="1310" cy="150" r="44" fill="#fff" />
              <circle cx="1330" cy="136" r="40" fill="#000" />
            </mask>
          </defs>
          {mood === 'dusk' ? (
            <g>
              {CLOUDS.map((c, i) => (
                <g key={i} opacity={0.42 + (c.s / 1.3) * 0.4}>
                  <clipPath id={`cc-${i}`}><rect x={c.x - 140 * c.s} y={c.y - 120 * c.s} width={280 * c.s} height={130 * c.s} /></clipPath>
                  <g clipPath={`url(#cc-${i})`}>
                    {/* the homepage's soft cloud: a lilac edge, a pale body, a lit core, a warm blush below */}
                    <path d={cloudPath(c, false)} fill="#cbb9e8" />
                    <path d={cloudPath({ ...c, y: c.y + 6 * c.s }, true)} fill="#dcd0f2" />
                    <path d={cloudPath({ ...c, y: c.y + 14 * c.s }, true)} fill="#f4eefc" opacity=".8" />
                    <path d={cloudPath({ ...c, y: c.y + 22 * c.s }, true)} fill="#f0b9d6" opacity=".35" />
                    <path d={cloudPath(c, false)} fill={`url(#dots-${mood})`} opacity=".06" />
                  </g>
                </g>
              ))}
            </g>
          ) : (
            <g>
              <path className={s.aurora} d="M-40 300 C 240 170, 420 330, 700 220 S 1150 120, 1380 230 S 1600 210, 1700 160 L 1700 250 C 1500 300, 1350 330, 1150 250 S 760 330, 520 330 S 160 300, -40 390 Z" fill={`url(#aur-${mood})`} />
              {STARS.map((st, i) => <circle key={i} cx={st.x} cy={st.y} r={st.r} fill="#F8F8F2" className={st.tw ? s.twinkle : undefined} style={st.tw ? { animationDelay: `${(i % 5) * 0.6}s` } : undefined} opacity={Math.round((0.35 + (st.r / 1.6) * 0.6) * 100) / 100} />)}
              <circle cx="1310" cy="150" r="120" fill={`url(#halo-${mood})`} />
              <rect x="1250" y="90" width="120" height="120" fill="#fbf3dc" mask={`url(#crescent-${mood})`} />
              <rect x="1250" y="90" width="120" height="120" fill={`url(#dots-${mood})`} opacity=".25" mask={`url(#crescent-${mood})`} />
            </g>
          )}
        </svg>
      </div>

      {/* the skyline, far to near */}
      {sky.layers.map((L, i) => (
        <div key={i} ref={(el) => { layerRefs.current[i] = el; }} className={`${s.layer} ${s['layer' + i]}`}>
          <svg viewBox={vb} preserveAspectRatio="xMidYMax slice">
            <defs>
              <linearGradient id={`haze-${mood}-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={pal.haze} stopOpacity="0" />
                <stop offset=".78" stopColor={pal.haze} stopOpacity={ALPHA[i] * 0.4} />
                <stop offset="1" stopColor={pal.haze} stopOpacity={ALPHA[i]} />
              </linearGradient>
              <linearGradient id={`body-${mood}-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset=".25" stopColor={fills[i][0]} />
                <stop offset="1" stopColor={fills[i][1]} />
              </linearGradient>
            </defs>
            <path d={L.body} fill={`url(#body-${mood}-${i})`} />
            {i > 0 && <path d={L.body} fill={`url(#dots-${mood})`} opacity={i === 1 ? 0.35 : 0.5} />}
            <path d={L.rim} fill={pal.rim[i]} opacity={i === 0 ? 0.25 : i === 1 ? 0.45 : 0.6} />
            {L.dark && <path d={L.dark} fill="#ffffff" opacity=".045" />}
            {Object.entries(L.windows).map(([c, d]) => <path key={c} d={d} fill={c} opacity={i === 1 ? 0.55 : 0.85} />)}
            <rect x="0" y="0" width={sky.width} height={sky.height} fill={`url(#haze-${mood}-${i})`} />
          </svg>
        </div>
      ))}
      <div className={s.ground} />
    </div>
  );
}
