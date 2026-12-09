// Budapest's materials at 16x16, light from the upper left: the Pest embankment's grey granite, the
// baths' Zsolnay-yellow stone and turquoise tiled pool edges, bronze vent grates breathing steam, the
// Chain Bridge's iron-railed deck, Castle Hill's honey limestone, and Fisherman's Bastion's white stone.
import type { Ctx, Neighbors } from '../../api';
import { R, P, dither } from '../../pix';

export function paintTile(g: Ctx, name: string, x: number, y: number, t: number, n: Neighbors) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  const v = n.variant % 4;
  switch (name) {
    case 'embank': {
      // granite ashlar in long courses, a lit coping along the river
      r(0, 0, 16, 16, 14); r(0, 7, 16, 1, 13); r(0, 15, 16, 1, 13);
      r((v * 5) % 12 + 2, 0, 1, 7, 13); r(((v + 2) * 5) % 12 + 2, 8, 1, 7, 13);
      d(3 + v, 3, 15); d(10, 11 - v, 15); d(12 - v, 4, 12);
      if (!n.u) { r(0, 0, 16, 3, 16); r(0, 0, 16, 1, 18); r(0, 3, 16, 1, 13); if (v === 1) { d(6, 1, 15); d(7, 1, 15); } }
      if (!n.l) r(0, 0, 1, 16, 15); if (!n.r) r(15, 0, 1, 16, 12);
      break;
    }
    case 'bathtile': {
      // warm yellow stone; the top course is a turquoise-tiled pool edge
      r(0, 0, 16, 16, 32); r(0, 0, 16, 1, 33); r(0, 8, 16, 1, 31); r(v < 2 ? 5 : 11, 1, 1, 7, 31); r(v % 2 ? 3 : 9, 9, 1, 7, 31);
      dither(g, x, y + 12, 16, 4, 32, 31, 0.25);
      if (!n.u) { r(0, 0, 16, 4, 21); for (let a = 0; a < 16; a += 4) { r(a, 0, 3, 3, 22); d(a, 0, 23); } r(0, 4, 16, 1, 41); r(0, 5, 16, 1, 30); }
      if (!n.l) r(0, 0, 1, 16, 33); if (!n.r) r(15, 0, 1, 16, 30);
      break;
    }
    case 'vent': {
      // a bronze grate over a hot spring, glowing faintly as it breathes
      const glow = Math.sin(t * 3 + x * 0.1) > 0 ? 33 : 32;
      r(0, 0, 16, 16, 30); r(0, 0, 16, 2, 31); r(0, 0, 16, 1, 33);
      for (let a = 1; a < 16; a += 3) { r(a, 2, 2, 5, 0); r(a, 6, 2, 1, glow); }
      r(0, 7, 16, 1, 1); r(0, 8, 16, 8, 31); r(0, 15, 16, 1, 30);
      break;
    }
    case 'fake': break;   // painted over him by fake.ts
    case 'caveOld': {
      // the Labyrinth's limestone in sepia: rough strata, a lit lip where the lamplight catches
      r(0, 0, 16, 16, 31); r(0, 4 + v, 16, 1, 30); r(0, 11, 16, 1, 30); d(3 + v * 2, 2, 32); d(11 - v, 8, 32); d(7, 13, 30); d(5 + v, 7, 1);
      dither(g, x, y + 12, 16, 4, 31, 30, 0.35);
      if (!n.u) { r(0, 0, 16, 2, 32); r(0, 0, 16, 1, 10); r(0, 2, 16, 1, 30); }
      if (!n.d) { r(0, 14, 16, 2, 30); for (let a = 2 + v; a < 16; a += 5) r(a, 16, 1, 2 + ((a + v) % 3), 30); }
      if (!n.l) r(0, 0, 1, 16, 32); if (!n.r) r(15, 0, 1, 16, 1);
      break;
    }
    case 'ventOld': {
      // the same bronze grate, in the photograph's browns
      const glow = Math.sin(t * 3 + x * 0.1) > 0 ? 10 : 32;
      r(0, 0, 16, 16, 30); r(0, 0, 16, 1, 32);
      for (let a = 1; a < 16; a += 3) { r(a, 2, 2, 5, 0); r(a, 6, 2, 1, glow); }
      r(0, 7, 16, 1, 1); r(0, 8, 16, 8, 31); r(0, 15, 16, 1, 30);
      break;
    }
    case 'stalag': {
      // stalagmites: sharp lime teeth (they hurt in their lower part, where they're thick)
      for (let k = 0; k < 4; k++) { const cx = 2 + k * 4, h = 7 + ((k + v) % 3) * 2; for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((j / h) * 3)); R(g, x + cx - (w >> 1), y + 16 - h + j, w, 1, j < 2 ? 10 : 32); R(g, x + cx + (w >> 1), y + 16 - h + j, 1, 1, 30); } }
      break;
    }
    case 'deck': {
      // the Chain Bridge's deck: an asphalt road on iron girders, a railing of cast iron
      r(0, 0, 16, 16, 13); r(0, 0, 16, 3, 42); r(0, 0, 16, 1, 43); r(0, 3, 16, 1, 12);
      r(0, 6, 16, 2, 12); r(0, 12, 16, 2, 12); for (let a = v % 2 ? 2 : 6; a < 16; a += 8) { r(a, 4, 1, 12, 12); r(a + 1, 4, 1, 12, 14); }
      if (!n.l) { r(0, 0, 2, 16, 14); r(0, 0, 1, 16, 15); } if (!n.r) { r(14, 0, 2, 16, 12); }
      break;
    }
    case 'rock': {
      // Castle Hill's honey limestone, rough and layered, a grass lip on top
      r(0, 0, 16, 16, 31); r(0, 5 + v, 16, 1, 30); r(0, 11, 16, 1, 30);
      d(3 + v * 2, 2, 32); d(4 + v * 2, 2, 32); d(12 - v, 8, 32); d(7, 13, 30); d(9 + v, 4, 24);
      dither(g, x, y + 12, 16, 4, 31, 30, 0.3);
      if (!n.u) { r(0, 0, 16, 2, 20); r(0, 0, 16, 1, 21); for (let a = v; a < 16; a += 4) d(a, 2, 19); }
      if (!n.l) r(0, 0, 1, 16, 32); if (!n.r) r(15, 0, 1, 16, 30);
      break;
    }
    case 'bastion': {
      // white limestone blocks, slightly warm in the evening light
      r(0, 0, 16, 16, 43); r(0, 0, 16, 1, 41); r(0, 7, 16, 1, 42); r(0, 15, 16, 1, 42);
      r(v % 2 ? 4 : 10, 0, 1, 7, 42); r(v % 2 ? 11 : 6, 8, 1, 7, 42); d(2 + v, 3, 18); d(13 - v, 11, 18);
      if (!n.u) { r(0, 0, 16, 3, 41); r(0, 3, 16, 1, 42); for (let a = 1; a < 16; a += 5) d(a, 1, 18); }
      if (!n.l) r(0, 0, 1, 16, 41); if (!n.r) r(15, 0, 1, 16, 44);
      break;
    }
    case 'cornice': {
      r(0, 0, 16, 1, 41); r(0, 1, 16, 2, 43); r(0, 3, 16, 1, 42); r(0, 4, 16, 1, 44);
      for (let a = 2; a < 16; a += 4) { r(a, 5, 2, 3, 43); d(a + 1, 7, 42); }
      break;
    }
    case 'car': {
      // the Sikló's little stepped wooden car, its windows lit
      r(0, 0, 16, 4, 25); r(0, 0, 16, 1, 26); r(0, 3, 16, 1, 24);
      r(0, 4, 16, 6, 26); for (let a = 2; a < 16; a += 5) r(a, 5, 3, 3, 10); r(0, 10, 16, 2, 24);
      if (!n.l) { r(0, 0, 1, 12, 1); } if (!n.r) { r(15, 0, 1, 12, 1); }
      d(4, 12, 0); d(11, 12, 0);
      break;
    }
    case 'water_top': {
      // the Danube (and the pools): a teal-blue surface catching the lamps
      r(0, 0, 16, 16, 13); r(0, 0, 16, 2, 15); const s = Math.floor(t * 4 + x / 16) % 4;
      r((s * 4 + v * 3) % 14, 0, 3, 1, 17); r((s * 5 + 7) % 14, 4, 2, 1, 14); if (v === 2) r(6, 7, 3, 1, 33);
      break;
    }
    case 'water': {
      r(0, 0, 16, 16, 12); const s = Math.floor(t * 3 + x / 16) % 4; r((s * 4 + v * 5) % 14, 6, 3, 1, 13); d(4 + v, 12, 13);
      break;
    }
  }
}
