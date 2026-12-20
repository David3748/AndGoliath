import * as K from '../pen.js';

/* the wire: alternatives to the default 'poles'.
   'pit'  — the season-one low-rise courtyard: brick low-rises, the orange couch, the payphone, sneakers on the line, Franklin Terrace towers behind.
   'code' — "jump the 5": a payphone keypad with each digit leaping across the 5, the pager's 7+2 digit page, the tapped handset cord and a pen-register strip. */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K,
    MONO = K.MONO;
  const L = (P, x1, y1, x2, y2, ok, st = 6) => seg(P, x1, y1, x2, y2, ok, 0, st);
  const poly = (P, pts, ok, close = 1, st = 6) => {
    const n = pts.length;
    for (let k = 0; k < n - (close ? 0 : 1); k++) {
      const A = pts[k],
        B = pts[(k + 1) % n];
      seg(P, A[0], A[1], B[0], B[1], ok, 0, st);
    }
  };
  const fillPoly = (c, pts, col) => {
    c.fillStyle = col;
    c.beginPath();
    pts.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    c.closePath();
    c.fill();
  };
  const okAll = (ok, pts, r = 0) => pts.every((q) => ok(q[0], q[1], r));
  const lerp = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
  const rrect = (c, x, y, w, h, r) => {
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  };

  /* a high-top hung by its laces (kept from the first pass) */
  function sneaker(c, O, x, y, an, s, flip) {
    c.save();
    c.translate(x, y);
    c.rotate(an);
    c.scale(flip, 1);
    c.translate(-s * 0.28, s * 0.95);
    const body = new Path2D();
    body.moveTo(0, 0);
    body.lineTo(s * 1.02, 0);
    body.quadraticCurveTo(s * 1.18, -0.02 * s, s * 1.12, -s * 0.22);
    body.quadraticCurveTo(s * 0.95, -s * 0.36, s * 0.62, -s * 0.48);
    body.lineTo(s * 0.48, -s * 0.92);
    body.lineTo(s * 0.1, -s * 0.98);
    body.quadraticCurveTo(-s * 0.06, -s * 0.6, -s * 0.04, -s * 0.16);
    body.closePath();
    c.fillStyle = O.paper;
    c.fill(body);
    c.strokeStyle = O.ink;
    c.lineWidth = Math.max(0.6, s * 0.05);
    c.stroke(body);
    const sole = new Path2D();
    sole.moveTo(-s * 0.03, -s * 0.02);
    sole.lineTo(s * 1.05, -s * 0.02);
    sole.quadraticCurveTo(s * 1.15, -s * 0.06, s * 1.14, -s * 0.15);
    sole.lineTo(-s * 0.04, -s * 0.15);
    sole.closePath();
    c.fillStyle = O.ink;
    c.fill(sole);
    const d = new Path2D();
    d.moveTo(s * 0.62, -s * 0.48);
    d.quadraticCurveTo(s * 0.8, -s * 0.3, s * 1.12, -s * 0.22);
    d.moveTo(s * 0.1, -s * 0.98);
    d.lineTo(s * 0.12, -s * 0.82);
    d.lineTo(s * 0.47, -s * 0.78);
    for (let k = 0; k < 5; k++) {
      const t = k / 4,
        yy = -s * (0.86 - 0.36 * t);
      d.moveTo(s * (0.38 + 0.2 * t), yy);
      d.lineTo(s * (0.5 + 0.2 * t), yy + s * 0.06);
    }
    d.moveTo(s * 0.04, -s * 0.4);
    d.quadraticCurveTo(s * 0.35, -s * 0.32, s * 0.6, -s * 0.46);
    c.lineWidth = Math.max(0.45, s * 0.03);
    c.stroke(d);
    c.restore();
  }

  /* ================= the pit ================= */
  function pit(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i } = O;
    if (a < 0.01) return;
    const ink = O.ink,
      paper = O.paper,
      acc = O.C.key == 'current' || O.C.key == 'blueprint' ? O.acc2 : O.acc,
      lw = Math.max(0.5, 0.7 * sc),
      d = p - i,
      ga = sm(a * 2);
    const xr = w - 16,
      AW = Math.min(S * 3.7, w * 0.6),
      u = AW / 360,
      gy = Math.min(h - 20, cy + S * 0.95) + (1 - sm(a)) * S * 0.35;
    const xl = xr - AW,
      par = (k) => -d * S * k;
    const U = (x, y, k = 0) => [xl + x * u + par(k), gy + y * u];
    c.lineCap = 'butt';
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    /* --- Franklin Terrace: two slab towers behind, faint --- */
    {
      const P = new Path2D(),
        G = new Path2D(),
        up = sm(a * 1.6);
      for (const [x0, x1, top] of [
        [38, 118, -262],
        [214, 286, -238],
      ]) {
        const tp = -60 + (top + 60) * up;
        const A = U(x0, -60, 0.12),
          B = U(x1, tp, 0.12);
        poly(
          P,
          [
            [A[0], A[1]],
            [B[0], A[1]],
            [B[0], B[1]],
            [A[0], B[1]],
          ],
          ok,
          0,
        );
        for (let y = -66; y > tp + 4; y -= 11) {
          const Y = U(0, y)[1];
          L(G, A[0], Y, B[0], Y, ok, 8);
          if (((y / 11) | 0) % 2 == 0) {
            const Y2 = U(0, y - 3)[1];
            L(G, A[0], Y2, B[0], Y2, ok, 8);
          }
        }
        for (let x = x0 + 8; x < x1 - 2; x += 8) {
          const X = U(x, 0, 0.12)[0];
          L(G, X, A[1], X, B[1] + 2, ok, 8);
        }
        const E1 = U(x0 + (x1 - x0) * 0.35, tp, 0.12),
          E2 = U(x0 + (x1 - x0) * 0.62, tp - 12, 0.12);
        if (up > 0.95)
          poly(
            P,
            [
              [E1[0], E1[1]],
              [E1[0], E2[1]],
              [E2[0], E2[1]],
              [E2[0], E1[1]],
            ],
            ok,
            0,
          );
      }
      c.globalAlpha = ga * 0.55;
      c.lineWidth = lw;
      c.stroke(P);
      c.lineWidth = lw * 0.5;
      c.globalAlpha = ga * 0.35;
      c.stroke(G);
    }
    /* --- the low-rises: a courtyard in one-point perspective --- */
    const V = [180, -58],
      f1 = 1.62,
      FP = (x, y) => [V[0] + (x - V[0]) * f1, V[1] + (y - V[1]) * f1];
    const bk = { x0: 62, x1: 298, y0: -8, y1: -96 };
    const wallP = new Path2D(),
      brk = new Path2D(),
      win = [];
    const quadFace = (A, B, C, D, rows, cols, kpar, doorAt) => {
      const Q = (s, t) => {
        const bot = lerp(A, B, s),
          top = lerp(D, C, s);
        return U(...lerp(bot, top, t), kpar);
      };
      poly(wallP, [Q(0, 0), Q(1, 0), Q(1, 1), Q(0, 1)], ok);
      {
        const a1 = Q(0, 0.94),
          a2 = Q(1, 0.94);
        L(wallP, a1[0], a1[1], a2[0], a2[1], ok, 7);
      }
      const nC = 34;
      for (let k = 1; k < nC; k++) {
        const t = (k / nC) * 0.94,
          a1 = Q(0, t),
          a2 = Q(1, t);
        L(brk, a1[0], a1[1], a2[0], a2[1], ok, 9);
      }
      for (let r = 0; r < rows; r++)
        for (let q = 0; q < cols; q++) {
          const s0 = (q + 0.28) / cols,
            s1 = (q + 0.72) / cols,
            t0 = 0.08 + r * 0.3 + 0.07,
            t1 = t0 + 0.15;
          if (doorAt && r == 0 && q == doorAt) {
            const e = 0.24 / cols;
            win.push({
              pts: [Q(s0 - e, 0), Q(s1 + e, 0), Q(s1 + e, 0.2), Q(s0 - e, 0.2)],
              door: 1,
              can: [Q(s0 - e * 1.8, 0.22), Q(s1 + e * 1.8, 0.22)],
            });
          } else
            win.push({
              pts: [Q(s0, t0), Q(s1, t0), Q(s1, t1), Q(s0, t1)],
              m: [Q((s0 + s1) / 2, t0), Q((s0 + s1) / 2, t1)],
            });
        }
    };
    const rise = sm(a * 1.8 - 0.1),
      Yr = (v) => bk.y0 + (v - bk.y0) * rise,
      by1 = Yr(bk.y1);
    quadFace([bk.x0, bk.y0], [bk.x1, bk.y0], [bk.x1, by1], [bk.x0, by1], 3, 7, 0.3, 3);
    {
      const Fa = FP(bk.x0, bk.y0),
        Fb = FP(bk.x0, by1);
      quadFace(Fa, [bk.x0, bk.y0], [bk.x0, by1], Fb, 3, 4, 0.3, 0);
    }
    {
      const Fa = FP(bk.x1, bk.y0),
        Fb = FP(bk.x1, by1);
      quadFace([bk.x1, bk.y0], Fa, Fb, [bk.x1, by1], 3, 4, 0.3, 0);
    }
    c.globalAlpha = ga * 0.5;
    c.lineWidth = lw * 0.45;
    c.stroke(brk);
    c.globalAlpha = ga;
    for (const W of win) if (okAll(ok, W.pts, 1)) fillPoly(c, W.pts, paper);
    c.lineWidth = lw;
    c.stroke(wallP);
    {
      const P = new Path2D(),
        F = new Path2D();
      for (const W of win) {
        if (!okAll(ok, W.pts, 1)) continue;
        poly(P, W.pts, ok);
        if (W.door) {
          L(P, W.can[0][0], W.can[0][1], W.can[1][0], W.can[1][1], ok, 6);
          const s = W.pts;
          for (let k = 1; k < 5; k++) {
            const t = k / 5,
              A = lerp(s[0], s[3], t),
              B = lerp(s[1], s[2], t);
            L(F, A[0], A[1], B[0], B[1], ok, 6);
          }
        } else {
          L(F, W.m[0][0], W.m[0][1], W.m[1][0], W.m[1][1], ok, 6);
          const s = W.pts,
            A = lerp(s[0], s[3], 0.5),
            B = lerp(s[1], s[2], 0.5);
          L(F, A[0], A[1], B[0], B[1], ok, 6);
        }
      }
      c.lineWidth = lw * 0.8;
      c.stroke(P);
      c.lineWidth = lw * 0.5;
      c.stroke(F);
    }
    /* --- courtyard ground: worn dirt, a cut path --- */
    {
      const P = new Path2D(),
        D = new Path2D(),
        A = FP(bk.x0, bk.y0),
        B = FP(bk.x1, bk.y0);
      L(P, ...U(bk.x0, bk.y0, 0.3), ...U(A[0], A[1], 0.3), ok);
      L(P, ...U(bk.x1, bk.y0, 0.3), ...U(B[0], B[1], 0.3), ok);
      for (let k = 0; k < 160; k++) {
        const t = R(k, 601),
          s = R(k, 602),
          x = bk.x0 + (bk.x1 - bk.x0) * s + (s - 0.5) * (f1 - 1) * (bk.x1 - bk.x0) * t,
          yy = bk.y0 + (A[1] - bk.y0) * t;
        const q = U(x, yy, 0.3);
        if (ok(q[0], q[1], 1)) {
          const r = (0.35 + R(k, 603) * 0.6) * sc;
          D.moveTo(q[0] + r, q[1]);
          D.arc(q[0], q[1], r, 0, TAU);
        }
      }
      trace(P, 40, (t) => U(120 + t * 150, -4 + t * 22 + Math.sin(t * 5) * 2, 0.3), ok, 0);
      trace(P, 40, (t) => U(126 + t * 150, -2 + t * 22 + Math.sin(t * 5) * 2, 0.3), ok, 0);
      c.lineWidth = lw * 0.6;
      c.globalAlpha = ga * 0.6;
      c.stroke(P);
      c.fillStyle = ink;
      c.globalAlpha = ga * 0.5;
      c.fill(D);
      c.globalAlpha = ga;
    }
    /* --- the line with the sneakers, from a lamp post to the right block --- */
    const sw = sm(a * 2 - 0.8);
    {
      const lp = U(28, -4, 0.45),
        lt = U(28, -118, 0.45),
        hk = U(V[0] + (bk.x1 - V[0]) * 1.25, V[1] + (by1 + 6 - V[1]) * 1.25, 0.3),
        P = new Path2D();
      L(P, lt[0], lt[1], lt[0] + 8 * u, lt[1] - 2 * u, ok, 4);
      const sag = 14 * u,
        mid = (t) => [lt[0] + (hk[0] - lt[0]) * t, lt[1] + (hk[1] - lt[1]) * t + sag * 4 * t * (1 - t)];
      trace(P, 50, mid, ok, 0);
      c.lineWidth = lw;
      c.stroke(P);
      c.lineWidth = Math.max(1.2, 2 * sc);
      c.beginPath();
      L(c, lp[0], lp[1], lt[0], lt[1], ok, 5);
      c.stroke();
      if (sw > 0.02) {
        const m = mid(0.42),
          s = 17 * u * sw,
          sway = Math.sin(p * 2.1) * 0.12;
        if (ok(m[0], m[1] + s * 1.6, s * 1.4)) {
          c.lineWidth = lw * 0.7;
          c.beginPath();
          c.moveTo(m[0], m[1]);
          c.lineTo(m[0] - s * 0.3, m[1] + s * 0.7);
          c.moveTo(m[0], m[1]);
          c.lineTo(m[0] + s * 0.35, m[1] + s * 0.6);
          c.stroke();
          sneaker(c, O, m[0] - s * 0.3, m[1] + s * 0.7, 0.25 + sway, s, -1);
          sneaker(c, O, m[0] + s * 0.35, m[1] + s * 0.6, -0.2 + sway, s, 1);
        }
      }
    }
    /* --- the payphone on its post --- */
    {
      const s = u,
        x = 286,
        yb = 26,
        P = new Path2D(),
        pp = 0.55,
        B0 = U(x - 11, yb - 86, pp),
        B1 = U(x + 11, yb - 52, pp);
      const g2 = U(x, yb, pp),
        t2 = U(x, yb - 52, pp);
      c.lineWidth = Math.max(1, 2.4 * sc);
      c.beginPath();
      L(c, g2[0], g2[1], t2[0], t2[1], ok, 5);
      c.stroke();
      const box = [
        [B0[0], B0[1]],
        [B1[0], B0[1]],
        [B1[0], B1[1]],
        [B0[0], B1[1]],
      ];
      if (okAll(ok, box, 2)) {
        fillPoly(c, box, paper);
        const hood = [
          U(x - 15, yb - 90, pp),
          U(x + 15, yb - 90, pp),
          U(x + 13, yb - 84, pp),
          U(x - 13, yb - 84, pp),
        ];
        poly(P, hood, ok);
        poly(P, box, ok);
        for (let r = 0; r < 4; r++)
          for (let q = 0; q < 3; q++) {
            const k = U(x - 5 + q * 4.6, yb - 78 + r * 4.6, pp);
            P.moveTo(k[0] + 1.2 * s, k[1]);
            P.arc(k[0], k[1], 1.2 * s, 0, TAU);
          }
        const h0 = U(x - 15, yb - 80, pp),
          h1 = U(x - 15, yb - 60, pp);
        poly(P, [h0, [h0[0] + 4 * s, h0[1]], [h1[0] + 4 * s, h1[1]], h1], ok);
        trace(
          P,
          24,
          (t) => {
            const q = U(x - 13, yb - 60 + t * 12, pp);
            return [q[0] + Math.sin(t * TAU * 4) * 1.6 * s, q[1]];
          },
          ok,
          0,
        );
        c.lineWidth = lw;
        c.stroke(P);
        c.fillStyle = acc;
        const sl = U(x + 5, yb - 82, pp);
        c.fillRect(sl[0], sl[1], 3 * s, 1 * s);
      }
    }
    /* --- the orange couch, centre of the yard --- */
    const cs = sm(a * 1.9 - 0.45);
    if (cs > 0.01) {
      const cx = 170,
        cyu = 24,
        W2 = 46,
        P = new Path2D(),
        H = new Path2D(),
        dy = (1 - cs) * -22,
        pk = 0.6,
        Q = (x, y) => U(cx + x, cyu + y + dy, pk);
      const back = [Q(-W2, -34), Q(W2, -34), Q(W2, -14), Q(-W2, -14)],
        seat = [Q(-W2 + 4, -16), Q(W2 - 4, -16), Q(W2 - 2, -4), Q(-W2 + 2, -4)],
        armL = [Q(-W2 - 8, -26), Q(-W2 + 6, -26), Q(-W2 + 6, -2), Q(-W2 - 8, -2)],
        armR = [Q(W2 - 6, -26), Q(W2 + 8, -26), Q(W2 + 8, -2), Q(W2 - 6, -2)];
      if (okAll(ok, [...back, ...armL, ...armR], 2)) {
        c.globalAlpha = ga * 0.22 * cs;
        c.fillStyle = ink;
        c.beginPath();
        const sh = Q(0, 2);
        c.ellipse(sh[0], sh[1], W2 * 1.15 * u, 5 * u, 0, 0, TAU);
        c.fill();
        c.globalAlpha = ga * cs;
        const rnd = (pts, r) => {
          const x0 = pts[0][0],
            y0 = pts[0][1],
            x1 = pts[2][0],
            y1 = pts[2][1];
          rrect(c, x0, y0, x1 - x0, y1 - y0, r * u);
        };
        c.fillStyle = acc;
        c.beginPath();
        rnd(back, 6);
        rnd(seat, 3);
        rnd(armL, 5);
        rnd(armR, 5);
        c.fill();
        c.lineWidth = lw;
        c.strokeStyle = ink;
        for (const [q, r] of [
          [back, 6],
          [seat, 3],
          [armL, 5],
          [armR, 5],
        ]) {
          c.beginPath();
          rnd(q, r);
          c.stroke();
        }
        for (const sx of [-W2 / 3, W2 / 3]) {
          const A = Q(sx, -15.5),
            B = Q(sx, -4.5),
            C = Q(sx, -33),
            D = Q(sx, -15);
          L(P, A[0], A[1], B[0], B[1], ok, 4);
          L(P, C[0], C[1], D[0], D[1], ok, 4);
        }
        for (let k = 0; k < 3; k++)
          for (const yy of [-28, -21]) {
            const q = Q((-W2 * 2) / 3 + (k * W2 * 2) / 3, yy);
            P.moveTo(q[0] + 0.9 * u, q[1]);
            P.arc(q[0], q[1], 0.9 * u, 0, TAU);
          }
        for (let k = 0; k < 9; k++) {
          const A = Q(W2 - 5 + k * 1.4, -25),
            B = Q(W2 - 9 + k * 1.4, -3);
          L(H, A[0], A[1], B[0], B[1], ok, 4);
        }
        for (let k = 0; k < 12; k++) {
          const A = Q(-W2 + 2 + k * 8, -14),
            B = Q(-W2 + 6 + k * 8, -5);
          if (k % 2) L(H, A[0], A[1], B[0], B[1], ok, 4);
        }
        const tr = Q(-W2 * 0.42, -25);
        c.lineWidth = lw * 0.6;
        c.stroke(P);
        c.globalAlpha = ga * cs * 0.6;
        c.stroke(H);
        c.globalAlpha = ga * cs;
        c.fillStyle = paper;
        c.beginPath();
        c.ellipse(tr[0], tr[1], 5 * u, 2.6 * u, -0.2, 0, TAU);
        c.fill();
        c.stroke();
        c.beginPath();
        for (let k = 0; k < 5; k++) {
          const an = k * 1.3;
          c.moveTo(tr[0] + Math.cos(an) * 1.5 * u, tr[1] + Math.sin(an) * 1 * u);
          c.quadraticCurveTo(tr[0], tr[1], tr[0] + Math.cos(an + 1) * 3 * u, tr[1] + Math.sin(an + 1) * 1.6 * u);
        }
        c.stroke();
        c.lineWidth = Math.max(1, 1.6 * sc);
        c.beginPath();
        for (const lx of [-W2 - 4, W2 + 4]) {
          const A = Q(lx, -2),
            B = Q(lx, 1.5);
          c.moveTo(A[0], A[1]);
          c.lineTo(B[0], B[1]);
        }
        c.stroke();
      }
    }
    c.globalAlpha = 1;
  }

  /* ================= jump the 5 ================= */
  const JUMP = [5, 9, 8, 7, 6, 0, 4, 3, 2, 1];
  function code(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i, g } = O;
    if (a < 0.01) return;
    const ink = O.ink,
      acc = O.acc,
      paper = O.paper,
      lw = Math.max(0.5, 0.75 * sc),
      d = p - i,
      ga = sm(a * 2);
    const PW = Math.min(S * 1.25, w * 0.24),
      PH = PW * 1.95,
      px = w - Math.max(22, g * 0.55) - PW,
      py = cy - PH * 0.52 + d * S * 0.18 + (1 - sm(a)) * S * 0.4;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    const P = new Path2D(),
      F = new Path2D();
    const plate = [
      [px, py],
      [px + PW, py],
      [px + PW, py + PH],
      [px, py + PH],
    ];
    c.globalAlpha = ga;
    if (okAll(ok, plate, 4)) {
      c.fillStyle = paper;
      c.beginPath();
      rrect(c, px, py, PW, PH, PW * 0.08);
      c.fill();
    }
    poly(P, plate, ok);
    const ins = PW * 0.06;
    poly(
      F,
      [
        [px + ins, py + ins],
        [px + PW - ins, py + ins],
        [px + PW - ins, py + PH - ins],
        [px + ins, py + PH - ins],
      ],
      ok,
    );
    {
      const sx = px + PW * 0.62,
        sy = py + PH * 0.07;
      poly(
        P,
        [
          [sx, sy],
          [sx + PW * 0.22, sy],
          [sx + PW * 0.22, sy + PW * 0.06],
          [sx, sy + PW * 0.06],
        ],
        ok,
      );
      L(F, sx + PW * 0.03, sy + PW * 0.03, sx + PW * 0.19, sy + PW * 0.03, ok, 4);
    }
    {
      const cx0 = px + PW * 0.62,
        cy0 = py + PH * 0.86;
      poly(
        P,
        [
          [cx0, cy0],
          [cx0 + PW * 0.24, cy0],
          [cx0 + PW * 0.24, cy0 + PW * 0.14],
          [cx0, cy0 + PW * 0.14],
        ],
        ok,
      );
    }
    {
      const x0 = px + PW * 0.14,
        y0 = py + PH * 0.06;
      poly(
        F,
        [
          [x0, y0],
          [x0 + PW * 0.4, y0],
          [x0 + PW * 0.4, y0 + PW * 0.3],
          [x0, y0 + PW * 0.3],
        ],
        ok,
      );
      for (let k = 1; k < 5; k++)
        L(F, x0 + PW * 0.05, y0 + k * PW * 0.055, x0 + PW * 0.35, y0 + k * PW * 0.055, ok, 4);
    }
    const kw = PW * 0.2,
      kg = PW * 0.07,
      kx0 = px + (PW - 3 * kw - 2 * kg) / 2,
      ky0 = py + PH * 0.3,
      KP = (k) => {
        const r = k == 0 ? 3 : Math.floor((k - 1) / 3),
          q = k == 0 ? 1 : (k - 1) % 3;
        return [kx0 + q * (kw + kg) + kw / 2, ky0 + r * (kw + kg) + kw / 2];
      };
    const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, '*', '#'],
      LET = ['', '', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PRS', 'TUV', 'WXY'];
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const kd = sm(a * 2.2 - 0.3);
    for (let n = 0; n < 12; n++) {
      const kk = keys[n],
        r = Math.floor(n / 3),
        q = n % 3,
        x = kx0 + q * (kw + kg),
        y = ky0 + r * (kw + kg);
      if (!ok(x + kw / 2, y + kw / 2, kw * 0.75)) continue;
      c.globalAlpha = ga * kd;
      c.fillStyle = paper;
      c.beginPath();
      rrect(c, x, y, kw, kw, kw * 0.18);
      c.fill();
      c.lineWidth = lw;
      c.stroke();
      c.lineWidth = lw * 0.5;
      c.beginPath();
      rrect(c, x + kw * 0.1, y + kw * 0.1, kw * 0.8, kw * 0.8, kw * 0.12);
      c.stroke();
      c.fillStyle = ink;
      c.font = `${kw * 0.46}px ${MONO}`;
      c.fillText(String(kk), x + kw / 2, y + kw * 0.44);
      if (typeof kk == 'number' && LET[kk]) {
        c.font = `${kw * 0.17}px ${MONO}`;
        c.fillStyle = O.ink2;
        c.fillText(LET[kk], x + kw / 2, y + kw * 0.8);
      }
    }
    c.globalAlpha = ga;
    c.lineWidth = lw;
    c.stroke(P);
    c.lineWidth = lw * 0.55;
    c.stroke(F);
    /* the jumps */
    {
      const pairs = [
          [1, 9],
          [3, 7],
          [2, 8],
          [4, 6],
          [5, 0],
        ],
        A = new Path2D(),
        H = new Path2D();
      pairs.forEach(([m, n], j) => {
        const t = sm(a * 2.6 - 1.1 - j * 0.22);
        if (t < 0.01) return;
        const s0 = KP(m),
          s1 = KP(n),
          mx = (s0[0] + s1[0]) / 2,
          my = (s0[1] + s1[1]) / 2,
          dx = s1[0] - s0[0],
          dy = s1[1] - s0[1],
          Ln = Math.hypot(dx, dy),
          bulge = (j == 4 ? 0.5 : j % 2 ? -0.38 : 0.38) * Ln * (j < 2 ? 0.55 : 1),
          nx = (-dy / Ln) * bulge,
          ny = (dx / Ln) * bulge,
          cxp = mx + nx,
          cyp = my + ny,
          B = (tt) => {
            const s = 1 - tt;
            return [
              s * s * s0[0] + 2 * s * tt * cxp + tt * tt * s1[0],
              s * s * s0[1] + 2 * s * tt * cyp + tt * tt * s1[1],
            ];
          };
        const st = 0.16,
          en = 0.84;
        trace(A, 40, (q) => B(st + (en - st) * q * t), ok, 0);
        if (t > 0.98)
          for (const [e, e2] of [
            [en, en - 0.04],
            [st, st + 0.04],
          ]) {
            const T = B(e),
              U2 = B(e2),
              an = Math.atan2(T[1] - U2[1], T[0] - U2[0]),
              hl = kw * 0.18;
            if (ok(T[0], T[1], hl)) {
              H.moveTo(T[0] + Math.cos(an + 2.6) * hl, T[1] + Math.sin(an + 2.6) * hl);
              H.lineTo(T[0], T[1]);
              H.lineTo(T[0] + Math.cos(an - 2.6) * hl, T[1] + Math.sin(an - 2.6) * hl);
            }
          }
      });
      c.strokeStyle = acc;
      c.lineWidth = Math.max(1.3, 2.1 * sc);
      c.stroke(A);
      c.stroke(H);
      c.strokeStyle = ink;
    }
    /* handset hanging off the left side on its armoured cord */
    {
      const hx = px - PW * 0.26,
        hy = py + PH * 0.32 + Math.sin(p * 1.7) * S * 0.02,
        hs = PW * 0.95,
        Co = new Path2D();
      const sw = Math.sin(p * 1.3) * 0.08,
        ca = Math.cos(sw),
        sa = Math.sin(sw),
        T = (x, y) => [hx + x * ca - y * sa, hy + x * sa + y * ca];
      const sh = [
        T(-hs * 0.13, -hs * 0.55),
        T(hs * 0.13, -hs * 0.55),
        T(hs * 0.08, hs * 0.55),
        T(-hs * 0.08, hs * 0.55),
      ];
      if (okAll(ok, sh, hs * 0.12)) {
        const cup = (y, r) => {
          const q = T(0, y);
          c.moveTo(q[0] + r, q[1]);
          c.ellipse(q[0], q[1], r, r * 0.62, sw, 0, TAU);
        };
        c.fillStyle = paper;
        c.beginPath();
        cup(-hs * 0.5, hs * 0.17);
        cup(hs * 0.5, hs * 0.16);
        c.fill();
        c.beginPath();
        const a1 = T(-hs * 0.07, -hs * 0.42),
          a2 = T(hs * 0.07, -hs * 0.42),
          a3 = T(hs * 0.06, hs * 0.42),
          a4 = T(-hs * 0.06, hs * 0.42);
        c.moveTo(...a1);
        c.lineTo(...a2);
        c.lineTo(...a3);
        c.lineTo(...a4);
        c.closePath();
        c.fill();
        c.lineWidth = lw;
        c.stroke();
        c.beginPath();
        cup(-hs * 0.5, hs * 0.17);
        c.stroke();
        c.beginPath();
        cup(hs * 0.5, hs * 0.16);
        c.stroke();
        c.lineWidth = lw * 0.5;
        c.beginPath();
        for (let k = 0; k < 5; k++) {
          const q = T((k - 2) * hs * 0.05, -hs * 0.5);
          c.moveTo(q[0] + 1, q[1]);
          c.arc(q[0], q[1], Math.max(0.6, hs * 0.012), 0, TAU);
        }
        c.stroke();
        const c0 = T(0, hs * 0.62),
          c1 = [px + PW * 0.02, py + PH * 0.48];
        trace(
          Co,
          90,
          (t) => {
            const x = c0[0] + (c1[0] - c0[0]) * t,
              y = c0[1] + (c1[1] - c0[1]) * t + Math.sin(t * PI) * PW * 0.25,
              r = PW * 0.025;
            return [x + Math.cos(t * TAU * 14) * r, y + Math.sin(t * TAU * 14) * r * 0.5];
          },
          ok,
          0,
        );
        c.lineWidth = lw * 0.8;
        c.stroke(Co);
      }
    }
    /* pen-register strip spooling out of the bottom of the plate */
    {
      const sx = px + PW * 0.12,
        sw2 = PW * 0.48,
        y0 = py + PH,
        len = Math.min(h - 20 - y0, S * 1.3) * sm(a * 1.8 - 0.4);
      if (len > 8) {
        const fs = Math.max(6.5, sw2 * 0.105),
          row = fs * 1.5,
          off = ((((p * 3.2) % 1) + 1) % 1) * row,
          P2 = new Path2D();
        const curl = (t) => Math.sin(t * 2.2) * PW * 0.06;
        const edges = [];
        for (let k = 0; k <= 24; k++) {
          const t = k / 24,
            y = y0 + len * t;
          edges.push([sx + curl(t), y]);
        }
        if (edges.every((q) => ok(q[0], q[1], 2) && ok(q[0] + sw2, q[1], 2))) {
          c.fillStyle = paper;
          c.beginPath();
          edges.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
          for (let k = 24; k >= 0; k--) c.lineTo(edges[k][0] + sw2, edges[k][1]);
          c.closePath();
          c.fill();
        }
        trace(P2, 30, (t) => [sx + curl(t), y0 + len * t], ok, 0);
        trace(P2, 30, (t) => [sx + curl(t) + sw2, y0 + len * t], ok, 0);
        c.lineWidth = lw * 0.7;
        c.stroke(P2);
        c.font = `${fs}px ${MONO}`;
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillStyle = O.ink2;
        for (let k = 0; k * row < len; k++) {
          const y = y0 + k * row + off;
          if (y > y0 + len - fs * 0.6 || y < y0 + fs * 0.5) continue;
          const t = (y - y0) / len,
            x = sx + curl(t) + fs * 0.4;
          const id = k - Math.floor(p * 3.2),
            num = String(Math.floor(R(id, 711) * 900 + 100)) + '-' + String(Math.floor(R(id, 712) * 9000 + 1000)),
            tg = String(Math.floor(R(id, 713) * 90 + 10));
          if (ok(x, y, fs * 0.4) && ok(x + sw2 * 0.8, y, fs * 0.4)) {
            c.globalAlpha = ga * cl((y - y0) / (fs * 3), 0, 1);
            c.fillText(num + ' ' + tg, x, y);
          }
        }
        c.globalAlpha = ga;
      }
    }
    /* the pager: 7-digit page + 2-digit tag, and beneath it the same page jumped back */
    {
      const BW = Math.min(PW * 1.02, S * 1.05),
        BH = BW * 0.56,
        cxp = px - BW * 0.7 - PW * 0.12,
        cyp = py + PH * 0.04 - BH * 0.2,
        an = -0.08 + Math.sin(p * 0.9) * 0.02,
        s = sm(a * 2 - 0.6);
      if (s > 0.01) {
        const pts = [
          [-BW / 2, -BH / 2],
          [BW / 2, -BH / 2],
          [BW / 2, BH / 2],
          [-BW / 2, BH / 2],
        ].map(([x, y]) => [cxp + x, cyp + y]);
        if (okAll(ok, pts, 6)) {
          c.save();
          c.translate(cxp, cyp + (1 - s) * -S * 0.3);
          c.rotate(an);
          c.globalAlpha = ga * s;
          c.fillStyle = paper;
          c.beginPath();
          rrect(c, -BW / 2, -BH / 2, BW, BH, BH * 0.28);
          c.fill();
          c.lineWidth = lw * 1.2;
          c.stroke();
          c.save();
          c.beginPath();
          rrect(c, -BW / 2, -BH / 2, BW, BH, BH * 0.28);
          c.clip();
          c.lineWidth = lw * 0.45;
          c.beginPath();
          for (let x = -BW / 2; x < BW / 2 + BH; x += Math.max(2.4, 3 * sc)) {
            c.moveTo(x, BH * 0.28);
            c.lineTo(x - BH * 0.3, BH / 2);
          }
          c.stroke();
          c.restore();
          const lx = -BW * 0.4,
            ly = -BH * 0.32,
            lW = BW * 0.62,
            lH = BH * 0.42;
          c.beginPath();
          rrect(c, lx, ly, lW, lH, BH * 0.06);
          c.stroke();
          c.lineWidth = lw * 0.4;
          c.beginPath();
          rrect(c, lx + 2, ly + 2, lW - 4, lH - 4, BH * 0.04);
          c.stroke();
          const pg = [8, 3, 6, 2, 1, 0, 4],
            tag = '17',
            fs = lH * 0.5;
          c.font = `${fs}px ${MONO}`;
          c.textBaseline = 'middle';
          c.textAlign = 'left';
          const txt = pg.slice(0, 3).join('') + '-' + pg.slice(3).join('') + ' ' + tag,
            tw = c.measureText(txt).width,
            fz = Math.min(fs, (fs * (lW - 8)) / tw);
          c.font = `${fz}px ${MONO}`;
          c.fillStyle = ink;
          c.fillText(txt, lx + 4, ly + lH / 2);
          c.lineWidth = lw * 0.7;
          c.beginPath();
          for (let k = 0; k < 2; k++) {
            const bx = BW * 0.34,
              by = -BH * 0.18 + k * BH * 0.3;
            c.moveTo(bx + BH * 0.08, by);
            c.arc(bx, by, BH * 0.08, 0, TAU);
          }
          c.stroke();
          const dec = pg.map((n) => JUMP[n]),
            dt = dec.slice(0, 3).join('') + '-' + dec.slice(3).join('');
          c.font = `${fz * 0.9}px ${MONO}`;
          c.fillStyle = acc;
          c.fillText(dt, lx + 4, BH * 0.3);
          c.strokeStyle = acc;
          c.lineWidth = lw * 0.7;
          c.beginPath();
          const ax = lx + 4 + c.measureText(dt).width + fz * 0.5,
            ay = BH * 0.3;
          c.moveTo(ax, ay);
          c.lineTo(ax + fz * 1.2, ay);
          c.moveTo(ax + fz * 0.85, ay - fz * 0.3);
          c.lineTo(ax + fz * 1.2, ay);
          c.lineTo(ax + fz * 0.85, ay + fz * 0.3);
          c.stroke();
          c.restore();
        }
      }
    }
    c.globalAlpha = 1;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
  }

  K.register('wire', { id: 'pit', label: 'The pit', draw: pit });
  K.register('wire', { id: 'code', label: 'Jump the 5', draw: code });
})();
