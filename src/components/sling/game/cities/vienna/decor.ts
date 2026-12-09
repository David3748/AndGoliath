// Vienna's props: the Litfaß column on the Ring, the Christmas market's huts, the U-Bahn works' barrier,
// benches, the hubs and spokes of every wheel (the Riesenrad's great one most of all), the eagle on the
// cathedral roof, the Prater's carousel, the Austrian flag, the lamps, the goal, signs and the sewer
// kiosk's door. Painted at the cell's top-left, which is the ground line for things that stand.
import type { Ctx } from '../../api';
import { R, P, E, L, poly, hash } from '../../pix';

// periods as the map sets them (cabins and spokes turn together)
const HUB: Record<string, [number, number, number]> = { 'hub2.5': [2.5, 6, 30], hub3: [3, 5, 30], hub7: [7, 16, 25] }; // r, period, colour
function hub(g: Ctx, cx: number, cy: number, rT: number, period: number, c: number, t: number) {
  const r = rT * 16, a0 = (t / period) * Math.PI * 2;
  const big = rT > 5, n = big ? 16 : 8;
  // the A-frame legs to the ground
  if (big) { L(g, cx, cy, cx - 34, cy + 150, 1, 3); L(g, cx, cy, cx + 34, cy + 150, 1, 3); L(g, cx, cy, cx - 33, cy + 150, 24, 1); L(g, cx, cy, cx + 33, cy + 150, 24, 1); for (let j = 20; j < 150; j += 22) L(g, cx - (j * 34) / 150, cy + j, cx + (j * 34) / 150, cy + j, 1); }
  else { L(g, cx, cy, cx - 10, cy + rT * 16 + 10, 1, 2); L(g, cx, cy, cx + 10, cy + rT * 16 + 10, 1, 2); }
  for (let k = 0; k < n; k++) { const a = a0 + (k / n) * Math.PI * 2; L(g, cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r, big ? 2 : 1); }
  for (let u = 0; u < Math.PI * 2; u += big ? 0.012 : 0.04) { P(g, cx + Math.cos(u) * r, cy + Math.sin(u) * r, c); if (big) { P(g, cx + Math.cos(u) * (r - 6), cy + Math.sin(u) * (r - 6), 1); if (Math.floor(u * 40) % 3 === 0) P(g, cx + Math.cos(u) * (r - 3), cy + Math.sin(u) * (r - 3), 2); } }
  if (big) for (let k = 0; k < 24; k++) { const u = (k / 24) * Math.PI * 2; if ((k + Math.floor(t * 2)) % 3 === 0) P(g, cx + Math.cos(u) * (r + 1), cy + Math.sin(u) * (r + 1), 33); }
  E(g, cx, cy, big ? 5 : 2, big ? 5 : 2, 1); E(g, cx, cy, big ? 3 : 1, big ? 3 : 1, 32);
}

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  const r = (a: number, b: number, w: number, h: number, c: number) => R(g, x + a, y + b, w, h, c);
  const h = HUB[name];
  if (h) { hub(g, x, y, h[0], h[1], h[2], t); return; }
  switch (name) {
    case 'litfass': {
      // the green advertising column with its little dome, posters for tonight's Mozart
      r(1, -1, 14, 1, 1); r(1, -48, 14, 47, 19); r(2, -48, 3, 47, 20); r(12, -48, 2, 47, 1);
      r(3, -40, 10, 12, 10); r(4, -38, 8, 1, 26); r(4, -35, 6, 1, 2); r(4, -32, 7, 1, 2);
      r(3, -24, 10, 10, 33); r(5, -22, 6, 1, 1); r(5, -19, 4, 1, 1);
      poly(g, 1, [x, y - 48, x + 16, y - 48, x + 12, y - 55, x + 4, y - 55]); poly(g, 19, [x + 1, y - 49, x + 15, y - 49, x + 11, y - 54, x + 5, y - 54]);
      P(g, x + 8, y - 57, 32); r(7, -56, 2, 1, 1);
      break;
    }
    case 'lamp': case 'checkpoint': case 'checkpoint_lit': {
      // a Ringstraße candelabra: a green iron post, a frosted globe
      const lit = name !== 'checkpoint';
      r(-2, -3, 5, 3, 1); r(-1, -30, 3, 28, 1); r(0, -30, 1, 28, 20);
      r(-5, -31, 11, 1, 1); E(g, x, y - 36, 4, 4, 1); E(g, x, y - 36, 3, 3, lit ? 11 : 3); if (lit) E(g, x, y - 37, 1, 1, 10);
      if (name === 'checkpoint_lit') { const f = Math.floor(t * 8) % 3; for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; P(g, x + Math.round(Math.cos(a) * (10 + (f & 1))), y - 36 + Math.round(Math.sin(a) * 9), k % 2 ? 32 : 33); } }
      break;
    }
    case 'stall': {
      // a Christkindlmarkt hut: a red roof with snow, punch steaming, a string of lights
      r(-2, -30, 36, 2, 1); poly(g, 25, [x - 2, y - 28, x + 34, y - 28, x + 30, y - 36, x + 2, y - 36]); r(2, -37, 28, 1, 42);
      r(0, -28, 32, 26, 30); r(0, -28, 32, 1, 32); for (let i = 3; i < 32; i += 6) r(i, -27, 1, 25, 31);
      r(2, -16, 28, 3, 24); r(2, -17, 28, 1, 33);
      for (let i = 2; i < 30; i += 4) P(g, x + i, y - 26 + (i % 8 ? 1 : 0), (Math.floor(t * 2) + i) % 3 ? 33 : 10);
      for (let k = 0; k < 3; k++) { const s = (t * 0.5 + k / 3) % 1; P(g, x + 8 + Math.round(Math.sin(t * 2 + k) * 2), y - 18 - s * 16, s < 0.5 ? 43 : 15); }
      r(0, -2, 32, 2, 1);
      break;
    }
    case 'works': {
      // the U-Bahn works: red-white barrier boards and a flashing warning light
      for (let i = -56; i < 56; i += 16) { r(i, -14, 14, 4, 42); for (let j = 0; j < 14; j += 4) r(i + j, -14, 2, 4, 26); r(i + 2, -10, 2, 10, 1); r(i + 10, -10, 2, 10, 1); }
      if (Math.floor(t * 2) % 2) { E(g, x - 50, y - 17, 2, 2, 33); E(g, x + 50, y - 17, 2, 2, 33); }
      break;
    }
    case 'crypt': {
      // the catacombs under the slab: a dark vault, bones stacked along the back wall, one candle
      r(0, 0, 32, 16, 0); r(0, 0, 32, 2, 2); r(0, 14, 32, 2, 2);
      for (let i = 2; i < 30; i += 5) { r(i, 9, 4, 2, 43); r(i + 1, 8, 2, 1, 43); r(i, 11, 4, 1, 42); P(g, x + i + 1, y + 9, 2); }
      E(g, x + 27, y + 5, 1, 1, 43); E(g, x + 4, y + 5, 1, 1, 43); P(g, x + 4, y + 4, 2); P(g, x + 27, y + 4, 2);
      r(16, 10, 1, 4, 10); if (Math.floor(t * 6) % 3) P(g, x + 16, y + 9, 33); else P(g, x + 16, y + 8, 11);
      break;
    }
    case 'bench': {
      r(-10, -8, 22, 2, 20); r(-10, -8, 22, 1, 22); r(-10, -4, 22, 2, 19); r(-9, -6, 2, 6, 1); r(9, -6, 2, 6, 1); r(-10, -12, 22, 1, 20);
      break;
    }
    case 'eagle': {
      // the double-headed eagle laid in glazed tiles on the cathedral roof
      const c = 1, gold = 33;
      for (let j = 0; j < 10; j++) { r(14 - j, -26 + j, 2 + j * 2, 1, c); }
      E(g, x + 10, y - 30, 3, 3, c); E(g, x + 22, y - 30, 3, 3, c); P(g, x + 8, y - 31, gold); P(g, x + 24, y - 31, gold);
      r(14, -34, 5, 2, gold); r(15, -36, 3, 2, gold);
      r(14, -16, 4, 6, c); r(12, -10, 8, 2, c);
      break;
    }
    case 'carousel': {
      // the Prater's carousel: a striped canopy, horses rising and falling
      poly(g, 26, [x - 24, y - 34, x + 24, y - 34, x, y - 50]); for (let i = -20; i < 24; i += 8) poly(g, 42, [x + i, y - 34, x + i + 4, y - 34, x + Math.round(i / 3), y - 48]);
      r(-25, -35, 50, 2, 33); r(-1, -34, 2, 34, 32);
      for (let k = 0; k < 4; k++) { const hx = -18 + k * 12, hy = -18 + Math.round(Math.sin(t * 3 + k * 1.6) * 3); r(hx, -34, 1, 34 + hy - 2, 31); r(hx - 3, hy, 7, 4, 42); r(hx + 3, hy - 3, 2, 3, 42); P(g, x + hx - 3, y + hy + 4, 1); P(g, x + hx + 3, y + hy + 4, 1); }
      r(-24, -2, 48, 2, 30);
      break;
    }
    case 'flag': {
      // red-white-red over the Prater
      r(1, -36, 2, 36, 1); E(g, x + 1, y - 38, 1, 1, 33);
      for (let i = 0; i < 14; i++) { const dy = Math.round(Math.sin(i * 0.4 - t * 5) * Math.min(1, i / 5)); for (let j = 0; j < 9; j++) R(g, x + 3 + i, y - 35 + j + dy, 1, 1, j < 3 || j > 5 ? 26 : 42); }
      break;
    }
    case 'goal': {
      // the Prater's look-out: a gold star of light over the gantry, all of Vienna below
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + t * 0.4; L(g, x, y - 26, x + Math.round(Math.cos(a) * 14), y - 26 + Math.round(Math.sin(a) * 14), k % 2 ? 32 : 33); }
      E(g, x, y - 26, 6, 6, 33); E(g, x, y - 26, 4, 4, 11); E(g, x, y - 26, 2, 2, 10);
      r(-8, -2, 17, 2, 32);
      break;
    }
    case 'sign': {
      // a white enamel street sign with a red border on a post
      r(-1, -14, 3, 14, 1); r(0, -14, 1, 14, 16);
      r(-9, -23, 19, 10, 1); r(-8, -22, 17, 8, 26); r(-7, -21, 15, 6, 42);
      r(-5, -19, 6, 1, 2); r(2, -19, 4, 1, 2); r(-5, -17, 9, 1, 2);
      break;
    }
    case 'door': {
      // the kiosk over the old sewer stair (The Third Man's): a round green hut, its iron door ajar
      r(-10, -28, 20, 28, 1); r(-9, -27, 18, 27, 19); r(-9, -27, 3, 27, 20); poly(g, 1, [x - 11, y - 28, x + 11, y - 28, x, y - 36]); poly(g, 20, [x - 9, y - 29, x + 9, y - 29, x, y - 35]);
      r(-5, -20, 10, 20, 1); r(-4, -19, 6, 19, 0); for (let j = -18; j < -1; j += 4) P(g, x + 3, y + j, 16);
      break;
    }
    default: {
      // sparse snow pinned to nothing (an unknown name draws nothing visible)
      if (hash(x, y) < 0) P(g, x, y, 1);
    }
  }
}
