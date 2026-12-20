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

  /* Ch. 7: Muggles reached the Moon. Lunar surface, the lunar module, a bootprint, Earth in the sky */

  K.register('hpmor', { id: 'turner', label: 'Time-Turner', draw: G(turner) });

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

  /* Tar Valon: the White Tower on its island in the Erinin, Shining Walls, bridges; Dragonmount's broken smoking peak beyond */

  K.register('wheeloftime', { id: 'wheel', label: 'Seven Spokes', draw: G(wheel) });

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

  K.register('tomorrow3', { id: 'wave', label: "Ichigo's Wave", draw: G(wave) });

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

  /* The Corkboard: Caro's Smith Corona Electra 210, outline pages struck through in red pencil, four volumes and the empty fifth */

  K.register('lbj', { id: 'lights', label: 'The Sad Irons', draw: G(lights) });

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

  /* Rest in Motion: work is a stream, not a pile. Streams braid past carrying a shirt, a shoe, groceries, a refactor's braces */

  K.register('replacingguilt', { id: 'stamps', label: 'The Stamp Collector', draw: G(stamps) });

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

  K.register('strangersdrowning', { id: 'pond', label: 'The Shallow Pond', draw: G(pond) });

  /* ======================= THE MYTH OF SISYPHUS ======================= */
  function ascent(c, O) {
    const { w, cy, ok, ink, ink2, acc, paper } = O;
    const unit = Ub(O);
    const line = LW(O, 0.8);
    const mountain = mk(w * 0.7, cy + unit * 0.12, unit);
    const grade = 0.61;
    const ridge = [
      [-1.69, 1.69 * grade],
      [1.24, -1.24 * grade],
      [1.36, -0.52],
      [1.43, -0.48],
      [1.58, 0.25],
      [1.73, 0.67],
      [1.8, 1.03],
    ];

    // The summit and its long, scored approach.
    const inside = inP(ridge);
    B(c);
    HT(c, ok, mountain, (x, y) => inside(x, y) && y > -grade * x + 0.06, [-1.7, -0.8, 1.8, 1.03], -1.09, 0.036);
    HT(c, ok, mountain, (x, y) => inside(x, y) && x > 1.22 - y * 0.46, [0.6, -0.8, 1.8, 1.03], 0.54, 0.028);
    st(c, ink2, line * 0.55);
    B(c);
    PL(c, ok, mountain, ridge);
    st(c, ink, line * 1.6);

    const sun = [-1.04, -0.87];
    fillL(c, mountain, ellP(...sun, 0.21, 0.21, 64), acc);
    B(c);
    for (let i = 0; i < 32; i++) {
      const angle = (TAU * i) / 32;
      const ray = (radius) => [sun[0] + Math.cos(angle) * radius, sun[1] + Math.sin(angle) * radius];
      L(c, ok, mountain, ...ray(0.24), ...ray(i % 2 ? 0.29 : 0.36));
    }
    st(c, acc, line);

    // Work in the plane of the path: both feet stay planted and the
    // boulder's bottom is tangent to the slope, whatever the grade.
    const scale = unit * 0.76;
    const slope = mk(...mountain(-0.55, 0.55 * grade), scale, -Math.atan(grade));
    const radius = 0.76;
    const center = 1.45;
    const stone = Array.from({ length: 48 }, (_, i) => {
      const angle = (TAU * i) / 48;
      const r = radius * (1 - R(i, 151) * 0.055 * Math.abs(Math.cos(angle)));
      return [center + Math.cos(angle) * r, -radius + Math.sin(angle) * r];
    });
    fillL(c, slope, stone, paper);
    const within = inP(stone);
    const box = [center - radius, -2 * radius, center + radius, 0];
    B(c);
    HT(c, ok, slope, (x, y) => within(x, y) && x + y > 0.48, box, -0.42, 0.028);
    HT(c, ok, slope, (x, y) => within(x, y) && x + y > 1.08, box, 0.82, 0.032);
    st(c, ink2, line * 0.64);
    B(c);
    PL(c, ok, slope, stone, true);
    PL(c, ok, slope, [
      [1.02, -1.12],
      [1.18, -1.29],
      [1.37, -1.31],
    ]);
    PL(c, ok, slope, [
      [1.12, -1.12],
      [1.24, -1.22],
    ]);
    st(c, ink, line * 1.55);

    // A long trailing leg, a tucked knee and both hands against the rock.
    figure(
      c,
      ok,
      slope,
      {
        hd: [0.45, -0.86],
        n: [0.32, -0.77],
        h: [-0.07, -0.46],
        e1: [0.49, -0.72],
        w1: [0.72, -0.92],
        e2: [0.5, -0.54],
        w2: [0.74, -0.6],
        k1: [0.23, -0.33],
        f1: [0.13, -0.02],
        k2: [-0.32, -0.22],
        f2: [-0.62, -0.02],
      },
      unit,
      ink,
      scale * 0.069,
    );
    B(c);
    for (const x of [-0.62, 0.13]) L(c, ok, slope, x, -0.02, x + 0.11, -0.02);
    st(c, ink, scale * 0.046);
    fillL(
      c,
      slope,
      [
        [0.07, -0.57],
        [-0.22, -0.63],
        [-0.41, -0.52],
        [-0.21, -0.55],
        [0, -0.48],
      ],
      acc,
    );
    B(c);
    for (let i = 0; i < 16; i++) {
      DOT(c, ok, slope, -0.72 - R(i, 155) * 0.68, -0.02 - R(i, 157) ** 3 * 0.12, 0.009, scale);
    }
    c.fillStyle = ink2;
    c.fill();
  }
  /* Attic black-figure: the boulder-pusher on the amphora's band between meanders; Death's broken chain hangs from the handle */

  K.register('sisyphus', { id: 'ascent', label: 'The Ascent', draw: G(ascent) });

})();
