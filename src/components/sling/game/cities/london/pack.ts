import type { CityPack } from '../../api';
import { map, legend, entities, rooms } from './map';
import { enemies } from './enemies';
import { paintTile } from './tiles';
import { paintDecor } from './decor';
import { sky, layers, foreLayers } from './backdrop';
import { subwaySky } from './subway';

rooms.subway.sky = subwaySky;
const london: CityPack = { id: 'london', title: 'Blue Hour · The Thames, West to East', accent: 38, map, legend, entities, rooms, enemies, paintTile, paintDecor, sky, layers, fore: foreLayers };
export default london;
