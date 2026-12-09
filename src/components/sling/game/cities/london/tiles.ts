// London tiles, painted in code. Light from the upper left. Materials: asphalt on a granite bridge deck,
// the Jubilee box's board-marked concrete, cream-and-maroon Tube platform tiling, ballast and sleepers,
// sooty Victorian tunnel brick, Portland stone, Cornish granite, wet shingle, the Bank's rusticated wall,
// Roman ragstone with tile courses; the bascule leaves and the Tube cars are drawn by their cells.
import type { Ctx, Neighbors } from '../../api';
import { R, P, L, hash } from '../../pix';

const leafSlope: Record<string, number> = {};
const leafPrev: Record<string, [number, number, number]> = {};

export function paintTile(g: Ctx, k: string, x: number, y: number, t: number, n: Neighbors) {
  const v = n.variant & 3;
  const r = (a: number, b: number, w: number, h: number, i: number) => R(g, x + a, y + b, w, h, i);
  const p = (a: number, b: number, i: number) => P(g, x + a, y + b, i);
  switch (k) {
    case 'road': {
      // granite deck under a strip of wet asphalt; a kerb line and a reflection streak on top
      r(0, 0, 16, 16, 14);
      if (!n.u) { r(0, 0, 16, 1, 1); r(0, 1, 16, 3, 2); r(0, 1, 16, 1, 15); r((v * 5) % 12, 2, 4, 1, 13); if ((x >> 4) % 3 === 0) r(2, 2, 3, 1, 9); r(0, 4, 16, 1, 43); r(0, 5, 16, 1, 42); }
      const o = n.u ? 0 : 6;
      for (let j = o; j < 16; j += 5) { r(0, j, 16, 1, 13); r(((j >> 2) % 2) * 8 + v, j, 1, 5, 13); }
      p(3 + v * 3, o + 2, 15); p(11 - v, o + 7, 16);
      if (!n.l) r(0, 0, 1, 16, 15); if (!n.r) r(15, 0, 1, 16, 12);
      return;
    }
    case 'concrete': {
      // board-marked concrete: horizontal shutter lines, tie holes in a grid
      r(0, 0, 16, 16, 42);
      for (let j = 0; j < 16; j += 4) r(0, j, 16, 1, j % 8 ? 16 : 15);
      p(4, 2, 14); p(12, 10, 14); p(4 + v, 10, 43); if (v === 2) r(9, 5, 1, 3, 16);
      if (!n.u) { r(0, 0, 16, 1, 1); r(0, 1, 16, 1, 43); }
      if (!n.l) r(0, 0, 1, 16, 43); if (!n.r) r(15, 0, 1, 16, 15);
      return;
    }
    case 'escDown': case 'escUp': {
      // escalator: steel steps along the diagonal, a black handrail, the bronze-lit balustrade beneath
      const down = k === 'escDown';
      for (let c = 0; c < 16; c++) {
        const s = down ? c : 15 - c;           // surface row at this column
        r(c, s, 1, 1, 1);
        r(c, s + 1, 1, 2, ((c + (down ? 0 : 1)) & 3) === 0 ? 16 : 43);
        r(c, s + 3, 1, Math.max(0, 15 - s - 2), 13);
        if (s + 5 < 16) r(c, s + 5, 1, 1, 31);
        if (s + 6 < 16) r(c, s + 6, 1, 1, 32);
      }
      for (let c = 0; c < 16; c += 4) { const s = down ? c : 15 - c; r(c, s + 1, 1, 2, 1); }
      return;
    }
    case 'platform': {
      if (!n.u) {
        // the edge: a white lip, the yellow line, cream tiles with maroon banding below
        r(0, 0, 16, 1, 1); r(0, 1, 16, 2, 43); r(0, 3, 16, 1, 33); r(0, 4, 16, 1, 42);
        r(0, 5, 16, 11, 10); r(0, 9, 16, 2, 25); r(0, 10, 16, 1, 24);
        for (let i = 0; i < 16; i += 4) { r(i, 5, 1, 4, 43); r(i + 2, 11, 1, 5, 43); }
        r(0, 15, 16, 1, 43);
      } else {
        r(0, 0, 16, 16, 10);
        for (let j = 0; j < 16; j += 4) { r(0, j, 16, 1, 43); r(((j >> 2) & 1) * 4 + 2, j, 1, 4, 43); r(((j >> 2) & 1) * 4 + 10, j, 1, 4, 43); }
        if (v === 1) r(5, 6, 2, 1, 9);
      }
      if (!n.l) r(0, 0, 1, 16, 9); if (!n.r) r(15, 0, 1, 16, 31);
      return;
    }
    case 'bed': {
      // ballast with a sleeper and two running rails
      r(0, 0, 16, 16, 2);
      for (let i = 0; i < 12; i++) { const h = hash(x + i * 7, y + i); p(Math.floor(h * 16), 4 + Math.floor(hash(i, x) * 12), h > 0.5 ? 44 : 3); }
      r(0, 2, 16, 3, 30); r(0, 2, 16, 1, 31); r(0, 0, 16, 2, 43); r(0, 0, 16, 1, 41);
      r(5, 3, 1, 1, 1);
      return;
    }
    case 'rail': {
      // the live (third) rail on its pots: a pale steel bar with a hum of blue light at the top
      r(2, 10, 3, 6, 18); r(11, 10, 3, 6, 18); r(2, 10, 3, 1, 41); r(11, 10, 3, 1, 41);
      r(0, 8, 16, 3, 16); r(0, 8, 16, 1, 41); r(0, 10, 16, 1, 15);
      const f = Math.floor(t * 12 + (x >> 4)) % 7;
      if (f < 2) { r(0, 7, 16, 1, 36); p((f * 9 + v * 3) % 16, 6, 37); }
      return;
    }
    case 'tunnel': {
      // sooty London stock brick in stretcher bond
      r(0, 0, 16, 16, 24);
      for (let j = 0; j < 16; j += 4) {
        r(0, j, 16, 1, 1);
        const off = (j >> 2) & 1 ? 4 : 0;
        for (let i = off; i < 16 + 8; i += 8) { r(i - 1, j, 1, 4, 1); }
        r(off + 1, j + 1, 5, 1, j % 8 ? 30 : 25);
      }
      if (v === 3) r(9, 9, 3, 2, 31);
      if (!n.d) { r(0, 15, 16, 1, 0); }
      return;
    }
    case 'portland': {
      // Portland stone ashlar: pale courses, soot in the joints, a lit top edge
      r(0, 0, 16, 16, 43);
      for (let j = 0; j < 16; j += 8) { r(0, j, 16, 1, 42); r(((j >> 3) + v) % 2 ? 4 : 11, j, 1, 8, 42); }
      r(1, 2, 3, 1, 18); r(9, 11, 4, 1, 18); p(13, 4, 16); p(5, 13, 16);
      if (!n.u) { r(0, 0, 16, 1, 1); r(0, 1, 16, 2, 11); r(0, 3, 16, 1, 18); }
      if (!n.l) r(0, 0, 1, 16, 18); if (!n.r) r(15, 0, 1, 16, 42);
      return;
    }
    case 'gallery': {
      // a balustrade's lead-capped top and its balusters
      r(0, 0, 16, 1, 1); r(0, 1, 16, 2, 43); r(0, 3, 16, 1, 42);
      for (let i = 1; i < 16; i += 3) { r(i, 4, 1, 5, 18); r(i, 6, 1, 1, 42); }
      r(0, 9, 16, 1, 42);
      return;
    }
    case 'granite': {
      // Cornish granite blocks, speckled
      r(0, 0, 16, 16, 15);
      for (let j = 0; j < 16; j += 8) { r(0, j, 16, 1, 13); r((j >> 3) % 2 ? 3 + v : 10 - v, j, 1, 8, 13); }
      for (let i = 0; i < 9; i++) { const h = hash(x + i, y - i * 3); p(Math.floor(h * 16), Math.floor(hash(i * 5, x + y) * 16), h > 0.6 ? 17 : 14); }
      if (!n.u) { r(0, 0, 16, 1, 1); r(0, 1, 16, 2, 18); r(0, 3, 16, 1, 16); }
      if (!n.l) r(0, 0, 1, 16, 17); if (!n.r) r(15, 0, 1, 16, 13);
      return;
    }
    case 'shingle': {
      r(0, 0, 16, 16, 30);
      for (let i = 0; i < 14; i++) { const h = hash(x * 3 + i, y + i * 11); r(Math.floor(h * 15), Math.floor(hash(i, y + x) * 15), 2, 1, [31, 42, 24, 32][i & 3]); }
      if (!n.u) { r(0, 0, 16, 1, 1); r(0, 1, 16, 2, 31); r(v * 3, 1, 4, 1, 16); p(12, 2, 43); }
      return;
    }
    case 'lampTop': {
      // the crown of a Westminster lamp standard: a gilded cap you can stand on
      r(2, 0, 12, 1, 1); r(3, 1, 10, 2, 33); r(3, 1, 10, 1, 11); r(4, 3, 8, 1, 31); r(7, 4, 2, 2, 1);
      return;
    }
    case 'busRoof': {
      r(0, 0, 16, 1, 1); r(0, 1, 16, 2, 26); r(0, 1, 16, 1, 27); if (!n.l) { r(0, 0, 2, 3, 1); } if (!n.r) r(14, 0, 2, 3, 1);
      return;
    }
    case 'walkway': {
      // the high walkway: a glass-floored steel box girder
      r(0, 0, 16, 1, 1); r(0, 1, 16, 2, 16); r(0, 1, 16, 1, 18); r(0, 3, 16, 3, 13);
      L(g, x, y + 4, x + 7, y + 8, 14); L(g, x + 8, y + 8, x + 15, y + 4, 14); r(0, 8, 16, 1, 1);
      if (((x >> 4) & 3) === 1) { r(4, 1, 6, 1, 23); }
      return;
    }
    case 'landing': {
      r(0, 0, 16, 1, 1); r(0, 1, 16, 2, 31); r(0, 1, 16, 1, 32); r(0, 3, 16, 1, 30); r(2, 4, 2, 3, 13); r(12, 4, 2, 3, 13);
      return;
    }
    case 'roman': case 'romanCrack': {
      // Kentish ragstone with red Roman tile courses; the crack is the only tell
      r(0, 0, 16, 16, 42);
      r(0, 5, 16, 2, 30); r(0, 5, 16, 1, 31); r(0, 13, 16, 2, 30);
      for (let i = 0; i < 6; i++) { const h = hash(x + i * 13, y); r(Math.floor(h * 13), i < 3 ? 1 + i : 8 + (i - 3), 3, 1, h > 0.5 ? 43 : 16); }
      if (!n.u && k === 'roman') { r(0, 0, 16, 1, 1); r(0, 1, 16, 1, 43); }
      if (k === 'romanCrack') { L(g, x + 6, y + 1, x + 9, y + 6, 1); L(g, x + 9, y + 6, x + 7, y + 11, 1); L(g, x + 7, y + 11, x + 10, y + 15, 1); r(0, 0, 1, 16, 44); }
      return;
    }
    case 'bank': {
      // Soane's blank rusticated wall: deep horizontal channels, no windows at all
      r(0, 0, 16, 16, 18);
      r(0, 6, 16, 2, 42); r(0, 14, 16, 2, 42); r(0, 7, 16, 1, 16); r(0, 15, 16, 1, 16);
      r(0, 0, 16, 1, 43); r(0, 8, 16, 1, 43);
      if (v === 1) p(11, 3, 42);
      return;
    }
    case 'water_top': case 'water': {
      // the Thames at night: dark, a moving lamp-lit glitter
      r(0, 0, 16, 16, 19);
      if (k === 'water_top') { r(0, 0, 16, 3, 0); const s = Math.floor(t * 6 + v * 3) % 16; r(0, 3, 16, 1, 22); r(s, 3, 4, 1, 23); r((s + 9) % 16, 5, 2, 1, 33); r(0, 4, 16, 1, 20); }
      const s2 = Math.floor(t * 3 + (x >> 4)) % 16; r(s2, 9, 3, 1, 20); r((s2 + 7) % 16, 13, 2, 1, 21);
      return;
    }
    case 'trainFloor': { r(0, 0, 16, 1, 2); return; }
    case 'carFloor': { r(0, 0, 16, 2, 30); r(0, 0, 16, 1, 32); return; }
    case 'carRoof': {
      // the Tower Subway's little cable car: a varnished box on the rope
      r(0, 0, 16, 2, 30); r(0, 0, 16, 1, 32); r(0, 2, 16, 34, 30);
      r(0, 2, 16, 1, 1); if (!n.l) r(0, 2, 1, 36, 1); if (!n.r) r(15, 2, 1, 36, 1);
      r(3, 6, 10, 8, 2); r(3, 6, 10, 1, 33); r(0, 34, 16, 2, 31);
      return;
    }
  }
  if (k.startsWith('leaf:')) { paintLeaf(g, k, x, y, t, n); return; }
  if (k.startsWith('train:')) { paintTrain(g, k, x, y, t, n); return; }
}

/** One cell of a bascule leaf: a slanted run of deck and girder through (x + 8, y) at the leaf's current slope. */
function paintLeaf(g: Ctx, k: string, x: number, y: number, t: number, n: Neighbors) {
  void t; void n;
  const [, id, is, ns, ds] = k.split(':'); const i = +is, cnt = +ns, dir = +ds;
  const prev = leafPrev[id];
  if (i > 0 && prev && prev[2] === i - 1 && x !== prev[0]) leafSlope[id] = (y - prev[1]) / (x - prev[0]);
  leafPrev[id] = [x, y, i];
  const s = leafSlope[id] ?? 0;
  for (let c = -1; c < 17; c++) {
    const top = Math.round(y + s * (c - 7.5));
    R(g, x + c, top, 1, 1, 1);
    R(g, x + c, top + 1, 1, 2, 2);                        // asphalt
    R(g, x + c, top + 3, 1, 1, 15);                       // kerb line
    R(g, x + c, top + 4, 1, 6, ((c + 16) % 8) < 1 ? 1 : 13); // the girder web
    R(g, x + c, top + 10, 1, 1, 1);
  }
  // lattice in the web
  for (let c = 0; c < 16; c += 4) { const a = Math.round(y + s * (c - 7.5)), b = Math.round(y + s * (c + 3 - 7.5)); L(g, x + c, a + 5, x + c + 3, b + 8, 12); }
  if ((i === cnt - 1 && dir > 0) || (i === cnt - 1 && dir < 0)) {
    // the tip: a red lamp (the bridge's warning light) and the leaf's end plate
    const ex = dir > 0 ? 15 : 0, ey = Math.round(y + s * (ex - 7.5));
    R(g, x + ex, ey, 1, 11, 1); R(g, x + (dir > 0 ? 14 : 1), ey - 3, 1, 3, 1); P(g, x + (dir > 0 ? 14 : 1), ey - 4, 38);
  }
  if (i === 0) { const hx = dir > 0 ? 0 : 15, hy = Math.round(y + s * (hx - 7.5)); R(g, x + hx - 2, hy + 2, 5, 5, 1); R(g, x + hx - 1, hy + 3, 3, 3, 33); }
}

/** One cell of a Tube car (the roof's platform draws it): white body, red doors, blue skirt, lit windows. */
function paintTrain(g: Ctx, k: string, x: number, y: number, t: number, n: Neighbors) {
  const h = +k.split(':')[2];          // roof to floor, px
  const r = (a: number, b: number, w: number, hh: number, i: number) => R(g, x + a, y + b, w, hh, i);
  const first = !n.l, last = !n.r;
  const l0 = first ? 2 : 0, w0 = 16 - l0 - (last ? 2 : 0);
  // roof: a pale curve, then the body
  r(l0, 0, w0, 1, 1); r(l0, 1, w0, 2, 42); r(l0, 1, w0, 1, 43);
  r(l0, 3, w0, h - 3, 41); r(l0, 3, w0, 1, 18);
  // windows, lit warm from inside, a door in red on every other cell
  const door = (x >> 4) % 2 === 0 && !first && !last;
  if (door) { r(3, 4, 10, h - 4, 38); r(3, 4, 10, 1, 25); r(7, 4, 2, h - 4, 25); r(4, 7, 3, 8, 11); r(9, 7, 3, 8, 11); }
  else { r(l0 + 2, 6, w0 - 4, 9, 1); r(l0 + 3, 7, w0 - 6, 7, 10); r(l0 + 3, 7, w0 - 6, 1, 11); P(g, x + l0 + 4 + ((Math.floor(t * 2) + (x >> 4)) % 5), y + 10, 30); }
  r(l0, h - 4, w0, 4, 14); r(l0, h - 4, w0, 1, 35);
  // floor line and the underframe down to the rails
  r(l0, h, w0, 2, 1); r(l0, h + 2, w0, 30, 2);
  if (first || last) { r(first ? 3 : 7, h + 22, 7, 7, 1); r(first ? 4 : 8, h + 23, 5, 5, 13); }
  else r(0, h + 10, 16, 2, 13);
  if (first) { r(0, 3, 2, h - 3, 18); r(0, 1, 2, 2, 1); r(1, 8, 1, 3, 33); }
  if (last) { r(14, 3, 2, h - 3, 18); r(14, 1, 2, 2, 1); r(14, 8, 1, 3, 38); }
  r(l0, 3, 1, h - 3, 43);
}
