import { favorites, type FavoriteItem } from './favorites';

// The short display titles and credits from Impossible Margins. Keep full text
// and links in favorites.ts, keyed by category + item (including both recordings).
interface Caption {
  id: string;
  title: string;
  by: string;
  kind: string;
}
const captions: Record<string, Caption> = {
  'fiction/1': { id: 'hpmor', title: 'METHODS OF RATIONALITY', by: 'Eliezer Yudkowsky', kind: 'Fiction' },
  'fiction/2': { id: 'redrising', title: 'RED RISING', by: 'Pierce Brown', kind: 'Saga' },
  'fiction/3': { id: 'worm', title: 'WORM', by: 'Wildbow', kind: 'Web serial' },
  'fiction/4': { id: 'wheeloftime', title: 'THE WHEEL OF TIME', by: 'Robert Jordan', kind: 'Fiction' },
  'fiction/5': { id: 'eden', title: 'EAST OF EDEN', by: 'John Steinbeck', kind: 'Novel' },
  'fiction/6': {
    id: 'tomorrow3',
    title: 'TOMORROW, AND TOMORROW, AND TOMORROW',
    by: 'Gabrielle Zevin',
    kind: 'Novel',
  },
  'non-fiction/1': { id: 'lbj', title: 'THE YEARS OF LYNDON JOHNSON', by: 'Robert Caro', kind: 'Non-fiction' },
  'non-fiction/2': { id: 'replacingguilt', title: 'REPLACING GUILT', by: 'Nate Soares', kind: 'Non-fiction' },
  'non-fiction/3': {
    id: 'strangersdrowning',
    title: 'STRANGERS DROWNING',
    by: 'Larissa MacFarquhar',
    kind: 'Non-fiction',
  },
  'non-fiction/4': { id: 'sisyphus', title: 'THE MYTH OF SISYPHUS', by: 'Albert Camus', kind: 'Essay' },
  'songs-artists/1': { id: 'hallelujahsong', title: 'HALLELUJAH', by: 'Jeff Buckley', kind: 'Song' },
  'songs-artists/2': { id: 'vienna', title: 'VIENNA', by: 'Billy Joel', kind: 'Song' },
  'songs-artists/3': { id: 'joy', title: 'JOY', by: 'Time for Three', kind: 'Song' },
  'songs-artists/4': { id: 'forgether', title: 'FORGET HER', by: 'Jeff Buckley', kind: 'Song' },
  'songs-artists/5': { id: 'sweetchild', title: "SWEET CHILD O' MINE", by: "Guns N' Roses", kind: 'Song' },
  'songs-artists/6': { id: 'novemberrain', title: 'NOVEMBER RAIN', by: "Guns N' Roses", kind: 'Song' },
  'songs-artists/7': { id: 'usedtobemine', title: 'SHE USED TO BE MINE', by: 'Sara Bareilles', kind: 'Song' },
  'songs-artists/8': { id: 'gravity', title: 'GRAVITY', by: 'Sara Bareilles', kind: 'Song' },
  'songs-artists/9': { id: 'church', title: 'TAKE ME TO CHURCH', by: 'Hozier', kind: 'Song' },
  'songs-artists/10': { id: 'iris', title: 'IRIS', by: 'Goo Goo Dolls', kind: 'Song' },
  'songs-artists/11': { id: 'comedownstairs', title: 'COME DOWNSTAIRS AND SAY HELLO', by: 'Guster', kind: 'Song' },
  'songs-artists/12': { id: 'alwaysawoman', title: "SHE'S ALWAYS A WOMAN", by: 'Billy Joel', kind: 'Song' },
  'songs-artists/13': { id: 'underpressure', title: 'UNDER PRESSURE', by: 'Queen & David Bowie', kind: 'Song' },
  'songs-artists/14': { id: 'amidreaming', title: 'AM I DREAMING', by: 'Metro Boomin', kind: 'Song' },
  'songs-artists/15': { id: 'rollinginthedeep', title: 'ROLLING IN THE DEEP', by: 'Adele', kind: 'Song' },
  'songs-artists/16': { id: 'fastcar', title: 'FAST CAR', by: 'Tracy Chapman', kind: 'Song' },
  'songs-artists/17': { id: 'paulrevere', title: 'PAUL REVERE', by: 'Noah Kahan', kind: 'Song' },
  'songs-artists/18': { id: 'whatcouldhavebeen', title: 'WHAT COULD HAVE BEEN', by: 'Sting', kind: 'Song' },
  'songs-artists/20': { id: 'seventeen', title: 'SEVENTEEN', by: 'Heathers', kind: 'Song' },
  'songs-artists/21': { id: 'vertigo', title: 'VERTIGO', by: 'Time for Three', kind: 'Song' },
  'songs-artists/22': { id: 'nebraska', title: 'NEBRASKA', by: 'Bruce Springsteen', kind: 'Album' },
  'movies/1': { id: 'shawshank', title: 'THE SHAWSHANK REDEMPTION', by: 'Frank Darabont', kind: 'Film' },
  'movies/2': { id: 'godfather2', title: 'THE GODFATHER PART II', by: 'Francis Ford Coppola', kind: 'Film' },
  'movies/3': { id: 'dune2', title: 'DUNE: PART TWO', by: 'Denis Villeneuve', kind: 'Film' },
  'movies/4': {
    id: 'spiderverse',
    title: 'INTO THE SPIDER-VERSE',
    by: 'Persichetti, Ramsey, Rothman',
    kind: 'Film',
  },
  'movies/5': { id: 'otto', title: 'A MAN CALLED OTTO', by: 'Marc Forster', kind: 'Film' },
  'movies/6': {
    id: 'eternalsunshine',
    title: 'ETERNAL SUNSHINE OF THE SPOTLESS MIND',
    by: 'Michel Gondry',
    kind: 'Film',
  },
  'movies/7': { id: 'prideprejudice', title: 'PRIDE & PREJUDICE', by: 'Joe Wright, 2005', kind: 'Film' },
  'movies/8': { id: 'harrysally', title: 'WHEN HARRY MET SALLY', by: 'Rob Reiner', kind: 'Film' },
  'tv-shows/1': { id: 'wire', title: 'THE WIRE', by: 'David Simon', kind: 'Television' },
  'tv-shows/2': { id: 'arcane', title: 'ARCANE', by: 'Fortiche', kind: 'Television' },
  'tv-shows/3': { id: 'goodplace', title: 'THE GOOD PLACE', by: 'Michael Schur', kind: 'Television' },
  'tv-shows/4': { id: 'sherlock', title: 'SHERLOCK', by: 'Moffat & Gatiss', kind: 'Television' },
  'tv-shows/5': { id: 'alaska', title: 'LOOKING FOR ALASKA', by: 'John Green', kind: 'Television' },
  'tv-shows/6': { id: 'severance', title: 'SEVERANCE', by: 'Dan Erickson', kind: 'Television' },
  'tv-shows/7': { id: 'tedlasso', title: 'TED LASSO', by: 'Jason Sudeikis', kind: 'Television' },
  'tv-shows/8': { id: 'pantheon', title: 'PANTHEON', by: 'Craig Silverstein', kind: 'Television' },
  'words/1': { id: 'defenestration', title: 'DEFENESTRATION', by: 'noun', kind: 'Word' },
  'words/2': { id: 'hallelujahword', title: 'HALLELUJAH', by: 'interjection', kind: 'Word' },
  'words/3': { id: 'chutzpah', title: 'CHUTZPAH', by: 'noun', kind: 'Word' },
  'words/4': { id: 'tetragrammaton', title: 'TETRAGRAMMATON', by: 'noun', kind: 'Word' },
  'words/5': { id: 'zugzwang', title: 'ZUGZWANG', by: 'noun', kind: 'Word' },
  'videos/1': { id: 'shialabeouf', title: '"SHIA LABEOUF" LIVE', by: 'Rob Cantor', kind: 'Video' },
  'videos/2': { id: 'gameofzones', title: 'KAWHI TRADE GAME OF ZONES', by: 'Bleacher Report', kind: 'Video' },
  'videos/3': { id: 'broccolitree', title: 'THE BROCCOLI TREE', by: 'A parable', kind: 'Video' },
  'videos/4': { id: 'johngreen', title: 'THE NOBLE LECTURES', by: 'John Green', kind: 'Video' },
  'videos/5': { id: 'impossible', title: 'THE IMPOSSIBLE HAS HAPPENED', by: '', kind: 'Video' },
  'videos/6': { id: 'foolya', title: 'HOW THEY FOOL YA', by: '', kind: 'Video' },
  'videos/7': { id: 'twinprimes', title: "AIN'T NO TWIN PRIMES", by: '', kind: 'Video' },
  'videos/8': { id: 'lizziebennet', title: 'THE LIZZIE BENNET DIARIES', by: 'Pemberley Digital', kind: 'Video' },
  'videos/9': { id: 'dinnerparty', title: 'THE DINNER PARTY', by: 'BriTANicK', kind: 'Video' },
  'articles/1': { id: 'lookingforalice', title: 'LOOKING FOR ALICE', by: 'Henrik Karlsson', kind: 'Article' },
  'articles/2': {
    id: 'haveyachts',
    title: 'THE HAVES AND THE HAVE-YACHTS',
    by: 'The New Yorker',
    kind: 'Article',
  },
  'articles/3': { id: 'nigeria', title: 'NOTES ON NIGERIA', by: 'Matt Lakeman', kind: 'Article' },
  'articles/4': {
    id: 'copenhagen',
    title: 'THE COPENHAGEN INTERPRETATION OF ETHICS',
    by: 'Jai Dhyani',
    kind: 'Article',
  },
  'articles/5': { id: 'doesmysonknowyou', title: 'DOES MY SON KNOW YOU?', by: 'Jonathan Tjarks', kind: 'Article' },
  'articles/6': {
    id: 'rabbithole',
    title: 'HOW DEEP THE RABBIT HOLE GOES',
    by: 'Slate Star Codex',
    kind: 'Article',
  },
  'articles/7': { id: 'killing', title: 'OUR BUSINESS IS KILLING', by: 'Slate', kind: 'Article' },
  'articles/8': { id: 'dentists', title: 'DENTISTS ARE BAD', by: 'Slow Boring', kind: 'Article' },
  'articles/9': { id: 'forgettingtaylor', title: 'FORGETTING TAYLOR SWIFT', by: 'The Lamp', kind: 'Article' },
  'articles/10': { id: 'realthing', title: 'DO THE REAL THING', by: 'Scott H. Young', kind: 'Article' },
  'articles/11': {
    id: 'colorsofhercoat',
    title: 'THE COLORS OF HER COAT',
    by: 'Astral Codex Ten',
    kind: 'Article',
  },
  'articles/12': { id: 'thirdchair', title: 'THE THIRD CHAIR', by: 'Henrik Karlsson', kind: 'Article' },
  'poems/1': {
    id: 'mountaindew',
    title: 'MOUNTAIN DEW COMMERCIAL DISGUISED AS A LOVE POEM',
    by: 'Matthew Olzmann',
    kind: 'Poem',
  },
  'poems/2': { id: 'thosedying', title: 'THOSE DYING THEN', by: 'Emily Dickinson', kind: 'Poem' },
  'poems/3': { id: 'donotgogentle', title: 'DO NOT GO GENTLE', by: 'Dylan Thomas', kind: 'Poem' },
  'poems/4': { id: 'witchcraft', title: 'BEST WITCHCRAFT IS GEOMETRY', by: 'Emily Dickinson', kind: 'Poem' },
  'poems/5': { id: 'mypower', title: 'I TOOK MY POWER IN MY HAND', by: 'Emily Dickinson', kind: 'Poem' },
  'poems/6': { id: 'silence', title: 'SILENCE IS ALL WE DREAD', by: 'Emily Dickinson', kind: 'Poem' },
  'poems/7': { id: 'paradise', title: 'PARADISE IS THAT OLD MANSION', by: 'Emily Dickinson', kind: 'Poem' },
  'poems/8': { id: 'macbeth', title: 'TOMORROW, AND TOMORROW', by: 'Shakespeare', kind: 'Speech' },
  'paintings/1': { id: 'northcape', title: 'NORTH CAPE BY MOONLIGHT', by: 'Peder Balke', kind: 'Painting' },
  'paintings/2': {
    id: 'sierranevada',
    title: 'AMONG THE SIERRA NEVADA',
    by: 'Albert Bierstadt',
    kind: 'Painting',
  },
  'paintings/3': { id: 'temple', title: 'THE DESTRUCTION OF THE TEMPLE', by: 'Samuel Colman', kind: 'Painting' },
  'random/1': { id: 'weather', title: 'WEATHER', by: '', kind: 'Miscellany' },
  'random/2': { id: 'gettinglost', title: 'GETTING LOST', by: '', kind: 'Miscellany' },
  'random/3': { id: 'moshpits', title: 'MOSH PITS', by: '', kind: 'Miscellany' },
  'random/4': { id: 'conversationstarters', title: 'WEIRD CONVERSATION STARTERS', by: '', kind: 'Miscellany' },
  'quotes/1': { id: 'thoreau', title: 'LIVE DELIBERATELY', by: 'Thoreau', kind: 'Quote' },
  'quotes/2': { id: 'whitman', title: 'I CONTAIN MULTITUDES', by: 'Whitman', kind: 'Quote' },
  'quotes/3': {
    id: 'football',
    title: 'THE MOST IMPORTANT UNIMPORTANT THING',
    by: 'St. John Paul II',
    kind: 'Quote',
  },
  'quotes/4': { id: 'navigators', title: 'THE CLEAR, SAFE COURSE', by: 'Frank Herbert, Dune', kind: 'Quote' },
  'plays/1': { id: 'allmysons', title: 'ALL MY SONS', by: 'Arthur Miller, West End', kind: 'Play' },
  'plays/2': { id: 'lesmis', title: 'LES MISÉRABLES', by: 'Schönberg & Boublil', kind: 'Musical' },
};

export function captionFor(category: string, item: FavoriteItem): Caption | undefined {
  const key = category + '/' + item.id;
  return captions[key === 'songs-artists/19' ? 'songs-artists/4' : key];
}

export interface Entry extends Caption {
  category: string;
  links: string[];
}

const illustrated = new Map<string, Entry>();
for (const category of favorites) {
  for (const item of category.items) {
    const caption = captionFor(category.id, item);
    if (!caption) continue;
    const entry = illustrated.get(caption.id) ?? { ...caption, category: category.title, links: [] as string[] };
    if (item.url) entry.links.push(item.url);
    illustrated.set(caption.id, entry);
  }
}
export const entries = Array.from(illustrated.values());
