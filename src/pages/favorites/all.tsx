import type { NextPage } from 'next';
import { captionFor } from '../../data/illustrations';
import { favorites } from '../../data/favorites';
import Link from 'next/link';
import { FaExternalLinkAlt, FaArrowLeft } from '../../components/comic/icons';
import SiteFrame from '../../components/site/SiteFrame';
import Emblem, { CATEGORY_INK } from '../../components/comic/Emblem';
import c from '../../components/comic/comic.module.css';
import a from '../../styles/ComicFavoritesAll.module.css';

const AllFavorites: NextPage = () => {
  return (
    <SiteFrame
      title="&Goliath | All Favorites"
      sky={{ kind: 'city', mood: 'night', seed: 13, aurora: true, clouds: false }}
      folio="FAVORITES / ALL"
    >
      <div className={c.wrap}>
        <div className={a.head}>
          <Link href="/favorites" className={a.back}>
            <FaArrowLeft size={12} />
            Back to illustrated favorites
          </Link>

          <span className={c.kicker}>Issue #6 · Favorites</span>
          <h1 className={a.title}>All My Favorite Things</h1>

          <p className={a.sub}>Choose a title to see its illustration or the arrow to open the original link.</p>
        </div>

        <div className={a.cols}>
          {favorites.map((category, ci) => (
            <section
              key={category.id}
              className={`${c.panel} ${a.cat}`}
              style={{
                ['--ink-c' as string]: CATEGORY_INK[category.id] || '#B39DFF',
                ['--tilt' as string]: `${[-0.5, 0.4, -0.2, 0.55, -0.4][ci % 5]}deg`,
              }}
            >
              <header className={a.catHead}>
                <div className={a.rays} aria-hidden />
                <Emblem id={category.id} uid={`all-${category.id}`} className={a.emblem} />
                <span className={a.count}>{String(category.items.length).padStart(2, '0')}</span>
                <h2 className={a.catTitle}>{category.title}</h2>
              </header>

              <ul className={a.list}>
                {category.items.map((item) => {
                  const caption = captionFor(category.id, item);
                  return (
                    <li key={item.id} className={`${a.item} ${item.name.length > 90 ? a.long : ''}`}>
                      <span className={a.bullet} aria-hidden />
                      {caption ? (
                        <Link href={'/favorites#' + caption.id} className={a.link}>
                          {item.name}
                        </Link>
                      ) : (
                        <span>{item.name}</span>
                      )}
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={'Open original link for ' + item.name}
                          className={a.ext}
                        >
                          <FaExternalLinkAlt size={13} />
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        <div className={a.end}>
          <Link href="/favorites" className={c.btnBurst}>
            Back to illustrated favorites
          </Link>
        </div>
      </div>
    </SiteFrame>
  );
};

export default AllFavorites;
