// Sling 2: the city packs, in journey order. Each city folder's pack.ts default-exports its CityPack,
// imported here by name (the site builds with Turbopack, which has no require.context; on the /play
// branch the packs registered themselves). Ids whose pack doesn't exist yet are skipped. NYC is last:
// it ends in the Goliath fight.
import type { CityPack } from '../api';
import baltimore from './baltimore/pack';
import bergen from './bergen/pack';
import boston from './boston/pack';
import budapest from './budapest/pack';
import chicago from './chicago/pack';
import collegePark from './college-park/pack';
import copenhagen from './copenhagen/pack';
import ellicottCity from './ellicott-city/pack';
import florence from './florence/pack';
import london from './london/pack';
import madrid from './madrid/pack';
import milan from './milan/pack';
import nyc from './nyc/pack';
import orvieto from './orvieto/pack';
import prague from './prague/pack';
import rome from './rome/pack';
import sf from './sf/pack';
import vienna from './vienna/pack';
import washingtonDc from './washington-dc/pack';

export const JOURNEY: string[] = [
  'ellicott-city', 'baltimore', 'college-park', 'washington-dc',
  'chicago', 'sf', 'boston',
  'london', 'bergen', 'copenhagen', 'prague', 'vienna', 'budapest', 'madrid',
  'milan', 'florence', 'orvieto', 'rome',
  'nyc',
];

const LOADED: Record<string, CityPack | undefined> = {
  'baltimore': baltimore,
  'bergen': bergen,
  'boston': boston,
  'budapest': budapest,
  'chicago': chicago,
  'college-park': collegePark,
  'copenhagen': copenhagen,
  'ellicott-city': ellicottCity,
  'florence': florence,
  'london': london,
  'madrid': madrid,
  'milan': milan,
  'nyc': nyc,
  'orvieto': orvieto,
  'prague': prague,
  'rome': rome,
  'sf': sf,
  'vienna': vienna,
  'washington-dc': washingtonDc,
};

const found: Record<string, CityPack> = {};
for (const id of Object.keys(LOADED)) {
  try {
    const p = LOADED[id];
    if (p && Array.isArray(p.map)) found[id] = p;
  } catch (e) {
    // a pack mid-build that throws on load is skipped rather than breaking the game
    if (typeof console !== 'undefined') console.warn('sling2: pack failed to load', id, e);
  }
}

export const PACKS: CityPack[] = JOURNEY.filter((id) => found[id]).map((id) => found[id]);
/** Every loaded pack by id, including any not (yet) in JOURNEY. */
export const PACK_BY_ID: Record<string, CityPack> = found;
