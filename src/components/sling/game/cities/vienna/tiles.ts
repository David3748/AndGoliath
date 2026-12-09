// Vienna's tiles: pale granite paving and kerbs, the Opera's sandstone loggia, the cathedral's
// glazed roof tiles in their zig-zag (green, gold, black, white), baroque cloud ledges, the canal's
// granite quay, Prater grass, the Riesenrad's riveted girders and its red cabins. Light from the
// upper left; a late-summer evening, apricot light on everything.
import type { Ctx, Neighbors } from '../../api';
import { R, P, E, hash } from '../../pix';

const PLASTER: [number, number, number][] = [[10, 11, 32], [33, 10, 32], [18, 41 - 23, 17], [9, 10, 8]];

export function paintTile(g: Ctx, name: string, x: number, y: number, t: number, n: Neighbors) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  const v = n.variant & 3;
  const tx = Math.round(x / 16), ty = Math.round(y / 16);
  switch (name) {
    case 'paving': case 'kerb': {
      // big pale granite slabs, warm in the evening light
      if (n.u) { r(0, 0, 16, 16, 4); r((v * 5) % 12, 5, 4, 1, 5); r((v * 3 + 7) % 13, 11, 3, 1, 3); break; }
      r(0, 0, 16, 16, 42); r(0, 0, 16, 1, 10); r(0, 1, 16, 1, 43); r(((tx & 1) ? 7 : 0) + v, 1, 1, 6, 15); r(0, 7, 16, 1, 15);
      r(0, 8, 16, 8, 44); r(0, 8, 16, 1, 5);
      if (hash(tx, 5) < 0.3) r(3 + v * 2, 2, 3, 1, 33);
      if (name === 'kerb') { r(0, 0, 16, 2, 33); r(0, 0, 16, 1, 11); r(0, 2, 16, 1, 31); }
      if (!n.l) r(0, 0, 1, 8, 10); if (!n.r) r(15, 0, 1, 8, 15);
      break;
    }
    case 'opera': {
      // the Staatsoper's loggia: warm sandstone, round arches, a balustrade on top
      r(0, 0, 16, 16, 32); r(0, 15, 16, 1, 31);
      if (!n.u) { r(0, 0, 16, 3, 10); r(0, 0, 16, 1, 11); r(0, 3, 16, 1, 31); for (let i = 1; i < 16; i += 3) { r(i, -5, 2, 5, 10); r(i, -5, 1, 5, 11); } r(0, -6, 16, 1, 10); }
      else if (ty >= 21) { E(g, x + 8, y + 6, 5, 5, 24); r(3, 6, 11, 10, 24); E(g, x + 8, y + 6, 4, 4, 2); r(4, 6, 9, 10, 2); r(7, 9, 3, 7, 33); r(2, 1, 1, 15, 33); }
      else { r(5, 3, 6, 9, 24); E(g, x + 8, y + 3, 3, 2, 24); r(6, 4, 4, 7, 33); r(7, 4, 1, 7, 11); r(4, 12, 8, 1, 10); }
      if (!n.l) r(0, 0, 1, 16, 33); if (!n.r) r(15, 0, 1, 16, 31);
      break;
    }
    case 'stone': case 'quay': {
      // palace ashlar (cream) / canal quay (grey granite with a coping and a mooring ring)
      const q = name === 'quay';
      const base = q ? 14 : 10, lite = q ? 42 : 11, shad = q ? 13 : 32;
      r(0, 0, 16, 16, base);
      const seam = v & 1 ? 7 : 8; r(0, seam, 16, 1, shad); r(0, 15, 16, 1, shad); r((v * 5 + 3) % 14, 0, 1, seam, shad); r((v * 5 + 10) % 14, seam, 1, 16 - seam, shad);
      r(1, 1, 4 + v, 1, lite);
      if (!n.u) { r(0, 0, 16, 3, q ? 43 : 11); r(0, 3, 16, 1, shad); r(0, 4, 16, 1, 1); if (q && v === 1) { E(g, x + 8, y + 7, 2, 2, 30); } }
      if (!n.l) r(0, 0, 1, 16, lite); if (!n.r) r(15, 0, 1, 16, shad);
      if (q && ty >= 23 && n.u) { r(0, 0, 16, 16, 13); r(0, 3 + v, 16, 1, 21); }
      break;
    }
    case 'grass': {
      if (n.u) { r(0, 0, 16, 16, 30); r((v * 5) % 12, 6, 3, 2, 31); r((v * 3 + 8) % 13, 12, 2, 1, 24); break; }
      r(0, 0, 16, 16, 30); r(0, 0, 16, 5, 21); r(0, 0, 16, 1, 23); r(0, 1, 16, 1, 22); r(0, 5, 16, 1, 20);
      for (let i = v; i < 16; i += 5) { d(i, 0, 23); d(i + 1, -1, 22); }
      if (hash(tx, 1) < 0.3) { d(4 + v, 2, 33); d(11 - v, 3, 10); }
      r(0, 6, 16, 1, 24);
      break;
    }
    case 'tiles': case 'tilesR': case 'tilesL': {
      // St. Stephen's roof: glazed tiles in a zig-zag of green, gold, black and white
      const col = (i: number, j: number) => { const z = Math.abs((((i + tx * 16) % 24) + 24) % 24 - 12); const band = Math.floor((j + ty * 16 + z) / 5) % 4; return [21, 33, 2, 18][band]; };
      for (let j = 0; j < 16; j++) {
        const a = name === 'tilesR' ? 15 - j : 0, w = name === 'tiles' ? 16 : j + 1;
        for (let i = a; i < a + w; i++) P(g, x + i, y + j, ((i + j) & 3) === 0 ? 1 : col(i, j));
        if (name !== 'tiles') { const e = name === 'tilesR' ? 15 - j : j; P(g, x + e, y + j, 11); if (j < 15) P(g, x + e, y + j + 1, 1); }
      }
      if (name === 'tiles' && !n.u) { r(0, 0, 16, 2, 11); r(0, 2, 16, 1, 1); }
      break;
    }
    case 'cornice': case 'ledge': case 'cloud': {
      if (name === 'cloud') {
        // the Plague Column's gilded baroque clouds
        E(g, x + 8, y + 3, 8, 3, 10); E(g, x + 4, y + 2, 4, 2, 11); E(g, x + 12, y + 3, 4, 2, 11); r(2, 5, 12, 1, 32); d(6, 1, 33);
        break;
      }
      r(0, 0, 16, 2, 11); r(0, 2, 16, 2, 10); r(0, 4, 16, 1, 32); r(0, 5, 16, 1, 1);
      for (let i = 1; i < 16; i += 4) r(i, 4, 2, 2, 32);
      break;
    }
    case 'girder': {
      // the Riesenrad's riveted iron, painted the old dull red-brown
      r(0, 0, 16, 4, 24); r(0, 0, 16, 1, 26); r(0, 4, 16, 1, 1);
      for (let i = 2; i < 16; i += 4) d(i, 2, 25);
      if (!n.d) for (let i = 0; i < 16; i += 8) { r(i, 5, 1, 6, 24); r(i + 1, 5, 6, 1, 24); for (let k = 0; k < 6; k++) d(i + k, 5 + k, 24); }
      break;
    }
    case 'station': {
      r(0, 0, 16, 3, 30); r(0, 0, 16, 1, 32); r(0, 3, 16, 1, 1); for (let i = 1; i < 16; i += 5) r(i, 1, 1, 2, 24);
      break;
    }
    case 'column': {
      // a Litfaßsäule: the green advertising column with its posters
      r(1, 0, 14, 16, 21); r(1, 0, 3, 16, 22); r(12, 0, 3, 16, 20);
      r(3, 3, 5, 7, 10); r(8, 2, 5, 9, 26); r(4, 4, 3, 1, 1); r(9, 4, 3, 2, 11);
      if (!n.u) { E(g, x + 8, y, 8, 3, 21); E(g, x + 8, y - 2, 5, 2, 22); d(8, -5, 21); }
      break;
    }
    case 'fakeSlab': {
      // a slab over the catacombs, a hairline crack its only tell
      r(0, 0, 16, 16, 42); r(0, 0, 16, 1, 10); r(0, 1, 16, 1, 43); r(0, 7, 16, 1, 15); r(0, 8, 16, 8, 44);
      for (const [a, b] of [[3, 2], [4, 3], [5, 3], [6, 4], [7, 4], [8, 5], [10, 5], [11, 6]]) d(a, b, 1);
      break;
    }
    case 'ladder': { r(3, 0, 2, 16, 1); r(11, 0, 2, 16, 1); for (let j = 3; j < 16; j += 5) r(3, j, 10, 2, 1); break; }
    case 'facade': {
      const [b, l, s] = PLASTER[Math.floor(tx / 4) % PLASTER.length];
      r(0, 0, 16, 16, b); if (ty % 3 === 0) { r(0, 0, 16, 1, l); r(0, 1, 16, 1, s); } else { r(5, 3, 6, 9, s); r(6, 4, 4, 7, hash(tx, ty) < 0.4 ? 33 : 13); }
      break;
    }
    case 'water_top': case 'water': {
      const top = name === 'water_top';
      r(0, 0, 16, 16, top ? 20 : 19);
      for (let j = 0; j < 3; j++) { const a = (v * 5 + j * 7 + Math.floor(t * (2 + j * 0.5))) % 22 - 4; R(g, x + Math.max(0, a), y + 3 + j * 4, Math.max(0, Math.min(16, a + 4) - Math.max(0, a)), 1, j === 0 ? 21 : 20); }
      if (top) {
        // the surface sits low and wavers: it reads as deep, not as a floor
        r(0, 0, 16, 3, 0); r(0, 0, 16, 3, 19);
        for (let i = 0; i < 16; i++) P(g, x + i, y + 3 + Math.round(Math.sin((tx * 16 + i) * 0.4 + t * 3) * 1), (i + Math.floor(t * 4)) % 7 === 0 ? 11 : 23);
        if (tx % 5 === 2) for (let j = 5; j < 16; j += 3) r(6 + Math.round(Math.sin(t * 2 + j)), j, 3, 1, 33);
      }
      break;
    }
    case 'cabin': case 'cabinS': case 'cabinB': case 'paddle': {
      // the Riesenrad's red cabins (a small market wheel's are gold, the counter-wheel's green),
      // hanging under their spoke; you stand on the roof
      if (name === 'paddle') { r(0, 0, 16, 4, 30); r(0, 0, 16, 1, 32); r(0, 4, 16, 1, 1); for (let i = 3; i < 16; i += 5) r(i, 1, 1, 3, 24); if (!n.l) r(0, 0, 1, 5, 1); if (!n.r) r(15, 0, 1, 5, 1); break; }
      const big = name === 'cabin';
      const body = big ? 25 : name === 'cabinS' ? 32 : 21, lite = big ? 26 : name === 'cabinS' ? 33 : 22, dark = big ? 24 : name === 'cabinS' ? 30 : 20;
      const h = big ? 14 : 9;
      r(0, 0, 16, 3, 1); r(0, 0, 16, 2, lite); r(0, 0, 16, 1, 10);
      r(1, 3, 14, h, body); r(1, 3, 2, h, lite); r(13, 3, 2, h, dark); r(1, 3 + h, 14, 1, 1);
      for (let i = 4; i < 13; i += big ? 4 : 5) { r(i, 5, big ? 3 : 4, h - 5, 33); r(i, 5, 1, h - 5, 11); }
      if (!n.l) r(0, 0, 1, 3 + h, 1); if (!n.r) r(15, 0, 1, 3 + h, 1);
      if (!n.l) { r(15, -6, 1, 6, 1); }
      break;
    }
    case 'spikes': {
      for (let i = 0; i < 4; i++) { R(g, x + i * 4 + 1, y + 7, 3, 9, 2); R(g, x + i * 4 + 2, y + 6, 1, 1, 42); }
      break;
    }
  }
}
