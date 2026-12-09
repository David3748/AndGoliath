// Sling 2: stand-in skies for the shell (title cards and the map's preview) for a city whose pack isn't
// built yet: each city's own sky ramp, light (sun, moon, stars, fog) and a skyline of its own shape, in two
// parallax layers. A city's real pack replaces this as soon as it exists.
import { R, P, PAL, E, poly, hash, dither } from './pix';
import { SW, SH, type Ctx, type Layer } from './api';

type Style = 'towers' | 'bridge' | 'brick' | 'spires' | 'fjord' | 'gables' | 'domes' | 'hilltown' | 'plaza' | 'clock' | 'rowhouse' | 'campus' | 'mall' | 'mill';
interface Look { sky: number[]; light: 'sun' | 'moon' | 'stars' | 'fog' | 'none'; style: Style; far: number; near: number; lit: number; accent: number; mote: number }

const LOOKS: Record<string, Look> = {
  'ellicott-city': { sky: [12, 13, 14, 4, 6, 7, 9], light: 'sun', style: 'mill', far: 15, near: 3, lit: 10, accent: 9, mote: 10 },
  baltimore: { sky: [45, 12, 13, 3, 25, 26, 33], light: 'moon', style: 'rowhouse', far: 14, near: 2, lit: 33, accent: 33, mote: 41 },
  'college-park': { sky: [12, 13, 4, 5, 26, 27, 9], light: 'sun', style: 'campus', far: 4, near: 44, lit: 10, accent: 27, mote: 11 },
  'washington-dc': { sky: [45, 12, 13, 14, 4, 26, 28, 9], light: 'moon', style: 'mall', far: 15, near: 13, lit: 10, accent: 29, mote: 40 },
  chicago: { sky: [12, 13, 14, 15, 16, 17, 18], light: 'sun', style: 'towers', far: 15, near: 13, lit: 11, accent: 21, mote: 41 },
  sf: { sky: [13, 14, 15, 16, 17, 18, 10], light: 'fog', style: 'bridge', far: 16, near: 14, lit: 28, accent: 28, mote: 18 },
  boston: { sky: [12, 13, 14, 15, 42, 43], light: 'stars', style: 'brick', far: 14, near: 24, lit: 10, accent: 27, mote: 41 },
  london: { sky: [45, 12, 13, 14, 15, 4, 6], light: 'moon', style: 'clock', far: 14, near: 12, lit: 10, accent: 28, mote: 16 },
  bergen: { sky: [14, 15, 16, 17, 18], light: 'fog', style: 'fjord', far: 15, near: 13, lit: 10, accent: 21, mote: 18 },
  copenhagen: { sky: [14, 15, 16, 17, 18, 11], light: 'sun', style: 'gables', far: 16, near: 13, lit: 11, accent: 22, mote: 11 },
  prague: { sky: [45, 12, 3, 4, 25, 26, 9], light: 'moon', style: 'spires', far: 4, near: 2, lit: 10, accent: 9, mote: 10 },
  vienna: { sky: [12, 13, 14, 34, 35, 36], light: 'stars', style: 'domes', far: 35, near: 3, lit: 10, accent: 36, mote: 38 },
  budapest: { sky: [45, 12, 13, 24, 25, 26, 33], light: 'moon', style: 'domes', far: 3, near: 1, lit: 33, accent: 33, mote: 33 },
  madrid: { sky: [3, 25, 26, 27, 28, 9, 10], light: 'sun', style: 'plaza', far: 26, near: 24, lit: 11, accent: 9, mote: 11 },
  milan: { sky: [13, 14, 15, 16, 43, 10], light: 'sun', style: 'spires', far: 43, near: 15, lit: 11, accent: 11, mote: 41 },
  florence: { sky: [12, 13, 4, 6, 7, 9, 10], light: 'sun', style: 'domes', far: 31, near: 30, lit: 33, accent: 32, mote: 10 },
  orvieto: { sky: [13, 14, 15, 7, 9, 10], light: 'sun', style: 'hilltown', far: 31, near: 30, lit: 11, accent: 32, mote: 11 },
  rome: { sky: [3, 24, 25, 26, 27, 32, 33], light: 'sun', style: 'domes', far: 31, near: 24, lit: 33, accent: 32, mote: 33 },
  nyc: { sky: [45, 0, 12, 13, 3, 25], light: 'stars', style: 'towers', far: 13, near: 45, lit: 11, accent: 33, mote: 11 },
};
const DEFAULT: Look = { sky: [45, 12, 13, 14, 4], light: 'stars', style: 'towers', far: 13, near: 1, lit: 10, accent: 37, mote: 41 };

const skyCache = new Map<string, HTMLCanvasElement>();
function skyCanvas(id: string, L: Look) {
  let c = skyCache.get(id);
  if (c) return c;
  c = document.createElement('canvas'); c.width = SW; c.height = SH;
  const g = c.getContext('2d')!;
  const n = L.sky.length, band = SH / (n - 0.4);
  for (let i = 0; i < n; i++) {
    const y0 = Math.floor(i * band), y1 = Math.floor((i + 1) * band);
    R(g, 0, y0, SW, y1 - y0, L.sky[i]);
    if (i + 1 < n) { dither(g, 0, y1 - 4, SW, 4, L.sky[i], L.sky[i + 1], 0.5); dither(g, 0, y1 - 8, SW, 4, L.sky[i], L.sky[i + 1], 0.25); }
  }
  // thin cloud streaks
  for (let k = 0; k < 7; k++) {
    const y = 20 + Math.floor(hash(k, 3) * 90), x = Math.floor(hash(k, 9) * SW), w = 30 + Math.floor(hash(k, 5) * 70);
    R(g, x, y, w, 1, L.sky[Math.min(n - 1, Math.floor((y / SH) * n) + 1)]);
    R(g, x + 8, y + 1, w - 20, 1, L.sky[Math.min(n - 1, Math.floor((y / SH) * n) + 1)]);
  }
  skyCache.set(id, c);
  return c;
}

/** A building's silhouette at x (bottom at y), from the style; k is a stable random. */
function building(g: Ctx, st: Style, x: number, y: number, k: number, col: number, lit: number, far: boolean, t: number) {
  const h2 = (a: number) => hash(Math.floor(k * 997), a);
  const win = (bx: number, by: number, w: number, h: number) => {
    if (far) return;
    for (let yy = by + 3; yy < by + h - 2; yy += 4) for (let xx = bx + 2; xx < bx + w - 2; xx += 3) if (hash(xx * 7 + Math.floor(k * 50), yy) < 0.18 + 0.04 * Math.sin(t * 0.3 + xx)) P(g, xx, yy, lit);
  };
  switch (st) {
    case 'towers': case 'mall': {
      const w = 12 + Math.floor(h2(1) * 16), h = (far ? 40 : 24) + Math.floor(h2(2) * (far ? 70 : 50));
      R(g, x, y - h, w, h, col);
      if (h2(3) > 0.6) { R(g, x + Math.floor(w / 2) - 1, y - h - 8, 2, 8, col); }
      if (h2(4) > 0.7) { R(g, x + 2, y - h - 3, w - 4, 3, col); }
      win(x, y - h, w, h); return w + 1 + Math.floor(h2(5) * 4);
    }
    case 'brick': case 'rowhouse': {
      const w = 14 + Math.floor(h2(1) * 8), h = 22 + Math.floor(h2(2) * 14);
      R(g, x, y - h, w, h, col); R(g, x - 1, y - h - 2, w + 2, 2, col);
      if (h2(3) > 0.85) { R(g, x + w / 2 - 2, y - h - 16, 4, 16, col); poly(g, col, [x + w / 2 - 3, y - h - 16, x + w / 2 + 3, y - h - 16, x + w / 2, y - h - 30]); }
      win(x, y - h, w, h); return w;
    }
    case 'gables': case 'fjord': {
      const w = 10 + Math.floor(h2(1) * 6), h = 18 + Math.floor(h2(2) * 12);
      R(g, x, y - h, w, h, col); poly(g, col, [x - 1, y - h, x + w + 1, y - h, x + w / 2, y - h - w * 0.7]);
      win(x, y - h, w, h); return w + 1;
    }
    case 'spires': {
      const w = 10 + Math.floor(h2(1) * 10), h = 26 + Math.floor(h2(2) * 30);
      R(g, x, y - h, w, h, col);
      const sp = h2(3) > 0.45;
      if (sp) { poly(g, col, [x, y - h, x + w, y - h, x + w / 2, y - h - 18 - h2(4) * 22]); P(g, x + Math.floor(w / 2), y - h - 20 - Math.floor(h2(4) * 22), col); }
      else poly(g, col, [x - 1, y - h, x + w + 1, y - h, x + w / 2, y - h - 7]);
      win(x, y - h, w, h); return w + 2;
    }
    case 'domes': case 'clock': case 'plaza': {
      const w = 14 + Math.floor(h2(1) * 14), h = 18 + Math.floor(h2(2) * 22);
      R(g, x, y - h, w, h, col);
      const r = h2(3);
      if (st === 'clock' && r > 0.8) { R(g, x + 3, y - h - 34, 8, 34, col); poly(g, col, [x + 2, y - h - 34, x + 12, y - h - 34, x + 7, y - h - 46]); if (!far) { E(g, x + 7, y - h - 26, 2, 2, lit); } }
      else if (r > 0.6 && st !== 'plaza') { E(g, x + w / 2, y - h, Math.floor(w / 2) - 1, Math.floor(w / 2.4), col); R(g, x + w / 2 - 1, y - h - w / 2.4 - 5, 2, 5, col); }
      else if (r > 0.4) { R(g, x + w - 5, y - h - 14, 5, 14, col); }
      else if (st === 'domes' && !far) { R(g, x + w + 1, y - 18, 3, 18, 19); E(g, x + w + 2, y - 18, 2, 6, 19); return w + 6; }   // a cypress
      win(x, y - h, w, h); return w + 1;
    }
    case 'bridge': case 'campus': case 'mill': case 'hilltown': {
      const w = 12 + Math.floor(h2(1) * 12), h = 12 + Math.floor(h2(2) * 14);
      R(g, x, y - h, w, h, col); poly(g, col, [x - 1, y - h, x + w + 1, y - h, x + w / 2, y - h - 6]);
      if (st === 'campus' && h2(3) > 0.8) { R(g, x + w / 2 - 2, y - h - 20, 4, 20, col); poly(g, col, [x + w / 2 - 3, y - h - 20, x + w / 2 + 3, y - h - 20, x + w / 2, y - h - 32]); }
      win(x, y - h, w, h); return w + 1;
    }
  }
}

function skyline(L: Look, far: boolean): Layer {
  const col = far ? L.far : L.near, base = far ? 140 : 168, period = 640;
  return {
    parallax: far ? 0.12 : 0.35, parallaxY: 0,
    paint(g: Ctx, camX: number, _camY: number, t: number) {
      const off = ((camX % period) + period) % period;
      // ground masses first: hills / fjord walls / the mesa
      if (L.style === 'fjord' && far) { poly(g, 14, [-10, base, 60 - off % 40, 60, 150, base]); poly(g, 15, [120, base, 230, 50, 340, base]); }
      if (L.style === 'bridge' && far) {
        const bx = 200 - (off % period) * 1;
        poly(g, col, [-10, base, 80, 110, 180, base]);
        for (const tx of [bx, bx + 110]) { R(g, tx, 70, 4, base - 70, 27); R(g, tx - 1, 84, 6, 2, 27); R(g, tx - 1, 104, 6, 2, 27); }
        for (let i = 0; i <= 110; i += 2) P(g, bx + 2 + i, Math.round(72 + 30 * Math.pow((i - 55) / 55, 2) * -1 + 30), 27);
        R(g, bx - 60, 118, 230, 2, 27);
      }
      if (L.style === 'hilltown' && !far) poly(g, col, [-10, SH, -10, 150, 40, 120, 260, 118, 330, 150, 330, SH]);
      let x = -off;
      let k = 0;
      while (x < SW + 40) {
        const kk = Math.floor((x + off) / 7) + (far ? 1000 : 0) + k;
        x += building(g, L.style, Math.round(x), base - (L.style === 'hilltown' && !far ? 30 : 0), kk / 997 + (far ? 0.5 : 0), col, L.lit, far, t);
        k++;
      }
      R(g, 0, base, SW, SH - base, col);
      if (!far && (L.style === 'rowhouse' || L.style === 'gables' || L.style === 'bridge' || L.style === 'fjord' || L.style === 'mall')) {
        // water in front, with shimmer
        R(g, 0, base + 2, SW, SH - base - 2, 12);
        for (let i = 0; i < 26; i++) { const wx = Math.floor((hash(i, 2) * SW + t * 6 * (1 + hash(i, 4))) % SW), wy = base + 5 + Math.floor(hash(i, 7) * (SH - base - 6)); R(g, wx, wy, 3 + Math.floor(hash(i, 1) * 5), 1, (Math.floor(t * 2 + i) % 3) ? 13 : L.lit); }
      }
    },
  };
}

export interface Backdrop { sky(g: Ctx, t: number, camX: number, camY: number): void; layers: Layer[]; accent: number; mote: number }
const cache = new Map<string, Backdrop>();
export function fallbackBackdrop(id: string): Backdrop {
  let b = cache.get(id);
  if (b) return b;
  const L = LOOKS[id] ?? DEFAULT;
  b = {
    accent: L.accent, mote: L.mote,
    sky(g: Ctx, t: number) {
      g.drawImage(skyCanvas(id, L), 0, 0);
      if (L.light === 'stars' || L.light === 'moon') for (let i = 0; i < 40; i++) { const x = Math.floor(hash(i, 11) * SW), y = Math.floor(hash(i, 12) * 90); if (hash(i, 13) + 0.2 * Math.sin(t * 2 + i) > 0.35) P(g, x, y, hash(i, 14) > 0.8 ? 41 : 42); }
      if (L.light === 'moon') { E(g, 252, 34, 7, 7, 10); E(g, 255, 32, 6, 6, L.sky[0]); }
      if (L.light === 'sun') { const y = 112; E(g, 238, y, 15, 15, L.sky[L.sky.length - 1]); E(g, 238, y, 11, 11, 10); E(g, 238, y, 8, 8, 11); }
      if (L.light === 'fog') for (let i = 0; i < 4; i++) { const y = 96 + i * 16, x = ((i * 90 + t * (4 + i)) % 420) - 100; g.globalAlpha = 0.35; R(g, x, y, 220, 6, 18); R(g, x + 30, y - 3, 140, 3, 18); g.globalAlpha = 1; }
    },
    layers: [skyline(L, true), skyline(L, false)],
  };
  cache.set(id, b);
  void PAL;
  return b;
}
