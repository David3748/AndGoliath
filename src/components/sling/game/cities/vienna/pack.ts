// Vienna: "I had Paris syndrome here. Good city, not great. Overly touristy music."
// Everything turns (DESIGN.md here): wheels from a market's to the Riesenrad's. A December evening.
import type { CityPack } from '../../api';
import { map, legend, rooms, entities } from './map';
import { enemies } from './enemies';
import { paintTile } from './tiles';
import { paintDecor } from './decor';
import { sky, layers, fore, sewerSky } from './backdrop';

rooms.sewer.sky = sewerSky;
const vienna: CityPack = {
  id: 'vienna', title: 'The Ring to the Riesenrad · Vienna', accent: 26,
  map, legend, rooms, entities, enemies, paintTile, paintDecor, sky, layers, fore,
};
export default vienna;
