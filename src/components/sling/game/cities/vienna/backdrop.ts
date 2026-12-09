// Vienna's sky and depth on a December evening: a violet dusk over a low pink-gold line, a few stars;
// far off, the Wienerwald hills and Schönbrunn's Gloriette on its rise above the palace's long yellow
// front; a mid band of the Innere Stadt (Stephansdom's south tower and its zig-zag roof, the Karlskirche's
// green dome and columns, the Votivkirche's twin spires, the Rathaus tower); a near band of the
// Ringstraße's palaces with lit windows and bare plane trees; and in the play plane the Staatsoper's
// loggia, St. Stephen's great south tower over the square, the Danube Canal's quay wall and, at the
// end, the Prater's lights. Light snow in front.
import type { Ctx, Layer } from '../../api';
import { R, P, E, L, poly, hash } from '../../pix';

type Art = (g: Ctx) => void;
const cache = new Map<string, HTMLCanvasElement>();
function stamp(g: Ctx, key: string, x: number, y: number, w: number, h: number, paint: Art) {
  x = Math.round(x); y = Math.round(y);
  if (x + w <= 0 || x >= 320 || y + h <= 0 || y >= 180) return;
  let im = cache.get(key);
  if (!im) { im = document.createElement('canvas'); im.width = w; im.height = h; const c = im.getContext('2d')!; c.imageSmoothingEnabled = false; paint(c); cache.set(key, im); }
  g.drawImage(im, x, y);
}
function strip(g: Ctx, key: string, ox: number, y: number, w: number, h: number, paint: Art) {
  let im = cache.get(key);
  if (!im) { im = document.createElement('canvas'); im.width = w; im.height = h; const c = im.getContext('2d')!; c.imageSmoothingEnabled = false; paint(c); cache.set(key, im); }
  const sx = Math.max(0, Math.min(w - 320, Math.round(ox)));
  g.drawImage(im, sx, 0, 320, h, 0, Math.round(y), 320, h);
}

// ── sky: violet dusk to a pink-gold line ──
const BANDS: [number, number][] = [[0, 45], [40, 34], [76, 5], [104, 6], [124, 7], [138, 8], [148, 9], [156, 33]];
function skyArt(g: Ctx) {
  BANDS.forEach(([y, c], i) => {
    R(g, 0, y, 320, 240 - y, c);
    if (i) for (let j = -2; j <= 1; j++) for (let x = 0; x < 320; x++) if (((x * 3 + ((y + j) & 1) * 5) & 7) >= j + 4) P(g, x, y + j, BANDS[i - 1][1]);
  });
  for (let j = 0; j < 60; j++) { const x = hash(j, 31) * 320, y = hash(j, 17) * 66; P(g, x, y, j % 5 === 0 ? 11 : j % 3 ? 36 : 37); }
  // a fat winter moon
  E(g, 58, 34, 7, 7, 10); E(g, 56, 33, 6, 6, 11); P(g, 60, 37, 9); P(g, 54, 31, 10);
  for (const [x, y, w] of [[120, 98, 110], [10, 118, 70], [240, 112, 80]]) { R(g, x, y, w, 2, 7); R(g, x + 8, y + 2, w - 16, 1, 8); }
}
export function sky(g: Ctx, _t: number, _x: number, camY: number) {
  const shift = Math.max(0, Math.min(40, Math.round((236 - camY) * 0.17)));
  stamp(g, 'sky', 0, -40 + shift, 320, 240, skyArt);
}

// ── far: Wienerwald, Schönbrunn and the Gloriette ──
function farArt(g: Ctx) {
  const W = 480;
  for (let x = 0; x < W; x++) { const h = 30 + Math.sin(x * 0.013) * 10 + Math.sin(x * 0.041 + 1) * 5; R(g, x, 120 - h, 1, h, 4); }
  for (let x = 0; x < W; x++) { const h = 18 + Math.sin(x * 0.02 + 2) * 6; R(g, x, 120 - h, 1, h, 3); }
  // the Gloriette on its hill: a long arcade with a raised centre and the eagle on top
  const gx = 170, gy = 78;
  poly(g, 3, [gx - 70, 120, gx - 30, gy + 8, gx + 50, gy + 8, gx + 100, 120]);
  R(g, gx - 22, gy, 64, 7, 15); R(g, gx - 22, gy, 64, 1, 16); for (let i = gx - 20; i < gx + 40; i += 5) R(g, i, gy + 2, 2, 5, 13);
  R(g, gx + 4, gy - 6, 12, 6, 15); R(g, gx + 5, gy - 8, 10, 2, 16); P(g, gx + 10, gy - 10, 33); P(g, gx + 9, gy - 10, 33);
  // the palace's long front below, in Maria Theresa yellow gone grey with dusk
  R(g, gx - 60, 104, 150, 12, 31); R(g, gx - 60, 104, 150, 1, 32); R(g, gx - 10, 99, 50, 6, 31);
  for (let i = gx - 57; i < gx + 88; i += 4) { R(g, i, 107, 2, 3, 30); if (hash(i, 5) > 0.5) R(g, i, 107, 2, 3, 33); R(g, i, 112, 2, 2, 30); }
  R(g, 0, 116, W, 4, 3);
}
// ── mid: the Innere Stadt's towers ──
const MID_W = 1200;
function stephansdom(g: Ctx, x: number, base: number) {
  // the long nave with its zig-zag glazed roof, the great south tower's needle
  poly(g, 13, [x, base, x + 90, base, x + 90, base - 34, x + 45, base - 62, x, base - 34]);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const cx = x + 6 + i * 9, cy = base - 36 + j * 6 - Math.max(0, 22 - Math.abs(cx - x - 45)) * 0.9; L(g, cx - 3, cy, cx, cy - 3, 22); L(g, cx, cy - 3, cx + 3, cy, 22); }
  const tx = x + 100;
  poly(g, 14, [tx - 10, base, tx + 10, base, tx + 8, base - 60, tx + 3, base - 104, tx, base - 126, tx - 3, base - 104, tx - 8, base - 60]);
  for (let j = base - 100; j < base - 4; j += 12) { R(g, tx - 2, j, 1, 6, 33); R(g, tx + 2, j + 3, 1, 4, 16); }
  P(g, tx, base - 128, 33);
  // the stump of the north tower with its little cap
  R(g, x - 16, base - 54, 16, 54, 13); E(g, x - 8, base - 56, 6, 4, 19); P(g, x - 8, base - 62, 33);
}
function karlskirche(g: Ctx, x: number, base: number) {
  R(g, x - 30, base - 30, 60, 30, 14); E(g, x, base - 40, 18, 16, 19); R(g, x - 18, base - 40, 36, 10, 19); E(g, x, base - 40, 16, 14, 20);
  R(g, x - 2, base - 66, 4, 10, 19); P(g, x, base - 68, 33);
  for (const cx of [x - 26, x + 22]) { R(g, cx, base - 54, 5, 50, 15); for (let j = base - 52; j < base - 6; j += 6) R(g, cx + 1, j, 3, 1, 16); R(g, cx - 1, base - 56, 7, 2, 15); }
}
function votiv(g: Ctx, x: number, base: number) {
  for (const cx of [x, x + 22]) { R(g, cx - 5, base - 40, 10, 40, 13); poly(g, 13, [cx - 6, base - 40, cx + 6, base - 40, cx, base - 80]); for (let j = base - 70; j < base - 42; j += 6) P(g, cx, j, 33); }
  R(g, x + 5, base - 26, 12, 26, 13);
}
function rathaus(g: Ctx, x: number, base: number) {
  R(g, x - 40, base - 24, 80, 24, 13); R(g, x - 6, base - 64, 12, 40, 14); poly(g, 14, [x - 6, base - 64, x + 6, base - 64, x, base - 86]); P(g, x, base - 88, 33); P(g, x, base - 89, 33);
  for (let i = x - 36; i < x + 36; i += 5) R(g, i, base - 18, 2, 5, hash(i, 2) > 0.6 ? 33 : 12);
}
function midArt(g: Ctx) {
  const base = 150;
  for (let x = 0; x < MID_W; x++) { const h = 14 + Math.floor(hash(Math.floor(x / 14), 3) * 14); R(g, x, base - h, 1, h, 12); }
  rathaus(g, 120, base); votiv(g, 260, base); stephansdom(g, 440, base); karlskirche(g, 700, base);
  // the Prater's wheel far ahead, a ring of lights
  for (let u = 0; u < Math.PI * 2; u += 0.05) P(g, 1040 + Math.cos(u) * 30, base - 50 + Math.sin(u) * 30, Math.floor(u * 20) % 4 === 0 ? 33 : 14);
  L(g, 1040, base - 50, 1030, base, 14); L(g, 1040, base - 50, 1050, base, 14);
  for (let x = 0; x < MID_W; x += 3) if (hash(x, 9) > 0.8) P(g, x, base - 6 - Math.floor(hash(x, 4) * 6), 33);
  R(g, 0, base, MID_W, 20, 12);
}
// ── near: the Ringstraße palaces and its bare plane trees ──
const NEAR_W = 2000;
function nearArt(g: Ctx) {
  const base = 200;
  let x = 0, k = 0;
  while (x < NEAR_W) {
    const w = 60 + Math.floor(hash(k, 1) * 50), h = 56 + Math.floor(hash(k, 2) * 26);
    R(g, x, base - h, w, h, 2); R(g, x, base - h, w, 2, 3); R(g, x, base - h + 8, w, 1, 3);
    if (hash(k, 3) > 0.5) poly(g, 2, [x + w * 0.3, base - h, x + w * 0.7, base - h, x + w * 0.5, base - h - 12]);
    for (let j = base - h + 12; j < base - 14; j += 11) for (let i = x + 4; i < x + w - 5; i += 7) { const lit = hash(i, j) > 0.55; R(g, i, j, 3, 6, lit ? 33 : 1); if (lit) R(g, i, j, 3, 1, 11); }
    x += w + 2; k++;
  }
  for (let t = 20; t < NEAR_W; t += 70) { const tx = t + Math.floor(hash(t, 7) * 20); R(g, tx, base - 34, 2, 34, 1); for (let b = 0; b < 7; b++) { const a = -Math.PI / 2 + (b - 3) * 0.35; L(g, tx, base - 30 + b, tx + Math.cos(a) * 16, base - 30 + b + Math.sin(a) * 16, 1); } }
  R(g, 0, base, NEAR_W, 20, 1);
}
// ── the play plane's set pieces ──
function opera(g: Ctx) {
  // the Staatsoper's loggia: five arches, the bronze horsemen on the attic, lit gold from inside
  R(g, 0, 0, 260, 150, 16); R(g, 0, 0, 260, 3, 17); R(g, 0, 22, 260, 4, 15);
  for (let i = 0; i < 5; i++) { const ax = 40 + i * 40; R(g, ax, 46, 26, 56, 31); E(g, ax + 13, 46, 13, 12, 31); R(g, ax + 3, 50, 20, 52, 33); E(g, ax + 13, 50, 10, 9, 33); R(g, ax + 12, 40, 2, 62, 16); }
  for (let i = 0; i < 12; i++) R(g, 10 + i * 21, 108, 8, 12, 15);
  R(g, 0, 102, 260, 4, 17);
  for (const hx of [60, 190]) { R(g, hx, -10, 14, 10, 19); R(g, hx + 4, -16, 5, 6, 19); P(g, hx + 13, -12, 20); }
  poly(g, 19, [100, 0, 180, 0, 160, -18, 120, -18]);
}
function southTower(g: Ctx) {
  // St. Stephen's south tower, gothic lace on the play plane's edge
  const cx = 60;
  poly(g, 13, [cx - 34, 340, cx + 34, 340, cx + 26, 180, cx + 12, 80, cx, 0, cx - 12, 80, cx - 26, 180]);
  poly(g, 14, [cx - 30, 340, cx + 2, 340, cx + 2, 0, cx - 10, 80, cx - 22, 180]);
  for (let j = 40; j < 330; j += 16) { const w = Math.max(3, (j / 340) * 30); R(g, cx - w / 2, j, 2, 8, 12); R(g, cx + w / 2 - 2, j, 2, 8, 12); P(g, cx, j, 33); }
  for (let j = 200; j < 330; j += 40) { E(g, cx, j, 8, 8, 12); E(g, cx, j, 6, 6, 3); }
  P(g, cx, -2, 33); R(g, cx - 3, -1, 7, 1, 33);
}
export const layers: Layer[] = [
  { parallax: 0.05, parallaxY: 0.04, paint(g, ox, oy) { strip(g, 'far', ox, 40 - oy + 8, 480, 120, farArt); } },
  { parallax: 0.25, parallaxY: 0.12, paint(g, ox, oy) { strip(g, 'mid', ox, 20 - oy + 28, MID_W, 170, midArt); } },
  { parallax: 0.5, parallaxY: 0.3, paint(g, ox, oy) { strip(g, 'near', ox, 40 - oy + 70, NEAR_W, 220, nearArt); } },
  {
    parallax: 1, parallaxY: 1, paint(g, ox, oy) {
      stamp(g, 'opera', 40 - ox, 14 * 16 - oy, 260, 150, opera);
      stamp(g, 'stower', 62 * 16 - ox, 2 * 16 - oy, 120, 340, southTower);
    },
  },
];
export const fore: Layer[] = [{
  parallax: 0, parallaxY: 0, paint(g, _x, _y, t) {
    for (let k = 0; k < 26; k++) { const x = (hash(k, 1) * 340 + t * (6 + hash(k, 3) * 8) + Math.sin(t + k) * 6) % 340 - 10, y = (hash(k, 2) * 200 + t * (10 + hash(k, 4) * 10)) % 190 - 5; P(g, x, y, k % 4 ? 42 : 18); }
  },
}];

/** The B-side: the sewers, black and white like a still of The Third Man; torchlight on wet brick. */
export function sewerSky(g: Ctx, t: number) {
  R(g, 0, 0, 320, 180, 1);
  for (let j = 0; j < 180; j += 8) for (let i = (j / 8) % 2 ? 0 : 12; i < 320; i += 24) { R(g, i, j, 22, 7, 2); R(g, i, j, 22, 1, 3); }
  for (let a = 0; a < 3; a++) { const cx = 50 + a * 110; for (let j = 0; j < 60; j++) { const w = Math.sqrt(Math.max(0, 3600 - (j - 60) * (j - 60))) * 0.9; R(g, cx - w, 120 - j, 1, 1, 16); R(g, cx + w, 120 - j, 1, 1, 16); } }
  const f = 0.6 + Math.sin(t * 9) * 0.1 + Math.sin(t * 23) * 0.05;
  g.save(); g.globalAlpha = 0.18 * f; E(g, 160, 70, 90, 60, 42); g.restore();
  for (let k = 0; k < 10; k++) { const y = (hash(k, 3) * 180 + t * 40) % 180; P(g, hash(k, 1) * 320, y, 16); }
}
