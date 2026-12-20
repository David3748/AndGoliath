import * as K from '../pen.js';

/* g02 songs (second pass): Hallelujah, Joy, Forget Her, Sweet Child o' Mine, November Rain, She Used to Be Mine, Gravity.
   Each variant draws the real instruments, rooms, objects and video settings of that recording (research: scripts/research/g02-songs.md).
   Engraved, original interpretations; no people, no logos, no lyrics. */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;

  /* ================= shared helpers ================= */
  const base = (O) => {
    const U = Math.max(46, Math.min(O.S * 0.92, O.w * 0.22, O.h * 0.34));
    return {
      U,
      d: O.p - O.i,
      lw: Math.max(0.5, 0.7 * O.sc),
      ga: sm(O.a * 1.7),
      up: (1 - sm(O.a)) * U * 0.35,
      xR: O.w - O.g * 0.55,
    };
  };
  const spl = (P, n, open) => {
    const out = [],
      N = P.length,
      g = (i) => (open ? P[cl(i, 0, N - 1)] : P[(i + N) % N]),
      M = open ? N - 1 : N;
    for (let i = 0; i < M; i++) {
      const a = g(i - 1),
        b = g(i),
        c = g(i + 1),
        d = g(i + 2);
      for (let k = 0; k < n; k++) {
        const t = k / n,
          t2 = t * t,
          t3 = t2 * t,
          f = (j) =>
            0.5 *
            (2 * b[j] +
              (-a[j] + c[j]) * t +
              (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 +
              (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t3);
        out.push([f(0), f(1)]);
      }
    }
    if (open) out.push(P[N - 1]);
    return out;
  };
  const mir = (H) => [
    ...H,
    ...H.slice(1, -1)
      .reverse()
      .map(([u, v]) => [-u, v]),
  ];
  const xf = (x, y, s, rot, sy) => {
    const C0 = Math.cos(rot),
      S0 = Math.sin(rot),
      t = sy || s;
    return (u, v) => [x + u * s * C0 - v * t * S0, y + u * s * S0 + v * t * C0];
  };
  const poly = (c, P, ok, r = 0, closed = 1) => {
    let pen = 0;
    const M = P.length,
      n = closed ? M : M - 1;
    if (!M) return;
    const put = (x, y) => {
      if (ok(x, y, r)) {
        pen ? c.lineTo(x, y) : c.moveTo(x, y);
        pen = 1;
      } else pen = 0;
    };
    put(P[0][0], P[0][1]);
    for (let i = 0; i < n; i++) {
      const A = P[i],
        B = P[(i + 1) % M],
        k = Math.max(1, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / 7));
      for (let j = 1; j <= k; j++) put(A[0] + ((B[0] - A[0]) * j) / k, A[1] + ((B[1] - A[1]) * j) / k);
    }
  };
  const path = (c, P) => {
    c.beginPath();
    P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  };
  const fillPoly = (c, P, col) => {
    path(c, P);
    c.fillStyle = col;
    c.fill();
  };
  // knock out only where the type is not (so fills never cover the title halo)
  const allOk = (P, ok) => P.every((q) => ok(q[0], q[1], 0));
  const fillOk = (c, P, col, ok) => {
    if (allOk(P, ok)) fillPoly(c, P, col);
  };
  const hatch = (c, P, ang, sp, ok, part) => {
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      nx = -sa,
      ny = ca;
    let lo = 1e9,
      hi = -1e9;
    for (const [x, y] of P) {
      const o = x * nx + y * ny;
      if (o < lo) lo = o;
      if (o > hi) hi = o;
    }
    for (let o = lo + sp * 0.5; o < hi; o += sp) {
      const ts = [];
      for (let i = 0; i < P.length; i++) {
        const A = P[i],
          B = P[(i + 1) % P.length],
          oa = A[0] * nx + A[1] * ny,
          ob = B[0] * nx + B[1] * ny;
        if (oa < o != ob < o) {
          const f = (o - oa) / (ob - oa);
          ts.push((A[0] + (B[0] - A[0]) * f) * ca + (A[1] + (B[1] - A[1]) * f) * sa);
        }
      }
      ts.sort((a, b) => a - b);
      const fr = part ? part((o - lo) / (hi - lo)) : 1;
      if (fr <= 0) continue;
      for (let k = 0; k + 1 < ts.length; k += 2) {
        const t1 = ts[k],
          t2 = t1 + (ts[k + 1] - t1) * fr;
        seg(c, o * nx + t1 * ca, o * ny + t1 * sa, o * nx + t2 * ca, o * ny + t2 * sa, ok, 0, 6);
      }
    }
  };
  const ring = (c, ok, x, y, rx, ry, t0 = 0, t1 = 1, rot = 0) => {
    const cr = Math.cos(rot),
      sr = Math.sin(rot);
    trace(
      c,
      Math.max(12, ((rx + ry) * 0.45 * Math.abs(t1 - t0)) | 0),
      (t) => {
        const th = (t0 + (t1 - t0) * t) * TAU,
          u = Math.cos(th) * rx,
          v = Math.sin(th) * ry;
        return [x + u * cr - v * sr, y + u * sr + v * cr];
      },
      ok,
      0,
    );
  };
  const ell = (x, y, rx, ry, n = 36, rot = 0) => {
    const P = [],
      cr = Math.cos(rot),
      sr = Math.sin(rot);
    for (let k = 0; k < n; k++) {
      const t = (k / n) * TAU,
        u = Math.cos(t) * rx,
        v = Math.sin(t) * ry;
      P.push([x + u * cr - v * sr, y + u * sr + v * cr]);
    }
    return P;
  };
  const box = (x0, y0, x1, y1) => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  const dot = (c, ok, x, y, r) => {
    if (ok(x, y, r)) {
      c.moveTo(x + r, y);
      c.arc(x, y, r, 0, TAU);
    }
  };
  const L2 = (c, ok, A, B, st = 5) => seg(c, A[0], A[1], B[0], B[1], ok, 0, st);
  // a filled, hatched, outlined plate in one go
  function plate(c, O, P, o = {}) {
    const { ok, ink, paper } = O,
      lw = o.lw || 1;
    if (o.fill !== 0) fillOk(c, P, o.fill || paper, ok);
    if (o.h) {
      c.strokeStyle = o.hc || ink;
      c.lineWidth = lw * 0.45;
      c.beginPath();
      hatch(c, P, o.h, o.hs || 3, ok, o.part);
      c.stroke();
    }
    if (o.line !== 0) {
      c.strokeStyle = o.sc || ink;
      c.lineWidth = lw * (o.w || 1.2);
      c.beginPath();
      poly(c, P, ok);
      c.stroke();
    }
  }
  function rain(c, O, x0, x1, y0, y1, n, seed, sl, len, spd, lw) {
    const { a, p, ok } = O,
      H = y1 - y0;
    if (H <= 0) return;
    c.lineWidth = lw;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      if (R(i, seed) > a * 1.25) continue;
      const L = len * (0.55 + 0.7 * R(i, seed + 3)),
        x = x0 + R(i, seed + 1) * (x1 - x0),
        y = y0 + ((((R(i, seed + 2) * H + p * spd * H * (0.8 + 0.4 * R(i, seed + 4))) % H) + H) % H);
      if (!ok(x, y, 2) || !ok(x + sl * L, y + L, 2)) continue;
      c.moveTo(x, y);
      c.lineTo(x + sl * L, y + L);
    }
    c.stroke();
  }
  function rose(c, O, x, y, s, col, rot = 0) {
    const { ok, ink, paper } = O;
    if (!ok(x, y, s * 1.2)) return;
    c.beginPath();
    c.arc(x, y, s, 0, TAU);
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.4, s * 0.09);
    c.stroke();
    c.beginPath();
    for (let k = 0; k < 3; k++) {
      const r = s * (0.3 + k * 0.22),
        t0 = rot + k * 2.1;
      c.moveTo(x + Math.cos(t0) * r, y + Math.sin(t0) * r);
      c.arc(x, y, r, t0, t0 + PI * 1.3);
    }
    c.stroke();
  }
  function leaf(c, x, y, s, r) {
    const ca = Math.cos(r),
      sa = Math.sin(r),
      P = (u, v) => [x + (u * ca - v * sa) * s, y + (u * sa + v * ca) * s];
    c.moveTo(...P(0, 0));
    c.quadraticCurveTo(...P(0.5, -0.35), ...P(1, 0));
    c.quadraticCurveTo(...P(0.5, 0.35), ...P(0, 0));
    c.moveTo(...P(0, 0));
    c.lineTo(...P(0.85, 0));
  }
  function bow(c, O, x, y, L, ang, lw, bass) {
    const { ok, ink, ink2 } = O,
      ca = Math.cos(ang),
      sa = Math.sin(ang),
      nx = -sa,
      ny = ca,
      P = (t, o) => [x + ca * (t - 0.5) * L + nx * o * L, y + sa * (t - 0.5) * L + ny * o * L];
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.15;
    c.beginPath();
    trace(c, 22, (t) => P(t, -0.02 * Math.sin(t * PI)), ok, 0);
    c.stroke();
    c.lineWidth = lw * 0.45;
    c.strokeStyle = ink2;
    c.beginPath();
    L2(c, ok, P(0.08, bass ? 0.06 : 0.045), P(0.985, 0.012));
    c.stroke();
    c.fillStyle = ink;
    const F = bass
      ? [P(0.0, 0), P(0.12, 0), P(0.11, 0.07), P(0.04, 0.075)]
      : [P(0.03, 0), P(0.11, 0), P(0.1, 0.045), P(0.05, 0.045)];
    if (ok(...P(0.07, 0.03), 3)) {
      path(c, F);
      c.fill();
    }
    const T = [P(1, 0), P(0.97, 0), P(0.985, 0.017)];
    if (ok(...P(0.99, 0.01), 2)) {
      path(c, T);
      c.fill();
    }
  }

  /* ================= the Telecaster (Buckley's blonde '83: slab ash body, white guard, ashtray bridge, six-in-line head) ================= */
  const TELE_B = [
    [-0.07, 0],
    [-0.14, -0.04],
    [-0.24, -0.03],
    [-0.31, 0.03],
    [-0.345, 0.14],
    [-0.35, 0.3],
    [-0.37, 0.45],
    [-0.4, 0.6],
    [-0.41, 0.75],
    [-0.38, 0.88],
    [-0.28, 0.96],
    [-0.12, 1],
    [0.12, 1],
    [0.28, 0.96],
    [0.38, 0.88],
    [0.41, 0.75],
    [0.405, 0.6],
    [0.385, 0.48],
    [0.35, 0.4],
    [0.28, 0.34],
    [0.19, 0.3],
    [0.11, 0.27],
    [0.072, 0.24],
  ];
  const TELE_G = [
    [-0.075, 0.01],
    [-0.15, -0.01],
    [-0.24, 0.02],
    [-0.29, 0.09],
    [-0.305, 0.22],
    [-0.31, 0.38],
    [-0.29, 0.5],
    [-0.2, 0.57],
    [0.0, 0.585],
    [0.13, 0.53],
    [0.2, 0.44],
    [0.16, 0.36],
    [0.075, 0.29],
  ];
  function tele(c, O, x, y, s, rot, lw) {
    const { ok, ink, ink2, acc, paper } = O,
      P = xf(x, y, s, rot),
      M = (A) => A.map((q) => P(q[0], q[1]));
    const body = M(spl(TELE_B, 4));
    plate(c, O, body, {
      lw,
      w: 1.6,
      h: rot + PI / 2 + 0.04,
      hs: Math.max(3.4, s * 0.045),
      hc: ink2,
      part: (u) => 0.35 + 0.65 * Math.abs(Math.sin(u * 9)),
    });
    c.lineWidth = lw * 0.5;
    c.strokeStyle = ink2;
    c.beginPath();
    for (let k = 0; k < 4; k++) {
      const u0 = -0.3 + k * 0.17;
      trace(c, 24, (t) => P(u0 + 0.03 * Math.sin(t * 7 + k), 0.08 + t * 0.85), ok, 0);
    }
    c.stroke();
    const G = M(spl(TELE_G, 4));
    plate(c, O, G, { lw, w: 0.9 });
    c.fillStyle = ink;
    c.beginPath();
    for (const [u, v] of [
      [-0.2, 0.0],
      [-0.3, 0.2],
      [-0.3, 0.45],
      [-0.1, 0.57],
      [0.15, 0.5],
      [0.1, 0.32],
    ]) {
      const q = P(u * 0.95, v);
      dot(c, ok, q[0], q[1], Math.max(0.6, s * 0.006));
    }
    c.fill();
    // neck pickup (chrome cover), bridge plate with slanted bridge pickup and three saddles
    plate(
      c,
      O,
      M([
        [-0.075, 0.35],
        [0.075, 0.35],
        [0.075, 0.435],
        [-0.075, 0.435],
      ]),
      { lw, w: 0.9, h: rot, hs: Math.max(1.6, s * 0.012) },
    );
    const bp = M([
      [-0.17, 0.6],
      [0.17, 0.6],
      [0.17, 0.88],
      [-0.17, 0.88],
    ]);
    plate(c, O, bp, { lw, w: 1 });
    const bk = xf(...P(0, 0.69), s, rot - 0.13),
      pk = [
        [-0.12, -0.035],
        [0.12, -0.035],
        [0.12, 0.035],
        [-0.12, 0.035],
      ].map((q) => bk(q[0], q[1]));
    plate(c, O, pk, { lw, w: 0.9, fill: paper });
    c.fillStyle = ink;
    c.beginPath();
    for (let k = 0; k < 6; k++) {
      const q = bk((k - 2.5) * 0.038, 0);
      dot(c, ok, q[0], q[1], Math.max(0.55, s * 0.007));
    }
    c.fill();
    c.lineWidth = lw * 1.6;
    c.beginPath();
    for (let k = 0; k < 3; k++) {
      const u = -0.11 + k * 0.11;
      L2(c, ok, P(u - 0.04, 0.81), P(u + 0.04, 0.81));
    }
    c.stroke();
    // control plate: selector tip and two knobs
    const cp = M([
      [0.19, 0.57],
      [0.28, 0.55],
      [0.32, 0.85],
      [0.23, 0.87],
    ]);
    plate(c, O, cp, { lw, w: 0.9 });
    c.beginPath();
    for (const t of [0.42, 0.72]) {
      const q = P(0.235 + t * 0.04, 0.56 + t * 0.3);
      if (ok(q[0], q[1], s * 0.04)) {
        c.moveTo(q[0] + s * 0.034, q[1]);
        c.arc(q[0], q[1], s * 0.034, 0, TAU);
      }
    }
    c.fillStyle = paper;
    c.fill();
    c.lineWidth = lw;
    c.stroke();
    const sw = P(0.24, 0.6);
    c.fillStyle = ink;
    c.beginPath();
    dot(c, ok, sw[0], sw[1], s * 0.016);
    c.fill();
    // neck, frets, dots
    const nut = -1.12,
      Ls = 0.81 - nut,
      nk = M([
        [-0.07, 0.26],
        [-0.053, nut],
        [0.053, nut],
        [0.07, 0.26],
      ]);
    plate(c, O, nk, { lw, w: 1.1 });
    c.lineWidth = lw * 0.6;
    c.beginPath();
    for (let k = 1; k <= 21; k++) {
      const v = nut + Ls * (1 - Math.pow(2, -k / 12)),
        hw = 0.053 + (0.017 * (v - nut)) / (0.26 - nut);
      L2(c, ok, P(-hw, v), P(hw, v), 4);
    }
    c.stroke();
    c.lineWidth = lw * 1.8;
    c.beginPath();
    L2(c, ok, P(-0.053, nut), P(0.053, nut), 4);
    c.stroke();
    c.fillStyle = ink;
    c.beginPath();
    for (const k of [3, 5, 7, 9, 12, 15, 17, 19, 21]) {
      const v = nut + Ls * (1 - Math.pow(2, -(k - 0.5) / 12)),
        r = Math.max(0.7, s * 0.01);
      if (k == 12) {
        for (const u of [-0.025, 0.025]) {
          const q = P(u, v);
          dot(c, ok, q[0], q[1], r);
        }
      } else {
        const q = P(0, v);
        dot(c, ok, q[0], q[1], r);
      }
    }
    c.fill();
    // headstock: straight bass edge with six tuners, flared rounded treble corner
    const hd = M(
      spl(
        [
          [-0.053, nut],
          [-0.085, nut - 0.06],
          [-0.095, nut - 0.25],
          [-0.09, nut - 0.42],
          [-0.06, nut - 0.475],
          [0.02, nut - 0.49],
          [0.1, nut - 0.47],
          [0.13, nut - 0.42],
          [0.105, nut - 0.33],
          [0.065, nut - 0.18],
          [0.053, nut],
        ],
        3,
      ),
    );
    plate(c, O, hd, { lw, w: 1.1 });
    const tu = [];
    for (let k = 0; k < 6; k++) tu.push([-0.045, nut - 0.085 - k * 0.063]);
    c.lineWidth = lw * 0.8;
    c.beginPath();
    for (const [u, v] of tu) {
      const q = P(u, v),
        r = s * 0.016;
      if (ok(q[0], q[1], r)) {
        c.moveTo(q[0] + r, q[1]);
        c.arc(q[0], q[1], r, 0, TAU);
      }
      L2(c, ok, P(u - 0.02, v), P(u - 0.09, v), 3);
      const kb = P(u - 0.115, v);
      ring(c, ok, kb[0], kb[1], s * 0.028, s * 0.016, 0, 1, rot);
    }
    c.stroke();
    c.beginPath();
    L2(c, ok, P(-0.01, nut - 0.18), P(0.03, nut - 0.18), 3);
    c.stroke();
    // strings: saddles to nut to posts
    c.lineWidth = Math.max(0.35, lw * 0.42);
    c.strokeStyle = ink;
    c.beginPath();
    for (let k = 0; k < 6; k++) {
      const f = (k - 2.5) / 2.5,
        A = P(f * 0.065, 0.81),
        B = P(f * 0.045, nut);
      L2(c, ok, A, B, 7);
      L2(c, ok, B, P(...tu[5 - k]), 4);
    }
    c.stroke();
    return P;
  }
  // a small Fender-style combo amp: grille cloth, control strip with knobs, spring-reverb shimmer
  function combo(c, O, x, y, W, H, lw, shimmer) {
    const { ok, ink, ink2, acc, paper, p } = O,
      P = box(x - W / 2, y - H, x + W / 2, y);
    plate(c, O, P, { lw, w: 1.4 });
    const pn = box(x - W / 2 + W * 0.05, y - H + H * 0.06, x + W / 2 - W * 0.05, y - H + H * 0.24);
    plate(c, O, pn, { lw, w: 0.8 });
    c.beginPath();
    for (let k = 0; k < 7; k++) {
      const q = [x - W / 2 + W * (0.15 + k * 0.11), y - H + H * 0.15];
      dot(c, ok, q[0], q[1], Math.max(1, W * 0.025));
    }
    c.fillStyle = ink;
    c.fill();
    const gr = box(x - W / 2 + W * 0.07, y - H + H * 0.32, x + W / 2 - W * 0.07, y - H * 0.07);
    plate(c, O, gr, { lw, w: 0.8, h: 0.785, hs: Math.max(2.2, W * 0.035), hc: ink2 });
    c.beginPath();
    hatch(c, gr, -0.785, Math.max(2.2, W * 0.035), ok);
    c.stroke();
    c.lineWidth = lw * 0.9;
    c.beginPath();
    L2(c, ok, [x - W * 0.12, y - H - H * 0.03], [x + W * 0.12, y - H - H * 0.03]);
    c.stroke();
    if (!shimmer) return;
    c.strokeStyle = acc;
    for (let k = 0; k < 5; k++) {
      const f = (((p * 0.6 + k / 5) % 1) + 1) % 1,
        r = W * (0.35 + f * 1.5);
      c.globalAlpha *= (1 - f) * 0.9;
      c.lineWidth = lw * (1.3 - f * 0.8);
      c.beginPath();
      ring(c, ok, x, y - H * 0.55, r, r * 0.8, 0.62, 0.88);
      c.stroke();
      c.globalAlpha /= Math.max(0.001, (1 - f) * 0.9);
    }
  }
  // ball-head vocal mic on a straight stand with a tripod base
  function mic(c, O, x, y0, y1, r, lw, tilt = 0) {
    const { ok, ink, ink2, paper } = O,
      hx = x + Math.sin(tilt) * r * 2.4,
      hy = y1 + Math.cos(tilt) * r * 0.6;
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.3;
    c.beginPath();
    L2(c, ok, [x, y0], [x, y1 + r * 3]);
    for (const s of [-1, 1, 0]) L2(c, ok, [x, y0], [x + s * r * 3, y0 + r * (s ? 1.2 : 0.4)]);
    c.stroke();
    const hb = [
      [x - r * 0.35, y1 + r * 3],
      [x + r * 0.35, y1 + r * 3],
      [hx + r * 0.45, hy + r * 0.2],
      [hx - r * 0.45, hy + r * 0.2],
    ];
    plate(c, O, hb, { lw, w: 1, h: 0, hs: r * 0.4 });
    const B = ell(hx, hy - r * 0.45, r, r * 0.95, 28);
    plate(c, O, B, { lw, w: 1.1, h: 0.7, hs: Math.max(1.6, r * 0.22), hc: ink2 });
    c.strokeStyle = ink2;
    c.beginPath();
    hatch(c, B, -0.7, Math.max(1.6, r * 0.22), ok);
    c.stroke();
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    ring(c, ok, hx, hy - r * 0.05, r * 0.95, r * 0.25);
    c.stroke();
  }

  /* ================= HALLELUJAH ================= */
  K.register('hallelujahsong', {
    id: 'chord',
    label: 'The Secret Chord',
    draw(c, O) {
      const { ink, ink2, acc, paper } = O;
      const { U, lw } = base(O);
      c.save();
      c.translate(O.w * 0.58, O.cy);
      c.scale(U / 180, U / 180);
      const stroke = (color, weight = 1) => {
        c.lineWidth = lw * weight;
        c.strokeStyle = color;
        c.stroke();
      };
      const circle = (x, y, r, color) => {
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fillStyle = color;
        c.fill();
      };

      // David's lyre. Matching carved horns with volutes and a fluted soundbox.
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        c.beginPath();
        c.moveTo(62, 151);
        c.bezierCurveTo(228, 71, 72, -104, 159, -182);
        c.bezierCurveTo(107, -202, 90, -146, 96, -98);
        c.bezierCurveTo(107, 22, 123, 58, 47, 90);
        c.closePath();
        c.fillStyle = paper;
        c.fill();
        stroke(ink, 1.7);
        for (const offset of [0, 6, 12]) {
          c.beginPath();
          c.moveTo(80, 100 + offset);
          c.bezierCurveTo(166 + offset, 23, 78 + offset, -95, 121 + offset, -166);
          stroke(ink2, 0.75);
        }
        c.beginPath();
        c.arc(143, -175, 20, 0, TAU);
        c.fill();
        stroke(ink, 1.5);
        c.beginPath();
        for (let i = 0; i <= 90; i++) {
          const angle = i * 0.14;
          const r = 15 - i * 0.15;
          c.lineTo(143 + r * Math.cos(angle), -175 + r * Math.sin(angle));
        }
        stroke(acc, 2);
        c.restore();
      }

      c.beginPath();
      c.moveTo(-119, 70);
      c.quadraticCurveTo(0, 92, 119, 70);
      c.bezierCurveTo(106, 223, -106, 223, -119, 70);
      c.fillStyle = paper;
      c.fill();
      stroke(ink, 2);
      for (let i = 0; i < 3; i++) {
        const x = 112 - 5 * i;
        c.beginPath();
        c.moveTo(-x, 81);
        c.bezierCurveTo(-x * 0.76, 208 - i * 7, x * 0.76, 208 - i * 7, x, 81);
        stroke(ink2, 0.8);
      }
      for (let i = -8; i <= 8; i++) {
        if (Math.abs(i) < 3) continue;
        c.beginPath();
        c.moveTo(i * 12, 87 - Math.abs(i));
        c.lineTo(i * 9.4, 151 - i * i * 0.69);
        stroke(ink2, 0.8);
      }
      circle(0, 128, 23, ink);
      circle(0, 128, 20, paper);
      for (let i = 0; i < 12; i++) {
        const angle = (i * TAU) / 12;
        circle(14 * Math.cos(angle), 128 + 14 * Math.sin(angle), 3, acc);
      }
      circle(0, 128, 8, ink);
      c.fillStyle = ink;
      c.fillRect(-143, -143, 286, 10);
      c.fillRect(-58, 91, 116, 6);
      for (let i = -4; i <= 4; i++) {
        const color = i === 1 ? acc : ink;
        circle(i * 20, -149, 5, color);
        c.beginPath();
        c.moveTo(i * 20, -149);
        c.lineTo(i * 12, 92);
        stroke(color, i === 1 ? 2.8 : 0.95);
      }

      // A stave unwinds from the strings. In C, the fourth and fifth are
      // F and G, followed by the minor fall to Am and major lift to F.
      const staff = (x) => -42 + 49 * Math.sin((x - 50) / 92);
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        for (let x = 18; x <= 477; x += 3) {
          const spread = sm((x - 18) / 148);
          c.lineTo(x, staff(x) + i * 15 * spread);
        }
        stroke(i === 0 ? acc : ink2, i === 0 ? 1.9 : 0.82);
      }
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'italic 27px Georgia, serif';
      const changes = [
        ['F', 3],
        ['G', 2],
        ['Am', 1],
        ['F', 3],
      ];
      changes.forEach(([name, step], index) => {
        const x = 190 + index * 80;
        const y = staff(x);
        c.fillStyle = ink;
        c.fillText(name, x, y - 77);
        for (let third = 0; third < 3; third++) {
          c.beginPath();
          c.ellipse(x, y + (step - 2 * third) * 7.5, 11, 6.7, -0.32, 0, TAU);
          c.fillStyle = index === 2 ? acc : ink;
          c.fill();
        }
        c.beginPath();
        c.moveTo(x - 10, y + (step - 4) * 7.5);
        c.lineTo(x - 10, y + 66);
        stroke(ink, 1.4);
      });
      c.restore();
    },
  });

  K.register('hallelujahsong', {
    id: 'sine',
    label: 'Sin-é, Monday night',
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, acc2, paper } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      const Wf = Math.min(U * 2.3, w * 0.5),
        x1 = xR,
        x0 = x1 - Wf,
        yb = cy + U * 0.82 + up,
        yt = yb - U * 2.05,
        wx0 = x0 + Wf * 0.05,
        wx1 = x0 + Wf * 0.66,
        wy0 = yt + U * 0.58,
        wy1 = yb - U * 0.18,
        dx0 = x0 + Wf * 0.73,
        dx1 = x0 + Wf * 0.94;
      c.globalAlpha = ga;
      // facade: tenement brick courses, cornice, sign band
      const F = box(x0, yt, x1, yb);
      plate(c, O, F, { lw, w: 1.3 });
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.4;
      c.beginPath();
      const bh = Math.max(3.2, U * 0.06);
      for (let y = yt + U * 0.32, r = 0; y < yb; y += bh, r++) {
        if (y > wy0 - bh && y < yb) continue;
        L2(c, ok, [x0, y], [x1, y], 7);
        for (let x = x0 + (r % 2) * bh; x < x1; x += bh * 2) L2(c, ok, [x, y], [x, y + bh], 3);
      }
      for (let y = wy0; y < yb; y += bh * 2) {
        L2(c, ok, [wx1 + Wf * 0.015, y], [dx0 - Wf * 0.015, y], 4);
        L2(c, ok, [dx1 + Wf * 0.01, y], [x1, y], 4);
      }
      c.stroke();
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.4;
      c.beginPath();
      L2(c, ok, [x0 - U * 0.06, yt + U * 0.04], [x1 + U * 0.06, yt + U * 0.04]);
      L2(c, ok, [x0, yt + U * 0.3], [x1, yt + U * 0.3]);
      c.stroke();
      const sb = box(x0 + Wf * 0.06, yt + U * 0.4, x1 - Wf * 0.06, wy0 - U * 0.06);
      plate(c, O, sb, { lw, w: 0.9 });
      c.fillStyle = ink;
      c.font = `italic ${Math.max(9, U * 0.13)}px Georgia,serif`;
      c.textAlign = 'center';
      const tx = (x0 + x1) / 2,
        ty = yt + U * 0.5;
      if (ok(tx, ty - U * 0.04, U * 0.12)) c.fillText('122', tx, ty);
      c.textAlign = 'left';
      // the lit window: warm hatching, back wall, tables pushed to the wall, a stool, the Telecaster and a little amp
      const Wn = box(wx0, wy0, wx1, wy1);
      fillOk(c, Wn, paper, ok);
      const flick = 0.8 + 0.2 * Math.sin(p * 7.3);
      c.strokeStyle = acc2;
      c.globalAlpha = ga * 0.55 * flick;
      c.lineWidth = lw * 0.5;
      c.beginPath();
      hatch(c, Wn, 0.35, Math.max(2.6, U * 0.045), ok, (u) => 0.3 + 0.7 * u);
      c.stroke();
      c.globalAlpha = ga;
      const fl = wy1 - U * 0.1,
        ix = wx0 + (wx1 - wx0) * 0.7;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.7;
      c.beginPath();
      L2(c, ok, [wx0, fl], [wx1, fl]);
      c.stroke();
      // round café tables with bentwood chairs; cups and a beer bottle on them
      c.lineWidth = lw * 0.8;
      c.strokeStyle = ink;
      for (let k = 0; k < 2; k++) {
        const tx0 = wx0 + U * (0.2 + k * 0.32),
          tt = fl - U * 0.3;
        c.beginPath();
        ring(c, ok, tx0, tt, U * 0.12, U * 0.025);
        L2(c, ok, [tx0, tt + U * 0.02], [tx0, fl]);
        L2(c, ok, [tx0 - U * 0.08, fl], [tx0 + U * 0.08, fl]);
        const cx = tx0 + (k ? -1 : 1) * U * 0.17,
          sd = k ? -1 : 1;
        L2(c, ok, [cx - U * 0.06, fl - U * 0.2], [cx + U * 0.06, fl - U * 0.2]);
        L2(c, ok, [cx - U * 0.05, fl - U * 0.2], [cx - U * 0.06, fl]);
        L2(c, ok, [cx + U * 0.05, fl - U * 0.2], [cx + U * 0.06, fl]);
        trace(
          c,
          14,
          (t) => [cx + sd * U * 0.055 + sd * Math.sin(t * PI) * U * 0.03, fl - U * 0.2 - t * U * 0.24],
          ok,
          0,
        );
        ring(c, ok, cx, fl - U * 0.1, U * 0.05, U * 0.012);
        c.stroke();
        const cup = box(tx0 - U * 0.08, tt - U * 0.06, tx0 - U * 0.03, tt - U * 0.01);
        plate(c, O, cup, { lw, w: 0.8 });
        c.beginPath();
        ring(c, ok, tx0 - U * 0.02, tt - U * 0.04, U * 0.012, U * 0.015);
        c.stroke();
        const bx = tx0 + U * 0.04,
          bt = [
            [bx, tt - U * 0.01],
            [bx + U * 0.025, tt - U * 0.01],
            [bx + U * 0.025, tt - U * 0.1],
            [bx + U * 0.017, tt - U * 0.15],
            [bx + U * 0.008, tt - U * 0.15],
            [bx, tt - U * 0.1],
          ];
        if (k == 0 && allOk(bt, ok)) {
          path(c, bt);
          c.fillStyle = ink;
          c.fill();
        }
      }
      // the stool, the amp and the guitar
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.beginPath();
      const st = fl - U * 0.36;
      L2(c, ok, [ix - U * 0.1, st], [ix + U * 0.1, st]);
      L2(c, ok, [ix - U * 0.08, st], [ix - U * 0.12, fl]);
      L2(c, ok, [ix + U * 0.08, st], [ix + U * 0.12, fl]);
      L2(c, ok, [ix - U * 0.1, fl - U * 0.12], [ix + U * 0.1, fl - U * 0.12]);
      c.stroke();
      combo(c, O, ix + U * 0.3, fl, U * 0.26, U * 0.22, lw * 0.8, 0);
      tele(c, O, ix - U * 0.02, st - U * 0.34, U * 0.33, -0.1, lw * 0.7);
      // window frame and mullion, transom over the door
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.4;
      c.beginPath();
      poly(c, Wn, ok);
      L2(c, ok, [wx0, wy0 + (wy1 - wy0) * 0.22], [wx1, wy0 + (wy1 - wy0) * 0.22]);
      c.stroke();
      const D = box(dx0, wy0, dx1, yb);
      plate(c, O, D, { lw, w: 1.2 });
      const Dg = box(dx0 + (dx1 - dx0) * 0.14, wy0 + U * 0.25, dx1 - (dx1 - dx0) * 0.14, wy0 + U * 0.95);
      fillOk(c, Dg, paper, ok);
      c.strokeStyle = acc2;
      c.globalAlpha = ga * 0.5 * flick;
      c.lineWidth = lw * 0.5;
      c.beginPath();
      hatch(c, Dg, 0.35, Math.max(2.6, U * 0.045), ok);
      c.stroke();
      c.globalAlpha = ga;
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.beginPath();
      poly(c, Dg, ok);
      L2(c, ok, [dx0, wy0 + U * 0.18], [dx1, wy0 + U * 0.18]);
      const kn = [dx1 - (dx1 - dx0) * 0.15, wy0 + U * 1.15];
      dot(c, ok, kn[0], kn[1], lw * 1.5);
      c.stroke();
      // pavement and the long car at the kerb
      c.lineWidth = lw * 1.2;
      c.beginPath();
      L2(c, ok, [x0 - U * 0.5, yb], [x1 + U * 0.1, yb]);
      c.stroke();
      c.lineWidth = lw * 0.6;
      c.beginPath();
      L2(c, ok, [x0 - U * 0.6, yb + U * 0.18], [x1 + U * 0.1, yb + U * 0.18]);
      c.stroke();
      const cx0 = x0 - U * 0.35 + d * U * 0.35,
        cyb = yb + U * 0.5,
        cl0 = Wf * 1.15,
        car = [
          [cx0, cyb],
          [cx0 + cl0, cyb],
          [cx0 + cl0 + U * 0.04, cyb - U * 0.12],
          [cx0 + cl0 - U * 0.05, cyb - U * 0.17],
          [cx0 + cl0 * 0.82, cyb - U * 0.18],
          [cx0 + cl0 * 0.76, cyb - U * 0.3],
          [cx0 + cl0 * 0.2, cyb - U * 0.3],
          [cx0 + cl0 * 0.13, cyb - U * 0.18],
          [cx0 - U * 0.02, cyb - U * 0.16],
          [cx0 - U * 0.05, cyb - U * 0.06],
        ];
      const cg = sm(a * 1.6 - 0.4);
      if (cg > 0.02) {
        c.globalAlpha = ga * cg;
        plate(c, O, car, { lw, w: 1.1, h: 0, hs: Math.max(3, U * 0.05), part: (u) => (u < 0.4 ? 0.15 : 0) });
        c.lineWidth = lw * 0.7;
        c.beginPath();
        for (let k = 0; k < 5; k++) {
          const xx = cx0 + cl0 * (0.22 + k * 0.11);
          L2(c, ok, [xx, cyb - U * 0.28], [xx, cyb - U * 0.19], 3);
        }
        L2(c, ok, [cx0 + cl0 * 0.16, cyb - U * 0.19], [cx0 + cl0 * 0.8, cyb - U * 0.19]);
        c.stroke();
        c.beginPath();
        for (const t of [0.18, 0.78]) {
          const q = [cx0 + cl0 * t, cyb];
          if (ok(q[0], q[1], U * 0.08)) {
            c.moveTo(q[0] + U * 0.07, q[1]);
            c.arc(q[0], q[1], U * 0.07, 0, TAU);
          }
        }
        c.fillStyle = paper;
        c.fill();
        c.stroke();
      }
      // street lamp glow
      const lx = x0 - U * 0.42,
        ly = yt + U * 0.35;
      c.globalAlpha = ga;
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.3;
      c.beginPath();
      L2(c, ok, [lx, yb + U * 0.16], [lx, ly]);
      L2(c, ok, [lx, ly], [lx + U * 0.14, ly]);
      c.stroke();
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.6;
      c.beginPath();
      for (let k = 0; k < 10; k++) {
        const th = (k / 10) * TAU + p * 0.3;
        L2(
          c,
          ok,
          [lx + U * 0.14 + Math.cos(th) * U * 0.06, ly + U * 0.05 + Math.sin(th) * U * 0.06],
          [lx + U * 0.14 + Math.cos(th) * U * 0.13, ly + U * 0.05 + Math.sin(th) * U * 0.13],
          3,
        );
      }
      c.stroke();
      c.globalAlpha = 1;
    },
  });

  K.register('hallelujahsong', {
    id: 'takes',
    label: 'Bearsville, twenty takes',
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, paper } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      const W = Math.min(U * 2.5, w * 0.52),
        x1 = xR,
        x0 = x1 - W,
        xm = (x0 + x1) / 2,
        yb = cy + U * 1.15,
        ye = cy - U * 0.35,
        yr = cy - U * 1.35;
      c.globalAlpha = ga;
      c.strokeStyle = ink;
      // the tall timber room in one-point perspective: front gable, back gable, trusses between, plank floor
      const vx = xm + d * U * 0.25,
        vy = cy + U * 0.1,
        gr = sm(a * 1.4),
        G = (f) => {
          const X = (x) => vx + (x - vx) * f,
            Y = (y) => vy + (y - vy) * f;
          return { l: X(x0), r: X(x1), m: X(xm), e: Y(ye), b: Y(yb), t: Y(ye - (ye - yr) * gr) };
        };
      const Fr = G(1),
        Bk = G(0.42);
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.6;
      c.beginPath();
      for (const k of ['l', 'r']) for (const y of ['e', 'b']) L2(c, ok, [Fr[k], Fr[y]], [Bk[k], Bk[y]], 7);
      L2(c, ok, [Fr.m, Fr.t], [Bk.m, Bk.t], 7);
      for (let k = 1; k < 9; k++) {
        const t = k / 9,
          xf0 = x0 + W * t;
        L2(c, ok, [xf0, yb], [vx + (xf0 - vx) * 0.42, Bk.b], 7);
      }
      c.stroke();
      for (let k = 4; k >= 0; k--) {
        const f = 0.42 + ((1 - 0.42) * k) / 4,
          T = G(f);
        c.lineWidth = lw * (k == 4 ? 1.6 : 0.6 + k * 0.15);
        c.strokeStyle = k == 4 ? ink : ink2;
        c.beginPath();
        L2(c, ok, [T.l, T.e], [T.m, T.t]);
        L2(c, ok, [T.m, T.t], [T.r, T.e]);
        L2(c, ok, [T.l, T.e], [T.r, T.e]);
        L2(c, ok, [T.m, T.t], [T.m, T.e]);
        L2(c, ok, [T.m, T.e], [(T.l + T.m) / 2, (T.e + T.t) / 2]);
        L2(c, ok, [T.m, T.e], [(T.r + T.m) / 2, (T.e + T.t) / 2]);
        if (k == 4) {
          L2(c, ok, [T.l, T.e], [T.l, T.b]);
          L2(c, ok, [T.r, T.e], [T.r, T.b]);
        }
        c.stroke();
      }
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.4;
      c.beginPath();
      for (const s0 of [0, 1])
        for (let k = 1; k < 6; k++) {
          const xx = s0 ? Bk.r + ((x1 - Bk.r) * k) / 6 : x0 + ((Bk.l - x0) * k) / 6,
            f = s0 ? (xx - vx) / (x1 - vx) : (xx - vx) / (x0 - vx),
            yy = vy + (yb - vy) * f,
            y2 = vy + (ye - vy) * f;
          L2(c, ok, [xx, y2], [xx, yy], 7);
        }
      c.stroke();
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.3;
      c.beginPath();
      L2(c, ok, [x0 - U * 0.1, yb], [x1 + U * 0.1, yb]);
      c.stroke();
      // one mic, the guitar on a stand, a tape machine turning
      mic(c, O, xm - U * 0.3, yb, cy - U * 0.22 + up, U * 0.06, lw, 0.2);
      tele(c, O, xm + U * 0.28, yb - U * 0.6 + up * 0.5, U * 0.36, 0.05, lw * 0.75);
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.beginPath();
      L2(c, ok, [xm + U * 0.2, yb], [xm + U * 0.28, yb - U * 0.25]);
      L2(c, ok, [xm + U * 0.36, yb], [xm + U * 0.28, yb - U * 0.25]);
      c.stroke();
      const tx = x0 + U * 0.42,
        ty = yb - U * 0.85,
        TM = box(tx - U * 0.3, ty - U * 0.05, tx + U * 0.3, yb);
      plate(c, O, TM, { lw, w: 1.1 });
      c.lineWidth = lw * 0.8;
      c.beginPath();
      for (const s of [-1, 1]) {
        const rx = tx + s * U * 0.15,
          ry = ty + U * 0.18,
          rr = U * 0.12,
          rt = p * 2.2 * s;
        ring(c, ok, rx, ry, rr, rr);
        ring(c, ok, rx, ry, rr * 0.25, rr * 0.25);
        for (let k = 0; k < 3; k++) {
          const th = rt + (k * TAU) / 3;
          L2(
            c,
            ok,
            [rx + Math.cos(th) * rr * 0.3, ry + Math.sin(th) * rr * 0.3],
            [rx + Math.cos(th) * rr * 0.85, ry + Math.sin(th) * rr * 0.85],
            3,
          );
        }
      }
      L2(c, ok, [tx - U * 0.15, ty + U * 0.3], [tx + U * 0.15, ty + U * 0.3]);
      for (let k = 0; k < 4; k++) {
        const q = [tx - U * 0.18 + k * U * 0.12, ty + U * 0.5];
        c.moveTo(q[0] + U * 0.025, q[1]);
        c.arc(q[0], q[1], U * 0.025, 0, TAU);
      }
      c.stroke();
      // the tally: more than twenty takes, chalked in fives
      const n = Math.round(cl(a * 1.25, 0, 1) * 22),
        tg = U * 0.05,
        tx0 = x0 + U * 0.05,
        ty0 = ye - U * 0.5;
      c.strokeStyle = acc;
      c.lineWidth = lw * 1.1;
      c.beginPath();
      for (let k = 0; k < n; k++) {
        const gp = (k / 5) | 0,
          m = k % 5,
          bx = tx0 + gp * tg * 5.2,
          by = ty0 + (gp % 2) * 0;
        if (m < 4) L2(c, ok, [bx + m * tg, by], [bx + m * tg + tg * 0.1, by + tg * 3.2], 3);
        else L2(c, ok, [bx - tg * 0.4, by + tg * 2.4], [bx + tg * 3.6, by + tg * 0.6], 3);
      }
      c.stroke();
      c.globalAlpha = 1;
    },
  });

  /* ================= JOY: the trio's real instruments (two violins, one double bass) ================= */
  /* ---------- violin family, drawn to real proportions (body length L px; u across, v down the body, 0 = top of the body, 1 = bottom) ----------
   violin: outline 356 mm with upper/C/lower bouts 168/112/208 mm, sharp corners, nut .37 L above the body, bridge between the f-hole notches, chinrest left of the tailpiece.
   double bass: viol form with sloping shoulders running into the neck, rounded corners, tall bridge with wings, brass machine-head plates, endpin to the floor. */
  const SI = (() => {
    const cat = (P, n) => {
      const o = [],
        m = P.length;
      for (let k = 0; k < m - 1; k++) {
        const a = P[Math.max(0, k - 1)],
          b = P[k],
          e = P[k + 1],
          f = P[Math.min(m - 1, k + 2)];
        for (let j = 0; j < n; j++) {
          const t = j / n,
            t2 = t * t,
            t3 = t2 * t,
            q = (i) =>
              0.5 *
              (2 * b[i] +
                (-a[i] + e[i]) * t +
                (2 * a[i] - 5 * b[i] + 4 * e[i] - f[i]) * t2 +
                (-a[i] + 3 * b[i] - 3 * e[i] + f[i]) * t3);
          o.push([q(0), q(1)]);
        }
      }
      return o;
    };
    const whole = (H) => {
      const R0 = H.concat([H[H.length - 1]]);
      return R0.concat(
        R0.slice(1, -1)
          .reverse()
          .map(([u, v]) => [-u, v]),
      );
    };
    // violin: three spline runs that meet at the corner tips so the corners stay sharp
    const VH = [].concat(
      cat(
        [
          [0, 0],
          [0.09, 0.006],
          [0.17, 0.035],
          [0.218, 0.085],
          [0.236, 0.15],
          [0.226, 0.212],
          [0.207, 0.255],
          [0.224, 0.292],
        ],
        5,
      ),
      cat(
        [
          [0.224, 0.292],
          [0.19, 0.302],
          [0.166, 0.345],
          [0.157, 0.43],
          [0.166, 0.515],
          [0.2, 0.562],
          [0.25, 0.578],
        ],
        5,
      ),
      cat(
        [
          [0.25, 0.578],
          [0.236, 0.6],
          [0.262, 0.655],
          [0.285, 0.725],
          [0.292, 0.8],
          [0.276, 0.88],
          [0.232, 0.945],
          [0.14, 0.99],
          [0, 1],
        ],
        5,
      ),
    );
    const BH = cat(
      [
        [0, -0.004],
        [0.048, 0],
        [0.088, 0.03],
        [0.133, 0.075],
        [0.178, 0.125],
        [0.214, 0.178],
        [0.233, 0.238],
        [0.228, 0.292],
        [0.207, 0.332],
        [0.178, 0.362],
        [0.166, 0.43],
        [0.174, 0.498],
        [0.202, 0.535],
        [0.24, 0.57],
        [0.274, 0.635],
        [0.295, 0.72],
        [0.298, 0.8],
        [0.279, 0.88],
        [0.229, 0.945],
        [0.13, 0.99],
        [0, 1],
      ],
      5,
    );
    const VO = whole(VH),
      BO = whole(BH);
    const inset = (P, d) => {
      const n = P.length;
      return P.map((q, i) => {
        const a = P[(i - 1 + n) % n],
          b = P[(i + 1) % n];
        let tx = b[0] - a[0],
          ty = b[1] - a[1];
        const l = Math.hypot(tx, ty) || 1;
        tx /= l;
        ty /= l;
        let nx = -ty,
          ny = tx;
        if (nx * -q[0] + ny * (0.5 - q[1]) < 0) {
          nx = -nx;
          ny = -ny;
        }
        return [q[0] + nx * d, q[1] + ny * d];
      });
    };
    const VI = [inset(VO, 0.014), inset(VO, 0.03), inset(VO, 0.05)],
      BI = [inset(BO, 0.012), inset(BO, 0.026), inset(BO, 0.044)];
    // spec per kind
    const SP = {
      v: {
        O: VO,
        I: VI,
        nut: -0.37,
        box: -0.565,
        scr: -0.62,
        sr: 0.05,
        fbE: 0.38,
        fbN: 0.031,
        fbW: 0.058,
        brT: 0.522,
        brF: 0.566,
        tp0: 0.6,
        tp1: 0.905,
        tw0: 0.046,
        tw1: 0.021,
        f: [0.058, 0.445, 0.05, 0.505, 0.122, 0.6, 0.112, 0.655, 0.0085],
        sN: 0.022,
        sB: 0.05,
        sT: 0.034,
        br: [
          [-0.056, 0.528],
          [-0.03, 0.522],
          [0, 0.519],
          [0.03, 0.522],
          [0.056, 0.528],
          [0.051, 0.545],
          [0.062, 0.566],
          [0.034, 0.566],
          [0.02, 0.556],
          [0, 0.553],
          [-0.02, 0.556],
          [-0.034, 0.566],
          [-0.062, 0.566],
          [-0.051, 0.545],
        ],
      },
      b: {
        O: BO,
        I: BI,
        nut: -0.4,
        box: -0.6,
        scr: -0.655,
        sr: 0.05,
        fbE: 0.33,
        fbN: 0.024,
        fbW: 0.056,
        brT: 0.466,
        brF: 0.572,
        tp0: 0.625,
        tp1: 0.925,
        tw0: 0.072,
        tw1: 0.034,
        f: [0.078, 0.43, 0.066, 0.5, 0.16, 0.61, 0.142, 0.69, 0.008],
        sN: 0.017,
        sB: 0.055,
        sT: 0.05,
        br: [
          [-0.062, 0.474],
          [-0.03, 0.466],
          [0, 0.463],
          [0.03, 0.466],
          [0.062, 0.474],
          [0.05, 0.5],
          [0.066, 0.515],
          [0.047, 0.532],
          [0.064, 0.572],
          [0.032, 0.572],
          [0.024, 0.55],
          [0, 0.538],
          [-0.024, 0.55],
          [-0.032, 0.572],
          [-0.064, 0.572],
          [-0.047, 0.532],
          [-0.066, 0.515],
          [-0.05, 0.5],
        ],
      },
    };
    const cub = (f, t) => {
      const s = 1 - t;
      return [
        s * s * s * f[0] + 3 * s * s * t * f[2] + 3 * s * t * t * f[4] + t * t * t * f[6],
        s * s * s * f[1] + 3 * s * s * t * f[3] + 3 * s * t * t * f[5] + t * t * t * f[7],
      ];
    };
    function pl(c, ok, P, closed) {
      let pen = 0;
      const M = P.length,
        n = closed ? M : M - 1;
      const put = (x, y) => {
        if (ok(x, y, 0)) {
          pen ? c.lineTo(x, y) : c.moveTo(x, y);
          pen = 1;
        } else pen = 0;
      };
      if (!M) return;
      put(P[0][0], P[0][1]);
      for (let i = 0; i < n; i++) {
        const A = P[i],
          B = P[(i + 1) % M],
          k = Math.max(1, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / 7));
        for (let j = 1; j <= k; j++) put(A[0] + ((B[0] - A[0]) * j) / k, A[1] + ((B[1] - A[1]) * j) / k);
      }
    }
    const shape = (c, P) => {
      c.moveTo(P[0][0], P[0][1]);
      for (let i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]);
      c.closePath();
    };
    // fills never land on the type: clip away the title rects for the whole instrument
    function clipType(c, O) {
      const pad = 6 * O.sc;
      c.beginPath();
      c.rect(0, 0, O.w, O.h);
      for (const r of (O.L && O.L.rs) || []) c.rect(r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2);
      c.clip('evenodd');
    }
    // vertical grain lines inside a local outline
    function grain(P, u0, u1, du) {
      const out = [];
      for (let u = u0; u <= u1; u += du) {
        const ts = [];
        for (let i = 0; i < P.length; i++) {
          const A = P[i],
            B = P[(i + 1) % P.length];
          if (A[0] < u != B[0] < u) ts.push(A[1] + ((B[1] - A[1]) * (u - A[0])) / (B[0] - A[0]));
        }
        ts.sort((a, b) => a - b);
        for (let k = 0; k + 1 < ts.length; k += 2) out.push([u, ts[k], ts[k + 1]]);
      }
      return out;
    }
    const GR = { v: grain(VI[0], -0.27, 0.27, 0.026), b: grain(BI[0], -0.28, 0.28, 0.022) };
    /* draw one instrument. x,y: centre of the top of the body; L: body length px; rot: 0 = scroll up.
    o.pluck: string shiver; o.ep: endpin length (bass) in L; o.knock: 0..1 rings on the bass rib */
    function inst(c, O, x, y, L, rot, lw, kind, o = {}) {
      const { ok, ink, ink2, acc, acc2, paper, p } = O,
        b = kind == 'b',
        S = SP[kind],
        cr = Math.cos(rot),
        sr = Math.sin(rot),
        T = (u, v) => [x + (u * cr - v * sr) * L, y + (u * sr + v * cr) * L],
        M = (A) => A.map((q) => T(q[0], q[1])),
        ga = c.globalAlpha,
        lwS = Math.max(0.3, lw * (b ? 0.5 : 0.38));
      c.save();
      clipType(c, O);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const ln = (A, B) => {
        const P = T(...A),
          Q = T(...B);
        seg(c, P[0], P[1], Q[0], Q[1], ok, 0, 4);
      };
      // endpin (under everything) / end button
      if (b) {
        const ep = o.ep == null ? 0.2 : o.ep;
        c.strokeStyle = ink;
        c.lineWidth = lw * 1.3;
        c.beginPath();
        ln([0, 1], [0, 1 + ep]);
        c.stroke();
        c.lineWidth = lw * 0.8;
        c.beginPath();
        ln([-0.012, 1 + ep * 0.55], [0.012, 1 + ep * 0.55]);
        c.stroke();
      }
      // body: knock-out, warm varnish wash, spruce grain, edge shading, purfling, outline
      const body = M(S.O);
      c.beginPath();
      shape(c, body);
      c.fillStyle = paper;
      c.fill();
      c.globalAlpha = ga * 0.2;
      c.fillStyle = acc2;
      c.fill();
      c.globalAlpha = ga;
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.32;
      c.globalAlpha = ga * 0.55;
      c.beginPath();
      for (const [u, v0, v1] of GR[kind]) {
        const P = T(u, v0),
          Q = T(u, v1);
        seg(c, P[0], P[1], Q[0], Q[1], ok, 0, 6);
      }
      c.stroke();
      c.globalAlpha = ga;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.45;
      c.beginPath();
      for (let k = 1; k < 3; k++) {
        const I = S.I[k];
        let run = [];
        for (const q of I) {
          if (
            q[0] > 0.07 + k * 0.02 &&
            ((q[1] > 0.1 && q[1] < (b ? 0.27 : 0.2)) || (q[1] > (b ? 0.62 : 0.64) && q[1] < 0.97))
          )
            run.push(T(...q));
          else {
            if (run.length > 1) pl(c, ok, run, 0);
            run = [];
          }
        }
        if (run.length > 1) pl(c, ok, run, 0);
      }
      c.stroke();
      c.lineWidth = lw * 0.5;
      c.beginPath();
      pl(c, ok, M(S.I[0]), 1);
      c.stroke();
      c.lineWidth = lw * 1.45;
      c.beginPath();
      pl(c, ok, body, 1);
      c.stroke();
      // f-holes: S-stem with upper and lower eyes and the two notches
      c.fillStyle = ink;
      for (const sx of [-1, 1]) {
        const f = S.f.map((z, i) => (i % 2 == 0 && i < 8 ? z * sx : z)),
          n = 14,
          Lf = [],
          Rf = [];
        for (let k = 0; k <= n; k++) {
          const t = k / n,
            q = cub(f, t),
            q2 = cub(f, Math.min(1, t + 0.01)),
            q1 = cub(f, Math.max(0, t - 0.01));
          let tx = q2[0] - q1[0],
            ty = q2[1] - q1[1];
          const l = Math.hypot(tx, ty) || 1,
            wd = f[8] * (0.35 + 0.65 * Math.sin(t * PI));
          Lf.push([q[0] - (ty / l) * wd, q[1] + (tx / l) * wd]);
          Rf.push([q[0] + (ty / l) * wd, q[1] - (tx / l) * wd]);
        }
        const P = M(Lf.concat(Rf.reverse()));
        if (P.every((q) => ok(q[0], q[1], 0))) {
          c.beginPath();
          shape(c, P);
          c.fill();
        }
        c.beginPath();
        for (const [t, r] of [
          [0, 1.3],
          [1, 1.7],
        ]) {
          const q = T(...cub(f, t)),
            rr = f[8] * r * L;
          if (ok(q[0], q[1], rr)) {
            c.moveTo(q[0] + rr, q[1]);
            c.arc(q[0], q[1], rr, 0, TAU);
          }
        }
        c.fill();
        const m = cub(f, 0.5),
          m2 = cub(f, 0.52);
        let tx = m2[0] - m[0],
          ty = m2[1] - m[1];
        const l = Math.hypot(tx, ty) || 1;
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.7;
        c.beginPath();
        ln(
          [m[0] - (ty / l) * f[8] * 2.6, m[1] + (tx / l) * f[8] * 2.6],
          [m[0] + (ty / l) * f[8] * 2.6, m[1] - (tx / l) * f[8] * 2.6],
        );
        c.stroke();
      }
      // tailpiece (ebony) with its gut to the saddle; violin: fine tuner and chinrest
      const tp = M([
        [-S.tw0, S.tp0 + 0.01],
        [-S.tw0 * 0.6, S.tp0 - 0.004],
        [0, S.tp0 - 0.008],
        [S.tw0 * 0.6, S.tp0 - 0.004],
        [S.tw0, S.tp0 + 0.01],
        [S.tw1, S.tp1],
        [-S.tw1, S.tp1],
      ]);
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.6;
      c.beginPath();
      ln([-S.tw1 * 0.5, S.tp1], [0, 0.995]);
      ln([S.tw1 * 0.5, S.tp1], [0, 0.995]);
      c.stroke();
      c.beginPath();
      shape(c, tp);
      c.fillStyle = ink;
      c.globalAlpha = ga * 0.88;
      c.fill();
      c.globalAlpha = ga;
      c.lineWidth = lw * 0.8;
      c.stroke();
      c.strokeStyle = paper;
      c.globalAlpha = ga * 0.5;
      c.lineWidth = lw * 0.5;
      c.beginPath();
      ln([S.tw0 * 0.55, S.tp0 + 0.03], [S.tw1 * 0.6, S.tp1 - 0.03]);
      c.stroke();
      c.globalAlpha = ga;
      c.fillStyle = ink;
      c.beginPath();
      {
        const q = T(0, 1.004),
          r = L * (b ? 0.018 : 0.013);
        if (ok(q[0], q[1], r)) {
          c.moveTo(q[0] + r, q[1]);
          c.arc(q[0], q[1], r, 0, TAU);
        }
      }
      c.fill();
      if (!b) {
        const fq = T(0.03, S.tp0 + 0.035),
          r = L * 0.011;
        c.fillStyle = acc;
        c.beginPath();
        if (ok(fq[0], fq[1], r)) {
          c.moveTo(fq[0] + r, fq[1]);
          c.arc(fq[0], fq[1], r, 0, TAU);
        }
        c.fill();
        const chin = M(
          cat(
            [
              [-0.04, 0.86],
              [-0.06, 0.81],
              [-0.14, 0.8],
              [-0.24, 0.84],
              [-0.27, 0.9],
              [-0.22, 0.95],
              [-0.13, 0.965],
              [-0.06, 0.95],
              [-0.04, 0.9],
              [-0.04, 0.86],
            ],
            4,
          ),
        );
        c.beginPath();
        shape(c, chin);
        c.fillStyle = paper;
        c.fill();
        c.fillStyle = ink;
        c.globalAlpha = ga * 0.75;
        c.fill();
        c.globalAlpha = ga;
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.8;
        c.beginPath();
        pl(c, ok, chin, 1);
        c.stroke();
        c.strokeStyle = paper;
        c.globalAlpha = ga * 0.6;
        c.lineWidth = lw * 0.5;
        c.beginPath();
        pl(
          c,
          ok,
          M(
            cat(
              [
                [-0.08, 0.84],
                [-0.15, 0.83],
                [-0.22, 0.86],
                [-0.24, 0.9],
              ],
              3,
            ),
          ),
          0,
        );
        c.stroke();
        c.globalAlpha = ga;
      }
      // bridge, standing face on, with its feet between the notches
      const brg = M(S.br);
      c.beginPath();
      shape(c, brg);
      c.fillStyle = paper;
      c.fill();
      c.globalAlpha = ga * 0.3;
      c.fillStyle = acc2;
      c.fill();
      c.globalAlpha = ga;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      pl(c, ok, brg, 1);
      c.stroke();
      c.lineWidth = lw * 0.55;
      c.beginPath();
      {
        const hy = S.brT + (S.brF - S.brT) * 0.32,
          hq = T(0, hy),
          r = L * (b ? 0.009 : 0.007);
        if (ok(hq[0], hq[1], r)) {
          c.moveTo(hq[0] + r, hq[1]);
          c.arc(hq[0], hq[1], r, 0, TAU);
        }
        for (const sx of [-1, 1])
          ln([sx * 0.012, S.brT + (S.brF - S.brT) * 0.55], [sx * 0.034, S.brT + (S.brF - S.brT) * 0.5]);
      }
      c.stroke();
      // fingerboard (ebony) over the neck, to the nut
      const fb = M([
        [-S.fbN, S.nut],
        [S.fbN, S.nut],
        [S.fbW, S.fbE - 0.01],
        [S.fbW * 0.7, S.fbE],
        [-S.fbW * 0.7, S.fbE],
        [-S.fbW, S.fbE - 0.01],
      ]);
      c.beginPath();
      shape(c, fb);
      c.fillStyle = ink;
      c.globalAlpha = ga * 0.82;
      c.fill();
      c.globalAlpha = ga;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.8;
      c.stroke();
      c.strokeStyle = paper;
      c.globalAlpha = ga * 0.45;
      c.lineWidth = lw * 0.5;
      c.beginPath();
      ln([S.fbN * 0.55, S.nut + 0.03], [S.fbW * 0.6, S.fbE - 0.03]);
      c.stroke();
      c.globalAlpha = ga;
      // pegbox and scroll (volute shown turning toward us)
      const pbw = b ? 0.036 : 0.03,
        pb = M([
          [-pbw, S.nut],
          [pbw, S.nut],
          [pbw * 0.82, S.box],
          [-pbw * 0.82, S.box],
        ]);
      c.beginPath();
      shape(c, pb);
      c.fillStyle = paper;
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.9;
      c.beginPath();
      pl(c, ok, pb, 1);
      c.stroke();
      c.fillStyle = ink;
      c.globalAlpha = ga * 0.8;
      c.beginPath();
      shape(
        c,
        M([
          [-pbw * 0.45, S.nut - 0.012],
          [pbw * 0.45, S.nut - 0.012],
          [pbw * 0.4, S.box + 0.012],
          [-pbw * 0.4, S.box + 0.012],
        ]),
      );
      c.fill();
      c.globalAlpha = ga;
      {
        const sc0 = T(0, S.scr),
          R1 = S.sr * L;
        c.beginPath();
        c.moveTo(sc0[0] + R1, sc0[1]);
        c.arc(sc0[0], sc0[1], R1, 0, TAU);
        c.fillStyle = paper;
        if (ok(sc0[0], sc0[1], R1)) c.fill();
        c.strokeStyle = ink;
        c.lineWidth = lw * 1.1;
        c.beginPath();
        trace(
          c,
          48,
          (t) => {
            const th = rot - PI / 2 + t * TAU * 2.25,
              r = R1 * (1 - 0.78 * t);
            return [sc0[0] + Math.cos(th) * r, sc0[1] + Math.sin(th) * r];
          },
          ok,
          0,
        );
        c.stroke();
        c.lineWidth = lw * 0.5;
        c.beginPath();
        trace(
          c,
          30,
          (t) => {
            const th = rot - PI / 2 + t * TAU * 1.25,
              r = R1 * (0.82 - 0.4 * t);
            return [sc0[0] + Math.cos(th) * r, sc0[1] + Math.sin(th) * r];
          },
          ok,
          0,
        );
        c.stroke();
      }
      if (b) {
        // machine heads: brass plates on both cheeks, worm gears, flat keys
        for (const sx of [-1, 1]) {
          const pl0 = M([
            [sx * pbw, S.nut - 0.03],
            [sx * (pbw + 0.016), S.nut - 0.03],
            [sx * (pbw * 0.82 + 0.016), S.box + 0.02],
            [sx * pbw * 0.82, S.box + 0.02],
          ]);
          c.beginPath();
          shape(c, pl0);
          c.fillStyle = acc2;
          c.fill();
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.7;
          c.stroke();
        }
        c.lineWidth = lw * 0.9;
        c.strokeStyle = ink;
        for (const sx of [-1, 1])
          for (const v of [S.nut - 0.065, S.nut - 0.145]) {
            c.beginPath();
            ln([sx * (pbw + 0.016), v], [sx * 0.105, v]);
            c.stroke();
            const g = T(sx * (pbw + 0.008), v),
              gr = L * 0.011;
            c.beginPath();
            if (ok(g[0], g[1], gr)) {
              c.moveTo(g[0] + gr, g[1]);
              c.arc(g[0], g[1], gr, 0, TAU);
            }
            c.fillStyle = ink;
            c.fill();
            const kq = T(sx * 0.125, v);
            c.beginPath();
            if (ok(kq[0], kq[1], L * 0.03)) {
              c.ellipse(kq[0], kq[1], L * 0.022, L * 0.032, rot, 0, TAU);
            }
            c.fillStyle = paper;
            c.fill();
            c.lineWidth = lw * 0.8;
            c.stroke();
          }
      } else {
        // four ebony pegs, two each side, staggered
        for (let k = 0; k < 4; k++) {
          const sx = k % 2 ? 1 : -1,
            v = S.nut - 0.04 - k * 0.038;
          c.strokeStyle = ink;
          c.lineWidth = lw * 1.1;
          c.beginPath();
          ln([sx * pbw, v], [sx * 0.078, v]);
          c.stroke();
          const q = T(sx * 0.1, v);
          c.beginPath();
          if (ok(q[0], q[1], L * 0.04)) c.ellipse(q[0], q[1], L * 0.024, L * 0.036, rot, 0, TAU);
          c.fillStyle = ink;
          c.globalAlpha = ga * 0.85;
          c.fill();
          c.globalAlpha = ga;
          c.lineWidth = lw * 0.6;
          c.stroke();
        }
      }
      // nut, strings (nut -> over the bridge -> tailpiece), with a shiver when plucked or bowed
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.2;
      c.beginPath();
      ln([-S.fbN, S.nut], [S.fbN, S.nut]);
      c.stroke();
      c.strokeStyle = b ? ink : ink;
      c.lineWidth = lwS;
      c.beginPath();
      for (let k = 0; k < 4; k++) {
        const f = (k - 1.5) / 1.5,
          vib = (o.pluck || 0) * Math.sin(p * 37 + k * 1.9) * 0.006,
          N = [f * S.sN, S.nut],
          Bq = [f * S.sB, S.brT + 0.002],
          Tq = [f * S.sT, S.tp0 - 0.004];
        trace(
          c,
          16,
          (t) => {
            const v = N[1] + (Bq[1] - N[1]) * t;
            return T(N[0] + (Bq[0] - N[0]) * t + vib * Math.sin(t * PI), v);
          },
          ok,
          0,
        );
        ln(Bq, Tq);
        if (!b) {
          ln([f * S.sN, S.nut], [f * pbw * 0.4, S.nut - 0.03 - k * 0.03]);
        }
      }
      c.stroke();
      if (b && o.knock) {
        c.strokeStyle = acc;
        c.lineWidth = lw;
        for (let j = 0; j < 2; j++) {
          const f = (o.knock + j * 0.5) % 1,
            q = T(-0.235, 0.27 + j * 0.05);
          c.globalAlpha = ga * (1 - f) * 0.9;
          c.beginPath();
          for (let m = 0; m < 4; m++) {
            const th = rot + PI * 0.8 + m * 0.28,
              r0 = L * (0.03 + f * 0.07),
              r1 = L * (0.06 + f * 0.1);
            seg(
              c,
              q[0] + Math.cos(th) * r0,
              q[1] + Math.sin(th) * r0,
              q[0] + Math.cos(th) * r1,
              q[1] + Math.sin(th) * r1,
              ok,
              0,
              2,
            );
          }
          c.stroke();
        }
        c.globalAlpha = ga;
      }
      c.restore();
      return T;
    }
    /* a bow from the frog (A) to the tip (B): cambered stick, straight hair, ebony frog with its eye, ivory head */
    function bow(c, O, A, B, lw, bass) {
      const { ok, ink, ink2, acc, paper } = O,
        dx = B[0] - A[0],
        dy = B[1] - A[1],
        Lb = Math.hypot(dx, dy) || 1,
        ux = dx / Lb,
        uy = dy / Lb,
        nx = -uy,
        ny = ux,
        P = (t, o) => [A[0] + ux * t * Lb + nx * o * Lb, A[1] + uy * t * Lb + ny * o * Lb],
        h0 = bass ? 0.05 : 0.042;
      c.save();
      clipType(c, O);
      c.lineCap = 'round';
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.45;
      c.beginPath();
      seg(c, ...P(0.07, h0), ...P(0.985, 0.016), ok, 0, 6);
      c.stroke();
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.3;
      c.beginPath();
      trace(c, 26, (t) => P(-0.03 + t * 1.03, 0.012 * Math.sin(t * PI)), ok, 0);
      c.stroke();
      const fr = [P(0.0, 0.004), P(0.13, 0.004), P(0.12, h0 + 0.008), P(0.035, h0 + 0.012), P(0.01, h0 * 0.5)];
      if (fr.every((q) => ok(q[0], q[1], 0))) {
        c.beginPath();
        shape(c, fr);
        c.fillStyle = ink;
        c.fill();
        const e = P(0.07, h0 * 0.55),
          r = Lb * 0.008;
        c.beginPath();
        c.arc(e[0], e[1], r, 0, TAU);
        c.fillStyle = acc;
        c.fill();
        c.strokeStyle = paper;
        c.lineWidth = lw * 0.6;
        c.beginPath();
        seg(c, ...P(0.035, h0 + 0.012), ...P(0.12, h0 + 0.008), ok, 0, 2);
        c.stroke();
      }
      const hd = [P(1, 0), P(0.975, -0.004), P(0.985, 0.02), P(0.998, 0.018)];
      if (hd.every((q) => ok(q[0], q[1], 0))) {
        c.beginPath();
        shape(c, hd);
        c.fillStyle = paper;
        c.fill();
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.8;
        c.stroke();
      }
      c.restore();
    }
    return { inst, bow };
  })();

  // the trio on stage: bass centre on its endpin, a violin at shoulder height either side, scrolls to the players' left
  K.register('joy', {
    id: 'trio',
    label: 'Two violins, one bass',
    draw(c, O) {
      const { h, cy, a, p, ok, ink, ink2, acc, acc2 } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      const Hb = Math.min(U * 2.6, h * 0.68),
        Lb = Hb / 1.9,
        Lv = Lb * 0.36,
        fy = cy + Hb * 0.5 + up * 0.3,
        bx = Math.min(xR - U * 1.0, O.w - 14 - U * 0.7 - Lv * 0.95),
        lx = bx - U * 1.05,
        rx = bx + U * 0.68,
        jump = (k) => Math.max(0, Math.sin(p * TAU * 0.55 + k * 2.1)) * U * 0.06 * sm(a * 1.5 - 0.3);
      c.globalAlpha = ga;
      // stage boards and three spotlight pools
      c.globalAlpha = ga * 0.3;
      c.strokeStyle = acc2;
      c.lineWidth = lw * 0.5;
      c.beginPath();
      for (const x of [lx, bx, rx]) {
        const tx = x + (x - bx) * 0.25,
          ty = fy - Hb * 1.15;
        L2(c, ok, [tx, ty], [x - U * 0.4, fy], 8);
        L2(c, ok, [tx, ty], [x + U * 0.4, fy], 8);
      }
      c.stroke();
      c.globalAlpha = ga * 0.6;
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.7;
      c.beginPath();
      for (const x of [lx, bx, rx]) ring(c, ok, x, fy + U * 0.02, U * 0.4, U * 0.065);
      c.stroke();
      c.globalAlpha = ga;
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.2;
      c.beginPath();
      L2(c, ok, [lx - U * 0.7, fy], [rx + U * 0.55, fy], 7);
      c.stroke();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.45;
      c.beginPath();
      for (let k = 1; k < 4; k++)
        L2(c, ok, [lx - U * 0.7 + k * U * 0.12, fy + U * 0.05 * k], [rx + U * 0.55, fy + U * 0.05 * k], 7);
      c.stroke();
      // the double bass, leaning back toward its player, endpin on the boards; bowed between fingerboard and bridge
      const br = -0.09 + Math.sin(p * 1.7) * 0.02,
        ep = 0.2,
        fyb = fy - jump(1),
        ax = bx + (1 + ep) * Math.sin(br) * Lb,
        ay = fyb - (1 + ep) * Math.cos(br) * Lb;
      const T = SI.inst(c, O, ax, ay, Lb, br, lw, 'b', {
        ep,
        pluck: sm(a) * 0.7,
        knock: (((p * 1.1) % 1) + 1) % 1,
      });
      {
        const q = T(0, 0.405),
          bl = Lb * 0.64,
          s = 0.35 + 0.22 * Math.sin(p * 4.3),
          an = br + 0.06,
          ux = Math.cos(an),
          uy = Math.sin(an),
          A = [q[0] - ux * bl * s, q[1] - uy * bl * s];
        SI.bow(c, O, A, [A[0] + ux * bl, A[1] + uy * bl], lw * 0.95, 1);
      }
      // two violins, chin end toward the bass, each bowed near its bridge
      for (const [x, k] of [
        [lx, 0],
        [rx, 2],
      ]) {
        const vr = 1.18 + Math.sin(p * 2.3 + k) * 0.05,
          hv = fy - Hb * 0.7 - jump(k),
          ax2 = x + 0.5 * Math.sin(vr) * Lv,
          ay2 = hv - 0.5 * Math.cos(vr) * Lv;
        const V = SI.inst(c, O, ax2, ay2, Lv, vr, lw * 0.8, 'v', { pluck: sm(a) * 0.4 });
        const q = V(0, 0.47),
          bl = Lv * 2.1,
          s = 0.3 + 0.3 * Math.sin(p * 5.1 + k * 1.3),
          an = vr + 0.32,
          ux = Math.cos(an),
          uy = Math.sin(an),
          A = [q[0] + ux * bl * s, q[1] + uy * bl * s];
        SI.bow(c, O, A, [A[0] - ux * bl, A[1] - uy * bl], lw * 0.8, 0);
      }
      // a bow tossed in the air between songs
      const tp = (((p * 0.35) % 1) + 1) % 1,
        tx = bx + U * (-0.45 + tp * 0.9),
        ty = fy - Hb * 1.06 - Math.sin(tp * PI) * U * 0.2,
        th = p * 4,
        bl2 = Lv * 1.6;
      c.globalAlpha = ga * sm(a * 2 - 1) * Math.sin(tp * PI);
      SI.bow(
        c,
        O,
        [tx - (Math.cos(th) * bl2) / 2, ty - (Math.sin(th) * bl2) / 2],
        [tx + (Math.cos(th) * bl2) / 2, ty + (Math.sin(th) * bl2) / 2],
        lw * 0.8,
        0,
      );
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.6;
      c.beginPath();
      trace(
        c,
        20,
        (t) => {
          const q = tp - t * 0.18;
          return [bx + U * (-0.45 + q * 0.9), fy - Hb * 1.06 - Math.sin(q * PI) * U * 0.2];
        },
        ok,
        0,
      );
      c.stroke();
      c.globalAlpha = 1;
    },
  });

  // a catalogue plate: the three instruments side by side at true relative size, with a rule in centimetres and the three bows laid out
  K.register('joy', {
    id: 'plate',
    label: 'To scale',
    draw(c, O) {
      const { h, cy, a, p, ok, ink, ink2, acc } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      const Hb = Math.min(U * 2.55, h * 0.64),
        Lb = Hb / 1.9,
        cm = Lb / 111,
        Lv = 35.6 * cm,
        fy = cy + Hb * 0.46,
        rx = xR - U * 0.12,
        bx = rx - U * 0.62,
        v2 = bx - Lb * 0.5,
        v1 = v2 - Lv * 0.82;
      const MO = K.MONO,
        lab = (t, x, y, px, col, al = 'center') => {
          if (!ok(x, y, px)) return;
          c.font = `${px}px ${MO}`;
          c.textAlign = al;
          c.textBaseline = 'middle';
          c.fillStyle = col;
          c.fillText(t, x, y);
        };
      c.globalAlpha = ga;
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.1;
      c.beginPath();
      L2(c, ok, [v1 - Lv * 0.6, fy], [rx + U * 0.06, fy], 7);
      c.stroke();
      // the rule: 0 to 180 cm
      const g0 = sm(a * 1.3);
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.9;
      c.beginPath();
      L2(c, ok, [rx, fy], [rx, fy - 180 * cm * g0], 6);
      for (let k = 0; k <= 18; k++) {
        const y = fy - k * 10 * cm;
        if (k * 10 * cm > 180 * cm * g0 + 0.5) break;
        L2(c, ok, [rx, y], [rx - (k % 5 ? U * 0.04 : U * 0.08), y], 2);
      }
      c.stroke();
      for (const k of [0, 50, 100, 150]) {
        if (k * cm <= 180 * cm * g0)
          lab(String(k), rx + U * 0.05, fy - k * cm, Math.max(7, U * 0.065), ink2, 'left');
      }
      lab('cm', rx + U * 0.05, fy - 180 * cm * g0, Math.max(7, U * 0.065), ink2, 'left');
      // instruments rise into place one after another
      const rise = (k) => {
        const g = sm(a * 1.6 - 0.15 - k * 0.18);
        return [g, (1 - g) * U * 0.35];
      };
      let [g, dy] = rise(2);
      c.globalAlpha = ga * g;
      const ep = 0.2;
      const T = SI.inst(c, O, bx, fy + dy - (1 + ep) * Lb, Lb, 0, lw, 'b', {
        ep,
        pluck: sm(a) * 0.5,
        knock: (((p * 1.1) % 1) + 1) % 1,
      });
      for (const [x, k] of [
        [v1, 0],
        [v2, 1],
      ]) {
        [g, dy] = rise(k);
        c.globalAlpha = ga * g;
        SI.inst(c, O, x, fy + dy - 1.015 * Lv, Lv, 0, lw * 0.75, 'v', { pluck: sm(a) * 0.4 });
      }
      c.globalAlpha = ga;
      // body-length brackets and names of the parts
      const br = (x, y0, y1, t) => {
        c.strokeStyle = acc;
        c.lineWidth = lw * 0.7;
        c.beginPath();
        L2(c, ok, [x, y0], [x, y1], 4);
        L2(c, ok, [x - U * 0.03, y0], [x + U * 0.03, y0], 2);
        L2(c, ok, [x - U * 0.03, y1], [x + U * 0.03, y1], 2);
        c.stroke();
        lab(t, x, y1 - U * 0.07, Math.max(7, U * 0.06), acc);
      };
      br(bx + Lb * 0.36, fy - (1 + ep) * Lb, fy - ep * Lb, '111');
      br(v2 + Lv * 0.45, fy - 1.015 * Lv, fy - 0.015 * Lv, '36');
      const yl = fy + U * 0.11;
      lab('VIOLIN', v1, yl, Math.max(7, U * 0.06), ink2);
      lab('VIOLIN', v2, yl + U * 0.09, Math.max(7, U * 0.06), ink2);
      lab('DOUBLE BASS', bx, yl, Math.max(7, U * 0.06), ink2);
      // the bows, laid along the floor below: violin bows 75 cm, the bass bow 71 cm
      const by0 = fy + U * 0.3,
        bs = sm(a * 1.4 - 0.5);
      for (const [k, len, bb] of [
        [0, 75, 0],
        [1, 75, 0],
        [2, 71, 1],
      ]) {
        const y = by0 + k * U * 0.075,
          x0 = v1 - Lv * 0.5 + d * U * 0.05 * (k - 1);
        if (bs < 0.02) break;
        c.globalAlpha = ga * bs;
        SI.bow(c, O, [x0, y], [x0 + len * cm * bs, y - len * cm * 0.012], lw * 0.8, bb);
      }
      c.globalAlpha = 1;
    },
  });

  /* ================= FORGET HER ================= */
  K.register('forgether', {
    id: 'vinyl',
    label: 'Blue seven-inch',
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, acc2, paper } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      const PW = Math.min(U * 2.7, w * 0.52),
        px1 = xR,
        px0 = px1 - PW,
        pt = cy - U * 0.75 + up,
        dep = U * 1.35,
        pf = pt + dep,
        th = U * 0.2,
        sk = U * 0.35,
        cx = px0 + PW * 0.42,
        cyy = pt + dep * 0.5,
        rx = PW * 0.34,
        ry = rx * 0.45;
      c.globalAlpha = ga;
      // plinth: top face as a parallelogram, front face with speed buttons
      const top = [
          [px0 + sk, pt],
          [px1, pt],
          [px1 - sk, pf],
          [px0, pf],
        ],
        front = [
          [px0, pf],
          [px1 - sk, pf],
          [px1 - sk, pf + th],
          [px0, pf + th],
        ],
        side = [
          [px1 - sk, pf],
          [px1, pt],
          [px1, pt + th],
          [px1 - sk, pf + th],
        ];
      plate(c, O, side, { lw, h: 0.9, hs: Math.max(2.4, U * 0.04), w: 1 });
      plate(c, O, front, { lw, h: 0, hs: Math.max(2.4, U * 0.05), part: () => 0.0, w: 1.2 });
      plate(c, O, top, { lw, w: 1.3 });
      c.lineWidth = lw;
      c.beginPath();
      for (let k = 0; k < 2; k++) {
        const bx = px0 + PW * 0.08 + k * U * 0.2,
          by = pf + th * 0.5;
        c.rect(bx, by - th * 0.18, U * 0.13, th * 0.36);
      }
      c.stroke();
      c.fillStyle = acc;
      const sb = [px0 + PW * 0.08 + U * 0.2, pf + th * 0.32, U * 0.13, th * 0.36];
      if (ok(sb[0], sb[1], 2)) c.fillRect(...sb);
      // platter, then the 7-inch on it with its big centre hole and adapter
      const plat = ell(cx, cyy, rx, ry, 48);
      plate(c, O, plat, { lw, w: 1.1 });
      c.lineWidth = lw * 0.6;
      c.beginPath();
      ring(c, ok, cx, cyy + U * 0.04, rx, ry, 0, 0.5);
      c.stroke();
      const r7 = rx * 0.66,
        rec = ell(cx, cyy, r7, r7 * 0.42, 44);
      fillOk(c, rec, paper, ok);
      c.globalAlpha = ga * 0.3;
      fillOk(c, rec, O.ink2, ok);
      c.globalAlpha = ga;
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.4;
      c.beginPath();
      for (let k = 0; k < 9; k++) {
        const f = 0.42 + k * 0.065;
        ring(c, ok, cx, cyy, r7 * f, r7 * f * 0.42);
      }
      c.stroke();
      const gl = p * 2.6;
      c.strokeStyle = paper;
      c.lineWidth = lw * 2.2;
      c.globalAlpha = ga * 0.8;
      c.beginPath();
      for (const o of [0, PI])
        ring(c, ok, cx, cyy, r7 * 0.82, r7 * 0.82 * 0.42, (gl + o) / TAU, (gl + o) / TAU + 0.06);
      c.stroke();
      c.globalAlpha = ga;
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.1;
      c.beginPath();
      ring(c, ok, cx, cyy, r7, r7 * 0.42);
      c.stroke();
      const lb = ell(cx, cyy, r7 * 0.36, r7 * 0.36 * 0.42, 30);
      plate(c, O, lb, { lw, w: 0.8 });
      c.lineWidth = lw * 0.9;
      c.beginPath();
      ring(c, ok, cx, cyy, r7 * 0.16, r7 * 0.16 * 0.42);
      for (let k = 0; k < 3; k++) {
        const t = gl + (k * TAU) / 3;
        L2(
          c,
          ok,
          [cx + Math.cos(t) * r7 * 0.16, cyy + Math.sin(t) * r7 * 0.16 * 0.42],
          [cx + Math.cos(t) * r7 * 0.3, cyy + Math.sin(t) * r7 * 0.3 * 0.42],
          3,
        );
      }
      c.stroke();
      // tonearm from its pivot at back right, needle on the outer groove
      const pvx = px1 - PW * 0.13,
        pvy = pt + dep * 0.2,
        nd = [cx + r7 * 0.86 * Math.cos(-0.35), cyy + r7 * 0.86 * 0.42 * Math.sin(-0.35) + U * 0.02];
      c.strokeStyle = ink;
      c.beginPath();
      c.lineWidth = lw;
      ring(c, ok, pvx, pvy, U * 0.09, U * 0.05);
      c.stroke();
      c.lineWidth = lw * 2;
      c.beginPath();
      trace(
        c,
        20,
        (t) => [
          pvx + (nd[0] - pvx) * t + Math.sin(t * PI) * U * 0.07,
          pvy - U * 0.05 + (nd[1] - pvy + U * 0.05) * t - Math.sin(t * PI) * U * 0.05,
        ],
        ok,
        0,
      );
      L2(c, ok, [pvx, pvy - U * 0.05], [pvx + U * 0.12, pvy - U * 0.08]);
      c.stroke();
      const hs = [
        [nd[0] - U * 0.05, nd[1] - U * 0.03],
        [nd[0] + U * 0.03, nd[1] - U * 0.05],
        [nd[0] + U * 0.04, nd[1]],
        [nd[0] - U * 0.04, nd[1] + U * 0.02],
      ];
      plate(c, O, hs, { lw, w: 0.9 });
      // a rose dropped across the record, petals drifting off it
      const rg = sm(a * 1.5 - 0.3),
        rsx = cx + r7 * 0.75,
        rsy = cyy + r7 * 0.62,
        rex = cx - r7 * 0.45,
        rey = cyy + r7 * 0.02;
      if (rg > 0.02) {
        c.globalAlpha = ga * rg;
        c.strokeStyle = ink;
        c.lineWidth = lw * 1.3;
        c.beginPath();
        trace(c, 20, (t) => [rsx + (rex - rsx) * t, rsy + (rey - rsy) * t + Math.sin(t * PI) * U * 0.04], ok, 0);
        c.stroke();
        c.lineWidth = lw * 0.7;
        c.beginPath();
        for (const [t, sd] of [
          [0.3, 1],
          [0.55, -1],
        ]) {
          const lx = rsx + (rex - rsx) * t,
            ly = rsy + (rey - rsy) * t;
          leaf(c, lx, ly, U * 0.16, sd > 0 ? -1.9 : 1.2);
        }
        for (let k = 0; k < 6; k++) {
          const t = 0.12 + k * 0.13,
            q = [rsx + (rex - rsx) * t, rsy + (rey - rsy) * t + Math.sin(t * PI) * U * 0.04];
          L2(c, ok, q, [q[0] + U * 0.02, q[1] - U * 0.025], 2);
        }
        c.stroke();
        rose(c, O, rex - U * 0.05, rey - U * 0.02, U * 0.14, acc, p * 0.2);
        c.fillStyle = acc;
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.5;
        for (let k = 0; k < 6; k++) {
          const f = (((p * 0.22 + R(k, 41)) % 1) + 1) % 1,
            x = rex + U * (0.1 + f * 1.2) * (R(k, 42) < 0.5 ? 1 : -0.6),
            y = rey - U * 0.1 + f * U * (1.0 + R(k, 43)) - Math.sin(f * PI) * U * 0.35,
            s = U * 0.035 * (1 - f * 0.4),
            r = f * 6 + k;
          if (!ok(x, y, s * 2)) continue;
          c.globalAlpha = ga * rg * (1 - f * 0.7);
          c.beginPath();
          c.ellipse(x, y, s, s * 0.55, r, 0, TAU);
          c.fill();
          c.stroke();
        }
      }
      c.globalAlpha = 1;
    },
  });

  K.register('forgether', {
    id: 'tape',
    label: 'Pulled from Grace',
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, acc2, paper } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      c.globalAlpha = ga;
      // reel-to-reel machine: two spinning reels, tape path past the heads, VU meters
      const mW = Math.min(U * 1.6, w * 0.33),
        mx1 = xR,
        mx0 = mx1 - mW,
        my0 = cy - U * 1.25 + up,
        my1 = cy + U * 1.2 + up,
        mm = (mx0 + mx1) / 2;
      plate(c, O, box(mx0, my0, mx1, my1), { lw, w: 1.3 });
      const rr = mW * 0.22,
        rys = my0 + rr * 1.25,
        rl = [mx0 + mW * 0.27, mx1 - mW * 0.27];
      for (let j = 0; j < 2; j++) {
        const rx = rl[j],
          R1 = rr * (j ? 0.75 : 1),
          R2 = rr * (j ? 1 : 0.75),
          sp = p * (j ? 2.4 : 2.0);
        c.strokeStyle = ink;
        c.lineWidth = lw;
        c.beginPath();
        ring(c, ok, rx, rys, rr, rr);
        c.stroke();
        const pr = rr * (j ? 0.5 + 0.06 * sm(a) : 0.95 - 0.06 * sm(a)),
          pk = ell(rx, rys, pr, pr, 32);
        c.globalAlpha = ga * 0.35;
        fillOk(c, pk, ink2, ok);
        c.globalAlpha = ga;
        c.fillStyle = paper;
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.8;
        for (let k = 0; k < 3; k++) {
          const t = sp + (k * TAU) / 3,
            hx = rx + Math.cos(t) * rr * 0.55,
            hy = rys + Math.sin(t) * rr * 0.55;
          if (ok(hx, hy, rr * 0.2)) {
            c.beginPath();
            c.arc(hx, hy, rr * 0.17, 0, TAU);
            c.fill();
            c.stroke();
          }
        }
        c.beginPath();
        ring(c, ok, rx, rys, rr * 0.13, rr * 0.13);
        c.stroke();
      }
      const hy = rys + rr * 1.55;
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      L2(c, ok, [rl[0] - rr * 0.7, rys + rr * 0.7], [mm - mW * 0.18, hy]);
      L2(c, ok, [mm - mW * 0.18, hy], [mm + mW * 0.18, hy]);
      L2(c, ok, [mm + mW * 0.18, hy], [rl[1] + rr * 0.7, rys + rr * 0.7]);
      c.stroke();
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.beginPath();
      for (let k = 0; k < 3; k++) {
        const hx = mm - mW * 0.1 + k * mW * 0.1;
        c.rect(hx - mW * 0.03, hy - U * 0.01, mW * 0.06, U * 0.08);
      }
      ring(c, ok, mm + mW * 0.24, hy + U * 0.03, U * 0.035, U * 0.035);
      c.stroke();
      const vy = hy + U * 0.32;
      for (let j = 0; j < 2; j++) {
        const vx = mm + (j ? 1 : -1) * mW * 0.22,
          V = box(vx - mW * 0.16, vy - U * 0.12, vx + mW * 0.16, vy + U * 0.12);
        plate(c, O, V, { lw, w: 0.9 });
        c.lineWidth = lw * 0.6;
        c.beginPath();
        ring(c, ok, vx, vy + U * 0.12, mW * 0.12, U * 0.17, 0.6, 0.9);
        c.stroke();
        const nd = -PI / 2 + Math.sin(p * 6 + j * 1.3) * 0.5 * sm(a) - 0.25;
        c.strokeStyle = acc;
        c.lineWidth = lw;
        c.beginPath();
        L2(c, ok, [vx, vy + U * 0.1], [vx + Math.cos(nd) * U * 0.18, vy + U * 0.1 + Math.sin(nd) * U * 0.18], 3);
        c.stroke();
        c.strokeStyle = ink;
      }
      // the organ's drawbars below
      const dy = my1 - U * 0.42;
      c.lineWidth = lw * 0.9;
      for (let k = 0; k < 9; k++) {
        const dx = mx0 + mW * (0.12 + k * 0.095),
          ext = U * (0.08 + 0.2 * Math.abs(Math.sin(k * 1.9 + 1)));
        const B = box(dx - mW * 0.025, dy, dx + mW * 0.025, dy + ext);
        plate(c, O, B, { lw, w: 0.8, fill: k % 3 == 2 ? acc2 : paper });
      }
      c.beginPath();
      L2(c, ok, [mx0 + mW * 0.06, dy], [mx1 - mW * 0.06, dy]);
      c.stroke();
      // the master-tape box beside it, its track list with one title struck and another written in
      const bw = U * 1.15,
        bh = U * 1.55,
        bxc = mx0 - bw * 0.62 + d * U * 0.12,
        byc = cy + U * 0.08 + up * 1.2,
        rot = -0.1 + d * 0.03,
        T = xf(bxc, byc, 1, rot),
        TB = (A) => A.map((q) => T(q[0], q[1]));
      const th = U * 0.12,
        Sd = TB([
          [bw / 2, -bh / 2],
          [bw / 2 + th, -bh / 2 + th * 0.6],
          [bw / 2 + th, bh / 2 + th * 0.6],
          [bw / 2, bh / 2],
        ]),
        Bt = TB([
          [-bw / 2, bh / 2],
          [bw / 2, bh / 2],
          [bw / 2 + th, bh / 2 + th * 0.6],
          [-bw / 2 + th, bh / 2 + th * 0.6],
        ]);
      plate(c, O, Sd, { lw, w: 1, h: rot + PI / 2, hs: Math.max(2, U * 0.03), hc: ink2 });
      plate(c, O, Bt, { lw, w: 1 });
      const Bx = TB(box(-bw / 2, -bh / 2, bw / 2, bh / 2));
      plate(c, O, Bx, { lw, w: 1.3 });
      const Hd = TB(box(-bw / 2, -bh / 2, bw / 2, -bh * 0.3));
      plate(c, O, Hd, { lw, w: 0.8, h: rot, hs: Math.max(2, U * 0.035), hc: ink2 });
      c.fillStyle = ink;
      c.font = `${Math.max(8, U * 0.1)}px ui-monospace,Menlo,monospace`;
      c.save();
      c.translate(...T(-bw * 0.38, -bh * 0.38));
      c.rotate(rot);
      if (ok(...T(-bw * 0.2, -bh * 0.4), U * 0.1)) {
        c.fillStyle = paper;
        c.fillRect(-U * 0.02, -U * 0.1, U * 0.42, U * 0.13);
        c.fillStyle = ink;
        c.fillText('1993', 0, 0);
      }
      c.restore();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.5;
      c.beginPath();
      const n = 9,
        y0 = -bh * 0.22,
        lh = bh * 0.075;
      for (let k = 0; k < n; k++) {
        const yy = y0 + k * lh;
        L2(c, ok, T(-bw * 0.4, yy), T(bw * 0.4, yy), 6);
      }
      c.stroke();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      for (let k = 0; k < n; k++) {
        const yy = y0 + k * lh - lh * 0.3,
          len = 0.25 + 0.45 * R(k, 55);
        trace(
          c,
          Math.max(6, (len * 20) | 0),
          (t) => T(-bw * 0.38 + t * bw * 0.76 * len, yy + Math.sin(t * 40 + k) * lh * 0.08),
          ok,
          0,
        );
      }
      c.stroke();
      const sk = 3,
        sy = y0 + sk * lh - lh * 0.3,
        sg = sm(a * 1.6 - 0.3);
      c.strokeStyle = acc;
      c.lineWidth = lw * 1.6;
      c.beginPath();
      L2(c, ok, T(-bw * 0.42, sy), T(-bw * 0.42 + bw * 0.84 * sg, sy - lh * 0.05), 4);
      c.stroke();
      c.lineWidth = lw * 0.9;
      c.beginPath();
      trace(
        c,
        30,
        (t) =>
          t <= sg
            ? T(-bw * 0.3 + t * bw * 0.55, sy - lh * 0.62 + Math.sin(t * 34) * lh * 0.1 - t * lh * 0.1)
            : null,
        ok,
        0,
      );
      c.stroke();
      c.lineWidth = lw * 0.7;
      c.beginPath();
      L2(c, ok, T(-bw * 0.36, sy - lh * 0.25), T(-bw * 0.32, sy - lh * 0.6), 3);
      L2(c, ok, T(-bw * 0.32, sy - lh * 0.6), T(-bw * 0.28, sy - lh * 0.25), 3);
      c.stroke();
      c.globalAlpha = 1;
    },
  });

  /* ================= SWEET CHILD O' MINE ================= */
  // a '59-style single-cut with carved sunburst top, two humbuckers, four knobs, toggle, open-book headstock
  const LP_B = [
    [-0.065, 0.06],
    [-0.15, 0.0],
    [-0.25, 0.0],
    [-0.32, 0.06],
    [-0.35, 0.17],
    [-0.335, 0.3],
    [-0.32, 0.38],
    [-0.37, 0.5],
    [-0.41, 0.64],
    [-0.39, 0.8],
    [-0.29, 0.93],
    [-0.12, 1],
    [0.12, 1],
    [0.29, 0.93],
    [0.39, 0.8],
    [0.41, 0.64],
    [0.38, 0.5],
    [0.345, 0.4],
    [0.34, 0.29],
    [0.31, 0.18],
    [0.265, 0.1],
    [0.215, 0.085],
    [0.175, 0.12],
    [0.135, 0.21],
    [0.095, 0.275],
    [0.065, 0.29],
  ];
  const LP_NUT = -0.75,
    LP_BR = 0.68,
    lpFret = (k) => LP_NUT + (LP_BR - LP_NUT) * (1 - Math.pow(2, -k / 12)),
    lpStr = (i, v) => {
      const f = (i - 2.5) / 2.5,
        t = (v - LP_NUT) / (LP_BR - LP_NUT);
      return f * (0.042 + 0.026 * t);
    };
  function lesPaul(c, O, x, y, s, rot, lw) {
    const { ok, ink, ink2, acc, acc2, paper } = O,
      P = xf(x, y, s, rot),
      M = (A) => A.map((q) => P(q[0], q[1]));
    const body = M(spl(LP_B, 4));
    fillOk(c, body, paper, ok);
    // sunburst: dark rim, amber band, pale centre
    const sh = (f) =>
      M(
        spl(
          LP_B.map(([u, v]) => [u * f, 0.5 + (v - 0.5) * f + 0.03 * (1 - f)]),
          4,
        ),
      );
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.5;
    c.beginPath();
    hatch(c, body, rot + 0.7, Math.max(1.8, s * 0.016), ok);
    hatch(c, body, rot - 0.7, Math.max(1.8, s * 0.016), ok);
    c.stroke();
    const m1 = sh(0.84);
    fillOk(c, m1, paper, ok);
    c.strokeStyle = acc2;
    c.lineWidth = lw * 0.55;
    c.beginPath();
    hatch(c, m1, rot + 0.7, Math.max(2, s * 0.02), ok);
    c.stroke();
    const m2 = sh(0.6);
    fillOk(c, m2, paper, ok);
    c.globalAlpha *= 0.5;
    c.beginPath();
    hatch(c, m2, rot + 0.7, Math.max(3, s * 0.04), ok);
    c.stroke();
    c.globalAlpha /= 0.5;
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.6;
    c.beginPath();
    poly(c, body, ok);
    c.stroke();
    c.lineWidth = lw * 0.5;
    c.beginPath();
    poly(c, sh(0.965), ok);
    c.stroke();
    // pickups with exposed coils and pole pieces, bridge, stop tailpiece
    for (const v of [0.37, 0.585]) {
      const B = M(box(-0.13, v - 0.05, 0.13, v + 0.05));
      plate(c, O, B, { lw, w: 1 });
      c.lineWidth = lw * 0.6;
      c.beginPath();
      L2(c, ok, P(-0.13, v), P(0.13, v), 4);
      c.stroke();
      c.fillStyle = ink;
      c.beginPath();
      for (let k = 0; k < 6; k++)
        for (const dv of [-0.025, 0.025]) {
          const q = P(lpStr(k, v) * 1.6, v + dv);
          dot(c, ok, q[0], q[1], Math.max(0.6, s * 0.007));
        }
      c.fill();
    }
    const tb = M(box(-0.11, LP_BR - 0.016, 0.11, LP_BR + 0.016));
    plate(c, O, tb, { lw, w: 0.9 });
    const sp = M(box(-0.13, 0.765, 0.13, 0.8));
    plate(c, O, sp, { lw, w: 1, fill: paper });
    c.lineWidth = lw;
    c.beginPath();
    for (const [u, v] of [
      [0.17, 0.72],
      [0.29, 0.655],
      [0.2, 0.86],
      [0.31, 0.795],
    ]) {
      const q = P(u, v),
        r = s * 0.036;
      if (ok(q[0], q[1], r)) {
        c.moveTo(q[0] + r, q[1]);
        c.arc(q[0], q[1], r, 0, TAU);
        c.moveTo(q[0] + r * 0.5, q[1]);
        c.arc(q[0], q[1], r * 0.5, 0, TAU);
      }
    }
    c.fillStyle = paper;
    c.fill();
    c.stroke();
    const tg = P(-0.25, 0.14);
    c.beginPath();
    ring(c, ok, tg[0], tg[1], s * 0.04, s * 0.04);
    L2(c, ok, tg, P(-0.21, 0.08), 3);
    c.stroke();
    // neck with binding, frets, trapezoid inlays
    const nk = M([
      [-0.065, 0.3],
      [-0.05, LP_NUT],
      [0.05, LP_NUT],
      [0.065, 0.3],
    ]);
    plate(c, O, nk, { lw, w: 1.1 });
    c.lineWidth = lw * 0.6;
    c.beginPath();
    for (let k = 1; k <= 22; k++) {
      const v = lpFret(k);
      if (v > 0.3) break;
      const hw = 0.05 + (0.015 * (v - LP_NUT)) / (0.3 - LP_NUT);
      L2(c, ok, P(-hw, v), P(hw, v), 4);
    }
    c.stroke();
    c.fillStyle = paper;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.5;
    for (const k of [3, 5, 7, 9, 12, 15, 17, 19, 21]) {
      const v0 = lpFret(k - 1),
        v1 = lpFret(k);
      if (v1 > 0.3) break;
      const vm = (v0 + v1) / 2,
        hh = (v1 - v0) * 0.3,
        T = M([
          [-0.03, vm - hh],
          [0.03, vm - hh],
          [0.036, vm + hh],
          [-0.036, vm + hh],
        ]);
      fillOk(c, T, paper, ok);
      c.beginPath();
      poly(c, T, ok);
      c.stroke();
    }
    c.lineWidth = lw * 1.8;
    c.beginPath();
    L2(c, ok, P(-0.05, LP_NUT), P(0.05, LP_NUT), 3);
    c.stroke();
    // open-book headstock, three tuners a side with keystone buttons
    const hn = LP_NUT,
      hd = M([
        [-0.05, hn],
        [-0.085, hn - 0.1],
        [-0.1, hn - 0.3],
        [-0.04, hn - 0.33],
        [0, hn - 0.31],
        [0.04, hn - 0.33],
        [0.1, hn - 0.3],
        [0.085, hn - 0.1],
        [0.05, hn],
      ]);
    plate(c, O, hd, { lw, w: 1.2 });
    const tu = [];
    for (let k = 0; k < 6; k++) {
      const sd = k < 3 ? -1 : 1,
        v = hn - 0.07 - (k % 3) * 0.085;
      tu.push([sd * 0.058, v]);
    }
    c.lineWidth = lw * 0.8;
    c.beginPath();
    for (const [u, v] of tu) {
      const q = P(u, v),
        r = s * 0.013;
      dot(c, ok, q[0], q[1], r);
      const sd = Math.sign(u);
      L2(c, ok, P(u + sd * 0.03, v), P(u + sd * 0.07, v), 3);
      const k2 = [
        P(u + sd * 0.075, v - 0.02),
        P(u + sd * 0.11, v - 0.025),
        P(u + sd * 0.11, v + 0.025),
        P(u + sd * 0.075, v + 0.02),
      ];
      poly(c, k2, ok);
    }
    c.stroke();
    c.lineWidth = Math.max(0.35, lw * 0.42);
    c.beginPath();
    for (let k = 0; k < 6; k++) {
      const A = P(lpStr(k, LP_BR), LP_BR),
        B = P(lpStr(k, LP_NUT), LP_NUT),
        T = P(...tu[k < 3 ? 2 - k : k]);
      L2(c, ok, A, P(lpStr(k, 0.78), 0.78), 3);
      L2(c, ok, A, B, 7);
      L2(c, ok, B, T, 3);
    }
    c.stroke();
    return P;
  }
  function topHat(c, O, x, y, s, rot, lw) {
    const { ok, ink, ink2, paper } = O,
      P = xf(x, y, s, rot),
      M = (A) => A.map((q) => P(q[0], q[1]));
    const crown = M(
      spl(
        [
          [-0.42, 0],
          [-0.46, -0.9],
          [-0.3, -1.0],
          [0.3, -1.0],
          [0.46, -0.9],
          [0.42, 0],
        ],
        3,
        1,
      ),
    );
    plate(c, O, crown, { lw, w: 1.2, h: rot + PI / 2, hs: Math.max(1.6, s * 0.06), hc: ink2 });
    const band = M([
      [-0.43, -0.12],
      [0.43, -0.12],
      [0.425, -0.32],
      [-0.435, -0.32],
    ]);
    if (allOk(band, ok)) {
      path(c, band);
      c.fillStyle = ink;
      c.fill();
    }
    const brim = ell(...P(0, 0), s * 0.8, s * 0.2, 32, rot);
    plate(c, O, brim, { lw, w: 1.2 });
    const tp = ell(...P(0, -1), s * 0.38, s * 0.08, 24, rot);
    plate(c, O, tp, { lw, w: 1 });
  }

  K.register('sweetchild', {
    id: 'riff',
    label: 'The intro riff',
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, acc2, paper } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      const s = Math.min(U * 1.3, w * 0.27),
        rot = 0.66 + d * 0.06,
        gx = xR - U * 1.05,
        gy = cy + U * 0.1 + up;
      c.globalAlpha = ga;
      const P = lesPaul(c, O, gx, gy, s, rot, lw);
      topHat(c, O, ...P(0.01, LP_NUT - 0.27), s * 0.17, rot - 0.2, lw);
      // detail plate: frets 11-16 enlarged, the eight-note figure skipping strings, lit one note after another
      const N = [
          [2, 12],
          [4, 15],
          [3, 14],
          [3, 12],
          [5, 15],
          [3, 14],
          [5, 14],
          [3, 14],
        ],
        act = Math.floor((((p * 5) % 8) + 8) % 8),
        lit = sm(a * 1.4 - 0.2);
      const cv = (lpFret(11) + lpFret(16)) / 2,
        cc = P(0, cv),
        cr = s * 0.2;
      const iw = Math.min(U * 1.45, w * 0.3),
        ih = iw * 0.46,
        ix = gx - s * 0.55 - iw * 0.5,
        iy = cy - U * 1.0 + up * 0.6;
      c.globalAlpha = ga * lit;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      ring(c, ok, cc[0], cc[1], cr, cr);
      c.stroke();
      c.lineWidth = lw * 0.5;
      c.setLineDash && c.setLineDash([3, 3]);
      c.beginPath();
      L2(c, ok, [cc[0] - cr * 0.7, cc[1] - cr * 0.7], [ix + iw * 0.5, iy + ih * 0.5]);
      L2(c, ok, [cc[0] + cr * 0.2, cc[1] - cr * 0.98], [ix + iw * 0.5, iy - ih * 0.5]);
      c.stroke();
      c.setLineDash && c.setLineDash([]);
      const IB = box(ix - iw / 2, iy - ih / 2, ix + iw / 2, iy + ih / 2);
      plate(c, O, IB, { lw, w: 1.2 });
      const fx = (k) => ix - iw / 2 + (iw * (k - 10.5)) / 6,
        sy = (i) => iy + ih / 2 - ih * (0.12 + (0.76 * i) / 5);
      c.lineWidth = lw * 0.7;
      c.beginPath();
      for (let k = 11; k <= 16; k++) L2(c, ok, [fx(k), iy - ih / 2], [fx(k), iy + ih / 2], 4);
      c.stroke();
      c.lineWidth = lw * 0.5;
      c.beginPath();
      for (let i = 0; i < 6; i++) L2(c, ok, [ix - iw / 2, sy(i)], [ix + iw / 2, sy(i)], 5);
      c.stroke();
      const seen = {},
        pos = N.map(([i, k]) => {
          const key = i + '_' + k,
            n = (seen[key] = (seen[key] || 0) + 1),
            cw = iw / 6;
          return [
            (fx(k - 1) + fx(k)) / 2 +
              (N.filter((q) => q[0] == i && q[1] == k).length > 1 ? (n - 2) * cw * 0.3 : 0),
            sy(i),
          ];
        });
      c.strokeStyle = acc;
      c.lineWidth = lw * 1.2;
      c.beginPath();
      for (let k = 0; k < 7; k++) {
        const A = pos[k],
          B = pos[k + 1],
          h = ih * 0.16;
        trace(c, 10, (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - Math.sin(t * PI) * h], ok, 0);
      }
      c.stroke();
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `${Math.max(7, ih * 0.11)}px ui-monospace,Menlo,monospace`;
      pos.forEach(([x, y], k) => {
        const on = k == act,
          r = on ? ih * 0.085 : ih * 0.06;
        if (!ok(x, y, r)) return;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fillStyle = on ? acc : paper;
        c.fill();
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.8;
        c.stroke();
        c.fillStyle = ink;
        c.fillText(String(k + 1), x, y + 0.5);
      });
      c.textAlign = 'left';
      c.textBaseline = 'alphabetic';
      // on the guitar itself the same notes flicker
      c.fillStyle = acc;
      c.beginPath();
      N.forEach(([i, k], j) => {
        const v = (lpFret(k - 1) + lpFret(k)) / 2,
          q = P(lpStr(i, v) * 1.05, v);
        dot(c, ok, q[0], q[1], j == act ? U * 0.03 : U * 0.014);
      });
      c.fill();
      c.globalAlpha = 1;
    },
  });

  K.register('sweetchild', {
    id: 'ballroom',
    label: 'Ballroom rehearsal',
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, acc2, paper } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      const W = Math.min(U * 2.9, w * 0.58),
        x1 = xR,
        x0 = x1 - W,
        xm = (x0 + x1) / 2 + d * U * 0.1,
        st = cy + U * 0.15 + up,
        sf = st + U * 0.16,
        fl = cy + U * 1.25;
      c.globalAlpha = ga;
      // ballroom: back wall pilasters, two chandeliers, stage riser, parquet floor toward us
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.6;
      c.beginPath();
      for (let k = 0; k <= 6; k++) {
        const x = x0 + (W * k) / 6;
        L2(c, ok, [x, cy - U * 1.3], [x, st], 8);
      }
      L2(c, ok, [x0, cy - U * 1.15], [x1, cy - U * 1.15], 8);
      c.stroke();
      for (const [cx, k] of [
        [x0 + W * 0.25, 0],
        [x0 + W * 0.75, 1],
      ]) {
        const hy = cy - U * 0.9 + Math.sin(p * 1.3 + k) * U * 0.02;
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.8;
        c.beginPath();
        L2(c, ok, [cx, cy - U * 1.32], [cx, hy - U * 0.08], 4);
        for (let j = 0; j < 7; j++) {
          const th = (j / 7) * PI,
            ax = cx + Math.cos(th) * U * 0.17,
            ay = hy + Math.sin(th) * U * 0.05;
          L2(c, ok, [cx, hy - U * 0.04], [ax, ay], 3);
          L2(c, ok, [ax, ay], [ax, ay - U * 0.04], 2);
        }
        ring(c, ok, cx, hy, U * 0.17, U * 0.05, 0, 0.5);
        c.stroke();
        c.fillStyle = acc;
        c.beginPath();
        for (let j = 0; j < 7; j++) {
          const th = (j / 7) * PI;
          dot(c, ok, cx + Math.cos(th) * U * 0.17, hy + Math.sin(th) * U * 0.05 - U * 0.055, lw * 1.4);
        }
        c.fill();
      }
      plate(c, O, box(x0 + W * 0.08, st, x1 - W * 0.08, sf), {
        lw,
        w: 1.1,
        h: PI / 2,
        hs: Math.max(3, U * 0.08),
        hc: ink2,
      });
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.45;
      c.beginPath();
      for (let k = -6; k <= 6; k++) L2(c, ok, [xm + k * W * 0.07, sf], [xm + k * W * 0.14, fl + U * 0.15], 8);
      for (let k = 1; k < 4; k++) {
        const y = sf + ((fl - sf) * k * k) / 9;
        L2(c, ok, [x0 - U * 0.2, y], [x1 + U * 0.1, y], 8);
      }
      c.stroke();
      // drum kit on the riser
      const dk = xm,
        dy = st;
      c.strokeStyle = ink;
      c.lineWidth = lw;
      const bd = ell(dk, dy - U * 0.17, U * 0.17, U * 0.17, 30);
      plate(c, O, bd, { lw, w: 1.1 });
      c.beginPath();
      ring(c, ok, dk, dy - U * 0.17, U * 0.12, U * 0.12);
      c.stroke();
      for (const [tx, ty, tr] of [
        [dk - U * 0.1, dy - U * 0.38, 0.07],
        [dk + U * 0.1, dy - U * 0.38, 0.07],
        [dk + U * 0.3, dy - U * 0.12, 0.09],
      ]) {
        const T = ell(tx, ty, U * tr, U * tr * 0.45, 20);
        plate(c, O, T, { lw, w: 0.9 });
        c.beginPath();
        L2(c, ok, [tx - U * tr, ty], [tx - U * tr, ty + U * 0.1]);
        L2(c, ok, [tx + U * tr, ty], [tx + U * tr, ty + U * 0.1]);
        c.stroke();
      }
      c.beginPath();
      for (const [sx, sh] of [
        [-0.36, 0.62],
        [0.34, 0.7],
        [-0.24, 0.5],
      ]) {
        const x = dk + U * sx,
          ty = dy - U * sh,
          tilt = Math.sin(p * 3 + sx * 9) * 0.08;
        L2(c, ok, [x, dy], [x, ty]);
        ring(c, ok, x, ty, U * 0.13, U * 0.025, 0, 1, tilt);
      }
      c.stroke();
      // two amp stacks and three mic stands
      for (const sx of [-1, 1]) {
        const ax = xm + sx * W * 0.33,
          A1 = box(ax - U * 0.2, dy - U * 0.68, ax + U * 0.2, dy - U * 0.36),
          A2 = box(ax - U * 0.2, dy - U * 0.36, ax + U * 0.2, dy);
        plate(c, O, A2, { lw, w: 1, h: 0.785, hs: Math.max(2, U * 0.04), hc: ink2 });
        plate(c, O, A1, { lw, w: 1 });
        c.beginPath();
        for (let k = 0; k < 5; k++) dot(c, ok, ax - U * 0.14 + k * U * 0.07, dy - U * 0.6, lw * 1.2);
        c.fillStyle = ink;
        c.fill();
      }
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.9;
      c.beginPath();
      for (const sx of [-0.2, 0, 0.2]) {
        const mx = xm + sx * W,
          mb = sf + U * 0.28;
        L2(c, ok, [mx, mb], [mx, mb - U * 0.62]);
        L2(c, ok, [mx, mb - U * 0.62], [mx - U * 0.05, mb - U * 0.68]);
        L2(c, ok, [mx - U * 0.07, mb + U * 0.02], [mx + U * 0.07, mb + U * 0.02]);
        ring(c, ok, mx - U * 0.06, mb - U * 0.69, U * 0.02, U * 0.02);
      }
      c.stroke();
      // the film crew's camera on its tripod, magazine ears on top, and a lamp on a stand
      const kx = x0 + W * 0.14,
        ky = fl - U * 0.32,
        cam = box(kx - U * 0.16, ky - U * 0.13, kx + U * 0.12, ky + U * 0.07);
      plate(c, O, cam, { lw, w: 1.1, h: 0, hs: Math.max(2.5, U * 0.05), part: (u) => (u > 0.6 ? 1 : 0) });
      c.beginPath();
      for (const s0 of [-1, 1]) {
        const rx = kx + s0 * U * 0.07 - U * 0.02,
          ry = ky - U * 0.24;
        ring(c, ok, rx, ry, U * 0.1, U * 0.1);
        for (let k = 0; k < 3; k++) {
          const t = p * (2 + s0 * 0.3) + (k * TAU) / 3;
          L2(c, ok, [rx, ry], [rx + Math.cos(t) * U * 0.08, ry + Math.sin(t) * U * 0.08], 3);
        }
      }
      const lens = box(kx + U * 0.12, ky - U * 0.08, kx + U * 0.25, ky + U * 0.03);
      poly(c, lens, ok);
      for (const s0 of [-1, 0, 1]) L2(c, ok, [kx, ky + U * 0.07], [kx + s0 * U * 0.18, fl + U * 0.12]);
      c.stroke();
      const lx = x1 - W * 0.06,
        ly = cy - U * 0.55;
      c.beginPath();
      L2(c, ok, [lx, ly], [lx, fl]);
      for (const s0 of [-1, 1]) L2(c, ok, [lx, fl - U * 0.25], [lx + s0 * U * 0.13, fl + U * 0.05]);
      c.stroke();
      const lamp = [
        [lx - U * 0.12, ly - U * 0.12],
        [lx + U * 0.02, ly - U * 0.16],
        [lx + U * 0.04, ly + U * 0.06],
        [lx - U * 0.1, ly + U * 0.06],
      ];
      plate(c, O, lamp, { lw, w: 1.1 });
      c.strokeStyle = acc;
      c.globalAlpha = ga * 0.45;
      c.lineWidth = lw * 0.6;
      c.beginPath();
      L2(c, ok, [lx - U * 0.12, ly - U * 0.1], [xm - U * 0.3, st], 8);
      L2(c, ok, [lx - U * 0.1, ly + U * 0.06], [xm + U * 0.25, sf + U * 0.1], 8);
      c.stroke();
      c.globalAlpha = ga;
      // the dog, lying by the stage
      const gx = xm + W * 0.12,
        gy = fl - U * 0.02,
        dg = sm(a * 1.5 - 0.4);
      if (dg > 0.02) {
        c.globalAlpha = ga * dg;
        const D = spl(
          [
            [gx - U * 0.22, gy],
            [gx - U * 0.2, gy - U * 0.09],
            [gx - U * 0.05, gy - U * 0.12],
            [gx + U * 0.1, gy - U * 0.11],
            [gx + U * 0.14, gy - U * 0.19],
            [gx + U * 0.2, gy - U * 0.2],
            [gx + U * 0.33, gy - U * 0.15],
            [gx + U * 0.32, gy - U * 0.11],
            [gx + U * 0.2, gy - U * 0.08],
            [gx + U * 0.24, gy],
          ],
          4,
        );
        fillOk(c, D, paper, ok);
        c.strokeStyle = ink;
        c.lineWidth = lw * 1.1;
        c.beginPath();
        poly(c, D, ok);
        trace(c, 8, (t) => [gx + U * (0.17 - 0.03 * t), gy - U * (0.19 - 0.1 * t)], ok, 0);
        trace(
          c,
          10,
          (t) => [gx - U * 0.22 - t * U * 0.12, gy - U * 0.03 - Math.sin(t * PI + p * 4) * U * 0.03],
          ok,
          0,
        );
        c.stroke();
        c.fillStyle = ink;
        c.beginPath();
        dot(c, ok, gx + U * 0.23, gy - U * 0.16, lw * 1.1);
        dot(c, ok, gx + U * 0.33, gy - U * 0.14, lw * 1.5);
        c.fill();
      }
      c.globalAlpha = 1;
    },
  });

  /* ================= NOVEMBER RAIN ================= */
  const PLAN = (() => {
    const P = [];
    for (let k = 0; k <= 8; k++) P.push([k / 8, 0]);
    P.push(
      ...spl(
        [
          [1, 0],
          [1.0, 0.09],
          [0.94, 0.2],
          [0.82, 0.27],
          [0.66, 0.31],
          [0.52, 0.36],
          [0.4, 0.45],
          [0.26, 0.53],
          [0.12, 0.57],
          [0, 0.58],
        ],
        4,
        1,
      ).slice(1),
    );
    for (let k = 1; k < 8; k++) P.push([0, 0.58 * (1 - k / 8)]);
    return P;
  })();
  // a concert grand in oblique view, lid raised on its stick by th (0..1)
  function grand(c, O, ox, oy, L, th, lw) {
    const { ok, ink, ink2, paper, sc } = O,
      D = 0.1,
      Lg = 0.27,
      cs = Math.cos(th),
      sn = Math.sin(th);
    const pr = (u, v, z = 0) => [ox + u * L - v * L * 0.3, oy + v * L * 0.34 - z * L],
      lidp = (u, v) => [ox + u * L - v * L * 0.3 * cs, oy + v * L * 0.34 * cs - v * L * sn * 1.05],
      fz = -D - Lg;
    c.strokeStyle = ink;
    c.lineWidth = lw * 2.4;
    c.beginPath();
    for (const [u, v] of [
      [0.05, 0.08],
      [0.05, 0.52],
      [0.86, 0.14],
    ])
      L2(c, ok, pr(u, v, -D), pr(u, v, fz));
    c.stroke();
    c.lineWidth = lw * 0.8;
    c.beginPath();
    for (const s of [-0.03, 0.03]) L2(c, ok, pr(0.07 + s, 0.3, -D), pr(0.07 + s * 0.5, 0.3, fz + 0.03));
    L2(c, ok, pr(0.02, 0.3, fz + 0.03), pr(0.13, 0.3, fz + 0.03));
    c.stroke();
    const top = PLAN.map(([u, v]) => pr(u, v, 0)),
      bent = PLAN.slice(8, 8 + 37).filter((q) => q[1] > 0.05);
    fillOk(c, top, paper, ok);
    const rim = [
      ...bent.map(([u, v]) => pr(u, v, 0)),
      ...bent
        .slice()
        .reverse()
        .map(([u, v]) => pr(u, v, -D)),
    ];
    fillOk(c, rim, paper, ok);
    c.lineWidth = lw * 0.5;
    c.beginPath();
    for (let k = 0; k < bent.length; k++) {
      const [u, v] = bent[k];
      for (let j = 0; j < 3; j++) {
        const t = j / 3,
          uu = u + (k + 1 < bent.length ? (bent[k + 1][0] - u) * t : 0),
          vv = v + (k + 1 < bent.length ? (bent[k + 1][1] - v) * t : 0);
        L2(c, ok, pr(uu, vv, 0), pr(uu, vv, -D), 4);
      }
    }
    c.stroke();
    c.lineWidth = lw * 1.3;
    c.beginPath();
    poly(c, top, ok);
    poly(
      c,
      bent.map(([u, v]) => pr(u, v, -D)),
      ok,
      0,
      0,
    );
    c.stroke();
    c.lineWidth = lw * 0.4;
    c.strokeStyle = ink2;
    c.beginPath();
    hatch(
      c,
      PLAN.map(([u, v]) => pr(u * 0.92 + 0.06, v * 0.85 + 0.04, 0)),
      0,
      Math.max(2, 2.4 * sc),
      ok,
    );
    c.stroke();
    c.strokeStyle = ink;
    const kb = [pr(-0.08, 0.03), pr(0, 0.03), pr(0, 0.56), pr(-0.08, 0.56)];
    fillOk(c, kb, paper, ok);
    c.lineWidth = lw * 0.8;
    c.beginPath();
    poly(c, kb, ok);
    c.stroke();
    c.lineWidth = lw * 0.45;
    c.beginPath();
    for (let k = 1; k < 26; k++) {
      const v = 0.03 + (0.53 * k) / 26;
      L2(c, ok, pr(-0.08, v), pr(0, v), 4);
    }
    c.stroke();
    c.lineWidth = lw * 1.6;
    c.beginPath();
    for (let k = 0; k < 26; k++) {
      if ([2, 6].includes(k % 7)) continue;
      const v = 0.03 + (0.53 * (k + 1)) / 26;
      L2(c, ok, pr(-0.035, v), pr(0, v), 4);
    }
    c.stroke();
    const lid = PLAN.map(([u, v]) => lidp(u, v));
    c.lineWidth = lw;
    c.beginPath();
    L2(c, ok, pr(0.58, 0.5, 0), lidp(0.58, 0.38), 4);
    c.stroke();
    fillOk(c, lid, paper, ok);
    c.lineWidth = lw * 0.45;
    c.beginPath();
    hatch(c, lid, -0.35, Math.max(2.4, 3 * sc), ok, (u) => 0.25 + 0.5 * u);
    c.stroke();
    c.lineWidth = lw * 1.3;
    c.beginPath();
    poly(c, lid, ok);
    c.stroke();
    return { pr, lidp, fz };
  }
  // white clapboard country church: nave, gable, bell tower with spire, lancet windows
  function church(c, O, x, y, W, lw, lit) {
    const { ok, ink, ink2, acc, paper } = O,
      H = W * 0.55,
      tw = W * 0.26,
      tx = x - W / 2 - tw * 0.1,
      nave = box(x - W / 2, y - H, x + W / 2, y),
      gab = [
        [x - W / 2, y - H],
        [x + W / 2, y - H],
        [x + W / 2 - W * 0.08, y - H - W * 0.28],
        [x - W / 2 + W * 0.08, y - H - W * 0.28],
      ];
    const T = box(tx - tw / 2, y - H - W * 0.42, tx + tw / 2, y),
      SP = [
        [tx - tw * 0.6, y - H - W * 0.42],
        [tx + tw * 0.6, y - H - W * 0.42],
        [tx, y - H - W * 1.05],
      ];
    plate(c, O, nave, { lw, w: 1.2 });
    plate(c, O, gab, { lw, w: 1.2, h: -0.6, hs: Math.max(2.4, W * 0.035), hc: ink2 });
    plate(c, O, T, { lw, w: 1.2 });
    plate(c, O, SP, {
      lw,
      w: 1.2,
      h: PI / 2 + 0.12,
      hs: Math.max(2, W * 0.03),
      hc: ink2,
      part: (u) => (u < 0.5 ? 1 : 0),
    });
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.4;
    c.beginPath();
    for (let yy = y - H + W * 0.04; yy < y; yy += Math.max(2.6, W * 0.035)) {
      L2(c, ok, [x - W / 2, yy], [x + W / 2, yy], 6);
      L2(c, ok, [tx - tw / 2, yy - W * 0.05], [tx + tw / 2, yy - W * 0.05], 5);
    }
    c.stroke();
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    L2(c, ok, [tx, y - H - W * 1.05], [tx, y - H - W * 1.2], 3);
    L2(c, ok, [tx - W * 0.04, y - H - W * 1.14], [tx + W * 0.04, y - H - W * 1.14], 3);
    c.stroke();
    const lan = (cx, cy0, ww, hh) => {
      const P = [[cx - ww / 2, cy0 + hh]];
      for (let k = 0; k <= 8; k++) {
        const t = PI + (k / 8) * PI;
        P.push([cx + (Math.cos(t) * ww) / 2, cy0 + Math.sin(t) * ww]);
      }
      P.push([cx + ww / 2, cy0 + hh]);
      return P;
    };
    const Wn = [];
    for (let k = 0; k < 4; k++)
      Wn.push(lan(x - W / 2 + W * (0.17 + k * 0.22), y - H + W * 0.14, W * 0.07, W * 0.2));
    Wn.push(lan(tx, y - H - W * 0.3, W * 0.08, W * 0.1));
    Wn.forEach((P) => {
      plate(c, O, P, { lw, w: 0.8, fill: lit ? acc : paper });
    });
    const dr = lan(tx, y - W * 0.2, W * 0.11, W * 0.2);
    plate(c, O, dr, { lw, w: 1, fill: ink });
  }
  function cloudband(c, O, x0, x1, y, h, seed, lw) {
    const { ok, ink, ink2, paper, p } = O;
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    let x = x0 + ((p * h * 0.4) % (h * 1.4));
    for (let k = 0; x < x1; k++) {
      const r = h * (0.35 + 0.35 * R(k, seed));
      ring(c, ok, x, y - r * 0.3, r, r * 0.7, 0.5, 1);
      x += r * 1.4;
    }
    c.stroke();
  }

  K.register('novemberrain', {
    id: 'solo',
    label: 'Solo by the church',
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, acc2, paper } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      const hz = cy + U * 0.55,
        x1 = xR,
        x0 = Math.max(O.x0, x1 - U * 3.2);
      c.globalAlpha = ga;
      // a wide, empty New Mexico plain under low winter cloud
      cloudband(c, O, x0, x1, cy - U * 1.05, U * 0.3, 881, lw);
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      trace(
        c,
        60,
        (t) => {
          const x = x0 + t * (x1 - x0);
          return [x, hz - U * (0.06 + 0.08 * Math.max(0, Math.sin(t * 5 + 1.3)) + 0.05 * Math.sin(t * 13))];
        },
        ok,
        0,
      );
      c.stroke();
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.1;
      c.beginPath();
      L2(c, ok, [x0, hz], [x1, hz], 7);
      c.stroke();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.45;
      c.beginPath();
      for (let k = 0; k < 70; k++) {
        const y = hz + U * (0.04 + 1.1 * R(k, 882) ** 2),
          x = x0 + R(k, 883) * (x1 - x0),
          s = U * 0.02 * (1 + (y - hz) / U);
        L2(c, ok, [x, y], [x + s * 0.3, y - s], 2);
        L2(c, ok, [x, y], [x - s * 0.3, y - s], 2);
      }
      c.stroke();
      // the church, set down alone on the plain
      const chx = x1 - U * 0.75 + d * U * 0.1;
      church(c, O, chx, hz + U * 0.06, U * 1.05, lw, 0);
      // in front: the guitar on its stand, cable snaking to an amp stack
      const gs = U * 0.42,
        gx = chx - U * 1.2,
        gy = hz + U * 0.4 - gs * 1.0;
      c.globalAlpha = ga * sm(a * 1.5 - 0.3);
      lesPaul(c, O, gx, gy, gs, -0.12, lw * 0.7);
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.beginPath();
      L2(c, ok, [gx - gs * 0.25, hz + U * 0.45], [gx, hz + U * 0.25]);
      L2(c, ok, [gx + gs * 0.25, hz + U * 0.45], [gx, hz + U * 0.25]);
      c.stroke();
      const ax = gx - U * 0.7,
        A2 = box(ax - U * 0.2, hz + U * 0.05, ax + U * 0.2, hz + U * 0.45),
        A1 = box(ax - U * 0.2, hz - U * 0.1, ax + U * 0.2, hz + U * 0.05);
      plate(c, O, A2, { lw, w: 1, h: 0.785, hs: Math.max(2, U * 0.04), hc: ink2 });
      plate(c, O, A1, { lw, w: 1 });
      c.beginPath();
      trace(
        c,
        30,
        (t) => [
          gx + gs * 0.35 + (ax + U * 0.2 - gx - gs * 0.35) * t,
          gy + gs * 0.85 + (hz + U * 0.3 - gy - gs * 0.85) * t + Math.sin(t * PI * 2) * U * 0.06,
        ],
        ok,
        0,
      );
      c.stroke();
      // the camera's circling path, a small helicopter riding it
      c.globalAlpha = ga;
      const ox = gx,
        oy = hz + U * 0.05,
        orx = U * 1.15,
        ory = U * 0.32,
        th = p * 1.3;
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.7;
      c.setLineDash && c.setLineDash([4, 4]);
      c.beginPath();
      ring(c, ok, ox, oy - U * 0.5, orx, ory);
      c.stroke();
      c.setLineDash && c.setLineDash([]);
      const hx = ox + Math.cos(th) * orx,
        hy = oy - U * 0.5 + Math.sin(th) * ory - U * 0.05,
        hs = U * 0.08;
      if (ok(hx, hy, hs * 2.5)) {
        c.strokeStyle = ink;
        c.lineWidth = lw;
        c.beginPath();
        c.ellipse(hx, hy, hs, hs * 0.6, 0, 0, TAU);
        c.moveTo(hx + hs, hy);
        c.lineTo(hx + hs * 2.4, hy - hs * 0.2);
        c.moveTo(hx - hs * 1.6, hy - hs * 0.75);
        c.lineTo(hx + hs * 1.6, hy - hs * 0.75);
        c.moveTo(hx, hy - hs * 0.6);
        c.lineTo(hx, hy - hs * 0.75);
        c.moveTo(hx - hs * 0.6, hy + hs * 0.85);
        c.lineTo(hx + hs * 0.6, hy + hs * 0.85);
        c.stroke();
      }
      c.globalAlpha = 1;
    },
  });

  K.register('novemberrain', {
    id: 'wedding',
    label: 'Wedding in the rain',
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, acc2, paper } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      const tx = xR - U * 1.05,
        ty = cy + U * 0.42 + up,
        tw = U * 1.9;
      c.globalAlpha = ga;
      // a tall gothic window behind (the church), its tracery
      const wx = tx + d * U * 0.15,
        wy0 = cy - U * 1.35,
        wy1 = cy + U * 0.2,
        ww = U * 1.0,
        arch = [];
      arch.push([wx - ww / 2, wy1]);
      for (let k = 0; k <= 12; k++) {
        const t = k / 12;
        arch.push(t <= 0.5 ? [wx - ww / 2 + (ww * (1 - Math.cos((t * 2 * PI) / 3)) * 0.5) / 0.75, 0] : [0, 0]);
      }
      const lancet = (cx, y0, y1, W) => {
        const P = [[cx - W / 2, y1]];
        for (let k = 0; k <= 10; k++) {
          const th = PI + ((k / 10) * PI) / 3;
          P.push([cx + W / 2 + Math.cos(th) * W, y0 + W * 0.87 + Math.sin(th) * W]);
        }
        for (let k = 0; k <= 10; k++) {
          const th = -PI / 3 + ((k / 10) * PI) / 3;
          P.push([cx - W / 2 + Math.cos(th) * W, y0 + W * 0.87 + Math.sin(th) * W]);
        }
        P.push([cx + W / 2, y1]);
        return P;
      };
      const L0 = lancet(wx, wy0, wy1, ww);
      plate(c, O, L0, { lw, w: 1.3 });
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.6;
      c.beginPath();
      for (const s of [-1, 1]) poly(c, lancet(wx + s * ww * 0.24, wy0 + ww * 0.55, wy1, ww * 0.4), ok);
      ring(c, ok, wx, wy0 + ww * 0.55, ww * 0.14, ww * 0.14);
      L2(c, ok, [wx - ww / 2, wy0 + ww * 1.2], [wx + ww / 2, wy0 + ww * 1.2]);
      c.stroke();
      // rain behind and over the table
      c.strokeStyle = ink2;
      c.globalAlpha = ga * 0.6;
      rain(
        c,
        O,
        tx - tw * 0.75,
        xR + U * 0.1,
        cy - U * 1.5,
        ty + U * 0.9,
        150,
        891,
        -0.12,
        U * 0.12,
        1.5,
        lw * 0.5,
      );
      c.globalAlpha = ga;
      // table with a long cloth
      const cl0 = [
        [tx - tw / 2, ty],
        [tx + tw / 2, ty],
        [tx + tw / 2 + U * 0.05, ty + U * 0.75],
        [tx - tw / 2 - U * 0.05, ty + U * 0.75],
      ];
      plate(c, O, cl0, { lw, w: 1.2 });
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.5;
      c.beginPath();
      for (let k = 1; k < 9; k++) {
        const x = tx - tw / 2 + (tw * k) / 9;
        trace(
          c,
          10,
          (t) => [x + (x - tx) * 0.03 * t + Math.sin(t * 3 + k) * U * 0.01, ty + U * 0.04 + t * U * 0.7],
          ok,
          0,
        );
      }
      c.stroke();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      trace(
        c,
        40,
        (t) => [tx - tw / 2 + t * tw, ty + U * 0.12 + Math.abs(Math.sin(t * PI * 7)) * U * 0.06],
        ok,
        0,
      );
      c.stroke();
      // three-tier cake with piped edges
      const ck = tx + U * 0.25,
        tiers = [
          [0.42, 0.28],
          [0.31, 0.24],
          [0.2, 0.2],
        ];
      let yb = ty;
      tiers.forEach(([r, h], k) => {
        const g = sm(a * 1.8 - 0.2 - k * 0.2);
        if (g < 0.02) return;
        const R0 = U * r,
          H0 = U * h * g,
          T = [
            [ck - R0, yb],
            [ck + R0, yb],
            [ck + R0, yb - H0],
            [ck - R0, yb - H0],
          ];
        plate(c, O, T, { lw, w: 1.1 });
        c.lineWidth = lw * 0.6;
        c.beginPath();
        ring(c, ok, ck, yb - H0, R0, R0 * 0.18);
        trace(
          c,
          30,
          (t) => [ck - R0 + t * 2 * R0, yb - H0 * 0.5 + Math.abs(Math.sin(t * PI * 6)) * H0 * 0.18],
          ok,
          0,
        );
        c.stroke();
        c.fillStyle = ink;
        c.beginPath();
        for (let j = 0; j < 9; j++) dot(c, ok, ck - R0 + (R0 * 2 * j) / 8, yb - lw, lw * 1.1);
        c.fill();
        yb -= H0;
      });
      // the bouquet on the cloth: white roses, one gone red
      const bx = tx - U * 0.5,
        by = ty - U * 0.06,
        bg = sm(a * 1.5 - 0.3);
      if (bg > 0.02) {
        c.globalAlpha = ga * bg;
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.9;
        c.beginPath();
        for (let k = 0; k < 6; k++)
          L2(c, ok, [bx, by], [bx + U * (0.32 + 0.04 * k), by + U * (0.07 + 0.012 * k)], 4);
        c.stroke();
        c.fillStyle = paper;
        c.lineWidth = lw * 0.7;
        c.beginPath();
        for (let k = 0; k < 4; k++) leaf(c, bx - U * 0.05, by - U * 0.02, U * 0.14, PI + 0.4 + k * 0.55);
        c.stroke();
        const rs = [
          [-0.15, -0.07],
          [0, -0.13],
          [0.13, -0.04],
          [-0.07, 0.05],
          [0.07, 0.06],
          [-0.2, 0.03],
        ];
        const red = sm(a * 2 - 1);
        rs.forEach(([u, v], k) =>
          rose(
            c,
            O,
            bx + U * u - U * 0.1,
            by + U * v,
            U * 0.085,
            k == 1 && red > 0.5 ? acc : paper,
            k * 1.3 + p * 0.1,
          ),
        );
      }
      c.globalAlpha = 1;
    },
  });

  K.register('novemberrain', {
    id: 'piano',
    label: 'Piano and orchestra',
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, paper } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      const W = Math.min(U * 3.0, w * 0.6),
        x1 = xR,
        x0 = x1 - W;
      c.globalAlpha = ga;
      // tiers of the orchestra behind: risers, music stands, bows raised
      for (let r = 0; r < 2; r++) {
        const ry = cy - U * (0.85 - r * 0.38) + up * 0.5,
          rx0 = x0 + W * (0.18 - r * 0.06),
          rx1 = x1 - W * 0.02,
          n = 5 + r * 2,
          g = sm(a * 1.6 - 0.15 * r);
        if (g < 0.02) continue;
        c.globalAlpha = ga * g * (0.55 + 0.15 * r);
        c.strokeStyle = ink2;
        c.lineWidth = lw * 0.6;
        c.beginPath();
        L2(c, ok, [rx0, ry + U * 0.1], [rx1, ry + U * 0.1], 7);
        for (let k = 0; k < n; k++) {
          const sx = rx0 + ((rx1 - rx0) * (k + 0.5)) / n,
            sw = U * (0.08 + r * 0.015);
          L2(c, ok, [sx, ry + U * 0.1], [sx, ry - U * 0.03]);
          L2(c, ok, [sx - sw, ry - U * 0.03], [sx + sw, ry - U * 0.05]);
          L2(c, ok, [sx - sw, ry - U * 0.03], [sx - sw * 0.9, ry - U * 0.1]);
          L2(c, ok, [sx + sw, ry - U * 0.05], [sx + sw * 0.9, ry - U * 0.12]);
          const ba = -1.0 + Math.sin(p * 4 + k * 0.9 + r) * 0.2,
            bl = U * (0.2 + r * 0.03),
            bx0 = sx + sw * 1.3,
            by0 = ry;
          L2(c, ok, [bx0, by0], [bx0 + Math.cos(ba) * bl, by0 + Math.sin(ba) * bl], 4);
        }
        c.stroke();
      }
      c.globalAlpha = ga;
      // conductor's podium and stand at the centre of the front
      const px = x0 + W * 0.62,
        py = cy + U * 0.05 + up * 0.5;
      c.strokeStyle = ink;
      c.lineWidth = lw;
      plate(c, O, box(px - U * 0.13, py - U * 0.06, px + U * 0.13, py + U * 0.04), { lw, w: 1 });
      c.beginPath();
      L2(c, ok, [px, py - U * 0.06], [px, py - U * 0.32]);
      L2(c, ok, [px - U * 0.12, py - U * 0.32], [px + U * 0.12, py - U * 0.36]);
      c.stroke();
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.9;
      c.beginPath();
      const bt = -1.1 + Math.sin(p * 3) * 0.5;
      L2(
        c,
        ok,
        [px + U * 0.05, py - U * 0.42],
        [px + U * 0.05 + Math.cos(bt) * U * 0.3, py - U * 0.42 + Math.sin(bt) * U * 0.3],
        3,
      );
      c.stroke();
      // the grand piano at the front of the stage, lid up
      const L = Math.min(U * 1.6, W * 0.5),
        gx = x0 + W * 0.22 + d * U * 0.05,
        gy = cy + U * 0.55 + up;
      grand(c, O, gx, gy, L, 0.95 * sm(a * 1.5 - 0.2) + 0.05, lw);
      // stage lip and footlights; rain falling in front
      const sy = gy + L * 0.6;
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.2;
      c.beginPath();
      L2(c, ok, [x0 - U * 0.2, sy], [x1 + U * 0.1, sy], 7);
      c.stroke();
      c.fillStyle = acc;
      c.beginPath();
      for (let k = 0; k < 9; k++) dot(c, ok, x0 + (W * (k + 0.5)) / 9, sy + U * 0.05, lw * 1.6);
      c.fill();
      c.strokeStyle = ink2;
      c.globalAlpha = ga * 0.5;
      rain(c, O, x0 - U * 0.2, x1 + U * 0.1, cy - U * 1.45, sy + U * 0.5, 110, 901, -0.1, U * 0.12, 1.4, lw * 0.5);
      c.globalAlpha = 1;
    },
  });

  /* ================= SHE USED TO BE MINE ================= */
  function pie(c, O, x, y, rx, lw, steam) {
    const { ok, ink, acc, paper, sc, p } = O,
      ry = rx * 0.32,
      sd = rx * 0.22;
    // tin side
    const side = [
      ...ell(x, y, rx * 0.9, ry * 0.9, 40).filter((q) => q[1] >= y - 1),
      ...ell(x, y + sd, rx * 0.78, ry * 0.78, 40)
        .filter((q) => q[1] >= y + sd - 1)
        .reverse(),
    ];
    const sideP = [];
    for (let k = 0; k <= 24; k++) {
      const t = (k / 24) * PI;
      sideP.push([x + Math.cos(t) * rx * 0.9, y + Math.sin(t) * ry * 0.9]);
    }
    for (let k = 24; k >= 0; k--) {
      const t = (k / 24) * PI;
      sideP.push([x + Math.cos(t) * rx * 0.78, y + sd + Math.sin(t) * ry * 0.78]);
    }
    fillOk(c, sideP, paper, ok);
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.5;
    c.beginPath();
    for (let k = 0; k <= 24; k++) {
      const t = (k / 24) * PI,
        A = [x + Math.cos(t) * rx * 0.9, y + Math.sin(t) * ry * 0.9],
        B = [x + Math.cos(t) * rx * 0.78, y + sd + Math.sin(t) * ry * 0.78];
      seg(c, A[0], A[1], B[0], B[1], ok, 0, 4);
    }
    c.stroke();
    c.lineWidth = lw;
    c.beginPath();
    poly(c, sideP, ok);
    c.stroke();
    // filling and lattice
    const topE = ell(x, y, rx, ry, 48);
    fillOk(c, topE, acc, ok);
    const Q = (s, t) => {
      const f = 0.62;
      return [
        x + (s * Math.cos(f) - t * Math.sin(f)) * rx * 0.88,
        y + (s * Math.sin(f) + t * Math.cos(f)) * ry * 0.88,
      ];
    };
    for (const dir of [0, 1])
      for (let k = -3; k <= 3; k++) {
        const u0 = k * 0.27 - 0.055,
          u1 = k * 0.27 + 0.055,
          h0 = Math.sqrt(Math.max(0, 1 - u0 * u0)),
          h1 = Math.sqrt(Math.max(0, 1 - u1 * u1));
        if (h0 < 0.1 || h1 < 0.1) continue;
        const S = dir
          ? [
              [u0, -h0],
              [u1, -h1],
              [u1, h1],
              [u0, h0],
            ].map(([s, t]) => Q(t, s))
          : [
              [u0, -h0],
              [u1, -h1],
              [u1, h1],
              [u0, h0],
            ].map(([s, t]) => Q(s, t));
        fillOk(c, S, paper, ok);
        c.lineWidth = lw * 0.6;
        c.beginPath();
        poly(c, S, ok);
        c.stroke();
      }
    // crimped rim
    c.lineWidth = lw * 0.8;
    c.beginPath();
    trace(
      c,
      220,
      (t) => {
        const th = t * TAU,
          b = 1 + 0.05 * Math.abs(Math.sin(th * 14));
        return [x + Math.cos(th) * rx * b, y + Math.sin(th) * ry * b];
      },
      ok,
      0,
    );
    trace(
      c,
      120,
      (t) => {
        const th = t * TAU;
        return [x + Math.cos(th) * rx * 0.92, y + Math.sin(th) * ry * 0.92];
      },
      ok,
      0,
    );
    c.stroke();
    // steam
    if (steam > 0.01) {
      c.lineWidth = lw * 0.7;
      c.strokeStyle = O.ink2;
      c.globalAlpha *= steam;
      c.beginPath();
      for (let k = 0; k < 3; k++) {
        const bx = x + (k - 1) * rx * 0.4;
        trace(
          c,
          30,
          (t) => [bx + Math.sin(t * 7 + p * 2.2 + k * 2) * rx * 0.07 * (1 + t), y - ry * 0.3 - t * rx * 0.8],
          ok,
          0,
        );
      }
      c.stroke();
      c.globalAlpha /= steam;
    }
  }

  function canister(c, O, x, y, W, H, lw, lid) {
    const { ok, ink, ink2, paper } = O,
      B = box(x - W / 2, y - H, x + W / 2, y);
    plate(c, O, B, { lw, w: 1.1 });
    c.lineWidth = lw * 0.6;
    c.beginPath();
    ring(c, ok, x, y - H, W / 2, W * 0.12);
    L2(c, ok, [x - W / 2, y - H * 0.35], [x + W / 2, y - H * 0.35]);
    L2(c, ok, [x - W / 2, y - H * 0.6], [x + W / 2, y - H * 0.6]);
    c.stroke();
    if (lid) {
      const K0 = [
        [x - W * 0.53, y - H],
        [x + W * 0.53, y - H],
        [x + W * 0.45, y - H - W * 0.14],
        [x - W * 0.45, y - H - W * 0.14],
      ];
      plate(c, O, K0, { lw, w: 1 });
      c.beginPath();
      ring(c, ok, x, y - H - W * 0.2, W * 0.08, W * 0.05);
      c.stroke();
    }
  }
  K.register('usedtobemine', {
    id: 'pie',
    label: "Jenna's pie",
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, acc2, paper } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      const ty = cy + U * 0.75,
        cx = xR - U * 1.15 + d * U * 0.08;
      c.globalAlpha = ga;
      // diner counter edge
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.2;
      c.beginPath();
      L2(c, ok, [cx - U * 1.9, ty], [xR + U * 0.1, ty], 7);
      c.stroke();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.5;
      c.beginPath();
      for (let k = 1; k < 4; k++)
        L2(c, ok, [cx - U * 1.9, ty + U * 0.06 * k], [xR + U * 0.1, ty + U * 0.06 * k], 7);
      c.stroke();
      // sugar, butter, flour behind the pie
      canister(c, O, cx - U * 1.25, ty - U * 0.02, U * 0.32, U * 0.5, lw, 1);
      c.fillStyle = ink;
      c.font = `italic ${Math.max(8, U * 0.09)}px Georgia,serif`;
      c.textAlign = 'center';
      if (ok(cx - U * 1.25, ty - U * 0.3, U * 0.1)) c.fillText('sugar', cx - U * 1.25, ty - U * 0.26);
      const fs = [
        [cx + U * 0.62, ty],
        [cx + U * 0.98, ty],
        [cx + U * 1.0, ty - U * 0.55],
        [cx + U * 0.92, ty - U * 0.66],
        [cx + U * 0.84, ty - U * 0.6],
        [cx + U * 0.76, ty - U * 0.68],
        [cx + U * 0.66, ty - U * 0.6],
        [cx + U * 0.6, ty - U * 0.55],
      ];
      plate(c, O, fs, { lw, w: 1.1 });
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.5;
      c.beginPath();
      L2(c, ok, [cx + U * 0.62, ty - U * 0.5], [cx + U * 0.99, ty - U * 0.5]);
      c.stroke();
      if (ok(cx + U * 0.8, ty - U * 0.3, U * 0.1)) {
        c.fillStyle = ink;
        c.fillText('flour', cx + U * 0.8, ty - U * 0.26);
      }
      const bt = [
          [cx - U * 0.9, ty],
          [cx - U * 0.55, ty],
          [cx - U * 0.5, ty - U * 0.08],
          [cx - U * 0.85, ty - U * 0.08],
        ],
        btt = [
          [cx - U * 0.85, ty - U * 0.08],
          [cx - U * 0.5, ty - U * 0.08],
          [cx - U * 0.45, ty - U * 0.13],
          [cx - U * 0.8, ty - U * 0.13],
        ];
      plate(c, O, bt, { lw, w: 1, fill: acc2 });
      plate(c, O, btt, { lw, w: 1 });
      if (ok(cx - U * 0.7, ty + U * 0.15, U * 0.1)) {
        c.fillStyle = ink;
        c.fillText('butter', cx - U * 0.7, ty + U * 0.2);
      }
      c.textAlign = 'left';
      // the cake stand and the lattice pie, a slice lifted on the server
      c.strokeStyle = ink;
      c.lineWidth = lw;
      const sy = ty - U * 0.32 + up;
      c.beginPath();
      L2(c, ok, [cx - U * 0.04, ty], [cx - U * 0.03, sy]);
      L2(c, ok, [cx + U * 0.04, ty], [cx + U * 0.03, sy]);
      ring(c, ok, cx, ty, U * 0.2, U * 0.04, 0, 0.5);
      c.stroke();
      const plt = ell(cx, sy, U * 0.62, U * 0.15, 40);
      plate(c, O, plt, { lw, w: 1.1 });
      pie(c, O, cx, sy - U * 0.1, U * 0.5, lw, sm(a * 1.5 - 0.4));
      const sl = sm(a * 1.6 - 0.5),
        slx = cx + U * 0.12,
        sly = sy - U * 0.3 - sl * U * 0.18,
        S = [
          [slx, sly],
          [slx + U * 0.28, sly - U * 0.04],
          [slx + U * 0.24, sly + U * 0.06],
          [slx + U * 0.02, sly + U * 0.08],
        ];
      if (sl > 0.02) {
        c.globalAlpha = ga * sl;
        plate(c, O, S, { lw, w: 1, fill: acc });
        c.lineWidth = lw * 0.6;
        c.beginPath();
        for (let k = 1; k < 3; k++)
          L2(c, ok, [slx + U * 0.08 * k, sly - U * 0.01 * k], [slx + U * 0.07 * k + U * 0.02, sly + U * 0.07], 3);
        c.stroke();
        c.lineWidth = lw * 1.3;
        c.beginPath();
        L2(c, ok, [slx + U * 0.2, sly + U * 0.05], [slx + U * 0.62, sly + U * 0.12]);
        c.stroke();
        c.globalAlpha = ga;
      }
      // the contest rosette: twenty thousand dollars and a way out
      const rx = cx - U * 0.25,
        ry = cy - U * 0.75 + up * 1.5,
        rr = U * 0.16,
        rg = sm(a * 1.5 - 0.3);
      if (rg > 0.02) {
        c.globalAlpha = ga * rg;
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.9;
        const tails = [
          [
            [rx - rr * 0.4, ry + rr * 0.6],
            [rx - rr * 0.8, ry + rr * 2.4],
            [rx - rr * 0.3, ry + rr * 2.1],
            [rx, ry + rr * 0.8],
          ],
          [
            [rx + rr * 0.4, ry + rr * 0.6],
            [rx + rr * 0.8, ry + rr * 2.4],
            [rx + rr * 0.3, ry + rr * 2.1],
            [rx, ry + rr * 0.8],
          ],
        ];
        tails.forEach((T) => plate(c, O, T, { lw, w: 0.9, fill: acc }));
        const pet = [];
        for (let k = 0; k < 32; k++) {
          const t = (k / 32) * TAU,
            r = rr * (1.15 + 0.12 * (k % 2));
          pet.push([rx + Math.cos(t) * r, ry + Math.sin(t) * r]);
        }
        plate(c, O, pet, { lw, w: 0.9 });
        const inn = ell(rx, ry, rr * 0.75, rr * 0.75, 28);
        plate(c, O, inn, { lw, w: 0.9, fill: acc2 });
        c.fillStyle = ink;
        c.textAlign = 'center';
        c.font = `bold ${Math.max(7, rr * 0.5)}px Georgia,serif`;
        if (ok(rx, ry, rr)) c.fillText('$20k', rx, ry + rr * 0.18);
        c.textAlign = 'left';
      }
      c.globalAlpha = 1;
    },
  });

  K.register('usedtobemine', {
    id: 'diner',
    label: "Joe's Pie Diner",
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, acc2, paper } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      const W = Math.min(U * 2.9, w * 0.58),
        x1 = xR,
        x0 = x1 - W,
        ct = cy + U * 0.3 + up * 0.6,
        cb = cy + U * 0.85;
      c.globalAlpha = ga;
      // back wall: window with blinds, a hanging sign
      const wn = box(x0 + W * 0.08, cy - U * 1.3, x0 + W * 0.55, cy - U * 0.45);
      plate(c, O, wn, { lw, w: 1.1 });
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.5;
      c.beginPath();
      for (let k = 1; k < 9; k++) {
        const y = cy - U * 1.3 + (U * 0.85 * k) / 9;
        L2(c, ok, [x0 + W * 0.08, y], [x0 + W * 0.55, y], 6);
      }
      c.stroke();
      const sgn = box(x0 + W * 0.62, cy - U * 1.18, x1 - W * 0.04, cy - U * 0.82);
      plate(c, O, sgn, { lw, w: 1.1 });
      c.beginPath();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.7;
      L2(c, ok, [x0 + W * 0.66, cy - U * 1.18], [x0 + W * 0.66, cy - U * 1.32]);
      L2(c, ok, [x1 - W * 0.08, cy - U * 1.18], [x1 - W * 0.08, cy - U * 1.32]);
      c.stroke();
      c.fillStyle = ink;
      c.textAlign = 'center';
      c.font = `italic ${Math.max(8, U * 0.15)}px Georgia,serif`;
      const sx = (x0 + W * 0.62 + x1 - W * 0.04) / 2;
      if (ok(sx, cy - U * 1.0, U * 0.15)) c.fillText('PIES', sx, cy - U * 0.94);
      c.textAlign = 'left';
      // the counter, chrome edge, stools
      const C0 = box(x0, ct, x1, cb);
      plate(c, O, C0, { lw, w: 1.2 });
      c.lineWidth = lw * 1.8;
      c.beginPath();
      L2(c, ok, [x0 - U * 0.05, ct], [x1 + U * 0.05, ct]);
      c.stroke();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.5;
      c.beginPath();
      for (let k = 1; k < 12; k++) L2(c, ok, [x0 + (W * k) / 12, ct + U * 0.06], [x0 + (W * k) / 12, cb], 5);
      c.stroke();
      c.strokeStyle = ink;
      c.lineWidth = lw;
      for (let k = 0; k < 4; k++) {
        const sx2 = x0 + W * (0.14 + k * 0.24),
          sy = cb + U * 0.22,
          S = ell(sx2, sy, U * 0.17, U * 0.05, 24);
        c.beginPath();
        L2(c, ok, [sx2, sy], [sx2, cb + U * 0.6]);
        ring(c, ok, sx2, cb + U * 0.6, U * 0.12, U * 0.03);
        c.stroke();
        plate(c, O, S, { lw, w: 1, fill: k % 2 ? acc : paper });
        const sd = [
          [sx2 - U * 0.17, sy],
          [sx2 + U * 0.17, sy],
          [sx2 + U * 0.17, sy + U * 0.05],
          [sx2 - U * 0.17, sy + U * 0.05],
        ];
        plate(c, O, sd, { lw, w: 0.8 });
      }
      // the revolving pie case on the counter: tiers turning under a glass dome
      const pcx = x0 + W * 0.3,
        pcy = ct;
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.beginPath();
      L2(c, ok, [pcx, pcy], [pcx, pcy - U * 0.95]);
      c.stroke();
      for (let t = 0; t < 3; t++) {
        const ty = pcy - U * (0.12 + t * 0.3),
          rr = U * (0.42 - t * 0.06);
        const sh = ell(pcx, ty, rr, rr * 0.22, 32);
        plate(c, O, sh, { lw, w: 0.9 });
        for (let k = 0; k < 4; k++) {
          const th = p * 0.9 * (t % 2 ? -1 : 1) + (k * TAU) / 4,
            px = pcx + Math.cos(th) * rr * 0.6,
            py = ty - U * 0.05 + Math.sin(th) * rr * 0.13;
          if (Math.sin(th) < -0.2) continue;
          const P2 = [
            [px - U * 0.1, py],
            [px + U * 0.1, py],
            [px + U * 0.08, py - U * 0.06],
            [px - U * 0.08, py - U * 0.06],
          ];
          plate(c, O, P2, {
            lw,
            w: 0.8,
            fill: (k + t) % 2 ? acc : paper,
            h: (k + t) % 2 ? 0 : 0.6,
            hs: Math.max(1.6, U * 0.025),
          });
        }
      }
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      ring(c, ok, pcx, pcy - U * 0.5, U * 0.48, U * 0.62, 0.5, 1);
      L2(c, ok, [pcx - U * 0.48, pcy - U * 0.5], [pcx - U * 0.48, pcy]);
      L2(c, ok, [pcx + U * 0.48, pcy - U * 0.5], [pcx + U * 0.48, pcy]);
      c.stroke();
      c.strokeStyle = paper;
      c.lineWidth = lw * 2;
      c.beginPath();
      ring(c, ok, pcx, pcy - U * 0.5, U * 0.4, U * 0.52, 0.62, 0.72);
      c.stroke();
      // coffee pot, an order pad, and the tin of hidden savings
      const kx = x0 + W * 0.66,
        ky = ct;
      const pot = [
        [kx - U * 0.13, ky],
        [kx + U * 0.13, ky],
        [kx + U * 0.09, ky - U * 0.2],
        [kx + U * 0.05, ky - U * 0.24],
        [kx - U * 0.05, ky - U * 0.24],
        [kx - U * 0.09, ky - U * 0.2],
      ];
      plate(c, O, pot, { lw, w: 1 });
      const lq = [
        [kx - U * 0.13, ky],
        [kx + U * 0.13, ky],
        [kx + U * 0.11, ky - U * 0.1],
        [kx - U * 0.11, ky - U * 0.1],
      ];
      c.globalAlpha = ga * 0.6;
      fillOk(c, lq, ink2, ok);
      c.globalAlpha = ga;
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.beginPath();
      trace(c, 10, (t) => [kx + U * 0.1 + Math.sin(t * PI) * U * 0.1, ky - U * 0.2 + t * U * 0.15], ok, 0);
      ring(c, ok, kx, ky - U * 0.27, U * 0.06, U * 0.02);
      c.stroke();
      c.strokeStyle = O.ink2;
      c.lineWidth = lw * 0.6;
      c.beginPath();
      for (let k = 0; k < 2; k++)
        trace(
          c,
          16,
          (t) => [
            kx - U * 0.02 + k * U * 0.05 + Math.sin(t * 6 + p * 2 + k) * U * 0.02,
            ky - U * 0.3 - t * U * 0.3,
          ],
          ok,
          0,
        );
      c.stroke();
      const pd = [
        [kx + U * 0.28, ky - U * 0.01],
        [kx + U * 0.48, ky - U * 0.04],
        [kx + U * 0.5, ky - U * 0.3],
        [kx + U * 0.3, ky - U * 0.28],
      ];
      plate(c, O, pd, { lw, w: 0.9 });
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.5;
      c.beginPath();
      for (let k = 1; k < 5; k++)
        L2(c, ok, [kx + U * 0.3, ky - U * 0.28 + U * 0.055 * k], [kx + U * 0.48, ky - U * 0.3 + U * 0.055 * k], 3);
      c.stroke();
      const jx = x1 - W * 0.1,
        J = [
          [jx - U * 0.12, ky],
          [jx + U * 0.12, ky],
          [jx + U * 0.12, ky - U * 0.26],
          [jx - U * 0.12, ky - U * 0.26],
        ];
      plate(c, O, J, { lw, w: 1 });
      c.fillStyle = acc;
      c.beginPath();
      for (let k = 0; k < 7; k++)
        dot(c, ok, jx - U * 0.08 + (k % 4) * U * 0.055, ky - U * 0.04 - ((k / 4) | 0) * U * 0.05, U * 0.024);
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      const bl = [
        [jx - U * 0.06, ky - U * 0.15],
        [jx + U * 0.08, ky - U * 0.2],
        [jx + U * 0.1, ky - U * 0.36],
        [jx - U * 0.03, ky - U * 0.33],
      ];
      poly(c, bl, ok);
      c.stroke();
      c.globalAlpha = 1;
    },
  });

  /* ================= GRAVITY ================= */
  // the planets, lights and balloons carried down the street in the one-take video
  function globe(c, O, x, y, r, kind, lw, spin) {
    const { ok, ink, ink2, acc, acc2, paper } = O;
    if (!ok(x, y, r * 1.6) || r < 1.5) return;
    const B = ell(x, y, r, r, Math.max(12, (r * 1.2) | 0));
    if (kind == 'saturn') {
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.beginPath();
      ring(c, ok, x, y, r * 1.9, r * 0.45, 0.5, 1, -0.25);
      c.stroke();
    }
    plate(c, O, B, { lw, w: 1.1, fill: kind == 'sun' ? acc2 : kind == 'mars' ? acc : paper });
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.6;
    c.beginPath();
    if (kind == 'earth' || kind == 'mars') {
      for (let k = 0; k < 4; k++) {
        const ph = (((spin + k / 4) % 1) + 1) % 1,
          rx = r * Math.cos(ph * PI);
        ring(c, ok, x, y, Math.abs(rx), r, 0.25, 0.75);
      }
      ring(c, ok, x, y, r, r * 0.3);
    }
    if (kind == 'jupiter' || kind == 'saturn') {
      for (let k = -2; k <= 2; k++) {
        const v = k * 0.35,
          hw = Math.sqrt(1 - v * v) * r;
        L2(c, ok, [x - hw, y + v * r], [x + hw, y + v * r], 3);
      }
    }
    if (kind == 'moon') {
      for (let k = 0; k < 4; k++)
        ring(c, ok, x + r * (R(k, 71) - 0.5) * 1.1, y + r * (R(k, 72) - 0.5) * 1.1, r * 0.18, r * 0.15);
    }
    if (kind == 'sun') {
      for (let k = 0; k < 12; k++) {
        const th = (k / 12) * TAU + spin;
        L2(
          c,
          ok,
          [x + Math.cos(th) * r * 1.15, y + Math.sin(th) * r * 1.15],
          [x + Math.cos(th) * r * 1.45, y + Math.sin(th) * r * 1.45],
          3,
        );
      }
    }
    c.stroke();
    if (kind == 'saturn') {
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.beginPath();
      ring(c, ok, x, y, r * 1.9, r * 0.45, 0, 0.5, -0.25);
      c.stroke();
    }
  }
  K.register('gravity', {
    id: 'street',
    label: 'One take down the street',
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, acc2, paper } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      const W = Math.min(U * 3.0, w * 0.6),
        x1 = xR,
        x0 = x1 - W,
        vx = x0 + W * 0.52,
        vy = cy - U * 0.05,
        yb = cy + U * 1.3,
        rw = W * 0.3,
        sc = (t) => 1 / (1 + 3 * t),
        Y = (t) => vy + (yb - vy) * sc(t),
        X = (l, t) => vx + l * rw * sc(t);
      c.globalAlpha = ga;
      // road, kerbs, pavements, centre dashes coming toward us
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.1;
      c.beginPath();
      for (const l of [-1, 1, -1.35, 1.35]) L2(c, ok, [X(l, 0), Y(0)], [X(l, 4), Y(4)], 6);
      c.stroke();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 1.4;
      c.beginPath();
      for (let k = 0; k < 10; k++) {
        const t0 = k * 0.45 - ((p * 0.6) % 0.45),
          t1 = t0 + 0.2;
        if (t0 < 0) continue;
        L2(c, ok, [X(0, t0), Y(t0)], [X(0, t1), Y(t1)], 4);
      }
      c.stroke();
      // houses either side, receding
      c.strokeStyle = ink;
      for (const sd of [-1, 1])
        for (let k = 0; k < 6; k++) {
          const t0 = k * 0.6 + 0.05,
            t1 = t0 + 0.48,
            l = sd * 1.5,
            h = 1.5 + 0.5 * R(k, sd + 5);
          const A = [X(l, t0), Y(t0)],
            B = [X(l, t1), Y(t1)],
            hA = rw * 0.55 * h * sc(t0),
            hB = rw * 0.55 * h * sc(t1);
          const F = [
            [A[0], A[1]],
            [B[0], B[1]],
            [B[0], B[1] - hB],
            [(A[0] + B[0]) / 2, (A[1] - hA + B[1] - hB) / 2 - hA * 0.35],
            [A[0], A[1] - hA],
          ];
          c.lineWidth = lw * (0.6 + 0.5 * sc(t0));
          plate(c, O, F, { lw: lw * (0.6 + 0.5 * sc(t0)), w: 1 });
          c.fillStyle = acc2;
          c.globalAlpha = ga * 0.7;
          const wx = A[0] * 0.6 + B[0] * 0.4,
            wy = A[1] - hA * 0.55,
            ws = hA * 0.13;
          if (ok(wx, wy, ws * 2) && ws > 1) c.fillRect(wx - ws, wy - ws, ws * 1.6, ws * 2);
          c.globalAlpha = ga;
        }
      // strings of lights across the street
      for (const t of [0.45, 1.1]) {
        const A = [X(-1.5, t), Y(t) - rw * 1.25 * sc(t)],
          B = [X(1.5, t), Y(t) - rw * 1.25 * sc(t)],
          sg = rw * 0.25 * sc(t);
        c.strokeStyle = ink2;
        c.lineWidth = lw * 0.6;
        c.beginPath();
        trace(c, 30, (u) => [A[0] + (B[0] - A[0]) * u, A[1] + Math.sin(u * PI) * sg], ok, 0);
        c.stroke();
        c.fillStyle = acc;
        c.beginPath();
        for (let k = 1; k < 12; k++) {
          const u = k / 12,
            x = A[0] + (B[0] - A[0]) * u,
            y = A[1] + Math.sin(u * PI) * sg + sc(t) * U * 0.04;
          dot(c, ok, x, y, Math.max(0.8, sc(t) * U * 0.03 * (0.7 + 0.3 * Math.sin(p * 5 + k))));
        }
        c.fill();
      }
      // what is carried behind her: planets, lanterns, balloons on poles, moving toward us; no people drawn
      // a procession coming toward us down the middle of the street, two files
      const items = [],
        kinds = ['saturn', 'earth', 'jupiter', 'balloon', 'moon', 'lantern', 'mars', 'balloon', 'sun', 'lantern'],
        nI = kinds.length;
      for (let i = 0; i < nI; i++) {
        const ph0 = (((i / nI + p * 0.07) % 1) + 1) % 1,
          s0 = 0.2 + 0.72 * ph0,
          t = (1 / s0 - 1) / 3,
          l = (i % 2 ? 0.42 : -0.42) * (1 + 0.15 * R(i, 305));
        items.push([t, l, kinds[i], i, ph0]);
      }
      items.sort((A, B) => B[0] - A[0]);
      for (const [t, l, k, i, ph0] of items) {
        const f = sc(t),
          fade = sm((1 - ph0) * 7) * sm(ph0 * 6) * sm(a * 2 - R(i, 303));
        if (fade < 0.02) continue;
        const bx = X(l, t),
          by = Y(t),
          ph = (yb - vy) * (1.75 + 0.35 * R(i, 304)) * f,
          ty = by - ph,
          r = rw * 0.26 * f * (k == 'sun' ? 1.4 : k == 'saturn' ? 0.8 : 1);
        c.globalAlpha = ga * fade;
        c.strokeStyle = ink2;
        c.lineWidth = lw * 0.7;
        c.beginPath();
        if (k == 'balloon') {
          trace(c, 10, (u) => [bx + Math.sin(u * 5 + p * 3 + i) * r * 0.2, by - u * (ph - r)], ok, 0);
        } else L2(c, ok, [bx, by], [bx, ty + r], 4);
        c.stroke();
        if (k == 'balloon') {
          const B2 = ell(bx, ty, r * 0.75, r, 20);
          plate(c, O, B2, { lw, w: 0.9, fill: i % 2 ? acc : paper });
        } else if (k == 'lantern') {
          const L0 = ell(bx, ty, r * 0.8, r * 0.95, 20);
          plate(c, O, L0, { lw, w: 0.9, fill: acc2 });
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.5;
          c.beginPath();
          for (let j = -1; j <= 1; j++)
            ring(c, ok, bx, ty, r * 0.8 * Math.abs(j * 0.6 || 0.01), r * 0.95, 0.25, 0.75);
          c.stroke();
        } else globe(c, O, bx, ty, r, k, lw * (0.6 + 0.4 * f), p * 0.3 + i * 0.2);
      }
      c.globalAlpha = 1;
    },
  });

  K.register('gravity', {
    id: 'powers',
    label: 'Powers of ten',
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, acc2, paper, MONO } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      // nested frames, each ten times wider than the last (drawn x3.2): a street, the Earth, the planets' orbits, the galaxy
      const S0 = Math.min(U * 2.3, w * 0.44, O.h * 0.62),
        cx = xR - S0 * 0.55,
        cyy = cy + up * 0.5,
        z = cl(-0.05 + d * 0.4 + (1 - sm(a)) * 0.5, -0.4, 0.9),
        k0 = 2.2;
      c.globalAlpha = ga;
      const lab = ['10 m', '10⁷ m', '10¹³ m', '10²¹ m'];
      for (let L = 3; L >= 0; L--) {
        const sz = S0 * Math.pow(k0, L - 3 + z),
          h = sz / 2;
        if (sz < U * 0.12 || sz > S0 * 3.5) continue;
        const vis = sm((S0 * 1.25 - sz * 0.5) / (S0 * 0.4)) * sm((sz - U * 0.12) / (U * 0.3));
        if (vis < 0.02) continue;
        c.globalAlpha = ga * vis;
        // content of this frame, inside the next smaller frame
        const inner = sz / k0 / 2;
        c.strokeStyle = ink2;
        c.lineWidth = lw * 0.6;
        c.beginPath();
        if (L == 3) {
          c.fillStyle = ink2;
          for (let j = 0; j < 640; j++) {
            const arm = j % 2,
              t = Math.pow(R(j, 401), 0.8) * 2.6,
              rr = h * 0.1 + t * h * 0.33,
              th = t * 2.1 + arm * PI + p * 0.08,
              js = h * (0.03 + 0.05 * R(j, 404)),
              jx = (R(j, 402) - 0.5) * js * 2,
              jy = (R(j, 403) - 0.5) * js * 2;
            const x = cx + Math.cos(th) * rr + jx,
              y = cyy + Math.sin(th) * rr * 0.62 + jy;
            if (Math.abs(x - cx) < inner && Math.abs(y - cyy) < inner) continue;
            if (Math.abs(x - cx) < h * 0.98 && Math.abs(y - cyy) < h * 0.98 && ok(x, y, 1)) {
              const r = Math.max(0.8, lw * (0.8 + 1.1 * R(j, 405)));
              c.moveTo(x + r, y);
              c.arc(x, y, r, 0, TAU);
            }
          }
          c.fill();
          c.beginPath();
          for (const arm of [0, 1])
            trace(
              c,
              60,
              (t) => {
                const tt = t * 2.6,
                  rr = h * 0.1 + tt * h * 0.33,
                  th = tt * 2.1 + arm * PI + p * 0.08,
                  x = cx + Math.cos(th) * rr,
                  y = cyy + Math.sin(th) * rr * 0.62;
                return (Math.abs(x - cx) < inner && Math.abs(y - cyy) < inner) ||
                  Math.abs(x - cx) > h * 0.98 ||
                  Math.abs(y - cyy) > h * 0.98
                  ? null
                  : [x, y];
              },
              ok,
              0,
            );
        }
        if (L == 2) {
          c.stroke();
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.75;
          c.beginPath();
          for (let j = 1; j <= 5; j++) {
            const rr = inner * 1.05 + ((h - inner) * 0.9 * j) / 5;
            ring(c, ok, cx, cyy, rr, rr * 0.55);
          }
          c.stroke();
          for (let j = 1; j <= 5; j++) {
            const rr = inner * 1.05 + ((h - inner) * 0.9 * j) / 5,
              th = p * (1.2 / j) + j * 1.7;
            globe(
              c,
              O,
              cx + Math.cos(th) * rr,
              cyy + Math.sin(th) * rr * 0.55,
              h * 0.035 * (j == 4 ? 1.6 : 1),
              j == 4 ? 'jupiter' : j == 3 ? 'earth' : j == 2 ? 'moon' : 'mars',
              lw * 0.8,
              p * 0.2,
            );
          }
        }
        if (L == 1) {
          c.stroke();
          globe(c, O, cx + h * 0.45, cyy - h * 0.45, h * 0.28, 'earth', lw, p * 0.25);
          c.strokeStyle = ink2;
          c.beginPath();
          ring(c, ok, cx + h * 0.45, cyy - h * 0.45, h * 0.42, h * 0.42, 0.55, 0.85);
          c.stroke();
        }
        if (L == 0) {
          for (let j = -3; j <= 3; j++) {
            L2(c, ok, [cx - h, cyy + j * h * 0.28], [cx + h, cyy + j * h * 0.28], 4);
            L2(c, ok, [cx + j * h * 0.28, cyy - h], [cx + j * h * 0.28, cyy + h], 4);
          }
          c.stroke();
          c.fillStyle = acc;
          c.beginPath();
          dot(c, ok, cx, cyy, Math.max(1.5, h * 0.06));
          c.fill();
        }
        c.stroke();
        const F = box(cx - h, cyy - h, cx + h, cyy + h);
        c.strokeStyle = L == 0 ? acc : ink;
        c.lineWidth = lw * (L == 0 ? 1.4 : 1.1);
        c.beginPath();
        poly(c, F, ok);
        c.stroke();
        c.fillStyle = ink;
        c.font = `${Math.max(7, Math.min(U * 0.11, sz * 0.07))}px ui-monospace,Menlo,monospace`;
        if (sz > U * 0.45 && ok(cx - h + 4, cyy + h - 6, 6))
          c.fillText(lab[L], cx - h + sz * 0.03, cyy + h - sz * 0.03);
      }
      c.globalAlpha = 1;
    },
  });
})();
