import type { CityPack } from '../../api';
import { map, legend, entities, rooms } from './map';
import { fore } from './fake';
import { enemies } from './enemies';
import { paintTile } from './tiles';
import { paintDecor } from './decor';
import { sky, layers } from './backdrop';

const milan: CityPack = {
  id: 'milan', title: "Milan · The Duomo's Roof", accent: 33,
  map, legend, entities, rooms, enemies, paintTile, paintDecor, sky, layers, fore,
};
export default milan;
