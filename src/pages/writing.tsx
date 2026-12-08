import { useEffect, useMemo, useState } from 'react';
import type { NextPage } from 'next';
import { motion } from 'framer-motion';
import SiteFrame from '../components/site/SiteFrame';
import { Burst, CityStrip, Gears, GoliathAmp, SabbathDial, SpeedLines, SpineRow, StockChart, Thinker } from '../components/writing/art';
import c from '../components/writing/Writing.module.css';
import Link from 'next/link';
import { getAllArticles, Article } from '../lib/articles';
import { ALL_CONVO_STARTERS } from '../data/conversationStarters';

const CONVO_REPLY_EMAIL = 'davidel1014.dl@gmail.com';

interface WritingPageProps {
  articles: Article[];
}

type FilterKind = 'all' | 'essay' | 'notes' | 'log';
type SortKind = 'newest' | 'longest' | 'az';
type SortDirection = 'asc' | 'desc';
type CardId = 'sabbath' | 'goliath' | 'planes' | 'mechanized' | 'conversation' | 'experience' | 'books' | 'cities' | 'stocks';

interface CardMeta {
  id: CardId;
  category: Exclude<FilterKind, 'all'>;
  title: string;
  dateSort: string;
  lengthScore: number;
}

interface RatedItem {
  name: string;
  rating: number;
}

const CARD_META: CardMeta[] = [
  { id: 'sabbath', category: 'essay', title: 'The Sabbath', dateSort: '2026-05-10', lengthScore: 7 },
  { id: 'goliath', category: 'essay', title: 'In defense of Goliath', dateSort: '2026-02-10', lengthScore: 6 },
  { id: 'planes', category: 'essay', title: 'Planes', dateSort: '2026-02-12', lengthScore: 4 },
  { id: 'mechanized', category: 'notes', title: 'Mechanized humans', dateSort: '2026-02-10', lengthScore: 3 },
  { id: 'conversation', category: 'notes', title: 'Conversation starters', dateSort: '2026-04-30', lengthScore: 4 },
  { id: 'experience', category: 'essay', title: 'Experience', dateSort: '0000-00-00', lengthScore: 9 },
  { id: 'books', category: 'log', title: 'Books 2026', dateSort: '2026-02-01', lengthScore: 17 },
  { id: 'cities', category: 'log', title: 'Cities', dateSort: '2026-02-05', lengthScore: 5 },
  { id: 'stocks', category: 'essay', title: 'CMSC320 students and the stock market', dateSort: '2025-05-16', lengthScore: 8 },
];

const CITY_RATINGS: RatedItem[] = [
  { name: 'New York', rating: 5 },
  { name: 'London', rating: 4.5 },
  { name: 'Copenhagen', rating: 4 },
  { name: 'Prague', rating: 4 },
  { name: 'Madrid', rating: 4 },
];

const BOOK_RATINGS: RatedItem[] = [
  { name: 'Tomorrow, and Tomorrow, and Tomorrow', rating: 4.8 },
  { name: 'Grapes of Wrath', rating: 4.6 },
  { name: 'Stories of Your Life and Others', rating: 4.6 },
  { name: 'Never let me go', rating: 4.4 },
  { name: 'The Sabbath', rating: 4.3 },
  { name: 'There Is No Antimemetics Division', rating: 4.2 },
  { name: 'Siddhartha', rating: 4.1 },
  { name: '1984', rating: 4.0 },
];

const starString = (rating: number) => {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5 ? '½' : '';
  return `${'★'.repeat(full)}${half}`;
};

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SABBATH_START_PROGRESS = (5 + 18 / 24) / 7; // Friday 6pm
const SABBATH_SLICE_DEGREES = 360 / 7;

const getWeeklyProgress = (date: Date) => {
  const secondsToday =
    date.getHours() * 60 * 60 +
    date.getMinutes() * 60 +
    date.getSeconds() +
    date.getMilliseconds() / 1000;
  return (date.getDay() + secondsToday / 86400) / 7;
};

const SabbathClock: React.FC = () => {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const interval = window.setInterval(() => setNow(new Date()), 30 * 1000);
    return () => window.clearInterval(interval);
  }, []);

  const date = now ?? new Date(2026, 0, 4, 0, 0, 0);
  const progress = getWeeklyProgress(date);
  const handAngle = progress * 360;
  const sabbathAngle = SABBATH_START_PROGRESS * 360;

  return (
    <div className={c.dialWrap}>
      <SabbathDial hand={handAngle} start={sabbathAngle} slice={SABBATH_SLICE_DEGREES} />
    </div>
  );
};

const Writing: NextPage<WritingPageProps> = () => {
  const [filter, setFilter] = useState<FilterKind>('all');
  const [sort, setSort] = useState<SortKind>('newest');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const [convoIndex, setConvoIndex] = useState(0);
  const [convoResponse, setConvoResponse] = useState('');

  useEffect(() => {
    setConvoIndex(Math.floor(Math.random() * ALL_CONVO_STARTERS.length));
  }, []);

  const shuffleConvoPrompt = () => {
    setConvoResponse('');
    setConvoIndex((prev) => {
      if (ALL_CONVO_STARTERS.length <= 1) return 0;
      let next = prev;
      while (next === prev) {
        next = Math.floor(Math.random() * ALL_CONVO_STARTERS.length);
      }
      return next;
    });
  };

  const convoMailtoHref = useMemo(() => {
    const prompt = ALL_CONVO_STARTERS[convoIndex] ?? '';
    const trimmed = convoResponse.trim();
    const answerPart = trimmed
      ? `My answer:\n${trimmed}`
      : '(Add your answer in the box first, or continue in the email.)';
    const body = `Prompt:\n${prompt}\n\n${answerPart}`;
    return `mailto:${CONVO_REPLY_EMAIL}?subject=${encodeURIComponent('Conversation starter')}&body=${encodeURIComponent(body)}`;
  }, [convoIndex, convoResponse]);

  const handleSortClick = (nextSort: SortKind) => {
    if (sort === nextSort) {
      setSortDirection((prev) => (prev === 'desc' ? 'asc' : 'desc'));
      return;
    }
    setSort(nextSort);
    setSortDirection(nextSort === 'az' ? 'asc' : 'desc');
  };

  const visibleCards = useMemo(() => {
    const filtered = filter === 'all' ? CARD_META : CARD_META.filter((card) => card.category === filter);
    return [...filtered].sort((a, b) => {
      let value = 0;
      if (sort === 'az') value = a.title.localeCompare(b.title);
      else if (sort === 'longest') value = a.lengthScore - b.lengthScore;
      else value = a.dateSort.localeCompare(b.dateSort);
      return sortDirection === 'asc' ? value : -value;
    });
  }, [filter, sort, sortDirection]);

  // Panels flow into a fixed comic-page template, so any sort or filter still makes a full page.
  const spans = slotSpans(visibleCards.length);

  return (
    <SiteFrame title="&Goliath | Writing" sky={{ kind: 'painted' }}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }} className={c.page}>
        <header className={c.head}>
          <h1 className={c.title} data-text="Writing">Writing</h1>
          <div className={c.filters}>
            <div className={c.pillRow} role="group" aria-label="Filter">
              <button type="button" className={`${c.pill} ${filter === 'all' ? c.on : ''}`} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
                All <span className={c.count}>{CARD_META.length}</span>
              </button>
              <button type="button" className={`${c.pill} ${filter === 'essay' ? c.on : ''}`} aria-pressed={filter === 'essay'} onClick={() => setFilter('essay')}>Essays</button>
              <button type="button" className={`${c.pill} ${filter === 'notes' ? c.on : ''}`} aria-pressed={filter === 'notes'} onClick={() => setFilter('notes')}>Notes</button>
              <button type="button" className={`${c.pill} ${filter === 'log' ? c.on : ''}`} aria-pressed={filter === 'log'} onClick={() => setFilter('log')}>Logs</button>
            </div>
            <div className={c.pillRow} role="group" aria-label="Sort">
              <button type="button" className={`${c.pill} ${sort === 'newest' ? c.on : ''}`} onClick={() => handleSortClick('newest')}>
                {sort === 'newest' ? (sortDirection === 'desc' ? '↓ ' : '↑ ') : ''}Newest
              </button>
              <button type="button" className={`${c.pill} ${sort === 'longest' ? c.on : ''}`} onClick={() => handleSortClick('longest')}>
                {sort === 'longest' ? (sortDirection === 'desc' ? '↓ ' : '↑ ') : ''}Longest
              </button>
              <button type="button" className={`${c.pill} ${sort === 'az' ? c.on : ''}`} onClick={() => handleSortClick('az')}>
                {sort === 'az' ? (sortDirection === 'desc' ? '↓ ' : '↑ ') : ''}A–Z
              </button>
            </div>
          </div>
        </header>

        <div className={c.stack}>
          {visibleCards.map((card, slot) => {
            const frame = {
              style: { '--span': spans[slot], '--tilt': `${TILTS[slot % TILTS.length]}deg`, '--i': slot } as React.CSSProperties,
            };
            if (card.id === 'sabbath') return (
              <Link key={card.id} {...frame} className={`${c.panel} ${c.sabbath}`} href="/writing/TheSabbath">
                <div className={c.meta}><span className={c.cap}>Essay · 7 min</span><span className={c.len}>May 10 · 2026</span></div>
                <div className={c.split}>
                  <h2>The <em>Sabbath</em>.</h2>
                  <SabbathClock />
                </div>
                <div className={c.foot}>
                  <div className={c.tagRow}><span className={c.tag}>essays</span></div>
                  <span className={c.read}>Read →</span>
                </div>
              </Link>
            );
            if (card.id === 'goliath') return (
              <Link key={card.id} {...frame} className={`${c.panel} ${c.goliath}`} href="/writing/InDefenseOfGoliath">
                <div className={c.ampArt}><GoliathAmp /><Burst text="KRAK!" className={c.krak} seed={9} /></div>
                <div className={c.meta}><span className={c.cap}>Polemic · 6 min</span><span className={c.len}>Feb 10 · 2026</span></div>
                <div className={c.goliathText}>
                  <h2>In defense of <em>Goliath</em>.</h2>
                  <p className={c.dek}>Someone&apos;s gotta stand up for the big guy.</p>
                  <p className={`${c.balloon} ${c.balloonRight}`}>Why do we give a shit about the underdog? It&apos;s a perversion of excellence and leads to so. much. bullshit.</p>
                </div>
                <div className={c.foot}>
                  <div className={c.tagRow}><span className={c.tag}>essays</span></div>
                  <span className={c.read}>Read →</span>
                </div>
              </Link>
            );
            if (card.id === 'planes') return (
              <Link key={card.id} {...frame} className={`${c.panel} ${c.planes}`} href="/writing/Planes">
                <div className={c.meta}><span className={c.cap}>Essay · 4 min</span><span className={c.len}>Feb 12 · 2026</span></div>
                <h2><em>Planes!</em></h2>
                <p className={c.dek}>On miracles.</p>
                <div className={c.photo}>
                  <img
                    className={c.planePhoto}
                    src="/images/wright-flyer.png"
                    alt="Historic airplane in flight"
                  />
                  <SpeedLines className={c.speed} />
                </div>
                <div className={c.foot}>
                  <div className={c.tagRow}><span className={c.tag}>essays</span></div>
                  <span className={c.read}>Read →</span>
                </div>
              </Link>
            );
            if (card.id === 'mechanized') return (
              <Link key={card.id} {...frame} className={`${c.panel} ${c.notes} ${c.mechanized}`} href="/writing/MechanizedHumans">
                <div className={c.meta}><span className={c.cap}>Notes · ongoing</span><span className={c.len}>Feb 10 · 2026</span></div>
                <h2>Mechanized <em>humans</em>.</h2>
                <p className={c.dek}>An incomplete list.</p>
                <div className={c.mechBody}>
                  <div className={c.mono}>
                    <div><span className={c.dash}>—</span> I try to learn similar to RL</div>
                    <div><span className={c.dash}>—</span> Tight feedback loops, everywhere</div>
                    <div><span className={c.dash}>—</span> <em>email me</em> with more notes</div>
                  </div>
                  <div className={c.gearArt}><Gears /></div>
                </div>
                <div className={c.foot}>
                  <div className={c.tagRow}><span className={c.tag}>notes</span></div>
                  <span className={c.read}>Read →</span>
                </div>
              </Link>
            );
            if (card.id === 'conversation') return (
              <div key={card.id} {...frame} className={`${c.panel} ${c.notes} ${c.convo}`}>
                <div className={c.meta}><span className={c.cap}>Notes · prompts</span><span className={c.len}>Apr 30 · 2026</span></div>
                <h2>Conversation <em>starters</em>.</h2>
                <p className={`${c.balloon} ${c.balloonLeft} ${c.convoPrompt}`} aria-live="polite">{ALL_CONVO_STARTERS[convoIndex]}</p>
                <div className={c.reply}>
                  <textarea
                    className={c.convoTextarea}
                    value={convoResponse}
                    onChange={(e) => setConvoResponse(e.target.value)}
                    placeholder="Your answer…"
                    rows={4}
                    aria-label="Your response to the prompt"
                  />
                </div>
                <div className={c.convoActions}>
                  <button type="button" className={c.convoShuffle} onClick={shuffleConvoPrompt}>
                    Another prompt
                  </button>
                  <a href={convoMailtoHref} className={c.convoEmail}>
                    Email me
                  </a>
                </div>
                <div className={c.foot}>
                  <div className={c.tagRow}><span className={c.tag}>notes</span></div>
                  <Link href="/writing/ConversationStarters" className={c.read}>Full list →</Link>
                </div>
              </div>
            );
            if (card.id === 'experience') return (
              <Link key={card.id} {...frame} className={`${c.panel} ${c.experience}`} href="/writing/Experience">
                <div className={c.meta}><span className={c.cap}>Essay · 9 min</span><span className={c.len}>Outdated</span></div>
                <h2>Experience.</h2>
                <p className={c.dek}>How I exist.</p>
                <div className={c.expScene}>
                  <div className={c.thought}>
                    <p>Maybe &quot;enjoyment&quot; isn&apos;t the right word. Then again, maybe it is — to be <em>in joy</em>?</p>
                    <i /><i /><i />
                  </div>
                  <div className={c.thinkerArt}><Thinker /></div>
                </div>
                <div className={c.foot}>
                  <div className={c.tagRow}><span className={c.tag}>essays</span></div>
                  <span className={c.read}>Read →</span>
                </div>
              </Link>
            );
            if (card.id === 'books') return (
              <Link key={card.id} {...frame} className={`${c.panel} ${c.log}`} href="/writing/Books2026">
                <div className={c.meta}><span className={c.cap}>Running log · 2026</span><span className={c.len}>17 titles</span></div>
                <h2>Books, <em>2026</em>.</h2>
                <div className={c.shelf}><SpineRow /></div>
                <ul className={c.list}>
                  {BOOK_RATINGS.map((book) => (
                    <li key={book.name}>
                      <span><span className={c.mark}>✓</span> {book.name}</span>
                      <span>{book.rating.toFixed(1)}</span>
                    </li>
                  ))}
                  <li><span><span className={c.mark}>→</span> Bible (NRSV) — ongoing</span><span>now</span></li>
                </ul>
                <div className={c.foot}>
                  <div className={c.tagRow}><span className={c.tag}>logs</span></div>
                  <span className={c.read}>Full list →</span>
                </div>
              </Link>
            );
            if (card.id === 'cities') return (
              <Link key={card.id} {...frame} className={`${c.panel} ${c.cities}`} href="/writing/Cities">
                <div className={c.meta}><span className={c.cap}>Log · ongoing</span><span className={c.len}>Feb 05 · 2026</span></div>
                <h2><em>Cities</em>.</h2>
                <p className={c.dek}>On places.</p>
                <div className={c.cityArt}><CityStrip /></div>
                <ol className={c.manifest}>
                  {CITY_RATINGS.map((city, idx) => (
                    <li key={city.name}>
                      <span className={c.rank}>{String(idx + 1).padStart(2, '0')}</span>
                      <span className={c.cityName}>{city.name}</span>
                      <span className={c.stars}>{starString(city.rating)}</span>
                    </li>
                  ))}
                  <li className={c.more}><span className={c.rank}>—</span><span className={c.cityName}>+ 14 more</span><span className={c.stars} /></li>
                </ol>
                <div className={c.foot}>
                  <div className={c.tagRow}><span className={c.tag}>logs</span></div>
                  <span className={c.read}>Read →</span>
                </div>
              </Link>
            );
            if (card.id === 'stocks') return (
              <Link key={card.id} {...frame} className={`${c.panel} ${c.stocks}`} href="/writing/Stocks">
                <div className={c.meta}><span className={c.cap}>Essay · 8 min</span><span className={c.len}>May 16 · 2025</span></div>
                <div className={c.split}>
                  <h2>CMSC320 students <em>&amp;</em> the stock market.</h2>
                  <div className={c.chartArt}><StockChart /></div>
                </div>
                <p className={c.narration}>&quot;If you torture the data long enough, it will confess to anything.&quot; — Ronald Coase</p>
                <div className={c.foot}>
                  <div className={c.tagRow}><span className={c.tag}>essays</span></div>
                  <span className={c.read}>Read →</span>
                </div>
              </Link>
            );
            return null;
          })}
        </div>
      </motion.div>
    </SiteFrame>
  );
};

// Comic-page panel template (12 columns), by how many panels are showing.
const TILTS = [-0.35, 0.3, 0.2, -0.3, 0.35, -0.2, 0.25, -0.35, 0.2];
const SLOT_TEMPLATES: Record<number, number[]> = {
  1: [12],
  2: [7, 5],
  3: [5, 7, 12],
  4: [7, 5, 5, 7],
  5: [7, 5, 4, 4, 4],
  6: [7, 5, 4, 8, 6, 6],
  7: [7, 5, 4, 8, 4, 4, 4],
  8: [7, 5, 4, 8, 5, 7, 6, 6],
  9: [7, 5, 4, 8, 4, 4, 4, 5, 7],
};
const slotSpans = (n: number) => SLOT_TEMPLATES[n] ?? Array.from({ length: n }, (_, i) => [7, 5, 4, 8, 4, 4, 4, 5, 7][i % 9]);

export async function getStaticProps() {
  let articles = await getAllArticles();
  articles = articles
    .map(article => ({
      ...article,
      subtitle: article.subtitle === undefined ? null : article.subtitle,
      createdAt: article.createdAt || null,
      updatedAt: article.updatedAt || null,
    }))
    .sort((a, b) => {
      const dateA = a.updatedAt || a.createdAt || '';
      const dateB = b.updatedAt || b.createdAt || '';
      return dateB.localeCompare(dateA);
    });
  return {
    props: {
      articles,
    },
  };
}

export default Writing;
