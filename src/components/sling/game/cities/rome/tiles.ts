// Rome's materials at 16x16, light from the upper left: Roman brick faced in places with travertine,
// fluted marble column drums, travertine cornices and steps, the Pantheon's coffered concrete and its
// porphyry floor, lead roofs, the arena's new boards; the Vatican's galleries in sepia.
import type { Ctx, Neighbors } from '../../api';
import { R, P, L, poly, hash, dither } from '../../pix';

export function paintTile(g: Ctx, name: string, x: number, y: number, t: number, n: Neighbors) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  const v = n.variant % 4;
  // the one-way floor under a faller looks exactly like the ground round it (it joins it seamlessly)
  if (name === 'ruinO' || name === 'porphyryO') { paintTile(g, name.slice(0, -1), x, y, t, { ...n }); return; }
  switch (name) {
    case 'ruin': {
      // thin Roman bricks in long courses with mortar between, a travertine facing block here and there,
      // weathered pits, a crack; the walkable top is a travertine kerb with weeds in its joints
      const X = Math.floor(x / 16), Y = Math.floor(y / 16), hv = hash(X, Y);
      if (v === 2 && n.u && hv < 0.35) {
        r(0, 0, 16, 16, 43); r(0, 0, 16, 1, 41); r(0, 0, 1, 16, 41); r(15, 0, 1, 16, 42); r(0, 15, 16, 1, 30); r(9, 1, 1, 14, 42); r(10, 1, 1, 14, 41);
        for (let k = 0; k < 6; k++) d(1 + Math.floor(hash(X + k, Y) * 14), 1 + Math.floor(hash(Y, X + k) * 14), 42);
        dither(g, x + 1, y + 11, 14, 4, 43, 42, 0.35); break;
      }
      r(0, 0, 16, 16, 30);
      for (let b = 0; b < 16; b += 3) {
        r(0, b, 16, 2, (b / 3 + Y) % 3 === 0 ? 26 : 31);
        const o = ((b / 3 + Y) % 2) * 5 + v; for (let a = o; a < 16; a += 9) r(a, b, 1, 2, 30);
        d((b * 5 + v * 3) % 16, b, 32);
      }
      if (hv < 0.25) { r(3 + v * 2, 7, 4, 3, 30); r(4 + v * 2, 7, 2, 1, 1); d(3 + v * 2, 9, 32); }
      if (hv > 0.97 && n.u && v === 0) { L(g, x + 4, y + 2, x + 7, y + 7, 1); L(g, x + 7, y + 7, x + 6, y + 12, 1); }
      if (!n.d) dither(g, x, y + 12, 16, 4, 30, 1, 0.3);
      if (!n.u) {
        r(0, 0, 16, 4, 43); r(0, 0, 16, 1, 41); r(0, 4, 16, 1, 42); r(0, 5, 16, 1, 1);
        for (let a = 3 + v; a < 16; a += 6) { r(a, 1, 1, 3, 42); d(a + 1, 2, 41); }
        d(2 + v * 3, 2, 42); d(10 - v, 3, 18);
        if (v === 1 || v === 3) { const a = 2 + v * 3; d(a, 1, 20); d(a + 1, 0, 21); d(a + 2, 1, 20); d(a + 1, 1, 19); }
        if (v === 0 && hv < 0.5) { d(12, 1, 21); d(13, 0, 20); d(11, 1, 19); }
      }
      if (!n.l) { r(0, 0, 1, 16, n.u ? 31 : 41); }
      if (!n.r) { r(15, 0, 1, 16, 1); r(14, 1, 1, 15, 30); }
      break;
    }
    case 'cracked': {
      // a coffer that has been quietly giving up for a few centuries: hairline cracks, a chip out of it
      r(0, 0, 16, 16, 15); r(0, 0, 16, 1, 42); r(0, 0, 1, 16, 42); r(15, 0, 1, 16, 14); r(0, 15, 16, 1, 13);
      r(3, 3, 10, 10, 14); r(3, 3, 10, 1, 16); r(3, 3, 1, 10, 16); r(5, 5, 6, 6, 13);
      L(g, x + 2, y + 15, x + 6, y + 9, 1); L(g, x + 6, y + 9, x + 5, y + 5, 1); L(g, x + 6, y + 9, x + 11, y + 12, 1); L(g, x + 11, y + 12, x + 13, y + 15, 1);
      r(9, 14, 3, 2, 1); d(10, 13, 13);
      if (Math.floor(t * 2) % 5 === 0) { d(7, 15, 42); }
      break;
    }
    case 'spikes': {
      // "under restoration": broken glass, chisels and nails left in the trench (sepia in the gallery)
      for (let k = 0; k < 4; k++) { const a = k * 4 + (v & 1); poly(g, 33, [x + a, y + 16, x + a + 1.5, y + 8 + (k % 2) * 2, x + a + 3, y + 16]); d(a + 1, 10 + (k % 2) * 2, 11); }
      r(0, 15, 16, 1, 30);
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
      // the Pantheon's lead sheets: standing seams every half tile, a dull sheen that slides with the light,
      // a lit rolled edge on top, pigeon streaks
      r(0, 0, 16, 16, 14); dither(g, x, y, 16, 16, 14, 15, 0.25);
      for (const a of [0, 8]) { r(a, 0, 1, 16, 16); r(a + 1, 0, 1, 16, 13); }
      const sh = Math.floor((t * 6 + x * 0.25) % 40); if (sh < 16) r(sh, 2, 1, 12, 16);
      if (v === 2) { d(4, 6, 42); d(4, 7, 42); d(5, 9, 41); }
      if (!n.u) { r(0, 0, 16, 3, 16); r(0, 0, 16, 1, 42); r(0, 3, 16, 1, 13); for (let a = 2; a < 16; a += 4) d(a, 1, 17); }
      if (!n.l) r(0, 0, 1, 16, 16); if (!n.r) { r(15, 0, 1, 16, 1); }
      dither(g, x, y + 11, 16, 5, 14, 13, 0.35);
      break;
    }
    case 'step': case 'stepR': {
      // travertine steps: two treads a tile, a lit nosing, a shadow under it
      const sl = name === 'stepR';
      for (let a = 0; a < 16; a++) {
        const top = sl ? 15 - a : 0;
        for (let b = top; b < 16; b++) { const k = (b - top) % 8; d(a, b, k === 0 ? 11 : k < 3 ? 33 : k < 4 ? 32 : k < 7 ? 43 : 42); }
        if ((a + x) % 7 === 0) d(a, Math.min(15, top + 5), 42);
      }
      if (!sl && !n.u) { r(0, 0, 16, 1, 41); }
      if (sl) for (let a = 0; a < 16; a += 4) d(a, 15 - a, 11);
      break;
    }
    case 'galleryLedge': {
      // a gilded stucco cornice in the photograph: lit lip, egg-and-dart under it, a shadow
      r(0, 0, 16, 1, 11); r(0, 1, 16, 2, 10); r(0, 3, 16, 1, 31); r(0, 4, 16, 1, 30);
      for (let a = 1; a < 16; a += 4) { r(a, 5, 2, 2, 32); d(a + 1, 6, 30); }
      if (!n.l) r(0, 0, 1, 5, 33); if (!n.r) r(15, 0, 1, 5, 30);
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
