// Bergen's materials at 16x16, light from the upper left, everything a little wet: Bryggen's tarred
// timber wharf, grey granite setts (Torget, the old streets) with puddles, Fløyen's gneiss under moss,
// the funicular stations' concrete, the wharf houses' gable eaves, timber jetties, the fish market's
// striped awnings, the blue Fløibanen car, and the rain-slick slabs that run with water (conveyors).
import type { Ctx, Neighbors } from '../../api';
import { R, P, hash, dither } from '../../pix';

export function paintTile(g: Ctx, name: string, x: number, y: number, t: number, n: Neighbors) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  const v = n.variant % 4;
  const drip = (k: number) => { for (let i = 0; i < k; i++) { const a = Math.floor(hash(x + i * 7, y + v) * 15); const ph = (t * 1.6 + hash(i, x) * 3) % 3; if (ph < 1) d(a, Math.floor(ph * 14) + 1, 17); } };
  switch (name) {
    case 'wharf': {
      // tarred planks, end grain at the edges, iron spikes; the top is the deck
      r(0, 0, 16, 16, 30);
      for (let b = 0; b < 16; b += 4) { r(0, b + 3, 16, 1, 24); r(0, b, 16, 1, 31); }
      const j = [3, 11, 7, 13][v]; r(j, 0, 1, 16, 24);
      if (v === 2) { d(5, 6, 1); d(12, 10, 1); }
      if (!n.u) { r(0, 0, 16, 3, 31); r(0, 0, 16, 1, 32); r(0, 3, 16, 1, 24); for (let a = 2; a < 16; a += 5) d(a + (v & 1), 1, 44); if (v === 1) { r(6, 0, 5, 1, 16); d(7, 1, 17); } }
      if (!n.l) r(0, 0, 1, 16, 31);
      if (!n.r) r(15, 0, 1, 16, 24);
      break;
    }
    case 'cobble': {
      r(0, 0, 16, 16, 15);
      for (let row = 0; row < 4; row++) for (let k = 0; k < 4; k++) { const a = k * 4 + (row & 1) * 2 - 1, b = row * 4; r(a + 1, b + 1, 3, 3, (hash(x + k, y + row) < 0.3) ? 16 : 42); d(a + 1, b + 1, 43); r(a + 1, b + 3, 3, 1, 14); }
      if (!n.u) {
        r(0, 0, 16, 3, 42); r(0, 0, 16, 1, 43); r(0, 3, 16, 1, 13);
        if (v === 0 || v === 3) { r(3 + v, 1, 6, 1, 17); r(4 + v, 2, 4, 1, 16); const s = Math.floor(t * 2 + x) % 6; if (s === 0) d(5 + v, 1, 41); }
      }
      if (!n.l) r(0, 0, 1, 16, 43);
      if (!n.r) r(15, 0, 1, 16, 13);
      break;
    }
    case 'rock': {
      r(0, 0, 16, 16, 13); dither(g, x, y, 16, 16, 13, 14, 0.25);
      const fx = [4, 10, 7, 12][v]; r(fx, 0, 1, 16, 12); r(fx + 1, 2, 1, 8, 15);
      if (v === 1) { r(2, 9, 5, 1, 15); r(3, 10, 4, 1, 12); }
      if (!n.u) { r(0, 0, 16, 3, 20); r(0, 0, 16, 1, 22); r(0, 3, 16, 1, 19); for (let a = 0; a < 16; a += 3) d(a + (v & 1), 1, 21); d(2 + v * 3, -1, 21); d(3 + v * 3, -2, 22); d(9 + v, -1, 21); }
      if (!n.l) { r(0, n.u ? 0 : 3, 1, 13, 15); if (!n.u) d(0, 1, 22); }
      if (!n.r) r(15, 0, 1, 16, 12);
      if (!n.u && n.r === false && n.l === false) d(7, 2, 16);
      break;
    }
    case 'station': {
      r(0, 0, 16, 16, 42); r(0, 15, 16, 1, 15); r([2, 9, 13, 5][v], 0, 1, 15, 16);
      if (!n.u) { r(0, 0, 16, 2, 26); r(0, 0, 16, 1, 27); r(0, 2, 16, 1, 24); for (let a = 1; a < 16; a += 4) r(a, 0, 2, 1, 33); }
      if (!n.l) r(0, 0, 1, 16, 43);
      if (!n.r) r(15, 0, 1, 16, 14);
      break;
    }
    case 'gable': {
      // a wharf house's eave: a timber beam with a hoist hook, the roof's slate above it
      r(0, 0, 16, 4, 31); r(0, 0, 16, 1, 32); r(0, 3, 16, 1, 24); r(0, 4, 16, 1, 1);
      for (let a = 1; a < 16; a += 5) d(a, 1, 30);
      if (!n.l) { r(0, 4, 2, 5, 24); d(0, 4, 31); }
      if (!n.r) { r(14, 4, 2, 5, 24); r(13, 9, 3, 1, 44); d(14, 10, 44); }
      break;
    }
    case 'pier': {
      r(0, 0, 16, 3, 31); r(0, 0, 16, 1, 32); r(0, 3, 16, 1, 24);
      for (const a of [3, 12]) { r(a, 4, 2, 12, 24); d(a, 4, 30); }
      break;
    }
    case 'awning': {
      // red and white stripes, scalloped hem, damp
      for (let a = 0; a < 16; a += 4) { r(a, 0, 2, 5, 26); r(a + 2, 0, 2, 5, 41); }
      r(0, 0, 16, 1, 27); for (let a = 0; a < 16; a += 4) { r(a, 5, 3, 1, 26); r(a + 2, 5, 2, 1, 43); }
      r(0, 6, 16, 1, 1);
      if (!n.l) r(0, 0, 1, 9, 30);
      if (!n.r) r(15, 0, 1, 9, 30);
      break;
    }
    case 'car': case 'mover': {
      // the Fløibanen car: a sky-blue stepped coach with big windows, its roof catching the rain
      r(0, 0, 16, 2, 15); r(0, 0, 16, 1, 17); r(0, 2, 16, 7, 14); r(0, 2, 16, 1, 16);
      r(2, 3, 5, 4, 18); r(9, 3, 5, 4, 18); d(2, 3, 41); d(9, 3, 41); r(0, 8, 16, 1, 12);
      if (!n.l) { r(0, -9, 1, 9, 12); r(0, -9, 16, 1, 15); r(2, -7, 5, 5, 17); r(2, 9, 4, 2, 1); }
      if (!n.r) { r(15, -9, 1, 9, 12); r(0, -9, 16, 1, 15); r(9, -7, 5, 5, 17); r(10, 9, 4, 2, 1); }
      if (n.l && n.r) { r(0, -9, 16, 1, 15); r(4, -7, 8, 5, 17); r(5, -7, 3, 1, 41); }
      break;
    }
    case 'wetL': case 'wetR': {
      // a rain-slick granite slab: dressed grey granite with a dark wet face, a sheet of water on top that
      // shines with the sky and runs one way (bright chevrons sliding downstream, the sheen brightest at
      // the downhill lip), rain splashing in the film, runoff streaks down the face, and water pouring
      // off the downhill end in drips; the uphill end stays a dry lip. Corbels under the ends.
      const dir = name === 'wetR' ? 1 : -1, lo = dir > 0 ? !n.r : !n.l, hi = dir > 0 ? !n.l : !n.r;
      r(0, 0, 16, 11, 16); r(0, 3, 16, 8, 15); r(0, 8, 16, 3, 14);  // grey granite, darker where the face is wet
      r([5, 11, 3, 9][v], 4, 1, 7, 13); d([5, 11, 3, 9][v] + 1, 4, 16);  // a joint
      for (let k = 0; k < 4; k++) d((k * 5 + v * 3) % 16, 5 + (k * 2) % 5, k % 2 ? 42 : 16);   // feldspar flecks
      r(0, 10, 16, 1, 13); r(0, 11, 16, 1, 1);
      r(0, 0, 16, 3, 16); r(0, 0, 16, 1, 18);                       // the water film on top
      r(0, 1, 16, 1, 17); if (v === 2) r(3, 1, 6, 1, 18);             // the sky's sheen in the film
      {                                                              // a chevron of light running downstream, its wake behind
        const p = (((Math.floor(t * 18) * dir + x) % 16) + 16) % 16, q = (p + 16 - dir) % 16, q2 = (p + 16 - 2 * dir) % 16;
        d(q, 0, 41); d(q, 2, 41); d(p, 1, 41); d(q2, 0, 18); d(q2, 2, 18); d(q, 1, 18); d((q2 + 16 - dir) % 16, 1, 17);
      }
      // rain landing in the film: a ring of splash, a crown thrown up
      const sp = (t * 1.7 + hash(x, y) * 7) % 2.2; if (sp < 0.25) { const a = 2 + Math.floor(hash(x + 1, Math.floor(t * 1.7)) * 12); d(a, -1, 41); d(a - 1, -2, 18); d(a + 1, -2, 18); r(a - 1, 1, 3, 1, 18); }
      // runoff down the face
      for (const a of [2 + v, 9 + (v & 1) * 3]) { r(a, 3, 1, 7, 16); const k = Math.floor((t * 9 + a + x) % 10); if (k < 7) d(a, 3 + k, 18); }
      if (lo) {
        // the downhill lip: the sheet bulges and pours off in drips
        const e = dir > 0 ? 15 : 0; r(dir > 0 ? 13 : 0, 0, 3, 1, 41); r(e, 0, 1, 11, 17);
        for (let k = 0; k < 3; k++) { const ph = (t * 1.9 + k / 3) % 1; d(e, 11 + Math.floor(ph * 16), ph < 0.8 ? 17 : 41); }
        if (Math.floor(t * 3) % 2) d(e - dir, 12, 18);
      }
      if (hi) { const e = dir > 0 ? 0 : 15; r(e, 0, 1, 11, 42); d(e, 0, 43); }
      if (!n.l) { r(1, 12, 4, 3, 15); r(1, 12, 4, 1, 16); r(2, 15, 2, 1, 13); }
      if (!n.r) { r(11, 12, 4, 3, 15); r(11, 12, 4, 1, 16); r(12, 15, 2, 1, 13); }
      break;
    }
    case 'rockFake': {
      // mossy gneiss that isn't solid: a hairline crack round a slab, a little grit at its foot
      r(0, 0, 16, 16, 13); dither(g, x, y, 16, 16, 13, 14, 0.25);
      for (const [a, b] of [[8, 0], [8, 1], [9, 2], [9, 3], [8, 4], [8, 5], [7, 6], [7, 7], [8, 8], [8, 9], [9, 10], [9, 11], [8, 12], [8, 13], [7, 14], [8, 15]]) d(a, b, 1);
      if (!n.u) { r(0, 0, 16, 3, 20); r(0, 0, 16, 1, 22); r(0, 3, 16, 1, 19); }
      if (!n.d) { d(4, 15, 15); d(11, 15, 15); }
      if (Math.floor(t * 1.3) % 5 === 0) d(9, 6, 17);
      break;
    }
    case 'loft': case 'loftCrack': {
      // a wharf house's loft hatch: white-painted boards round a dark hatch, the hoist beam on top
      r(0, 0, 16, 16, 43); r(0, 0, 1, 16, 41); r(15, 0, 1, 16, 42); for (let a = 3; a < 16; a += 4) r(a, 0, 1, 16, 42);
      if (!n.u) { r(0, 0, 16, 4, 31); r(0, 0, 16, 1, 32); r(0, 3, 16, 1, 24); r(0, 4, 16, 1, 1); if (v & 1) { r(7, 5, 1, 4, 1); d(6, 9, 44); d(8, 9, 44); } }
      if (!n.d) { r(0, 12, 16, 4, 42); r(0, 15, 16, 1, 1); }
      if (name === 'loftCrack') {
        r(0, 12, 16, 4, 30); r(0, 12, 16, 1, 31);
        for (const [a, b] of [[2, 12], [3, 13], [4, 13], [5, 14], [7, 13], [8, 14], [9, 14], [10, 13], [12, 14], [13, 15]]) d(a, b, 1);
        if (Math.floor(t * 0.8) % 4 === 0) d(9, 16 + Math.floor((t * 8) % 4), 17);
      }
      drip(1);
      break;
    }
    // ── the B-side, Bryggen's passages in the 1890s: an old photograph's browns
    case 'oldWharf': {
      r(0, 0, 16, 16, 30); for (let b = 0; b < 16; b += 4) { r(0, b + 3, 16, 1, 24); r(0, b, 16, 1, 31); }
      r([3, 11, 7, 13][v], 0, 1, 16, 24);
      if (!n.u) { r(0, 0, 16, 3, 32); r(0, 0, 16, 1, 33); r(0, 3, 16, 1, 24); }
      if (!n.l) r(0, 0, 1, 16, 32); if (!n.r) r(15, 0, 1, 16, 24);
      break;
    }
    case 'oldGable': { r(0, 0, 16, 4, 31); r(0, 0, 16, 1, 33); r(0, 3, 16, 1, 24); r(0, 4, 16, 1, 1); if (!n.l) r(0, 4, 2, 5, 24); if (!n.r) r(14, 4, 2, 5, 24); break; }
    case 'oldWetL': case 'oldWetR': {
      const dir = name === 'oldWetR' ? 1 : -1, lo = dir > 0 ? !n.r : !n.l;
      r(0, 0, 16, 10, 31); r(0, 3, 16, 7, 30); for (let b = 4; b < 10; b += 3) r(0, b, 16, 1, 24); r(0, 10, 16, 1, 1);
      r(0, 0, 16, 2, 32); r(0, 0, 16, 1, 33);
      for (let k = 0; k < 2; k++) { const p = (((Math.floor(t * 20) * dir + k * 8 + x) % 16) + 16) % 16; d(p, 0, 11); d(p, 2, 11); d((p + 16 + dir) % 16, 1, 11); }
      if (lo) { const e = dir > 0 ? 15 : 0; r(e, 0, 1, 10, 33); for (let k = 0; k < 3; k++) { const ph = (t * 1.9 + k / 3) % 1; d(e, 11 + Math.floor(ph * 14), 33); } }
      if (!n.l) r(1, 11, 3, 4, 30); if (!n.r) r(12, 11, 3, 4, 30);
      break;
    }
    case 'oldBoat': {
      // a færing, the clinker-built rowing boat, in the photograph's browns
      const first = !n.l, last = !n.r;
      r(0, 0, 16, 2, 32); r(0, 0, 16, 1, 33); r(0, 2, 16, 3, 30); r(0, 5, 16, 2, 24); r(0, 4, 16, 1, 31);
      if (first) { r(0, 0, 3, 7, 0); r(1, 0, 2, 5, 30); d(0, -2, 30); d(1, -1, 30); }
      if (last) { r(13, 0, 3, 7, 0); r(13, 0, 2, 5, 30); d(15, -2, 30); d(14, -1, 30); }
      if (!first && !last) { r(7, -3, 2, 3, 24); }
      break;
    }
    case 'oldWaterTop': case 'oldWater': {
      const top = name === 'oldWaterTop';
      r(0, 0, 16, 16, top ? 30 : 24);
      if (top) for (let a = 0; a < 16; a++) { const w = Math.round(Math.sin((x + a) * 0.35 + t * 2.6)); d(a, 1 + w, 32); }
      if (Math.floor(t * 2 + x / 16) % 3 === 0) r(3 + v * 2, top ? 8 : 6, 4, 1, 31);
      break;
    }
    case 'water_top': case 'water': {
      const top = name === 'water_top';
      r(0, 0, 16, 16, top ? 20 : 19);
      for (let j = 0; j < 3; j++) { const a = (v * 5 + j * 7 + Math.floor(t * (1.2 + j * 0.3))) % 22 - 4; r(Math.max(0, a), 3 + j * 5, Math.max(0, Math.min(16, a + 4) - Math.max(0, a)), 1, j === 0 ? 22 : 21); }
      if (top) { r(0, 0, 16, 1, 22); const rx = (Math.floor(t * 3) * 5 + v * 7) % 14; d(rx, 1, 17); d(rx + 1, 0, 17); }
      drip(top ? 2 : 0);
      break;
    }
  }
}
