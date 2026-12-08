import type { NextPage } from 'next';
import React from 'react';
import SiteFrame from '../components/site/SiteFrame';
import Lightbox, { useLightbox } from '../components/gallery-comic/Lightbox';
import { byFile, pad, PHOTOS, PLACES } from '../components/gallery-comic/data';
import { FALL_PANELS } from '../components/fall/content';
import d from '../components/dusk/dusk.module.css';
import s from '../components/gallery-comic/d.module.css';

// The Gallery: the photos laid out as one inked comic page and left to speak. Panel sizes follow
// each photo's own shape (tiers sized so almost nothing is cropped), Florence opens as the
// splash, and the only print treatment is a fine ink halftone in each photo's deepest shadows,
// pre-rendered at build time (scripts/gallery-print.mjs). Clicking opens the untouched original.

const ISSUE = FALL_PANELS.find((p) => p.id === 'gallery');
const WHEN: Record<string, string> = {
  '20230619_131140': 'June 2023', DSCF1764: 'July 2025', DSCF1809: 'August 2025', DSCF1949: 'August 2025',
  DSCF2141: 'September 2025', DSCF2143: 'September 2025', DSCF2270: 'September 2025', DSCF2358: 'September 2025',
  DSCF2369: 'September 2025', DSCF2529: 'October 2025', DSCF2826: 'November 2025', DSCF3550: 'December 2025', DSCF3760: 'December 2025',
};

type Pt = [number, number];
interface Cell { file: string; area: string; focus?: string; cap?: 'tl' | 'tr' | 'bl' | 'br'; poly?: Pt[] }
// Two tiers break the grid with slanted gutters, drawn on a board of `w`×1000 units
// (the tier's own shape), so the slant stays parallel at any width.
// each tier's grid is sized from its photos' aspect ratios so the panels barely crop
const TIERS: { cls: string; cells: Cell[]; w?: number }[] = [
  { cls: s.splashTier, cells: [{ file: 'DSCF3760', area: 'a', focus: '50% 78%', cap: 'bl' }] },
  { cls: s.t1, w: 1490, cells: [
    { file: '20230619_131140', area: 'a', cap: 'tl', poly: [[0, 0], [735, 0], [715, 1000], [0, 1000]] },
    { file: 'DSCF1764', area: 'b', cap: 'tl', poly: [[754, 0], [1490, 0], [1490, 462], [744.1, 497]] },
    { file: 'DSCF1949', area: 'c', cap: 'bl', poly: [[743.7, 516], [1490, 481], [1490, 1000], [734, 1000]] },
  ] },
  { cls: s.t2, cells: [{ file: 'DSCF1809', area: 'a', focus: '50% 62%', cap: 'tl' }] },
  { cls: s.t3, cells: [
    { file: 'DSCF2143', area: 'a', cap: 'tl' },
    { file: 'DSCF2270', area: 'b', cap: 'bl' },
    { file: 'DSCF2369', area: 'c', cap: 'bl' },
  ] },
  { cls: s.t4, cells: [
    { file: 'DSCF2358', area: 'a', cap: 'tl' },
    { file: 'DSCF2141', area: 'b', cap: 'tl' },
    { file: 'DSCF2529', area: 'c', cap: 'bl' },
  ] },
  { cls: s.t5, w: 3050, cells: [
    { file: 'DSCF2826', area: 'a', cap: 'tl', poly: [[0, 0], [1585, 0], [1485, 1000], [0, 1000]] },
    { file: 'DSCF3550', area: 'b', cap: 'tr', poly: [[1623, 0], [3050, 0], [3050, 1000], [1523, 1000]] },
  ] },
];

// a slanted panel: placed at its polygon's bounds, clipped to the polygon
const cut = (poly: Pt[], w: number): React.CSSProperties => {
  const xs = poly.map((q) => q[0]), ys = poly.map((q) => q[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), bw = Math.max(...xs) - x0, bh = Math.max(...ys) - y0;
  return {
    ['--l' as string]: `${((x0 / w) * 100).toFixed(3)}%`, ['--t' as string]: `${(y0 / 10).toFixed(3)}%`,
    ['--w' as string]: `${((bw / w) * 100).toFixed(3)}%`, ['--h' as string]: `${(bh / 10).toFixed(3)}%`,
    ['--clip' as string]: `polygon(${poly.map(([x, y]) => `${(((x - x0) / bw) * 100).toFixed(2)}% ${(((y - y0) / bh) * 100).toFixed(2)}%`).join(',')})`,
  };
};

const Gallery: NextPage = () => {
  const lb = useLightbox();
  let n = 0;
  return (
    <SiteFrame title="&Goliath | Gallery" sky={{ kind: 'skyline', mood: 'night' }}>
      <header className={`${d.cover} ${s.cover}`}>
        <div className={d.micro}>{ISSUE?.kicker}</div>
        <h1 className={d.title} data-text="Gallery">Gallery</h1>
        <p className={s.count}>{pad(PHOTOS.length)} photographs from {PLACES} places</p>
      </header>

      <section className={s.page} aria-label="Photos">
        {TIERS.map((tier, ti) => (
          <div key={ti} className={`${s.tier} ${tier.cls} ${tier.w ? s.slant : ''}`}>
            {tier.cells.map((c) => {
              const p = byFile(c.file);
              const k = ++n;
              const splash = ti === 0;
              return (
                <button key={c.file} type="button" className={`${s.panel} ${p.aspect < 1 ? s.tall : ''}`} style={{ gridArea: c.area, ['--ar' as string]: p.aspect, ...(c.poly && tier.w ? cut(c.poly, tier.w) : {}) }}
                  onClick={() => lb.open(p.i)} aria-label={`${p.location}, ${WHEN[c.file]}: open the original photo`}>
                  <img
                    src={`/gallery/print/thumb/${c.file}.jpg`}
                    srcSet={`/gallery/print/thumb/${c.file}.jpg 800w, /gallery/print/full/${c.file}.jpg 1600w`}
                    sizes={splash ? '(max-width: 760px) 94vw, 1240px' : '(max-width: 760px) 94vw, 50vw'}
                    alt="" loading={ti < 2 ? 'eager' : 'lazy'} decoding="async"
                    style={{ objectPosition: c.focus || '50% 50%' }}
                  />
                  <span className={s.tone} aria-hidden />
                  <span className={`${s.cap} ${s[c.cap || 'tl']} ${splash ? s.capSplash : ''}`}>
                    <small>{pad(k)} · {WHEN[c.file]}</small>
                    <b>{p.location}</b>
                  </span>
                </button>
              );
            })}
            {tier.w && (
              <svg className={s.lines} viewBox={`0 0 ${tier.w} 1000`} preserveAspectRatio="none" aria-hidden>
                {tier.cells.map((c) => <polygon key={c.file} points={c.poly!.map((q) => q.join(',')).join(' ')} />)}
              </svg>
            )}
          </div>
        ))}
      </section>
      <Lightbox at={lb.at} close={lb.close} go={lb.go} variant="quiet" />
    </SiteFrame>
  );
};

export default Gallery;
