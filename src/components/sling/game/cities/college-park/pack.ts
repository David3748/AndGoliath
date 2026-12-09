// College Park: timing. Route 1's lanes and the Purple Line, then the wind on the water tower and the
// chapel steeple, down McKeldin Mall to Testudo. See DESIGN.md for the rooms.
import type { CityPack } from '../../api';
import { MAP, ROOMS, ENTITIES, TUNNELS, TUNNEL_ENTITIES } from './map';
import { LEGEND, paintTile } from './tiles';
import { paintDecor } from './decor';
import { ENEMIES } from './enemies';
import { sky, LAYERS, FORE } from './backdrop';

const pack: CityPack = {
  id: 'college-park',
  title: 'Route 1 to McKeldin Mall, College Park',
  map: MAP,
  legend: LEGEND,
  enemies: ENEMIES,
  entities: [...ROOMS, ...ENTITIES],
  rooms: {
    tunnels: {
      map: TUNNELS,
      entities: TUNNEL_ENTITIES,
      sky(g) { g.fillStyle = '#101322'; g.fillRect(0, 0, 320, 180); },
    },
  },
  sky,
  layers: LAYERS,
  fore: FORE,
  paintTile,
  paintDecor,
  accent: 33,
};
export default pack;
