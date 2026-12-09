import type { CityPack } from '../../api';
import { map, legend, entities, rooms } from './map';
import { enemies } from './enemies';
import { paintTile } from './tiles';
import { paintDecor } from './decor';
import { sky, layers, fore } from './backdrop';
import { passagesSky } from './bside';

rooms.passages.sky = passagesSky;
const bergen: CityPack = {
  id: 'bergen', title: 'Bergen · Up Fløyen in the Rain', accent: 14,
  map, legend, entities, rooms, enemies, paintTile, paintDecor, sky, layers, fore,
};
export default bergen;
