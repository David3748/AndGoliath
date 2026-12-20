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
const INS = [
  [-0.17, 0.03],
  [-0.07, 0.03],
  [0.07, 0.03],
  [0.17, 0.03],
  [-0.11, 0.11],
  [0.11, 0.11],
];
function bird(c, x, y, s, f) {
  c.beginPath();
  c.ellipse(x, y - s * 0.8, s * 1.05, s * 0.6, -0.22 * f, 0, TAU);
  c.moveTo(x + f * s * 1.32, y - s * 1.42);
  c.arc(x + f * s * 0.9, y - s * 1.42, s * 0.42, 0, TAU);
  c.moveTo(x - f * s * 0.7, y - s * 0.85);
  c.lineTo(x - f * s * 1.95, y - s * 0.32);
  c.lineTo(x - f * s * 1.75, y - s * 0.12);
  c.closePath();
  c.moveTo(x + f * s * 1.28, y - s * 1.55);
  c.lineTo(x + f * s * 1.75, y - s * 1.4);
  c.lineTo(x + f * s * 1.28, y - s * 1.3);
  c.fill();
  c.beginPath();
  c.moveTo(x - s * 0.15, y - s * 0.3);
  c.lineTo(x - s * 0.15, y);
  c.moveTo(x + s * 0.25, y - s * 0.3);
  c.lineTo(x + s * 0.25, y);
  c.stroke();
}
function wires(c, o) {
  const { w, cy, S, a, p, ok, ink, acc, sc, paper } = o;
  if (a < 0.01) return;
  const vx = Math.max(w * 0.6, w - S * 3.3),
    hy = cy + S * 0.1,
    G = S * 0.55,
    Hp = S * 1.55,
    X0 = S * 1.15,
    D = 0.62;
  const zc = X0 / Math.max(40, w + 60 - vx),
    zlo = Math.max(0.06, Math.min(zc * 0.95, 0.6)),
    ph = p * 1.1,
    b0 = Math.floor(ph),
    fr = ph - b0,
    al = sm(a * 2.5);
  const SX = (X, z) => vx + X / z,
    SY = (Y, z) => hy - (Y - G) / z,
    fade = (z) => al * cl((15 - z) / 7, 0, 1);
  const P = [];
  for (let k = -1; k < 60; k++) {
    const z = zlo + (k + 1 - fr) * D;
    if (z > 15) break;
    P.push({ z, id: k + b0, top: Hp * sm(a * 1.9 - z * 0.05) });
  }
  const wy = (A, B, t, dy) =>
    Math.max(Hp * 0.02, A.top + (B.top - A.top) * t - dy * Hp - Hp * 0.05 * 4 * t * (1 - t));
  c.lineCap = 'butt';
  c.strokeStyle = ink;
  // ground line and horizon
  c.globalAlpha = al * 0.35;
  c.lineWidth = Math.max(0.5, 0.6 * sc);
  c.beginPath();
  seg(c, vx, hy, SX(X0 * 1.04, 0.2), SY(0, 0.2), ok, 0, 6);
  seg(c, vx - S * 1.3, hy, w, hy, ok, 0, 6);
  c.stroke();
  // poles and crossarms
  for (const Q of P) {
    if (Q.z < 0.06) continue;
    const f = fade(Q.z);
    if (f < 0.01) continue;
    const x = SX(X0, Q.z),
      yb = SY(0, Q.z),
      yt = SY(Q.top, Q.z),
      pw = Math.max(0.8, (S * 0.042) / Q.z);
    if (x - pw - (S * 0.3) / Q.z > w) continue;
    c.globalAlpha = f;
    c.lineWidth = pw;
    c.beginPath();
    trace(c, cl(Math.round((yb - yt) / 8), 4, 240), (t) => [x, yb + (yt - yb) * t], ok, pw * 0.5);
    c.stroke();
    c.lineWidth = Math.max(0.6, (S * 0.02) / Q.z);
    c.beginPath();
    for (const [hw, dy] of [
      [0.2, 0.03],
      [0.14, 0.11],
    ]) {
      const y = SY(Q.top - dy * Hp, Q.z);
      seg(c, SX(X0 - hw * Hp, Q.z), y, SX(X0 + hw * Hp, Q.z), y, ok, 0, 6);
    }
    const y1 = SY(Q.top - 0.03 * Hp, Q.z),
      y2 = SY(Q.top - 0.09 * Hp, Q.z);
    seg(c, x, y2, SX(X0 - 0.12 * Hp, Q.z), y1, ok, 0, 5);
    seg(c, x, y2, SX(X0 + 0.12 * Hp, Q.z), y1, ok, 0, 5);
    c.stroke();
    if (Q.id % 3 == 0 && Q.z < 7) {
      const tw = (S * 0.075) / Q.z,
        th = (S * 0.13) / Q.z,
        tx = x + pw * 0.5,
        ty = SY(Q.top - 0.19 * Hp, Q.z);
      if (ok(tx + tw / 2, ty + th / 2, th * 0.6)) {
        c.lineWidth = Math.max(0.5, (S * 0.008) / Q.z);
        c.beginPath();
        c.rect(tx, ty, tw, th);
        if (paper) {
          c.fillStyle = paper;
          c.fill();
        }
        for (let k = 1; k < 4; k++) {
          c.moveTo(tx, ty + (th * k) / 4);
          c.lineTo(tx + tw, ty + (th * k) / 4);
        }
        c.stroke();
      }
    }
  }
  // the six lines, one carried in the accent
  for (let j = 0; j < P.length - 1; j++) {
    const A = P[j],
      B = P[j + 1];
    if (B.z <= 0.07) continue;
    const f = fade(A.z);
    if (f < 0.01) continue;
    const t0 = A.z < 0.07 ? (0.07 - A.z) / (B.z - A.z) : 0,
      n = cl(Math.round(44 / Math.max(A.z, 0.3)), 6, 72);
    c.globalAlpha = f;
    c.lineWidth = cl(1.25 / Math.max(A.z, 0.3), 0.45, 1.5) * sc;
    for (const pass of [0, 1]) {
      c.beginPath();
      INS.forEach(([dx, dy], q) => {
        if ((q == 3) != !!pass) return;
        trace(
          c,
          n,
          (t) => {
            t = t0 + (1 - t0) * t;
            const z = A.z + (B.z - A.z) * t;
            return [SX(X0 + dx * Hp, z), SY(wy(A, B, t, dy), z)];
          },
          ok,
          0,
        );
      });
      c.strokeStyle = pass ? acc : ink;
      c.stroke();
    }
  }
  c.strokeStyle = ink;
  // insulators
  c.fillStyle = acc;
  for (const Q of P) {
    if (Q.z < 0.07) continue;
    const f = fade(Q.z);
    if (f < 0.01) continue;
    c.globalAlpha = f;
    const ir = Math.max(0.7, (S * 0.012) / Q.z);
    c.beginPath();
    for (const [dx, dy] of INS) {
      const ix = SX(X0 + dx * Hp, Q.z),
        iy = SY(Q.top - dy * Hp, Q.z) - ir * 0.6;
      if (ok(ix, iy, ir)) {
        c.moveTo(ix + ir, iy);
        c.arc(ix, iy, ir, 0, TAU);
      }
    }
    c.fill();
  }
  // birds on the wire
  c.fillStyle = ink;
  for (let j = 0; j < P.length - 1; j++) {
    const A = P[j],
      B = P[j + 1],
      id = A.id;
    if (R(id, 140) > 0.62) continue;
    const nb = 1 + Math.floor(R(id, 141) * 3);
    for (let b = 0; b < nb; b++) {
      if (a < 0.3 + 0.55 * R(id, 150 + b)) continue;
      const t = 0.15 + 0.7 * R(id, 142 + b),
        z = A.z + (B.z - A.z) * t;
      if (z < 0.35 || z > 6) continue;
      const [dx, dy] = INS[R(id, 160 + b) < 0.5 ? 1 : 4],
        x = SX(X0 + dx * Hp, z),
        y = SY(wy(A, B, t, dy), z),
        s = (S * 0.03) / z;
      if (s < 1.2 || !ok(x, y - s, s * 2)) continue;
      c.globalAlpha = fade(z);
      c.lineWidth = Math.max(0.4, s * 0.18);
      bird(c, x, y, s, R(id, 170 + b) < 0.5 ? 1 : -1);
    }
  }
  c.globalAlpha = 1;
}

/* ---- v. east of eden: a botanical plate that grows as you arrive ---- */
function botany(c, o, rx, ry, an0, L, maxD, seed) {
  const { a, p, ok, ink, acc, paper, sc } = o;
  if (a < 0.01) return;
  const TS = 0.14,
    END = (maxD + 1) * TS + 0.2,
    g = sm(a) * END,
    B = [];
  const grow = (x, y, an, len, d, id, t0) => {
    const bend = (R(id, seed) - 0.5) * 0.7 + Math.sin(p * 1.15 + id * 0.8) * 0.03 * (d + 1);
    const x1 = x + Math.cos(an) * len * 0.55,
      y1 = y + Math.sin(an) * len * 0.55,
      ae = an + bend,
      x2 = x1 + Math.cos(ae) * len * 0.5,
      y2 = y1 + Math.sin(ae) * len * 0.5;
    const kids = d < maxD ? (d < 2 || R(id, seed + 1) < 0.6 ? 2 : 1) : 0;
    B.push({ x, y, x1, y1, x2, y2, d, id, len, t0, u: cl((g - t0) / TS, 0, 1), kids });
    if (!kids) return;
    const sp = 0.5 + R(id, seed + 2) * 0.35,
      sk = R(id, seed + 3) < 0.5 ? 1 : -1;
    grow(x2, y2, ae + sk * sp * 0.32, len * (0.74 + R(id, seed + 4) * 0.1), d + 1, id * 2 + 1, t0 + TS);
    if (kids > 1)
      grow(
        x2,
        y2,
        ae - sk * sp * (1.1 + R(id, seed + 5) * 0.3),
        len * (0.58 + R(id, seed + 6) * 0.12),
        d + 1,
        id * 2 + 2,
        t0 + TS,
      );
  };
  grow(rx, ry, an0, L, 0, 1, 0);
  const Q = (b, t) => {
    const s = 1 - t;
    return [s * s * b.x + 2 * s * t * b.x1 + t * t * b.x2, s * s * b.y + 2 * s * t * b.y1 + t * t * b.y2];
  };
  const Tn = (b, t) =>
    Math.atan2((1 - t) * (b.y1 - b.y) + t * (b.y2 - b.y1), (1 - t) * (b.x1 - b.x) + t * (b.x2 - b.x1));
  c.strokeStyle = ink;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const b of B) {
    if (b.u <= 0) continue;
    c.lineWidth = Math.max(0.55, (2.8 - b.d * 0.44) * sc);
    c.beginPath();
    trace(c, 14, (t) => Q(b, t * b.u), ok, 1);
    c.stroke();
  }
  // leaves with midribs and veins
  const lw = Math.max(0.5, 0.75 * sc);
  for (const b of B) {
    for (let j = 0; j < 3; j++) {
      const tj = 0.3 + j * 0.25;
      if (b.u <= tj) continue;
      const s = sm(((b.u - tj) / (1.02 - tj)) * 1.6),
        h2 = b.id * 5 + j,
        side = (j + b.id) % 2 ? 1 : -1,
        an = Tn(b, tj) + side * (0.62 + 0.4 * R(h2, seed + 7)),
        ll = b.len * 0.42 * (1 - b.d * 0.05) * (0.75 + 0.45 * R(h2, seed + 8)) * s;
      if (ll < 2.5) continue;
      const [bx, by] = Q(b, tj),
        ca = Math.cos(an),
        sa = Math.sin(an),
        tx = bx + ca * ll,
        ty = by + sa * ll;
      if (!ok(bx + ca * ll * 0.5, by + sa * ll * 0.5, ll * 0.5)) continue;
      const wv = ll * 0.32,
        mx = bx + ca * ll * 0.5,
        my = by + sa * ll * 0.5;
      c.lineWidth = lw;
      c.beginPath();
      c.moveTo(bx, by);
      c.quadraticCurveTo(mx - sa * wv, my + ca * wv, tx, ty);
      c.quadraticCurveTo(mx + sa * wv * 0.85, my - ca * wv * 0.85, bx, by);
      if (paper) {
        c.fillStyle = paper;
        c.fill();
      }
      c.stroke();
      c.lineWidth = lw * 0.65;
      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(tx - ca * ll * 0.08, ty - sa * ll * 0.08);
      for (const v of [0.26, 0.44, 0.62, 0.78])
        for (const sd of [-1, 1]) {
          const vx = bx + ca * ll * v,
            vy = by + sa * ll * v,
            va = an + sd * 0.8,
            vl = ll * 0.19 * (1 - v * 0.55);
          c.moveTo(vx, vy);
          c.lineTo(vx + Math.cos(va) * vl, vy + Math.sin(va) * vl);
        }
      c.stroke();
    }
  }
  // blossoms, buds, and the fruit
  for (const b of B) {
    if (!b.kids && b.u >= 1) {
      const s = sm((g - b.t0 - TS) / 0.18);
      if (s < 0.02) continue;
      const x = b.x2,
        y = b.y2,
        rb = L * 0.085 * s;
      if (!ok(x, y, rb * 1.6)) continue;
      c.lineWidth = lw;
      if (R(b.id, seed + 9) < 0.55) {
        const r0 = R(b.id, seed + 11) * TAU;
        c.beginPath();
        for (let k = 0; k < 5; k++) {
          const th = r0 + (k * TAU) / 5,
            qx = x + Math.cos(th) * rb * 0.95,
            qy = y + Math.sin(th) * rb * 0.95;
          c.moveTo(qx + Math.cos(th) * rb * 0.62, qy + Math.sin(th) * rb * 0.62);
          c.ellipse(qx, qy, rb * 0.62, rb * 0.42, th, 0, TAU);
        }
        if (paper) {
          c.fillStyle = paper;
          c.fill();
        }
        c.stroke();
        c.beginPath();
        for (let k = 0; k < 5; k++) {
          const th = r0 + (k * TAU) / 5 + 0.63;
          c.moveTo(x, y);
          c.lineTo(x + Math.cos(th) * rb * 0.6, y + Math.sin(th) * rb * 0.6);
        }
        c.lineWidth = lw * 0.6;
        c.stroke();
        c.fillStyle = acc;
        c.beginPath();
        c.arc(x, y, rb * 0.3, 0, TAU);
        c.fill();
        c.lineWidth = lw;
        c.stroke();
      } else {
        c.fillStyle = acc;
        c.beginPath();
        c.ellipse(x, y, rb * 0.55, rb * 0.32, Tn(b, 1), 0, TAU);
        c.fill();
        c.stroke();
      }
    }
    if (b.d == 2 && R(b.id, seed + 10) < 0.5 && b.u > 0.65) {
      const s = sm((b.u - 0.65) / 0.35),
        [x0, y0] = Q(b, 0.6),
        r = L * 0.075 * s,
        ax = x0 + Math.sin(p * 1.3 + b.id) * L * 0.015,
        ay = y0 + L * 0.11 * s;
      if (r < 1.5 || !ok(ax, ay + r, r * 1.3)) continue;
      c.lineWidth = lw;
      c.beginPath();
      c.moveTo(x0, y0);
      c.quadraticCurveTo(x0, ay - r * 0.3, ax, ay + r * 0.25);
      c.stroke();
      c.beginPath();
      c.moveTo(ax, ay + r * 0.25);
      c.bezierCurveTo(ax + r * 0.5, ay - r * 0.15, ax + r * 1.15, ay + r * 0.25, ax + r, ay + r * 1.1);
      c.bezierCurveTo(ax + r * 0.9, ay + r * 1.8, ax + r * 0.35, ay + r * 2.05, ax, ay + r * 1.85);
      c.bezierCurveTo(ax - r * 0.35, ay + r * 2.05, ax - r * 0.9, ay + r * 1.8, ax - r, ay + r * 1.1);
      c.bezierCurveTo(ax - r * 1.15, ay + r * 0.25, ax - r * 0.5, ay - r * 0.15, ax, ay + r * 0.25);
      c.fillStyle = acc;
      c.fill();
      c.stroke();
      c.beginPath();
      for (let k = 0; k < 4; k++) {
        const yy = ay + r * (0.9 + k * 0.25);
        c.moveTo(ax + r * (0.35 + k * 0.05), yy);
        c.quadraticCurveTo(ax + r * 0.75, yy + r * 0.08, ax + r * (0.85 - k * 0.08), yy - r * 0.12);
      }
      c.lineWidth = lw * 0.6;
      c.stroke();
      c.strokeStyle = paper ? o.C.halo : acc;
      c.lineWidth = Math.max(0.8, r * 0.12);
      c.beginPath();
      c.arc(ax - r * 0.2, ay + r * 1.05, r * 0.5, PI * 1.05, PI * 1.45);
      c.stroke();
      c.strokeStyle = ink;
    }
  }
}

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
function planet(c, o, px, py, Rp, fill) {
  const { ink, acc, paper, sc, ok } = o;
  if (fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(px, py, Rp, 0, TAU);
    c.fill();
  }
  const hs = Math.max(2.5, 3.1 * sc);
  c.strokeStyle = ink;
  c.lineWidth = Math.max(0.45, 0.6 * sc);
  c.lineCap = 'butt';
  c.beginPath();
  for (let y = py - Rp + hs * 0.5; y < py + Rp; y += hs) {
    const dy = y - py,
      ch = Math.sqrt(Rp * Rp - dy * dy);
    seg(c, px + ch * (0.1 - (0.35 * dy) / Rp), y, px + ch, y, ok, 0, 8);
  }
  for (let y = py - Rp + hs; y < py + Rp; y += hs) {
    const dy = y - py,
      ch = Math.sqrt(Rp * Rp - dy * dy);
    seg(c, px + ch * (0.6 - (0.2 * dy) / Rp), y, px + ch, y, ok, 0, 8);
  }
  c.stroke();
  c.beginPath();
  c.lineWidth = Math.max(0.5, 0.7 * sc);
  for (let i = 0; i < 6; i++) {
    const an = PI * (1.05 + R(i, 201) * 0.65),
      rr = Rp * (0.3 + R(i, 202) * 0.55),
      x = px + Math.cos(an) * rr,
      y = py + Math.sin(an) * rr,
      r = Rp * (0.02 + R(i, 203) * 0.04),
      fz = Math.sqrt(1 - (rr / Rp) ** 2),
      k = 0.35 + 0.65 * fz;
    if (!ok(x, y, r)) continue;
    c.moveTo(x + Math.cos(an + PI * 0.15) * r * k, y + Math.sin(an + PI * 0.15) * r);
    c.ellipse(x, y, r * k, r, an, PI * 0.15, PI * 1.15);
  }
  c.stroke();
  c.beginPath();
  c.ellipse(px - Rp * 0.12, py - Rp * 0.9, Rp * 0.22, Rp * 0.07, -0.12, 0, TAU);
  if (paper) {
    c.fillStyle = paper;
    c.fill();
  }
  if (ok(px - Rp * 0.12, py - Rp * 0.9, Rp * 0.2)) c.stroke();
  c.lineWidth = Math.max(0.9, 1.4 * sc);
  c.beginPath();
  trace(c, 120, (t) => [px + Math.cos(t * TAU) * Rp, py + Math.sin(t * TAU) * Rp], ok, 0);
  c.stroke();
  c.strokeStyle = acc;
  c.lineWidth = Math.max(1, 1.8 * sc);
  c.lineCap = 'round';
  c.beginPath();
  trace(
    c,
    30,
    (t) => {
      const an = PI * (1.08 + t * 0.36);
      return [px + Math.cos(an) * Rp * 0.93, py + Math.sin(an) * Rp * 0.93];
    },
    ok,
    0,
  );
  c.stroke();
  c.strokeStyle = ink;
}
function orbit(c, o, px, py, rx, ry, rot, Rp, rev, moons) {
  const { ink, ok, sc, paper } = o,
    cr = Math.cos(rot),
    sr = Math.sin(rot),
    n = Math.max(90, ((rx + ry) / 2) | 0);
  const at = (t) => {
    const ex = Math.cos(t) * rx,
      ey = Math.sin(t) * ry,
      x = px + ex * cr - ey * sr,
      y = py + ex * sr + ey * cr;
    return [x, y, Math.sin(t) < 0 && (x - px) ** 2 + (y - py) ** 2 < Rp * Rp * 1.08];
  };
  c.strokeStyle = ink;
  c.lineWidth = Math.max(0.5, 0.65 * sc);
  c.beginPath();
  let pen = 0;
  for (let i = 0; i <= n * rev; i++) {
    const [x, y, hid] = at((i / n) * TAU + 0.9);
    if (!hid && ok(x, y) && i % 6 < 4) {
      pen ? c.lineTo(x, y) : c.moveTo(x, y);
      pen = 1;
    } else pen = 0;
  }
  c.stroke();
  for (const [th, r] of moons) {
    const [x, y, hid] = at(th);
    if (hid || !ok(x, y, r * 1.4) || rev < 0.98) continue;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    if (paper) {
      c.fillStyle = paper;
      c.fill();
    }
    c.lineWidth = Math.max(0.6, 0.9 * sc);
    c.stroke();
    c.beginPath();
    c.lineWidth = Math.max(0.4, 0.5 * sc);
    for (let yy = y - r + 1.6; yy < y + r; yy += Math.max(1.6, 2 * sc)) {
      const ch = Math.sqrt(r * r - (yy - y) ** 2);
      c.moveTo(x + ch * 0.15, yy);
      c.lineTo(x + ch, yy);
    }
    c.stroke();
  }
}
function stars(c, o, n, x0, y0, W, H, avoid, seed) {
  const { a, p, ok, ink, acc, sc } = o;
  if (W <= 0 || H <= 0) return;
  const dots = new Path2D(),
    sp = new Path2D();
  for (let i = 0; i < n; i++) {
    if (R(i, seed) > a * 1.15) continue;
    const x = x0 + R(i, seed + 1) * W,
      y = y0 + R(i, seed + 2) * H;
    if (!ok(x, y, 4) || avoid(x, y)) continue;
    const tw = 0.6 + 0.4 * Math.sin(p * 2.6 + i * 1.7);
    if (R(i, seed + 3) < 0.13) {
      const s = (3 + R(i, seed + 4) * 4.5) * sc * tw;
      sp.moveTo(x, y - s);
      sp.quadraticCurveTo(x, y, x + s * 0.8, y);
      sp.quadraticCurveTo(x, y, x, y + s);
      sp.quadraticCurveTo(x, y, x - s * 0.8, y);
      sp.quadraticCurveTo(x, y, x, y - s);
    } else {
      const r = (0.45 + R(i, seed + 4) ** 2 * 1.3) * sc * (0.85 + 0.15 * tw);
      dots.moveTo(x + r, y);
      dots.arc(x, y, r, 0, TAU);
    }
  }
  c.fillStyle = ink;
  c.fill(dots);
  c.fillStyle = acc;
  c.fill(sp);
}
const SCO = [
  [-1.18, -0.62],
  [-1.02, -0.86],
  [-0.96, -0.5],
  [-0.74, -0.38],
  [-0.5, -0.3],
  [-0.28, -0.14],
  [-0.12, 0.08],
  [-0.04, 0.34],
  [0.1, 0.56],
  [0.34, 0.66],
  [0.56, 0.56],
  [0.62, 0.36],
  [0.5, 0.24],
];
function scorpius(c, o, cx, cy, s, a) {
  const { ok, ink, acc, sc } = o,
    pts = SCO.map(([u, v]) => [cx + u * s, cy + v * s]),
    f = sm(a * 1.6 - 0.3) * (pts.length - 1);
  c.strokeStyle = ink;
  c.lineWidth = Math.max(0.4, 0.55 * sc);
  c.lineCap = 'round';
  c.beginPath();
  const link = (A, B, t) => {
    const n = Math.max(2, (Math.hypot(B[0] - A[0], B[1] - A[1]) / 3) | 0);
    let pen = 0;
    for (let i = 0; i <= n * t; i++) {
      const x = A[0] + ((B[0] - A[0]) * i) / n,
        y = A[1] + ((B[1] - A[1]) * i) / n;
      if (i % 3 < 2 && ok(x, y) && i > 1 && i < n - 1) {
        pen ? c.lineTo(x, y) : c.moveTo(x, y);
        pen = 1;
      } else pen = 0;
    }
  };
  link(pts[1], pts[3], cl(f, 0, 1));
  link(pts[0], pts[2], cl(f, 0, 1));
  link(pts[2], pts[3], cl(f, 0, 1));
  for (let i = 3; i < pts.length - 1; i++) link(pts[i], pts[i + 1], cl(f - (i - 3), 0, 1));
  c.stroke();
  c.fillStyle = ink;
  c.beginPath();
  pts.forEach(([x, y], i) => {
    if (i == 4 || !ok(x, y, 3)) return;
    const r = (1.1 + R(i, 77) * 0.9) * sc;
    c.moveTo(x + r, y);
    c.arc(x, y, r, 0, TAU);
  });
  c.fill();
  const [x, y] = pts[4],
    r = 6 * sc * sm(a * 1.5);
  if (ok(x, y, r)) {
    c.fillStyle = acc;
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.quadraticCurveTo(x, y, x, y + r);
    c.quadraticCurveTo(x, y, x - r, y);
    c.quadraticCurveTo(x, y, x, y - r);
    c.fill();
    c.fillStyle = ink;
    c.beginPath();
    c.arc(x, y, 1.5 * sc, 0, TAU);
    c.fill();
  }
}
function sky(c, o) {
  const { w, cy, S, a, p, ok, ink, acc, sc } = o;
  if (a < 0.01) return;
  const Rp = Math.min(S * 0.98, w * 0.29),
    px = w - Rp * 0.6,
    py = cy + S * 0.22 + (1 - sm(a)) * S * 0.85,
    ga = sm(a * 1.8);
  const inP = (x, y) => (x - px) ** 2 + (y - py) ** 2 < Rp * Rp * 1.12;
  stars(c, o, Math.round(55 + w * 0.06), o.x0, cy - S * 1.7, w - o.x0, S * 3.4, inP, 300);
  scorpius(c, o, px - Rp * 1.5, cy - S * 0.62, S * 0.46, a);
  c.globalAlpha = ga;
  const gr = c.createRadialGradient(px - Rp * 0.45, py - Rp * 0.5, Rp * 0.05, px, py, Rp);
  gr.addColorStop(0, o.C.planet[0]);
  gr.addColorStop(1, o.C.planet[1]);
  planet(c, o, px, py, Rp, gr);
  orbit(c, o, px, py, Rp * 1.5, Rp * 0.34, -0.3, Rp, ga, [[2.5 + p * 0.9, Rp * 0.07]]);
  orbit(c, o, px, py, Rp * 2.15, Rp * 0.56, -0.3, Rp, ga, [[3.9 - p * 0.55, Rp * 0.05]]);
  c.globalAlpha = 1;
}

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
register('wire', { id: 'poles', label: 'Telephone poles', draw: (c, O) => wires(c, O) });
register('eden', {
  id: 'botany',
  label: 'Botanical plate',
  draw: (c, O) =>
    botany(c, O, O.w - O.g * 0.9, O.cy + O.S * 1.5, -PI / 2 - 0.5, Math.min(O.S * 0.62, O.w * 0.2), 5, 11),
});
register('zugzwang', {
  id: 'board',
  label: 'Tilted board',
  draw: (c, O) => {
    const Bd = Math.min(O.S * 1.95, O.w * 0.36, O.h * 0.6);
    chess(c, O, O.w - O.g * 0.6 - Bd * 0.76, O.cy + O.S * 0.1, Bd, 0.62 + (O.p - O.i) * 0.12, 0.56);
  },
});
register('redrising', { id: 'mars', label: 'Engraved Mars', draw: (c, O) => sky(c, O) });
register('weather', { id: 'clouds', label: 'Cumulus and rain', draw: (c, O) => weather(c, O) });

export { PI, TAU, R, cl, sm, SYM, MONO, trace, seg, cloud, rain, register };
