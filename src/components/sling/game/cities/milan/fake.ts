// Sforza Castle's bricked-up postern: painted in front of David (and the stone it hides) so the tower
// looks whole; only a hairline crack in the brick gives it away.
import type { Layer } from '../../api';
import { P, hash } from '../../pix';
import { map } from './map';
import { paintTile } from './tiles';

const hid = (tx: number, ty: number) => map[ty]?.[tx] === 'f';
const wall = (tx: number, ty: number) => hid(tx, ty) || map[ty]?.[tx] === 'b' || (map[ty]?.[tx] === 'o' && (hid(tx - 1, ty) || hid(tx, ty - 1)));
export const fore: Layer[] = [{
  parallax: 1, parallaxY: 1,
  paint(g, cx, cy, t) {
    const tx0 = Math.floor(cx / 16), ty0 = Math.floor(cy / 16);
    for (let ty = ty0; ty <= ty0 + 12; ty++) for (let tx = tx0; tx <= tx0 + 20; tx++) {
      const ch = map[ty]?.[tx];
      // the real brick just behind the hollow is repainted too, so its edge doesn't show through
      const behind = ch === 'b' && (hid(tx - 1, ty) || (map[ty]?.[tx - 1] === 'o' && hid(tx - 2, ty)));
      if (ch !== 'f' && !behind && !(ch === 'o' && (hid(tx - 1, ty) || hid(tx + 1, ty) || hid(tx, ty - 1)))) continue;
      const px = tx * 16 - cx, py = ty * 16 - cy;
      paintTile(g, 'brick', px, py, t, { u: wall(tx, ty - 1) || map[ty - 1]?.[tx] === 'c', d: true, l: wall(tx - 1, ty), r: wall(tx + 1, ty), ul: false, ur: false, dl: false, dr: false, variant: Math.floor(hash(tx, ty) * 4) % 2 });
      // the hairline crack, down the face he walks up to
      if (ch === 'f' && !wall(tx - 1, ty)) { const x = px + 3; P(g, x, py + 2, 1); P(g, x + 1, py + 4, 1); P(g, x, py + 6, 1); P(g, x + 1, py + 9, 1); P(g, x, py + 11, 24); P(g, x + 1, py + 13, 1); }
    }
  },
}];
