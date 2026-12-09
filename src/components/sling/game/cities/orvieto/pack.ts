import type { CityPack } from '../../api';
import { map, legend, entities, rooms } from './map';
import { enemies } from './enemies';
import { paintTile } from './tiles';
import { paintDecor } from './decor';
import { sky, layers, fore } from './backdrop';

const orvieto: CityPack = {
  id: 'orvieto', title: 'Orvieto · The Rock and the Well', accent: 10,
  map, legend, entities, rooms, enemies, paintTile, paintDecor, sky, layers, fore,
};
export default orvieto;
