// Prague's sky and depth at blue hour in Advent: the floodlit castle on its hill far off (it drifts
// closer as you go), the Old Town's spires (Týn's two black towers with their gold balls, the
// Clementinum's observatory, St. Nicholas's dome), the Vltava, Malá Strana's green dome and belfry;
// a near band of snowy roofs and lit windows; and, in the play plane, the Old Town Hall tower with
// the astronomical dial, the Old Town Bridge Tower, Charles Bridge's parapet, the Malá Strana tower
// and St. Vitus's south tower over the Golden Gate. Light snow in front.
import type { Ctx, Layer } from '../../api';
import { R, P, E, L, poly, hash } from '../../pix';

type Art = (g: Ctx) => void;
const cache = new Map<string, HTMLCanvasElement>();
/** Rasterize once, then blit (whole px). */
function stamp(g: Ctx, key: string, x: number, y: number, w: number, h: number, paint: Art) {
  x = Math.round(x); y = Math.round(y);
  if (x + w <= 0 || x >= 320 || y + h <= 0 || y >= 180) return;
  let im = cache.get(key);
  if (!im) { im = document.createElement('canvas'); im.width = w; im.height = h; const c = im.getContext('2d')!; c.imageSmoothingEnabled = false; paint(c); cache.set(key, im); }
  g.drawImage(im, x, y);
}
/** A strip wider than the screen, rasterized once and windowed. */
function strip(g: Ctx, key: string, ox: number, y: number, w: number, h: number, paint: Art) {
  let im = cache.get(key);
  if (!im) { im = document.createElement('canvas'); im.width = w; im.height = h; const c = im.getContext('2d')!; c.imageSmoothingEnabled = false; paint(c); cache.set(key, im); }
  const sx = Math.max(0, Math.min(w - 320, Math.round(ox)));
  g.drawImage(im, sx, 0, 320, h, 0, Math.round(y), 320, h);
}

// ── sky ──
const BANDS: [number, number][] = [[0, 12], [46, 13], [78, 14], [104, 15], [122, 6], [134, 7], [143, 8], [150, 9], [157, 33]];
function skyArt(g: Ctx) {
  BANDS.forEach(([y, c], i) => {
    R(g, 0, y, 320, 240 - y, c);
    if (i) for (let j = -2; j <= 1; j++) for (let x = 0; x < 320; x++) if (((x * 3 + ((y + j) & 1) * 5) & 7) >= j + 4) P(g, x, y + j, BANDS[i - 1][1]);
  });
  for (let j = 0; j < 70; j++) { const x = hash(j, 71) * 320, y = hash(j, 13) * 70; P(g, x, y, j % 5 === 0 ? 18 : j % 3 ? 14 : 15); if (j % 17 === 0) { P(g, x - 1, y, 14); P(g, x + 1, y, 14); } }
  // a thin moon
  E(g, 262, 30, 5, 5, 18); E(g, 264, 29, 5, 5, 12); P(g, 259, 30, 11);
  // long low cloud bars lit gold from beneath
  for (const [x, y, w] of [[10, 112, 90], [140, 126, 120], [230, 106, 70]]) { R(g, x, y, w, 2, 14); R(g, x + 6, y + 2, w - 14, 1, 7); R(g, x + 10, y + 3, w - 30, 1, 8); }
}
export function sky(g: Ctx, t: number, _x: number, camY: number) {
  const shift = Math.max(0, Math.min(40, Math.round((236 - camY) * 0.17)));
  stamp(g, 'sky', 0, -40 + shift, 320, 240, skyArt);
  if (Math.floor(t * 1.5) % 9 === 0) P(g, 41 - 0, 18 - 40 + shift + 40, 18);
}

// ── shapes ──
/** A gothic spire: a square tower, a steep needle roof, four corner spirelets with gold balls. */
function gothicTower(g: Ctx, x: number, base: number, w: number, h: number, roofH: number, body: number, roof: number, lit: number, gold = true) {
  R(g, x, base - h, w, h, body);
  for (let j = base - h + 6; j < base - 4; j += 9) { R(g, x + 2, j, 2, 5, lit); R(g, x + w - 4, j, 2, 5, lit); }
  const top = base - h;
  poly(g, roof, [x - 1, top, x + w + 1, top, x + w / 2 + 0.5, top - roofH]);
  for (const sx of [x - 2, x + w - 1]) { poly(g, roof, [sx, top + 1, sx + 3, top + 1, sx + 1.5, top - roofH * 0.45]); if (gold) P(g, sx + 1, Math.round(top - roofH * 0.45) - 1, 33); }
  for (const sx of [x + w * 0.3, x + w * 0.62]) poly(g, roof, [sx - 1.5, top - 2, sx + 1.5, top - 2, sx, top - roofH * 0.62]);
  if (gold) { P(g, Math.round(x + w / 2), top - roofH - 1, 33); P(g, Math.round(x + w / 2), top - roofH - 2, 10); }
}
function dome(g: Ctx, cx: number, base: number, r: number, c: number, lite: number) {
  E(g, cx, base, r, r, c); R(g, cx - r - 1, base, r * 2 + 3, r, c);
  for (let j = -r; j < 0; j += 3) R(g, cx - Math.floor(Math.sqrt(r * r - j * j)) + 1, base + j, 2, 1, lite);
  R(g, cx - 1, base - r - 6, 3, 6, c); P(g, cx, base - r - 8, 33); P(g, cx, base - r - 7, c);
}
function windows(g: Ctx, x: number, y: number, w: number, h: number, seed: number, rate: number) {
  for (let j = y + 2; j < y + h - 2; j += 5) for (let i = x + 2; i < x + w - 2; i += 4) if (hash(i * 3 + seed, j) < rate) R(g, i, j, 1, 2, hash(i, j + seed) < 0.3 ? 11 : 33);
}

// ── far: the castle on its hill, floodlit gold, Petřín's lookout tower beside it ──
function farArt(g: Ctx) {
  // the hill
  for (let x = 0; x < 520; x++) { const y = 62 + Math.round(Math.sin(x / 70) * 6 + Math.sin(x / 23) * 2 + (x < 120 ? (120 - x) * -0.08 : 0)); R(g, x, y, 1, 80, 13); if (hash(x, 3) < 0.4) P(g, x, y - 1, 13); }
  // Petřín: a lattice tower on the wooded crest
  const px = 60; L(g, px - 6, 52, px, 22, 14); L(g, px + 6, 52, px, 22, 14); R(g, px - 1, 18, 3, 6, 14); L(g, px - 4, 44, px + 4, 44, 14); L(g, px - 3, 36, px + 3, 36, 14); P(g, px, 16, 33);
  // the castle: a long floodlit front over the ramparts, St. Vitus's spires and main tower rising behind
  const cx = 300;
  R(g, cx - 110, 56, 230, 12, 32); R(g, cx - 110, 56, 230, 1, 33); R(g, cx - 110, 67, 230, 2, 31);
  for (let i = cx - 106; i < cx + 116; i += 5) { R(g, i, 59, 2, 3, 10); R(g, i, 63, 2, 2, 31); }
  R(g, cx - 110, 69, 230, 10, 14); for (let i = cx - 110; i < cx + 120; i += 7) R(g, i, 70 + (i % 3), 3, 1, 15);
  // St. Vitus: two west spires, the nave's buttresses, the great south tower with its baroque helmet
  const vx = cx + 10;
  R(g, vx - 40, 40, 70, 16, 31); for (let i = vx - 38; i < vx + 30; i += 6) { poly(g, 30, [i, 40, i + 3, 40, i + 1.5, 31]); R(g, i + 1, 44, 1, 8, 33); }
  gothicTower(g, vx + 30, 56, 8, 34, 22, 31, 30, 33, false); gothicTower(g, vx + 42, 56, 8, 34, 22, 31, 30, 33, false);
  R(g, vx - 22, 18, 12, 38, 32); R(g, vx - 22, 18, 1, 38, 33); R(g, vx - 19, 24, 2, 6, 10); R(g, vx - 15, 24, 2, 6, 10);
  E(g, vx - 16, 15, 7, 5, 21); R(g, vx - 17, 4, 3, 8, 21); E(g, vx - 16, 7, 3, 2, 22); P(g, vx - 16, 2, 33); E(g, vx - 16, 34, 3, 3, 10);
  // a haze of floodlight under the castle
  for (let x = cx - 120; x < cx + 130; x++) if ((x & 1) === 0) P(g, x, 79, 15);
}
// ── mid: Old Town's spires, the river, Malá Strana ──
const MID_W = 1500;
function midArt(g: Ctx) {
  const base = 100;
  // the Old Town roofline, 0-430
  for (let x = 0; x < 440; x += 12) { const h = 18 + Math.round(hash(x, 7) * 16); R(g, x, base - h, 12, h + 60, 13); poly(g, 13, [x - 1, base - h, x + 13, base - h, x + 6, base - h - 7]); windows(g, x, base - h + 3, 12, h, x, 0.25); }
  // Týn: two black gothic towers with gold balls
  gothicTower(g, 120, base - 10, 14, 60, 34, 12, 2, 33); gothicTower(g, 150, base - 10, 14, 60, 34, 12, 2, 33);
  R(g, 134, base - 46, 16, 36, 12); poly(g, 2, [133, base - 46, 151, base - 46, 142, base - 58]); R(g, 140, base - 36, 4, 7, 33);
  // the Clementinum's astronomical tower with Atlas on top
  R(g, 300, base - 52, 14, 52, 13); poly(g, 14, [298, base - 52, 316, base - 52, 307, base - 62]); R(g, 306, base - 68, 3, 6, 33); R(g, 304, base - 40, 6, 1, 33);
  // Old Town's St. Nicholas: a green dome
  dome(g, 220, base - 34, 13, 21, 22); R(g, 204, base - 34, 32, 34, 14); windows(g, 204, base - 32, 32, 30, 220, 0.4);
  // the river, 430-1060: the far embankment, gold light laid on the water
  R(g, 430, base + 8, 640, 60, 12);
  for (let x = 430; x < 1070; x++) { if (hash(x, 1) < 0.2) R(g, x, base + 10 + Math.floor(hash(x, 2) * 40), 2 + Math.floor(hash(x, 5) * 4), 1, hash(x, 3) < 0.25 ? 32 : 13); }
  R(g, 430, base + 6, 640, 2, 14);
  // the far bank across the Vltava: embankment houses with lit windows, the National Theatre's gold
  // crest, the Rudolfinum's balustrade; a quay wall with a row of lamps, their light broken on the water
  for (let x = 434; x < 1050; x += 0) {
    const w = 10 + Math.floor(hash(x, 21) * 8), h = 14 + Math.floor(hash(x, 22) * 12);
    if (x > 560 && x < 610) { x = 612; continue; }
    R(g, x, base - h, w, h + 6, hash(x, 23) < 0.5 ? 13 : 14); R(g, x, base - h, 1, h + 6, 15);
    poly(g, 2, [x - 1, base - h, x + w + 1, base - h, x + w / 2, base - h - 5]); L(g, x - 1, base - h, x + w / 2, base - h - 5, 15);
    windows(g, x, base - h + 2, w, h, x * 3, 0.32);
    x += w + (hash(x, 24) < 0.3 ? 2 : 0);
  }
  // the National Theatre: a dark roof with a gilded crest and two chariots at the corners
  R(g, 562, base - 26, 48, 32, 14); R(g, 562, base - 26, 48, 1, 15); windows(g, 562, base - 22, 48, 24, 5, 0.55);
  poly(g, 12, [560, base - 26, 612, base - 26, 600, base - 42, 572, base - 42]); R(g, 572, base - 43, 28, 1, 33);
  for (let i = 574; i < 600; i += 3) P(g, i, base - 44, 32);
  for (const sx of [561, 607]) { R(g, sx, base - 32, 4, 6, 12); P(g, sx + 1, base - 33, 33); P(g, sx + 3, base - 34, 33); }
  // quay wall and its lamps
  R(g, 430, base + 2, 640, 4, 2); R(g, 430, base + 2, 640, 1, 14);
  for (let x = 438; x < 1066; x += 16) { P(g, x, base, 33); P(g, x, base + 1, 1); for (let j = base + 10; j < base + 40; j += 3) if (hash(x, j) < 0.7) R(g, x - 1 + Math.floor(hash(j, x) * 3), j, 1 + Math.floor(hash(x + 1, j) * 2), 1, j < base + 22 ? 32 : 31); }
  // the Old Town weir: a long diagonal line of foam across the river
  for (let x = 690; x < 840; x++) { const y = base + 24 + Math.floor((x - 690) * 0.12); P(g, x, y, (x & 1) ? 15 : 41); if (hash(x, 8) < 0.5) P(g, x, y + 1, 14); if (hash(x, 9) < 0.25) P(g, x, y - 1, 15); }
  // Malá Strana: the green dome and belfry of St. Nicholas, terraced roofs up to the castle
  for (let x = 1050; x < MID_W; x += 10) { const h = 26 + Math.round(hash(x, 9) * 18) + Math.max(0, (x - 1150) / 10); R(g, x, base - h, 10, h + 60, 13); poly(g, 13, [x - 1, base - h, x + 11, base - h, x + 5, base - h - 6]); windows(g, x, base - h + 3, 10, h, x, 0.3); }
  dome(g, 1160, base - 52, 16, 21, 22); R(g, 1140, base - 52, 40, 52, 14); windows(g, 1140, base - 50, 40, 48, 3, 0.45);
  R(g, 1188, base - 88, 12, 88, 14); E(g, 1194, base - 92, 7, 6, 21); R(g, 1193, base - 104, 3, 10, 21); P(g, 1194, base - 106, 33); R(g, 1191, base - 76, 2, 6, 33);
}
// ── near: snowy roofs and chimneys (Old Town), the embankment (river), Malá Strana's stepped roofs ──
const NEAR_W = 2500;
function nearArt(g: Ctx) {
  const base = 150;
  for (let x = 0; x < NEAR_W; x += 0) {
    const w = 26 + Math.floor(hash(x, 11) * 30);
    const river = x > 820 && x < 1760;
    if (river) {
      R(g, x, base + 6, w, 60, 12);
      R(g, x, base + 4, w, 2, 15);
      for (let i = x; i < x + w; i += 9) if (hash(i, 6) < 0.6) R(g, i, base + 9 + Math.floor(hash(i, 7) * 8), 4, 1, 14);
      // a moored river boat, its cabin lit for an Advent dinner cruise
      if (hash(x, 31) < 0.35 && w > 34) {
        const bx = x + 3, by = base + 12;
        poly(g, 1, [bx, by, bx + w - 6, by, bx + w - 10, by + 5, bx + 3, by + 5]); R(g, bx + 1, by, w - 8, 1, 14);
        R(g, bx + 5, by - 6, w - 18, 6, 2); R(g, bx + 5, by - 7, w - 18, 1, 15);
        for (let i = bx + 7; i < bx + w - 15; i += 4) R(g, i, by - 4, 2, 2, hash(i, 3) < 0.7 ? 33 : 13);
        for (let i = bx + 6; i < bx + w - 14; i += 5) if (hash(i, 9) < 0.5) R(g, i, by + 6 + Math.floor(hash(i, 2) * 4), 3, 1, 32);
        P(g, bx + w - 12, by - 9, 33); L(g, bx + w - 12, by - 8, bx + w - 12, by - 1, 1);
      }
    } else {
      const h = 34 + Math.floor(hash(x, 12) * 24) + (x >= 1760 ? 10 : 0);
      R(g, x, base - h, w, h + 60, 2);
      poly(g, 2, [x - 2, base - h, x + w + 2, base - h, x + w / 2, base - h - 12]);
      // snow on the ridge and eaves
      L(g, x - 2, base - h, x + w / 2, base - h - 12, 43); L(g, x + w / 2, base - h - 12, x + w + 2, base - h, 15);
      R(g, x, base - h + 1, w, 1, 15);
      if (hash(x, 2) < 0.6) { const cx = x + 4 + Math.floor(hash(x, 4) * (w - 8)); R(g, cx, base - h - 16, 4, 10, 3); R(g, cx - 1, base - h - 17, 6, 2, 43); }
      for (let j = base - h + 6; j < base + 10; j += 8) for (let i = x + 3; i < x + w - 4; i += 6) if (hash(i, j) < 0.32) { R(g, i, j, 3, 4, 33); R(g, i + 1, j + 1, 1, 2, 11); }
      R(g, x + w - 1, base - h, 1, h + 60, 3);
    }
    x += w;
  }
}
// ── the play plane's set pieces (parallax 1) ──
const T = 16;
function orloj(g: Ctx, t: number, ox: number, oy: number) {
  // the Old Town Hall tower face behind room 3: tracery, the dial, the calendar plate beneath
  stamp(g, 'townhall', 36 * T - ox, 0 - oy, 24 * T, 23 * T, (c) => {
    R(c, 0, 0, 24 * T, 23 * T, 3);
    for (let j = 0; j < 23 * T; j += 8) { R(c, 0, j, 24 * T, 1, 2); for (let i = (j / 8) & 1 ? 0 : 12; i < 24 * T; i += 24) R(c, i, j, 1, 8, 2); }
    for (let j = 4; j < 23 * T; j += 8) for (let i = 4; i < 24 * T; i += 24) if (hash(i, j) < 0.3) R(c, i, j, 6, 1, 4);
    // gothic pinnacles framing the dial
    for (const px of [5 * T, 23 * T - 8]) { R(c, px, 3 * T, 8, 18 * T, 44); R(c, px, 3 * T, 2, 18 * T, 5); for (let j = 3 * T; j < 21 * T; j += 14) poly(c, 5, [px - 2, j, px + 10, j, px + 4, j - 8]); }
    // the arch over the dial
    for (let a = 0; a <= Math.PI; a += 0.01) { const x = 14 * T + Math.cos(a) * 112, y = 12 * T - Math.sin(a) * 120; R(c, x, y, 3, 3, 44); P(c, x, y, 5); }
    // the calendar plate under the dial (Mánes's zodiac months, a ring of tiny medallions)
    E(c, 14 * T, 21 * T, 34, 30, 2); E(c, 14 * T, 21 * T, 32, 28, 32); E(c, 14 * T, 21 * T, 24, 21, 21); E(c, 14 * T, 21 * T, 10, 9, 32);
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; E(c, 14 * T + Math.cos(a) * 28, 21 * T + Math.sin(a) * 25, 2, 2, 10); }
  });
  // the dial: blue day, black night, the orange dawn/dusk bands, the gold Roman ring, zodiac and hands
  const cx = 50 * T - ox, cy = 12 * T + 8 - oy;
  if (cx < -120 || cx > 440) return;
  stamp(g, 'dial', cx - 92, cy - 92, 184, 184, (c) => {
    const o = 92;
    E(c, o, o, 90, 90, 1); E(c, o, o, 88, 88, 32); E(c, o, o, 84, 84, 31);
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; const x = o + Math.cos(a) * 86, y = o + Math.sin(a) * 86; R(c, x - 1, y - 1, 3, 3, 33); P(c, x, y, 11); }
    E(c, o, o, 80, 80, 14);                               // day sky
    for (let y = -80; y <= 80; y++) for (let x = -80; x <= 80; x++) { const d = x * x + y * y; if (d > 6400) continue; if (y > 24 && d > 900) P(c, o + x, o + y, y > 40 ? 1 : 25); else if (y > 10 && d > 900) P(c, o + x, o + y, 30); }
    for (let a = 0; a < Math.PI * 2; a += 0.005) { P(c, o + Math.cos(a) * 66, o + Math.sin(a) * 66, 33); P(c, o + Math.cos(a) * 64, o + Math.sin(a) * 64, 32); }
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 - Math.PI / 2; const x = o + Math.cos(a) * 73, y = o + Math.sin(a) * 73; R(c, x - 2, y - 3, 1, 6, 11); R(c, x + 1, y - 3, 1, 6, 11); }
    // the zodiac ring, off-centre
    for (let a = 0; a < Math.PI * 2; a += 0.006) { P(c, o + Math.cos(a) * 44, o - 16 + Math.sin(a) * 44, 33); }
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; E(c, o + Math.cos(a) * 44, o - 16 + Math.sin(a) * 44, 2, 2, 10); }
    E(c, o, o, 5, 5, 33); E(c, o, o, 3, 3, 11);
  });
  // the hands turn (the sun on the gold hand, the half-dark moon)
  const ha = t * 0.25 - Math.PI / 2, ma = t * 0.21;
  L(g, cx, cy, cx + Math.cos(ha) * 70, cy + Math.sin(ha) * 70, 33, 2);
  E(g, Math.round(cx + Math.cos(ha) * 50), Math.round(cy + Math.sin(ha) * 50), 5, 5, 11); E(g, Math.round(cx + Math.cos(ha) * 50), Math.round(cy + Math.sin(ha) * 50), 3, 3, 33);
  const mx = Math.round(cx + Math.cos(ma) * 38), my = Math.round(cy + Math.sin(ma) * 38);
  L(g, cx, cy, mx, my, 32); E(g, mx, my, 4, 4, 18); E(g, mx + 2, my, 3, 4, 1);
  // Death rings the bell, a little skeleton beside the dial
  const sx = 40 * T + 12 - ox + 26, sy = 13 * T - oy;
  R(g, sx, sy - 14, 5, 14, 18); R(g, sx + 1, sy - 13, 1, 12, 1); R(g, sx + 3, sy - 13, 1, 12, 1); E(g, sx + 2, sy - 17, 3, 3, 18); P(g, sx + 1, sy - 17, 1); P(g, sx + 3, sy - 17, 1);
  const ring = Math.sin(t * 6) > 0 ? -2 : 0; L(g, sx + 5, sy - 10, sx + 9, sy - 14 + ring, 18); E(g, sx + 10, sy - 13 + ring, 2, 2, 33);
}
function bridgeTower(g: Ctx, key: string, x: number, base: number, w: number, ox: number, oy: number) {
  // a gothic bridge tower: blackened stone, a steep slate roof with corner turrets, a gate arch, gold balls
  stamp(g, key, x - ox - 12, base - 220 - oy, w + 24, 220, (c) => {
    const X = 12, H = 150, B = 220;
    R(c, X, B - H, w, H, 3); R(c, X, B - H, 2, H, 44); R(c, X + w - 3, B - H, 3, H, 2);
    for (let j = B - H + 4; j < B; j += 8) { R(c, X, j, w, 1, 2); }
    // sculpture band and the coats of arms
    R(c, X + 4, B - 92, w - 8, 18, 44); for (let i = X + 8; i < X + w - 8; i += 14) { R(c, i, B - 88, 6, 10, 4); P(c, i + 2, B - 86, 33); }
    // tracery windows
    for (const wx of [X + 10, X + w - 18]) { R(c, wx, B - 132, 8, 22, 1); poly(c, 1, [wx, B - 132, wx + 8, B - 132, wx + 4, B - 140]); R(c, wx + 3, B - 130, 2, 18, 12); }
    // gate arch (the deck passes through)
    R(c, X + w / 2 - 14, B - 34, 28, 34, 1); E(c, X + w / 2, B - 34, 14, 12, 1); R(c, X + w / 2 - 12, B - 32, 24, 32, 0); E(c, X + w / 2, B - 34, 12, 10, 0);
    // roof
    poly(c, 2, [X - 4, B - H, X + w + 4, B - H, X + w / 2, B - H - 64]);
    for (let j = 6; j < 60; j += 6) L(c, X + w / 2 - (60 - j) * (w / 2 + 4) / 64, B - H - j, X + w / 2 + (60 - j) * (w / 2 + 4) / 64, B - H - j, 12);
    for (const tx of [X - 6, X + w + 1]) { R(c, tx, B - H - 10, 5, 12, 3); poly(c, 2, [tx - 1, B - H - 10, tx + 6, B - H - 10, tx + 2.5, B - H - 34]); P(c, tx + 2, B - H - 35, 33); }
    P(c, X + w / 2, B - H - 66, 33); P(c, X + w / 2, B - H - 67, 11);
    R(c, X, B - H, w, 2, 44);
  });
}
function vitus(g: Ctx, t: number, ox: number, oy: number) {
  // St. Vitus from the third courtyard: the great south tower (gold clock, green baroque helmet) and
  // the Golden Gate's three arches under the Last Judgement mosaic
  // the nave runs on west of the tower, to the room's edge: wall, a buttress, one tall window
  stamp(g, 'vitusW', 259 * T - ox, -60 - oy, 3 * T, 60 + 11 * T, (c) => {
    const B = 60 + 11 * T;
    R(c, 0, B - 150, 3 * T, 150, 13); for (let j = B - 150; j < B; j += 6) R(c, 0, j, 3 * T, 1, 12);
    R(c, 6, B - 150, 8, 150, 14); R(c, 6, B - 150, 1, 150, 15); poly(c, 14, [5, B - 150, 15, B - 150, 10, B - 172]);
    R(c, 24, B - 130, 12, 60, 1); poly(c, 1, [24, B - 130, 36, B - 130, 30, B - 142]); for (let j = B - 128; j < B - 72; j += 6) R(c, 25, j, 10, 3, (j / 6) & 1 ? 21 : 34);
  });
  stamp(g, 'vitus', 262 * T - ox, -60 - oy, 18 * T, 60 + 11 * T, (c) => {
    const B = 60 + 11 * T;
    // nave wall with buttresses and tall windows
    R(c, 0, B - 150, 18 * T, 150, 13);
    for (let i = 8; i < 18 * T; i += 36) { R(c, i, B - 150, 8, 150, 14); poly(c, 14, [i - 1, B - 150, i + 9, B - 150, i + 4, B - 172]); R(c, i + 14, B - 130, 12, 60, 1); poly(c, 1, [i + 14, B - 130, i + 26, B - 130, i + 20, B - 142]); for (let j = B - 128; j < B - 72; j += 6) R(c, i + 15, j, 10, 3, (j / 6) & 1 ? 34 : 21); }
    // the great south tower
    const tx = 40, tw = 46;
    R(c, tx, B - 220, tw, 220, 14); R(c, tx, B - 220, 3, 220, 15); R(c, tx + tw - 3, B - 220, 3, 220, 13);
    // ashlar courses, lit from the upper left, dithered into shadow down the right
    for (let j = B - 220; j < B; j += 6) { R(c, tx + 3, j, tw - 6, 1, 13); for (let i = tx + 4 + ((j / 6) & 1) * 6; i < tx + tw - 4; i += 12) P(c, i, j + 3, 13); }
    for (let j = B - 220; j < B; j++) for (let i = tx + tw - 12; i < tx + tw - 3; i++) if (((i + j) & 1) === 0 && (i - (tx + tw - 12)) * 2 > (j & 7)) P(c, i, j, 13);
    // buttresses with pinnacles up the corners
    for (const bx of [tx - 4, tx + tw]) { R(c, bx, B - 180, 4, 180, 13); R(c, bx, B - 180, 1, 180, 15); for (let j = B - 180; j < B; j += 40) poly(c, 14, [bx - 1, j, bx + 5, j, bx + 2, j - 9]); }
    // gothic lancets with tracery
    for (let j = B - 90; j < B - 20; j += 40) for (const wx of [tx + 9, tx + 27]) {
      R(c, wx, j, 10, 24, 1); poly(c, 1, [wx, j, wx + 10, j, wx + 5, j - 7]); R(c, wx + 4, j - 3, 2, 27, 13); R(c, wx + 1, j + 8, 8, 1, 13);
      for (let q = j + 2; q < j + 22; q += 3) { P(c, wx + 2, q, 12); P(c, wx + 7, q + 1, 12); }
    }
    // the Renaissance gilded grille in the great window, glinting
    const gx0 = tx + 9, gy0 = B - 148;
    R(c, gx0, gy0, 28, 40, 1); poly(c, 1, [gx0, gy0, gx0 + 28, gy0, gx0 + 14, gy0 - 12]);
    for (let q = 0; q < 40; q += 4) for (let i = 0; i < 28; i += 4) { P(c, gx0 + i + ((q >> 2) & 1) * 2, gy0 + q, 33); P(c, gx0 + i + 1 + ((q >> 2) & 1) * 2, gy0 + q + 1, 32); P(c, gx0 + i + ((q >> 2) & 1) * 2, gy0 + q + 2, 31); }
    for (let i = 0; i < 28; i += 7) R(c, gx0 + i, gy0, 1, 40, 32);
    // the gallery balustrade under the helmet
    R(c, tx - 6, B - 222, tw + 12, 3, 15); R(c, tx - 6, B - 219, tw + 12, 1, 12); for (let i = tx - 5; i < tx + tw + 6; i += 3) R(c, i, B - 228, 1, 6, 15); R(c, tx - 6, B - 229, tw + 12, 1, 42);
    E(c, tx + tw / 2, B - 236, 26, 18, 21); E(c, tx + tw / 2, B - 238, 22, 14, 22); R(c, tx + tw / 2 - 4, B - 262, 9, 14, 21); E(c, tx + tw / 2, B - 262, 6, 5, 22); R(c, tx + tw / 2, B - 278, 1, 12, 33);
    // the gold clock faces
    E(c, tx + tw / 2, B - 172, 9, 9, 1); E(c, tx + tw / 2, B - 172, 8, 8, 32); E(c, tx + tw / 2, B - 172, 6, 6, 33); L(c, tx + tw / 2, B - 172, tx + tw / 2, B - 178, 1); L(c, tx + tw / 2, B - 172, tx + tw / 2 + 4, B - 170, 1);
    // the Golden Gate: three pointed arches, the mosaic above them
    const gx = 120;
    R(c, gx - 6, B - 120, 132, 120, 14);
    for (let j = B - 112; j < B - 60; j += 3) for (let i = gx; i < gx + 120; i += 3) P(c, i + ((j / 3) & 1), j, hash(i, j) < 0.5 ? 32 : hash(i, j) < 0.8 ? 33 : 21);
    for (let k = 0; k < 3; k++) { const ax = gx + 8 + k * 38; R(c, ax, B - 52, 28, 52, 1); poly(c, 1, [ax, B - 52, ax + 28, B - 52, ax + 14, B - 72]); R(c, ax + 3, B - 50, 22, 50, 0); }
    E(c, gx + 60, B - 94, 10, 10, 11); E(c, gx + 60, B - 94, 7, 7, 33);
  });
  void t;
}
function parapet(g: Ctx, ox: number, oy: number, t: number) {
  // Charles Bridge's sandstone parapet behind the deck, with its gas lamps; open where the deck is up
  const spans: [number, number][] = [[140, 147], [153, 161], [168, 185], [199, 208], [215, 222]];
  for (const [a, b] of spans) {
    const x0 = a * T - ox, x1 = b * T - ox; if (x1 < 0 || x0 > 320) continue;
    const y = 21 * T - 14 - oy;
    R(g, x0, y, x1 - x0, 14, 44); R(g, x0, y, x1 - x0, 2, 5); R(g, x0, y + 2, x1 - x0, 1, 2);
    for (let x = x0 + 4; x < x1 - 2; x += 10) { R(g, x, y + 4, 6, 8, 4); R(g, x, y + 4, 6, 1, 3); }
    // the bridge's gas lamps on the parapet, each flickering on its own
    for (let tx = a + 2; tx < b - 1; tx += 5) {
      const lx = tx * T - ox + 8; if (lx < -20 || lx > 340) continue;
      const f = hash(tx, Math.floor(t * 7)) < 0.15 ? 1 : 0;
      R(g, lx, y - 22, 2, 22, 1); R(g, lx - 3, y - 31, 8, 9, 1); R(g, lx - 2, y - 30, 6, 7, f ? 32 : 33); R(g, lx, y - 30, 2, 7, f ? 33 : 11);
      R(g, lx - 4, y - 32, 10, 1, 1); R(g, lx - 1, y - 34, 4, 2, 1);
      g.save(); g.globalAlpha = f ? 0.1 : 0.16; E(g, lx + 1, y - 27, 12, 10, 33); g.restore();
    }
  }
}
/** Scaffolding where the deck is under repair: poles and planks over the open river (not walkable). */
function scaffold(g: Ctx, ox: number, oy: number, t: number) {
  for (const [a, b] of [[147, 153], [161, 168], [185, 195], [197, 199], [208, 215]] as [number, number][]) {
    const x0 = a * T - ox, x1 = b * T - ox; if (x1 < 0 || x0 > 320) continue;
    const y = 21 * T - oy;
    for (let x = x0 + 2; x < x1; x += 22) { R(g, x, y - 26, 2, 52, 30); R(g, x, y - 26, 1, 52, 31); }
    L(g, x0, y - 22, x1, y - 22, 30); L(g, x0, y + 18, x1, y + 18, 30);
    for (let x = x0 + 4; x < x1 - 4; x += 22) L(g, x, y - 22, x + 18, y + 18, 24);
    // a warning lamp on a pole, blinking
    if (Math.floor(t * 2) % 2) { R(g, x0 + 3, y - 30, 2, 2, 33); P(g, x0 + 3, y - 31, 11); }
  }
}

/** The Old Town Hall tower's crown behind the gallery: the slate roof, its four corner oriels, gold balls. */
function towerCrown(g: Ctx, ox: number, oy: number, t: number) {
  stamp(g, 'crown', 62 * T - ox, 2 * T - oy, 16 * T, 9 * T, (c) => {
    const W = 16 * T, H = 9 * T, cx = W / 2;
    // the roof: a steep slate pyramid with courses, lit on its left face
    poly(c, 12, [cx - 70, H, cx + 70, H, cx + 8, 18, cx - 8, 18]);
    poly(c, 13, [cx - 70, H, cx - 2, H, cx - 2, 18, cx - 8, 18]);
    for (let j = 22; j < H; j += 5) { const hw = 8 + (j - 18) * 62 / (H - 18); R(c, cx - hw, j, hw * 2, 1, 0); }
    R(c, cx - 2, 4, 4, 16, 2); E(c, cx, 4, 3, 3, 33); P(c, cx - 1, 3, 11); R(c, cx, -4, 1, 6, 1);
    // the corner oriels: little gothic turrets with gold balls, lit windows
    for (const ox2 of [cx - 92, cx + 76]) {
      R(c, ox2, H - 52, 16, 52, 3); R(c, ox2, H - 52, 2, 52, 44); R(c, ox2 + 13, H - 52, 3, 52, 2);
      R(c, ox2 + 5, H - 40, 6, 12, 1); R(c, ox2 + 6, H - 39, 4, 10, 33); R(c, ox2 + 7, H - 39, 1, 10, 11);
      poly(c, 12, [ox2 - 2, H - 52, ox2 + 18, H - 52, ox2 + 8, H - 84]); L(c, ox2 - 2, H - 52, ox2 + 8, H - 84, 13);
      E(c, ox2 + 8, H - 86, 2, 2, 33);
    }
  });
  // the clock's bells chime: a faint gold shimmer that runs up the roof's ridge
  const k = Math.floor(t * 3) % 12; R(g, 70 * T - ox - 1, 2 * T + 20 + k * 6 - oy, 2, 2, 32);
}
/** Malá Strana: a baroque house behind the stall, whose balcony and cornice are the ledges up to the stone. */
function malaStrana(g: Ctx, ox: number, oy: number) {
  stamp(g, 'mala', 228 * T - ox, 8 * T - oy, 12 * T, 15 * T, (c) => {
    const W = 12 * T, H = 15 * T;
    // pastel yellow plaster, white pilasters, a curved gable with a little oculus
    R(c, 8, 40, W - 8, H - 40, 31); for (let j = 41; j < H; j += 2) for (let i = 8 + ((j >> 1) & 1) * 2; i < W; i += 4) P(c, i, j, 30);
    for (const px of [8, 60, 120, W - 8]) { R(c, px, 40, 6, H - 40, 32); R(c, px, 40, 1, H - 40, 33); R(c, px + 5, 40, 1, H - 40, 30); }
    poly(c, 31, [8, 40, W, 40, W - 30, 18, W - 50, 6, W - 80, 6, W - 100, 18]); L(c, 8, 40, W - 100, 18, 32); L(c, W - 100, 18, W - 80, 6, 32);
    E(c, W - 65, 20, 6, 6, 32); E(c, W - 65, 20, 4, 4, 2); E(c, W - 65, 20, 2, 2, 33);
    R(c, 8, 38, W - 8, 3, 32); R(c, 8, 38, W - 8, 1, 33); R(c, 8, 41, W - 8, 1, 24);
    // windows with stucco hoods, lit warm
    for (let j = 52; j < H - 30; j += 34) for (let i = 22; i < W - 14; i += 30) {
      const lit = hash(i, j) < 0.6;
      R(c, i - 2, j - 4, 16, 3, 32); R(c, i - 2, j - 4, 16, 1, 33); R(c, i - 1, j - 1, 14, 1, 24);
      R(c, i, j, 12, 18, 1); R(c, i + 1, j + 1, 10, 16, lit ? 33 : 13); if (lit) { R(c, i + 2, j + 2, 3, 14, 11); R(c, i + 6, j + 1, 1, 16, 32); }
      R(c, i - 1, j + 18, 14, 2, 32);
    }
    // the house sign over the door (a golden key, as Malá Strana's houses are named)
    R(c, 70, H - 40, 12, 12, 1); R(c, 71, H - 39, 10, 10, 30); R(c, 73, H - 35, 6, 1, 33); E(c, 74, H - 35, 2, 2, 33); R(c, 77, H - 34, 1, 2, 33);
    R(c, 60, H - 26, 22, 26, 1); R(c, 62, H - 24, 18, 24, 30); R(c, 70, H - 24, 1, 24, 31); P(c, 66, H - 12, 33);
  });
}
/** The castle rampart behind the old broken cornices of the steps: dark ashlar, a bastion's slope. */
function rampart(g: Ctx, ox: number, oy: number) {
  stamp(g, 'rampart', 242 * T - ox, 12 * T - oy, 8 * T, 11 * T, (c) => {
    const W = 8 * T, H = 11 * T;
    poly(c, 13, [W * 0.1, H, W, H, W, 0, W * 0.45, 0]);
    for (let j = 0; j < H; j += 6) { const x0 = Math.round(W * 0.45 - (j / H) * W * 0.35); R(c, x0, j, W - x0, 1, 12); for (let i = x0 + ((j / 6) & 1) * 7; i < W; i += 14) R(c, i, j, 1, 6, 12); }
    for (let j = 0; j < H; j++) { const x0 = Math.round(W * 0.45 - (j / H) * W * 0.35); R(c, x0, j, 2, 1, 14); }
    // ivy and a lit loophole
    for (let k = 0; k < 40; k++) { const x = W * 0.5 + hash(k, 1) * W * 0.5, y = H * 0.4 + hash(k, 2) * H * 0.6; P(c, x, y, k % 3 ? 19 : 20); }
    R(c, W - 30, 30, 3, 8, 1); R(c, W - 29, 31, 1, 6, 33);
  });
}

export const layers: Layer[] = [
  { parallax: 0.05, parallaxY: 0.04, paint(g, ox, oy) { if (ox < 200) strip(g, 'far', ox, 52 - oy + 8, 520, 120, farArt); } },
  { parallax: 0.25, parallaxY: 0.12, paint(g, ox, oy) { strip(g, 'mid', ox, 40 - oy + 28, MID_W, 170, midArt); } },
  { parallax: 0.5, parallaxY: 0.3, paint(g, ox, oy) { strip(g, 'near', ox, 60 - oy + 70, NEAR_W, 220, nearArt); } },
  {
    parallax: 1, parallaxY: 1, paint(g, ox, oy, t) {
      orloj(g, t, ox, oy);
      bridgeTower(g, 'obt', 135 * T, 18 * T, 7 * T, ox, oy);
      bridgeTower(g, 'mst', 216 * T, 21 * T, 7 * T, ox, oy);
      parapet(g, ox, oy, t); scaffold(g, ox, oy, t);
      vitus(g, t, ox, oy); towerCrown(g, ox, oy, t); malaStrana(g, ox, oy); rampart(g, ox, oy);
    },
  },
];

// ── in front: light snow, never more than ~36 flakes, drifting with a little wind ──
export const fore: Layer[] = [{
  parallax: 0, parallaxY: 0, paint(g, _x, _y, t) {
    for (let k = 0; k < 36; k++) {
      const sp = 9 + hash(k, 1) * 14, x = ((hash(k, 2) * 360 + t * (6 + hash(k, 5) * 8) + Math.sin(t * 0.8 + k) * 6) % 360) - 20;
      const y = ((hash(k, 3) * 200 + t * sp) % 200) - 10;
      P(g, x, y, k % 4 === 0 ? 18 : 43);
      if (k % 9 === 0) P(g, x + 1, y, 43);
    }
  },
}];
