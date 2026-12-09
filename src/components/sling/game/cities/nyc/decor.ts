// NYC's animated decor, painted at (px, py) = the decor cell's top-left; most stand on the cell's bottom.
import type { Ctx } from '../../api';
import { R, P, L, E, dither, hash } from '../../pix';

// a soft halo of single pixels around a light (no alpha: sparse dither rings)
function halo(g: Ctx, x: number, y: number, r: number, c: number, t: number) {
  for (let k = 0; k < r * 5; k++) {
    const a = hash(k, 3) * Math.PI * 2, d = r * (0.45 + 0.55 * hash(k, 4));
    if (hash(k, Math.floor(t * 4)) < 0.75) P(g, Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d * 0.8), c);
  }
}

// NYC's bishop's-crook lamppost (DUMBO, the bridge, the park)
function lamp(g: Ctx, bx: number, by: number, t: number, lit = true) {
  R(g, bx - 2, by - 3, 5, 3, 1); R(g, bx - 1, by - 4, 3, 1, 2);
  R(g, bx, by - 34, 1, 31, 1); P(g, bx, by - 34, 13);
  L(g, bx, by - 34, bx + 2, by - 37, 1); L(g, bx + 2, by - 37, bx + 5, by - 36, 1); R(g, bx + 5, by - 36, 1, 2, 1);
  R(g, bx + 3, by - 34, 5, 1, 1); R(g, bx + 4, by - 33, 3, 3, lit ? 10 : 3); P(g, bx + 5, by - 32, lit ? 11 : 4); R(g, bx + 4, by - 30, 3, 1, 1);
  if (lit) { halo(g, bx + 5, by - 31, 7, 33, t); halo(g, bx + 5, by - 31, 4, 9, t + 1.3); }
}

export function paintDecor(g: Ctx, name: string, px: number, py: number, t: number) {
  const bx = Math.round(px + 8), by = Math.round(py + 16);
  switch (name) {
    case 'lamp': lamp(g, bx, by, t); break;
    case 'checkpoint': lamp(g, bx, by, t, false); break;
    case 'checkpoint_lit': lamp(g, bx, by, t, true); halo(g, bx + 5, by - 31, 11, 32, t + 2); break;
    case 'pierlamp': {
      R(g, bx - 1, by - 22, 2, 22, 1); P(g, bx - 1, by - 22, 14); R(g, bx - 3, by - 26, 6, 4, 1); R(g, bx - 2, by - 25, 4, 2, 10);
      halo(g, bx, by - 24, 6, 33, t); break;
    }
    case 'flag': {
      // the flag on each tower (they fly day and night, floodlit)
      R(g, bx - 8, by - 22, 1, 22, 42); P(g, bx - 8, by - 23, 33);
      for (let i = 0; i < 12; i++) {
        const wy = Math.round(Math.sin(t * 5 - i * 0.6) * (i / 12) * 1.6);
        for (let j = 0; j < 7; j++) P(g, bx - 7 + i, by - 22 + j + wy, i < 5 && j < 4 ? (j + i) % 2 ? 13 : 41 : j % 2 ? 41 : 27);
      }
      break;
    }
    case 'beacon': {
      R(g, bx - 1, by - 3, 2, 3, 1);
      if (Math.floor(t * 1.2) % 2 === 0) { R(g, bx - 1, by - 5, 2, 2, 38); P(g, bx - 1, by - 5, 28); halo(g, bx, by - 4, 4, 38, t); }
      else R(g, bx - 1, by - 5, 2, 2, 24);
      break;
    }
    case 'barrier': {
      // an NYC DOT sawhorse: orange and white boards, a blinking amber lamp
      for (const lx of [bx - 6, bx + 5]) { L(g, lx, by - 1, lx + 1, by - 10, 1); }
      for (let k = 0; k < 13; k++) { R(g, bx - 6 + k, by - 10, 1, 3, Math.floor((k + 2) / 3) % 2 ? 41 : 32); R(g, bx - 6 + k, by - 6, 1, 2, Math.floor(k / 3) % 2 ? 41 : 32); }
      R(g, bx - 6, by - 7, 13, 1, 1);
      R(g, bx - 1, by - 13, 3, 3, 1); P(g, bx, by - 12, Math.floor(t * 2) % 2 ? 11 : 31);
      if (Math.floor(t * 2) % 2) halo(g, bx, by - 12, 4, 33, t);
      break;
    }
    case 'tree': {
      // a bare London plane in December, strung with warm lights
      R(g, bx - 2, by - 24, 4, 24, 43); for (let k = 0; k < 24; k += 3) R(g, bx - 2 + (k % 4 ? 0 : 2), by - 24 + k, 2, 2, k % 2 ? 22 : 42); R(g, bx + 1, by - 24, 1, 24, 6);
      const br: [number, number, number, number][] = [[0, -22, -12, -38], [0, -22, 11, -40], [0, -18, -16, -26], [0, -16, 15, -27], [-6, -30, -10, -44], [6, -31, 4, -48], [-3, -36, 0, -50]];
      for (const [x0, y0, x1, y1] of br) L(g, bx + x0, by + y0, bx + x1, by + y1, 2);
      for (let k = 0; k < 16; k++) {
        const [x0, y0, x1, y1] = br[k % br.length], u = 0.3 + 0.6 * hash(k, 5);
        const lx = Math.round(bx + x0 + (x1 - x0) * u), ly = Math.round(by + y0 + (y1 - y0) * u);
        P(g, lx, ly + 1, hash(k, Math.floor(t * 3 + k)) < 0.8 ? (k % 3 ? 33 : 11) : 31);
      }
      break;
    }
    case 'bench': {
      R(g, bx - 9, by - 7, 18, 2, 21); R(g, bx - 9, by - 7, 18, 1, 22); R(g, bx - 9, by - 11, 18, 2, 21); R(g, bx - 9, by - 11, 18, 1, 22);
      for (const lx of [bx - 8, bx + 7]) { R(g, lx, by - 11, 1, 11, 1); P(g, lx - 1, by - 1, 1); }
      break;
    }
    case 'skylight': {
      // the old station's skylight set in the lawn: leaded glass, a faint glow from far below
      R(g, bx - 7, by - 2, 14, 2, 1); R(g, bx - 6, by - 2, 12, 1, 34);
      for (let k = -5; k <= 5; k += 3) P(g, bx + k, by - 2, 1);
      const on = 0.5 + 0.5 * Math.sin(t * 1.6);
      if (on > 0.4) { P(g, bx - 4, by - 2, 36); P(g, bx + 2, by - 2, 37); }
      for (let k = 0; k < 4; k++) { const ph = (t * 0.4 + k / 4) % 1; P(g, bx - 4 + ((k * 5) % 9), by - 3 - Math.round(ph * 14), ph < 0.6 ? 37 : 35); }
      break;
    }
    case 'globe': {
      // a subway entrance's green globe on its post (green: open all night)
      R(g, bx - 1, by - 20, 2, 20, 1); R(g, bx - 2, by - 3, 4, 3, 1); P(g, bx - 1, by - 20, 14);
      E(g, bx, by - 24, 3, 3, 21); E(g, bx, by - 24, 2, 2, 22); P(g, bx - 1, by - 25, 23); P(g, bx - 1, by - 26, 18);
      halo(g, bx, by - 24, 7, 21, t); halo(g, bx, by - 24, 5, 20, t + 0.7);
      break;
    }
    case 'steam': {
      // a Con Ed stack, striped orange and white, venting steam
      for (let k = 0; k < 18; k++) R(g, bx - 3, by - 18 + k, 6, 1, Math.floor(k / 3) % 2 ? 41 : 32);
      R(g, bx - 3, by - 18, 1, 18, 42); R(g, bx + 2, by - 18, 1, 18, 31);
      for (let k = 0; k < 9; k++) {
        const ph = (t * 0.55 + k / 9) % 1, sx = bx + Math.round(Math.sin(k * 2.1 + t) * 2 + ph * 6), sy = by - 20 - Math.round(ph * 34), r = 2 + Math.round(ph * 4);
        if (ph < 0.75) E(g, sx, sy, r, Math.max(1, r - 1), ph < 0.3 ? 41 : ph < 0.55 ? 18 : 42);
        else dither(g, sx - r, sy - 1, r * 2, 2, 13, 42, 0.5 - (ph - 0.75) * 2);
      }
      break;
    }
    case 'antenna': {
      R(g, bx, by - 18, 1, 18, 1); for (const [w, y] of [[10, 16], [8, 12], [6, 8]]) R(g, bx - w / 2, by - y, w, 1, 2);
      if (Math.floor(t * 0.8) % 3 === 0) P(g, bx, by - 19, 38);
      break;
    }
    case 'goal': {
      // the end of Pier 26's last pile: a lantern on a pole, his name for the river
      R(g, px - 1, py - 26, 2, 26, 1); R(g, px - 3, py - 32, 6, 6, 1); R(g, px - 2, py - 31, 4, 4, 11); P(g, px - 1, py - 30, 41);
      halo(g, px, py - 29, 9, 33, t); halo(g, px, py - 29, 5, 10, t + 1);
      break;
    }
  }
}
