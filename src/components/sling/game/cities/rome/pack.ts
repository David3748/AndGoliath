import type { CityPack } from '../../api';
import { map, legend, entities, rooms } from './map';
import { enemies } from './enemies';
import { paintTile } from './tiles';
import { paintDecor } from './decor';
import { sky, layers, fore } from './backdrop';

const rome: CityPack = {
  id: 'rome', title: 'Rome · Ruins That Fall', accent: 32,
  map, legend, entities, rooms, enemies, paintTile, paintDecor, sky, layers, fore,
};
export default rome;
