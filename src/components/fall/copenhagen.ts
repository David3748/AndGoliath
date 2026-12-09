// Copenhagen, painted in the atlas's four ink plates (0 = farthest, palest; 3 = nearest, darkest), after the
// photographs: Nyhavn's narrow townhouses in ochre, red, blue and yellow, white-framed windows in even rows,
// red-tile roofs with their dormers and chimneys, a front gable or a curved Baroque one here and there; the
// copper-green city behind them: Børsen's long brick hall with its gables and the four dragons' tails twisted
// into a spire, the Marble Church's ribbed dome, Christiansborg's tower with its three crowns, the City Hall
// tower and Nikolaj's spire far off; and Vor Frelsers Kirke's brick tower under the black-and-gold corkscrew
// with the stair winding round the outside, the gilt globe and the Christ on top.
// Same plates and units as nyc.ts: +y is up the screen; 112 units of overscan each side.
// The canal along the foot (its quay, boats and masts) is drawCopenhagenGround, in screen space.
type Pen = CanvasRenderingContext2D;
export interface Kit { tower: (c: Pen, x: number, w: number, h: number, layer: number, seed: number) => void; colors: string[][] }
const OV = 112;
const WARM = ['#F1FA8C', '#FFB86C', '#ffd9a0', '#ffe9b8'];
const INK = '#1a1c30';

function poly(c: Pen, fill: string, ...p: number[]) { c.fillStyle = fill; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
function line(c: Pen, col: string, w: number, ...p: number[]) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
function hex(h: string) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mix(a: string, b: string, k: number) { const A = hex(a.startsWith('#') ? a : '#000000'), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
function random(seed: number) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296); }

// how much of the city's own colour each plate's haze lets through, nearest most
const WALL_K = [.13, .32, .54, .52];
const TRIM_K = [.3, .52, .7, .5];
const COPPER_K = [.32, .52, .64, .6];
const GOLD_K = [.3, .55, .86, .86];
// Nyhavn's fronts: ochre, oxblood, blue, yellow, orange, old pink, green, cream, brick, sand
const NYHAVN = ['#d8913a', '#b5402e', '#5877b0', '#e5bb4b', '#dd6a33', '#d39c94', '#6d9566', '#e4d8bf', '#8d5242', '#cdb06a'];

interface Inks {
  face: string; shade: string; rib: string; lip: string; wall: (col: string) => string;
  trim: string; trimShade: string; copper: string; copperLit: string; copperDark: string;
  tile: string; tileDark: string; slate: string; brick: string; brickShade: string; stone: string; stoneShade: string;
  glass: string; gold: string; goldLit: string; black: string; blackLit: string;
}
function inks(ink: string[], level: number): Inks {
  const [face, shade, rib, lip] = ink, K = WALL_K[level];
  return {
    face, shade, rib, lip,
    wall: (col) => mix(face, col, K),
    trim: mix(lip, '#f7f2ff', TRIM_K[level]),
    trimShade: mix(rib, '#cfc6ea', TRIM_K[level] * .6),
    copper: mix(rib, '#74b59e', COPPER_K[level]),
    copperLit: mix(lip, '#b7e6d2', COPPER_K[level]),
    copperDark: mix(shade, '#2c6356', COPPER_K[level]),
    tile: mix(shade, '#b4493a', K * .95),
    tileDark: mix(shade, '#5e2228', K * .8),
    slate: mix(shade, '#2e3150', .3),
    brick: mix(face, '#8e3b2d', K * 1.05),
    brickShade: mix(shade, '#5a2528', K * .85),
    stone: mix(lip, '#dccfb8', K),
    stoneShade: mix(rib, '#9a8c80', K * .8),
    glass: level >= 2 ? mix(shade, '#262a4c', .4) : shade,
    gold: mix(lip, '#eeb042', GOLD_K[level]),
    goldLit: mix(lip, '#ffe598', GOLD_K[level]),
    black: mix(shade, '#1d1820', [.1, .3, .62, .6][level]),
    blackLit: mix(rib, '#4a3f4c', [.1, .3, .5, .5][level]),
  };
}

// ---- the townhouses ----
// white-framed windows in even rows, some lit; on the near plates each has its glazing bars
function windows(c: Pen, k: Inks, x: number, bw: number, y0: number, y1: number, sh: number, level: number, r: () => number, lit: number) {
  const bays = Math.max(2, Math.round(bw / (sh * .92))), bwd = bw / bays;
  const ww = Math.min(bwd * .5, sh * .38), wh = sh * .56, f = level === 3 ? 1.1 : .75;
  for (let y = y0 + sh * .22; y + wh < y1 - sh * .14; y += sh) for (let j = 0; j < bays; j++) {
    const wx = x + bwd * (j + .5) - ww / 2, on = r() < lit;
    if (level >= 2) { c.fillStyle = k.trim; c.globalAlpha = .92; c.fillRect(wx - f, y - f, ww + 2 * f, wh + 2 * f); c.globalAlpha = 1; }
    else { c.fillStyle = k.trim; c.globalAlpha = .45; c.fillRect(wx - .5, y - .5, ww + 1, wh + 1); c.globalAlpha = 1; }
    c.fillStyle = on ? WARM[Math.floor(r() * 4)] : k.glass; c.globalAlpha = on ? .9 : .88; c.fillRect(wx, y, ww, wh); c.globalAlpha = 1;
    if (level >= 2) {
      if (!on) { c.fillStyle = k.lip; c.globalAlpha = .22; c.fillRect(wx, y + wh * .55, ww * .45, wh * .45); c.globalAlpha = 1; }   // the sky caught in the upper sash
      c.fillStyle = k.trim; c.globalAlpha = .8; c.fillRect(wx + ww / 2 - .3, y, .6, wh); if (level === 3) c.fillRect(wx, y + wh * .52, ww, .6); c.globalAlpha = 1;
      c.fillStyle = k.shade; c.globalAlpha = .35; c.fillRect(wx - f, y - f - .8, ww + 2 * f, .8); c.globalAlpha = 1;      // the sill's shadow
    }
  }
}
interface HouseOpts { col?: string; roof?: number; lit?: number; cafe?: boolean }
function townhouse(c: Pen, k: Inks, x: number, bw: number, h: number, level: number, r: () => number, u: number, o: HouseOpts = {}) {
  const base = o.col ?? NYHAVN[Math.floor(r() * NYHAVN.length)];
  const wall = k.wall(base), dark = mix(wall, '#1a1c30', .34), sh = [6.5, 8.6, 11.2, 14][level] * u;
  c.fillStyle = wall; c.fillRect(x, -130, bw, h + 130);
  c.fillStyle = dark; c.globalAlpha = .5; c.fillRect(x + bw - Math.max(1.4, bw * .06), -130, Math.max(1.4, bw * .06), h + 130); c.globalAlpha = 1;   // the party wall's shadow
  let g = sh * .3;
  if (level >= 2) { c.fillStyle = dark; c.globalAlpha = .4; c.fillRect(x, -130, bw, 130 + g); c.globalAlpha = 1; }                 // the plinth
  if (o.cafe && level === 3) {                                                                                                     // a café in the cellar and ground floor
    g = sh * 1.25;
    c.fillStyle = mix(wall, '#1a1c30', .55); c.fillRect(x + 1.2 * u, -130, bw - 2.4 * u, 130 + g * .82);
    const lw = (bw - 8 * u) / 2;
    for (let i = 0; i < 2; i++) { c.fillStyle = WARM[Math.floor(r() * 4)]; c.globalAlpha = .78; c.fillRect(x + 3 * u + i * (lw + 2 * u), g * .12, lw, g * .58); c.globalAlpha = 1; c.fillStyle = dark; c.fillRect(x + 3 * u + i * (lw + 2 * u) + lw / 2 - .3, g * .12, .6, g * .58); }
    c.fillStyle = k.trim; c.globalAlpha = .7; c.fillRect(x + 1.2 * u, g * .82, bw - 2.4 * u, 1.2 * u); c.globalAlpha = 1;
    c.fillStyle = k.gold; c.globalAlpha = .75; c.fillRect(x + bw * .25, g * .86 + .6 * u, bw * .5, 1.1 * u); c.globalAlpha = 1;   // the sign, too small to read
  }
  if (level >= 1) windows(c, k, x, bw, g, h, sh, level, r, o.lit ?? .12);
  if (level === 3) for (let y = h - sh * .62; y > g; y -= sh * 2) { c.fillStyle = dark; c.fillRect(x + bw * .2, y, 1.1, 2.6); c.fillRect(x + bw * .8 - 1.1, y, 1.1, 2.6); }   // the iron wall anchors
  // the white cornice
  c.fillStyle = k.trim; c.fillRect(x - .8, h - (level >= 2 ? 2.2 : 1.2) * u, bw + 1.6, (level >= 2 ? 2.2 : 1.2) * u);
  if (level >= 2) { c.fillStyle = dark; c.globalAlpha = .5; c.fillRect(x, h - 3 * u, bw, .8 * u); c.globalAlpha = 1; }
  const kind = o.roof ?? (() => { const q = r(); return q < .5 ? 0 : q < .66 ? 1 : q < .8 ? 2 : bw > 44 * u ? 3 : 4; })();
  const tile = r() < .16 ? k.copper : r() < .2 ? k.slate : k.tile, tileD = tile === k.copper ? k.copperDark : tile === k.slate ? mix(k.slate, '#0b0d18', .3) : k.tileDark;
  const courses = (y0: number, y1: number, x0: number, x1: number, inset: number) => {
    if (level < 2) return;
    for (let y = y0 + 2.4 * u; y < y1; y += 2.6 * u) { const q = (y - y0) / (y1 - y0) * inset; c.fillStyle = tileD; c.globalAlpha = .4; c.fillRect(x0 + q, y, x1 - x0 - 2 * q, .7); }
    c.globalAlpha = 1;
  };
  const dormer = (dx: number, y: number, dw: number, dh: number, peak: boolean) => {
    c.fillStyle = k.trim; c.fillRect(dx - dw / 2, y, dw, dh);
    c.fillStyle = k.glass; c.fillRect(dx - dw * .3, y + dh * .14, dw * .6, dh * .66);
    if (peak) poly(c, tile, dx - dw / 2 - 1, y + dh, dx + dw / 2 + 1, y + dh, dx, y + dh + dw * .55); else { c.fillStyle = tile; c.fillRect(dx - dw / 2 - 1, y + dh, dw + 2, dw * .2); }
  };
  const chimney = (cx: number, y: number, ht: number) => {
    const cw = Math.max(2.4, 3.6 * u);
    c.fillStyle = mix(wall, '#7a3a30', .3); c.fillRect(cx - cw / 2, y, cw, ht);
    c.fillStyle = k.trim; c.globalAlpha = .7; c.fillRect(cx - cw / 2 - .6, y + ht - 1.2, cw + 1.2, 1.2); c.globalAlpha = 1;
  };
  let top = h;
  if (kind === 0 || kind === 2) {                                                     // the eaves to the street: a red-tile roof with dormers
    const rh = bw * (kind === 2 ? .34 : .42) * (level === 0 ? .8 : 1);
    poly(c, tile, x - 1.4 * u, h, x + bw + 1.4 * u, h, x + bw - rh * .3, h + rh, x + rh * .3, h + rh);
    courses(h, h + rh, x, x + bw, rh * .3);
    if (level >= 2) { c.globalAlpha = .5; line(c, INK, .8, x - 1.4 * u, h, x + rh * .3, h + rh, x + bw - rh * .3, h + rh, x + bw + 1.4 * u, h); c.globalAlpha = 1; }   // the ink line
    c.fillStyle = tileD; c.globalAlpha = .5; c.fillRect(x + rh * .3, h + rh - 1, bw - rh * .6, 1); c.globalAlpha = 1;   // the ridge
    top = h + rh;
    if (kind === 0 && level >= 1) {
      const n = bw > 42 * u ? 2 : 1;
      for (let i = 0; i < n; i++) dormer(x + bw * (n === 1 ? .5 : .3 + i * .4), h + rh * .14, sh * .5, sh * .55, r() < .6);
    }
    if (level >= 1 && r() < .7) chimney(x + bw * (r() < .5 ? .22 : .76), h + rh * .55, rh * .45 + 5 * u);
    if (kind === 2) {                                                                 // a curved Baroque gable over the middle bays
      const gw = bw * .58, gx = x + bw / 2, gh = bw * .72;
      const shape = () => {
        c.beginPath(); c.moveTo(gx - gw / 2, h);
        c.bezierCurveTo(gx - gw / 2 - gw * .06, h + gh * .3, gx - gw * .2, h + gh * .3, gx - gw * .21, h + gh * .56);
        c.lineTo(gx - gw * .21, h + gh * .8); c.lineTo(gx - gw * .27, h + gh * .8); c.lineTo(gx, h + gh); c.lineTo(gx + gw * .27, h + gh * .8); c.lineTo(gx + gw * .21, h + gh * .8);
        c.lineTo(gx + gw * .21, h + gh * .56); c.bezierCurveTo(gx + gw * .2, h + gh * .3, gx + gw / 2 + gw * .06, h + gh * .3, gx + gw / 2, h); c.closePath();
      };
      shape(); c.fillStyle = wall; c.fill();
      if (level >= 1) { shape(); c.strokeStyle = k.trim; c.lineWidth = level >= 2 ? 1.2 * u : .7; c.stroke(); }
      if (level >= 2) {
        const ww = sh * .36; c.fillStyle = k.trim; c.fillRect(gx - ww / 2 - 1, h + sh * .2 - 1, ww + 2, sh * .56 + 2); c.fillStyle = k.glass; c.fillRect(gx - ww / 2, h + sh * .2, ww, sh * .56);
        c.fillStyle = k.trim; c.beginPath(); c.arc(gx, h + gh * .68, sh * .14, 0, Math.PI * 2); c.fill(); c.fillStyle = k.glass; c.beginPath(); c.arc(gx, h + gh * .68, sh * .08, 0, Math.PI * 2); c.fill();
      }
      line(c, k.shade, Math.max(.7, .8 * u), gx, h + gh, gx, h + gh + 4 * u);
      top = Math.max(top, h + gh);
    }
  } else if (kind === 1) {                                                            // a plain front gable, coped in white
    const gh = bw * .64;
    poly(c, wall, x, h, x + bw, h, x + bw / 2, h + gh);
    c.fillStyle = dark; c.globalAlpha = .25; c.beginPath(); c.moveTo(x + bw / 2, h + gh); c.lineTo(x + bw, h); c.lineTo(x + bw * .82, h); c.closePath(); c.fill(); c.globalAlpha = 1;
    if (level >= 1) line(c, k.trim, level >= 2 ? 1.4 * u : .8, x - .6, h, x + bw / 2, h + gh, x + bw + .6, h);
    if (level >= 2) {
      const n = bw > 38 * u ? 2 : 1, ww = sh * .36;
      for (let i = 0; i < n; i++) { const wx = x + bw * (n === 1 ? .5 : .36 + i * .28); c.fillStyle = k.trim; c.fillRect(wx - ww / 2 - 1, h + sh * .24 - 1, ww + 2, sh * .5 + 2); c.fillStyle = r() < .2 ? WARM[2] : k.glass; c.fillRect(wx - ww / 2, h + sh * .24, ww, sh * .5); }
      c.fillStyle = k.trim; c.fillRect(x + bw / 2 - sh * .12, h + gh * .62, sh * .24, sh * .3);                    // the hoist's hatch
    }
    top = h + gh;
  } else if (kind === 3) {                                                            // a slate mansard, a row of dormers
    const rh = bw * .3;
    poly(c, k.slate, x - 1, h, x + bw + 1, h, x + bw - rh * .12, h + rh * .72, x + rh * .12, h + rh * .72);
    poly(c, mix(k.slate, k.lip, .12), x + rh * .12, h + rh * .72, x + bw - rh * .12, h + rh * .72, x + bw - rh * .7, h + rh, x + rh * .7, h + rh);
    if (level >= 1) for (let dx = x + sh * .7; dx < x + bw - sh * .5; dx += sh * .95) dormer(dx, h + rh * .1, sh * .44, sh * .5, false);
    top = h + rh;
  } else {                                                                            // a stepped gable, the old Dutch way
    const st = 4, sw = bw / (st * 2 + 1), sp = bw * .14;
    for (let i = 0; i < st; i++) { c.fillStyle = wall; c.fillRect(x + i * sw, h, bw - 2 * i * sw, (i + 1) * sp); if (level >= 2) { c.fillStyle = k.trim; c.globalAlpha = .8; c.fillRect(x + i * sw - .5, h + (i + 1) * sp - 1, sw + 1, 1.2); c.fillRect(x + bw - (i + 1) * sw - .5, h + (i + 1) * sp - 1, sw + 1, 1.2); c.globalAlpha = 1; } }
    c.fillStyle = wall; c.fillRect(x + st * sw, h, sw, (st + .6) * sp);
    if (level >= 2) { c.fillStyle = k.glass; c.fillRect(x + bw / 2 - sh * .16, h + sp * 1.2, sh * .32, sh * .5); }
    top = h + (st + .6) * sp;
  }
  if (level >= 2) { c.fillStyle = INK; c.globalAlpha = .4; c.fillRect(x - .4, -130, .8, h + 130); c.globalAlpha = 1; }   // the keyline where two fronts meet
  return top;
}

// ---- the copper-green city ----
// Vor Frelsers Kirke: the brick tower with its sandstone bands and gilt clock, the dark octagon, then four
// drums of the corkscrew with the gilt stair rail climbing across each, the gilt globe and the Christ
function vorFrelsers(c: Pen, k: Inks, x: number, s: number) {
  c.save(); c.translate(x, 0); c.scale(s, s);
  // the nave beside it: brick, tall round-headed windows, a slate hip
  c.fillStyle = k.brick; c.fillRect(18, -130, 130, 200);
  c.fillStyle = k.brickShade; c.globalAlpha = .5; c.fillRect(136, -130, 12, 200); c.globalAlpha = 1;
  for (const wx of [38, 72, 106]) { c.fillStyle = k.stone; c.globalAlpha = .6; c.beginPath(); c.moveTo(wx - 1.4, 20); c.lineTo(wx - 1.4, 50); c.arc(wx + 6, 50, 7.4, Math.PI, 0, true); c.lineTo(wx + 13.4, 20); c.fill(); c.globalAlpha = 1; c.fillStyle = k.glass; c.beginPath(); c.moveTo(wx, 21); c.lineTo(wx, 50); c.arc(wx + 6, 50, 6, Math.PI, 0, true); c.lineTo(wx + 12, 21); c.fill(); }
  c.fillStyle = k.stone; c.fillRect(16, 68, 134, 2.4);
  poly(c, k.slate, 16, 70, 150, 70, 136, 104, 30, 104);
  for (let y = 74; y < 104; y += 3.4) { c.fillStyle = k.shade; c.globalAlpha = .3; c.fillRect(16 + (y - 70) * .4, y, 134 - (y - 70) * .8, .7); } c.globalAlpha = 1;
  // the tower
  const T0 = 168;
  c.fillStyle = k.brick; c.fillRect(-23, -130, 46, T0 + 130);
  c.fillStyle = k.brickShade; c.globalAlpha = .55; c.fillRect(13, -130, 10, T0 + 130); c.globalAlpha = 1;
  c.fillStyle = k.stone; c.globalAlpha = .4; c.fillRect(-23, -130, 4, T0 + 130); c.fillRect(19, -130, 4, T0 + 130); c.globalAlpha = 1;   // the quoined corners
  for (let y = -120; y < T0; y += 4.2) { c.fillStyle = k.brickShade; c.globalAlpha = .18; c.fillRect(-19, y, 38, .7); } c.globalAlpha = 1;   // the brick's courses
  for (const yb of [56, 108]) { c.fillStyle = k.stone; c.fillRect(-25, yb, 50, 2.6); }
  for (const [y0, y1] of [[66, 98], [118, 142]] as const) {                          // arched windows in sandstone surrounds
    c.fillStyle = k.stone; c.globalAlpha = .7; c.beginPath(); c.moveTo(-7.4, y0 - 1.4); c.lineTo(-7.4, y1); c.arc(0, y1, 7.4, Math.PI, 0, true); c.lineTo(7.4, y0 - 1.4); c.fill(); c.globalAlpha = 1;
    c.fillStyle = k.glass; c.beginPath(); c.moveTo(-5.6, y0); c.lineTo(-5.6, y1); c.arc(0, y1, 5.6, Math.PI, 0, true); c.lineTo(5.6, y0); c.fill();
    c.fillStyle = k.stone; c.globalAlpha = .5; c.fillRect(-.4, y0, .8, y1 - y0 + 5); c.globalAlpha = 1;
  }
  c.fillStyle = k.gold; c.beginPath(); c.arc(-11, 156, 5, 0, Math.PI * 2); c.fill();                                     // the gilt clock
  c.fillStyle = k.black; c.beginPath(); c.arc(-11, 156, 3.4, 0, Math.PI * 2); c.fill();
  line(c, k.goldLit, .8, -11, 156, -11, 158.6); line(c, k.goldLit, .8, -11, 156, -9, 155);
  c.fillStyle = k.black; c.fillRect(-27, T0, 54, 5); c.fillStyle = k.blackLit; c.fillRect(-27, T0 + 4, 54, 1);
  for (const sx of [-23, 23]) { c.fillStyle = k.black; c.fillRect(sx - 2, T0 + 5, 4, 5); c.beginPath(); c.arc(sx, T0 + 12, 2.4, 0, Math.PI * 2); c.fill(); }   // the statues at the corners
  c.strokeStyle = INK; c.globalAlpha = .45; c.lineWidth = 1; c.strokeRect(-23, -130, 46, T0 + 130); c.globalAlpha = 1;   // the ink line
  // the octagon: black, gilt rims round its windows, gilt rings above them, a gilt balustrade
  const O0 = T0 + 5, OH = 40;
  c.fillStyle = k.black; c.fillRect(-18, O0, 36, OH);
  c.fillStyle = k.blackLit; c.fillRect(-18, O0, 7, OH); c.fillStyle = mix(k.black, '#000000', .3); c.fillRect(11, O0, 7, OH);
  for (const ox of [-6.5, 6.5]) {
    c.fillStyle = k.gold; c.beginPath(); c.moveTo(ox - 3.6, O0 + 5); c.lineTo(ox - 3.6, O0 + 20); c.arc(ox, O0 + 20, 3.6, Math.PI, 0, true); c.lineTo(ox + 3.6, O0 + 5); c.fill();
    c.fillStyle = k.glass; c.beginPath(); c.moveTo(ox - 2.4, O0 + 6); c.lineTo(ox - 2.4, O0 + 20); c.arc(ox, O0 + 20, 2.4, Math.PI, 0, true); c.lineTo(ox + 2.4, O0 + 6); c.fill();
    c.strokeStyle = k.gold; c.lineWidth = 1.2; c.beginPath(); c.ellipse(ox, O0 + 31, 2.6, 3.2, 0, 0, Math.PI * 2); c.stroke();
  }
  for (const gx of [-18, -11, 11, 18]) { c.fillStyle = k.gold; c.globalAlpha = .6; c.fillRect(gx - .5, O0, 1, OH); } c.globalAlpha = 1;
  c.fillStyle = k.black; c.fillRect(-21, O0 + OH, 42, 2.4);
  c.fillStyle = k.gold; c.fillRect(-20, O0 + OH + 2.4, 40, 1.2); for (let i = -19; i < 20; i += 2.4) c.fillRect(i, O0 + OH + 2.4, .8, 3.4); c.fillRect(-20, O0 + OH + 5.4, 40, 1);
  // the corkscrew: four drums, each a little narrower; the stair's gilt rail climbs across the front of each
  let y = O0 + OH + 6, w = 30;
  for (const dh of [27, 24, 21, 18]) {
    c.fillStyle = k.black; c.fillRect(-w / 2, y, w, dh);
    c.fillStyle = k.blackLit; c.fillRect(-w / 2, y, w * .22, dh); c.fillStyle = mix(k.black, '#000000', .3); c.fillRect(w * .3, y, w * .2, dh);
    const aw = w * .16;
    c.fillStyle = k.gold; c.beginPath(); c.moveTo(-aw - 1, y + dh * .2); c.lineTo(-aw - 1, y + dh * .62); c.arc(0, y + dh * .62, aw + 1, Math.PI, 0, true); c.lineTo(aw + 1, y + dh * .2); c.fill();
    c.fillStyle = k.glass; c.beginPath(); c.moveTo(-aw, y + dh * .22); c.lineTo(-aw, y + dh * .62); c.arc(0, y + dh * .62, aw, Math.PI, 0, true); c.lineTo(aw, y + dh * .22); c.fill();
    // the stair: a ledge standing out from the drum, its rail and posts in gold, rising left to right
    const xa = -w / 2 - 3, xb = w / 2 + 3, ya = y + 1.5, yb = y + dh - 1.5;
    poly(c, k.black, xa, ya - 1.6, xb, yb - 1.6, xb, yb + .4, xa, ya + .4);
    line(c, k.gold, 1.6, xa, ya, xb, yb); line(c, k.goldLit, .8, xa, ya + 3.4, xb, yb + 3.4);
    for (let i = 0; i <= 8; i++) { const q = i / 8; line(c, k.gold, .6, xa + (xb - xa) * q, ya + (yb - ya) * q, xa + (xb - xa) * q, ya + (yb - ya) * q + 3.4); }
    c.fillStyle = k.black; c.fillRect(-w / 2 - 1.4, y + dh - 1.6, w + 2.8, 1.6); c.fillStyle = k.gold; c.globalAlpha = .7; c.fillRect(-w / 2 - 1.4, y + dh - 2.2, w + 2.8, .6); c.globalAlpha = 1;
    y += dh; w -= 5;
  }
  // the gilt crown, the globe, the Christ with his banner
  c.fillStyle = k.gold; c.fillRect(-5, y, 10, 3); poly(c, k.gold, -4, y + 3, 4, y + 3, 2, y + 7, -2, y + 7);
  c.fillStyle = k.gold; c.beginPath(); c.arc(0, y + 14, 7.4, 0, Math.PI * 2); c.fill();
  c.fillStyle = k.goldLit; c.beginPath(); c.arc(-2.4, y + 15.6, 3.2, 0, Math.PI * 2); c.fill();
  c.strokeStyle = k.black; c.lineWidth = .7; c.beginPath(); c.arc(0, y + 14, 7.4, 0, Math.PI * 2); c.stroke();
  const fy = y + 21.4;
  poly(c, k.gold, -2.4, fy, 2.4, fy, 1.6, fy + 9, 2, fy + 11, -1.6, fy + 11, -1.4, fy + 9);                                // the figure
  c.fillStyle = k.gold; c.beginPath(); c.arc(0, fy + 12.6, 1.6, 0, Math.PI * 2); c.fill();
  line(c, k.gold, .8, 3.4, fy + 2, 3.4, fy + 19); line(c, k.gold, .7, 1.6, fy + 8, 3.4, fy + 10);
  poly(c, k.gold, 3.4, fy + 19, 10, fy + 17.4, 7.6, fy + 15.8, 10, fy + 14.4, 3.4, fy + 14);                              // the banner
  c.restore();
}
// Børsen: the long brick hall under a copper roof, Dutch gables breaking it, the green lantern, the four dragons'
// tails twisted into a spire, three crowns on its tip
function boersen(c: Pen, k: Inks, x: number, s: number, level: number) {
  c.save(); c.translate(x, 0); c.scale(s, s);
  const H = 58, RH = 34, half = 150;
  c.fillStyle = k.brick; c.fillRect(-half, -130, half * 2, H + 130);
  for (const yb of [6, 30, 54]) { c.fillStyle = k.stone; c.globalAlpha = .7; c.fillRect(-half, yb, half * 2, 1.6); } c.globalAlpha = 1;
  if (level >= 1) for (let wx = -half + 5; wx < half - 5; wx += 9.4) for (const wy of [12, 36]) { c.fillStyle = k.stone; c.globalAlpha = .6; c.fillRect(wx - .6, wy - .6, 5.2, 13.2); c.globalAlpha = 1; c.fillStyle = k.glass; c.fillRect(wx, wy, 4, 12); if ((wx * 7 + wy) % 11 < 1.2) { c.fillStyle = WARM[2]; c.globalAlpha = .8; c.fillRect(wx, wy, 4, 12); c.globalAlpha = 1; } }
  poly(c, k.copper, -half - 2, H, half + 2, H, half - RH * .4, H + RH, -half + RH * .4, H + RH);
  c.fillStyle = k.copperLit; c.globalAlpha = .4; c.fillRect(-half, H + 2, half * 2, 1.2); c.globalAlpha = 1;
  for (let i = -half; i < half; i += 6) { c.fillStyle = k.copperDark; c.globalAlpha = .4; c.fillRect(i, H, .8, RH * (1 - Math.abs(i) / half * .1)); } c.globalAlpha = 1;   // the copper's standing seams
  // the gables, four each side of the tower: scrolled brick steps banded in sandstone, an obelisk on top
  for (const gx of [-134, -100, -66, -32, 32, 66, 100, 134]) {
    c.save(); c.translate(gx, H - 2);
    poly(c, k.brick, -12, 0, 12, 0, 12, 18, 9, 22, 9, 32, 6, 36, 6, 44, 2.6, 47, -2.6, 47, -6, 44, -6, 36, -9, 32, -9, 22, -12, 18);
    c.fillStyle = k.brickShade; c.globalAlpha = .45; c.fillRect(4, 0, 8, 18); c.globalAlpha = 1;
    for (const yb of [18, 32, 44]) { c.fillStyle = k.stone; c.fillRect(-12 + (yb - 18) * .2, yb - 1, 24 - (yb - 18) * .4, 1.6); }
    c.fillStyle = k.stone; c.globalAlpha = .7; c.fillRect(-3.4, 6, 6.8, 11); c.globalAlpha = 1; c.fillStyle = k.glass; c.fillRect(-2.4, 7, 4.8, 9.4);
    poly(c, k.stone, -1.4, 47, 1.4, 47, 0, 55);
    c.restore();
  }
  // the tower: a square copper stage, an open arcade, then the dragons
  const B = H + RH - 6;
  c.fillStyle = k.copper; c.fillRect(-15, B, 30, 26); c.fillStyle = k.copperDark; c.fillRect(7, B, 8, 26);
  c.fillStyle = k.copperLit; c.fillRect(-17, B + 26, 34, 2.4);
  const A = B + 28;
  c.fillStyle = k.copperDark; c.fillRect(-13, A, 26, 24);
  for (const ax of [-10, -3.4, 3.2]) { c.fillStyle = k.copper; c.fillRect(ax - 1.4, A, 1.4, 24); c.fillStyle = mix(k.glass, k.lip, .15); c.beginPath(); c.moveTo(ax, A + 3); c.lineTo(ax, A + 15); c.arc(ax + 2.6, A + 15, 2.6, Math.PI, 0, true); c.lineTo(ax + 5.2, A + 3); c.fill(); }
  c.fillStyle = k.copper; c.fillRect(9.6, A, 3.4, 24);
  c.fillStyle = k.copperLit; c.fillRect(-15, A + 24, 30, 2.4);
  const D = A + 26, SH = 132;
  for (const sx of [-1, 1]) { poly(c, k.copperDark, sx * 4, D + 2, sx * 14, D - 1, sx * 17, D - 4, sx * 13, D - 2.4, sx * 8, D + 6); c.fillStyle = k.goldLit; c.fillRect(sx * 15 - .6, D - 3.4, 1.2, 1.2); }   // two of the dragons' heads, biting at the corners
  c.fillStyle = k.copper; c.beginPath(); c.moveTo(-9, D); c.lineTo(9, D); c.quadraticCurveTo(5, D + SH * .45, 0, D + SH); c.quadraticCurveTo(-5, D + SH * .45, -9, D); c.fill();
  c.save(); c.clip();
  c.fillStyle = k.copperDark; c.fillRect(2, D, 8, SH);
  for (let i = 0; i < 26; i++) {                                                     // the tails' twist, tightening toward the tip
    const q = i / 26, yy = D + SH * (1 - (1 - q) ** 1.4), hw = 9 * (1 - q * .95), pitch = 9 * (1 - q * .7);
    line(c, i % 2 ? k.copperDark : k.copperLit, 1.3 * (1 - q * .6), -hw - 1, yy, hw + 1, yy + pitch);
  }
  c.restore();
  line(c, k.shade, 1, 0, D + SH - 4, 0, D + SH + 26);
  for (const cy of [D + SH + 8, D + SH + 14, D + SH + 20]) { c.fillStyle = k.gold; c.fillRect(-2.4, cy, 4.8, 1.6); poly(c, k.gold, -2.4, cy + 1.6, -1.2, cy + 3.6, 0, cy + 1.6, 1.2, cy + 3.6, 2.4, cy + 1.6); }   // the three crowns
  c.restore();
}
// Frederik's Church, the Marble Church: the pale drum ringed with columns, the ribbed green dome with its
// dormers, gilt ribs, the lantern and its cupola, the cross
function marbleChurch(c: Pen, k: Inks, x: number, s: number) {
  c.save(); c.translate(x, 0); c.scale(s, s);
  const marble = mix(k.stone, '#f4f0ea', .3), mShade = mix(k.stoneShade, k.shade, .2);
  c.fillStyle = marble; c.fillRect(-74, -130, 148, 214);
  c.fillStyle = mShade; c.globalAlpha = .6; c.fillRect(40, -130, 34, 214); c.globalAlpha = .3; c.fillRect(-74, -130, 14, 214); c.globalAlpha = 1;
  for (let i = -66; i <= 66; i += 16.5) { c.fillStyle = mShade; c.globalAlpha = .55; c.fillRect(i - 1, 24, 3.4, 52); c.fillRect(i + 4, 24, 3.4, 52); c.globalAlpha = 1; }   // paired columns
  for (let i = -58; i < 60; i += 33) { c.fillStyle = k.glass; c.beginPath(); c.moveTo(i, 32); c.lineTo(i, 56); c.arc(i + 5, 56, 5, Math.PI, 0, true); c.lineTo(i + 10, 32); c.fill(); }
  c.fillStyle = marble; c.fillRect(-78, 76, 156, 4); c.fillStyle = mShade; c.fillRect(-78, 80, 156, 1.2);
  for (let i = -74; i < 74; i += 3.4) { c.fillStyle = marble; c.fillRect(i, 81, 1.6, 5); } c.fillStyle = marble; c.fillRect(-76, 86, 152, 2);   // the balustrade
  for (const sx of [-70, -42, 42, 70]) { c.fillStyle = marble; c.fillRect(sx - 1.4, 88, 2.8, 5); c.beginPath(); c.arc(sx, 94, 2, 0, Math.PI * 2); c.fill(); }   // its statues
  const D0 = 88, RX = 70, RY = 80;
  c.fillStyle = k.copper; c.beginPath(); c.ellipse(0, D0, RX, RY, 0, Math.PI, 0, true); c.fill();
  c.save(); c.beginPath(); c.ellipse(0, D0, RX, RY, 0, Math.PI, 0, true); c.clip();
  c.fillStyle = k.copperLit; c.globalAlpha = .6; c.beginPath(); c.ellipse(-26, D0, 28, RY * .92, 0, Math.PI, 0, true); c.fill(); c.globalAlpha = 1;
  c.fillStyle = k.copperDark; c.globalAlpha = .5; c.beginPath(); c.ellipse(46, D0, 34, RY, 0, Math.PI, 0, true); c.fill(); c.globalAlpha = 1;
  c.strokeStyle = k.gold; c.lineWidth = 1.1;
  for (const n of [-.86, -.58, -.3, 0, .3, .58, .86]) { c.beginPath(); c.moveTo(n * RX, D0); c.quadraticCurveTo(n * RX * .92, D0 + RY * .7, n * 14, D0 + RY - 3); c.stroke(); }   // the gilt ribs
  for (const n of [-.72, -.44, -.15, .15, .44, .72]) { const dx = n * RX * .86, dy = D0 + 14; c.fillStyle = marble; c.beginPath(); c.arc(dx, dy, 4.6, 0, Math.PI * 2); c.fill(); c.fillStyle = k.glass; c.beginPath(); c.arc(dx, dy, 2.8, 0, Math.PI * 2); c.fill(); }   // the round dormers at its foot
  for (const n of [-.5, 0, .5]) { const dx = n * RX * .6, dy = D0 + 46; c.fillStyle = k.copperDark; c.fillRect(dx - 3, dy, 6, 6); poly(c, k.copperDark, dx - 4, dy + 6, dx + 4, dy + 6, dx, dy + 9); }
  c.restore();
  const L = D0 + RY - 4;
  c.fillStyle = k.copperDark; c.fillRect(-16, L, 32, 3);
  c.fillStyle = k.copper; c.fillRect(-12, L + 3, 24, 22);
  for (let i = -10; i < 11; i += 5) { c.fillStyle = k.glass; c.fillRect(i, L + 6, 2.6, 13); }
  c.fillStyle = k.copperLit; c.fillRect(-12, L + 3, 3, 22);
  c.fillStyle = k.gold; c.fillRect(-14, L + 25, 28, 1.6);
  c.fillStyle = k.copper; c.beginPath(); c.ellipse(0, L + 26.6, 12, 14, 0, Math.PI, 0, true); c.fill();
  c.fillStyle = k.copperLit; c.beginPath(); c.ellipse(-4, L + 26.6, 4, 12, 0, Math.PI, 0, true); c.fill();
  line(c, k.shade, 1.4, 0, L + 38, 0, L + 62); line(c, k.gold, 1.2, -5, L + 54, 5, L + 54);
  c.fillStyle = k.gold; c.beginPath(); c.arc(0, L + 44, 2, 0, Math.PI * 2); c.fill();
  c.restore();
}
// Christiansborg: the palace's granite front under its copper roofs, and the tower: a stone shaft, the copper
// belfry stages with their arches, the spire with three crowns
function christiansborg(c: Pen, k: Inks, x: number, s: number, r: () => number) {
  c.save(); c.translate(x, 0); c.scale(s, s);
  const granite = mix(k.stone, '#a89c94', .35), gShade = k.stoneShade, roof = mix(k.copperDark, '#5a3a3e', .35);
  for (const [x0, x1, h] of [[-190, -70, 92], [-70, 70, 74], [70, 190, 92]] as const) {
    c.fillStyle = granite; c.fillRect(x0, -130, x1 - x0, h + 130);
    c.fillStyle = gShade; c.globalAlpha = .4; c.fillRect(x1 - 10, -130, 10, h + 130); c.globalAlpha = 1;
    for (let wy = 10; wy < h - 12; wy += 20) for (let wx = x0 + 6; wx < x1 - 8; wx += 11) { c.fillStyle = k.glass; c.fillRect(wx, wy, 4.4, 11); if (r() < .12) { c.fillStyle = WARM[2]; c.globalAlpha = .7; c.fillRect(wx, wy, 4.4, 11); c.globalAlpha = 1; } }
    c.fillStyle = k.stone; c.fillRect(x0 - 2, h - 2, x1 - x0 + 4, 3);
    const rh = x1 - x0 > 130 ? 30 : 38;
    poly(c, roof, x0, h + 1, x1, h + 1, x1 - rh * .9, h + rh, x0 + rh * .9, h + rh);
    for (let dx = x0 + rh; dx < x1 - rh; dx += 14) { c.fillStyle = granite; c.fillRect(dx, h + 3, 5, 7); }
  }
  // the tower
  c.fillStyle = granite; c.fillRect(-19, -130, 38, 186 + 130);
  c.fillStyle = gShade; c.globalAlpha = .45; c.fillRect(9, -130, 10, 316); c.globalAlpha = 1;
  for (const yb of [92, 124, 156]) { c.fillStyle = k.stone; c.fillRect(-21, yb, 42, 2.4); }
  for (const wy of [100, 132]) { c.fillStyle = k.glass; c.beginPath(); c.moveTo(-4, wy); c.lineTo(-4, wy + 14); c.arc(0, wy + 14, 4, Math.PI, 0, true); c.lineTo(4, wy); c.fill(); }
  c.fillStyle = k.gold; c.beginPath(); c.arc(0, 168, 5, 0, Math.PI * 2); c.fill(); c.fillStyle = k.shade; c.beginPath(); c.arc(0, 168, 3.4, 0, Math.PI * 2); c.fill();
  c.fillStyle = k.stone; c.fillRect(-23, 184, 46, 4);
  const B = 188;
  c.fillStyle = k.copper; c.fillRect(-16, B, 32, 30);                                // the belfry, arched openings
  c.fillStyle = k.copperDark; c.fillRect(8, B, 8, 30); c.fillStyle = k.copperLit; c.fillRect(-16, B, 4, 30);
  for (const ax of [-8, 2]) { c.fillStyle = k.black; c.beginPath(); c.moveTo(ax, B + 4); c.lineTo(ax, B + 18); c.arc(ax + 3, B + 18, 3, Math.PI, 0, true); c.lineTo(ax + 6, B + 4); c.fill(); }
  c.fillStyle = k.copperDark; c.fillRect(-19, B + 30, 38, 3);
  c.fillStyle = k.copper; c.beginPath(); c.moveTo(-16, B + 33); c.quadraticCurveTo(-16, B + 46, -8, B + 50); c.lineTo(8, B + 50); c.quadraticCurveTo(16, B + 46, 16, B + 33); c.fill();   // the bell roof
  c.fillStyle = k.copperLit; c.globalAlpha = .7; c.beginPath(); c.moveTo(-13, B + 34); c.quadraticCurveTo(-13, B + 45, -7, B + 48); c.lineTo(-4, B + 48); c.quadraticCurveTo(-9, B + 44, -8, B + 34); c.fill(); c.globalAlpha = 1;
  const Lt = B + 50;
  c.fillStyle = k.copper; c.fillRect(-8, Lt, 16, 18);
  for (const ax of [-5, 1]) { c.fillStyle = k.black; c.fillRect(ax, Lt + 3, 3.6, 11); }
  c.fillStyle = k.copperDark; c.fillRect(-10, Lt + 18, 20, 2.4);
  poly(c, k.copper, -7, Lt + 20.4, 7, Lt + 20.4, 0, Lt + 60);
  poly(c, k.copperLit, -7, Lt + 20.4, -1, Lt + 20.4, 0, Lt + 60);
  for (const [cy, cw] of [[Lt + 30, 5.4], [Lt + 40, 4.2], [Lt + 49, 3.2]] as const) { c.fillStyle = k.gold; c.fillRect(-cw, cy, cw * 2, 1.4); poly(c, k.gold, -cw, cy + 1.4, -cw * .5, cy + 3.6, 0, cy + 1.4, cw * .5, cy + 3.6, cw, cy + 1.4); }   // the three crowns
  line(c, k.shade, 1, 0, Lt + 58, 0, Lt + 72); poly(c, k.gold, 0, Lt + 70, 7, Lt + 68.6, 0, Lt + 67);
  c.restore();
}
// the City Hall tower, far off: slender brick, a gallery, the green spire
function cityHall(c: Pen, k: Inks, x: number, s: number) {
  c.save(); c.translate(x, 0); c.scale(s, s);
  c.fillStyle = mix(k.face, '#a8544a', .22); c.fillRect(-10, -130, 20, 230 + 130);
  c.fillStyle = k.shade; c.globalAlpha = .3; c.fillRect(4, -130, 6, 360); c.globalAlpha = 1;
  c.fillStyle = k.rib; c.fillRect(-13, 226, 26, 4); c.fillRect(-11, 230, 22, 12);
  poly(c, k.copper, -10, 242, 10, 242, 4, 266, 2, 300, -2, 300, -4, 266);
  line(c, k.shade, .9, 0, 300, 0, 316);
  c.restore();
}
// Nikolaj's spire, far off: a brick tower and the tall green needle with its little lantern
function nikolaj(c: Pen, k: Inks, x: number, s: number) {
  c.save(); c.translate(x, 0); c.scale(s, s);
  c.fillStyle = mix(k.face, '#8e3b2d', .18); c.fillRect(-12, -130, 24, 140 + 130);
  c.fillStyle = k.copper; c.fillRect(-9, 140, 18, 16); poly(c, k.copper, -10, 156, 10, 156, 3, 176, 4, 184, -4, 184, -3, 176);
  poly(c, k.copper, -4, 184, 4, 184, 0, 262); line(c, k.shade, .8, 0, 262, 0, 274);
  c.restore();
}
// the Round Tower, far off: the broad brick drum and its little observatory
function roundTower(c: Pen, k: Inks, x: number, s: number) {
  c.save(); c.translate(x, 0); c.scale(s, s);
  c.fillStyle = mix(k.face, '#8e3b2d', .16); c.fillRect(-20, -130, 40, 112 + 130);
  c.fillStyle = k.rib; c.fillRect(-21, 110, 42, 2.4); for (let i = -20; i < 21; i += 4) c.fillRect(i, 112, 1, 5); c.fillRect(-21, 117, 42, 1.2);
  c.fillStyle = k.shade; c.fillRect(-6, 112, 12, 8); c.beginPath(); c.ellipse(0, 120, 7, 7, 0, Math.PI, 0, true); c.fill();
  c.restore();
}
function turbine(c: Pen, x: number, h: number, a: number, col: string, u: number) {
  line(c, col, 1.2 * u, x, -20, x, h);
  for (let k = 0; k < 3; k++) { const t = a + k * 2.094; line(c, col, .9 * u, x, h, x + Math.cos(t) * 20 * u, h + Math.sin(t) * 20 * u); }
}

// ---- one plate ----
export function drawCopenhagen(c: Pen, L: number, level: number, r: () => number, kit: Kit) {
  const ink = kit.colors[level], sw = L - 2 * OV, X = (f: number) => OV + f * sw, F = (x: number) => (x - OV) / sw;
  const narrow = sw < 760, u = narrow ? .82 : Math.max(.7, Math.min(1.1, sw / 1150));
  const k = inks(ink, level);
  const at = (d: number, p: number) => (narrow ? p : d);
  // a terrace of townhouses wall to wall; `edgeLift` raises the sides so the middle stays open for him;
  // `skip` keeps landmarks clear; `keep` picks which stretches get houses at all
  const row = (hMin: number, hVar: number, edgeLift: number, wMin: number, wVar: number, skip: [number, number][], o: () => HouseOpts, keep?: (e: number, f: number) => boolean) => {
    for (let x = -30; x < L + 40;) {
      const bw = (wMin + r() * wVar) * u, f = F(x), f1 = F(x + bw);
      const blocked = skip.find(([a, b]) => f1 > a && f < b);
      if (blocked) { x = X(blocked[1]) + 1; continue; }
      const e = Math.min(1, Math.abs(((f + f1) / 2 - .5) / .5));
      if (keep && !keep(e, (f + f1) / 2)) { x += bw; continue; }
      townhouse(c, k, x, bw, (hMin + r() * hVar + e * e * edgeLift) * u, level, r, u, o());
      x += bw - .4;
    }
  };
  if (level === 0) {
    // the far roofs and the spires over them, and Middelgrunden's turbines out on the Sound
    row(34, 30, 10, 16, 18, [], () => ({}));
    cityHall(c, k, X(at(.52, .4)), (narrow ? .78 : .92) * u);
    if (!narrow) { nikolaj(c, k, X(.6), .9 * u); roundTower(c, k, X(.27), .9 * u); }
    for (const f of narrow ? [.08, .7] : [.08, .36, .7, .78]) { const sx = X(f); c.fillStyle = k.copper; poly(c, k.copper, sx - 4 * u, 60 * u, sx + 4 * u, 60 * u, sx, (110 + r() * 60) * u); c.fillStyle = ink[0]; c.fillRect(sx - 5 * u, -130, 10 * u, 60 * u + 130); }
    if (!narrow) for (let i = 0; i < 5; i++) turbine(c, X(.88 + i * .03), (96 + i * 5) * u, i * .7 + .3, mix(ink[1], ink[0], .3), u);
  } else if (level === 1) {
    // Børsen on the left, the Marble Church's dome left of the middle, Christiansborg's tower at the right
    const mc = at(.42, -1), cb = at(.9, -1), ms = .88 * u, cs = .92 * u;
    row(46, 26, 34, 20, 18, [[mc - 80 * ms / sw, mc + 80 * ms / sw], [cb - 200 * cs / sw, cb + 200 * cs / sw]], () => ({ lit: .1 }));
    if (!narrow) { marbleChurch(c, k, X(mc), ms); christiansborg(c, k, X(cb), cs, r); }
  } else if (level === 2) {
    // Vor Frelsers Kirke at the right, its nave tucked behind the houses; Nyhavn's own colours begin here
    // Børsen to the left (on a phone half behind the near houses, its spire clear)
    const vf = at(.66, .8), vs = (narrow ? .95 : .9) * u, bo = at(.29, .24), bs = (narrow ? .56 : .74) * u;
    row(54, 30, 64, 26, 22, [[vf - 26 * vs / sw, vf + 150 * vs / sw], [bo - 152 * bs / sw, bo + 152 * bs / sw]], () => ({ lit: .12 }));
    vorFrelsers(c, k, X(vf), vs);
    boersen(c, k, X(bo), bs, level);
    // the houses in front of the nave, low enough that the tower stands clear
    for (let x = X(vf) + 26 * vs; x < X(vf) + 150 * vs;) { const bw = (26 + r() * 18) * u; townhouse(c, k, x, bw, (44 + r() * 14) * u, level, r, u, { lit: .12, roof: 0 }); x += bw - .4; }
  } else {
    // Nyhavn up close at both edges: tall, narrow, wall to wall, cafés at the quay; the middle left open
    row(narrow ? 84 : 70, 26, narrow ? 96 : 76, 38, 26, [], () => ({ cafe: true, lit: .14 }), (e) => e > (narrow ? .56 : .6));
  }
}

// ---- the foot of the frame: the Nyhavn quay and canal, its wooden boats, masts and reflections ----
// Screen space here (y grows down); B is where the near houses stand (the quay runs under them).
function bicycle(c: Pen, x: number, y: number, s: number, col: string, basket: boolean) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = INK; c.lineWidth = .8;
  for (const wx of [-5.4, 5.4]) { c.beginPath(); c.arc(wx, -3.4, 3.4, 0, Math.PI * 2); c.stroke(); }
  c.strokeStyle = col; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-5.4, -3.4); c.lineTo(-1.6, -3.4); c.lineTo(-3, -8.6); c.moveTo(-1.6, -3.4); c.lineTo(3.6, -8.4); c.lineTo(-3, -8.6); c.moveTo(3.6, -8.4); c.lineTo(5.4, -3.4); c.stroke();
  c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.moveTo(3.6, -8.4); c.lineTo(3.2, -10.4); c.lineTo(5.2, -10.6); c.moveTo(-4.4, -9.4); c.lineTo(-1.8, -9.4); c.stroke();
  if (basket) { c.fillStyle = '#7a5a3e'; c.fillRect(4.4, -10.4, 3.6, 2.6); }
  c.restore();
}
function lampPost(c: Pen, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  line(c, INK, 1.4, 0, 0, 0, -26); c.fillStyle = INK; c.fillRect(-1.8, -1.6, 3.6, 1.6);
  c.save(); c.shadowColor = '#FFB86C'; c.shadowBlur = 12 * s; c.fillStyle = '#ffe2b0'; c.fillRect(-2.6, -32.4, 5.2, 6.4); c.restore();
  poly(c, INK, -3.6, -32.4, 3.6, -32.4, 0, -36); c.fillStyle = INK; c.fillRect(-3, -26.6, 6, 1);
  c.fillStyle = INK; c.fillRect(-.4, -32.4, .8, 6.4);
  c.restore();
}
function umbrella(c: Pen, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(255,217,160,.3)'; c.fillRect(-6.4, -8.6, 12.8, 8);                                  // the café's light under it
  line(c, '#3c416e', .8, 0, 0, 0, -11);
  poly(c, '#d9d2ea', -8, -9.6, 8, -9.6, 1.2, -13.6, -1.2, -13.6); poly(c, '#b4abd6', 0, -9.6, 8, -9.6, 1.2, -13.6);
  for (const sx of [-8, -4, 0, 4]) poly(c, '#b4abd6', sx, -9.6, sx + 4, -9.6, sx + 2, -8.6);
  c.restore();
}
// one of the old wooden ships moored along the quay: a tarred hull with its painted strakes, the deckhouse,
// one or two masts with the sails furled on their booms and yards, the stays, a Dannebrog at the stern
function ship(c: Pen, x: number, yb: number, len: number, s: number, mastH: number, two: boolean, hull: string, strake: string, t: number, k: number, rigging: boolean) {
  const bob = Math.sin(t * 1.1 + k * 1.7) * .7 * s, y = yb + bob, hh = 8.6 * s, x0 = x - len / 2, x1 = x + len / 2;
  const deck = (q: number) => y - hh - (1 - Math.sin(q * Math.PI)) * 3.4 * s - (q > .9 ? (q - .9) * 14 * s : 0);
  // its reflection, broken by the water
  for (let yy = yb + 1.5; yy < yb + hh * 2.4; yy += 1.8 * s) { const q = (yy - yb) / (hh * 2.4); c.fillStyle = hull; c.globalAlpha = .34 * (1 - q); c.fillRect(x0 + 3 * s + Math.sin(t * 1.6 + yy * .5) * 1.6 * s, yy, len - 6 * s, .9 * s); }
  c.globalAlpha = 1;
  // the hull: stern on the left, the bow raked forward on the right
  c.beginPath(); c.moveTo(x0, deck(0)); for (let i = 1; i <= 12; i++) { const q = i / 12; c.lineTo(x0 + q * len, deck(q)); }
  c.lineTo(x1 - 7 * s, y); c.lineTo(x0 + 4 * s, y); c.closePath(); c.fillStyle = hull; c.fill();
  c.strokeStyle = strake; c.lineWidth = 1.6 * s; c.beginPath(); for (let i = 0; i <= 12; i++) { const q = i / 12; c[i ? 'lineTo' : 'moveTo'](x0 + q * len - q * 2 * s, deck(q) + 2 * s); } c.stroke();   // the painted strake
  c.fillStyle = '#b5523a'; c.fillRect(x0 + 4 * s, y - 1.6 * s, len - 11 * s, 1.6 * s);                         // the boot-top
  c.strokeStyle = INK; c.lineWidth = .8; c.beginPath(); c.moveTo(x0, deck(0)); for (let i = 1; i <= 12; i++) { const q = i / 12; c.lineTo(x0 + q * len, deck(q)); } c.lineTo(x1 - 7 * s, y); c.lineTo(x0 + 4 * s, y); c.closePath(); c.stroke();
  // the deckhouse, a lit porthole or two
  const dx = x0 + len * .22, dw = len * .2, dy = deck(.3);
  c.fillStyle = '#e6dcc6'; c.fillRect(dx, dy - 4.6 * s, dw, 4.6 * s); c.fillStyle = '#7a5a3e'; c.fillRect(dx - .6 * s, dy - 5.6 * s, dw + 1.2 * s, 1.2 * s);
  for (let i = 0; i < 2; i++) { c.fillStyle = '#ffd9a0'; c.globalAlpha = .9; c.fillRect(dx + dw * (.2 + i * .4), dy - 3.4 * s, dw * .2, 2 * s); } c.globalAlpha = 1;
  if (!rigging) return;
  // the bowsprit, the masts, booms with the sails furled on them, a yard on the foremast, the stays
  const bx = x1 + 18 * s, by = deck(1) - 6 * s;
  line(c, INK, 1.1 * s, x1 - 2 * s, deck(1), bx, by);
  const masts = two ? [.36, .64] : [.5];
  let prevTop: [number, number] | null = null;
  masts.forEach((m, i) => {
    const mx = x0 + len * m, mh = mastH * (two && i === 0 ? .88 : 1) + bob, top = deck(m) - mh;
    line(c, INK, 1.5 * s, mx, deck(m), mx, top + mh * .18); line(c, INK, .9 * s, mx, top + mh * .18, mx, top);
    const by0 = deck(m) - 9 * s, bl = len * (i === masts.length - 1 ? .34 : .26);
    line(c, '#e8dcc4', 2.6 * s, mx - 1, by0 - 1, mx - bl, by0 + 1.5 * s); line(c, INK, .7, mx, by0, mx - bl, by0 + 2.5 * s);   // boom and furled sail
    line(c, INK, .9 * s, mx, deck(m) - mh * .5, mx - bl * .62, deck(m) - mh * .64);                                    // the gaff, peaked up
    if (i === 0 && two) { line(c, INK, 1 * s, mx - 9 * s, top + mh * .3, mx + 9 * s, top + mh * .3); line(c, '#e8dcc4', 1.6 * s, mx - 8 * s, top + mh * .3 + 1.2 * s, mx + 8 * s, top + mh * .3 + 1.2 * s); }
    c.globalAlpha = .55; line(c, INK, .55, mx, top + 1, i === masts.length - 1 ? bx : x1 - 4 * s, i === masts.length - 1 ? by : deck(1)); line(c, INK, .55, mx, top + mh * .2, x0 + 2 * s, deck(0) - 2 * s);
    if (prevTop) line(c, INK, .5, prevTop[0], prevTop[1], mx, top + mh * .25);
    c.globalAlpha = 1; prevTop = [mx, top + 2];
    const fl = Math.sin(t * 3 + k + i) * 1.2 * s;                                                                     // a long red-and-white pennant
    poly(c, '#d23a3a', mx, top, mx + 12 * s, top + 1.4 * s + fl, mx, top + 2.6 * s);
    // the mast's reflection, wavering
    c.strokeStyle = INK; c.globalAlpha = .3; c.lineWidth = 1.1 * s; c.beginPath(); c.moveTo(mx, yb + 2); for (let yy = 2; yy < Math.min(mh * .6, 60 * s); yy += 3) c.lineTo(mx + Math.sin(t * 1.8 + yy * .4) * 1.4 * s, yb + yy); c.stroke(); c.globalAlpha = 1;
  });
  // the Dannebrog at the stern
  const fx = x0 - 1 * s, fy = deck(0) - 12 * s, fl = Math.sin(t * 2.4 + k) * .8 * s;
  line(c, INK, .8 * s, x0 + 1.5 * s, deck(0), fx, fy);
  poly(c, '#d23a3a', fx, fy, fx - 9 * s, fy + fl, fx - 9 * s, fy + 6 * s + fl, fx, fy + 6 * s);
  c.fillStyle = '#f6f1ff'; c.fillRect(fx - 9 * s, fy + 2.4 * s + fl * .5, 9 * s, 1.2 * s); c.fillRect(fx - 3.6 * s, fy + fl * .3, 1.2 * s, 6 * s);
}
// a canal tour boat working along the canal: long, low, a glass roof, people under it
function tourBoat(c: Pen, x: number, y: number, s: number, t: number) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const L = 70;
  c.fillStyle = 'rgba(232,226,255,.16)'; for (let i = 0; i < 4; i++) c.fillRect(-L / 2 - 14 - i * 12, 1 + i * 1.4, 12, .9);   // its wake
  c.fillStyle = 'rgba(20,23,48,.45)'; c.fillRect(-L / 2 + 2, 1.5, L - 4, 3);
  poly(c, '#24305c', -L / 2, -5, L / 2 - 4, -5, L / 2 + 3, -8, L / 2, 0, -L / 2 + 2, 0);
  c.fillStyle = '#e9e4f6'; c.fillRect(-L / 2, -6.4, L - 4, 1.4);
  c.fillStyle = 'rgba(186,206,240,.55)'; c.beginPath(); c.moveTo(-L / 2 + 6, -6.4); c.lineTo(-L / 2 + 8, -12); c.lineTo(L / 2 - 12, -12); c.lineTo(L / 2 - 6, -6.4); c.fill();   // the glass roof
  c.fillStyle = 'rgba(26,28,48,.5)'; for (let px = -L / 2 + 10; px < L / 2 - 14; px += 4.6) { c.beginPath(); c.arc(px, -8.4, 1.3, 0, Math.PI * 2); c.fill(); }   // the people
  c.strokeStyle = '#2b2f52'; c.lineWidth = .7; for (let px = -L / 2 + 8; px < L / 2 - 10; px += 9) { c.beginPath(); c.moveTo(px, -6.4); c.lineTo(px, -12); c.stroke(); }
  c.fillStyle = '#d23a3a'; c.fillRect(-L / 2 - 1, -13, .8, 7); c.fillRect(-L / 2 - 6, -13, 5, 3.4); c.fillStyle = '#f6f1ff'; c.fillRect(-L / 2 - 6, -11.8, 5, .8); c.fillRect(-L / 2 - 3.6, -13, .8, 3.4);
  c.restore();
  void t;
}
export function drawCopenhagenGround(c: Pen, w: number, B: number, t: number, seed: number) {
  if (B > 992) return;
  const a0 = c.globalAlpha, r = random(431 + seed);
  const narrow = w < 760, u = narrow ? .82 : Math.max(.7, Math.min(1.1, w / 1150));
  const y0 = B + 1, qh = 13 * u, ye = y0 + qh, yw = ye + 4 * u;
  // the canal
  const g = c.createLinearGradient(0, yw, 0, Math.max(yw + 120, 1000)); g.addColorStop(0, '#4d5088'); g.addColorStop(.25, '#353a6a'); g.addColorStop(1, '#171a34');
  c.fillStyle = g; c.fillRect(0, yw, w + 1, 1000 - yw + 60);
  // the houses' colours in the water, broken into dashes that shiver
  const depth = 64 * u;
  for (let x = -6, i = 0; x < w + 6; i++) {
    const cw = (9 + r() * 9) * u, col = mix(NYHAVN[Math.floor(r() * NYHAVN.length)], '#3c416e', .42), ph = r() * 6;
    c.fillStyle = col;
    for (let yy = yw + 1, j = 0; yy < yw + depth; yy += 2.6 * u, j++) {
      const q = (yy - yw) / depth, off = Math.sin(t * 1.3 + j * .9 + ph) * 2.2 * u * (.4 + q);
      c.globalAlpha = a0 * .85 * (1 - q) * (1 - q * .3);
      c.fillRect(x + off, yy, cw * (.55 + .4 * Math.sin(j * 1.7 + ph + t * .6)), 1.3 * u);
    }
    if (r() < .3) { c.fillStyle = WARM[Math.floor(r() * 4)]; c.globalAlpha = a0 * (.35 + .25 * Math.sin(t * 1.7 + ph)); c.fillRect(x + cw * .5 + Math.sin(t * .9 + ph) * 1.5 * u, yw + 2 * u + r() * 20 * u, 2.2 * u, 3.4 * u); }
    if (r() < .5) { c.fillStyle = '#f2ecff'; c.globalAlpha = a0 * .4; c.fillRect(x + cw * .3 + Math.sin(t + ph) * u, yw + 4 * u + r() * 14 * u, cw * .3, .9 * u); }   // a window's white frame, caught
    x += cw;
  }
  c.globalAlpha = a0;
  c.fillStyle = 'rgba(214,208,238,.22)'; for (let i = 0; i < w / 40; i++) { const x = r() * w, yy = yw + depth + r() * 80 * u, ph = r() * 6; c.globalAlpha = a0 * (.3 + .3 * Math.sin(t * 1.1 + ph)); c.fillRect(x + Math.sin(t * .6 + ph) * 4, yy, (8 + r() * 18) * u, .9); }   // the sky's glints further out
  c.globalAlpha = a0;
  // the quay: cobbles in the houses' shadow, the granite kerb, the timber bulwark and its piles
  c.fillStyle = '#3a3656'; c.fillRect(0, y0, w + 1, qh);
  c.fillStyle = 'rgba(15,17,29,.35)'; c.fillRect(0, y0, w + 1, 3 * u);
  c.fillStyle = 'rgba(200,190,232,.16)';
  for (let yy = y0 + 3.6 * u, j = 0; yy < ye - 2 * u; yy += 2.4 * u, j++) for (let x = (j % 2) * 2 * u; x < w; x += 4 * u) c.fillRect(x, yy, 2.6 * u, 1.1 * u);
  c.fillStyle = '#a8a0c8'; c.fillRect(0, ye - 1.8 * u, w + 1, 1.8 * u);
  c.fillStyle = '#1e2140'; c.fillRect(0, ye, w + 1, yw - ye);
  for (let x = (w * .03) % 26; x < w; x += 26 * u) { c.fillStyle = '#2b2440'; c.fillRect(x, ye - 3.4 * u, 2.6 * u, yw - ye + 6 * u); c.fillStyle = 'rgba(232,220,196,.3)'; c.fillRect(x, ye - 3.4 * u, 2.6 * u, .8); }
  // the ships along the quay; tall rigs toward the edges, a low motor launch in the middle so he stays clear
  const ships = narrow ? [[.14, 96], [.86, 104]] : [[.06, 120], [.2, 104], [.34, 90], [.66, 96], [.8, 118], [.95, 104]];
  ships.forEach(([f, L0], i) => {
    const cx = f * w, centre = Math.abs(f - .5) < (narrow ? .3 : .2);
    const hull = ['#1d1a24', '#22403a', '#1e2a50', '#4a2228', '#1d1a24'][i % 5], strake = ['#e6dcc6', '#d9a640', '#f2ecf6', '#d9a640', '#c2453c'][i % 5];
    ship(c, cx, yw + (6 + (i % 2) * 5) * u, L0 * u, u, (centre ? 64 : 132 + (i * 37) % 44) * u, L0 > 100, hull, strake, t, i, true);
  });
  // a tour boat comes up the canal
  const span = w + 220, bx = ((t * 16 + w * .3) % span) - 110;
  tourBoat(c, bx, yw + (narrow ? 34 : 30) * u, (narrow ? .9 : 1.1) * u, t);
  // on the quay: café umbrellas at the edges, bicycles, the lamps
  const qy = y0 + qh * .72;
  for (let x = 6 * u; x < w; x += (narrow ? 70 : 54) * u) {
    const f = x / w, e = Math.abs(f - .5) * 2;
    if (e > .55) umbrella(c, x + r() * 10 * u, qy, u * (narrow ? .95 : 1.15));
  }
  const bikeCols = ['#1a1c30', '#1a1c30', '#3f5d8a', '#c2453c', '#2f6a52', '#e3b04b', '#d9d2ee'];
  for (let x = 20 * u; x < w - 10; x += (narrow ? 60 : 42) * u) {
    const n = 1 + Math.floor(r() * 3);
    for (let j = 0; j < n; j++) bicycle(c, x + j * 5.6 * u, qy + 1.5 * u, u * 1.1, bikeCols[Math.floor(r() * bikeCols.length)], r() < .4);
  }
  for (let f = narrow ? .1 : .08; f < 1; f += narrow ? .4 : .21) lampPost(c, f * w, qy + 2 * u, u * 1.05);
}
