import { useState } from 'react';
import type { NextPage } from 'next';
import { motion, AnimatePresence } from 'framer-motion';
import SiteFrame from '../../components/site/SiteFrame';
import b from '../../components/writing/Books.module.css';
import Link from 'next/link';
import {
  FaArrowLeft,
  FaBook,
  FaStar,
  FaRegStar,
  FaChevronDown,
  FaChevronUp,
} from 'react-icons/fa';

interface BookData {
  title: string;
  author: string;
  color: string;
  review: string;
  rating?: number;
  sections?: BookData[];
  read?: boolean;
}

const books: BookData[] = [
  {
    title: 'Dune Messiah',
    author: 'Frank Herbert',
    color: '#FFB86C',
    review: "I thought it was disappointing. It took me three tries to read the book. Maybe I'm just not equipped to appreciate Messiah yet.",
    rating: 3.5,
  },
  {
    title: '1984',
    author: 'George Orwell',
    color: '#FF5555',
    review: "Not at all worrying in current contexts.",
    rating: 4,
  },
  {
    title: 'The Remains of the Day',
    author: 'Kazuo Ishiguro',
    color: '#50FA7B',
    review: "Well-written and kinda boring.",
    rating: 3.9,
  },
  {
    title: 'Grapes of Wrath',
    author: 'John Steinbeck',
    color: '#8BE9FD',
    review: "I flew through this. Steinbeck is maybe my favorite dead author. Made me like 10% more communist.",
    rating: 4.6,
  },
  {
    title: 'Tommorow, and Tommorow, and Tommorow',
    author: 'Gabrielle Zevin',
    color: '#FF5555',
    review: "In addition to having an Oxford comma in the title(best punctuation), maybe the best novel I've read published in the 21st century.",
    rating: 4.8,
  },
  {
    title: 'The Hedge Knight',
    author: 'George R.R. Martin',
    color: '#BD93F9',
    review: "Better TV show than book.",
    rating: 2,
  },
  {
    title: 'Piranesi',
    author: 'Susanna Clarke',
    color: '#FF5555',
    review: "Odd, eerie book.",
    rating: 3.8,
  },
  {title: 'Never let me go',
  author: 'Kazuo Ishiguro',
  color: '#50FA7B',
  review: "What great horrors do we commit every day without truly seeing? Where are the human scale tragedies and societal triumphs? Are they only visible from a distant lens, zoomed all the way in?",
  rating:4.4,
  },
  {
    title: 'The Sabbath',
    author: 'Abraham Joshua Heschel',
    color: '#BD93F9',
    review: 'I loved reading this during the sabbath itself. Beautiful meditation on sacred time. ',
    rating: 4.3,
  },
  {
    title: 'More Money Than God',
    author: 'Sebastian Mallaby',
    color: '#50FA7B',
    review: 'Good. More entertaining than informative but you are not getting alpha out of this kind of book anyway.',
    rating: 4.0,
  },
  {title: 'Siddhartha',
    author: 'Hesse',
    color: '#F8F8F2',
    review: 'If the alchemist was good',
    rating: 4.1,
  },
  {
    title: 'There Is No Antimemetics Division',
    author: 'qntm',
    color: '#8BE9FD',
    review: 'When all signs point to you liking a book, you will probably like it.',
    rating: 4.2,
  },
  {
    title: 'Four Quartets',
    author: 'T.S. Eliot',
    color: '#FFB86C',
    review: '',
  },
  {
    title: 'Stories of Your Life and Others',
    author: 'Ted Chiang',
    color: '#8BE9FD',
    review: 'He had time to write a short letter.',
    rating: 4.6,
  },
  {
    title: 'What We Owe the Future',
    author: 'William MacAskill',
    color: '#50FA7B',
    review: "Maybe the peak of this could've been a blog post.",
    rating: 3.8,
  },
  {
    title: "The Heathen's Guide to World Religions",
    author: 'William Hopper',
    color: '#BD93F9',
    review: 'Badly written, widely read, seemingly never deeply.',
    rating: 2.1,
  },
  {
    title: 'The Power Law',
    author: 'Sebastian Mallaby',
    color: '#50FA7B',
    review: 'Mallaby writing about hedge funds makes me want to work at a hedge fund mallaby writing about VCs makes me want to be a VC',
    rating: 4.0
  },
  {
    title: "Ender's Shadow",
    author: 'Orson Scott Card',
    color: '#8BE9FD',
    review: 'slightly worse than I remember, maybe was deep when I was 13',
    rating: 3.8
  },
  {
    title: 'Anna Karenina',
    author: 'Leo Tolstoy',
    color: '#BD93F9',
    review: 'I read this in about 2 days. I missed the characters when I closed the book for the last time. Perhaps the best characters in literature. ',
    rating: 4.9
  },
  {
    title: 'The Last Samurai',
    author: 'Helen Dewitt',
    color: '#FFB86C',
    review: 'Weird as hell',
    rating: 4.4
  },
  {
    title: 'Hollywood, Ending',
    author: 'John Green',
    color: '#FFB86C',
    review: 'Been a while since I devoured a book in a night with something of a desparation',
    rating: 4.2,
  },
  {
    title: 'Bible (NRSV)',
    author: '',
    color: '#F1FA8C',
    review: '',
    sections: [
      // Old Testament
      { title: 'Genesis', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Exodus', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Leviticus', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Numbers', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Deuteronomy', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Joshua', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Judges', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Ruth', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: '1 Samuel', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: '2 Samuel', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: '1 Kings', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: '2 Kings', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: '1 Chronicles', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: '2 Chronicles', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Ezra', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Nehemiah', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Esther', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Job', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Psalms', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Proverbs', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Ecclesiastes', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Song of Solomon', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Isaiah', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Jeremiah', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Lamentations', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Ezekiel', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Daniel', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Minor Prophets', author: 'NRSV — Hosea through Malachi', color: '#F1FA8C', review: '', read: false },
      // New Testament
      { title: 'Matthew', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Mark', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Luke', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'John', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'Acts', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: "Paul's Letters", author: 'NRSV — Romans through Philemon', color: '#F1FA8C', review: '', read: false },
      { title: 'Hebrews', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
      { title: 'General Epistles', author: 'NRSV — James through Jude', color: '#F1FA8C', review: '', read: false },
      { title: 'Revelation', author: 'NRSV', color: '#F1FA8C', review: '', read: false },
    ],
  },
];

// Spine proportions come from the title, so the shelf looks lived-in but never changes.
const spineHeight = (title: string, i: number) => {
  let h = 0;
  for (let k = 0; k < title.length; k++) h = (h * 31 + title.charCodeAt(k)) >>> 0;
  return 0.74 + ((h + i * 7) % 27) / 100;
};
const spineWidth = (book: BookData) => (book.sections ? 74 : Math.round(Math.min(66, 36 + book.title.length * 0.78)));
const lightInk = (color: string) => ['#FF5555', '#BD93F9'].includes(color);

const Stars: React.FC<{ rating?: number; color: string }> = ({ rating, color }) => (
  <div className={b.stars}>
    {rating != null ? (
      <>
        {[1, 2, 3, 4, 5].map((star) => {
          const fill = Math.min(1, Math.max(0, rating - (star - 1)));
          if (fill >= 1) {
            return <FaStar key={star} className={b.star} style={{ color }} />;
          } else if (fill <= 0) {
            return <FaRegStar key={star} className={b.starEmpty} />;
          }
          return (
            <span key={star} className={b.starHalf}>
              <FaRegStar className={b.starEmpty} />
              <span style={{ width: `${fill * 100}%` }}>
                <FaStar className={b.star} style={{ color }} />
              </span>
            </span>
          );
        })}
        <span className={b.ratingNum}>{rating}/5</span>
      </>
    ) : (
      [1, 2, 3, 4, 5].map((star) => (
        <FaRegStar key={star} className={b.starEmpty} />
      ))
    )}
  </div>
);

const StickyNote: React.FC<{ book: BookData; onClose: () => void }> = ({ book, onClose }) => {
  return (
    <motion.div
      className={b.overlay}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
    >
      <div className={b.scrim} />
      <motion.div
        className={b.noteWrap}
        initial={{ scale: 0.8, rotate: -4, opacity: 0 }}
        animate={{ scale: 1, rotate: 1, opacity: 1 }}
        exit={{ scale: 0.8, rotate: 3, opacity: 0 }}
        transition={{ type: 'spring', damping: 18, stiffness: 320 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={book.title}
      >
        <div className={b.note} style={{ '--book': book.color } as React.CSSProperties}>
          {/* Top tape effect */}
          <div className={b.tape} />
          <div className={b.band} />

          {/* Close button */}
          <button onClick={onClose} className={b.close} aria-label="Close">
            &times;
          </button>

          {/* Book icon and title */}
          <div className={b.noteHead}>
            <FaBook className={b.noteIcon} style={{ color: book.color }} />
            <h2>{book.title}</h2>
          </div>
          <p className={b.author}>{book.author}</p>

          {/* Review content */}
          <div className={b.review}>
            {book.review ? (
              <p>{book.review}</p>
            ) : (
              <p className={b.soon}>Review coming soon...</p>
            )}
          </div>

          {/* Rating */}
          <div className={b.ratingRow}>
            <span className={b.ratingLabel}>Rating:</span>
            <Stars rating={book.rating} color={book.color} />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

const Spine: React.FC<{ book: BookData; index: number; open?: boolean; onClick: () => void; small?: boolean }> = ({ book, index, open, onClick, small }) => (
  <motion.button
    className={`${b.slot} ${small ? b.slotSmall : ''}`}
    style={{ '--w': `${small ? 46 : spineWidth(book)}px`, '--h': spineHeight(book.title, index), '--book': book.color, '--lean': index % 9 === 6 ? '2.5deg' : '0deg' } as React.CSSProperties}
    initial={{ opacity: 0, y: 24 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3, delay: index * 0.035, ease: [0.2, 0.8, 0.2, 1] }}
    onClick={onClick}
    aria-expanded={book.sections ? !!open : undefined}
    aria-label={book.sections ? `${book.title}, ${open ? 'hide' : 'show'} sections` : `${book.title}${book.author ? ` by ${book.author}` : ''}`}
  >
    <span className={`${b.spine} ${open ? b.spineOpen : ''} ${lightInk(book.color) ? b.spineLight : ''}`}>
      <span className={b.spineTitle}>{book.title}</span>
      {book.rating != null && <span className={b.spineRating}>{book.rating.toFixed(1)}</span>}
      {book.sections && <span className={b.spineChevron}>{open ? <FaChevronUp /> : <FaChevronDown />}</span>}
    </span>
  </motion.button>
);

// Bookend and a few things on the shelf, drawn in SVG (decoration only).
const ShelfDecor: React.FC = () => (
  <>
    <span className={b.bookend} aria-hidden>
      <svg viewBox="0 0 70 120">
        <text x="31" y="104" textAnchor="middle" className={b.ampText} fill="#8BE9FD" opacity=".6" transform="translate(-3 1)">&amp;</text>
        <text x="31" y="104" textAnchor="middle" className={b.ampText} fill="#FF79C6" opacity=".55" transform="translate(3 -1)">&amp;</text>
        <text x="31" y="104" textAnchor="middle" className={b.ampText} fill="#B39DFF" stroke="#0B0A14" strokeWidth="4" paintOrder="stroke">&amp;</text>
        <rect x="2" y="104" width="62" height="14" fill="#2a2048" stroke="#0B0A14" strokeWidth="3" />
      </svg>
    </span>
    <span className={b.decorGap} aria-hidden />
    <span className={b.stack} aria-hidden>
      <svg viewBox="0 0 150 90">
        <rect x="14" y="66" width="122" height="20" fill="#FF79C6" stroke="#0B0A14" strokeWidth="3" />
        <rect x="14" y="66" width="10" height="20" fill="#0B0A14" opacity=".25" />
        <rect x="22" y="46" width="104" height="20" fill="#8BE9FD" stroke="#0B0A14" strokeWidth="3" />
        <line x1="34" x2="34" y1="46" y2="66" stroke="#0B0A14" strokeWidth="2" opacity=".5" />
        <rect x="8" y="28" width="116" height="18" fill="#F1FA8C" stroke="#0B0A14" strokeWidth="3" transform="rotate(-3 66 37)" />
        <path d="M84,12 l9,-5 l10,3 l3,9 l-6,7 l-11,1 l-6,-7 z" fill="#c9c2d9" stroke="#0B0A14" strokeWidth="3" strokeLinejoin="round" transform="translate(4 8)" />
        <path d="M91,13 l6,-2 l5,2" fill="none" stroke="#F8F8F2" strokeWidth="2" strokeLinecap="round" transform="translate(4 8)" />
      </svg>
    </span>
  </>
);

const Books2026Page: NextPage = () => {
  const [selectedBook, setSelectedBook] = useState<BookData | null>(null);
  const [expandedBook, setExpandedBook] = useState<string | null>(null);

  const handleBookClick = (book: BookData) => {
    if (book.sections) {
      setExpandedBook(expandedBook === book.title ? null : book.title);
    } else {
      setSelectedBook(book);
    }
  };

  return (
    <SiteFrame title="&Goliath | Writing - Books 2026" sky={{ kind: 'painted' }} folio="WRITING / BOOKS">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className={b.page}
      >
        <div className={b.backRow}>
          <Link href="/writing" className={b.back}>
            <FaArrowLeft className="inline-block mr-2" /> Back to Writing
          </Link>
        </div>

        <header className={b.head}>
          <h1 className={b.title} data-text="Books 2026">
            Books 2026
          </h1>
          <p className={b.subtitle}>What I read this year</p>
        </header>

        {books.length === 0 ? (
          <p className={b.soon}>No books yet...</p>
        ) : (
          <div className={b.case}>
            <div className={b.shelves}>
              {books.map((book, index) => (
                <Spine key={book.title} book={book} index={index} open={expandedBook === book.title} onClick={() => handleBookClick(book)} />
              ))}
              <ShelfDecor />
            </div>
          </div>
        )}

        {/* Expanded Bible sections */}
        <AnimatePresence>
          {expandedBook && (() => {
            const parentBook = books.find(bk => bk.title === expandedBook);
            if (!parentBook?.sections) return null;
            const readSections = parentBook.sections.filter(s => s.read);

            return (
              <motion.div
                key={expandedBook}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className={b.expandClip}
              >
                <div className={b.expand}>
                  <h3>{expandedBook}</h3>
                  {readSections.length === 0 ? (
                    <p className={b.soon}>No books read yet...</p>
                  ) : (
                    <div className={b.shelves}>
                      {readSections.map((section, index) => (
                        <Spine key={section.title} book={section} index={index} small onClick={() => setSelectedBook(section)} />
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })()}
        </AnimatePresence>

        <AnimatePresence>
          {selectedBook && (
            <StickyNote book={selectedBook} onClose={() => setSelectedBook(null)} />
          )}
        </AnimatePresence>
      </motion.div>
    </SiteFrame>
  );
};

export default Books2026Page;
