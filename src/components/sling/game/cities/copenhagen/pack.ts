import type { CityPack } from '../../api';
import { map, legend, entities, rooms } from './map';
import { enemies } from './enemies';
import { paintTile, paintDecor } from './tiles';
import { sky, layers } from './backdrop';

const copenhagen: CityPack = {
  id: 'copenhagen', title: 'Copenhagen · Nyhavn to the Mermaid', accent: 22,
  map, legend, entities, rooms, enemies, paintTile, paintDecor, sky, layers,
};
export default copenhagen;
