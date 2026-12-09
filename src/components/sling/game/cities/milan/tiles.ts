// Milan's materials at 16x16, light from the upper left: the piazza's grey granite setts and the
// Galleria's mosaic, the Duomo's Candoglia marble (cool white veined grey, here kept off the reserved
// pink), the roof terraces' stepped slabs, pinnacles with their niches, tracery galleries, flying
// buttresses as diagonal marble ribs, Sforza Castle's red brick and swallowtail merlons, the tram.
import type { Ctx, Neighbors } from '../../api';
import { R, P, hash } from '../../pix';

export function paintTile(g: Ctx, name: string, x: number, y: number, t: number, n: Neighbors) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  const v = n.variant % 4;
  switch (name) {
    case 'paving': {
      r(0, 0, 16, 16, 14);
      for (let b = 0; b < 16; b += 4) { r(0, b, 16, 1, 13); const o = ((b / 4) % 2) * 3 + v; for (let a = o; a < 16; a += 6) r(a, b, 1, 4, 13); }
      if (hash(x, y) < 0.3) { d(3 + v * 3, 6, 15); d(4 + v * 3, 6, 16); }
      if (!n.u) { r(0, 0, 16, 3, 16); r(0, 0, 16, 1, 2); r(0, 1, 16, 1, 18); r(0, 3, 16, 1, 13); if (v === 1) { d(5, 1, 42); d(11, 2, 43); } if (v === 3) { r(6, 1, 4, 1, 33); } }
      if (!n.l) r(0, 0, 1, 16, 15); if (!n.r) r(15, 0, 1, 16, 12);
      break;
    }
    case 'marble': case 'roof': {
      // Candoglia marble in big ashlar blocks with a grey vein; roof slabs stepped, with lead joints.
      // Every open face is outlined dark and the walkable top carries a warm lit lip, so the pale stone
      // reads against the sky; the right and bottom faces fall into shadow.
      r(0, 0, 16, 16, 43);
      const roof = name === 'roof';
      r(0, roof ? 7 : 8, 16, 1, 42); r(roof ? (v * 5) % 16 : 8 - v, 0, 1, roof ? 7 : 8, 42); r(roof ? ((v + 2) * 5) % 16 : 3 + v * 2, roof ? 8 : 9, 1, 7, 42);
      for (let a = 0; a < 5; a++) d((v * 4 + a * 3) % 16, 3 + ((a * 5 + v) % 4), a % 2 ? 42 : 18);
      if (!n.r) { r(13, 0, 2, 16, 42); r(15, 0, 1, 16, 2); }
      if (!n.d) { r(0, 13, 16, 2, 42); r(0, 15, 16, 1, 2); }
      if (!n.l) { r(0, 0, 1, 16, 2); r(1, 0, 1, 16, 41); }
      if (!n.u) {
        r(0, 0, 16, 1, 2); r(0, 1, 16, 2, 11); r(0, 3, 16, 1, 41); r(0, 4, 16, 1, 42);
        if (roof) for (let a = 2; a < 16; a += 5) d(a, 2, 10);
        if (!n.l) { d(0, 1, 2); d(0, 2, 2); } if (!n.r) { d(15, 1, 2); d(15, 2, 2); d(14, 2, 41); }
      }
      break;
    }
    case 'pinnacle': {
      // a slender guglia: a shaft with a niche and crockets; outlined, lit on its left, shadowed right
      r(2, 0, 12, 16, 43); r(2, 0, 1, 16, 41); r(12, 0, 2, 16, 42); r(0, 0, 2, 16, 15); r(14, 0, 2, 16, 15);
      if (!n.l && !n.r) { r(1, 0, 1, 16, 2); r(14, 0, 1, 16, 2); r(0, 0, 1, 16, 15); r(15, 0, 1, 16, 15); }
      if (n.l && !n.r) { r(12, 0, 3, 16, 42); r(15, 0, 1, 16, 2); }
      if (n.r && !n.l) { r(0, 0, 1, 16, 2); r(1, 0, 3, 16, 43); r(1, 0, 1, 16, 41); }
      if (n.u) { r(5, 3, 6, 10, 42); r(6, 2, 4, 1, 42); r(7, 1, 2, 1, 42); r(6, 4, 4, 8, 15); d(7, 6, 18); d(8, 6, 18); r(7, 7, 2, 4, 18); }
      else { r(1, 0, 14, 1, 2); r(1, 1, 14, 2, 11); r(1, 3, 14, 1, 42); for (let a = 2; a < 14; a += 3) d(a, 2, 41); }
      break;
    }
    case 'gallery': {
      // a tracery gallery: a pierced marble walkway, its lit top lip outlined, quatrefoils below its rail
      r(0, 0, 16, 1, 2); r(0, 1, 16, 2, 11); r(0, 3, 16, 2, 43); r(0, 5, 16, 1, 42); r(0, 6, 16, 1, 2);
      for (let a = 1; a < 16; a += 5) { r(a, 7, 3, 3, 43); d(a + 1, 8, 2); r(a + 1, 10, 1, 2, 42); r(a, 10, 3, 1, 2); r(a + 3, 7, 1, 3, 2); }
      if (!n.l) { r(0, 0, 1, 7, 2); d(1, 1, 41); } if (!n.r) { r(15, 0, 1, 7, 2); r(14, 3, 1, 3, 42); }
      break;
    }
    case 'buttR': case 'buttL': {
      // a flying buttress: the diagonal rib outlined dark, its lit edge, the arch beneath in shadow
      const R0 = name === 'buttR';
      for (let a = 0; a < 16; a++) {
        const top = R0 ? 15 - a : a;
        for (let b = top; b < 16; b++) { const k = b - top; d(a, b, k === 0 ? 2 : k < 3 ? 11 : k < 4 ? 41 : k < 6 ? 43 : (b > 11 ? 15 : 42)); }
      }
      for (let a = 2; a < 16; a += 5) { const top = R0 ? 15 - a : a; d(a, top + 2, 10); }
      break;
    }
    case 'fake': break;   // painted over him by fake.ts
    case 'roofOld': case 'pinnOld': {
      // the roof in the photograph: the same marble slabs in sepia, outlined, the lit lip on top
      const pin = name === 'pinnOld';
      r(0, 0, 16, 16, 32); r(0, 8, 16, 1, 31); r(pin ? 7 : 8 - v, 0, 1, 8, 31); r(pin ? 7 : 3 + v * 2, 9, 1, 7, 31);
      for (let a = 0; a < 4; a++) d((v * 4 + a * 3) % 16, 3 + ((a * 5 + v) % 4), 31);
      if (pin && n.u) { r(5, 3, 6, 9, 30); r(6, 2, 4, 1, 30); r(6, 4, 4, 7, 31); }
      if (!n.r) { r(13, 0, 2, 16, 31); r(15, 0, 1, 16, 1); }
      if (!n.d) { r(0, 13, 16, 2, 31); r(0, 15, 16, 1, 1); }
      if (!n.l) { r(0, 0, 1, 16, 1); r(1, 0, 1, 16, 33); }
      if (!n.u) { r(0, 0, 16, 1, 1); r(0, 1, 16, 2, 11); r(0, 3, 16, 1, 33); r(0, 4, 16, 1, 31); if (!n.l) { d(0, 1, 1); d(0, 2, 1); } if (!n.r) { d(15, 1, 1); d(15, 2, 1); } }
      break;
    }
    case 'buttROld': {
      for (let a = 0; a < 16; a++) { const top = 15 - a; for (let b = top; b < 16; b++) { const k = b - top; d(a, b, k === 0 ? 1 : k < 3 ? 11 : k < 4 ? 33 : k < 6 ? 32 : 31); } }
      break;
    }
    case 'plank': {
      // a scaffold plank, lashed with rope; it gives way a moment after you land
      r(0, 0, 16, 1, 1); r(0, 1, 16, 2, 10); r(0, 3, 16, 3, 31); r(0, 6, 16, 1, 1);
      r(v * 3 + 1, 3, 4, 1, 30); if (!n.l) { r(0, 0, 1, 7, 1); r(2, 0, 2, 7, 30); } if (!n.r) { r(15, 0, 1, 7, 1); r(12, 0, 2, 7, 30); }
      break;
    }
    case 'ironSpikes': {
      // the masons' iron spikes (stakes for the next course), sharp in their lower part
      for (let a = 1; a < 16; a += 3) { r(a, 8, 1, 8, 1); r(a + 1, 10, 1, 6, 30); d(a, 7, 31); }
      r(0, 14, 16, 2, 30);
      break;
    }
    case 'brick': {
      r(0, 0, 16, 16, 26);
      for (let b = 0; b < 16; b += 4) { r(0, b + 3, 16, 1, 25); const o = ((b / 4) % 2) * 4; for (let a = o; a < 16; a += 8) r(a, b, 1, 3, 25); }
      for (let k = 0; k < 3; k++) d((v * 5 + k * 7) % 16, (v * 3 + k * 5) % 16, 27);
      if (!n.u) { r(0, 0, 16, 1, 1); r(0, 1, 16, 2, 33); r(0, 3, 16, 1, 25); }
      if (!n.l) r(0, 0, 1, 16, 27); if (!n.r) r(15, 0, 1, 16, 24);
      if (n.u && n.d && v === 2) { r(6, 4, 4, 7, 1); r(7, 3, 2, 1, 1); }
      break;
    }
    case 'crenel': {
      // swallowtail (Ghibelline) merlons, the castle's signature
      r(0, 6, 16, 10, 26); r(0, 6, 16, 1, 9); r(0, 15, 16, 1, 25);
      r(2, 0, 5, 6, 26); r(9, 0, 5, 6, 26); r(2, 0, 2, 2, 0); r(4, 0, 1, 0, 0);
      r(4, 0, 1, 2, 0); r(11, 0, 1, 2, 0); r(2, 0, 1, 6, 27); r(9, 0, 1, 6, 27);
      R(g, x + 4, y, 1, 2, 3); R(g, x + 11, y, 1, 2, 3);
      r(2, 0, 1, 1, 9); r(6, 0, 1, 1, 9); r(9, 0, 1, 1, 9); r(13, 0, 1, 1, 9);
      break;
    }
    case 'tram': {
      // the Ventotto (1928): you ride its roof. Orange body, cream band, windows; wheels under the ends
      r(0, 0, 16, 2, 30); r(0, 0, 16, 1, 42); r(0, 2, 16, 8, 32); r(0, 2, 16, 1, 33); r(0, 10, 16, 2, 10); r(0, 12, 16, 1, 31);
      for (let a = 2; a < 16; a += 6) { r(a, 4, 4, 4, 13); d(a, 4, 16); d(a + 1, 4, 15); }
      if (!n.l) { r(0, 0, 1, 13, 31); E2(g, x + 4, y + 14); }
      if (!n.r) { r(15, 0, 1, 13, 31); E2(g, x + 11, y + 14); }
      if (!n.l && Math.floor(t * 2) % 2) d(1, 8, 11);
      break;
    }
    case 'water_top': {
      // a Naviglio, green and still
      r(0, 0, 16, 16, 20); r(0, 0, 16, 2, 22);
      const s = Math.floor(t * 3 + x / 16) % 4; r(s * 4, 0, 3, 1, 23); r((s * 4 + 9) % 16, 1, 2, 1, 21);
      break;
    }
    case 'water': {
      r(0, 0, 16, 16, 19); if (Math.floor(t * 2 + x / 32 + y / 16) % 3 === 0) d(4 + v * 2, 6, 20);
      break;
    }
  }
}
function E2(g: Ctx, x: number, y: number) { R(g, x - 2, y - 1, 4, 3, 1); R(g, x - 1, y - 2, 2, 1, 1); P(g, x - 1, y - 1, 42); }
