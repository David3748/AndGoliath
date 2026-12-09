// College Park: the University of Maryland at dusk, painted in the atlas's four ink plates
// (0 = farthest, palest; 3 = nearest, darkest). Red-brick Georgian halls with white trim,
// porticos and cupolas; Memorial Chapel's white spire; Main Administration and McKeldin Library at
// either end of the long Mall; the Iribe Center's glass and dark metal out on Route 1; SECU Stadium's lights and the old water tower out past the trees.
// Same plates and units as nyc.ts: +y is up the screen once flipped; 112 units of overscan each side.
// The Mall's lawn, its fountain, Testudo and the Purple Line run along the foot (drawCollegeParkGround).
type Pen = CanvasRenderingContext2D;
export interface Kit { tower: (c: Pen, x: number, w: number, h: number, layer: number, seed: number) => void; colors: string[][] }
const OV = 112;
const WARM = ['#F1FA8C', '#FFB86C', '#ffd9a0', '#ffe9b8'];

function poly(c: Pen, fill: string, ...p: number[]) { c.fillStyle = fill; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
function line(c: Pen, col: string, w: number, ...p: number[]) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
function hex(h: string) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mix(a: string, b: string, k: number) { const A = hex(a.startsWith('#') ? a : '#000000'), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); }

// how much brick red and how much white trim each plate's haze lets through, nearest most
const BRICK_K = [.14, .32, .5, .46];
const TRIM_K = [.32, .55, .7, .42];
const LEAF_K = [.26, .55, .66, .6];
const BRICKS = ['#a5483a', '#93402f', '#b4563f', '#8a3d35'];

interface Inks { face: string; shade: string; rib: string; lip: string; brick: () => string; brickShade: string; trim: string; trimShade: string; slate: string; copper: string; leaf: string; leafLit: string; leafDark: string }
function inks(ink: string[], level: number, r: () => number): Inks {
  const [face, shade, rib, lip] = ink;
  return {
    face, shade, rib, lip,
    brick: () => mix(face, BRICKS[Math.floor(r() * BRICKS.length)], BRICK_K[level]),
    brickShade: mix(shade, '#5e2a2a', BRICK_K[level] * .8),
    trim: mix(lip, '#f6f0ff', TRIM_K[level]),
    trimShade: mix(rib, '#cfc6ea', TRIM_K[level] * .6),
    slate: mix(shade, '#2e3150', .3),
    copper: mix(rib, '#6fa596', BRICK_K[level] * .9),
    leaf: mix(shade, '#2c6a44', LEAF_K[level]),
    leafLit: mix(rib, '#93bb5c', LEAF_K[level] * .8),
    leafDark: mix(shade, '#14241f', LEAF_K[level] * .7),
  };
}

// ---- the parts every hall is made of ----
// a row of white columns under a pediment: x0..x0+w, from y0 up to y1
function portico(c: Pen, k: Inks, cx: number, w: number, y0: number, y1: number, n: number) {
  const x0 = cx - w / 2, cw = Math.max(1.2, w / n * .34);
  c.fillStyle = k.brickShade; c.globalAlpha = .9; c.fillRect(x0, y0, w, y1 - y0); c.globalAlpha = 1;   // the deep shadow behind the columns
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + .5) * w / n - cw / 2;
    c.fillStyle = k.trim; c.fillRect(x, y0, cw, y1 - y0);
    c.fillStyle = k.trimShade; c.fillRect(x + cw * .6, y0, cw * .4, y1 - y0);                         // each shaft's turned side
    c.fillStyle = k.trim; c.fillRect(x - cw * .3, y1 - 1.6, cw * 1.6, 1.6); c.fillRect(x - cw * .2, y0, cw * 1.4, 1.4);
  }
  c.fillStyle = k.trim; c.fillRect(x0 - 2, y1, w + 4, Math.max(2.4, (y1 - y0) * .1));                // entablature
  const ey = y1 + Math.max(2.4, (y1 - y0) * .1), ph = w * .2;
  poly(c, k.trim, x0 - 3, ey, x0 + w + 3, ey, cx, ey + ph);                                           // pediment
  poly(c, k.trimShade, x0 + w * .1, ey + 1.2, x0 + w * .9, ey + 1.2, cx, ey + ph * .78);              // its tympanum
  c.fillStyle = k.trim; c.beginPath(); c.arc(cx, ey + ph * .34, Math.max(1, w * .03), 0, Math.PI * 2); c.fill();   // the oculus
  return ey + ph;
}
// a white cupola: square base, an open lantern of arches, a little dome or bell roof, a finial
function cupola(c: Pen, k: Inks, cx: number, y: number, s: number, glow: boolean, domed = true) {
  const bw = 16 * s;
  c.fillStyle = k.trim; c.fillRect(cx - bw / 2, y, bw, 8 * s);
  c.fillStyle = k.trimShade; c.fillRect(cx + bw * .2, y, bw * .3, 8 * s);
  c.fillStyle = k.trim; c.fillRect(cx - bw / 2 - 1.5 * s, y + 8 * s, bw + 3 * s, 1.6 * s);
  const lw = 12 * s, ly = y + 9.6 * s, lh = 12 * s;
  c.fillStyle = k.trim; c.fillRect(cx - lw / 2, ly, lw, lh);
  for (const ax of [-.26, .14]) {                                                                         // the arched openings
    const ox = cx + ax * lw, ow = lw * .26;
    c.fillStyle = glow ? '#ffd9a0' : k.shade; c.globalAlpha = glow ? .95 : .8;
    c.beginPath(); c.moveTo(ox, ly + 1.4 * s); c.lineTo(ox, ly + lh * .66); c.quadraticCurveTo(ox + ow / 2, ly + lh * .9, ox + ow, ly + lh * .66); c.lineTo(ox + ow, ly + 1.4 * s); c.fill();
  }
  c.globalAlpha = 1;
  c.fillStyle = k.trim; c.fillRect(cx - lw / 2 - 1.2 * s, ly + lh, lw + 2.4 * s, 1.6 * s);
  const dy = ly + lh + 1.6 * s;
  if (domed) { c.fillStyle = k.copper; c.beginPath(); c.ellipse(cx, dy, lw * .5, 8 * s, 0, 0, Math.PI); c.fill(); c.fillStyle = mix(k.copper, '#e8fff6', .25); c.beginPath(); c.ellipse(cx - lw * .14, dy, lw * .2, 6.6 * s, 0, 0, Math.PI); c.fill(); }
  else poly(c, k.copper, cx - lw * .55, dy, cx + lw * .55, dy, cx, dy + 9 * s);
  line(c, k.shade, Math.max(.8, s), cx, dy + (domed ? 7.6 : 8.6) * s, cx, dy + 16 * s);
  c.fillStyle = '#FFB86C'; c.globalAlpha = .9; c.beginPath(); c.arc(cx, dy + 12 * s, 1.1 * s, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;   // the gilt ball
  return dy + 16 * s;
}
// six-over-six sash windows in white frames, some lit
function sashes(c: Pen, k: Inks, x: number, bw: number, y0: number, y1: number, level: number, r: () => number, lit: number) {
  const ww = level === 3 ? 7 : level === 2 ? 5.4 : 4, wh = ww * 1.6, gap = ww * 2.1, rowH = wh * 1.9;
  const cols = Math.max(1, Math.floor((bw - ww) / gap)), ox = x + (bw - (cols - 1) * gap - ww) / 2;
  for (let y = y1 - rowH * .9; y > y0 + 3; y -= rowH) for (let j = 0; j < cols; j++) {
    const wx = ox + j * gap, on = r() < lit;
    if (level >= 1) { c.fillStyle = k.trim; c.globalAlpha = .85; c.fillRect(wx - .7, y - .7, ww + 1.4, wh + 1.4); c.globalAlpha = 1; }
    c.fillStyle = on ? WARM[Math.floor(r() * 4)] : k.shade; c.globalAlpha = on ? .92 : .85; c.fillRect(wx, y, ww, wh); c.globalAlpha = 1;
    if (level >= 2) { c.fillStyle = k.trim; c.globalAlpha = .55; c.fillRect(wx, y + wh * .48, ww, .6); c.fillRect(wx + ww * .45, y, .6, wh); c.globalAlpha = 1; }
  }
}
interface HallOpts { cupola?: boolean; portico?: number; dormers?: boolean; glow?: boolean; lit?: number; brick?: string }
// one Georgian hall: brick body, white cornice, a slate hip, chimneys at the ends, maybe a portico and a cupola
function hall(c: Pen, k: Inks, x: number, bw: number, h: number, level: number, r: () => number, o: HallOpts = {}) {
  const wall = o.brick ?? k.brick();
  c.fillStyle = wall; c.fillRect(x, -130, bw, h + 130);
  c.fillStyle = k.brickShade; c.globalAlpha = .55; c.fillRect(x + bw * .9, -130, bw * .1, h + 130); c.globalAlpha = 1;   // the return in shadow
  if (level >= 2) { c.fillStyle = k.trim; c.globalAlpha = .35; c.fillRect(x, 6, bw, 1.4); c.globalAlpha = 1; }        // the water table
  if (level >= 1) sashes(c, k, x, bw, 6, h - 4, level, r, o.lit ?? .22);
  // quoins at the corners
  if (level >= 2) for (let y = 4; y < h - 4; y += 7) { c.fillStyle = k.trim; c.globalAlpha = .5; c.fillRect(x, y, 3, 3.4); c.fillRect(x + bw - 3, y + 3.5, 3, 3.4); c.globalAlpha = 1; }
  let top = h;
  if (o.portico && level >= 1) {
    const pw = Math.min(bw * .5, o.portico * 9.5);
    // the portico stands proud of the wall: the brick behind it gets its doorway, lit
    c.fillStyle = '#FFB86C'; c.globalAlpha = .65; c.fillRect(x + bw / 2 - pw * .08, 0, pw * .16, h * .32); c.globalAlpha = 1;
    portico(c, k, x + bw / 2, pw, 0, h * .78, o.portico);
  }
  c.fillStyle = k.trim; c.fillRect(x - 1.5, h - 1, bw + 3, 3);                                       // white cornice
  if (level >= 2) for (let i = x + 2; i < x + bw - 2; i += 3.2) { c.fillStyle = k.trimShade; c.fillRect(i, h - 3, 1.4, 2); }   // dentils
  const ph = Math.min(28, bw * .16) * (level === 0 ? .8 : 1);
  poly(c, k.slate, x - 1, h + 2, x + bw + 1, h + 2, x + bw - ph * 1.4, h + 2 + ph, x + ph * 1.4, h + 2 + ph);   // slate hip
  top = h + 2 + ph;
  if (o.dormers && level >= 2) for (let dx = x + ph * 1.8; dx < x + bw - ph * 1.8 - 6; dx += 14) {
    c.fillStyle = k.trim; c.fillRect(dx, h + 4, 6, ph * .5); poly(c, k.trim, dx - 1, h + 4 + ph * .5, dx + 7, h + 4 + ph * .5, dx + 3, h + 4 + ph * .75);
    c.fillStyle = k.shade; c.fillRect(dx + 1.5, h + 5, 3, ph * .38);
  }
  for (const fx of [.08, .86]) if (level >= 1 && r() < .8) { c.fillStyle = wall; c.fillRect(x + bw * fx, h, Math.max(3, bw * .05), ph + 8); c.fillStyle = k.trim; c.fillRect(x + bw * fx - .6, h + ph + 7, Math.max(3, bw * .05) + 1.2, 1.4); }
  if (o.cupola) top = Math.max(top, cupola(c, k, x + bw / 2, h + ph * .6, level === 1 ? .8 : level === 0 ? .6 : 1, !!o.glow, r() < .6));
  return top;
}

// ---- the landmarks ----
// Memorial Chapel: a brick nave end-on behind a white portico, and the steeple in white stages
function chapel(c: Pen, k: Inks, x: number, s: number) {
  c.save(); c.translate(x, 0); c.scale(s, s);
  const brick = mix(k.face, '#a5483a', .36);
  c.fillStyle = brick; c.fillRect(-48, -130, 96, 214);
  c.fillStyle = k.brickShade; c.globalAlpha = .6; c.fillRect(36, -130, 12, 214); c.globalAlpha = 1;
  for (const wx of [-36, 24]) { c.fillStyle = k.trim; c.fillRect(wx - 1, 26, 10, 36); c.fillStyle = '#ffd9a0'; c.globalAlpha = .85; c.beginPath(); c.moveTo(wx, 28); c.lineTo(wx, 54); c.quadraticCurveTo(wx + 4, 62, wx + 8, 54); c.lineTo(wx + 8, 28); c.fill(); c.globalAlpha = 1; }
  c.fillStyle = k.trim; c.fillRect(-50, 82, 100, 3);
  poly(c, mix(k.face, '#a5483a', .3), -50, 85, 50, 85, 0, 108);                    // the gable, brick
  const top = portico(c, k, 0, 56, 0, 58, 4);
  void top;
  // the steeple, rising from the ridge: a square clock stage, the open belfry, an octagon, the needle
  const T = 96;
  c.fillStyle = k.trim; c.fillRect(-15, T, 30, 30); c.fillStyle = k.trimShade; c.fillRect(6, T, 9, 30);
  c.fillStyle = k.shade; c.beginPath(); c.arc(-1, T + 15, 6.5, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#F1FA8C'; c.globalAlpha = .85; c.beginPath(); c.arc(-1, T + 15, 5, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  line(c, k.shade, .9, -1, T + 15, -1, T + 19); line(c, k.shade, .9, -1, T + 15, 2, T + 14);
  c.fillStyle = k.trim; c.fillRect(-17, T + 30, 34, 3);
  for (const ux of [-15, 15]) { c.fillStyle = k.trim; c.fillRect(ux - 2, T + 33, 4, 5); c.beginPath(); c.arc(ux, T + 40, 2.6, 0, Math.PI * 2); c.fill(); }   // corner urns
  const B = T + 33;
  c.fillStyle = k.trim; c.fillRect(-12, B, 24, 28);
  for (const ox of [-8, 2]) { c.fillStyle = k.shade; c.beginPath(); c.moveTo(ox, B + 2); c.lineTo(ox, B + 19); c.quadraticCurveTo(ox + 3, B + 25, ox + 6, B + 19); c.lineTo(ox + 6, B + 2); c.fill(); }
  c.fillStyle = k.trimShade; c.fillRect(7, B, 5, 28);
  c.fillStyle = k.trim; c.fillRect(-14, B + 28, 28, 3);
  const O = B + 31;
  c.fillStyle = k.trim; c.fillRect(-8, O, 16, 20); c.fillStyle = k.trimShade; c.fillRect(3, O, 5, 20);
  for (const ox of [-5, 1]) { c.fillStyle = k.shade; c.fillRect(ox, O + 4, 3, 10); }
  c.fillStyle = k.trim; c.fillRect(-9.5, O + 20, 19, 2.4);
  poly(c, k.trim, -8, O + 22, 8, O + 22, 0, O + 112);                               // the spire
  poly(c, k.trimShade, 1.5, O + 22, 8, O + 22, 0, O + 112);
  line(c, k.shade, 1.1, 0, O + 110, 0, O + 124);
  c.fillStyle = '#FFB86C'; c.beginPath(); c.arc(0, O + 117, 1.8, 0, Math.PI * 2); c.fill();
  c.restore();
}
// McKeldin Library: the long brick front, its great white portico, a balustrade, the lit lantern
function mckeldin(c: Pen, k: Inks, x: number, s: number, r: () => number) {
  c.save(); c.translate(x, 0); c.scale(s, s);
  const brick = mix(k.face, '#a5483a', .5);
  for (const sx of [-1, 1]) {                                                       // the two wings
    const x0 = sx < 0 ? -150 : 64;
    c.fillStyle = brick; c.fillRect(x0, -130, 86, 196);
    if (sx > 0) { c.fillStyle = k.brickShade; c.globalAlpha = .55; c.fillRect(x0 + 74, -130, 12, 196); c.globalAlpha = 1; }
    sashes(c, k, x0 + 4, 78, 6, 60, 2, r, .45);
    c.fillStyle = k.trim; c.fillRect(x0 - 1.5, 64, 89, 3);
    for (let i = x0 + 2; i < x0 + 85; i += 3.2) { c.fillStyle = k.trimShade; c.fillRect(i, 61.5, 1.4, 2); }
    poly(c, k.slate, x0 - 1, 67, x0 + 87, 67, x0 + 76, 80, x0 + 10, 80);
  }
  c.fillStyle = brick; c.fillRect(-68, -130, 136, 222);                             // the centre block, taller
  c.fillStyle = k.trim; c.fillRect(-70, 90, 140, 3.4);
  for (let i = -68; i < 68; i += 7) { c.fillStyle = k.trim; c.fillRect(i, 93.4, 1.8, 5); } c.fillStyle = k.trim; c.fillRect(-70, 98, 140, 2);   // the balustrade
  // the tall windows between the columns, lit for the evening's reading
  const pt = portico(c, k, 0, 112, 0, 70, 6);
  for (let i = 0; i < 5; i++) { const wx = -56 + 9.3 + i * 18.6 - 3; c.fillStyle = '#ffd9a0'; c.globalAlpha = .9; c.fillRect(wx, 14, 6, 26); c.fillRect(wx, 46, 6, 14); c.globalAlpha = 1; c.fillStyle = k.trim; c.globalAlpha = .6; c.fillRect(wx, 26, 6, .8); c.fillRect(wx + 2.7, 14, .7, 26); c.globalAlpha = 1; }
  void pt;
  // the tower: a square stage, the octagonal lantern glowing, the dome and its finial
  const T = 100;
  c.fillStyle = k.trim; c.fillRect(-22, T, 44, 22); c.fillStyle = k.trimShade; c.fillRect(10, T, 12, 22);
  c.fillStyle = k.shade; c.beginPath(); c.arc(-4, T + 11, 6, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#F1FA8C'; c.globalAlpha = .9; c.beginPath(); c.arc(-4, T + 11, 4.6, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  c.fillStyle = k.trim; c.fillRect(-25, T + 22, 50, 3);
  const L = T + 25;
  c.save(); c.shadowColor = '#FFB86C'; c.shadowBlur = 14;
  c.fillStyle = k.trim; c.fillRect(-16, L, 32, 26);
  c.restore();
  for (const ox of [-12, -3, 6]) { c.fillStyle = '#ffd9a0'; c.beginPath(); c.moveTo(ox, L + 3); c.lineTo(ox, L + 17); c.quadraticCurveTo(ox + 3, L + 22, ox + 6, L + 17); c.lineTo(ox + 6, L + 3); c.fill(); }
  c.fillStyle = k.trimShade; c.fillRect(10, L, 6, 26);
  c.fillStyle = k.trim; c.fillRect(-18, L + 26, 36, 2.6);
  c.fillStyle = k.copper; c.beginPath(); c.ellipse(0, L + 28.6, 15, 16, 0, 0, Math.PI); c.fill();
  c.fillStyle = mix(k.copper, '#e8fff6', .3); c.beginPath(); c.ellipse(-4, L + 28.6, 6, 13, 0, 0, Math.PI); c.fill();
  line(c, k.shade, 1.3, 0, L + 44, 0, L + 62);
  c.fillStyle = '#FFB86C'; c.beginPath(); c.arc(0, L + 52, 2, 0, Math.PI * 2); c.fill();
  c.restore();
}
// Main Administration: brick, a tall six-column portico, a cupola on the ridge
function mainAdmin(c: Pen, k: Inks, x: number, s: number, r: () => number) {
  c.save(); c.translate(x, 0); c.scale(s, s);
  hall(c, k, -110, 220, 72, 2, r, { brick: mix(k.face, '#a5483a', .4), lit: .3 });
  portico(c, k, 0, 76, 0, 62, 6);
  cupola(c, k, 0, 84, 1.05, true, true);
  c.restore();
}
// SECU Stadium: the bowl's rim, the press box, and four banks of lights on their masts
function stadium(c: Pen, k0: Inks, x0: number, x1: number, u: number) {
  const k = { ...k0, shade: mix(k0.shade, '#2a2e51', .45) };
  const h = 52 * u, w = x1 - x0;
  c.fillStyle = k.rib; c.beginPath(); c.moveTo(x0, -130); c.lineTo(x0, h * .7); c.quadraticCurveTo(x0 + w * .5, h * 1.15, x1, h * .7); c.lineTo(x1, -130); c.fill();
  c.fillStyle = k.lip; c.globalAlpha = .7; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x0, h * .7 - i * 7 * u); c.quadraticCurveTo(x0 + w * .5, h * 1.15 - i * 7 * u, x1, h * .7 - i * 7 * u); c.lineWidth = .8; c.strokeStyle = k.lip; c.stroke(); } c.globalAlpha = 1;
  c.fillStyle = k.shade; c.fillRect(x0 + w * .3, h * .9, w * .4, 16 * u);           // the press box up the far side
  for (let i = 0; i < w * .4 - 4; i += 5) { c.fillStyle = '#ffd9a0'; c.globalAlpha = .6; c.fillRect(x0 + w * .3 + 2 + i, h * .9 + 6 * u, 3, 4 * u); } c.globalAlpha = 1;
  for (const f of [.04, .3, .7, .96]) {
    const mx = x0 + w * f, mh = (150 + (f === .3 || f === .7 ? 14 : 0)) * u;
    line(c, k.shade, 2.6 * u, mx, h * .6, mx, mh);
    for (let j = 1; j < 6; j++) line(c, k.shade, .5, mx - 2 * u, mh * j / 6, mx + 2 * u, mh * (j + .6) / 6);
    c.save(); c.shadowColor = '#fff6dc'; c.shadowBlur = 26;
    c.fillStyle = '#efe9ff'; c.fillRect(mx - 10 * u, mh, 20 * u, 11 * u);
    c.restore();
    c.fillStyle = k.shade; for (let a = 0; a < 4; a++) c.fillRect(mx - 10 * u, mh + a * 2.9 * u, 20 * u, .7);
    for (let a = -8; a < 10; a += 3.6) { c.fillStyle = k.shade; c.fillRect(mx + a * u, mh, .7, 11 * u); }
  }
}
// the old campus water tower, the one the classes painted their years on: legs, a tank, a dome
function waterTower(c: Pen, k0: Inks, x: number, u: number) {
  const k = { ...k0, shade: mix(k0.shade, '#2a2e51', .35), face: mix(k0.face, '#e9e4f6', .3) };
  const legH = 150 * u, tw = 44 * u, th = 32 * u;
  for (const lx of [-.5, -.18, .18, .5]) line(c, k.shade, 1.4 * u, x + lx * tw * 1.3, -10, x + lx * tw * .85, legH);
  for (let j = 1; j < 5; j++) { const y = legH * j / 5, s = 1.3 - (1.3 - .85) * j / 5; line(c, k.shade, .6, x - .5 * tw * s, y, x + .5 * tw * s, y + 8 * u); line(c, k.shade, .6, x + .5 * tw * s, y, x - .5 * tw * s, y + 8 * u); }
  c.fillStyle = k.face; c.fillRect(x - tw / 2, legH, tw, th);
  c.fillStyle = k.shade; c.globalAlpha = .5; c.fillRect(x + tw * .2, legH, tw * .3, th); c.globalAlpha = 1;
  c.fillStyle = k.lip; c.fillRect(x - tw / 2 - 1, legH + th * .45, tw + 2, 1.4);
  c.fillStyle = k.face; c.beginPath(); c.ellipse(x, legH + th, tw / 2, tw * .42, 0, 0, Math.PI); c.fill();
  line(c, k.shade, 1, x, legH + th + tw * .4, x, legH + th + tw * .4 + 12 * u);
  c.fillStyle = '#FF5555'; c.fillRect(x - 1.2, legH + th + tw * .4 + 11 * u, 2.4, 2.4);
}
// an oak or an elm, in three tones with the dusk catching its top
function oak(c: Pen, x: number, y: number, s: number, k: Inks, r: () => number, trunk = true) {
  if (trunk) { c.fillStyle = k.leafDark; c.fillRect(x - 1.6 * s, y - 40, 3.2 * s, 40 + 8 * s); }
  const blobs: [number, number, number][] = [];
  const n = 7 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) { const a = r() * Math.PI, d = r() * 11; blobs.push([Math.cos(a) * d * 1.4, 16 + Math.sin(a) * d, 6 + r() * 6]); }
  blobs.push([0, 12, 10], [-8, 10, 8], [8, 10, 8]);
  const draw = (dx: number, dy: number, k2: number, col: string) => { c.fillStyle = col; c.beginPath(); for (const [bx, by, br] of blobs) { c.moveTo(x + (bx + dx) * s + br * k2 * s, y + (by + dy) * s); c.arc(x + (bx + dx) * s, y + (by + dy) * s, br * k2 * s, 0, Math.PI * 2); } c.fill(); };
  draw(0, 0, 1, k.leafDark);
  draw(-.6, 1.2, .86, k.leaf);
  draw(-1.6, 3.4, .5, k.leafLit);
  if (s > 1.4) { c.fillStyle = k.leafDark; c.globalAlpha = .5; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(x + (r() - .5) * 22 * s, y + (8 + r() * 12) * s, 1.4 * s, 0, Math.PI * 2); c.fill(); } c.globalAlpha = 1; }   // gaps in the leaves
}
// an acorn lamp on its black post, glowing
function lamp(c: Pen, x: number, h: number, s: number, col: string) {
  line(c, col, 1.4 * s, x, -10, x, h);
  c.fillStyle = col; c.fillRect(x - 2 * s, h, 4 * s, 1.6 * s);
  c.save(); c.shadowColor = '#FFB86C'; c.shadowBlur = 14 * s; c.fillStyle = '#ffe2b0';
  c.beginPath(); c.ellipse(x, h + 5 * s, 2.8 * s, 4.2 * s, 0, 0, Math.PI * 2); c.fill(); c.restore();
  poly(c, col, x - 2.6 * s, h + 8.6 * s, x + 2.6 * s, h + 8.6 * s, x, h + 11.6 * s);
}
// a Route 1 storefront: two storeys of brick or siding over a lit shop window and an awning
function storefront(c: Pen, k: Inks, x: number, bw: number, h: number, r: () => number, u: number) {
  const wall = r() < .6 ? k.brick() : mix(k.face, '#5a5f8a', .2);
  c.fillStyle = wall; c.fillRect(x, -130, bw, h + 130);
  c.fillStyle = k.shade; c.globalAlpha = .45; c.fillRect(x + bw - 3 * u, -130, 3 * u, h + 130); c.globalAlpha = 1;
  const sh = 18 * u;
  const lit = WARM[Math.floor(r() * 4)];
  c.fillStyle = lit; c.globalAlpha = .82; c.fillRect(x + 3 * u, 1, bw - 6 * u, sh - 4 * u); c.globalAlpha = 1;
  for (let i = x + 3 * u; i < x + bw - 6 * u; i += 9 * u) { c.fillStyle = k.shade; c.fillRect(i, 1, .9, sh - 4 * u); }
  const aw = ['#c2453c', '#d9a640', '#3f5d8a', '#2f6a52', '#8a3d5a'][Math.floor(r() * 5)];
  poly(c, mix(k.face, aw, .55), x + 1, sh - 3 * u, x + bw - 1, sh - 3 * u, x + bw + 2 * u, sh - 8 * u, x - 2 * u, sh - 8 * u);
  c.fillStyle = k.shade; c.fillRect(x, sh, bw, 5 * u);                              // the sign band, dark, lettering left out
  c.fillStyle = lit; c.globalAlpha = .5; c.fillRect(x + bw * .2, sh + 1.6 * u, bw * .6, 1.6 * u); c.globalAlpha = 1;
  for (let y = sh + 12 * u; y < h - 6 * u; y += 13 * u) for (let wx = x + 5 * u; wx < x + bw - 9 * u; wx += 11 * u) { c.fillStyle = r() < .35 ? WARM[Math.floor(r() * 4)] : k.shade; c.globalAlpha = .85; c.fillRect(wx, y, 5 * u, 7 * u); c.globalAlpha = 1; }
  c.fillStyle = k.lip; c.fillRect(x - 1, h, bw + 2, 2.4 * u);
}
// the Maryland flag on its pole: quarters of black-and-gold bars and the red-and-white cross
function marylandFlag(c: Pen, x: number, y: number, s: number, pole: string) {
  line(c, pole, 1.1 * s, x, y - 60 * s, x, y + 2 * s);
  const fw = 15 * s, fh = 10 * s, fx = x + .6, fy = y - fh - 1;
  const quarter = (qx: number, qy: number, calvert: boolean) => {
    const qw = fw / 2, qh = fh / 2;
    if (calvert) { for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#1a1c30' : '#e3b04b'; c.fillRect(qx + i * qw / 6, qy, qw / 6 + .1, qh); } line(c, '#1a1c30', .6 * s, qx, qy + qh, qx + qw, qy); }
    else { c.fillStyle = '#f2ecf6'; c.fillRect(qx, qy, qw, qh); c.fillStyle = '#c2453c'; c.fillRect(qx + qw * .4, qy, qw * .2, qh); c.fillRect(qx, qy + qh * .4, qw, qh * .2); }
  };
  quarter(fx, fy + fh / 2, true); quarter(fx + fw / 2, fy, true); quarter(fx + fw / 2, fy + fh / 2, false); quarter(fx, fy, false);
  c.fillStyle = '#e3b04b'; c.beginPath(); c.arc(x, y + 2.6 * s, 1.1 * s, 0, Math.PI * 2); c.fill();
}

// The Brendan Iribe Center at Route 1 and Campus Drive: dark metal volumes stacked off true, their
// floors cantilevered out, slit windows, a curved glass corner glowing over the intersection.
function iribe(c: Pen, k: Inks, x: number, s: number) {
  c.save(); c.translate(x, 0); c.scale(s, s);
  const metal = mix(k.shade, '#2c2f46', .5), metalLit = mix(k.rib, '#5a5e80', .35), seam = mix(k.shade, '#0b0d18', .5);
  const glass = '#bfe6f2', glassDim = '#7fb3c9', slit = '#d9f4ff';
  // the ground floor: a glass lobby all the way along, lit from inside
  // (its lobby sits up off the street, above the haze that pools at the foot of the frame)
  c.fillStyle = seam; c.fillRect(-84, -130, 196, 146);
  c.translate(0, 16);
  c.save(); c.shadowColor = '#8BE9FD'; c.shadowBlur = 16; c.fillStyle = '#ffe9c8'; c.fillRect(-84, 0, 196, 24); c.restore();
  for (let i = -84; i < 112; i += 7) { c.fillStyle = seam; c.fillRect(i, 0, 1, 24); }
  c.fillStyle = 'rgba(43,47,82,.55)'; for (let i = 0; i < 6; i++) c.fillRect(-70 + i * 27, 2, 4, 9);   // people in the lobby
  // the main block: its west face leans out as it rises, its roof slopes down to the east
  poly(c, metal, -78, 24, 70, 24, 70, 142, -94, 162);
  poly(c, metalLit, -78, 24, -60, 24, -76, 160, -94, 162);                                   // the leaning face in the dusk
  for (let fl = 0; fl < 6; fl++) {
    const y = 30 + fl * 20;
    line(c, seam, 1, -78 - fl * 2.7, y - 6, 70, y - 6);
    // slit windows: long and short, at broken intervals, as on the real panels
    let xx = -70 - fl * 2.4, q = 12345 + fl * 7;
    while (xx < 64) { q = (q * 1103515245 + 12345) & 0x7fffffff; const ln = 6 + (q % 26); if ((q >> 8) % 5) { c.fillStyle = (q >> 4) % 5 ? slit : '#ffe2b0'; c.globalAlpha = .9; c.fillRect(xx, y + ((q >> 6) % 2) * 5, Math.min(ln, 64 - xx), 3.6); c.globalAlpha = 1; } xx += ln + 2 + ((q >> 12) % 6); }
  }
  // the curved glass corner: a drum of glass, brightest where it turns toward us
  const gx0 = 70, gx1 = 122, gTop = 118;
  const gg = c.createLinearGradient(gx0, 0, gx1, 0); gg.addColorStop(0, glassDim); gg.addColorStop(.35, glass); gg.addColorStop(.7, '#e8fbff'); gg.addColorStop(1, glassDim);
  c.save(); c.shadowColor = '#8BE9FD'; c.shadowBlur = 22;
  c.fillStyle = gg; c.beginPath(); c.moveTo(gx0, 24); c.lineTo(gx0, gTop); c.lineTo(gx1 - 14, gTop); c.quadraticCurveTo(gx1, gTop, gx1, gTop - 16); c.lineTo(gx1, 24); c.fill();
  c.restore();
  for (let j = 1; j < 12; j++) { const xm = gx0 + (gx1 - gx0) * (1 - Math.cos(j / 12 * Math.PI)) / 2; c.fillStyle = 'rgba(43,47,82,.45)'; c.fillRect(xm, 24, .9, gTop - 24); }   // mullions, crowding at the turn
  for (let y = 44; y < gTop; y += 20) { c.fillStyle = 'rgba(43,47,82,.6)'; c.fillRect(gx0, y, gx1 - gx0, 1.4); }
  c.fillStyle = 'rgba(255,226,176,.7)'; for (let y = 30; y < gTop - 6; y += 20) for (let j = 0; j < 4; j++) c.fillRect(gx0 + 8 + j * 11, y + 4, 3, 6);   // people on each floor of the atrium
  // the top floors, pushed out east over the glass, and the slab under them catching the light
  poly(c, metal, 34, 112, 140, 120, 140, 146, 34, 150);
  c.fillStyle = '#8BE9FD'; c.globalAlpha = .65; c.fillRect(34, 111, 106, 1.6); c.globalAlpha = 1;
  c.fillStyle = slit; c.globalAlpha = .9; c.fillRect(42, 126, 92, 6); c.globalAlpha = 1;    // its ribbon window
  for (let i = 46; i < 134; i += 9) { c.fillStyle = seam; c.fillRect(i, 126, .8, 6); }
  line(c, '#FF79C6', 1, 140, 120, 140, 146);                                                 // rim light down the cantilever's end
  line(c, '#8BE9FD', 1, -94, 162, -78, 24);                                                  // and up the leaning face
  line(c, seam, 1.6, -94, 162, 70, 142, 140, 146);                                           // the roofline
  c.fillStyle = seam; c.fillRect(-40, 155, 28, 7); c.fillRect(10, 145, 18, 6);              // plant on the roof
  c.restore();
}

// ---- one plate ----
export function drawCollegePark(c: Pen, L: number, level: number, r: () => number, kit: Kit) {
  const ink = kit.colors[level], sw = L - 2 * OV, X = (f: number) => OV + f * sw, F = (x: number) => (x - OV) / sw;
  const narrow = sw < 760, u = narrow ? .82 : Math.max(.7, Math.min(1.1, sw / 1150));
  const k = inks(ink, level, r);
  const at = (d: number, p: number) => (narrow ? p : d);
  // a row of halls; `edge` lifts the sides so the middle stays open for him; `skip` keeps landmarks clear
  const row = (hMin: number, hVar: number, edgeLift: number, wMin: number, wVar: number, skip: [number, number][], o: (bw: number) => HallOpts) => {
    for (let x = -30; x < L + 40;) {
      const bw = (wMin + r() * wVar) * u, f = F(x), f1 = F(x + bw);
      const blocked = skip.find(([a, b]) => f1 > a && f < b);
      if (blocked) { x = X(blocked[1]) + 2; continue; }
      const e = Math.min(1, Math.abs((f - .5) / .5));
      hall(c, k, x, bw, (hMin + r() * hVar + e * e * edgeLift) * u, level, r, o(bw));
      x += bw * (.9 + r() * .25);
    }
  };
  if (level === 0) {
    // the far trees, then a scatter of brick roofs, the stadium's lights and the old water tower
    for (let x = -30; x < L + 40; x += (7 + r() * 9) * u) oak(c, x, (22 + r() * 18) * u, (.9 + r() * .5) * u, k, r, false);
    c.fillStyle = k.leafDark; c.fillRect(-30, -130, L + 80, 130 + 30 * u);
    row(26, 20, 0, 30, 46, [], () => ({ cupola: r() < .12 }));
    stadium(c, k, X(at(.02, -.1)), X(at(.24, .2)), u);
    waterTower(c, k, X(at(.95, .93)), u);
  } else if (level === 1) {
    const ch = at(.35, .2);
    row(56, 30, 30, 56, 66, [[ch - .07, ch + .07]], (bw) => ({ cupola: bw > 70 * u && r() < .35, lit: .2 }));
    for (let x = -30; x < L + 40; x += (14 + r() * 26) * u) if (Math.abs(F(x) - ch) > .06) oak(c, x, 6 * u, (1 + r() * .5) * u, k, r);
    chapel(c, k, X(ch), (narrow ? 1.15 : 1.32) * u);
  } else if (level === 2) {
    const mk = at(.66, .64), ma = at(.19, -.08);
    row(66, 26, 50, 76, 64, [[mk - (narrow ? .34 : .25), mk + (narrow ? .34 : .25)], [ma - .12, ma + .12]], (bw) => ({ cupola: bw > 90 * u && r() < .55, portico: bw > 110 * u && r() < .5 ? 4 : 0, dormers: true, glow: r() < .5, lit: .26 }));
    const ms = (narrow ? .92 : 1.34) * u;
    mckeldin(c, k, X(mk), ms, r);
    mainAdmin(c, k, X(ma), (narrow ? .8 : 1.15) * u, r);
    marylandFlag(c, X(mk) - 128 * ms, 82 * ms, ms * 1.1, k.shade);
    // the Mall's elms in front of the halls, low enough that the fronts show, kept off the library
    for (let x = -30; x < L + 40; x += (26 + r() * 34) * u) if (Math.abs(x - X(mk)) > 190 * ms && Math.abs(x - X(ma)) > 120 * u) oak(c, x, 4 * u, (1.05 + r() * .3) * u, k, r);
  } else {
    // the near side: Route 1's storefronts at the edges, the Mall's big oaks and its lamps between
    const lip = mix(ink[1], '#0b0d18', .3), ib = at(.84, .82), is = (narrow ? .6 : 1) * u;
    for (let x = -30; x < L + 40;) {
      const f = F(x), e = Math.min(1, Math.abs((f - .5) / .5)), bw = (40 + r() * 34) * u;
      const clear = x + bw < X(ib) - 96 * is || x > X(ib) + 142 * is;
      if (e > (narrow ? .78 : .8) && clear) storefront(c, k, x, bw, (52 + r() * 22 + e * e * 50) * u, r, u);
      x += bw;
    }
    iribe(c, k, X(ib), is);
    for (let x = -30; x < L + 40; x += (36 + r() * 44) * u) {
      const f = F(x), e = Math.min(1, Math.abs((f - .5) / .5));
      if (e > (narrow ? .78 : .8) || e < .5 || (!narrow && Math.abs(f - .19) < .1) || (x > X(ib) - 130 * is && x < X(ib) + 170 * is)) continue;
      oak(c, x, (8 + e * e * 40) * u, (1.4 + r() * .4 + e * .4) * u, k, r);
    }
    for (let f = .14; f < .9; f += narrow ? .26 : .13) if (Math.abs(f - .5) > .06) lamp(c, X(f), 34 * u, 1.3 * u, lip);
  }
}

// ---- the foot of the frame: the Mall's lawn and fountain, Testudo, Campus Drive's buses and the Purple Line ----
// Screen space here (y grows down); baseY is where the plates stand.
function random(seed: number) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }
const INK = '#1a1c30';
// Testudo: the bronze diamondback on his granite pedestal, head up, nose rubbed bright for luck.
// Drawn facing right with his feet at (x, y); s is the size (1 = about 64 units nose to tail).
function testudo(c: Pen, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  // a pool of warm light from the lamps on the library steps
  const gl = c.createRadialGradient(0, -24, 0, 0, -24, 62); gl.addColorStop(0, 'rgba(255,184,108,.38)'); gl.addColorStop(1, 'rgba(255,184,108,0)');
  c.fillStyle = gl; c.fillRect(-62, -86, 124, 124);
  // the pedestal: a granite block on a plinth, its cap catching the sky
  c.lineJoin = 'round';
  const granite = '#6e6a90', graniteLit = '#9893bb', graniteDark = '#4a4770';
  c.fillStyle = graniteDark; c.fillRect(-30, -4, 60, 8);
  c.fillStyle = granite; c.fillRect(-24, -24, 48, 21);
  c.fillStyle = graniteDark; c.fillRect(12, -24, 12, 21);
  c.fillStyle = graniteLit; c.fillRect(-27, -28, 54, 5);
  c.fillStyle = '#b3aed4'; c.fillRect(-27, -28, 54, 1.4);
  c.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 26; i++) c.fillRect(-23 + ((i * 37) % 44), -22 + ((i * 17) % 18), 1, 1);   // the granite's grain
  c.fillStyle = 'rgba(26,28,48,.45)'; c.fillRect(-12, -17, 20, 7);                                     // the plaque, its lettering left out
  c.strokeStyle = INK; c.lineWidth = 1.1; c.strokeRect(-24, -24, 48, 21); c.strokeRect(-27, -28, 54, 5); c.strokeRect(-30, -4, 60, 8);
  // the terrapin: legs first, then the shell over them, then the raised head
  const Y = -28;
  const bronze = '#6d5236', bronzeDark = '#47331f', bronzeLit = '#a8804c', rim = '#ffcf8a', patina = '#5d7a68';
  const leg = (lx: number, dir: number) => { c.fillStyle = bronzeDark; c.beginPath(); c.moveTo(lx - 5, Y - 7); c.lineTo(lx + 5, Y - 7); c.lineTo(lx + 4 + dir * 3, Y); c.lineTo(lx - 4 + dir * 3, Y); c.closePath(); c.fill(); c.strokeStyle = INK; c.stroke();
    for (let k = 0; k < 3; k++) { c.fillStyle = rim; c.fillRect(lx - 3 + dir * 3 + k * 2.6, Y - 1.2, 1.2, 1.2); } };
  leg(-18, -1); leg(14, 1);
  c.fillStyle = bronzeDark; c.beginPath(); c.moveTo(-30, Y - 8); c.lineTo(-37, Y - 5); c.lineTo(-30, Y - 5); c.fill();   // the tail
  // the plastron's edge and the scalloped marginal scutes
  c.fillStyle = bronzeDark; c.beginPath(); c.ellipse(0, Y - 8, 32, 4, 0, 0, Math.PI * 2); c.fill();
  // the carapace: a high dome
  c.beginPath(); c.moveTo(-32, Y - 8); c.bezierCurveTo(-31, Y - 30, 29, Y - 30, 32, Y - 8); c.closePath();
  c.fillStyle = bronze; c.fill();
  c.save(); c.clip();
  // light from above and the west: a lit cap, a shaded flank, green patina in the seams
  c.fillStyle = bronzeLit; c.beginPath(); c.ellipse(-6, Y - 26, 22, 8, -.08, 0, Math.PI * 2); c.fill();
  c.fillStyle = bronzeDark; c.globalAlpha = .55; c.beginPath(); c.ellipse(22, Y - 10, 14, 12, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  // the scutes: a row of three vertebrals along the top, costals below, each with its growth rings
  c.strokeStyle = INK; c.lineWidth = 1;
  const plates: [number, number, number, number][] = [[-15, Y - 22, 8, 4.4], [0, Y - 24, 8, 4.4], [15, Y - 22, 8, 4.4], [-22, Y - 13, 7, 4], [-7, Y - 14, 7.5, 4.4], [8, Y - 14, 7.5, 4.4], [23, Y - 13, 6.5, 4]];
  for (const [px, py, rx, ry] of plates) {
    c.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; c[k ? 'lineTo' : 'moveTo'](px + Math.cos(a) * rx, py + Math.sin(a) * ry); } c.closePath();
    c.fillStyle = 'rgba(93,122,104,.35)'; c.fill(); c.stroke();
    c.strokeStyle = 'rgba(26,28,48,.45)'; c.lineWidth = .6; c.beginPath(); c.ellipse(px, py, rx * .5, ry * .5, 0, 0, Math.PI * 2); c.stroke(); c.strokeStyle = INK; c.lineWidth = 1;
  }
  c.restore();
  for (let k = 0; k < 11; k++) { const mx = -29 + k * 5.8; c.fillStyle = k % 2 ? bronzeDark : bronze; c.beginPath(); c.arc(mx, Y - 8, 3, 0, Math.PI); c.fill(); }   // the marginals' scallops
  c.beginPath(); c.moveTo(-32, Y - 8); c.bezierCurveTo(-31, Y - 30, 29, Y - 30, 32, Y - 8); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();
  c.beginPath(); c.moveTo(-26, Y - 20); c.bezierCurveTo(-18, Y - 28.5, 14, Y - 28.5, 22, Y - 22); c.strokeStyle = rim; c.lineWidth = 1.6; c.stroke();   // the dusk's rim along his back
  // the neck reaching out and up, and the head held high
  c.fillStyle = bronze; c.beginPath(); c.moveTo(24, Y - 12); c.quadraticCurveTo(34, Y - 15, 38, Y - 24); c.lineTo(48, Y - 20); c.quadraticCurveTo(43, Y - 7, 29, Y - 4); c.closePath(); c.fill();
  c.strokeStyle = INK; c.lineWidth = 1.1; c.stroke();
  for (const k of [0, 1, 2]) { c.fillStyle = 'rgba(26,28,48,.4)'; c.fillRect(32 + k * 3.4, Y - 10 - k * 3, 2.6, .8); }   // the skin's folds
  c.fillStyle = bronze; c.beginPath(); c.ellipse(46, Y - 24, 8.6, 5.6, -.22, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = bronzeLit; c.beginPath(); c.ellipse(45, Y - 26.4, 5.6, 2.4, -.22, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffe6a8'; c.beginPath(); c.ellipse(53.4, Y - 26, 2.4, 1.9, -.2, 0, Math.PI * 2); c.fill();   // the rubbed nose, shining
  c.fillStyle = INK; c.beginPath(); c.arc(47.6, Y - 26, 1.3, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff6dc'; c.fillRect(47.6, Y - 26.8, .7, .7);
  line(c, INK, .8, 48, Y - 21.6, 53.6, Y - 23.4);                                                     // the beak's line
  c.restore();
}
// a Shuttle-UM bus: white, a band of the state's colours along its flank, lit windows, a glowing route sign
function shuttle(c: Pen, x: number, y: number, s: number, dir: number, t: number, a0: number) {
  c.save(); c.translate(x, y); c.scale(dir * s, s);
  const L = 52, H = 17;
  // the light it throws: beam ahead on the road, glow behind
  c.globalCompositeOperation = 'lighter';
  const bm = c.createLinearGradient(L / 2, 0, L / 2 + 46, 0); bm.addColorStop(0, `rgba(255,240,200,${.4 * a0})`); bm.addColorStop(1, 'rgba(255,240,200,0)');
  c.fillStyle = bm; c.beginPath(); c.moveTo(L / 2, -5); c.lineTo(L / 2 + 46, -1); c.lineTo(L / 2 + 46, 2); c.lineTo(L / 2, -2); c.fill();
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = 'rgba(15,17,29,.5)'; c.beginPath(); c.ellipse(0, .6, L / 2 + 2, 1.8, 0, 0, Math.PI * 2); c.fill();   // its shadow
  // the body
  c.fillStyle = '#ecebf5'; c.beginPath(); c.moveTo(-L / 2, -3); c.lineTo(-L / 2, -H + 1.4); c.quadraticCurveTo(-L / 2, -H, -L / 2 + 2, -H); c.lineTo(L / 2 - 3, -H); c.quadraticCurveTo(L / 2, -H, L / 2, -H + 3); c.lineTo(L / 2, -3); c.closePath(); c.fill();
  c.fillStyle = '#c9c5de'; c.fillRect(-L / 2, -H, L, 1.6);                                        // the roof's pods in shade
  c.fillStyle = '#d6d3e8'; c.fillRect(-L / 2 + 8, -H - 1.6, 12, 1.8); c.fillRect(-L / 2 + 28, -H - 1.2, 8, 1.4);
  // the windows, lit inside, and the riders in them
  c.fillStyle = '#2b2f52'; c.fillRect(-L / 2 + 2, -H + 3, L - 9, 6.4);
  for (let wx = -L / 2 + 3; wx < L / 2 - 9; wx += 5.6) { c.fillStyle = '#ffe2b0'; c.fillRect(wx, -H + 3.6, 4.6, 5.2); if ((wx * 7) % 3 < 1.2) { c.fillStyle = 'rgba(43,47,82,.75)'; c.beginPath(); c.arc(wx + 2.3, -H + 6.4, 1.3, 0, Math.PI * 2); c.fill(); c.fillRect(wx + 1, -H + 7.4, 2.6, 1.4); } }
  c.fillStyle = '#2b2f52'; c.beginPath(); c.moveTo(L / 2 - 6, -H + 2); c.lineTo(L / 2 - .4, -H + 2); c.lineTo(L / 2 - .4, -6); c.lineTo(L / 2 - 6, -6); c.fill();   // the windscreen
  c.fillStyle = 'rgba(139,233,253,.35)'; c.fillRect(L / 2 - 5, -H + 3, 2, 8);
  c.fillStyle = 'rgba(255,184,108,.3)'; c.fillRect(L / 2 - 7, -H - .2, 7.4, 2.8); c.fillStyle = '#FFB86C'; c.fillRect(L / 2 - 6, -H + .6, 5.4, 1.2);   // the route sign
  // the flank: red, gold and black, swept up toward the back like the flag's colours
  poly(c, '#d4343c', -L / 2, -5, L / 2, -5, L / 2, -3.8, -L / 2, -3.8);
  poly(c, '#e8b84a', -L / 2, -5.8, L / 2 - 8, -5.8, L / 2 - 8, -5, -L / 2, -5);
  poly(c, INK, -L / 2, -3.8, L / 2, -3.8, L / 2, -3, -L / 2, -3);
  poly(c, '#d4343c', -L / 2, -5.8, -L / 2 + 7, -5.8, -L / 2 + 2.6, -H + 3, -L / 2, -H + 3);
  poly(c, '#e8b84a', -L / 2 + 7, -5.8, -L / 2 + 9.4, -5.8, -L / 2 + 5, -H + 3, -L / 2 + 2.6, -H + 3);
  c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-L / 2 + 10, -H + .4, L - 14, .8);       // the dusk along its roofline
  c.fillStyle = INK; c.fillRect(L / 2 - 12, -H + 3, .8, H - 6);                                    // the front door's seam
  // wheels and lamps
  for (const wx of [-L / 2 + 9, L / 2 - 11]) { c.fillStyle = INK; c.beginPath(); c.arc(wx, -2, 3.4, 0, Math.PI * 2); c.fill(); c.fillStyle = '#9d98c9'; c.beginPath(); c.arc(wx, -2, 1.3, 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgba(26,28,48,.6)'; c.fillRect(wx + Math.cos(t * 9) * 1.2 - .4, -2 + Math.sin(t * 9) * 1.2 - .4, .8, .8); }
  c.fillStyle = 'rgba(255,246,192,.35)'; c.beginPath(); c.arc(L / 2, -4.2, 3.2, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff6c0'; c.fillRect(L / 2 - 1.6, -5.2, 1.8, 2);
  c.fillStyle = '#FF5555'; c.fillRect(-L / 2 - .2, -6.4, 1.4, 2.4);
  c.strokeStyle = INK; c.lineWidth = .9; c.beginPath(); c.moveTo(-L / 2, -3); c.lineTo(-L / 2, -H + 1.4); c.quadraticCurveTo(-L / 2, -H, -L / 2 + 2, -H); c.lineTo(L / 2 - 3, -H); c.quadraticCurveTo(L / 2, -H, L / 2, -H + 3); c.lineTo(L / 2, -3); c.stroke();
  c.restore();
}
export function drawCollegeParkGround(c: Pen, w: number, baseY: number, t: number, seed: number) {
  if (baseY > 992) return;
  const a0 = c.globalAlpha, r = random(717 + seed);
  const narrow = w < 760, u = narrow ? .82 : Math.max(.7, Math.min(1.1, w / 1150));
  const plateX = (f: number) => f * w;   // plate fractions over the visible width
  // the lawn, dark at dusk, with the paths the students wore across it
  const y0 = baseY + 2, lh = 30 * u;
  const g = c.createLinearGradient(0, y0, 0, y0 + lh); g.addColorStop(0, '#3c5a5a'); g.addColorStop(1, '#22323e');
  c.fillStyle = g; c.fillRect(0, y0, w + 1, lh);
  c.strokeStyle = 'rgba(214,200,238,.22)'; c.lineWidth = 1.1;
  c.beginPath(); c.moveTo(0, y0 + lh * .45); c.lineTo(w, y0 + lh * .45); c.stroke();
  for (let i = 0; i < 9; i++) { const x = r() * w, dx = (r() - .5) * 120; c.beginPath(); c.moveTo(x, y0 + 1); c.lineTo(x + dx, y0 + lh); c.stroke(); }
  // the long fountain down the Mall, its jets catching the light
  const fx0 = plateX(narrow ? .06 : .2), fx1 = plateX(narrow ? .42 : .5), fy = y0 + lh * .44, fh = 8 * u;
  c.fillStyle = 'rgba(200,192,228,.7)'; c.fillRect(fx0 - 2.4, fy - 2.4, fx1 - fx0 + 4.8, fh + 4.8);       // the stone coping
  const wg = c.createLinearGradient(0, fy, 0, fy + fh); wg.addColorStop(0, '#b3a6dc'); wg.addColorStop(.5, '#8a7fbf'); wg.addColorStop(1, '#5e5c96');   // the sky in the water
  c.fillStyle = wg; c.fillRect(fx0, fy, fx1 - fx0, fh);
  c.fillStyle = 'rgba(255,184,108,.35)'; c.fillRect(fx0, fy + fh * .55, fx1 - fx0, 1);
  for (let x = fx0 + 18 * u; x < fx1 - 12 * u; x += 34 * u) {
    const jh = (10 + 2.5 * Math.sin(t * 2.3 + x * .07)) * u, jx = x + Math.sin(t * 1.7 + x) * .3, sp = 5 * u;
    c.fillStyle = 'rgba(244,240,255,.26)'; c.beginPath(); c.moveTo(jx - sp, fy + 2); c.quadraticCurveTo(jx - sp * .7, fy - jh * .7, jx, fy - jh); c.quadraticCurveTo(jx + sp * .7, fy - jh * .7, jx + sp, fy + 2); c.fill();
    c.fillStyle = 'rgba(250,248,255,.7)'; c.beginPath(); c.moveTo(jx - .9, fy + 2); c.quadraticCurveTo(jx, fy - jh * 1.15, jx + .9, fy + 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(jx, fy + 2, sp * 1.2, 1.4, 0, 0, Math.PI * 2); c.fill();
  }
  for (let i = 0; i < (fx1 - fx0) / 7; i++) { const x = fx0 + r() * (fx1 - fx0), ph = r() * 6; c.fillStyle = r() < .3 ? '#FF79C6' : '#FFB86C'; c.globalAlpha = a0 * (.2 + .25 * Math.sin(t * 1.4 + ph)); c.fillRect(x, fy + 1.5 + r() * (fh - 3), 3 + r() * 6, .9); }
  c.globalAlpha = a0;
  // Campus Drive below the lawn: the Purple Line's rails and wire behind, the bus lane in front
  const ry = y0 + lh + 6 * u, road = 40 * u;
  c.fillStyle = '#1e2140'; c.fillRect(0, ry - 3 * u, w + 1, road);
  c.fillStyle = 'rgba(157,147,201,.45)'; c.fillRect(0, ry + 12 * u, w + 1, 1); c.fillRect(0, ry + 14 * u, w + 1, 1);
  c.fillStyle = 'rgba(241,250,140,.25)'; for (let x = 0; x < w; x += 34 * u) c.fillRect(x, ry + 26 * u, 16 * u, 1);   // the lane's dashes
  c.strokeStyle = 'rgba(157,147,201,.5)'; c.lineWidth = .8; c.beginPath(); c.moveTo(0, ry - 8 * u); c.lineTo(w, ry - 8 * u); c.stroke();
  for (let x = (w * .07) % 140; x < w; x += 140 * u) { c.fillStyle = 'rgba(43,47,82,.95)'; c.fillRect(x, ry - 12 * u, 1.6, 26 * u); c.fillRect(x - 4 * u, ry - 9 * u, 8 * u, 1.2); }
  const len = 170 * u, span = w + len + 200, tX = ((t * 24 + w * .15 + len + 100) % span) - len - 100, th = 14 * u, top = ry - 3 * u;
  line(c, 'rgba(43,47,82,.95)', .8, tX + len * .5, top, tX + len * .5 - 6 * u, ry - 8 * u, tX + len * .5 + 6 * u, ry - 8 * u);   // the pantograph
  for (let car = 0; car < 3; car++) {
    const cx = tX + car * len / 3, cw = len / 3 - 1.4;
    const n0 = car === 0 ? 6 * u : 0, n1 = car === 2 ? 6 * u : 0;                          // the raked cab ends
    poly(c, '#d6d1ea', cx + n0, top, cx + cw - n1, top, cx + cw, top + th * .45, cx + cw, top + th, cx, top + th, cx, top + th * .45);
    c.fillStyle = '#2b2f52'; c.fillRect(cx + 2 * u, top + th * .16, cw - 4 * u, th * .36);     // the window band
    for (let wx = cx + 4 * u; wx < cx + cw - 6 * u; wx += 7 * u) { c.fillStyle = '#ffe2b0'; c.globalAlpha = a0 * .9; c.fillRect(wx, top + th * .2, 4.6 * u, th * .28); } c.globalAlpha = a0;
    c.fillStyle = '#8a5cd0'; c.fillRect(cx, top + th * .64, cw, th * .14);                // the purple stripe
    c.fillStyle = INK; c.fillRect(cx, top + th - 1.4, cw, 1.4);
  }
  c.fillStyle = '#fff6c0'; c.fillRect(tX + len - 2.4, top + th * .66, 2.4, 1.6);
  c.fillStyle = '#FF5555'; c.fillRect(tX, top + th * .66, 1.8, 1.6);
  c.fillStyle = 'rgba(255,226,176,.12)'; c.fillRect(tX, ry + 11 * u, len, 2.4);              // its light on the rails
  // two Shuttle-UM buses on their loops, one each way
  const bs = (narrow ? 1.45 : 1.6) * u, bspan = w + 220;
  shuttle(c, ((t * 30 + w * .62) % bspan) - 110, ry + 36 * u, bs, 1, t, a0);
  shuttle(c, bspan - ((t * 22 + w * .1) % bspan) - 110, ry + 24 * u, bs * .92, -1, t, a0);
  // Testudo on his pedestal in front of McKeldin, drawn last so he stands before everything
  testudo(c, plateX(narrow ? .5 : .58), y0 + lh * .62, narrow ? 1.05 : 1.2);
}
