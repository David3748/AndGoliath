// Shared drawing primitives and the original seven plates from Impossible Margins.
import { register } from './registry.js';

const PI = Math.PI,
  TAU = PI * 2;
const R = (i, k) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
const sm = (t) => ((t = cl(t, 0, 1)), t * t * (3 - 2 * t));
const MONO = 'ui-monospace,"SF Mono",Menlo,Consolas,monospace';
const SYM = '"Apple Symbols","Segoe UI Symbol","Noto Sans Symbols 2","DejaVu Sans",serif';
/* pen helpers: sample a curve, lift the pen wherever ok() refuses */
function trace(c, n, f, ok, r) {
  let pen = 0;
  for (let i = 0; i <= n; i++) {
    const q = f(i / n);
    if (q && ok(q[0], q[1], r)) {
      pen ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]);
      pen = 1;
    } else pen = 0;
  }
}
function seg(c, x1, y1, x2, y2, ok, r, st = 7) {
  const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / st));
  trace(c, n, (t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t], ok, r);
}

/* ---- i. swarm: inked insects riding murmuration ribbons ---- */
function swarm(c, cx, cy, rx, ry, a, p, ok, ink, acc, N, sc) {
  if (a < 0.01) return;
  const body = new Path2D(),
    legs = new Path2D(),
    wing = new Path2D(),
    e = 0.55 + 0.45 * a;
  for (let i = 0; i < N; i++) {
    if (R(i, 1) > a * 1.15) continue;
    const k = i % 7,
      dir = k % 2 ? 1 : -1,
      th = R(i, 2) * TAU + p * dir * (0.9 + k * 0.11) + k * 0.7;
    const ax = rx * e * (0.72 + 0.06 * k),
      ay = ry * e * (0.5 + 0.07 * k),
      rot = (k - 3) * 0.09,
      cr = Math.cos(rot),
      sr = Math.sin(rot);
    let x = ax * Math.sin(th),
      y = ay * (0.5 * Math.sin(2 * th) + 0.18 * Math.sin(3 * th + k));
    const dx = ax * Math.cos(th) * dir,
      dy = ay * (Math.cos(2 * th) + 0.54 * Math.cos(3 * th + k)) * dir,
      L = Math.hypot(dx, dy) || 1;
    const o = (R(i, 3) - 0.5) * 2,
      off = o * Math.abs(o) * (0.05 + 0.035 * Math.sin(th * 3 + k * 2)) * Math.min(rx, ry) * e * 1.6;
    x += (-dy / L) * off;
    y += (dx / L) * off;
    const X = cx + x * cr - y * sr,
      Y = cy + x * sr + y * cr,
      s = (1.5 + R(i, 4) * 1.7) * sc;
    if (!ok(X, Y, s * 2)) continue;
    const hd = Math.atan2(dy, dx) + rot,
      ca = Math.cos(hd),
      sa = Math.sin(hd),
      l1 = s * 1.15,
      hx = X + ca * l1 * 1.3,
      hy = Y + sa * l1 * 1.3;
    if (R(i, 5) < 0.13) {
      wing.moveTo(X, Y);
      wing.ellipse(
        X - ca * s * 0.3 - sa * s * 0.6,
        Y - sa * s * 0.3 + ca * s * 0.6,
        s * 1.2,
        s * 0.45,
        hd + 0.7,
        0,
        TAU,
      );
    }
    body.moveTo(X + ca * l1, Y + sa * l1);
    body.ellipse(X, Y, l1, s * 0.46, hd, 0, TAU);
    body.moveTo(hx + s * 0.36, hy);
    body.arc(hx, hy, s * 0.36, 0, TAU);
    for (let j = -1; j <= 1; j++) {
      const bx = X + ca * j * l1 * 0.45,
        by = Y + sa * j * l1 * 0.45;
      for (const sd of [-1, 1]) {
        legs.moveTo(bx, by);
        legs.lineTo(bx - sa * sd * s * 1.35 + ca * j * s * 0.55, by + ca * sd * s * 1.35 + sa * j * s * 0.55);
      }
    }
    for (const sd of [-1, 1]) {
      legs.moveTo(hx, hy);
      legs.lineTo(hx + ca * s * 1.3 - sa * sd * s * 0.75, hy + sa * s * 1.3 + ca * sd * s * 0.75);
    }
  }
  c.fillStyle = acc;
  c.fill(wing);
  c.strokeStyle = ink;
  c.lineWidth = Math.max(0.45, 0.55 * sc);
  c.stroke(legs);
  c.fillStyle = ink;
  c.fill(body);
}

/* ---- iii. glass: cracks, flying shards, tumbling letters ---- */
function burst(c, ix, iy, a, p, ok, ink, acc, glassFill, sc, S, bias, n, word, fs, C) {
  if (a < 0.01) return;
  const t = sm(a);
  c.lineWidth = Math.max(0.5, 0.8 * sc);
  c.strokeStyle = ink;
  for (let i = 0; i < n; i++) {
    const an = bias + (R(i, 30) - 0.5) * 2.8,
      sp = S * (0.3 + R(i, 31) * 1.1);
    const x = ix + Math.cos(an) * sp * t,
      y = iy + Math.sin(an) * sp * t + S * 0.55 * t * t;
    const r = S * (0.025 + R(i, 32) * 0.07) * (0.6 + 0.4 * t);
    if (t < 0.03 || !ok(x, y, r)) continue;
    const rt = R(i, 33) * TAU + (R(i, 34) - 0.5) * 7 * t + p * 0.4;
    c.beginPath();
    for (let v = 0; v < 3; v++) {
      const aa = rt + v * 2.1 + R(i, 35 + v) * 0.6,
        rr = r * (0.6 + R(i, 38 + v) * 0.8);
      v
        ? c.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr)
        : c.moveTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr);
    }
    c.closePath();
    if (glassFill) {
      c.fillStyle = glassFill;
      c.fill();
    }
    c.stroke();
    c.strokeStyle = acc;
    c.beginPath();
    c.moveTo(x - Math.cos(rt) * r * 0.3, y - Math.sin(rt) * r * 0.3);
    c.lineTo(x + Math.cos(rt) * r * 0.3, y + Math.sin(rt) * r * 0.3);
    c.stroke();
    c.strokeStyle = ink;
  }
  if (!word) return;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  [...word].forEach((ch, i) => {
    const an = bias + (i / (word.length - 1) - 0.5) * 2.3 + (R(i, 50) - 0.5) * 0.4,
      sp = S * (0.45 + R(i, 51) * 0.9);
    const x = ix + Math.cos(an) * sp * t,
      y = iy + Math.sin(an) * sp * t + S * 0.5 * t * t;
    if (t < 0.04) return;
    const f = fs * (0.55 + t * (0.3 + R(i, 52) * 0.9));
    if (!ok(x, y, f * 0.55)) return;
    c.save();
    c.translate(x, y);
    c.rotate((R(i, 53) - 0.5) * 5 * t + p * 0.3 * (i % 2 ? 1 : -1));
    c.font = C.TF(f);
    c.lineWidth = f * 0.12;
    c.strokeStyle = C.tline;
    c.strokeText(ch, 0, 0);
    c.fillStyle = i % 3 ? C.acc : C.acc2;
    c.fillText(ch, 0, 0);
    c.restore();
  });
  c.textAlign = 'left';
}
function defen(c, o) {
  const C = o.C;
  const { w, h, cy, S, a, p, ok, sc } = o;
  if (a < 0.01) return;
  const ink = C.ink,
    ww = Math.max(58, Math.min(S * 0.62, w * 0.2, 220)),
    wh = ww * 1.28,
    wx = w - ww - Math.max(26, o.g * 0.75),
    tr = o.r,
    wy = tr && tr.x + tr.w + ww * 0.25 > wx ? tr.y - wh - 12 * sc : cy - wh * 0.5,
    ix = wx + ww * 0.44,
    iy = wy + wh * 0.46,
    al = sm(a * 1.6);
  c.globalAlpha = al;
  c.strokeStyle = ink;
  c.lineWidth = 2 * sc;
  c.strokeRect(wx, wy, ww, wh);
  c.lineWidth = 0.7;
  const ins = 5 * sc;
  c.strokeRect(wx + ins, wy + ins, ww - ins * 2, wh - ins * 2);
  c.beginPath();
  for (let k = 0; k < 9; k++) {
    c.moveTo(wx + ins, wy + ins + (k * wh) / 9);
    c.lineTo(wx + ins + wh / 9, wy + ins + (k * wh) / 9 - wh / 9);
  }
  c.moveTo(wx - ww * 0.12, wy + wh + 4 * sc);
  c.lineTo(wx + ww * 1.12, wy + wh + 4 * sc);
  c.stroke();
  c.save();
  c.beginPath();
  c.rect(wx + ins, wy + ins, ww - ins * 2, wh - ins * 2);
  c.clip();
  c.fillStyle = C.ink2;
  c.beginPath();
  for (let k = 0; k < 11; k++) {
    const an = (k / 11) * TAU,
      rr = ww * (0.12 + R(k, 60) * 0.16) * sm(a * 1.3);
    k
      ? c.lineTo(ix + Math.cos(an) * rr, iy + Math.sin(an) * rr)
      : c.moveTo(ix + Math.cos(an) * rr, iy + Math.sin(an) * rr);
  }
  c.fill();
  c.fillStyle = C.acc2;
  c.fillRect(ix - ww * 0.3, iy + ww * 0.05, ww * 0.6, ww * 0.03);
  c.strokeStyle = ink;
  c.lineWidth = 0.8 * sc;
  c.beginPath();
  for (let i = 0; i < 13; i++) {
    const an = (i / 13) * TAU + R(i, 20) * 0.4,
      len = ww * (0.4 + R(i, 21) * 0.5) * sm(a * 1.5);
    c.moveTo(ix, iy);
    for (let k = 1; k <= 4; k++) {
      const aa = an + (R(i, k + 22) - 0.5) * 0.35;
      c.lineTo(ix + (Math.cos(aa) * len * k) / 4, iy + (Math.sin(aa) * len * k) / 4);
    }
  }
  for (const rr of [0.2, 0.34])
    for (let i = 0; i <= 13; i++) {
      const an = (i / 13) * TAU,
        q = ww * rr * (1 + (R(i, 70) - 0.5) * 0.3) * sm(a * 1.5);
      i
        ? c.lineTo(ix + Math.cos(an) * q, iy + Math.sin(an) * q)
        : c.moveTo(ix + Math.cos(an) * q, iy + Math.sin(an) * q);
    }
  c.stroke();
  c.lineWidth = 2 * sc;
  c.beginPath();
  c.moveTo(wx + ww / 2, wy);
  c.lineTo(wx + ww / 2, wy + wh);
  c.moveTo(wx, wy + wh / 2);
  c.lineTo(wx + ww, wy + wh / 2);
  c.stroke();
  c.restore();
  c.globalAlpha = 1;
  burst(
    c,
    ix,
    iy,
    a,
    p,
    ok,
    ink,
    C.acc,
    C.glass,
    sc,
    Math.min(w, h) * 0.48,
    PI * 1.13,
    40,
    'DEFENESTRATION',
    o.T * 0.42,
    C,
  );
}

/* ---- iv. the wire: telephone poles receding to a vanishing point ---- */

/* ---- v. east of eden: a botanical plate that grows as you arrive ---- */

/* ---- vi. zugzwang: a tilted board, every king's move refused ---- */
const PCS = [
  [4, 2, '\u265A', 0],
  [4, 3, '\u2659', 1],
  [4, 5, '\u2654', 1],
  [1, 1, '\u265F', 0],
  [6, 6, '\u2659', 1],
  [2, 6, '\u2656', 1],
];
const solid = (g) => String.fromCharCode(g.charCodeAt(0) + 6);
function chess(c, o, bx, by, Bd, rot, k) {
  const { a, ok, ink, acc, paper, sc } = o;
  if (a < 0.01) return;
  const q = Bd / 8,
    cr = Math.cos(rot),
    sr = Math.sin(rot),
    P = (u, v) => [bx + u * cr - v * sr, by + (u * sr + v * cr) * k],
    fa = sm(a * 2.2),
    lw = Math.max(0.5, 0.7 * sc);
  c.strokeStyle = ink;
  c.lineCap = 'butt';
  c.globalAlpha = fa;
  const box = (m, l) => {
    c.lineWidth = l;
    c.beginPath();
    const cs = [
      [-m, -m],
      [m, -m],
      [m, m],
      [-m, m],
    ].map(([u, v]) => P(u, v));
    for (let i = 0; i < 4; i++) {
      const A = cs[i],
        B = cs[(i + 1) % 4];
      seg(c, A[0], A[1], B[0], B[1], ok, 0, 5);
    }
    c.stroke();
  };
  box(Bd / 2 + q * 0.36, Math.max(1, 1.8 * sc));
  box(Bd / 2 + q * 0.15, lw);
  box(Bd / 2, lw);
  c.lineWidth = lw * 0.8;
  c.globalAlpha = fa * 0.5;
  c.beginPath();
  for (let i = 1; i < 8; i++) {
    const u = (i - 4) * q;
    let A = P(u, -Bd / 2),
      B = P(u, Bd / 2);
    seg(c, A[0], A[1], B[0], B[1], ok, 0, 5);
    A = P(-Bd / 2, u);
    B = P(Bd / 2, u);
    seg(c, A[0], A[1], B[0], B[1], ok, 0, 5);
  }
  c.stroke();
  c.globalAlpha = 1;
  c.lineWidth = lw;
  c.beginPath();
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      if ((i + j) % 2 == 0) continue;
      const v = sm(a * 2.3 - ((i + j) / 14) * 1.3) * 6;
      if (v <= 0) continue;
      const u0 = (i - 4) * q,
        v0 = (j - 4) * q;
      for (let m = 1; m <= 6; m++) {
        const f = cl(v - (m - 1), 0, 1);
        if (!f) break;
        const cc = (m / 7) * 2 * q;
        let e1, e2;
        if (cc <= q) {
          e1 = [cc, 0];
          e2 = [0, cc];
        } else {
          e1 = [q, cc - q];
          e2 = [cc - q, q];
        }
        const A = P(u0 + e1[0], v0 + e1[1]),
          B = P(u0 + e1[0] + (e2[0] - e1[0]) * f, v0 + e1[1] + (e2[1] - e1[1]) * f);
        seg(c, A[0], A[1], B[0], B[1], ok, 0, 6);
      }
    }
  c.stroke();
  const K = PCS[0];
  c.strokeStyle = acc;
  c.lineWidth = Math.max(0.8, 1.25 * sc);
  c.lineCap = 'round';
  c.beginPath();
  let n = 0;
  for (let di = -1; di <= 1; di++)
    for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const i = K[0] + di,
        j = K[1] + dj;
      if (i < 0 || j < 0 || i > 7 || j > 7 || PCS.some((Z) => Z[0] == i && Z[1] == j)) continue;
      const s = sm(a * 2.6 - 1.55 - n++ * 0.06);
      if (s < 0.02) continue;
      const u = (i - 3.5) * q,
        v = (j - 3.5) * q,
        x = q * 0.17 * s,
        M = P(u, v);
      if (!ok(M[0], M[1], q * 0.25)) continue;
      const A = P(u - x, v - x),
        B = P(u + x, v + x),
        C2 = P(u + x, v - x),
        D2 = P(u - x, v + x);
      c.moveTo(A[0], A[1]);
      c.lineTo(B[0], B[1]);
      c.moveTo(C2[0], C2[1]);
      c.lineTo(D2[0], D2[1]);
    }
  c.stroke();
  c.strokeStyle = ink;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  PCS.forEach(([i, j, gl, wh], m) => {
    const s = sm(a * 2.2 - 1 - m * 0.1);
    if (s < 0.02) return;
    const [sx, sy] = P((i - 3.5) * q, (j - 3.5) * q),
      fs = q * 1.12,
      lift = (1 - s) * q * 2.4,
      yy = sy + q * 0.16 * k - lift;
    if (!ok(sx, yy - fs * 0.38, fs * 0.42)) return;
    c.globalAlpha = s * 0.2;
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(sx, sy, q * 0.34, q * 0.34 * k, 0, 0, TAU);
    c.fill();
    c.globalAlpha = s;
    c.font = `${fs}px ${SYM}`;
    if (wh && paper) {
      c.fillStyle = paper;
      c.fillText(solid(gl) + '\uFE0E', sx, yy);
    }
    c.fillStyle = ink;
    c.fillText(gl + '\uFE0E', sx, yy);
  });
  c.textAlign = 'left';
  c.globalAlpha = 1;
}

/* ---- vii. red rising: an engraved Mars, its moons, a scorpion of stars ---- */

/* ---- viii. weather: engraved cumulus and slanting rain ---- */
function cloud(c, o, cx, base, cw, ch, seed, gr) {
  const { ok, ink, acc, paper, sc } = o;
  if (gr < 0.02) return;
  cw *= gr;
  ch *= gr;
  const m = 4 + Math.floor(R(seed, 1) * 3),
    bs = [];
  for (let j = 0; j < m; j++) {
    const u = (j + 0.5) / m,
      r = ch * (0.38 + 0.55 * Math.sin(PI * u) * (0.72 + 0.38 * R(seed, j + 2)));
    bs.push({ x: cx + (u - 0.5) * cw, y: base - r * 0.5, r });
  }
  const top = (x) => {
    let y = base;
    for (const b of bs) {
      const d = x - b.x;
      if (d > -b.r && d < b.r) {
        const t = b.y - Math.sqrt(b.r * b.r - d * d);
        if (t < y) y = t;
      }
    }
    return y;
  };
  const xa = bs[0].x - bs[0].r,
    xb = bs[m - 1].x + bs[m - 1].r,
    st = Math.max(2, (xb - xa) / 140),
    pts = [];
  for (let x = xa; x < xb; x += st) pts.push([x, top(x)]);
  pts.push([xb, base]);
  const shape = new Path2D();
  shape.moveTo(xa, base);
  for (const [x, y] of pts) shape.lineTo(x, y);
  shape.closePath();
  if (paper) {
    c.fillStyle = paper;
    c.fill(shape);
  }
  c.save();
  c.clip(shape);
  c.strokeStyle = paper ? ink : acc;
  c.lineWidth = Math.max(0.4, 0.55 * sc);
  const hs = Math.max(2.4, 3 * sc);
  for (let y = base - ch * 0.62, k = 0; y < base; y += hs, k++) {
    c.globalAlpha = cl((y - (base - ch * 0.62)) / (ch * 0.62), 0, 1) * 0.9;
    c.beginPath();
    seg(c, xa, y, xb, y, ok, 0, 10);
    c.stroke();
  }
  c.restore();
  c.strokeStyle = ink;
  c.lineWidth = Math.max(0.7, 1.15 * sc);
  c.lineCap = 'round';
  c.beginPath();
  let pen = 0;
  for (const [x, y] of pts) {
    if (y < base - 0.5 && ok(x, y)) {
      pen ? c.lineTo(x, y) : c.moveTo(x, y);
      pen = 1;
    } else pen = 0;
  }
  c.stroke();
  c.lineWidth = Math.max(0.5, 0.7 * sc);
  c.beginPath();
  for (let j = 1; j < m; j++) {
    const b = bs[j];
    pen = 0;
    for (let i = 0; i <= 16; i++) {
      const an = PI * (1.02 + (i / 16) * 0.34),
        x = b.x + Math.cos(an) * b.r * 0.96,
        y = b.y + Math.sin(an) * b.r * 0.96;
      if (y > top(x) + 2 && y < base - 2 && ok(x, y)) {
        pen ? c.lineTo(x, y) : c.moveTo(x, y);
        pen = 1;
      } else pen = 0;
    }
  }
  c.stroke();
  c.globalAlpha = 0.5;
  c.lineWidth = Math.max(0.4, 0.5 * sc);
  c.beginPath();
  seg(c, xa + bs[0].r * 0.5, base, xb - bs[m - 1].r * 0.5, base, ok, 0, 6);
  c.stroke();
  c.globalAlpha = 1;
}
function rain(c, o, x0, x1, y0, y1, n, seed, sl) {
  const { a, p, ok, ink, acc, sc, S } = o,
    H = y1 - y0;
  if (H < 10) return;
  const L = Math.max(6, S * 0.075),
    fall = p * S * 2.4,
    pi = new Path2D(),
    pa = new Path2D();
  for (let i = 0; i < n; i++) {
    if (R(i, seed) > a * 1.1) continue;
    const yy = (R(i, seed + 2) * H + fall * (0.75 + 0.5 * R(i, seed + 1))) % H,
      y = y0 + yy,
      x = x0 + R(i, seed + 3) * (x1 - x0) + yy * sl,
      l = L * (0.55 + 0.7 * R(i, seed + 4)) * cl(yy / (H * 0.1), 0, 1) * cl((H - yy) / (H * 0.08), 0, 1);
    if (l < 1.5 || !ok(x, y, 1) || !ok(x - sl * l, y - l, 1)) continue;
    const P = R(i, seed + 5) < 0.12 ? pa : pi;
    P.moveTo(x, y);
    P.lineTo(x - sl * l, y - l);
  }
  c.lineCap = 'round';
  c.lineWidth = Math.max(0.5, 0.8 * sc);
  c.strokeStyle = ink;
  c.stroke(pi);
  c.strokeStyle = acc;
  c.stroke(pa);
  c.lineWidth = Math.max(0.4, 0.6 * sc);
  c.strokeStyle = ink;
  for (let k = 0; k < 7; k++) {
    const ph = (p * 1.6 + R(k, seed + 9)) % 1,
      x = x0 + R(k, seed + 10) * (x1 - x0) + H * sl,
      r = (2 + ph * 11) * sc;
    if (!ok(x, y1, r)) continue;
    c.globalAlpha = (1 - ph) * 0.65 * sm(a * 2);
    c.beginPath();
    c.ellipse(x, y1, r, r * 0.26, 0, 0, TAU);
    c.stroke();
  }
  c.globalAlpha = 1;
}
function weather(c, o) {
  const { w, h, cy, S, a, p, sc } = o;
  if (a < 0.01) return;
  const dr = (p - (o.i ?? 7)) * S,
    gr = 0.6 + 0.4 * sm(a * 1.4),
    ga = sm(a * 2);
  const CL = [
    [w * 0.75 + dr * 0.35, cy - S * 0.42, Math.min(w * 0.42, S * 2.5), Math.min(S * 0.5, w * 0.12), 3],
    [w * 0.47 + dr * 0.55, cy - S * 1.22, Math.min(w * 0.26, S * 1.5), Math.min(S * 0.3, w * 0.075), 5],
    [w * 0.99 + dr * 0.22, cy - S * 1.02, Math.min(w * 0.3, S * 1.8), Math.min(S * 0.4, w * 0.09), 7],
  ];
  const yb = Math.min(h - 26, cy + S * 2.2);
  for (const j of [0, 2]) {
    const [x, b, cw] = CL[j];
    rain(c, o, x - cw * 0.4 * gr, x + cw * 0.4 * gr, b, yb, Math.round(cw / (4.2 * sc)), 400 + j * 20, 0.16);
  }
  c.globalAlpha = ga;
  for (const [x, b, cw, ch, sd] of CL) cloud(c, o, x, b, cw, ch, sd, gr * ga);
  c.globalAlpha = 1;
}

register('worm', {
  id: 'swarm',
  label: 'Murmuration',
  draw: (c, O) =>
    swarm(
      c,
      O.w * 0.6,
      O.cy,
      O.w * 0.56,
      O.S * 1.45,
      O.a,
      O.p,
      O.ok,
      O.ink,
      O.acc,
      Math.round(260 + O.w * 0.22),
      O.sc,
    ),
});
register('defenestration', { id: 'window', label: 'Window', draw: (c, O) => defen(c, O) });

register('zugzwang', {
  id: 'board',
  label: 'Tilted board',
  draw: (c, O) => {
    const Bd = Math.min(O.S * 1.95, O.w * 0.36, O.h * 0.6);
    chess(c, O, O.w - O.g * 0.6 - Bd * 0.76, O.cy + O.S * 0.1, Bd, 0.62 + (O.p - O.i) * 0.12, 0.56);
  },
});

register('weather', { id: 'clouds', label: 'Cumulus and rain', draw: (c, O) => weather(c, O) });

export { PI, TAU, R, cl, sm, SYM, MONO, trace, seg, cloud, rain, register };
