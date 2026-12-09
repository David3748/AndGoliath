// Ellicott City: the first city. The whirl, taught by the Patapsco and tested up Main Street's granite and
// awnings; then the Tiber floods behind you and you climb ahead of it to St. Paul's bell. See DESIGN.md.
import type { CityPack, Ctx } from '../../api';
import { R, P, dither } from '../../pix';
import { LEGEND, paintTile } from './tiles';
import { ENEMIES } from './enemies';
import { paintDecor } from './decor';
import { SKY_FN, LAYERS, FORE } from './backdrop';
import { MAP, ENTITIES, CULVERT, CULVERT_ENTITIES } from './map';

/** The B-side is drawn like an old photograph of the town: sepia stone, a lamp's warmth, dust in the air. */
function culvertSky(g: Ctx, t: number) {
  R(g, 0, 0, 320, 180, 30);
  for (let y = 0; y < 180; y += 8) for (let x = (y / 8) % 2 ? 0 : 6; x < 320; x += 12) { R(g, x, y, 11, 7, 31); R(g, x, y, 11, 1, 32); }
  dither(g, 0, 0, 320, 180, 30, 24, 0.35);
  for (let i = 0; i < 24; i++) { const u = (t * 0.03 + i * 0.173) % 1; P(g, Math.round((i * 53 + Math.sin(t + i) * 8) % 320), Math.round(u * 180), 10); }
}

const ellicott: CityPack = {
  id: 'ellicott-city',
  title: 'Main Street, Ellicott City',
  map: MAP,
  legend: LEGEND,
  enemies: ENEMIES,
  entities: ENTITIES,
  rooms: { culvert: { map: CULVERT, entities: CULVERT_ENTITIES, sky: culvertSky } },
  sky: SKY_FN,
  layers: LAYERS,
  fore: FORE,
  paintTile,
  paintDecor,
  accent: 32,
  music: {
    bpm: 96,
    voices: [
      'G4 - B4 D5 - B4 A4 - G4 - E4 - D4 - - - G4 - B4 D5 - E5 D5 - B4 - A4 - G4 - - -',
      'G2 - - D3 - - G3 - C3 - - G3 - - E3 - G2 - - D3 - - B2 - D3 - - A2 - - D3 -',
    ],
  },
};
export default ellicott;
