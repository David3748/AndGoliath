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
  const clipPoly = (c, pts, fn) => {
    c.save();
    c.beginPath();
    pts.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    c.closePath();
    c.clip();
    fn();
    c.restore();
  };
  const alphaFill = (c, pts, col, al) => {
    if (!col || al <= 0.001) return;
    c.save();
    c.globalAlpha *= al;
    fillP(c, pts, col);
    c.restore();
  };
  // subtle quadratic curve between A and B bowed by offset off along normal
  const quadPts = (A, B, off, n = 10) => {
    const dx = B[0] - A[0],
      dy = B[1] - A[1],
      L = Math.hypot(dx, dy) || 1,
      mx = (A[0] + B[0]) * 0.5 - (dy / L) * off,
      my = (A[1] + B[1]) * 0.5 + (dx / L) * off,
      o = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n,
        mt = 1 - t;
      o.push([mt * mt * A[0] + 2 * mt * t * mx + t * t * B[0], mt * mt * A[1] + 2 * mt * t * my + t * t * B[1]]);
    }
    return o;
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
    c.save();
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
      Dv = new Path2D(),
      W = new Path2D(),
      X = new Path2D(),
      Xc = new Path2D(),
      Fr = new Path2D(),
      Sh = new Path2D();
    // viewer box thickness / cast shadow (right + bottom edge bevel)
    const boxSide = [
      [0.5, -0.98],
      [0.532, -0.955],
      [0.532, 0.524],
      [-0.272, 0.524],
      [-0.3, 0.5],
      [0.5, 0.5],
    ];
    G.Fi(boxSide, O.paper);
    G.H(Sh, boxSide, Math.max(1.4, 1.7 * sc), -PI * 0.25);
    G.Pl(A, boxSide, 1);
    G.L(A, 0.5, 0.5, 0.532, 0.524, 3);
    // the viewer box on the wall
    const bx = rect(-0.3, -0.98, 0.5, 0.5);
    G.Fi(bx, O.paper);
    G.Pl(B, bx, 1);
    G.Pl(A, rect(-0.272, -0.952, 0.472, 0.472), 1);
    // subtle bezel corner screws and lower-right power switch
    for (const [su, sv] of [
      [-0.285, -0.966],
      [0.486, -0.966],
      [-0.285, 0.486],
      [0.486, 0.486],
    ]) {
      G.E(A, su, sv, 0.008, 0.008);
      G.L(F, su - 0.005, sv - 0.003, su + 0.005, sv + 0.003, 1);
    }
    G.Fi(rect(0.33, 0.48, 0.42, 0.506), O.paper);
    G.Pl(A, rect(0.33, 0.48, 0.42, 0.506), 1);
    G.L(B, 0.355, 0.493, 0.395, 0.493, 2);
    G.L(A, -0.23, 0.425, 0.43, 0.425, 4);
    // the film, dark: layered cross-hatching with natural perimeter vignetting
    const film = rect(-0.23, -0.86, 0.43, 0.4);
    clipPoly(c, mp(M, film), () => {
      G.H(D, film, Math.max(1.5, 1.85 * sc), PI * 0.5);
      G.H(D, film, Math.max(1.9, 2.4 * sc), PI * 0.25);
      // darker vignetted perimeter bands so the glowing center reads as backlit film
      G.H(Dv, rect(-0.23, -0.86, 0.43, -0.75), Math.max(1.9, 2.2 * sc), -PI * 0.22);
      G.H(Dv, rect(-0.23, 0.31, 0.43, 0.4), Math.max(1.9, 2.2 * sc), -PI * 0.22);
      G.H(Dv, rect(-0.23, -0.75, -0.17, 0.31), Math.max(2.1, 2.4 * sc), -PI * 0.22);
      G.H(Dv, rect(0.36, -0.75, 0.43, 0.31), Math.max(2.1, 2.4 * sc), -PI * 0.22);
      stk(c, D, ink, lw * 0.52, ga * 0.72);
      stk(c, Dv, ink, lw * 0.45, ga * 0.4);
      // soft tissue of thigh, stifle, crus, hock, and paw: translucent radiographic density
      const tissue = cr(
        [
          [-0.21, -0.72],
          [-0.02, -0.82],
          [0.26, -0.68],
          [0.36, -0.45],
          [0.34, -0.22],
          [0.23, -0.06],
          [0.09, 0.08],
          [0.01, 0.21],
          [0.08, 0.31],
          [0.2, 0.35],
          [0.18, 0.39],
          [0.0, 0.38],
          [-0.14, 0.26],
          [-0.2, 0.13],
          [-0.13, 0.02],
          [-0.16, -0.18],
          [-0.22, -0.46],
        ],
        1,
        7,
      );
      alphaFill(c, mp(M, tissue), O.paper, 0.42);
      G.Pl(W, tissue, 1);
      stk(c, W, O.paper, lw * 1.15, ga * 0.85);
      // subtle outline echo of muscle boundary
      stk(c, W, ink, lw * 0.3, ga * 0.35);
      c.globalAlpha = ga;

      // crisp bone helper: paper fill + dark outline + inner cortical lines
      const put = (q, P = X) => {
        G.Fi(q, O.paper);
        G.Pl(P, q, 1);
      };
      // subtle trabecular cross-hatch at a bone head/epiphysis
      const trab = (u, v, rx, ry, rot = 0) => {
        const ep = ellP(u, v, rx, ry, rot, 14);
        G.H(Xc, ep, Math.max(1.3, 1.55 * sc), 0.65, 0.7, 3);
        G.H(Xc, ep, Math.max(1.6, 1.9 * sc), -0.85, 0.5, 9);
      };
      // pelvis: iliac wing, narrow body, acetabulum cup, ischial tuberosity
      const pelvis = cr(
        [
          [-0.21, -0.78],
          [-0.08, -0.82],
          [0.06, -0.74],
          [0.14, -0.64],
          [0.22, -0.62],
          [0.3, -0.53],
          [0.27, -0.48],
          [0.15, -0.51],
          [0.06, -0.5],
          [-0.03, -0.55],
          [-0.12, -0.65],
          [-0.21, -0.69],
        ],
        1,
        5,
      );
      put(pelvis);
      // obturator foramen (dark opening inside pelvis)
      const obt = ellP(0.16, -0.56, 0.032, 0.017, -0.35, 14);
      alphaFill(c, mp(M, obt), ink, 0.25);
      G.Pl(Xc, obt, 1);
      G.Pl(X, obt, 1);
      // acetabulum shadow rim cupping femoral head
      G.E(F, 0.045, -0.57, 0.062, 0.058, -0.2, PI * 0.85, PI * 2.15);

      const H0 = [0.04, -0.565],
        P1 = [0.21, -0.235],
        K0 = [0.075, -0.055],
        P2 = [0.245, -0.415];
      // soft accent glow right behind the overriding fracture site
      alphaFill(c, mp(M, ellP(0.222, -0.33, 0.095, 0.125, -0.15, 22)), acc, 0.16);

      // tibia & fibula (properly joined from stifle down to hock)
      const tib = [
        [0.035, -0.055],
        [0.098, -0.045],
        [0.105, -0.012],
        [0.088, 0.025],
        [0.032, 0.098],
        [-0.035, 0.178],
        [-0.065, 0.222],
        [-0.092, 0.232],
        [-0.122, 0.216],
        [-0.122, 0.19],
        [-0.095, 0.162],
        [-0.022, 0.072],
        [0.022, -0.012],
      ];
      put(tib);
      G.L(F, 0.055, -0.005, -0.078, 0.192, 3);
      G.L(F, 0.072, 0.006, -0.062, 0.205, 3);
      trab(0.068, -0.028, 0.028, 0.02, 0.2);
      // slender curved fibula connected at lateral tibial head down to malleolus
      const fib = [
        [0.012, -0.01],
        [-0.058, 0.088],
        [-0.118, 0.195],
      ];
      G.Cv(X, fib, 0, 6);
      G.FE(0.014, -0.012, 0.012, 0.01, O.paper);
      G.E(X, 0.014, -0.012, 0.012, 0.01);

      // hock (calcaneus tuber spur + tarsal blocks)
      put(bone([-0.105, 0.21], [-0.188, 0.135], 0.034, 0.032, 0.022));
      trab(-0.178, 0.145, 0.02, 0.016, -0.6);
      put(ellP(-0.092, 0.242, 0.028, 0.02, 0.35, 12));
      put(ellP(-0.058, 0.268, 0.026, 0.018, 0.45, 12));

      // paw: three tapering metatarsals + phalanges + claw tips
      const toes = [
        [
          [-0.055, 0.262],
          [-0.005, 0.335],
          [0.065, 0.35],
          [0.125, 0.352],
        ],
        [
          [-0.072, 0.278],
          [-0.02, 0.35],
          [0.052, 0.366],
          [0.115, 0.372],
        ],
        [
          [-0.085, 0.292],
          [-0.038, 0.36],
          [0.032, 0.376],
          [0.09, 0.384],
        ],
      ];
      for (const [m0, m1, ph, clw] of toes) {
        put(bone(m0, m1, 0.015, 0.013, 0.01));
        put(bone(m1, ph, 0.012, 0.01, 0.008));
        put(bone(ph, clw, 0.009, 0.006, 0.006));
      }

      // distal femur fragment (crossing up-right to jagged break at P2)
      const femD = bone(K0, P2, 0.058, 0.036, 0.031, 2);
      // sharpen splintered spike at P2
      const dSpk = femD.slice();
      dSpk[4] = [P2[0] + 0.032, P2[1] - 0.024];
      dSpk[5] = [P2[0] - 0.012, P2[1] + 0.018];
      dSpk[6] = [P2[0] - 0.018, P2[1] - 0.042];
      put(dSpk);
      trab(K0[0] + 0.005, K0[1] - 0.002, 0.04, 0.032, -0.35);

      // proximal femur fragment (head + trochanter + overriding shaft down to P1)
      const femP = bone(H0, P1, 0.052, 0.036, 0.031, 2);
      const pSpk = femP.slice();
      pSpk[4] = [P1[0] + 0.028, P1[1] + 0.024];
      pSpk[5] = [P1[0] + 0.004, P1[1] - 0.026];
      pSpk[6] = [P1[0] - 0.024, P1[1] + 0.032];
      put(pSpk);
      // femoral neck, head seated cleanly in acetabulum, greater trochanter
      put(ellP(0.01, -0.605, 0.035, 0.046, -0.55, 16));
      put(ellP(0.052, -0.562, 0.046, 0.045, 0, 20));
      trab(0.052, -0.562, 0.032, 0.03, 0);
      // articular joint curve inside femoral head
      G.E(F, 0.052, -0.562, 0.03, 0.028, 0.2, 0.2, 2.2);

      // patella (kneecap) seated properly in front of the stifle groove
      put(ellP(0.142, -0.095, 0.02, 0.03, 0.35, 16));

      // crisp double-walled cortical bone lines & faint marrow channel inside both femur fragments
      for (const [S, E] of [
        [H0, P1],
        [K0, P2],
      ]) {
        const dx = E[0] - S[0],
          dy = E[1] - S[1],
          L = Math.hypot(dx, dy),
          nx = (-dy / L) * 0.016,
          ny = (dx / L) * 0.016;
        const m0 = [S[0] + dx * 0.24 + nx * 0.65, S[1] + dy * 0.24 + ny * 0.65],
          m1 = [S[0] + dx * 0.88 + nx * 0.65, S[1] + dy * 0.88 + ny * 0.65],
          m2 = [S[0] + dx * 0.88 - nx * 0.65, S[1] + dy * 0.88 - ny * 0.65],
          m3 = [S[0] + dx * 0.24 - nx * 0.65, S[1] + dy * 0.24 - ny * 0.65];
        alphaFill(c, mp(M, [m0, m1, m2, m3]), ink, 0.09);
        for (const s of [1, -1])
          G.L(
            F,
            S[0] + dx * 0.22 + nx * s,
            S[1] + dy * 0.22 + ny * s,
            S[0] + dx * 0.87 + nx * s,
            S[1] + dy * 0.87 + ny * s,
            3,
          );
      }

      // focused fracture highlight strictly on the splintered jagged broken ends + subtle surgical bracket ticks
      G.Pl(Fr, pSpk.slice(3, 8), 0);
      G.Pl(Fr, dSpk.slice(3, 8), 0);
      G.L(Fr, 0.295, -0.435, 0.312, -0.425, 2);
      G.L(Fr, 0.312, -0.425, 0.312, -0.225, 3);
      G.L(Fr, 0.312, -0.225, 0.295, -0.215, 2);
      G.L(Fr, 0.312, -0.325, 0.33, -0.325, 2);

      // lead L marker card with crisp beveled double border
      G.Fi(rect(0.325, -0.825, 0.405, -0.735), O.paper);
      G.Pl(X, rect(0.325, -0.825, 0.405, -0.735), 1);
      G.Pl(F, rect(0.334, -0.816, 0.396, -0.744), 1);
      G.T('L', 0.365, -0.78, U * 0.062, ink, `bold ${U * 0.062}px ${MONO}`);
    });
    // film outer border
    G.Pl(B, film, 1);

    // top steel film clips with cast shadow on film, flanged edges, and pin on hinge
    for (const u of [-0.1, 0.3]) {
      const sh = rect(u - 0.044, -0.895, u + 0.062, -0.842);
      alphaFill(c, mp(M, sh), ink, 0.22);
      const q = [
        [u - 0.052, -0.995],
        [u + 0.052, -0.995],
        [u + 0.052, -0.855],
        [u + 0.04, -0.848],
        [u - 0.04, -0.848],
        [u - 0.052, -0.855],
      ];
      G.Fi(q, O.paper);
      G.H(Sh, rect(u + 0.025, -0.995, u + 0.052, -0.855), Math.max(1.3, 1.5 * sc), 0.7);
      G.Pl(B, q, 1);
      G.L(A, u - 0.052, -0.905, u + 0.052, -0.905, 3);
      G.L(F, u - 0.042, -0.955, u + 0.042, -0.955, 2);
      // hinge rivet centered ON the clip jaw
      G.FE(u, -0.876, 0.015, 0.015, O.paper);
      G.E(A, u, -0.876, 0.015, 0.015);
      G.L(F, u - 0.008, -0.876, u + 0.008, -0.876, 1);
    }

    // the repair they couldn't afford: beveled orthopedic plate, threaded screws, two hanging price tags
    const pr = sm(a * 1.7 - 0.5),
      Mp = mk(...M(0.68, -0.49), U, 1.45 + 0.04 * Math.sin(d * 1.6)),
      Gp = kit(c, O, Mp, U);
    if (pr > 0.01) {
      c.globalAlpha = ga * pr;
      // plate shadow & beveled thickness
      const pEdge = [
        [-0.27, 0.036],
        [0.275, 0.036],
        [0.31, 0.004],
        [0.316, 0.02],
        [0.285, 0.052],
        [-0.268, 0.052],
        [-0.304, 0.018],
        [-0.298, 0.004],
      ];
      alphaFill(c, mp(Mp, pEdge), ink, 0.16);
      Gp.H(Sh, pEdge, Math.max(1.2, 1.4 * sc), 0.75);
      Gp.Pl(A, pEdge, 0);
      const pp = [
        [-0.28, -0.038],
        [0.28, -0.038],
        [0.31, 0],
        [0.28, 0.038],
        [-0.28, 0.038],
        [-0.31, 0],
      ];
      Gp.Fi(pp, O.paper);
      Gp.H(F, rect(-0.27, 0.016, 0.27, 0.036), Math.max(1.5, 1.8 * sc), 0.1);
      Gp.Pl(B, pp, 1);
      // countersunk dynamic compression holes
      for (let k = 0; k < 6; k++) {
        const u = -0.235 + k * 0.094;
        Gp.E(A, u, 0, 0.024, 0.019);
        Gp.E(B, u, 0, 0.015, 0.012);
        Gp.L(F, u - 0.01, 0, u + 0.01, 0, 2);
      }
      // two machined surgical screws with helical threads & cast shadows
      for (let k = 0; k < 2; k++) {
        const Ms = mk(...M(0.81 + k * 0.03, -0.78 + k * 0.14), U, 0.52 + k * 0.34),
          Gs = kit(c, O, Ms, U);
        // subtle shadow parallel to screw
        Gs.L(Sh, 0.02, 0.022, 0.165, 0.018, 3);
        // domed slotted head
        Gs.FE(0, 0, 0.024, 0.027, O.paper);
        Gs.E(B, 0, 0, 0.024, 0.027);
        Gs.L(A, -0.012, -0.015, -0.012, 0.015, 2);
        Gs.L(B, -0.012, 0, 0.012, 0, 2);
        // tapered shaft + angled helical thread ridges
        Gs.Fi(
          [
            [0.024, -0.011],
            [0.145, -0.008],
            [0.172, 0],
            [0.145, 0.008],
            [0.024, 0.011],
          ],
          O.paper,
        );
        Gs.L(B, 0.024, -0.011, 0.145, -0.008, 3);
        Gs.L(B, 0.024, 0.011, 0.145, 0.008, 3);
        Gs.L(B, 0.145, -0.008, 0.172, 0, 2);
        Gs.L(B, 0.145, 0.008, 0.172, 0, 2);
        for (let j = 0; j < 9; j++) {
          const tx = 0.036 + j * 0.013,
            hw = 0.014 - j * 0.0005;
          Gs.L(A, tx - 0.003, -hw, tx + 0.004, hw, 2);
          Gs.L(F, tx + 0.004, hw, tx + 0.009, -hw * 0.85, 1);
        }
      }

      // reinforced cardstock price tags with grommets & strings tied to the hole center
      const tag = (u, v, rot, txt, isAccent) => {
        const Mt = mk(...M(u, v), U, rot),
          Gt = kit(c, O, Mt, U),
          sh = [
            [-0.012, -0.042],
            [0.28, -0.042],
            [0.28, 0.062],
            [-0.012, 0.062],
            [-0.044, 0.012],
          ];
        alphaFill(c, mp(Mt, sh), ink, 0.14);
        const q = [
          [-0.02, -0.052],
          [0.272, -0.052],
          [0.272, 0.052],
          [-0.02, 0.052],
          [-0.052, 0],
        ];
        Gt.Fi(q, O.paper);
        Gt.Pl(B, q, 1);
        // subtle bottom cardstock rim line & fine frame accent
        Gt.L(F, -0.015, 0.04, 0.264, 0.04, 3);
        // reinforced eyelet collar / grommet
        Gt.FE(0.0, 0, 0.019, 0.019, O.paper);
        Gt.E(isAccent ? Fr : A, 0.0, 0, 0.019, 0.019);
        Gt.E(A, 0.0, 0, 0.009, 0.009);
        if (isAccent) Gt.L(Fr, 0.042, 0.032, 0.244, 0.032, 3);
        Gt.T(txt, 0.142, 0.001, U * 0.048, ink, `${U * 0.048}px ${MONO}`);
        return Mt(0.0, 0);
      };
      const sw = 0.045 * Math.sin(d * 2.1),
        hk = [0.6, -0.06],
        hk2 = M(hk[0], hk[1]),
        t1 = tag(0.625, 0.105, 0.11 + sw, '$5–6,000', 1),
        t2 = tag(0.64, 0.305, -0.095 - sw, '$800', 0);
      const st = new Path2D();
      // curved hanging strings tied neatly to the grommet centers
      const curveStr = (P, A0, B0, bow) => {
        const q = quadPts(A0, B0, bow, 10);
        pl(P, q, ok, 0, 4);
      };
      curveStr(st, hk2, t1, -U * 0.016);
      curveStr(st, hk2, t2, U * 0.018);
      // small wall nail/peg with drop shadow
      alphaFill(c, mp(M, ellP(hk[0] + 0.008, hk[1] + 0.009, 0.013, 0.013, 0, 12)), ink, 0.28);
      G.FE(hk[0], hk[1], 0.013, 0.013, O.paper);
      G.E(B, hk[0], hk[1], 0.013, 0.013);
      stk(c, st, O.ink2, lw * 0.62, ga * pr);
      G.T('or amputation', 0.78, 0.445, U * 0.046, O.ink2, `italic ${U * 0.046}px ${O.C.meta}`);
      G.T('plate & screws', 0.73, -0.925, U * 0.046, O.ink2, `italic ${U * 0.046}px ${O.C.meta}`);
    }
    c.globalAlpha = ga;
    stk(c, Sh, ink, lw * 0.45, ga * 0.45);
    stk(c, Xc, ink, lw * 0.38, ga * 0.45);
    stk(c, F, ink, lw * 0.46, ga * 0.72);
    stk(c, X, ink, lw * 0.85, ga);
    stk(c, A, ink, lw * 0.8, ga);
    stk(c, B, ink, lw * 1.28, ga);
    stk(c, Fr, acc, lw * 1.65, ga);
    c.restore();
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
    c.save();
    begin(c);
    c.globalAlpha = ga;
    const M = mk(cx, cy, U, 0),
      G = kit(c, O, M, U),
      ink = O.ink,
      acc = O.acc;
    const A = new Path2D(),
      B = new Path2D(),
      F = new Path2D(),
      Sh = new Path2D(),
      Ac = new Path2D(),
      AcF = new Path2D();
    const cu = 0.33,
      sz = [
        0.05, 0.05, 0.048, 0.038, 0.036, 0.031, 0.026, 0.024, 0.024, 0.026, 0.031, 0.036, 0.038, 0.048, 0.05, 0.05,
      ],
      W = sz.reduce((x, y) => x + y, 0);
    const marked = { 3: 1, 5: 1, 14: 1, 19: 1, 20: 1, 30: 1 },
      fs = U * 0.033;

    // tooth crown shapes in local coords (x along arch tangent, y outward)
    const crown = (kind, sx, sy) => {
      if (kind == 'molar') {
        return cr(
          [
            [-sx, -sy * 0.45],
            [-sx * 0.78, -sy],
            [0, -sy * 0.92],
            [sx * 0.78, -sy],
            [sx, -sy * 0.45],
            [sx, sy * 0.45],
            [sx * 0.78, sy],
            [0, sy * 0.92],
            [-sx * 0.78, sy],
            [-sx, sy * 0.45],
          ],
          1,
          4,
        );
      }
      if (kind == 'canine') {
        return cr(
          [
            [-sx, -sy * 0.15],
            [-sx * 0.55, -sy * 0.88],
            [0, -sy * 1.05],
            [sx * 0.55, -sy * 0.88],
            [sx, -sy * 0.15],
            [sx * 0.65, sy * 0.78],
            [0, sy * 0.95],
            [-sx * 0.65, sy * 0.78],
          ],
          1,
          4,
        );
      }
      if (kind == 'incisor') {
        return cr(
          [
            [-sx * 1.02, -sy * 0.4],
            [-sx * 0.75, -sy * 0.78],
            [0, -sy * 0.82],
            [sx * 0.75, -sy * 0.78],
            [sx * 1.02, -sy * 0.4],
            [sx * 0.85, sy * 0.55],
            [0, sy * 0.8],
            [-sx * 0.85, sy * 0.55],
          ],
          1,
          4,
        );
      }
      return ellP(0, 0, sx, sy * 0.92, 0, 18);
    };

    const arch = (up, v0) => {
      const rx = 0.34,
        ry = 0.31;
      // soft alveolar arch guide curve behind the teeth
      const gPts = [];
      for (let k = 0; k <= 28; k++) {
        const th = PI * (0.04 + (0.92 * k) / 28),
          sn = Math.pow(Math.sin(th), 0.7);
        gPts.push([cu - Math.cos(th) * rx, up ? v0 - sn * ry : v0 + sn * ry]);
      }
      G.Pl(F, gPts, 0);

      let cum = 0;
      for (let i = 0; i < 16; i++) {
        cum += sz[i];
        const f = (cum - sz[i] / 2) / W,
          th = PI * (0.04 + 0.92 * f),
          sTh = Math.max(0.08, Math.sin(th)),
          sn = Math.pow(sTh, 0.7),
          u = cu - Math.cos(th) * rx,
          v = up ? v0 - sn * ry : v0 + sn * ry;
        // exact tangent angle along the arch curve
        const du = rx * Math.sin(th),
          dv = (up ? -1 : 1) * ry * 0.7 * Math.pow(sTh, -0.3) * Math.cos(th),
          rot = Math.atan2(dv, du);
        const s = sz[i] * 0.78,
          n = up ? i + 1 : 32 - i,
          di = Math.min(i, 15 - i),
          kind = di <= 2 ? 'molar' : di <= 4 ? 'premolar' : di == 5 ? 'canine' : 'incisor',
          ry2 = kind == 'incisor' ? s * 0.64 : kind == 'canine' ? s * 0.8 : kind == 'premolar' ? s * 0.86 : s * 0.92;
        const Mt = mk(...M(u, v), U, rot),
          Gt = kit(c, O, Mt, U),
          q = crown(kind, s, ry2);
        // subtle contact shadow under each crown
        alphaFill(c, mp(Mt, crown(kind, s * 1.04, ry2 * 1.04)).map((pt) => [pt[0] + sc * 0.9, pt[1] + sc * 1.1]), ink, 0.14);
        Gt.Fi(q, O.paper);
        Gt.Pl(B, q, 1);

        // anatomical occlusal grooves / cusps
        if (kind == 'molar') {
          Gt.L(F, -s * 0.62, 0, s * 0.62, 0, 2);
          Gt.L(F, 0, -ry2 * 0.6, 0, ry2 * 0.6, 2);
          Gt.L(F, -s * 0.25, -ry2 * 0.22, s * 0.25, ry2 * 0.22, 1);
          Gt.E(F, 0, 0, s * 0.72, ry2 * 0.66, 0, 0.3, 1.9);
        } else if (kind == 'premolar') {
          Gt.L(F, -s * 0.55, 0, s * 0.55, 0, 2);
          Gt.L(F, -s * 0.2, -ry2 * 0.3, -s * 0.08, 0, 1);
          Gt.L(F, s * 0.2, ry2 * 0.3, s * 0.08, 0, 1);
        } else if (kind == 'canine') {
          Gt.L(F, -s * 0.58, -ry2 * 0.08, 0, -ry2 * 0.42, 2);
          Gt.L(F, 0, -ry2 * 0.42, s * 0.58, -ry2 * 0.08, 2);
          Gt.L(F, 0, -ry2 * 0.4, 0, ry2 * 0.52, 1);
        } else {
          Gt.L(F, -s * 0.65, -ry2 * 0.18, s * 0.65, -ry2 * 0.18, 2);
        }

        // outward normal for clean non-crowding tooth numbers
        const nx = Math.sin(rot) * (up ? 1 : -1),
          ny = -Math.cos(rot) * (up ? 1 : -1);
        const lu = u + nx * (ry2 + 0.056),
          lv = v + ny * (ry2 + 0.056);
        G.T('' + n, lu, lv, fs, marked[n] ? acc : O.ink2, `${marked[n] ? 'bold ' : ''}${fs}px ${MONO}`);

        if (marked[n] && a > 0.35) {
          const t = sm(a * 2.4 - 1);
          // cavity / filling mark inside crown
          alphaFill(c, mp(Mt, ellP(0, 0, s * 0.56 * t, ry2 * 0.5 * t, 0.15, 16)), acc, 0.42);
          Gt.FE(0, 0, s * 0.36 * t, ry2 * 0.32 * t, acc, 0.1);
          // hand-drawn double grease-pencil ring
          Gt.E(Ac, 0, 0, s * 1.4, ry2 * 1.38 + 0.006, 0.15);
          Gt.E(AcF, 0.004, -0.003, s * 1.54, ry2 * 1.52 + 0.008, -0.25, 0.4, TAU + 0.15);
        }
      }
    };
    arch(1, -0.585);
    arch(0, -0.495);
    // quadrant crosshair: horizontal R-L line + vertical midline ticks
    G.L(F, cu - 0.43, -0.54, cu + 0.43, -0.54, 3);
    G.L(F, cu, -0.94, cu, -0.82, 2);
    G.L(F, cu, -0.6, cu, -0.48, 2);
    G.L(F, cu, -0.26, cu, -0.14, 2);
    G.T('R', cu - 0.485, -0.54, fs * 1.2, ink, `${fs * 1.2}px ${MONO}`);
    G.T('L', cu + 0.485, -0.54, fs * 1.2, ink, `${fs * 1.2}px ${MONO}`);

    // the two treatment plans, side by side: one tidy slip, and one that keeps unrolling with accordion folds
    const slip = (u0, u1, v0, len, items, total, col, sd, isBig) => {
      const v1 = v0 + len,
        wS = u1 - u0,
        zz = [];
      for (let k = 0; k <= 14; k++) zz.push([u1 - (wS * k) / 14, v1 + (k % 2 ? 0.015 : 0)]);
      const q = [
        [u0, v0],
        [u1, v0],
      ].concat(zz);
      // cast contact shadow along right and bottom edge
      const shR = [
        [u1, v0 + 0.016],
        [u1 + 0.022, v0 + 0.016],
        [u1 + 0.022, v1 + 0.02],
        [u0 + 0.02, v1 + 0.02],
        [u0 + 0.02, v1],
        [u1, v1],
      ];
      alphaFill(c, mp(M, shR), ink, 0.14);
      G.H(Sh, shR, Math.max(1.4, 1.7 * sc), -PI * 0.25);

      G.Fi(q, O.paper);
      // subtle paper top edge curl
      G.Pl(B, q, 1);
      // top perforation ticks & double-ruled receipt header
      for (let x = u0 + 0.018; x < u1 - 0.012; x += 0.024) G.L(F, x, v0 - 0.004, x, v0 + 0.006, 1);
      G.L(A, u0 + 0.03, v0 + 0.044, u0 + 0.03 + wS * 0.48, v0 + 0.044, 3);
      G.L(F, u0 + 0.03, v0 + 0.064, u1 - 0.03, v0 + 0.064, 3);
      G.L(F, u0 + 0.03, v0 + 0.074, u1 - 0.03, v0 + 0.074, 3);

      // delicate horizontal paper-fold creases
      const folds = isBig ? [0.28, 0.56, 0.8] : [0.55];
      for (const fr of folds) {
        if (len > fr * 0.92 + 0.08) {
          const fv = v0 + len * fr;
          alphaFill(c, mp(M, rect(u0 + 0.004, fv, u1 - 0.004, fv + 0.018)), ink, 0.045);
          G.L(F, u0 + 0.008, fv, u1 - 0.008, fv, 3);
        }
      }

      let v = v0 + 0.108;
      const n = Math.min(items, Math.floor((len - 0.125) / 0.045));
      for (let k = 0; k < n; k++, v += 0.045) {
        const wl = wS * (0.28 + 0.25 * R(k, sd));
        if (isBig && k >= 4) {
          // restrained accent dot on the bloated excess line items
          G.FE(u0 + 0.018, v, 0.006, 0.006, acc);
        }
        G.L(A, u0 + 0.034, v, u0 + 0.034 + wl, v, 3);
        for (let x = u0 + 0.052 + wl; x < u1 - 0.115; x += 0.018) G.L(F, x, v, x + 0.004, v, 1);
        G.L(A, u1 - 0.095 - 0.015 * R(k, sd + 5), v, u1 - 0.03, v, 2);
      }
      if (n >= items) {
        if (isBig) {
          alphaFill(c, mp(M, rect(u0 + 0.018, v + 0.014, u1 - 0.018, v + 0.072)), acc, 0.11);
        }
        // double subtotal rule above final amount
        G.L(B, u0 + 0.03, v - 0.006, u1 - 0.03, v - 0.006, 3);
        G.L(F, u0 + 0.03, v + 0.006, u1 - 0.03, v + 0.006, 3);
        G.T(total, u1 - 0.03, v + 0.044, U * 0.058, col, `bold ${U * 0.058}px ${MONO}`, 'right');
        if (isBig) {
          G.L(Ac, u1 - 0.295, v + 0.074, u1 - 0.028, v + 0.074, 3);
          G.L(AcF, u1 - 0.295, v + 0.084, u1 - 0.028, v + 0.084, 3);
        }
      }
    };
    const un = sm(a * 1.5 - 0.2);
    slip(-0.1, 0.22, 0.1, 0.365, 4, '$500', ink, 3, 0);
    slip(0.4, 0.8, 0.02, 0.24 + 0.72 * un, 15, '$25,000', acc, 9, 1);
    G.T('same mouth, two plans', 0.06, 0.6, U * 0.047, O.ink2, `italic ${U * 0.047}px ${O.C.meta}`);

    stk(c, Sh, ink, lw * 0.42, ga * 0.45);
    stk(c, F, ink, lw * 0.48, ga * 0.72);
    stk(c, A, ink, lw * 0.8, ga);
    stk(c, B, ink, lw * 1.18, ga);
    stk(c, AcF, acc, lw * 0.85, ga * 0.75);
    stk(c, Ac, acc, lw * 1.3, ga);
    c.restore();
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
    c.save();
    begin(c);
    c.globalAlpha = ga;
    const M = mk(cx, cy, U, 0),
      G = kit(c, O, M, U),
      ink = O.ink,
      acc = O.acc;
    const A = new Path2D(),
      B = new Path2D(),
      F = new Path2D(),
      Sh = new Path2D(),
      Ac = new Path2D();
    // roof truss and grounded side tower trusses
    const tr = (P, u0, v0, u1, v1, n, vert) => {
      if (vert) {
        G.L(P, u0, v0, u0, v1, 4);
        G.L(P, u1, v0, u1, v1, 4);
        G.L(P, u0, v0, u1, v0, 4);
        for (let k = 0; k < n; k++) {
          const y0 = v0 + ((v1 - v0) * k) / n,
            y1 = v0 + ((v1 - v0) * (k + 1)) / n;
          G.L(F, u0, k % 2 ? y1 : y0, u1, k % 2 ? y0 : y1, 3);
          G.L(F, u0, y1, u1, y1, 3);
        }
      } else {
        G.L(P, u0, v0, u1, v0, 4);
        G.L(P, u0, v1, u1, v1, 4);
        for (let k = 0; k < n; k++) {
          const x0 = u0 + ((u1 - u0) * k) / n,
            x1 = u0 + ((u1 - u0) * (k + 1)) / n;
          G.L(F, x0, v0, (x0 + x1) / 2, v1, 3);
          G.L(F, (x0 + x1) / 2, v1, x1, v0, 3);
        }
      }
    };
    tr(B, -0.28, -1.0, 1.03, -0.935, 26, 0);
    // tower trusses grounded cleanly down to the stage deck
    tr(B, -0.2, -0.935, -0.13, -0.3, 13, 1);
    tr(B, 0.88, -0.935, 0.95, -0.3, 13, 1);
    // rigging cables from upper ceiling & physical stage wash-light fixtures (no generic rays)
    for (const u of [-0.165, 0.14, 0.375, 0.61, 0.915]) G.L(F, u, -1.045, u, -1.0, 2);
    for (let k = 0; k < 8; k++) {
      const lu = -0.02 + k * 0.114;
      const fx = [
        [lu - 0.012, -0.935],
        [lu + 0.012, -0.935],
        [lu + 0.018, -0.908],
        [lu - 0.018, -0.908],
      ];
      G.Fi(fx, O.paper);
      G.Pl(A, fx, 1);
      G.FE(lu, -0.905, 0.008, 0.004, k % 2 ? O.acc2 : acc);
    }

    // curved PA line-array speaker wings flanking the screen
    for (const sgn of [-1, 1]) {
      const bx0 = sgn < 0 ? -0.122 : 0.836;
      G.L(F, bx0 + 0.018, -0.935, bx0 + 0.018, -0.84, 2);
      for (let k = 0; k < 7; k++) {
        const y = -0.84 + k * 0.036,
          curve = k * k * 0.0012 * sgn,
          uL = bx0 + curve,
          uR = uL + 0.036,
          cab = rect(uL, y, uR, y + 0.028);
        G.Fi(cab, O.paper);
        G.H(Sh, cab, Math.max(1.3, 1.5 * sc), 0);
        G.Pl(A, cab, 1);
      }
    }

    // the giant screen: double-bezel LED wall with 8 distinct era boxes and varied singer silhouettes
    const S0 = -0.068,
      S1 = 0.822,
      T0 = -0.875,
      T1 = -0.415,
      scr = rect(S0, T0, S1, T1);
    alphaFill(c, mp(M, rect(S0 + 0.016, T0 + 0.016, S1 + 0.016, T1 + 0.016)), ink, 0.16);
    G.Fi(scr, O.paper);
    G.Pl(B, scr, 1);
    G.Pl(A, rect(S0 + 0.014, T0 + 0.014, S1 - 0.014, T1 - 0.014), 1);
    // corner mounting brackets connecting screen to trusses
    for (const v of [T0 + 0.06, T1 - 0.06]) {
      G.L(A, -0.13, v, S0, v, 2);
      G.L(A, S1, v, 0.88, v, 2);
    }
    const bw = (S1 - S0 - 0.06) / 4,
      bh = (T1 - T0 - 0.05) / 2,
      hs = Math.max(1.5, 1.9 * sc),
      Bx = new Path2D(),
      Bx2 = new Path2D(),
      BxW = new Path2D();
    for (let r = 0; r < 2; r++)
      for (let k = 0; k < 4; k++) {
        const i = r * 4 + k,
          g = sm(a * 2.4 - R(i, 4) * 1.2),
          u = S0 + 0.03 + k * bw,
          v = T0 + 0.025 + r * bh,
          q = rect(u + 0.008, v + 0.008, u + bw - 0.008, v + bh - 0.008);
        G.Pl(A, q, 1);
        if (g < 0.05) continue;
        clipPoly(c, mp(M, q), () => {
          const P = i % 3 == 0 ? Ac : i % 3 == 1 ? Bx2 : F;
          const ang = [0.25, 0, PI * 0.5, -0.35, 0.12, PI * 0.45, -0.18, 0.65][i];
          const sp = (hs * (1.15 + R(i, 7) * 0.85)) / g;
          if (i == 0 || i == 5) alphaFill(c, mp(M, q), acc, 0.08 * g);
          if (i == 2 || i == 7) alphaFill(c, mp(M, q), O.acc2, 0.09 * g);
          G.H(P, q, sp, ang);
          if (i == 3 || i == 6) G.H(F, q, sp * 1.3, ang + PI * 0.48);
          // distinct gestural silhouette inside each era frame
          const fu = u + bw * 0.5,
            fv = v + bh * 0.62,
            bot = v + bh - 0.01;
          const figPts =
            i % 4 == 0
              ? [
                  [fu - bh * 0.19, bot],
                  [fu - bh * 0.08, fv - bh * 0.12],
                  [fu + bh * 0.08, fv - bh * 0.12],
                  [fu + bh * 0.19, bot],
                ]
              : i % 4 == 1
                ? [
                    [fu - bh * 0.14, bot],
                    [fu - bh * 0.1, fv - bh * 0.12],
                    [fu + bh * 0.09, fv - bh * 0.12],
                    [fu + bh * 0.24, bot],
                  ]
                : i % 4 == 2
                  ? [
                      [fu - bh * 0.22, bot],
                      [fu - bh * 0.11, fv - bh * 0.1],
                      [fu + bh * 0.11, fv - bh * 0.1],
                      [fu + bh * 0.14, bot],
                    ]
                  : [
                      [fu - bh * 0.1, bot],
                      [fu - bh * 0.09, fv - bh * 0.13],
                      [fu + bh * 0.09, fv - bh * 0.13],
                      [fu + bh * 0.12, bot],
                    ];
          G.Fi(figPts, O.paper);
          G.Cv(Bx, figPts, 0, 4);
          G.FE(fu, fv - bh * 0.27, bh * 0.075, bh * 0.085, O.paper);
          G.E(Bx, fu, fv - bh * 0.27, bh * 0.075, bh * 0.085);
          // varied raised arms / mic stand / guitar neck per box
          if (i % 4 == 0) G.L(Bx, fu + bh * 0.08, fv - bh * 0.08, fu + bh * 0.2, fv - bh * 0.26, 2);
          else if (i % 4 == 1) {
            G.L(Bx, fu - bh * 0.16, fv + bh * 0.05, fu + bh * 0.18, fv - bh * 0.1, 2);
          } else if (i % 4 == 2) {
            G.L(Bx, fu - bh * 0.1, fv - bh * 0.08, fu - bh * 0.22, fv - bh * 0.24, 2);
            G.L(Bx, fu + bh * 0.1, fv - bh * 0.08, fu + bh * 0.22, fv - bh * 0.22, 2);
          } else {
            G.L(Bx, fu + bh * 0.12, bot, fu + bh * 0.12, fv - bh * 0.24, 2);
          }
          // subtle inner halo around screen silhouette edge
          G.E(BxW, fu, fv - bh * 0.06, bh * 0.28, bh * 0.34, 0, PI * 1.1, PI * 1.9);
        });
      }

    // stage deck, riser front with perspective slant, dancers in pleated silk, tiny central figure
    const sv = -0.3;
    const deck = [
      [-0.22, sv],
      [0.97, sv],
      [1.01, sv + 0.018],
      [-0.26, sv + 0.018],
    ];
    const riser = [
      [-0.26, sv + 0.018],
      [1.01, sv + 0.018],
      [1.01, sv + 0.07],
      [-0.26, sv + 0.07],
    ];
    G.Fi(deck, O.paper);
    G.Pl(B, deck, 1);
    G.Fi(riser, O.paper);
    G.H(Sh, riser, Math.max(1.3, 1.6 * sc), PI * 0.5);
    G.Pl(B, riser, 1);
    // stage footlight dots along apron rim
    for (let k = 0; k < 12; k++) {
      const u = -0.18 + k * 0.1;
      G.FE(u, sv + 0.01, 0.008, 0.003, k == 5 || k == 6 ? acc : O.acc2);
    }
    // subtle curved pit barricade right below the riser
    G.Cv(
      A,
      [
        [-0.25, sv + 0.115],
        [0.375, sv + 0.102],
        [1.0, sv + 0.115],
      ],
      0,
      8,
    );

    // dancers in billowing pleated skirts with sweeping arms
    for (let k = 0; k < 5; k++) {
      if (k == 2) continue;
      const side = k < 2 ? -1 : 1,
        u = 0.1 + k * 0.138 + 0.008 * Math.sin(d * 3 + k),
        bl = [
          [u - 0.048, sv],
          [u - 0.036, sv - 0.036],
          [u - 0.011, sv - 0.068],
          [u + 0.011, sv - 0.068],
          [u + 0.036, sv - 0.036],
          [u + 0.048, sv],
        ];
      G.Fi(bl, O.paper);
      G.Cv(A, bl, 0, 5);
      // skirt pleat folds
      for (const px of [-0.022, 0, 0.022]) G.L(F, u + px * 0.35, sv - 0.056, u + px * 1.45, sv - 0.002, 2);
      G.E(A, u, sv - 0.078, 0.008, 0.009);
      G.L(A, u + side * 0.01, sv - 0.064, u + side * 0.032, sv - 0.088, 2);
    }

    // the tiny central figure in the accent — poised silhouette, NO generic radial spike rays
    const fu = 0.375;
    // soft spot pool beneath her feet on the stage apron
    alphaFill(c, mp(M, ellP(fu, sv + 0.006, 0.055, 0.012, 0, 16)), acc, 0.28);
    // crisp paper knockout aura right behind her so she pops against the dark stage
    G.FE(fu, sv - 0.048, 0.028, 0.048, O.paper);
    const dress = [
      [fu - 0.018, sv - 0.026],
      [fu - 0.01, sv - 0.066],
      [fu + 0.01, sv - 0.066],
      [fu + 0.022, sv - 0.026],
    ];
    G.Fi(dress, acc);
    G.L(Ac, fu - 0.005, sv, fu - 0.005, sv - 0.032, 2);
    G.L(Ac, fu + 0.006, sv, fu + 0.008, sv - 0.032, 2);
    G.FE(fu, sv - 0.076, 0.009, 0.01, acc);
    G.L(Ac, fu - 0.009, sv - 0.06, fu - 0.024, sv - 0.042, 2);
    G.L(Ac, fu + 0.009, sv - 0.06, fu + 0.025, sv - 0.086, 2);
    G.FE(fu + 0.026, sv - 0.09, 0.0035, 0.0035, ink);

    c.globalAlpha = ga;
    stk(c, Sh, ink, lw * 0.42, ga * 0.5);
    stk(c, F, ink, lw * 0.42, ga * 0.65);
    stk(c, BxW, O.acc2, lw * 0.45, ga * 0.4);
    stk(c, Bx2, O.acc2, lw * 0.58, ga * 0.8);
    stk(c, Bx, ink, lw * 0.65, ga * 0.88);
    stk(c, A, ink, lw * 0.8, ga);
    stk(c, B, ink, lw * 1.18, ga);
    stk(c, Ac, acc, lw * 0.9, ga);

    // the crowd, back rows first: overlapping heads, natural hair silhouettes, grounded shading, wrist-cuff wristbands
    const W = [new Path2D(), new Path2D(), new Path2D()],
      WH = new Path2D(),
      Dk = new Path2D(),
      DkF = new Path2D(),
      NR = 7;
    for (let r = 0; r < NR; r++) {
      const t = r / (NR - 1),
        v = -0.17 + t * t * 0.54 + t * 0.48,
        hr = 0.016 + t * 0.035,
        n = Math.round(1.16 / (hr * 2.02)),
        H = new Path2D(),
        Hf = new Path2D(),
        Hsh = new Path2D();
      if (sm(a * 2.5 - (1 - t) * 0.8) < 0.02) continue;
      for (let j = 0; j < n; j++) {
        const u = -0.17 + (j + 0.5 + (r % 2) * 0.48) * (1.18 / n) + (R(j, r) - 0.5) * hr * 0.55,
          vv = v + (R(j, r + 9) - 0.5) * hr * 0.45;
        if (u > 1.02) continue;
        // grounded rounded shoulders + subtle jacket/collar shading
        const sh = [
          [u - hr * 1.65, vv + hr * 2.35],
          [u - hr * 1.48, vv + hr * 1.12],
          [u - hr * 0.58, vv + hr * 0.88],
          [u + hr * 0.58, vv + hr * 0.88],
          [u + hr * 1.48, vv + hr * 1.12],
          [u + hr * 1.65, vv + hr * 2.35],
        ];
        G.Fi(sh, O.paper);
        // subtle shadow side hatching on shoulders
        if (t > 0.15) {
          G.H(
            Hsh,
            [
              [u + hr * 0.1, vv + hr * 0.9],
              [u + hr * 1.48, vv + hr * 1.12],
              [u + hr * 1.65, vv + hr * 2.35],
              [u - hr * 0.15, vv + hr * 2.35],
            ],
            Math.max(1.8, 2.2 * sc),
            0.55,
            0.65,
            r * 7 + j,
          );
        }
        G.Cv(H, sh, 0, 3);
        // head silhouette with subtle hair crown variation (long hair, bob, ponytail, short crop)
        const hStyle = Math.floor(R(j, r + 33) * 4);
        G.FE(u, vv, hr * 0.84, hr * 0.98, O.paper);
        if (hStyle == 1 && t > 0.2) {
          // long hair draping behind shoulders
          const lh = [
            [u - hr * 0.88, vv - hr * 0.1],
            [u - hr * 0.95, vv + hr * 1.05],
            [u + hr * 0.95, vv + hr * 1.05],
            [u + hr * 0.88, vv - hr * 0.1],
          ];
          G.Fi(lh, O.paper);
          G.H(Hsh, lh, Math.max(1.4, 1.7 * sc), PI * 0.5, 0.72, j);
          G.Cv(H, lh, 0, 3);
        } else if (hStyle == 2 && t > 0.25) {
          // ponytail silhouette at back of head
          G.Cv(
            Hf,
            [
              [u, vv + hr * 0.1],
              [u + hr * 0.22, vv + hr * 0.7],
              [u - hr * 0.05, vv + hr * 1.15],
            ],
            0,
            4,
          );
        }
        // hair cap / natural back-of-head cross-contour lines
        if (t > 0.12) {
          const hcap = ellP(u, vv - hr * 0.08, hr * 0.8, hr * 0.88, 0, 10, PI * 0.98, PI * 2.02);
          G.H(Hsh, hcap, Math.max(1.45, 1.85 * sc), PI * 0.35 + (R(j, r + 40) - 0.5) * 0.4, 0.8, j + r);
        }
        G.E(H, u, vv, hr * 0.84, hr * 0.98);
        if (t > 0.25 && hStyle != 1) {
          // subtle curved hair parting/flow contour
          G.Cv(
            Hf,
            [
              [u - hr * 0.65, vv + hr * 0.15],
              [u - hr * 0.25, vv - hr * 0.55],
              [u + hr * 0.35, vv - hr * 0.48],
              [u + hr * 0.68, vv + hr * 0.18],
            ],
            0,
            3,
          );
        }

        // raised arms sprouting naturally from shoulders with elbow bend, hand, and wristband cuff
        if (R(j, r + 20) < 0.52) {
          const s = R(j, r + 21) < 0.5 ? -1 : 1,
            wx = u + s * hr * 1.12,
            wy = vv - hr * 1.65;
          G.Cv(
            H,
            [
              [u + s * hr * 1.25, vv + hr * 1.0],
              [u + s * hr * 1.48, vv - hr * 0.15],
              [wx, wy],
            ],
            0,
            4,
          );
          // tiny forearm/hand lines above wrist
          G.L(H, wx, wy, wx + s * hr * 0.12, wy - hr * 0.42, 2);
          G.L(H, wx - s * hr * 0.08, wy, wx - s * hr * 0.02, wy - hr * 0.38, 2);

          const mine = r == NR - 1 && j == Math.floor(n * 0.55);
          const bx = M(wx, wy);
          if (!ok(bx[0], bx[1], hr * U * 0.35)) continue;
          if (mine) {
            // the one wristband that stays unlit/dark — paper-filled inside crisp double ink ring (works on light & dark themes)
            const band = ellP(wx, wy, hr * 0.4, hr * 0.25, s * -0.18, 12);
            G.Fi(band, O.paper);
            G.Pl(Dk, band, 1);
            G.E(DkF, wx, wy, hr * 0.56, hr * 0.42, s * -0.18);
          } else {
            const I = 0.5 + 0.5 * Math.sin(wx * 11 - wy * 5 - p * 6.5),
              rr = hr * U * 0.32;
            const P = W[I > 0.7 ? 0 : I > 0.35 ? 1 : 2];
            P.moveTo(bx[0] + rr, bx[1]);
            P.arc(bx[0], bx[1], rr, 0, TAU);
            if (I > 0.72) {
              WH.moveTo(bx[0] + rr * 1.85, bx[1]);
              WH.arc(bx[0], bx[1], rr * 1.85, 0, TAU);
            }
          }
        }
      }
      stk(c, Hsh, ink, lw * 0.36, ga * (0.28 + t * 0.18));
      stk(c, Hf, ink, lw * 0.48, ga * 0.72);
      stk(c, H, ink, lw * (0.58 + t * 0.48), ga);
    }

    // glowing ripple wristbands (soft halo ring around brightest wave tier + crisp band dots)
    const ws = sm(a * 2 - 0.9);
    c.fillStyle = acc;
    c.globalAlpha = ga * ws * 0.18;
    c.fill(WH);
    [0.98, 0.5, 0.16].forEach((al, k) => {
      c.globalAlpha = ga * ws * al;
      c.fill(W[k]);
    });
    c.globalAlpha = ga;
    stk(c, Dk, ink, lw * 1.15, ga);
    stk(c, DkF, ink, lw * 0.6, ga * 0.65);

    // glitter drifting down cleanly inside the arena corridor (leaving clean air in the margins)
    const Gt = new Path2D(),
      Gt2 = new Path2D();
    for (let k = 0; k < 56; k++) {
      if (R(k, 61) > a * 1.1) continue;
      const u = -0.18 + R(k, 62) * 1.12,
        v = -0.88 + ((R(k, 63) * 1.8 + p * 0.35 * (0.6 + R(k, 64))) % 1.8),
        s = 0.005 + R(k, 65) * 0.0065,
        q = M(u, v);
      if (!ok(q[0], q[1], 4)) continue;
      const P = k % 3 ? Gt : Gt2,
        an = R(k, 66) * PI + p * 2;
      P.moveTo(q[0] + Math.cos(an) * s * U, q[1] + Math.sin(an) * s * U);
      P.lineTo(q[0] - Math.sin(an) * s * U * 0.42, q[1] + Math.cos(an) * s * U * 0.42);
      P.lineTo(q[0] - Math.cos(an) * s * U, q[1] - Math.sin(an) * s * U);
      P.lineTo(q[0] + Math.sin(an) * s * U * 0.42, q[1] - Math.cos(an) * s * U * 0.42);
      P.closePath();
    }
    c.globalAlpha = ga * 0.82;
    c.fillStyle = O.acc2;
    c.fill(Gt);
    c.fillStyle = acc;
    c.fill(Gt2);
    c.restore();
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
    c.save();
    begin(c);
    c.globalAlpha = ga;
    const M = mk(cx, cy, U, 0),
      G = kit(c, O, M, U),
      ink = O.ink,
      acc = O.acc;
    const A = new Path2D(),
      B = new Path2D(),
      F = new Path2D(),
      Sh = new Path2D(),
      Ac = new Path2D(),
      A2 = new Path2D();
    const S0 = [-0.18, 0.3],
      Tg = [0.72, 0.12];

    // 1. the detour dotted path drawn FIRST so props sit cleanly on top of the trail (no line cutting through shoe or easel)
    const path = cr(
      [
        S0,
        [-0.14, -0.02],
        [-0.08, -0.45],
        [0.16, -0.78],
        [0.48, -0.64],
        [0.64, -0.78],
        [0.9, -0.58],
        [0.88, -0.28],
        [0.98, 0.02],
        [0.96, 0.48],
        [0.68, 0.72],
        [0.32, 0.8],
        [0.14, 0.56],
        [0.24, 0.39],
        [0.37, 0.32],
      ],
      0,
      10,
    );
    const Dp = new Path2D(),
      fr = sm(a * 1.3);
    pl(Dp, mp(M, path), ok, 0, 4, fr);
    c.save();
    c.setLineDash([1.6 * sc, 4 * sc]);
    c.lineDashOffset = -p * 28 * sc;
    stk(c, Dp, ink, lw * 1.15, ga * 0.82);
    c.restore();
    c.globalAlpha = ga;
    // small hesitant open circle where the detour stops short of the target
    if (fr > 0.96) {
      G.FE(0.37, 0.32, 0.015, 0.015, O.paper);
      G.E(A, 0.37, 0.32, 0.015, 0.015);
    }

    // 2. the archery target boss in subtle 3/4 perspective on a 3-legged wooden easel
    {
      const rxT = (r) => r * 0.88,
        dxSide = 0.048;
      // ground contact shadow lines beneath easel feet
      G.H(Sh, ellP(Tg[0] + 0.01, Tg[1] + 0.495, 0.16, 0.022, 0, 14), Math.max(1.4, 1.8 * sc), 0, 0.75, 2);
      // rear third easel leg (slightly recessed)
      G.L(A, Tg[0] + 0.03, Tg[1] + 0.1, Tg[0] + 0.15, Tg[1] + 0.46, 3);
      // two front easel legs + cross-brace rail
      G.L(B, Tg[0] - 0.035, Tg[1] + 0.18, Tg[0] - 0.115, Tg[1] + 0.49, 4);
      G.L(B, Tg[0] + 0.035, Tg[1] + 0.18, Tg[0] + 0.095, Tg[1] + 0.49, 4);
      G.L(A, Tg[0] - 0.088, Tg[1] + 0.36, Tg[0] + 0.072, Tg[1] + 0.36, 3);
      // thick coiled-straw side rim of target boss (3D extrusion to the right)
      const sideEdge = ellP(Tg[0] + dxSide, Tg[1], rxT(0.205), 0.205, 0, 24, -PI * 0.5, PI * 0.5).concat(
        ellP(Tg[0], Tg[1], rxT(0.205), 0.205, 0, 24, PI * 0.5, -PI * 0.5),
      );
      G.Fi(sideEdge, O.paper);
      G.H(Sh, sideEdge, Math.max(1.3, 1.6 * sc), 0.18);
      G.H(F, sideEdge, Math.max(1.8, 2.2 * sc), -PI * 0.38, 0.65, 5);
      G.Pl(B, sideEdge, 1);
      // concentric target rings (tilted ellipses)
      for (let k = 0; k < 4; k++) {
        const r = 0.205 - k * 0.046;
        G.Fi(ellP(Tg[0], Tg[1], rxT(r), r, 0, 32), O.paper);
        G.E(k % 2 ? A : B, Tg[0], Tg[1], rxT(r), r);
      }
      // alternating ring hatching for crisp graphic depth
      G.H(
        F,
        ellP(Tg[0], Tg[1], rxT(0.159), 0.159, 0, 28).concat(ellP(Tg[0], Tg[1], rxT(0.113), 0.113, 0, 28).reverse()),
        Math.max(1.5, 1.9 * sc),
        PI * 0.25,
      );
      G.H(
        F,
        ellP(Tg[0], Tg[1], rxT(0.205), 0.205, 0, 28).concat(ellP(Tg[0], Tg[1], rxT(0.159), 0.159, 0, 28).reverse()),
        Math.max(2.1, 2.5 * sc),
        -PI * 0.3,
        0.48,
        11,
      );
      // bullseye
      G.FE(Tg[0], Tg[1], rxT(0.032), 0.032, acc);
      G.FE(Tg[0], Tg[1], rxT(0.009), 0.009, O.paper);
    }

    // 3. the detour props — crisp, grounded, layered cleanly over the dotted path
    // business cards: 3D stack with sheet edge lines + top & fanned card
    {
      const cardSh = rect(-0.145, -0.355, 0.025, -0.315);
      alphaFill(c, mp(M, cardSh), ink, 0.1);
      const card = (u, v, rot, top) => {
        const Mc = mk(...M(u, v), U, rot),
          Gc = kit(c, O, Mc, U),
          q = rect(-0.09, -0.052, 0.09, 0.052);
        Gc.Fi(q, O.paper);
        Gc.Pl(top ? B : A, q, 1);
        if (top) {
          Gc.Pl(F, rect(-0.082, -0.044, 0.082, 0.044), 1);
          Gc.L(B, -0.068, -0.018, 0.018, -0.018, 3);
          Gc.L(F, -0.068, 0.01, 0.048, 0.01, 3);
          Gc.L(F, -0.068, 0.026, 0.026, 0.026, 3);
          // small embossed monogram mark
          Gc.E(A, 0.054, -0.016, 0.014, 0.014);
          Gc.FE(0.054, -0.016, 0.005, 0.005, O.acc2);
        }
      };
      for (let k = 0; k < 5; k++) card(-0.072 + (R(k, 8) - 0.5) * 0.012, -0.37 - k * 0.014, -0.08 + (k % 2) * 0.012, k == 4);
      // fanned top card with soft cast shadow
      alphaFill(c, mp(mk(...M(0.058, -0.455), U, 0.34), rect(-0.09, -0.052, 0.09, 0.052)), ink, 0.14);
      card(0.05, -0.468, 0.34, 1);
    }

    // tabbed manila folders with peeking ruled sheets & a tiny metal paperclip
    for (let k = 0; k < 3; k++) {
      const Mf = mk(...M(0.47, -0.705 + k * 0.036), U, -0.11 + k * 0.09),
        Gf = kit(c, O, Mf, U),
        tb = cr(
          [
            [-0.112 + k * 0.076, -0.05],
            [-0.106 + k * 0.076, -0.082],
            [-0.036 + k * 0.076, -0.082],
            [-0.03 + k * 0.076, -0.05],
          ],
          0,
          3,
        ),
        q = rect(-0.132, -0.05, 0.132, 0.115);
      // subtle shadow tucked beneath front layers
      if (k > 0) alphaFill(c, mp(Mf, rect(-0.125, -0.04, 0.135, 0.122)), ink, 0.11);
      // peeking ruled sheet of paper inside folder
      const pg = rect(-0.118, -0.068, 0.115, 0.03);
      Gf.Fi(pg, O.paper);
      Gf.Pl(A, pg, 1);
      for (const y of [-0.054, -0.042]) Gf.L(F, -0.098, y, 0.088, y, 2);
      if (k == 1) {
        // small metal paperclip gripping the top sheet edge
        Gf.Cv(
          B,
          [
            [0.068, -0.032],
            [0.068, -0.074],
            [0.086, -0.074],
            [0.086, -0.025],
          ],
          0,
          3,
        );
      }
      Gf.Fi(tb, O.paper);
      Gf.Pl(B, tb, 1);
      Gf.H(k == 0 ? Ac : k == 1 ? A2 : F, tb, Math.max(1.2, 1.5 * sc), 0);
      Gf.Fi(q, O.paper);
      Gf.Pl(B, q, 1);
      // folded spine shadow band
      Gf.L(F, -0.126, 0.098, 0.126, 0.098, 3);
      Gf.L(F, -0.126, -0.038, 0.126, -0.038, 2);
    }

    // over-ear studio headphones: padded headband, slider yokes, 3D earcups, coiled cable + jack plug
    {
      const hx = 0.92,
        hy = -0.42;
      // outer headband shell + inner stitched cushion
      G.Cv(
        B,
        [
          [hx - 0.082, hy + 0.052],
          [hx - 0.08, hy - 0.064],
          [hx, hy - 0.116],
          [hx + 0.08, hy - 0.064],
          [hx + 0.082, hy + 0.052],
        ],
        0,
        8,
      );
      G.Cv(
        A,
        [
          [hx - 0.064, hy + 0.044],
          [hx - 0.062, hy - 0.05],
          [hx, hy - 0.094],
          [hx + 0.062, hy - 0.05],
          [hx + 0.064, hy + 0.044],
        ],
        0,
        8,
      );
      // headband padding stitch ticks
      G.Cv(
        F,
        [
          [hx - 0.042, hy - 0.09],
          [hx, hy - 0.104],
          [hx + 0.042, hy - 0.09],
        ],
        0,
        5,
      );
      for (const s of [-1, 1]) {
        const ex = hx + s * 0.082,
          ey = hy + 0.084;
        // metal fork/yoke slider bracket
        G.L(B, hx + s * 0.072, hy + 0.025, ex + s * 0.012, ey - 0.028, 2);
        G.L(B, ex + s * 0.012, ey - 0.028, ex + s * 0.016, ey + 0.005, 2);
        // plush inner earpad cushion
        G.FE(ex - s * 0.01, ey, 0.022, 0.046, O.paper, s * 0.08);
        G.H(Sh, ellP(ex - s * 0.01, ey, 0.022, 0.046, s * 0.08, 16), Math.max(1.4, 1.7 * sc), PI * 0.5, 0.68, s + 2);
        G.E(A, ex - s * 0.01, ey, 0.022, 0.046, s * 0.08);
        // outer brushed cup housing
        G.FE(ex + s * 0.01, ey, 0.024, 0.042, O.paper, s * 0.08);
        G.E(B, ex + s * 0.01, ey, 0.024, 0.042, s * 0.08);
        G.E(A, ex + s * 0.012, ey, 0.013, 0.026, s * 0.08);
      }
      // coiled studio cable ending in tiny 3.5mm jack plug
      const coil = [];
      for (let k = 0; k <= 26; k++) {
        const t = k / 26,
          bx = hx + 0.084 - t * 0.09,
          by = hy + 0.13 + t * 0.115 + Math.sin(t * 2) * 0.01;
        coil.push([bx + Math.sin(t * TAU * 4.5) * 0.011, by + Math.cos(t * TAU * 4.5) * 0.005]);
      }
      G.Pl(F, coil, 0);
      const jx = coil[coil.length - 1];
      G.Pl(A, rect(jx[0] - 0.022, jx[1] - 0.007, jx[0] + 0.002, jx[1] + 0.007), 1);
      G.L(B, jx[0] - 0.022, jx[1], jx[0] - 0.042, jx[1], 2);
    }

    // running shoe / trainers with sculpted midsole, tread lugs, laces & hang-tag ($)
    {
      const Ms = mk(...M(0.62, 0.62), U, 0),
        Gs = kit(c, O, Ms, U);
      // ground contact shadow beneath sole
      alphaFill(c, mp(Ms, ellP(0.015, 0.06, 0.195, 0.018, 0, 18)), ink, 0.13);
      Gs.H(Sh, ellP(0.015, 0.06, 0.185, 0.014, 0, 16), Math.max(1.4, 1.8 * sc), 0, 0.72, 6);

      // upper silhouette (crisp sharp heel & sole corners — no blobby rounded sole!)
      const sh = [
        [-0.165, 0.048],
        [-0.168, -0.02],
        [-0.158, -0.072],
        [-0.128, -0.088],
        [-0.08, -0.065],
        [-0.032, -0.105],
        [-0.008, -0.095],
        [0.055, -0.05],
        [0.142, -0.026],
        [0.19, 0.004],
        [0.192, 0.032],
        [0.182, 0.048],
      ];
      Gs.Fi(sh, O.paper);
      // midsole wedge separating upper from tread
      const mid = [
        [-0.166, 0.016],
        [0.19, 0.024],
        [0.182, 0.048],
        [-0.165, 0.048],
      ];
      Gs.H(F, mid, Math.max(1.5, 1.9 * sc), -PI * 0.32, 0.65, 3);
      Gs.L(A, -0.166, 0.016, 0.19, 0.024, 3);
      Gs.L(A, -0.165, 0.036, 0.186, 0.038, 3);
      // waffle tread lugs underneath outsole
      for (let k = 0; k < 10; k++) {
        const tx = -0.145 + k * 0.034;
        Gs.L(A, tx, 0.048, tx + 0.018, 0.048, 2);
        Gs.L(F, tx + 0.008, 0.036, tx + 0.002, 0.048, 2);
      }
      // quarter panel seam, heel counter & toe mudguard stitch
      Gs.Cv(
        F,
        [
          [-0.162, -0.02],
          [-0.115, -0.015],
          [-0.095, 0.018],
        ],
        0,
        4,
      );
      Gs.Cv(
        A,
        [
          [0.095, 0.022],
          [0.118, -0.005],
          [0.175, -0.004],
        ],
        0,
        4,
      );
      Gs.Cv(
        A,
        [
          [-0.125, -0.072],
          [-0.088, -0.056],
          [-0.048, -0.068],
        ],
        0,
        4,
      );
      // crisp upper contour
      Gs.Pl(B, sh, 1);
      // crisscrossed shoelaces + small tied bow loop
      for (let k = 0; k < 4; k++) {
        const lx = -0.022 + k * 0.024,
          ly = -0.09 + k * 0.012;
        Gs.L(B, lx - 0.008, ly + 0.008, lx + 0.018, ly - 0.006, 2);
        Gs.L(A, lx - 0.006, ly - 0.002, lx + 0.016, ly + 0.008, 2);
      }
      Gs.E(A, -0.028, -0.116, 0.018, 0.009, -0.45);
      Gs.E(A, -0.002, -0.112, 0.017, 0.008, 0.55);

      // hanging tag string from top eyelet to notched cardstock price tag ($)
      Gs.Cv(
        F,
        [
          [0.028, -0.068],
          [0.072, -0.165],
          [0.132, -0.19],
        ],
        0,
        5,
      );
      const tq = [
        [0.132, -0.222],
        [0.222, -0.222],
        [0.222, -0.158],
        [0.132, -0.158],
        [0.115, -0.19],
      ];
      alphaFill(c, mp(Ms, tq).map((pt) => [pt[0] + sc * 1.1, pt[1] + sc * 1.1]), ink, 0.14);
      Gs.Fi(tq, O.paper);
      Gs.Pl(A, tq, 1);
      Gs.E(A, 0.134, -0.19, 0.007, 0.007);
      Gs.T('$', 0.18, -0.19, U * 0.044, ink, `${U * 0.044}px ${MONO}`);
    }

    // 4. the direct strike: crisp accent arrow with fletching & barbed tip touching target face
    const st = sm(a * 1.8 - 0.6),
      an = Math.atan2(Tg[1] - S0[1], Tg[0] - S0[0]),
      tipDist = Math.hypot(Tg[0] - S0[0], Tg[1] - S0[1]) - 0.22,
      E = [S0[0] + Math.cos(an) * tipDist * st, S0[1] + Math.sin(an) * tipDist * st];
    G.L(Ac, S0[0], S0[1], E[0], E[1], 4);
    if (st > 0.25) {
      // delicate fletching feathers near S0
      for (const sgn of [-1, 1]) {
        const fx = S0[0] + Math.cos(an) * 0.048,
          fy = S0[1] + Math.sin(an) * 0.048;
        G.L(Ac, fx, fy, fx - Math.cos(an - sgn * 0.52) * 0.04, fy - Math.sin(an - sgn * 0.52) * 0.04, 2);
      }
    }
    if (st > 0.94) {
      // crisp barbed arrowhead
      G.Fi(
        [
          [E[0] + Math.cos(an) * 0.048, E[1] + Math.sin(an) * 0.048],
          [E[0] + Math.cos(an + 2.55) * 0.04, E[1] + Math.sin(an + 2.55) * 0.04],
          [E[0] + Math.cos(an) * 0.008, E[1] + Math.sin(an) * 0.008],
          [E[0] + Math.cos(an - 2.55) * 0.04, E[1] + Math.sin(an - 2.55) * 0.04],
        ],
        acc,
      );
    }
    // grounded starting node S0
    G.FE(S0[0], S0[1], 0.025, 0.025, O.paper);
    G.E(B, S0[0], S0[1], 0.025, 0.025);
    G.FE(S0[0], S0[1], 0.013, 0.013, ink);

    G.T(
      'the real thing',
      (S0[0] + Tg[0]) / 2 - 0.08,
      (S0[1] + Tg[1]) / 2 + 0.075,
      U * 0.048,
      acc,
      `italic ${U * 0.048}px ${O.C.meta}`,
      'center',
      an,
    );

    c.globalAlpha = ga;
    stk(c, Sh, ink, lw * 0.42, ga * 0.45);
    stk(c, F, ink, lw * 0.46, ga * 0.72);
    stk(c, A2, O.acc2, lw * 0.72, ga);
    stk(c, A, ink, lw * 0.8, ga);
    stk(c, B, ink, lw * 1.18, ga);
    stk(c, Ac, acc, lw * 2.1, ga);
    c.restore();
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
    c.save();
    begin(c);
    c.globalAlpha = ga;
    const M = mk(cx, cy, U, 0),
      G = kit(c, O, M, U),
      ink = O.ink,
      acc = O.acc;
    const A = new Path2D(),
      B = new Path2D(),
      F = new Path2D(),
      Sh = new Path2D(),
      Ac = new Path2D(),
      AcF = new Path2D(),
      Au = new Path2D(),
      Vn = new Path2D();

    // engraved map frame with subtle cast shadow & minimal neatline degree ticks
    const outer = rect(-0.28, -0.96, 0.96, 0.06),
      inner = rect(-0.25, -0.93, 0.93, 0.03);
    const fSh = [
      [0.96, -0.94],
      [0.985, -0.94],
      [0.985, 0.085],
      [-0.255, 0.085],
      [-0.255, 0.06],
      [0.96, 0.06],
    ];
    alphaFill(c, mp(M, fSh), ink, 0.14);
    G.H(Sh, fSh, Math.max(1.4, 1.7 * sc), -PI * 0.25);
    G.Fi(outer, O.paper);
    G.Pl(B, outer, 1);
    G.Pl(A, inner, 1);
    for (let u = -0.15; u < 0.92; u += 0.15) {
      G.L(F, u, -0.96, u, -0.93, 1);
      G.L(F, u, 0.03, u, 0.06, 1);
    }
    for (let v = -0.8; v < 0.02; v += 0.16) {
      G.L(F, -0.28, v, -0.25, v, 1);
      G.L(F, 0.93, v, 0.96, v, 1);
    }

    // clip ALL map geography, mountains, labels, and route cleanly inside the inner neatline!
    const Rt = new Path2D();
    clipPoly(c, mp(M, inner), () => {
      // subtle latitude/longitude graticule hairlines
      for (const u of [0.02, 0.32, 0.62]) G.L(F, u, -0.93, u, 0.03, 4);
      for (const v of [-0.62, -0.3]) G.L(F, -0.25, v, 0.93, v, 4);

      // refined seas with coastal shoreline echo contour: Mediterranean (Italian boot + Levant), Black Sea, Caspian, Persian Gulf
      const sea = (pts) => {
        const q = cr(pts, 1, 6);
        alphaFill(c, mp(M, q), ink, 0.045);
        G.Pl(A, q, 1);
        G.H(F, q, Math.max(2.2, 2.7 * sc), 0);
        // subtle copperplate coastal ripple echo
        let cu = 0,
          cv = 0;
        for (const pt of pts) {
          cu += pt[0];
          cv += pt[1];
        }
        cu /= pts.length;
        cv /= pts.length;
        const innerEcho = pts.map((pt) => [cu + (pt[0] - cu) * 0.86, cv + (pt[1] - cv) * 0.82]);
        G.Cv(F, innerEcho, 1, 4);
      };
      // Mediterranean (stylized Italy dipping down-right, Adriatic, Greece, Levant)
      sea([
        [-0.26, -0.38],
        [-0.17, -0.45],
        [-0.12, -0.41],
        [-0.08, -0.52],
        [-0.02, -0.48],
        [0.02, -0.56],
        [0.09, -0.48],
        [0.14, -0.51],
        [0.24, -0.45],
        [0.34, -0.46],
        [0.37, -0.39],
        [0.33, -0.32],
        [0.2, -0.33],
        [0.08, -0.27],
        [-0.02, -0.28],
        [-0.11, -0.33],
        [-0.2, -0.31],
        [-0.26, -0.32],
      ]);
      // Black Sea
      sea([
        [0.19, -0.68],
        [0.28, -0.74],
        [0.4, -0.72],
        [0.42, -0.64],
        [0.35, -0.59],
        [0.24, -0.61],
      ]);
      // Caspian Sea
      sea([
        [0.52, -0.78],
        [0.57, -0.75],
        [0.58, -0.65],
        [0.59, -0.54],
        [0.54, -0.51],
        [0.5, -0.58],
        [0.51, -0.68],
      ]);
      // Persian Gulf
      sea([
        [0.48, -0.29],
        [0.55, -0.32],
        [0.65, -0.24],
        [0.62, -0.17],
        [0.53, -0.2],
      ]);

      // Hindu Kush alpine mountain range tucked cleanly inside the frame leading to Sar-i-Sang
      const peaks = [
        [0.54, -0.38, 0.048],
        [0.59, -0.42, 0.06],
        [0.64, -0.45, 0.055],
        [0.68, -0.49, 0.072],
        [0.73, -0.46, 0.064],
        [0.76, -0.52, 0.078],
        [0.8, -0.48, 0.066],
        [0.84, -0.53, 0.07],
        [0.87, -0.47, 0.052],
        [0.65, -0.58, 0.046],
        [0.72, -0.61, 0.056],
      ];
      for (const [u, v, h] of peaks) {
        const w = h * 0.92;
        const tri = [
          [u - w, v],
          [u, v - h],
          [u + w, v],
        ];
        G.Fi(tri, O.paper);
        G.Pl(B, tri, 0);
        // ridge spine + right-slope shadow hatching
        G.L(A, u, v - h, u + w * 0.14, v, 2);
        G.H(
          F,
          [
            [u, v - h],
            [u + w, v],
            [u + w * 0.14, v],
          ],
          Math.max(1.2, 1.45 * sc),
          PI * 0.36,
        );
      }

      // Florence and Sar-i-Sang
      const Fl = [-0.14, -0.59],
        Sg = [0.83, -0.63];
      // delicate outer ring + 5-point star for Firenze
      G.E(A, Fl[0], Fl[1], 0.032, 0.032);
      {
        const q = M(...Fl),
          r = U * 0.02;
        const st = [];
        for (let k = 0; k < 10; k++) {
          const an = -PI / 2 + (k * PI) / 5,
            rr = k % 2 ? r * 0.44 : r;
          st.push([q[0] + Math.cos(an) * rr, q[1] + Math.sin(an) * rr]);
        }
        if (ok(q[0], q[1], r)) fillP(c, st, ink);
      }
      G.T('Firenze', Fl[0], Fl[1] + 0.075, U * 0.042, ink, `italic ${U * 0.042}px ${O.C.meta}`);

      const dm = [
        [Sg[0], Sg[1] - 0.036],
        [Sg[0] + 0.026, Sg[1]],
        [Sg[0], Sg[1] + 0.036],
        [Sg[0] - 0.026, Sg[1]],
      ];
      G.Fi(dm, acc);
      G.Pl(Ac, dm, 1);
      G.E(Ac, Sg[0], Sg[1], 0.048, 0.048);
      G.T('Sar-i-Sang', Sg[0] - 0.04, Sg[1] - 0.145, U * 0.042, ink, `italic ${U * 0.042}px ${O.C.meta}`);
      G.T('7,000 ft', Sg[0] - 0.04, Sg[1] - 0.088, U * 0.036, O.ink2, `${U * 0.036}px ${MONO}`);

      // the route, animated on arrival with tiny way-dots & arrival chevron
      const way = [
        Fl,
        [-0.02, -0.58],
        [0.14, -0.37],
        [0.37, -0.41],
        [0.48, -0.45],
        [0.65, -0.54],
        [Sg[0] - 0.048, Sg[1] + 0.008],
      ];
      const rt = cr(way, 0, 10),
        rFr = sm(a * 1.5 - 0.2);
      pl(Rt, mp(M, rt), ok, 0, 4, rFr);
      for (let k = 1; k < way.length - 1; k++) {
        if (rFr > k / way.length) G.FE(way[k][0], way[k][1], 0.009, 0.009, acc);
      }
      if (rFr > 0.94) {
        const ax = Sg[0] - 0.048,
          ay = Sg[1] + 0.008;
        G.Fi(
          [
            [ax + 0.015, ay - 0.008],
            [ax - 0.018, ay - 0.016],
            [ax - 0.01, ay + 0.014],
          ],
          acc,
        );
      }
      G.T('≈ 4,000 miles', 0.21, -0.175, U * 0.043, acc, `italic ${U * 0.043}px ${O.C.meta}`);

      // engraved 4-point compass rose
      {
        const q = [-0.15, -0.115],
          r = 0.052;
        G.E(A, q[0], q[1], r, r);
        G.E(F, q[0], q[1], r * 0.78, r * 0.78);
        // cardinal spikes
        G.Fi(
          [
            [q[0], q[1] - r * 1.48],
            [q[0] + r * 0.26, q[1]],
            [q[0], q[1]],
          ],
          ink,
        );
        G.Pl(
          A,
          [
            [q[0], q[1] - r * 1.48],
            [q[0] - r * 0.26, q[1]],
            [q[0], q[1]],
          ],
          1,
        );
        G.Fi(
          [
            [q[0], q[1] + r * 1.05],
            [q[0] - r * 0.2, q[1]],
            [q[0], q[1]],
          ],
          ink,
        );
        G.L(A, q[0] - r * 0.9, q[1], q[0] + r * 0.9, q[1], 2);
        G.T('N', q[0], q[1] - r * 1.88, U * 0.032, ink, `${U * 0.032}px ${MONO}`);
      }
    });

    // the raw lapis lazuli mineral specimen: asymmetric multi-faceted crystal with per-facet lighting, calcite veins, pyrite flecks & ground shadow
    const sg = sm(a * 1.8 - 0.5);
    if (sg > 0.01) {
      c.globalAlpha = ga * sg;
      const ox = 0.12,
        oy = 0.43 + (1 - sg) * 0.05;
      // grounded contact shadow beneath rock
      alphaFill(c, mp(M, ellP(ox + 0.025, oy + 0.155, 0.19, 0.028, 0, 18)), ink, 0.16);
      G.H(Sh, ellP(ox + 0.025, oy + 0.155, 0.18, 0.022, 0, 16), Math.max(1.3, 1.6 * sc), 0, 0.72, 9);

      const Ms = mk(...M(ox, oy), U, 0.06 * d),
        Gs = kit(c, O, Ms, U);
      // outer rock silhouette vertices (7 asymmetric mineral facets meeting interior ridge apexes)
      const v0 = [-0.21, 0.02],
        v1 = [-0.15, -0.12],
        v2 = [-0.01, -0.18],
        v3 = [0.13, -0.12],
        v4 = [0.21, -0.01],
        v5 = [0.15, 0.11],
        v6 = [0.01, 0.155],
        v7 = [-0.13, 0.12];
      const pA = [-0.045, -0.04],
        pB = [0.07, 0.02];
      const stn = [v0, v1, v2, v3, v4, v5, v6, v7];
      const facets = [
        { pts: [v0, v1, pA], wash: 0.06, st: 2.6, ang: 0.45, cross: 0 }, // lit upper-left
        { pts: [v1, v2, pA], wash: 0.04, st: 3.1, ang: -0.2, cross: 0 }, // brightest crown facet
        { pts: [v2, v3, pB, pA], wash: 0.12, st: 2.0, ang: 0.25, cross: 0 }, // midtone main plane
        { pts: [v3, v4, pB], wash: 0.19, st: 1.55, ang: 0.55, cross: 1 }, // deep shadow right
        { pts: [v4, v5, pB], wash: 0.25, st: 1.35, ang: -0.35, cross: 1 }, // deepest lower-right
        { pts: [v5, v6, pB], wash: 0.21, st: 1.45, ang: 0.15, cross: 1 }, // shadow base-right
        { pts: [v6, v7, pA, pB], wash: 0.15, st: 1.85, ang: -0.5, cross: 0 }, // lower front bevel
        { pts: [v7, v0, pA], wash: 0.1, st: 2.2, ang: 0.85, cross: 0 }, // left cheek facet
      ];
      Gs.Fi(stn, O.paper);
      for (const f of facets) {
        alphaFill(c, mp(Ms, f.pts), acc, f.wash);
        Gs.H(AcF, f.pts, Math.max(1.2, f.st * sc * 0.72), f.ang);
        if (f.cross) Gs.H(AcF, f.pts, Math.max(1.8, f.st * sc * 1.1), f.ang + PI * 0.46);
      }
      // crisp dihedral facet edges + outer silhouette
      for (const [q0, q1] of [
        [v1, pA],
        [v2, pA],
        [v0, pA],
        [v7, pA],
        [pA, pB],
        [v3, pB],
        [v4, pB],
        [v5, pB],
        [v6, pB],
      ])
        Gs.L(A, ...q0, ...q1, 3);
      Gs.Pl(B, stn, 1);

      // delicate pale calcite veins knocked out across the ultramarine facets
      Gs.Cv(
        Vn,
        [
          [-0.16, 0.05],
          [-0.08, 0.02],
          [-0.01, 0.06],
          [0.08, 0.04],
          [0.14, 0.075],
        ],
        0,
        5,
      );
      Gs.Cv(
        Vn,
        [
          [-0.01, 0.06],
          [0.03, 0.11],
        ],
        0,
        4,
      );

      // metallic gold pyrite inclusions with hairline dark outlines so they glint cleanly on any theme
      const flecks = [
        [-0.09, -0.08, 0.01],
        [0.02, -0.09, 0.008],
        [-0.12, 0.04, 0.011],
        [0.05, -0.01, 0.013],
        [0.11, -0.05, 0.008],
        [0.09, 0.06, 0.01],
        [-0.02, 0.09, 0.009],
        [-0.06, -0.01, 0.007],
        [0.14, 0.01, 0.007],
      ];
      for (const [fu, fv, fr] of flecks) {
        const dmP = [
          [fu, fv - fr * 1.25],
          [fu + fr, fv],
          [fu, fv + fr * 1.25],
          [fu - fr, fv],
        ];
        Gs.Fi(dmP, O.acc2);
        Gs.Pl(Au, dmP, 1);
      }
    }

    // sculpted Renaissance stone/bronze mortar & hourglass pestle + grounded conical spill of ground ultramarine
    const mg = sm(a * 1.8 - 0.7);
    if (mg > 0.01) {
      c.globalAlpha = ga * mg;
      const mx = 0.61,
        my = 0.5,
        baseV = my + 0.165;
      // grounded contact shadow beneath mortar foot and spilled powder pile
      alphaFill(c, mp(M, ellP(mx + 0.03, baseV + 0.008, 0.19, 0.022, 0, 18)), ink, 0.16);
      G.H(Sh, ellP(mx + 0.03, baseV + 0.008, 0.175, 0.018, 0, 16), Math.max(1.3, 1.6 * sc), 0, 0.72, 13);

      // classic turned mortar silhouette (flared rolled lip, swelling body, collared neck, pedestal foot)
      const body = [
        [mx - 0.175, my - 0.065],
        [mx - 0.16, my + 0.03],
        [mx - 0.095, my + 0.105],
        [mx - 0.076, my + 0.12],
        [mx - 0.108, baseV],
        [mx + 0.108, baseV],
        [mx + 0.076, my + 0.12],
        [mx + 0.095, my + 0.105],
        [mx + 0.16, my + 0.03],
        [mx + 0.175, my - 0.065],
      ];
      const bodySmooth = cr(body.slice(0, 4), 0, 6)
        .concat([[mx - 0.108, baseV], [mx + 0.108, baseV]])
        .concat(cr(body.slice(6), 0, 6));
      G.Fi(bodySmooth, O.paper);
      // turned lathe contour hatching on right shadow side
      const shadowSide = [
        [mx + 0.02, my - 0.03],
        [mx + 0.175, my - 0.065],
        [mx + 0.16, my + 0.03],
        [mx + 0.095, my + 0.105],
        [mx + 0.076, my + 0.12],
        [mx + 0.108, baseV],
        [mx + 0.02, baseV],
      ];
      G.H(F, shadowSide, Math.max(1.5, 1.85 * sc), PI * 0.48, 0.85, 2);
      G.H(Sh, [
        [mx + 0.07, my - 0.04],
        [mx + 0.175, my - 0.065],
        [mx + 0.16, my + 0.03],
        [mx + 0.095, my + 0.105],
        [mx + 0.076, my + 0.12],
        [mx + 0.108, baseV],
        [mx + 0.065, baseV],
      ], Math.max(1.7, 2.1 * sc), 0.12, 0.72, 7);
      // crisp outline + collared foot rings
      G.Pl(B, bodySmooth, 1);
      G.L(A, mx - 0.088, my + 0.112, mx + 0.088, my + 0.112, 3);
      G.L(A, mx - 0.098, baseV - 0.018, mx + 0.098, baseV - 0.018, 3);

      // thick rolled mortar rim showing real stone wall thickness
      G.FE(mx, my - 0.065, 0.176, 0.044, O.paper);
      G.E(B, mx, my - 0.065, 0.176, 0.044);
      G.E(A, mx, my - 0.065, 0.142, 0.03);

      // mound of vibrant ground ultramarine pigment inside the bowl
      const pig = ellP(mx, my - 0.062, 0.132, 0.026, 0, 20);
      alphaFill(c, mp(M, pig), acc, 0.34);
      G.E(AcF, mx, my - 0.062, 0.132, 0.026);
      G.H(AcF, pig, Math.max(1.0, 1.25 * sc), 0);

      // sculpted hourglass pestle (rounded crushing foot submerged in powder, waisted handle, bulbous knob top)
      const p0 = [mx + 0.035, my - 0.068],
        p1 = [mx + 0.21, my - 0.345],
        dx = p1[0] - p0[0],
        dy = p1[1] - p0[1],
        L = Math.hypot(dx, dy),
        nx = -dy / L,
        ny = dx / L,
        ptAt = (s, w) => [p0[0] + dx * s + nx * w, p0[1] + dy * s + ny * w];
      const pestle = [
        ptAt(0, -0.024),
        ptAt(0.28, -0.018),
        ptAt(0.62, -0.013),
        ptAt(0.9, -0.025),
        ptAt(1.0, -0.024),
        ptAt(1.05, 0),
        ptAt(1.0, 0.024),
        ptAt(0.9, 0.025),
        ptAt(0.62, 0.013),
        ptAt(0.28, 0.018),
        ptAt(0, 0.024),
      ];
      G.Fi(pestle, O.paper);
      // right-side shading along pestle length
      G.L(F, ...ptAt(0.08, 0.008), ...ptAt(0.96, 0.012), 4);
      G.Pl(B, pestle, 1);
      // faint pigment coating at bottom grinding head
      G.L(AcF, ...ptAt(0.0, -0.024), ...ptAt(0.0, 0.024), 2);

      // neat conical pile of loose spilled ultramarine powder grounded right beside the mortar foot!
      const pile = [
        [mx + 0.125, baseV],
        [mx + 0.17, baseV - 0.042],
        [mx + 0.205, baseV - 0.056],
        [mx + 0.242, baseV - 0.036],
        [mx + 0.282, baseV],
      ];
      alphaFill(c, mp(M, pile), acc, 0.36);
      G.H(AcF, pile, Math.max(1.0, 1.2 * sc), -0.35);
      G.Cv(Ac, pile, 0, 4);
      for (let k = 0; k < 14; k++) {
        const u = mx + 0.125 + R(k, 31) * 0.185,
          v = baseV + 0.002 - R(k, 32) * R(k, 33) * 0.038,
          q = M(u, v);
        if (ok(q[0], q[1], 2)) {
          AcF.moveTo(q[0] + sc * 0.85, q[1]);
          AcF.arc(q[0], q[1], sc * (0.55 + R(k, 34) * 0.75), 0, TAU);
        }
      }
      G.T('×10 the stone', mx + 0.055, my + 0.255, U * 0.042, O.ink2, `italic ${U * 0.042}px ${O.C.meta}`);
    }

    c.globalAlpha = ga;
    stk(c, Sh, ink, lw * 0.4, ga * 0.42);
    stk(c, F, ink, lw * 0.45, ga * 0.72);
    stk(c, Vn, O.paper, lw * 1.15, ga * 0.88);
    stk(c, Au, ink, lw * 0.45, ga * 0.75);
    stk(c, A, ink, lw * 0.8, ga);
    stk(c, B, ink, lw * 1.15, ga);
    stk(c, AcF, acc, lw * 0.72, ga * 0.92);
    stk(c, Ac, acc, lw * 1.05, ga);
    c.save();
    c.setLineDash([4 * sc, 3 * sc]);
    c.lineDashOffset = -p * 20 * sc;
    stk(c, Rt, acc, lw * 1.5, ga);
    c.restore();
    c.restore();
  }
  // mantle: an arched gilt panel after Lippi's Madonna and Child; the only ultramarine is her mantle, the halos are gold leaf (figures faceless)

  // sunsets: Chesterton's remedy, a ledger of sunsets in which the thousandth is drawn as bright as the first

  K.register('colorsofhercoat', { id: 'lapis', label: 'Lapis road', draw: lapis });

  /* ======================= THE THIRD CHAIR ======================= */
  // a library chair in profile at (u,v) (feet), size s, facing dir (+1 right)
  const chS = (G, P, F, A, u, v, s, dir, sc) => {
    const X = (x, y) => [u + x * s * dir, v + y * s];
    const L = (a, b, st) => G.L(P, ...X(...a), ...X(...b), st || 4);
    // curved S-back uprights & chamfered crest rail
    G.Cv(P, [X(-0.145, 0), X(-0.135, -0.27), X(-0.165, -0.52), X(-0.205, -0.78)], 0, 6);
    G.Cv(P, [X(-0.112, -0.27), X(-0.124, -0.5), X(-0.162, -0.76)], 0, 6);
    L([-0.205, -0.78], [-0.162, -0.76], 3);
    // front tapered leg + faint rear stretcher depth leg
    L([0.132, 0], [0.118, -0.27]);
    G.L(A, ...X(0.085, -0.02), ...X(0.075, -0.27), 3);
    // contoured seat plank with beveled overhang & wood-grain hatch
    const seat = [X(-0.18, -0.27), X(0.165, -0.27), X(0.172, -0.302), X(-0.172, -0.312)];
    G.Fi(seat, null);
    G.Pl(P, seat, 1);
    G.H(F, seat, Math.max(1.3, 1.6 * sc), 0);
    // side stretcher & subtle apron bar under seat
    L([-0.14, -0.105], [0.126, -0.105]);
    G.L(A, ...X(-0.138, -0.245), ...X(0.118, -0.245), 3);
    // back rails
    for (const y of [-0.46, -0.58, -0.68]) L([-0.165 - (y + 0.46) * 0.14, y], [-0.118 - (y + 0.46) * 0.14, y], 2);
  };
  // the reading-room chair seen from behind, square on: arched crest rail, turned spindles, beveled saddle seat, splayed legs
  const chB = (G, P, F, A, u, v, s, sc) => {
    const X = (x, y) => [u + x * s, v + y * s];
    const L = (a, b, st) => G.L(P, ...X(...a), ...X(...b), st || 4);
    // slightly splayed rear legs & front inner legs
    L([-0.155, 0], [-0.136, -0.29]);
    L([0.155, 0], [0.136, -0.29]);
    G.L(A, ...X(-0.112, -0.025), ...X(-0.108, -0.29), 3);
    G.L(A, ...X(0.112, -0.025), ...X(0.108, -0.29), 3);
    // outer back stiles sweeping slightly outward to the crest
    G.Cv(P, [X(-0.136, -0.32), X(-0.142, -0.56), X(-0.152, -0.765)], 0, 5);
    G.Cv(P, [X(0.136, -0.32), X(0.142, -0.56), X(0.152, -0.765)], 0, 5);
    // gently arched crest rail
    const crestTop = [X(-0.16, -0.77), X(0, -0.81), X(0.16, -0.77)];
    const crestBot = [X(-0.152, -0.708), X(0, -0.742), X(0.152, -0.708)];
    G.Cv(P, crestTop, 0, 6);
    G.Cv(P, crestBot, 0, 6);
    L([-0.16, -0.77], [-0.152, -0.708], 2);
    L([0.16, -0.77], [0.152, -0.708], 2);
    // subtle lower horizontal back rail + 3 turned spindles with mid-bead tick
    L([-0.14, -0.4], [0.14, -0.4], 3);
    for (const x of [-0.07, 0, 0.07]) {
      L([x, -0.33], [x * 1.03, -0.735], 3);
      G.L(F, ...X(x - 0.008, -0.54), ...X(x + 0.008, -0.54), 1);
    }
    // contoured saddle seat with beveled thickness edge
    const seat = [X(-0.175, -0.29), X(0.175, -0.29), X(0.156, -0.332), X(-0.156, -0.332)];
    G.Pl(P, seat, 1);
    G.H(F, seat, Math.max(1.4, 1.8 * sc), 0);
    // crisp H-stretcher cross rails
    L([-0.148, -0.118], [0.148, -0.118], 3);
    G.L(A, ...X(-0.11, -0.145), ...X(0.11, -0.145), 3);
  };
  // chairs: the empty library at night under the lit stacks; his old chair at the desk as a dotted ghost with its notebook, the chair he pulled
  // out beside it, his groceries on the floor, and behind him the third chair, in the accent
  function chairs(c, O) {
    const { a, ok, sc, p } = O;
    if (a < 0.01) return;
    const { U, d, lw, cx, cy, ga } = base(O, 1.5, 0.92);
    c.save();
    begin(c);
    c.globalAlpha = ga;
    const M = mk(cx, cy, U, 0),
      G = kit(c, O, M, U),
      ink = O.ink,
      acc = O.acc;
    const A = new Path2D(),
      B = new Path2D(),
      F = new Path2D(),
      Sh = new Path2D(),
      Gh = new Path2D(),
      Ac = new Path2D(),
      AcF = new Path2D();
    const fl = 0.66,
      sh0 = -0.96,
      sh1 = -0.08,
      su0 = -0.28,
      su1 = 1.0;

    // soft warm pendant lamp wall washes (NO generic radial comb rays!)
    for (let k = 0; k < 4; k++) {
      const u = su0 + 0.14 + k * 0.32,
        lit = sm(a * 3 - k * 0.45);
      if (lit > 0.02) {
        const pool = [
          [u - 0.045, sh0 - 0.018],
          [u + 0.045, sh0 - 0.018],
          [u + 0.21, sh0 + 0.36],
          [u - 0.21, sh0 + 0.36],
        ];
        alphaFill(c, mp(M, pool), O.acc2, 0.085 * lit);
      }
    }

    // the stacks along the back wall: three shelves of varied vintage spines, architectural shelf lips & bay stiles
    for (const u of [su0 + 0.32, su0 + 0.65, su0 + 0.97]) G.L(F, u, sh0 + 0.06, u, sh1 + 0.02, 4);
    for (let r = 0; r < 3; r++) {
      const vb = sh0 + 0.12 + r * 0.28,
        shelfY = vb + 0.24;
      // shelf board with thickness lip & underside shadow hatching
      const sLip = rect(su0, shelfY, su1, shelfY + 0.022);
      G.Fi(sLip, O.paper);
      G.H(Sh, sLip, Math.max(1.3, 1.55 * sc), 0);
      G.Pl(B, sLip, 1);

      let u = su0 + 0.012,
        k = r * 100;
      while (u < su1 - 0.032) {
        const wd = 0.018 + R(k, 1) * 0.024,
          ht = 0.145 + R(k, 2) * 0.075,
          lean = R(k, 3) < 0.075 && u < su1 - 0.14;
        if (R(k, 4) < 0.055) {
          // dark shadow pocket in shelf gap behind missing book
          G.H(Sh, rect(u, shelfY - 0.13, u + wd * 1.45, shelfY), Math.max(1.5, 1.9 * sc), PI * 0.25, 0.65, k);
          u += wd * 1.5;
          k++;
          continue;
        }
        if (lean) {
          const bk = [
            [u, shelfY],
            [u + ht * 0.38, shelfY - ht * 0.92],
            [u + ht * 0.38 + wd, shelfY - ht * 0.92 + wd * 0.28],
            [u + wd, shelfY],
          ];
          G.Fi(bk, O.paper);
          G.Pl(A, bk, 1);
          G.L(F, u + wd * 0.2, shelfY - 0.022, u + ht * 0.38 + wd * 0.2, shelfY - ht * 0.92 + 0.015, 2);
          u += ht * 0.38 + wd * 1.45;
        } else {
          const topY = shelfY - ht,
            q = rect(u, topY, u + wd, shelfY);
          G.Fi(q, O.paper);
          G.Pl(A, q, 1);
          // tonal spine hatch, paired raised bands, or tiny title label plate
          const style = R(k, 5);
          if (style < 0.32) G.H(F, q, Math.max(1.3, 1.65 * sc), PI * 0.5);
          else if (style > 0.72) G.H(Sh, rect(u + wd * 0.62, topY, u + wd, shelfY), Math.max(1.2, 1.4 * sc), PI * 0.5);
          if (R(k, 6) < 0.48) {
            // classic paired raised bookbinder bands
            G.L(F, u, topY + 0.026, u + wd, topY + 0.026, 2);
            G.L(F, u, topY + 0.036, u + wd, topY + 0.036, 2);
            G.L(F, u, shelfY - 0.028, u + wd, shelfY - 0.028, 2);
          } else if (wd > 0.024 && R(k, 7) < 0.5) {
            // small pasted title label rectangle
            G.Pl(F, rect(u + 0.004, topY + 0.042, u + wd - 0.004, topY + 0.072), 1);
          }
          u += wd + 0.004;
        }
        k++;
      }
    }

    // 4 finely drawn pendant library lamps with brass socket stems, enamel shades, and glowing filament bulbs
    for (let k = 0; k < 4; k++) {
      const u = su0 + 0.14 + k * 0.32,
        lit = sm(a * 3 - k * 0.45);
      // ceiling drop cord + tiny socket cap
      G.L(A, u, sh0 - 0.085, u, sh0 - 0.052, 2);
      G.Pl(A, rect(u - 0.009, sh0 - 0.056, u + 0.009, sh0 - 0.045), 1);
      // flared enamel dome shade
      const shade = [
        [u - 0.048, sh0 - 0.016],
        [u + 0.048, sh0 - 0.016],
        [u + 0.028, sh0 - 0.046],
        [u - 0.028, sh0 - 0.046],
      ];
      G.Fi(shade, O.paper);
      G.H(Sh, rect(u + 0.008, sh0 - 0.046, u + 0.042, sh0 - 0.016), Math.max(1.2, 1.45 * sc), 0.25);
      G.Pl(B, shade, 1);
      G.E(A, u, sh0 - 0.016, 0.048, 0.009);
      if (lit > 0.02) {
        G.FE(u, sh0 - 0.012, 0.013, 0.007, O.acc2);
      }
    }

    stk(c, Sh, ink, lw * 0.4, ga * 0.42);
    stk(c, F, ink, lw * 0.45, ga * 0.68);
    stk(c, A, ink, lw * 0.72, ga);
    stk(c, B, ink, lw * 1.12, ga);

    const A2 = new Path2D(),
      B2 = new Path2D(),
      F2 = new Path2D(),
      Sh2 = new Path2D();
    // floor plane & delicate receding library floorboards
    G.L(B2, su0, fl, su1, fl);
    for (let u = su0 + 0.04; u < su1 + 0.05; u += 0.075) G.L(F2, u, fl + 0.008, u - 0.055, fl + 0.14, 3);

    // the reading desk, in front of the stacks: beveled overhanging top, apron rail, front & rear tapered legs
    const tt = 0.16,
      top = rect(-0.21, tt, 0.63, tt + 0.036);
    // cast contact shadows beneath desk legs
    alphaFill(c, mp(M, ellP(-0.17, fl + 0.006, 0.038, 0.009, 0, 12)), ink, 0.14);
    alphaFill(c, mp(M, ellP(0.59, fl + 0.006, 0.038, 0.009, 0, 12)), ink, 0.14);
    // subtle recessed rear desk legs + lower stretcher
    G.L(A2, -0.11, tt + 0.06, -0.11, fl - 0.02, 3);
    G.L(A2, 0.53, tt + 0.06, 0.53, fl - 0.02, 3);
    G.L(A2, -0.17, 0.5, 0.59, 0.5, 4);
    // desk apron rail under tabletop
    const apron = rect(-0.16, tt + 0.036, 0.58, tt + 0.075);
    G.Fi(apron, O.paper);
    G.H(Sh2, apron, Math.max(1.4, 1.8 * sc), 0);
    G.Pl(A2, apron, 1);
    // desktop with overhang thickness
    G.Fi(top, O.paper);
    G.Pl(B2, top, 1);
    G.H(F2, top, Math.max(1.4, 1.75 * sc), 0);
    for (const u of [-0.17, 0.59]) {
      const leg = rect(u - 0.013, tt + 0.036, u + 0.013, fl);
      G.Fi(leg, O.paper);
      G.Pl(B2, leg, 1);
      // subtle foot ferrule line
      G.L(A2, u - 0.013, fl - 0.028, u + 0.013, fl - 0.028, 1);
    }

    // his old seat, pushed in at the desk: a dashed ghost chair with its open arched notebook still on the desk
    chB(G, Gh, Gh, Gh, 0.12, fl - 0.02, 0.62, sc);
    // ghost open notebook with arched pages & gutter
    G.Cv(
      Gh,
      [
        [0.02, tt - 0.004],
        [0.065, tt - 0.026],
        [0.12, tt - 0.008],
        [0.175, tt - 0.026],
        [0.22, tt - 0.004],
      ],
      0,
      6,
    );
    G.Cv(
      Gh,
      [
        [0.02, tt - 0.004],
        [0.032, tt - 0.034],
        [0.075, tt - 0.044],
        [0.12, tt - 0.028],
        [0.165, tt - 0.044],
        [0.208, tt - 0.034],
        [0.22, tt - 0.004],
      ],
      0,
      5,
    );
    G.L(Gh, 0.12, tt - 0.028, 0.12, tt - 0.008, 2);

    // the chair he pulled out beside the desk, turned toward the old seat
    const pc = [0.44, fl + 0.05];
    alphaFill(c, mp(M, ellP(pc[0], pc[1] + 0.006, 0.16, 0.015, 0, 14)), ink, 0.14);
    chS(G, B2, F2, A2, pc[0], pc[1], 0.67, -1, sc);

    // his groceries on the floor: ONE cleanly layered paper bag (no double fill!), baguette with slash marks, slender bottle, twisted handles
    {
      const bx = 0.635,
        by = fl + 0.075;
      // ground contact shadow beneath bag
      alphaFill(c, mp(M, ellP(bx + 0.008, by + 0.006, 0.095, 0.014, 0, 14)), ink, 0.16);
      // rear rim line inside opening
      G.L(A2, bx - 0.074, by - 0.165, bx + 0.074, by - 0.165, 2);
      // peeking baguette loaf leaning left with diagonal baker's slash marks
      const loaf = [
        [bx - 0.052, by - 0.145],
        [bx - 0.075, by - 0.235],
        [bx - 0.068, by - 0.268],
        [bx - 0.046, by - 0.27],
        [bx - 0.024, by - 0.23],
        [bx - 0.012, by - 0.145],
      ];
      G.Fi(loaf, O.paper);
      G.Cv(A2, loaf, 1, 4);
      G.L(F2, bx - 0.062, by - 0.242, bx - 0.042, by - 0.234, 2);
      G.L(F2, bx - 0.055, by - 0.214, bx - 0.032, by - 0.206, 2);
      G.L(F2, bx - 0.046, by - 0.186, bx - 0.024, by - 0.178, 2);

      // peeking tall slender wine/milk glass bottle leaning slightly right
      const bot = [
        [bx + 0.018, by - 0.15],
        [bx + 0.02, by - 0.215],
        [bx + 0.034, by - 0.242],
        [bx + 0.035, by - 0.295],
        [bx + 0.053, by - 0.295],
        [bx + 0.054, by - 0.242],
        [bx + 0.068, by - 0.215],
        [bx + 0.066, by - 0.15],
      ];
      G.Fi(bot, O.paper);
      G.Pl(A2, bot, 1);
      G.L(F2, bx + 0.034, by - 0.276, bx + 0.054, by - 0.276, 2); // foil cap ring
      G.L(F2, bx + 0.03, by - 0.205, bx + 0.03, by - 0.17, 2); // crisp glass glint line

      // rear paper cord handle peeking softly
      G.E(F2, bx - 0.002, by - 0.165, 0.03, 0.036, 0, PI, TAU);

      // front face of the crinkled kraft paper bag (drawn ONCE cleanly over the item stems!)
      const bq = [
        [bx - 0.07, by],
        [bx + 0.07, by],
        [bx + 0.082, by - 0.16],
        [bx + 0.04, by - 0.156],
        [bx, by - 0.163],
        [bx - 0.04, by - 0.157],
        [bx - 0.082, by - 0.16],
      ];
      G.Fi(bq, O.paper);
      // right-side bag shadow hatching & crisp vertical V-gusset fold crease
      G.H(Sh2, [
        [bx + 0.02, by - 0.16],
        [bx + 0.082, by - 0.16],
        [bx + 0.07, by],
        [bx + 0.02, by],
      ], Math.max(1.5, 1.9 * sc), PI * 0.5, 0.72, 4);
      G.Pl(B2, bq, 1);
      G.L(F2, bx + 0.022, by - 0.158, bx + 0.018, by, 3);
      // foreground twisted paper-cord handle looping naturally over the front rim
      G.Cv(
        A2,
        [
          [bx - 0.034, by - 0.138],
          [bx - 0.024, by - 0.202],
          [bx + 0.016, by - 0.202],
          [bx + 0.026, by - 0.138],
        ],
        0,
        5,
      );
      G.FE(bx - 0.034, by - 0.138, 0.005, 0.005, ink);
      G.FE(bx + 0.026, by - 0.138, 0.005, 0.005, ink);
    }

    stk(c, Sh2, ink, lw * 0.4, ga * 0.42);
    stk(c, F2, ink, lw * 0.45, ga * 0.7);
    stk(c, A2, ink, lw * 0.8, ga);
    stk(c, B2, ink, lw * 1.15, ga);
    c.save();
    c.setLineDash([2 * sc, 3 * sc]);
    stk(c, Gh, ink, lw * 1.2, ga * 0.85);
    c.restore();
    c.globalAlpha = ga;

    // behind him: the third chair, nearer to us, square on, SOLELY in the accent color; it fades in last
    const t3 = sm(a * 2.2 - 1.1);
    if (t3 > 0.01) {
      const c3x = 0.86,
        c3y = fl + 0.13,
        c3s = 0.82;
      // soft subtle accent ground shadow pool beneath the foreground chair
      alphaFill(c, mp(M, ellP(c3x, c3y + 0.008, 0.17, 0.018, 0, 16)), acc, 0.16 * t3);
      // delicate translucent accent wash on the saddle seat so it reads solid & sculptural
      const s3 = [
        [c3x - 0.175 * c3s, c3y - 0.29 * c3s],
        [c3x + 0.175 * c3s, c3y - 0.29 * c3s],
        [c3x + 0.156 * c3s, c3y - 0.332 * c3s],
        [c3x - 0.156 * c3s, c3y - 0.332 * c3s],
      ];
      alphaFill(c, mp(M, s3), acc, 0.18 * t3);
      chB(G, Ac, AcF, AcF, c3x, c3y, c3s, sc);
      stk(c, AcF, acc, lw * 0.85, ga * t3 * 0.72);
      stk(c, Ac, acc, lw * 1.55, ga * t3);
    }
    c.restore();
  }
  // stacks: letting himself in after closing; a night view down the aisle as the lights come on bay by bay; the card reader by the
  // door that opens with a social-security card; at the end of the aisle the desk with its two chairs, and the third

  K.register('thirdchair', { id: 'chairs', label: 'Three chairs', draw: chairs });

})();
