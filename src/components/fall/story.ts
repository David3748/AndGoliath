// ─────────────────────────────────────────────────────────────────────────────
//  THE FALL: edit this file to change the homepage's scenes and words.
//
//  SCENES play top to bottom as you scroll, blending into one another.
//    id      which painted backdrop to use: 'city' | 'clouds' | 'night' | 'aurora' | 'home'
//            (any id can be used more than once, in any order)
//    city    for 'city' and 'home' scenes: 'New York' | 'Washington' | 'London' | 'Copenhagen' | 'Florence'
//            ('home' is the last scene: the ground rises to meet him)
//    mood    optional light over a city: 'dusk' | 'night'
//    name    small label shown in the corner while that scene is on screen
//    length  how much scrolling the scene gets (1 = about two screens)
//
//  STORY blocks fade in and out over a scene.
//    scene   the scene's position in SCENES, counting from 0
//    from/to where in that scene it shows, 0 = scene start, 1 = scene end
//    text    the main line (warm serif, like a film caption)
//    kicker  optional small label above it
//    sub     optional smaller line below it
//    link    optional { label, href } shown under the text
//    place   optional 'below' (under the figure, default) | 'top' | 'left' | 'right'
//    size    optional 'large' for a line that should land harder
//
//  Add, remove, or reorder blocks freely; overlapping blocks are fine.
// ─────────────────────────────────────────────────────────────────────────────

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

export const SCENES: Scene[] = [
  { id: 'city', city: 'Copenhagen', name: 'Copenhagen, upside down', length: 1.6 },
  { id: 'clouds', name: 'Dusk', length: 0.6 },
  { id: 'city', city: 'New York', name: 'New York', length: 1 },
  { id: 'city', city: 'Washington', mood: 'dusk', name: 'Washington', length: 1 },
  { id: 'night', name: 'Deep night', length: 0.6 },
  { id: 'city', city: 'London', mood: 'night', name: 'London', length: 1 },
  { id: 'aurora', name: 'Aurora', length: 0.6 },
  { id: 'home', city: 'Florence', name: 'Florence, coming down', length: 1.2 },
];

export const STORY: Block[] = [
  { scene: 0, from: 0.05, to: 0.34, text: 'You may notice that this is vaguely reminiscent of the Leap of Faith scene from Into the Spider-Verse.' },
  { scene: 0, from: 0.37, to: 0.66, text: 'Leaps of faith have many connotations, including those written about by a man from right here in Copenhagen, Søren Kierkegaard.' },
  { scene: 0, from: 0.69, to: 0.98, text: 'This is not that. This is a big dude falling after being hit by a rock.', size: 'large' },
  { scene: 1, from: 0.15, to: 0.85, kicker: 'II', text: 'Placeholder: the light changes.' },
  { scene: 2, from: 0.2, to: 0.8, text: 'Placeholder: something about writing.', link: { label: 'Writing', href: '/writing' }, place: 'left' },
  { scene: 3, from: 0.2, to: 0.8, text: 'Placeholder: a line for the projects.', link: { label: 'Projects', href: '/projects' }, place: 'right' },
  { scene: 4, from: 0.15, to: 0.85, kicker: 'III', text: 'Placeholder: it gets quiet out here.' },
  { scene: 5, from: 0.2, to: 0.8, text: 'Placeholder: the things I love.', link: { label: 'Favorites', href: '/favorites' }, place: 'left' },
  { scene: 6, from: 0.15, to: 0.85, kicker: 'IV', text: 'Placeholder: colour, where you least expect it.' },
  { scene: 7, from: 0.1, to: 0.5, kicker: 'V', text: 'Placeholder: the ground is coming up.' },
];
