// College Park's tileset, painted pixel by pixel in sample 03's palette. Light from the upper left: lit
// tops and left edges, shadowed right sides. Every tile paints inside its own 16x16 cell; anything bigger
// (billboard faces, the tank's lettering, Testudo) is a decor in decor.ts.
import type { Ctx, Neighbors, TileRule } from '../../api';
import { R, P, L, E, poly, hash } from '../../pix';

export const LEGEND: Record<string, TileRule> = {
  S: { solid: 'full', tile: 'walk' },        // Route 1's sidewalk
  A: { solid: 'full', tile: 'road' },        // asphalt
  L: { solid: 'full', tile: 'lawn' },        // campus lawn
  D: { solid: 'full', tile: 'earth' },       // trench bottoms, banks, the creek's stone
  B: { solid: 'full', tile: 'brick' },       // Georgian red brick
  O: { solid: 'full', tile: 'window' },      // brick with a lit sash window
  M: { solid: 'full', tile: 'marble' },      // steps, plinths
  P: { solid: 'full', tile: 'platform' },    // the Purple Line platform
  f: { solid: 'full', tile: 'planter' },     // Route 1's median
  H: { solid: 'full', tile: 'tank' },        // the water tower's tank
  '1': { solid: 'full', tile: 'tank_M' }, '2': { solid: 'full', tile: 'tank_A' }, '3': { solid: 'full', tile: 'tank_R' },
  '4': { solid: 'full', tile: 'tank_Y' }, '5': { solid: 'full', tile: 'tank_L' }, '6': { solid: 'full', tile: 'tank_A' },
  '7': { solid: 'full', tile: 'tank_N' }, '8': { solid: 'full', tile: 'tank_D' },   // MARYLAND, a letter a tile
  U: { solid: 'full', tile: 'arch' },
  V: { solid: 'full', tile: 'belfry', animated: true },
  C: { solid: 'full', tile: 'clock', animated: true },     // the chapel tower's clock
  F: { solid: 'none', tile: 'fake' },        // a fake wall
  k: { solid: 'none', tile: 'interior', animated: true },  // TerpZone      // the belfry's louvred openings, the bell inside        // the chapel's arched windows
  W: { solid: 'full', tile: 'steeple' },     // white clapboard
  Z: { solid: 'full', tile: 'slate' },       // the chapel roof
  '/': { solid: 'slopeR', tile: 'slate_r' },
  '\\': { solid: 'slopeL', tile: 'slate_l' },
  Q: { solid: 'full', tile: 'tunnel' },      // the steam tunnels
  a: { solid: 'bouncy', tile: 'awning' },
  b: { solid: 'oneway', tile: 'shelter' },
  n: { solid: 'oneway', tile: 'billboard' },
  m: { solid: 'oneway', tile: 'mast' },
  c: { solid: 'oneway', tile: 'canopy' },
  h: { solid: 'oneway', tile: 'catwalk' },
  l: { solid: 'oneway', tile: 'cornice' },
  e: { solid: 'oneway', tile: 'leaves' },
  g: { solid: 'oneway', tile: 'grate' },
  '|': { solid: 'climb', tile: 'ladder' },
  p: { solid: 'hazard', tile: 'pipe', animated: true },
  I: { solid: 'none', tile: 'post' },
  x: { solid: 'none', tile: 'leg' },
  t: { solid: 'none', tile: 'trunk' },
  Y: { solid: 'none', tile: 'spire' },
  v: { solid: 'none', tile: 'barrel' },
};

// 5x7 capitals for the tank's MARYLAND, painted 2x tall (10x14 would crowd; these are 5 wide, 7 tall, x1.5 by rows)
const GLYPH: Record<string, string[]> = {
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
};

type Rf = (a: number, b: number, w: number, h: number, i: number) => void;

/** Sub-ground under a surface: dark fill with a few stones, deterministic per pixel block. */
function under(r: Rf, x: number, y: number, base: number, dark: number, lite: number) {
  r(0, 0, 16, 16, base);
  for (let k = 0; k < 5; k++) {
    const u = hash(x + k * 7, y + k * 13), v = hash(y + k * 5, x + k * 3);
    const sx = Math.floor(u * 14), sy = Math.floor(v * 14), w = 2 + (k & 1);
    r(sx, sy, w, 2, dark); r(sx, sy, w - 1, 1, lite);
  }
}

export function paintTile(g: Ctx, name: string, x: number, y: number, t: number, nb: Neighbors) {
  const v = nb.variant & 3;
  const r: Rf = (a, b, w, h, i) => R(g, x + a, y + b, w, h, i);
  const p = (a: number, b: number, i: number) => P(g, x + a, y + b, i);
  const hx = (a: number, b: number) => hash(Math.floor(x / 16) * 16 + a, Math.floor(y / 16) * 16 + b);

  switch (name) {
    case 'walk': {               // concrete slabs: a lit top, the curb's face, dark subgrade below
      if (nb.u) { under(r, x, y, 13, 12, 14); return; }
      r(0, 0, 16, 1, 18); r(0, 1, 16, 2, 17); r(0, 3, 16, 1, 16); r(0, 4, 16, 1, 14);
      r(0, 5, 16, 11, 15); r(0, 14, 16, 2, 14);
      for (let k = 0; k < 4; k++) p(Math.floor(hx(k, 1) * 16), 6 + Math.floor(hx(1, k) * 7), 14);
      if (v === 0 || v === 2) { r(0, 1, 1, 3, 15); r(0, 5, 1, 9, 13); }           // expansion joints every few slabs
      if (v === 3) { L(g, x + 5, y + 1, x + 8, y + 3, 15); L(g, x + 8, y + 3, x + 11, y + 2, 15); }   // a crack
      if (v === 1) { r(9, 1, 3, 1, 18); }
      if (!nb.l) { r(0, 0, 1, 16, 17); }
      if (!nb.r) { r(15, 1, 1, 15, 13); }
      return;
    }
    case 'road': {               // asphalt with aggregate; the lanes' markings are on the conveyors
      if (nb.u) { under(r, x, y, 45, 1, 2); return; }
      r(0, 0, 16, 1, 15); r(0, 1, 16, 3, 13); r(0, 4, 16, 12, 2);
      for (let k = 0; k < 7; k++) p(Math.floor(hx(k, 3) * 16), 1 + Math.floor(hx(3, k) * 14), k & 1 ? 2 : 13);
      if (v === 1) r(3, 2, 6, 1, 3);
      if (!nb.l) r(0, 0, 1, 16, 15);
      if (!nb.r) r(15, 0, 1, 16, 1);
      return;
    }
    case 'lawn': case 'earth': {
      const lawn = name === 'lawn';
      if (nb.u) {                // deep earth: dark and quiet, a few stones and roots
        r(0, 0, 16, 16, 2);
        for (let k = 0; k < 3; k++) { const sx = Math.floor(hx(k, 5) * 13), sy = Math.floor(hx(5, k) * 13); r(sx, sy, 3, 2, 44); r(sx, sy, 2, 1, 5); }
        const a = Math.floor(hx(1, 9) * 12); L(g, x + a, y + 2, x + a + 3, y + 5, 24);
        if (!nb.l) r(0, 0, 1, 16, 44); if (!nb.r) r(15, 0, 1, 16, 1); return;
      }
      r(0, 0, 16, 10, 30); r(0, 10, 16, 3, 24); r(0, 13, 16, 3, 2);
      for (let k = 0; k < 3; k++) { const sx = Math.floor(hx(k, 5) * 13), sy = 7 + Math.floor(hx(5, k) * 5); r(sx, sy, 3, 2, 24); r(sx, sy, 2, 1, 31); }
      for (let i = 0; i < 16; i += 2) p(i + ((i >> 1) & 1), 10, 30);
      if (lawn) {
        r(0, 2, 16, 4, 20); r(0, 6, 16, 1, 19);
        for (let i = 0; i < 16; i++) {               // blades of three heights, tips lit
          const h = 1 + Math.floor(hx(i, 0) * 3);
          r(i, 2 - h + 1, 1, h, 21); if (h > 1 && (i + v) % 3 === 0) p(i, 2 - h + 1, 22);
        }
        p(2 + v * 3, 3, 22); p(9 + v, 4, 21); p(12 - v, 3, 23);
        if (v === 2) { p(5, 1, 41); p(4, 2, 21); }    // a clover flower
        if (!nb.l) { r(0, 2, 1, 5, 21); r(0, 7, 1, 9, 31); }
        if (!nb.r) { r(15, 3, 1, 4, 19); r(15, 7, 1, 9, 24); }
      } else {
        r(0, 0, 16, 2, 31); r(0, 0, 16, 1, 32); r(0, 2, 16, 1, 24);
        p(3 + v * 2, 0, 21); p(4 + v * 2, 0, 21); p(11 - v, 1, 21);
        if (!nb.l) r(0, 0, 1, 16, 31);
        if (!nb.r) r(15, 0, 1, 16, 24);
      }
      return;
    }
    case 'brick': case 'window': case 'solid': {
      // running bond: courses 4 px (3 brick + 1 mortar), bricks 8 wide, staggered
      r(0, 0, 16, 16, 44);
      for (let j = 0; j < 4; j++) {
        const off = (j + (Math.floor(y / 16) & 1)) % 2 ? 4 : 0;
        for (let i = -1; i < 2; i++) {
          const bx = i * 8 + off, c = [25, 26, 25, 30][Math.floor(hx(i + 2, j) * 4)];
          const a = Math.max(0, bx), b = Math.min(16, bx + 7);
          if (b > a) { r(a, j * 4, b - a, 3, c); if (bx >= 0) p(bx, j * 4, c === 30 ? 31 : 27); }
        }
      }
      if (name === 'window') {
        r(3, 1, 10, 1, 42); r(4, 0, 8, 1, 43);                   // the lintel and its keystone
        r(7, 0, 2, 2, 41);
        r(4, 2, 8, 12, 43); r(5, 3, 6, 10, v === 3 ? 13 : 32);    // white sash, warm glass (one in four dark)
        if (v !== 3) { r(5, 3, 6, 4, 33); r(5, 3, 2, 2, 11); p(10, 12, 30); }
        else { r(5, 3, 2, 3, 14); }
        r(7, 3, 2, 10, 43); r(5, 7, 6, 1, 43);                    // mullions
        r(3, 14, 10, 1, 41); r(3, 15, 10, 1, 42);                 // the sill
      }
      if (!nb.u) { r(0, 0, 16, 1, 41); r(0, 1, 16, 2, 43); r(0, 3, 16, 1, 18); r(0, 4, 16, 1, 24); }   // limestone coping
      if (!nb.l) r(0, nb.u ? 0 : 1, 1, 16, 27);
      if (!nb.r) r(15, nb.u ? 0 : 1, 1, 16, 24);
      if (!nb.d) { r(0, 13, 16, 3, 18); r(0, 13, 16, 1, 43); r(0, 15, 16, 1, 16); }   // a granite water table
      return;
    }
    case 'marble': {            // white marble blocks: steps and plinths
      r(0, 0, 16, 16, 43);
      const off = (Math.floor(y / 16) & 1) ? 8 : 3;
      r(0, 7, 16, 1, 42); r(off, 0, 1, 7, 42); r((off + 6) % 16, 8, 1, 8, 42);
      r(0, 8, 16, 1, 18); r(1 + v * 2, 2, 3, 1, 18); r(9, 11, 3, 1, 18);
      if (!nb.u) { r(0, 0, 16, 1, 41); r(0, 1, 16, 1, 41); r(0, 2, 16, 1, 43); r(0, 3, 16, 1, 18); }
      if (!nb.l) r(0, 0, 1, 16, 41);
      if (!nb.r) { r(15, 0, 1, 16, 42); r(14, 1, 1, 15, 18); }
      if (!nb.d) r(0, 15, 16, 1, 16);
      return;
    }
    case 'platform': {          // the station platform: yellow tactile strip, concrete, a recessed face
      if (nb.u) { r(0, 0, 16, 16, 14); r(0, 0, 16, 2, 13); r(v * 4, 6, 1, 10, 13); for (let k = 0; k < 3; k++) p(Math.floor(hx(k, 2) * 16), 4 + Math.floor(hx(2, k) * 10), 15); if (!nb.l) r(0, 0, 1, 16, 15); if (!nb.r) r(15, 0, 1, 16, 12); return; }
      r(0, 0, 16, 1, 11); r(0, 1, 16, 3, 33);
      for (let i = 1; i < 16; i += 3) { p(i, 2, 32); }
      r(0, 4, 16, 1, 32); r(0, 5, 16, 3, 17); r(0, 8, 16, 1, 16);
      r(0, 9, 16, 7, 15); r(0, 9, 16, 1, 13); r(0, 15, 16, 1, 14);
      if (v === 0) { r(0, 5, 1, 11, 16); }
      if (!nb.l) { r(0, 0, 1, 16, 18); }
      if (!nb.r) { r(15, 1, 1, 15, 13); }
      return;
    }
    case 'planter': {           // the median: a granite curb with shrubs and winter pansies
      if (nb.u) { under(r, x, y, 45, 1, 2); return; }
      r(0, 9, 16, 7, 16); r(0, 9, 16, 1, 18); r(0, 15, 16, 1, 14); r(0, 10, 1, 6, 17);
      r(0, 6, 16, 3, 30); r(0, 6, 16, 1, 24);
      E(g, x + 4 + v, y + 5, 4, 3, 20); E(g, x + 11, y + 4, 4, 4, 20); E(g, x + 3 + v, y + 4, 2, 2, 21); E(g, x + 10, y + 3, 2, 2, 21);
      p(3, 3, 22); p(10, 2, 22); p(6 + v, 6, 36); p(13, 5, 37); p(8, 7, 41); p(1, 7, 36);
      if (!nb.r) r(15, 9, 1, 7, 14);
      return;
    }
    case 'tank_M': case 'tank_A': case 'tank_R': case 'tank_Y': case 'tank_L': case 'tank_N': case 'tank_D': {
      paintTile(g, 'tank', x, y, t, nb);
      const gl = GLYPH[name.slice(5)];
      gl.forEach((row, j) => { for (let i = 0; i < 5; i++) if (row[i] === '1') { r(4 + i * 2, 1 + j * 2, 2, 2, 25); } });
      gl.forEach((row, j) => { for (let i = 0; i < 5; i++) if (row[i] === '1') { p(4 + i * 2, 1 + j * 2, 26); } });
      return;
    }
    case 'belfry': {            // an arched opening across the two belfry columns, louvres, the bell glinting
      paintTile(g, 'steeple', x, y, t, nb);
      const left = !nb.l, top = !nb.u;
      const ox = left ? 6 : -10;                       // the opening spans both tiles, centred on their seam
      for (let j = 0; j < 16; j++) {
        const yy = top ? j : j + 16;
        const half = yy < 6 ? Math.round(Math.sqrt(Math.max(0, 36 - (6 - yy) * (6 - yy)))) : 6;
        for (let i = -half; i < half; i++) { const a = ox + 10 + i; if (a >= 0 && a < 16) P(g, x + a, y + j, yy > 5 && (yy % 3 === 0) ? 14 : 1); }
      }
      if (top) { const sw = Math.round(Math.sin(t * 1.3) * 1); for (let i = -3; i <= 3; i++) { const a = ox + 10 + i + sw; if (a >= 0 && a < 16) { R(g, x + a, y + 9 + Math.abs(i) * 0, 1, 6 - Math.max(0, Math.abs(i) - 1), Math.abs(i) < 2 ? 32 : 30); } } const k = ox + 10 + sw - 1; if (k >= 0 && k < 16) P(g, x + k, y + 10, 33); }
      if (!top) { r(0, 14, 16, 2, 43); }
      return;
    }
    case 'arch': {              // brick with a tall arched window, glowing amber and rose inside
      paintTile(g, 'brick', x, y, t, nb);
      r(4, 3, 8, 13, 43); r(5, 2, 6, 1, 43); r(6, 1, 4, 1, 43);
      r(5, 4, 6, 12, 32); r(6, 3, 4, 1, 32);
      r(5, 4, 3, 5, 33); r(8, 9, 3, 5, 28); r(5, 9, 3, 6, 27); r(8, 4, 3, 5, 9); r(6, 3, 2, 1, 11);
      r(7, 3, 2, 13, 30); r(5, 9, 6, 1, 30);
      r(3, 15, 10, 1, 41);
      return;
    }
    case 'valve': case 'valve_off': {   // the B-side's steam grates: solid while the valve is shut, a ghost when open
      if (name === 'valve') { r(0, 0, 16, 1, 18); r(0, 1, 16, 3, 15); for (let i = 1; i < 16; i += 3) r(i, 1, 1, 3, 12); r(0, 4, 16, 1, 1); r(0, 0, 1, 5, 17); }
      else { for (let i = 0; i < 16; i += 2) p(i, 2, 14); const k = Math.floor(t * 12) % 4; r(3 + k, -2 - k, 2, 2, 42); r(10 - k, -4 - k, 2, 2, 43); }
      return;
    }
    case 'tank': {              // the water tower's tank: white steel plates, rounded by shading
      r(0, 0, 16, 16, 18);
      r(0, 0, 1, 16, 16); r(8, 0, 1, 16, 17);                          // plate seams
      for (let j = 3; j < 16; j += 6) p(4, j, 17), p(12, j + 2, 17);    // rivets
      if (!nb.l) { r(0, 0, 5, 16, 41); r(5, 0, 2, 16, 18); r(0, 0, 1, 16, 1); }
      if (!nb.r) { r(9, 0, 7, 16, 17); r(12, 0, 4, 16, 16); r(15, 0, 1, 16, 1); }
      if (!nb.u) { r(0, 0, 16, 1, 1); r(0, 1, 16, 2, 41); r(0, 3, 16, 1, 17); }
      if (!nb.d) { r(0, 12, 16, 2, 16); r(0, 14, 16, 1, 15); r(0, 15, 16, 1, 1); }
      return;
    }
    case 'steeple': case 'clock': {   // white clapboard in the blue hour: lit left, cool right, corner pilasters
      r(0, 0, 16, 16, 43);
      for (let j = 2; j < 16; j += 3) { r(0, j, 16, 1, 42); r(0, j + 1, 16, 1, 18); }
      if (!nb.l) { r(0, 0, 3, 16, 41); r(3, 0, 1, 16, 42); }
      if (!nb.r) { r(10, 0, 6, 16, 42); for (let j = 2; j < 16; j += 3) r(10, j, 6, 1, 16); r(12, 0, 3, 16, 18); r(15, 0, 1, 16, 15); }
      if (!nb.u) { r(0, 0, 16, 1, 41); r(0, 1, 16, 2, 43); r(0, 3, 16, 1, 15); }
      if (name === 'clock') {
        E(g, x + 8, y + 8, 6, 6, 1); E(g, x + 8, y + 8, 5, 5, 41); E(g, x + 9, y + 9, 4, 4, 18); E(g, x + 8, y + 8, 4, 4, 41);
        for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; if (k % 3 === 0) P(g, Math.round(x + 8 + Math.cos(a) * 4), Math.round(y + 8 + Math.sin(a) * 4), 1); }
        const m = t * 0.4, hh = t * 0.04;
        L(g, x + 8, y + 8, Math.round(x + 8 + Math.sin(m) * 3), Math.round(y + 8 - Math.cos(m) * 3), 1);
        L(g, x + 8, y + 8, Math.round(x + 8 + Math.sin(hh) * 2), Math.round(y + 8 - Math.cos(hh) * 2), 1);
      }
      return;
    }
    case 'fake': {              // brick with a hairline crack: walk through it
      paintTile(g, 'brick', x, y, t, { ...nb, u: true });
      L(g, x + 9, y + 1, x + 7, y + 6, 44); L(g, x + 7, y + 6, x + 10, y + 11, 44); P(g, x + 8, y + 3, 24);
      return;
    }
    case 'interior': {          // TerpZone, Stamp's basement arcade: from outside, just Stamp's brick with a faint glow
      paintTile(g, 'brick', x, y, t, { ...nb, u: true, d: true });
      if (Math.floor(t * 2 + x) % 4 === 0) p(7 + v, 9, 34);
      return;
      r(0, 0, 16, 16, 45);
      r(0, 0, 16, 2, 1); for (let i = 1; i < 16; i += 5) r(i, 2, 2, 1, 34);
      if (v & 1) {               // an arcade cabinet
        r(3, 3, 10, 13, 1); r(4, 4, 8, 6, 35); r(5, 5, 6, 4, Math.floor(t * 3 + x) % 2 ? 36 : 37); r(4, 11, 8, 2, 25); p(6, 12, 33); p(9, 12, 27);
      } else {                   // a pinball glow and a poster
        r(2, 4, 5, 7, 34); r(3, 5, 3, 2, 33); r(9, 8, 6, 8, 1); r(10, 9, 4, 2, 27); p(11, 12, 33);
      }
      r(0, 15, 16, 1, 24);
      return;
    }
    case 'slate': case 'slate_r': case 'slate_l': {
      // dark slate shingles in staggered rows; slopes are triangles with a lit copper ridge on the diagonal
      const inside = (i: number, j: number) => name === 'slate' || (name === 'slate_r' ? i + j >= 15 : j >= i);
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
        if (!inside(i, j)) continue;
        const row = Math.floor(j / 3), off = row % 2 ? 2 : 0;
        let c = (j % 3 === 2) ? 12 : ((i + off) % 4 === 0 ? 12 : 13);
        if (j % 3 === 0 && (i + off) % 4 === 1) c = 14;
        P(g, x + i, y + j, c);
      }
      if (name === 'slate_r') for (let i = 0; i < 16; i++) { P(g, x + i, y + 15 - i, 32); P(g, x + i, y + 16 - i, 30); if (i < 15) P(g, x + i + 1, y + 15 - i, 14); }
      if (name === 'slate_l') for (let i = 0; i < 16; i++) { P(g, x + i, y + i, 31); if (i < 15) P(g, x + i, y + i + 1, 30); }
      if (name === 'slate' && !nb.u) { r(0, 0, 16, 1, 32); r(0, 1, 16, 1, 30); }
      return;
    }
    case 'tunnel': {            // the steam tunnels: stained concrete
      r(0, 0, 16, 16, 12); r(0, 0, 16, 1, 13);
      if (v & 1) r(0, 8, 16, 1, 45);
      for (let k = 0; k < 3; k++) p(Math.floor(hx(k, 4) * 16), Math.floor(hx(4, k) * 16), 13);
      if (v === 2) { r(5, 0, 1, 7, 30); r(6, 2, 1, 4, 24); }
      if (!nb.u) { r(0, 0, 16, 1, 15); r(0, 1, 16, 1, 14); }
      if (!nb.d) r(0, 15, 16, 1, 45);
      return;
    }
    case 'pipe': {              // hot steam pipes, insulated, the joints glowing
      r(0, 0, 16, 16, 12);
      const glow = 0.5 + 0.5 * Math.sin(t * 3 + x * 0.1);
      for (const py of [2, 9]) {
        r(0, py, 16, 5, 42); r(0, py, 16, 1, 43); r(0, py + 4, 16, 1, 44);
        const jx = (v * 4 + py) % 16; r(jx, py - 1, 3, 7, 30); r(jx, py - 1, 3, 1, glow > 0.5 ? 33 : 32);
        r(jx + 1, py + 1, 1, 3, glow > 0.6 ? 9 : 32);
      }
      return;
    }
    case 'awning': {            // a striped storefront awning (bouncy): frame, sloped fabric, a scalloped valance
      const cols = v & 1 ? [26, 41] : [24, 43];
      r(0, 0, 16, 1, 1); r(0, 1, 16, 1, 15);
      for (let i = 0; i < 16; i++) {
        const c = cols[Math.floor(i / 4) % 2], shade = c === 41 ? 18 : c === 43 ? 42 : 25;
        r(i, 2, 1, 6, c); r(i, 8, 1, 2, shade);
        const sc = (i % 4 === 0 || i % 4 === 3) ? 1 : 2;
        r(i, 10, 1, sc, c === 41 || c === 43 ? 42 : 24);
      }
      r(0, 2, 16, 1, 41);
      if (!nb.l) { r(0, 1, 1, 11, 1); }
      if (!nb.r) { r(15, 1, 1, 11, 1); }
      return;
    }
    case 'shelter': {           // a bus shelter's roof
      r(0, 0, 16, 1, 18); r(0, 1, 16, 2, 16); r(0, 3, 16, 1, 13); r(0, 4, 16, 1, 1);
      if (!nb.l) r(0, 0, 2, 5, 15);
      if (!nb.r) r(14, 0, 2, 5, 14);
      return;
    }
    case 'billboard': {         // a catwalk on top, the frame below (the face itself is a decor)
      r(0, 0, 16, 1, 18); r(0, 1, 16, 2, 15); r(0, 3, 16, 1, 1);
      for (let i = 2; i < 16; i += 7) { r(i, 4, 1, 2, 14); p(i, 6, 11); }   // lamp arms
      return;
    }
    case 'mast': {              // a traffic signal's mast arm
      r(0, 1, 16, 1, 17); r(0, 2, 16, 2, 15); r(0, 4, 16, 1, 13);
      p(v * 4 + 2, 3, 13);
      return;
    }
    case 'canopy': {            // the Purple Line station canopy: lavender fascia, down-lights
      r(0, 0, 16, 1, 37); r(0, 1, 16, 3, 35); r(0, 4, 16, 1, 34); r(0, 5, 16, 1, 1);
      p(4, 6, 11); p(12, 6, 11); r(3, 6, 3, 1, 10);
      if (v === 1) r(5, 2, 6, 1, 36);
      if (!nb.l) r(0, 0, 1, 6, 36);
      if (!nb.r) r(15, 0, 1, 6, 34);
      return;
    }
    case 'catwalk': {           // grating with a truss bracket under it
      r(0, 0, 16, 1, 41); r(0, 1, 16, 2, 16);
      for (let i = 1; i < 16; i += 3) p(i, 2, 13);
      r(0, 3, 16, 1, 1);
      L(g, x + 1, y + 4, x + 7, y + 9, 15); L(g, x + 15, y + 4, x + 9, y + 9, 15);
      return;
    }
    case 'cornice': {           // white wooden cornice with dentils
      r(0, 0, 16, 1, 41); r(0, 1, 16, 2, 43); r(0, 3, 16, 1, 16);
      for (let i = 0; i < 16; i += 3) r(i, 4, 2, 2, 41);
      r(0, 6, 16, 1, 13);
      if (!nb.l) r(0, 0, 1, 6, 41);
      if (!nb.r) r(15, 0, 1, 7, 15);
      return;
    }
    case 'leaves': {            // an elm's crown in late autumn: gold and rust clumps, lit from the left
      const blobs: [number, number, number, number][] = [[3, 5, 5, 4], [10, 4, 6, 5], [6, 9, 6, 4], [13, 9, 4, 4]];
      for (const [bx, by, bw, bh] of blobs) {
        if (!nb.l && bx < 5) continue;
        E(g, x + bx, y + by, bw, bh, 24);
        E(g, x + bx - 1, y + by - 1, bw - 1, bh - 1, 30);
        E(g, x + bx - 2, y + by - 2, Math.max(1, bw - 3), Math.max(1, bh - 2), 31);
        p(bx - 3, by - 3, 32);
      }
      if (!nb.l) { E(g, x + 9, y + 7, 7, 6, 24); E(g, x + 8, y + 6, 6, 5, 30); E(g, x + 7, y + 4, 4, 3, 31); p(6, 2, 33); }
      r(0, 0, 16, 1, 31); r(1, 0, 3, 1, 32); r(9, 0, 4, 1, 33);   // the walkable top reads as a lit rim
      for (let k = 0; k < 4; k++) p(Math.floor(hx(k, 7) * 15), 2 + Math.floor(hx(7, k) * 12), k & 1 ? 33 : 24);
      return;
    }
    case 'grate': {
      r(0, 0, 16, 1, 17); r(0, 1, 16, 2, 15);
      for (let i = 0; i < 16; i += 2) p(i, 1, 13);
      r(0, 3, 16, 1, 1);
      return;
    }
    case 'ladder': {
      r(3, 0, 2, 16, 15); r(3, 0, 1, 16, 17); r(11, 0, 2, 16, 15); r(11, 0, 1, 16, 17);
      for (let j = 2; j < 16; j += 4) { r(5, j, 6, 1, 16); r(5, j + 1, 6, 1, 13); }
      return;
    }
    case 'post': {
      r(7, 0, 2, 16, 15); r(7, 0, 1, 16, 17);
      return;
    }
    case 'leg': {               // the tower's leg: a riveted steel column
      r(6, 0, 4, 16, 16); r(6, 0, 1, 16, 18); r(9, 0, 1, 16, 14);
      p(7, 4, 14); p(7, 12, 14);
      if (!nb.u) { r(5, 0, 6, 2, 17); }
      if (!nb.d) { r(4, 13, 8, 3, 15); r(4, 13, 8, 1, 17); }
      return;
    }
    case 'trunk': {
      r(5, 0, 6, 16, 30); r(5, 0, 2, 16, 31); r(10, 0, 1, 16, 24);
      for (let j = 2; j < 16; j += 5) { p(8, j + v, 24); p(6, j + 2, 32); }
      if (!nb.u) { L(g, x + 6, y + 3, x + 1, y, 30, 2); L(g, x + 10, y + 4, x + 15, y, 30, 2); }
      if (!nb.d) { r(3, 14, 10, 2, 30); r(3, 14, 3, 1, 31); }
      return;
    }
    case 'spire': {             // the white spire, a cone over its two columns and three rows
      const row = ((y >> 4) & 1) ? 0 : 1, left = ((x >> 4) & 1) === 1;   // 'none' tiles neighbour the air, so place by parity (rows 1-2, columns 173-174)
      for (let j = 0; j < 16; j++) {
        const h = row * 16 + j, w = Math.max(1, Math.round((h / 31) * 13));
        if (left) { r(16 - w, j, w, 1, 41); p(16 - w, j, 43); }
        else { r(0, j, w, 1, 18); p(w - 1, j, 16); }
      }
      if (row === 1) { if (left) { r(1, 13, 15, 3, 43); r(1, 15, 15, 1, 18); } else { r(0, 13, 15, 3, 16); r(0, 15, 15, 1, 15); } }
      return;
    }
    case 'barrel': {            // an orange construction drum with reflective bands and a flasher
      r(4, 5, 8, 11, 32); r(4, 5, 2, 11, 33); r(10, 5, 2, 11, 30);
      r(4, 7, 8, 2, 41); r(4, 11, 8, 2, 41); r(10, 7, 2, 2, 18); r(10, 11, 2, 2, 18);
      r(5, 4, 6, 1, 30); r(3, 15, 10, 1, 1);
      r(7, 2, 2, 2, Math.floor(t * 2 + v) % 2 ? 33 : 30);
      return;
    }
    // shared tiles the engine asks for
    case 'water_top': case 'water': {   // the creek and the trench: murky teal with sodium glints
      const top = name === 'water_top';
      if (top) {
        r(0, 3, 16, 13, 20); r(0, 3, 16, 1, 22);
        for (let i = 0; i < 16; i++) { const w = Math.sin((x + i) * 0.35 + t * 2.4); if (w > 0.55) p(i, 3 + (w > 0.85 ? -1 : 0), 23); }
        const gx = Math.floor(((x * 0.7 + t * 9) % 32 + 32) % 32); if (gx < 14) r(gx, 6, 3, 1, 33);
        r(0, 4, 16, 1, 21);
      } else {
        r(0, 0, 16, 16, 19);
        for (let j = 2; j < 16; j += 5) { const o = Math.floor(((t * 6 + j * 3 + x * 0.25) % 16 + 16) % 16); r(o, j, 5, 1, 20); }
      }
      return;
    }
    case 'spikes': {            // rebar with safety caps
      r(0, 15, 16, 1, 30);
      for (let i = 2; i < 16; i += 5) { r(i, 5, 2, 10, 15); r(i, 5, 1, 10, 17); r(i - 1, 3, 4, 3, 32); r(i - 1, 3, 4, 1, 33); }
      return;
    }
    case 'ledge': {             // the Campus Creek footbridge: planks, a low rail
      r(0, 0, 16, 1, 32); r(0, 1, 16, 2, 31); r(0, 3, 16, 1, 30); r(0, 4, 16, 1, 1);
      for (let i = v * 2; i < 16; i += 6) p(i, 1, 30);
      r(0, -5, 16, 1, 15); r(v === 0 ? 2 : 10, -5, 1, 5, 15);
      L(g, x + 4, y + 5, x + 8, y + 9, 13); L(g, x + 12, y + 5, x + 8, y + 9, 13);
      return;
    }
    case 'bump': case 'bump_used': {   // an amber block with the turtle-shell hex and a "?"
      const used = name === 'bump_used';
      r(0, 0, 16, 16, 1);
      r(1, 1, 14, 14, used ? 30 : 32); r(1, 1, 14, 1, used ? 31 : 11); r(1, 1, 1, 14, used ? 31 : 33);
      r(14, 2, 1, 13, used ? 24 : 30); r(2, 14, 13, 1, used ? 24 : 30);
      for (const [a, b] of [[2, 2], [13, 2], [2, 13], [13, 13]]) p(a, b, used ? 24 : 30);
      if (!used) {
        const pulse = Math.floor(t * 3) % 3;
        const c = pulse === 0 ? 11 : 10;
        r(5, 4, 6, 1, 1); r(10, 5, 1, 3, 1); r(7, 8, 3, 1, 1); r(7, 9, 1, 1, 1); r(7, 11, 1, 1, 1);
        r(5, 3, 6, 1, c); r(10, 4, 1, 3, c); r(4, 4, 1, 1, c); r(11, 4, 1, 3, c); r(7, 7, 3, 1, c); r(7, 8, 1, 1, c); r(7, 10, 1, 1, c);
      }
      return;
    }
    // platform entities
    case 'lane_w': case 'lane_e': {    // Route 1's lanes, carried as conveyors: moving chevrons
      const dir = name === 'lane_e' ? 1 : -1;
      r(0, 0, 16, 1, 15); r(0, 1, 16, 3, 13); r(0, 4, 16, 12, 2); r(0, 5, 16, 1, 3);
      const o = Math.floor((((t * 2 * 16 * dir) % 16) + 16) % 16);
      for (let k = -1; k < 2; k++) {
        const cx = k * 16 + o;
        for (let j = 0; j < 3; j++) { const ax = cx + (dir > 0 ? j : 2 - j); if (ax >= 0 && ax < 16) p(ax, 1 + j, 33); if (ax >= 0 && ax < 16 && j < 2) p(ax, 3 - j, 33); }
      }
      r(0, 7, 16, 1, 2);
      return;
    }
    case 'bus': {               // the Shuttle-UM bus: its roof is the platform, the body hangs below
      const L0 = !nb.l, R0 = !nb.r;
      r(0, 0, 16, 1, 1); r(0, 1, 16, 2, 41); r(0, 3, 16, 1, 18);
      r(0, 4, 16, 9, 41); r(0, 4, 16, 1, 18);
      r(0, 6, 16, 5, 13);                                               // the window band
      for (let i = 3; i < 16; i += 6) r(i, 6, 1, 5, 41);
      r(1, 7, 3, 3, 33); r(8, 7, 4, 3, 33); r(1, 7, 1, 1, 11);          // lit inside
      r(0, 11, 16, 2, 26); r(0, 13, 16, 3, 18); r(0, 15, 16, 1, 1);      // the red stripe, the skirt
      r(0, 16, 16, 2, 1);
      if (L0) { r(0, 0, 1, 18, 1); r(1, 5, 2, 7, 13); }
      if (R0) { r(15, 0, 1, 18, 1); r(12, 6, 3, 5, 15); r(13, 12, 2, 2, 11); r(12, 12, 1, 1, 33); }   // windshield, headlight
      if (!L0 && !R0) { E(g, x + 8, y + 17, 3, 3, 1); E(g, x + 8, y + 17, 1, 1, 16); }
      return;
    }
    case 'purpleline': {        // the Purple Line test train: lavender, lit windows, a pantograph
      const L0 = !nb.l, R0 = !nb.r;
      r(0, 0, 16, 1, 1); r(0, 1, 16, 2, 37); r(0, 3, 16, 1, 36);
      r(0, 4, 16, 14, 35); r(0, 4, 16, 1, 36);
      r(0, 7, 16, 5, 1); r(1, 8, 6, 3, 33); r(9, 8, 6, 3, 33); r(1, 8, 2, 1, 11); r(9, 8, 2, 1, 11);
      r(0, 13, 16, 2, 41); r(0, 15, 16, 1, 34); r(0, 16, 16, 2, 34); r(0, 18, 16, 2, 1);
      if (L0) { r(0, 0, 1, 18, 1); r(1, 7, 3, 5, 13); }
      if (R0) { poly(g, 1, [x + 10, y, x + 16, y + 6, x + 16, y + 18, x + 10, y + 18]); r(10, 4, 5, 14, 35); r(11, 7, 4, 5, 14); r(11, 7, 1, 1, 18); r(13, 14, 2, 2, 11); r(15, 0, 1, 18, 1); }
      if (nb.l && nb.r && ((Math.floor(x) >> 4) & 3) === 1) { L(g, x + 4, y, x + 10, y - 8, 15); L(g, x + 10, y - 8, x + 6, y - 12, 15); r(4, -13, 6, 1, 17); }
      if (!L0 && !R0) { E(g, x + 4, y + 19, 2, 2, 1); E(g, x + 12, y + 19, 2, 2, 1); }
      return;
    }
  }
}
