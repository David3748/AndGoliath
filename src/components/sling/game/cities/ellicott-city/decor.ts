// Ellicott City's animated details, painted at a decor entity's cell (x*T, y*T) in screen px: reeds by the
// river, the B&O station's sign, the railroad bridge's arch, blade signs swinging over the shops, gas lamps,
// chimney smoke, Caplan's sign, benches, the flood siren, the firehouse bell, the oak's trunk, St. Paul's
// spire, the historical markers (signs), the hidden door, and the goal: St. Paul's bell.
import type { Ctx } from '../../api';
import { R, P, L, E, poly } from '../../pix';

/** A 3x5 pixel font for the few painted words. */
const FONT: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  I: '111010010010111', L: '100100100100111', N: '101111111111101', O: '010101101101010', P: '110101110100100',
  S: '011100010001110', T: '111010010010010', Y: '101101010010010', '&': '010101010101011', "'": '010010000000000', ' ': '000000000000000',
};
export function text(g: Ctx, s: string, x: number, y: number, c: number) {
  for (const ch of s.split('')) { const f = FONT[ch] || FONT[' ']; for (let i = 0; i < 15; i++) if (f[i] === '1') P(g, x + (i % 3), y + Math.floor(i / 3), c); x += 4; }
}

function lamp(g: Ctx, x: number, y: number, t: number) {
  // a cast-iron gas lamp, its flame breathing, a warm halo on the wall
  const f = Math.floor(t * 9) % 4;
  for (let k = 0; k < 3; k++) { const rr = 12 - k * 3; if ((Math.floor(t * 2) + k) % 1 === 0) for (let a = 0; a < 20; a++) { const an = (a / 20) * Math.PI * 2; if ((a + k) % 3 === 0) P(g, Math.round(x + Math.cos(an) * rr), Math.round(y - 30 + Math.sin(an) * rr * 0.9), 9); } }
  R(g, x - 1, y - 24, 3, 24, 1); R(g, x, y - 24, 1, 24, 4); R(g, x - 3, y - 3, 7, 3, 1);
  R(g, x - 4, y - 35, 9, 10, 1); R(g, x - 3, y - 34, 7, 8, 32); R(g, x - 3, y - 34, 7, 1, 10);
  R(g, x - 1, y - 32 + (f === 0 ? 1 : 0), 3, 4, 11); P(g, x, y - 33, 41);
  R(g, x - 5, y - 36, 11, 2, 1); R(g, x - 2, y - 38, 5, 2, 1); P(g, x, y - 39, 1);
}

function blade(g: Ctx, x: number, y: number, t: number, icon: 'teapot' | 'books') {
  // an iron bracket off the wall and a painted board that swings a little
  R(g, x, y, 14, 2, 1); P(g, x + 2, y + 2, 1); L(g, x, y + 6, x + 6, y + 2, 1);
  const sw = Math.round(Math.sin(t * 1.7 + x) * 1.2);
  const bx = x + 4 + sw, by = y + 3;
  L(g, x + 6, y + 2, bx + 1, by, 1); L(g, x + 12, y + 2, bx + 9, by, 1);
  R(g, bx - 1, by, 12, 12, 1); R(g, bx, by + 1, 10, 10, 19); R(g, bx, by + 1, 10, 1, 33); R(g, bx, by + 10, 10, 1, 33);
  if (icon === 'teapot') { E(g, bx + 5, by + 7, 3, 2, 10); R(g, bx + 4, by + 4, 2, 1, 10); P(g, bx + 9, by + 6, 10); P(g, bx + 1, by + 6, 10); P(g, bx + 5, by + 5, 11); }
  else { R(g, bx + 2, by + 3, 2, 6, 27); R(g, bx + 4, by + 4, 2, 5, 22); R(g, bx + 6, by + 3, 2, 6, 33); P(g, bx + 2, by + 3, 28); }
}

function smoke(g: Ctx, x: number, y: number, t: number) {
  for (let k = 0; k < 9; k++) {
    const u = (t * 0.45 + k / 9) % 1;
    const px = Math.round(x + 8 + u * 22 + Math.sin(u * 7 + t) * 3), py = Math.round(y + 10 - u * 44);
    const s = 1 + Math.floor(u * 3);
    R(g, px, py, s, s, u < 0.3 ? 43 : u < 0.7 ? 6 : 5);
  }
}

function bench(g: Ctx, x: number, y: number) {
  // a cast-iron and slat bench on the sidewalk (y is the top of its cell; it sits on the cell below's top)
  const b = y + 16;
  R(g, x, b - 8, 22, 2, 31); R(g, x, b - 8, 22, 1, 32);
  R(g, x + 1, b - 14, 20, 2, 31); R(g, x + 1, b - 14, 20, 1, 32); R(g, x + 1, b - 11, 20, 1, 30);
  for (const k of [1, 19]) { R(g, x + k, b - 15, 2, 15, 1); P(g, x + k - 1, b - 1, 1); P(g, x + k + 2, b - 1, 1); }
}

export function paintDecor(g: Ctx, name: string, x: number, y: number, t: number) {
  switch (name) {
    case 'reeds': {
      const b = y + 16;
      for (let i = 0; i < 9; i++) { const sw = Math.round(Math.sin(t * 1.4 + i * 0.7) * 1.5); const h = 6 + ((i * 5) % 7); L(g, x + i * 2, b, x + i * 2 + sw, b - h, i % 3 ? 21 : 20); if (i % 3 === 0) R(g, x + i * 2 + sw, b - h - 2, 1, 3, 30); }
      break;
    }
    case 'station_sign': {
      // the B&O's name board over the station doors
      R(g, x + 4, y - 2, 60, 9, 1); R(g, x + 5, y - 1, 58, 7, 19); R(g, x + 5, y - 1, 58, 1, 21);
      text(g, 'ELLICOTT CITY', x + 8, y, 33);
      break;
    }
    case 'bridge_arch': {
      // the stone arch the railroad throws over Main Street: voussoirs, spandrels, the dark under it
      const w = 12 * 16, x0 = x, y0 = y - 16;
      for (let k = 0; k < w; k++) {
        const u = (k - w / 2) / (w / 2), top = Math.round(y0 + 26 + 60 * (1 - Math.sqrt(Math.max(0, 1 - u * u))));
        R(g, x0 + k, y0, 1, Math.max(0, top - y0), (k + Math.floor((top - y0) / 6)) % 9 ? 5 : 4);
        R(g, x0 + k, top - 4, 1, 4, (Math.floor(k / 6) % 2) ? 42 : 6);
        R(g, x0 + k, top, 1, 3, 2);
      }
      for (let k = 0; k < w; k += 9) R(g, x0 + k, y0 + 2, 1, 6, 4);
      break;
    }
    case 'blade_teapot': blade(g, x, y, t, 'teapot'); break;
    case 'blade_books': blade(g, x, y, t, 'books'); break;
    case 'lamp': lamp(g, x + 8, y + 16, t); break;
    case 'smoke': smoke(g, x, y, t); break;
    case 'caplans_sign': {
      R(g, x - 10, y + 2, 52, 9, 1); R(g, x - 9, y + 3, 50, 7, 24); R(g, x - 9, y + 3, 50, 1, 26);
      text(g, "CAPLAN'S", x - 5, y + 4, Math.floor(t * 2) % 7 === 0 ? 11 : 10);
      break;
    }
    case 'bench': bench(g, x - 3, y); break;
    case 'siren': {
      // the flood siren on its pole: a horn that turns, a red lamp that blinks
      R(g, x + 7, y - 2, 2, 34, 1); R(g, x + 8, y - 2, 1, 34, 4);
      const k = Math.floor(t * 1.2) % 4; const dir = k < 2 ? 1 : -1;
      R(g, x + 3, y - 8, 10, 6, 1); R(g, x + 4, y - 7, 8, 4, 42); poly(g, 43, dir > 0 ? [x + 12, y - 8, x + 17, y - 10, x + 17, y, x + 12, y - 2] : [x + 4, y - 8, x - 1, y - 10, x - 1, y, x + 4, y - 2]);
      if (Math.floor(t * 2) % 2) { R(g, x + 7, y - 12, 2, 3, 28); P(g, x + 7, y - 12, 29); }
      break;
    }
    case 'firebell': {
      const sw = Math.round(Math.sin(t * 2) * 1);
      R(g, x + 3, y + 2, 10, 1, 1);
      poly(g, 32, [x + 8 + sw, y + 4, x + 12 + sw, y + 13, x + 4 + sw, y + 13]); R(g, x + 3 + sw, y + 13, 11, 2, 31); P(g, x + 6 + sw, y + 7, 33);
      break;
    }
    case 'oak': {
      // the trunk and big limbs (the canopy is painted in front of David)
      const b = y + 16;
      R(g, x + 2, b - 70, 9, 70, 24); R(g, x + 2, b - 70, 2, 70, 30); R(g, x + 9, b - 70, 2, 70, 1);
      L(g, x + 6, b - 50, x - 22, b - 70, 24, 3); L(g, x + 6, b - 58, x + 34, b - 80, 24, 3); L(g, x + 6, b - 66, x + 4, b - 100, 24, 3);
      R(g, x - 2, b - 2, 17, 2, 2);
      break;
    }
    case 'spire': {
      // St. Paul's spire over the belfry: slate, a lit edge, the cross
      const cx = x + 16, b = y + 4 * 16;
      for (let k = 0; k < 52; k++) { const hw = Math.max(0, Math.round((k / 52) * 10)); R(g, cx - hw, b - 52 + k, hw * 2 + 1, 1, 13); R(g, cx - hw, b - 52 + k, 1, 1, 15); R(g, cx + hw, b - 52 + k, 1, 1, 12); if (k % 6 === 0) R(g, cx - hw + 1, b - 52 + k, hw * 2 - 1, 1, 14); }
      R(g, cx, b - 64, 1, 12, 32); R(g, cx - 3, b - 60, 7, 1, 32); P(g, cx, b - 64, 11);
      break;
    }
    case 'door': {
      // the hidden way in: only a dark seam in the stone and a little moss
      P(g, x - 1, y - 18, 1); P(g, x, y - 19, 1); P(g, x + 1, y - 18, 1); P(g, x - 3, y - 2, 21);
      break;
    }
    case 'sign': {
      // a Maryland historical marker: a dark plate with a gilt rim on an iron post
      R(g, x - 1, y - 14, 3, 14, 1); R(g, x, y - 14, 1, 14, 4);
      R(g, x - 9, y - 26, 19, 13, 1); R(g, x - 8, y - 25, 17, 11, 0); R(g, x - 8, y - 25, 17, 1, 32); R(g, x - 8, y - 15, 17, 1, 31);
      for (let i = 0; i < 3; i++) R(g, x - 6, y - 23 + i * 3, i === 0 ? 13 : 10 + (i % 2) * 2, 1, i === 0 ? 33 : 42);
      break;
    }
    case 'goal': {
      // St. Paul's bell, bronze, swinging; it rings when he reaches it
      const sw = Math.sin(t * 3) * 0.25;
      const bx = x, by = y - 30;
      R(g, bx - 10, by - 4, 21, 2, 1); R(g, bx - 1, by - 2, 3, 3, 1);
      const pts: number[] = [];
      const shape = [[-2, 0], [2, 0], [4, 3], [5, 10], [8, 16], [-8, 16], [-5, 10], [-4, 3]];
      for (const [dx, dy] of shape) { const a = sw; pts.push(Math.round(bx + dx * Math.cos(a) - dy * Math.sin(a)), Math.round(by + 1 + dx * Math.sin(a) + dy * Math.cos(a))); }
      poly(g, 31, pts); poly(g, 32, pts.map((v, i) => (i % 2 === 0 ? v - 1 : v)).slice(0, 10).concat([pts[10] - 2, pts[11], pts[12] + 1, pts[13]]));
      const lipx = Math.round(bx - 16 * Math.sin(sw)), lipy = by + 17;
      R(g, lipx - 8, lipy, 17, 2, 30); R(g, lipx - 1, lipy + 2, 3, 2, 1);
      P(g, Math.round(bx - 3), by + 5, 33); P(g, Math.round(bx - 3), by + 6, 11);
      if (Math.floor(t * 2) % 3 === 0) for (let k = 0; k < 3; k++) P(g, bx + 12 + k * 2, by + 4 - k, 11);
      break;
    }
  }
}
