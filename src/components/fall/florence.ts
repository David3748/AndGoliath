// Florence at dusk, painted in the atlas's four ink plates (0 = farthest, palest; 3 = nearest, darkest),
// seen from across the Arno as the sun goes down behind the Cascine (light from the left).
// Plate 0: the hills of Fiesole and Settignano, cypresses, stone pines and villas over a far sea of roofs.
// Plate 1: the roofscape, San Lorenzo's dome, the Badia's needle, the Bargello, Santa Croce's bell tower.
// Plate 2: the Duomo (Brunelleschi's dome on its octagonal drum, the nave, the tribunes), Giotto's
//          campanile beside the facade, and Palazzo Vecchio with Arnolfo's tower, among tiled hips and altane.
// Plate 3: the palazzi along the lungarno, ochre and sienna stucco, green shutters, lit windows.
// The Arno, its embankments, the Ponte Vecchio and the Vasari corridor run along the foot (drawFlorenceGround).
// Same plates and units as nyc.ts / collegePark.ts: +y is up the screen once flipped; 112 units of overscan.
// Landmarks are drawn in metres (scaled by M units per metre) after the photographs: dome 116 m to the
// cross, drum on 55 m, campanile 84.7 m and 15 m square, Arnolfo's tower 94 m, the bridge's three
// segmental arches over about 95 m.
type Pen = CanvasRenderingContext2D;
export interface Kit { tower: (c: Pen, x: number, w: number, h: number, layer: number, seed: number) => void; colors: string[][] }
const OV = 112;
const WARM = ['#F1FA8C', '#FFB86C', '#ffd9a0', '#ffe9b8'];

function poly(c: Pen, fill: string, ...p: number[]) { c.fillStyle = fill; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
function line(c: Pen, col: string, w: number, ...p: number[]) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
function hex(h: string) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mix(a: string, b: string, k: number) { const A = hex(a.startsWith('#') ? a : '#000000'), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
function random(seed: number) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }
// a pointed (or round) arched opening, standing on y0, w wide, h tall to its crown (+y up)
function arch(c: Pen, x: number, y0: number, w: number, h: number, pointed = true) {
  const s = Math.min(h * .7, w * (pointed ? .72 : .5));
  c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 + h - s);
  if (pointed) { c.quadraticCurveTo(x, y0 + h - s * .2, x + w / 2, y0 + h); c.quadraticCurveTo(x + w, y0 + h - s * .2, x + w, y0 + h - s); }
  else c.ellipse(x + w / 2, y0 + h - s, w / 2, s, 0, Math.PI, 0, true);
  c.lineTo(x + w, y0); c.closePath();
}

// how much of each material the plate's haze lets through, nearest most
const STUCCO = ['#dba35c', '#e8c27c', '#c97f4c', '#ead3a4', '#bf6c48', '#d9b07a', '#d4925f', '#e3b98a'];
const TILES = ['#b5523a', '#c2643f', '#a64833', '#b95c3e'];
const STUCCO_K = [.16, .36, .5, .44];
const TILE_K = [.2, .44, .6, .52];
const MARBLE_K = [.3, .56, .74, .52];
const LEAF_K = [.22, .44, .56, .5];

interface Inks {
  face: string; shade: string; rib: string; lip: string; ink: string;
  stucco: () => string; stuccoShade: string; tile: () => string; tileLit: string; tileDark: string;
  marble: string; marbleShade: string; green: string; pink: string; stone: string; stoneLit: string; stoneShade: string;
  serena: string; shutter: string; leaf: string; leafLit: string; gold: string; sunlit: string;
}
function inks(ink: string[], level: number, r: () => number): Inks {
  const [face, shade, rib, lip] = ink, K = STUCCO_K[level], T = TILE_K[level], Mk = MARBLE_K[level];
  return {
    face, shade, rib, lip,
    ink: mix(shade, '#0b0d18', level === 3 ? .5 : .3),
    stucco: () => mix(face, STUCCO[Math.floor(r() * STUCCO.length)], K),
    stuccoShade: mix(shade, '#5e3440', K * .8),
    tile: () => mix(shade, TILES[Math.floor(r() * TILES.length)], T),
    tileLit: mix(rib, '#e88a5c', T),
    tileDark: mix(shade, '#4e1f2a', T * .8),
    marble: mix(lip, '#f8f1e4', Mk),
    marbleShade: mix(rib, '#bdb4d6', Mk * .75),
    green: mix(shade, '#2f6656', Mk * .9),
    pink: mix(rib, '#e0a09a', Mk * .85),
    stone: mix(shade, '#a8794c', Math.min(.8, K * 1.35)),          // pietraforte, the warm brown stone of the palaces
    stoneLit: mix(rib, '#e8b27a', Math.min(.8, K * 1.3)),
    stoneShade: mix(shade, '#5a3a34', K * 1.1),
    serena: mix(rib, '#a6a8b4', K * .9),           // pietra serena, the grey of the window frames
    shutter: mix(shade, '#3f7050', K * 1.15),      // persiane, green
    leaf: mix(shade, '#2c5440', LEAF_K[level]),
    leafLit: mix(rib, '#6f8f58', LEAF_K[level] * .8),
    gold: mix(rib, '#f0c060', MARBLE_K[level]),
    sunlit: mix(lip, '#ffc49a', Mk * .9),
  };
}

// ---- the fabric: stucco palazzi, green shutters, hipped tile roofs, chimneys, altane, tower houses ----
// rows of windows behind green persiane: most closed, some open on a lit room
function shutters(c: Pen, k: Inks, x: number, bw: number, y0: number, y1: number, level: number, r: () => number, lit: number) {
  if (level === 0) {
    for (let y = y1 - 6; y > y0 + 2; y -= 7) for (let wx = x + 3; wx < x + bw - 3; wx += 6) if (r() < lit * .7) { c.fillStyle = WARM[Math.floor(r() * 4)]; c.globalAlpha = .7; c.fillRect(wx, y, 1.6, 2); }
    c.globalAlpha = 1; return;
  }
  const ww = level === 3 ? 5.6 : level === 2 ? 4 : 2.8, wh = ww * 1.8, gap = ww * 2.7, fh = wh * 2.05;
  const cols = Math.max(1, Math.floor((bw - ww * 1.6) / gap) + 1), ox = x + (bw - (cols - 1) * gap - ww) / 2;
  for (let y = y1 - fh * .82; y > y0 + 2; y -= fh) for (let j = 0; j < cols; j++) {
    const wx = ox + j * gap, q = r();
    if (level >= 2) { c.fillStyle = k.serena; c.globalAlpha = .75; c.fillRect(wx - .8, y - .8, ww + 1.6, wh + 1.6); c.fillRect(wx - 1.4, y - 1.6, ww + 2.8, 1); c.globalAlpha = 1; }   // the stone frame and sill
    if (q < lit) {                                                                       // open on a lit room, the leaves folded back
      c.fillStyle = WARM[Math.floor(r() * 4)]; c.globalAlpha = .93; c.fillRect(wx, y, ww, wh); c.globalAlpha = 1;
      if (level >= 2) { c.fillStyle = k.shutter; c.fillRect(wx - ww * .46 - .8, y, ww * .42, wh); c.fillRect(wx + ww + .8, y, ww * .42, wh); c.fillStyle = k.ink; c.globalAlpha = .4; c.fillRect(wx + ww * .48, y, .5, wh); c.fillRect(wx, y + wh * .62, ww, .5); c.globalAlpha = 1; }
    } else if (q < lit + .62) {                                                          // closed persiane, their slats catching the light
      c.fillStyle = k.shutter; c.fillRect(wx, y, ww, wh);
      if (level >= 2) { c.fillStyle = k.ink; c.globalAlpha = .35; for (let s = y + 1; s < y + wh; s += level === 3 ? 1.3 : 1.6) c.fillRect(wx, s, ww, .45); c.fillRect(wx + ww / 2 - .25, y, .5, wh); c.globalAlpha = 1; }
    } else { c.fillStyle = k.ink; c.globalAlpha = .75; c.fillRect(wx, y, ww, wh); c.globalAlpha = 1; }   // open on a dark room
  }
}
function hipRoof(c: Pen, k: Inks, x: number, bw: number, h: number, ph: number, level: number, r: () => number) {
  const ov = level >= 2 ? 2.4 : 1.2, ins = Math.min(bw * .32, ph * 1.6), x0 = x - ov, x1 = x + bw + ov;
  poly(c, k.tile(), x0, h, x1, h, x1 - ins, h + ph, x0 + ins, h + ph);
  if (level === 0) return h + ph;
  c.save(); c.beginPath(); c.moveTo(x0, h); c.lineTo(x1, h); c.lineTo(x1 - ins, h + ph); c.lineTo(x0 + ins, h + ph); c.closePath(); c.clip();
  // the coppi in their rows down the slope, each channel with a lit crest
  const step = level === 3 ? 2.3 : level === 2 ? 2.8 : 3.6;
  for (let i = x0 + 1; i < x1; i += step) { c.fillStyle = k.tileDark; c.globalAlpha = .5; c.fillRect(i, h, .75, ph); c.fillStyle = k.tileLit; c.globalAlpha = .32; c.fillRect(i + .9, h, .6, ph); }
  if (level >= 2) for (let y = h + ph * .3; y < h + ph - 1; y += ph * .3) { c.fillStyle = k.tileDark; c.globalAlpha = .22; c.fillRect(x0, y, x1 - x0, .6); }
  for (let i = 0; i < bw / 12; i++) { c.fillStyle = r() < .5 ? k.tileLit : k.tileDark; c.globalAlpha = .35; c.fillRect(x0 + r() * (x1 - x0), h + r() * ph * .8, 2 + r() * 5, 1 + r() * 2); }   // patched and weathered tiles
  c.globalAlpha = .45; c.fillStyle = k.tileLit; c.beginPath(); c.moveTo(x0, h); c.lineTo(x0 + ins, h + ph); c.lineTo(x0 + ins + 3, h + ph); c.lineTo(x0 + 4, h); c.fill();   // the west hip in the last sun
  c.restore(); c.globalAlpha = 1;
  line(c, k.tileLit, level === 3 ? 1.1 : .8, x0, h, x0 + ins, h + ph, x1 - ins, h + ph);
  line(c, k.tileDark, .9, x1 - ins, h + ph, x1, h);
  return h + ph;
}
// a Tuscan chimney: a stucco stack under its own little tiled roof on posts
function chimney(c: Pen, k: Inks, cx: number, y: number, hgt: number, wall: string, s: number) {
  c.fillStyle = wall; c.fillRect(cx - 2 * s, y, 4 * s, hgt);
  c.fillStyle = k.stuccoShade; c.globalAlpha = .55; c.fillRect(cx + .7 * s, y, 1.3 * s, hgt); c.globalAlpha = 1;
  c.fillStyle = k.ink; c.fillRect(cx - 1.7 * s, y + hgt, 3.4 * s, 1.5 * s);
  poly(c, k.tileLit, cx - 3.4 * s, y + hgt + 1.4 * s, cx + 3.4 * s, y + hgt + 1.4 * s, cx + 1.4 * s, y + hgt + 3.6 * s, cx - 1.4 * s, y + hgt + 3.6 * s);
}
// an altana: the open loggia on a Florentine roof, its arches dark or lit
function altana(c: Pen, k: Inks, x: number, y: number, aw: number, ah: number, wall: string, level: number, r: () => number) {
  c.fillStyle = wall; c.fillRect(x, y - 3, aw, ah + 3);
  c.fillStyle = k.stuccoShade; c.globalAlpha = .5; c.fillRect(x + aw * .82, y - 3, aw * .18, ah + 3); c.globalAlpha = 1;
  const n = Math.max(2, Math.round(aw / 7)), ow = aw / n * .62;
  for (let i = 0; i < n; i++) {
    const on = r() < .3; c.fillStyle = on ? WARM[2] : k.ink; c.globalAlpha = on ? .9 : .8;
    arch(c, x + (i + .5) * aw / n - ow / 2, y + 1, ow, ah - 3, false); c.fill();
  }
  c.globalAlpha = 1;
  return hipRoof(c, k, x, aw, y + ah, Math.min(6, aw * .22), level, r);
}
interface CasaOpts { lit?: number; altana?: number; shops?: boolean; wall?: string }
// one palazzo: stucco front, string courses, persiane, a deep gronda, a low hip of coppi, chimneys, maybe an altana
function casa(c: Pen, k: Inks, x: number, bw: number, h: number, level: number, r: () => number, o: CasaOpts = {}) {
  const wall = o.wall ?? k.stucco();
  c.fillStyle = wall; c.fillRect(x, -130, bw, h + 130);
  if (level >= 2) {   // weathered stucco: soft patches, darker under the eaves
    for (let i = 0; i < 3; i++) { c.fillStyle = r() < .5 ? '#fff4e0' : '#2a1a20'; c.globalAlpha = .05; c.fillRect(x + r() * bw * .7, r() * h * .8, bw * (.2 + r() * .4), h * (.15 + r() * .3)); }
    c.globalAlpha = 1;
  }
  c.fillStyle = k.stuccoShade; c.globalAlpha = .5; c.fillRect(x + bw * .9, -130, bw * .1, h + 130); c.globalAlpha = 1;   // the return, in shade
  const fh = level === 3 ? 21 : level === 2 ? 16 : 11;
  if (level >= 2) for (let y = fh * .92; y < h - 8; y += fh) { c.fillStyle = k.serena; c.globalAlpha = .45; c.fillRect(x, y, bw, 1); c.globalAlpha = 1; }   // string courses
  const shops = o.shops && level === 3;
  if (level >= 1) shutters(c, k, x, bw, shops ? fh * .9 : 2, h - 4, level, r, o.lit ?? .2);
  if (shops) {        // the ground floor: rusticated arches, a shop or a café lit in one or two
    const n = Math.max(1, Math.round(bw / 22)), aw = bw / n * .64;
    c.fillStyle = k.serena; c.globalAlpha = .35; c.fillRect(x, 0, bw, fh * .82); c.globalAlpha = 1;
    for (let i = 0; i < n; i++) { const ax = x + (i + .5) * bw / n - aw / 2, on = r() < .45; c.fillStyle = on ? '#ffd9a0' : k.ink; c.globalAlpha = on ? .88 : .85; arch(c, ax, -10, aw, fh * .72 + 10, false); c.fill(); c.globalAlpha = 1; }
  }
  const ph = Math.max(3.5, Math.min(level === 0 ? 8 : 18, bw * .2));
  if (level >= 2) {   // the gronda: the eaves' deep shadow and the rafters under it
    c.fillStyle = k.ink; c.globalAlpha = .5; c.fillRect(x, h - 3.4, bw, 3.4); c.globalAlpha = .55;
    c.fillStyle = mix(wall, '#000000', .25); for (let i = x + 1.2; i < x + bw - 1; i += 3) c.fillRect(i, h - 3.1, 1, 2.6); c.globalAlpha = 1;
  }
  let top = hipRoof(c, k, x, bw, h, ph, level, r);
  if (level >= 1) for (const fx of [.14, .78]) if (r() < .55) chimney(c, k, x + bw * fx, h + ph * .2, ph * .8 + 3, wall, level === 3 ? 1.2 : level === 2 ? 1 : .75);
  if (o.altana && level >= 1 && bw > 26 && r() < o.altana) {
    const aw = bw * (.3 + r() * .14), ax = x + bw * (.2 + r() * .4);
    top = Math.max(top, altana(c, k, ax, h + ph * .55, aw, level === 1 ? 8 : 12, wall, level, r));
  }
  return top;
}
// a medieval tower house in pietraforte, a few slits, corbels and crenels or a little roof
function torre(c: Pen, k: Inks, x: number, tw: number, h: number, level: number, r: () => number) {
  c.fillStyle = k.stone; c.fillRect(x, -130, tw, h + 130);
  c.fillStyle = k.stoneShade; c.globalAlpha = .6; c.fillRect(x + tw * .66, -130, tw * .34, h + 130); c.globalAlpha = 1;
  if (level >= 2) { c.fillStyle = k.ink; c.globalAlpha = .18; for (let y = 2; y < h; y += 2.8) c.fillRect(x, y, tw, .5); c.globalAlpha = 1; }
  for (let y = h - 16; y > 14; y -= 17) if (r() < .75) { const on = r() < .25; c.fillStyle = on ? WARM[1] : k.ink; c.globalAlpha = on ? .9 : .7; arch(c, x + tw * .34, y, tw * .24, 6, false); c.fill(); c.globalAlpha = 1; }
  if (r() < .55) {
    for (let i = x - 1; i < x + tw; i += 2.6) { c.fillStyle = k.stoneShade; c.fillRect(i, h, 1.2, 2); }
    c.fillStyle = k.stone; c.fillRect(x - 1.5, h + 2, tw + 3, 3.5);
    for (let i = x - 1.5; i < x + tw + 1; i += 3.4) c.fillRect(i, h + 5.5, 2, 2.6);
    return h + 8;
  }
  return hipRoof(c, k, x, tw, h, Math.max(3, tw * .28), level, r);
}

// ---- trees and hills ----
function cypress(c: Pen, x: number, y: number, hgt: number, col: string, lit: string) {
  const w = hgt * .2;
  c.fillStyle = col; c.beginPath(); c.moveTo(x - w * .4, y); c.quadraticCurveTo(x - w * .75, y + hgt * .5, x, y + hgt); c.quadraticCurveTo(x + w * .7, y + hgt * .5, x + w * .4, y); c.closePath(); c.fill();
  c.fillStyle = lit; c.globalAlpha = .55; c.beginPath(); c.moveTo(x - w * .4, y); c.quadraticCurveTo(x - w * .75, y + hgt * .5, x, y + hgt); c.quadraticCurveTo(x - w * .25, y + hgt * .4, x - w * .05, y); c.closePath(); c.fill(); c.globalAlpha = 1;
}
function stonePine(c: Pen, x: number, y: number, s: number, col: string, lit: string) {
  line(c, col, 1.1 * s, x, y, x + 1.5 * s, y + 13 * s, x + 2.5 * s, y + 17 * s);
  c.fillStyle = col; c.beginPath();
  for (const [dx, dy, rx, ry] of [[0, 19, 11, 3.6], [-6, 18, 6, 3], [7, 18.4, 6.4, 3], [1, 21, 7, 2.6]]) { c.moveTo(x + (dx + rx) * s, y + dy * s); c.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, Math.PI * 2); }
  c.fill(); c.fillStyle = lit; c.globalAlpha = .5; c.beginPath(); c.ellipse(x - 3 * s, y + 21 * s, 6 * s, 1.6 * s, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
}
function villa(c: Pen, k: Inks, x: number, y: number, s: number, r: () => number, lit: boolean) {
  const w = (10 + r() * 8) * s, h = (6 + r() * 4) * s;
  c.fillStyle = mix(k.face, '#efdcb4', .26); c.fillRect(x, y - 2, w, h + 2);
  c.fillStyle = k.shade; c.globalAlpha = .3; c.fillRect(x + w * .8, y - 2, w * .2, h + 2); c.globalAlpha = 1;
  poly(c, mix(k.face, '#c0613f', .22), x - 1, y + h, x + w + 1, y + h, x + w * .75, y + h + 2.6 * s, x + w * .25, y + h + 2.6 * s);
  if (lit) { c.fillStyle = WARM[1]; c.globalAlpha = .75; c.fillRect(x + w * .3, y + h * .35, 1.4 * s, 1.6 * s); c.globalAlpha = 1; }
}
function ridge(L: number, base: number, amp: number, ph: number) {
  const pts: [number, number][] = [];
  for (let x = -30; x <= L + 30; x += 6) pts.push([x, base + amp * (.55 * Math.sin(x * .0042 + ph) + .3 * Math.sin(x * .011 + ph * 2) + .15 * Math.sin(x * .029 + ph))]);
  return pts;
}
function hill(c: Pen, pts: [number, number][], col: string) { c.fillStyle = col; c.beginPath(); c.moveTo(-30, -130); for (const [x, y] of pts) c.lineTo(x, y); c.lineTo(pts[pts.length - 1][0], -130); c.fill(); }

// ---- the landmarks, in metres (M units per metre), feet at y = 0 ----
// Santa Maria del Fiore from the south: the nave running west (left) to the facade, the south tribune
// in front of the crossing, the octagonal drum with its oculi, the dome's eight sails of red tile
// between white ribs in a pointed fifth, Manetti's lantern and Verrocchio's gilt ball.
function duomo(c: Pen, k: Inks, x: number, M: number, navL: number) {
  c.save(); c.translate(x, 0); c.scale(M, M);
  c.lineJoin = 'round';
  const lw = 1 / M, m = k.marble, ms = k.marbleShade, g = k.green, p = k.pink, mid = mix(m, ms, .35);
  // the nave and its aisle, in bays of white marble framed in green, Gothic windows, a round oculus over each
  const nx0 = -22 - navL, nx1 = -20, bays = Math.max(2, Math.round(navL / 17)), bw = (nx1 - nx0) / bays;
  c.fillStyle = m; c.fillRect(nx0, -60, nx1 - nx0, 86);
  c.fillStyle = ms; c.globalAlpha = .35; c.fillRect(nx0, -60, nx1 - nx0, 8 + 60); c.globalAlpha = 1;
  for (let b = 0; b < bays; b++) {
    const bx = nx0 + b * bw;
    c.fillStyle = g; c.fillRect(bx, -60, 1.3, 86);                                                        // the pilasters
    c.strokeStyle = g; c.lineWidth = .45; c.strokeRect(bx + 2.4, 2, bw - 3.6, 6); c.strokeRect(bx + 2.4, 10, bw - 3.6, 12.5);   // the panels
    c.fillStyle = p; c.fillRect(bx + 1.3, 8.6, bw - 1.3, .6);
    c.fillStyle = mix(k.ink, '#ffd9a0', .18); arch(c, bx + bw / 2 - 1.3, 11, 2.6, 10.5); c.fill();          // the lancet
    c.strokeStyle = p; c.lineWidth = .35; c.stroke();
  }
  c.fillStyle = mid; c.fillRect(nx0, 23.5, nx1 - nx0, 1.6);                                               // the aisle cornice on its little arches
  for (let i = nx0 + .6; i < nx1; i += 1.6) { c.fillStyle = ms; c.beginPath(); c.arc(i + .5, 23.6, .5, Math.PI, 0); c.fill(); }
  poly(c, k.tile(), nx0 - .5, 25.1, nx1, 25.1, nx1, 28, nx0 + .5, 28);                                    // the aisle roof
  c.fillStyle = m; c.fillRect(nx0 + .6, 28, nx1 - nx0 - .6, 10.5);                                         // the clerestory
  for (let b = 0; b < bays; b++) {
    const cx = nx0 + (b + .5) * bw; c.fillStyle = g; c.fillRect(nx0 + b * bw, 28, 1, 10.5);
    c.fillStyle = g; c.beginPath(); c.arc(cx, 33.2, 2.1, 0, Math.PI * 2); c.fill(); c.fillStyle = m; c.beginPath(); c.arc(cx, 33.2, 1.6, 0, Math.PI * 2); c.fill();
    c.fillStyle = k.ink; c.beginPath(); c.arc(cx, 33.2, 1.15, 0, Math.PI * 2); c.fill();
  }
  const nt = k.tile();
  poly(c, nt, nx0 - .3, 38.5, nx1 + 1, 38.5, nx1 + 1, 43.4, nx0 + 1.5, 43.4);                              // the nave roof, its ridge catching the light
  for (let i = nx0; i < nx1; i += 1.1) { c.fillStyle = k.tileDark; c.globalAlpha = .4; c.fillRect(i, 38.5, .35, 4.9); } c.globalAlpha = 1;
  c.fillStyle = k.tileLit; c.fillRect(nx0 + 1.5, 43, nx1 - nx0, .5);
  // the facade, edge-on at the west end, its pinnacles over the roof
  c.fillStyle = m; c.fillRect(nx0 - 2.2, -60, 2.8, 108); c.fillStyle = ms; c.fillRect(nx0 - .4, -60, 1, 108);
  for (const [px, py, ph] of [[-1.6, 48, 7], [-.9, 44, 4]] as const) poly(c, m, nx0 + px - .9, py, nx0 + px + .9, py, nx0 + px, py + ph);
  // the tribunes: the low ring of chapels, the south tribune's polygon in front, the east tribune in profile
  const T = 30;
  c.fillStyle = mid; c.fillRect(27, -60, 19, 60 + T);                                                     // the east tribune
  c.fillStyle = g; for (let i = 29; i < 46; i += 5.5) c.fillRect(i, -60, .9, 60 + T);
  c.fillStyle = m; c.fillRect(26, T - 1, 21, 1.4);
  c.fillStyle = mix(k.tile(), k.tileDark, .35); c.beginPath(); c.moveTo(26.5, T + .4); c.quadraticCurveTo(46, T + .4, 46.5, T + .4); c.quadraticCurveTo(44, T + 9, 27, T + 11.5); c.closePath(); c.fill();
  // the drum's base and the little exedrae (tribune morte) on its diagonals
  c.fillStyle = mid; c.fillRect(-27.5, 30, 55, 25.2);
  c.strokeStyle = g; c.lineWidth = .5; for (const fx of [-27.5, -11.4, 11.4]) c.strokeRect(fx + 1.2, 33, (fx === -11.4 ? 22.8 : 16.1) - 2.4, 9);
  for (const sx of [-1, 1]) {
    const ex = sx * 19.6;
    c.fillStyle = sx < 0 ? m : ms; c.fillRect(ex - 5.2, 44, 10.4, 7.6);
    for (const nx of [-3, 1]) { c.fillStyle = k.ink; c.globalAlpha = .55; arch(c, ex + nx, 45, 2, 5, false); c.fill(); c.globalAlpha = 1; }
    c.fillStyle = sx < 0 ? m : ms; c.beginPath(); c.ellipse(ex, 51.6, 5.6, 3.6, 0, 0, Math.PI); c.fill();
    line(c, g, .3, ex - 5.6, 51.6, ex + 5.6, 51.6);
    for (const q of [-.6, 0, .6]) line(c, g, .25, ex + q * 5.4, 51.6, ex + q * 1.6, 54.9);
  }
  // the south tribune: a skirt of chapels with their own roof, then the polygon, then its tiled half-dome
  c.fillStyle = m; c.fillRect(-24, -60, 48, 78);
  c.fillStyle = ms; c.fillRect(8, -60, 16, 78);
  for (const cx of [-18, -6, 6, 18]) { c.fillStyle = mix(k.ink, '#ffd9a0', .14); arch(c, cx - 1, 4, 2, 9); c.fill(); }
  c.strokeStyle = g; c.lineWidth = .45; for (const cx of [-21, -9, 3, 15]) c.strokeRect(cx, 2, 6, 13);
  poly(c, k.tile(), -25.5, 18, 25.5, 18, 22, 21.4, -22, 21.4);
  for (const [a, b, col] of [[-18, -7, m], [-7, 7, mid], [7, 18, ms]] as const) {
    c.fillStyle = col; c.fillRect(a, 21.4, b - a, T - 21.4);
    c.fillStyle = g; c.fillRect(a, 21.4, .8, T - 21.4); c.fillRect(a, 25.2, b - a, .5);
    c.fillStyle = k.ink; arch(c, (a + b) / 2 - .8, 22.2, 1.6, 6.6); c.fill();
  }
  c.fillStyle = m; c.fillRect(-19, T, 38, 1.2);
  const tt = k.tile();
  c.fillStyle = tt; c.beginPath(); c.moveTo(-18.6, T + 1.2); c.lineTo(18.6, T + 1.2); c.quadraticCurveTo(16, T + 9.5, 0, T + 12.5); c.quadraticCurveTo(-16, T + 9.5, -18.6, T + 1.2); c.fill();
  c.fillStyle = k.tileLit; c.globalAlpha = .5; c.beginPath(); c.moveTo(-18.6, T + 1.2); c.lineTo(-7, T + 1.2); c.lineTo(0, T + 12.5); c.quadraticCurveTo(-16, T + 9.5, -18.6, T + 1.2); c.fill(); c.globalAlpha = 1;
  for (const q of [-1, -.38, .38, 1]) line(c, m, .45, q * 18.2, T + 1.3, q * 2, T + 12);
  c.fillStyle = m; c.fillRect(-1.4, T + 12, 2.8, 2.6); poly(c, m, -1.6, T + 14.6, 1.6, T + 14.6, 0, T + 17);
  // the drum: three of its eight faces, each with its great oculus in a green ring
  const D = 55.2, DT = 68;
  for (const [a, b, col] of [[-27.5, -11.4, m], [-11.4, 11.4, mid], [11.4, 27.5, ms]] as const) {
    c.fillStyle = col; c.fillRect(a, D, b - a, DT - D);
    c.strokeStyle = g; c.lineWidth = .5; c.strokeRect(a + 1.3, D + 1.2, b - a - 2.6, DT - D - 2.6);
    c.fillStyle = g; c.fillRect(a, D, 1, DT - D); c.fillRect(a, D + 1.5, b - a, .35);
    const cx = (a + b) / 2, sq = (b - a) / 22.8;
    c.fillStyle = g; c.beginPath(); c.ellipse(cx, 61.5, 3.5 * sq, 3.5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = col; c.beginPath(); c.ellipse(cx, 61.5, 2.8 * sq, 2.8, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = k.ink; c.beginPath(); c.ellipse(cx, 61.5, 2.1 * sq, 2.1, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffd9a0'; c.globalAlpha = .28; c.beginPath(); c.ellipse(cx - .5 * sq, 61, 1 * sq, 1.1, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  }
  c.fillStyle = g; c.fillRect(26.5, D, 1, DT - D);
  c.fillStyle = m; c.fillRect(-28.4, DT, 56.8, 1.6); c.fillStyle = k.ink; c.globalAlpha = .5; c.fillRect(-28.4, DT - .4, 56.8, .45); c.globalAlpha = 1;
  // the dome: a pointed fifth (radius 4/5 of the span), squashed to its 34 m rise
  const D0 = DT + 1.6, R = 44, CX = 16.5, YK = .86, thTop = Math.acos((3.2 + CX) / R);
  const P = (q: number, th: number): [number, number] => [q * (-CX + R * Math.cos(th)) / 27.5 * 27.5 / 1, D0 + R * Math.sin(th) * YK];
  const N = 22, prof = (q: number) => { const pts: [number, number][] = []; for (let i = 0; i <= N; i++) { const [px, py] = P(1, thTop * i / N); pts.push([px * q, py]); } return pts; };
  const qi = 11.4 / 27.5, sail = (qa: number, qb: number, col: string) => {
    const A = prof(qa), B = prof(qb); c.fillStyle = col; c.beginPath(); A.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); for (let i = B.length - 1; i >= 0; i--) c.lineTo(B[i][0], B[i][1]); c.closePath(); c.fill();
  };
  const red = k.tile(), redLit = mix(red, k.tileLit, .55), redDark = mix(red, k.tileDark, .6);
  sail(-1, -qi, redLit); sail(-qi, qi, red); sail(qi, 1, redDark);
  // the courses of tile, bowing a little on each sail, and the small round windows in three rows
  for (let n = 1; n < 11; n++) {
    const th = thTop * n / 11, [px, py] = P(1, th);
    for (const [qa, qb] of [[-1, -qi], [-qi, qi], [qi, 1]]) { c.beginPath(); c.moveTo(px * qa, py); c.quadraticCurveTo(px * (qa + qb) / 2, py - .9 * (1 - n / 12), px * qb, py); c.strokeStyle = k.tileDark; c.globalAlpha = .38; c.lineWidth = .28; c.stroke(); }
  }
  c.globalAlpha = 1;
  for (const [n, qs] of [[2.6, [-.72, -.22, .22, .72]], [5.6, [-.7, -.2, .2, .7]], [8.4, [-.18, .18]]] as const) {
    const [px, py] = P(1, thTop * n / 11);
    for (const q of qs) { c.fillStyle = k.ink; c.globalAlpha = .7; c.beginPath(); c.ellipse(px * q, py, .75 * (Math.abs(q) > .5 ? .6 : 1), .65, 0, 0, Math.PI * 2); c.fill(); }
  }
  c.globalAlpha = 1;
  // the eight white ribs (three faced, two on the edges), tapering to the lantern
  for (const q of [-qi, qi]) {
    const pts = prof(q); c.fillStyle = q < 0 ? m : mid; c.beginPath();
    pts.forEach(([px, py], i) => { const wv = 1.45 - .85 * i / N; i ? c.lineTo(px - wv / 2, py) : c.moveTo(px - wv / 2, py); });
    for (let i = pts.length - 1; i >= 0; i--) { const wv = 1.45 - .85 * i / N; c.lineTo(pts[i][0] + wv / 2, pts[i][1]); }
    c.fill();
  }
  for (const s of [-1, 1]) { const pts = prof(s); c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.strokeStyle = s < 0 ? m : ms; c.lineWidth = 1.4; c.stroke(); }
  { const pts = prof(-1); c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px - .9, py) : c.moveTo(px - .9, py))); c.strokeStyle = k.sunlit; c.globalAlpha = .7; c.lineWidth = .6; c.stroke(); c.globalAlpha = 1; }   // the sunset on its west edge
  // the keyline round the dome
  { const A = prof(-1), B = prof(1); c.beginPath(); A.forEach(([px, py], i) => (i ? c.lineTo(px - .7, py) : c.moveTo(px - .7, py))); for (let i = B.length - 1; i >= 0; i--) c.lineTo(B[i][0] + .7, B[i][1]); c.strokeStyle = k.ink; c.globalAlpha = .55; c.lineWidth = 2.2 * lw; c.stroke(); c.globalAlpha = 1; }
  // the lantern: the marble ring, buttresses with their volutes, tall arched lights, the fluted cone, the ball and cross
  const [, LT] = P(1, thTop), L0 = LT;
  c.fillStyle = m; c.fillRect(-4.6, L0 - .4, 9.2, 1.6);
  const LB = L0 + 1.2;
  c.fillStyle = mid; c.fillRect(-3.1, LB, 6.2, 9);
  c.fillStyle = m; c.fillRect(-3.1, LB, 2.2, 9);
  for (const ox of [-2.2, .3]) { c.fillStyle = k.ink; arch(c, ox, LB + 1.2, 1.7, 6.2, false); c.fill(); }
  for (const s of [-1, 1]) {                                                                           // the buttresses and volutes
    c.fillStyle = s < 0 ? m : ms; c.beginPath(); c.moveTo(s * 3.1, LB + 9); c.lineTo(s * 4.4, LB + 8.4); c.lineTo(s * 4.4, LB + 2.5); c.quadraticCurveTo(s * 6.4, LB + 1.2, s * 6.4, LB); c.lineTo(s * 3.1, LB); c.closePath(); c.fill();
    c.strokeStyle = g; c.lineWidth = .3; c.beginPath(); c.arc(s * 5.6, LB + 1.4, .8, 0, Math.PI * 2); c.stroke();
  }
  c.fillStyle = m; c.fillRect(-3.8, LB + 9, 7.6, 1.1);
  poly(c, m, -3.3, LB + 10.1, 3.3, LB + 10.1, .5, LB + 16.6, -.5, LB + 16.6);
  poly(c, ms, .6, LB + 10.1, 3.3, LB + 10.1, .5, LB + 16.6);
  for (const q of [-2.2, -1.1, 0]) line(c, ms, .2, q, LB + 10.2, q * .15, LB + 16.4);
  c.fillStyle = k.gold; c.beginPath(); c.arc(0, LB + 17.8, 1.25, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff2c0'; c.globalAlpha = .7; c.beginPath(); c.arc(-.4, LB + 18.1, .45, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  line(c, k.gold, .45, 0, LB + 19, 0, LB + 22.4); line(c, k.gold, .45, -1, LB + 21.2, 1, LB + 21.2);
  c.restore();
  return { facadeX: x + nx0 * M };
}
// Giotto's campanile: 15 m square, 84.7 m to the terrace; white Carrara, green Prato, pink Maremma marble;
// the hexagonal reliefs and lozenges low down, two stages of paired windows, the great three-light
// stage at the top, the cornice on corbels. Seen a little off the corner: its south face lit, the east in shade.
function campanile(c: Pen, k: Inks, x: number, M: number) {
  c.save(); c.translate(x, 0); c.scale(M, M);
  const m = k.marble, ms = k.marbleShade, g = k.green, p = k.pink, FW = 11.4, SW = 4.2, x0 = -(FW + SW) / 2, xs = x0 + FW, x1 = xs + SW, H = 80.6;
  c.fillStyle = m; c.fillRect(x0, -60, FW, H + 60);
  c.fillStyle = ms; c.fillRect(xs, -60, SW, H + 60);
  // the bands between the stages: green, white, pink
  const stages = [0, 13.5, 26, 37.5, 50.5, 63.2, H];
  for (const y of stages.slice(1, -1)) { c.fillStyle = g; c.fillRect(x0, y, x1 - x0, 1); c.fillStyle = p; c.fillRect(x0, y + 1, x1 - x0, .5); c.fillStyle = g; c.fillRect(x0, y - .6, x1 - x0, .3); }
  // low down: the hexagons (Pisano's reliefs) and the lozenges on their blue ground, then the niches
  for (let i = 0; i < 4; i++) {
    const cx = x0 + 1.6 + (i + .5) * (FW - 3.2) / 4;
    c.strokeStyle = g; c.lineWidth = .35; c.beginPath(); for (let a = 0; a < 6; a++) { const an = a * Math.PI / 3; c.lineTo(cx + Math.cos(an) * 1.05, 7 + Math.sin(an) * 1.05); } c.closePath(); c.stroke();
    c.fillStyle = mix(k.shade, '#5a6fb0', .5); c.beginPath(); c.moveTo(cx, 17.8); c.lineTo(cx + .9, 19.6); c.lineTo(cx, 21.4); c.lineTo(cx - .9, 19.6); c.fill();
    c.fillStyle = k.ink; c.globalAlpha = .65; arch(c, cx - .7, 29, 1.4, 5.6); c.fill(); c.globalAlpha = 1;
  }
  c.strokeStyle = p; c.lineWidth = .3; c.strokeRect(x0 + 1.4, 2.4, FW - 2.8, 9.4); c.strokeStyle = g; c.strokeRect(x0 + 1.4, 15.4, FW - 2.8, 8.8);
  // the two stages of paired (bifore) windows: two per face, under little pink gables
  for (const y of [39.5, 52.2]) {
    for (const cx of [x0 + FW * .28, x0 + FW * .72]) {
      c.fillStyle = p; poly(c, p, cx - 1.9, y + 8.4, cx + 1.9, y + 8.4, cx, y + 10.6);
      c.fillStyle = k.ink; arch(c, cx - 1.6, y, 3.2, 8.4); c.fill();
      c.fillStyle = m; c.fillRect(cx - .15, y, .3, 6.4);
    }
    c.fillStyle = k.ink; c.globalAlpha = .6; arch(c, xs + SW * .25, y, SW * .5, 8.4); c.fill(); c.globalAlpha = 1;
    c.strokeStyle = g; c.lineWidth = .3; c.strokeRect(x0 + .9, y - 1, FW - 1.8, 11.6);
  }
  // the top stage: one tall three-light window per face, its tracery, its gable
  { const y = 65.2, ww = 6.4, cx = x0 + FW / 2;
    poly(c, p, cx - 3.6, y + 12.2, cx + 3.6, y + 12.2, cx, y + 15.2);
    c.fillStyle = k.ink; arch(c, cx - ww / 2, y, ww, 12.2); c.fill();
    c.fillStyle = m; for (const q of [-1, 1]) c.fillRect(cx + q * ww / 6 - .15, y, .3, 8.6);
    c.strokeStyle = m; c.lineWidth = .25; c.beginPath(); c.arc(cx, y + 10, 1, 0, Math.PI * 2); c.stroke();
    c.fillStyle = k.ink; c.globalAlpha = .6; arch(c, xs + SW * .2, y, SW * .6, 12.2); c.fill(); c.globalAlpha = 1; }
  // the corner buttresses, full height, inlaid
  for (const [bx, col] of [[x0, m], [xs - 1.2, m], [x1 - 1, ms]] as const) { c.fillStyle = col; c.fillRect(bx, -60, 1.2, H + 60); c.fillStyle = g; c.fillRect(bx + .45, 0, .3, H); }
  c.fillStyle = mix(m, k.sunlit, .5); c.fillRect(x0, 0, .35, H);                                       // the sunset on its west edge
  // the crown: corbels, the projecting cornice, the parapet of the terrace
  for (let i = x0 - .2; i < x1; i += 1.15) { c.fillStyle = ms; c.fillRect(i, H, .6, 1.5); }
  c.fillStyle = m; c.fillRect(x0 - 1, H + 1.5, x1 - x0 + 2, 1.3);
  c.fillStyle = ms; c.fillRect(xs + 1, H + 1.5, x1 - xs, 1.3);
  c.fillStyle = m; c.fillRect(x0 - .8, H + 2.8, x1 - x0 + 1.6, 1.4);
  for (let i = x0 - .4; i < x1 + .4; i += .9) { c.fillStyle = k.ink; c.globalAlpha = .45; c.fillRect(i, H + 3.1, .4, .8); } c.globalAlpha = 1;
  c.strokeStyle = k.ink; c.globalAlpha = .5; c.lineWidth = 2 / M; c.strokeRect(x0 - 1, -60, x1 - x0 + 2, H + 64.2); c.globalAlpha = 1;
  c.restore();
}
// Palazzo Vecchio: the rusticated pietraforte block, two rows of bifore, the gallery on corbels with the
// nine painted arms under its arches and square Guelph crenels; Arnolfo's tower off-centre to the right,
// corbelled out over the gallery, with its own gallery and swallowtail merlons, the open belfry, the
// little cupola and the lion with its flag.
function palazzoVecchio(c: Pen, k: Inks, x: number, M: number, r: () => number) {
  c.save(); c.translate(x, 0); c.scale(M, M);
  const st = k.stone, sl = k.stoneLit, ss = k.stoneShade, lw = 1 / M, FW = 34, SWD = 12, x0 = -(FW + SWD) / 2, xs = x0 + FW, x1 = xs + SWD, H = 38;
  c.fillStyle = st; c.fillRect(x0, -60, FW, H + 60);
  c.fillStyle = ss; c.fillRect(xs, -60, SWD, H + 60);
  c.fillStyle = sl; c.globalAlpha = .5; c.fillRect(x0, -60, 3, H + 60); c.globalAlpha = 1;
  // rustication: rough courses, broken joints, heavier low down
  for (let y = .8, row = 0; y < H; y += 1.25, row++) {
    c.fillStyle = k.ink; c.globalAlpha = y < 14 ? .32 : .2; c.fillRect(x0, y, x1 - x0, .22);
    for (let i = x0 + (row % 2) * 1.4; i < x1; i += 2.2 + r() * 1.6) c.fillRect(i, y, .2, 1.25);
  }
  c.globalAlpha = 1;
  for (const y of [13.6, 25.8]) { c.fillStyle = sl; c.fillRect(x0, y, x1 - x0, .7); c.fillStyle = k.ink; c.globalAlpha = .4; c.fillRect(x0, y - .3, x1 - x0, .3); c.globalAlpha = 1; }
  // the bifore: five across the front, two down the side, lit for the evening
  for (const y of [15.4, 27.6]) {
    for (let i = 0; i < 5; i++) {
      const cx = x0 + 3.4 + i * (FW - 6.8) / 4, on = r() < .5;
      c.fillStyle = sl; arch(c, cx - 1.75, y - .3, 3.5, 7.1, false); c.fill();
      c.fillStyle = on ? WARM[Math.floor(r() * 4)] : k.ink; c.globalAlpha = on ? .9 : .85; arch(c, cx - 1.35, y, 2.7, 6.4, false); c.fill(); c.globalAlpha = 1;
      c.fillStyle = sl; c.fillRect(cx - .14, y, .28, 4.6); c.beginPath(); c.arc(cx, y + 5.3, .45, 0, Math.PI * 2); c.fill();
    }
    for (const fx of [.3, .7]) { const cx = xs + SWD * fx, on = r() < .4; c.fillStyle = on ? WARM[1] : k.ink; c.globalAlpha = .8; arch(c, cx - .8, y, 1.6, 6.4, false); c.fill(); c.globalAlpha = 1; }
  }
  // the door and the high little windows of the ground floor
  c.fillStyle = k.ink; arch(c, x0 + FW * .52, -2, 3, 7.2, false); c.fill();
  for (const fx of [.2, .8]) { c.fillStyle = k.ink; c.globalAlpha = .7; c.fillRect(x0 + FW * fx, 8, 1.4, 1.8); } c.globalAlpha = 1;
  // the gallery: corbels with arches between, the arms painted in them, the wall with its slits, the crenels
  const G = H, GT = G + 3.4, GW = GT + 4.6;
  c.fillStyle = sl; c.fillRect(x0 - .3, G - .4, x1 - x0 + .6, .5);
  const step = (x1 - x0 + 2) / 13;
  for (let i = 0; i <= 13; i++) {
    const cx = x0 - 1 + i * step;
    c.fillStyle = i * step > FW + 1 ? ss : st; c.beginPath(); c.moveTo(cx - .45, G); c.lineTo(cx + .45, G); c.lineTo(cx + .8, GT); c.lineTo(cx - .8, GT); c.fill();
    if (i < 13) {   // the arch between, and the coat of arms
      c.fillStyle = k.ink; c.globalAlpha = .55; c.beginPath(); c.moveTo(cx + .5, G + .2); c.lineTo(cx + .9, GT - 1.2); c.quadraticCurveTo(cx + step / 2, GT - .1, cx + step - .9, GT - 1.2); c.lineTo(cx + step - .5, G + .2); c.fill(); c.globalAlpha = 1;
      if (cx > x0 && cx < xs - 1) { const sx = cx + step / 2; c.fillStyle = ['#e9e2f0', '#c8423a', '#3b5aa8', '#e9e2f0', '#c8423a', '#d9b44a'][i % 6]; c.globalAlpha = .75; c.beginPath(); c.moveTo(sx - .55, G + 1.7); c.lineTo(sx + .55, G + 1.7); c.lineTo(sx + .55, G + .9); c.quadraticCurveTo(sx, G + .2, sx - .55, G + .9); c.fill(); c.globalAlpha = 1; }
    }
  }
  c.fillStyle = st; c.fillRect(x0 - 1, GT, FW + 1, GW - GT); c.fillStyle = ss; c.fillRect(xs, GT, SWD + 1, GW - GT);
  c.fillStyle = sl; c.fillRect(x0 - 1, GT, 1.6, GW - GT);
  for (let i = x0 + 1.5; i < x1 - 1; i += 3.1) { c.fillStyle = k.ink; c.globalAlpha = .6; c.fillRect(i, GT + 1.4, .5, 1.8); } c.globalAlpha = 1;
  for (let i = x0 - 1; i < x1 + .2; i += 2.5) { c.fillStyle = i > xs ? ss : st; c.fillRect(i, GW, 1.4, 1.8); }   // Guelph merlons
  // Arnolfo's tower, off-centre to the right
  const tx = x0 + FW * .66, tw = 7.6, T0 = GW + 1.8;
  for (let i = -1; i <= 1; i++) { c.fillStyle = st; c.beginPath(); c.moveTo(tx + i * 3 - .6, GT + 1); c.lineTo(tx + i * 3 + .6, GT + 1); c.lineTo(tx + i * 3 + 1, T0 + 1); c.lineTo(tx + i * 3 - 1, T0 + 1); c.fill(); }
  c.fillStyle = st; c.fillRect(tx - tw / 2 - .6, T0, tw + 1.2, 1.2);
  c.fillStyle = st; c.fillRect(tx - tw / 2, T0 + 1.2, tw, 70 - T0);
  c.fillStyle = ss; c.fillRect(tx + tw * .18, T0 + 1.2, tw * .32, 70 - T0);
  c.fillStyle = sl; c.globalAlpha = .55; c.fillRect(tx - tw / 2, T0 + 1.2, .8, 70 - T0); c.globalAlpha = 1;
  for (let y = T0 + 2; y < 70; y += 1.3) { c.fillStyle = k.ink; c.globalAlpha = .18; c.fillRect(tx - tw / 2, y, tw, .2); } c.globalAlpha = 1;
  c.fillStyle = mix(k.marble, '#3b5aa8', .15); c.beginPath(); c.arc(tx - .8, 56.4, 1.9, 0, Math.PI * 2); c.fill();   // the clock
  c.strokeStyle = k.gold; c.lineWidth = .3; c.stroke(); line(c, k.ink, .25, tx - .8, 56.4, tx - .8, 57.8); line(c, k.ink, .25, tx - .8, 56.4, tx + .2, 56);
  for (const y of [61, 65.6]) { c.fillStyle = k.ink; c.globalAlpha = .7; c.fillRect(tx - 1.6, y, .6, 2); } c.globalAlpha = 1;
  // the tower's own gallery: corbels, arches, swallowtail merlons
  const g0 = 70, g1 = 73, g2 = 77.4, gw = tw + 3;
  for (let i = 0; i <= 4; i++) { const cx = tx - gw / 2 + i * gw / 4; c.fillStyle = i > 2 ? ss : st; c.beginPath(); c.moveTo(cx - .35, g0); c.lineTo(cx + .35, g0); c.lineTo(cx + .6, g1); c.lineTo(cx - .6, g1); c.fill(); }
  c.fillStyle = st; c.fillRect(tx - gw / 2, g1, gw, g2 - g1); c.fillStyle = ss; c.fillRect(tx + gw * .14, g1, gw * .36, g2 - g1);
  for (let i = 0; i < 4; i++) { const mx = tx - gw / 2 + .3 + i * (gw - .6) / 3.4; c.fillStyle = i > 2 ? ss : st; c.beginPath(); c.moveTo(mx, g2); c.lineTo(mx + 1.6, g2); c.lineTo(mx + 1.6, g2 + 1.8); c.lineTo(mx + .8, g2 + 1.1); c.lineTo(mx, g2 + 1.8); c.fill(); }
  // the open belfry on four columns, its bell, its roof
  const b0 = g2 + 1.2, b1 = b0 + 6.4;
  c.fillStyle = k.ink; c.globalAlpha = .35; c.fillRect(tx - 2.8, b0, 5.6, b1 - b0); c.globalAlpha = 1;
  for (const q of [-2.9, -1, 1.2, 2.9]) { c.fillStyle = q > 0 ? ss : st; c.fillRect(tx + q - .35, b0, .7, b1 - b0); }
  c.fillStyle = mix(k.gold, k.ink, .5); c.beginPath(); c.moveTo(tx - 1.1, b0 + 2.4); c.quadraticCurveTo(tx - .9, b0 + 4.6, tx, b0 + 4.8); c.quadraticCurveTo(tx + .9, b0 + 4.6, tx + 1.1, b0 + 2.4); c.fill();
  c.fillStyle = st; c.fillRect(tx - 3.6, b1, 7.2, .9);
  for (let i = 0; i < 4; i++) { const mx = tx - 3.4 + i * 1.95; c.fillStyle = i > 2 ? ss : st; c.beginPath(); c.moveTo(mx, b1 + .9); c.lineTo(mx + 1.2, b1 + .9); c.lineTo(mx + 1.2, b1 + 2.2); c.lineTo(mx + .6, b1 + 1.6); c.lineTo(mx, b1 + 2.2); c.fill(); }
  // the cupola, the pole, the lion and the lily flag
  c.fillStyle = st; c.beginPath(); c.ellipse(tx, b1 + 1.4, 1.9, 2.8, 0, 0, Math.PI); c.fill();
  line(c, k.ink, .25, tx, b1 + 4, tx, b1 + 8.4);
  c.fillStyle = k.gold; c.fillRect(tx - .5, b1 + 4.2, 1, 1.1);
  c.fillStyle = mix(k.marble, '#c8423a', .5); c.beginPath(); c.moveTo(tx, b1 + 8.2); c.lineTo(tx + 2.6, b1 + 7.7); c.lineTo(tx + 2.2, b1 + 7.1); c.lineTo(tx, b1 + 6.9); c.fill();
  c.strokeStyle = k.ink; c.globalAlpha = .45; c.lineWidth = 1.6 * lw; c.strokeRect(tx - tw / 2, T0 + 1.2, tw, g0 - T0 - 1.2); c.globalAlpha = 1;
  c.restore();
}
// San Lorenzo: the rough brick of the unfinished front, the Medici chapel's dome and lantern, its slim bell tower
function sanLorenzo(c: Pen, k: Inks, x: number, M: number) {
  c.save(); c.translate(x, 0); c.scale(M, M);
  const st = k.stone, ss = k.stoneShade, m = k.marble, ms = k.marbleShade;
  c.fillStyle = mix(st, k.tileDark, .3); c.fillRect(-46, -60, 40, 88); poly(c, k.tile(), -47, 28, -5, 28, -9, 33, -43, 33);
  c.fillStyle = st; c.fillRect(-14, -60, 30, 90); c.fillStyle = ss; c.fillRect(8, -60, 8, 90);
  c.fillStyle = m; c.fillRect(-12, 30, 26, 13); c.fillStyle = ms; c.fillRect(6, 30, 8, 13);
  for (const cx of [-7, 1, 9]) { c.fillStyle = k.ink; arch(c, cx - 1.1, 32.5, 2.2, 7, false); c.fill(); }
  c.fillStyle = m; c.fillRect(-13, 43, 28, 1.3);
  const red = k.tile(); c.fillStyle = red; c.beginPath(); c.ellipse(1, 44.3, 13.6, 16, 0, 0, Math.PI); c.fill();
  c.fillStyle = k.tileLit; c.globalAlpha = .55; c.beginPath(); c.ellipse(-3, 44.3, 8, 15, 0, 0, Math.PI); c.fill(); c.globalAlpha = 1;
  for (const q of [-.5, 0, .5]) line(c, m, .45, 1 + q * 13.4, 44.4, 1 + q * 2, 59.6);
  c.fillStyle = m; c.fillRect(-1.2, 59.6, 4.4, 4); poly(c, m, -1.4, 63.6, 3.4, 63.6, 1, 67.4);
  c.fillStyle = k.gold; c.beginPath(); c.arc(1, 68.2, .8, 0, Math.PI * 2); c.fill();
  c.fillStyle = mix(st, k.tileDark, .2); c.fillRect(-30, -60, 4.6, 112);                               // the slim campanile
  c.fillStyle = k.ink; c.globalAlpha = .7; c.fillRect(-29, 44, 2.6, 4); c.globalAlpha = 1;
  poly(c, k.tile(), -30.6, 52, -24.8, 52, -27.7, 57);
  c.restore();
}
// the Badia Fiorentina's needle: a square shaft, then hexagonal stages of open arches under a tall spire
function badia(c: Pen, k: Inks, x: number, M: number) {
  c.save(); c.translate(x, 0); c.scale(M, M);
  const st = k.stone, ss = k.stoneShade;
  c.fillStyle = st; c.fillRect(-3.6, -60, 7.2, 98); c.fillStyle = ss; c.fillRect(1.2, -60, 2.4, 98);
  for (const [y, n] of [[38, 2], [44, 2], [50, 3]] as const) {
    c.fillStyle = st; c.fillRect(-3.4, y, 6.8, 5.6); c.fillStyle = ss; c.fillRect(1.1, y, 2.3, 5.6);
    for (let i = 0; i < n; i++) { c.fillStyle = k.ink; c.globalAlpha = .7; arch(c, -2.8 + i * 5.6 / n + .3, y + .8, 5.6 / n - .8, 4, false); c.fill(); }
    c.globalAlpha = 1; c.fillStyle = k.stoneLit; c.fillRect(-3.7, y + 5.6, 7.4, .5);
  }
  poly(c, k.tile(), -3.4, 56.2, 3.4, 56.2, 0, 76); poly(c, k.tileDark, .6, 56.2, 3.4, 56.2, 0, 76);
  line(c, k.ink, .3, 0, 76, 0, 78.4);
  c.restore();
}
// the Bargello: the crenellated palace and its slim tower with the gallery on corbels and the bell-cote
function bargello(c: Pen, k: Inks, x: number, M: number) {
  c.save(); c.translate(x, 0); c.scale(M, M);
  const st = k.stone, ss = k.stoneShade;
  c.fillStyle = st; c.fillRect(-16, -60, 26, 88); c.fillStyle = ss; c.fillRect(4, -60, 6, 88);
  for (let i = -16; i < 10; i += 2.4) { c.fillStyle = i > 4 ? ss : st; c.fillRect(i, 28, 1.4, 1.6); }
  for (const cx of [-11, -4]) { c.fillStyle = k.ink; c.globalAlpha = .7; arch(c, cx, 18, 2, 4.4, false); c.fill(); } c.globalAlpha = 1;
  c.fillStyle = st; c.fillRect(-3, -60, 6, 112); c.fillStyle = ss; c.fillRect(.8, -60, 2.2, 112);
  for (let i = -4.4; i < 4.4; i += 1.5) { c.fillStyle = ss; c.fillRect(i, 50.8, .7, 1.4); }
  c.fillStyle = st; c.fillRect(-4.6, 52.2, 9.2, 2.6);
  for (let i = -4.6; i < 4.4; i += 1.9) c.fillRect(i, 54.8, 1.2, 1.4);
  c.fillRect(-1.4, 54.8, 2.8, 4); c.fillStyle = k.ink; c.globalAlpha = .6; arch(c, -.8, 55.6, 1.6, 2.4, false); c.fill(); c.globalAlpha = 1;
  c.restore();
}
// Santa Croce, out to the east: the long nave roof and the neo-Gothic bell tower with its spire
function santaCroce(c: Pen, k: Inks, x: number, M: number) {
  c.save(); c.translate(x, 0); c.scale(M, M);
  const m = k.marble, ms = k.marbleShade, st = k.stone;
  c.fillStyle = mix(st, m, .3); c.fillRect(-70, -60, 64, 92); poly(c, k.tile(), -71, 32, -5, 32, -8, 37, -68, 37);
  c.fillStyle = m; c.fillRect(-6, -60, 9, 120); c.fillStyle = ms; c.fillRect(-.5, -60, 3.5, 120);
  c.fillStyle = k.ink; c.globalAlpha = .7; arch(c, -4.6, 52, 3, 6); c.fill(); c.globalAlpha = 1;
  for (const q of [-6, 3]) poly(c, m, q - .6, 60, q + .6, 60, q, 63.6);
  poly(c, m, -6, 60, 3, 60, -1.5, 78); poly(c, ms, -1.5, 60, 3, 60, -1.5, 78);
  line(c, k.ink, .3, -1.5, 78, -1.5, 80.4);
  c.restore();
}

// ---- one plate ----
export function drawFlorence(c: Pen, L: number, level: number, r: () => number, kit: Kit) {
  const ink = kit.colors[level], sw = L - 2 * OV, X = (f: number) => OV + f * sw, F = (x: number) => (x - OV) / sw;
  const narrow = sw < 760, u = narrow ? .82 : Math.max(.7, Math.min(1.1, sw / 1150));
  const k = inks(ink, level, r);
  const at = (d: number, p: number) => (narrow ? p : d);
  // where the landmarks stand (fractions of the visible width) and how big: metres to units
  const M = (narrow ? 1.62 : 2.3) * u, dome = at(.3, .28), navL = narrow ? 36 : 70, pv = at(.8, .83);
  // a row of palazzi; `edgeLift` raises the sides so the middle stays open for him; `skip` keeps landmarks clear
  const row = (hMin: number, hVar: number, edgeLift: number, wMin: number, wVar: number, skip: [number, number][], o: (bw: number) => CasaOpts, towers = 0) => {
    for (let x = -30; x < L + 40;) {
      const bw = (wMin + r() * wVar) * u, f = F(x), f1 = F(x + bw);
      const blocked = skip.find(([a, b]) => f1 > a && f < b);
      if (blocked) { x = X(blocked[1]) + 2; continue; }
      const e = Math.min(1, Math.abs((f - .5) / .5)), h = (hMin + r() * hVar + e * e * edgeLift) * u;
      if (r() < towers) torre(c, k, x + bw * .2, Math.max(9, bw * .34), h + (40 + r() * 40) * u, level, r);
      casa(c, k, x, bw, h, level, r, o(bw));
      x += bw * (.88 + r() * .2);
    }
  };
  if (level === 0) {
    // a warm breath of sunset low in the west, behind the hills
    const glow = c.createRadialGradient(X(-.05), 140, 0, X(-.05), 140, 440); glow.addColorStop(0, 'rgba(255,184,108,.36)'); glow.addColorStop(.45, 'rgba(255,121,198,.12)'); glow.addColorStop(1, 'rgba(255,121,198,0)');
    c.fillStyle = glow; c.fillRect(-30, 0, L + 60, 460);
    // Fiesole's hills, two ridges, with cypress files, stone pines and villas
    const far = ridge(L, 168 * u, 46 * u, r() * 6), near = ridge(L, 104 * u, 26 * u, r() * 6);
    hill(c, far, mix(k.face, '#9a92ba', .3));
    for (const [x, y] of far) { const q = r(); if (q < .1) cypress(c, x, y - 3, (9 + r() * 7) * u, mix(k.face, '#55607a', .32), mix(k.face, '#c8c0dc', .2)); else if (q < .13) villa(c, k, x, y - 4, .7 * u, r, r() < .4); }
    hill(c, near, mix(k.face, '#7c7fa0', .34));
    for (const [x, y] of near) { const q = r(); if (q < .16) cypress(c, x, y - 3, (11 + r() * 9) * u, mix(k.shade, '#40506a', .3), mix(k.face, '#c8c0dc', .25)); else if (q < .2) stonePine(c, x, y - 3, .7 * u, mix(k.shade, '#40506a', .25), k.lip); else if (q < .25) villa(c, k, x, y - 4, .8 * u, r, r() < .45); }
    row(30, 16, 0, 18, 22, [], () => ({ lit: .12 }), .04);
  } else if (level === 1) {
    const sl = at(.04, -.3), bd = at(.6, .66), bg = at(.665, .73), sc = at(.955, 1.08), M1 = M * .78;
    row(42, 22, 26, 26, 30, [[sl - .06, sl + .05], [bd - .012, bd + .012], [bg - .012, bg + .012]], () => ({ lit: .18, altana: .35 }), .05);
    if (!narrow) sanLorenzo(c, k, X(sl), M1);
    bargello(c, k, X(bg), M1);
    badia(c, k, X(bd), M1);
    if (!narrow) santaCroce(c, k, X(sc), M1);
  } else if (level === 2) {
    const dw = 50 * M / sw, nav = (22 + navL + 4) * M / sw, pvw = 30 * M / sw;
    row(50, 24, 46, 30, 34, [[dome - nav, dome + dw], [pv - pvw, pv + pvw]], () => ({ lit: .24, altana: .4 }), .06);
    const d = duomo(c, k, X(dome), M, navL);
    campanile(c, k, d.facadeX + 10.5 * M, M);
    palazzoVecchio(c, k, X(pv), M * (narrow ? 1.2 : 1.04), r);
    // low houses in front of the cathedral's flank and the palace's foot, so they stand in the city
    for (const [a, b, hh] of [[dome - nav - .02, dome + dw * .9, 22], [pv - pvw * 1.1, pv + pvw * 1.1, 26]] as const)
      for (let x = X(a); x < X(b);) { const bw = (24 + r() * 26) * u; casa(c, k, x, bw, (hh + r() * 8) * u, level, r, { lit: .3 }); x += bw * (.9 + r() * .15); }
  } else {
    // the palazzi along the lungarno: tall at the edges, low in the middle so the city shows over them
    row(30, 14, 60, 36, 32, [], () => ({ lit: .3, shops: true, altana: .3 }), 0);
  }
}

// ---- the foot of the frame: the lungarno, the Arno with the city in it, the Ponte Vecchio and the Vasari corridor ----
// Screen space here (y grows down); baseY is where the plates stand.
const STONE = '#8f7a78', WATER_TOP = '#5a5a92', WATER_BOT = '#1c2044', INK = '#14162a';
const SHOPS = ['#d9a25a', '#e3b764', '#c9753f', '#cf8f6a', '#e6cf9c', '#b9643e', '#dcae73', '#d49a5c'];
const footDims = (w: number, baseY: number) => {   // (also florenceFoot, for the little David on the lungarno)
  const narrow = w < 760, u = narrow ? .82 : Math.max(.7, Math.min(1.1, w / 1150));
  const road = 4 * u, par = baseY + road, wallH = 20 * u, yW = par + 3 * u + wallH;
  return { narrow, u, par, yW };
};
export const florenceFoot = (w: number, baseY: number) => footDims(w, baseY);
// the Ponte Vecchio in metres (x along the bridge from its north end, +y up from the water)
function ponteVecchio(c: Pen, r: () => number, M: number) {
  const st = mix('#3c416e', '#b08e6c', .58), stL = mix('#3c416e', '#e0b88a', .62), stD = mix('#2b2f52', '#7a5a4e', .45), wood = '#3a2a30', tile = mix('#3c416e', '#c2643f', .62), tileL = mix('#585e90', '#e88a5c', .62);
  const lw = 1 / M, DECK = 8.2, spans: [number, number, number][] = [[2, 29, 4.2], [35, 65, 4.6], [71, 98, 4.2]];
  // the spandrel wall with its three segmental arches cut out
  c.fillStyle = st; c.beginPath(); c.moveTo(-2, -1); c.lineTo(-2, DECK); c.lineTo(102, DECK); c.lineTo(102, -1);
  for (let i = spans.length - 1; i >= 0; i--) {
    const [a, b, f] = spans[i], s = b - a, R = (s * s / 4 + f * f) / (2 * f), cx = (a + b) / 2, cy = 1.2 + f - R, half = Math.asin(s / 2 / R);
    c.lineTo(b, -1); c.lineTo(b, 1.2); c.arc(cx, cy, R, Math.PI / 2 - half, Math.PI / 2 + half); c.lineTo(a, -1);
  }
  c.closePath(); c.fill();
  // the voussoirs round each arch, the piers' cutwaters, the deck's cornice
  for (const [a, b, f] of spans) {
    const s = b - a, R = (s * s / 4 + f * f) / (2 * f), cx = (a + b) / 2, cy = 1.2 + f - R, half = Math.asin(s / 2 / R);
    c.beginPath(); c.arc(cx, cy, R + .45, Math.PI / 2 - half, Math.PI / 2 + half); c.strokeStyle = stL; c.lineWidth = .9; c.stroke();
    for (let k2 = 0; k2 <= 14; k2++) { const an = Math.PI / 2 - half + 2 * half * k2 / 14; line(c, stD, .14, cx + Math.cos(an) * R, cy + Math.sin(an) * R, cx + Math.cos(an) * (R + 1), cy + Math.sin(an) * (R + 1)); }
    c.beginPath(); c.arc(cx, cy, R, Math.PI / 2 - half, Math.PI / 2 + half); c.strokeStyle = INK; c.globalAlpha = .6; c.lineWidth = 1.6 * lw; c.stroke(); c.globalAlpha = 1;
  }
  for (const px of [29, 65]) { poly(c, stD, px, -1, px + 6, -1, px + 6, 4.4, px + 3, 6.4, px, 4.4); poly(c, stL, px, 4.4, px + 3, 6.4, px + 3, -1, px, -1); c.globalAlpha = .25; poly(c, INK, px + 3, -1, px + 6, -1, px + 6, 4.4, px + 3, 6.4); c.globalAlpha = 1; }
  for (let y = .8; y < DECK; y += 1.1) { c.fillStyle = INK; c.globalAlpha = .12; c.fillRect(-2, y, 104, .12); } c.globalAlpha = 1;
  c.fillStyle = stL; c.fillRect(-2.5, DECK - .3, 105, .8);
  // the Vasari corridor's arcade along the north lungarno, carrying it in from the Uffizi
  const CB = DECK + 10, CT = CB + 3.6;
  c.fillStyle = mix('#3c416e', '#d8b27a', .58); c.fillRect(-20, DECK, 18, CB - DECK);
  for (let i = 0; i < 3; i++) { const ax = -18.8 + i * 5.6; c.fillStyle = INK; c.globalAlpha = .82; arch(c, ax, DECK, 3.8, 7, false); c.fill(); c.globalAlpha = 1; c.fillStyle = '#ffd9a0'; c.globalAlpha = .22; c.fillRect(ax + .5, DECK, 2.8, 2.6); c.globalAlpha = 1; }
  // the shops: the goldsmiths' houses hung over the river on their timber brackets, two runs either side of the middle
  const runs: [number, number][] = [[-1.5, 38.5], [60.5, 92]], far = mix('#2b2f52', '#b07a58', .42);
  for (const [a, b] of runs) { c.fillStyle = far; c.fillRect(a, DECK, b - a, CB - DECK + .2); for (let x = a + 1; x < b - 1; x += 2.6) { c.fillStyle = r() < .3 ? WARM[1] : INK; c.globalAlpha = .5; c.fillRect(x, CB - 2.4, .9, 1.2); } c.globalAlpha = 1; }
  for (const [a, b] of runs) {
    for (let x = a; x < b - 1;) {
      const sw = Math.min(b - x, 3.6 + r() * 4), hang = 1.8 + r() * 1.8, top = DECK + 5.8 + r() * 3.2, wall = mix('#3c416e', SHOPS[Math.floor(r() * SHOPS.length)], .62 + r() * .12);
      c.fillStyle = wall; c.fillRect(x, DECK - hang, sw, top - DECK + hang);
      c.fillStyle = INK; c.globalAlpha = .28; c.fillRect(x + sw * .84, DECK - hang, sw * .16, top - DECK + hang); c.globalAlpha = 1;
      for (const bx of [x + .5, x + sw - .7]) line(c, wood, .32, bx, DECK - hang, bx - 0 + (bx < x + sw / 2 ? 1.4 : -1.4), DECK - hang - 2.6 + (hang > 3 ? .6 : 0));   // the brackets (sporti)
      c.fillStyle = wood; c.fillRect(x, DECK - hang - .3, sw, .4);
      // a shuttered shop window low, a little window or two above, lit for the jewellers' evening
      const on = r() < .55; c.fillStyle = on ? WARM[Math.floor(r() * 4)] : '#3a2a3a'; c.globalAlpha = on ? .92 : .9; c.fillRect(x + sw * .22, DECK - hang + .6, sw * .56, Math.min(1.4, hang - .8)); c.globalAlpha = 1;
      for (let wy = DECK + 1.6; wy < top - 2; wy += 2.8) { const lit2 = r() < .3; c.fillStyle = lit2 ? WARM[2] : mix('#2b2f52', '#3f6a4a', .5); c.globalAlpha = .9; c.fillRect(x + sw * .3, wy, Math.max(.9, sw * .34), 1.5); }
      c.globalAlpha = 1;
      const slope = r() < .5 ? 1 : -1; poly(c, tile, x - .4, top, x + sw + .4, top, x + sw + .4, top + (slope > 0 ? .5 : 1.5), x - .4, top + (slope > 0 ? 1.5 : .5));
      c.fillStyle = tileL; c.globalAlpha = .6; c.fillRect(x - .4, top, sw + .8, .3); c.globalAlpha = 1;
      if (r() < .25) { c.fillStyle = wall; c.fillRect(x + sw * .6, top + .8, .8, 1.8); c.fillStyle = tile; c.fillRect(x + sw * .6 - .3, top + 2.6, 1.4, .4); }
      x += sw;
    }
  }
  // the middle: the open terrace, the corridor crossing it on three arches with its three big windows
  c.fillStyle = stL; c.fillRect(38.5, DECK, 22, .9);
  for (let i = 0; i <= 3; i++) { const px = 39.2 + i * 6.7; c.fillStyle = st; c.fillRect(px - .5, DECK + .9, 1, CB - DECK - .9); }
  c.fillStyle = st; c.fillRect(38.5, CB - 1.6, 22, 1.6);
  for (let i = 0; i < 3; i++) { const ax = 39.7 + i * 6.7; c.fillStyle = st; c.beginPath(); c.moveTo(ax, CB - 1.6); c.ellipse(ax + 2.85, CB - 1.6, 2.85, 1.8, 0, Math.PI, 0, true); c.lineTo(ax + 5.7, CB - 1.6); c.fill(); }
  // the corridor along the top, from the arcade to the Mannelli tower: ochre, small square windows, its own roof
  const cw = mix('#3c416e', '#d8b27a', .6);
  c.fillStyle = cw; c.fillRect(-20, CB, 114, CT - CB);
  c.fillStyle = INK; c.globalAlpha = .25; c.fillRect(-20, CB, 114, .5); c.globalAlpha = 1;
  for (let x = -18; x < 92; x += 2.9) { if (x > 39 && x < 59) continue; c.fillStyle = mix('#2b2f52', '#3f6a4a', .3); c.fillRect(x, CB + 1.2, 1.1, 1.3); }
  for (let i = 0; i < 3; i++) { c.fillStyle = WARM[2]; c.globalAlpha = .55; c.fillRect(40.3 + i * 6.7, CB + .8, 4.4, 2.2); c.globalAlpha = 1; c.fillStyle = cw; c.fillRect(42.3 + i * 6.7, CB + .8, .3, 2.2); }
  poly(c, tile, -20.4, CT, 94.4, CT, 94, CT + 1.3, -20, CT + 1.3);
  for (let x = -20; x < 94; x += .9) { c.fillStyle = INK; c.globalAlpha = .2; c.fillRect(x, CT, .2, 1.3); } c.globalAlpha = 1;
  c.fillStyle = tileL; c.fillRect(-20, CT + 1.1, 114, .3);
  // the Mannelli tower at the south end, the corridor carried round it on great corbels
  const tx = 93, tw = 8.4, tt = CT + 8;
  c.fillStyle = mix('#2b2f52', '#9a7a5a', .52); c.fillRect(tx, -1, tw, tt + 1);
  c.fillStyle = INK; c.globalAlpha = .25; c.fillRect(tx + tw * .62, -1, tw * .38, tt + 1); c.globalAlpha = 1;
  for (let y = .6; y < tt; y += 1.15) { c.fillStyle = INK; c.globalAlpha = .14; c.fillRect(tx, y, tw, .14); } c.globalAlpha = 1;
  for (const [wx, wy] of [[2.2, 4], [4.6, 12.6], [2.4, 24.6]]) { c.fillStyle = INK; c.globalAlpha = .75; arch(c, tx + wx, wy, 1.4, 2.6, false); c.fill(); } c.globalAlpha = 1;
  for (let i = tx - .4; i < tx + tw; i += 1.8) { c.fillStyle = stD; c.fillRect(i, tt, .9, 1); } c.fillStyle = mix('#2b2f52', '#9a7a5a', .52); c.fillRect(tx - .6, tt + 1, tw + 1.2, 1.1);
  for (let i = tx - .6; i < tx + tw + .4; i += 2.2) c.fillRect(i, tt + 2.1, 1.2, 1.3);
  for (let i = 0; i < 3; i++) { const bx = tx + 1 + i * 3.2; poly(c, stL, bx, CB, bx + 1.6, CB, bx + 1.1, CB - 3.2, bx + .5, CB - 3.6); }
  c.fillStyle = cw; c.fillRect(tx - .5, CB, tw + 1, CT - CB); poly(c, tile, tx - .9, CT, tx + tw + .9, CT, tx + tw + .6, CT + 1.3, tx - .6, CT + 1.3);
  for (let x = tx + 1; x < tx + tw - 1; x += 2.9) { c.fillStyle = mix('#2b2f52', '#3f6a4a', .3); c.fillRect(x, CB + 1.2, 1.1, 1.3); }
  // the keyline along the top
  c.strokeStyle = INK; c.globalAlpha = .5; c.lineWidth = 1.4 * lw; c.beginPath(); c.moveTo(-20.4, CT + 1.3); c.lineTo(tx - .6, CT + 1.3); c.lineTo(tx - .6, tt + 3.4); c.lineTo(tx + tw + .6, tt + 3.4); c.lineTo(tx + tw + .6, -1); c.stroke(); c.globalAlpha = 1;
}
function lamp(c: Pen, x: number, y: number, s: number) {
  line(c, INK, 1 * s, x, y, x, y - 14 * s); line(c, INK, .7 * s, x - 2.2 * s, y - 13 * s, x + 2.2 * s, y - 13 * s);
  const g = c.createRadialGradient(x, y - 15.5 * s, 0, x, y - 15.5 * s, 9 * s); g.addColorStop(0, 'rgba(255,217,160,.55)'); g.addColorStop(1, 'rgba(255,184,108,0)');
  c.fillStyle = g; c.fillRect(x - 9 * s, y - 24.5 * s, 18 * s, 18 * s);
  c.fillStyle = '#ffe9b8'; c.fillRect(x - 1.3 * s, y - 17.4 * s, 2.6 * s, 3.2 * s); c.fillStyle = INK; c.fillRect(x - 1.7 * s, y - 18 * s, 3.4 * s, .8 * s);
}
// atlasCv: the painted city as the scene drew it (flipped about baseY, scaled by approach), so the river can hold it
export function drawFlorenceGround(c: Pen, w: number, baseY: number, t: number, seed: number, atlasCv?: HTMLCanvasElement, approach = 1) {
  if (baseY > 992) return;
  const a0 = c.globalAlpha, r = random(1407 + seed);
  const { narrow, u, par, yW } = footDims(w, baseY), bot = 1060;
  // the lungarno: the road's shadow at the palazzi's feet, the parapet's stone coping, the embankment wall
  c.fillStyle = '#23264a'; c.fillRect(0, baseY - 2, w + 1, par - baseY + 2);
  const wg = c.createLinearGradient(0, par, 0, yW); wg.addColorStop(0, mix('#3c416e', STONE, .62)); wg.addColorStop(1, mix('#2b2f52', STONE, .36));
  c.fillStyle = wg; c.fillRect(0, par, w + 1, yW - par);
  c.fillStyle = mix('#585e90', '#e6c8a0', .55); c.fillRect(0, par, w + 1, 1.8 * u);
  c.fillStyle = INK; c.globalAlpha = a0 * .3; c.fillRect(0, par + 1.8 * u, w + 1, 1.2 * u);
  for (let y = par + 5 * u; y < yW - 2; y += 3.4 * u) { c.globalAlpha = a0 * .16; c.fillRect(0, y, w + 1, .6); for (let x = (y * 7.3) % 11; x < w; x += 9 + r() * 7) c.fillRect(x, y, .6, 3.4 * u); }
  c.globalAlpha = a0 * .5; c.fillStyle = '#1a2a34'; c.fillRect(0, yW - 2.6 * u, w + 1, 2.6 * u);   // the wet line
  for (let x = 30 + r() * 60; x < w; x += 90 + r() * 80) { c.globalAlpha = a0 * .6; c.fillStyle = INK; c.beginPath(); c.arc(x, yW - 7 * u, 2 * u, Math.PI, 0); c.lineTo(x + 2 * u, yW - 5 * u); c.lineTo(x - 2 * u, yW - 5 * u); c.fill(); }   // drains
  c.globalAlpha = a0;
  // the river: the sky, then the city upside down in it, shivering, darkening toward us
  const g = c.createLinearGradient(0, yW, 0, bot); g.addColorStop(0, WATER_TOP); g.addColorStop(1, WATER_BOT);
  c.fillStyle = g; c.fillRect(0, yW, w + 1, bot - yW);
  const k = .78, T0 = yW + k * (yW - baseY);
  if (atlasCv && atlasCv.height) {
    const ppu = atlasCv.height / 1000, step = 4;
    c.fillStyle = mix('#2b2f52', STONE, .3); c.globalAlpha = a0 * .55; c.fillRect(0, yW, w + 1, T0 - yW); c.globalAlpha = a0;   // the wall's own reflection
    for (let y = T0; y < bot; y += step) {
      const ycv = (y - T0) / (k * approach), hcv = step / (k * approach), d = (y - yW) / 300;
      const off = Math.sin(y * .31 + t * 1.3) * (1 + d * 5) + Math.sin(y * .07 - t * .6) * d * 3;
      c.globalAlpha = a0 * Math.max(0, .5 - d * .22);
      c.drawImage(atlasCv, 0, ycv * ppu, atlasCv.width, hcv * ppu, w / 2 - approach * w / 2 + off, y, w * approach, step + .6);
    }
    c.globalAlpha = a0;
  }
  const tint = c.createLinearGradient(0, yW, 0, bot); tint.addColorStop(0, 'rgba(60,65,120,.18)'); tint.addColorStop(1, 'rgba(15,17,35,.62)');
  c.fillStyle = tint; c.fillRect(0, yW, w + 1, bot - yW);
  // the lamps along the parapet, and their light run down the water in broken streaks
  const lampStep = (narrow ? 120 : 150) * u, lamps: number[] = [];
  for (let x = (w * .13) % lampStep + 20; x < w; x += lampStep) lamps.push(x);
  for (const x of lamps) {
    for (let y = yW + 3; y < Math.min(bot, yW + 150 * u); y += 3.2) {
      const d = (y - yW) / (150 * u), ph = Math.sin(y * .9 + t * 2.2 + x);
      if (ph < -.2) continue;
      c.fillStyle = '#FFB86C'; c.globalAlpha = a0 * (.42 - d * .38) * (.6 + .4 * ph);
      const lw2 = (2 + d * 7) * u * (.7 + .3 * ph); c.fillRect(x - lw2 / 2 + Math.sin(y * .4 + t) * d * 3, y, lw2, 1.1);
    }
  }
  c.globalAlpha = a0;
  // ripples: short strokes of the sky's light, drifting
  for (let i = 0; i < w / 5; i++) {
    const y = yW + 4 + Math.pow(r(), 1.3) * (bot - yW - 4), x = (r() * (w + 60) + t * (4 + r() * 6)) % (w + 60) - 30, len = (4 + r() * 16) * (1 + (y - yW) / 200);
    c.fillStyle = r() < .25 ? '#FF79C6' : '#c9bdec'; c.globalAlpha = a0 * (.1 + .22 * r()) * (.6 + .4 * Math.sin(t * 1.1 + i));
    c.fillRect(x, y, len, .9);
  }
  c.globalAlpha = a0;
  for (const x of lamps) lamp(c, x, par, 1.05 * u);
  // the Ponte Vecchio, its reflection first, then the bridge
  const bw = narrow ? w * .6 : Math.min(300 * u, w * .22), M = bw / 100, bx = narrow ? w - bw * .92 : w * .5;
  const br = 2207 + seed;
  c.save(); c.beginPath(); c.rect(0, yW, w + 1, bot - yW); c.clip();
  c.translate(bx, yW); c.scale(M, M * .78); c.globalAlpha = a0 * .2; ponteVecchio(c, random(br), M);
  c.restore(); c.globalAlpha = a0;
  // its lit windows run into the water too
  { const rr = random(br + 5); for (let i = 0; i < 9; i++) { const x = bx + (5 + rr() * 90) * M; for (let y = yW + 8 * M; y < yW + 30 * M; y += 2.6) { const ph = Math.sin(y * 1.1 + t * 2 + i); if (ph < 0) continue; c.fillStyle = '#FFB86C'; c.globalAlpha = a0 * .22 * ph; c.fillRect(x - 2 + Math.sin(y * .5 + t) * 1.5, y, 4 + (y - yW) * .04, 1); } } }
  c.globalAlpha = a0;
  c.save(); c.translate(bx, yW); c.scale(M, -M); ponteVecchio(c, random(br), M); c.restore();
  c.fillStyle = 'rgba(200,190,235,.4)'; c.fillRect(bx - 2 * M, yW, 104 * M, 1);   // the waterline along its piers
  // a scull from the rowing club pulling upstream, now and then
  const P = 46, ph = ((t + seed * 7) % P) / P, sx = -80 + ph * (w + 160), sy = yW + (narrow ? 70 : 62) * u, sl = 34 * u;
  if (sx < bx - 10 || sx > bx + bw + 10) {
    c.globalAlpha = a0 * .9; c.fillStyle = INK; c.beginPath(); c.moveTo(sx - sl / 2, sy); c.lineTo(sx + sl / 2, sy); c.lineTo(sx + sl / 2 - 3, sy + 1.4); c.lineTo(sx - sl / 2 + 2, sy + 1.4); c.fill();
    const stroke = Math.sin(t * 2.4);
    for (let i = 0; i < 4; i++) { const ox = sx - sl * .3 + i * sl * .2; c.fillStyle = INK; c.fillRect(ox - .8, sy - 3.2, 1.6, 3.2); line(c, 'rgba(20,22,42,.8)', .7, ox, sy - 1, ox - 3 + stroke * 2, sy + 5); }
    c.fillStyle = 'rgba(248,240,255,.35)'; c.fillRect(sx - sl / 2 - 10, sy + 2.4, 12, .8);
    c.globalAlpha = a0;
  }
}
