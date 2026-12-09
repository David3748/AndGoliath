// Prague's tiles, painted in code: granite setts, blackened sandstone (the Old Town Hall tower and
// Charles Bridge), baroque plaster with lit windows, snow on terracotta, the clock's gilded plaques,
// the apostles in their windows, swapping shutters and the lamplighter's lanterns. Light from the
// upper left; joins and edges follow the neighbours.
import type { Ctx, Neighbors } from '../../api';
import { R, P, E, hash } from '../../pix';

/** Blink timing carried in the tile name: kind|period|phase|duty. How long until it changes, and on? */
function beatState(name: string, t: number): [string, number, boolean] {
  const [k, ps, ph, du] = name.replace('_off', '').split('|');
  const per = +ps || 2, phase = +ph || 0, duty = +du || 0.5;
  const u = ((((t / per + phase) % 1) + 1) % 1);
  const on = u < duty;
  const left = on ? (duty - u) * per : (1 - u) * per;
  return [k, left, on];
}

// houses: a plaster colour per house (5 tiles wide), [base, light, shadow]
const PLASTER: [number, number, number][] = [[10, 11, 32], [32, 33, 31], [17, 18, 16], [9, 10, 8], [43, 18, 42], [33, 10, 32]];

/**
 * Big ashlar in courses (two 8 px courses a tile, joints staggered half a block), each block its own
 * shade of the stone, lit from the upper left: a bright top and left lip, a dark bottom and right, a
 * dithered weathering in the lower half of some, chips and soot streaks. pal: [mortar, shadow, base,
 * alt, light, top light].
 */
function ashlar(g: Ctx, x: number, y: number, tx: number, ty: number, v: number, pal: number[], soot: number) {
  const [mo, sh, ba, al, li, tl] = pal;
  R(g, x, y, 16, 16, mo);
  for (let j = 0; j < 2; j++) {
    const by = y + j * 8, course = ty * 2 + j, off = course & 1 ? 8 : 0;
    for (let i = -1; i < 2; i++) {
      const bx0 = i * 16 + off, a = Math.max(0, bx0), b = Math.min(16, bx0 + 15);
      if (b <= a) continue;
      const id = Math.floor((tx * 16 + bx0) / 16), hh = hash(id * 3 + 1, course * 7 + 2);
      const c = hh < 0.22 ? al : hh > 0.86 ? li : ba;
      R(g, x + a, by, b - a, 7, c);
      R(g, x + a, by, b - a, 1, c === li ? tl : li);              // top lip
      if (bx0 >= 0) R(g, x + bx0, by, 1, 7, c === li ? tl : li);  // left lip
      R(g, x + a, by + 6, b - a, 1, sh);                          // bottom shadow
      if (bx0 + 14 < 16) R(g, x + bx0 + 14, by + 1, 1, 6, sh);     // right shadow
      // weathering: a dither in the lower half of some blocks
      if (hh > 0.5 && hh < 0.7) for (let q = 3; q < 6; q++) for (let k = a + (q & 1); k < b - 1; k += 2) P(g, x + k, by + q, soot);
      if (hash(id, course) < 0.18) { P(g, x + a + 3 + v, by + 2, sh); P(g, x + a + 4 + v, by + 2, sh); P(g, x + a + 4 + v, by + 3, li); }
    }
  }
}

export function paintTile(g: Ctx, name: string, x: number, y: number, t: number, n: Neighbors) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  const v = n.variant & 3;
  const tx = Math.round(x / 16), ty = Math.round(y / 16);
  if (name.indexOf('|') > 0) return paintBeat(g, name, x, y, t, n);
  switch (name) {
    case 'cobble': {
      // granite setts in fan-ish courses, cool blue-grey, a warm glint of gaslight here and there
      r(0, 0, 16, 16, 13);
      if (n.u) {
        // under the square: the cellars' rubble-stone vaults of the old Romanesque town, sunk below the street
        ashlar(g, x, y, tx, ty, v, [0, 12, 13, 12, 14, 15], 12);
        if (hash(tx, ty * 3) < 0.12 && !n.d === false) { r(4, 3, 8, 9, 0); r(5, 2, 6, 1, 0); r(6, 4, 1, 7, 13); r(9, 4, 1, 7, 13); r(5, 7, 6, 1, 13); r(7, 5, 2, 2, hash(tx, 1) < 0.5 ? 32 : 0); }
        break;
      }
      for (let j = 0; j < 4; j++) {
        const off = (j & 1) * 2 + v;
        for (let i = -1; i < 4; i++) {
          const sx = i * 4 + off, sy = j * 4;
          const c = hash(tx * 7 + i, ty * 5 + j) < 0.3 ? 15 : 14;
          R(g, x + Math.max(0, sx), y + sy, Math.min(3, 16 - Math.max(0, sx)), 3, c);
          if (sx >= 0 && sx < 15) P(g, x + sx, y + sy, c === 15 ? 42 : 15);
        }
      }
      if (!n.u) {
        r(0, 0, 16, 1, 42); r(0, 1, 16, 1, 15);
        for (let i = 0; i < 16; i += 4) { r(i + (v & 1), 1, 2, 1, 43); }
        if (hash(tx, 3) < 0.35) { r(6 + v, 1, 3, 1, 33); d(7 + v, 2, 32); }
        // a dusting of snow pushed to the kerb
        if (hash(tx, 9) < 0.5) { r(hash(tx, 4) * 10, 0, 3 + v, 1, 18); }
      }
      r(0, 12, 16, 4, 13); r(0, 15, 16, 1, 12);
      break;
    }
    case 'arcade': {
      // the Týn school's arcade: cream plaster, a pointed gothic arch at street level, paired lancets above
      r(0, 0, 16, 16, 10); r(0, 15, 16, 1, 32);
      if (ty === 6) { // street level (row 22: tile coords here are within a 16-tile cache chunk)
        r(3, 4, 10, 12, 2); r(4, 3, 8, 1, 2); r(5, 2, 6, 1, 2); r(6, 1, 4, 1, 2);
        r(4, 5, 8, 11, 3); r(6, 9, 4, 7, 24); r(7, 11, 2, 2, 33);
        r(2, 3, 1, 13, 11); r(13, 3, 1, 13, 32); r(0, 0, 16, 1, 32);
      } else if (!n.u) {
        // a stepped gothic gable top, snow on the steps
        r(0, 0, 16, 16, 10); r(0, 0, 16, 5, 0 + 12); r(2, 1, 12, 4, 10); r(5, 0, 6, 1, 10);
        r(0, 4, 2, 1, 18); r(2, 0, 3, 1, 18); r(11, 0, 3, 1, 18); r(14, 4, 2, 1, 18); r(5, 0, 6, 1, 43);
        r(6, 7, 4, 6, 2); r(7, 6, 2, 1, 2); r(7, 8, 1, 4, 33);
      } else {
        for (const wx of [3, 9]) { r(wx, 4, 4, 8, 2); r(wx + 1, 3, 2, 1, 2); r(wx + 1, 5, 2, 6, (tx + ty + wx) % 3 ? 33 : 13); }
        r(2, 12, 12, 1, 32); r(2, 13, 12, 1, 11);
      }
      if (!n.l) r(0, 0, 1, 16, 11);
      if (!n.r) r(15, 0, 1, 16, 31);
      break;
    }
    case 'tower': case 'fakeTower': {
      // blackened sandstone ashlar of the Old Town Hall tower, long courses
      ashlar(g, x, y, tx, ty, v, [2, 2, 44, 3, 4, 5], 3);
      if (!n.u) { r(0, 0, 16, 1, 6); r(0, 1, 16, 2, 5); r(0, 3, 16, 1, 3); r(0, 4, 16, 1, 2); r(0, 0, 3 + v, 1, 18); r(9, 0, 4, 1, 18); r(12, 1, 2, 1, 43); }
      if (!n.l) r(0, 0, 1, 16, 5);
      if (!n.r) r(15, 0, 1, 16, 2);
      if (name === 'fakeTower') { // a hairline crack, the only hint
        const c = [[9, 1], [9, 2], [8, 3], [8, 4], [9, 5], [10, 6], [10, 7], [9, 8], [9, 9], [8, 10], [8, 11], [9, 12], [9, 13], [10, 14]];
        for (const [a, b] of c) d(a, b, 1);
        d(10, 3, 5); d(11, 9, 5);
      }
      break;
    }
    case 'embank': case 'deck': case 'plinth': {
      const deck = name === 'deck', pl = name === 'plinth';
      // the bridge and its embankments: sooty sandstone blocks, a granite coping on top
      // Charles Bridge's sandstone, blackened by six centuries; the embankments a warmer grey
      ashlar(g, x, y, tx, ty, v, name === 'embank' ? [1, 2, 3, 45, 44, 5] : [1, 2, 44, 3, 5, 6], 2);
      if (hash(tx, ty) < 0.25) { r(3 + v * 2, 9, 1, 5, 2); r(4 + v * 2, 10, 1, 3, 45); }   // a soot streak
      if (!n.u) {
        r(0, 0, 16, 4, 15); r(0, 0, 16, 1, 43); r(0, 1, 16, 1, 42); r(0, 4, 16, 1, 1); r(0, 3, 16, 1, 14);
        if (deck) { for (let i = 0; i < 16; i += 5) r(i + v, 1, 1, 2, 14); if (hash(tx, 1) < 0.4) r(4 + v * 2, 0, 4, 1, 18); }
        if (pl) { r(0, 5, 16, 1, 5); r(0, 4, 16, 1, 44); }
      }
      if (pl) { r(0, 0, 1, 16, n.l ? 3 : 5); r(15, 0, 1, 16, n.r ? 3 : 1); if (n.u && !n.d) { r(0, 13, 16, 3, 44); r(0, 13, 16, 1, 5); } }
      if (!n.l && !pl) { r(0, 0, 1, 16, 4); }
      if (!n.r && !pl) { r(15, 0, 1, 16, 1); }
      // deep courses: a damp line where the river splashes, moss in the joints
      if (deck && ty >= 8 && ty <= 9 && n.u) { for (let i = (v & 1); i < 16; i += 2) P(g, x + i, y + 15, 20); if (hash(tx, ty + 1) < 0.4) { r(2 + v * 3, 14, 3, 1, 21); } }
      break;
    }
    case 'roof': {
      // terracotta tiles in courses, snow on the top course
      r(0, 0, 16, 16, 31);
      for (let j = 0; j < 16; j += 4) { r(0, j + 3, 16, 1, 30); for (let i = (j / 4) & 1 ? 2 : 0; i < 16; i += 4) { r(i, j, 1, 3, 30); d(i + 1, j, 32); } }
      if (!n.u) { r(0, 0, 16, 3, 18); r(0, 0, 16, 1, 41 - 23); r(0, 3, 16, 1, 43); r(v * 3, 3, 3, 1, 18); r(0, 4, 16, 1, 24); }
      if (!n.l) { r(0, 0, 2, 16, 24); }
      if (!n.r) { r(14, 0, 2, 16, 24); r(14, 0, 1, 16, 30); }
      if (!n.d) r(0, 14, 16, 2, 1);
      break;
    }
    case 'roofL': case 'roofR': {
      // the slope: tiles below the diagonal, a lip of snow along it, the sky above
      const L = name === 'roofL';
      for (let j = 0; j < 16; j++) {
        const a = L ? 0 : 15 - j, w = j + 1;
        R(g, x + a, y + j, w, 1, (j & 3) === 3 ? 30 : 31);
        for (let i = 0; i < w; i += 4) P(g, x + a + ((i + (j >> 2) * 2) % w), y + j, 32);
        // snow lip
        P(g, x + (L ? j : 15 - j), y + j, 18); if (j > 0) P(g, x + (L ? j - 1 : 16 - j), y + j, 43);
        if (j < 15) P(g, x + (L ? j : 15 - j), y + j + 1, 24);
      }
      break;
    }
    case 'chimney': {
      r(2, 0, 12, 16, 25); r(2, 0, 3, 16, 26); r(12, 0, 2, 16, 24);
      for (let j = 3; j < 16; j += 4) r(2, j, 12, 1, 24);
      if (!n.u) {
        r(0, 0, 16, 3, 44); r(0, 0, 16, 1, 18); r(1, 3, 14, 1, 1);
        // smoke curls up out of the frame
        for (let k = 0; k < 4; k++) { const s = (t * 0.6 + k * 0.25) % 1; const sy = -2 - s * 26, sx = 7 + Math.round(Math.sin(t * 1.3 + k * 2) * 2 + s * 6); R(g, x + sx, y + sy, 2 + (s > 0.5 ? 1 : 0), 2, s > 0.6 ? 14 : 15); }
      }
      break;
    }
    case 'ladder': {
      r(3, 0, 2, 16, 1); r(11, 0, 2, 16, 1); r(3, 0, 1, 16, 30); r(11, 0, 1, 16, 30);
      for (let j = 3; j < 16; j += 5) { r(3, j, 10, 2, 1); r(4, j, 8, 1, 31); }
      break;
    }
    case 'awning': {
      // a Christmas-market stall's striped awning (it gives), a string of warm bulbs on the hem
      for (let i = 0; i < 16; i++) { const c = ((i + tx * 16) >> 2) & 1 ? 26 : 10; R(g, x + i, y, 1, 5, c); }
      r(0, 0, 16, 1, 11); r(0, 5, 16, 1, 24);
      for (let i = 0; i < 16; i += 4) { const on = (Math.floor(t * 2.5) + i / 4 + tx) % 3 !== 0; r(i + 1, 6, 2, 2, on ? 11 : 32); if (on) d(i + 1, 8, 33); }
      if (!n.l) r(0, 0, 1, 7, 24);
      if (!n.r) r(15, 0, 1, 7, 24);
      break;
    }
    case 'cornice': case 'ledge': {
      // a carved stone cornice, its shadow below
      r(0, 0, 16, 2, 43); r(0, 0, 16, 1, 18); r(0, 2, 16, 2, 42); r(0, 4, 16, 1, 15); r(0, 5, 16, 1, 1);
      for (let i = 1; i < 16; i += 4) { r(i, 4, 2, 2, 42); d(i, 6, 1); d(i + 1, 6, 1); }
      if (!n.l) { r(0, 0, 1, 6, 18); } if (!n.r) { r(15, 0, 1, 6, 1); }
      break;
    }
    case 'castle': case 'court': {
      // the third courtyard sits on the rampart's pale ashlar
      if (name === 'court' && n.u) { ashlar(g, x, y, tx, ty, v, [12, 13, 14, 13, 15, 42], 13); break; }
      // the castle's third courtyard: pale paving over the rampart's ashlar
      if (n.u) {
        // the castle's long front, floodlit: warm pale plaster, rusticated quoins, rows of windows
        // under little pediments, a cornice band every third storey
        r(0, 0, 16, 16, 43); for (let j = 1; j < 16; j += 2) for (let i = (j >> 1) & 1; i < 16; i += 4) P(g, x + i, y + j, 42);
        const band = ((ty % 3) + 3) % 3;
        if (band === 0) { r(0, 0, 16, 3, 18); r(0, 3, 16, 1, 42); r(0, 4, 16, 1, 15); for (let i = v; i < 16; i += 4) P(g, x + i, y + 1, 43); }
        else {
          const lit = hash(tx * 5 + 1, ty * 3) < (band === 1 ? 0.35 : 0.2);
          r(4, band === 1 ? 2 : 4, 8, 2, 18); r(3, band === 1 ? 4 : 6, 10, 1, 42);            // pediment
          r(5, band === 1 ? 5 : 7, 6, 9, 15); r(6, band === 1 ? 6 : 8, 4, 8, lit ? 33 : 13);   // window
          if (lit) { r(7, band === 1 ? 6 : 8, 1, 8, 11); r(6, band === 1 ? 10 : 12, 4, 1, 32); }
          else { r(6, band === 1 ? 6 : 8, 4, 1, 12); r(8, band === 1 ? 6 : 8, 1, 8, 14); }
          r(4, 15, 8, 1, 18);
        }
        if (!n.l) { for (let j = 0; j < 16; j += 4) { r(0, j, 4, 3, 18); r(0, j + 3, 4, 1, 42); } }
        if (!n.r) { for (let j = 2; j < 16; j += 4) { r(12, j, 4, 3, 42); r(12, j + 3, 4, 1, 15); } }
        break;
      }
      r(0, 0, 16, 16, 15);
      for (let j = 0; j < 16; j += 4) { r(0, j, 16, 1, 14); r(((j / 4) & 1) * 8 + v, j, 1, 4, 14); }
      r(2 + v, 2, 4, 1, 42);
      if (!n.u) { r(0, 0, 16, 3, 43); r(0, 0, 16, 1, 18); r(0, 3, 16, 1, 14); r(0, 4, 16, 1, 1); for (let i = v; i < 16; i += 5) d(i, 1, 42); if (hash(tx, 2) < 0.5) r(hash(tx, 5) * 10, 0, 4, 1, 41 - 23); }
      if (!n.l) r(0, 0, 1, 16, 42);
      if (!n.r) r(15, 0, 1, 16, 14);
      break;
    }
    case 'facade': {
      // baroque plaster, one colour per house; windows on a deliberate grid, some lit
      const house = Math.floor(tx / 5), [b, l, s] = PLASTER[((house % PLASTER.length) + PLASTER.length) % PLASTER.length];
      r(0, 0, 16, 16, b);
      if (((tx % 5) + 5) % 5 === 0) r(0, 0, 1, 16, s);
      if (((tx % 5) + 5) % 5 === 4) r(15, 0, 1, 16, l);
      if (ty % 3 === 0) { r(0, 0, 16, 1, l); r(0, 1, 16, 1, s); }
      else {
        const lit = hash(tx, ty) < 0.45;
        r(4, 3, 8, 10, s); r(5, 2, 6, 1, s); r(5, 3, 6, 9, lit ? 33 : 13); r(5, 3, 6, 1, 1);
        if (lit) { r(6, 4, 4, 7, 10); r(7, 4, 1, 7, 11); }
        r(8, 3, 1, 9, s); r(5, 7, 6, 1, s); r(4, 12, 8, 1, l); r(3, 13, 10, 1, s);
      }
      if (!n.u) { r(0, 0, 16, 2, l); r(0, 2, 16, 1, s); }
      break;
    }
    case 'steps': {
      // the Old Castle Steps: worn granite treads
      if (!n.u) {
        // a worn granite tread with its nosing, snow pushed against the riser, a dip worn in the middle
        r(0, 0, 16, 16, 14); r(0, 0, 16, 1, 18); r(0, 1, 16, 2, 42); r(0, 3, 16, 1, 15); r(0, 4, 16, 1, 1);
        r(5 + v, 1, 6, 1, 15); r(v * 3, 0, 4, 1, 41); r(0, 5, 16, 3, 13); for (let i = (v & 1); i < 16; i += 2) P(g, x + i, y + 7, 12);
        for (let j = 8; j < 16; j += 4) { r(0, j, 16, 1, 13); r(((j >> 2) & 1) * 8 + v, j, 1, 4, 13); r(((j >> 2) & 1) * 8 + v + 1, j + 1, 5, 1, 15); }
      } else ashlar(g, x, y, tx, ty, v, [12, 13, 14, 13, 15, 42], 13);
      break;
    }
    case 'water_top': case 'water': {
      const top = name === 'water_top';
      r(0, 0, 16, 16, top ? 13 : 12);
      for (let j = 0; j < 3; j++) {
        const a = (v * 5 + j * 7 + Math.floor(t * (2 + j * 0.5))) % 22 - 4;
        R(g, x + Math.max(0, a), y + 3 + j * 4, Math.max(0, Math.min(16, a + 4) - Math.max(0, a)), 1, j === 0 ? 14 : 13);
      }
      if (top) {
        r(0, 0, 16, 1, 15); r(0, 1, 16, 1, 14);
        // gaslight on the river: a broken gold column
        if ((tx % 7) === 3) for (let j = 2; j < 16; j += 3) { const w = 2 + ((j + Math.floor(t * 3)) % 3); r(7 - (w >> 1) + Math.round(Math.sin(t * 2 + j) * 1), j, w, 1, j < 8 ? 33 : 32); }
        const k = Math.floor(t * 2 + tx) % 16; d(k, 0, 43);
      } else if ((tx % 7) === 3) { for (let j = 0; j < 10; j += 3) r(6 + Math.round(Math.sin(t * 2 + j)), j, 2, 1, 31); }
      break;
    }
    case 'spikes': {
      // B-side: the clock's escapement teeth, brass
      for (let i = 0; i < 4; i++) { const a = i * 4; R(g, x + a + 1, y + 8, 3, 8, 30); R(g, x + a + 2, y + 6, 1, 2, 32); R(g, x + a + 1, y + 9, 1, 6, 32); }
      r(0, 14, 16, 2, 1);
      break;
    }
    case 'bob': {
      // the pendulum's bob: a brass disc you stand on
      r(0, 0, 16, 5, 32); r(0, 0, 16, 1, 11); r(0, 1, 16, 1, 33); r(0, 4, 16, 1, 30); r(0, 5, 16, 1, 1);
      if (!n.l) { r(0, 0, 2, 5, 30); } if (!n.r) { r(14, 0, 2, 5, 31); }
      if (n.l && n.r) { R(g, x + 7, y - 60, 2, 60, 30); R(g, x + 7, y - 60, 1, 60, 32); E(g, x + 8, y + 3, 3, 2, 33); }
      break;
    }
    case 'works': {
      // B-side: the clock's oak frame and brass, sepia like an old print; rivets, the grain, a vignette edge
      r(0, 0, 16, 16, 31);
      for (let j = 0; j < 16; j += 3) r(0, j + (v & 1), 16, 1, 30);
      for (let j = 1; j < 16; j += 2) for (let i = j & 2 ? 0 : 1; i < 16; i += 2) if (((i + j + v) & 3) === 0) P(g, x + i, y + j, 24);
      r(0, 0, 16, 1, 32); r(0, 0, 1, 16, 32); r(15, 0, 1, 16, 24); r(0, 15, 16, 1, 24);
      for (const [a, b] of [[3, 3], [12, 3], [3, 12], [12, 12]]) { d(a, b, 33); d(a + 1, b + 1, 1); }
      if (!n.u) { r(0, 0, 16, 3, 32); r(0, 0, 16, 1, 10); r(0, 3, 16, 1, 30); r(0, 4, 16, 1, 1); for (let i = v; i < 16; i += 5) d(i, 1, 33); }
      break;
    }
    case 'shelf': {
      // B-side: the clockmaker's shelf, an oak plank on brass brackets
      r(0, 0, 16, 3, 32); r(0, 0, 16, 1, 10); r(0, 3, 16, 1, 30); r(0, 4, 16, 1, 1);
      for (let i = 2 + v; i < 16; i += 7) d(i, 1, 31);
      if (!n.l || !n.r) { const bx = n.l ? 11 : 3; r(bx, 4, 2, 5, 30); r(bx + (n.l ? -2 : 2), 4, 2, 2, 30); d(bx, 5, 33); }
      break;
    }
    case 'bump': case 'bump_used': {
      const used = name === 'bump_used';
      r(0, 0, 16, 16, 1); r(1, 1, 14, 14, used ? 14 : 31); r(1, 1, 14, 1, used ? 42 : 33); r(1, 14, 14, 1, used ? 13 : 30);
      if (!used) { E(g, x + 8, y + 8, 4, 4, 32); E(g, x + 8, y + 8, 2, 2, 11); r(8, 5, 1, 3, 1); r(8, 8, 3, 1, 1); }
      break;
    }
  }
}

/** The clock's platforms. The last half second before one goes dark it trembles and dims. */
function paintBeat(g: Ctx, name: string, x: number, y: number, t: number, n: Neighbors) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  const [k0, left, on] = beatState(name, t);
  // inside the Orloj (the B-side) the clock's figures are an old photograph too: sepia
  const old = k0.endsWith('Old'), k = old ? k0.slice(0, -3) : k0;
  const warn = on && left < 0.45, soon = !on && left < 0.35;
  const shake = warn && Math.floor(t * 30) % 2 ? 1 : 0;
  x += shake;
  if (k === 'apostle') {
    // a window above the dial: shutters closed, or open with an apostle standing on the sill
    if (!on) {
      r(1, -14, 14, 14, 1); r(2, -13, 12, 13, soon ? 31 : 30); r(7, -13, 2, 13, 1);
      for (let j = -11; j < 0; j += 3) { r(3, j, 4, 1, 24); r(9, j, 4, 1, 24); }
      r(0, 0, 16, 2, 2); r(0, 0, 16, 1, 3);
      return;
    }
    r(1, -14, 14, 14, 1); r(2, -13, 12, 13, 24);
    r(2, -13, 12, 1, 33); E(g, x + 8, y - 13, 5, 2, 33);
    // the figure: halo, robe in the colours of one of twelve
    const hue = old ? 30 : [26, 21, 34, 30, 14, 25][Math.abs(Math.round(x / 16)) % 6];
    if (n.l || !n.r) {
      const fx = n.l ? 0 : 6;
      E(g, x + fx + 4, y - 10, 3, 3, 10); E(g, x + fx + 4, y - 10, 2, 2, 11);
      r(fx + 3, -10, 3, 3, 9); r(fx + 2, -7, 5, 7, hue); r(fx + 2, -7, 1, 7, hue + 1); r(fx + 6, -6, 1, 5, 1);
    }
    r(0, 0, 16, 3, warn ? 31 : 32); r(0, 0, 16, 1, 11); r(0, 3, 16, 1, 1);
    if (!n.l) r(0, 0, 1, 3, 1); if (!n.r) r(15, 0, 1, 3, 1);
    return;
  }
  if (k === 'hour') {
    // a gilded hour plaque on the dial's ring; dark when the hand has passed
    const c0 = on ? (warn ? 32 : 33) : soon ? 31 : old ? 30 : 3, c1 = on ? 11 : soon ? 32 : old ? 31 : 4, c2 = on ? 31 : old ? 24 : 2;
    r(0, 0, 16, 4, c0); r(0, 0, 16, 1, c1); r(0, 4, 16, 1, 1); r(0, 3, 16, 1, c2);
    if (!n.l) { r(0, 0, 1, 5, 1); } if (!n.r) { r(15, 0, 1, 5, 1); }
    // a gothic numeral
    if (n.l) { r(-2, 1, 1, 2, on ? 24 : 1); r(1, 1, 1, 2, on ? 24 : 1); d(-1, 1, on ? 24 : 1); }
    if (on) { E(g, x + (n.l ? 0 : 16), y + 6, 3, 2, 10); d(n.l ? 0 : 16, 6, 11); }
    return;
  }
  if (k === 'shutA' || k === 'shutB' || k === 'cogA' || k === 'cogB') {
    // two sets of shutters (red with gold, teal with gold); dark, they fold away to a ghost outline
    const A = k === 'shutA' || k === 'cogA';
    const base = A ? 26 : 21, lite = A ? 27 : 22, dark = A ? 24 : 20;
    if (!on) {
      for (let i = 0; i < 16; i += 2) { d(i, 0, soon ? lite : dark); d(i + 1, 3, soon ? lite : dark); }
      if (!n.l) r(0, 0, 1, 4, dark); if (!n.r) r(15, 0, 1, 4, dark);
      return;
    }
    r(0, 0, 16, 5, warn ? dark : base); r(0, 0, 16, 1, warn ? base : 33); r(0, 1, 16, 1, lite);
    for (let i = 3; i < 16; i += 4) r(i, 2, 1, 3, dark);
    r(0, 5, 16, 1, 1);
    if (!n.l) { r(0, 0, 1, 6, 1); d(1, 1, 11); } if (!n.r) r(15, 0, 1, 6, 1);
    if (k.startsWith('cog')) { for (let i = 1; i < 16; i += 4) r(i, 5, 2, 2, dark); }
    return;
  }
  if (k === 'lantern') {
    // the lamplighter's lanterns: iron caps that light in a wave; you stand on the lit cap
    r(1, 0, 14, 3, 1); r(2, 0, 12, 2, on ? 2 : 1);
    if (on) {
      r(3, 3, 10, 7, 33); r(4, 4, 8, 5, 11); r(7, 3, 2, 7, 10); r(3, 10, 10, 1, 1);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + t; d(8 + Math.round(Math.cos(a) * 11), 6 + Math.round(Math.sin(a) * 7), warn ? 31 : 32); }
      r(0, 0, 16, 1, warn ? 31 : 11);
    } else { r(3, 3, 10, 7, soon ? 31 : 2); r(4, 4, 8, 5, soon ? 32 : 3); r(3, 10, 10, 1, 1); }
    if (!n.l) r(0, 0, 1, 3, 1); if (!n.r) r(15, 0, 1, 3, 1);
    return;
  }
}
