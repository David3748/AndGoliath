import type { CityPack } from '../../api';
import { map, legend, entities, rooms } from './map';
import { enemies } from './enemies';
import { paintTile } from './tiles';
import { paintDecor } from './decor';
import { sky, layers, fore } from './backdrop';

const madrid: CityPack = {
  id: 'madrid', title: 'La Tarde · Debod to the Retiro', accent: 33,
  map, legend, entities, rooms, enemies, paintTile, paintDecor, sky, layers, fore,
};
export default madrid;
