// The other cities' fabric, so each reads as itself and not as a generic downtown:
// Copenhagen's gables and copper spires, Washington's low classical blocks and trees (no towers there),
// London's terraces and chimney pots under the City's towers and the Eye, Florence's tiled roofs and hills.
// Same plates and units as nyc.ts: +y is up the screen; 112 units of overscan each side.
type Pen = CanvasRenderingContext2D;
type Place = 'Washington' | 'London' | 'Copenhagen' | 'Florence';
export interface Kit { tower: (c: Pen, x: number, w: number, h: number, layer: number, seed: number) => void; colors: string[][] }
const OV = 112;
const WARM = ['#F1FA8C', '#FFB86C', '#ffd9a0'];

function poly(c: Pen, fill: string, ...p: number[]) { c.fillStyle = fill; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); }
function line(c: Pen, col: string, w: number, ...p: number[]) { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
function hex(h: string) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mix(a: string, b: string, k: number) { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; }

// how much of each city's own colour shows through the haze, nearest plates most
const TINT_K = [.08, .2, .34, .3];
const WALLS: Record<Place, string[]> = {
  Copenhagen: ['#c98a52', '#a8544a', '#d4b25c', '#8a6a9a', '#c97a6a', '#e0c9a0'],
  Washington: ['#d8d2e6', '#c9c1dc', '#b9b0d0'],
  London: ['#8a6a5a', '#9a7a6a', '#c8bfae', '#6f6a7a'],
  Florence: ['#d9b98a', '#e0c79a', '#c99a6a', '#e8d6b0'],
};
const ROOFS: Record<Place, string[]> = {
  Copenhagen: ['#5a8a7a', '#8a3a32', '#3a3a4a'],          // copper green, red tile, slate
  Washington: ['#4c507f'],
  London: ['#3a3a52', '#4a4a62'],                          // slate
  Florence: ['#b5523a', '#c0613f', '#a84a35'],             // terracotta
};

function house(c: Pen, x: number, bw: number, h: number, place: Place, level: number, r: () => number, lit: number) {
  const ink = PL[level];
  const wall = mix(ink[0], WALLS[place][Math.floor(r() * WALLS[place].length)], TINT_K[level]);
  const roof = mix(ink[1], ROOFS[place][Math.floor(r() * ROOFS[place].length)], TINT_K[level] * 1.25);
  const dark = ink[1], rim = ink[3];
  c.fillStyle = wall; c.fillRect(x, -130, bw, h + 130);
  c.fillStyle = dark; c.globalAlpha = .45; c.fillRect(x + bw - Math.max(2, bw * .12), -130, Math.max(2, bw * .12), h + 130); c.globalAlpha = 1;
  // windows
  if (level >= 1) {
    const cols = Math.max(1, Math.round(bw / 11)), cw = bw / cols;
    for (let y = h - 9; y > 6; y -= level === 3 ? 13 : 10) for (let j = 0; j < cols; j++) {
      const q = r(); c.fillStyle = q < lit ? WARM[Math.floor(r() * 3)] : dark;
      c.globalAlpha = q < lit ? .85 : .7;
      c.fillRect(x + j * cw + cw * .32, y - (level === 3 ? 7 : 5), cw * .36, level === 3 ? 7 : 5);
    }
    c.globalAlpha = 1;
  }
  // the roof, in the city's own manner
  let top = h;
  if (place === 'Washington') {
    c.fillStyle = rim; c.fillRect(x - 1, h - 2, bw + 2, 3);                                   // a flat cornice
    if (level >= 2 && bw > 40 && r() < .5) {                                                  // a colonnaded front
      c.fillStyle = mix(ink[0], '#f0eaff', .25); c.fillRect(x + 3, h - 30, bw - 6, 26);
      for (let i = x + 6; i < x + bw - 6; i += 6) { c.fillStyle = dark; c.fillRect(i + 2.4, h - 28, 2.2, 22); }
      poly(c, rim, x + 1, h, x + bw - 1, h, x + bw / 2, h + 10);
      top = h + 10;
    }
  } else if (place === 'Florence') {
    const p = bw * .16; poly(c, roof, x - 3, h, x + bw + 3, h, x + bw - bw * .2, h + p, x + bw * .2, h + p);  // low tiled hip
    c.strokeStyle = mix(roof, '#1A1D2E', .35); c.lineWidth = .6;
    for (let i = x; i < x + bw; i += 3.2) { c.beginPath(); c.moveTo(i, h); c.lineTo(i + (i - x - bw / 2) * -.08, h + p * .9); c.stroke(); }
    top = h + p;
  } else if (place === 'Copenhagen') {
    if (r() < .4) {                                                                         // a stepped Dutch-style gable
      const st = 4, sw = bw / (st * 2);
      for (let k = 0; k < st; k++) { c.fillStyle = wall; c.fillRect(x + k * sw, h, bw - 2 * k * sw, (k + 1) * bw * .1); }
      top = h + st * bw * .1;
    } else {
      const ph = bw * .5; poly(c, roof, x - 2, h, x + bw + 2, h, x + bw / 2, h + ph); top = h + ph;
      if (r() < .5) { c.fillStyle = roof; c.fillRect(x + bw * .3, h + ph * .25, bw * .14, ph * .3); c.fillStyle = WARM[0]; c.globalAlpha = .7; c.fillRect(x + bw * .33, h + ph * .3, bw * .08, ph * .14); c.globalAlpha = 1; }  // dormer
    }
  } else { // London: slate pitch, and the chimney stacks with their pots
    const ph = bw * .28; poly(c, roof, x - 1, h, x + bw + 1, h, x + bw * .8, h + ph, x + bw * .2, h + ph); top = h + ph;
    for (const fx of [.12, .82]) if (r() < .8) {
      const cx = x + bw * fx, cw = Math.max(5, bw * .14), chH = ph + 9;
      c.fillStyle = mix(ink[1], '#8a5a4a', TINT_K[level]); c.fillRect(cx - cw / 2, h, cw, chH);
      c.fillStyle = rim; c.fillRect(cx - cw / 2 - .8, h + chH - 1.5, cw + 1.6, 1.5);
      for (let k = 0; k < 3; k++) { c.fillStyle = mix(ink[2], '#c9704a', .3); c.fillRect(cx - cw / 2 + 1 + k * (cw - 2) / 3, h + chH, Math.max(1.2, (cw - 2) / 3 - 1), 3.2); }
    }
  }
  if (place !== 'London' && place !== 'Washington' && r() < .35) { c.fillStyle = dark; c.fillRect(x + bw * .7, top - 6, 3.5, 9); }  // a chimney
  return top;
}

let PL: string[][] = [];

// ---- the city's own furniture ----
function copperSpire(c: Pen, x: number, h: number, w: number, col: string, base: string) {
  c.fillStyle = base; c.fillRect(x - w / 2, -130, w, h * .55 + 130);
  poly(c, col, x - w / 2 - 1, h * .55, x + w / 2 + 1, h * .55, x + w * .25, h * .8, x, h, x - w * .25, h * .8);
  line(c, col, 1, x, h, x, h + 12);
}
function turbine(c: Pen, x: number, h: number, a: number, col: string) {
  line(c, col, 1.2, x, -20, x, h);
  for (let k = 0; k < 3; k++) { const t = a + k * 2.094; line(c, col, 1, x, h, x + Math.cos(t) * 20, h + Math.sin(t) * 20); }
}
function tree(c: Pen, x: number, y: number, s: number, col: string, hi: string) {
  c.fillStyle = col; c.beginPath();
  for (const [dx, dy, rr] of [[0, 9, 9], [-7, 5, 7], [7, 5, 7.5], [-2, 14, 6]]) { c.moveTo(x + dx * s + rr * s, y + dy * s); c.arc(x + dx * s, y + dy * s, rr * s, 0, Math.PI * 2); }
  c.fill(); c.fillStyle = hi; c.beginPath(); c.arc(x - 3 * s, y + 13 * s, 4 * s, 0, Math.PI * 2); c.fill();
}
function cypress(c: Pen, x: number, y: number, s: number, col: string) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y + 14 * s, 3.4 * s, 15 * s, 0, 0, Math.PI * 2); c.fill(); }
function londonEye(c: Pen, x: number, R: number, ink: string[]) {
  const cy = R + 22, rim = '#efe9ff';
  line(c, ink[1], 2.6, x - R * .5, 0, x, cy, x + R * .5, 0);           // the A-frame leg
  c.save(); c.shadowColor = '#8BE9FD'; c.shadowBlur = 8; c.strokeStyle = rim; c.lineWidth = 2; c.beginPath(); c.arc(x, cy, R, 0, Math.PI * 2); c.stroke(); c.restore();
  c.lineWidth = .9; c.beginPath(); c.arc(x, cy, R * .93, 0, Math.PI * 2); c.stroke();
  c.globalAlpha = .55; for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; line(c, rim, .5, x, cy, x + Math.cos(a) * R * .93, cy + Math.sin(a) * R * .93); } c.globalAlpha = 1;
  for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; c.fillStyle = k % 4 ? '#8BE9FD' : '#FF79C6'; c.globalAlpha = .9; c.beginPath(); c.ellipse(x + Math.cos(a) * R, cy + Math.sin(a) * R, 2.6, 1.8, 0, 0, Math.PI * 2); c.fill(); }
  c.globalAlpha = 1; c.fillStyle = ink[1]; c.beginPath(); c.arc(x, cy, 4, 0, Math.PI * 2); c.fill();
}
function shard(c: Pen, x: number, h: number, ink: string[]) {
  poly(c, ink[0], x - 30, -130, x + 30, -130, x + 30, 0, x + 4, h, x + 1, h - 8, x - 3, h + 6, x - 30, 0);
  poly(c, ink[3], x - 30, 0, x - 2, h - 4, x - 3, h + 6);
  poly(c, ink[1], x + 6, 0, x + 30, 0, x + 4, h);
  for (let y = 10; y < h - 20; y += 8) { const k = 1 - y / h; c.fillStyle = ink[1]; c.globalAlpha = .3; c.fillRect(x - 30 * k, y, 60 * k, .8); } c.globalAlpha = 1;
}
function gherkin(c: Pen, x: number, h: number, ink: string[]) {
  const w = 30; c.fillStyle = ink[0]; c.beginPath(); c.moveTo(x - w * .8, -130); c.lineTo(x - w * .8, 0); c.bezierCurveTo(x - w * 1.15, h * .45, x - w * .6, h * .92, x, h); c.bezierCurveTo(x + w * .6, h * .92, x + w * 1.15, h * .45, x + w * .8, 0); c.lineTo(x + w * .8, -130); c.fill();
  c.save(); c.clip(); c.strokeStyle = ink[1]; c.lineWidth = 1.2;
  for (let k = -8; k < 8; k++) { c.beginPath(); c.moveTo(x + k * 9, 0); c.quadraticCurveTo(x + k * 9 + 18, h * .5, x + k * 4, h); c.stroke(); }
  c.restore();
}
function hills(c: Pen, L: number, base: number, amp: number, col: string, r: () => number, cyp: string) {
  c.fillStyle = col; c.beginPath(); c.moveTo(-20, -130);
  const ph = r() * 6, pts: [number, number][] = [];
  for (let x = -20; x <= L + 20; x += 8) { const y = base + amp * (.55 * Math.sin(x * .004 + ph) + .3 * Math.sin(x * .011 + ph * 2) + .15 * Math.sin(x * .027)); pts.push([x, y]); c.lineTo(x, y); }
  c.lineTo(L + 20, -130); c.fill();
  for (const [x, y] of pts) if (r() < .22) { cypress(c, x + r() * 6, y - 4, .7 + r() * .5, cyp); if (r() < .3) { c.fillStyle = '#e8d6b0'; c.globalAlpha = .45; c.fillRect(x + 5, y - 4, 9, 6); c.globalAlpha = 1; } }
}

export function drawOldWorld(c: Pen, L: number, level: number, r: () => number, place: Place, kit: Kit) {
  PL = kit.colors;
  const ink = kit.colors[level], sw = L - 2 * OV, X = (f: number) => OV + f * sw, F = (x: number) => (x - OV) / sw;
  const narrow = sw < 760, u = narrow ? .82 : Math.max(.7, Math.min(1.1, sw / 1150));
  const night = place === 'London';
  const lit = night ? .42 : .14;
  // a row of buildings at this plate's height; `edge` lifts the sides so the middle stays open for him
  const row = (hMin: number, hVar: number, edgeLift: number, wMin: number, wVar: number) => {
    for (let x = -30; x < L + 40;) {
      const bw = (wMin + r() * wVar) * u, e = Math.min(1, Math.abs((F(x) - .5) / .5));
      house(c, x, bw, (hMin + r() * hVar + e * e * edgeLift) * u, place, level, r, lit);
      x += bw * (.86 + r() * .2);
    }
  };
  if (place === 'Copenhagen') {
    if (level === 0) {
      row(70, 40, 0, 16, 18);
      for (const f of [.08, .3, .52, .78]) copperSpire(c, X(f), (150 + r() * 70) * u, 8 * u, mix(ink[1], '#5a9a86', .25), ink[0]);
      for (let k = 0; k < 4; k++) turbine(c, X(.86 + k * .05), (120 + k * 6) * u, k * .7, ink[1]);   // Middelgrunden, offshore
    } else if (level === 1) {
      row(60, 40, 30, 20, 22);
      const tx = X(narrow ? .38 : .44);     // the City Hall tower
      c.fillStyle = mix(ink[0], '#a8544a', .25); c.fillRect(tx - 12 * u, -130, 24 * u, 250 * u + 130);
      c.fillStyle = ink[3]; c.fillRect(tx - 14 * u, 248 * u, 28 * u, 4 * u);
      poly(c, mix(ink[1], '#5a9a86', .35), tx - 12 * u, 252 * u, tx + 12 * u, 252 * u, tx, 330 * u); line(c, ink[1], 1, tx, 330 * u, tx, 345 * u);
      c.fillStyle = '#F1FA8C'; c.globalAlpha = .7; c.beginPath(); c.arc(tx, 215 * u, 5 * u, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
      const mx = X(narrow ? .9 : .86);      // the Marble Church's green dome
      c.fillStyle = ink[0]; c.fillRect(mx - 34 * u, -130, 68 * u, 110 * u + 130);
      c.fillStyle = mix(ink[1], '#5a9a86', .35); c.beginPath(); c.ellipse(mx, 110 * u, 32 * u, 40 * u, 0, 0, Math.PI); c.fill();
      c.fillStyle = ink[3]; c.fillRect(mx - 5 * u, 148 * u, 10 * u, 14 * u); poly(c, ink[1], mx - 6 * u, 162 * u, mx + 6 * u, 162 * u, mx, 176 * u);
    } else if (level === 2) row(50, 36, 50, 26, 26);
    else row(26, 26, 90, 34, 34);
  } else if (place === 'Washington') {
    if (level === 0) {   // the far ridge of trees across the river, nothing tall: the city's height limit
      hills(c, L, 70 * u, 26 * u, ink[0], r, ink[1]);
      row(30, 24, 0, 30, 40);
    } else if (level === 1) row(40, 30, 20, 50, 60);
    else if (level === 2) {
      row(34, 26, 40, 46, 60);
      for (let x = 0; x < L; x += (26 + r() * 40) * u) if (Math.abs(F(x) - .66) > .05) tree(c, x, 14 * u, 1.3 * u, mix(ink[1], '#ff9ac9', .28), mix(ink[2], '#ffc0dd', .35));   // cherry blossom
    } else {
      row(22, 22, 80, 40, 40);
      for (let x = 0; x < L; x += (30 + r() * 50) * u) tree(c, x, 8 * u, 1.7 * u, mix(ink[1], '#c25a8a', .2), mix(ink[2], '#ff79c6', .22));
    }
  } else if (place === 'London') {
    if (level === 0) {
      for (let x = -30; x < L + 40;) { const bw = (12 + r() * 18) * u; kit.tower(c, x, bw, (90 + r() * 60) * u, 0, Math.floor(r() * 1e8)); x += bw * .8; }
      const cx = X(narrow ? .62 : .58);     // the City: the Gherkin and friends, and the Shard over the river
      for (let k = 0; k < 5; k++) kit.tower(c, cx - 70 * u + k * 30 * u, 22 * u, (170 + r() * 70) * u, 0, Math.floor(r() * 1e8));
      gherkin(c, cx + 10 * u, 190 * u, ink);
    } else if (level === 1) {
      row(50, 30, 20, 26, 30);
      shard(c, X(narrow ? .74 : .6), 330 * u, ink);
      c.fillStyle = '#f0eaff'; c.globalAlpha = .8; c.fillRect(X(narrow ? .74 : .6) - 2, 322 * u, 6, 12 * u); c.globalAlpha = 1;
      londonEye(c, X(narrow ? .88 : .86), 86 * u, ink);
    } else if (level === 2) row(40, 26, 50, 30, 30);
    else row(24, 18, 90, 40, 40);
  } else {   // Florence
    if (level === 0) {
      hills(c, L, 150 * u, 50 * u, ink[0], r, mix(ink[1], '#3a5a4a', .2));
      row(34, 20, 0, 18, 20);
    } else if (level === 1) {
      hills(c, L, 60 * u, 24 * u, mix(ink[0], '#a8b48a', .12), r, mix(ink[1], '#3a5a4a', .25));
      row(36, 26, 16, 24, 26);
    } else if (level === 2) row(36, 24, 40, 30, 30);
    else row(20, 20, 80, 38, 38);
  }
}
