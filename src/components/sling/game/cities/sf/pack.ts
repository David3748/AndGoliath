import type { CityPack } from '../../api';
import { map, legend, entities, rooms } from './map';
import { enemies } from './enemies';
import { paintTile } from './tiles';
import { paintDecor } from './decor';
import { sky, layers, fore } from './backdrop';
import { quakeSky } from './bside';

rooms.quake.sky = quakeSky;
const sf: CityPack = {
  id: 'sf', title: 'San Francisco · Hills and Fog', accent: 32,
  map, legend, entities, rooms, enemies, paintTile, paintDecor, sky, layers, fore,
};
export default sf;
