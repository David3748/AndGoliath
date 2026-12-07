// The pages Goliath falls past, in order. Summaries come from the pages themselves.
export type Emblem =
  | 'pen' | 'skyline' | 'camera' | 'star' | 'gear' | 'stones' | 'scroll' | 'sling' | 'book' | 'plane';

export interface FallPanel {
  id: string;
  href: string;
  kicker: string;      // small caption-box label
  title: string;       // big lettering
  summary: string;     // caption text
  sfx: string;         // sound-effect lettering on the panel
  caption: string;     // leap-of-faith caption under the figure
  emblem: Emblem;
  ink: string;         // panel's main color
  paper: string;       // panel's back color
}

export const FALL_PANELS: FallPanel[] = [
  {
    id: 'goliath', caption: "The stone had its say. Now the giant gets his.", href: '/writing/InDefenseOfGoliath', kicker: 'ISSUE #1 · AN ESSAY',
    title: 'In Defense of Goliath',
    summary: "Someone's gotta stand up for the big guy. Single combat beats a war of murdered peasants, and David had an omnipotent god on his side.",
    sfx: 'FWOOSH', emblem: 'sling', ink: '#FF79C6', paper: '#1A1D2E',
  },
  {
    id: 'writing', caption: "A thought is lighter once it’s on paper.", href: '/writing', kicker: 'ISSUE #2 · WRITING',
    title: 'Writing',
    summary: 'Essays and lists: the Sabbath, Planes! (on miracles), mechanized humans, experience, books of 2026, and the stock market.',
    sfx: 'SKRITCH', emblem: 'pen', ink: '#F1FA8C', paper: '#2A1F4A',
  },
  {
    id: 'sabbath', caption: "On Saturday, even the falling stops.", href: '/writing/TheSabbath', kicker: 'ISSUE #3 · AN EXPERIMENT',
    title: 'The Sabbath',
    summary: 'A palace in time. A semester of phone-off Saturdays: burn-the-ships against internet addiction, and a step toward religion.',
    sfx: 'HUSH', emblem: 'scroll', ink: '#8BE9FD', paper: '#12203A',
  },
  {
    id: 'cities', caption: "A city looks different on the way down.", href: '/writing/Cities', kicker: 'ISSUE #4 · ON PLACES',
    title: 'Cities',
    summary: 'Twenty cities reviewed and rated, from Ellicott City to Orvieto. NYC gets the only five stars.',
    sfx: 'VRRRM', emblem: 'skyline', ink: '#FFB86C', paper: '#2E1630',
  },
  {
    id: 'planes', caption: "Some things fall. Others make a runway.", href: '/writing/Planes', kicker: 'ISSUE #5 · ON MIRACLES',
    title: 'Planes!',
    summary: '"We have these machines we call planes, great metal boats—" explaining modern flight to a philosopher of times gone by.',
    sfx: 'ZOOOM', emblem: 'plane', ink: '#50FA7B', paper: '#0F2A2A',
  },
  {
    id: 'favorites', caption: "What I would keep, if I had one shelf.", href: '/favorites', kicker: 'ISSUE #6 · FAVORITES',
    title: 'Favorite Things',
    summary: 'Books, movies, songs, paintings, poems, words, and mathematical objects. The things I like, kept in one place.',
    sfx: 'SPARKLE', emblem: 'star', ink: '#FF5555', paper: '#2A1A22',
  },
  {
    id: 'gallery', caption: "Light I brought back in my pockets.", href: '/gallery', kicker: 'ISSUE #7 · GALLERY',
    title: 'Gallery',
    summary: 'Photos from places I have been, at full bleed.',
    sfx: 'KA-CHIK', emblem: 'camera', ink: '#B39DFF', paper: '#141833',
  },
  {
    id: 'projects', caption: "Half the fun is seeing if it works.", href: '/projects', kicker: 'ISSUE #8 · PROJECTS',
    title: 'Projects',
    summary: "Things I'm building: MMOthello, Transit Topography, Are We Judgemental, and this site, &Goliath.",
    sfx: 'CLANK', emblem: 'gear', ink: '#8BE9FD', paper: '#241434',
  },
  {
    id: 'andgo', caption: "One stone changes the whole board.", href: '/andgo', kicker: 'ISSUE #9 · &GO',
    title: '&Go',
    summary: 'Tsumego: Go life-and-death puzzles against a Monte Carlo tree search opponent.',
    sfx: 'TAK!', emblem: 'stones', ink: '#F8F8F2', paper: '#1E1E1E',
  },
  {
    id: 'resume', caption: "The ground is as good a place to begin.", href: '/resume', kicker: 'ISSUE #10 · RESUME',
    title: 'Resume',
    summary: 'Work history, education at UMD, and honors. The David Lieman part of the story.',
    sfx: 'STAMP', emblem: 'book', ink: '#FF79C6', paper: '#0F111D',
  },
];

export const SOCIAL = [
  { label: 'GitHub', href: 'https://github.com/David3748' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/david-lieman/' },
  { label: 'Book a chat', href: 'https://calendly.com/lieman/one-on-one' },
];
