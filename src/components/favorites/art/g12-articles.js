import * as K from '../pen.js';

/* Articles (group 12), second pass: killing, dentists, forgettingtaylor, realthing, colorsofhercoat, thirdchair.
   Each plate is drawn from the article itself (notes: scripts/research/g12-articles.md). Pure functions of (w,h,p,O). */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg, SYM, MONO } = K;

  /* ---------- shared helpers ---------- */
  // plate unit U, centre right of the title column, parallax with p, rising in with a
  const base = (O, ks = 1.5, kx = 0.92) => {
    const { w, h, S, p, a, sc, g } = O,
      U = Math.min(S * ks, w * 0.34, h * 0.6),
      d = p - O.i;
    return {
      U,
      d,
      lw: Math.max(0.5, 0.75 * sc),
      cx: w - Math.max(22, g * 0.6) - U * kx,
      cy: O.cy - d * S * 0.1 + (1 - sm(a)) * S * 0.22,
      ga: sm(a * 1.8),
    };
  };
  const mk = (ox, oy, s, rot = 0) => {
    const C = Math.cos(rot) * s,
      Sn = Math.sin(rot) * s;
    return (u, v) => [ox + u * C - v * Sn, oy + u * Sn + v * C];
  };
  const mp = (M, pts) => pts.map((q) => M(q[0], q[1]));
  const pl = (P, pts, ok, cls, st = 5, fr = 1) => {
    const n = pts.length,
      m = cls ? n : n - 1,
      e = Math.max(0, Math.floor(m * fr));
    for (let k = 0; k < e; k++) {
      const A = pts[k],
        B = pts[(k + 1) % n];
      seg(P, A[0], A[1], B[0], B[1], ok, 0, st);
    }
  };
  const cr = (pts, cls, n = 8) => {
    const o = [],
      m = pts.length,
      L = cls ? m : m - 1;
    for (let k = 0; k < L; k++) {
      const P0 = pts[cls ? (k - 1 + m) % m : Math.max(0, k - 1)],
        P1 = pts[k],
        P2 = pts[(k + 1) % m],
        P3 = pts[cls ? (k + 2) % m : Math.min(m - 1, k + 2)];
      for (let j = 0; j < n; j++) {
        const t = j / n,
          t2 = t * t,
          t3 = t2 * t,
          f = (q) =>
            0.5 *
            (2 * P1[q] +
              (-P0[q] + P2[q]) * t +
              (2 * P0[q] - 5 * P1[q] + 4 * P2[q] - P3[q]) * t2 +
              (-P0[q] + 3 * P1[q] - 3 * P2[q] + P3[q]) * t3);
        o.push([f(0), f(1)]);
      }
    }
    if (!cls) o.push(pts[m - 1]);
    return o;
  };
  const ellP = (x, y, rx, ry, rot = 0, n = 40, a0 = 0, a1 = TAU) => {
    const o = [],
      C = Math.cos(rot),
      Sn = Math.sin(rot);
    for (let k = 0; k <= n; k++) {
      const an = a0 + ((a1 - a0) * k) / n,
        u = Math.cos(an) * rx,
        v = Math.sin(an) * ry;
      o.push([x + u * C - v * Sn, y + u * Sn + v * C]);
    }
    return o;
  };
  const fillP = (c, pts, col) => {
    if (!col) return;
    c.fillStyle = col;
    c.beginPath();
    pts.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    c.closePath();
    c.fill();
  };
  function hatch(P, pts, st, ang, ok, pr = 1, sd = 0) {
    const ca = Math.cos(ang),
      sa = Math.sin(ang);
    let mn = 1e9,
      mx = -1e9;
    for (const q of pts) {
      const v = -q[0] * sa + q[1] * ca;
      if (v < mn) mn = v;
      if (v > mx) mx = v;
    }
    let k = 0;
    for (let v = mn + st * 0.5; v < mx; v += st, k++) {
      if (pr < 1 && R(k, sd + 31) > pr * 1.15) continue;
      const xs = [];
      for (let j = 0; j < pts.length; j++) {
        const A = pts[j],
          B = pts[(j + 1) % pts.length],
          da = -A[0] * sa + A[1] * ca,
          db = -B[0] * sa + B[1] * ca;
        if (da < v != db < v) {
          const t = (v - da) / (db - da),
            x = A[0] + (B[0] - A[0]) * t,
            y = A[1] + (B[1] - A[1]) * t;
          xs.push([x * ca + y * sa, x, y]);
        }
      }
      xs.sort((u, q) => u[0] - q[0]);
      for (let j = 0; j + 1 < xs.length; j += 2) seg(P, xs[j][1], xs[j][2], xs[j + 1][1], xs[j + 1][2], ok, 0, 6);
    }
  }
  const stk = (c, P, col, lw, al) => {
    c.strokeStyle = col;
    c.lineWidth = lw;
    if (al != null) c.globalAlpha = al;
    c.stroke(P);
  };
  // a drawing kit bound to one plate frame M (plate units -> canvas)
  const kit = (c, O, M, U) => {
    const ok = O.ok;
    return {
      L: (P, u1, v1, u2, v2, st = 5) => {
        const A = M(u1, v1),
          B = M(u2, v2);
        seg(P, A[0], A[1], B[0], B[1], ok, 0, st);
      },
      Pl: (P, pts, cls, fr = 1) => pl(P, mp(M, pts), ok, cls, 5, fr),
      Cv: (P, pts, cls, n = 8, fr = 1) => pl(P, mp(M, cr(pts, cls, n)), ok, cls, 4, fr),
      E: (P, u, v, rx, ry, rot = 0, a0 = 0, a1 = TAU) =>
        pl(
          P,
          mp(M, ellP(u, v, rx, ry, rot, Math.max(10, Math.ceil(((rx + ry) * U * Math.abs(a1 - a0)) / 9)), a0, a1)),
          ok,
          0,
          4,
        ),
      H: (P, pts, st, ang, pr = 1, sd = 0) => hatch(P, mp(M, pts), st, ang, ok, pr, sd),
      Fi: (pts, col) => fillP(c, mp(M, pts), col),
      FE: (u, v, rx, ry, col, rot = 0) => fillP(c, mp(M, ellP(u, v, rx, ry, rot, 24)), col),
      T: (s, u, v, fs, col, font, al = 'center', rot = 0) => {
        const q = M(u, v);
        if (!ok(q[0], q[1], fs * 0.9)) return;
        c.save();
        c.translate(q[0], q[1]);
        if (rot) c.rotate(rot);
        c.fillStyle = col;
        c.font = font;
        c.textAlign = al;
        c.textBaseline = 'middle';
        c.fillText(s, 0, 0);
        c.restore();
      },
    };
  };
  const rect = (u0, v0, u1, v1) => [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ];
  const begin = (c) => {
    c.lineCap = 'round';
    c.lineJoin = 'round';
  };
  // a capsule-shaped bone from A to B (end knobs rA, rB, waist r); brk: 0 none, 1 jagged at A, 2 jagged at B
  const bone = (A, B, rA, rB, r, brk = 0) => {
    const dx = B[0] - A[0],
      dy = B[1] - A[1],
      L = Math.hypot(dx, dy),
      tx = dx / L,
      ty = dy / L,
      nx = -ty,
      ny = tx,
      at = (s, w) => [A[0] + tx * s * L + nx * w, A[1] + ty * s * L + ny * w];
    const o = [at(0, rA), at(0.22, r), at(0.78, r), at(1, rB)];
    if (brk == 2) o.push(at(1 + 0.03, rB * 0.35), at(1 - 0.05, 0), at(1 + 0.04, -rB * 0.55));
    else o.push(at(1 + (rB * 0.8) / L, rB * 0.6), at(1 + (rB * 1.05) / L, 0), at(1 + (rB * 0.8) / L, -rB * 0.6));
    o.push(at(1, -rB), at(0.78, -r), at(0.22, -r), at(0, -rA));
    if (brk == 1) o.push(at(-0.04, -rA * 0.4), at(0.05, 0), at(-0.03, rA * 0.5));
    else o.push(at((-rA * 0.8) / L, -rA * 0.6), at((-rA * 1.05) / L, 0), at((-rA * 0.8) / L, rA * 0.6));
    return o;
  };

  /* ======================= OUR BUSINESS IS KILLING ======================= */
  // xray: Lacey's left hind leg on a clipped viewer, the femur in two crossed fragments; the plate-and-screws repair and the two prices
  function xray(c, O) {
    const { a, ok, sc, p } = O;
    if (a < 0.01) return;
    const { U, d, lw, cx, cy, ga } = base(O, 1.42, 0.9);
    begin(c);
    c.globalAlpha = ga;
    const M = mk(cx + U * 0.06, cy + (1 - sm(a)) * U * 0.05, U, -0.02 + 0.02 * d),
      G = kit(c, O, M, U),
      ink = O.ink,
      acc = O.acc;
    const A = new Path2D(),
      B = new Path2D(),
      F = new Path2D(),
      D = new Path2D(),
      W = new Path2D(),
      X = new Path2D(),
      Fr = new Path2D();
    // the viewer box on the wall
    const bx = rect(-0.3, -0.98, 0.5, 0.5);
    G.Fi(bx, O.paper);
    G.Pl(B, bx, 1);
    G.Pl(A, rect(-0.27, -0.95, 0.47, 0.47), 1);
    // the film, dark: two layers of fine hatching
    const film = rect(-0.23, -0.86, 0.43, 0.4);
    G.H(D, film, Math.max(1.5, 1.8 * sc), PI * 0.5);
    G.H(D, film, Math.max(1.8, 2.3 * sc), PI * 0.25);
    G.Pl(B, film, 1);
    for (const u of [-0.1, 0.3]) {
      const q = rect(u - 0.05, -0.99, u + 0.05, -0.9);
      G.Fi(q, O.paper);
      G.Pl(B, q, 1);
      G.E(A, u, -0.875, 0.018, 0.018);
    }
    // soft tissue of thigh and shank: pale
    G.Cv(
      W,
      [
        [-0.2, -0.7],
        [0.02, -0.8],
        [0.28, -0.68],
        [0.36, -0.42],
        [0.3, -0.18],
        [0.2, -0.02],
        [0.08, 0.14],
        [0.1, 0.3],
        [0.22, 0.37],
        [-0.02, 0.38],
        [-0.13, 0.25],
        [-0.14, 0.06],
        [-0.2, -0.14],
        [-0.22, -0.45],
      ],
      1,
      8,
    );
    stk(c, D, ink, lw * 0.55, ga * 0.72);
    stk(c, W, O.paper, lw * 1.8, ga * 0.8);
    // bones (knocked out of the film); she faces right: pelvis, femur (broken), tibia, hock, paw
    const put = (q, P = X) => {
      G.Fi(q, O.paper);
      G.Pl(P, q, 1);
    };
    put(
      cr(
        [
          [-0.2, -0.77],
          [-0.04, -0.8],
          [0.12, -0.71],
          [0.25, -0.6],
          [0.3, -0.5],
          [0.22, -0.47],
          [0.08, -0.55],
          [-0.08, -0.65],
          [-0.19, -0.69],
        ],
        1,
        5,
      ),
    );
    const H0 = [0.04, -0.57],
      P1 = [0.2, -0.24],
      K0 = [0.07, -0.06],
      P2 = [0.24, -0.42];
    put(bone([0.07, -0.04], [-0.1, 0.22], 0.06, 0.04, 0.03));
    G.L(X, 0.09, 0.0, -0.06, 0.2); // tibia, fibula
    put(bone([-0.1, 0.2], [-0.19, 0.13], 0.035, 0.04, 0.025));
    put(bone([-0.09, 0.23], [-0.04, 0.32], 0.035, 0.028, 0.022));
    put(bone([-0.03, 0.33], [0.1, 0.355], 0.022, 0.016, 0.013));
    put(bone([-0.03, 0.345], [0.08, 0.38], 0.02, 0.014, 0.011));
    put(bone(K0, P2, 0.065, 0.04, 0.034, 2));
    put(bone(H0, P1, 0.065, 0.04, 0.034, 2));
    put(ellP(0.045, -0.57, 0.055, 0.055, 0, 20));
    G.FE(0.17, -0.06, 0.025, 0.038, O.paper, 0.4);
    G.E(X, 0.17, -0.06, 0.025, 0.038, 0.4);
    for (const [S, E] of [
      [H0, P1],
      [K0, P2],
    ]) {
      const dx = E[0] - S[0],
        dy = E[1] - S[1],
        L = Math.hypot(dx, dy),
        nx = (-dy / L) * 0.013,
        ny = (dx / L) * 0.013;
      for (const s of [1, -1])
        G.L(
          F,
          S[0] + dx * 0.22 + nx * s,
          S[1] + dy * 0.22 + ny * s,
          S[0] + dx * 0.8 + nx * s,
          S[1] + dy * 0.8 + ny * s,
          3,
        );
    }
    // the broken ends, crossed over each other, in the accent
    for (const [S, E] of [
      [H0, P1],
      [K0, P2],
    ]) {
      const q = bone(S, E, 0.065, 0.04, 0.034, 2);
      G.Pl(Fr, q.slice(2, 9), 0);
    }
    const fx = 0.215,
      fy = -0.33;
    for (let k = 0; k < 5; k++) {
      const an = (k / 5) * TAU + 0.4,
        r1 = 0.09,
        r2 = 0.12;
      G.L(
        Fr,
        fx + Math.cos(an) * r1,
        fy + Math.sin(an) * r1 * 0.85,
        fx + Math.cos(an) * r2,
        fy + Math.sin(an) * r2 * 0.85,
        3,
      );
    }
    // the L marker
    G.Fi(rect(0.32, -0.82, 0.4, -0.73), O.paper);
    G.Pl(X, rect(0.32, -0.82, 0.4, -0.73), 1);
    G.T('L', 0.36, -0.775, U * 0.065, ink, `bold ${U * 0.065}px ${MONO}`);
    // the repair they couldn't afford: plate and screws, two price slips
    const pr = sm(a * 1.7 - 0.5),
      Mp = mk(...M(0.68, -0.5), U, 1.45 + 0.04 * Math.sin(d * 1.6)),
      Gp = kit(c, O, Mp, U);
    if (pr > 0.01) {
      c.globalAlpha = ga * pr;
      const pp = [
        [-0.28, -0.035],
        [0.28, -0.035],
        [0.31, 0],
        [0.28, 0.035],
        [-0.28, 0.035],
        [-0.31, 0],
      ];
      Gp.Fi(pp, O.paper);
      Gp.Pl(B, pp, 1);
      for (let k = 0; k < 6; k++) {
        const u = -0.25 + k * 0.1;
        Gp.E(A, u, 0, 0.018, 0.018);
        Gp.L(F, u - 0.01, -0.01, u + 0.01, 0.01, 2);
      }
      for (let k = 0; k < 2; k++) {
        const Ms = mk(...M(0.8 + k * 0.04, -0.8 + k * 0.13), U, 0.5 + k * 0.35),
          Gs = kit(c, O, Ms, U);
        Gs.E(B, 0, 0, 0.025, 0.025);
        Gs.L(A, -0.012, 0, 0.012, 0, 2);
        const th = [];
        for (let j = 0; j <= 10; j++) th.push([0.03 + j * 0.012, (j % 2 ? 1 : -1) * 0.012]);
        Gs.L(B, 0.025, -0.008, 0.15, -0.004);
        Gs.L(B, 0.025, 0.008, 0.15, 0.004);
        Gs.Pl(F, th, 0);
      }
      const tag = (u, v, rot, txt) => {
        const Mt = mk(...M(u, v), U, rot),
          Gt = kit(c, O, Mt, U),
          q = [
            [-0.02, -0.05],
            [0.27, -0.05],
            [0.27, 0.05],
            [-0.02, 0.05],
            [-0.05, 0],
          ];
        Gt.Fi(q, O.paper);
        Gt.Pl(B, q, 1);
        Gt.E(A, 0.0, 0, 0.012, 0.012);
        Gt.T(txt, 0.135, 0.003, U * 0.05, ink, `${U * 0.05}px ${MONO}`);
        return Mt(-0.05, 0);
      };
      const sw = 0.05 * Math.sin(d * 2.1),
        hk2 = M(0.6, -0.06),
        t1 = tag(0.62, 0.1, 0.12 + sw, '$5–6,000'),
        t2 = tag(0.64, 0.3, -0.1 - sw, '$800');
      const st = new Path2D();
      seg(st, hk2[0], hk2[1], t1[0], t1[1], ok, 0, 4);
      seg(st, hk2[0], hk2[1], t2[0], t2[1], ok, 0, 4);
      G.E(st, 0.6, -0.06, 0.012, 0.012);
      stk(c, st, O.ink2, lw * 0.6);
      G.T('or amputation', 0.78, 0.44, U * 0.048, O.ink2, `italic ${U * 0.048}px ${O.C.meta}`);
      G.T('plate & screws', 0.72, -0.93, U * 0.048, O.ink2, `italic ${U * 0.048}px ${O.C.meta}`);
    }
    c.globalAlpha = ga;
    stk(c, F, ink, lw * 0.45, ga * 0.7);
    stk(c, X, ink, lw * 0.75, ga);
    stk(c, A, ink, lw * 0.8, ga);
    stk(c, B, ink, lw * 1.25, ga);
    stk(c, Fr, acc, lw * 1.7, ga);
  }

  // blanket: Lacey, a black-and-white puppy, on her blanket on the exam-room floor; IV catheter taped in; two syringes; the two signed forms

  // lecture: the steep, stadium-tiered vet-school hall from the back rows; the swine vet's slide (a pig, a farm) on the screen

  K.register('killing', { id: 'xray', label: 'The radiograph', draw: xray });

  /* ======================= DENTISTS ARE BAD ======================= */
  // quotes: one mouth charted, six teeth marked for fillings; two treatment plans for it, $500 and $25,000
  function quotes(c, O) {
    const { a, ok, sc, p } = O;
    if (a < 0.01) return;
    const { U, d, lw, cx, cy, ga } = base(O, 1.5, 0.92);
    begin(c);
    c.globalAlpha = ga;
    const M = mk(cx, cy, U, 0),
      G = kit(c, O, M, U),
      ink = O.ink,
      acc = O.acc;
    const A = new Path2D(),
      B = new Path2D(),
      F = new Path2D(),
      Ac = new Path2D();
    const cu = 0.33,
      sz = [
        0.05, 0.05, 0.048, 0.038, 0.036, 0.031, 0.026, 0.024, 0.024, 0.026, 0.031, 0.036, 0.038, 0.048, 0.05, 0.05,
      ],
      W = sz.reduce((x, y) => x + y, 0);
    const marked = { 3: 1, 5: 1, 14: 1, 19: 1, 20: 1, 30: 1 },
      fs = U * 0.034;
    const arch = (up, v0) => {
      let cum = 0;
      for (let i = 0; i < 16; i++) {
        cum += sz[i];
        const f = (cum - sz[i] / 2) / W,
          th = PI * (0.03 + 0.94 * f),
          rx = 0.34,
          ry = 0.31,
          sn = Math.pow(Math.sin(th), 0.7);
        const u = cu - Math.cos(th) * rx,
          v = up ? v0 - sn * ry : v0 + sn * ry,
          rot =
            Math.atan2(up ? -Math.cos(th) * ry : Math.cos(th) * ry, Math.sin(th) * rx) * 0 +
            (up ? -1 : 1) * (th - PI / 2) * 0.9;
        const s = sz[i] * 0.8,
          n = up ? i + 1 : 32 - i,
          front = s < 0.024,
          ry2 = front ? s * 0.62 : s * 0.9;
        G.Fi(ellP(u, v, s, ry2, rot, 16), O.paper);
        G.E(B, u, v, s, ry2, rot);
        if (!front) {
          G.E(F, u, v, s * 0.55, ry2 * 0.5, rot);
          if (s > 0.02) {
            G.L(
              F,
              u - s * 0.4 * Math.cos(rot),
              v - s * 0.4 * Math.sin(rot),
              u + s * 0.4 * Math.cos(rot),
              v + s * 0.4 * Math.sin(rot),
              2,
            );
          }
        }
        const lu = cu - Math.cos(th) * (rx + 0.075),
          lv = up ? v0 - sn * (ry + 0.07) : v0 + sn * (ry + 0.07);
        G.T('' + n, lu, lv, fs, O.ink2, `${fs}px ${MONO}`);
        if (marked[n] && a > 0.35) {
          const t = sm(a * 2.4 - 1);
          G.FE(u, v, s * 0.55 * t, ry2 * 0.55 * t, acc, rot);
          G.E(Ac, u, v, s * 1.45, ry2 * 1.45 + 0.006, rot);
        }
      }
    };
    arch(1, -0.58);
    arch(0, -0.5);
    G.L(F, cu - 0.44, -0.55, cu + 0.44, -0.55, 3);
    G.T('R', cu - 0.49, -0.55, fs * 1.2, ink, `${fs * 1.2}px ${MONO}`);
    G.T('L', cu + 0.49, -0.55, fs * 1.2, ink, `${fs * 1.2}px ${MONO}`);
    // the two treatment plans, side by side: one slip, and one that keeps unrolling
    const slip = (u0, u1, v0, len, items, total, col, sd) => {
      const v1 = v0 + len,
        zz = [];
      for (let k = 0; k <= 12; k++) zz.push([u1 - ((u1 - u0) * k) / 12, v1 + (k % 2 ? 0.015 : 0)]);
      const q = [
        [u0, v0],
        [u1, v0],
      ].concat(zz);
      G.Fi(q, O.paper);
      G.Pl(B, q, 1);
      G.L(A, u0 + 0.03, v0 + 0.05, u0 + 0.03 + (u1 - u0) * 0.45, v0 + 0.05, 3);
      G.L(F, u0 + 0.03, v0 + 0.075, u1 - 0.03, v0 + 0.075, 3);
      let v = v0 + 0.11;
      const n = Math.min(items, Math.floor((len - 0.12) / 0.045));
      for (let k = 0; k < n; k++, v += 0.045) {
        const wl = (u1 - u0) * (0.3 + 0.25 * R(k, sd));
        G.L(A, u0 + 0.03, v, u0 + 0.03 + wl, v, 3);
        for (let x = u0 + 0.05 + wl; x < u1 - 0.12; x += 0.018) G.L(F, x, v, x + 0.004, v, 1);
        G.L(A, u1 - 0.1, v, u1 - 0.03, v, 3);
      }
      if (n >= items) {
        G.L(B, u0 + 0.03, v + 0.0, u1 - 0.03, v + 0.0, 3);
        G.T(total, u1 - 0.03, v + 0.045, U * 0.06, col, `bold ${U * 0.06}px ${MONO}`, 'right');
      }
    };
    const un = sm(a * 1.5 - 0.2);
    slip(-0.1, 0.22, 0.1, 0.36, 4, '$500', ink, 3);
    slip(0.4, 0.8, 0.02, 0.24 + 0.72 * un, 15, '$25,000', acc, 9);
    G.T('same mouth, two plans', 0.06, 0.6, U * 0.048, O.ink2, `italic ${U * 0.048}px ${O.C.meta}`);
    stk(c, F, ink, lw * 0.5, ga * 0.75);
    stk(c, A, ink, lw * 0.8, ga);
    stk(c, B, ink, lw * 1.15, ga);
    stk(c, Ac, acc, lw * 1.2, ga);
  }
  // scope: the state-by-state patchwork of what a hygienist may do; only Colorado and Oregon let them diagnose; the hygienist's mirror and scaler

  K.register('dentists', { id: 'quotes', label: 'Two quotes', draw: quotes });

  /* ======================= FORGETTING TAYLOR SWIFT ======================= */
  // arena: La Défense Arena from the back of the pit: steel truss, the giant screen of coloured era-boxes, a tiny figure among
  // billowing dancers, a sea of heads watching the screen, light-up wristbands rippling white (one stays dark), glitter coming down
  function arena(c, O) {
    const { a, ok, sc, p } = O;
    if (a < 0.01) return;
    const { U, d, lw, cx, cy, ga } = base(O, 1.5, 0.92);
    begin(c);
    c.globalAlpha = ga;
    const M = mk(cx, cy, U, 0),
      G = kit(c, O, M, U),
      ink = O.ink,
      acc = O.acc;
    const A = new Path2D(),
      B = new Path2D(),
      F = new Path2D(),
      Ac = new Path2D();
    // roof truss and the two tower trusses
    const tr = (P, u0, v0, u1, v1, n, vert) => {
      G.L(P, u0, v0, u1, vert ? v0 : v0, 4);
      if (vert) {
        G.L(P, u0, v0, u0, v1);
        G.L(P, u1, v0, u1, v1);
        for (let k = 0; k < n; k++) {
          const y0 = v0 + ((v1 - v0) * k) / n,
            y1 = v0 + ((v1 - v0) * (k + 1)) / n;
          G.L(F, u0, y0, u1, y1, 3);
          G.L(F, u0, y1, u1, y1, 3);
        }
      } else {
        G.L(P, u0, v1, u1, v1);
        for (let k = 0; k < n; k++) {
          const x0 = u0 + ((u1 - u0) * k) / n,
            x1 = u0 + ((u1 - u0) * (k + 1)) / n;
          G.L(F, x0, v0, (x0 + x1) / 2, v1, 3);
          G.L(F, (x0 + x1) / 2, v1, x1, v0, 3);
        }
      }
    };
    tr(B, -0.3, -1.0, 1.02, -0.94, 26, 0);
    tr(B, -0.2, -0.94, -0.13, -0.27, 14, 1);
    tr(B, 0.88, -0.94, 0.95, -0.27, 14, 1);
    // the screen: era boxes in different tones
    const S0 = -0.07,
      S1 = 0.83,
      T0 = -0.88,
      T1 = -0.42,
      scr = rect(S0, T0, S1, T1);
    G.Fi(scr, O.paper);
    G.Pl(B, scr, 1);
    G.Pl(A, rect(S0 + 0.015, T0 + 0.015, S1 - 0.015, T1 - 0.015), 1);
    const bw = (S1 - S0 - 0.06) / 4,
      bh = (T1 - T0 - 0.05) / 2,
      hs = Math.max(1.6, 2 * sc),
      Bx = new Path2D(),
      Bx2 = new Path2D();
    for (let r = 0; r < 2; r++)
      for (let k = 0; k < 4; k++) {
        const i = r * 4 + k,
          g = sm(a * 2.4 - R(i, 4) * 1.2),
          u = S0 + 0.03 + k * bw,
          v = T0 + 0.025 + r * bh,
          q = rect(u + 0.008, v + 0.008, u + bw - 0.008, v + bh - 0.008);
        G.Pl(A, q, 1);
        if (g < 0.05) continue;
        const P = i % 3 == 0 ? Ac : i % 3 == 1 ? Bx2 : F;
        G.H(P, q, (hs * (1.2 + R(i, 7) * 1.4)) / g, PI * (0.1 + R(i, 9) * 0.8));
        const fu = u + bw / 2,
          fv = v + bh * 0.62;
        G.E(Bx, fu, fv - bh * 0.28, bh * 0.08, bh * 0.09);
        G.Cv(
          Bx,
          [
            [fu - bh * 0.2, v + bh - 0.01],
            [fu - bh * 0.12, fv - bh * 0.12],
            [fu + bh * 0.12, fv - bh * 0.12],
            [fu + bh * 0.2, v + bh - 0.01],
          ],
          0,
          4,
        );
      }
    // stage, dancers in billowing bells, the tiny figure
    const sv = -0.3;
    G.Pl(
      B,
      [
        [-0.2, sv],
        [0.95, sv],
        [1.0, sv + 0.045],
        [-0.25, sv + 0.045],
      ],
      1,
    );
    G.H(
      F,
      [
        [-0.2, sv],
        [0.95, sv],
        [1.0, sv + 0.045],
        [-0.25, sv + 0.045],
      ],
      hs * 1.5,
      0,
    );
    for (let k = 0; k < 5; k++) {
      if (k == 2) continue;
      const u = 0.12 + k * 0.13 + 0.01 * Math.sin(d * 3 + k),
        bl = [
          [u - 0.045, sv],
          [u - 0.035, sv - 0.04],
          [u - 0.012, sv - 0.065],
          [u + 0.012, sv - 0.065],
          [u + 0.035, sv - 0.04],
          [u + 0.045, sv],
        ];
      G.Cv(A, bl, 0, 5);
      G.E(A, u, sv - 0.075, 0.008, 0.009);
    }
    const fu = 0.38;
    G.L(Ac, fu, sv, fu - 0.004, sv - 0.04, 2);
    G.L(Ac, fu, sv, fu + 0.006, sv - 0.04, 2);
    G.L(Ac, fu, sv - 0.04, fu, sv - 0.065, 2);
    G.E(Ac, fu, sv - 0.074, 0.008, 0.009);
    G.L(Ac, fu, sv - 0.058, fu + 0.02, sv - 0.075, 2);
    const gl = sm(a * 2 - 0.8);
    for (let k = 0; k < 8; k++) {
      const an = (k / 8) * TAU;
      G.L(
        Ac,
        fu + Math.cos(an) * 0.02,
        sv - 0.05 + Math.sin(an) * 0.02,
        fu + Math.cos(an) * 0.035 * gl,
        sv - 0.05 + Math.sin(an) * 0.035 * gl,
        2,
      );
    }
    c.globalAlpha = ga;
    stk(c, F, ink, lw * 0.45, ga * 0.7);
    stk(c, Bx2, O.acc2, lw * 0.6, ga * 0.8);
    stk(c, Bx, ink, lw * 0.6, ga * 0.8);
    stk(c, A, ink, lw * 0.8, ga);
    stk(c, B, ink, lw * 1.15, ga);
    stk(c, Ac, acc, lw * 0.75, ga);
    // the crowd, back rows first; wristbands ripple white across it, one stays dark
    const W = [new Path2D(), new Path2D(), new Path2D()],
      Dk = new Path2D(),
      NR = 7;
    for (let r = 0; r < NR; r++) {
      const t = r / (NR - 1),
        v = -0.2 + t * t * 0.55 + t * 0.5,
        hr = 0.016 + t * 0.034,
        n = Math.round(1.12 / (hr * 2.1)),
        H = new Path2D(),
        Hf = new Path2D();
      if (sm(a * 2.5 - (1 - t) * 0.8) < 0.02) continue;
      for (let j = 0; j < n; j++) {
        const u = -0.16 + (j + 0.5 + (r % 2) * 0.5) * (1.18 / n) + (R(j, r) - 0.5) * hr * 0.6,
          vv = v + (R(j, r + 9) - 0.5) * hr * 0.5;
        if (u > 1.02) continue;
        const sh = [
          [u - hr * 1.7, vv + hr * 2.2],
          [u - hr * 1.5, vv + hr * 1.1],
          [u - hr * 0.6, vv + hr * 0.85],
          [u + hr * 0.6, vv + hr * 0.85],
          [u + hr * 1.5, vv + hr * 1.1],
          [u + hr * 1.7, vv + hr * 2.2],
        ];
        G.Fi(sh, O.paper);
        G.Cv(H, sh, 0, 3);
        G.FE(u, vv, hr * 0.85, hr, O.paper);
        G.E(H, u, vv, hr * 0.85, hr);
        if (t > 0.3)
          G.Cv(
            Hf,
            [
              [u - hr * 0.7, vv - hr * 0.2],
              [u - hr * 0.3, vv - hr * 0.75],
              [u + hr * 0.4, vv - hr * 0.7],
              [u + hr * 0.75, vv],
            ],
            0,
            3,
          );
        if (R(j, r + 20) < 0.55) {
          const s = R(j, r + 21) < 0.5 ? -1 : 1,
            wx = u + s * hr * 1.2,
            wy = vv - hr * 1.8;
          G.Cv(
            H,
            [
              [u + s * hr * 1.3, vv + hr * 1.05],
              [u + s * hr * 1.5, vv],
              [wx, wy],
            ],
            0,
            4,
          );
          const mine = r == NR - 1 && j == Math.floor(n * 0.55);
          const bx = M(wx, wy);
          if (!ok(bx[0], bx[1], hr * U * 0.3)) continue;
          if (mine) G.E(Dk, wx, wy, hr * 0.42, hr * 0.42);
          else {
            const I = 0.5 + 0.5 * Math.sin(wx * 11 - wy * 5 - p * 6.5);
            {
              const P = W[I > 0.7 ? 0 : I > 0.35 ? 1 : 2],
                rr = hr * U * 0.42;
              P.moveTo(bx[0] + rr, bx[1]);
              P.arc(bx[0], bx[1], rr, 0, TAU);
            }
          }
        }
      }
      stk(c, Hf, ink, lw * 0.45, ga * 0.7);
      stk(c, H, ink, lw * (0.6 + t * 0.5), ga);
    }
    const ws = sm(a * 2 - 0.9);
    c.fillStyle = acc;
    [1, 0.5, 0.12].forEach((al, k) => {
      c.globalAlpha = ga * ws * al;
      c.fill(W[k]);
    });
    c.globalAlpha = ga;
    stk(c, Dk, ink, lw, ga);
    // glitter drifting down like a swarm
    const Gt = new Path2D(),
      Gt2 = new Path2D();
    for (let k = 0; k < 70; k++) {
      if (R(k, 61) > a * 1.1) continue;
      const u = -0.25 + R(k, 62) * 1.25,
        v = -0.9 + ((R(k, 63) * 1.9 + p * 0.35 * (0.6 + R(k, 64))) % 1.9),
        s = 0.006 + R(k, 65) * 0.008,
        q = M(u, v);
      if (!ok(q[0], q[1], 4)) continue;
      const P = k % 3 ? Gt : Gt2,
        an = R(k, 66) * PI + p * 2;
      P.moveTo(q[0] + Math.cos(an) * s * U, q[1] + Math.sin(an) * s * U);
      P.lineTo(q[0] - Math.sin(an) * s * U * 0.5, q[1] + Math.cos(an) * s * U * 0.5);
      P.lineTo(q[0] - Math.cos(an) * s * U, q[1] - Math.sin(an) * s * U);
      P.lineTo(q[0] + Math.sin(an) * s * U * 0.5, q[1] - Math.cos(an) * s * U * 0.5);
      P.closePath();
    }
    c.globalAlpha = ga * 0.85;
    c.fillStyle = O.acc2;
    c.fill(Gt);
    c.fillStyle = acc;
    c.fill(Gt2);
    c.globalAlpha = ga;
  }
  // molar: walking out, the Arc de Triomphe glowing in the dark like a pulled molar; its piers run on as roots, the socket left below; glitter like flies

  // catacombs: the wall of stacked shinbones and skulls; one skull may be Robespierre's, no one knows which

  K.register('forgettingtaylor', { id: 'arena', label: 'The pit', draw: arena });

  /* ======================= DO THE REAL THING ======================= */
  // detour: the direct strike, a straight accent line into the target, against the long dotted detour through the fake alternatives:
  // printed business cards, colour-tabbed folders, a podcast headset, new trainers with the tag still on
  function detour(c, O) {
    const { a, ok, sc, p } = O;
    if (a < 0.01) return;
    const { U, d, lw, cx, cy, ga } = base(O, 1.5, 0.92);
    begin(c);
    c.globalAlpha = ga;
    const M = mk(cx, cy, U, 0),
      G = kit(c, O, M, U),
      ink = O.ink,
      acc = O.acc;
    const A = new Path2D(),
      B = new Path2D(),
      F = new Path2D(),
      Ac = new Path2D(),
      A2 = new Path2D();
    const S0 = [-0.18, 0.3],
      Tg = [0.72, 0.12];
    // the target
    for (let k = 0; k < 4; k++) {
      const r = 0.2 - k * 0.045;
      G.Fi(ellP(Tg[0], Tg[1], r, r, 0, 30), O.paper);
      G.E(k % 2 ? A : B, Tg[0], Tg[1], r, r);
    }
    G.FE(Tg[0], Tg[1], 0.03, 0.03, acc);
    G.H(
      F,
      ellP(Tg[0], Tg[1], 0.155, 0.155, 0, 30).concat(ellP(Tg[0], Tg[1], 0.11, 0.11, 0, 30).reverse()),
      Math.max(1.6, 2 * sc),
      PI * 0.25,
    );
    G.L(B, Tg[0] - 0.02, Tg[1] + 0.2, Tg[0] - 0.1, Tg[1] + 0.5);
    G.L(B, Tg[0] + 0.02, Tg[1] + 0.2, Tg[0] + 0.1, Tg[1] + 0.5);
    // the detour: a long wandering dotted path through the fake work, ending short of the target
    const path = cr(
      [
        S0,
        [-0.12, -0.05],
        [-0.06, -0.55],
        [0.2, -0.82],
        [0.48, -0.62],
        [0.62, -0.78],
        [0.9, -0.6],
        [0.86, -0.3],
        [0.98, 0.0],
        [0.96, 0.5],
        [0.62, 0.72],
        [0.3, 0.84],
        [0.1, 0.55],
        [0.3, 0.38],
        [0.42, 0.28],
      ],
      0,
      10,
    );
    const Dp = new Path2D(),
      fr = sm(a * 1.3);
    pl(Dp, mp(M, path), ok, 0, 4, fr);
    // the direct strike
    const st = sm(a * 1.8 - 0.6),
      E = [S0[0] + (Tg[0] - 0.21 - S0[0]) * st, S0[1] + (Tg[1] + 0.03 - S0[1]) * st];
    G.L(Ac, S0[0], S0[1], E[0], E[1], 4);
    if (st > 0.95) {
      const an = Math.atan2(Tg[1] - S0[1], Tg[0] - S0[0]);
      G.Fi(
        [
          [E[0] + Math.cos(an) * 0.06, E[1] + Math.sin(an) * 0.06],
          [E[0] + Math.cos(an + 2.5) * 0.04, E[1] + Math.sin(an + 2.5) * 0.04],
          [E[0] + Math.cos(an - 2.5) * 0.04, E[1] + Math.sin(an - 2.5) * 0.04],
        ],
        acc,
      );
    }
    G.FE(S0[0], S0[1], 0.022, 0.022, ink);
    // business cards: a fresh stack and one fanned off it
    const card = (u, v, rot, top) => {
      const Mc = mk(...M(u, v), U, rot),
        Gc = kit(c, O, Mc, U),
        q = rect(-0.09, -0.05, 0.09, 0.05);
      Gc.Fi(q, O.paper);
      Gc.Pl(B, q, 1);
      if (top) {
        Gc.L(A, -0.07, -0.02, 0.02, -0.02, 3);
        Gc.L(F, -0.07, 0.01, 0.05, 0.01, 3);
        Gc.L(F, -0.07, 0.025, 0.03, 0.025, 3);
        Gc.E(A, 0.055, -0.02, 0.012, 0.012);
      }
    };
    for (let k = 0; k < 5; k++) card(-0.07, -0.38 - k * 0.012, -0.08, k == 4);
    card(0.05, -0.47, 0.35, 1);
    // folders, fanned, each tab a different colour
    for (let k = 0; k < 3; k++) {
      const Mf = mk(...M(0.48, -0.7 + k * 0.035), U, -0.1 + k * 0.08),
        Gf = kit(c, O, Mf, U),
        q = rect(-0.13, -0.05, 0.13, 0.12),
        tb = rect(-0.11 + k * 0.08, -0.08, -0.03 + k * 0.08, -0.05);
      Gf.Fi(q, O.paper);
      Gf.Fi(tb, O.paper);
      Gf.Pl(B, q, 1);
      Gf.Pl(B, tb, 1);
      Gf.H(k == 0 ? Ac : k == 1 ? A2 : F, tb, Math.max(1.2, 1.5 * sc), 0);
    }
    // headphones: band and two cups
    {
      const hx = 0.92,
        hy = -0.42;
      G.Cv(
        B,
        [
          [hx - 0.08, hy + 0.06],
          [hx - 0.075, hy - 0.06],
          [hx, hy - 0.11],
          [hx + 0.075, hy - 0.06],
          [hx + 0.08, hy + 0.06],
        ],
        0,
        8,
      );
      G.Cv(
        A,
        [
          [hx - 0.065, hy + 0.05],
          [hx - 0.06, hy - 0.05],
          [hx, hy - 0.09],
          [hx + 0.06, hy - 0.05],
          [hx + 0.065, hy + 0.05],
        ],
        0,
        8,
      );
      for (const s of [-1, 1]) {
        G.Fi(ellP(hx + s * 0.08, hy + 0.08, 0.03, 0.045, 0, 16), O.paper);
        G.E(B, hx + s * 0.08, hy + 0.08, 0.03, 0.045);
        G.E(A, hx + s * 0.08, hy + 0.08, 0.018, 0.032);
      }
      G.Cv(
        F,
        [
          [hx + 0.08, hy + 0.125],
          [hx + 0.06, hy + 0.2],
          [hx - 0.02, hy + 0.24],
        ],
        0,
        6,
      );
    }
    // trainers with the price tag still attached
    {
      const Ms = mk(...M(0.62, 0.62), U, 0),
        Gs = kit(c, O, Ms, U),
        sh = [
          [-0.16, 0.05],
          [-0.165, -0.07],
          [-0.12, -0.085],
          [-0.07, -0.065],
          [-0.035, -0.115],
          [-0.005, -0.11],
          [0.06, -0.055],
          [0.15, -0.03],
          [0.19, 0.0],
          [0.19, 0.05],
        ];
      Gs.Fi(sh, O.paper);
      Gs.Cv(B, sh, 1, 2);
      Gs.L(A, -0.1, -0.075, -0.05, -0.075, 2);
      Gs.L(A, -0.16, 0.035, 0.18, 0.035, 3);
      for (let k = 0; k < 4; k++)
        Gs.L(A, -0.04 + k * 0.025, -0.08 + k * 0.008, -0.01 + k * 0.025, -0.09 + k * 0.008, 2);
      for (let k = 0; k < 8; k++) Gs.L(F, -0.14 + k * 0.04, 0.035, -0.15 + k * 0.04, 0.05, 2);
      Gs.Cv(
        F,
        [
          [0.05, -0.11],
          [0.08, -0.17],
          [0.13, -0.19],
        ],
        0,
        4,
      );
      const tq = [
        [0.13, -0.22],
        [0.22, -0.22],
        [0.22, -0.16],
        [0.13, -0.16],
        [0.115, -0.19],
      ];
      Gs.Fi(tq, O.paper);
      Gs.Pl(A, tq, 1);
      Gs.T('$', 0.175, -0.19, U * 0.045, ink, `${U * 0.045}px ${MONO}`);
    }
    G.T(
      'the real thing',
      (S0[0] + Tg[0]) / 2 - 0.04,
      (S0[1] + Tg[1]) / 2 + 0.06,
      U * 0.048,
      acc,
      `italic ${U * 0.048}px ${O.C.meta}`,
      'center',
      Math.atan2(Tg[1] - S0[1], Tg[0] - S0[0]),
    );
    c.save();
    c.setLineDash([1.5 * sc, 4 * sc]);
    c.lineDashOffset = -p * 30 * sc;
    stk(c, Dp, ink, lw * 1.3, ga);
    c.restore();
    c.globalAlpha = ga;
    stk(c, F, ink, lw * 0.45, ga * 0.75);
    stk(c, A2, O.acc2, lw * 0.6, ga);
    stk(c, A, ink, lw * 0.8, ga);
    stk(c, B, ink, lw * 1.15, ga);
    stk(c, Ac, acc, lw * 2.2, ga);
  }
  // lines: the transfer study; practice at telling apart vertical lines improved vertical, and did nothing for horizontal

  // remake: one pixel-art sprite drawn over and over, each try finer than the last, the last one in the accent (Barone redid his art dozens of times)

  K.register('realthing', { id: 'detour', label: 'The detour', draw: detour });

  /* ======================= THE COLORS OF HER COAT ======================= */
  // lapis: the ultramarine road, from Florence ~4,000 miles to the Sar-i-Sang mines in Badakhshan, 7,000 ft up; the stone, ground to blue
  function lapis(c, O) {
    const { a, ok, sc, p } = O;
    if (a < 0.01) return;
    const { U, d, lw, cx, cy, ga } = base(O, 1.5, 0.92);
    begin(c);
    c.globalAlpha = ga;
    const M = mk(cx, cy, U, 0),
      G = kit(c, O, M, U),
      ink = O.ink,
      acc = O.acc;
    const A = new Path2D(),
      B = new Path2D(),
      F = new Path2D(),
      Ac = new Path2D(),
      AcF = new Path2D(),
      Au = new Path2D();
    const fr = rect(-0.28, -0.96, 0.96, 0.06);
    G.Fi(fr, O.paper);
    G.Pl(B, fr, 1);
    G.Pl(A, rect(-0.25, -0.93, 0.93, 0.03), 1);
    // seas: the Mediterranean, the Black Sea, the Caspian, the Gulf
    const sea = (pts) => {
      const q = cr(pts, 1, 6);
      G.Cv(A, pts, 1, 6);
      G.H(F, q, Math.max(2.4, 3 * sc), 0);
    };
    sea([
      [-0.24, -0.38],
      [-0.1, -0.46],
      [0.0, -0.42],
      [0.08, -0.52],
      [0.18, -0.47],
      [0.3, -0.44],
      [0.36, -0.36],
      [0.28, -0.3],
      [0.12, -0.33],
      [0.0, -0.28],
      [-0.12, -0.32],
      [-0.24, -0.3],
    ]);
    sea([
      [0.2, -0.7],
      [0.32, -0.74],
      [0.4, -0.68],
      [0.34, -0.62],
      [0.22, -0.63],
    ]);
    sea([
      [0.52, -0.76],
      [0.58, -0.74],
      [0.6, -0.62],
      [0.57, -0.5],
      [0.52, -0.56],
      [0.5, -0.68],
    ]);
    sea([
      [0.5, -0.28],
      [0.6, -0.32],
      [0.68, -0.22],
      [0.62, -0.18],
      [0.54, -0.2],
    ]);
    // mountains toward the mines
    for (let k = 0; k < 11; k++) {
      const u = 0.56 + k * 0.036 + R(k, 3) * 0.01,
        v = -0.42 - k * 0.016 + R(k, 4) * 0.04,
        h = 0.05 + R(k, 5) * 0.03,
        w = h * 0.9;
      G.Pl(
        B,
        [
          [u - w, v],
          [u, v - h],
          [u + w, v],
        ],
        0,
      );
      G.H(
        F,
        [
          [u, v - h],
          [u + w, v],
          [u + w * 0.2, v],
        ],
        Math.max(1.3, 1.6 * sc),
        PI * 0.35,
      );
    }
    // Florence and Sar-i-Sang
    const Fl = [-0.16, -0.6],
      Sg = [0.86, -0.66];
    {
      const q = M(...Fl),
        r = U * 0.022;
      const st = [];
      for (let k = 0; k < 10; k++) {
        const an = -PI / 2 + (k * PI) / 5,
          rr = k % 2 ? r * 0.45 : r;
        st.push([q[0] + Math.cos(an) * rr, q[1] + Math.sin(an) * rr]);
      }
      if (ok(q[0], q[1], r)) fillP(c, st, ink);
    }
    G.T('Firenze', Fl[0], Fl[1] + 0.07, U * 0.042, ink, `italic ${U * 0.042}px ${O.C.meta}`);
    const dm = [
      [Sg[0], Sg[1] - 0.035],
      [Sg[0] + 0.025, Sg[1]],
      [Sg[0], Sg[1] + 0.035],
      [Sg[0] - 0.025, Sg[1]],
    ];
    G.Fi(dm, acc);
    G.Pl(Ac, dm, 1);
    G.T('Sar-i-Sang', Sg[0] - 0.04, Sg[1] - 0.14, U * 0.042, ink, `italic ${U * 0.042}px ${O.C.meta}`);
    G.T('7,000 ft', Sg[0] - 0.04, Sg[1] - 0.085, U * 0.036, O.ink2, `${U * 0.036}px ${MONO}`);
    // the route, drawn on as the entry arrives
    const rt = cr(
        [
          Fl,
          [-0.02, -0.58],
          [0.12, -0.36],
          [0.38, -0.4],
          [0.48, -0.44],
          [0.66, -0.54],
          [Sg[0] - 0.04, Sg[1] + 0.01],
        ],
        0,
        10,
      ),
      Rt = new Path2D();
    pl(Rt, mp(M, rt), ok, 0, 4, sm(a * 1.5 - 0.2));
    G.T('≈ 4,000 miles', 0.2, -0.18, U * 0.044, acc, `italic ${U * 0.044}px ${O.C.meta}`);
    // compass
    {
      const q = [-0.16, -0.12],
        r = 0.05;
      G.E(A, q[0], q[1], r, r);
      G.Fi(
        [
          [q[0], q[1] - r * 1.5],
          [q[0] + r * 0.3, q[1]],
          [q[0], q[1] + r * 0.4],
          [q[0] - r * 0.3, q[1]],
        ],
        ink,
      );
      G.T('N', q[0], q[1] - r * 1.9, U * 0.032, ink, `${U * 0.032}px ${MONO}`);
    }
    // the stone: a faceted chunk, deep blue with gold pyrite flecks and pale veins
    const sg = sm(a * 1.8 - 0.5),
      Ms = mk(...M(0.12, 0.42 + (1 - sg) * 0.05), U, 0.1 * d),
      Gs = kit(c, O, Ms, U),
      stn = [
        [-0.2, 0.02],
        [-0.14, -0.12],
        [-0.02, -0.17],
        [0.12, -0.13],
        [0.2, -0.02],
        [0.15, 0.1],
        [0.02, 0.15],
        [-0.12, 0.12],
      ];
    if (sg > 0.01) {
      c.globalAlpha = ga * sg;
      Gs.Fi(stn, O.paper);
      Gs.Pl(B, stn, 1);
      Gs.H(AcF, stn, Math.max(1.3, 1.6 * sc), PI * 0.2);
      Gs.H(AcF, stn, Math.max(1.8, 2.2 * sc), -PI * 0.3);
      for (const [p0, p1] of [
        [
          [-0.14, -0.12],
          [-0.04, -0.02],
        ],
        [
          [-0.04, -0.02],
          [0.12, -0.13],
        ],
        [
          [-0.04, -0.02],
          [0.02, 0.15],
        ],
        [
          [-0.04, -0.02],
          [-0.2, 0.02],
        ],
      ])
        Gs.L(B, ...p0, ...p1);
      Gs.Cv(
        F,
        [
          [-0.15, 0.06],
          [-0.05, 0.04],
          [0.06, 0.08],
          [0.13, 0.05],
        ],
        0,
        5,
      );
      for (let k = 0; k < 9; k++) {
        const u = -0.14 + R(k, 21) * 0.28,
          v = -0.1 + R(k, 22) * 0.2;
        Gs.Fi(
          [
            [u, v - 0.012],
            [u + 0.009, v],
            [u, v + 0.012],
            [u - 0.009, v],
          ],
          O.acc2,
        );
      }
    }
    // mortar and pestle, the powder in the bowl
    const mg = sm(a * 1.8 - 0.7);
    if (mg > 0.01) {
      c.globalAlpha = ga * mg;
      const mx = 0.62,
        my = 0.5;
      const bw = [[mx - 0.17, my - 0.06]]
        .concat(
          ellP(mx, my - 0.06, 0.17, 0.16, 0, 20, PI, 0)
            .map((q) => [q[0], q[1] + 0])
            .reverse()
            .slice(0),
        )
        .concat([[mx + 0.17, my - 0.06]]);
      const bowl = ellP(mx, my - 0.06, 0.17, 0.17, 0, 24, 0, PI);
      G.Fi(bowl, O.paper);
      G.Pl(B, bowl, 0);
      G.E(B, mx, my - 0.06, 0.17, 0.04);
      G.H(F, bowl.slice(12), Math.max(1.6, 2 * sc), PI * 0.5);
      G.Pl(
        B,
        [
          [mx - 0.08, my + 0.12],
          [mx - 0.1, my + 0.16],
          [mx + 0.1, my + 0.16],
          [mx + 0.08, my + 0.12],
        ],
        0,
      );
      G.E(AcF, mx, my - 0.06, 0.12, 0.025);
      G.H(AcF, ellP(mx, my - 0.06, 0.12, 0.025, 0, 16), Math.max(1, 1.2 * sc), 0);
      const ps = [
        [mx + 0.04, my - 0.07],
        [mx + 0.22, my - 0.34],
      ];
      G.L(B, ps[0][0] - 0.018, ps[0][1], ps[1][0] - 0.022, ps[1][1], 4);
      G.L(B, ps[0][0] + 0.018, ps[0][1] + 0.01, ps[1][0] + 0.018, ps[1][1] + 0.01, 4);
      G.E(B, ps[0][0], ps[0][1] + 0.005, 0.022, 0.012);
      G.E(A, ps[1][0] - 0.002, ps[1][1] + 0.005, 0.02, 0.01);
      for (let k = 0; k < 18; k++) {
        const u = mx + 0.2 + R(k, 31) * 0.14,
          v = my + 0.15 - R(k, 32) * R(k, 33) * 0.06,
          q = M(u, v);
        if (ok(q[0], q[1], 2)) {
          AcF.moveTo(q[0] + sc, q[1]);
          AcF.arc(q[0], q[1], sc * (0.6 + R(k, 34)), 0, TAU);
        }
      }
      G.T('×10 the stone', mx + 0.06, my + 0.25, U * 0.042, O.ink2, `italic ${U * 0.042}px ${O.C.meta}`);
    }
    c.globalAlpha = ga;
    stk(c, F, ink, lw * 0.45, ga * 0.7);
    stk(c, A, ink, lw * 0.8, ga);
    stk(c, B, ink, lw * 1.1, ga);
    stk(c, AcF, acc, lw * 0.7, ga);
    stk(c, Ac, acc, lw, ga);
    c.save();
    c.setLineDash([4 * sc, 3 * sc]);
    c.lineDashOffset = -p * 20 * sc;
    stk(c, Rt, acc, lw * 1.5, ga);
    c.restore();
  }
  // mantle: an arched gilt panel after Lippi's Madonna and Child; the only ultramarine is her mantle, the halos are gold leaf (figures faceless)

  // sunsets: Chesterton's remedy, a ledger of sunsets in which the thousandth is drawn as bright as the first

  K.register('colorsofhercoat', { id: 'lapis', label: 'Lapis road', draw: lapis });

  /* ======================= THE THIRD CHAIR ======================= */
  // a library chair in profile at (u,v) (feet), size s, facing dir (+1 right)
  const chS = (G, P, F, u, v, s, dir, sc) => {
    const X = (x, y) => [u + x * s * dir, v + y * s];
    const L = (a, b, st) => G.L(P, ...X(...a), ...X(...b), st || 4);
    G.Cv(P, [X(-0.15, 0), X(-0.14, -0.27), X(-0.17, -0.5), X(-0.2, -0.76)], 0, 6);
    G.Cv(P, [X(-0.11, -0.27), X(-0.12, -0.5), X(-0.15, -0.74)], 0, 6);
    L([-0.2, -0.76], [-0.15, -0.74]);
    L([0.13, 0], [0.12, -0.27]);
    const seat = [X(-0.17, -0.27), X(0.16, -0.27), X(0.16, -0.31), X(-0.17, -0.31)];
    G.Pl(P, seat, 1);
    G.H(F, seat, Math.max(1.4, 1.7 * sc), 0);
    L([-0.145, -0.1], [0.125, -0.1]);
    for (const y of [-0.5, -0.62]) L([-0.165, y], [-0.115, y]);
  };
  // the chair seen from behind, square on
  const chB = (G, P, F, u, v, s, sc) => {
    const X = (x, y) => [u + x * s, v + y * s];
    const L = (a, b) => G.L(P, ...X(...a), ...X(...b), 4);
    for (const x of [-0.15, 0.15]) L([x, 0], [x * 0.95, -0.78]);
    for (const x of [-0.12, 0.12]) L([x, -0.02], [x, -0.29]);
    const seat = [X(-0.17, -0.29), X(0.17, -0.29), X(0.15, -0.33), X(-0.15, -0.33)];
    G.Pl(P, seat, 1);
    L([-0.15, -0.76], [0.15, -0.76]);
    L([-0.145, -0.66], [0.145, -0.66]);
    for (const x of [-0.06, 0, 0.06]) L([x, -0.34], [x, -0.65]);
    L([-0.15, -0.12], [0.15, -0.12]);
  };
  // chairs: the empty library at night under the lit stacks; his old chair at the desk as a dotted ghost with its notebook, the chair he pulled
  // out beside it, his groceries on the floor, and behind him the third chair, in the accent
  function chairs(c, O) {
    const { a, ok, sc, p } = O;
    if (a < 0.01) return;
    const { U, d, lw, cx, cy, ga } = base(O, 1.5, 0.92);
    begin(c);
    c.globalAlpha = ga;
    const M = mk(cx, cy, U, 0),
      G = kit(c, O, M, U),
      ink = O.ink,
      acc = O.acc;
    const A = new Path2D(),
      B = new Path2D(),
      F = new Path2D(),
      Gh = new Path2D(),
      Ac = new Path2D(),
      AcF = new Path2D(),
      Lt = new Path2D();
    const fl = 0.66,
      sh0 = -0.96,
      sh1 = -0.08,
      su0 = -0.28,
      su1 = 1.0;
    // the stacks along the back wall: three shelves of spines, a lamp over each bay coming on as the entry arrives
    G.L(B, su0, sh1, su1, sh1);
    for (let r = 0; r < 3; r++) {
      const vb = sh0 + 0.12 + r * 0.28;
      G.L(B, su0, vb + 0.24, su1, vb + 0.24);
      let u = su0 + 0.01,
        k = r * 100;
      while (u < su1 - 0.03) {
        const wd = 0.018 + R(k, 1) * 0.022,
          ht = 0.15 + R(k, 2) * 0.07,
          lean = R(k, 3) < 0.07;
        if (R(k, 4) < 0.06) {
          u += wd * 1.5;
          k++;
          continue;
        }
        if (lean) {
          G.Pl(
            A,
            [
              [u, vb + 0.24],
              [u + ht * 0.45, vb + 0.24 - ht * 0.9],
              [u + ht * 0.45 + wd, vb + 0.24 - ht * 0.9 + wd * 0.3],
              [u + wd, vb + 0.24],
            ],
            0,
          );
          u += ht * 0.45 + wd * 1.6;
        } else {
          const q = rect(u, vb + 0.24 - ht, u + wd, vb + 0.24);
          G.Pl(A, q, 1);
          if (R(k, 5) < 0.35) G.H(F, q, Math.max(1.4, 1.7 * sc), PI * 0.5);
          if (R(k, 6) < 0.4) G.L(F, u, vb + 0.24 - ht + 0.03, u + wd, vb + 0.24 - ht + 0.03, 2);
          u += wd + 0.004;
        }
        k++;
      }
    }
    for (let k = 0; k < 4; k++) {
      const u = su0 + 0.1 + k * 0.33,
        lit = sm(a * 3 - k * 0.45);
      G.L(A, u, sh0 - 0.06, u, sh0 - 0.02, 2);
      G.Pl(
        A,
        [
          [u - 0.04, sh0 - 0.02],
          [u + 0.04, sh0 - 0.02],
          [u + 0.025, sh0 - 0.05],
          [u - 0.025, sh0 - 0.05],
        ],
        1,
      );
      if (lit > 0.02) {
        for (let j = 0; j < 7; j++) {
          const t = (j + 0.5) / 7,
            x = u - 0.04 + 0.08 * t;
          G.L(Lt, x, sh0 - 0.0, u + (t - 0.5) * 0.36, sh0 + 0.12 + lit * 0.12, 4);
        }
      }
    }
    stk(c, F, ink, lw * 0.45, ga * 0.7);
    stk(c, A, ink, lw * 0.7, ga);
    stk(c, B, ink, lw * 1.1, ga);
    stk(c, Lt, O.acc2, lw * 0.6, ga * 0.7);
    const A2 = new Path2D(),
      B2 = new Path2D(),
      F2 = new Path2D();
    // floor
    G.L(B2, su0, fl, su1, fl);
    for (let u = su0 + 0.02; u < su1; u += 0.06) G.L(F2, u, fl + 0.012, u - 0.035, fl + 0.05, 3);
    // the reading desk, in front of the stacks
    const tt = 0.16,
      top = rect(-0.2, tt, 0.62, tt + 0.035);
    G.Fi(top, O.paper);
    G.Pl(B2, top, 1);
    G.H(F2, top, Math.max(1.5, 1.8 * sc), 0);
    for (const u of [-0.17, 0.59]) G.Pl(B2, rect(u - 0.012, tt + 0.035, u + 0.012, fl), 1);
    G.L(A2, -0.17, 0.5, 0.59, 0.5);
    // his old seat, pushed in at the desk: a ghost in dotted line, the notebook still open in front of it
    chB(G, Gh, Gh, 0.12, fl - 0.02, 0.6, sc);
    G.Pl(
      Gh,
      [
        [0.04, tt],
        [0.07, tt - 0.025],
        [0.13, tt - 0.025],
        [0.12, tt],
      ],
      1,
    );
    G.Pl(
      Gh,
      [
        [0.12, tt],
        [0.13, tt - 0.025],
        [0.19, tt - 0.025],
        [0.2, tt],
      ],
      1,
    );
    // the chair he pulled out beside it, turned toward the old seat
    const pc = [0.44, fl + 0.05];
    chS(G, B2, F2, pc[0], pc[1], 0.66, -1, sc);
    // his groceries on the floor: a bag with handles, a loaf and a bottle in it
    {
      const bx = 0.62,
        by = fl + 0.07,
        bq = [
          [bx - 0.07, by],
          [bx + 0.07, by],
          [bx + 0.08, by - 0.16],
          [bx - 0.08, by - 0.16],
        ];
      G.Fi(bq, O.paper);
      G.E(A2, bx - 0.02, by - 0.18, 0.045, 0.03, -0.3, PI, TAU);
      G.L(A2, bx + 0.035, by - 0.16, bx + 0.04, by - 0.26, 3);
      G.L(A2, bx + 0.055, by - 0.16, bx + 0.055, by - 0.26, 3);
      G.Pl(A2, rect(bx + 0.037, by - 0.29, bx + 0.053, by - 0.26), 1);
      G.Fi(bq, O.paper);
      G.Pl(B2, bq, 1);
      G.Cv(
        A2,
        [
          [bx - 0.05, by - 0.16],
          [bx - 0.045, by - 0.24],
          [bx - 0.02, by - 0.24],
          [bx - 0.015, by - 0.16],
        ],
        0,
        4,
      );
      G.Cv(
        A2,
        [
          [bx + 0.015, by - 0.16],
          [bx + 0.02, by - 0.24],
          [bx + 0.045, by - 0.24],
          [bx + 0.05, by - 0.16],
        ],
        0,
        4,
      );
      G.H(F2, bq, Math.max(2.2, 2.8 * sc), PI * 0.5, 0.5, 4);
    }
    stk(c, F2, ink, lw * 0.45, ga * 0.7);
    stk(c, A2, ink, lw * 0.8, ga);
    stk(c, B2, ink, lw * 1.15, ga);
    c.save();
    c.setLineDash([2 * sc, 3 * sc]);
    stk(c, Gh, ink, lw * 1.2, ga * 0.85);
    c.restore();
    c.globalAlpha = ga;
    // behind him: the third chair, nearer to us, square on, in the accent; it fades in last
    const t3 = sm(a * 2.2 - 1.1);
    if (t3 > 0.01) {
      chB(G, Ac, AcF, 0.86, fl + 0.13, 0.8, sc);
      stk(c, Ac, acc, lw * 1.5, ga * t3);
    }
  }
  // stacks: letting himself in after closing; a night view down the aisle as the lights come on bay by bay; the card reader by the
  // door that opens with a social-security card; at the end of the aisle the desk with its two chairs, and the third

  K.register('thirdchair', { id: 'chairs', label: 'Three chairs', draw: chairs });

})();
