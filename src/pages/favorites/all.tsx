import type { NextPage } from 'next';
import { motion } from 'framer-motion';
import { favorites } from '../../data/favorites';
import Link from 'next/link';
import { FaExternalLinkAlt, FaArrowLeft } from '../../components/comic/icons';
import SiteFrame from '../../components/site/SiteFrame';
import Emblem, { CATEGORY_INK } from '../../components/comic/Emblem';
import c from '../../components/comic/comic.module.css';
import a from '../../styles/ComicFavoritesAll.module.css';

// on twos: held frames, like the homepage's stepped poses
const onTwos = (t: number) => Math.round(t * 6) / 6;

const AllFavorites: NextPage = () => {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const categoryVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: onTwos
      }
    }
  };

  return (
    <SiteFrame title="&Goliath | All Favorites" sky={{ kind: 'city', mood: 'night', seed: 13, aurora: true, clouds: false }} folio="FAVORITES / ALL">
      <motion.div
        className={c.wrap}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
      >
        <div className={a.head}>
          <Link href="/favorites" className={a.back}>
            <FaArrowLeft size={12} />
            Back to random favorites
          </Link>

          <span className={c.kicker}>Issue #6 · Favorites</span>
          <h1 className={a.title}>All My Favorite Things</h1>

          <p className={a.sub}>
            Listed by category, in no particular order within each
          </p>
        </div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className={a.cols}
        >
          {favorites.map((category, ci) => (
            <motion.section
              key={category.id}
              variants={categoryVariants}
              className={`${c.panel} ${a.cat}`}
              style={{ ['--ink-c' as string]: CATEGORY_INK[category.id] || '#B39DFF', ['--tilt' as string]: `${[-0.5, 0.4, -0.2, 0.55, -0.4][ci % 5]}deg` }}
            >
              <header className={a.catHead}>
                <div className={a.rays} aria-hidden />
                <Emblem id={category.id} uid={`all-${category.id}`} className={a.emblem} />
                <span className={a.count}>{String(category.items.length).padStart(2, '0')}</span>
                <h2 className={a.catTitle}>{category.title}</h2>
              </header>

              <ul className={a.list}>
                {category.items.map((item) => (
                  <li key={item.id} className={`${a.item} ${item.name.length > 90 ? a.long : ''}`}>
                    <span className={a.bullet} aria-hidden />
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={a.link}
                      >
                        <span>{item.name}</span>
                        <FaExternalLinkAlt className={a.ext} size={10} />
                      </a>
                    ) : (
                      <span>{item.name}</span>
                    )}
                  </li>
                ))}
              </ul>
            </motion.section>
          ))}
        </motion.div>

        <div className={a.end}>
          <Link href="/favorites" className={c.btnBurst}>
            Back to random favorites
          </Link>
        </div>
      </motion.div>
    </SiteFrame>
  );
};

export default AllFavorites;
