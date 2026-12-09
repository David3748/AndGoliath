// College Park: the University of Maryland at dusk, painted in the atlas's four ink plates
// (0 = farthest, palest; 3 = nearest, darkest). Red-brick Georgian halls with white trim,
// porticos and cupolas; Memorial Chapel's white spire; Main Administration and McKeldin Library at
// either end of the long Mall; the Iribe Center's glass and copper bands out on Route 1; SECU Stadium
// and its lights out past the bare December woods.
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
// SECU Stadium past the halls, lit for a night game: the brick outer wall in arcades, the far stands' red rows
// banked up behind it, Tyser Tower's glass press box standing over the south side, the video board at the open
// end, the banks of lights on their masts, and the field's glow rising out of the bowl.
function stadium(c: Pen, k0: Inks, x0: number, x1: number, u: number, level: number) {
  const k = { ...k0, shade: mix(k0.shade, '#2a2e51', .35) };
  const w = x1 - x0, wall = 40 * u, far0 = 46 * u, far1 = 86 * u;
  const brick = mix(k.face, '#a5483a', BRICK_K[level] * 1.05), seats = mix(k.face, '#d0303c', .66);
  // the glow of the lit field, rising out of the bowl
  const gl = c.createRadialGradient(x0 + w * .5, far1 * .8, 0, x0 + w * .5, far1 * .8, w * .62);
  gl.addColorStop(0, 'rgba(255,250,232,.62)'); gl.addColorStop(.5, 'rgba(255,240,214,.2)'); gl.addColorStop(1, 'rgba(255,240,214,0)');
  c.fillStyle = gl; c.fillRect(x0 - w * .2, wall, w * 1.4, w * .7);
  // the far stands, banked up and away across the field: rows of red seats with their aisles, a rim of concrete
  const fx0 = x0 + w * .02, fx1 = x1 - w * .04;
  // (the bowl: the stands sweep up round the open end at the left to the full height of the far side)
  const bowl = () => { c.beginPath(); c.moveTo(fx0, wall - 2); c.lineTo(fx1, wall - 2); c.lineTo(fx1 - 4 * u, far1); c.lineTo(x0 + w * .36, far1); c.bezierCurveTo(x0 + w * .2, far1, x0 + w * .12, far0 + 18 * u, fx0, far0); c.closePath(); };
  bowl(); c.fillStyle = mix(k.shade, '#2a2140', .4); c.fill();
  c.save(); bowl(); c.clip();
  for (let yy = wall; yy < far1; yy += 3.6 * u) { c.fillStyle = seats; c.globalAlpha = .9; c.fillRect(fx0, yy, fx1 - fx0, 2 * u); }
  c.globalAlpha = 1;
  for (let xx = fx0 + 18 * u; xx < fx1; xx += 30 * u) { c.fillStyle = mix(k.lip, '#d8d0ee', .4); c.globalAlpha = .7; c.fillRect(xx, wall, 1.4 * u, far1 - wall); } c.globalAlpha = 1;   // the aisles
  for (let i = 0; i < 60; i++) { c.fillStyle = ['#f2ecf6', '#e3b04b', '#c8323a', '#1a1c30'][i % 4]; c.globalAlpha = .55; c.fillRect(fx0 + ((i * 97) % 100) / 100 * (fx1 - fx0), wall + ((i * 37) % 100) / 100 * (far1 - wall) * .8, 1.2 * u, 1.2 * u); }   // the crowd's speckle
  c.globalAlpha = 1; c.restore();
  bowl(); c.strokeStyle = k.lip; c.lineWidth = 1.6 * u; c.stroke();
  // Tyser Tower: the press box and suites, four lit storeys on a brick base, a thin roof floating over it
  const t0 = x0 + w * .52, t1 = x0 + w * .9, tb = wall + 4 * u, th = 72 * u;
  c.fillStyle = brick; c.fillRect(t0 + 6 * u, -130, t1 - t0 - 12 * u, tb + 130);
  c.fillStyle = mix(k.shade, '#1e2140', .3); c.fillRect(t0, tb, t1 - t0, th);
  for (let b = 0; b < 4; b++) {
    const yy = tb + 4 * u + b * 16.5 * u;
    c.fillStyle = b === 3 ? '#d9f4ff' : b === 0 ? '#ffd9a0' : '#ffe6c0'; c.globalAlpha = .84; c.fillRect(t0 + 2.4 * u, yy, t1 - t0 - 4.8 * u, 10 * u); c.globalAlpha = 1;
    for (let xx = t0 + 2.4 * u; xx < t1 - 2.4 * u; xx += 7 * u) { c.fillStyle = k.shade; c.globalAlpha = .7; c.fillRect(xx, yy, .8, 10 * u); } c.globalAlpha = 1;
    c.fillStyle = mix(k.lip, '#eae4ff', .3); c.fillRect(t0 - 1.5 * u, yy - 2.6 * u, t1 - t0 + 3 * u, 1.4 * u);
  }
  c.fillStyle = k.lip; c.fillRect(t0 - 8 * u, tb + th, t1 - t0 + 16 * u, 2.4 * u);                           // the floating roof
  c.fillStyle = k.shade; c.fillRect(t0 - 4 * u, tb + th + 2.4 * u, t1 - t0 + 8 * u, 1.6 * u);
  // the outer wall: brick in a long arcade, lit concourse behind the arches
  c.fillStyle = brick; c.fillRect(x0, -130, w, wall + 130);
  c.fillStyle = k.brickShade; c.globalAlpha = .5; c.fillRect(x0 + w * .92, -130, w * .08, wall + 130); c.globalAlpha = 1;
  const aw = 11 * u;
  for (let xx = x0 + 6 * u; xx < x1 - aw - 3 * u; xx += aw + 5 * u) {
    c.fillStyle = '#ffd9a0'; c.globalAlpha = .8; c.beginPath(); c.moveTo(xx, 4 * u); c.lineTo(xx, 18 * u); c.arc(xx + aw / 2, 18 * u, aw / 2, Math.PI, 0, true); c.lineTo(xx + aw, 4 * u); c.fill(); c.globalAlpha = 1;
    c.fillStyle = k.shade; c.globalAlpha = .45; c.fillRect(xx + aw * .45, 4 * u, aw * .1, 20 * u); c.globalAlpha = 1;
    c.fillStyle = k.trim; c.globalAlpha = .7; c.fillRect(xx + aw / 2 - 1.2 * u, 18 * u + aw / 2 + 1, 2.4 * u, 2.2 * u); c.globalAlpha = 1;   // keystones
  }
  c.fillStyle = k.trim; c.fillRect(x0 - 1.5, wall - 1, w + 3, 2.6 * u); c.fillRect(x0, 28 * u + aw / 2, w, 1.2 * u);
  // the video board at the open end, on its legs
  const sx = x0 + w * .05, sw2 = w * .15, sy = far0 + 8 * u;
  line(c, k.shade, 2 * u, sx + sw2 * .25, wall, sx + sw2 * .25, sy); line(c, k.shade, 2 * u, sx + sw2 * .75, wall, sx + sw2 * .75, sy);
  c.fillStyle = k.shade; c.fillRect(sx, sy, sw2, 30 * u);
  c.save(); c.shadowColor = '#d9f4ff'; c.shadowBlur = 10; c.fillStyle = '#e9e2ff'; c.globalAlpha = .82; c.fillRect(sx + 2 * u, sy + 2 * u, sw2 - 4 * u, 20 * u); c.restore();
  c.fillStyle = '#c8323a'; c.globalAlpha = .85; c.fillRect(sx + 2 * u, sy + 22 * u, sw2 - 4 * u, 6 * u); c.globalAlpha = 1;
  c.fillStyle = '#e3b04b'; c.globalAlpha = .9; c.fillRect(sx + sw2 * .1, sy + 24 * u, sw2 * .8, 1.6 * u); c.globalAlpha = 1;
  c.fillStyle = k.shade; for (let i = 0; i < 4; i++) c.fillRect(sx + 6 * u + i * sw2 * .22, sy + 9 * u, sw2 * .12, 6 * u);
  // the banks of lights on their masts round the rim
  for (const f of [.27, .44, .97]) {
    const mx = x0 + w * f, mh = (f > .9 ? 142 : 150) * u;
    line(c, k.shade, 2.2 * u, mx, wall, mx, mh);
    for (let j = 1; j < 7; j++) line(c, k.shade, .5, mx - 2 * u, wall + (mh - wall) * j / 7, mx + 2 * u, wall + (mh - wall) * (j + .6) / 7);
    c.save(); c.shadowColor = '#fff6dc'; c.shadowBlur = 24; c.fillStyle = '#f6f1ff'; c.fillRect(mx - 11 * u, mh, 22 * u, 12 * u); c.restore();
    c.fillStyle = k.shade; for (let a = 0; a < 5; a++) c.fillRect(mx - 11 * u, mh + a * 2.9 * u, 22 * u, .7);
    for (let a = -9; a < 11; a += 3.6) { c.fillStyle = k.shade; c.fillRect(mx + a * u, mh, .7, 12 * u); }
  }
  // the beams of light fanning down into the bowl
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const f of [.27, .97]) { const mx = x0 + w * f, mh = f > .9 ? 142 * u : 150 * u; const g = c.createLinearGradient(mx, mh, x0 + w * .5, wall); g.addColorStop(0, 'rgba(255,246,220,.16)'); g.addColorStop(1, 'rgba(255,246,220,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(mx - 10 * u, mh); c.lineTo(mx + 10 * u, mh); c.lineTo(x0 + w * (f < .5 ? .62 : .2), wall); c.lineTo(x0 + w * (f < .5 ? .45 : .4), wall); c.fill(); }
  c.restore();
}
// the far woods in December. A bare oak is a haze of twigs round a few strong limbs, so each crown is laid
// down as a soft tinted dome first, then its limbs over it, forking finer toward the rim; tall tulip poplars
// stand straight up out of them; white pines and cedars keep their dark tiers among the bare ones.
function bareTree(c: Pen, x: number, y: number, h: number, col: string, haze: string, r: () => number) {
  const cw = h * (.55 + r() * .25), cy = y + h * .62;
  c.fillStyle = haze; c.globalAlpha = .34; c.beginPath(); c.ellipse(x, cy, cw * .55, h * .4, 0, 0, Math.PI * 2); c.fill();   // the twigs' haze
  c.globalAlpha = .24; c.beginPath(); c.ellipse(x - cw * .08, cy + h * .06, cw * .4, h * .3, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  c.strokeStyle = col; c.lineCap = 'round';
  const branch = (bx: number, by: number, a: number, len: number, wdt: number, d: number) => {
    const ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len;
    c.lineWidth = wdt; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo((bx + ex) / 2 + (r() - .5) * len * .25, (by + ey) / 2, ex, ey); c.stroke();
    if (d > 0) { const n = 2 + (r() < .45 ? 1 : 0); for (let i = 0; i < n; i++) branch(ex, ey, a + (i - (n - 1) / 2) * (.55 + r() * .3) + (r() - .5) * .3, len * (.62 + r() * .12), wdt * .6, d - 1); }
  };
  c.lineWidth = Math.max(1, h * .05); c.beginPath(); c.moveTo(x, y - 40); c.lineTo(x, y + h * .32); c.stroke();   // the trunk
  const n = 3 + (r() < .5 ? 1 : 0);
  for (let i = 0; i < n; i++) branch(x, y + h * .3, Math.PI / 2 + (i - (n - 1) / 2) * .5 + (r() - .5) * .2, h * .3, Math.max(.7, h * .034), 3);
}
function poplar(c: Pen, x: number, y: number, h: number, col: string, haze: string) {
  c.fillStyle = haze; c.globalAlpha = .34; c.beginPath(); c.ellipse(x, y + h * .7, h * .13, h * .3, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  line(c, col, Math.max(1, h * .03), x, y - 40, x, y + h * .96);
  c.strokeStyle = col; c.lineWidth = Math.max(.6, h * .012);
  for (let j = 0; j < 7; j++) { const by = y + h * (.42 + j * .075), s = j % 2 ? 1 : -1, l = h * (.13 - j * .012); c.beginPath(); c.moveTo(x, by); c.quadraticCurveTo(x + s * l * .6, by + l * .2, x + s * l, by + l * .7); c.stroke(); }
}
function pine(c: Pen, x: number, y: number, h: number, col: string, hi: string) {
  line(c, col, Math.max(1, h * .04), x, y - 30, x, y + h * .3);
  for (let j = 0; j < 4; j++) {                                                                // tiers that droop at their tips, the white pine's way
    const ty = y + h * (.18 + j * .2), tw = h * (.3 - j * .055), th = h * .2;
    c.fillStyle = col; c.beginPath(); c.moveTo(x - tw, ty + th * .1); c.quadraticCurveTo(x - tw * .4, ty + th * .55, x, ty + th); c.quadraticCurveTo(x + tw * .4, ty + th * .55, x + tw, ty + th * .1); c.quadraticCurveTo(x, ty + th * .3, x - tw, ty + th * .1); c.fill();
    c.fillStyle = hi; c.beginPath(); c.moveTo(x - tw * .9, ty + th * .2); c.quadraticCurveTo(x - tw * .4, ty + th * .6, x - tw * .05, ty + th * .92); c.lineTo(x - tw * .3, ty + th * .3); c.fill();
  }
}
function woods(c: Pen, k: Inks, L: number, u: number, r: () => number) {
  c.fillStyle = k.leafDark; c.fillRect(-30, -130, L + 80, 130 + 30 * u);
  const bare = mix(k.shade, '#4e4062', .35), haze = mix(k.rib, '#8a76a0', .25), pineC = mix(k.shade, '#24443e', .34), pineHi = mix(k.rib, '#56786a', .25);
  c.fillStyle = haze; c.globalAlpha = .5;                                                      // the woods' far edge, a soft scalloped line
  c.beginPath(); c.moveTo(-30, 0); for (let x = -30; x < L + 50; x += 14 * u) c.lineTo(x, (46 + Math.sin(x * .05) * 8 + r() * 12) * u); c.lineTo(L + 50, 0); c.fill(); c.globalAlpha = 1;
  for (let x = -30; x < L + 40; x += (9 + r() * 12) * u) {
    const q = r();
    if (q < .2) pine(c, x, 22 * u, (34 + r() * 24) * u, pineC, pineHi);
    else if (q < .3) poplar(c, x, 24 * u, (70 + r() * 28) * u, bare, haze);
    else bareTree(c, x, 26 * u, (42 + r() * 34) * u, bare, haze, r);
  }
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

// The Brendan Iribe Center from Route 1, after the photographs (HDR's from the south, Commons' of 2023): a long
// six-storey bar of glass, bowed gently outward, a thin copper sunshade at every floor that wraps round the
// rounded east corner; a glazed ground floor set back under the west half, and to the east the floors carried
// out over open ground (the Paint Branch flood plain) on slender columns, cantilevered at the end; the
// perforated screen round the plant on the roof; and the copper-clad stair core standing proud at the west end.
function iribe(c: Pen, k: Inks, x: number, s: number, r: () => number) {
  c.save(); c.translate(x, 0); c.scale(s, s);
  const copper = mix(k.face, '#d0692a', .9), copperLit = mix(k.face, '#ffb070', .9), copperDark = mix(k.face, '#6a3520', .82);
  const W0 = -140, W1 = 150, G = 32, F = 17, N = 6, top = G + N * F, open = 40, corner = 118;
  // the ground floor: lobby glass under the west half, lit, with its copper columns
  c.fillStyle = copperDark; c.fillRect(W0, -130, open - W0, 130);
  c.fillStyle = '#ffe6bf'; c.globalAlpha = .9; c.fillRect(W0 + 6, 0, open - W0 - 8, G - 4); c.globalAlpha = 1;
  for (let i = W0 + 6; i < open - 2; i += 7) { c.fillStyle = 'rgba(26,28,48,.5)'; c.fillRect(i, 0, .8, G - 4); }
  c.fillStyle = 'rgba(43,47,82,.55)'; for (let i = 0; i < 8; i++) { const px = W0 + 16 + i * 21 + (i % 3) * 3; c.fillRect(px, 1, 3, 8 + (i % 2) * 2); c.beginPath(); c.arc(px + 1.5, 11 + (i % 2) * 2, 1.7, 0, Math.PI * 2); c.fill(); }   // people in the lobby
  // east of it the floors fly out over open ground on columns
  c.fillStyle = 'rgba(26,28,48,.32)'; c.fillRect(open, 0, W1 - open, G);
  for (const cx of [open + 14, open + 46, open + 78]) { c.fillStyle = copperDark; c.fillRect(cx, -130, 4.4, G + 130); c.fillStyle = copperLit; c.fillRect(cx, 0, 1.2, G); }
  for (const cx of [W0 + 30, W0 + 74, W0 + 118, W0 + 162]) if (cx < open - 4) { c.fillStyle = copper; c.fillRect(cx, 0, 4.4, G - 3); c.fillStyle = copperLit; c.fillRect(cx, 0, 1.3, G - 3); }
  c.fillStyle = 'rgba(26,28,48,.6)'; c.fillRect(W0, G - 3, W1 - W0, 3);                                   // the soffit's shadow
  // the glass bar
  const gg = c.createLinearGradient(0, G, 0, top); gg.addColorStop(0, '#26304f'); gg.addColorStop(.6, '#3d4c7a'); gg.addColorStop(1, '#64709e');
  c.fillStyle = gg; c.fillRect(W0, G, W1 - W0, top - G);
  const xs: number[] = [];                                                                               // the mullions, crowding round the corner
  for (let px = W0 + 6.5; px < corner; px += 6.5) xs.push(px);
  for (let j = 1; j < 11; j++) xs.push(corner + (W1 - corner) * Math.sin(j / 11 * Math.PI / 2));
  for (let f = 0; f < N; f++) {
    const y = G + f * F;
    // the rooms behind the glass, lit in runs (a lab, a classroom, a row of offices), some dark for the night
    let prev = W0, run = 0, col = '', al = 0;
    for (const px of [...xs, W1]) {
      if (run-- <= 0) { run = 2 + Math.floor(r() * 7); const q = r(); col = q < .3 ? '#ffd394' : q < .46 ? '#ffe9c4' : q < .62 ? '#bfe4ff' : ''; al = .72 + r() * .26; }
      const wdt = px - prev;
      if (col) { c.fillStyle = col; c.globalAlpha = al; c.fillRect(prev + .4, y + 3.4, wdt - .8, F - 5.4); c.globalAlpha = 1;
        if (r() < .22 && wdt > 4) { c.fillStyle = 'rgba(43,47,82,.55)'; c.fillRect(prev + wdt * .3, y + 3.4, wdt * .4, 4); c.beginPath(); c.arc(prev + wdt * .5, y + 8.6, 1.4, 0, Math.PI * 2); c.fill(); } }   // someone at a desk
      prev = px;
    }
    c.fillStyle = 'rgba(30,34,62,.6)'; c.fillRect(W0, y, W1 - W0, 3.4);                                  // the slab edge behind the glass
  }
  for (const px of xs) { c.fillStyle = 'rgba(26,28,48,.42)'; c.fillRect(px, G, .8, top - G); }
  // the sky in the glass, and the sheen where the bowed face turns to the light
  const sky = c.createLinearGradient(0, G, 0, top); sky.addColorStop(0, 'rgba(201,189,236,0)'); sky.addColorStop(.6, 'rgba(214,204,244,.06)'); sky.addColorStop(1, 'rgba(236,190,230,.26)');
  c.fillStyle = sky; c.fillRect(W0, G, W1 - W0, top - G);
  const bow = c.createLinearGradient(W0, 0, W1, 0); bow.addColorStop(0, 'rgba(26,28,48,.18)'); bow.addColorStop(.32, 'rgba(240,236,255,.16)'); bow.addColorStop(.55, 'rgba(240,236,255,0)'); bow.addColorStop(.82, 'rgba(255,210,180,.1)'); bow.addColorStop(.93, 'rgba(255,236,220,.34)'); bow.addColorStop(1, 'rgba(26,28,48,.2)');
  c.fillStyle = bow; c.fillRect(W0, G, W1 - W0, top - G);
  // the copper sunshade at every floor, wrapping the corner (it dips a little as it turns away)
  for (let f = 0; f <= N; f++) {
    const y = G + f * F;
    c.beginPath(); c.moveTo(W0, y + 1.2);
    for (let xx = W0; xx <= W1 + 3; xx += 2) { const d = xx > corner ? ((xx - corner) / (W1 + 3 - corner)) ** 2 * 2.4 : 0; c.lineTo(xx, y + 1.6 - d); }
    for (let xx = W1 + 3; xx >= W0; xx -= 2) { const d = xx > corner ? ((xx - corner) / (W1 + 3 - corner)) ** 2 * 2.4 : 0; c.lineTo(xx, y - 1.6 - d); }
    c.closePath(); c.fillStyle = f === N ? copperDark : copper; c.fill();
    c.fillStyle = copperLit; c.globalAlpha = .9; c.fillRect(W0, y + .7, corner - W0, .9); c.globalAlpha = 1;
  }
  // the screen round the plant on the roof, rounding at its east end
  const st = top + 1.4, sh2 = 14, s1 = corner - 4;
  const scr = () => { c.beginPath(); c.moveTo(W0 + 18, st); c.lineTo(s1, st); c.quadraticCurveTo(s1 + 9, st, s1 + 9, st + sh2 * .55); c.quadraticCurveTo(s1 + 8, st + sh2, s1 - 4, st + sh2); c.lineTo(W0 + 22, st + sh2); c.quadraticCurveTo(W0 + 18, st + sh2, W0 + 18, st + sh2 - 4); c.closePath(); };
  scr(); c.fillStyle = mix(k.lip, '#d8ae84', .62); c.fill();
  c.save(); scr(); c.clip();
  for (let xx = W0 + 20; xx < s1 + 10; xx += 2.6) { c.fillStyle = 'rgba(60,40,40,.28)'; c.fillRect(xx, st, .8, sh2); }
  const sg = c.createLinearGradient(0, st, 0, st + sh2); sg.addColorStop(0, 'rgba(26,28,48,.25)'); sg.addColorStop(1, 'rgba(255,230,200,.2)'); c.fillStyle = sg; c.fillRect(W0, st, W1 - W0, sh2);
  c.restore();
  // the copper stair core at the west end, standing proud of the glass, with its slot of light
  const cx0 = W0 - 14, ct = top + 20;
  c.fillStyle = copper; c.fillRect(cx0, -130, 16, ct + 130);
  c.fillStyle = copperLit; c.fillRect(cx0, 0, 3.2, ct);
  c.fillStyle = copperDark; c.fillRect(cx0 + 12.4, 0, 3.6, ct);
  for (let yy = 8; yy < ct; yy += 11) { c.fillStyle = copperDark; c.globalAlpha = .55; c.fillRect(cx0, yy, 16, .7); } c.globalAlpha = 1;
  c.fillStyle = '#ffe2b0'; c.globalAlpha = .8; c.fillRect(cx0 + 6.6, G + 4, 2.4, top - G - 8); c.globalAlpha = 1;
  // the ink: the outline, and dusk's pink down the turned corner
  c.strokeStyle = 'rgba(26,28,48,.7)'; c.lineWidth = 1.1; c.strokeRect(W0, G - 1.4, W1 - W0 + 3, top - G + 2.8);
  c.beginPath(); c.moveTo(W1 + 2.4, G); c.lineTo(W1 + 2.4, top); c.strokeStyle = '#FF79C6'; c.lineWidth = 1.2; c.stroke();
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
    // the far woods, bare for December with pines among them, and a scatter of brick roofs
    woods(c, k, L, u, r);
    row(26, 20, 0, 30, 46, [], () => ({ cupola: r() < .12 }));
  } else if (level === 1) {
    // SECU Stadium at the left on a wide screen (a phone has no room for it), Memorial Chapel's steeple
    const ch = at(.43, .5), sd: [number, number] = [.025, .25];
    row(56, 30, 30, 56, 66, [[ch - .07, ch + .07], ...(narrow ? [] : [[sd[0] - .1, sd[1] + .01] as [number, number]])], (bw) => ({ cupola: bw > 70 * u && r() < .35, lit: .2 }));
    for (let x = -30; x < L + 40; x += (14 + r() * 26) * u) if (Math.abs(F(x) - ch) > .06 && (narrow || F(x) > sd[1] + .02)) oak(c, x, 6 * u, (1 + r() * .5) * u, k, r);
    if (!narrow) stadium(c, k, X(sd[0]), X(sd[1]), u, level);
    chapel(c, k, X(ch), (narrow ? 1.1 : 1.32) * u);
  } else if (level === 2) {
    const mk = at(.6, .72), ma = at(.315, -.08);
    // (on a wide screen the halls stop short of the stadium at the left so it shows)
    row(66, 26, 50, 76, 64, [[mk - (narrow ? .34 : .24), mk + (narrow ? .34 : .2)], [ma - .12, ma + .12], ...(narrow ? [] : [[-.4, .2] as [number, number]])], (bw) => ({ cupola: bw > 90 * u && r() < .55, portico: bw > 110 * u && r() < .5 ? 4 : 0, dormers: true, glow: r() < .5, lit: .26 }));
    const ms = (narrow ? .92 : 1.2) * u;
    mckeldin(c, k, X(mk), ms, r);
    mainAdmin(c, k, X(ma), (narrow ? .8 : 1.15) * u, r);
    marylandFlag(c, X(mk) - 128 * ms, 82 * ms, ms * 1.1, k.shade);
    // the Mall's elms in front of the halls, low enough that the fronts show, kept off the library
    for (let x = -30; x < L + 40; x += (26 + r() * 34) * u) if (Math.abs(x - X(mk)) > 190 * ms && Math.abs(x - X(ma)) > 120 * u && (narrow || F(x) > .2)) oak(c, x, 4 * u, (1.05 + r() * .3) * u, k, r);
  } else {
    // the near side: Route 1's storefronts at the edges (low on the left, under the stadium), the Iribe Center
    // out on Route 1, the Mall's big oaks and its lamps between
    const lip = mix(ink[1], '#0b0d18', .3), ib = at(.8, .25), is = (narrow ? .56 : .82) * u, i0 = X(ib) - 160 * is, i1 = X(ib) + 160 * is;
    for (let x = -30; x < L + 40;) {
      const f = F(x), e = Math.min(1, Math.abs((f - .5) / .5)), bw = (40 + r() * 34) * u;
      const clear = x + bw < i0 || x > i1;
      if (e > (narrow ? .78 : .8) && clear) storefront(c, k, x, bw, (52 + r() * 22 + (f < .5 && !narrow ? -8 : e * e * 50)) * u, r, u);
      x += bw;
    }
    iribe(c, k, X(ib), is, r);
    for (let x = -30; x < L + 40; x += (36 + r() * 44) * u) {
      const f = F(x), e = Math.min(1, Math.abs((f - .5) / .5));
      if (e > (narrow ? .78 : .8) || e < .5 || (!narrow && f < .41) || (narrow && f > .6) || (x > i0 - 20 * u && x < i1 + 30 * u)) continue;
      oak(c, x, (8 + e * e * 40) * u, (1.4 + r() * .4 + e * .4) * u, k, r);
    }
    for (let f = .14; f < .9; f += narrow ? .26 : .13) if (Math.abs(f - .5) > .06 && (X(f) < i0 - 8 || X(f) > i1 + 8)) lamp(c, X(f), 34 * u, 1.3 * u, lip);
  }
}

// ---- the foot of the frame: the Mall's lawn and fountain, Testudo, Campus Drive's buses and the Purple Line ----
// Screen space here (y grows down); baseY is where the plates stand.
function random(seed: number) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }
const INK = '#1a1c30';
// Testudo, after the photographs: Cianfarani's 1933 bronze diamondback terrapin on McKeldin's buff limestone
// pedestal (a plinth, a die with the Terrapin Memorial's bronze plaque, a moulded cap). He sits low on four
// thick scaly legs: a long domed carapace, highest a little behind its middle, the costals and vertebrals cut
// with the deep concentric growth rings the diamondback is named for, a band of marginals round the rim lifting
// over the neck; the heavy, wrinkled neck stretched forward and up, the blunt wedge of a head, the big eye
// under its brow, the long closed mouth, the nose rubbed bright for luck. Facing right, feet at (x, y).
function testudo(c: Pen, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const gl = c.createRadialGradient(6, -46, 0, 6, -46, 70); gl.addColorStop(0, 'rgba(255,184,108,.3)'); gl.addColorStop(1, 'rgba(255,184,108,0)');
  c.fillStyle = gl; c.fillRect(-66, -116, 140, 140);
  c.lineJoin = 'round'; c.lineCap = 'round';
  // the pedestal, in buff limestone, lit from the library's lamps on the left
  const stone = '#b9a796', stoneLit = '#dccbb6', stoneDark = '#7d6f78', joint = 'rgba(70,58,70,.5)';
  c.fillStyle = stone; c.fillRect(-34, -10, 68, 10); c.fillStyle = stoneDark; c.fillRect(18, -10, 16, 10); c.fillStyle = stoneLit; c.fillRect(-35, -11.6, 70, 1.8);   // the plinth
  c.fillStyle = stone; c.fillRect(-27, -38, 54, 26.4); c.fillStyle = stoneDark; c.fillRect(14, -38, 13, 26.4);                                                    // the die
  c.fillStyle = joint; c.fillRect(-27, -26, 41, .6);                                                                                                              // its coursing joint
  c.strokeStyle = 'rgba(70,58,70,.55)'; c.lineWidth = .7; c.strokeRect(-22.5, -34.5, 33, 19.5);                                                                   // the sunk panel
  c.fillStyle = '#4b3a2a'; c.fillRect(-12, -30.5, 14, 10.5); c.strokeStyle = '#a07c4e'; c.lineWidth = .8; c.strokeRect(-12, -30.5, 14, 10.5);                   // the bronze plaque
  c.fillStyle = 'rgba(224,190,130,.5)'; for (let i = 0; i < 4; i++) c.fillRect(-10, -28.6 + i * 2.2, 10, .6);                                                     // its lettering, too small to read
  c.fillStyle = stoneLit; c.fillRect(-31, -44, 62, 4); c.fillStyle = stone; c.fillRect(-29.5, -40, 59, 2); c.fillStyle = stoneDark; c.fillRect(17, -44, 14, 6);     // the cap and its moulding
  c.fillStyle = '#efe2d0'; c.fillRect(-31, -44, 48, .9);
  c.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 34; i++) c.fillRect(-26 + ((i * 37) % 52), -37 + ((i * 17) % 25), .8, .8);
  c.strokeStyle = INK; c.lineWidth = 1.1; c.strokeRect(-27, -38, 54, 26.4); c.strokeRect(-31, -44, 62, 6); c.strokeRect(-34, -10, 68, 10);
  const Y = -44;
  const bronze = '#76573a', dark = '#3b2a1b', lit = '#a8814f', hi = '#e6bd86', rim = '#ffcf8a';
  const scaleArcs = (x0: number, y0: number, w: number, h: number, r0: number) => {
    c.strokeStyle = 'rgba(28,18,10,.6)'; c.lineWidth = .5;
    for (let yy = y0 + r0; yy < y0 + h; yy += r0 * 1.5) for (let xx = x0 + ((yy - y0) / (r0 * 1.5) % 2 ? r0 : 0); xx < x0 + w; xx += r0 * 2) { c.beginPath(); c.arc(xx, yy, r0, .15, Math.PI - .15); c.stroke(); }
  };
  // the shell's lines: rim R (the marginals' lower edge), top T
  const R = (px: number) => Y - 8.5 - 7.5 * Math.max(0, (px - 6) / 19) ** 1.6 - 2.2 * Math.max(0, (-21 - px) / 8);
  const T = (px: number) => R(px) - 24 * Math.max(0, 1 - ((px + 3) / 27.5) ** 2) ** .62;
  const X0 = -29, X1 = 25;
  c.fillStyle = 'rgba(26,18,14,.55)'; c.beginPath(); c.ellipse(0, Y - .4, 33, 2.2, 0, 0, Math.PI * 2); c.fill();   // his shadow on the cap
  // the far legs, in shadow, behind everything
  c.fillStyle = dark;
  c.beginPath(); c.moveTo(-21, Y - 8); c.quadraticCurveTo(-30, Y - 5, -33, Y); c.lineTo(-24, Y); c.quadraticCurveTo(-21, Y - 3, -17, Y - 6); c.fill();
  c.beginPath(); c.moveTo(24, Y - 9); c.quadraticCurveTo(33, Y - 8, 36, Y - 2); c.lineTo(41, Y); c.lineTo(29, Y); c.quadraticCurveTo(26, Y - 4, 20, Y - 6); c.fill();
  for (let i = 0; i < 3; i++) { c.fillStyle = '#5a4128'; c.beginPath(); c.ellipse(33 + i * 2.8, Y - .7, 1.3, .9, 0, 0, Math.PI * 2); c.fill(); }
  // the plastron and bridge, low over the cap
  c.fillStyle = dark; c.beginPath(); c.moveTo(-25, Y - 7); c.quadraticCurveTo(-2, Y - 1.4, 22, Y - 8); c.lineTo(22, Y - 12); c.lineTo(-25, Y - 11); c.fill();
  // the neck, stretched forward and up out of the shell: heavy, wrinkled, scaled
  const neck = () => { c.beginPath(); c.moveTo(17, Y - 16); c.quadraticCurveTo(25, Y - 21, 32, Y - 26); c.lineTo(38, Y - 16); c.quadraticCurveTo(31, Y - 9, 20, Y - 7); c.closePath(); };
  neck(); c.fillStyle = bronze; c.fill();
  c.save(); neck(); c.clip(); scaleArcs(16, Y - 28, 24, 22, 1.25);
  c.fillStyle = dark; c.globalAlpha = .4; c.beginPath(); c.ellipse(24, Y - 9, 10, 4, -.4, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  c.strokeStyle = 'rgba(28,18,10,.5)'; c.lineWidth = .6; for (const d of [0, 3.6]) { c.beginPath(); c.moveTo(21 + d, Y - 18 - d * .5); c.quadraticCurveTo(25 + d, Y - 13, 23 + d, Y - 8); c.stroke(); }   // the wrinkles where it bends
  c.restore();
  neck(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
  // the head: a blunt wedge tipped up, the brow over the big eye, the long mouth, the bright nose
  c.save(); c.translate(34, Y - 21.5); c.rotate(-.4);
  const head = () => { c.beginPath(); c.moveTo(-4, -5.4); c.quadraticCurveTo(3, -8.4, 10, -6.6); c.quadraticCurveTo(15.4, -4.8, 16.2, -1.6); c.quadraticCurveTo(16.6, 1.4, 13.6, 2.6); c.quadraticCurveTo(6, 5.4, -1, 5.6); c.quadraticCurveTo(-4.6, 4, -5, 0); c.closePath(); };
  head(); c.fillStyle = bronze; c.fill();
  c.save(); head(); c.clip();
  c.fillStyle = lit; c.beginPath(); c.ellipse(4, -6, 9, 2.8, -.05, 0, Math.PI * 2); c.fill();
  c.fillStyle = dark; c.globalAlpha = .5; c.beginPath(); c.ellipse(4, 5.4, 10, 2.6, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  c.restore();
  head(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
  c.fillStyle = hi; c.beginPath(); c.ellipse(14.2, -2.2, 2.4, 2.2, 0, 0, Math.PI * 2); c.fill();                       // the nose, rubbed gold
  c.fillStyle = '#fff2d2'; c.beginPath(); c.ellipse(14.6, -3, .9, .7, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = dark; c.beginPath(); c.arc(15.4, -2.4, .45, 0, Math.PI * 2); c.fill();                                   // the nostril
  c.strokeStyle = INK; c.lineWidth = .85; c.beginPath(); c.moveTo(16, .6); c.quadraticCurveTo(9, 1.6, 3.4, 1.4); c.quadraticCurveTo(1.6, 1.6, .8, 3); c.stroke();   // the mouth
  c.fillStyle = lit; c.beginPath(); c.ellipse(6.6, -4.4, 4, 1.4, -.1, Math.PI, 0); c.fill();                            // the brow
  c.fillStyle = dark; c.beginPath(); c.ellipse(6.4, -2.4, 2.5, 2.1, 0, 0, Math.PI * 2); c.fill();                       // the eye in its ring
  c.strokeStyle = hi; c.lineWidth = .55; c.beginPath(); c.ellipse(6.4, -2.4, 3.1, 2.7, 0, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#fff6dc'; c.fillRect(6.8, -3.4, .9, .9);
  c.restore();
  // the carapace
  const shell = () => { c.beginPath(); c.moveTo(X0, R(X0)); for (let px = X0; px <= X1; px += 1) c.lineTo(px, T(px)); for (let px = X1; px >= X0; px -= 1) c.lineTo(px, R(px)); c.closePath(); };
  shell(); c.fillStyle = bronze; c.fill();
  c.save(); shell(); c.clip();
  const sg = c.createLinearGradient(0, Y - 34, 0, Y - 8); sg.addColorStop(0, lit); sg.addColorStop(.45, bronze); sg.addColorStop(1, dark);
  c.fillStyle = sg; c.fillRect(X0, Y - 36, X1 - X0, 30);
  c.fillStyle = hi; c.globalAlpha = .4; c.beginPath(); c.ellipse(-9, Y - 30, 12, 2.6, -.08, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  // the scutes: vertebrals along the crown, costals down the flank, marginals round the rim, each with its rings
  const V = (px: number) => T(px) + (R(px) - T(px)) * .3, M = (px: number) => R(px) - 4.4;
  const scute = (a: number, b: number, up: (px: number) => number, lo: (px: number) => number, ta = 0) => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 6; i++) { const px = a + ta + (b - a) * i / 6; pts.push([px, up(px)]); }
    for (let i = 6; i >= 0; i--) { const px = a + (b - a) * i / 6; pts.push([px, lo(px)]); }
    const cx = pts.reduce((v, p) => v + p[0], 0) / pts.length, cy = pts.reduce((v, p) => v + p[1], 0) / pts.length;
    for (const [sk, al] of [[1, .9], [.7, .5], [.44, .42], [.2, .35]] as const) {
      c.beginPath(); pts.forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](cx + (px - cx) * sk, cy + (py - cy) * sk)); c.closePath();
      c.strokeStyle = sk === 1 ? INK : `rgba(28,18,10,${al})`; c.lineWidth = sk === 1 ? .75 : .5; c.stroke();
    }
    c.fillStyle = 'rgba(255,214,160,.16)'; c.beginPath(); c.ellipse(cx - 1, cy - 1, (b - a) * .16, 1, 0, 0, Math.PI * 2); c.fill();
  };
  const vb = [-29, -20, -9, 3, 14, 26], cb = [-27, -15, -2, 11, 24];
  for (let i = 0; i < vb.length - 1; i++) scute(vb[i], vb[i + 1], T, V);
  for (let i = 0; i < cb.length - 1; i++) scute(cb[i], cb[i + 1], V, M, 1.4);
  for (let i = 0; i < 11; i++) { const a = X0 + (X1 - X0) * i / 11, b = X0 + (X1 - X0) * (i + 1) / 11; scute(a, b, M, R); }
  c.restore();
  shell(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
  c.beginPath(); for (let px = -26; px <= 12; px += 1) c[px === -26 ? 'moveTo' : 'lineTo'](px, T(px) + .6); c.strokeStyle = rim; c.lineWidth = 1.4; c.stroke();   // dusk's rim along his back
  // the near hind leg, tucked under the back of the shell, its foot turned out
  c.fillStyle = bronze; c.beginPath(); c.moveTo(-25, R(-25) + 1); c.quadraticCurveTo(-31, Y - 6, -32, Y); c.lineTo(-20, Y); c.quadraticCurveTo(-19, Y - 5, -16, R(-16) + 1.5); c.closePath(); c.fill();
  c.save(); c.clip(); scaleArcs(-33, Y - 12, 18, 12, 1.2); c.restore();
  c.beginPath(); c.moveTo(-25, R(-25) + 1); c.quadraticCurveTo(-31, Y - 6, -32, Y); c.lineTo(-20, Y); c.quadraticCurveTo(-19, Y - 5, -16, R(-16) + 1.5); c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
  // the near foreleg: a thick column armoured in big overlapping scales, planted, the claws spread forward
  const leg = () => { c.beginPath(); c.moveTo(4, R(4) + .5); c.quadraticCurveTo(12, Y - 19, 17, R(17) + 1); c.quadraticCurveTo(19, Y - 6, 21, Y - 1.6); c.lineTo(7, Y - 1.4); c.quadraticCurveTo(6, Y - 7, 4, R(4) + .5); c.closePath(); };
  leg(); c.fillStyle = bronze; c.fill();
  c.save(); leg(); c.clip();
  c.fillStyle = lit; c.beginPath(); c.ellipse(9, Y - 13, 4.6, 3, -.3, 0, Math.PI * 2); c.fill();
  c.fillStyle = dark; c.globalAlpha = .45; c.fillRect(15, Y - 18, 8, 18); c.globalAlpha = 1;
  scaleArcs(3, Y - 20, 20, 19, 1.7);
  c.restore();
  leg(); c.strokeStyle = INK; c.lineWidth = 1.1; c.stroke();
  for (let i = 0; i < 4; i++) {                                                                   // the claws
    const cx = 9 + i * 3.6; c.fillStyle = i < 2 ? hi : lit; c.beginPath(); c.moveTo(cx - 1.6, Y); c.quadraticCurveTo(cx, Y - 2.6, cx + 2.4, Y - .8); c.quadraticCurveTo(cx + 3.6, Y - .2, cx + 3.4, Y); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = .6; c.stroke();
  }
  c.restore();
}
// a Shuttle-UM bus: white, the red band and black skirt along its flank, lit windows, its route sign glowing
function shuttle(c: Pen, x: number, y: number, s: number, dir: number, t: number, a0: number) {
  c.save(); c.translate(x, y); c.scale(dir * s, s);
  const L = 52, H = 17;
  c.globalCompositeOperation = 'lighter';                                                          // the light it throws ahead on the road
  const bm = c.createLinearGradient(L / 2, 0, L / 2 + 46, 0); bm.addColorStop(0, `rgba(255,244,214,${.4 * a0})`); bm.addColorStop(1, 'rgba(255,244,214,0)');
  c.fillStyle = bm; c.beginPath(); c.moveTo(L / 2, -5); c.lineTo(L / 2 + 46, -1); c.lineTo(L / 2 + 46, 2); c.lineTo(L / 2, -2); c.fill();
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = 'rgba(15,17,29,.5)'; c.beginPath(); c.ellipse(0, .6, L / 2 + 2, 1.8, 0, 0, Math.PI * 2); c.fill();   // its shadow
  const body = () => { c.beginPath(); c.moveTo(-L / 2, -2.6); c.lineTo(-L / 2, -H + 1.4); c.quadraticCurveTo(-L / 2, -H, -L / 2 + 2, -H); c.lineTo(L / 2 - 3, -H); c.quadraticCurveTo(L / 2, -H, L / 2, -H + 3); c.lineTo(L / 2, -2.6); c.closePath(); };
  body(); c.fillStyle = '#fbfcff'; c.fill();
  c.save(); body(); c.clip();
  const sh = c.createLinearGradient(0, -H, 0, -2); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(150,160,205,.35)'); c.fillStyle = sh; c.fillRect(-L, -H, 2 * L, H);   // cool shade low on the flank
  c.restore();
  c.fillStyle = '#eef1fb'; c.fillRect(-L / 2 + 8, -H - 1.6, 12, 1.8); c.fillRect(-L / 2 + 28, -H - 1.2, 8, 1.4);   // the roof pods
  c.fillStyle = '#23264a'; c.fillRect(-L / 2 + 2, -H + 3.4, L - 9, 5.6);                           // tinted windows, riders lit inside
  for (let wx = -L / 2 + 3, i = 0; wx < L / 2 - 9; wx += 5.6, i++) { if (i % 3 !== 1) { c.fillStyle = 'rgba(255,214,160,.38)'; c.fillRect(wx, -H + 3.9, 4.6, 4.6); } if (i % 2) { c.fillStyle = 'rgba(15,17,29,.7)'; c.beginPath(); c.arc(wx + 2.3, -H + 6.2, 1.2, 0, Math.PI * 2); c.fill(); c.fillRect(wx + 1.1, -H + 7.1, 2.4, 1.4); } c.fillStyle = '#fbfcff'; c.fillRect(wx + 4.6, -H + 3.4, 1, 5.6); }
  c.fillStyle = '#2b2f52'; c.fillRect(L / 2 - 6, -H + 2, 5.6, H - 8);                               // the windscreen
  c.fillStyle = 'rgba(139,233,253,.35)'; c.fillRect(L / 2 - 5, -H + 3, 2, 8);
  c.fillStyle = '#F1FA8C'; c.fillRect(L / 2 - 6, -H + .6, 5.4, 1.2);                                // the route sign
  poly(c, '#d4343c', -L / 2, -7.4, L / 2 - 6, -7.4, L / 2 - 9, -5, -L / 2, -5);                       // the red band, swept up at the front
  poly(c, '#e8b84a', -L / 2, -7.9, L / 2 - 6.4, -7.9, L / 2 - 6, -7.4, -L / 2, -7.4);
  poly(c, INK, -L / 2, -5, L / 2, -5, L / 2, -2.6, -L / 2, -2.6);                                     // the black skirt
  c.fillStyle = '#d4343c'; c.fillRect(-L / 2 + 14, -H + 10.4, 12, 1.4);                             // 'Shuttle-UM', in a line
  c.fillStyle = INK; c.fillRect(L / 2 - 12, -H + 3, .8, H - 8);                                     // the front door's seam
  for (const wx of [-L / 2 + 9, L / 2 - 11]) { c.fillStyle = INK; c.beginPath(); c.arc(wx, -2, 3.4, 0, Math.PI * 2); c.fill(); c.fillStyle = '#9d98c9'; c.beginPath(); c.arc(wx, -2, 1.3, 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgba(26,28,48,.6)'; c.fillRect(wx + Math.cos(t * 9) * 1.2 - .4, -2 + Math.sin(t * 9) * 1.2 - .4, .8, .8); }
  c.fillStyle = 'rgba(255,246,192,.35)'; c.beginPath(); c.arc(L / 2, -4.2, 3.2, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff6c0'; c.fillRect(L / 2 - 1.6, -5.2, 1.8, 2);
  c.fillStyle = '#FF5555'; c.fillRect(-L / 2 - .2, -6.4, 1.4, 2.4);
  body(); c.strokeStyle = INK; c.lineWidth = .9; c.stroke();
  c.restore();
}
const groundDims = (w: number, baseY: number) => {
  const narrow = w < 760, u = narrow ? .82 : Math.max(.7, Math.min(1.1, w / 1150));
  const y0 = baseY + 2, lh = 30 * u, ry = y0 + lh + 6 * u;
  return { narrow, u, y0, lh, ry };
};
/** Where things stand on the Mall (scene units, the frame's own, before the fall's camera turn): the lawn's
 *  top y0 and depth lh, and Testudo's pedestal (centre x, the plinth's half-width, its foot y), as drawn below. */
export function collegeParkMall(w: number, baseY: number) {
  const { narrow, y0, lh } = groundDims(w, baseY), s = narrow ? 1.12 : 1.45;
  return { y0, lh, testudoX: w * (narrow ? .5 : .6), testudoHalf: 35 * s, testudoY: y0 + lh * .62 };
}
export function drawCollegeParkGround(c: Pen, w: number, baseY: number, t: number, seed: number) {
  if (baseY > 992) return;
  const a0 = c.globalAlpha, r = random(717 + seed);
  const { narrow, u, y0, lh, ry } = groundDims(w, baseY);
  const plateX = (f: number) => f * w;   // plate fractions over the visible width
  // the lawn, dark at dusk, with the paths the students wore across it
  const g = c.createLinearGradient(0, y0, 0, y0 + lh); g.addColorStop(0, '#3c5a5a'); g.addColorStop(1, '#22323e');
  c.fillStyle = g; c.fillRect(0, y0, w + 1, lh);
  c.strokeStyle = 'rgba(214,200,238,.22)'; c.lineWidth = 1.1;
  c.beginPath(); c.moveTo(0, y0 + lh * .45); c.lineTo(w, y0 + lh * .45); c.stroke();
  for (let i = 0; i < 9; i++) { const x = r() * w, dx = (r() - .5) * 120; c.beginPath(); c.moveTo(x, y0 + 1); c.lineTo(x + dx, y0 + lh); c.stroke(); }
  // the long pool down the Mall: its jets rise as tapering columns of water, burst, and fall back in a veil
  const fx0 = plateX(narrow ? .04 : .2), fx1 = plateX(narrow ? .38 : .5), fy = y0 + lh * .5, fh = 7 * u;
  c.fillStyle = 'rgba(200,192,228,.7)'; c.fillRect(fx0 - 2.4, fy - 2.4, fx1 - fx0 + 4.8, fh + 4.8);       // the stone coping
  const wg = c.createLinearGradient(0, fy, 0, fy + fh); wg.addColorStop(0, '#b3a6dc'); wg.addColorStop(.5, '#8a7fbf'); wg.addColorStop(1, '#5e5c96');   // the sky in the water
  c.fillStyle = wg; c.fillRect(fx0, fy, fx1 - fx0, fh);
  c.fillStyle = 'rgba(255,184,108,.35)'; c.fillRect(fx0, fy + fh * .55, fx1 - fx0, 1);
  const step = (narrow ? 30 : 38) * u;
  for (let x = fx0 + step * .6; x < fx1 - step * .3; x += step) {
    const jh = (17 + 2.2 * Math.sin(t * 2.1 + x * .07)) * u, jx = x + Math.sin(t * 1.7 + x) * .25, top = fy + 1 - jh, sp = 6 * u;
    const mist = c.createRadialGradient(jx, top + jh * .3, 0, jx, top + jh * .3, jh * .7); mist.addColorStop(0, 'rgba(244,240,255,.26)'); mist.addColorStop(1, 'rgba(244,240,255,0)');
    c.fillStyle = mist; c.fillRect(jx - jh, top - jh * .4, jh * 2, jh * 1.6);
    const col = c.createLinearGradient(0, fy + 1, 0, top); col.addColorStop(0, 'rgba(255,255,255,.85)'); col.addColorStop(.7, 'rgba(240,244,255,.55)'); col.addColorStop(1, 'rgba(240,244,255,.12)');
    c.fillStyle = col; c.beginPath(); c.moveTo(jx - 1.3 * u, fy + 1); c.quadraticCurveTo(jx - .5 * u, top + jh * .4, jx - .2 * u, top); c.lineTo(jx + .2 * u, top); c.quadraticCurveTo(jx + .5 * u, top + jh * .4, jx + 1.3 * u, fy + 1); c.fill();   // the column, tapering
    c.lineCap = 'round';
    for (const [dx, a] of [[-1, .5], [-.62, .4], [-.28, .32], [.28, .32], [.62, .4], [1, .5]] as const) {   // the crown, falling back in a veil
      const g2 = c.createLinearGradient(0, top, 0, fy + 1); g2.addColorStop(0, `rgba(250,248,255,${a})`); g2.addColorStop(1, 'rgba(250,248,255,0)');
      c.strokeStyle = g2; c.lineWidth = .8; c.beginPath(); c.moveTo(jx, top + 1); c.quadraticCurveTo(jx + dx * sp * .9, top - 2 * u, jx + dx * sp * 1.3, fy + 1); c.stroke();
    }
    for (let d = 0; d < 6; d++) { const ph = (t * 1.3 + d / 6 + x * .013) % 1, dx = (d % 2 ? 1 : -1) * sp * (.25 + ph * 1.1); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(jx + dx, top + 2 + jh * ph * ph, .9, .9); }   // drops
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = .7; c.beginPath(); c.ellipse(jx, fy + 1.8, sp * (1.2 + .25 * Math.sin(t * 3 + x)), 1.1, 0, 0, Math.PI * 2); c.stroke();   // the ripple at its foot
  }
  for (let i = 0; i < (fx1 - fx0) / 7; i++) { const x = fx0 + r() * (fx1 - fx0), ph = r() * 6; c.fillStyle = r() < .3 ? '#FF79C6' : '#FFB86C'; c.globalAlpha = a0 * (.2 + .25 * Math.sin(t * 1.4 + ph)); c.fillRect(x, fy + 1.5 + r() * (fh - 3), 3 + r() * 6, .9); }
  c.globalAlpha = a0;
  // Campus Drive below the lawn: the Purple Line's rails and wire behind, the bus lane in front
  const road = (narrow ? 46 : 40) * u;
  c.fillStyle = '#1e2140'; c.fillRect(0, ry - 3 * u, w + 1, road);
  c.fillStyle = 'rgba(157,147,201,.45)'; c.fillRect(0, ry + 12 * u, w + 1, 1); c.fillRect(0, ry + 14 * u, w + 1, 1);
  c.fillStyle = 'rgba(241,250,140,.25)'; for (let x = 0; x < w; x += 34 * u) c.fillRect(x, ry + 26 * u, 16 * u, 1);   // the lane's dashes
  c.strokeStyle = 'rgba(157,147,201,.5)'; c.lineWidth = .8; c.beginPath(); c.moveTo(0, ry - 8 * u); c.lineTo(w, ry - 8 * u); c.stroke();
  for (let x = (w * .07) % 140; x < w; x += 140 * u) { c.fillStyle = 'rgba(43,47,82,.95)'; c.fillRect(x, ry - 12 * u, 1.6, 26 * u); c.fillRect(x - 4 * u, ry - 9 * u, 8 * u, 1.2); }
  // Testudo on his pedestal in front of McKeldin, before the lawn and the pool
  testudo(c, plateX(narrow ? .5 : .6), y0 + lh * .62, narrow ? 1.12 : 1.45);   // (keep in step with collegeParkMall)
}
// The Purple Line and the Shuttle-UM buses, drawn after the dusk's warm wash so their white stays white.
// On a phone there's room for one at a time: the tram crosses, then a bus, taking turns.
export function drawCollegeParkTraffic(c: Pen, w: number, baseY: number, t: number) {
  if (baseY > 992) return;
  const a0 = c.globalAlpha;
  const { narrow, u, ry } = groundDims(w, baseY);
  const cars = narrow ? 2 : 3, len = (narrow ? 104 : 170) * u, th = 14 * u, top = ry - 3 * u;
  const P = 26, ph = (t / P + .35) % 1;                                                     // the phone's shared cycle
  const tX = narrow ? (ph < .5 ? -len - 20 + (ph / .5) * (w + len + 40) : -1e4) : ((t * 24 + w * .15 + len + 100) % (w + len + 200)) - len - 100;
  if (tX > -1e3) {
    line(c, 'rgba(43,47,82,.95)', .8, tX + len * .5, top, tX + len * .5 - 6 * u, ry - 8 * u, tX + len * .5 + 6 * u, ry - 8 * u);   // the pantograph
    for (let car = 0; car < cars; car++) {
      const cx = tX + car * len / cars, cw = len / cars - 1.4;
      const n0 = car === 0 ? 6 * u : 0, n1 = car === cars - 1 ? 6 * u : 0;                    // the raked cab ends
      poly(c, '#eef0f8', cx + n0, top, cx + cw - n1, top, cx + cw, top + th * .45, cx + cw, top + th, cx, top + th, cx, top + th * .45);
      c.fillStyle = '#2b2f52'; c.fillRect(cx + 2 * u, top + th * .16, cw - 4 * u, th * .36);   // the window band
      for (let wx = cx + 4 * u; wx < cx + cw - 6 * u; wx += 7 * u) { c.fillStyle = '#ffe2b0'; c.globalAlpha = a0 * .9; c.fillRect(wx, top + th * .2, 4.6 * u, th * .28); } c.globalAlpha = a0;
      c.fillStyle = '#7b4fc8'; c.fillRect(cx, top + th * .64, cw, th * .16);               // the purple stripe
      c.fillStyle = INK; c.fillRect(cx, top + th - 1.4, cw, 1.4);
    }
    c.fillStyle = '#fff6c0'; c.fillRect(tX + len - 2.4, top + th * .66, 2.4, 1.6);
    c.fillStyle = '#FF5555'; c.fillRect(tX, top + th * .66, 1.8, 1.6);
    c.fillStyle = 'rgba(255,226,176,.12)'; c.fillRect(tX, ry + 11 * u, len, 2.4);              // its light on the rails
  }
  const bs = (narrow ? 1.3 : 1.6) * u, bspan = w + 220;
  if (narrow) { if (ph >= .5) shuttle(c, -60 + ((ph - .5) / .5) * (w + 120), ry + 36 * u, bs, 1, t, a0); }
  else {
    shuttle(c, bspan - ((t * 22 + w * .1) % bspan) - 110, ry + 24 * u, bs * .92, -1, t, a0);
    shuttle(c, ((t * 30 + w * .62) % bspan) - 110, ry + 34 * u, bs, 1, t, a0);
  }
}
