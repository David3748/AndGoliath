// Orvieto's materials at 16x16, light from the upper left: golden tufa (porous, cut into blocks in town),
// the raw cliff with its Etruscan niches, vineyard terraces, basalt sampietrini, the Duomo's basalt and
// travertine stripes, coppi, the well's brick ramps and landings, iron balconies with geraniums, and the
// funicular's car. Water is the well's cold green, lit from above.
import type { Ctx, Neighbors } from '../../api';
import { R, P, hash, dither } from '../../pix';

export function paintTile(g: Ctx, name: string, x: number, y: number, t: number, n: Neighbors) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  const v = n.variant % 4;
  const pores = (k: number, c: number) => { for (let i = 0; i < k; i++) d(1 + Math.floor(hash(v * 13 + i, x * 0.01 + i) * 14), 2 + Math.floor(hash(i * 7, v + 3) * 13), c); };
  switch (name) {
    case 'tufa': case 'paving': {
      // cut tufa ashlar in two courses, joints staggered, pores and a lime bloom; basalt cobbles on streets
      r(0, 0, 16, 16, 32); dither(g, x, y + 10, 16, 6, 32, 31, 0.18);
      const j1 = [4, 11, 7, 1][v], j2 = (j1 + 8) % 16;
      r(0, 7, 16, 1, 31); r(0, 15, 16, 1, 31); r(0, 8, 16, 1, 33);
      r(j1, 0, 1, 7, 31); r(j1 + 1, 0, 1, 7, 33); r(j2, 8, 1, 7, 31); r(j2 + 1, 8, 1, 7, 33);
      pores(5, 31); if (v === 2) { d(9, 11, 30); d(10, 11, 30); d(9, 12, 31); } if (v === 1) { d(3, 3, 33); d(4, 4, 10); }
      if (!n.u) {
        if (name === 'paving') {
          r(0, 0, 16, 5, 13);
          for (let a = 0; a < 16; a += 4) { const o = (v & 1) * 2; r(a + o, 0, 3, 2, 15); r(a + o, 2, 3, 2, 14); d(a + o, 0, 16); r((a + o + 2) % 16, 3, 2, 1, 14); }
          r(0, 0, 16, 1, 16); r(0, 5, 16, 1, 12); r(0, 6, 16, 1, 31);
        } else { r(0, 0, 16, 1, 10); r(0, 1, 16, 2, 33); r(0, 3, 16, 1, 31); for (let a = (v * 5) % 7; a < 16; a += 7) { d(a, 0, 21); d(a + 1, 0, 22); } }
      }
      if (!n.l) { r(0, n.u ? 0 : 1, 1, 16, 33); r(1, n.u ? 0 : 4, 1, 12, 10); }
      if (!n.r) { r(15, 0, 1, 16, 30); r(14, n.u ? 0 : 5, 1, 11, 31); }
      if (!n.d) { r(0, 15, 16, 1, 30); }
      break;
    }
    case 'cliff': {
      r(0, 0, 16, 16, 31); dither(g, x, y, 16, 16, 31, 32, 0.35);
      const fx = [3, 9, 6, 12][v]; r(fx, 0, 1, 16, 30);
      if (v === 1) { r(5, 5, 5, 6, 30); r(6, 4, 3, 1, 30); r(6, 6, 3, 5, 1); r(5, 11, 5, 1, 33); }
      if (v === 2) { r(10, 10, 3, 3, 30); d(11, 11, 1); }
      pores(3, 30);
      if (!n.u) { r(0, 0, 16, 2, 33); r(0, 2, 16, 1, 32); for (let a = 1; a < 16; a += 5) { d(a, 0, 22); d(a + 1, 0, 21); } }
      if (!n.l) r(0, 0, 1, 16, 32);
      break;
    }
    case 'vineyard': {
      // the terraces' dry-stone walls (tufa rubble, no mortar), grass along the lip, vines on their stakes
      r(0, 0, 16, 16, 30);
      for (let row = 0; row < 4; row++) {
        let a = -((v * 3 + row * 5) % 7);
        while (a < 16) { const w = 4 + Math.floor(hash(x + a * 3, y + row * 7) * 5); const by = row * 4;
          r(a + 1, by + 1, w - 1, 3, (hash(a, row + y) < 0.25) ? 32 : 31); r(a + 1, by + 1, w - 1, 1, 32); d(a + 1, by + 1, 33); r(a + 1, by + 3, w - 1, 1, (row & 1) ? 30 : 31);
          a += w; }
      }
      if (!n.u) {
        r(0, 0, 16, 3, 21); r(0, 0, 16, 1, 22); for (let a = (v * 3) % 4; a < 16; a += 4) { d(a, -1, 22); d(a + 1, -2, 23); } dither(g, x, y + 3, 16, 2, 21, 30, 0.5);
        // a row of vines on their stakes, leaves and dark grapes, a leaf that stirs
        r(7, -10, 1, 10, 30); r(2, -8, 12, 1, 31);
        for (let a = 0; a < 16; a += 3) { r(a, -9 + (a % 2), 3, 3, 21); d(a + 1, -9 + (a % 2), 22); d(a, -9 + (a % 2), 23); }
        if (v & 1) { d(4, -6, 25); d(5, -6, 24); d(4, -5, 25); } else { d(11, -6, 25); d(12, -5, 24); }
        if (Math.floor(t * 1.3 + v) % 4 === 0) d(13, -10, 23);
      }
      if (!n.l) r(0, 0, 1, 16, 31);
      break;
    }
    case 'basalt': case 'trav': {
      // the Duomo's courses: dark basalt and pale travertine ashlar, two blocks to a course, the travertine
      // pitted, the basalt flecked; the late sun warms the upper-left edges
      const bs = name === 'basalt';
      const base = bs ? 13 : 43, lit = bs ? 14 : 41, sh = bs ? 12 : 42;
      r(0, 0, 16, 16, base); if (bs) dither(g, x, y + 8, 16, 8, 13, 12, 0.2); else dither(g, x, y + 9, 16, 7, 43, 42, 0.12);
      const jx = [5, 11, 2, 8][v];
      r(0, 7, 16, 1, sh); r(0, 15, 16, 1, sh); r(0, 8, 16, 1, lit); r(jx, 0, 1, 7, sh); r((jx + 8) % 16, 8, 1, 7, sh); r(jx + 1, 0, 1, 7, lit);
      if (!bs) { for (let i = 0; i < 5; i++) d(1 + Math.floor(hash(v * 7 + i, x) * 14), 1 + Math.floor(hash(i, y + v) * 14), 42); d(3, 3, 11); }
      else { for (let i = 0; i < 4; i++) d(1 + Math.floor(hash(v * 5 + i, y) * 14), 1 + Math.floor(hash(i + 3, x) * 14), 15); }
      if (!n.u) { r(0, 0, 16, 1, bs ? 16 : 11); r(0, 1, 16, 1, lit); r(0, 2, 16, 1, base); r(0, 3, 16, 1, sh); }
      if (!n.l) { r(0, 0, 1, 16, lit); }
      if (!n.r) { r(15, 0, 1, 16, bs ? 45 : 42); }
      break;
    }
    case 'roof': {
      for (let b = 0; b < 16; b++) for (let a = 0; a < 16; a++) { const row = b >> 2, col = (a + (row & 1) * 2) % 4; d(a, b, b % 4 === 3 ? 25 : col === 0 ? 25 : col === 3 ? 26 : 27); }
      if (!n.u) { r(0, 0, 16, 1, 9); r(0, 1, 16, 1, 28); }
      break;
    }
    case 'rampR': case 'rampL': {
      // the well's brick stair: shallow steps you can drive a mule down, a dark edge where it overhangs
      const R2 = name === 'rampR';
      for (let a = 0; a < 16; a++) {
        const top = R2 ? 15 - a : a;
        for (let b = top; b < Math.min(16, top + 6); b++) d(a, b, b === top ? 10 : b - top < 2 ? 33 : b - top < 4 ? 32 : b - top < 5 ? 31 : 1);
        if (a % 4 === 0) { d(a, top, 11); d(a, top + 1, 31); }
      }
      break;
    }
    case 'landing': {
      r(0, 0, 16, 5, 32); r(0, 0, 16, 1, 10); r(0, 1, 16, 1, 33); r(0, 4, 16, 1, 1);
      for (let a = (v & 1) * 4; a < 16; a += 8) r(a, 1, 1, 3, 30);
      r(0, 5, 16, 2, 30); if (!n.l) r(0, 5, 3, 6, 30); if (!n.r) r(13, 5, 3, 6, 30);
      break;
    }
    case 'ledge': {
      r(0, 0, 16, 1, 41); r(0, 1, 16, 2, 43); r(0, 3, 16, 1, 42); r(0, 4, 16, 1, 15);
      for (let a = 1; a < 16; a += 4) { r(a, 5, 2, 2, 42); d(a + 1, 6, 15); }
      if (!n.l) r(0, 0, 1, 5, 42); if (!n.r) r(15, 0, 1, 5, 15);
      break;
    }
    case 'balcony': {
      // an iron balcony on two brackets, pots of red geraniums along its rail
      r(0, 0, 16, 2, 2); r(0, 0, 16, 1, 3); r(0, 2, 16, 1, 1);
      if (!n.l) { r(1, 3, 2, 5, 1); } if (!n.r) { r(13, 3, 2, 5, 1); }
      const px = [2, 9, 5, 11][v]; r(px, -4, 4, 4, 30); r(px, -4, 4, 1, 31); r(px - 1, -8, 6, 4, 21); d(px, -8, 22); d(px + 1, -9, 26); d(px + 3, -9, 27); d(px + 2, -8, 26);
      break;
    }
    case 'car': case 'mover': {
      // the funicular: an open car with a red rail; the cable runs off behind it
      r(0, 0, 16, 3, 15); r(0, 0, 16, 1, 18); r(0, 3, 16, 5, 26); r(0, 3, 16, 1, 27); r(0, 7, 16, 1, 25);
      r(2, 4, 4, 3, 41); r(9, 4, 4, 3, 41); r(3, 4, 2, 1, 10);
      if (!n.l) { r(0, -8, 1, 8, 25); r(0, -8, 4, 1, 25); r(2, 8, 4, 3, 1); }
      if (!n.r) { r(15, -8, 1, 8, 25); r(12, -8, 4, 1, 25); r(10, 8, 4, 3, 1); }
      break;
    }
    case 'water_top': case 'water': {
      const top = name === 'water_top';
      r(0, 0, 16, 16, top ? 20 : 19);
      for (let j = 0; j < 3; j++) { const a = (v * 5 + j * 7 + Math.floor(t * (1.2 + j * 0.3))) % 22 - 4; r(Math.max(0, a), 3 + j * 5, Math.max(0, Math.min(16, a + 4) - Math.max(0, a)), 1, j === 0 ? 23 : 21); }
      if (top) { r(0, 0, 16, 1, 23); r((Math.floor(t * 2) + v * 4) % 14, 1, 2, 1, 41); }
      break;
    }
    case 'fake': break;
    case 'rotten': {
      // the loggia's floor: old chestnut boards gone grey and soft, a dark split where it has given way
      r(0, 0, 16, 5, 30); r(0, 0, 16, 1, 31); r(0, 5, 16, 1, 1);
      for (let a = 0; a < 16; a += 5) { r(a, 1, 1, 4, 2); d(a + 2, 2, 31); }
      r(5 + v, 1, 1, 3, 1); d(6 + v, 3, 1); d(4 + v, 2, 1); d(9, 4, 44);
      r(2, 6, 2, 4, 30); r(12, 6, 2, 4, 30); r(2, 10, 12, 1, 30);
      if (Math.floor(t * 2 + v) % 6 === 0) d(7 + v, 6, 31);
      break;
    }
    case 'sepTufa': {
      // the cistern's tufa in the photograph: two browns, chisel courses, a pale lit lip
      r(0, 0, 16, 16, 31); dither(g, x, y, 16, 16, 31, 30, 0.2);
      for (let b = 3; b < 16; b += 5) r(((v + b) * 3) % 10, b, 6, 1, 30);
      if (!n.u) { r(0, 0, 16, 1, 43); r(0, 1, 16, 2, 32); r(0, 3, 16, 1, 30); }
      if (!n.d) { r(0, 15, 16, 1, 2); r(4 + v * 2, 15, 2, 2, 30); }
      if (!n.l) r(0, 0, 1, 16, 32); if (!n.r) r(15, 0, 1, 16, 2);
      break;
    }
    case 'sepLanding': { r(0, 0, 16, 5, 31); r(0, 0, 16, 1, 43); r(0, 1, 16, 1, 32); r(0, 4, 16, 1, 2); for (let a = (v & 1) * 4; a < 16; a += 8) r(a, 1, 1, 3, 30); r(0, 5, 16, 2, 30); break; }
    case 'sepRampR': case 'sepRampL': {
      const R2 = name === 'sepRampR';
      for (let a = 0; a < 16; a++) { const top = R2 ? 15 - a : a; for (let b = top; b < Math.min(16, top + 6); b++) d(a, b, b === top ? 43 : b - top < 3 ? 32 : b - top < 5 ? 31 : 2); }
      break;
    }
    case 'sepWater_top': case 'sepWater': {
      const top = name === 'sepWater_top';
      r(0, 0, 16, 16, top ? 30 : 2); if (!top) dither(g, x, y, 16, 16, 2, 30, 0.15);
      if (top) { r(0, 0, 16, 1, 43); const a = (Math.floor(t * 3) + v * 5) % 16; r(a, 2, 4, 1, 32); r((a + 8) % 16, 5, 3, 1, 31); }
      break;
    }
  }
}
