// Sling 2: recorded runs for the autoplay and the completability check, per city id: [time s, events]
// where events are '+k' (press) and '-k' (release) for k in l r u d j (jump) s (sling) k (stake).
// Each city may ship cities/<id>/run.ts exporting `run` ([seconds, events][]), imported below by name
// (any exported array of [number, string] pairs is accepted, so older names like dcRun work).
// (the site builds with Turbopack, which has no require.context; on the /play branch they registered themselves)
import * as plan_baltimore from './runs/baltimore';
import * as plan_collegePark from './runs/college-park';
import * as plan_ellicottCity from './runs/ellicott-city';
import * as plan_florence from './runs/florence';
import * as plan_london from './runs/london';
import * as plan_orvieto from './runs/orvieto';
import * as plan_rome from './runs/rome';
import * as plan_washingtonDc from './runs/washington-dc';
import * as city_baltimore from './cities/baltimore/run';
import * as city_bergen from './cities/bergen/run';
import * as city_boston from './cities/boston/run';
import * as city_budapest from './cities/budapest/run';
import * as city_chicago from './cities/chicago/run';
import * as city_copenhagen from './cities/copenhagen/run';
import * as city_ellicottCity from './cities/ellicott-city/run';
import * as city_florence from './cities/florence/run';
import * as city_london from './cities/london/run';
import * as city_madrid from './cities/madrid/run';
import * as city_milan from './cities/milan/run';
import * as city_nyc from './cities/nyc/run';
import * as city_orvieto from './cities/orvieto/run';
import * as city_prague from './cities/prague/run';
import * as city_rome from './cities/rome/run';
import * as city_sf from './cities/sf/run';
import * as city_vienna from './cities/vienna/run';
import * as city_washingtonDc from './cities/washington-dc/run';

type Mod = Record<string, unknown>;
const PLAN_MODS: Record<string, Mod> = {
  'baltimore': plan_baltimore,
  'college-park': plan_collegePark,
  'ellicott-city': plan_ellicottCity,
  'florence': plan_florence,
  'london': plan_london,
  'orvieto': plan_orvieto,
  'rome': plan_rome,
  'washington-dc': plan_washingtonDc,
};
const CITY_MODS: Record<string, Mod> = {
  'baltimore': city_baltimore,
  'bergen': city_bergen,
  'boston': city_boston,
  'budapest': city_budapest,
  'chicago': city_chicago,
  'copenhagen': city_copenhagen,
  'ellicott-city': city_ellicottCity,
  'florence': city_florence,
  'london': city_london,
  'madrid': city_madrid,
  'milan': city_milan,
  'nyc': city_nyc,
  'orvieto': city_orvieto,
  'prague': city_prague,
  'rome': city_rome,
  'sf': city_sf,
  'vienna': city_vienna,
  'washington-dc': city_washingtonDc,
};

export const RUNS: Record<string, [number, string][]> = {};

// the planner's runs (runs/<id>.ts) first, so a city's own run.ts, registered after, wins, unless the
// planner's run says `override` (the city's run went stale when its map changed)
const overrides: Record<string, [number, string][]> = {};
for (const id of Object.keys(PLAN_MODS)) {
  try { const m = PLAN_MODS[id]; const arr = m.run as [number, string][] | undefined; if (arr && arr.length) { RUNS[id] = arr; if (m.override) overrides[id] = arr; } } catch { /* skip */ }
}
for (const id of Object.keys(CITY_MODS)) {
  try {
    const mod = CITY_MODS[id];
    const arr = (mod.run ?? Object.values(mod).find((v) => Array.isArray(v) && Array.isArray((v as unknown[])[0]))) as [number, string][] | undefined;
    if (arr && arr.length) RUNS[id] = arr;
  } catch (e) {
    if (typeof console !== 'undefined') console.warn('sling2: run failed to load', id, e);
  }
}
Object.assign(RUNS, overrides);
