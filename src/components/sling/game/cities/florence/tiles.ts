// Florence's materials, painted in code at 16x16, light from the upper left: pietra forte (the warm
// sandstone of the palazzi, rusticated on the Signoria), pietra serena (Brunelleschi's grey) for cornices,
// the Ponte Vecchio's ochre shops and timber back-shops, terracotta coppi, the cathedral's white Carrara
// with green Prato and pink Maremma inlay, the dome's herringbone under coppi with white ribs, scaffold
// boards, and the hoists' pallets on their ropes. The Arno is green and takes the gold of the evening.
import type { Ctx, Neighbors } from '../../api';
import { R, P, hash, dither } from '../../pix';

export function paintTile(g: Ctx, name: string, x: number, y: number, t: number, n: Neighbors) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  const v = n.variant % 4;
  switch (name) {
    case 'pietra': case 'bridge': case 'corridor': {
      // long ashlar courses, one per tile, joints staggered by variant; the bridge older, the corridor sepia
      const br = name === 'bridge', co = name === 'corridor';
      const base = co ? 31 : br ? 31 : 32, lit = co ? 32 : br ? 32 : 33, sh = co ? 30 : br ? 30 : 31, dk = co ? 44 : 30;
      r(0, 0, 16, 16, base);
      const j = [3, 11, 7, 14][v];
      r(0, 15, 16, 1, sh); r(j, 0, 1, 15, sh); r(j + 1, 0, 1, 15, lit === 33 ? 32 : lit);
      if (v === 1 || v === 3) dither(g, x, y + 10, 16, 5, base, sh, 0.18);
      if (v === 2) { d(4, 6, sh); d(5, 6, sh); d(12, 9, sh); }
      if (!n.u) { r(0, 0, 16, 1, br ? 32 : 10); r(0, 1, 16, 2, lit); r(0, 3, 16, 1, sh); r(0, 4, 16, 1, dk); }
      if (!n.l) r(0, n.u ? 0 : 1, 1, 16, lit);
      if (!n.r) r(15, 0, 1, 16, dk);
      if (!n.d) r(0, 15, 16, 1, dk);
      if (br && n.u && v === 0) { r(2, 5, 12, 1, sh); r(3, 4, 10, 1, lit); }
      break;
    }
    case 'sand': {
      r(0, 0, 16, 16, 31); if (!n.u) { r(0, 0, 16, 3, 32); r(0, 0, 16, 1, 33); }
      for (let k = 0; k < 5; k++) { const a = Math.floor(hash(v * 7 + k, 11) * 15), b = 4 + Math.floor(hash(k, v * 5 + 2) * 11); d(a, b, k & 1 ? 30 : 43); }
      break;
    }
    case 'shop': {
      // the Ponte Vecchio's shops: ochre and amber plaster, dark shutters, a gold glint in a goldsmith's window
      const wall = [33, 32, 33, 9][v];
      r(0, 0, 16, 16, wall); r(0, 0, 1, 16, 10);
      if (!n.u) { r(0, 0, 16, 3, 30); r(0, 0, 16, 1, 31); for (let a = 1; a < 16; a += 3) d(a, 2, 24); r(0, 3, 16, 1, 31); }
      if (n.u && n.d) {
        if (v === 0 || v === 2) { r(4, 3, 8, 9, 30); r(5, 4, 6, 7, v === 0 ? 21 : 24); r(5, 4, 3, 7, v === 0 ? 22 : 25); r(8, 4, 1, 7, 30); r(4, 12, 8, 1, 31); }
        if (v === 1) { r(3, 4, 10, 8, 30); r(4, 5, 8, 6, 19); const gl = Math.floor(t * 2 + x * 0.1) % 5; if (gl === 0) { d(6, 8, 11); d(9, 7, 33); } else { d(6, 8, 33); } r(4, 10, 8, 1, 31); }
        if (v === 3) { r(2, 9, 12, 1, 31); r(3, 10, 10, 1, 30); }
      }
      if (!n.d) { r(0, 13, 16, 3, 30); r(0, 13, 16, 1, 31); }
      if (!n.r) r(15, 0, 1, 16, 30);
      break;
    }
    case 'backshop': {
      // a timber back-shop's floor: boards on a beam, brackets under it
      r(0, 0, 16, 5, 31); r(0, 0, 16, 1, 33); r(0, 1, 16, 1, 32); r(0, 4, 16, 1, 30);
      r(v * 4 % 16, 1, 1, 3, 30);
      r(0, 5, 16, 2, 30);
      if (!n.l || v === 1) { r(2, 7, 2, 6, 30); for (let k = 0; k < 5; k++) d(4 + k, 7 + k, 30); }
      if (!n.r) { r(12, 7, 2, 6, 30); for (let k = 0; k < 5; k++) d(11 - k, 7 + k, 30); }
      break;
    }
    case 'cornice': case 'corbel': {
      // pietra serena: a lit top, a torus, the dark undercut, dentils (the corridor's corbels sepia)
      const s = name === 'corbel';
      r(0, 0, 16, 1, s ? 33 : 41); r(0, 1, 16, 2, s ? 32 : 43); r(0, 3, 16, 1, s ? 31 : 42); r(0, 4, 16, 1, s ? 30 : 15); r(0, 5, 16, 1, s ? 44 : 14);
      for (let a = 1; a < 16; a += 4) { r(a, 5, 2, 2, s ? 31 : 42); d(a + 1, 6, s ? 30 : 15); }
      if (!n.l) { r(0, 0, 1, 6, s ? 31 : 42); }
      if (!n.r) { r(15, 0, 1, 6, s ? 30 : 14); }
      break;
    }
    case 'plank': {
      // scaffold boards lashed to a putlog
      r(0, 0, 16, 4, 32); r(0, 0, 16, 1, 33); r(0, 3, 16, 1, 30); r(v * 5 % 14 + 1, 1, 1, 2, 31);
      if (!n.l) { r(0, 0, 1, 4, 31); r(2, 4, 2, 4, 30); r(1, 4, 4, 1, 10); }
      if (!n.r) { r(15, 0, 1, 4, 30); r(12, 4, 2, 4, 30); r(11, 4, 4, 1, 10); }
      break;
    }
    case 'scaffold': {
      r(2, 0, 2, 16, 31); r(2, 0, 1, 16, 32); r(12, 0, 2, 16, 31); r(12, 0, 1, 16, 32);
      for (let b = 3; b < 16; b += 6) { r(3, b, 10, 2, 30); r(3, b, 10, 1, 32); }
      break;
    }
    case 'dome': {
      // the dome's coppi run down the shell in channels (each with a lit crest and a dark gutter), the
      // courses overlapping every five pixels; every sixth column of tiles a white marble rib
      const tx = Math.floor(x / 16) + 1000;
      for (let a = 0; a < 16; a++) { const c = a % 4; r(a, 0, 1, 16, c === 0 ? 28 : c === 1 ? 27 : c === 2 ? 26 : 25); }
      for (let b = (v & 1) * 2; b < 16; b += 5) { r(0, b, 16, 1, 26); for (let a = 0; a < 16; a += 4) d(a, b + 1, 9); }
      if (v === 2) { d(5, 7, 25); d(6, 7, 25); d(13, 12, 28); }
      if (!n.u) { r(0, 0, 16, 1, 9); r(0, 1, 16, 1, 28); }
      if (tx % 6 === 0 && n.u) { r(5, 0, 6, 16, 43); r(5, 0, 2, 16, 41); r(10, 0, 1, 16, 42); for (let b = 2; b < 16; b += 6) r(5, b, 6, 1, 42); }
      if (!n.l) { r(0, 0, 2, 16, 41); r(2, 0, 1, 16, 42); }
      break;
    }
    case 'roof': case 'roofR': case 'roofL': {
      // terracotta coppi in rows (rose in this light); the dome's tiles show white ribs in some columns
      const slopeR = name === 'roofR', slopeL = name === 'roofL', dome = false as boolean;
      const under = (a: number, b: number) => (slopeR ? b >= 16 - a : slopeL ? b >= a : true);
      for (let b = 0; b < 16; b++) for (let a = 0; a < 16; a++) {
        if (!under(a, b)) continue;
        const row = Math.floor((b + (slopeR ? a : slopeL ? 16 - a : 0)) / 4);
        const col = (a + (row & 1) * 2) % 4;
        let c = col === 0 ? 25 : col === 1 ? 27 : col === 2 ? 27 : 26;
        if ((b + (slopeR ? a : slopeL ? 16 - a : 0)) % 4 === 3) c = 25;
        if (col === 1 && (b % 4) === 0) c = 9;
        d(a, b, c);
      }
      if (slopeR) for (let a = 0; a < 16; a++) { d(a, 15 - a, 9); if (a < 15) d(a + 1, 15 - a, 28); }
      if (slopeL) for (let a = 0; a < 16; a++) { d(a, a, 9); if (a > 0) d(a - 1, a, 28); }
      if (!slopeR && !slopeL && !n.u) { r(0, 0, 16, 1, 9); r(0, 1, 16, 1, 28); r(0, 2, 16, 1, 27); }
      if (dome && (hash(Math.floor(x / 16), 0) * 7 | 0) === 0 && n.u) { r(6, 0, 4, 16, 43); r(6, 0, 1, 16, 41); r(9, 0, 1, 16, 42); }
      if (dome && !n.l && !slopeR) { r(0, 0, 2, 16, 41); r(2, 0, 1, 16, 42); }
      if (!slopeR && !slopeL && !n.r && !dome) r(15, 0, 1, 16, 25);
      break;
    }
    case 'marble': case 'marbleG': case 'marbleQ': {
      // the cathedral's skin, as on the Duomo and the Baptistery: white Carrara panels framed in green
      // Prato, a pink Maremma inset or a green lozenge in some; lit from the upper left
      const tone = name === 'marbleG' ? 21 : name === 'marbleQ' ? 8 : 41;
      r(0, 0, 16, 16, tone);
      if (tone === 41) {
        r(0, 0, 16, 2, 22); r(0, 0, 2, 16, 22); r(0, 0, 16, 1, 21); r(0, 0, 1, 16, 21);
        r(2, 2, 14, 1, 43); r(2, 2, 1, 14, 41); r(15, 2, 1, 14, 43); r(2, 15, 14, 1, 42);
        dither(g, x + 9, y + 10, 6, 5, 41, 43, 0.25);
        const hv = hash(Math.floor(x / 16) + 500, Math.floor(y / 16) + 500);
        if (v === 1 && hv < 0.4) { r(5, 5, 7, 7, 21); r(6, 6, 5, 5, 28); r(6, 6, 5, 1, 29); r(6, 6, 1, 5, 29); r(10, 7, 1, 4, 27); }
        if (v === 2 && hv < 0.3) { for (let k = 0; k < 4; k++) { r(8 - k, 5 + k, 1 + k * 2, 1, 22); r(8 - k, 12 - k, 1 + k * 2, 1, 21); } d(8, 8, 41); d(7, 8, 43); d(9, 8, 43); }
      }
      if (!n.u) { r(0, 0, 16, 2, 41); r(0, 0, 16, 1, 11); r(0, 2, 16, 1, 43); r(0, 3, 16, 2, 21); r(0, 3, 16, 1, 22); r(0, 5, 16, 1, 20); for (let a = 1; a < 16; a += 4) d(a, 6, 42); }
      if (!n.r) r(15, 0, 1, 16, 42);
      if (!n.l) r(0, 0, 1, 16, 18);
      break;
    }
    case 'rib': { r(0, 0, 16, 16, 41); r(0, 0, 2, 16, 18); r(14, 0, 2, 16, 42); break; }
    case 'pallet': case 'mover': {
      // a hoist pallet: two boards, iron straps, a rope to each end climbing out of the top of the screen
      r(0, 0, 16, 6, 31); r(0, 0, 16, 1, 33); r(0, 1, 16, 1, 32); r(0, 3, 16, 1, 30); r(0, 5, 16, 1, 30);
      r(0, 6, 16, 2, 30); r(3, 6, 2, 3, 44); r(11, 6, 2, 3, 44);
      if (!n.l) { const top = -y; r(1, top, 1, -top, 10); r(1, top, 1, -top, 31); for (let b = top + (Math.floor(t * 30) & 3); b < 0; b += 4) d(1, b, 10); r(0, 0, 3, 2, 44); }
      if (!n.r) { const top = -y; r(14, top, 1, -top, 31); for (let b = top + (Math.floor(t * 30) & 3); b < 0; b += 4) d(14, b, 10); r(13, 0, 3, 2, 44); }
      // a block of marble on board, the load being hauled
      if (n.l && n.r && v === 1) { r(2, -6, 12, 6, 42); r(2, -6, 12, 1, 41); r(2, -6, 1, 6, 41); r(13, -5, 1, 5, 15); }
      break;
    }
    case 'water_top': case 'water': {
      // the Arno: jade green, the evening's gold drifting across it
      const top = name === 'water_top';
      r(0, 0, 16, 16, top ? 22 : 21);
      for (let j = 0; j < 3; j++) { const a = (v * 5 + j * 7 + Math.floor(t * (1.5 + j * 0.4))) % 22 - 4; r(Math.max(0, a), 3 + j * 5, Math.max(0, Math.min(16, a + 4) - Math.max(0, a)), 1, j === 0 ? 33 : j === 1 ? 23 : 20); }
      if (top) { r(0, 0, 16, 1, 23); const g2 = (Math.floor(t * 3) + v) % 4; r(2 + g2 * 3, 1, 3, 1, 10); }
      break;
    }
    case 'fake': break;
  }
}

/** Florentine lamps, the hoists' pulleys, the goldsmiths' windows, David, the campanile, the lantern. */
export { paintDecor } from './decor';
