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
//      text     the caption; put a link anywhere in it as [these words](/page)
//      kicker   optional small label above it
//      sub      optional smaller line below it
//      link     optional ['words', '/page'], added as a link at the end of the sentence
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
    backdrop: 'College Park',
    label: 'College Park',
    light: 'dusk',
    length: 1.2,
    lines: [
      { show: [0.08, 0.46], text: "Hi, I'm David. I'm currently located in College Park, Maryland just outside of DC", place: 'right' },
      { show: [0.52, 0.92], text: "I'm a Math/CS major at UMD graduating in Dec 2026, an [Atlas fellow](https://www.atlasfellowship.org/), an [idealist](https://idealistscollective.org/), and a reluctant utilitarian.", place: 'right' },
    ],
  },
  {
    backdrop: 'night',
    label: 'Deep night',
    length: 0.6,
    lines: [
      { show: [0.15, 0.85], kicker: 'II', text: "I'm spending my time thinking about religion, photography, the Sabbath, the future of humanity, Blood on the Clocktower, and making my mind a better place to live in." },
    ],
  },
  {
    backdrop: 'aurora',
    label: 'Aurora',
    length: 0.6,
    lines: [
      { show: [0.15, 0.85], kicker: 'III', text: "I'm trying to find interesting conversations, the Great American Novel, uncorrelated alpha, and meaning." },
    ],
  },
  {
    backdrop: 'New York',
    label: 'New York',
    length: 1,
    lines: [
      { show: [0.2, 0.8], text: 'In the spirit of my favorite city: ', link: ['here are a few of my favorite things', '/favorites'], place: 'left' },
    ],
  },
  {
    backdrop: 'London',
    label: 'London',
    light: 'night',
    length: 1,
    lines: [
      { show: [0.2, 0.8], text: 'Due to the fact that most of my friends in the city have blogs, London is the city I most associate with', link: ['Writing', '/writing'], place: 'left' },
    ],
  },
  {
    backdrop: 'Florence',
    label: 'Florence',
    length: 1.2,
    lines: [
      { show: [0.1, 0.5], kicker: 'IV', text: 'Florence, the location of many a', link: ['Gallery', '/gallery'] },
    ],
  },
  {
    backdrop: 'clouds',
    label: 'Dusk',
    length: 0.6,
    lines: [
      { show: [0.15, 0.85], kicker: 'V', text: 'It is always a good idea to spend some time with your head in the clouds before you hit cold hard reality' },
    ],
  },
];

// ─── plumbing (no need to touch) ───
export const { SCENES, STORY } = build(FALL);
export type { SceneId, Scene, Block } from './storyFormat';
