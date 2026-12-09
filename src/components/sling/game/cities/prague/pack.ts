// Prague: "My favorite city in central Europe. It's how I imagine a European city should be."
// The Orloj's beat: things that happen on the clock (DESIGN.md here). Blue hour in Advent.
import type { CityPack } from '../../api';
import { map, legend, rooms, entities } from './map';
import { enemies } from './enemies';
import { paintTile } from './tiles';
import { paintDecor } from './decor';
import { sky, layers, fore } from './backdrop';
import { orlojSky } from './bside';

rooms.orloj.sky = orlojSky;
const prague: CityPack = {
  id: 'prague', title: 'Old Town to the Castle · Prague', accent: 33,
  map, legend, rooms, entities, enemies, paintTile, paintDecor, sky, layers, fore,
};
export default prague;
