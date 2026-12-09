// San Francisco's materials at 16x16, light from the upper left: asphalt with the cable slot and granite
// curbs, the stucco and stair foundations of the hills, the grade's sidewalk in hexagonal pavers, the
// Golden Gate's deck and riveted International Orange, the south pier's concrete, Crissy Field's sand,
// and the cable car (green and cream, brass rail, wooden running board).
import type { Ctx, Neighbors } from '../../api';
import { R, P } from '../../pix';

export function paintTile(g: Ctx, name: string, x: number, y: number, t: number, n: Neighbors) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  const v = n.variant % 4;
  switch (name) {
    case 'street': {
      r(0, 0, 16, 16, 2); for (let k = 0; k < 6; k++) d((k * 7 + v * 3) % 16, (k * 5 + v) % 16, 3);
      if (!n.u) { r(0, 0, 16, 4, 42); r(0, 0, 16, 1, 43); r(0, 4, 16, 1, 1); for (let a = v * 2; a < 16; a += 8) r(a, 1, 1, 3, 15); r(0, 5, 16, 1, 3); if (v % 2) { r(3, 9, 10, 1, 1); r(3, 10, 10, 1, 42); } }
      if (!n.l) r(0, 0, 1, 16, 3); if (!n.r) r(15, 0, 1, 16, 1);
      break;
    }
    case 'hill': {
      // stucco foundation walls in pastel with a dark stair or garage door now and then
      const c = [8, 18, 32, 23][v];
      r(0, 0, 16, 16, c); r(0, 0, 1, 16, 41); r(15, 0, 1, 16, 42);
      for (let b = 4; b < 16; b += 6) r(1, b, 14, 1, 42);
      if (v === 2 && n.u) { r(4, 6, 8, 10, 1); r(5, 7, 6, 9, 3); for (let b = 8; b < 16; b += 3) r(5, b, 6, 1, 2); }
      if (!n.u) { r(0, 0, 16, 3, 43); r(0, 0, 16, 1, 41); r(0, 3, 16, 1, 1); }
      break;
    }
    case 'slopeR': case 'slopeL': {
      const R2 = name === 'slopeR';
      for (let j = 0; j < 16; j++) {
        const w = j + 1, x0 = R2 ? 16 - w : 0;
        r(x0, j, w, 1, j < 3 ? 43 : [8, 18, 32, 23][v]);
        d(R2 ? x0 : x0 + w - 1, j, 41);
        if (j > 3 && j % 4 === 0) r(R2 ? x0 + 1 : x0, j, Math.max(0, w - 1), 1, 42);
      }
      // the curb along the grade
      for (let j = 0; j < 16; j++) d(R2 ? 15 - j : j, j, 43);
      break;
    }
    case 'deck': {
      r(0, 0, 16, 3, 3); r(0, 0, 16, 1, 42); r(0, 3, 16, 3, 31); r(0, 3, 16, 1, 32); r(0, 6, 16, 1, 1);
      for (let a = 0; a < 16; a += 4) { r(a, 7, 1, 6, 31); r(a, 12, 4, 1, 31); P(g, x + a + 2, y + 9, 30); }
      r(0, 1, 16, 1, 2); if (v === 1) d(8, 1, 10);
      break;
    }
    case 'tower': {
      r(0, 0, 16, 16, 16); r(0, 0, 1, 16, 18); r(15, 0, 1, 16, 15);
      for (let b = 0; b < 16; b += 8) r(0, b + 7, 16, 1, 15);
      if (!n.u) { r(0, 0, 16, 4, 31); r(0, 0, 16, 1, 32); for (let a = 2; a < 16; a += 4) d(a, 2, 30); }
      break;
    }
    case 'sand': {
      r(0, 0, 16, 16, 32); for (let k = 0; k < 8; k++) d((k * 5 + v * 3) % 16, (k * 7 + v) % 16, k % 2 ? 31 : 33);
      if (!n.u) { r(0, 0, 16, 2, 33); r(0, 0, 16, 1, 10); d(3 + v * 2, 0, 20); d(4 + v * 2, 0, 21); }
      if (!n.r) { r(15, 0, 1, 16, 31); }
      break;
    }
    case 'ledge': {
      // the pier rail: weathered planks on posts
      r(0, 0, 16, 4, 30); r(0, 0, 16, 1, 32); r(0, 3, 16, 1, 1); r(2, 4, 2, 6, 30); r(12, 4, 2, 6, 30); d(6 + v, 1, 31);
      break;
    }
    case 'cablecar': {
      // one third of a cable car, its top is the running board; body below it
      const first = !n.l, last = !n.r;
      r(0, 0, 16, 2, 30); r(0, 0, 16, 1, 32); r(0, 2, 16, 1, 1);
      r(0, 3, 16, 9, 20); r(0, 3, 16, 1, 21);
      for (let a = 2; a < 16; a += 6) { r(a, 5, 4, 4, 11); r(a, 5, 4, 1, 10); r(a + 1, 6, 1, 3, 15); }
      r(0, 9, 16, 1, 32); r(0, 10, 16, 2, 10); r(0, 12, 16, 1, 1);
      if (first) { r(0, 0, 1, 13, 1); r(1, 13, 4, 3, 1); E2(g, x + 3, y + 14); }
      if (last) { r(15, 0, 1, 13, 1); r(11, 13, 4, 3, 1); E2(g, x + 12, y + 14); }
      if (!first && !last) { r(6, 13, 4, 1, 3); if (Math.floor(t * 3) % 2) d(8, 4, 33); }
      break;
    }
    case 'grace': case 'graceFake': {
      // Grace Cathedral's cast-concrete masonry: pale ashlar courses, lit top-left; the fake one carries
      // a hairline crack down its joints and a little dust at its foot (it's a door that isn't)
      r(0, 0, 16, 16, 43); r(0, 0, 16, 1, 41); r(0, 0, 1, 16, 41); r(15, 0, 1, 16, 42); r(0, 15, 16, 1, 42);
      r(0, 7, 16, 1, 42); r(v % 2 ? 5 : 10, 0, 1, 7, 42); r(v % 2 ? 11 : 3, 8, 1, 7, 42);
      d(3 + v, 3, 41); d(12 - v, 11, 41);
      if (name === 'graceFake') {
        const c = [[8, 0], [8, 1], [9, 2], [9, 3], [8, 4], [8, 5], [7, 6], [7, 7], [8, 8], [8, 9], [9, 10], [9, 11], [8, 12], [8, 13], [8, 14], [9, 15]];
        for (const [a, b] of c) d(a, b, 2);
        if (!n.d) { d(5, 15, 42); d(11, 15, 42); d(6, 14, 43); }
        if (Math.floor(t * 1.3) % 5 === 0) d(9, 6, 41);
      }
      if (!n.u) { r(0, 0, 16, 2, 41); r(0, 2, 16, 1, 42); }
      break;
    }
    case 'bay': case 'bayCrack': {
      // a Painted Lady's bay window: a cornice of gingerbread, sash windows lit warm, a deep sill
      if (!n.u) { r(0, 0, 16, 4, 26); r(0, 0, 16, 1, 27); r(0, 3, 16, 1, 1); for (let a = 1; a < 16; a += 3) d(a, 4, 26); r(0, 5, 16, 11, 18); }
      else r(0, 0, 16, 16, 18);
      r(0, 0, 1, 16, 41); r(15, 0, 1, 16, 1);
      if (n.u && n.d) { r(3, 2, 10, 11, 15); r(4, 3, 8, 9, 11); r(4, 3, 8, 2, 33); r(7, 3, 1, 9, 26); r(3, 7, 10, 1, 26); }
      if (!n.d) { r(0, 11, 16, 5, 26); r(0, 11, 16, 1, 27); r(0, 15, 16, 1, 1); for (let a = 2; a < 16; a += 4) r(a, 13, 2, 2, 24); }
      if (name === 'bayCrack') {
        // the sill has given: a zig-zag crack, a missing corner, a flake of paint about to drop
        for (const [a, b] of [[3, 11], [4, 12], [5, 12], [6, 13], [7, 13], [8, 12], [9, 13], [10, 14], [11, 14], [12, 13]]) d(a, b, 1);
        r(13, 14, 3, 2, 18); d(14, 14, 1);
        if (Math.floor(t * 0.8) % 4 === 0) d(6, 16 + Math.floor((t * 8) % 4), 27);
      }
      break;
    }
    // ── the B-side, Powell Street 1906: everything in an old photograph's browns
    case 'oldStreet': {
      r(0, 0, 16, 16, 30); for (let k = 0; k < 5; k++) d((k * 7 + v * 5) % 16, (k * 5 + v * 3) % 16, 24);
      if (!n.u) { r(0, 0, 16, 3, 32); r(0, 0, 16, 1, 33); r(0, 3, 16, 1, 24); r(5 + v, 1, 6, 1, 31); }
      if (v === 2) { d(4, 6, 1); d(5, 7, 1); d(5, 8, 1); d(6, 9, 1); d(8, 9, 1); d(9, 10, 1); }
      if (!n.l) { r(0, 0, 2, 16, 24); for (let b = 2; b < 16; b += 4) d(2, b, 1); }
      if (!n.r) { r(14, 0, 2, 16, 24); for (let b = 4; b < 16; b += 4) d(13, b, 1); }
      break;
    }
    case 'oldHill': {
      // rubble and the brick of fallen fronts
      r(0, 0, 16, 16, 31);
      for (let b = 0; b < 16; b += 4) for (let a = (b / 4) % 2 ? 0 : 4; a < 16; a += 8) { r(a, b, 7, 3, (a + b + v) % 3 ? 30 : 32); }
      if (!n.u) { r(0, 0, 16, 2, 33); r(0, 2, 16, 1, 24); d(3 + v * 3, 0, 10); }
      if (!n.r) r(15, 0, 1, 16, 24); if (!n.l) r(0, 0, 1, 16, 32);
      break;
    }
    case 'oldSlopeR': case 'oldSlopeL': {
      const R2 = name === 'oldSlopeR';
      for (let j = 0; j < 16; j++) { const w = j + 1, x0 = R2 ? 16 - w : 0; r(x0, j, w, 1, j < 2 ? 33 : (j + v) % 4 ? 31 : 30); d(R2 ? x0 : x0 + w - 1, j, 32); }
      for (let k = 0; k < 4; k++) d(R2 ? 13 - k * 2 : 2 + k * 2, 9 + k * 2, 24);
      break;
    }
    case 'oldCornice': {
      r(0, 0, 16, 4, 32); r(0, 0, 16, 1, 33); r(0, 4, 16, 1, 24); for (let a = 1; a < 16; a += 4) r(a, 5, 2, 3, 31);
      if (!n.l) d(0, 1, 24); if (!n.r) { r(14, 2, 2, 3, 30); }
      break;
    }
    case 'oldCar': {
      const first = !n.l, last = !n.r;
      r(0, 0, 16, 2, 31); r(0, 0, 16, 1, 33); r(0, 2, 16, 1, 1);
      r(0, 3, 16, 9, 30); r(0, 3, 16, 1, 32);
      for (let a = 2; a < 16; a += 6) { r(a, 5, 4, 4, 24); r(a, 5, 4, 1, 33); }
      r(0, 10, 16, 2, 32); r(0, 12, 16, 1, 1);
      if (first) { r(0, 0, 1, 13, 1); r(1, 13, 4, 3, 1); }
      if (last) { r(15, 0, 1, 13, 1); r(11, 13, 4, 3, 1); }
      break;
    }
    default: return;
  }
}
function E2(g: Ctx, x: number, y: number) { R(g, x - 2, y - 1, 4, 3, 1); P(g, x - 1, y, 42); }
