// ─────────────────────────────────────────────────────────────────────────────
//  THE FALL: edit this file to change the homepage's scenes and words.
//
//  SCENES play top to bottom as you scroll, blending into one another.
//    id      which painted backdrop to use: 'city' | 'clouds' | 'night' | 'aurora' | 'home'
//            (any id can be used more than once, in any order)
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
//
//  Add, remove, or reorder blocks freely; overlapping blocks are fine.
// ─────────────────────────────────────────────────────────────────────────────

export type SceneId = 'city' | 'clouds' | 'night' | 'aurora' | 'home';

export interface Scene { id: SceneId; name: string; length: number }
export interface Block {
  scene: number;
  from: number;
  to: number;
  text: string;
  kicker?: string;
  sub?: string;
  link?: { label: string; href: string };
  place?: 'below' | 'top' | 'left' | 'right';
}

export const SCENES: Scene[] = [
  { id: 'city', name: 'The city, upside down', length: 1.4 },
  { id: 'clouds', name: 'Dusk', length: 1 },
  { id: 'night', name: 'Deep night', length: 1.1 },
  { id: 'aurora', name: 'Aurora', length: 1 },
  { id: 'home', name: 'Coming down', length: 1.2 },
];

export const STORY: Block[] = [
  { scene: 0, from: 0.08, to: 0.42, kicker: 'I', text: 'Placeholder: the first line goes here.' },
  { scene: 0, from: 0.55, to: 0.92, text: 'Placeholder: a second, quieter thought.', sub: 'A smaller line, if you want one.' },
  { scene: 1, from: 0.12, to: 0.5, kicker: 'II', text: 'Placeholder: the light changes.' },
  { scene: 1, from: 0.58, to: 0.95, text: 'Placeholder: something about writing.', link: { label: 'Writing', href: '/writing' }, place: 'left' },
  { scene: 2, from: 0.1, to: 0.45, kicker: 'III', text: 'Placeholder: it gets quiet out here.' },
  { scene: 2, from: 0.55, to: 0.92, text: 'Placeholder: a line for the projects.', link: { label: 'Projects', href: '/projects' }, place: 'right' },
  { scene: 3, from: 0.12, to: 0.5, kicker: 'IV', text: 'Placeholder: colour, where you least expect it.' },
  { scene: 3, from: 0.58, to: 0.94, text: 'Placeholder: the things I love.', link: { label: 'Favorites', href: '/favorites' }, place: 'left' },
  { scene: 4, from: 0.1, to: 0.5, kicker: 'V', text: 'Placeholder: the ground is coming up.' },
];
