// Chicago: west to east on a summer evening, Fulton Market to the harbor light. The gimmick is the L: cars
// pull into a station, wait a breath and pull out, carrying David over gaps no jump spans, up through Tower
// 18's junction on the Loop; then Michigan Avenue, Millennium Park's Bean and Crown Fountain, and the
// lakefront trail into the gusts off the lake. The Willis Tower stands over the Loop rooms.
import type { CityPack } from '../../api';
import { map, legend, entities, rooms } from './map';
import { paintTile } from './tiles';
import { enemies } from './enemies';
import { paintDecor } from './decor';
import { SKY_FN, LAYERS } from './backdrop';

const chicago: CityPack = {
  id: 'chicago', title: 'The Loop to the Lake, Chicago', accent: 26,
  map, legend, entities, rooms, enemies, paintTile, paintDecor,
  sky: SKY_FN, layers: LAYERS,
};
export default chicago;
