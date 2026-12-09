// Rome's materials at 16x16, light from the upper left: Roman brick faced in places with travertine,
// fluted marble column drums, travertine cornices and steps, the Pantheon's coffered concrete and its
// porphyry floor, lead roofs, the arena's new boards; the Vatican's galleries in sepia.
import type { Ctx, Neighbors } from '../../api';
import { R, P, hash, dither } from '../../pix';

export function paintTile(g: Ctx, name: string, x: number, y: number, t: number, n: Neighbors) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  const v = n.variant % 4;
  void t;
  switch (name) {
    case 'ruin': {
      // thin Roman bricks in long courses; some tiles keep a travertine facing block
      if (v === 2 && n.u) { r(0, 0, 16, 16, 43); r(0, 15, 16, 1, 42); r(0, 0, 16, 1, 41); r(9, 0, 1, 15, 42); d(4, 6, 42); d(12, 10, 18); break; }
      r(0, 0, 16, 16, 30);
      for (let b = 0; b < 16; b += 3) { r(0, b, 16, 2, b % 6 ? 31 : 26); const o = ((b / 3) % 2) * 4 + v; for (let a = o; a < 16; a += 8) d(a, b, 30); }
      if (hash(v, x * 0.03) < 0.3) { r(3 + v * 2, 7, 4, 3, 1); r(4 + v * 2, 8, 2, 1, 30); }
      if (!n.u) { r(0, 0, 16, 3, 43); r(0, 0, 16, 1, 41); r(0, 3, 16, 1, 42); for (let a = 1; a < 16; a += 5) d(a + v, 1, 18); if (v === 1) { d(12, 0, 21); d(13, 0, 22); } }
      if (!n.l) r(0, 0, 1, 16, 31);
      if (!n.r) r(15, 0, 1, 16, 1);
      break;
    }
    case 'cornice': {
      r(0, 0, 16, 1, 41); r(0, 1, 16, 2, 43); r(0, 3, 16, 1, 42); r(0, 4, 16, 1, 15); r(0, 5, 16, 1, 1);
      for (let a = 1; a < 16; a += 4) { r(a, 5, 2, 2, 42); d(a + 1, 6, 15); }
      if (v === 3) { d(5, 1, 42); d(6, 2, 42); d(6, 1, 15); }
      if (!n.l) r(0, 0, 1, 5, 42); if (!n.r) r(15, 0, 1, 5, 15);
      break;
    }
    case 'drum': {
      // a fluted marble column drum laid on its side: the end of the drum shows its fluting
      r(0, 0, 16, 12, 43); r(0, 0, 16, 1, 41); r(0, 11, 16, 1, 15);
      for (let a = 1; a < 16; a += 3) { r(a, 1, 1, 10, 42); d(a + 1, 1, 41); }
      d(3 + v * 3, 5, 15); d(4 + v * 3, 6, 15);
      if (!n.l) { r(0, 0, 2, 12, 41); } if (!n.r) { r(14, 0, 2, 12, 42); r(15, 1, 1, 10, 15); }
      break;
    }
    case 'boards': {
      r(0, 0, 16, 4, 32); r(0, 0, 16, 1, 33); r(0, 3, 16, 1, 30); r(4 + v * 3, 1, 1, 2, 31);
      r(0, 4, 16, 2, 30); r(2, 6, 2, 6, 30); r(12, 6, 2, 6, 30);
      break;
    }
    case 'coffer': {
      // coffered concrete: a sunken square in three steps, lit from the oculus above
      r(0, 0, 16, 16, 15); r(0, 0, 16, 1, 42); r(0, 0, 1, 16, 42); r(15, 0, 1, 16, 14); r(0, 15, 16, 1, 14);
      r(3, 3, 10, 10, 14); r(3, 3, 10, 1, 16); r(3, 3, 1, 10, 16); r(5, 5, 6, 6, 13); r(5, 5, 6, 1, 14); r(7, 7, 2, 2, 12);
      if (!n.u) { r(0, 0, 16, 2, 43); r(0, 2, 16, 1, 42); }
      break;
    }
    case 'porphyry': {
      r(0, 0, 16, 16, 42); r(0, 0, 16, 1, 43);
      if (v === 1) { r(4, 4, 8, 8, 24); r(5, 3, 6, 10, 24); r(3, 5, 10, 6, 24); r(5, 5, 3, 1, 25); }
      else if (v === 3) { r(5, 5, 6, 6, 31); r(6, 5, 3, 1, 32); }
      else { r(0, 8, 16, 1, 15); r(8, 0, 1, 16, 15); }
      if (!n.u) { r(0, 0, 16, 1, 41); }
      break;
    }
    case 'lead': {
      r(0, 0, 16, 16, 15); r(0, 0, 16, 1, 16); r([4, 12, 8, 2][v], 0, 1, 16, 14); r([4, 12, 8, 2][v] + 1, 0, 1, 16, 16);
      if (!n.u) { r(0, 0, 16, 2, 42); r(0, 2, 16, 1, 16); }
      dither(g, x, y + 10, 16, 6, 15, 14, 0.3);
      break;
    }
    case 'step': case 'stepR': {
      // travertine steps: two treads a tile, a lit nosing, a shadow under it
      const sl = name === 'stepR';
      for (let a = 0; a < 16; a++) {
        const top = sl ? 15 - a : 0;
        for (let b = top; b < 16; b++) { const k = (b - top) % 8; d(a, b, k === 0 ? 41 : k < 3 ? 43 : k < 7 ? 18 : 42); }
      }
      if (!sl && !n.u) { r(0, 0, 16, 1, 41); }
      if (sl) for (let a = 0; a < 16; a += 4) d(a, 15 - a, 11);
      break;
    }
    case 'gallery': case 'galleryFall': {
      // the Vatican's gallery: gilded stucco and a marble floor, sepia like an old photograph
      r(0, 0, 16, 16, 31); r(0, 0, 16, 1, 33); r(0, 15, 16, 1, 30);
      if (name === 'galleryFall') { r(0, 0, 16, 6, 32); r(0, 0, 16, 1, 10); for (let a = (v & 1) * 4; a < 16; a += 8) { r(a, 1, 4, 4, 33); } r(0, 6, 16, 1, 44); r(2, 7, 1, 5, 30); r(9 + v, 7, 1, 4, 30); break; }
      if (!n.u) { r(0, 0, 16, 4, 32); r(0, 0, 16, 1, 10); for (let a = (v & 1) * 4; a < 16; a += 8) r(a, 1, 4, 2, 33); r(0, 4, 16, 1, 30); }
      else if (!n.d) { r(0, 12, 16, 4, 30); r(2, 13, 12, 1, 33); }
      else { r(3, 3, 10, 10, 30); r(4, 4, 8, 8, 32); r(5, 5, 6, 1, 33); if (v === 1) { r(6, 7, 4, 3, 10); } }
      break;
    }
  }
}
