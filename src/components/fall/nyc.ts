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

// ---- the near roofs: tenements and brownstones, water towers, fire escapes, stoops ----
function waterTower(c: Pen, x: number, y: number, s: number) {
  const legs = '#141730', wood = '#3b2c43', band = '#5d6092', cap = '#2a2e51';
  c.save(); c.translate(x, y); c.scale(s, s);
  for (const lx of [-7, -2.5, 2.5, 7]) line(c, legs, 1.2, lx, 0, lx * .9, 12);
  line(c, legs, .8, -7, 4, 7, 9); line(c, legs, .8, 7, 4, -7, 9); c.fillStyle = legs; c.fillRect(-9, 11, 18, 2);
  c.fillStyle = wood; c.fillRect(-9, 13, 18, 17);
  c.fillStyle = '#2a1f33'; c.fillRect(3, 13, 6, 17);
  for (const hy of [16, 21, 26]) { c.fillStyle = band; c.globalAlpha = .75; c.fillRect(-9, hy, 18, .9); } c.globalAlpha = 1;
  poly(c, cap, -10.5, 30, 10.5, 30, 0, 40); poly(c, '#141730', 0, 30, 10.5, 30, 0, 40);
  line(c, band, 1, 0, 40, 0, 44);
  c.restore();
}

function tenement(c: Pen, x: number, bw: number, h: number, r: () => number, brownstone: boolean, u: number) {
  const brick = brownstone ? '#33243d' : ['#2a2140', '#262447', '#2d2238'][Math.floor(r() * 3)];
  c.fillStyle = brick; c.fillRect(x, -130, bw, h + 130);
  c.fillStyle = '#141730'; c.globalAlpha = .5; c.fillRect(x + bw - 4, -130, 4, h + 130); c.globalAlpha = 1;
  // cornice
  c.fillStyle = '#3c416e'; c.fillRect(x - 2, h - 4 * u, bw + 4, 4 * u); c.fillStyle = '#141730'; c.fillRect(x - 2, h - 6 * u, bw + 4, 2 * u);
  // windows: a grid of tall sashes, some lit
  const cols = Math.max(2, Math.round(bw / (14 * u))), cw = bw / cols, rh = 15 * u;
  const floors: number[] = [];
  for (let y = h - 14 * u; y > 16 * u; y -= rh) floors.push(y);
  for (const y of floors) for (let j = 0; j < cols; j++) {
    const q = r(), wx = x + j * cw + cw * .28, ww = cw * .44, wh = 8 * u;
    c.fillStyle = q < .22 ? WARM[Math.floor(r() * 4)] : q < .25 ? '#8BE9FD' : '#141730';
    c.globalAlpha = q < .25 ? .85 : 1; c.fillRect(wx, y - wh, ww, wh); c.globalAlpha = 1;
    c.fillStyle = '#3c416e'; c.fillRect(wx - 1, y - wh - 1.6 * u, ww + 2, 1.4 * u);     // lintel
  }
  // the fire escape: a platform per floor, ladders zig-zagging between, moonlight on the rails
  if (!brownstone && floors.length > 2 && r() < .8) {
    const fx0 = x + cw * (cols > 3 ? 1 : .15) - 2, fx1 = Math.min(x + bw - 3, fx0 + cw * Math.min(2, cols - .3) + 4), rail = '#9a96c8';
    floors.forEach((y, i) => {
      const py = y - 9 * u;
      c.fillStyle = '#0F111D'; c.fillRect(fx0, py - 1.5, fx1 - fx0, 2.2);
      line(c, rail, 1, fx0, py + .8, fx1, py + .8); line(c, rail, .8, fx0, py + 5 * u, fx1, py + 5 * u);
      for (let xx = fx0; xx <= fx1; xx += 3 * u) line(c, '#0F111D', .5, xx, py, xx, py + 5 * u);
      if (i < floors.length - 1) {
        const ny = floors[i + 1] - 9 * u, l = i % 2 ? fx0 + 2 : fx1 - 2, rr = i % 2 ? fx0 + (fx1 - fx0) * .5 : fx1 - (fx1 - fx0) * .5;
        line(c, '#0F111D', 1.8, l, py, rr, ny + 1); line(c, rail, .8, l, py, rr, ny + 1);
      }
    });
  }
  // the stoop: a brownstone's steps climbing to its door, with an iron rail
  if (brownstone) {
    const dx = x + bw * .22, sw = 10 * u, sh = 18 * u;
    c.fillStyle = '#1a1424'; c.fillRect(dx, sh, 9 * u, 13 * u);                         // the door
    c.fillStyle = '#FFB86C'; c.globalAlpha = .8; c.fillRect(dx + 1, sh + 13 * u, 7 * u, 2 * u); c.globalAlpha = 1;   // its transom
    for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#3d2c45' : '#45324d'; c.fillRect(dx - 2 + i * sw / 6 * 2.2, sh - (i + 1) * sh / 6, 13 * u, sh / 6); }
    line(c, '#0F111D', 1, dx - 1, sh + 6 * u, dx + sw * 2.2 + 2, 4 * u, dx + sw * 2.2 + 2, 0);
  }
  return h;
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
  const narrow = sw < 760, u = narrow ? .8 : Math.max(.66, Math.min(1.12, sw / 1150));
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
    for (let x = -30; x < L + 40;) {
      const f = F(x), edge = Math.min(1, Math.abs((f - .5) / .5));
      const bw = (42 + r() * 46) * u;
      if (f > gap0 && f < gap1) { x += bw; continue; }
      if (F(x + bw) > gap0 && f < gap0) { x = OV + gap0 * sw + 1; continue; }
      const brown = r() < .4;
      const ht = (brown ? 60 + r() * 16 : 70 + r() * 46) * u + edge * edge * (narrow ? 60 : 110) * u;
      const h = tenement(c, x, bw, ht, r, brown, u);
      if (!brown && r() < .7) waterTower(c, x + bw * (.25 + r() * .5), h, u * (1 + r() * .3));
      else if (r() < .5) { c.fillStyle = '#141730'; c.fillRect(x + bw * .2, h, bw * .25, 7 * u); }   // a stair bulkhead
      x += bw + (r() < .3 ? 6 * u : 0);
    }
  }
}
