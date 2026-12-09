// Copenhagen's materials, painted in code at 16x16, light from the upper left: grey granite quay setts,
// Nyhavn's painted facades (ochre, oxblood, cobalt, teal), white sills, varnished boat decks over painted
// hulls, pale pavement, the Round Tower's red brick, verdigris copper roofs, Tivoli's white-painted wooden
// coaster rails and its red cars, granite boulders, and the bike lanes: blue-painted asphalt with white
// bicycle marks that scroll the way the traffic goes.
import type { Ctx, Neighbors } from '../../api';
import { R, P, E, hash, dither } from '../../pix';

const HOUSE = [[33, 32, 10], [27, 26, 28], [15, 14, 16], [22, 21, 23]];

export function paintTile(g: Ctx, name: string, x: number, y: number, t: number, n: Neighbors) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const d = (a: number, b: number, c: number) => P(g, x + a, y + b, c);
  const v = n.variant % 4;
  switch (name) {
    case 'quay': case 'street': {
      const st = name === 'street';
      const base = st ? 43 : 16, lit = st ? 18 : 17, sh = st ? 42 : 15;
      r(0, 0, 16, 16, base);
      // setts / paving slabs, rows staggered
      const off = (v & 1) ? 4 : 0;
      for (let row = 0; row < 4; row++) { r(0, row * 4 + 3, 16, 1, sh); for (let k = 0; k < 3; k++) r(((k * 6 + off + (row & 1) * 3) % 16), row * 4, 1, 3, sh); }
      if (v === 2) { d(3, 5, lit); d(10, 9, lit); }
      if (!n.u) { r(0, 0, 16, 2, lit); r(0, 2, 16, 1, st ? 41 : 18); r(0, 3, 16, 1, sh); if (!st) { r(0, 4, 16, 1, 14); } }
      if (!n.l) r(0, 0, 1, 16, lit);
      if (!n.r) r(15, 0, 1, 16, 14);
      break;
    }
    case 'house': {
      const c = HOUSE[v];
      r(0, 0, 16, 16, c[0]); r(0, 0, 1, 16, c[2]); r(15, 0, 1, 16, c[1]);
      r(4, 4, 8, 8, 41); r(5, 5, 6, 6, 13); r(5, 8, 6, 1, 41); r(7, 5, 1, 6, 41);
      break;
    }
    case 'sill': {
      r(0, 0, 16, 3, 41); r(0, 3, 16, 1, 42); for (let a = 1; a < 16; a += 4) r(a, 4, 2, 2, 42);
      if (!n.l) r(0, 0, 1, 4, 18); if (!n.r) r(15, 0, 1, 4, 43);
      break;
    }
    case 'deck': {
      r(0, 0, 16, 4, 32); r(0, 0, 16, 1, 33); r(0, 4, 16, 1, 30);
      for (let a = 3; a < 16; a += 5) r(a, 1, 1, 3, 31);
      if (!n.l) { r(0, 0, 2, 5, 41); } if (!n.r) { r(14, 0, 2, 5, 41); }
      break;
    }
    case 'hull': {
      const c = [27, 15, 22, 1][Math.floor(x / 64) % 4];
      r(0, 0, 16, 16, c); r(0, 0, 16, 2, 41); r(0, 2, 16, 1, c === 1 ? 2 : 0);
      if (!n.l) { r(0, 3, 2, 13, 0); } if (!n.r) { r(14, 3, 2, 13, 0); }
      r(0, 12, 16, 4, 20);
      break;
    }
    case 'brick': {
      r(0, 0, 16, 16, 26);
      for (let row = 0; row < 4; row++) { r(0, row * 4 + 3, 16, 1, 25); const o = (row & 1) * 4; for (let a = o; a < 16; a += 8) r(a, row * 4, 1, 3, 25); }
      if (v === 1) { r(2, 1, 3, 2, 27); } if (v === 3) dither(g, x, y + 8, 16, 8, 26, 25, 0.15);
      if (!n.u) { r(0, 0, 16, 2, 29); r(0, 2, 16, 1, 28); }
      if (!n.l) r(0, 0, 1, 16, 28); if (!n.r) r(15, 0, 1, 16, 24);
      break;
    }
    case 'ramp': {
      // the Round Tower's ramp: brick paving on a whitewashed edge
      r(0, 0, 16, 3, 27); r(0, 0, 16, 1, 29); r(0, 3, 16, 3, 41); r(0, 6, 16, 1, 42);
      for (let a = 2; a < 16; a += 5) r(a, 1, 1, 2, 25);
      break;
    }
    case 'copper': {
      r(0, 0, 16, 16, 22);
      for (let a = 3; a < 16; a += 5) { r(a, 0, 1, 16, 21); r(a + 1, 0, 1, 16, 23); }
      dither(g, x, y, 16, 16, 22, 23, 0.06 + v * 0.03);
      if (!n.u) { r(0, 0, 16, 2, 18); r(0, 2, 16, 1, 23); }
      if (!n.r) r(15, 0, 1, 16, 20); if (!n.l) r(0, 0, 1, 16, 23);
      break;
    }
    case 'rail': {
      // white-painted timber: two rails, a lattice of trestle below
      r(0, 0, 16, 2, 41); r(0, 2, 16, 1, 42); r(0, 3, 16, 1, 30); r(0, 4, 16, 2, 41);
      for (let a = 0; a < 16; a += 4) { P(g, x + a, y + 7, 42); P(g, x + a + 1, y + 8, 42); P(g, x + a + 2, y + 9, 42); }
      if (!n.l) r(0, 0, 1, 10, 43); if (!n.r) r(15, 0, 1, 10, 43);
      break;
    }
    case 'car': {
      // a Rutschebanen car: red body, gold trim, wheels on the rail
      r(0, 0, 16, 9, 27); r(0, 0, 16, 2, 28); r(0, 2, 16, 1, 33); r(0, 8, 16, 1, 25);
      if (!n.l) { r(0, -4, 3, 4, 27); r(0, -4, 3, 1, 33); }
      if (!n.r) { r(13, -3, 3, 3, 27); }
      E(g, x + 3, y + 10, 4, 4, 1); E(g, x + 11, y + 10, 4, 4, 1); P(g, x + 4, y + 11, 42); P(g, x + 12, y + 11, 42);
      break;
    }
    case 'rock': {
      r(0, 0, 16, 16, 15);
      dither(g, x, y, 16, 16, 15, 14, 0.25);
      for (let k = 0; k < 4; k++) d(Math.floor(hash(v, k) * 15), Math.floor(hash(k, v + 3) * 15), 17);
      if (!n.u) { r(0, 0, 16, 2, 17); r(0, 2, 16, 1, 16); if (!n.l) r(0, 0, 2, 2, 16); if (!n.r) r(14, 0, 2, 2, 14); }
      if (!n.l) r(0, 0, 1, 16, 16); if (!n.r) r(15, 0, 1, 16, 13);
      break;
    }
    case 'fakebrick': case 'culvert': {
      // the wall's own brick, no edges (it joins the wall); a hairline crack, or a half-bricked drain mouth
      r(0, 0, 16, 16, 26);
      for (let row = 0; row < 4; row++) { r(0, row * 4 + 3, 16, 1, 25); const o = (row & 1) * 4; for (let a = o; a < 16; a += 8) r(a, row * 4, 1, 3, 25); }
      if (name === 'fakebrick') { d(9, 1, 24); d(8, 2, 24); d(8, 3, 24); d(7, 4, 24); d(7, 5, 24); d(8, 6, 24); d(8, 7, 24); d(9, 8, 24); }
      else if (!n.d) { E(g, x + 8, y + 12, 12, 10, 24); r(2, 12, 12, 4, 26); r(2, 12, 12, 1, 25); d(5, 10, 1); d(10, 11, 1); }
      break;
    }
    // ── the B-side, Bakken in 1932: an old photograph's browns ──
    case 'oldwood': {
      r(0, 0, 16, 16, 31); for (let a = 0; a < 16; a += 4) r(0, a + 3, 16, 1, 30);
      for (let a = (v & 1) * 5; a < 16; a += 9) r(a, 0, 1, 16, 30);
      if (!n.u) { r(0, 0, 16, 2, 33); r(0, 2, 16, 1, 32); }
      if (!n.l) r(0, 0, 1, 16, 32); if (!n.r) r(15, 0, 1, 16, 30);
      break;
    }
    case 'oldrail': {
      r(0, 0, 16, 2, 10); r(0, 2, 16, 1, 32); r(0, 3, 16, 1, 30); r(0, 4, 16, 2, 33);
      for (let a = 0; a < 16; a += 4) { P(g, x + a, y + 7, 31); P(g, x + a + 1, y + 8, 31); P(g, x + a + 2, y + 9, 31); }
      if (!n.l) r(0, 0, 1, 10, 31); if (!n.r) r(15, 0, 1, 10, 31);
      break;
    }
    case 'oldlane': {
      // a boardwalk lane pushed by the crowd: planks scrolling left
      r(0, 0, 16, 6, 31); r(0, 0, 16, 1, 33); r(0, 6, 16, 1, 30);
      const s = Math.floor(((-t * 48) % 16 + 16) % 16);
      for (let a = 0; a < 16; a += 8) r((a + s) % 16, 1, 1, 5, 30);
      break;
    }
    case 'oldcar': {
      r(0, 0, 16, 9, 30); r(0, 0, 16, 2, 32); r(0, 2, 16, 1, 10); r(0, 8, 16, 1, 1);
      if (!n.l) { r(0, -4, 3, 4, 30); r(0, -4, 3, 1, 10); }
      if (!n.r) { r(13, -3, 3, 3, 30); }
      E(g, x + 3, y + 10, 4, 4, 1); E(g, x + 11, y + 10, 4, 4, 1); P(g, x + 4, y + 11, 32); P(g, x + 12, y + 11, 32);
      break;
    }
    case 'lane_e': case 'lane_w': {
      // Copenhagen's blue bike lane on a kerb, bicycle marks scrolling with the traffic
      const dir = name === 'lane_e' ? 1 : -1;
      r(0, 0, 16, 6, 15); r(0, 0, 16, 1, 16); r(0, 6, 16, 1, 41); r(0, 7, 16, 3, 43); r(0, 10, 16, 1, 42);
      const s = Math.floor(((t * 48 * dir) % 32 + 32) % 32);
      const bx = ((Math.floor(x / 16) * 16 + s) % 32 + 32) % 32;
      if (bx < 16) { const a = bx; E(g, x + a, y + 2, 3, 3, 41); E(g, x + a + 6, y + 2, 3, 3, 41); P(g, x + a + 3, y + 1, 41); P(g, x + a + 4, y + 1, 41); P(g, x + a + 5, y + 2, 41); }
      else { d(((bx - 16) * 3) % 16, 3, 16); }
      break;
    }
  }
}

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  switch (name) {
    case 'lamp': {
      R(g, x + 7, y - 40, 2, 40, 1); R(g, x + 5, y - 2, 6, 2, 1);
      R(g, x + 4, y - 46, 8, 6, 1); R(g, x + 5, y - 45, 6, 4, 11); R(g, x + 3, y - 47, 10, 1, 1);
      break;
    }
    case 'bench': {
      R(g, x, y - 7, 16, 2, 31); R(g, x, y - 11, 16, 2, 31); R(g, x + 1, y - 5, 2, 5, 1); R(g, x + 13, y - 5, 2, 5, 1);
      // a cup of coffee on the end
      R(g, x + 12, y - 10, 3, 3, 41); P(g, x + 13, y - 12, 43);
      break;
    }
    case 'bollard': { R(g, x + 4, y - 10, 8, 10, 1); R(g, x + 3, y - 12, 10, 3, 2); R(g, x + 5, y - 9, 2, 8, 3); break; }
    case 'mast': {
      R(g, x + 7, y - 64, 2, 64, 30); R(g, x - 8, y - 50, 32, 1, 30); L2(g, x + 8, y - 64, x - 12, y); L2(g, x + 8, y - 64, x + 28, y);
      R(g, x + 9, y - 64, 8, 5, 27); R(g, x + 9, y - 62, 8, 1, 41); // the Dannebrog
      break;
    }
    case 'bikes': {
      for (let k = 0; k < 3; k++) bike(g, x + k * 20 - 14, y - 2, 15 + k * 6);
      break;
    }
    case 'chimney': { R(g, x + 3, y - 14, 10, 14, 26); R(g, x + 2, y - 16, 12, 2, 25); dither(g, x + 4, y - 30, 8, 12, 43, 18, 0.2 + 0.1 * Math.sin(t)); break; }
    case 'observatory': {
      // Tycho's observatory dome on the Round Tower's roof
      R(g, x - 4, y - 14, 40, 14, 41); R(g, x - 4, y - 14, 40, 1, 43); E(g, x + 16, y - 14, 32, 24, 42); R(g, x, y - 14, 32, 14, 41);
      E(g, x + 16, y - 18, 28, 22, 43); R(g, x + 15, y - 30, 2, 10, 13); R(g, x - 4, y - 4, 40, 4, 26);
      break;
    }
    case 'gate': {
      // Tivoli's gate lanterns
      for (let k = 0; k < 6; k++) { const c = [33, 28, 23, 39, 11, 36][(k + Math.floor(t * 3)) % 6]; E(g, x + k * 6 - 4, y - 40 + (k & 1) * 3, 4, 4, c); }
      R(g, x - 6, y - 38, 36, 1, 1);
      break;
    }
    case 'bakkenSign': {
      // the Klampenborg line's enamel sign over the door
      R(g, x - 10, y - 2, 36, 11, 1); R(g, x - 9, y - 1, 34, 9, 27); R(g, x - 9, y - 1, 34, 1, 28);
      R(g, x - 6, y + 2, 28, 1, 41); R(g, x - 6, y + 5, 20, 1, 41); R(g, x + 7, y + 9, 2, 6, 1);
      break;
    }
    case 'goal': {
      // the Little Mermaid, bronze, on her rock, looking out to sea
      const B = 21, b = 20, L = 22;
      R(g, x - 8, y - 4, 16, 4, B); R(g, x - 10, y - 2, 6, 2, b);      // tail curled on the rock
      R(g, x - 4, y - 8, 8, 5, B); R(g, x - 3, y - 15, 6, 8, B); R(g, x - 2, y - 14, 2, 6, L);
      E(g, x, y - 18, 6, 6, B); P(g, x - 2, y - 19, L); R(g, x + 1, y - 19, 3, 6, b);   // head, hair down her back
      R(g, x + 2, y - 12, 4, 2, B);
      if (Math.floor(t * 3) % 2) P(g, x - 1, y - 17, 11);
      break;
    }
  }
}

function L2(g: Ctx, x0: number, y0: number, x1: number, y1: number) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i += 2) P(g, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 44);
}
function bike(g: Ctx, x: number, y: number, c: number) {
  E(g, x, y - 8, 8, 8, 1); E(g, x + 12, y - 8, 8, 8, 1); E(g, x + 2, y - 6, 4, 4, 0); E(g, x + 14, y - 6, 4, 4, 0);
  R(g, x + 4, y - 9, 12, 1, c); R(g, x + 9, y - 12, 1, 4, c); R(g, x + 7, y - 13, 4, 1, 1); R(g, x + 15, y - 13, 1, 5, c); R(g, x + 14, y - 14, 3, 1, 1);
  R(g, x + 15, y - 12, 5, 3, 31); // a basket
}
