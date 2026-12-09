// London's backdrop: a blue-hour sky after rain (indigo to a sodium-orange horizon glow, torn cloud, a few
// stars), the far skyline in its true order west to east (the Palace of Westminster and the Elizabeth Tower,
// the London Eye across the river, the City's towers, the Shard south of the river, Tower Bridge), a mid
// layer of river frontage with lit windows and buses crossing, drizzle, river fog; underground, the Tube's
// tiled tunnels and the Jubilee box's concrete. The fore layer is the tunnel mouths the trains run into.
import type { Ctx, Layer } from '../../api';
import { SW, SH, T } from '../../api';
import { R, P, L, E, poly, dither, hash } from '../../pix';
import { MASKS } from './map';

// Underground: world rectangles (px) where the backdrop is the Tube, not the sky.
const UNDER: [number, number, number, number][] = [[24 * T, 22 * T, 96 * T, 36 * T], [124 * T, 22 * T, 150 * T, 36 * T], [96 * T, 24 * T, 124 * T, 36 * T]];

export function sky(g: Ctx, t: number, camX: number, camY: number) {
  // bands: deep indigo at the top to a warm city glow at the horizon (which sits lower as he climbs)
  const hz = 150 - Math.round(camY * 0.12);
  const bands = [0, 12, 13, 34, 14, 15, 26, 27];
  for (let y = 0; y < SH; y++) {
    const u = Math.max(0, Math.min(0.999, (y - (hz - 150)) / 160));
    const f = u * (bands.length - 1), i = Math.floor(f), w = f - i;
    for (let x = 0; x < SW; x += 1) {
      const B = [0, 2, 3, 1][((y & 1) * 2) + (x & 1)];
      P(g, x, y, (B + 0.5) / 4 < w ? bands[Math.min(bands.length - 1, i + 1)] : bands[i]);
    }
  }
  // stars between the clouds
  for (let k = 0; k < 26; k++) { const sx = Math.floor((hash(k, 3) * 640 - camX * 0.02) % SW + SW) % SW, sy = Math.floor(hash(k, 9) * 60); if ((Math.floor(t * 1.3 + k) % 7) !== 0) P(g, sx, sy, k % 5 ? 42 : 41); }
  // a low moon behind cloud
  E(g, 268 - Math.round(camX * 0.01) % 40, 34, 9, 9, 43); E(g, 266 - Math.round(camX * 0.01) % 40, 33, 8, 8, 11);
  // torn clouds drifting east: lumps lit from above, a warm underglow from the city
  for (let k = 0; k < 7; k++) {
    const cx = Math.floor(((hash(k, 1) * 900 + t * (3 + k)) - camX * 0.05) % 460 + 460) % 460 - 70, cy = 18 + Math.floor(hash(k, 2) * 60);
    const w = 40 + Math.floor(hash(k, 4) * 50), n = 3 + Math.floor(w / 18);
    for (let i = 0; i < n; i++) { const lx = cx + Math.round((i + 0.5) * w / n), lh = 2 + Math.floor(hash(k, i + 10) * 4); E(g, lx, cy, Math.round(w / n) + 2, lh, 13); }
    for (let i = 0; i < n; i++) { const lx = cx + Math.round((i + 0.5) * w / n) - 1, lh = 1 + Math.floor(hash(k, i + 10) * 3); E(g, lx, cy - 1, Math.round(w / n) - 1, lh, 14); }
    R(g, cx + 2, cy + 2, w - 4, 1, 12); if (cy > 50) R(g, cx + 6, cy + 3, w - 12, 1, 24);
    if (k % 3 === 0) R(g, cx + 8, cy - 3, Math.max(4, w / 3), 1, 15);
  }
}

// ── far skyline (0.12): landmarks placed by world x, so they sit in their true order. Cool, low contrast;
// each lit on its left face (the afterglow is west, upper left) and shadowed on its right ──
const FAR = 13, FAR_LIT = 15, FAR_SH = 12;
function tower(g: Ctx, x: number, top: number, w: number, base: number) { R(g, x, top, w, base - top, FAR); R(g, x, top, 1, base - top, FAR_LIT); R(g, x + w - 1, top, 1, base - top, FAR_SH); }
function far(g: Ctx, cx: number, cy: number, t: number) {
  const base = 150 - Math.round(cy) + 30;
  const X = (wx: number) => Math.round(wx * 0.12 - cx);
  // a continuous low city: roofs, a spire or a dome here and there, a few lit windows
  for (let k = -2; k < 60; k++) {
    const x = X(k * 60), h = 12 + Math.floor(hash(k, 7) * 18);
    if (x < -70 || x > SW + 10) continue;
    R(g, x, base - h, 62, h + 60, FAR_SH); R(g, x, base - h, 62, 1, FAR);
    const kind = Math.floor(hash(k, 8) * 5);
    if (kind === 0) { R(g, x + 20, base - h - 14, 3, 14, FAR_SH); poly(g, FAR_SH, [x + 19, base - h - 14, x + 21, base - h - 26, x + 24, base - h - 14]); }
    if (kind === 1) { E(g, x + 40, base - h, 7, 6, FAR_SH); R(g, x + 40, base - h - 9, 1, 3, FAR_SH); }
    if (kind === 2) for (let j = 0; j < 4; j++) R(g, x + 8 + j * 14, base - h - 3, 3, 3, FAR_SH);
    for (let j = 0; j < 5; j++) if (hash(k, j) > 0.45) P(g, x + 5 + j * 12, base - h + 5 + (j % 2) * 5, Math.floor(t * 0.5 + k + j) % 9 ? 9 : FAR);
  }
  // the river's haze line under it all
  dither(g, 0, base - 8, SW, 8, FAR_SH, 14, 0.25);
  // Palace of Westminster: the long river front, its pinnacles, the Victoria Tower, and the Elizabeth Tower
  { const x = X(-200);
    R(g, x, base - 26, 150, 60, FAR); R(g, x, base - 26, 150, 1, FAR_LIT);
    for (let a = 0; a < 150; a += 6) { R(g, x + a, base - 31, 2, 5, FAR); P(g, x + a, base - 32, FAR_LIT); }
    for (let a = 4; a < 146; a += 6) for (let j = 0; j < 2; j++) R(g, x + a, base - 21 + j * 8, 2, 4, (hash(a, j) > 0.7) ? 9 : FAR_SH);
    tower(g, x + 18, base - 74, 22, base - 26); for (let a = 0; a < 22; a += 4) R(g, x + 18 + a, base - 78, 2, 4, FAR); for (const a of [18, 38]) { R(g, x + a, base - 84, 3, 10, FAR); P(g, x + a + 1, base - 86, FAR); }
    for (let j = 0; j < 4; j++) R(g, x + 24, base - 68 + j * 10, 2, 6, FAR_SH), R(g, x + 32, base - 68 + j * 10, 2, 6, FAR_SH);
    // the central tower's spire
    R(g, x + 76, base - 50, 8, 24, FAR); poly(g, FAR, [x + 75, base - 50, x + 80, base - 68, x + 85, base - 50]);
    // the Elizabeth Tower: shaft, clock stage with a lit face, belfry, the spire and its lantern
    const ex = x + 150; tower(g, ex, base - 86, 14, base); for (let j = 0; j < 7; j++) R(g, ex + 3, base - 80 + j * 9, 1, 5, FAR_SH), R(g, ex + 9, base - 80 + j * 9, 1, 5, FAR_SH);
    R(g, ex - 2, base - 102, 18, 16, FAR); R(g, ex - 2, base - 102, 1, 16, FAR_LIT); R(g, ex + 15, base - 102, 1, 16, FAR_SH);
    E(g, ex + 7, base - 94, 6, 6, FAR_SH); E(g, ex + 7, base - 94, 5, 5, 11); E(g, ex + 7, base - 94, 4, 4, 10);
    const ha = t * 0.05, ma = t * 0.6; L(g, ex + 7, base - 94, ex + 7 + Math.round(Math.sin(ha) * 2), base - 94 - Math.round(Math.cos(ha) * 2), 1); L(g, ex + 7, base - 94, ex + 7 + Math.round(Math.sin(ma) * 4), base - 94 - Math.round(Math.cos(ma) * 4), 1);
    R(g, ex - 1, base - 112, 16, 10, FAR); for (let a = 1; a < 15; a += 3) R(g, ex + a, base - 110, 1, 6, FAR_SH);
    poly(g, FAR, [ex - 2, base - 112, ex + 7, base - 140, ex + 16, base - 112]); L(g, ex + 6, base - 136, ex - 1, base - 113, FAR_LIT);
    if (Math.floor(t * 0.8) % 3) P(g, ex + 7, base - 128, 9);
    P(g, ex + 7, base - 142, FAR_LIT); }
  // the London Eye across the river: a rim, spokes, 32 capsules (a few lit), turning very slowly
  { const x = X(260), y = base - 52, rad = 44;
    for (let k = 0; k < 96; k++) { const a = k / 96 * Math.PI * 2; P(g, x + Math.round(Math.cos(a) * rad), y + Math.round(Math.sin(a) * rad), 15); P(g, x + Math.round(Math.cos(a) * (rad - 2)), y + Math.round(Math.sin(a) * (rad - 2)), FAR); }
    for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2 + t * 0.02, px = x + Math.round(Math.cos(a) * (rad + 2)), py = y + Math.round(Math.sin(a) * (rad + 2));
      if (k % 2 === 0) L(g, x, y, x + Math.round(Math.cos(a) * rad), y + Math.round(Math.sin(a) * rad), FAR_SH);
      R(g, px - 1, py - 1, 3, 2, hash(k, 3) > 0.6 ? 9 : 16); }
    E(g, x, y, 3, 3, FAR); P(g, x, y, 16); L(g, x - 12, base, x, y, FAR, 2); L(g, x + 12, base, x, y, FAR_SH, 2); }
  // the City: the Walkie-Talkie (wider at the top), the Cheesegrater, the Gherkin, and the Shard south of the river
  { const x = X(1500); poly(g, FAR, [x, base, x - 3, base - 74, x + 33, base - 80, x + 32, base]); L(g, x - 2, base - 74, x, base, FAR_LIT); for (let j = 8; j < 70; j += 6) R(g, x + 2, base - j - 4, 28, 1, FAR_SH); R(g, x, base - 78, 30, 3, 15); }
  { const x = X(1700); poly(g, FAR, [x, base, x, base - 84, x + 26, base]); L(g, x, base - 84, x + 26, base, FAR_LIT); for (let j = 10; j < 80; j += 8) R(g, x + 2, base - j, Math.round(24 * j / 84), 1, FAR_SH); }
  { const x = X(1950); E(g, x, base - 40, 13, 42, FAR); poly(g, FAR, [x - 12, base - 50, x, base - 86, x + 12, base - 50]); for (let k = 0; k < 7; k++) L(g, x - 11 + k * 4, base - 6, x - 6 + k * 3, base - 76, FAR_SH); for (let j = 12; j < 80; j += 9) L(g, x - 12, base - j, x + 12, base - j - 6, 15); R(g, x + 8, base - 70, 3, 64, FAR_SH); }
  { const x = X(2650);
    poly(g, 14, [x - 22, base, x - 2, base - 150, x, base - 150, x, base]); poly(g, FAR, [x, base, x, base - 150, x + 2, base - 150, x + 22, base]);
    L(g, x - 2, base - 150, x - 22, base, 16); for (let j = 20; j < 140; j += 12) for (let i = -1; i <= 1; i += 2) if (hash(j, i) > 0.35) R(g, x + i * Math.round((150 - j) * 0.1), base - j, 2, 1, 9);
    for (let k = 0; k < 3; k++) L(g, x - 3 + k * 3, base - 150, x - 4 + k * 4, base - 162, 15); if (Math.floor(t * 1.5) % 2) P(g, x, base - 164, 38); }
  // Tower Bridge, far right: the towers, the walkways, the suspension chains
  { const x = X(3000); for (const a of [0, 70]) { tower(g, x + a, base - 70, 16, base); poly(g, FAR, [x + a - 2, base - 70, x + a + 8, base - 90, x + a + 18, base - 70]); R(g, x + a + 6, base - 56, 4, 8, FAR_SH); }
    R(g, x + 14, base - 60, 58, 5, FAR); R(g, x + 14, base - 60, 58, 1, FAR_LIT); L(g, x - 40, base - 20, x + 2, base - 60, FAR, 2); L(g, x + 86, base - 60, x + 128, base - 20, FAR, 2); }
}

// ── mid layer (0.35): the frontage across the river (terraces with chimney pots, mansards, a brick
// warehouse with its crane, a glass office), lit windows and their reflections, buses crossing ──
function mid(g: Ctx, cx: number, cy: number, t: number) {
  const top = 156 - Math.round(cy) + 46;
  for (let k = -2; k < 60; k++) {
    const x = Math.round(k * 46 - cx), h = 26 + Math.floor(hash(k, 31) * 30), kind = Math.floor(hash(k, 32) * 4);
    if (x < -50 || x > SW + 4) continue;
    const y0 = top - h, body = kind === 2 ? 24 : kind === 3 ? 13 : k % 3 ? 2 : 3;
    R(g, x, y0, 44, h, body); R(g, x, y0, 1, h, kind === 2 ? 25 : 44); R(g, x + 43, y0, 1, h, 1);
    if (kind === 0) { // a Georgian terrace: parapet, chimney stacks with pots
      R(g, x, y0, 44, 2, 44); for (const c of [6, 22, 36]) { R(g, x + c, y0 - 6, 5, 6, body); R(g, x + c, y0 - 6, 1, 6, 44); for (let j = 0; j < 2; j++) R(g, x + c + j * 3, y0 - 8, 1, 2, 30); }
    } else if (kind === 1) { // a mansard with dormers
      poly(g, 13, [x, y0, x + 4, y0 - 8, x + 40, y0 - 8, x + 44, y0]); R(g, x + 4, y0 - 8, 36, 1, 14);
      for (let i = 0; i < 4; i++) { R(g, x + 6 + i * 9, y0 - 6, 4, 5, 12); P(g, x + 7 + i * 9, y0 - 5, hash(i, k) > 0.6 ? 9 : 1); }
    } else if (kind === 2) { // a brick warehouse: loading doors in a column, a wall crane
      R(g, x, y0, 44, 2, 25); for (let j = y0 + 4; j < top; j += 3) R(g, x + 1, j, 42, 1, 44);
      R(g, x + 18, y0 + 4, 8, h - 6, 1); for (let j = y0 + 6; j < top - 4; j += 9) R(g, x + 19, j, 6, 6, Math.floor(t * 0.1 + k + j) % 5 ? 30 : 9);
      L(g, x + 26, y0 + 4, x + 34, y0 + 4, 1); L(g, x + 34, y0 + 4, x + 34, y0 + 12, 1);
    } else { // a glass office: floors of light
      for (let j = y0 + 3; j < top - 2; j += 4) R(g, x + 2, j, 40, 2, hash(k, j) > 0.5 ? 14 : 12);
      for (let j = y0 + 3; j < top - 2; j += 4) if (hash(k * 3, j) > 0.7) R(g, x + 2 + Math.floor(hash(j, k) * 30), j, 10, 2, 9);
      continue;
    }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
      if (kind === 2 && (i === 1 || i === 2)) continue;
      const on = hash(k * 7 + i, j + Math.floor(t * 0.05 + k)) > 0.45, wx = x + 4 + i * 10, wy = y0 + 6 + j * 9;
      R(g, wx, wy, 4, 5, on ? (hash(i, k + j) > 0.6 ? 10 : 9) : 1); if (on) R(g, wx, wy + 5, 4, 1, 30); R(g, wx, wy - 1, 4, 1, 44);
    }
  }
  // the river: dark, the windows' reflections broken into streaks
  R(g, 0, top, SW, SH, 19); R(g, 0, top, SW, 1, 22); dither(g, 0, top + 1, SW, 3, 19, 20, 0.5);
  for (let k = -2; k < 60; k++) { const x = Math.round(k * 46 - cx); if (x < -50 || x > SW + 4) continue;
    for (let i = 0; i < 4; i++) if (hash(k * 7 + i, Math.floor(k)) > 0.45) for (let j = 0; j < 4; j++) { const wob = Math.round(Math.sin(t * 2 + j + i + k) * 1.5); R(g, x + 4 + i * 10 + wob, top + 3 + j * 4, 3 - (j >> 1), 1, j < 2 ? 9 : 31); } }
  for (let k = 0; k < 30; k++) { const x = Math.floor((hash(k, 5) * 900 - cx * 1.0) % SW + SW) % SW, y = top + 3 + Math.floor(hash(k, 6) * 26); R(g, x + Math.round(Math.sin(t * 1.5 + k) * 2), y, 3 + (k % 4), 1, k % 3 ? 20 : 22); }
  // buses on the embankment road, one each way
  for (const [sp, off, dir] of [[26, 0, 1], [21, 210, -1]] as const) {
    const x = Math.floor(((off + t * sp * dir - cx * 0.4) % 520 + 520) % 520) - 100, y = top - 13;
    R(g, x, y, 22, 12, 1); R(g, x + 1, y + 1, 20, 10, 26); R(g, x + 1, y + 1, 20, 1, 27); R(g, x + 2, y + 2, 18, 2, 10); R(g, x + 2, y + 6, 18, 2, 10); P(g, x + (dir > 0 ? 21 : 0), y + 9, 11);
    R(g, x + (dir > 0 ? 22 : -6), y + 9, 6, 1, 9);
  }
  // fog lying on the water
  for (let y = 0; y < 10; y++) for (let x = (y & 1); x < SW; x += 2) if (((x + Math.floor(t * 4)) >> 4) % 3 !== 0 || y > 4) P(g, x, top + y - 4, y < 5 ? 15 : 13);
}

// ── the Underground (world-anchored): London clay above the vaults, the Jubilee box's concrete cavern and
// its stainless struts at Westminster, and the District line's tiled platform tunnels lit lamp by lamp ──
const POSTERS = 4, SIGNS = [45 * T, 75 * T, 137 * T];   // where decor.ts hangs its name boards and posters
function poster(g: Ctx, x: number, y: number, kind: number, t: number) {
  R(g, x - 1, y - 1, 28, 22, 1); R(g, x, y, 26, 20, 41);
  switch (kind) {
    case 0: // 'The Thames at dusk': bands, a low sun, the river
      R(g, x + 1, y + 1, 24, 6, 26); R(g, x + 1, y + 7, 24, 4, 27); R(g, x + 1, y + 11, 24, 8, 19); E(g, x + 17, y + 10, 3, 2, 11);
      for (let k = 0; k < 4; k++) R(g, x + 4 + k * 5, y + 13 + (k & 1) * 2, 3, 1, 33);
      R(g, x + 3, y + 6, 2, 5, 1); poly(g, 1, [x + 2, y + 6, x + 4, y + 3, x + 6, y + 6]); break;
    case 1: // a roundel poster: 'by Underground to the river'
      R(g, x + 1, y + 1, 24, 18, 11); E(g, x + 13, y + 9, 6, 6, 38); E(g, x + 13, y + 9, 4, 4, 11); R(g, x + 4, y + 8, 18, 3, 35); R(g, x + 5, y + 16, 16, 1, 1); break;
    case 2: // a West End show: a black sheet, gold title, a star
      R(g, x + 1, y + 1, 24, 18, 1); R(g, x + 4, y + 3, 18, 2, 33); R(g, x + 6, y + 7, 14, 1, 32); E(g, x + 13, y + 13, 3, 3, 38); P(g, x + 13, y + 13, 41);
      if (Math.floor(t * 2 + x) % 5 === 0) P(g, x + 20, y + 3, 11); break;
    default: // the skyline: St Paul's against a lavender sky
      R(g, x + 1, y + 1, 24, 18, 36); R(g, x + 1, y + 13, 24, 6, 34); E(g, x + 13, y + 10, 5, 5, 2); R(g, x + 8, y + 10, 11, 6, 2); R(g, x + 12, y + 3, 2, 3, 2); R(g, x + 2, y + 12, 5, 4, 2); R(g, x + 20, y + 11, 4, 5, 2);
  }
  R(g, x, y, 26, 1, 43);
}
function under(g: Ctx, cx: number, cy: number, t: number) {
  for (const [x0, y0, x1, y1] of UNDER) {
    const a = Math.max(0, x0 - cx), b = Math.min(SW, x1 - cx), c = Math.max(0, y0 - cy), d = Math.min(SH, y1 - cy);
    if (a >= b || c >= d) continue;
    g.save(); g.beginPath(); g.rect(a, c, b - a, d - c); g.clip();
    const yb = Math.round(36 * T - cy);
    // the clay: dark, mottled, a few strata, roots of old foundations
    R(g, a, c, b - a, d - c, 2); dither(g, a, c, b - a, d - c, 2, 3, 0.3);
    for (let k = 0; k < 6; k++) { const yy = yb - 196 - k * 23; L(g, a, yy + ((k * 7) % 5), b, yy + ((k * 3) % 4), 44); }
    // the Bank's shaft down from the street: stock brick lining
    { const sx = 124 * T - cx; if (sx < b && sx + 32 > a) { R(g, sx, c, 32, yb - 60 - c, 24); for (let j = c; j < yb - 60; j += 4) { R(g, sx, j, 32, 1, 1); for (let i = ((j >> 2) & 1) * 4; i < 32; i += 8) R(g, sx + i, j, 1, 4, 1); } R(g, sx, c, 3, yb - 60 - c, 30); dither(g, sx + 24, c, 8, yb - 60 - c, 24, 1, 0.5); } }
    const jub = x0 === 24 * T;
    for (let wx = Math.floor((cx + a) / 64) * 64; wx < cx + b + 64; wx += 64) {
      const x = wx - cx;
      if (jub && wx < 40 * T) {
        // the Jubilee box: board-marked concrete, cold light falling from the upper left, round columns, struts
        const top = Math.round(y0 - cy);
        R(g, x, top, 64, yb - top, 13);
        for (let j = top; j < yb; j += 6) R(g, x, j, 64, 1, 12);
        dither(g, x, top + 120, 64, yb - top - 120, 13, 12, 0.5);
        for (let k = 0; k < 3; k++) { const lx = x + 6 + k * 21; for (let j = 0; j < 150; j += 1) if (((j + k) & 3) === 0) P(g, lx + (j >> 1), top + j, 14); }
        // a round column: lit left, shadowed right
        R(g, x + 22, top, 12, yb - top, 15); R(g, x + 22, top, 3, yb - top, 16); R(g, x + 31, top, 3, yb - top, 14); P(g, x + 23, top + 30, 17);
        // the stainless struts, two levels, with collars at each column
        for (const sy of [top + 34, top + 92]) {
          R(g, x, sy, 64, 6, 14); R(g, x, sy, 64, 1, 17); R(g, x, sy + 1, 64, 2, 16); R(g, x, sy + 5, 64, 1, 12);
          R(g, x + 20, sy - 2, 16, 10, 15); R(g, x + 20, sy - 2, 16, 1, 17); R(g, x + 35, sy - 2, 1, 10, 13);
          if (((wx >> 6) + (sy >> 4)) % 3 === 0) { E(g, x + 50, sy + 9, 2, 1, 9); P(g, x + 50, sy + 9, 11); }
        }
        L(g, x + 34, top + 40, x + 64 + 22, top + 92, 14, 2); L(g, x + 34, top + 41, x + 64 + 22, top + 93, 16);
      } else {
        // a platform tunnel: muted cream tiles (lighter in each lamp's pool), green bands, poster frames, the vault
        const wt = yb - 160;
        for (let yy = wt; yy < yb - 30; yy += 4) for (let xx = 0; xx < 64; xx += 8) {
          const off = ((yy >> 2) & 1) * 4, ex = xx + off;
          const ddx = ex + 4 - 49, ddy = (yy - (yb - 134)) * 1.6, dl = Math.sqrt(ddx * ddx + ddy * ddy) + ((ex >> 3) + (yy >> 2)) % 2 * 4;
          const col = dl < 14 ? 10 : dl < 30 ? 43 : 42, mort = col === 42 ? 16 : 42;
          R(g, x + ex, yy, 7, 3, col); R(g, x + ex + 7, yy, 1, 4, mort); R(g, x + ex, yy + 3, 7, 1, mort);
          if (((ex * 3 + yy) % 13) === 0) R(g, x + ex + 1, yy + 1, 2, 1, col === 42 ? 43 : col === 43 ? 10 : 11);   // a glazed glint
        }
        R(g, x, yb - 114, 64, 6, 20); R(g, x, yb - 114, 64, 1, 22); R(g, x, yb - 109, 64, 1, 19);
        R(g, x, yb - 72, 64, 3, 20); R(g, x, yb - 72, 64, 1, 22);
        if (!SIGNS.some((sx) => wx + 8 > sx - 48 && wx + 8 < sx + 44)) poster(g, x + 8, yb - 102, Math.floor(hash(wx, 1) * POSTERS), t);
        // the vault curving over: tiles darkening into the crown, cast-iron ribs, a cable run
        dither(g, x, wt - 14, 64, 14, 42, 13, 0.5); dither(g, x, wt - 28, 64, 14, 13, 12, 0.5); R(g, x, yb - 220, 64, wt - 28 - (yb - 220), 12);
        R(g, x + 62, wt - 40, 2, 60, 2); R(g, x + 62, wt - 40, 1, 60, 13);
        R(g, x, wt + 4, 64, 1, 1); for (let k = 6; k < 64; k += 16) R(g, x + k, wt + 3, 2, 3, 1);
        // the lamp: a warm bar, a flicker now and then
        const f = Math.floor(t * 2 + wx) % 23 === 0;
        R(g, x + 43, yb - 141, 12, 1, 1); R(g, x + 44, yb - 140, 10, 3, f ? 42 : 11); R(g, x + 44, yb - 137, 10, 1, 9);
        if (!f) for (let k = 0; k < 14; k++) P(g, x + 49 + Math.round(Math.cos(k * 0.45) * 12), yb - 134 + Math.round(Math.sin(k * 0.45) * 3 + 3), 9);
        R(g, x, yb - 30, 64, 30, 2);
      }
    }
    g.restore();
  }
}

// fore: the tunnel mouths that hide where each train comes from and goes to, and a light drizzle
function fore(g: Ctx, cx: number, cy: number, t: number) {
  for (const [x0, x1, yy] of MASKS) {
    const a = x0 * T - cx, b = x1 * T - cx, top = yy - cy;
    if (b < 0 || a > SW) continue;
    R(g, a, top, b - a, 36 * T - yy, 24);
    for (let j = 0; j < 36 * T - yy; j += 4) { R(g, a, top + j, b - a, 1, 1); for (let i = ((j >> 2) & 1) * 4; i < b - a; i += 8) R(g, a + i, top + j, 1, 4, 1); }
    // the arch's black mouth on the side the trains use
    const left = x0 === 30 || x0 === 116;
    const mx = left ? b - 14 : a; R(g, mx, top + 4, 14, 36 * T - yy, 0); R(g, mx, top + 2, 14, 2, 30);
    R(g, left ? b - 1 : a, top, 1, 36 * T - yy, 1);
  }
  // drizzle, only in the open air
  for (let k = 0; k < 36; k++) {
    const x = Math.floor((hash(k, 21) * SW + t * 30) % SW), y = Math.floor((hash(k, 22) * SH + t * 190) % SH);
    let inside = false; for (const [x0, y0, x1, y1] of UNDER) if (x + cx >= x0 && x + cx < x1 && y + cy >= y0 && y + cy < y1) inside = true;
    if (!inside) { P(g, x, y, 16); P(g, x - 1, y + 2, 15); }
  }
}

export const layers: Layer[] = [
  { parallax: 0.12, parallaxY: 0.08, paint: far },
  { parallax: 0.35, parallaxY: 0.2, paint: mid },
  { parallax: 1, parallaxY: 1, paint: under },
];
export const foreLayers: Layer[] = [{ parallax: 1, parallaxY: 1, paint: fore }];
