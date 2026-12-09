// Madrid's backdrop: "de Madrid al cielo". A late-afternoon sky (slate blue to cream to apricot at the
// horizon), the sun low in the west behind him, swifts screaming in loops, poplar fluff drifting, and heat
// shimmer over the far layer. Far: the Sierra de Guadarrama, blue on the horizon as it is from the city.
// Mid (0.5x): the skyline with each room's landmark centred behind it: Torre de Madrid and the Edificio
// España, the Palacio Real and the Almudena's dome, the Plaza Mayor's slate spires, the Casa de Correos
// clock and the Tío Pepe sign, the Metrópolis dome, the Palacio de Cibeles, the Retiro's trees and the
// Alfonso XII colonnade. Near (0.75x): plane trees and street lamps, low contrast.
import type { Ctx, Layer } from '../../api';
import { R, P, E, L, poly, hash, dither } from '../../pix';
import { CAM } from './tiles';

const cache = new Map<string, HTMLCanvasElement>();
function img(key: string, w: number, h: number, paint: (g: Ctx) => void) {
  let c = cache.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; paint(g); cache.set(key, c); }
  return c;
}

// ── sky ──
const skyArt = (g: Ctx) => {
  const bands: [number, number][] = [[0, 15], [40, 16], [78, 18], [110, 11], [140, 10], [166, 33], [196, 9]];
  bands.forEach(([y, c], i) => { R(g, 0, y, 320, 260 - y, c); if (i) dither(g, 0, y - 4, 320, 6, bands[i - 1][1], c, 0.5); });
  // thin high cirrus, lit from below
  for (const [x, y, w] of [[40, 30, 70], [150, 22, 90], [230, 48, 60], [20, 70, 50]]) { R(g, x, y, w, 1, 17); R(g, x + 8, y + 1, w - 20, 1, 18); R(g, x + 20, y - 1, w / 3, 1, 16); }
  // the sun, low in the west
  E(g, 44, 176, 16, 16, 11); E(g, 44, 176, 12, 12, 41); dither(g, 20, 150, 50, 8, 10, 11, 0.4);
};
export function sky(g: Ctx, t: number, _cx: number, camY: number) {
  const s = img('sky', 320, 260, skyArt);
  const off = Math.round(Math.max(0, Math.min(60, (204 - camY) * 0.25)));
  g.drawImage(s, 0, -40 + off);
  // swifts: little anchors scything in loops
  for (let k = 0; k < 5; k++) {
    const a = t * (0.9 + k * 0.13) + k * 2.1, x = Math.round(160 + Math.sin(a) * (110 - k * 12) + k * 20), y = Math.round(40 + Math.sin(a * 2) * 14 + k * 9 + off * 0.5);
    const f = Math.floor(t * 12 + k) % 2;
    P(g, x, y, 1); P(g, x - 1, y - f, 1); P(g, x - 2, y - 1, 1); P(g, x + 1, y - f, 1); P(g, x + 2, y - 1, 1);
  }
}

// ── far: the Sierra de Guadarrama, with heat shimmer ──
const farArt = (g: Ctx) => {
  const W = 1000;
  const pts: number[] = [0, 60];
  for (let x = 0; x <= W; x += 8) pts.push(x, 30 + Math.sin(x * 0.011) * 9 + Math.sin(x * 0.037) * 4 + (hash(x, 3) - 0.5) * 3);
  pts.push(W, 60);
  poly(g, 16, pts);
  for (let x = 0; x < W; x += 3) { const top = 30 + Math.sin(x * 0.011) * 9 + Math.sin(x * 0.037) * 4; if (top < 27) R(g, x, Math.round(top) + 1, 2, 1, 18); }
  R(g, 0, 50, W, 10, 17);
  // the low city haze between
  dither(g, 0, 44, W, 6, 16, 17, 0.5);
};
const far: Layer = {
  parallax: 0.15, parallaxY: 0.08,
  paint(g, cx, cy, t) {
    const im = img('far', 1000, 60, farArt);
    const y0 = 100 - cy;
    for (let j = 0; j < 60; j += 2) {
      const o = Math.round(Math.sin(t * 2.2 + j * 0.7) * (j > 40 ? 1 : 0.6));
      g.drawImage(im, cx % 680, j, 320, 2, o, y0 + j, 320, 2);
    }
  },
};

// ── mid: the skyline, a landmark per room ──
function slabs(g: Ctx, x0: number, x1: number, base: number, seed: number, c: number, lit: number) {
  for (let x = x0; x < x1;) {
    const w = 14 + Math.floor(hash(x, seed) * 22), h = 14 + Math.floor(hash(seed, x) * 22);
    R(g, x, base - h, w, h, c); R(g, x, base - h, 1, h, lit);
    for (let wy = base - h + 4; wy < base - 3; wy += 5) for (let wx = x + 3; wx < x + w - 2; wx += 4) if (hash(wx, wy) < 0.5) P(g, wx, wy, lit);
    if (hash(x, seed + 1) < 0.4) { R(g, x + 2, base - h - 3, w - 4, 3, c); R(g, x + 3, base - h - 3, 2, 1, lit); }
    x += w + (hash(x, 9) < 0.3 ? 3 : 0);
  }
}
const SPOT = (k: number) => 160 + 160 * k;   // where room k's landmark stands in the mid layer
const BASE = 214;
function torre(g: Ctx, x: number) {
  // Edificio España (stepped, with its tower) and the slimmer Torre de Madrid behind
  R(g, x + 26, BASE - 120, 18, 120, 31); R(g, x + 26, BASE - 120, 2, 120, 32); R(g, x + 30, BASE - 128, 10, 8, 31);
  for (let y = BASE - 116; y < BASE - 4; y += 6) for (let k = x + 29; k < x + 42; k += 4) P(g, k, y, 33);
  R(g, x - 20, BASE - 74, 50, 74, 32); R(g, x - 4, BASE - 92, 20, 18, 32); R(g, x + 1, BASE - 100, 10, 8, 32); R(g, x + 4, BASE - 106, 4, 6, 33);
  R(g, x - 20, BASE - 74, 1, 74, 33);
  for (let y = BASE - 70; y < BASE - 6; y += 6) for (let k = x - 17; k < x + 28; k += 4) P(g, k, y, y % 12 ? 31 : 33);
}
function palacio(g: Ctx, x: number) {
  // the Royal Palace's long white front with the Almudena's dome beside it
  R(g, x - 70, BASE - 44, 120, 44, 43); R(g, x - 70, BASE - 48, 120, 4, 18); R(g, x - 70, BASE - 48, 120, 1, 11);
  for (let k = x - 66; k < x + 48; k += 6) { R(g, k, BASE - 40, 2, 9, 42); R(g, k, BASE - 26, 2, 9, 42); P(g, k, BASE - 50, 18); }
  for (let k = x - 68; k < x + 50; k += 4) R(g, k, BASE - 50, 2, 2, 43);
  R(g, x - 30, BASE - 56, 40, 8, 43); poly(g, 18, [x - 30, BASE - 56, x - 10, BASE - 64, x + 10, BASE - 56]);
  // the Almudena: drum and dome with its lantern
  R(g, x + 56, BASE - 50, 40, 50, 42); R(g, x + 62, BASE - 66, 28, 16, 43);
  E(g, x + 76, BASE - 66, 15, 12, 16); E(g, x + 74, BASE - 68, 10, 8, 17); R(g, x + 61, BASE - 66, 31, 2, 43);
  R(g, x + 74, BASE - 84, 5, 8, 43); R(g, x + 75, BASE - 90, 3, 6, 16); P(g, x + 76, BASE - 92, 11);
}
function spire(g: Ctx, x: number, h: number) {
  // a Habsburg tower with its slate spire and gilt ball
  R(g, x - 6, BASE - h, 13, h, 31); R(g, x - 6, BASE - h, 2, h, 32);
  poly(g, 13, [x - 7, BASE - h, x, BASE - h - 22, x + 8, BASE - h]); L(g, x, BASE - h - 22, x - 7, BASE - h, 15);
  R(g, x, BASE - h - 30, 1, 8, 1); P(g, x, BASE - h - 31, 11);
  for (let y = BASE - h + 6; y < BASE - 4; y += 7) R(g, x - 2, y, 4, 4, 30);
}
function plazaMayor(g: Ctx, x: number) {
  R(g, x - 80, BASE - 46, 160, 46, 31);
  for (let k = x - 78; k < x + 80; k += 6) for (let y = BASE - 40; y < BASE - 8; y += 9) { R(g, k, y, 3, 5, 30); P(g, k, y + 5, 42); }
  R(g, x - 80, BASE - 48, 160, 2, 30);
  // the Casa de la Panadería's painted front between its two towers
  R(g, x - 30, BASE - 52, 60, 52, 32); for (let k = x - 26; k < x + 28; k += 7) { R(g, k, BASE - 46, 3, 30, 33); P(g, k + 1, BASE - 40, 9); }
  spire(g, x - 36, 66); spire(g, x + 36, 66);
}
function sol(g: Ctx, x: number, t: number) {
  // the Casa de Correos with its clock tower, and the Tío Pepe sign blinking on the roof beyond
  R(g, x - 60, BASE - 40, 120, 40, 43); R(g, x - 60, BASE - 42, 120, 2, 18);
  for (let k = x - 56; k < x + 58; k += 7) { R(g, k, BASE - 34, 3, 7, 31); R(g, k, BASE - 20, 3, 7, 31); }
  R(g, x - 10, BASE - 62, 20, 22, 43); R(g, x - 6, BASE - 78, 12, 16, 42); E(g, x, BASE - 56, 5, 5, 41); P(g, x, BASE - 57, 1); P(g, x + 1, BASE - 56, 1);
  R(g, x - 1, BASE - 86, 2, 8, 1); P(g, x, BASE - 87, 11);
  const on = Math.floor(t * 2) % 4 !== 3;
  const sx = x + 52, sy = BASE - 76;
  R(g, sx, sy + 14, 1, 18, 1); R(g, sx + 30, sy + 14, 1, 18, 1);
  R(g, sx - 4, sy, 40, 14, on ? 27 : 25); R(g, sx - 3, sy + 1, 38, 1, on ? 11 : 26);
  for (let k = 0; k < 8; k++) P(g, sx + k * 4, sy + 6 + (k % 2), on ? 11 : 26);
  E(g, sx + 15, sy - 4, 4, 3, on ? 33 : 31);
}
function metropolis(g: Ctx, x: number) {
  R(g, x - 26, BASE - 70, 52, 70, 43); R(g, x - 26, BASE - 70, 2, 70, 18);
  for (let k = x - 20; k < x + 22; k += 8) R(g, k, BASE - 64, 3, 50, 42);
  R(g, x - 22, BASE - 86, 44, 16, 43);
  E(g, x, BASE - 86, 21, 16, 1); E(g, x - 1, BASE - 87, 19, 14, 2); for (let k = -16; k < 18; k += 5) L(g, x + k, BASE - 74, x + Math.round(k * 0.3), BASE - 100, 11);
  R(g, x - 4, BASE - 108, 8, 6, 11); R(g, x - 1, BASE - 116, 3, 8, 10);
  // the winged Victory
  poly(g, 10, [x - 1, BASE - 116, x - 12, BASE - 128, x - 3, BASE - 120]); poly(g, 10, [x + 2, BASE - 116, x + 13, BASE - 128, x + 4, BASE - 120]); R(g, x - 1, BASE - 124, 3, 8, 11);
}
function cibeles(g: Ctx, x: number) {
  // the Palacio de Cibeles: white, towered, pinnacled
  R(g, x - 70, BASE - 56, 140, 56, 18); R(g, x - 70, BASE - 56, 2, 56, 41);
  for (let k = x - 64; k < x + 66; k += 8) { R(g, k, BASE - 48, 3, 12, 43); R(g, k, BASE - 28, 3, 12, 43); }
  R(g, x - 14, BASE - 100, 28, 44, 18); R(g, x - 14, BASE - 100, 2, 44, 41); for (let y = BASE - 96; y < BASE - 58; y += 8) R(g, x - 5, y, 10, 5, 43);
  poly(g, 43, [x - 14, BASE - 100, x, BASE - 118, x + 14, BASE - 100]);
  for (const k of [-66, -40, 40, 66]) { R(g, x + k - 5, BASE - 72, 10, 16, 18); poly(g, 43, [x + k - 5, BASE - 72, x + k, BASE - 82, x + k + 5, BASE - 72]); }
}
function retiro(g: Ctx, x0: number, x1: number) {
  for (let x = x0; x < x1; x += 9) { const h = 30 + Math.floor(hash(x, 4) * 26); E(g, x, BASE - h, 12, 10 + (x % 3), 21); E(g, x - 2, BASE - h - 3, 8, 6, 22); R(g, x - 1, BASE - h + 8, 2, h - 8, 30); }
  R(g, x0 - 12, BASE - 22, x1 - x0 + 24, 22, 21);
}
function alfonso(g: Ctx, x: number) {
  // the Alfonso XII monument: a curved colonnade and the king on his column
  R(g, x - 90, BASE - 40, 180, 40, 43); R(g, x - 90, BASE - 44, 180, 4, 18);
  for (let k = x - 86; k < x + 88; k += 7) { R(g, k, BASE - 38, 3, 30, 18); P(g, k + 1, BASE - 38, 41); }
  R(g, x - 16, BASE - 74, 32, 34, 43); R(g, x - 6, BASE - 104, 12, 30, 18); R(g, x - 6, BASE - 104, 2, 30, 41);
  R(g, x - 5, BASE - 116, 10, 12, 16); R(g, x - 3, BASE - 122, 5, 6, 16); R(g, x + 3, BASE - 116, 6, 3, 16);
}
const midArt = (g: Ctx) => {
  slabs(g, 0, 2200, BASE, 7, 42, 43);
  dither(g, 0, BASE - 40, 2200, 40, 42, 43, 0.15);
  torre(g, SPOT(1)); palacio(g, SPOT(2)); plazaMayor(g, SPOT(3)); metropolis(g, SPOT(5)); cibeles(g, SPOT(7));
  retiro(g, SPOT(8) - 60, SPOT(11) + 120); alfonso(g, SPOT(9) + 80);
  // the low Debod hill and its gates at the start
  R(g, 0, BASE - 12, 250, 12, 21); E(g, 120, BASE - 12, 100, 8, 21);
  R(g, 0, BASE, 2200, 20, 31);
};
const mid: Layer = {
  parallax: 0.5, parallaxY: 0.25,
  paint(g, cx, cy, t) {
    const im = img('mid', 2200, 236, midArt);
    g.drawImage(im, cx, 0, 320, 236, 0, -cy + 1, 320, 236);
    sol(g, SPOT(4) - cx, t);
    // warm haze over the skyline's feet
    g.globalAlpha = 0.35; R(g, 0, BASE - 20 - cy, 320, 30, 10); g.globalAlpha = 1;
  },
};

// ── near: plane trees and lamps, kept dim ──
const near: Layer = {
  parallax: 0.75, parallaxY: 0.6,
  paint(g, cx, cy, t) {
    const y0 = 262 - cy;
    if (y0 > 200) return;
    for (let k = Math.floor(cx / 70) - 1; k < Math.floor(cx / 70) + 7; k++) {
      const x = k * 70 - cx + Math.floor(hash(k, 1) * 30), park = k * 70 > 0.75 * 2880;
      if (hash(k, 2) < 0.5) {
        // a London plane: mottled trunk, a broad crown with the light on its west side
        R(g, x - 2, y0 - 40, 5, 40, 30); P(g, x - 1, y0 - 30, 42); P(g, x + 1, y0 - 20, 42);
        const sway = Math.round(Math.sin(t * 0.8 + k) * 1);
        E(g, x + sway, y0 - 50, 24, 14, park ? 20 : 20); E(g, x - 4 + sway, y0 - 54, 16, 9, 21); for (let j = 0; j < 10; j++) P(g, x - 14 + Math.floor(hash(j, k) * 26) + sway, y0 - 60 + Math.floor(hash(k, j) * 10), 22);
      } else {
        // a fernandina lamp post
        R(g, x, y0 - 36, 2, 36, 1); R(g, x - 3, y0 - 42, 8, 6, 1); R(g, x - 2, y0 - 41, 6, 4, 2); R(g, x - 1, y0 - 2, 4, 2, 1);
      }
    }
  },
};

// the camera spy: a parallax-1 layer that paints nothing but tells the jets where the basins are
const spy: Layer = { parallax: 1, parallaxY: 1, paint(_g, cx, cy) { CAM.x = cx; CAM.y = cy; CAM.world = 'main'; } };

// ambient: poplar fluff (the "pelusa" of Madrid's chopos) drifting across the play band
const fluff: Layer = {
  parallax: 1, parallaxY: 1,
  paint(g, cx, _cy, t) {
    for (let k = 0; k < 22; k++) {
      const x = ((hash(k, 7) * 400 + t * (8 + k % 5) - cx * 0.1) % 360 + 360) % 360 - 20, y = (hash(7, k) * 180 + Math.sin(t * 0.7 + k) * 10 + t * 3) % 180;
      P(g, x, y, 11); if (k % 3 === 0) P(g, x + 1, y, 10);
    }
  },
};

export const layers: Layer[] = [far, mid, near, spy];
export const fore: Layer[] = [fluff];
