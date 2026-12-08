import React from 'react';
import s from './projects.module.css';
import d from './dusk.module.css';

// Projects as a comic page: four full-bleed panels with slanted gutters, each project's picture
// printed in the dusk palette (tint, halftone, cyan/pink offset), a numbered tab, a caption box
// with the title, subtitle and stack, and a Bangers burst when you reach for it.

export interface PanelProject { title: string; subtitle: string; technologies: string[]; githubUrl: string; imageUrl?: string }

const kind = (title: string) => {
  if (title === '&Goliath') return 'Site';
  if (title === 'MMOthello') return 'Game';
  if (title === 'Are We Judgemental') return 'Analysis';
  if (title === 'Transit Topography') return 'Map';
  return 'Project';
};
// tall page-shaped screenshots are printed as a tilted card on a speed-burst instead of cropped full-bleed
const asCard = (title: string) => title === 'Are We Judgemental';
// how far to lean into a screenshot, and where: Transit Topography's map is its picture
const zoom = (title: string) => (title === 'Transit Topography' ? { ['--zoom' as string]: 2.45, ['--zo' as string]: '100% 50%' } : {});
const position = (title: string) => {
  if (title === 'Transit Topography') return '96% 46%';
  if (title === 'Are We Judgemental') return '50% 18%';
  if (title === 'MMOthello') return '42% 40%';
  return 'center';
};

function burstPoints(n: number, r0: number, r1: number, seed: number) {
  return Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2 + 0.2;
    const r = i % 2 ? r0 : r1 + ((i * 37 + seed * 11) % 19);
    return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r * 0.78).toFixed(1)}`;
  }).join(' ');
}

function Burst({ word, seed }: { word: string; seed: number }) {
  return (
    <span className={`${d.sfx} ${s.burst}`} aria-hidden>
      <svg viewBox="-110 -90 220 180">
        <polygon transform="translate(-6 5)" fill="#8BE9FD" opacity=".75" points={burstPoints(13, 40, 78, seed)} />
        <polygon transform="translate(6 -4)" fill="#FF79C6" opacity=".75" points={burstPoints(13, 40, 78, seed)} />
        <polygon fill="#F1FA8C" stroke="#0F111D" strokeWidth="5" strokeLinejoin="round" points={burstPoints(13, 36, 72, seed)} />
      </svg>
      <b>{word}!</b>
    </span>
  );
}

// The &Goliath panel's art: the site's own sling mark over a violet speed-burst and a giant ampersand.
function GoliathArt({ src }: { src: string }) {
  return (
    <div className={s.goliathArt}>
      <span className={s.rays} />
      <span className={s.bigAmp}>&amp;</span>
      <svg className={s.miniCity} viewBox="0 0 400 120" preserveAspectRatio="xMidYMax slice" aria-hidden>
        <path fill="#0f0d24" d="M0 120V78h22V60h18v18h14V40h26v80zM80 120V52h12V30h6v-14h2v14h6v22h12v68zM118 120V70h30V58h20v62zM168 120V36h34v84zM202 120V64h16V48h24v72zM242 120V80h28V54h10V24h4v30h10v66zM294 120V62h22V44h30v76zM346 120V72h20V58h34v62z" />
        <path fill="#ffb2dd" opacity=".55" d="M22 60h2v60h-2zM80 52h2v68h-2zM168 36h2v84h-2zM294 62h2v58h-2z" />
        <path fill="#ffd9a8" opacity=".85" d="M28 86h3v4h-3zM40 98h3v4h-3zM88 62h3v4h-3zM98 80h3v4h-3zM176 50h3v4h-3zM190 70h3v4h-3zM176 94h3v4h-3zM250 64h3v4h-3zM304 76h3v4h-3zM330 92h3v4h-3zM360 84h3v4h-3z" />
        <path fill="#8BE9FD" opacity=".8" d="M126 84h3v4h-3zM214 78h3v4h-3zM270 100h3v4h-3z" />
      </svg>
      <img src={src} alt="&Goliath" className={s.logo} />
      <span className={s.stone} />
    </div>
  );
}

export default function ProjectPanels({ projects }: { projects: PanelProject[] }) {
  return (
    <section className={s.page} aria-label="Projects">

      {projects.map((p, i) => {
        const k = kind(p.title);
        return (
          <a
            key={p.title}
            href={p.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${s.panel} ${s['p' + i]}`}
            style={{ animationDelay: `${0.12 + i * 0.12}s` }}
          >
            <span className={s.ink} aria-hidden />
            <span className={s.face}>
              <span className={s.art}>
                {p.title === '&Goliath' && p.imageUrl ? (
                  <GoliathArt src={p.imageUrl} />
                ) : p.imageUrl && asCard(p.title) ? (
                  <span className={s.cardArt}>
                    <span className={s.rays} />
                    <span className={s.cardBack} aria-hidden />
                    <img src={p.imageUrl} alt={p.title} loading="lazy" decoding="async" className={s.card} />
                  </span>
                ) : p.imageUrl ? (
                  <img src={p.imageUrl} alt={p.title} loading={i > 1 ? 'lazy' : 'eager'} decoding="async" style={{ objectPosition: position(p.title), ...zoom(p.title) }} />
                ) : (
                  <span className={s.initial}>{p.title.charAt(0)}</span>
                )}
                <span className={s.tint} aria-hidden />
                <span className={s.dots} aria-hidden />
                <span className={s.speed} aria-hidden />
              </span>
              <span className={s.tab}><b>No. {String(i + 1).padStart(2, '0')}</b> · {k}</span>
              <Burst word={k} seed={i} />
              <span className={s.caption}>
                <span className={s.ctitle}>{p.title}</span>
                <span className={s.dek}>{p.subtitle}</span>
                <span className={s.tags}>
                  {p.technologies.map((t) => <span key={t}>{t}</span>)}
                </span>
                <span className={s.open}>Open　↗</span>
              </span>
            </span>
          </a>
        );
      })}
    </section>
  );
}
