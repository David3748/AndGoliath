// New York, painted in the atlas's four ink plates (0 = farthest, palest; 3 = nearest, darkest).
// Local units: x across the plate, +y up the screen once the atlas is flipped (roofs point to +y).
// The plate is the screen width plus 112 units of overscan on each side.
type Pen = CanvasRenderingContext2D;
export interface Kit {
  tower: (c: Pen, x: number, w: number, h: number, layer: number, seed: number) => void;
  colors: string[][];
}
const OV = 112;
const WARM = ['#F1FA8C', '#FFB86C', '#ffd9a0', '#ffe9b8'];
const gauss = (x: number, m: number, s: number) => Math.exp(-(((x - m) / s) ** 2));

function poly(c: Pen, fill: string, ...p: number[]) { c.fillStyle = fill; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
function line(c: Pen, col: string, w: number, ...p: number[]) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }

// ---- the three towers you'd know from the river ----
function oneWTC(c: Pen, x: number, s: number, ink: string[]) {
  const [face, shade, rib, lip] = ink;
  c.save(); c.translate(x, 0); c.scale(s, s);
  c.fillStyle = shade; c.fillRect(-40, -130, 80, 190);                      // the podium cube
  for (let y = -110; y < 58; y += 9) { c.fillStyle = rib; c.globalAlpha = .45; c.fillRect(-38, y, 76, 1.4); } c.globalAlpha = 1;
  // the tapering prism: square at the base, a square turned 45° at the top, so its faces are tall triangles
  const b = 58, top = 330, tw = 22;
  poly(c, face, -40, b, 40, b, tw, top, -tw, top);
  poly(c, lip, -40, b, 40, b, 0, top);                                      // the lit triangle facing the river
  poly(c, rib, -40, b, 0, top, -tw, top);                                   // the turned faces, in two tones
  poly(c, shade, 40, b, tw, top, 0, top);
  for (let y = b + 10; y < top; y += 10) { const k = (y - b) / (top - b), hw = 40 - (40 - tw) * k; c.fillStyle = shade; c.globalAlpha = .35; c.fillRect(-hw, y, hw * 2, 1); } c.globalAlpha = 1;
  c.fillStyle = shade; c.fillRect(-tw, top, tw * 2, 6); c.fillStyle = lip; c.fillRect(-tw + 3, top + 6, tw * 2 - 6, 4);
  line(c, shade, 2.6, 0, top + 10, 0, top + 92); line(c, lip, 1, 0, top + 10, 0, top + 92);   // the mast, with its rings
  for (const yy of [top + 34, top + 58]) { c.fillStyle = shade; c.fillRect(-5, yy, 10, 2.4); }
  c.fillStyle = '#FF79C6'; c.fillRect(-1.4, top + 90, 2.8, 2.8);
  c.restore();
}

function chrysler(c: Pen, x: number, s: number, ink: string[]) {
  const [face, shade, rib, lip] = ink;
  c.save(); c.translate(x, 0); c.scale(s, s);
  // shaft with setbacks
  c.fillStyle = face; c.fillRect(-46, -130, 92, 270); c.fillStyle = shade; c.fillRect(24, -130, 22, 270);
  for (let i = -40; i < 24; i += 7) { c.fillStyle = rib; c.fillRect(i, -130, 1.8, 270); }
  c.fillStyle = face; c.fillRect(-34, 140, 68, 36); c.fillStyle = shade; c.fillRect(18, 140, 16, 36);
  c.fillStyle = lip; c.fillRect(-46, 138, 92, 3); c.fillRect(-34, 174, 68, 3);
  // the eagle gargoyles at the corners of the setback
  for (const sx of [-1, 1]) poly(c, lip, sx * 34, 174, sx * 46, 178, sx * 34, 180);
  // the crown: seven terraced sunburst arches, each pierced with triangular windows (lit)
  const arches = 7, cy0 = 177, ch = 112;
  for (let j = 0; j < arches; j++) {
    const k = j / arches, hw = 32 * (1 - k * .82), y0 = cy0 + k * ch * .82, rise = 22 * (1 - k * .5);
    c.fillStyle = j % 2 ? '#b9b3dd' : '#d6d0ee';
    c.beginPath(); c.moveTo(-hw, y0); c.lineTo(-hw, y0 + 3); c.ellipse(0, y0 + 3, hw, rise, 0, Math.PI, 0, true); c.lineTo(hw, y0); c.closePath(); c.fill();
    c.strokeStyle = shade; c.lineWidth = 1; c.stroke();
    const n = Math.max(2, Math.round(hw / 7));
    for (let q = 0; q < n; q++) {
      const a = Math.PI * (q + .5) / n, rx = Math.cos(a) * hw * .74, ry = y0 + 3 + Math.sin(a) * rise * .62;
      poly(c, '#FFB86C', rx - 2, ry - 2.2, rx + 2, ry - 2.2, rx, ry + 3.5);
    }
  }
  line(c, '#d6d0ee', 2.4, 0, cy0 + ch * .9, 0, cy0 + ch + 74);   // the needle
  c.fillStyle = '#F1FA8C'; c.globalAlpha = .7; c.fillRect(-1, cy0 + ch + 72, 2, 2); c.globalAlpha = 1;
  c.restore();
}

function empireState(c: Pen, x: number, s: number, ink: string[], lit: string) {
  const [face, shade, rib, lip] = ink;
  c.save(); c.translate(x, 0); c.scale(s, s);
  const block = (x0: number, y0: number, w: number, h: number) => {
    c.fillStyle = face; c.fillRect(x0, y0, w, h);
    c.fillStyle = shade; c.fillRect(x0 + w * .68, y0, w * .32, h);
    for (let i = x0 + 4; i < x0 + w * .66; i += 5.2) { c.fillStyle = rib; c.fillRect(i, y0 + 1, 1.6, h - 2); }
    c.fillStyle = lip; c.fillRect(x0, y0 + h - 2, w, 2);
  };
  block(-70, -130, 140, 140);     // the five-storey base and the wide lower tower
  block(-58, 10, 116, 30);
  block(-44, 40, 88, 170);        // the long shaft
  block(-36, 210, 72, 18);
  block(-30, 228, 60, 14);
  block(-24, 242, 48, 12);
  // lit windows up the shaft
  for (let y = 50; y < 205; y += 6) for (let i = -40; i < 18; i += 5.2) if (Math.sin(i * 12.9 + y * 7.1) > .72) { c.fillStyle = WARM[(i * 7 + y) & 3]; c.fillRect(i + 1.8, y, 1.8, 2.2); }
  // the crown, floodlit in the night's colour, and the mooring mast
  c.save(); c.shadowColor = lit; c.shadowBlur = 16;
  c.fillStyle = lit; c.fillRect(-20, 254, 40, 16); c.fillRect(-14, 270, 28, 10);
  c.restore();
  for (let i = -18; i < 20; i += 5) { c.fillStyle = shade; c.fillRect(i, 254, 1.6, 16); }
  c.fillStyle = lip; c.fillRect(-11, 280, 22, 4); c.fillStyle = face; c.fillRect(-9, 284, 18, 18);
  c.fillStyle = lit; c.fillRect(-9, 290, 18, 3);
  c.fillStyle = lip; c.fillRect(-6, 302, 12, 10); c.fillStyle = face; c.fillRect(-4, 312, 8, 8);
  line(c, shade, 2.6, 0, 320, 0, 372); line(c, lip, .9, 0, 320, 0, 372);
  c.fillStyle = '#FF79C6'; c.fillRect(-1.3, 370, 2.6, 2.6);
  c.restore();
}

// ---- the bridge and the river under it ----
function brooklynBridge(c: Pen, xa: number, xb: number, s: number, ink: string[]) {
  const [face, shade, rib, lip] = ink;
  const deck = 74 * s, top = 196 * s, tw = 30 * s;
  // the cables first, so the stone towers sit over them
  const cable = '#d6d0ee';
  const sag = deck + 14 * s, mid = (xa + xb) / 2;
  const cy = (x: number) => { const u = (x - mid) / ((xb - xa) / 2); return sag + (top - 8 * s - sag) * u * u; };
  c.globalAlpha = .8;
  for (let x = xa + 6 * s; x < xb - 6 * s; x += 7 * s) line(c, cable, .8, x, deck, x, cy(x));                       // suspenders
  for (const [x0, dir] of [[xa, 1], [xb, -1]] as const) {                                                               // the diagonal stays: the web
    for (let i = 1; i <= 7; i++) line(c, cable, .7, x0, top - 10 * s, x0 + dir * i * 14 * s, deck + 2);
    for (let i = 1; i <= 5; i++) line(c, cable, .6, x0, top - 10 * s, x0 - dir * i * 14 * s, deck + 2);
  }
  c.globalAlpha = 1;
  c.beginPath(); c.moveTo(xa, top - 8 * s); for (let x = xa; x <= xb; x += 6) c.lineTo(x, cy(x)); c.lineTo(xb, top - 8 * s);
  c.strokeStyle = cable; c.lineWidth = 1.6 * s; c.stroke();
  for (const [x0, dir] of [[xa, -1], [xb, 1]] as const) {   // the side spans down to the anchorages
    c.beginPath(); c.moveTo(x0, top - 8 * s); c.quadraticCurveTo(x0 + dir * 60 * s, deck + 30 * s, x0 + dir * 110 * s, deck + 4); c.stroke();
  }
  // the deck and its lamps
  c.fillStyle = shade; c.fillRect(Math.min(xa, xb) - 140 * s, deck - 6 * s, Math.abs(xb - xa) + 280 * s, 7 * s);
  c.fillStyle = lip; c.fillRect(Math.min(xa, xb) - 140 * s, deck, Math.abs(xb - xa) + 280 * s, 1.4);
  for (let x = xa - 130 * s; x < xb + 130 * s; x += 11 * s) { c.fillStyle = '#F1FA8C'; c.globalAlpha = .85; c.fillRect(x, deck + 1.5, 1.6, 1.6); } c.globalAlpha = 1;
  // the granite towers, each with its two pointed Gothic arches
  for (const x0 of [xa, xb]) {
    c.fillStyle = lip; c.fillRect(x0 - tw / 2, -10, tw, top + 4 * s + 10);
    c.fillStyle = face; c.fillRect(x0 + tw * .22, -10, tw * .28, top + 4 * s + 10);
    c.fillStyle = rib; for (let yy = 10; yy < top - 30 * s; yy += 9 * s) c.fillRect(x0 - tw / 2, yy, tw * .72, 1);
    c.fillStyle = lip; c.fillRect(x0 - tw / 2 - 2 * s, top - 2 * s, tw + 4 * s, 4 * s); c.fillRect(x0 - tw / 2 - 1, top - 24 * s, tw + 2, 2 * s);
    for (const ax of [-.24, .24]) {
      const cx = x0 + ax * tw, aw = tw * .15, a0 = deck - 6 * s, a1 = top - 62 * s;
      c.fillStyle = '#1e2140'; c.beginPath(); c.moveTo(cx - aw, a0); c.lineTo(cx - aw, a1); c.quadraticCurveTo(cx - aw, a1 + 12 * s, cx, a1 + 20 * s); c.quadraticCurveTo(cx + aw, a1 + 12 * s, cx + aw, a1); c.lineTo(cx + aw, a0); c.fill();
    }
  }
}

function river(c: Pen, x0: number, x1: number, y1: number, seed: number) {
  const g = c.createLinearGradient(0, 0, 0, y1); g.addColorStop(0, '#24284a'); g.addColorStop(1, '#3d4272');
  c.fillStyle = g; c.fillRect(x0, -10, x1 - x0, y1 + 10);
  let s = seed; const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < (x1 - x0) / 5; i++) {             // the skyline's lights, smeared on the water
    const x = x0 + r() * (x1 - x0), y = r() * y1, len = 4 + r() * 16;
    c.fillStyle = r() < .3 ? '#FF79C6' : WARM[Math.floor(r() * 3)]; c.globalAlpha = .18 + r() * .35;
    c.fillRect(x, y, len, .9);
  }
  c.globalAlpha = .5; c.fillStyle = '#9d93c9'; c.fillRect(x0, y1 - 1, x1 - x0, 1.2); c.globalAlpha = 1;
}

// ---- the near roofs: tenements and brownstones, water towers, fire escapes, stoops, shopfronts ----
// What the street below needs to know about the near block, in street units (layer x minus the overscan):
// where each shop throws its light, and where the block ends at the corner.
export interface Shop { x: number; w: number; col: string; lit: boolean }
export const NY_STREET: { shops: Shop[]; corners: number[]; L: number } = { shops: [], corners: [], L: 0 };
export const nyUnit = (sw: number) => (sw < 760 ? .8 : Math.max(.66, Math.min(1.12, sw / 1150)));
const IRON = '#0F111D', MOON = '#a49fd6';

function waterTower(c: Pen, x: number, y: number, s: number, rim: string) {
  const steel = '#161931', wood = '#4a3247', woodL = '#6b4a63', woodD = '#2a1d2e', hoop = '#8a87bd', roof = '#2b2f55', roofD = '#181b36';
  c.save(); c.translate(x, y); c.scale(s, s);
  c.lineCap = 'round';
  // the steel stand: four legs, two tiers of cross-bracing, a grated platform
  for (const lx of [-8, -3, 3, 8]) line(c, steel, 1.3, lx, -.5, lx * .92, 13);
  for (const [y0, y1] of [[0, 6.5], [6.5, 13]]) { line(c, steel, .55, -8, y0, 8 * .92, y1); line(c, steel, .55, 8, y0, -8 * .92, y1); }
  line(c, steel, .8, -8, 6.5, 8, 6.5);
  c.fillStyle = steel; c.fillRect(-11, 12.6, 22, 2);
  line(c, MOON, .45, -11, 14.6, 11, 14.6);
  // the tank: cedar staves, slightly tapered, bound with steel hoops
  const t0 = 14.6, t1 = 34, b = 9.8, tp = 9.2;
  poly(c, wood, -b, t0, b, t0, tp, t1, -tp, t1);
  poly(c, woodD, b * .38, t0, b, t0, tp, t1, tp * .38, t1);
  poly(c, woodL, -b, t0, -b * .62, t0, -tp * .62, t1, -tp, t1);
  c.globalAlpha = .4; for (let sx = -b + 1.6; sx < b; sx += 1.6) line(c, woodD, .3, sx, t0, sx * tp / b, t1); c.globalAlpha = 1;
  for (const hy of [16.5, 19.6, 22.8, 26.2, 29.8, 32.8]) { const hw = b - (b - tp) * (hy - t0) / (t1 - t0); line(c, IRON, .9, -hw, hy - .45, hw, hy - .45); line(c, hoop, .45, -hw, hy, hw * .3, hy); }
  // the conical roof, its hatch and finial
  poly(c, roof, -10.6, t1, 10.6, t1, 0, 43.5); poly(c, roofD, 0, t1, 10.6, t1, 0, 43.5);
  c.fillStyle = roofD; c.fillRect(-4.5, 36.5, 3, 2.2);
  line(c, IRON, .9, 0, 43, 0, 46.5); c.fillStyle = IRON; c.beginPath(); c.arc(0, 47, 1, 0, 7); c.fill();
  // the ladder up its side
  line(c, steel, .5, -12.2, 12.6, -10.6, 36); line(c, steel, .5, -10.8, 12.6, -9.2, 36);
  for (let ly = 14; ly < 35; ly += 1.6) line(c, steel, .35, -12.2 + (ly - 12.6) * .068, ly, -10.8 + (ly - 12.6) * .068, ly);
  // ink and the city's rim light down the far side
  c.strokeStyle = IRON; c.lineWidth = .7; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-b, t0); c.lineTo(b, t0); c.lineTo(tp, t1); c.lineTo(10.6, t1); c.lineTo(0, 43.5); c.lineTo(-10.6, t1); c.lineTo(-tp, t1); c.closePath(); c.stroke();
  line(c, rim, .8, b - .2, t0 + .5, tp - .2, t1 - .4, 10.2, t1 + .2, .4, 43);
  c.restore();
}

const SIGNS = ['DELI', 'PIZZA', 'BAR', '24 HR', 'GROCERY', 'DINER', 'COFFEE', 'BAGELS', 'NAILS', 'CLEANERS', 'LIQUORS', 'HARDWARE', 'LAUNDROMAT', 'BODEGA'];
const AWNING = ['#a8323f', '#24604a', '#26346e', '#b8552c', '#5a2a66'];
function shopfront(c: Pen, x: number, bw: number, u: number, r: () => number) {
  const H = 19 * u, g0 = 1.4 * u, g1 = 11 * u;
  c.fillStyle = '#161830'; c.fillRect(x, -2, bw, H + 2);
  const q = r(), closed = q < .18;
  let col = '#ffd59a';
  if (closed) {
    // a roll-down gate, ribbed, tagged
    c.fillStyle = '#4b4f7c'; c.fillRect(x + 1.5 * u, g0, bw - 3 * u, H - 5 * u - g0);
    c.globalAlpha = .55; for (let y = g0 + 1; y < H - 5 * u; y += 1.15 * u) { c.fillStyle = IRON; c.fillRect(x + 1.5 * u, y, bw - 3 * u, .45); } c.globalAlpha = 1;
    for (let k = 0; k < 3; k++) {
      const tx = x + 4 * u + r() * (bw - 14 * u), ty = g0 + 2 * u + r() * 6 * u;
      c.globalAlpha = .6; c.fillStyle = ['#FF79C6', '#8BE9FD', '#50FA7B', '#F1FA8C'][Math.floor(r() * 4)];
      c.beginPath(); c.ellipse(tx, ty, (3 + r() * 4) * u, (1.1 + r()) * u, (r() - .5) * .4, 0, 7); c.fill(); c.globalAlpha = 1;
    }
    NY_STREET.shops.push({ x: x - OV, w: bw, col: '#8b86c0', lit: false });
  } else {
    const cool = q > .78;
    col = cool ? '#bff0ff' : q > .66 ? '#ffc0e4' : WARM[2 + Math.floor(r() * 2)];
    const gl = c.createLinearGradient(0, g0, 0, g1);
    gl.addColorStop(0, cool ? '#7fd7ee' : '#f0a65e'); gl.addColorStop(1, col);
    c.fillStyle = gl; c.fillRect(x + 1.5 * u, g0, bw - 3 * u, g1 - g0);
    // what's inside: shelves of stock, a counter, someone at it
    for (const sy of [3.6, 6.4, 9]) { c.globalAlpha = .4; c.fillStyle = '#2a1d2e'; c.fillRect(x + 3 * u, sy * u, bw * .55, .55 * u); c.globalAlpha = 1;
      for (let gx = x + 3.4 * u; gx < x + 3 * u + bw * .55; gx += 1.3 * u) if (r() < .7) { c.fillStyle = ['#FF79C6', '#8BE9FD', '#F1FA8C', '#FF5555', '#50FA7B', '#ffffff'][Math.floor(r() * 6)]; c.globalAlpha = .55; c.fillRect(gx, sy * u + .55 * u, .8 * u, 1.1 * u); }
      c.globalAlpha = 1; }
    if (r() < .6) { const px = x + bw * (.55 + r() * .25); c.fillStyle = '#20172a'; c.beginPath(); c.ellipse(px, 8.2 * u, 1.1 * u, 1.25 * u, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(px - 2.4 * u, g0); c.quadraticCurveTo(px - 2.4 * u, 6.8 * u, px, 6.9 * u); c.quadraticCurveTo(px + 2.4 * u, 6.8 * u, px + 2.4 * u, g0); c.fill(); }
    // mullions and the door
    const dx = x + (r() < .5 ? 2 * u : bw - 8 * u);
    c.fillStyle = 'rgba(15,17,29,.55)'; c.fillRect(dx, g0, 6 * u, g1 - g0);
    c.fillStyle = col; c.globalAlpha = .55; c.fillRect(dx + 1 * u, g0 + 1 * u, 4 * u, g1 - g0 - 2.4 * u); c.globalAlpha = 1;
    for (let mx = x + 1.5 * u; mx <= x + bw - 1.5 * u; mx += Math.max(7 * u, (bw - 3 * u) / Math.max(1, Math.round((bw - 3 * u) / (10 * u))))) { c.fillStyle = IRON; c.fillRect(mx - .4 * u, g0, .8 * u, g1 - g0); }
    c.fillStyle = IRON; c.fillRect(x + 1.5 * u, g0 - .8 * u, bw - 3 * u, .9 * u);
    // the awning, its slope lit from the street, its scalloped valance, its shadow on the glass
    const aw = AWNING[Math.floor(r() * AWNING.length)], striped = r() < .45;
    const sh = c.createLinearGradient(0, g1, 0, g1 - 3.5 * u); sh.addColorStop(0, 'rgba(15,17,29,.6)'); sh.addColorStop(1, 'rgba(15,17,29,0)');
    c.fillStyle = sh; c.fillRect(x + 1.5 * u, g1 - 3.5 * u, bw - 3 * u, 3.5 * u);
    const a0 = g1 - .4 * u, a1 = g1 + 3.4 * u;
    poly(c, aw, x + .5 * u, a0, x + bw - .5 * u, a0, x + bw - 1.6 * u, a1, x + 1.6 * u, a1);
    if (striped) for (let sx = x + 1 * u, k = 0; sx < x + bw - 2 * u; sx += 2.4 * u, k++) if (k % 2) { c.fillStyle = '#e9e2f6'; c.globalAlpha = .8; c.fillRect(sx, a0 + 1.4 * u, 2.4 * u, a1 - a0 - 1.4 * u); c.globalAlpha = 1; }
    c.fillStyle = 'rgba(255,214,160,.28)'; c.fillRect(x + 1.6 * u, a0 + 2.6 * u, bw - 3.2 * u, .9 * u);
    c.fillStyle = aw; for (let sx = x + .5 * u; sx < x + bw - .5 * u; sx += 2.2 * u) { c.beginPath(); c.arc(sx + 1.1 * u, a0, 1.1 * u, Math.PI, 0); c.fill(); }
    c.strokeStyle = IRON; c.lineWidth = .7; c.beginPath(); c.moveTo(x + .5 * u, a0); c.lineTo(x + bw - .5 * u, a0); c.lineTo(x + bw - 1.6 * u, a1); c.lineTo(x + 1.6 * u, a1); c.closePath(); c.stroke();
    NY_STREET.shops.push({ x: x - OV, w: bw, col, lit: true });
  }
  // the sign band over it all, lettered in neon or in paint
  const s0 = H - 4.6 * u;
  c.fillStyle = '#1a1d33'; c.fillRect(x + .5 * u, s0, bw - 1 * u, 4.4 * u);
  c.fillStyle = '#3c416e'; c.fillRect(x, H - .4 * u, bw, 1.6 * u);
  c.font = `700 ${(3 * u).toFixed(2)}px Inter, "Arial Narrow", Arial, sans-serif`;
  let word = SIGNS[Math.floor(r() * SIGNS.length)];
  if (c.measureText(word).width > bw - 6 * u) word = ['BAR', 'DELI', '24 HR'][Math.floor(r() * 3)];
  if (c.measureText(word).width <= bw - 4 * u) {
    const neon = closed ? '#8b86c0' : ['#FF79C6', '#8BE9FD', '#F1FA8C', '#FFB86C', '#ff6b6b'][Math.floor(r() * 5)];
    c.save(); c.translate(x + bw / 2, s0 + 2.2 * u); c.scale(1, -1); c.textAlign = 'center'; c.textBaseline = 'middle';
    if (!closed) { c.shadowColor = neon; c.shadowBlur = 6; }
    c.fillStyle = neon; c.fillText(word, 0, .2 * u); c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.55)'; if (!closed) c.fillText(word, 0, .2 * u);
    c.restore();
  }
}

function tenement(c: Pen, x: number, bw: number, h: number, r: () => number, brownstone: boolean, u: number) {
  const brick = brownstone ? '#33243d' : ['#2a2140', '#262447', '#2d2238'][Math.floor(r() * 3)];
  const rim = r() < .5 ? '#FF79C6' : '#8BE9FD';
  c.fillStyle = brick; c.fillRect(x, -130, bw, h + 130);
  // brick coursing, a shaded return on the right, the city's neon catching the left edge
  c.globalAlpha = .13; c.fillStyle = IRON; for (let y = 21 * u; y < h - 6 * u; y += 2.6 * u) c.fillRect(x, y, bw, .5); c.globalAlpha = 1;
  c.fillStyle = '#141730'; c.globalAlpha = .55; c.fillRect(x + bw - 4.5 * u, -130, 4.5 * u, h + 130); c.globalAlpha = 1;
  c.fillStyle = rim; c.globalAlpha = .5; c.fillRect(x, 20 * u, 1.1, h - 24 * u); c.globalAlpha = 1;
  // the cornice: a lit lip, a band of dentils, brackets under it
  const ch = h - 5 * u;
  c.fillStyle = '#3c416e'; c.fillRect(x - 2.5 * u, ch, bw + 5 * u, 4.2 * u);
  c.fillStyle = '#5d6092'; c.fillRect(x - 2.5 * u, h - 1.2 * u, bw + 5 * u, 1.2 * u);
  c.fillStyle = '#141730'; c.fillRect(x - 2.5 * u, ch - 1.6 * u, bw + 5 * u, 1.6 * u);
  for (let dx = x - 1.5 * u; dx < x + bw + 2 * u; dx += 2.2 * u) { c.fillStyle = '#2a2e51'; c.fillRect(dx, ch - 1.4 * u, 1.1 * u, 1.2 * u); }
  const nb = Math.max(2, Math.round(bw / (14 * u)));
  for (let k = 0; k <= nb; k++) { const bx = x + (bw - 2 * u) * k / nb; poly(c, '#2a2e51', bx, ch - 1.6 * u, bx + 2 * u, ch - 1.6 * u, bx + 1.6 * u, ch - 5.5 * u, bx + .4 * u, ch - 5.5 * u); }
  c.fillStyle = rim; c.globalAlpha = .7; c.fillRect(x - 2.5 * u, h - .5, bw + 5 * u, .9); c.globalAlpha = 1;
  // windows: tall sashes in lintels and sills; some lit, with blinds, curtains, a lamp, an air conditioner
  const cols = Math.max(2, Math.round(bw / (14 * u))), cw = bw / cols, rh = 15 * u;
  const floors: number[] = [];
  for (let y = h - 14 * u; y > (brownstone ? 16 * u : 33 * u); y -= rh) floors.push(y);
  for (const y of floors) for (let j = 0; j < cols; j++) {
    const q = r(), wx = x + j * cw + cw * .27, ww = cw * .46, wh = 9 * u, y0 = y - wh;
    if (q < .26) {
      const lit = q < .2 ? WARM[Math.floor(r() * 4)] : q < .23 ? '#8BE9FD' : '#ffb3dd';
      const gl = c.createLinearGradient(0, y0, 0, y); gl.addColorStop(0, lit); gl.addColorStop(1, '#ffefd0');
      c.fillStyle = gl; c.fillRect(wx, y0, ww, wh);
      const shade = r();
      if (shade < .45) { c.fillStyle = 'rgba(160,96,70,.55)'; c.fillRect(wx, y - wh * (.2 + r() * .45), ww, wh * .2 + 1); }
      else if (shade < .75) { c.fillStyle = 'rgba(120,40,70,.55)'; poly(c, 'rgba(120,40,70,.55)', wx, y, wx + ww * .32, y, wx, y0); poly(c, 'rgba(120,40,70,.55)', wx + ww, y, wx + ww * .68, y, wx + ww, y0); }
      if (r() < .25) { c.fillStyle = 'rgba(30,20,40,.7)'; c.beginPath(); c.ellipse(wx + ww * (.3 + r() * .4), y0 + 3.4 * u, 1 * u, 1.2 * u, 0, 0, 7); c.fill(); c.fillRect(wx + ww * .2, y0, ww * .6, 2.4 * u); }
    } else {
      c.fillStyle = '#10122a'; c.fillRect(wx, y0, ww, wh);
      poly(c, 'rgba(164,159,214,.13)', wx, y0 + wh * .35, wx + ww, y0 + wh * .75, wx + ww, y0 + wh * .95, wx, y0 + wh * .55);
    }
    c.fillStyle = IRON; c.fillRect(wx, y0 + wh * .5 - .3, ww, .7);                                  // the meeting rail of the sash
    c.fillStyle = '#3c416e'; c.fillRect(wx - 1, y + .2 * u, ww + 2, 1.5 * u);                           // lintel
    c.fillStyle = '#4a4f80'; c.fillRect(wx - .8, y0 - 1.1 * u, ww + 1.6, 1 * u);                       // sill
    if (r() < .14) { const ax = wx + ww * .15, aww = ww * .7; c.fillStyle = '#8d8ab5'; c.fillRect(ax, y0 + .2 * u, aww, 3 * u); c.fillStyle = '#5d6092'; c.fillRect(ax + aww * .55, y0 + .2 * u, aww * .45, 3 * u); c.fillStyle = IRON; for (let gx = ax + .8; gx < ax + aww * .5; gx += 1.3) c.fillRect(gx, y0 + .6 * u, .45, 2.2 * u); c.strokeStyle = IRON; c.lineWidth = .5; c.strokeRect(ax, y0 + .2 * u, aww, 3 * u); }
  }
  // the fire escape: grated landings, railed and balustered, stairs zig-zagging between, a drop ladder below
  if (!brownstone && floors.length > 1 && r() < .85) {
    const fx0 = x + cw * (cols > 3 ? 1 : .12) - 2, fx1 = Math.min(x + bw - 3, fx0 + cw * Math.min(2, cols - .25) + 4);
    c.lineCap = 'butt';
    floors.forEach((y, i) => {
      const py = y - 10 * u;
      c.fillStyle = IRON; c.fillRect(fx0, py - 1.2 * u, fx1 - fx0, 1.4 * u);
      c.globalAlpha = .6; for (let gx = fx0 + 1; gx < fx1; gx += 1.4 * u) { c.fillStyle = MOON; c.fillRect(gx, py - .9 * u, .4, .9 * u); } c.globalAlpha = 1;
      for (let bx = fx0; bx <= fx1 + .1; bx += 1.8 * u) line(c, IRON, .45, bx, py, bx, py + 5 * u);
      line(c, IRON, 1.1, fx0, py + 5 * u, fx1, py + 5 * u); line(c, IRON, .6, fx0, py + 2.6 * u, fx1, py + 2.6 * u);
      line(c, MOON, .55, fx0, py + 5.4 * u, fx1, py + 5.4 * u);
      line(c, IRON, .9, fx0, py - 1.2 * u, fx0, py + 5 * u); line(c, IRON, .9, fx1, py - 1.2 * u, fx1, py + 5 * u);
      // brackets back to the wall
      line(c, IRON, .6, fx0 + 1, py - 1.2 * u, fx0 + 4 * u, py - 4.5 * u); line(c, IRON, .6, fx1 - 1, py - 1.2 * u, fx1 - 4 * u, py - 4.5 * u);
      const below = floors[i + 1];
      if (below !== undefined) {
        const ny = below - 10 * u, a = i % 2 ? fx0 + 2 : fx1 - 2, b = i % 2 ? fx0 + (fx1 - fx0) * .55 : fx1 - (fx1 - fx0) * .55;
        line(c, IRON, 1.6, a, py - 1.2 * u, b, ny);
        const n = Math.max(4, Math.round((py - ny) / (1.8 * u)));
        for (let k = 1; k < n; k++) { const f = k / n, tx = a + (b - a) * f, ty = py - 1.2 * u + (ny - py + 1.2 * u) * f; line(c, MOON, .45, tx - 1.1 * u, ty, tx + 1.1 * u, ty); }
        line(c, MOON, .5, a, py + 3 * u, b, ny + 4.2 * u);
      } else {
        const lx = fx0 + (fx1 - fx0) * (i % 2 ? .25 : .7);
        line(c, IRON, .6, lx, py - 1.2 * u, lx, py - 13 * u); line(c, IRON, .6, lx + 2.6 * u, py - 1.2 * u, lx + 2.6 * u, py - 13 * u);
        for (let ly = py - 2.6 * u; ly > py - 13 * u; ly -= 1.7 * u) line(c, MOON, .45, lx, ly, lx + 2.6 * u, ly);
      }
    });
  }
  // the street floor: a shopfront under a tenement; a brownstone's stoop climbing to its door
  if (brownstone) {
    const dx = x + bw * .22, sw = 10 * u, sh = 18 * u;
    c.fillStyle = '#1a1424'; c.fillRect(dx, sh, 9 * u, 13 * u);
    c.fillStyle = '#FFB86C'; c.globalAlpha = .85; c.fillRect(dx + 1, sh + 13 * u, 7 * u, 2 * u); c.globalAlpha = 1;
    c.fillStyle = '#3a2a44'; c.fillRect(dx - 1.5 * u, sh + 15 * u, 12 * u, 1.4 * u);
    for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#3d2c45' : '#45324d'; c.fillRect(dx - 2 + i * sw / 6 * 2.2, sh - (i + 1) * sh / 6, 13 * u, sh / 6); c.fillStyle = '#5a4466'; c.fillRect(dx - 2 + i * sw / 6 * 2.2, sh - i * sh / 6 - .6, 13 * u, .6); }
    line(c, IRON, 1, dx - 1, sh + 6 * u, dx + sw * 2.2 + 2, 4 * u, dx + sw * 2.2 + 2, 0);
    for (let k = 0; k < 7; k++) { const f = k / 6; line(c, IRON, .4, dx - 1 + (sw * 2.2 + 3) * f, sh + 6 * u - (sh + 2 * u) * f, dx - 1 + (sw * 2.2 + 3) * f, sh + 2 * u - (sh + 2 * u) * f); }
    c.fillStyle = '#FFB86C'; c.globalAlpha = .7; c.fillRect(x + bw * .62, 2 * u, bw * .22, 6 * u); c.globalAlpha = 1;   // the lit garden-level window
    NY_STREET.shops.push({ x: x + bw * .62 - OV, w: bw * .22, col: '#FFB86C', lit: true });
  } else shopfront(c, x, bw, u, r);
  return { h, rim };
}

// the city's lights coming on: windows lit only where there's already building to light
function lightsOn(c: Pen, L: number, level: number, r: () => number) {
  c.globalCompositeOperation = 'source-atop';
  const n = Math.floor(L * (level === 0 ? .5 : 1.1));
  for (let i = 0; i < n; i++) {
    const x = r() * L, y = r() * 380;
    c.fillStyle = r() < .12 ? '#FF79C6' : WARM[Math.floor(r() * 4)];
    c.globalAlpha = level === 0 ? .35 : .75;
    c.fillRect(x, y, level === 0 ? 1.4 : 1.8, level === 0 ? 1.4 : 2.1);
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}

// ---- one plate ----
export function drawNewYork(c: Pen, L: number, level: number, r: () => number, kit: Kit) {
  const sw = L - 2 * OV, X = (f: number) => OV + f * sw;
  const narrow = sw < 760, u = nyUnit(sw);
  const ink = kit.colors[level];
  // Manhattan's two humps seen from the river: Downtown on the left, Midtown right of centre
  const hump = (f: number) => gauss(f, narrow ? .16 : .17, .1) * .95 + gauss(f, narrow ? .52 : .6, .17);
  const F = (x: number) => (x - OV) / sw;
  if (level === 0) {
    for (let x = -30; x < L + 40;) {
      const bw = (9 + r() * 20) * Math.max(.8, u), f = F(x);
      const ht = 110 + hump(f) * (150 + r() * 90) + r() * 40;
      kit.tower(c, x, bw, ht, 0, Math.floor(r() * 1e8));
      if (r() < .12) line(c, ink[1], 1.3, x, ht, x, ht + 14 + r() * 26);
      x += bw * (.55 + r() * .3);
    }
    lightsOn(c, L, 0, r);
    // a pencil tower on Billionaires' Row, all grid
    const px = X(narrow ? .62 : .5), ph = 360 * Math.max(.9, u);
    c.fillStyle = ink[0]; c.fillRect(px - 8, -130, 16, ph + 130);
    for (let y = 0; y < ph; y += 9) { c.fillStyle = ink[1]; c.fillRect(px - 8, y, 16, 2); }
    line(c, ink[1], 1.2, px, -130, px, ph);
  } else if (level === 1) {
    for (let x = -30; x < L + 40;) {
      const bw = (14 + r() * 26) * u, f = F(x);
      const ht = (70 + hump(f) * (120 + r() * 70) + r() * 40) * Math.max(.85, u);
      kit.tower(c, x, bw, ht, 1, Math.floor(r() * 1e8));
      x += bw * (.7 + r() * .35);
    }
    lightsOn(c, L, 1, r);
    chrysler(c, X(narrow ? .84 : .66), (narrow ? .78 : .9) * u, ink);
  } else if (level === 2) {
    // mid-height Midtown blocks on the left, then the East River and the bridge on the right
    const riverAt = X(narrow ? .58 : .62);
    for (let x = -30; x < riverAt - 10;) {
      const bw = (20 + r() * 34) * u, f = F(x);
      const ht = (60 + r() * 70 + hump(f) * 40) * Math.max(.85, u);
      kit.tower(c, x, bw, ht, 2, Math.floor(r() * 1e8));
      x += bw * (.78 + r() * .3);
    }
    lightsOn(c, L, 2, r);
    river(c, riverAt - 30, L + 20, 58 * u, 77);
    const span = (narrow ? 200 : 270) * u, xa = X(narrow ? .7 : .71);
    brooklynBridge(c, xa, xa + span, u * (narrow ? 1.05 : 1), ink);
    oneWTC(c, X(narrow ? .1 : .13), (narrow ? .8 : .95) * u, ink);
    empireState(c, X(narrow ? .36 : .37), (narrow ? .8 : .95) * u, ink, '#B39DFF');
  } else {
    // the near roofs: a Brooklyn block on the left, the waterfront left open so the river and the
    // bridge show, and the corner of one more block at the right edge
    const gap0 = narrow ? .56 : .5, gap1 = narrow ? 1.2 : .97;
    NY_STREET.shops = []; NY_STREET.corners = []; NY_STREET.L = L;
    for (let x = -30; x < L + 40;) {
      const f = F(x), edge = Math.min(1, Math.abs((f - .5) / .5));
      const bw = (42 + r() * 46) * u;
      if (f > gap0 && f < gap1) { x += bw; continue; }
      if (F(x + bw) > gap0 && f < gap0) { NY_STREET.corners.push(x - OV); x = OV + gap0 * sw + 1; continue; }
      if (f >= gap1 && NY_STREET.corners.length === 1) NY_STREET.corners.push(x - OV);
      const brown = r() < .4;
      const ht = (brown ? 60 + r() * 16 : 70 + r() * 46) * u + edge * edge * (narrow ? 60 : 110) * u;
      const { h, rim } = tenement(c, x, bw, ht, r, brown, u);
      // the roof: chimneys and vents, then a water tower or a stair bulkhead
      for (let k = 0, n = 1 + Math.floor(r() * 3); k < n; k++) {
        const cx = x + bw * (.08 + r() * .84), chh = (3 + r() * 5) * u;
        c.fillStyle = '#1a1c36'; c.fillRect(cx, h, 2.6 * u, chh); c.fillStyle = '#3c416e'; c.fillRect(cx - .4 * u, h + chh, 3.4 * u, .9 * u);
      }
      if (!brown && r() < .7) waterTower(c, x + bw * (.25 + r() * .5), h, u * (1.05 + r() * .3), rim);
      else if (r() < .5) {
        const bx = x + bw * .2, bww = bw * .25;
        c.fillStyle = '#141730'; c.fillRect(bx, h, bww, 8 * u); c.fillStyle = '#2a2e51'; c.fillRect(bx - .6 * u, h + 8 * u, bww + 1.2 * u, 1.2 * u);
        c.fillStyle = '#FFB86C'; c.globalAlpha = .75; c.fillRect(bx + bww * .3, h, bww * .3, 5 * u); c.globalAlpha = 1;
      }
      x += bw + (r() < .3 ? 6 * u : 0);
    }
  }
}
