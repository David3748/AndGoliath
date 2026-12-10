// Chicago's tiles, drawn in code at 16 px: Fulton Market's soot-dark brick, asphalt with a yellow curb, the
// L's steel (planked platforms, riveted trusses, the trestle's lattice columns, rails with the third rail
// glowing), the Riverwalk's limestone, Marina City's concrete and scalloped balconies, Cloud Gate's mirror
// steel (the sky and the skyline bent in it), Pritzker's trellis, Crown Fountain's spout, the lakefront's
// stepped limestone revetment, sand, the breakwater, Michigan Avenue's granite, and Lower Wacker's concrete.
import type { Ctx, Neighbors } from '../../api';
import { R, P, hash, dither } from '../../pix';

/** A rising stair run (slopeR: up to the right) or falling (slopeL), in 4-px treads. */
function stairs(g: Ctx, x: number, y: number, up: boolean, face: number, tread: number, edge: number) {
  for (let k = 0; k < 4; k++) {
    const col = up ? k : 3 - k;
    const top = 12 - k * 4;
    R(g, x + col * 4, y + top, 4, 16 - top, face);
    R(g, x + col * 4, y + top, 4, 1, tread);
    R(g, x + col * 4 + (up ? 0 : 3), y + top, 1, 16 - top, edge);
  }
}

/** The Bean's surface over its 8x3-tile footprint (local px from its top-left): a rounded top over the
 * flat 2-tile crown, the 45° flanks below. */
const beanTop = (dx: number) => { const a = Math.abs(dx); return a >= 28 ? a - 16 : -2 + (dx * dx) / 56; };
// sky to plaza, as the mirror bends them: index by depth below the surface
const BEAN_BANDS = [41, 11, 10, 9, 8, 7, 6, 35, 34, 13, 14, 15, 16, 42, 43, 42, 16, 15, 14, 13];
function bean(g: Ctx, x: number, y: number, ci: number, ri: number, t: number) {
  const glint = (t * 18) % 200 - 40;
  for (let i = 0; i < 16; i++) {
    const bx = ci * 16 + i, dx = bx - 63.5, top = beanTop(dx), u = dx / 64;
    for (let j = 0; j < 16; j++) {
      const by = ri * 16 + j; if (by < Math.ceil(top)) continue;
      const d = (by - top) / Math.max(1, 48 - top);                     // 0 at the skin, 1 at the plaza
      const bend = d * (1 - 0.55 * u * u) + 0.25 * u * u;               // bands curve down toward the ends
      let b = Math.min(BEAN_BANDS.length - 1, Math.floor(bend * BEAN_BANDS.length));
      if (((bx + by) & 1) && b + 1 < BEAN_BANDS.length && (bend * BEAN_BANDS.length) % 1 > 0.6) b++;
      let c = BEAN_BANDS[b];
      // the skyline reflected in its band, windows lit
      if (b === 9 || b === 10) { const hgt = Math.floor(hash(Math.floor(bx / 3), 7) * 3); if (by - top - (9 / 20) * (48 - top) < hgt) c = 34; else if (((bx * 7 + by * 3) % 11) === 0) c = 33; }
      // the light from the upper left: a lit rim on the west, a darker east limb
      if (by - top < 1.2) c = dx < 8 ? 41 : 43;
      else if (dx > 44 && by - top < 3) c = 16;
      if (Math.abs(bx - (glint + by * 0.6)) < 1.5 && d < 0.55) c = 41;
      P(g, x + i, y + j, c);
    }
  }
  // the omphalos: the dimple under the arch, a concave mirror ringed in light
  if (ri === 2) for (let i = 0; i < 16; i++) {
    const dx = ci * 16 + i - 63.5; if (Math.abs(dx) > 22) continue;
    const hh = Math.round(11 * Math.sqrt(1 - (dx * dx) / (22 * 22)));
    for (let j = 16 - hh; j < 16; j++) P(g, x + i, y + j, j === 16 - hh ? 42 : (j + i) % 5 === 0 ? 15 : j > 12 ? 12 : 13);
  }
}

export function paintTile(g: Ctx, name: string, x: number, y: number, t: number, n: Neighbors) {
  const v = n.variant;
  if (name.startsWith('bean@')) { const [ci, ri] = name.slice(5).split(',').map(Number); bean(g, x, y, ci, ri, t); return; }
  switch (name) {
    case 'brick': { // Fulton Market: dark red brick, soot, a stone sill now and then
      R(g, x, y, 16, 16, 25);
      for (let r = 0; r < 4; r++) {
        R(g, x, y + r * 4 + 3, 16, 1, 24);
        const off = r % 2 ? 4 : 0;
        for (let c = off; c < 16; c += 8) R(g, x + c, y + r * 4, 1, 3, 24);
      }
      for (let i = 0; i < 3; i++) P(g, x + Math.floor(hash(x + i, y) * 16), y + Math.floor(hash(y + i, x) * 16), 26);
      if (!n.u) { R(g, x, y, 16, 2, 43); R(g, x, y + 2, 16, 1, 30); }
      if (v === 3 && n.u) dither(g, x, y, 16, 6, 25, 1, 0.3);
      break;
    }
    case 'street': { // asphalt under a concrete curb with a yellow line
      R(g, x, y, 16, 16, 2);
      dither(g, x, y + 4, 16, 12, 2, 3, 0.2);
      if (!n.u) { R(g, x, y, 16, 3, 42); R(g, x, y + 3, 16, 1, 16); R(g, x, y + 4, 16, 1, 1); if (v % 2) R(g, x + 3, y + 1, 6, 1, 33); }
      break;
    }
    case 'landing': {
      R(g, x, y, 16, 16, 14); R(g, x, y, 16, 2, 16); R(g, x, y + 2, 16, 1, 1);
      for (let i = 2; i < 16; i += 5) R(g, x + i, y + 4, 1, 12, 13);
      break;
    }
    case 'platform': { // L station platform: worn planks on a steel stringer, the yellow tactile edge, lit from above
      R(g, x, y, 16, 1, 33); R(g, x, y + 1, 16, 2, 32); R(g, x, y + 3, 16, 1, 31);
      for (let i = (v * 3) % 5; i < 16; i += 5) R(g, x + i, y + 1, 1, 3, 30);
      if (!n.l) R(g, x, y, 2, 4, 33); if (!n.r) R(g, x + 14, y, 2, 4, 31);
      R(g, x, y + 4, 16, 3, 20); R(g, x, y + 4, 16, 1, 22); R(g, x, y + 7, 16, 1, 1);
      for (let i = 2; i < 16; i += 6) P(g, x + i, y + 5, 23);
      if (v === 1) R(g, x + 3, y + 1, 3, 1, 11);
      break;
    }
    case 'stairR': stairs(g, x, y, true, 20, 43, 19); break;
    case 'stairL': stairs(g, x, y, false, 20, 43, 19); break;
    case 'stairFill': { // the station stair's housing: CTA-green riveted steel, lattice panels, the dusk on its west edge
      R(g, x, y, 16, 16, 19);
      R(g, x + 1, y + 1, 14, 14, 20);
      for (let i = 0; i < 14; i++) { P(g, x + 1 + i, y + 1 + i, 19); P(g, x + 14 - i, y + 1 + i, 19); }
      R(g, x, y, 16, 1, 21); R(g, x, y, 1, 16, 21); R(g, x + 15, y, 1, 16, 45); R(g, x, y + 15, 16, 1, 45);
      for (const [a, b] of [[2, 2], [13, 2], [2, 13], [13, 13]]) P(g, x + a, y + b, 23);
      if (!n.l) R(g, x, y, 2, 16, 22);
      break;
    }
    case 'column': { // the trestle's lattice column, painted green-black
      R(g, x + 5, y, 6, 16, 19); R(g, x + 5, y, 1, 16, 1); R(g, x + 10, y, 1, 16, 1);
      for (let i = 0; i < 16; i += 4) { P(g, x + 6 + ((i / 4) % 2) * 3, y + i, 20); P(g, x + 7 + ((i / 4) % 2) * 1, y + i + 1, 20); P(g, x + 8 - ((i / 4) % 2) * 1, y + i + 2, 20); }
      P(g, x + 7, y + 2, 21); P(g, x + 7, y + 10, 21);
      break;
    }
    case 'track': { // ties, two rails, the third rail's glint, the steel underneath: kept dim, since you can't
      // stand on it (only the platforms, the cars and Tower 18's gallery catch you)
      for (let i = 1; i < 16; i += 4) R(g, x + i, y + 6, 2, 2, 30);
      R(g, x, y + 5, 16, 1, 15); R(g, x, y + 4, 16, 1, 14);
      if ((Math.floor(t * 4) + Math.floor(x / 16)) % 7 === 0) R(g, x + 4, y + 7, 6, 1, 33); else R(g, x, y + 7, 16, 1, 22);
      R(g, x, y + 8, 16, 4, 19); R(g, x, y + 8, 16, 1, 22); R(g, x, y + 12, 16, 1, 1);
      for (let i = 0; i < 16; i += 8) P(g, x + i + 3, y + 10, 21);
      break;
    }
    case 'truss': { // riveted steel tops of the bridge houses and towers: a lit flange, the web below in shadow
      R(g, x, y, 16, 2, 43); R(g, x, y, 16, 1, 41); R(g, x, y + 2, 16, 3, 20); R(g, x, y + 5, 16, 1, 1);
      for (let i = 2; i < 16; i += 4) P(g, x + i, y + 3, 23);
      for (let i = 0; i < 16; i += 8) { P(g, x + i + 1, y + 6, 20); P(g, x + i + 2, y + 7, 20); P(g, x + i + 6, y + 6, 20); P(g, x + i + 5, y + 7, 20); }
      if (!n.l) R(g, x, y, 1, 6, 41); if (!n.r) R(g, x + 15, y, 1, 6, 1);
      break;
    }
    case 'tender': { // the Lake Street bridge house: Beaux-Arts limestone, a green copper hip, arched lit windows
      R(g, x, y, 16, 16, 43);
      for (let j = 3; j < 16; j += 4) R(g, x, y + j, 16, 1, 42);                 // courses
      for (let j = 0; j < 16; j += 4) R(g, x + ((j / 4) % 2 ? 4 : 11), y + j, 1, 3, 42);
      if (!n.l) { R(g, x, y, 2, 16, 41); } if (!n.r) { R(g, x + 12, y, 4, 16, 16); R(g, x + 15, y, 1, 16, 15); }
      if (!n.u) { // the copper hip roof's eave and a cornice
        R(g, x - 1, y, 18, 3, 21); R(g, x - 1, y, 18, 1, 23); R(g, x - 1, y + 3, 18, 1, 1); R(g, x, y + 4, 16, 1, 41); R(g, x, y + 5, 16, 1, 16);
      } else if (n.d && (y >> 4) % 2 === 0) { // an arched window, lit inside
        R(g, x + 5, y + 4, 6, 9, 1); R(g, x + 6, y + 5, 4, 7, 33); R(g, x + 6, y + 4, 4, 1, 1); P(g, x + 6, y + 5, 1); P(g, x + 9, y + 5, 1);
        R(g, x + 6, y + 5, 4, 1, 11); R(g, x + 8, y + 5, 1, 7, 32); R(g, x + 4, y + 13, 8, 1, 41);
      }
      if (!n.d) { R(g, x, y + 10, 16, 6, 16); dither(g, x, y + 8, 16, 4, 43, 16, 0.4); R(g, x + 3, y + 11, 1, 5, 22); }  // the waterline's green stain
      break;
    }
    case 'water_top': case 'water': { // the Chicago River: deep green, the evening's lights laid on it in bands
      const top = name === 'water_top';
      R(g, x, y, 16, 16, 20); dither(g, x, y + 6, 16, 10, 20, 19, 0.35);
      const ph = Math.floor(t * 3);
      if (top) {
        R(g, x, y + 2, 16, 2, 22);
        for (let i = 0; i < 16; i++) { const h = Math.round(Math.sin((x + i) * 0.4 + t * 2.4)); P(g, x + i, y + 2 + h, 23); if ((i + ph + (x >> 4)) % 7 === 0) P(g, x + i, y + 1 + h, 41); }
        R(g, x + ((ph * 5 + (x >> 2)) % 12), y + 6, 3, 1, 22);
      }
      for (let k = 0; k < 2; k++) { const rx = (x * 7 + k * 53 + ph * 3) % 16, ry = (k * 7 + (x >> 3)) % 12 + 3; if (((x >> 4) + k) % 3 === 0) R(g, x + rx, y + ry, 2, 1, top ? 33 : 21); }
      break;
    }
    case 'walk': { // Riverwalk limestone blocks, a granite edge over the river
      R(g, x, y, 16, 16, 43); R(g, x, y + 7, 16, 1, 42); R(g, x + (v % 2 ? 5 : 11), y, 1, 7, 42); R(g, x + (v % 2 ? 9 : 3), y + 8, 1, 8, 42);
      if (!n.u) { R(g, x, y, 16, 2, 41); R(g, x, y + 2, 16, 1, 16); }
      dither(g, x, y + 10, 16, 6, 43, 16, 0.18);
      break;
    }
    case 'marina': { // Marina City's board-formed concrete
      R(g, x, y, 16, 16, 42);
      for (let i = 0; i < 16; i += 3) R(g, x, y + i, 16, 1, 43);
      R(g, x + (v * 4) % 16, y, 1, 16, 16);
      if (!n.u) R(g, x, y, 16, 1, 41);
      break;
    }
    case 'scallop': { // a scalloped balcony: a curved concrete lip with a railing shadow
      R(g, x, y, 16, 3, 41); R(g, x, y + 3, 16, 2, 42); R(g, x, y + 5, 16, 1, 16);
      for (let i = 0; i < 16; i++) { const d = Math.round(1.5 + 1.5 * Math.cos(((i + (x % 32)) / 32) * Math.PI * 2)); R(g, x + i, y + 5, 1, d, 16); }
      R(g, x, y + 7, 16, 1, 14);
      break;
    }
    case 'fakeMarina': { // the garage opening that's only painted shut
      R(g, x, y, 16, 16, 42);
      for (let i = 0; i < 16; i += 3) R(g, x, y + i, 16, 1, 43);
      P(g, x + 7, y + 7, 16); P(g, x + 8, y + 8, 16); P(g, x + 9, y + 7, 16); // a hairline crack
      break;
    }
    case 'bean': case 'beanR': case 'beanL': { // Cloud Gate: polished steel, the sky and the skyline bent in it
      const slope = name === 'beanR' ? 1 : name === 'beanL' ? -1 : 0;
      for (let j = 0; j < 16; j++) {
        const from = slope === 1 ? 15 - j : 0, to = slope === -1 ? j + 1 : 16;
        if (to <= from) continue;
        const band = (j + y / 2) % 12;
        const c = band < 3 ? 41 : band < 6 ? 18 : band < 9 ? 16 : 15;
        R(g, x + from, y + j, to - from, 1, c);
        if (j % 4 === 2) { const s = Math.floor(hash(x, y + j) * 12); R(g, x + Math.max(from, s), y + j, 2, 1, 14); }
      }
      if (slope === 0 && !n.u) R(g, x, y, 16, 1, 41);
      const gl = (t * 20 + x) % 64; if (gl < 16) R(g, x + Math.floor(gl), y + 2, 1, 10, 41);
      break;
    }
    case 'pavilion': case 'pavilionCrack': { // Gehry's headdress: curled brushed-steel panels, lit from the west
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
        const w = Math.sin((i + x * 0.37) * 0.35 + j * 0.22) + (j / 16) * 0.8;
        P(g, x + i, y + j, w > 1.1 ? 41 : w > 0.5 ? 43 : w > -0.2 ? 42 : 16);
      }
      R(g, x, y + 7, 16, 1, 16); R(g, x + (v % 2 ? 5 : 11), y, 1, 7, 16); R(g, x + (v % 2 ? 9 : 3), y + 8, 1, 8, 16);
      if (!n.u) { R(g, x, y, 16, 1, 41); R(g, x, y + 1, 16, 1, 43); }
      if (!n.r) R(g, x + 15, y, 1, 16, 15);
      if (!n.l) R(g, x, y, 1, 16, 41);
      if (name === 'pavilionCrack') { // the panel's seams don't line up: it's sprung loose
        R(g, x + 2, y + 3, 1, 1, 1); R(g, x + 3, y + 4, 1, 3, 14); R(g, x + 2, y + 7, 1, 2, 14); P(g, x + 3, y + 9, 14); R(g, x + 2, y + 10, 1, 3, 14);
        R(g, x, y + 7, 7, 1, 43); R(g, x + 7, y + 8, 9, 1, 16);
      }
      break;
    }
    case 'trellis': { // Pritzker Pavilion's steel trellis: a pipe with a shadow
      R(g, x, y, 16, 2, 41); R(g, x, y + 2, 16, 1, 16); R(g, x, y + 3, 16, 1, 14);
      P(g, x + 8, y + 1, 42);
      break;
    }
    case 'jet': { // Crown Fountain's spout: a bronze grate over a jet of water
      R(g, x, y, 16, 16, 15); R(g, x, y, 16, 3, 31); R(g, x, y, 16, 1, 32);
      for (let i = 2; i < 16; i += 3) R(g, x + i, y + 1, 1, 2, 1);
      const h = 3 + Math.round(2 * Math.sin(t * 9 + x)); R(g, x + 5, y - h, 6, h, 18); R(g, x + 7, y - h - 1, 2, 1, 41);
      R(g, x, y + 3, 16, 13, 13);
      break;
    }
    case 'revetment': { // the lakefront's stepped limestone revetment: big blocks, darker and wetter with depth
      R(g, x, y, 16, 16, n.u ? 16 : 43);
      if (n.u) { dither(g, x, y, 16, 16, 16, 15, 0.25 + 0.1 * (v % 2)); R(g, x, y, 16, 1, 15); R(g, x + (v % 2 ? 6 : 12), y, 1, 16, 15); R(g, x + (v % 2 ? 6 : 12) + 1, y, 1, 16, 42); }
      else {
        R(g, x, y + 8, 16, 1, 16); R(g, x + (v % 2 ? 6 : 12), y, 1, 8, 42); R(g, x + (v % 2 ? 2 : 9), y + 9, 1, 7, 42);
        R(g, x, y, 16, 2, 11); R(g, x, y + 2, 16, 1, 42); R(g, x, y + 3, 16, 1, 41);
        dither(g, x, y + 10, 16, 6, 43, 16, 0.3);
        if (!n.l) R(g, x, y, 1, 16, 41); if (!n.r) { R(g, x + 14, y, 2, 16, 16); R(g, x + 15, y, 1, 16, 15); }
      }
      if (v === 2) { P(g, x + 4, y + 12, 22); P(g, x + 5, y + 12, 22); P(g, x + 5, y + 13, 21); }
      if (v === 3 && n.u) { R(g, x + 9, y + 3, 3, 2, 14); P(g, x + 10, y + 5, 14); }
      break;
    }
    case 'sand': {
      R(g, x, y, 16, 16, 10); dither(g, x, y + 3, 16, 13, 10, 9, 0.3);
      if (!n.u) { R(g, x, y, 16, 1, 11); P(g, x + (v * 5) % 16, y + 2, 32); }
      break;
    }
    case 'pier': { // the harbor breakwater: weathered concrete, rust stains
      R(g, x, y, 16, 16, 16); R(g, x, y + 15, 16, 1, 14);
      if (!n.u) { R(g, x, y, 16, 2, 42); R(g, x, y + 2, 16, 1, 15); }
      if (v % 2) R(g, x + 6, y + 3, 1, 6, 30);
      dither(g, x, y + 8, 16, 8, 16, 15, 0.25);
      break;
    }
    case 'granite': { // Michigan Avenue: pale granite ashlar, a lit curb, the courses below in shadow
      R(g, x, y, 16, 16, n.u ? 43 : 42); R(g, x, y + 7, 16, 1, 16); R(g, x, y + 15, 16, 1, 16);
      R(g, x + (v % 2 ? 4 : 12), y, 1, 7, 16); R(g, x + (v % 2 ? 10 : 2), y + 8, 1, 7, 16);
      if (n.u) { dither(g, x, y, 16, 16, 43, 16, 0.2); P(g, x + (v * 5) % 16, y + 3 + v, 42); }
      else { R(g, x, y, 16, 2, 41); R(g, x, y + 2, 16, 1, 43); R(g, x, y + 3, 16, 1, 16); if (v === 1) R(g, x + 6, y + 1, 3, 1, 11); }
      if (!n.l) R(g, x, y, 1, 16, 41); if (!n.r) R(g, x + 15, y, 1, 16, 15);
      break;
    }
    case 'canopy': { // a loading-dock canopy: corrugated steel on brackets
      R(g, x, y, 16, 3, 17); for (let i = 0; i < 16; i += 2) P(g, x + i, y + 1, 16);
      R(g, x, y + 3, 16, 1, 14); R(g, x + 2, y + 4, 1, 3, 1); R(g, x + 13, y + 4, 1, 3, 1);
      break;
    }
    case 'gallery': { // Tower 18's steel gallery: a lit, riveted walkway on grating, a handrail at the back
      R(g, x, y, 16, 2, 43); R(g, x, y, 16, 1, 41); R(g, x, y + 2, 16, 1, 16);
      for (let i = 0; i < 16; i += 2) P(g, x + i + (v & 1), y + 3, 1);
      R(g, x, y + 4, 16, 2, 20); R(g, x, y + 6, 16, 1, 1);
      for (let i = 3; i < 16; i += 6) P(g, x + i, y + 1, 42);
      if (!n.l) { R(g, x, y, 1, 6, 41); R(g, x + 2, y + 6, 2, 4, 19); }
      if (!n.r) { R(g, x + 15, y, 1, 6, 1); R(g, x + 12, y + 6, 2, 4, 19); for (let i = 0; i < 6; i++) P(g, x + 13 - i, y + 7 + Math.floor(i / 2), 20); }
      break;
    }
    case 'lcar': { // an L car's roof and side: brushed steel, a blue-red stripe, lit windows
      R(g, x, y, 16, 3, 42); R(g, x, y, 16, 1, 41);
      R(g, x, y + 3, 16, 6, 16);
      R(g, x + 2, y + 4, 5, 3, 33); R(g, x + 9, y + 4, 5, 3, 33); R(g, x + 2, y + 4, 5, 1, 11); R(g, x + 9, y + 4, 5, 1, 11);
      R(g, x, y + 9, 16, 1, 13); R(g, x, y + 10, 16, 1, 26);
      R(g, x, y + 11, 16, 2, 15); R(g, x + 3, y + 13, 3, 2, 1); R(g, x + 10, y + 13, 3, 2, 1);
      break;
    }
    case 'truck': { // a box truck backing into a Lower Wacker dock, in the photograph's sepia
      R(g, x, y, 16, 10, 32); R(g, x, y, 16, 1, 11); R(g, x, y + 9, 16, 1, 30);
      if (!n.l) { R(g, x, y, 1, 10, 33); R(g, x + 1, y + 2, 4, 4, 30); R(g, x + 2, y + 3, 2, 2, 10); }
      if (!n.r) { R(g, x + 15, y, 1, 10, 30); R(g, x + 12, y + 6, 3, 1, 11); }
      for (let i = 3; i < 16; i += 5) R(g, x + i, y + 1, 1, 8, 31);
      R(g, x, y + 10, 16, 2, 1);
      R(g, x + 3, y + 12, 4, 3, 1); R(g, x + 10, y + 12, 4, 3, 1); P(g, x + 4, y + 13, 31); P(g, x + 11, y + 13, 31);
      break;
    }
    case 'wacker': { // Lower Wacker's concrete, board-formed, in sepia: a lit lip, stains, the deck's shadow
      R(g, x, y, 16, 16, 31); dither(g, x, y + 8, 16, 8, 31, 30, 0.35);
      for (let i = 0; i < 16; i += 4) R(g, x, y + i + 3, 16, 1, 30);
      R(g, x + ((v * 5) % 12) + 2, y, 1, 16, 30);
      if (v === 2) { R(g, x + 9, y + 4, 2, 7, 30); P(g, x + 9, y + 11, 1); }
      if (!n.u) { R(g, x, y, 16, 2, 33); R(g, x, y, 16, 1, 10); R(g, x, y + 2, 16, 1, 30); }
      if (!n.d) { R(g, x, y + 14, 16, 2, 30); R(g, x, y + 15, 16, 1, 1); }
      if (!n.l) R(g, x, y, 1, 16, 32);
      if (!n.r) R(g, x + 15, y, 1, 16, 1);
      break;
    }
    default: break;
  }
}
