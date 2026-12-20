import * as K from '../pen.js';

/* Books, group one (second pass, researched): HPMOR, The Wheel of Time, Tomorrow x3, The Years of Lyndon Johnson,
   Replacing Guilt, Strangers Drowning, The Myth of Sisyphus. Research notes: scripts/research/g01-books.md */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;

  /* ---------------- shared pen helpers (local frames: F(u,v) -> screen) ---------------- */
  const LW = (O, k) => Math.max(0.45, k * O.sc);
  const Ub = (O) => Math.min(O.S * 1.05, O.w * 0.25);
  const mk = (cx, cy, U, rot = 0) => {
    const ca = Math.cos(rot),
      sa = Math.sin(rot);
    return (u, v) => [cx + (u * ca - v * sa) * U, cy + (u * sa + v * ca) * U];
  };
  const ln = (c, ok, x1, y1, x2, y2) => {
    if (Math.abs(x2 - x1) + Math.abs(y2 - y1) < 24 && ok(x1, y1, 0) && ok(x2, y2, 0)) {
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
    } else seg(c, x1, y1, x2, y2, ok, 0, 5);
  };
  const L = (c, ok, F, u1, v1, u2, v2) => {
    const A = F(u1, v1),
      B = F(u2, v2);
    ln(c, ok, A[0], A[1], B[0], B[1]);
  };
  const PL = (c, ok, F, pts, close) => {
    const Q = pts.map((q) => F(q[0], q[1]));
    for (let i = 0; i < Q.length - 1; i++) ln(c, ok, Q[i][0], Q[i][1], Q[i + 1][0], Q[i + 1][1]);
    if (close && Q.length > 2) ln(c, ok, Q[Q.length - 1][0], Q[Q.length - 1][1], Q[0][0], Q[0][1]);
  };
  const EL = (c, ok, F, u, v, ru, rv, a0 = 0, a1 = TAU, rot = 0, n = 40) => {
    const cr = Math.cos(rot),
      sr = Math.sin(rot);
    trace(
      c,
      n,
      (t) => {
        const an = a0 + (a1 - a0) * t,
          x = Math.cos(an) * ru,
          y = Math.sin(an) * rv;
        return F(u + x * cr - y * sr, v + x * sr + y * cr);
      },
      ok,
      0,
    );
  };
  const CV = (c, ok, F, n, f) =>
    trace(
      c,
      n,
      (t) => {
        const q = f(t);
        return q ? F(q[0], q[1]) : null;
      },
      ok,
      0,
    );
  const bez = (p0, p1, p2, p3) => (t) => {
    const u = 1 - t;
    return [
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ];
  };
  const ellP = (u, v, ru, rv, n = 28, a0 = 0, a1 = TAU) => {
    const o = [];
    for (let i = 0; i <= n; i++) {
      const an = a0 + ((a1 - a0) * i) / n;
      o.push([u + Math.cos(an) * ru, v + Math.sin(an) * rv]);
    }
    return o;
  };
  const fillL = (c, F, pts, col) => {
    if (!col) return;
    c.fillStyle = col;
    c.beginPath();
    pts.forEach((q, i) => {
      const s = F(q[0], q[1]);
      i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]);
    });
    c.closePath();
    c.fill();
  };
  const inP = (P) => {
    const n = P.length;
    return (x, y) => {
      let s = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const yi = P[i][1],
          yj = P[j][1];
        if (yi > y != yj > y && x < ((P[j][0] - P[i][0]) * (y - yi)) / (yj - yi) + P[i][0]) s = !s;
      }
      return s;
    };
  };
  /* hatch a local-space region: ins(u,v) test, box [u0,v0,u1,v1], angle, gap (local units) */
  function HT(c, ok, F, ins, box, ang, gap, st = 0.02) {
    const [u0, v0, u1, v1] = box,
      cx = (u0 + u1) / 2,
      cy = (v0 + v1) / 2,
      D = Math.hypot(u1 - u0, v1 - v0) / 2,
      ca = Math.cos(ang),
      sa = Math.sin(ang);
    for (let s = -D; s <= D; s += gap) {
      let pen = 0,
        lx = 0,
        ly = 0;
      for (let t = -D; t <= D + st; t += st) {
        const u = cx + t * ca - s * sa,
          v = cy + t * sa + s * ca;
        let good = t <= D && ins(u, v),
          X = 0,
          Y = 0;
        if (good) {
          [X, Y] = F(u, v);
          good = ok(X, Y, 0);
        }
        if (good) {
          if (!pen) c.moveTo(X, Y);
          pen = 1;
          lx = X;
          ly = Y;
        } else {
          if (pen) c.lineTo(lx, ly);
          pen = 0;
        }
      }
    }
  }
  const DOT = (c, ok, F, u, v, r, U) => {
    const [x, y] = F(u, v),
      rr = r * U;
    if (ok(x, y, rr)) {
      c.moveTo(x + rr, y);
      c.arc(x, y, rr, 0, TAU);
    }
  };
  const ok4 = (O, x, y, hw, hh) =>
    O.ok(x, y, hh) && O.ok(x - hw, y - hh * 0.4, 0) && O.ok(x + hw, y - hh * 0.4, 0);
  const txt = (c, O, F, s, u, v, size, col, style = '', mono = 0, align = 'center', rot = 0) => {
    const [x, y] = F(u, v);
    c.font = `${style} ${size}px ${mono ? K.MONO : 'Georgia,serif'}`;
    const tw = c.measureText(s).width;
    if (!ok4(O, x + (align == 'left' ? tw / 2 : 0), y, tw / 2 + 2, size)) return;
    c.save();
    c.translate(x, y);
    if (rot) c.rotate(rot);
    c.textAlign = align;
    c.fillStyle = col;
    c.fillText(s, 0, 0);
    c.restore();
  };
  const st = (c, col, lw) => {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke();
  };
  const B = (c) => {
    c.beginPath();
    return c;
  };
  /* guard: skip degenerate sizes (a zero-width canvas would make the frame scale 0) */
  const G = (f) => (c, O) => {
    if (Ub(O) > 4 && isFinite(O.p)) f(c, O);
  };

  /* ======================= HPMOR ======================= */
  /* Harry's Time-Turner: hourglass in two gimbal rings, McGonagall's lock, a six-hour loop dial; the mokeskin pouch */
  function turner(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      e = sm(a * 1.5),
      lw = LW(O, 0.75),
      cx = w * 0.71,
      yy = cy + U * 0.08 - dp * U * 0.12;
    let F = mk(cx, yy, U);
    // A minute track cut into the dial, with a second scale for the six-hour loop.
    const hours = ['', 'I', 'II', 'III', 'IV', 'V', '', 'VII', 'VIII', 'IX', 'X', 'XI'];
    c.save();
    const polar = (angle, radius) => [Math.sin(angle) * radius, -Math.cos(angle) * radius];
    for (let minute = 0; minute < 60; minute++) {
      const angle = (minute * TAU) / 60;
      if (minute % 5) {
        B(c);
        L(c, ok, F, ...polar(angle, 0.986), ...polar(angle, 1.02));
        st(c, ink2, lw * 0.65);
      } else if (hours[minute / 5]) {
        const [x, y] = polar(angle, 0.84);
        txt(c, O, F, hours[minute / 5], x, y + 0.03, U * 0.085, ink2);
      }
    }
    // Constellations of little four-point stars picked out in the second ink.
    for (let k = 0; k < 88; k++) {
      const x = R(k, 207) * 3.45 - 1.94;
      const y = R(k, 208) * 2.94 - 1.54;
      if (Math.hypot(x, y) < 1.18 || (x > 0.6 && y > 0.35) || Math.abs(x) < 0.17) continue;
      const size = 0.018 + 0.055 * R(k, 209);
      c.fillStyle = k % 3 ? acc : ink2;
      c.globalAlpha = 0.45 + 0.5 * R(k, 210);
      B(c);
      if (k % 4) DOT(c, ok, F, x, y, size * 0.13, U);
      else {
        c.moveTo(...F(x, y - size));
        for (let j = 1; j <= 4; j++) {
          const [dx, dy] = polar((j * PI) / 2, size);
          c.quadraticCurveTo(...F(x, y), ...F(x + dx * 0.7, y + dy));
        }
      }
      c.fill();
    }
    c.restore();
    const Rd = 1.02,
      g = sm(a * 1.3);
    B(c);
    for (let k = 0; k < 12; k++) {
      const an = -PI / 2 + (k / 12) * TAU;
      if (k / 12 > g) continue;
      const r0 = k % 3 ? Rd - 0.05 : Rd - 0.1;
      L(c, ok, F, Math.cos(an) * r0, Math.sin(an) * r0, Math.cos(an) * Rd, Math.sin(an) * Rd);
    }
    EL(c, ok, F, 0, 0, Rd, Rd, -PI / 2, -PI / 2 + TAU * g, 0, 90);
    st(c, ink2, lw * 0.7);
    const lp = sm(a * 1.6 - 0.35);
    if (lp > 0.01) {
      B(c);
      EL(c, ok, F, 0, 0, Rd + 0.09, Rd + 0.09, -PI / 2, -PI / 2 + PI * lp, 0, 60);
      st(c, acc, lw * 1.6);
      const an = -PI / 2 + PI * lp,
        ax = Math.cos(an) * (Rd + 0.09),
        ay = Math.sin(an) * (Rd + 0.09),
        tx = -Math.sin(an),
        ty = Math.cos(an);
      B(c);
      PL(c, ok, F, [
        [ax - tx * 0.07 + Math.cos(an) * 0.05, ay - ty * 0.07 + Math.sin(an) * 0.05],
        [ax, ay],
        [ax - tx * 0.07 - Math.cos(an) * 0.05, ay - ty * 0.07 - Math.sin(an) * 0.05],
      ]);
      st(c, acc, lw * 1.6);
      c.setLineDash([3 * O.sc, 4 * O.sc]);
      B(c);
      EL(c, ok, F, 0, 0, Rd + 0.09, Rd + 0.09, PI / 2, PI / 2 + PI * lp, 0, 60);
      st(c, acc, lw * 0.8);
      c.setLineDash([]);
      c.globalAlpha = lp;
      txt(c, O, F, 'VI', 0, Rd + 0.24, Math.max(9, U * 0.11), acc, 'italic');
      c.globalAlpha = 1;
    }
    // chain up out of frame
    c.globalAlpha = e;
    B(c);
    const top = Math.max(-6, -yy / U - 0.2);
    for (let v = -0.72, k = 0; v > top; v -= 0.075, k++) {
      if (k % 2) EL(c, ok, F, 0, v, 0.018, 0.042, 0, TAU, 0, 12);
      else L(c, ok, F, 0, v - 0.04, 0, v + 0.04);
    }
    st(c, ink, lw * 0.8);
    B(c);
    EL(c, ok, F, 0, -0.69, 0.05, 0.067);
    L(c, ok, F, -0.045, -0.63, 0.045, -0.63);
    st(c, ink, lw * 1.5);
    // gimbal rings
    const t1 = p * 1.25 + 0.4,
      t2 = -p * 0.9 + 1.1,
      r1 = 0.47,
      r2 = 0.39,
      F0 = F;
    F = mk(cx, yy + U * 0.05, U * 1.45);
    const ring = (rx, ry, col, wd) => {
      const o = ellP(0, 0, rx, ry, 60),
        i = ellP(0, 0, Math.max(0.001, rx - 0.035), Math.max(0.001, ry - 0.035), 60);
      B(c);
      PL(c, ok, F, o, 1);
      PL(c, ok, F, i, 1);
      st(c, col, wd);
    };
    ring(Math.max(0.04, Math.abs(Math.cos(t1)) * r1), r1, ink, lw * 1.1);
    ring(r2, Math.max(0.04, Math.abs(Math.cos(t2)) * r2), ink, lw);
    // Bevel the tilted bands with fine cuts following their elliptical contours.
    const bevel = (rx, ry) => {
      B(c);
      for (let k = 0; k < 180; k++) {
        const angle = (TAU * k) / 180;
        if (Math.cos(angle - 0.95) < -0.25) continue;
        L(
          c,
          ok,
          F,
          Math.cos(angle) * rx,
          Math.sin(angle) * ry,
          Math.cos(angle + 0.022) * (rx - 0.035),
          Math.sin(angle + 0.022) * (ry - 0.035),
        );
      }
      st(c, ink2, lw * 0.57);
    };
    bevel(Math.abs(Math.cos(t1)) * r1, r1);
    bevel(r2, Math.abs(Math.cos(t2)) * r2);
    B(c);
    DOT(c, ok, F, 0, -r1, 0.02, U);
    DOT(c, ok, F, 0, r1, 0.02, U);
    DOT(c, ok, F, -r2, 0, 0.016, U);
    DOT(c, ok, F, r2, 0, 0.016, U);
    c.fillStyle = ink;
    c.fill();
    // hourglass: two glass bulbs, caps, sand
    const hg = [];
    for (let i = 0; i <= 20; i++) {
      const v = -0.27 + (i / 20) * 0.54,
        q = Math.abs(v) / 0.27;
      hg.push([0.025 + 0.095 * Math.pow(q, 0.6) * (1 - Math.pow(q, 6) * 0.3), v]);
    }
    const out = hg.concat(
      hg
        .slice()
        .reverse()
        .map((q) => [-q[0], q[1]]),
    );
    fillL(c, F, out, paper);
    c.save();
    c.globalAlpha = 0.32;
    fillL(
      c,
      F,
      out.filter(([, y]) => y < -0.025 && y >= -0.16),
      acc,
    );
    fillL(
      c,
      F,
      [
        [-0.1, 0.25],
        [0, 0.106],
        [0.1, 0.25],
        [0.09, 0.27],
        [-0.09, 0.27],
      ],
      acc,
    );
    c.restore();
    const fs = 0.5 + 0.35 * Math.sin(p * 0.9 + O.i),
      ins = inP(out);
    B(c);
    HT(
      c,
      ok,
      F,
      (u, v) => ins(u, v) && v < -0.03 && v > -0.25 + 0.2 * (1 - fs),
      [-0.13, -0.27, 0.13, 0],
      0.6,
      0.022,
    );
    HT(
      c,
      ok,
      F,
      (u, v) => ins(u, v) && v > 0.27 - 0.18 * (1 - fs) * 1.1 - 0.05 * (1 - Math.abs(u) / 0.13),
      [-0.13, 0, 0.13, 0.27],
      0.6,
      0.022,
    );
    L(c, ok, F, 0, -0.03, 0, 0.24);
    st(c, acc, lw * 0.8);
    B(c);
    PL(c, ok, F, out, 1);
    for (const v of [-0.27, 0.27]) {
      L(c, ok, F, -0.15, v, 0.15, v);
      L(c, ok, F, -0.15, v + Math.sign(v) * 0.035, 0.15, v + Math.sign(v) * 0.035);
    }
    for (const u of [-0.13, 0.13]) L(c, ok, F, u, -0.3, u, 0.3);
    st(c, ink, lw);
    for (const sign of [-1, 1]) {
      B(c);
      for (const side of [-1, 1]) {
        EL(c, ok, F, side * 0.13, sign * 0.317, 0.012, 0.012);
        L(c, ok, F, side * 0.141, sign * 0.267, side * 0.141, sign * 0.01);
      }
      L(c, ok, F, -0.145, sign * 0.287, 0.145, sign * 0.287);
      st(c, ink2, lw * 0.9);
    }
    // McGonagall's lock, clamped through the rings
    const lk = sm(a * 1.7 - 0.5),
      lx = 0.28,
      ly = 0.36 + (1 - lk) * 0.25;
    if (lk > 0.01) {
      c.globalAlpha = lk;
      const body = [
        [lx - 0.08, ly],
        [lx + 0.08, ly],
        [lx + 0.08, ly + 0.13],
        [lx - 0.08, ly + 0.13],
      ];
      fillL(c, F, body, paper);
      B(c);
      PL(c, ok, F, body, 1);
      EL(c, ok, F, lx, ly, 0.052, 0.07, PI, TAU, 0, 16);
      DOT(c, ok, F, lx, ly + 0.055, 0.012, U);
      L(c, ok, F, lx, ly + 0.06, lx, ly + 0.095);
      st(c, acc, lw * 1.2);
      c.globalAlpha = e;
    }
    F = F0; // the mokeskin pouch, spilling its emergency supplies
    const px = Math.min(0.95, (w - cx) / U - 0.4),
      py = 0.72,
      pg = sm(a * 1.5 - 0.25);
    if (pg > 0.01) {
      c.globalAlpha = pg;
      const pouch = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24,
          v = py - 0.02 + t * 0.4,
          wd = 0.07 + 0.2 * Math.sin(Math.min(1, t * 1.25) * PI * 0.5) ** 1.5 - (t > 0.8 ? (t - 0.8) * 0.8 : 0);
        pouch.push([px + wd * (1 + 0.04 * Math.sin(t * 9)), v]);
      }
      const sack = pouch.concat(
        pouch
          .slice()
          .reverse()
          .map((q) => [2 * px - q[0], q[1]]),
      );
      fillL(c, F, sack, paper);
      B(c);
      PL(c, ok, F, sack, 1);
      EL(c, ok, F, px, py - 0.02, 0.09, 0.025, 0, TAU, 0, 18);
      for (let k = 0; k < 6; k++) {
        const u = px - 0.06 + k * 0.024;
        CV(c, ok, F, 8, (t) => [u + (u - px) * t * 1.6, py + 0.02 + t * 0.12]);
      }
      CV(c, ok, F, 16, (t) => [px + 0.07 + t * 0.16, py + 0.02 + Math.sin(t * PI) * 0.1 + t * 0.08]);
      EL(c, ok, F, px + 0.24, py + 0.13, 0.018, 0.03, 0, TAU, 0, 10);
      st(c, ink, lw);
      B(c);
      HT(
        c,
        ok,
        F,
        (u, v) => inP(sack)(u, v) && u - px > -0.05 + (v - py) * 0.2,
        [px - 0.3, py, px + 0.3, py + 0.4],
        -0.8,
        0.03,
      );
      st(c, ink2, lw * 0.5);
      const it = sm(a * 1.8 - 0.6);
      B(c);
      const vy = py - 0.08 - 0.18 * it;
      PL(c, ok, F, [
        [px - 0.12, vy + 0.14],
        [px - 0.12, vy],
        [px - 0.07, vy],
        [px - 0.07, vy + 0.14],
      ]);
      EL(c, ok, F, px - 0.095, vy + 0.18, 0.05, 0.05, 0, TAU, 0, 16);
      PL(c, ok, F, [
        [px + 0.02, py - 0.04],
        [px + 0.04, vy - 0.04],
        [px + 0.1, vy - 0.04],
        [px + 0.12, py - 0.04],
      ]);
      EL(c, ok, F, px + 0.07, vy - 0.04, 0.03, 0.01, 0, TAU, 0, 12);
      st(c, ink, lw);
      B(c);
      EL(c, ok, F, px + 0.3, py + 0.36, 0.05, 0.02, 0, TAU, 0, 14);
      L(c, ok, F, px + 0.25, py + 0.36, px + 0.25, py + 0.38);
      st(c, acc, lw);
      c.globalAlpha = 1;
    }
    c.globalAlpha = 1;
  }
  /* The War of Three Armies: Sunshine Regiment (smiley), Dragon Army, Chaos Legion; and a cup of Comed-Tea */
  function armies(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = w * 0.7,
      base = cy + U * 0.55,
      F = mk(cx, base, U);
    const xl = -(cx - w * 0.33) / U,
      xr = (w - 14 - cx) / U,
      hill = (u) => -0.06 * Math.cos((u + dp * 0.2) * 1.4) - 0.02 * Math.sin(u * 4.1);
    const gr = sm(a * 1.3);
    B(c);
    CV(c, ok, F, 90, (t) => {
      const u = xl + (xr - xl) * t * gr;
      return [u, hill(u)];
    });
    st(c, ink, lw);
    B(c);
    for (let u = xl, k = 0; u < xl + (xr - xl) * gr; u += 0.055, k++) {
      const y = hill(u);
      L(c, ok, F, u, y + 0.03, u - 0.05, y + 0.1 + 0.04 * R(k, 7));
    }
    st(c, ink2, lw * 0.5);
    const flags = [
      { u: -0.85, k: 'sun' },
      { u: 0, k: 'dragon' },
      { u: 0.85, k: 'chaos' },
    ];
    flags.forEach((f, j) => {
      const g = sm(a * 1.6 - j * 0.15);
      if (g < 0.01) return;
      const fu = f.u * Math.min(1, (xr - xl) / 2.6),
        gy = hill(fu),
        H = 1.22 * g,
        top = gy - H;
      B(c);
      for (let k = 0; k < 9; k++) {
        const col = k % 3,
          row = (k / 3) | 0,
          u = fu - 0.22 + col * 0.17 + row * 0.06,
          v = hill(u) + 0.06 + row * 0.09;
        const s = 0.06;
        if (R(k + j * 9, 31) > g * 1.2) continue;
        PL(
          c,
          ok,
          F,
          [
            [u - s * 0.45, v],
            [u, v - s * 1.1],
            [u + s * 0.45, v],
          ],
          0,
        );
        EL(c, ok, F, u, v - s * 1.3, s * 0.2, s * 0.2, 0, TAU, 0, 10);
        L(c, ok, F, u + s * 0.3, v - s * 0.7, u + s * 0.75, v - s * 1.2);
      }
      st(c, ink, lw * 0.7);
      B(c);
      L(c, ok, F, fu, gy + 0.05, fu, top - 0.05);
      L(c, ok, F, fu - 0.04, top, fu + 0.04, top);
      st(c, ink, lw * 1.4);
      B(c);
      DOT(c, ok, F, fu, top - 0.06, 0.022, U);
      c.fillStyle = ink;
      c.fill();
      const BW = 0.5,
        BH = 0.34,
        ban = (u, v) => [fu + u, top + 0.02 + v + (0.035 * Math.sin(u * 7 - p * 3.2 + j) * u) / BW];
      let edge;
      if (f.k == 'sun')
        edge = [
          [0, 0],
          [BW, 0],
          [BW, BH],
          [0, BH],
        ];
      else if (f.k == 'dragon')
        edge = [
          [0, 0],
          [BW * 1.1, 0],
          [BW * 0.85, BH * 0.5],
          [BW * 1.1, BH],
          [0, BH],
        ];
      else
        edge = [
          [0, 0],
          [BW * 1.15, BH * 0.5],
          [0, BH],
        ];
      const E2 = [];
      for (let i = 0; i < edge.length; i++) {
        const A = edge[i],
          Bq = edge[(i + 1) % edge.length];
        for (let t = 0; t < 1; t += 0.1) E2.push(ban(A[0] + (Bq[0] - A[0]) * t, A[1] + (Bq[1] - A[1]) * t));
      }
      fillL(c, F, E2, paper);
      B(c);
      PL(c, ok, F, E2, 1);
      st(c, ink, lw);
      B(c);
      if (f.k == 'sun') {
        const cu = BW * 0.5,
          cv = BH * 0.5,
          r = BH * 0.27,
          o = ban(cu, cv);
        EL(c, ok, F, o[0], o[1], r, r, 0, TAU, 0, 30);
        for (let k = 0; k < 12; k++) {
          const an = (k / 12) * TAU,
            a1 = ban(cu + Math.cos(an) * r * 1.2, cv + Math.sin(an) * r * 1.2),
            a2 = ban(cu + Math.cos(an) * r * 1.5, cv + Math.sin(an) * r * 1.5);
          L(c, ok, F, a1[0], a1[1], a2[0], a2[1]);
        }
        EL(c, ok, F, o[0] - r * 0.35, o[1] - r * 0.25, 0.012, 0.02, 0, TAU, 0, 8);
        EL(c, ok, F, o[0] + r * 0.35, o[1] - r * 0.25, 0.012, 0.02, 0, TAU, 0, 8);
        EL(c, ok, F, o[0], o[1] + r * 0.05, r * 0.55, r * 0.5, 0.3, PI - 0.3, 0, 14);
        st(c, acc, lw * 1.2);
      } else if (f.k == 'dragon') {
        const P = [];
        for (let i = 0; i <= 24; i++) {
          const t = i / 24;
          P.push(ban(BW * (0.1 + 0.72 * t), BH * (0.6 + 0.17 * Math.sin(t * TAU * 1.2 + 0.5) - 0.1 * t)));
        }
        PL(c, ok, F, P, 0);
        const hd = P[24];
        PL(c, ok, F, [
          [hd[0] - 0.01, hd[1] - 0.02],
          [hd[0] + 0.06, hd[1] - 0.03],
          [hd[0], hd[1] + 0.015],
        ]);
        const wb = ban(BW * 0.42, BH * 0.48);
        PL(c, ok, F, [
          [wb[0], wb[1]],
          [wb[0] + 0.03, wb[1] - BH * 0.42],
          [wb[0] + 0.08, wb[1] - BH * 0.26],
          [wb[0] + 0.12, wb[1] - BH * 0.38],
          [wb[0] + 0.12, wb[1] - 0.01],
        ]);
        for (let i = 3; i < 22; i += 3) {
          const q = P[i];
          L(c, ok, F, q[0], q[1], q[0] + 0.012, q[1] - 0.03);
        }
        st(c, acc, lw * 1.2);
      } else {
        const P = [
          [0.07, 0.08],
          [0.24, 0.15],
          [0.15, 0.19],
          [0.33, 0.27],
        ].map((q) => ban(q[0] * 1.1, q[1]));
        PL(c, ok, F, P, 0);
        st(c, acc, lw * 1.4);
      }
    });
    const cg = sm(a * 1.7 - 0.45);
    if (cg > 0.01) {
      const tu = Math.min(0.95, xr - 0.35),
        tv = 0.5,
        Fc = mk(...F(tu, tv), U * 0.9 * (0.7 + 0.3 * cg));
      c.globalAlpha = cg;
      const cup = [
        [-0.17, -0.2],
        [0.17, -0.2],
        [0.14, 0.12],
        [0.1, 0.17],
        [-0.1, 0.17],
        [-0.14, 0.12],
      ];
      fillL(c, Fc, cup, paper);
      B(c);
      PL(c, ok, Fc, cup, 1);
      EL(c, ok, Fc, 0, -0.2, 0.17, 0.04, 0, TAU, 0, 20);
      EL(c, ok, Fc, 0.2, -0.05, 0.07, 0.09, -PI / 2, PI / 2, 0, 14);
      st(c, ink, lw);
      B(c);
      for (let k = 0; k < 16; k++) {
        const an = -PI / 2 - 0.8 + R(k, 41) * 1.6,
          d = (0.08 + R(k, 42) * 0.32) * cg,
          r = 0.01 + R(k, 43) * 0.018 * (1 - d);
        DOT(c, ok, Fc, Math.cos(an) * d * 0.8, -0.22 + Math.sin(an) * d, r, U);
      }
      c.fillStyle = acc;
      c.fill();
      B(c);
      for (let k = 0; k < 3; k++)
        CV(c, ok, Fc, 10, (t) => [-0.06 + k * 0.06 + 0.03 * Math.sin(t * 6 + p * 2), -0.25 - t * 0.2]);
      st(c, ink2, lw * 0.6);
      c.globalAlpha = 1;
    }
  }
  /* Ch. 7: Muggles reached the Moon. Lunar surface, the lunar module, a bootprint, Earth in the sky */
  function moon(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = w * 0.7,
      yb = cy + U * 0.42,
      F = mk(cx, yb, U);
    const xl = -(cx - w * 0.3) / U,
      xr = (w - 14 - cx) / U;
    const eg = sm(a * 1.4),
      eu = Math.min(0.75, xr - 0.3),
      ev = -1.05 + dp * 0.15,
      er = 0.24;
    B(c);
    EL(c, ok, F, eu, ev, er * eg, er * eg, 0, TAU, 0, 40);
    st(c, ink, lw);
    B(c);
    HT(
      c,
      ok,
      F,
      (u, v) => {
        const dx = u - eu,
          dy = v - ev;
        return dx * dx + dy * dy < er * er * eg * eg && dx < -Math.sqrt(Math.max(0, er * er - dy * dy)) * 0.15;
      },
      [eu - er, ev - er, eu + er, ev + er],
      0,
      0.03,
    );
    st(c, ink2, lw * 0.5);
    B(c);
    CV(c, ok, F, 20, (t) => [eu + er * eg * (0.1 + 0.4 * Math.sin(t * PI)), ev - er * 0.6 + t * er * 1.1]);
    CV(c, ok, F, 14, (t) => [eu + er * eg * (0.4 - 0.2 * t), ev + er * 0.1 + t * er * 0.4]);
    st(c, acc, lw * 0.8);
    B(c);
    for (let i = 0; i < 34; i++) {
      if (R(i, 51) > a) continue;
      const u = xl + R(i, 52) * (xr - xl),
        v = -1.4 + R(i, 53) * 1.1;
      DOT(c, ok, F, u, v, 0.005 + R(i, 54) * 0.008, U);
    }
    c.fillStyle = ink;
    c.fill();
    const hz = (u) => -0.02 * Math.sin(u * 2.3 + 1) - 0.015 * Math.sin(u * 5.7);
    B(c);
    CV(c, ok, F, 90, (t) => {
      const u = xl + (xr - xl) * t * sm(a * 1.3);
      return [u, hz(u)];
    });
    st(c, ink, lw);
    B(c);
    for (let k = 0; k < 7; k++) {
      const u = xl + (xr - xl) * (0.1 + R(k, 61) * 0.85),
        v = 0.12 + R(k, 62) * 0.38,
        r = 0.05 + R(k, 63) * 0.09;
      if (R(k, 64) > a * 1.2) continue;
      EL(c, ok, F, u, v, r, r * 0.28, 0, TAU, 0, 24);
      EL(c, ok, F, u, v + r * 0.04, r * 0.75, r * 0.18, PI * 1.05, PI * 1.95, 0, 12);
    }
    st(c, ink2, lw * 0.7);
    const lg = sm(a * 1.6 - 0.2),
      mu = cl(Math.max(xl + 0.6, (O.r.x + O.r.w - cx) / U + 0.55), -0.4, xr - 1.2),
      mv = -0.02 - (1 - lg) * 0.6,
      M = mk(...F(mu, mv), U * 0.62);
    c.globalAlpha = lg;
    const ds = [
      [-0.42, -0.32],
      [0.42, -0.32],
      [0.42, 0],
      [-0.42, 0],
    ];
    fillL(c, M, ds, paper);
    const as = [
      [-0.3, -0.32],
      [-0.36, -0.5],
      [-0.22, -0.72],
      [0.12, -0.72],
      [0.32, -0.58],
      [0.32, -0.32],
    ];
    fillL(c, M, as, paper);
    B(c);
    PL(c, ok, M, ds, 1);
    PL(c, ok, M, as, 1);
    for (const s of [-1, 1]) {
      L(c, ok, M, s * 0.42, -0.18, s * 0.72, 0.3);
      L(c, ok, M, s * 0.36, 0, s * 0.72, 0.3);
      L(c, ok, M, s * 0.15, 0, s * 0.25, 0.3);
      EL(c, ok, M, s * 0.72, 0.3, 0.07, 0.02, 0, TAU, 0, 12);
    }
    EL(c, ok, M, -0.12, -0.6, 0.07, 0.07, 0, TAU, 0, 16);
    L(c, ok, M, 0.05, -0.72, 0.05, -0.88);
    EL(c, ok, M, 0.05, -0.88, 0.08, 0.03, PI, TAU, 0, 10);
    st(c, ink, lw);
    B(c);
    HT(c, ok, M, inP(ds), [-0.42, -0.32, 0.42, 0], 0.8, 0.05);
    st(c, ink2, lw * 0.5);
    B(c);
    L(c, ok, M, 0.95, 0.3, 0.95, -0.75);
    L(c, ok, M, 0.95, -0.72, 1.45, -0.72);
    st(c, ink, lw);
    const fl = [
      [0.95, -0.72],
      [1.45, -0.72],
      [1.45, -0.42],
      [0.95, -0.42],
    ];
    fillL(c, M, fl, paper);
    B(c);
    PL(c, ok, M, fl, 1);
    for (let k = 1; k < 5; k++) L(c, ok, M, 0.95 + (k > 2 ? 0.2 : 0), -0.72 + k * 0.06, 1.45, -0.72 + k * 0.06);
    st(c, acc, lw * 0.8);
    c.globalAlpha = 1;
    const bg = sm(a * 1.8 - 0.5),
      bu = Math.min(xr - 0.35, 0.55),
      bv = 0.42;
    if (bg > 0.01) {
      const Bt = mk(...F(bu, bv), U * 0.55, -0.35);
      c.globalAlpha = bg;
      const wd = (v) =>
          v < -0.15
            ? 0.17 * Math.sqrt(Math.max(0, 1 - ((v + 0.15) / 0.27) ** 2)) + 0.0
            : v < 0.12
              ? 0.17 - 0.05 * Math.sin(((v + 0.15) / 0.27) * PI)
              : 0.13 * Math.sqrt(Math.max(0, 1 - ((v - 0.12) / 0.3) ** 2)),
        sole = [];
      for (let i = 0; i <= 30; i++) {
        const v = -0.42 + (i / 30) * 0.84;
        sole.push([wd(v), v]);
      }
      for (let i = 30; i >= 0; i--) {
        const v = -0.42 + (i / 30) * 0.84;
        sole.push([-wd(v), v]);
      }
      B(c);
      PL(c, ok, Bt, sole, 1);
      st(c, ink, lw);
      B(c);
      const ins = inP(sole);
      for (let v = -0.38; v < 0.4; v += 0.055) {
        CV(c, ok, Bt, 12, (t) => {
          const u = -0.2 + t * 0.4,
            vv = v + 0.02 * Math.sin(t * PI);
          return ins(u, vv) ? [u, vv] : null;
        });
      }
      st(c, ink, lw * 0.9);
      c.globalAlpha = 1;
    }
  }
  K.register('hpmor', { id: 'turner', label: 'Time-Turner', draw: G(turner) });
  K.register('hpmor', { id: 'armies', label: 'Three Armies', draw: G(armies) });
  K.register('hpmor', { id: 'moon', label: 'Muggles on the Moon', draw: G(moon) });
  /* ======================= THE WHEEL OF TIME ======================= */
  /* seven spokes for seven Ages, the Great Serpent biting its tail round the rim, threads of the Pattern running through */
  function wheel(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = w * 0.71,
      yy = cy + dp * U * 0.1,
      F = mk(cx, yy, U),
      rot = p * 0.5,
      e = sm(a * 1.4);
    const Rr = 0.86,
      xl = -(cx - w * 0.3) / U,
      xr = (w - 14 - cx) / U;
    // threads of the Pattern: they gather through the hub and weave out to the right
    const gT = sm(a * 1.2);
    for (let j = 0; j < 9; j++) {
      const ta = j == 3,
        ph = j * 0.9,
        y0 = (j - 4) * 0.16;
      B(c);
      CV(c, ok, F, 140, (t) => {
        const u = xl + (xr - xl) * t;
        if (t > gT) return null;
        const pin = Math.exp(-u * u * 1.6),
          wv = u > 0 ? 0.05 * Math.sin(u * 9 + j * PI + p * 2) * (1 - pin) : 0.06 * Math.sin(u * 3 + ph + p);
        return [u, y0 * (1 - pin * 0.75) + wv];
      });
      st(c, ta ? acc : ink2, ta ? lw * 1.3 : lw * 0.6);
    }
    // rim
    const r1 = Rr,
      r2 = Rr * 0.84,
      ann = [];
    for (let i = 0; i <= 60; i++) ann.push([Math.cos((i / 60) * TAU) * r1, Math.sin((i / 60) * TAU) * r1]);
    for (let i = 60; i >= 0; i--) ann.push([Math.cos((i / 60) * TAU) * r2, Math.sin((i / 60) * TAU) * r2]);
    c.globalAlpha = e;
    fillL(c, F, ann, paper);
    B(c);
    for (const r of [r1, r1 * 0.96, r2 * 1.04, r2]) EL(c, ok, F, 0, 0, r, r, rot, rot + TAU * e, 0, 90);
    for (let k = 0; k < 14; k++) {
      const an = rot + (k / 14) * TAU;
      if (k / 14 > e) continue;
      L(
        c,
        ok,
        F,
        Math.cos(an) * r2 * 1.04,
        Math.sin(an) * r2 * 1.04,
        Math.cos(an) * r1 * 0.96,
        Math.sin(an) * r1 * 0.96,
      );
    }
    st(c, ink, lw);
    B(c);
    HT(
      c,
      ok,
      F,
      (u, v) => {
        const d = Math.hypot(u, v);
        return d > r2 * 1.04 && d < r1 * 0.96 && u + v > -0.2;
      },
      [-r1, -r1, r1, r1],
      0.8,
      0.03,
    );
    st(c, ink2, lw * 0.45);
    // seven turned spokes and hub
    const g = sm(a * 1.6 - 0.25),
      hub = 0.15;
    B(c);
    for (let k = 0; k < 7; k++) {
      const an = rot + (k / 7) * TAU + 0.2,
        ca = Math.cos(an),
        sa = Math.sin(an),
        nx = -sa,
        ny = ca,
        L1 = hub + (r2 - hub) * g;
      const W = (t) => 0.028 - 0.01 * t;
      for (const s of [-1, 1])
        CV(c, ok, F, 22, (t) => {
          const r = hub + (L1 - hub) * t,
            ww = W(t) * s;
          return [ca * r + nx * ww, sa * r + ny * ww];
        });
      if (g > 0.6) {
        const m = hub + (L1 - hub) * 0.5;
        EL(c, ok, F, ca * m, sa * m, 0.04, 0.04, 0, TAU, 0, 14);
      }
    }
    for (const r of [hub, hub * 0.68, hub * 0.3]) EL(c, ok, F, 0, 0, r * g, r * g, 0, TAU, 0, 30);
    st(c, ink, lw);
    B(c);
    DOT(c, ok, F, 0, 0, 0.035 * g, U);
    c.fillStyle = acc;
    c.fill();
    // the Great Serpent: an ouroboros wrapped round the rim, head at the crown biting its tail
    const sg = sm(a * 1.5 - 0.35);
    if (sg > 0.01) {
      const sr = r1 + 0.07,
        h0 = rot * 0.3 - PI / 2 + 0.12,
        span = TAU * 0.94 * sg,
        wd = (t) => 0.065 * (1 - t * 0.75) + 0.008;
      const P1 = [],
        P2 = [];
      for (let i = 0; i <= 120; i++) {
        const t = i / 120,
          an = h0 + span * t,
          r = sr;
        P1.push([Math.cos(an) * (r + wd(t)), Math.sin(an) * (r + wd(t))]);
        P2.push([Math.cos(an) * (r - wd(t)), Math.sin(an) * (r - wd(t))]);
      }
      const body = P1.concat(P2.slice().reverse());
      fillL(c, F, body, paper);
      B(c);
      PL(c, ok, F, P1);
      PL(c, ok, F, P2);
      for (let i = 4; i < 118; i += 3) {
        const t = i / 120,
          an = h0 + span * t,
          r = sr,
          ww = wd(t),
          o = (i % 6 ? 1 : -1) * 0.5;
        L(
          c,
          ok,
          F,
          Math.cos(an) * (r - ww),
          Math.sin(an) * (r - ww),
          Math.cos(an + (o * ww) / r) * (r + ww),
          Math.sin(an + (o * ww) / r) * (r + ww),
        );
      }
      st(c, ink, lw * 0.8);
      // head: a wedge pointing back along the body (towards the tail end)
      const hx = Math.cos(h0) * sr,
        hy = Math.sin(h0) * sr,
        tx = Math.sin(h0),
        ty = -Math.cos(h0),
        nx = Math.cos(h0),
        ny = Math.sin(h0),
        hl = 0.24,
        hw = 0.1;
      const head = [
        [hx + nx * hw * 0.8, hy + ny * hw * 0.8],
        [hx - tx * hl * 0.55 + nx * hw, hy - ty * hl * 0.55 + ny * hw],
        [hx - tx * hl, hy - ty * hl + 0],
        [hx - tx * hl * 0.55 - nx * hw, hy - ty * hl * 0.55 - ny * hw],
        [hx - nx * hw * 0.8, hy - ny * hw * 0.8],
      ];
      fillL(c, F, head, paper);
      c.globalAlpha = 0.3;
      fillL(c, F, head, acc);
      c.globalAlpha = 1;
      B(c);
      PL(c, ok, F, head, 0);
      L(c, ok, F, hx - tx * hl, hy - ty * hl, hx - tx * hl * 0.25, hy - ty * hl * 0.25);
      st(c, ink, lw * 1.3);
      B(c);
      DOT(c, ok, F, hx - tx * hl * 0.55 + nx * hw * 0.45, hy - ty * hl * 0.55 + ny * hw * 0.45, 0.014, U);
      c.fillStyle = acc;
      c.fill();
    }
    c.globalAlpha = 1;
  }
  /* the Banner of Light: the Flame of Tar Valon and the Dragon's Fang on crimson, hung from a cross-bar, lifting in the wind */
  function banner(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      xr = (w - 14 - w * 0.7) / U,
      cx = Math.min(w * 0.72, w - 14 - U * 0.95),
      top = cy - U * 1.05 + (1 - sm(a)) * U * 0.4,
      F = mk(cx, top, U);
    // the wind that opens every book
    const wg = sm(a * 1.3);
    B(c);
    for (let k = 0; k < 7; k++) {
      const v = 0.1 + k * 0.32 + R(k, 71) * 0.1,
        u0 = -1.9 + R(k, 72) * 0.5 + ((p * 0.8 + R(k, 73)) % 1) * 0.4,
        len = 1.2 + R(k, 74) * 0.9;
      CV(c, ok, F, 40, (t) => {
        if (t > wg) return null;
        const u = u0 + len * t;
        return [u, v + 0.05 * Math.sin(u * 3 + k) - (t > 0.85 ? (t - 0.85) * 0.6 : 0)];
      });
      if (wg > 0.9 && k % 2) {
        const ue = u0 + len,
          ve = v + 0.05 * Math.sin(ue * 3 + k) - 0.09;
        CV(c, ok, F, 16, (t) => {
          const an = PI * 0.5 + t * PI * 1.7,
            r = 0.045 * (1 - t * 0.6);
          return [ue - 0.02 + Math.cos(an) * r, ve - 0.03 + Math.sin(an) * r];
        });
      }
    }
    st(c, ink2, lw * 0.6);
    // pole and cross-bar
    const g = sm(a * 1.5);
    B(c);
    L(c, ok, F, 0, -0.1, 0, 2.4);
    L(c, ok, F, -0.5, 0.04, 0.5, 0.04);
    st(c, ink, lw * 1.8);
    B(c);
    DOT(c, ok, F, 0, -0.13, 0.04, U);
    DOT(c, ok, F, -0.53, 0.04, 0.03, U);
    DOT(c, ok, F, 0.53, 0.04, 0.03, U);
    c.fillStyle = ink;
    c.fill();
    // the cloth: (s,t) in [0,1]^2 hung from the bar, billowing
    const W2 = 0.96,
      H2 = 1.25 * g,
      cl2 = (s, t) => {
        const sw = Math.sin(s * PI * 1.5 + t * 2 - p * 2.4) * 0.06 * t + t * t * 0.14,
          u = -W2 / 2 + s * W2 + sw,
          v = 0.06 + t * H2 + Math.sin(s * PI * 2 - p * 2) * 0.03 * t;
        return [u, v];
      };
    const edge = [];
    for (let i = 0; i <= 16; i++) edge.push(cl2(i / 16, 0));
    for (let i = 0; i <= 16; i++) edge.push(cl2(1, i / 16));
    for (let i = 16; i >= 0; i--) edge.push(cl2(i / 16, 1));
    for (let i = 16; i >= 0; i--) edge.push(cl2(0, i / 16));
    fillL(c, F, edge, paper);
    // crimson field: diagonal hatching in the accent, avoiding the disc
    const Cs = 0.5,
      Ct = 0.47,
      Rd = 0.36,
      inDisc = (s, t) => {
        const dx = (s - Cs) * W2,
          dy = (t - Ct) * H2;
        return dx * dx + dy * dy < Rd * Rd;
      };
    const G = (F2) => (u, v) => F(...cl2(u, v));
    const FC = G();
    c.globalAlpha = 0.16;
    fillL(c, F, edge, acc);
    c.globalAlpha = 1;
    B(c);
    HT(c, ok, FC, (s, t) => s > 0 && s < 1 && t > 0 && t < 1 && !inDisc(s, t), [0, 0, 1, 1], 0.7, 0.02, 0.012);
    st(c, acc, lw * 0.9);
    B(c);
    PL(c, ok, F, edge, 1);
    st(c, ink, lw);
    // the symbol: white teardrop up (the Flame), black teardrop down (the Dragon's Fang)
    const sy = sm(a * 1.6 - 0.3),
      white = (s, t) => {
        const x = ((s - Cs) * W2) / Rd,
          y = ((t - Ct) * H2) / Rd;
        const top = x * x + (y + 0.5) ** 2 < 0.25,
          bot = x * x + (y - 0.5) ** 2 < 0.25;
        return (x > 0 && !top) || bot;
      };
    if (sy > 0.01) {
      c.globalAlpha = sy;
      B(c);
      HT(c, ok, FC, (s, t) => inDisc(s, t) && !white(s, t), [0, 0, 1, 1], -0.7, 0.012, 0.008);
      HT(c, ok, FC, (s, t) => inDisc(s, t) && !white(s, t), [0, 0, 1, 1], 0.7, 0.016, 0.008);
      st(c, ink, lw * 0.8);
      const SP = (x, y) => [Cs + (x * Rd) / W2, Ct + (y * Rd) / H2];
      B(c);
      CV(c, ok, FC, 60, (t) => {
        const an = t * TAU;
        return SP(Math.cos(an), Math.sin(an));
      });
      CV(c, ok, FC, 30, (t) => {
        const an = -PI / 2 + t * PI;
        return SP(Math.cos(an) * 0.5, -0.5 + Math.sin(an) * 0.5);
      });
      CV(c, ok, FC, 30, (t) => {
        const an = -PI / 2 - t * PI;
        return SP(Math.cos(an) * 0.5, 0.5 + Math.sin(an) * 0.5);
      });
      st(c, ink, lw * 1.2);
      c.globalAlpha = 1;
    }
    // the ties binding the cloth's foot to the pole
    B(c);
    const f0 = cl2(0, 1),
      f1 = cl2(1, 1);
    CV(c, ok, F, 10, (t) => [f0[0] + (0 - f0[0]) * t, f0[1] + (1.5 - f0[1]) * t + Math.sin(t * PI) * 0.05]);
    CV(c, ok, F, 10, (t) => [f1[0] + (0 - f1[0]) * t, f1[1] + (1.5 - f1[1]) * t + Math.sin(t * PI) * 0.05]);
    st(c, ink, lw * 0.7);
    // leaves on the wind
    c.fillStyle = ink;
    B(c);
    for (let k = 0; k < 6; k++) {
      if (R(k, 75) > wg) continue;
      const u = -1.5 + ((R(k, 76) + p * 0.3) % 1) * 2.6,
        v = 0.3 + R(k, 77) * 1.5 + Math.sin(p * 2 + k) * 0.08,
        [x, y] = F(u, v),
        r = U * 0.025;
      if (ok(x, y, r)) {
        c.moveTo(x + r, y);
        c.ellipse(x, y, r, r * 0.4, p * 3 + k, 0, TAU);
      }
    }
    c.fill();
  }
  /* Tar Valon: the White Tower on its island in the Erinin, Shining Walls, bridges; Dragonmount's broken smoking peak beyond */
  function tarvalon(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = w * 0.7,
      hz = cy + U * 0.32,
      F = mk(cx, hz, U),
      xl = -(cx - w * 0.28) / U,
      xr = (w - 14 - cx) / U,
      g = sm(a * 1.3);
    // Dragonmount behind, broken top, smoke rising
    const dm = sm(a * 1.4),
      du = Math.min(xr - 0.7, 0.95) - dp * 0.1,
      dh = 1.25 * dm,
      dw = 0.95;
    const mt = [
      [du - dw, 0],
      [du - 0.32, -dh * 0.82],
      [du - 0.16, -dh * 0.92],
      [du - 0.12, -dh * 0.78],
      [du + 0.02, -dh],
      [du + 0.13, -dh * 0.85],
      [du + 0.3, -dh * 0.7],
      [du + dw, 0],
    ];
    fillL(c, F, mt, paper);
    B(c);
    CV(c, ok, F, 60, (t) => {
      const i = Math.min(mt.length - 2, Math.floor(t * (mt.length - 1))),
        f = t * (mt.length - 1) - i;
      return [
        mt[i][0] + (mt[i + 1][0] - mt[i][0]) * f,
        mt[i][1] + (mt[i + 1][1] - mt[i][1]) * f + f * (1 - f) * 0.05,
      ];
    });
    st(c, ink, lw);
    B(c);
    HT(c, ok, F, (u, v) => inP(mt)(u, v) && u > du - 0.05 + v * 0.2, [du - dw, -dh, du + dw, 0], 1.15, 0.03);
    st(c, ink2, lw * 0.5);
    B(c);
    for (let k = 0; k < 3; k++)
      CV(c, ok, F, 30, (t) => [
        du - 0.1 + k * 0.06 + t * 0.5 + 0.06 * Math.sin(t * 7 + p * 2 + k),
        -dh * 0.95 - t * 0.55 * dm,
      ]);
    st(c, ink2, lw * 0.6);
    B(c);
    CV(c, ok, F, 12, (t) => [du - 0.08 + t * 0.12, -dh * 0.86 + t * 0.4 + Math.sin(t * 9) * 0.02]);
    st(c, acc, lw * 1.2);
    // the flat plain
    B(c);
    CV(c, ok, F, 60, (t) => [xl + (xr - xl) * t * g, 0]);
    st(c, ink, lw);
    // the Erinin parting round the island
    const iu = -0.05,
      iw = 0.75,
      ih = 0.2,
      iv = 0.3;
    B(c);
    for (const s of [-1, 1]) {
      CV(c, ok, F, 40, (t) => [
        iu + s * (iw * 1.15 + 0.35 * t * t) + s * 0.05 * Math.sin(t * 4),
        iv - ih * 0.4 + 0.8 * t,
      ]);
      CV(c, ok, F, 40, (t) => [iu + s * (iw * 1.35 + 0.6 * t * t), iv - ih * 0.4 + 0.8 * t]);
    }
    for (const s of [-1, 1]) {
      CV(c, ok, F, 20, (t) => [iu + s * (iw * 0.9 - t * iw * 0.75), iv - ih * 0.8 - t * (iv - ih * 0.8)]);
      CV(c, ok, F, 20, (t) => [iu + s * (iw * 0.55 - t * iw * 0.5), iv - ih * 0.95 - t * (iv - ih * 0.95)]);
    }
    st(c, ink, lw * 0.8);
    B(c);
    for (let k = 0; k < 16; k++) {
      const s = k % 2 ? 1 : -1,
        t = R(k, 81),
        u = iu + s * (iw * 1.22 + 0.45 * t * t + 0.03),
        v = iv - ih * 0.3 + 0.8 * t;
      L(c, ok, F, u - 0.06, v, u + 0.06, v);
    }
    st(c, ink2, lw * 0.5);
    // the island's Shining Walls with towers; six bridges
    const isl = ellP(iu, iv, iw, ih, 40);
    fillL(c, F, isl, paper);
    B(c);
    PL(c, ok, F, isl, 1);
    st(c, ink, lw);
    const wh = 0.1;
    B(c);
    CV(c, ok, F, 40, (t) => {
      const an = PI + t * PI;
      return [iu + Math.cos(an) * iw * 0.92, iv + Math.sin(an) * ih * 0.85 - wh];
    });
    for (let k = 0; k <= 10; k++) {
      const an = PI + (k / 10) * PI,
        u = iu + Math.cos(an) * iw * 0.92,
        v = iv + Math.sin(an) * ih * 0.85;
      L(c, ok, F, u, v, u, v - wh - 0.05);
      L(c, ok, F, u - 0.025, v - wh - 0.05, u + 0.025, v - wh - 0.05);
    }
    CV(c, ok, F, 40, (t) => {
      const an = t * PI;
      return [iu + Math.cos(an) * iw * 0.92, iv + Math.sin(an) * ih * 0.85];
    });
    st(c, ink, lw * 0.8);
    const bg = sm(a * 1.6 - 0.3);
    B(c);
    for (let k = 0; k < 6; k++) {
      const an = [0.3, 0.9, 1.6, 2.2, PI + 0.5, PI + 2.6][k],
        s = Math.cos(an) > 0 ? 1 : -1,
        u0 = iu + Math.cos(an) * iw * 0.98,
        v0 = iv + Math.sin(an) * ih * 0.98,
        u1 = iu + s * iw * 1.4 + Math.cos(an) * 0.1,
        v1 = v0 + Math.sin(an) * 0.08;
      if (k > bg * 6) continue;
      CV(c, ok, F, 16, (t) => [u0 + (u1 - u0) * t, v0 + (v1 - v0) * t - Math.sin(t * PI) * 0.04]);
      CV(c, ok, F, 16, (t) => [u0 + (u1 - u0) * t, v0 + (v1 - v0) * t - Math.sin(t * PI) * 0.04 + 0.02]);
    }
    st(c, ink, lw * 0.7);
    // city roofs and the White Tower, narrowing to its crown
    B(c);
    for (let k = 0; k < 14; k++) {
      const u = iu - iw * 0.75 + (k / 13) * iw * 1.5,
        hh = 0.05 + R(k, 82) * 0.1;
      if (Math.abs(u - iu) < 0.12) continue;
      PL(c, ok, F, [
        [u - 0.04, iv - wh * 0.6],
        [u - 0.04, iv - wh * 0.6 - hh],
        [u, iv - wh * 0.6 - hh - 0.04],
        [u + 0.04, iv - wh * 0.6 - hh],
        [u + 0.04, iv - wh * 0.6],
      ]);
    }
    st(c, ink2, lw * 0.6);
    const tg = sm(a * 1.5 - 0.15),
      TH = 1.55 * tg,
      tb = iv - 0.02,
      tw0 = 0.13,
      tw1 = 0.075,
      tow = [
        [iu - tw0, tb],
        [iu - tw1, tb - TH],
        [iu + tw1, tb - TH],
        [iu + tw0, tb],
      ];
    fillL(c, F, tow, paper);
    B(c);
    PL(c, ok, F, tow, 0);
    for (let k = 1; k < 7; k++) {
      const t = k / 7,
        hw = tw0 + (tw1 - tw0) * t;
      CV(c, ok, F, 10, (q) => [iu - hw + q * 2 * hw, tb - TH * t + 0.012 * Math.sin(q * PI)]);
    }
    PL(c, ok, F, [
      [iu - tw1 - 0.015, tb - TH],
      [iu - tw1 + 0.01, tb - TH - 0.06],
      [iu + tw1 - 0.01, tb - TH - 0.06],
      [iu + tw1 + 0.015, tb - TH],
    ]);
    st(c, ink, lw);
    B(c);
    HT(c, ok, F, (u, v) => inP(tow)(u, v) && u > iu + 0.02, [iu - tw0, tb - TH, iu + tw0, tb], 1.4, 0.02);
    st(c, ink2, lw * 0.45);
    B(c);
    for (let k = 1; k < 7; k += 2) {
      const t = k / 7 + 0.07;
      DOT(c, ok, F, iu - 0.02, tb - TH * t, 0.008, U);
    }
    c.fillStyle = ink;
    c.fill();
    B(c);
    DOT(c, ok, F, iu, tb - TH - 0.09, 0.015 * tg, U);
    c.fillStyle = acc;
    c.fill();
  }
  K.register('wheeloftime', { id: 'wheel', label: 'Seven Spokes', draw: G(wheel) });
  K.register('wheeloftime', { id: 'banner', label: 'Banner of Light', draw: G(banner) });
  K.register('wheeloftime', { id: 'tarvalon', label: 'Tar Valon', draw: G(tarvalon) });
  /* ======================= TOMORROW, AND TOMORROW, AND TOMORROW ======================= */
  const PX = (c, ok, F, u, v, s) => {
    const [x0, y0] = F(u, v),
      [x1, y1] = F(u + s, v + s);
    if (ok((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) * 0.7)) c.rect(x0, y0, x1 - x0, y1 - y0);
  };
  /* a child sprite (Ichigo), 7 x 10 pixels, drawn in local units from its top-left */
  const CHILD = [
    '..xxx..',
    '.xxxxx.',
    '.x.x.x.',
    '.xxxxx.',
    '..xxx..',
    '.xxxxx.',
    'x.xxx.x',
    '..xxx..',
    '..x.x..',
    '.xx.xx.',
  ];
  function sprite(c, ok, F, u, v, s, col, paper) {
    c.beginPath();
    CHILD.forEach((r, j) => {
      for (let i = 0; i < 7; i++) if (r[i] == 'x') PX(c, ok, F, u + i * s, v + j * s, s);
    });
    c.fillStyle = col;
    c.fill();
  }
  /* Ichigo, a child of the sea: Hokusai's Great Wave (the book's cover and the game's inspiration) breaking into pixels */
  function wave(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O) * 1.18,
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = w * 0.68,
      yb = cy + U * 0.55,
      F = mk(cx, yb, U),
      xl = -(cx - w * 0.3) / U,
      xr = (w - 14 - cx) / U,
      g = sm(a * 1.3),
      rise = (1 - sm(a * 1.2)) * 0.5;
    // sea surface, swells
    B(c);
    for (let k = 0; k < 4; k++) {
      const v = 0.05 + k * 0.12;
      CV(c, ok, F, 80, (t) => {
        const u = xl + (xr - xl) * t;
        return [u, v + 0.035 * Math.sin(u * 5 + k * 1.7 + p * 1.5)];
      });
    }
    st(c, ink2, lw * 0.6);
    // Fuji, small, in the trough: snow cap white, slopes hatched
    const fu = Math.min(0.95, xr - 0.4),
      fh = 0.34,
      fuji = [
        [fu - 0.42, 0.02],
        [fu - 0.07, -fh],
        [fu + 0.07, -fh],
        [fu + 0.42, 0.02],
      ];
    fillL(c, F, fuji, paper);
    B(c);
    PL(c, ok, F, fuji, 0);
    PL(c, ok, F, [
      [fu - 0.17, -fh * 0.55],
      [fu - 0.1, -fh * 0.62],
      [fu - 0.04, -fh * 0.5],
      [fu + 0.03, -fh * 0.63],
      [fu + 0.1, -fh * 0.52],
      [fu + 0.17, -fh * 0.55],
    ]);
    st(c, ink, lw);
    B(c);
    HT(c, ok, F, (u, v) => inP(fuji)(u, v) && v > -fh * 0.55, [fu - 0.42, -fh, fu + 0.42, 0], 1.2, 0.025);
    st(c, ink2, lw * 0.5);
    // the great wave: outer back, curling lip, hollow inner face
    const sh = (q) => [q[0] - dp * 0.06, q[1] + rise];
    const ob = bez([-1.35, 0.1], [-1.25, -1.0], [-0.5, -1.62], [0.12, -1.12]),
      lip = bez([0.12, -1.12], [0.3, -0.92], [0.12, -0.72], [-0.06, -0.86]),
      inn = bez([-0.06, -0.86], [-0.55, -1.12], [-0.7, -0.3], [-0.05, 0.1]);
    const body = [];
    for (let i = 0; i <= 30; i++) body.push(sh(ob(i / 30)));
    for (let i = 1; i <= 12; i++) body.push(sh(lip(i / 12)));
    for (let i = 1; i <= 30; i++) body.push(sh(inn(i / 30)));
    c.globalAlpha = g;
    fillL(c, F, body, paper);
    // Hokusai's banding: curves laid between back and face
    B(c);
    for (let k = 1; k < 9; k++) {
      const f = k / 9;
      CV(c, ok, F, 40, (t) => {
        const A = ob(0.12 + t * 0.8),
          Bq = inn(1 - (0.08 + t * 0.78));
        return sh([A[0] + (Bq[0] - A[0]) * f, A[1] + (Bq[1] - A[1]) * f]);
      });
    }
    st(c, ink2, lw * 0.7);
    B(c);
    PL(c, ok, F, body, 1);
    st(c, ink, lw * 1.2);
    // the claws of foam along the lip, built from stepped pixels; spray breaking away as pixels
    const ps = 0.038,
      fg = sm(a * 1.6 - 0.3);
    B(c);
    for (let i = 0; i < 16; i++) {
      const t = 0.45 + (i / 15) * 0.55,
        q = sh(ob(t)),
        q2 = sh(ob(Math.min(1, t + 0.02))),
        nx = q2[1] - q[1],
        ny = -(q2[0] - q[0]),
        nl = Math.hypot(nx, ny) || 1;
      for (let j = 0; j < 4; j++) {
        const d = j * ps * 0.9,
          hang = j * ps * 0.6 * (t > 0.8 ? 1 : 0.4);
        PX(
          c,
          ok,
          F,
          Math.round((q[0] - (nx / nl) * d + hang) / ps) * ps,
          Math.round((q[1] - (ny / nl) * d + j * ps * 0.5) / ps) * ps,
          ps * fg,
        );
      }
    }
    st(c, ink, lw * 0.7);
    // pixel claws: stair-stepped fingers hooking down off the lip
    B(c);
    for (let k = 0; k < 9; k++) {
      const t = 0.62 + k * 0.042,
        q = sh(ob(Math.min(1, t)));
      let u = q[0],
        v = q[1];
      const n = Math.round((4 + R(k, 98) * 3) * fg);
      const pts = [[u, v]];
      for (let j = 0; j < n; j++) {
        if (j < n / 2) {
          u += ps;
          pts.push([u, v]);
          v += ps * 0.0;
          v -= ps * 0.0;
        } else {
          v += ps;
          pts.push([u, v]);
          u -= ps * 0.4;
          pts.push([u, v]);
        }
        if (j % 2 == 0) {
          v += ps * 0.5;
          pts.push([u, v]);
        }
      }
      PL(c, ok, F, pts, 0);
    }
    st(c, ink, lw * 0.9);
    B(c);
    for (let i = 0; i < 40; i++) {
      if (R(i, 91) > fg) continue;
      const t = R(i, 92),
        q = sh(ob(0.55 + t * 0.45)),
        u = q[0] + (R(i, 93) - 0.3) * 0.5 + t * 0.2,
        v = q[1] - 0.05 - R(i, 94) * 0.35 + ((p * 0.25 + R(i, 95)) % 1) * 0.25;
      PX(c, ok, F, Math.round(u / ps) * ps, Math.round(v / ps) * ps, ps * (0.5 + R(i, 96) * 0.5));
    }
    c.fillStyle = acc;
    c.fill();
    // the long boats, rowers bent under the wave
    const boat = (bu, bv, len, rt) => {
      const Fb = mk(...F(bu, bv), U, rt),
        hull = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        hull.push([-len / 2 + len * t, -0.04 * Math.sin(t * PI) + (t < 0.1 || t > 0.9 ? -0.03 : 0)]);
      }
      const low = [];
      for (let i = 16; i >= 0; i--) {
        const t = i / 16;
        low.push([-len / 2 + len * t, 0.03 * Math.sin(t * PI)]);
      }
      const hp = hull.concat(low);
      fillL(c, Fb, hp, paper);
      B(c);
      PL(c, ok, Fb, hp, 1);
      for (let k = 0; k < 7; k++) {
        const u = -len * 0.35 + k * len * 0.1;
        EL(c, ok, Fb, u, -0.065, 0.016, 0.016, 0, TAU, 0, 8);
        L(c, ok, Fb, u, -0.05, u + 0.03, -0.02);
      }
      st(c, ink, lw * 0.8);
    };
    boat(-0.55, 0.08 + rise, 0.85, 0.25);
    boat(0.42, 0.12, 0.7, -0.1);
    // Ichigo, adrift
    const ig = sm(a * 1.7 - 0.5);
    if (ig > 0.01) {
      const su = 0.18,
        sv = -0.16 + Math.sin(p * 2) * 0.03,
        ss = 0.017;
      c.globalAlpha = ig;
      sprite(c, ok, F, su, sv, ss, acc);
      B(c);
      PL(
        c,
        ok,
        F,
        [
          [su - 0.06, sv + ss * 10.2],
          [su + ss * 7 + 0.06, sv + ss * 10.2],
          [su + ss * 7 + 0.03, sv + ss * 10.2 + 0.04],
          [su - 0.03, sv + ss * 10.2 + 0.04],
        ],
        1,
      );
      st(c, ink, lw);
    }
    c.globalAlpha = 1;
  }
  /* the children's hospital game room: CRT on a cart, an 8-bit console and two corded controllers, Sam's crutch, an IV pole */
  function gameroom(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = Math.min(w * 0.72, w - 14 - U * 1.0),
      F = mk(cx, cy - U * 0.55 - dp * U * 0.08, U),
      g = sm(a * 1.4);
    // the cart: top shelf, lower shelf, legs, castors
    const fl = 1.35;
    B(c);
    PL(c, ok, F, [
      [-0.62, 0.36],
      [0.62, 0.36],
    ]);
    PL(c, ok, F, [
      [-0.58, 0.4],
      [0.58, 0.4],
    ]);
    PL(c, ok, F, [
      [-0.58, 1.05],
      [0.58, 1.05],
    ]);
    for (const u of [-0.55, 0.55]) {
      L(c, ok, F, u, 0.4, u, fl - 0.06);
      EL(c, ok, F, u, fl - 0.03, 0.03, 0.03, 0, TAU, 0, 10);
    }
    st(c, ink, lw);
    // CRT television: deep cabinet, curved screen, dial knobs
    const tv = [
      [-0.55, -0.42],
      [0.55, -0.42],
      [0.55, 0.36],
      [-0.55, 0.36],
    ];
    fillL(c, F, tv, paper);
    B(c);
    PL(c, ok, F, tv, 1);
    PL(c, ok, F, [
      [-0.4, -0.42],
      [-0.3, -0.52],
      [0.4, -0.52],
      [0.55, -0.42],
    ]);
    L(c, ok, F, -0.12, -0.52, -0.28, -0.82);
    L(c, ok, F, 0.08, -0.52, 0.26, -0.8);
    st(c, ink, lw);
    const sc = [];
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * TAU,
        x = Math.cos(t),
        y = Math.sin(t);
      sc.push([
        -0.12 + 0.34 * Math.sign(x) * Math.pow(Math.abs(x), 0.35),
        -0.04 + 0.3 * Math.sign(y) * Math.pow(Math.abs(y), 0.35),
      ]);
    }
    B(c);
    PL(c, ok, F, sc, 1);
    for (const v of [-0.2, 0]) EL(c, ok, F, 0.4, v, 0.045, 0.045, 0, TAU, 0, 12);
    for (let k = 0; k < 5; k++) L(c, ok, F, 0.33, 0.14 + k * 0.04, 0.48, 0.14 + k * 0.04);
    st(c, ink, lw);
    // on screen: a platform level, ground blocks, steps and a floating row, with a small child sprite
    const ps = 0.035,
      sg = sm(a * 1.6 - 0.3),
      scroll = Math.floor(p * 6) % 4;
    c.globalAlpha = g;
    B(c);
    for (let i = 0; i < 17; i++) {
      const u = -0.42 + i * ps * 1.08;
      if (R(i + scroll, 97) > sg * 1.1) continue;
      PX(c, ok, F, u, 0.17, ps);
      PX(c, ok, F, u, 0.17 + ps * 1.05, ps);
    }
    for (let i = 0; i < 4; i++)
      for (let j = 0; j <= i; j++) PX(c, ok, F, 0.06 + i * ps * 1.08, 0.17 - (j + 1) * ps * 1.05, ps);
    for (let i = 0; i < 4; i++) PX(c, ok, F, -0.3 + i * ps * 1.08, -0.1, ps);
    st(c, ink, lw * 0.6);
    sprite(c, ok, F, -0.26, -0.06 + 0.0, 0.016, acc);
    B(c);
    for (let i = 0; i < 6; i++) PX(c, ok, F, -0.4 + i * 0.05, -0.27, 0.02);
    c.fillStyle = ink2;
    c.fill();
    c.globalAlpha = 1;
    // the console on the lower shelf, cartridge slot, two corded controllers trailing to the floor
    const cg = sm(a * 1.5 - 0.2),
      cons = [
        [-0.42, 0.82],
        [0.12, 0.82],
        [0.12, 1.05],
        [-0.42, 1.05],
      ];
    fillL(c, F, cons, paper);
    B(c);
    PL(c, ok, F, cons, 1);
    L(c, ok, F, -0.42, 0.92, 0.12, 0.92);
    PL(c, ok, F, [
      [-0.32, 0.82],
      [-0.32, 0.76],
      [0.0, 0.76],
      [0.0, 0.82],
    ]);
    EL(c, ok, F, -0.36, 0.99, 0.015, 0.015, 0, TAU, 0, 8);
    EL(c, ok, F, -0.28, 0.99, 0.015, 0.015, 0, TAU, 0, 8);
    st(c, ink, lw);
    B(c);
    HT(c, ok, F, inP(cons), [-0.42, 0.92, 0.12, 1.05], 0.8, 0.03);
    st(c, ink2, lw * 0.5);
    const pad = (pu, pv, rt) => {
      const Fp = mk(...F(pu, pv), U, rt),
        body = [
          [-0.12, -0.05],
          [0.12, -0.05],
          [0.12, 0.05],
          [-0.12, 0.05],
        ];
      fillL(c, Fp, body, paper);
      B(c);
      PL(c, ok, Fp, body, 1);
      L(c, ok, Fp, -0.09, 0, -0.03, 0);
      L(c, ok, Fp, -0.06, -0.03, -0.06, 0.03);
      EL(c, ok, Fp, 0.05, 0.01, 0.018, 0.018, 0, TAU, 0, 8);
      EL(c, ok, Fp, 0.09, 0.01, 0.018, 0.018, 0, TAU, 0, 8);
      st(c, ink, lw * 0.9);
      B(c);
      L(c, ok, Fp, -0.01, 0.0, 0.02, 0);
      st(c, acc, lw * 1.4);
    };
    if (cg > 0.01) {
      c.globalAlpha = cg;
      B(c);
      CV(c, ok, F, 30, (t) => [-0.1 + t * 0.1 + 0.15 * Math.sin(t * PI), 1.0 + t * (fl - 1.0) + 0.0]);
      CV(c, ok, F, 30, (t) => [-0.05 - t * 0.75, 1.0 + Math.sin(t * PI) * 0.4 - t * 0.02]);
      st(c, ink, lw * 0.7);
      pad(0.18, fl - 0.03, 0.1);
      pad(-0.82, 0.98, -0.3);
      c.globalAlpha = 1;
    }
    // the IV pole beside the cart, and Sam's crutch leaning against it
    const ig = sm(a * 1.6 - 0.4);
    if (ig > 0.01) {
      c.globalAlpha = ig;
      const iu = 0.95;
      B(c);
      L(c, ok, F, iu, -0.95, iu, fl);
      L(c, ok, F, iu - 0.15, fl, iu + 0.15, fl);
      L(c, ok, F, iu - 0.12, -0.95, iu + 0.12, -0.95);
      const bag = [
        [iu - 0.11, -0.92],
        [iu - 0.02, -0.92],
        [iu - 0.02, -0.62],
        [iu - 0.065, -0.56],
        [iu - 0.11, -0.62],
      ];
      PL(c, ok, F, bag, 1);
      CV(c, ok, F, 30, (t) => [iu - 0.065 - t * 0.2 + Math.sin(t * PI) * 0.08, -0.56 + t * 1.3]);
      st(c, ink, lw * 0.8);
      B(c);
      HT(c, ok, F, (u, v) => inP(bag)(u, v) && v > -0.8, [iu - 0.11, -0.92, iu - 0.02, -0.56], 0, 0.025);
      st(c, acc, lw * 0.6);
      const cu0 = 0.62,
        crut = [
          [cu0, -0.2],
          [cu0 + 0.22, fl],
        ];
      B(c);
      L(c, ok, F, cu0 - 0.04, -0.18, cu0 + 0.18, fl);
      L(c, ok, F, cu0 + 0.05, -0.2, cu0 + 0.26, fl);
      L(c, ok, F, cu0 - 0.07, -0.22, cu0 + 0.09, -0.24);
      L(c, ok, F, cu0 + 0.0, 0.25, cu0 + 0.11, 0.24);
      st(c, ink, lw * 1.1);
      c.globalAlpha = 1;
    }
  }
  K.register('tomorrow3', { id: 'wave', label: "Ichigo's Wave", draw: G(wave) });
  K.register('tomorrow3', { id: 'gameroom', label: 'Hospital Game Room', draw: G(gameroom) });
  /* ======================= THE YEARS OF LYNDON JOHNSON ======================= */
  /* "The Sad Irons": Hill Country farm, windmill, water buckets and a sad iron; the REA line strides in and the window lights */
  function lights(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = w * 0.7,
      hz = cy + U * 0.36,
      F = mk(cx, hz, U),
      xl = -(cx - w * 0.28) / U,
      xr = (w - 14 - cx) / U,
      g = sm(a * 1.3);
    // limestone hills with cedar brakes
    const hill = (u, k) => -0.12 - 0.1 * Math.sin(u * 1.7 + k * 2 + dp * 0.15) - 0.05 * Math.sin(u * 4.3 + k);
    B(c);
    for (let k = 0; k < 2; k++)
      CV(c, ok, F, 80, (t) => {
        const u = xl + (xr - xl) * t * g;
        return [u, hill(u, k) * (k ? 0.55 : 1) + k * 0.08];
      });
    st(c, ink, lw * 0.8);
    B(c);
    for (let i = 0; i < 34; i++) {
      const u = xl + R(i, 101) * (xr - xl),
        k = i % 2,
        v = hill(u, k) * (k ? 0.55 : 1) + k * 0.08 + 0.005,
        z = (k ? 0.7 : 1) * (0.8 + R(i, 104) * 0.5);
      if (R(i, 102) > g) continue;
      /* little cedar: a pointed tuft on a stub trunk */ PL(c, ok, F, [
        [u - 0.022 * z, v - 0.012 * z],
        [u - 0.012 * z, v - 0.045 * z],
        [u, v - 0.075 * z],
        [u + 0.012 * z, v - 0.045 * z],
        [u + 0.022 * z, v - 0.012 * z],
        [u - 0.022 * z, v - 0.012 * z],
      ]);
      L(c, ok, F, u, v - 0.012 * z, u, v + 0.004);
    }
    st(c, ink2, lw * 0.6);
    B(c);
    CV(c, ok, F, 60, (t) => [xl + (xr - xl) * t, 0.12]);
    st(c, ink, lw * 0.6);
    // the REA line: poles marching in from the hills, wires sagging, nearest pole tall at right
    const pg = sm(a * 1.5 - 0.1),
      N = 7,
      P = [];
    for (let k = 0; k < N; k++) {
      const t = k / (N - 1),
        u = -1.25 + t * (Math.min(xr, 1.25) - 0.05 + 1.25),
        sc = 0.25 + 0.75 * t * t,
        base = -0.02 + 0.2 * t * t;
      P.push({ u, base, top: base - 1.3 * sc, sc, on: t <= pg * 1.05 });
    }
    B(c);
    for (const q of P) {
      if (!q.on) continue;
      L(c, ok, F, q.u, q.base, q.u, q.top);
      L(c, ok, F, q.u - 0.16 * q.sc, q.top + 0.06 * q.sc, q.u + 0.16 * q.sc, q.top + 0.06 * q.sc);
    }
    st(c, ink, lw * 1.1);
    B(c);
    for (let k = 0; k < N - 1; k++) {
      const A = P[k],
        Bq = P[k + 1];
      if (!Bq.on) continue;
      for (const s of [-1, 1])
        CV(c, ok, F, 24, (t) => [
          A.u + s * 0.14 * A.sc + (Bq.u - A.u + s * 0.14 * (Bq.sc - A.sc)) * t,
          A.top +
            0.06 * A.sc +
            (Bq.top - A.top + 0.06 * (Bq.sc - A.sc)) * t +
            0.06 * Math.sin(t * PI) * (A.sc + Bq.sc),
        ]);
    }
    st(c, ink, lw * 0.6);
    // the farmhouse and its windmill
    const hu = -0.15,
      hv = 0.12,
      hw = 0.32,
      hh = 0.2,
      house = [
        [hu - hw, hv],
        [hu - hw, hv - hh],
        [hu, hv - hh - 0.17],
        [hu + hw, hv - hh],
        [hu + hw, hv],
      ];
    fillL(c, F, house, paper);
    B(c);
    PL(c, ok, F, house, 0);
    L(c, ok, F, hu - hw - 0.06, hv - hh + 0.03, hu - hw, hv - hh);
    L(c, ok, F, hu - hw - 0.06, hv - hh + 0.03, hu - hw - 0.06, hv);
    L(c, ok, F, hu - hw, hv - hh + 0.03, hu - hw - 0.06, hv - hh + 0.03);
    PL(c, ok, F, [
      [hu + 0.12, hv],
      [hu + 0.12, hv - 0.13],
      [hu + 0.2, hv - 0.13],
      [hu + 0.2, hv],
    ]);
    st(c, ink, lw);
    B(c);
    HT(
      c,
      ok,
      F,
      (u, v) => u > hu && u < hu + hw && v > hv - hh - 0.17 + (u - hu) * 0.53 && v < hv - hh,
      [hu, hv - hh - 0.17, hu + hw, hv - hh],
      0.4,
      0.025,
    );
    st(c, ink2, lw * 0.5);
    const lit = sm(a * 2.2 - 1.1),
      win = [
        [hu - 0.2, hv - 0.13],
        [hu - 0.08, hv - 0.13],
        [hu - 0.08, hv - 0.04],
        [hu - 0.2, hv - 0.04],
      ];
    if (lit > 0.01) {
      c.globalAlpha = lit * 0.55;
      fillL(c, F, win, acc);
      c.globalAlpha = lit;
      B(c);
      for (let k = 0; k < 8; k++) {
        const an = (k / 8) * TAU,
          r0 = 0.09,
          r1 = 0.09 + 0.07 * lit;
        L(
          c,
          ok,
          F,
          hu - 0.14 + Math.cos(an) * r0,
          hv - 0.085 + Math.sin(an) * r0 * 0.8,
          hu - 0.14 + Math.cos(an) * r1,
          hv - 0.085 + Math.sin(an) * r1 * 0.8,
        );
      }
      st(c, acc, lw);
      c.globalAlpha = 1;
    }
    B(c);
    PL(c, ok, F, win, 1);
    L(c, ok, F, hu - 0.14, hv - 0.13, hu - 0.14, hv - 0.04);
    st(c, ink, lw * 0.8);
    const mu = hu + 0.55,
      mt = -0.72,
      mg = sm(a * 1.6 - 0.2);
    B(c);
    L(c, ok, F, mu - 0.12, hv + 0.02, mu - 0.02, mt);
    L(c, ok, F, mu + 0.12, hv + 0.02, mu + 0.02, mt);
    for (let k = 1; k < 5; k++) {
      const v = hv - ((hv - mt) * k) / 5,
        ww = 0.12 - (0.1 * k) / 5;
      L(c, ok, F, mu - ww, v, mu + ww, v - 0.04);
      L(c, ok, F, mu + ww, v, mu - ww, v - 0.04);
    }
    st(c, ink, lw * 0.8);
    B(c);
    const rr = 0.17 * mg,
      rt = p * 2.2;
    for (let k = 0; k < 12; k++) {
      const an = rt + (k / 12) * TAU;
      L(
        c,
        ok,
        F,
        mu + Math.cos(an) * 0.03,
        mt + Math.sin(an) * 0.03,
        mu + Math.cos(an) * rr,
        mt + Math.sin(an) * rr,
      );
    }
    EL(c, ok, F, mu, mt, rr, rr, 0, TAU, 0, 24);
    EL(c, ok, F, mu, mt, rr * 0.6, rr * 0.6, 0, TAU, 0, 18);
    PL(c, ok, F, [
      [mu, mt],
      [mu + 0.28, mt + 0.01],
      [mu + 0.3, mt - 0.07],
      [mu + 0.36, mt + 0.07],
      [mu + 0.28, mt + 0.03],
    ]);
    st(c, ink, lw * 0.8);
    // foreground: two water buckets on a yoke, and a sad iron
    const fg = sm(a * 1.5 - 0.35);
    if (fg > 0.01) {
      c.globalAlpha = fg;
      const bu = Math.min(xr - 0.35, 0.8),
        bv = 0.62;
      const bk = (u) => {
        const P2 = [
          [u - 0.08, bv - 0.12],
          [u + 0.08, bv - 0.12],
          [u + 0.065, bv + 0.04],
          [u - 0.065, bv + 0.04],
        ];
        fillL(c, F, P2, paper);
        B(c);
        PL(c, ok, F, P2, 1);
        EL(c, ok, F, u, bv - 0.12, 0.08, 0.022, 0, TAU, 0, 16);
        L(c, ok, F, u - 0.075, bv - 0.07, u + 0.075, bv - 0.07);
        L(c, ok, F, u - 0.07, bv - 0.02, u + 0.07, bv - 0.02);
        EL(c, ok, F, u, bv - 0.12, 0.08, 0.11, PI, TAU, 0, 16);
        st(c, ink, lw);
      };
      bk(bu - 0.33);
      bk(bu - 0.05);
      B(c);
      CV(c, ok, F, 20, (t) => [bu - 0.33 + t * 0.28, bv - 0.23 - Math.sin(t * PI) * 0.04]);
      st(c, ink, lw * 1.2);
      const iu = bu - 0.68,
        iv = bv - 0.0,
        ir = [
          [iu - 0.2, iv],
          [iu + 0.17, iv],
          [iu + 0.2, iv - 0.03],
          [iu + 0.07, iv - 0.09],
          [iu - 0.17, iv - 0.07],
        ];
      fillL(c, F, ir, paper);
      B(c);
      PL(c, ok, F, ir, 1);
      CV(c, ok, F, 16, (t) => {
        const an = PI + t * PI;
        return [iu - 0.02 + Math.cos(an) * 0.12, iv - 0.09 + Math.sin(an) * 0.1];
      });
      st(c, ink, lw * 1.1);
      B(c);
      HT(c, ok, F, inP(ir), [iu - 0.2, iv - 0.09, iu + 0.2, iv], -0.3, 0.018);
      st(c, ink2, lw * 0.6);
      B(c);
      for (let k = 0; k < 3; k++)
        CV(c, ok, F, 12, (t) => [iu - 0.08 + k * 0.07 + 0.02 * Math.sin(t * 8 + p * 3), iv - 0.21 - t * 0.15]);
      st(c, acc, lw * 0.7);
      c.globalAlpha = 1;
    }
  }
  /* Box 13 (Precinct 13, Jim Wells County): the ballot box, the late list in one hand, 87 votes; the Johnson City Windmill overhead */
  function box13(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = w * 0.72,
      F = mk(cx, cy + U * 0.5, U),
      xr = (w - 14 - cx) / U,
      g = sm(a * 1.4);
    // ground line and whitewashed landing X
    B(c);
    CV(c, ok, F, 40, (t) => [-1.4 + t * (xr + 1.4), 0.38]);
    st(c, ink, lw * 0.7);
    const xg = sm(a * 1.5 - 0.2),
      xu = -0.75;
    B(c);
    L(c, ok, F, xu - 0.2 * xg, 0.33, xu + 0.2 * xg, 0.44);
    L(c, ok, F, xu + 0.2 * xg, 0.33, xu - 0.2 * xg, 0.44);
    st(c, acc, lw * 2.2);
    // the ballot box: wooden, slot, hasp and padlock, stencilled 13
    const bx = 0.12,
      bw = 0.42,
      bt = -0.32,
      bb = 0.36,
      box = [
        [bx - bw, bb],
        [bx - bw, bt],
        [bx + bw, bt],
        [bx + bw, bb],
      ],
      lid = [
        [bx - bw, bt],
        [bx - bw + 0.1, bt - 0.1],
        [bx + bw + 0.1, bt - 0.1],
        [bx + bw, bt],
      ],
      side = [
        [bx + bw, bt],
        [bx + bw + 0.1, bt - 0.1],
        [bx + bw + 0.1, bb - 0.1],
        [bx + bw, bb],
      ];
    c.globalAlpha = g;
    fillL(c, F, box, paper);
    fillL(c, F, lid, paper);
    fillL(c, F, side, paper);
    B(c);
    PL(c, ok, F, box, 1);
    PL(c, ok, F, lid, 0);
    PL(c, ok, F, side, 0);
    PL(
      c,
      ok,
      F,
      [
        [bx - 0.12, bt - 0.06],
        [bx + 0.16, bt - 0.06],
        [bx + 0.18, bt - 0.04],
        [bx - 0.1, bt - 0.04],
      ],
      1,
    );
    for (let k = 1; k < 4; k++) L(c, ok, F, bx - bw, bt + (k * (bb - bt)) / 4, bx + bw, bt + (k * (bb - bt)) / 4);
    st(c, ink, lw);
    B(c);
    HT(c, ok, F, inP(side), [bx + bw, bt - 0.1, bx + bw + 0.1, bb], 0.3, 0.02);
    st(c, ink2, lw * 0.5);
    B(c);
    PL(c, ok, F, [
      [bx - 0.04, bt],
      [bx - 0.04, bt + 0.08],
      [bx + 0.04, bt + 0.08],
      [bx + 0.04, bt],
    ]);
    EL(c, ok, F, bx, bt + 0.1, 0.03, 0.035, PI, TAU, 0, 10);
    PL(
      c,
      ok,
      F,
      [
        [bx - 0.045, bt + 0.1],
        [bx + 0.045, bt + 0.1],
        [bx + 0.045, bt + 0.17],
        [bx - 0.045, bt + 0.17],
      ],
      1,
    );
    st(c, ink, lw * 0.9);
    const fs = Math.max(10, U * 0.3);
    c.font = `bold ${fs}px ${K.MONO}`;
    const [tx, ty] = F(bx, bb - 0.06);
    if (ok4(O, tx, ty - fs * 0.3, fs * 0.65, fs * 0.6)) {
      c.textAlign = 'center';
      c.fillStyle = ink;
      c.fillText('13', tx, ty);
    }
    const fs2 = Math.max(7, U * 0.075);
    c.font = `${fs2}px ${K.MONO}`;
    const [px2, py2] = F(bx, bt + 0.29);
    if (ok4(O, px2, py2, fs2 * 3, fs2)) c.fillText('PCT.', px2, py2);
    // the tally list: names in alphabetical order in the same pen, and the margin
    const lg = sm(a * 1.6 - 0.3);
    if (lg > 0.01) {
      const lu = Math.min(bx + bw + 0.25, xr - 0.62),
        lv = -0.62,
        Fl = mk(...F(lu, lv), U, 0.08),
        sh = [
          [0, 0],
          [0.52, 0],
          [0.52, 0.95],
          [0, 0.95],
        ];
      c.globalAlpha = lg;
      fillL(c, Fl, sh, paper);
      B(c);
      PL(c, ok, Fl, sh, 1);
      st(c, ink, lw * 0.8);
      const fz = Math.max(6, U * 0.06);
      c.font = `italic ${fz}px Georgia,serif`;
      c.fillStyle = ink;
      const AL = 'ABCDEFGHIJKLM';
      B(c);
      for (let k = 0; k < 11; k++) {
        const v = 0.1 + k * 0.075,
          [x, y] = Fl(0.05, v);
        if (k / 11 > lg) continue;
        if (ok(x, y, fz)) {
          c.fillText(AL[k], x, y);
        }
        CV(c, ok, Fl, 10, (t) => [0.12 + t * (0.25 + R(k, 111) * 0.1), v - 0.015 + 0.008 * Math.sin(t * 14 + k)]);
      }
      st(c, acc, lw * 0.8);
      const f3 = Math.max(9, U * 0.16);
      c.font = `bold ${f3}px Georgia,serif`;
      const [ex, ey] = Fl(0.3, 1.18);
      if (ok4(O, ex, ey - f3 * 0.3, f3 * 0.9, f3 * 0.6)) {
        c.textAlign = 'center';
        c.fillStyle = acc;
        c.fillText('+87', ex, ey);
      }
      c.textAlign = 'left';
    }
    // the "Johnson City Windmill": helicopter with bubble nose, long boom, tail rotor, spinning blades; a Stetson tossed down
    const hg = sm(a * 1.5 - 0.15),
      hu = -0.35 + dp * 0.4,
      hv = -1.55 + (1 - hg) * -0.5,
      H = mk(...F(hu, hv), U * 0.75, -0.06);
    c.globalAlpha = hg;
    const cab = [];
    for (let i = 0; i <= 24; i++) {
      const t = PI * 0.5 + (i / 24) * PI * 1.5;
      cab.push([-0.15 + Math.cos(t) * 0.24, Math.sin(t) * 0.18]);
    }
    cab.push([0.25, -0.12], [0.25, 0.1]);
    fillL(c, H, cab, paper);
    B(c);
    PL(c, ok, H, cab, 1);
    PL(c, ok, H, [
      [0.25, -0.08],
      [1.0, -0.04],
      [1.0, 0],
      [0.25, 0.06],
    ]);
    EL(c, ok, H, 1.02, -0.03, 0.09, 0.09, 0, TAU, 0, 16);
    L(c, ok, H, -0.05, -0.18, -0.05, -0.27);
    CV(c, ok, H, 10, (t) => [-0.3 + t * 0.2, -0.1 + t * 0.0]);
    L(c, ok, H, -0.25, 0.17, -0.25, 0.27);
    L(c, ok, H, 0.05, 0.17, 0.05, 0.27);
    L(c, ok, H, -0.35, 0.27, 0.15, 0.27);
    st(c, ink, lw);
    B(c);
    EL(c, ok, H, -0.05, -0.28, 0.95, 0.06, 0, TAU, 0, 50);
    st(c, ink2, lw * 0.6);
    B(c);
    const bl = p * 9;
    for (let k = 0; k < 3; k++) {
      const an = bl + (k * TAU) / 3;
      L(c, ok, H, -0.05, -0.28, -0.05 + Math.cos(an) * 0.95, -0.28 + Math.sin(an) * 0.06);
    }
    st(c, ink, lw * 1.2);
    B(c);
    HT(c, ok, H, (u, v) => inP(cab)(u, v) && u < -0.25, [-0.4, -0.2, 0, 0.2], 0.9, 0.03);
    st(c, ink2, lw * 0.5);
    // loudspeaker cone and the falling hat
    B(c);
    PL(c, ok, H, [
      [0.1, 0.17],
      [0.18, 0.3],
      [0.06, 0.3],
      [0.1, 0.17],
    ]);
    st(c, ink, lw * 0.8);
    const ht = (p * 0.6 + 0.3) % 1,
      hx = -0.3 + (xu + 0.35 - dp * 0.4) * ht * 0.0 + (-0.12 - 0.2 * ht),
      hy = -0.95 + ht * 1.2,
      Fh = mk(...F(hu - 0.1 - ht * 0.25, hv + 0.4 + ht * 1.3), U * 0.6, Math.sin(ht * 9) * 0.4);
    B(c);
    EL(c, ok, Fh, 0, 0, 0.18, 0.045, 0, TAU, 0, 20);
    PL(c, ok, Fh, [
      [-0.1, -0.01],
      [-0.09, -0.12],
      [-0.03, -0.09],
      [0.03, -0.12],
      [0.09, -0.12],
      [0.1, -0.01],
    ]);
    st(c, ink, lw);
    B(c);
    L(c, ok, Fh, -0.1, -0.04, 0.1, -0.04);
    st(c, acc, lw * 1.4);
    c.globalAlpha = 1;
  }
  /* The Corkboard: Caro's Smith Corona Electra 210, outline pages struck through in red pencil, four volumes and the empty fifth */
  function corkboard(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = w * 0.72,
      F = mk(cx, cy, U),
      xr = (w - 14 - cx) / U,
      g = sm(a * 1.3);
    // the corkboard behind, freckled
    const bw = Math.min(1.25, xr + 0.1),
      cb = [
        [-1.4, -1.15],
        [bw, -1.15],
        [bw, 0.05],
        [-1.4, 0.05],
      ];
    fillL(c, F, cb, paper);
    B(c);
    PL(c, ok, F, cb, 1);
    PL(
      c,
      ok,
      F,
      [
        [-1.36, -1.11],
        [bw - 0.04, -1.11],
        [bw - 0.04, 0.01],
        [-1.36, 0.01],
      ],
      1,
    );
    st(c, ink, lw);
    B(c);
    for (let i = 0; i < 70; i++) {
      const u = -1.35 + R(i, 121) * (bw + 1.3),
        v = -1.1 + R(i, 122) * 1.1;
      DOT(c, ok, F, u, v, 0.006, U);
    }
    c.fillStyle = ink2;
    c.fill();
    // pinned outline pages; finished ones struck with a bold red vertical line
    for (let k = 0; k < 7; k++) {
      const pu = -1.25 + (k * (bw + 1.15)) / 7,
        pv = -1.02 + (k % 2) * 0.08,
        pw = 0.26,
        ph = 0.42 + (k % 3) * 0.06,
        rt = (R(k, 123) - 0.5) * 0.08;
      if (k / 7 > g) continue;
      const Fp = mk(...F(pu + pw / 2, pv), U, rt);
      const pg = [
        [-pw / 2, 0],
        [pw / 2, 0],
        [pw / 2, ph],
        [-pw / 2, ph],
      ];
      fillL(c, Fp, pg, paper);
      B(c);
      PL(c, ok, Fp, pg, 1);
      st(c, ink, lw * 0.7);
      B(c);
      for (let j = 0; j < 9; j++) {
        const v = 0.07 + (j * (ph - 0.1)) / 9,
          ind = j % 3 == 0 ? 0 : 0.04;
        L(
          c,
          ok,
          Fp,
          -pw / 2 + 0.03 + ind,
          v,
          -pw / 2 + 0.03 + ind + (pw - 0.1 - ind) * (0.5 + R(j + k * 9, 124) * 0.5),
          v,
        );
      }
      st(c, ink2, lw * 0.45);
      B(c);
      DOT(c, ok, Fp, 0, 0.025, 0.016, U);
      c.fillStyle = acc;
      c.fill();
      if (k < 5 && g > 0.6) {
        B(c);
        L(c, ok, Fp, 0.02, 0.05, -0.01, ph - 0.03);
        st(c, acc, lw * 2.2);
      }
    }
    // the shelf of volumes: 1982, 1990, 2002, 2012, and the gap for the fifth
    const sv = 0.38,
      sg = sm(a * 1.5 - 0.2);
    B(c);
    L(c, ok, F, -1.4, sv, bw, sv);
    L(c, ok, F, -1.4, sv + 0.04, bw, sv + 0.04);
    st(c, ink, lw);
    const yrs = ['1982', '1990', '2002', '2012'],
      thk = [0.15, 0.13, 0.24, 0.17];
    let u = -0.15;
    for (let k = 0; k < 5; k++) {
      const th = k < 4 ? thk[k] : 0.17,
        ht = 0.42 + (k % 2) * 0.04,
        sp = [
          [u, sv],
          [u, sv - ht],
          [u + th, sv - ht],
          [u + th, sv],
        ];
      if (k / 5 > sg) {
        u += th + 0.015;
        continue;
      }
      if (k < 4) {
        fillL(c, F, sp, paper);
        B(c);
        PL(c, ok, F, sp, 1);
        L(c, ok, F, u, sv - ht + 0.05, u + th, sv - ht + 0.05);
        L(c, ok, F, u, sv - 0.06, u + th, sv - 0.06);
        st(c, ink, lw * 0.9);
        const fz = Math.max(6, U * 0.055),
          [tx, ty] = F(u + th / 2, sv - ht * 0.5);
        c.save();
        c.translate(tx, ty);
        c.rotate(-PI / 2);
        c.font = `${fz}px ${K.MONO}`;
        c.textAlign = 'center';
        c.fillStyle = ink;
        if (ok(tx, ty, fz * 2)) c.fillText(yrs[k], 0, fz * 0.35);
        c.restore();
      } else {
        c.setLineDash([3 * O.sc, 3 * O.sc]);
        B(c);
        PL(c, ok, F, sp, 0);
        st(c, acc, lw * 0.9);
        c.setLineDash([]);
        const [tx, ty] = F(u + th / 2, sv - ht * 0.45),
          fz = Math.max(8, U * 0.12);
        c.font = `italic ${fz}px Georgia,serif`;
        c.textAlign = 'center';
        c.fillStyle = acc;
        if (ok(tx, ty, fz)) c.fillText('V', tx, ty + fz * 0.3);
      }
      u += th + 0.015;
    }
    // the Electra 210: rounded body, keyboard rows, carriage and platen, a sheet rolled in
    const tg = sm(a * 1.6 - 0.35),
      tu = -0.75,
      tv = 0.9,
      T = mk(...F(tu, tv - (1 - tg) * 0.3), U * 0.85);
    if (tg > 0.01) {
      c.globalAlpha = tg;
      const body = [
        [-0.55, 0],
        [-0.5, -0.22],
        [-0.4, -0.34],
        [0.4, -0.34],
        [0.5, -0.22],
        [0.55, 0],
      ];
      fillL(c, T, body, paper);
      B(c);
      PL(c, ok, T, body, 1);
      st(c, ink, lw);
      const sheet = [
        [-0.25, -0.4],
        [-0.27, -0.95],
        [0.25, -0.97],
        [0.26, -0.4],
      ];
      fillL(c, T, sheet, paper);
      B(c);
      PL(c, ok, T, sheet, 0);
      st(c, ink, lw * 0.8);
      B(c);
      for (let j = 0; j < 6; j++)
        L(c, ok, T, -0.2, -0.88 + j * 0.07, -0.2 + 0.38 * (j == 5 ? 0.4 : 0.9), -0.88 + j * 0.07);
      st(c, ink2, lw * 0.5);
      const car = [
        [-0.6, -0.36],
        [0.6, -0.36],
        [0.6, -0.46],
        [-0.6, -0.46],
      ];
      fillL(c, T, car, paper);
      B(c);
      PL(c, ok, T, car, 1);
      EL(c, ok, T, -0.66, -0.41, 0.05, 0.05, 0, TAU, 0, 12);
      EL(c, ok, T, 0.66, -0.41, 0.05, 0.05, 0, TAU, 0, 12);
      PL(c, ok, T, [
        [0.5, -0.46],
        [0.62, -0.58],
        [0.7, -0.56],
      ]);
      st(c, ink, lw);
      B(c);
      for (let r = 0; r < 4; r++)
        for (let k = 0; k < 11 - (r == 3 ? 1 : 0); k++) {
          const ku = -0.42 + k * 0.083 + r * 0.02,
            kv = -0.25 + r * 0.065;
          EL(c, ok, T, ku, kv, 0.026, 0.02, 0, TAU, 0, 8);
        }
      L(c, ok, T, -0.24, 0.03, 0.24, 0.03);
      st(c, ink, lw * 0.6);
      c.globalAlpha = 1;
    }
  }
  K.register('lbj', { id: 'lights', label: 'The Sad Irons', draw: G(lights) });
  K.register('lbj', { id: 'box13', label: 'Box 13', draw: G(box13) });
  K.register('lbj', { id: 'corkboard', label: 'The Corkboard', draw: G(corkboard) });
  /* ======================= REPLACING GUILT ======================= */
  const stampG = (c, ok, F, u, v, s, rt, ink, acc, paper, lw) => {
    const Fs = mk(...F(u, v), 1, rt),
      Q = [
        [-s * 0.4, -s * 0.5],
        [s * 0.4, -s * 0.5],
        [s * 0.4, s * 0.5],
        [-s * 0.4, s * 0.5],
      ];
    fillL(c, Fs, Q, paper);
    c.beginPath();
    for (let k = 0; k <= 6; k++) {
      const t = -0.5 + k / 6;
      for (const [a1, b1] of [
        [t * s * 0.8, -s * 0.5],
        [t * s * 0.8, s * 0.5],
        [-s * 0.4, t * s],
        [s * 0.4, t * s],
      ]) {
        const [x, y] = Fs(a1, b1);
        if (ok(x, y, s * 0.06)) {
          c.moveTo(x + s * 0.05, y);
          c.arc(x, y, s * 0.05, 0, TAU);
        }
      }
    }
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.6;
    c.stroke();
    c.beginPath();
    PL(
      c,
      ok,
      Fs,
      [
        [-s * 0.3, -s * 0.38],
        [s * 0.3, -s * 0.38],
        [s * 0.3, s * 0.38],
        [-s * 0.3, s * 0.38],
      ],
      1,
    );
    c.stroke();
    c.beginPath();
    EL(c, ok, Fs, 0, -s * 0.03, s * 0.13, s * 0.13, 0, TAU, 0, 12);
    PL(c, ok, Fs, [
      [-s * 0.2, s * 0.25],
      [0, s * 0.12],
      [s * 0.2, s * 0.25],
    ]);
    c.strokeStyle = acc;
    c.stroke();
  };
  /* The Stamp Collector: the robot reaches past dice and bottle caps for a real stamp; its inner counter goes unwatched */
  function stamps(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = Math.min(w * 0.7, w - 14 - U * 1.15),
      F = mk(cx, cy + U * 0.15, U),
      g = sm(a * 1.4);
    // the table and its tray of trinkets
    const tv = 0.55;
    B(c);
    L(c, ok, F, -0.25, tv, 1.15, tv);
    L(c, ok, F, -0.2, tv + 0.04, 1.1, tv + 0.04);
    L(c, ok, F, -0.15, tv + 0.04, -0.15, 1.0);
    L(c, ok, F, 1.0, tv + 0.04, 1.0, 1.0);
    st(c, ink, lw);
    const tg = sm(a * 1.5 - 0.2);
    c.globalAlpha = tg;
    const die = (u, v, s, n) => {
      const q = [
          [u - s, v],
          [u - s, v - s * 2],
          [u + s, v - s * 2],
          [u + s, v],
        ],
        tp = [
          [u - s, v - s * 2],
          [u - s * 0.5, v - s * 2.5],
          [u + s * 1.5, v - s * 2.5],
          [u + s, v - s * 2],
        ],
        sd = [
          [u + s, v],
          [u + s, v - s * 2],
          [u + s * 1.5, v - s * 2.5],
          [u + s * 1.5, v - s * 0.5],
        ];
      fillL(c, F, q, paper);
      fillL(c, F, tp, paper);
      fillL(c, F, sd, paper);
      B(c);
      PL(c, ok, F, q, 1);
      PL(c, ok, F, tp, 0);
      PL(c, ok, F, sd, 0);
      st(c, ink, lw * 0.8);
      B(c);
      const pp = {
        1: [[0, 0]],
        3: [
          [-0.5, -0.5],
          [0, 0],
          [0.5, 0.5],
        ],
        5: [
          [-0.5, -0.5],
          [0.5, -0.5],
          [0, 0],
          [-0.5, 0.5],
          [0.5, 0.5],
        ],
      }[n];
      for (const [a1, b1] of pp) DOT(c, ok, F, u + a1 * s, v - s + b1 * s, 0.012, U);
      DOT(c, ok, F, u + 0.25 * s, v - s * 2.25, 0.01, U);
      c.fillStyle = ink;
      c.fill();
    };
    const cap = (u, v, r) => {
      const P = [];
      for (let i = 0; i <= 42; i++) {
        const an = (i / 42) * TAU,
          rr = r * (i % 2 ? 1 : 0.86);
        P.push([u + Math.cos(an) * rr, v + Math.sin(an) * rr * 0.4]);
      }
      fillL(c, F, P, paper);
      B(c);
      PL(c, ok, F, P, 1);
      EL(c, ok, F, u, v, r * 0.62, r * 0.25, 0, TAU, 0, 16);
      st(c, ink, lw * 0.7);
    };
    die(0.0, tv - 0.01, 0.06, 5);
    die(0.22, tv - 0.01, 0.05, 3);
    cap(0.48, tv - 0.04, 0.07);
    cap(0.62, tv - 0.02, 0.06);
    die(0.86, tv - 0.01, 0.055, 1);
    stampG(c, ok, F, 0.38, tv - 0.13, 0.17 * U, -0.2, ink, acc, paper, lw);
    stampG(c, ok, F, 0.74, tv - 0.12, 0.15 * U, 0.25, ink, acc, paper, lw);
    c.globalAlpha = 1;
    // the robot: sensor eyes, inventory hopper with its stamps, a counter it does not watch, an arm reaching for the stamp
    const ru = -0.55,
      rg = sm(a * 1.5),
      ry = (1 - rg) * 0.3,
      R0 = mk(...F(ru, ry), U);
    c.globalAlpha = rg;
    const head = [
        [-0.2, -0.95],
        [0.2, -0.95],
        [0.2, -0.68],
        [-0.2, -0.68],
      ],
      torso = [
        [-0.28, -0.6],
        [0.28, -0.6],
        [0.28, 0.1],
        [-0.28, 0.1],
      ],
      base = [
        [-0.33, 0.15],
        [0.33, 0.15],
        [0.36, 0.32],
        [-0.36, 0.32],
      ];
    for (const q of [head, torso]) fillL(c, R0, q, paper);
    B(c);
    PL(c, ok, R0, head, 1);
    PL(c, ok, R0, torso, 1);
    L(c, ok, R0, -0.06, -0.68, -0.06, -0.6);
    L(c, ok, R0, 0.06, -0.68, 0.06, -0.6);
    L(c, ok, R0, 0, -0.95, 0, -1.08);
    PL(c, ok, R0, base, 1);
    for (const u of [-0.25, -0.08, 0.08, 0.25]) EL(c, ok, R0, u, 0.24, 0.06, 0.06, 0, TAU, 0, 12);
    L(c, ok, R0, -0.15, 0.1, -0.15, 0.15);
    L(c, ok, R0, 0.15, 0.1, 0.15, 0.15);
    st(c, ink, lw);
    B(c);
    DOT(c, ok, R0, 0, -1.1, 0.022, U);
    c.fillStyle = acc;
    c.fill();
    const look = Math.sin(p * 1.2) * 0.02;
    B(c);
    for (const s of [-1, 1]) {
      EL(c, ok, R0, s * 0.09, -0.82, 0.055, 0.055, 0, TAU, 0, 16);
    }
    st(c, ink, lw);
    B(c);
    for (const s of [-1, 1]) DOT(c, ok, R0, s * 0.09 + 0.025 + look, -0.82, 0.022, U);
    c.fillStyle = ink;
    c.fill();
    // inventory window with stacked stamps
    const iw = [
      [-0.2, -0.5],
      [0.2, -0.5],
      [0.2, -0.12],
      [-0.2, -0.12],
    ];
    B(c);
    PL(c, ok, R0, iw, 1);
    st(c, ink, lw * 0.8);
    for (let k = 0; k < 3; k++)
      stampG(c, ok, R0, -0.1 + k * 0.1, -0.2 - k * 0.02, 0.13 * U, (k - 1) * 0.15, ink, acc, paper, lw * 0.8);
    // the counter: digits on a little plate, a dashed lead to nothing
    const fz = Math.max(7, U * 0.075),
      [dx, dy] = R0(0, 0.0);
    c.font = `${fz}px ${K.MONO}`;
    c.textAlign = 'center';
    c.fillStyle = ink2;
    if (ok4(O, dx, dy, fz * 1.5, fz)) c.fillText('0003', dx, dy);
    B(c);
    PL(
      c,
      ok,
      R0,
      [
        [-0.13, -0.08],
        [0.13, -0.08],
        [0.13, 0.03],
        [-0.13, 0.03],
      ],
      1,
    );
    st(c, ink2, lw * 0.6);
    // arm reaching for the stamp
    const sh = R0(0.28, -0.45),
      tgt = F(0.38, tv - 0.2),
      mid = [(sh[0] + tgt[0]) / 2 + U * 0.05, (sh[1] + tgt[1]) / 2 - U * 0.25],
      reach = sm(a * 1.6 - 0.4),
      hd = [sh[0] + (tgt[0] - sh[0]) * (0.6 + 0.4 * reach), sh[1] + (tgt[1] - sh[1]) * (0.6 + 0.4 * reach)];
    const Fi = (x, y) => [x, y];
    B(c);
    for (const o of [-0.025, 0.025]) {
      CV(c, ok, Fi, 20, (t) => {
        const q = bez(sh, mid, mid, hd)(t);
        return [q[0] + o * U * (1 - t * 0.3), q[1] + o * U * 0.3];
      });
    }
    const ex = mid[0],
      ey = mid[1];
    c.moveTo(ex + U * 0.035, ey);
    c.arc(ex, ey, U * 0.035, 0, TAU);
    for (const s of [-1, 1]) {
      ln(c, ok, hd[0], hd[1], hd[0] + U * 0.06 * s + U * 0.03, hd[1] + U * 0.06);
    }
    st(c, ink, lw);
    // its world model: a thought balloon with the world and a stamp in it
    const bm = sm(a * 1.8 - 0.6);
    if (bm > 0.01) {
      c.globalAlpha = bm;
      const bu = -0.15,
        bv = -1.35;
      B(c);
      for (let k = 0; k < 9; k++) {
        const an = (k / 9) * TAU;
        EL(c, ok, R0, bu + Math.cos(an) * 0.28, bv + Math.sin(an) * 0.15, 0.11, 0.09, 0, TAU, 0, 14);
      }
      EL(c, ok, R0, 0.05, -1.08, 0.03, 0.025, 0, TAU, 0, 8);
      EL(c, ok, R0, 0.0, -1.15, 0.04, 0.03, 0, TAU, 0, 8);
      st(c, ink2, lw * 0.7);
      B(c);
      EL(c, ok, R0, bu - 0.08, bv, 0.12, 0.12, 0, TAU, 0, 24);
      EL(c, ok, R0, bu - 0.08, bv, 0.05, 0.12, 0, TAU, 0, 16);
      L(c, ok, R0, bu - 0.2, bv, bu + 0.04, bv);
      st(c, ink, lw * 0.7);
      stampG(c, ok, R0, bu + 0.16, bv, 0.12 * U, 0.1, ink, acc, paper, lw * 0.8);
    }
    c.globalAlpha = 1;
  }
  /* Detach the grim-o-meter: a gauge of seven settings ("maybe twelve"), unplugged from the dark world and wired to the desk lamp */
  function grim(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = Math.min(w * 0.68, w - 14 - U * 1.2),
      F = mk(cx, cy, U),
      g = sm(a * 1.4);
    // the dark world, hatched over, at the right
    const gu = 0.85,
      gv = -0.6,
      gr = 0.36,
      wg = sm(a * 1.3);
    B(c);
    EL(c, ok, F, gu, gv, gr * wg, gr * wg, 0, TAU, 0, 40);
    EL(c, ok, F, gu, gv, gr * 0.45 * wg, gr * wg, 0, TAU, 0, 30);
    L(c, ok, F, gu - gr * wg, gv, gu + gr * wg, gv);
    EL(c, ok, F, gu, gv - gr * 0.5, gr * 0.86 * wg, gr * 0.1, 0, TAU, 0, 24);
    EL(c, ok, F, gu, gv + gr * 0.5, gr * 0.86 * wg, gr * 0.1, 0, TAU, 0, 24);
    st(c, ink, lw);
    B(c);
    const gi = (u, v) => (u - gu) ** 2 + (v - gv) ** 2 < gr * gr * wg * wg;
    HT(c, ok, F, gi, [gu - gr, gv - gr, gu + gr, gv + gr], 0.8, 0.02);
    HT(c, ok, F, gi, [gu - gr, gv - gr, gu + gr, gv + gr], -0.8, 0.028);
    st(c, ink2, lw * 0.5);
    // the unplugged lead from the world: socket on the globe, the plug lying loose
    const pu = gu - 0.05,
      pv = 0.62;
    B(c);
    CV(c, ok, F, 30, (t) => [
      gu + (pu + 0.06 - gu) * t + 0.06 * Math.sin(t * PI),
      gv + gr + (pv + 0.02 - gv - gr) * t,
    ]);
    PL(
      c,
      ok,
      F,
      [
        [gu - 0.05, gv + gr - 0.02],
        [gu + 0.05, gv + gr - 0.02],
        [gu + 0.04, gv + gr + 0.04],
        [gu - 0.04, gv + gr + 0.04],
      ],
      1,
    );
    st(c, ink, lw * 0.8);
    const pl = [
      [pu, pv],
      [pu + 0.06, pv],
      [pu + 0.06, pv + 0.08],
      [pu, pv + 0.08],
    ];
    B(c);
    PL(c, ok, F, pl, 1);
    L(c, ok, F, pu - 0.05, pv + 0.02, pu, pv + 0.02);
    L(c, ok, F, pu - 0.05, pv + 0.06, pu, pv + 0.06);
    st(c, ink, lw);
    B(c);
    CV(c, ok, F, 10, (t) => [pu - 0.08 - t * 0.1, pv - 0.02 - t * 0.08 + Math.sin(t * 9) * 0.01]);
    st(c, acc, lw * 0.7);
    // the gauge
    const R1 = 0.62,
      gx = -0.15,
      gy = 0.15,
      gg = sm(a * 1.5 - 0.1),
      face = ellP(gx, gy, R1, R1, 40, PI, TAU);
    face.push([gx + R1, gy + 0.1], [gx - R1, gy + 0.1]);
    fillL(c, F, face, paper);
    B(c);
    PL(c, ok, F, face, 1);
    EL(c, ok, F, gx, gy, R1 * 0.9, R1 * 0.9, PI, TAU, 0, 40);
    st(c, ink, lw * 1.1);
    B(c);
    for (let k = 0; k < 12; k++) {
      const an = PI + ((k + 0.5) / 12) * PI,
        bold = k % 2 == 0 && k < 12;
      if (bold) continue;
      L(
        c,
        ok,
        F,
        gx + Math.cos(an) * R1 * 0.8,
        gy + Math.sin(an) * R1 * 0.8,
        gx + Math.cos(an) * R1 * 0.87,
        gy + Math.sin(an) * R1 * 0.87,
      );
    }
    st(c, ink2, lw * 0.5);
    B(c);
    for (let k = 0; k < 7; k++) {
      const an = PI + ((k + 0.5) / 7) * PI;
      L(
        c,
        ok,
        F,
        gx + Math.cos(an) * R1 * 0.7,
        gy + Math.sin(an) * R1 * 0.7,
        gx + Math.cos(an) * R1 * 0.88,
        gy + Math.sin(an) * R1 * 0.88,
      );
    }
    st(c, ink, lw * 1.2);
    const fz = Math.max(7, U * 0.08);
    c.font = `italic ${fz}px Georgia,serif`;
    c.textAlign = 'center';
    c.fillStyle = ink;
    for (let k = 0; k < 7; k++) {
      const an = PI + ((k + 0.5) / 7) * PI,
        [x, y] = F(gx + Math.cos(an) * R1 * 0.58, gy + Math.sin(an) * R1 * 0.58);
      if (ok(x, y, fz)) c.fillText(String(k + 1), x, y + fz * 0.35);
    }
    B(c);
    HT(
      c,
      ok,
      F,
      (u, v) => {
        const d = Math.hypot(u - gx, v - gy),
          an = Math.atan2(v - gy, u - gx);
        return d > R1 * 0.9 && d < R1 && an < -PI * 0.15 && an > -PI * 0.5;
      },
      [gx - R1, gy - R1, gx + R1, gy],
      0.8,
      0.02,
    );
    st(c, acc, lw * 0.6);
    const nd = PI + PI * (0.28 + 0.12 * Math.sin(p * 1.7)) * gg;
    B(c);
    L(c, ok, F, gx, gy, gx + Math.cos(nd) * R1 * 0.8, gy + Math.sin(nd) * R1 * 0.8);
    st(c, acc, lw * 1.8);
    B(c);
    DOT(c, ok, F, gx, gy, 0.035, U);
    c.fillStyle = ink;
    c.fill();
    // its lead runs to the desk lamp over the work in front
    const lg = sm(a * 1.6 - 0.35);
    if (lg > 0.01) {
      c.globalAlpha = lg;
      const lu = 0.55,
        lv = 0.7;
      B(c);
      CV(c, ok, F, 30, (t) => [
        gx + R1 * 0.6 + (lu - 0.1 - gx - R1 * 0.6) * t,
        gy + 0.1 + (lv - gy - 0.1) * t + 0.12 * Math.sin(t * PI),
      ]);
      st(c, ink, lw * 0.8);
      B(c);
      L(c, ok, F, lu - 0.2, lv, lu + 0.25, lv);
      L(c, ok, F, lu - 0.1, lv, lu, lv - 0.35);
      L(c, ok, F, lu, lv - 0.35, lu + 0.2, lv - 0.5);
      EL(c, ok, F, lu, lv - 0.35, 0.02, 0.02, 0, TAU, 0, 8);
      const sh = [
        [lu + 0.12, lv - 0.55],
        [lu + 0.3, lv - 0.6],
        [lu + 0.35, lv - 0.4],
        [lu + 0.17, lv - 0.42],
      ];
      PL(c, ok, F, sh, 1);
      st(c, ink, lw);
      B(c);
      for (let k = 0; k < 5; k++) {
        const t = k / 4;
        L(c, ok, F, lu + 0.26 + t * 0.06, lv - 0.42, lu + 0.2 + t * 0.3, lv - 0.08);
      }
      st(c, acc, lw * 0.6);
      const pg = [
        [lu + 0.15, lv - 0.02],
        [lu + 0.45, lv - 0.02],
        [lu + 0.42, lv - 0.08],
        [lu + 0.18, lv - 0.08],
      ];
      fillL(c, F, pg, paper);
      B(c);
      PL(c, ok, F, pg, 1);
      st(c, ink, lw * 0.7);
      c.globalAlpha = 1;
    }
  }
  /* Rest in Motion: work is a stream, not a pile. Streams braid past carrying a shirt, a shoe, groceries, a refactor's braces */
  function stream(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = w * 0.66,
      F = mk(cx, cy, U),
      xl = -(cx - w * 0.3) / U,
      xr = (w - 14 - cx) / U,
      g = sm(a * 1.3),
      fl = p * 0.9;
    const ST = [
      { c: -0.62, wd: (u) => 0.13 + 0.05 * Math.sin(u * 1.3), am: 0.12, ph: 0 },
      { c: 0.05, wd: (u) => 0.08 + (0.07 * (u - xl)) / (xr - xl), am: 0.16, ph: 1.7 },
      { c: 0.68, wd: (u) => 0.17 - (0.08 * (u - xl)) / (xr - xl), am: 0.1, ph: 3.1 },
    ];
    const yc = (s, u) => s.c + s.am * Math.sin(u * 1.6 + s.ph + dp * 0.3);
    ST.forEach((s, j) => {
      const gg = sm(a * 1.4 - j * 0.12);
      if (gg < 0.01) return;
      B(c);
      for (const sd of [-1, 1])
        CV(c, ok, F, 90, (t) => {
          const u = xl + (xr - xl) * t * gg;
          return [u, yc(s, u) + sd * s.wd(u)];
        });
      st(c, ink, lw);
      B(c);
      for (let k = 0; k < 26; k++) {
        const u0 = xl + ((R(k + j * 30, 131) + fl * 0.15) % 1) * (xr - xl),
          off = (R(k + j * 30, 132) - 0.5) * 1.3,
          ln2 = 0.12 + R(k, 133) * 0.15;
        if (u0 > xl + (xr - xl) * gg) continue;
        CV(c, ok, F, 8, (t) => {
          const u = u0 + ln2 * t;
          return [u, yc(s, u) + off * s.wd(u)];
        });
      }
      st(c, ink2, lw * 0.5);
    });
    // things borne along
    const items = [
      { j: 0, o: 0.2, k: 'shirt' },
      { j: 1, o: 0.55, k: 'shoe' },
      { j: 2, o: 0.3, k: 'bag' },
      { j: 2, o: 0.78, k: 'code' },
      { j: 0, o: 0.75, k: 'boat' },
    ];
    items.forEach((it, n) => {
      const s = ST[it.j],
        ig = sm(a * 1.7 - 0.3 - n * 0.06);
      if (ig < 0.01) return;
      const u = xl + (xr - xl) * (((it.o + fl * 0.05) % 1) * 0.8 + 0.18),
        v = yc(s, u),
        Fi = mk(...F(u, v), U * 1.15, Math.sin(p * 2 + n) * 0.15);
      c.globalAlpha = ig;
      if (it.k == 'shirt') {
        const P = [
          [-0.14, -0.1],
          [-0.05, -0.12],
          [0, -0.08],
          [0.05, -0.12],
          [0.14, -0.1],
          [0.2, -0.02],
          [0.11, 0.0],
          [0.1, 0.12],
          [-0.1, 0.12],
          [-0.11, 0],
          [-0.2, -0.02],
        ];
        fillL(c, Fi, P, paper);
        B(c);
        PL(c, ok, Fi, P, 1);
        st(c, ink, lw);
      } else if (it.k == 'shoe') {
        const P = [
          [-0.15, 0.04],
          [-0.15, -0.06],
          [-0.06, -0.07],
          [0.0, -0.02],
          [0.15, 0.0],
          [0.16, 0.04],
        ];
        fillL(c, Fi, P, paper);
        B(c);
        PL(c, ok, Fi, P, 1);
        L(c, ok, Fi, -0.15, 0.02, 0.16, 0.02);
        for (let k = 0; k < 3; k++) L(c, ok, Fi, -0.06 + k * 0.03, -0.06, -0.03 + k * 0.03, -0.02);
        st(c, ink, lw);
      } else if (it.k == 'bag') {
        const P = [
          [-0.1, -0.12],
          [0.1, -0.12],
          [0.12, 0.1],
          [-0.12, 0.1],
        ];
        fillL(c, Fi, P, paper);
        B(c);
        PL(c, ok, Fi, P, 1);
        PL(c, ok, Fi, [
          [-0.04, -0.12],
          [-0.04, -0.2],
          [0.05, -0.22],
          [0.06, -0.12],
        ]);
        EL(c, ok, Fi, 0.08, -0.17, 0.035, 0.045, 0, TAU, 0, 10);
        st(c, ink, lw);
        B(c);
        EL(c, ok, Fi, -0.03, -0.16, 0.035, 0.05, 0, TAU, 0, 10);
        st(c, acc, lw);
      } else if (it.k == 'code') {
        const fz = Math.max(9, U * 0.17);
        const [x, y] = Fi(0, 0);
        c.font = `${fz}px ${K.MONO}`;
        c.textAlign = 'center';
        c.fillStyle = acc;
        if (ok4(O, x, y, fz, fz)) c.fillText('{ }', x, y + fz * 0.3);
      } else {
        const P = [
          [-0.2, -0.02],
          [0.2, -0.02],
          [0.13, 0.06],
          [-0.13, 0.06],
        ];
        fillL(c, Fi, P, paper);
        B(c);
        PL(c, ok, Fi, P, 1);
        EL(c, ok, Fi, 0, -0.09, 0.03, 0.03, 0, TAU, 0, 10);
        L(c, ok, Fi, 0, -0.06, 0, -0.02);
        L(c, ok, Fi, -0.12, -0.1, 0.12, 0.02);
        st(c, ink, lw);
      }
      c.globalAlpha = 1;
    });
  }
  K.register('replacingguilt', { id: 'stamps', label: 'The Stamp Collector', draw: G(stamps) });
  K.register('replacingguilt', { id: 'grim', label: 'Grim-o-meter', draw: G(grim) });
  K.register('replacingguilt', { id: 'stream', label: 'Rest in Motion', draw: G(stream) });
  /* ---- a figure of thick strokes (no likeness): joints in local units, height ~1 ---- */
  function figure(c, ok, F, J, U, col, wd) {
    c.beginPath();
    const seg2 = (a1, b1) => {
      const A = F(...J[a1]),
        Bq = F(...J[b1]);
      ln(c, ok, A[0], A[1], Bq[0], Bq[1]);
    };
    for (const [a1, b1] of [
      ['n', 'h'],
      ['n', 'e1'],
      ['e1', 'w1'],
      ['n', 'e2'],
      ['e2', 'w2'],
      ['h', 'k1'],
      ['k1', 'f1'],
      ['h', 'k2'],
      ['k2', 'f2'],
    ])
      if (J[a1] && J[b1]) seg2(a1, b1);
    c.strokeStyle = col;
    c.lineWidth = wd;
    c.lineCap = 'round';
    c.stroke();
    const n = J.n,
      hp = J.h,
      dx = hp[0] - n[0],
      dy = hp[1] - n[1],
      l = Math.hypot(dx, dy) || 1,
      nx = -dy / l,
      ny = dx / l,
      T = [
        [n[0] + nx * 0.1, n[1] + ny * 0.1],
        [n[0] - nx * 0.1, n[1] - ny * 0.1],
        [hp[0] - nx * 0.07, hp[1] - ny * 0.07],
        [hp[0] + nx * 0.07, hp[1] + ny * 0.07],
      ].map((q) => F(q[0], q[1]));
    if (T.every((q) => ok(q[0], q[1], 0))) {
      c.beginPath();
      T.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
      c.closePath();
      c.fillStyle = col;
      c.fill();
    }
    c.beginPath();
    const [hx, hy] = F(...J.hd),
      r = wd * 1.25;
    if (ok(hx, hy, r)) {
      c.arc(hx, hy, r, 0, TAU);
    }
    c.fillStyle = col;
    c.fill();
    c.lineCap = 'butt';
  }

  /* ======================= STRANGERS DROWNING ======================= */
  /* the shallow pond: someone wades in, good shoes left on the bank; the rings spread to a far horizon of other strangers */
  function pond(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = Math.min(w * 0.7, w - 14 - U * 1.1),
      F = mk(cx, cy + U * 0.3, U),
      xl = -(cx - w * 0.3) / U,
      xr = (w - 14 - cx) / U,
      g = sm(a * 1.3);
    // the far horizon and its scattered rings: strangers far away
    const hz = -0.62;
    B(c);
    CV(c, ok, F, 60, (t) => [xl + (xr - xl) * t * g, hz]);
    st(c, ink2, lw * 0.6);
    B(c);
    for (let i = 0; i < 14; i++) {
      if (R(i, 141) > a) continue;
      const u = xl + 0.1 + R(i, 142) * (xr - xl - 0.2),
        v = hz + 0.04 + R(i, 143) * 0.2,
        sc = 0.4 + (v - hz) * 3,
        ph = (p * 0.5 + R(i, 144)) % 1;
      for (let k = 0; k < 2; k++) {
        const r = (0.03 + 0.06 * ((ph + k * 0.5) % 1)) * sc;
        EL(c, ok, F, u, v, r, r * 0.25, 0, TAU, 0, 16);
      }
      DOT(c, ok, F, u, v - 0.012 * sc, 0.0, U);
    }
    st(c, ink2, lw * 0.55);
    // the pond: a near bank, reeds, water lines
    const pu = 0.15,
      pv = 0.3,
      pw = 1.05,
      ph = 0.36,
      pond = ellP(pu, pv, pw, ph, 50);
    fillL(c, F, pond, paper);
    B(c);
    PL(c, ok, F, pond, 1);
    st(c, ink, lw);
    B(c);
    for (let k = 0; k < 9; k++) {
      const v = pv - ph * 0.7 + k * ph * 0.17,
        ww = pw * Math.sqrt(Math.max(0, 1 - ((v - pv) / ph) ** 2)) * 0.85;
      CV(c, ok, F, 12, (t) => {
        const u = pu - ww + t * ww * 2 * 0.45 + R(k, 145) * ww * 0.9;
        return [u, v];
      });
    }
    st(c, ink2, lw * 0.5);
    B(c);
    for (let k = 0; k < 8; k++) {
      const u = pu + pw * (0.65 + R(k, 146) * 0.3),
        v = pv - ph * 0.2 + R(k, 147) * ph * 0.4,
        hh = 0.18 + R(k, 148) * 0.15;
      CV(c, ok, F, 8, (t) => [u + Math.sin(t * 1.5 + p + k) * 0.03 * t, v - hh * t]);
      if (k % 3 == 0) EL(c, ok, F, u + 0.02, v - hh - 0.03, 0.012, 0.04, 0, TAU, 0, 8);
    }
    st(c, ink, lw * 0.7);
    // the child: a hand above the water, rings widening
    const hu = pu + 0.25,
      hv = pv + 0.02,
      rg = sm(a * 1.6 - 0.2);
    B(c);
    for (let k = 0; k < 4; k++) {
      const f = (p * 0.6 + k / 4) % 1,
        r = 0.06 + 0.5 * f * rg;
      c.globalAlpha = (1 - f) * 0.9;
      EL(c, ok, F, hu, hv, r, r * 0.3, 0, TAU, 0, 32);
    }
    st(c, acc, lw);
    c.globalAlpha = 1;
    B(c);
    PL(c, ok, F, [
      [hu - 0.02, hv],
      [hu - 0.015, hv - 0.14],
      [hu - 0.05, hv - 0.2],
      [hu - 0.03, hv - 0.24],
      [hu + 0.0, hv - 0.17],
      [hu + 0.01, hv - 0.27],
      [hu + 0.03, hv - 0.26],
      [hu + 0.03, hv - 0.18],
      [hu + 0.045, hv - 0.25],
      [hu + 0.06, hv - 0.22],
      [hu + 0.04, hv - 0.14],
      [hu + 0.025, hv],
    ]);
    st(c, ink, lw * 1.1);
    // the wader, in to the thighs, reaching
    const wg = sm(a * 1.6 - 0.35),
      wu = pu - 0.38 + 0.12 * wg,
      wv = pv + 0.12,
      Fw = mk(...F(wu, wv), U * 0.55);
    if (wg > 0.01) {
      c.globalAlpha = wg;
      figure(
        c,
        ok,
        Fw,
        {
          hd: [0.05, -1.22],
          n: [0.03, -1.08],
          h: [-0.02, -0.62],
          e1: [0.25, -0.98],
          w1: [0.5, -0.95],
          e2: [0.22, -0.88],
          w2: [0.46, -0.8],
          k1: [0.05, -0.3],
          f1: [0.05, 0],
          k2: [-0.08, -0.3],
          f2: [-0.1, 0],
        },
        U,
        ink,
        Math.max(1.6, U * 0.04),
      );
      B(c);
      EL(c, ok, Fw, -0.02, -0.38, 0.25, 0.06, 0, TAU, 0, 24);
      st(c, ink2, lw * 0.8);
      fillL(
        c,
        Fw,
        [
          [-0.4, -0.36],
          [0.4, -0.36],
          [0.4, 0.05],
          [-0.4, 0.05],
        ],
        paper,
      );
      B(c);
      for (let k = 0; k < 3; k++)
        CV(c, ok, Fw, 12, (t) => [-0.35 + t * 0.7, -0.3 + k * 0.08 + 0.01 * Math.sin(t * 12 + p * 3)]);
      st(c, ink2, lw * 0.5);
      c.globalAlpha = 1;
    }
    // the shoes left on the bank
    const sg = sm(a * 1.7 - 0.5);
    if (sg > 0.01) {
      c.globalAlpha = sg;
      for (let k = 0; k < 2; k++) {
        const Fs = mk(...F(pu - pw * 0.75 + k * 0.13, pv + ph + 0.12 + k * 0.03), U, -0.15 + k * 0.1),
          sh = [
            [-0.11, 0.03],
            [-0.11, -0.03],
            [-0.04, -0.05],
            [0.02, -0.02],
            [0.11, -0.01],
            [0.12, 0.03],
          ];
        fillL(c, Fs, sh, paper);
        B(c);
        PL(c, ok, Fs, sh, 1);
        L(c, ok, Fs, -0.11, 0.015, 0.12, 0.015);
        EL(c, ok, Fs, -0.06, -0.04, 0.035, 0.012, 0, TAU, 0, 10);
        st(c, ink, lw);
      }
      c.globalAlpha = 1;
    }
  }
  /* twenty places: a farmhouse table set for twenty children and two parents (the couple who adopted twenty) */
  function table(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = Math.min(w * 0.68, w - 14 - U * 1.15),
      F = mk(cx, cy + U * 0.3, U),
      g = sm(a * 1.3),
      L0 = -1.05,
      L1 = 1.05,
      tv = 0;
    // window behind with the pond beyond
    const wu = 0.2,
      wv = -1.0,
      ww = 0.42,
      wh = 0.5,
      wf = [
        [wu - ww, wv],
        [wu + ww, wv],
        [wu + ww, wv + wh],
        [wu - ww, wv + wh],
      ];
    B(c);
    PL(c, ok, F, wf, 1);
    L(c, ok, F, wu, wv, wu, wv + wh);
    L(c, ok, F, wu - ww, wv + wh / 2, wu + ww, wv + wh / 2);
    L(c, ok, F, wu - ww - 0.04, wv + wh + 0.02, wu + ww + 0.04, wv + wh + 0.02);
    st(c, ink, lw * 0.8);
    B(c);
    CV(c, ok, F, 20, (t) => [wu - ww + t * ww * 2, wv + wh * 0.8 + 0.02 * Math.sin(t * 9)]);
    EL(c, ok, F, wu - 0.15, wv + wh * 0.88, 0.12, 0.025, 0, TAU, 0, 14);
    for (let k = 0; k < 4; k++)
      L(c, ok, F, wu + 0.15 + k * 0.04, wv + wh * 0.8, wu + 0.14 + k * 0.04, wv + wh * 0.62);
    st(c, ink2, lw * 0.6);
    // far-side chairs: ladder backs rising above the table
    const N = 10,
      cg = sm(a * 1.5 - 0.1);
    B(c);
    for (let k = 0; k < N; k++) {
      if (k / N > cg) continue;
      const u = L0 + 0.12 + (k * (L1 - L0 - 0.24)) / (N - 1);
      L(c, ok, F, u - 0.055, tv, u - 0.055, tv - 0.36);
      L(c, ok, F, u + 0.055, tv, u + 0.055, tv - 0.36);
      for (const v of [-0.33, -0.25, -0.17]) L(c, ok, F, u - 0.055, tv + v, u + 0.055, tv + v);
      EL(c, ok, F, u - 0.055, tv - 0.37, 0.012, 0.012, 0, TAU, 0, 6);
      EL(c, ok, F, u + 0.055, tv - 0.37, 0.012, 0.012, 0, TAU, 0, 6);
    }
    st(c, ink2, lw * 0.8);
    // end chairs, the parents' (taller, with arms)
    B(c);
    for (const s of [-1, 1]) {
      const u = s > 0 ? L1 + 0.14 : L0 - 0.14;
      L(c, ok, F, u, tv + 0.45, u, tv - 0.5);
      L(c, ok, F, u - s * 0.12, tv + 0.45, u - s * 0.12, tv + 0.12);
      L(c, ok, F, u, tv + 0.12, u - s * 0.16, tv + 0.12);
      for (const v of [-0.42, -0.3, -0.18]) L(c, ok, F, u - 0.0, tv + v, u + s * 0.04, tv + v);
      EL(c, ok, F, u, tv - 0.52, 0.02, 0.02, 0, TAU, 0, 8);
    }
    st(c, ink, lw);
    // the table: long top, apron, legs
    const top = [
      [L0, tv],
      [L1, tv],
      [L1 + 0.06, tv + 0.06],
      [L0 - 0.06, tv + 0.06],
    ];
    fillL(c, F, top, paper);
    fillL(
      c,
      F,
      [
        [L0 - 0.06, tv + 0.06],
        [L1 + 0.06, tv + 0.06],
        [L1 + 0.06, tv + 0.14],
        [L0 - 0.06, tv + 0.14],
      ],
      paper,
    );
    B(c);
    PL(c, ok, F, top, 1);
    PL(c, ok, F, [
      [L0 - 0.06, tv + 0.06],
      [L0 - 0.06, tv + 0.14],
      [L1 + 0.06, tv + 0.14],
      [L1 + 0.06, tv + 0.06],
    ]);
    for (const u of [L0, L0 + 0.5, L1 - 0.5, L1]) L(c, ok, F, u, tv + 0.14, u, tv + 0.52);
    st(c, ink, lw);
    B(c);
    for (let u = L0; u < L1; u += 0.07) L(c, ok, F, u, tv + 0.075, u + 0.03, tv + 0.13);
    st(c, ink2, lw * 0.4);
    // twenty-two plates and cups, a stew pot and a stack of bowls
    const pg = sm(a * 1.6 - 0.3);
    B(c);
    for (let k = 0; k < N; k++) {
      if (k / N > pg) continue;
      const u = L0 + 0.12 + (k * (L1 - L0 - 0.24)) / (N - 1);
      EL(c, ok, F, u, tv + 0.015, 0.045, 0.01, 0, TAU, 0, 12);
      EL(c, ok, F, u + 0.02, tv + 0.045, 0.045, 0.01, 0, TAU, 0, 12);
      const mu = u + 0.06;
      L(c, ok, F, mu - 0.015, tv + 0.035, mu - 0.015, tv + 0.0);
      L(c, ok, F, mu + 0.015, tv + 0.035, mu + 0.015, tv + 0.0);
    }
    for (const u of [L0 + 0.0, L1 - 0.0]) EL(c, ok, F, u, tv + 0.03, 0.05, 0.012, 0, TAU, 0, 12);
    st(c, ink, lw * 0.7);
    const potg = sm(a * 1.7 - 0.5);
    if (potg > 0.01) {
      c.globalAlpha = potg;
      const pot = [
        [-0.13, tv],
        [-0.15, tv - 0.16],
        [0.15, tv - 0.16],
        [0.13, tv],
      ];
      fillL(c, F, pot, paper);
      B(c);
      PL(c, ok, F, pot, 1);
      EL(c, ok, F, 0, tv - 0.16, 0.15, 0.02, 0, TAU, 0, 16);
      EL(c, ok, F, -0.17, tv - 0.11, 0.025, 0.02, 0, TAU, 0, 8);
      EL(c, ok, F, 0.17, tv - 0.11, 0.025, 0.02, 0, TAU, 0, 8);
      st(c, ink, lw);
      B(c);
      for (let k = 0; k < 3; k++)
        CV(c, ok, F, 12, (t) => [-0.05 + k * 0.05 + 0.02 * Math.sin(t * 7 + p * 3 + k), tv - 0.19 - t * 0.18]);
      st(c, acc, lw * 0.7);
      B(c);
      for (let k = 0; k < 6; k++) EL(c, ok, F, 0.42, tv - 0.01 - k * 0.02, 0.06, 0.012, 0, PI, 0, 10);
      st(c, ink, lw * 0.7);
      c.globalAlpha = 1;
    }
    // near-side chair backs, in front of the table
    B(c);
    for (let k = 0; k < N; k++) {
      if (k / N > cg) continue;
      const u = L0 + 0.17 + (k * (L1 - L0 - 0.24)) / (N - 1),
        f = 0.04;
      PL(c, ok, F, [
        [u - 0.06, tv + 0.55],
        [u - 0.06, tv + 0.08],
        [u + 0.06, tv + 0.08],
        [u + 0.06, tv + 0.55],
      ]);
      for (const v of [0.14, 0.22]) L(c, ok, F, u - 0.06, tv + v, u + 0.06, tv + v);
      L(c, ok, F, u - 0.075, tv + 0.32, u + 0.075, tv + 0.32);
    }
    st(c, ink, lw * 0.9);
    B(c);
    CV(c, ok, F, 40, (t) => [L0 - 0.4 + t * (L1 - L0 + 0.8), tv + 0.56]);
    st(c, ink, lw * 0.6);
  }
  K.register('strangersdrowning', { id: 'pond', label: 'The Shallow Pond', draw: G(pond) });
  K.register('strangersdrowning', { id: 'table', label: 'Twenty Places', draw: G(table) });

  /* ======================= THE MYTH OF SISYPHUS ======================= */
  /* the descent: the boulder at rest at the mountain's foot, Sisyphus walking back down, conscious, undefeated */
  function descent(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = w * 0.66,
      F = mk(cx, cy, U),
      xl = -(cx - w * 0.32) / U,
      xr = (w - 14 - cx) / U,
      g = sm(a * 1.3);
    const su = -0.35,
      sv = -1.15,
      fu = Math.min(xr - 0.25, 1.15),
      fv = 0.82,
      sl = (t) => [su + (fu - su) * t, sv + (fv - sv) * (t * 0.85 + 0.15 * t * t) - 0.06 * Math.sin(t * PI)];
    // the sun over the Mediterranean ridge
    const sg = sm(a * 1.4);
    B(c);
    EL(c, ok, F, su + 0.95, sv + 0.05, 0.16 * sg, 0.16 * sg, 0, TAU, 0, 30);
    for (let k = 0; k < 16; k++) {
      const an = (k / 16) * TAU + p * 0.2;
      L(
        c,
        ok,
        F,
        su + 0.95 + Math.cos(an) * 0.21,
        sv + 0.05 + Math.sin(an) * 0.21,
        su + 0.95 + Math.cos(an) * (0.25 + 0.06 * (k % 2)),
        sv + 0.05 + Math.sin(an) * (0.25 + 0.06 * (k % 2)),
      );
    }
    st(c, acc, lw * 0.8);
    // the mountain: long slope to the right, steep fall to the left
    const mt = [
      [xl, fv + 0.1],
      [su - 0.55, sv + 0.85],
      [su - 0.15, sv + 0.15],
      ...Array.from({ length: 21 }, (_, i) => sl(i / 20)),
      [fu + 0.3, fv + 0.05],
      [fu + 0.3, fv + 0.2],
      [xl, fv + 0.2],
    ];
    fillL(c, F, mt, paper);
    B(c);
    CV(c, ok, F, 80, (t) => {
      if (t > g) return null;
      const i = t * (mt.length - 4);
      const k = Math.floor(i),
        f = i - k;
      const A = mt[k],
        Bq = mt[Math.min(k + 1, mt.length - 4)];
      return [A[0] + (Bq[0] - A[0]) * f, A[1] + (Bq[1] - A[1]) * f];
    });
    st(c, ink, lw * 1.1);
    B(c);
    HT(
      c,
      ok,
      F,
      (u, v) =>
        inP(mt)(u, v) && v > sl(cl((u - su) / (fu - su), 0, 1))[1] + 0.06 + 0.25 * (1 - (u - su) / (fu - su)),
      [xl, sv, fu + 0.3, fv + 0.2],
      0.55,
      0.035,
    );
    st(c, ink2, lw * 0.5);
    // the worn track and the skid of the last fall
    B(c);
    c.setLineDash([2 * O.sc, 4 * O.sc]);
    CV(c, ok, F, 60, (t) => {
      const q = sl(t);
      return [q[0], q[1] + 0.04];
    });
    st(c, ink2, lw * 0.8);
    c.setLineDash([]);
    B(c);
    for (let k = 0; k < 10; k++) {
      const t = 0.55 + k * 0.045,
        q = sl(t);
      L(c, ok, F, q[0] - 0.03, q[1] + 0.02, q[0] + 0.03, q[1] + 0.0);
    }
    st(c, ink2, lw * 0.6);
    // the boulder at rest at the foot
    const bu = fu - 0.12,
      bv = fv - 0.22,
      br = 0.24,
      rk = [];
    for (let i = 0; i < 24; i++) {
      const an = (i / 24) * TAU,
        rr = br * (1 + (R(i, 151) - 0.5) * 0.14);
      rk.push([bu + Math.cos(an) * rr, bv + Math.sin(an) * rr * 0.92]);
    }
    const rg = sm(a * 1.5 - 0.1);
    c.globalAlpha = rg;
    fillL(c, F, rk, paper);
    B(c);
    PL(c, ok, F, rk, 1);
    st(c, ink, lw * 1.2);
    B(c);
    HT(
      c,
      ok,
      F,
      (u, v) => inP(rk)(u, v) && u - bu + (v - bv) > -0.05,
      [bu - br, bv - br, bu + br, bv + br],
      -0.6,
      0.022,
    );
    st(c, ink, lw * 0.55);
    B(c);
    for (let k = 0; k < 6; k++) {
      const q = [bu + (R(k, 152) - 0.5) * br * 1.2, bv + (R(k, 153) - 0.5) * br * 1.2];
      CV(c, ok, F, 6, (t) => [q[0] + t * 0.06, q[1] + t * 0.03 * (R(k, 154) - 0.5)]);
    }
    st(c, ink, lw * 0.6);
    // dust settling
    B(c);
    for (let k = 0; k < 12; k++) {
      const t = 0.75 + R(k, 155) * 0.25,
        q = sl(t),
        up = ((p * 0.4 + R(k, 156)) % 1) * 0.2;
      DOT(c, ok, F, q[0] + (R(k, 157) - 0.5) * 0.1, q[1] - 0.03 - up, 0.006, U);
    }
    c.fillStyle = ink2;
    c.fill();
    c.globalAlpha = 1;
    // Sisyphus walking down, upright, hands free
    const wg = sm(a * 1.6 - 0.3),
      tw = 0.42 + 0.06 * Math.sin(dp * 1.5) + 0.08 * (1 - wg),
      q = sl(tw),
      q2 = sl(tw + 0.02),
      ang = Math.atan2(q2[1] - q[1], q2[0] - q[0]),
      Fw = mk(...F(q[0], q[1]), U * 0.48);
    const st2 = Math.sin(p * 5) * 0.12,
      dn = Math.tan(ang);
    if (wg > 0.01) {
      c.globalAlpha = wg;
      figure(
        c,
        ok,
        Fw,
        {
          hd: [-0.04, -1.2],
          n: [-0.03, -1.05],
          h: [-0.05, -0.58],
          e1: [0.05, -0.82],
          w1: [0.08, -0.6],
          e2: [-0.14, -0.82],
          w2: [-0.16, -0.6],
          k1: [0.12 + st2 * 0.3, -0.3 + dn * 0.1],
          f1: [0.18 + st2, dn * 0.2],
          k2: [-0.12 - st2 * 0.3, -0.3 - dn * 0.1],
          f2: [-0.2 - st2, -dn * 0.2],
        },
        U,
        ink,
        Math.max(1.4, U * 0.035),
      );
      c.globalAlpha = 1;
    }
  }
  /* Attic black-figure: the boulder-pusher on the amphora's band between meanders; Death's broken chain hangs from the handle */
  function amphora(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O) * 1.05,
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = Math.min(w * 0.72, w - 14 - U * 0.8),
      F = mk(cx, cy - U * 0.42, U, dp * 0.05),
      g = sm(a * 1.4),
      rise = (1 - g) * 0.4;
    // the vessel profile: lip, neck, shoulder, belly, foot
    const prof = [
      [0.17, -1.12],
      [0.13, -1.04],
      [0.13, -0.82],
      [0.3, -0.68],
      [0.52, -0.42],
      [0.6, -0.1],
      [0.56, 0.25],
      [0.42, 0.55],
      [0.2, 0.78],
      [0.13, 0.86],
      [0.22, 0.92],
      [0.22, 0.98],
    ];
    const H = (v) => {
      for (let i = 0; i < prof.length - 1; i++) {
        const A = prof[i],
          Bq = prof[i + 1];
        if (v >= A[1] && v <= Bq[1]) {
          const f = (v - A[1]) / (Bq[1] - A[1] || 1);
          return A[0] + (Bq[0] - A[0]) * f;
        }
      }
      return 0;
    };
    const out = prof
      .map((q) => [q[0], q[1] + rise])
      .concat(
        prof
          .slice()
          .reverse()
          .map((q) => [-q[0], q[1] + rise]),
      );
    c.globalAlpha = g;
    fillL(c, F, out, paper);
    // terracotta ground: fine accent hatching over the body
    B(c);
    HT(
      c,
      ok,
      F,
      (u, v) => Math.abs(u) < H(v - rise) && (v - rise < -0.42 || v - rise > 0.18),
      [-0.6, -1.12 + rise, 0.6, 0.98 + rise],
      0.0,
      0.03,
      0.015,
    );
    st(c, acc, lw * 0.6);
    c.globalAlpha = g * 0.18;
    fillL(c, F, out, acc);
    c.globalAlpha = g;
    B(c);
    PL(c, ok, F, out, 1);
    L(c, ok, F, -0.13, -1.04 + rise, 0.13, -1.04 + rise);
    L(c, ok, F, -0.13, -0.82 + rise, 0.13, -0.82 + rise);
    L(c, ok, F, -0.22, 0.92 + rise, 0.22, 0.92 + rise);
    st(c, ink, lw * 1.2);
    // handles
    B(c);
    for (const s of [-1, 1]) {
      CV(c, ok, F, 24, (t) => {
        const an = -PI / 2 + t * PI;
        return [s * (0.14 + 0.3 * Math.cos(an) * 1.0 + 0.1), -0.82 + rise + 0.18 * Math.sin(an) - 0.02];
      });
      CV(c, ok, F, 24, (t) => {
        const an = -PI / 2 + t * PI;
        return [s * (0.14 + 0.24 * Math.cos(an) + 0.1), -0.82 + rise + 0.12 * Math.sin(an) - 0.02];
      });
    }
    st(c, ink, lw);
    // tongues on the shoulder, rays at the foot
    B(c);
    for (let k = 0; k < 11; k++) {
      const u = -0.42 + k * 0.084;
      EL(c, ok, F, u, -0.58 + rise + Math.abs(u) * 0.18, 0.035, 0.06, 0, PI, 0, 10);
    }
    for (let k = 0; k < 9; k++) {
      const u = -0.32 + k * 0.08;
      PL(c, ok, F, [
        [u - 0.035, 0.42 + rise],
        [u, 0.66 + rise - Math.abs(u) * 0.3],
        [u + 0.035, 0.42 + rise],
      ]);
    }
    st(c, ink, lw * 0.8);
    // meander bands framing the scene
    const mband = (v0) => {
      const hh = 0.08,
        st3 = 0.08;
      B(c);
      L(c, ok, F, -H(v0) + 0.02, v0 - 0.01 + rise, H(v0) - 0.02, v0 - 0.01 + rise);
      L(c, ok, F, -H(v0 + hh) + 0.02, v0 + hh + 0.01 + rise, H(v0 + hh) - 0.02, v0 + hh + 0.01 + rise);
      for (let u = -0.5; u < 0.46; u += st3) {
        if (Math.abs(u) > H(v0) - 0.08) continue;
        PL(c, ok, F, [
          [u, v0 + hh + rise],
          [u, v0 + rise],
          [u + st3 * 0.75, v0 + rise],
          [u + st3 * 0.75, v0 + hh * 0.65 + rise],
          [u + st3 * 0.3, v0 + hh * 0.65 + rise],
          [u + st3 * 0.3, v0 + hh * 0.35 + rise],
        ]);
      }
      st(c, ink, lw * 0.8);
    };
    mband(-0.42);
    mband(0.18);
    // the scene: slope, boulder, the pusher in black figure
    const sg = sm(a * 1.6 - 0.3),
      S0 = -0.32 + rise,
      S1 = 0.18 + rise,
      slope = (u) => S1 - 0.04 - (u + 0.5) * 0.17;
    B(c);
    CV(c, ok, F, 30, (t) => {
      const u = -0.5 + t * 1.0;
      return Math.abs(u) < H(slope(u) - rise) - 0.02 ? [u, slope(u)] : null;
    });
    st(c, ink, lw);
    if (sg > 0.01) {
      c.globalAlpha = g * sg;
      const pu = -0.08 + 0.04 * Math.sin(p * 1.3),
        Fp = mk(...F(pu, slope(pu)), U * 0.42, -0.17);
      figure(
        c,
        ok,
        Fp,
        {
          hd: [0.42, -0.86],
          n: [0.3, -0.78],
          h: [-0.06, -0.5],
          e1: [0.5, -0.72],
          w1: [0.64, -0.8],
          e2: [0.45, -0.62],
          w2: [0.62, -0.7],
          k1: [0.2, -0.28],
          f1: [0.16, 0],
          k2: [-0.28, -0.25],
          f2: [-0.55, 0],
        },
        U,
        ink,
        Math.max(2, U * 0.05),
      );
      const ru = pu + 0.38,
        rv = slope(ru) - 0.13;
      B(c);
      const [x, y] = F(ru, rv),
        rr = 0.13 * U;
      if (ok(x, y, rr * 0.5)) {
        c.arc(x, y, rr, 0, TAU);
      }
      c.fillStyle = ink;
      c.fill();
      B(c);
      EL(c, ok, F, ru, rv, 0.09, 0.09, PI * 1.1, PI * 1.6, 0, 10);
      st(c, paper || ink2, lw * 0.8);
    }
    c.globalAlpha = g;
    // Death's chain, broken, hanging from the left handle
    const cg = sm(a * 1.7 - 0.5);
    if (cg > 0.01) {
      c.globalAlpha = cg;
      B(c);
      const hx = -0.48,
        hy = -0.82 + rise;
      for (let k = 0; k < 7; k++) {
        const v = hy + 0.08 + k * 0.075,
          sw = Math.sin(p * 1.6) * 0.02 * k;
        if (k % 2) EL(c, ok, F, hx + sw, v, 0.022, 0.042, 0, TAU, 0, 12);
        else EL(c, ok, F, hx + sw, v, 0.012, 0.042, 0, TAU, 0, 10);
      }
      PL(c, ok, F, [
        [hx + 0.02, hy + 0.62],
        [hx + 0.05, hy + 0.66],
        [hx + 0.01, hy + 0.69],
      ]);
      st(c, ink, lw * 0.9);
      c.globalAlpha = 1;
    }
    c.globalAlpha = 1;
  }
  K.register('sisyphus', { id: 'descent', label: 'The Descent', draw: G(descent) });
  K.register('sisyphus', { id: 'amphora', label: 'Black-figure Amphora', draw: G(amphora) });
})();
