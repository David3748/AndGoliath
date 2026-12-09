import type { CityPack } from '../../api';
import { map, legend, entities, rooms } from './map';
import { enemies } from './enemies';
import { paintTile, paintDecor } from './tiles';
import { sky, layers, fore } from './backdrop';

const florence: CityPack = {
  id: 'florence', title: 'Florence · Up the Dome', accent: 33,
  map, legend, entities, rooms, enemies, paintTile, paintDecor, sky, layers, fore,
};
export default florence;
