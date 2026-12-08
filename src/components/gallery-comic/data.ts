// The Gallery's photos for the three comic takes, with each one's shape and a note on what's
// in it, so a page can letter it (a sound effect, a balloon) the way a comic would.
import { galleryPhotos } from '../../data/galleryPhotos';

export interface ComicPhoto {
  i: number;
  id: string;
  thumb: string;
  full: string;
  blur: string;
  location: string;
  aspect: number;      // width / height
  earth: string;       // a universe number from the file's own name (Gallery C)
}

// portraits, read once from the files (1067×1600 / 1200×1600); the rest are 3:2
const PORTRAIT: Record<string, number> = { '20230619_131140.jpg': 0.75, 'DSCF2270.jpg': 0.667, 'DSCF2369.jpg': 0.667 };

export const PHOTOS: ComicPhoto[] = galleryPhotos.map((p, i) => ({
  i,
  id: p.filename.replace(/\.jpg$/i, ''),
  thumb: `/gallery/thumb/${p.filename}`,
  full: `/gallery/full/${p.filename}`,
  blur: `/gallery/blur/${p.filename}`,
  location: p.location,
  aspect: PORTRAIT[p.filename] ?? 1.5,
  earth: (p.filename.match(/(\d{4})\.jpg$/i)?.[1] ?? String(i)).replace(/^0/, ''),
}));

export const byFile = (f: string) => PHOTOS.find((p) => p.id === f.replace(/\.jpg$/i, ''))!;
export const PLACES = Array.from(new Set(PHOTOS.map((p) => p.location))).length;
export const pad = (n: number) => String(n).padStart(2, '0');
