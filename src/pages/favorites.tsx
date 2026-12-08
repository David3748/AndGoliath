import type { NextPage } from 'next';
import { motion } from 'framer-motion';
import { favorites, FavoriteItem } from '../data/favorites';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import SlingshotAnimation from '../components/musicNote';
import VideoSlingshotAnimation from '../components/Slingshot Music Video Animation';
import { TypeAnimation } from 'react-type-animation'; // Import TypeAnimation
import SiteFrame from '../components/site/SiteFrame';
import type { Palette } from '../components/comic/DuskBackdrop';
import Emblem, { CATEGORY_INK } from '../components/comic/Emblem';
import c from '../components/comic/comic.module.css';
import f from '../styles/ComicFavorites.module.css';

interface SelectedItem extends FavoriteItem {
  category: string;
  categoryId: string;
}

type ExcludedByCategory = Record<string, string[]>;
type CursorTrailPetal = {
  id: number;
  x: number;
  y: number;
  shapeIdx: number;
  colorIdx: number;
  scale: number;
  rotation: number;
  createdAt: number;
};

const getRandomFavoritesFromDifferentCategories = (
  allFavorites: typeof favorites,
  count: number = 5,
  excludedByCategory: ExcludedByCategory = {}
): { selectedItems: SelectedItem[]; updatedExcluded: ExcludedByCategory } => {
  // Filter out categories that have items.
  const availableCategories = allFavorites.filter(category => category.items && category.items.length > 0);
  // Shuffle categories and take up to `count` of them.
  const shuffledCategories = [...availableCategories].sort(() => Math.random() - 0.5);
  const chosenCategories = shuffledCategories.slice(0, count);
  const selectedItems: SelectedItem[] = [];
  const updatedExcluded: ExcludedByCategory = { ...excludedByCategory };

  chosenCategories.forEach(category => {
    // Start with an empty array if no exclusions exist yet.
    let currentExcluded = updatedExcluded[category.id] || [];
    // Filter items that haven't been shown yet.
    let availableItems = category.items.filter(item => !currentExcluded.includes(item.id));
    // If all items have been seen, reset for this category.
    if (availableItems.length === 0) {
      currentExcluded = [];
      availableItems = [...category.items];
    }
    // Pick a random item from the available items.
    const randomItem = availableItems[Math.floor(Math.random() * availableItems.length)];
    selectedItems.push({ ...randomItem, category: category.title, categoryId: category.id });
    // Update this category’s exclusion list.
    currentExcluded.push(randomItem.id);
    updatedExcluded[category.id] = currentExcluded;
  });

  return { selectedItems, updatedExcluded };
};

interface PetalShape {
  d: string;
  stroke?: boolean;
}

// Each "But wait, there's more" turns the season: the dusk over the city retints
// and something different drifts down past the panels.
interface Theme {
  id: string;
  label: string;
  shapes: PetalShape[];
  palette: Palette;
  petalFills: string[];
  musicFrame: string;
  musicNote: string;
  videoFrame: string;
  videoStone: string;
}

// Cherry blossom shapes — sakura petal has a notched/heart-shaped tip and tapered base
const SAKURA_PETAL = "M12 22 C9 22, 6 19, 6 14 C6 10, 8 6, 12 3 C16 6, 18 10, 18 14 C18 19, 15 22, 12 22 Z M10 5 C11 6, 11 7, 12 8 C13 7, 13 6, 14 5 C13 4, 12 3.5, 12 3 C12 3.5, 11 4, 10 5 Z";
const SAKURA_PETAL_TILTED = "M14 22 C10 22, 7 19, 7 14 C7 10, 9 6, 14 3 C17 7, 18 11, 17 15 C16 19, 15 22, 14 22 Z M12 5 C13 6, 13.5 7, 14 8 C14.5 7, 15 6, 16 5 C15 4, 14.5 3.5, 14 3 C14 3.5, 13 4, 12 5 Z";
const SAKURA_FLOWER_FULL = "M12 12 m-1.5 0 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0 M12 3 C10 5, 9 7, 10 9 C10.5 10, 11.5 10, 12 10 C12.5 10, 13.5 10, 14 9 C15 7, 14 5, 12 3 C12 4, 12 4, 12 5 C12 4, 12 4, 12 3 Z M21 12 C19 10, 17 9, 15 10 C14 10.5, 14 11.5, 14 12 C14 12.5, 14 13.5, 15 14 C17 15, 19 14, 21 12 C20 12, 20 12, 19 12 C20 12, 20 12, 21 12 Z M12 21 C14 19, 15 17, 14 15 C13.5 14, 12.5 14, 12 14 C11.5 14, 10.5 14, 10 15 C9 17, 10 19, 12 21 Z M3 12 C5 14, 7 15, 9 14 C10 13.5, 10 12.5, 10 12 C10 11.5, 10 10.5, 9 10 C7 9, 5 10, 3 12 Z";
const SAKURA_PETAL_SMALL = "M12 20 C10 20, 8 18, 8 14 C8 11, 10 8, 12 6 C14 8, 16 11, 16 14 C16 18, 14 20, 12 20 Z M11 7 C11.5 7.5, 11.5 8, 12 8.5 C12.5 8, 12.5 7.5, 13 7 C12.5 6.5, 12 6.2, 12 6 C12 6.2, 11.5 6.5, 11 7 Z";

// Rose petal shapes (single petals, curved)
const ROSE_PETAL_CURL = "M12 3 C8 5, 5 9, 6 14 C7 18, 11 21, 14 19 C16 17, 16 13, 14 10 C13 7, 12 4, 12 3 Z";
const ROSE_PETAL_SOLO = "M12 2 C9 5, 8 9, 9 13 C10 16, 13 18, 16 16 C18 13, 17 9, 14 5 C13 3, 12 2, 12 2 Z";
const ROSE_PETAL_WIDE = "M12 3 C7 6, 5 11, 7 16 C9 20, 15 20, 17 16 C19 11, 17 6, 12 3 Z";
const ROSE_FULL = "M12 4 C8 4, 5 7, 5 11 C5 13, 6 14, 7 14 C7 17, 9 20, 12 20 C15 20, 17 17, 17 14 C18 14, 19 13, 19 11 C19 7, 16 4, 12 4 Z M12 8 C10 8, 9 10, 10 12 C11 13, 13 13, 14 12 C15 10, 14 8, 12 8 Z";

// Autumn leaf shapes
const LEAF_OAK = "M12 3 C7 5, 4 10, 5 16 C5 18, 7 20, 9 20 C13 20, 18 16, 19 9 C19 6, 17 4, 14 3 Z";
const LEAF_MAPLE = "M12 2 L14 7 L19 6 L16 11 L21 13 L16 15 L17 20 L13 18 L12 22 L11 18 L7 20 L8 15 L3 13 L8 11 L5 6 L10 7 Z";
const LEAF_ELONGATED = "M12 2 C10 8, 8 12, 8 16 C8 19, 10 22, 12 22 C14 22, 16 19, 16 16 C16 12, 14 8, 12 2 Z M12 4 L12 22";
const LEAF_BIRCH = "M12 3 C9 6, 7 11, 7 16 C7 19, 9 21, 12 21 C15 21, 17 19, 17 16 C17 11, 15 6, 12 3 Z";

// Snowflake shapes
const SNOW_SIMPLE = "M12 2 L12 22 M2 12 L22 12 M5 5 L19 19 M19 5 L5 19 M12 5 L10 7 M12 5 L14 7 M12 19 L10 17 M12 19 L14 17";
const SNOW_HEXAGON = "M12 2 L12 22 M3 7 L21 17 M3 17 L21 7 M12 6 L10 4 M12 6 L14 4 M12 18 L10 20 M12 18 L14 20 M6 9 L4 8 M18 15 L20 16 M6 15 L4 16 M18 9 L20 8";
const SNOW_STAR = "M12 2 L13 10 L21 8 L14 13 L18 21 L12 16 L6 21 L10 13 L3 8 L11 10 Z";
const SNOW_DOT = "M12 12 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M12 12 m-2 0 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0";

const THEMES: Theme[] = [
  {
    id: 'blossoms',
    label: 'cherry blossoms',
    shapes: [{ d: SAKURA_PETAL }, { d: SAKURA_PETAL_TILTED }, { d: SAKURA_FLOWER_FULL }, { d: SAKURA_PETAL_SMALL }],
    palette: { sky0: '#1d1630', sky1: '#4d3a78', sky2: '#b196d6', sky3: '#f1c6e2', glow: '#ff9ec1', far: '#8a72b4', mid: '#523f80', near: '#1d1830', accent: '#B39DFF', accent2: '#FF79C6' },
    petalFills: ['#ffb7cf', '#ffd2e1', '#ff9ec1', '#ffe8f0'],
    musicFrame: '#FF79C6',
    musicNote: '#ffd2ef',
    videoFrame: '#B39DFF',
    videoStone: '#ffb2dd',
  },
  {
    id: 'roses',
    label: 'roses',
    shapes: [{ d: ROSE_PETAL_CURL }, { d: ROSE_PETAL_WIDE }, { d: ROSE_FULL }, { d: ROSE_PETAL_SOLO }],
    palette: { sky0: '#1c0f22', sky1: '#4a2048', sky2: '#a2577e', sky3: '#f09aa8', glow: '#ff5a6e', far: '#7d4470', mid: '#4a2448', near: '#1c1020', accent: '#ff7a8c', accent2: '#FF5555' },
    petalFills: ['#dc2846', '#b41e37', '#ff5a6e', '#8c1428'],
    musicFrame: '#ff5a6e',
    musicNote: '#ffc2cb',
    videoFrame: '#ff7a8c',
    videoStone: '#ffd2d8',
  },
  {
    id: 'autumn',
    label: 'autumn leaves',
    shapes: [{ d: LEAF_OAK }, { d: LEAF_MAPLE }, { d: LEAF_ELONGATED }, { d: LEAF_BIRCH }],
    palette: { sky0: '#1c1426', sky1: '#4a3050', sky2: '#b07a84', sky3: '#f7c08a', glow: '#ff8c32', far: '#86607e', mid: '#4f3450', near: '#1d1424', accent: '#FFB86C', accent2: '#FF79C6' },
    petalFills: ['#ff8c32', '#dc5a1e', '#ffc85a', '#b43c19'],
    musicFrame: '#FFB86C',
    musicNote: '#ffe2b0',
    videoFrame: '#ff8c32',
    videoStone: '#ffd29a',
  },
  {
    id: 'snow',
    label: 'snowflakes',
    shapes: [{ d: SNOW_SIMPLE, stroke: true }, { d: SNOW_HEXAGON, stroke: true }, { d: SNOW_STAR }, { d: SNOW_DOT }],
    palette: { sky0: '#0c1226', sky1: '#23305a', sky2: '#6f84bf', sky3: '#c4d6f2', glow: '#a8d0ff', far: '#5a6a9e', mid: '#2e3a66', near: '#10162a', accent: '#8BE9FD', accent2: '#B39DFF' },
    petalFills: ['#dcebff', '#b4d2f5', '#ffffff', '#96bee9'],
    musicFrame: '#8BE9FD',
    musicNote: '#e0f4ff',
    videoFrame: '#a8d0ff',
    videoStone: '#e0eeff',
  },
];

// panels come in pairs that fill a six-column comic row: wide+narrow, narrow+wide, half+half
const PAIRS: [number, number][] = [[4, 2], [2, 4], [3, 3]];
const spansFor = (items: SelectedItem[]) => {
  const spans: number[] = [];
  for (let i = 0; i < items.length; i += 2) {
    if (i + 1 >= items.length) { spans.push(6); break; }
    let [a, b] = PAIRS[(i / 2) % PAIRS.length];
    // the longer name gets the wider panel
    const la = items[i].name.length, lb = items[i + 1].name.length;
    if ((la > lb && a < b) || (lb > la && b < a)) [a, b] = [b, a];
    spans.push(a, b);
  }
  return spans;
};
// lettering size from how many characters the panel has to hold per column it spans
const sizeFor = (name: string, span = 3) => {
  const n = name.length * (span >= 6 ? 2 : span >= 4 ? 3 : span === 3 ? 3.4 : 4.4) / 3;
  return n > 110 ? f.sizeS : n > 46 ? f.sizeM : n > 22 ? f.sizeL : f.sizeXL;
};
// entrances on twos: held frames instead of a smooth tween
const onTwos = (t: number) => Math.round(t * 6) / 6;

const PetalSvg: React.FC<{ shape: PetalShape }> = ({ shape }) => (
  <svg viewBox="0 0 24 24">
    {shape.stroke ? (
      <>
        <path d={shape.d} className={f.ghostC} transform="translate(-0.9 0.4)" fill="none" strokeWidth="2.2" strokeLinecap="round" />
        <path d={shape.d} stroke="#07080f" strokeWidth="3.4" fill="none" strokeLinecap="round" />
        <path d={shape.d} stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinecap="round" />
      </>
    ) : (
      <>
        <path d={shape.d} className={f.ghostC} transform="translate(-1 0.5)" />
        <path d={shape.d} className={f.ghostP} transform="translate(1 -0.4)" />
        <path d={shape.d} fill="currentColor" stroke="#07080f" strokeWidth="1.3" strokeLinejoin="round" />
      </>
    )}
  </svg>
);

const Favorites: NextPage = () => {
  const [randomFavorites, setRandomFavorites] = useState<SelectedItem[]>([]);
  const [excludedByCategory, setExcludedByCategory] = useState<ExcludedByCategory>({});
  const [viewportHeight, setViewportHeight] = useState(0);
  const [themeIndex, setThemeIndex] = useState(0);
  const [cursorTrail, setCursorTrail] = useState<CursorTrailPetal[]>([]);
  const theme = THEMES[themeIndex];
  const bgRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [burstKey, setBurstKey] = useState(0);
  const viewportWidthRef = useRef(0);

  // Calculate how many items are needed to fill the screen
  const calculateItemsNeeded = () => {
    if (viewportHeight === 0) return 5; // Default fallback

    // Approximate space taken by other elements (header, buttons, margins, etc.)
    // Increased to ensure "But wait, there's more" button is visible
    const otherElementsHeight = 450; // Adjusted to reserve space for the button
    const availableHeight = viewportHeight - otherElementsHeight;

    // Approximate height of each favorite item including margins
    const itemHeight = 120; // Adjust based on actual item height

    // Calculate how many items would fit, ensuring we don't completely fill the viewport
    const itemsNeeded = Math.max(3, Math.ceil(availableHeight / itemHeight));

    // Limit to available categories if needed
    return Math.min(itemsNeeded, favorites.length);
  };

  useEffect(() => {
    // Get initial viewport height
    viewportWidthRef.current = window.innerWidth;
    setViewportHeight(window.innerHeight);

    // Mobile browsers fire resize events while scrolling as the address bar
    // expands/collapses. Only regenerate when the layout width really changes.
    const handleResize = () => {
      const nextWidth = window.innerWidth;
      if (nextWidth === viewportWidthRef.current) return;
      viewportWidthRef.current = nextWidth;
      setViewportHeight(window.innerHeight);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const REPEL_RADIUS = 140;
    const REPEL_STRENGTH = 80;
    let mouseX = -9999;
    let mouseY = -9999;
    let rafId = 0;
    let pending = false;

    const tick = () => {
      pending = false;
      const container = bgRef.current;
      if (!container) return;
      const petals = container.querySelectorAll<HTMLElement>('.petal');
      petals.forEach((petal) => {
        const rect = petal.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = cx - mouseX;
        const dy = cy - mouseY;
        const dist = Math.hypot(dx, dy);
        if (dist < REPEL_RADIUS && dist > 0.01) {
          const force = (1 - dist / REPEL_RADIUS) * REPEL_STRENGTH;
          const nx = (dx / dist) * force;
          const ny = (dy / dist) * force;
          petal.style.setProperty('--rx', `${nx.toFixed(1)}px`);
          petal.style.setProperty('--ry', `${ny.toFixed(1)}px`);
        } else {
          petal.style.setProperty('--rx', '0px');
          petal.style.setProperty('--ry', '0px');
        }
      });
    };

    const onMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!pending) {
        pending = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    const onLeave = () => {
      mouseX = -9999;
      mouseY = -9999;
      if (!pending) {
        pending = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseleave', onLeave);
      cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const TRAIL_INTERVAL_MS = 35;
    const TRAIL_LIFETIME_MS = 450;
    const MAX_TRAIL_COUNT = 16;
    let lastSpawn = 0;
    let nextId = 0;

    const cleanupTimer = window.setInterval(() => {
      const now = Date.now();
      setCursorTrail((prev) => prev.filter((petal) => now - petal.createdAt < TRAIL_LIFETIME_MS));
    }, 120);

    const onMove = (e: MouseEvent) => {
      const now = Date.now();
      if (now - lastSpawn < TRAIL_INTERVAL_MS) return;
      lastSpawn = now;

      const nextPetal: CursorTrailPetal = {
        id: nextId++,
        x: e.clientX,
        y: e.clientY,
        shapeIdx: Math.floor(Math.random() * theme.shapes.length),
        colorIdx: Math.floor(Math.random() * 4),
        scale: 0.32 + Math.random() * 0.22,
        rotation: Math.random() * 360,
        createdAt: now,
      };

      setCursorTrail((prev) => [...prev.slice(-MAX_TRAIL_COUNT + 1), nextPetal]);
    };

    window.addEventListener('mousemove', onMove);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.clearInterval(cleanupTimer);
      setCursorTrail([]);
    };
  }, [theme.id, theme.shapes.length]);

  useEffect(() => {
    // Only generate favorites when we have viewport height
    if (viewportHeight > 0) {
      const itemCount = calculateItemsNeeded();
      const { selectedItems, updatedExcluded } = getRandomFavoritesFromDifferentCategories(
        favorites,
        itemCount
      );
      setRandomFavorites(selectedItems);
      setExcludedByCategory(updatedExcluded);
    }
  }, [viewportHeight]);

  const openRandomSong = () => {
    const songsArtistsCategory = favorites.find(category => category.id === 'songs-artists');
    if (songsArtistsCategory && songsArtistsCategory.items.length > 0) {
      const songWithUrls = songsArtistsCategory.items.filter(item => item.url);
      if (songWithUrls.length > 0) {
        const randomSong = songWithUrls[Math.floor(Math.random() * songWithUrls.length)];
        window.open(randomSong.url, '_blank');
      } else {
        console.error('No songs with URLs available.');
      }
    } else {
      console.error('No songs available in favorites.');
    }
  };

  const openRandomVideo = () => {
    const videosCategory = favorites.find(category => category.id === 'videos');
    if (videosCategory && videosCategory.items.length > 0) {
      const videosWithUrls = videosCategory.items.filter(item => item.url);
      if (videosWithUrls.length > 0) {
        const randomVideo = videosWithUrls[Math.floor(Math.random() * videosWithUrls.length)];
        window.open(randomVideo.url, '_blank');
      } else {
        console.error('No videos with URLs available.');
      }
    } else {
      console.error('No videos available in favorites.');
    }
  };

  const handleMoreFavorites = () => {
    const itemCount = calculateItemsNeeded();
    const { selectedItems, updatedExcluded } = getRandomFavoritesFromDifferentCategories(
      favorites,
      itemCount,
      excludedByCategory
    );
    setRandomFavorites(selectedItems);
    setExcludedByCategory(updatedExcluded);
    setThemeIndex((prev) => (prev + 1) % THEMES.length);
    setBurstKey((k) => k + 1);
  };

  const spans = spansFor(randomFavorites);

  return (
    <SiteFrame title="&Goliath | My Favorite Things" sky={{ kind: 'city', mood: 'dusk', palette: theme.palette, seed: 6, moonAt: [1.5, 47] }} className={f.page}>
      <div ref={bgRef} className={f.petals} aria-hidden="true">
        {Array.from({ length: 30 }).map((_, i) => {
          const flowerIdx = theme.shapes.length - 2;
          const flowerEligible = theme.id === 'blossoms' || theme.id === 'roses';
          const isFlower = flowerEligible && (i % 10 === 3);
          const shapeIdx = isFlower ? flowerIdx : (i * 7) % (theme.shapes.length - (flowerEligible ? 1 : 0));
          const shape = theme.shapes[isFlower ? flowerIdx : (shapeIdx >= flowerIdx && flowerEligible ? shapeIdx + 1 : shapeIdx)];
          const baseScale = 0.6 + ((i * 0.13) % 0.7);
          const scale = isFlower ? baseScale * 1.4 : baseScale;
          return (
            <span key={`${theme.id}-${i}`} className={`petal ${f.petal} ${isFlower ? f.isFlower : ''}`} style={{
              left: `${(i * 3.7) % 100}%`,
              color: theme.petalFills[i % 4],
              ['--scale' as string]: scale,
            }}>
              <span className={f.petalInner} style={{
                animationDelay: `${(i * 0.6) % 14}s`,
                animationDuration: `${12 + ((i * 1.3) % 10)}s`,
              }}>
                <span className={f.petalSpin} style={{ animationDelay: `${-(i * 0.37) % 3}s`, animationDuration: `${2.4 + (i % 5) * 0.5}s` }}>
                  <PetalSvg shape={shape} />
                </span>
              </span>
            </span>
          );
        })}
      </div>
      <div className={f.trail} aria-hidden="true">
        {cursorTrail.map((petal) => {
          const shape = theme.shapes[petal.shapeIdx];
          return (
            <span
              key={`${theme.id}-trail-${petal.id}`}
              className={f.trailPetal}
              style={{
                left: `${petal.x}px`,
                top: `${petal.y}px`,
                color: theme.petalFills[petal.colorIdx],
                ['--trail-scale' as string]: petal.scale,
                ['--trail-rotation' as string]: `${petal.rotation}deg`,
              }}
            >
              <PetalSvg shape={shape} />
            </span>
          );
        })}
      </div>

      <motion.div className={`${c.wrap} ${f.stage}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
        <div className={f.hero}>
          <div className={f.heroText}>
            <span className={c.kicker}>Issue #6 · Favorites</span>
            <h1 ref={headingRef} className={f.title}>
              <TypeAnimation
                sequence={[
                  'Raindrops on roses and whiskers on kittens',
                  200, // Wait 1s
                  'Bright copper kettles and warm woolen mittens',
                  200, // Wait 1s
                  'Brown paper packages tied up with strings',
                  200, // Wait 1s
                  'These are a few of my favorite things',
                  () => {
                    // Replace with the final text without animation
                    setTimeout(() => {
                      const heading = headingRef.current;
                      if (heading) {
                        heading.textContent = 'These are a few of my favorite things';
                      }
                    }, 0);
                  }
                ]}
                speed={50}
                deletionSpeed={50}
                repeat={0}
                cursor={false}
                wrapper="span"
                style={{ display: 'inline' }} // To ensure inline behavior
              />
            </h1>
          </div>

          <div className={f.launchers}>
            <div className={f.sticker}>
              <SlingshotAnimation
                className="w-12 h-12 md:w-16 md:h-16"
                onLaunch={openRandomSong}
                frameColor={theme.musicFrame}
                noteColor={theme.musicNote}
              />
            </div>

            <div className={`${f.sticker} ${f.stickerB}`}>
              <VideoSlingshotAnimation
                className="w-12 h-12 md:w-16 md:h-16"
                onLaunch={openRandomVideo}
                frameColor={theme.videoFrame}
                stoneColor={theme.videoStone}
              />
            </div>
          </div>
        </div>

        <div className={f.grid}>
          {randomFavorites.map((item, index) => {
            const ink = CATEGORY_INK[item.categoryId] || '#B39DFF';
            return (
              <motion.article
                key={`${item.categoryId}-${item.id}`}
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1, ease: onTwos }}
                className={`${c.panel} ${f.card} ${index % 2 ? f.flip : ''}`}
                style={{ ['--ink-c' as string]: ink, ['--span' as string]: spans[index] }}
              >
                <div className={f.rays} aria-hidden />
                <Emblem id={item.categoryId} uid={`${item.categoryId}-${item.id}-${index}`} className={f.emblem} />
                <div className={f.cardBody}>
                  <span className={`${c.tag} ${f.cat}`}>{item.category}</span>
                  <h3 className={`${f.name} ${sizeFor(item.name, spans[index])}`}>
                    {item.url ? (
                      <Link
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={f.link}
                      >
                        {item.name}
                      </Link>
                    ) : (
                      item.name
                    )}
                  </h3>
                </div>
              </motion.article>
            );
          })}
        </div>

        <div className={f.ctas}>
          <div className={f.moreWrap}>
            {burstKey > 0 && (
              <svg key={burstKey} className={f.burst} viewBox="-100 -100 200 200" aria-hidden>
                {[0, 1].map((L) => <polygon key={L} transform={L ? 'translate(-5 4)' : 'translate(6 -4)'} fill={L ? '#8BE9FD' : '#FF79C6'} opacity={0.75}
                  points={Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 40 : 78 + ((i * 37) % 19); return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r * 0.62).toFixed(1)}`; }).join(' ')} />)}
                <polygon fill={theme.petalFills[0]} stroke="#07080f" strokeWidth="4" strokeLinejoin="round"
                  points={Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 36 : 72 + ((i * 37) % 19); return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r * 0.62).toFixed(1)}`; }).join(' ')} />
              </svg>
            )}
            <button
              onClick={handleMoreFavorites}
              className={c.btnBurst}
            >
              But wait, there&apos;s more
            </button>
          </div>

          <div>
            <Link
              href="/favorites/all"
              className={c.btnLine}
            >
              See all favorites by category <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </motion.div>
    </SiteFrame>
  );
};

export default Favorites;
