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

export function paintTile(g: Ctx, name: string, x: number, y: number, t: number, n: Neighbors) {
  const v = n.variant;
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
    case 'platform': { // L station platform: planks on a steel stringer, yellow edge strip
      R(g, x, y, 16, 2, 31); R(g, x, y, 16, 1, 32);
      for (let i = (v * 3) % 5; i < 16; i += 5) P(g, x + i, y + 1, 30);
      R(g, x, y + 2, 16, 2, 13); R(g, x, y + 3, 16, 1, 1);
      if (v === 1) R(g, x + 2, y, 4, 1, 33);
      break;
    }
    case 'stairR': stairs(g, x, y, true, 13, 16, 12); break;
    case 'stairL': stairs(g, x, y, false, 13, 16, 12); break;
    case 'stairFill': {
      R(g, x, y, 16, 16, 13);
      for (let i = 0; i < 16; i += 4) R(g, x, y + i, 16, 1, 12);
      R(g, x + (v % 2 ? 2 : 10), y, 1, 16, 14);
      break;
    }
    case 'column': { // the trestle's lattice column, painted green-black
      R(g, x + 5, y, 6, 16, 19); R(g, x + 5, y, 1, 16, 1); R(g, x + 10, y, 1, 16, 1);
      for (let i = 0; i < 16; i += 4) { P(g, x + 6 + ((i / 4) % 2) * 3, y + i, 20); P(g, x + 7 + ((i / 4) % 2) * 1, y + i + 1, 20); P(g, x + 8 - ((i / 4) % 2) * 1, y + i + 2, 20); }
      P(g, x + 7, y + 2, 21); P(g, x + 7, y + 10, 21);
      break;
    }
    case 'track': { // ties, rails, the third rail's glint, the steel underneath
      R(g, x, y + 8, 16, 4, 19); R(g, x, y + 12, 16, 1, 1);
      for (let i = 1; i < 16; i += 4) R(g, x + i, y + 6, 2, 2, 30);
      R(g, x, y + 5, 16, 1, 43);
      if ((Math.floor(t * 4) + Math.floor(x / 16)) % 7 === 0) R(g, x + 4, y + 7, 6, 1, 33); else R(g, x, y + 7, 16, 1, 20);
      for (let i = 0; i < 16; i += 8) P(g, x + i + 3, y + 10, 21);
      break;
    }
    case 'truss': { // riveted steel top of the bridge house and the tower
      R(g, x, y, 16, 3, 20); R(g, x, y, 16, 1, 22); R(g, x, y + 3, 16, 1, 1);
      for (let i = 2; i < 16; i += 4) P(g, x + i, y + 1, 23);
      break;
    }
    case 'tender': { // the bridge tender's house: cream-painted steel, a lit window
      R(g, x, y, 16, 16, 43); R(g, x, y, 1, 16, 42); R(g, x + 15, y, 1, 16, 16);
      if (v % 2 === 0) { R(g, x + 4, y + 4, 8, 6, 1); R(g, x + 5, y + 5, 6, 4, 33); R(g, x + 5, y + 5, 6, 1, 11); R(g, x + 7, y + 5, 1, 4, 1); }
      R(g, x, y + 13, 16, 1, 16);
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
    case 'revetment': { // the lakefront's stepped limestone revetment
      R(g, x, y, 16, 16, 43); R(g, x, y + 8, 16, 1, 16); R(g, x + (v % 2 ? 6 : 12), y, 1, 8, 42); R(g, x + (v % 2 ? 2 : 9), y + 9, 1, 7, 42);
      if (!n.u) { R(g, x, y, 16, 2, 11); R(g, x, y + 2, 16, 1, 42); }
      if (v === 2) { P(g, x + 4, y + 12, 22); P(g, x + 5, y + 12, 22); }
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
    case 'granite': { // Michigan Avenue: pale granite ashlar
      R(g, x, y, 16, 16, 42); R(g, x, y + 7, 16, 1, 16); R(g, x, y + 15, 16, 1, 16);
      R(g, x + (v % 2 ? 4 : 12), y, 1, 7, 16); R(g, x + (v % 2 ? 10 : 2), y + 8, 1, 7, 16);
      if (!n.u) { R(g, x, y, 16, 2, 41); R(g, x, y + 2, 16, 1, 43); }
      break;
    }
    case 'canopy': { // a loading-dock canopy: corrugated steel on brackets
      R(g, x, y, 16, 3, 17); for (let i = 0; i < 16; i += 2) P(g, x + i, y + 1, 16);
      R(g, x, y + 3, 16, 1, 14); R(g, x + 2, y + 4, 1, 3, 1); R(g, x + 13, y + 4, 1, 3, 1);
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
    case 'truck': { // a box truck backing into a Lower Wacker dock
      R(g, x, y, 16, 10, 43); R(g, x, y, 16, 1, 41); R(g, x, y + 10, 16, 2, 2);
      R(g, x + 3, y + 12, 4, 3, 1); R(g, x + 10, y + 12, 4, 3, 1); P(g, x + 4, y + 13, 16); P(g, x + 11, y + 13, 16);
      R(g, x + 1, y + 4, 14, 1, 26);
      break;
    }
    case 'wacker': { // Lower Wacker's concrete, sodium-lit
      R(g, x, y, 16, 16, 30); R(g, x, y + 15, 16, 1, 1);
      for (let i = 0; i < 16; i += 8) R(g, x + i + (v % 2) * 3, y, 1, 16, 44);
      if (!n.u) { R(g, x, y, 16, 2, 32); R(g, x, y + 2, 16, 1, 1); }
      break;
    }
    default: break;
  }
}
