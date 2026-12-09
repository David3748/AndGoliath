// ─────────────────────────────────────────────────────────────────────────────
//  THE FALL: the homepage's scenes and words, top to bottom as you scroll.
//
//  Each chapter is one stretch of the fall, with the lines shown during it.
//
//    backdrop   'Copenhagen' | 'New York' | 'College Park' | 'Washington' | 'London' | 'Florence'
//               or a sky: 'clouds' | 'night' | 'aurora'
//    label      small corner label while it's on screen
//    length     how much scrolling it gets (1 = about two screens)
//    light      optional, over a city: 'dusk' | 'night'
//    landing    true on the last chapter: the ground rises to meet him
//
//    lines      what shows during the chapter:
//      show     [start, end], 0 = chapter start, 1 = chapter end
//      text     the caption
//      kicker   optional small label above it
//      sub      optional smaller line below it
//      link     optional ['Label', '/page']
//      place    optional 'below' (default) | 'top' | 'left' | 'right'
//      big      optional true, for a line that should land harder
//
//  Add, remove, or reorder chapters and lines freely.
// ─────────────────────────────────────────────────────────────────────────────

import { build, type Chapter } from './storyFormat';

const FALL: Chapter[] = [
  {
    backdrop: 'Copenhagen',
    label: 'Copenhagen, upside down',
    length: 1.6,
    lines: [
      { show: [0.05, 0.34], text: 'You may notice that this is vaguely reminiscent of the Leap of Faith scene from Into the Spider-Verse.' },
      { show: [0.37, 0.66], text: 'Leaps of faith have many connotations, including those written about by a man from right here in Copenhagen, Søren Kierkegaard.' },
      { show: [0.69, 0.98], text: 'This is not that. This is a big dude falling after being hit by a rock.', big: true },
    ],
  },
  {
    backdrop: 'clouds',
    label: 'Dusk',
    length: 0.6,
    lines: [
      { show: [0.15, 0.85], kicker: 'II', text: 'Placeholder: the light changes.' },
    ],
  },
  {
    backdrop: 'New York',
    label: 'New York',
    length: 1,
    lines: [
      { show: [0.2, 0.8], text: 'Placeholder: the things I love.', link: ['Favorites', '/favorites'], place: 'left' },
    ],
  },
  {
    backdrop: 'College Park',
    label: 'College Park',
    light: 'dusk',
    length: 1,
    lines: [
      { show: [0.2, 0.8], text: 'Placeholder: a line for the projects.', link: ['Projects', '/projects'], place: 'right' },
    ],
  },
  {
    backdrop: 'night',
    label: 'Deep night',
    length: 0.6,
    lines: [
      { show: [0.15, 0.85], kicker: 'III', text: 'Placeholder: it gets quiet out here.' },
    ],
  },
  {
    backdrop: 'London',
    label: 'London',
    light: 'night',
    length: 1,
    lines: [
      { show: [0.2, 0.8], text: 'Placeholder: something about writing.', link: ['Writing', '/writing'], place: 'left' },
    ],
  },
  {
    backdrop: 'aurora',
    label: 'Aurora',
    length: 0.6,
    lines: [
      { show: [0.15, 0.85], kicker: 'IV', text: 'Placeholder: colour, where you least expect it.' },
    ],
  },
  {
    backdrop: 'Florence',
    label: 'Florence, coming down',
    landing: true,
    length: 1.2,
    lines: [
      { show: [0.1, 0.5], kicker: 'V', text: 'Placeholder: the ground is coming up.' },
    ],
  },
];

// ─── plumbing (no need to touch) ───
export const { SCENES, STORY } = build(FALL);
export type { SceneId, Scene, Block } from './storyFormat';
