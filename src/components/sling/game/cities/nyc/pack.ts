// NYC: everything, faster. DUMBO, the Brooklyn Bridge, City Hall Park, Chambers St above and below, and the
// pile field off Pier 26 where Goliath waits in the Hudson. See DESIGN.md beside this file.
import type { CityPack } from '../../api';
import { map, legend, entities, roomMap, roomLegend, roomEntities } from './map';
import { paintTile } from './tiles';
import { paintDecor } from './decor';
import { enemies } from './enemies';
import { sky, layers, fore, vaultSky } from './backdrop';

const nyc: CityPack = {
  id: 'nyc',
  title: 'The Bridge to the Hudson · New York',
  map, legend, entities, enemies,
  rooms: { cityhall: { map: roomMap, legend: roomLegend, entities: roomEntities, sky: vaultSky } },
  sky, layers, fore, paintTile, paintDecor,
  accent: 33,
  // A minor run in E, quick: a walking bass under a subway-chime figure.
  music: {
    bpm: 148,
    voices: [
      'E5 - G5 - B5 - A5 G5 F#5 - E5 - D5 - E5 - G5 - B5 - D6 - C6 B5 A5 - G5 - F#5 - - -',
      'E3 - E4 - D3 - D4 - C3 - C4 - B2 - B3 - E3 - E4 - D3 - D4 - A2 - A3 - B2 - B3 -',
    ],
  },
};
export default nyc;
