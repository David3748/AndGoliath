// The fake wall in the Széchenyi bath house: painted in front of David (and the stone it hides) so the
// wall looks whole; only a hairline crack in its face gives it away.
import type { Layer } from '../../api';
import { P, hash } from '../../pix';
import { map } from './map';
import { paintTile } from './tiles';

const hid = (tx: number, ty: number) => map[ty]?.[tx] === 'f';
const wall = (tx: number, ty: number) => hid(tx, ty) || map[ty]?.[tx] === 't' || map[ty]?.[tx] === 'o';
export const fore: Layer[] = [{
  parallax: 1, parallaxY: 1,
  paint(g, cx, cy, t) {
    const tx0 = Math.floor(cx / 16), ty0 = Math.floor(cy / 16);
    for (let ty = ty0; ty <= ty0 + 12; ty++) for (let tx = tx0; tx <= tx0 + 20; tx++) {
      const ch = map[ty]?.[tx];
      if (ch !== 'f' && !(ch === 'o' && (hid(tx - 1, ty) || hid(tx + 1, ty) || hid(tx, ty - 1)))) continue;
      const px = tx * 16 - cx, py = ty * 16 - cy;
      paintTile(g, 'bathtile', px, py, t, { u: wall(tx, ty - 1), d: wall(tx, ty + 1), l: wall(tx - 1, ty), r: wall(tx + 1, ty), ul: false, ur: false, dl: false, dr: false, variant: Math.floor(hash(tx, ty) * 4) });
      // the hairline crack, on the face he walks up to
      if (ch === 'f' && !wall(tx + 1, ty)) { const x = px + 13; P(g, x, py + 3, 30); P(g, x + 1, py + 4, 30); P(g, x, py + 5, 30); P(g, x + 1, py + 7, 30); P(g, x + 1, py + 8, 31); P(g, x, py + 10, 30); }
    }
  },
}];
