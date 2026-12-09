import type { CityPack } from '../../api';
import { map, legend, entities, rooms } from './map';
import { enemies } from './enemies';
import { paintTile } from './tiles';
import { paintDecor } from './decor';
import { sky, layers, fore } from './backdrop';
import { harborSky } from './bside';

rooms.harbor1918.sky = harborSky;
const boston: CityPack = {
  id: 'boston', title: 'Boston · The Freedom Trail in Winter', accent: 26,
  map, legend, entities, rooms, enemies, paintTile, paintDecor, sky, layers, fore,
};
export default boston;
