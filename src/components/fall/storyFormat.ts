// The plumbing behind story.ts. You shouldn't need to edit this file:
// it turns the readable list in story.ts into what the homepage draws.

import type { CityName } from './atlas';

export type SceneId = 'city' | 'clouds' | 'night' | 'aurora' | 'home';
export interface Scene { id: SceneId; name: string; length: number; city?: CityName; mood?: 'dusk' | 'night' }
export interface Block {
  scene: number;
  from: number;
  to: number;
  text: string;
  kicker?: string;
  sub?: string;
  link?: { label: string; href: string };
  place?: 'below' | 'top' | 'left' | 'right';
  size?: 'large';
}

export type Backdrop = CityName | 'clouds' | 'night' | 'aurora';

export interface Line {
  /** When it shows, as [start, end] of the scene: 0 = scene start, 1 = scene end. */
  show: [number, number];
  text: string;
  kicker?: string;
  sub?: string;
  link?: [label: string, href: string];
  place?: 'below' | 'top' | 'left' | 'right';
  big?: boolean;
}

export interface Chapter {
  backdrop: Backdrop;
  label: string;
  length: number;
  light?: 'dusk' | 'night';
  landing?: boolean;
  lines?: Line[];
}

const SKIES = ['clouds', 'night', 'aurora'];

export function build(chapters: Chapter[]): { SCENES: Scene[]; STORY: Block[] } {
  const SCENES: Scene[] = [];
  const STORY: Block[] = [];
  chapters.forEach((c, i) => {
    const isSky = SKIES.includes(c.backdrop);
    const id: SceneId = c.landing ? 'home' : isSky ? (c.backdrop as SceneId) : 'city';
    SCENES.push({
      id,
      name: c.label,
      length: c.length,
      ...(isSky ? {} : { city: c.backdrop as CityName }),
      ...(c.light ? { mood: c.light } : {}),
    });
    for (const l of c.lines ?? []) {
      STORY.push({
        scene: i,
        from: l.show[0],
        to: l.show[1],
        text: l.text,
        ...(l.kicker ? { kicker: l.kicker } : {}),
        ...(l.sub ? { sub: l.sub } : {}),
        ...(l.link ? { link: { label: l.link[0], href: l.link[1] } } : {}),
        ...(l.place ? { place: l.place } : {}),
        ...(l.big ? { size: 'large' as const } : {}),
      });
    }
  });
  return { SCENES, STORY };
}
