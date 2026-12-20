import * as K from '../pen.js';

/* g11 articles (second pass): Looking for Alice, The Haves and the Have-Yachts, Notes on Nigeria,
   The Copenhagen Interpretation of Ethics, Does My Son Know You?, ...And I Show You How Deep the Rabbit Hole Goes.
   Every variant shows specifics researched from the piece itself (notes: scripts/research/g11-articles.md). */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;
  const MONO = K.MONO || 'ui-monospace,Menlo,monospace';
  const fr = (x) => x - Math.floor(x),
    lerp = (a, b, t) => a + (b - a) * t;
  // analytic hatching of a polygon (px coords), even-odd
  function hatchPx(P, pts, st, ang, ok, ph = 0) {
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      Q = pts.map(([x, y]) => [ca * x + sa * y, -sa * x + ca * y]);
    let v0 = 1e9,
      v1 = -1e9;
    for (const q of Q) {
      if (q[1] < v0) v0 = q[1];
      if (q[1] > v1) v1 = q[1];
    }
    for (let v = Math.ceil((v0 - ph) / st) * st + ph; v < v1; v += st) {
      const xs = [];
      for (let k = 0; k < Q.length; k++) {
        const A = Q[k],
          B = Q[(k + 1) % Q.length];
        if (A[1] <= v != B[1] <= v) xs.push(A[0] + ((v - A[1]) / (B[1] - A[1])) * (B[0] - A[0]));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const u0 = xs[k],
          u1 = xs[k + 1];
        seg(P, ca * u0 - sa * v, sa * u0 + ca * v, ca * u1 - sa * v, sa * u1 + ca * v, ok, 0, 6);
      }
    }
  }
  /* stage: a local drawing frame. Units u (right) and v (down) are multiples of Z, centred at (cx,cy).
   Strokes collect in named Path2D buckets and are inked with S(); fills/knock-outs/text go straight to the canvas. */
  function stage(c, O, o = {}) {
    const { w, h, S, p, a, i, ok, sc, g } = O,
      d = p - i;
    const Z = Math.min(
      S * 1.3 * (o.k || 1),
      w * (w < h * 0.9 ? 0.35 : 0.25) * (o.kw || 1),
      h * 0.37 * (o.kh || 1),
    );
    const ga = sm(a * 1.6),
      gr = sm(a * 1.25);
    const cx = w - Math.max(30, g * 0.8) - Z * (o.r || 1),
      cy0 = O.cy + (1 - gr) * Z * (o.rise == null ? 0.3 : o.rise) - d * S * 0.12;
    // slide the art up or down (softly) to keep its box clear of the titles
    const bx = o.box || [-1, -0.8, 1, 0.8],
      rs = (O.L && O.L.rs) || [],
      own = (O.it && O.it.rs) || [],
      dy0 = o.dy || 0;
    let sw = 0,
      sd = 0;
    for (let k = -12; k <= 12; k++) {
      const dy = dy0 + k * 0.06,
        y0 = cy0 + (dy + bx[1]) * Z,
        y1 = cy0 + (dy + bx[3]) * Z,
        x0 = cx + bx[0] * Z,
        x1 = cx + bx[2] * Z;
      let ov = 0;
      for (const q of rs) {
        const ox = Math.min(x1, q.x + q.w + 8) - Math.max(x0, q.x - 8),
          oy = Math.min(y1, q.y + q.h + 8) - Math.max(y0, q.y - 8);
        if (ox > 0 && oy > 0) ov += ox * oy * (own.includes(q) ? 3 : 1);
      }
      const cost =
          (ov / (Z * Z)) * 3 +
          Math.abs(k * 0.06) * 0.8 +
          (y0 < 14 ? ((14 - y0) / Z) * 3 : 0) +
          (y1 > h - 14 ? ((y1 - h + 14) / Z) * 3 : 0),
        wgt = Math.exp(-cost / 0.08);
      sw += wgt;
      sd += wgt * dy;
    }
    let cy = cy0 + (sw > 0 ? sd / sw : dy0) * Z;
    if (o.under != null && own[1]) {
      const mb = own[1].y + own[1].h,
        tr = Math.max(own[0].x + own[0].w, own[1].x + own[1].w);
      if (tr > cx + bx[0] * Z) cy = mb + (o.under - bx[1]) * Z + (1 - gr) * Z * 0.2;
    }
    return mkPen(c, O, cx, cy, Z, ga, gr, d);
  }
  function mkPen(c, O, cx, cy, Z, ga, gr, d) {
    const { p, a, ok, sc } = O;
    const lw = Math.max(0.45, 0.8 * sc),
      B = {},
      G = (k) => B[k] || (B[k] = new Path2D());
    const X = (u) => cx + u * Z,
      Y = (v) => cy + v * Z,
      okU = (u, v, r = 0) => ok(X(u), Y(v), r * Z);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const pen = {
      c,
      O,
      Z,
      cx,
      cy,
      ga,
      gr,
      d,
      p,
      a,
      lw,
      sc,
      X,
      Y,
      okU,
      sub(u, v, s) {
        return mkPen(c, O, X(u), Y(v), Z * s, ga, gr, d);
      },
      L(k, u0, v0, u1, v1) {
        seg(G(k), X(u0), Y(v0), X(u1), Y(v1), ok, 0, 5);
      },
      PL(k, pts, close) {
        const n = pts.length;
        for (let j = 0; j < (close ? n : n - 1); j++) {
          const A = pts[j],
            B2 = pts[(j + 1) % n];
          seg(G(k), X(A[0]), Y(A[1]), X(B2[0]), Y(B2[1]), ok, 0, 5);
        }
      },
      E(k, u, v, ru, rv, a0 = 0, a1 = TAU, rot = 0) {
        const n = Math.max(8, Math.ceil((Math.abs(a1 - a0) * Math.max(ru, rv) * Z) / 3.5)),
          cr = Math.cos(rot),
          sr = Math.sin(rot);
        trace(
          G(k),
          n,
          (t) => {
            const an = a0 + (a1 - a0) * t,
              x = Math.cos(an) * ru,
              y = Math.sin(an) * rv;
            return [X(u + x * cr - y * sr), Y(v + x * sr + y * cr)];
          },
          ok,
          0,
        );
      },
      C(k, n, f) {
        trace(
          G(k),
          n,
          (t) => {
            const q = f(t);
            return q && [X(q[0]), Y(q[1])];
          },
          ok,
          0,
        );
      },
      H(k, pts, stp, ang, ph = 0) {
        hatchPx(
          G(k),
          pts.map((q) => [X(q[0]), Y(q[1])]),
          Math.max(2.3 * sc, stp * Z),
          ang,
          ok,
          ph,
        );
      },
      DOT(k, u, v, r) {
        const x = X(u),
          y = Y(v),
          rr = Math.max(0.6, r * Z);
        if (ok(x, y, rr)) {
          const P = G(k);
          P.moveTo(x + rr, y);
          P.arc(x, y, rr, 0, TAU);
        }
      },
      DOTpx(k, u, v, rp) {
        const x = X(u),
          y = Y(v);
        if (ok(x, y, rp)) {
          const P = G(k);
          P.moveTo(x + rp, y);
          P.arc(x, y, rp, 0, TAU);
        }
      },
      S(k, col, m = 1, al = 1, dash) {
        const P = B[k];
        if (!P) return;
        if (dash) c.setLineDash(dash.map((q) => q * sc));
        c.globalAlpha = ga * al;
        c.strokeStyle = col;
        c.lineWidth = lw * m;
        c.stroke(P);
        if (dash) c.setLineDash([]);
        delete B[k];
      },
      FL(k, col, al = 1) {
        const P = B[k];
        if (!P) return;
        c.globalAlpha = ga * al;
        c.fillStyle = col;
        c.fill(P);
        delete B[k];
      },
      F(pts, col, al = 1) {
        let x = 0,
          y = 0,
          r = 0;
        for (const q of pts) {
          x += q[0];
          y += q[1];
        }
        x /= pts.length;
        y /= pts.length;
        for (const q of pts) r = Math.max(r, Math.hypot(q[0] - x, q[1] - y));
        if (!ok(X(x), Y(y), r * Z * 0.55)) return;
        c.beginPath();
        pts.forEach((q, j) => (j ? c.lineTo(X(q[0]), Y(q[1])) : c.moveTo(X(q[0]), Y(q[1]))));
        c.closePath();
        c.globalAlpha = ga * al;
        c.fillStyle = col;
        c.fill();
      },
      KO(pts, al = 1) {
        this.F(pts, O.paper, al);
      },
      FC(u, v, r, col, al = 1) {
        const x = X(u),
          y = Y(v),
          rr = r * Z;
        if (!ok(x, y, rr * 0.7)) return;
        c.beginPath();
        c.arc(x, y, rr, 0, TAU);
        c.globalAlpha = ga * al;
        c.fillStyle = col;
        c.fill();
      },
      T(s, u, v, px, col, al = 1, align = 'center', font) {
        const fs = Math.max(6.5, px * Z);
        c.font = font ? font.replace('#', fs) : `${fs}px ${MONO}`;
        const tw = c.measureText(s).width,
          x = X(u),
          y = Y(v),
          x0 = align == 'center' ? x - tw / 2 : align == 'right' ? x - tw : x;
        if (
          !ok(x0, y - fs * 0.35, fs * 0.4) ||
          !ok(x0 + tw, y - fs * 0.35, fs * 0.4) ||
          !ok(x0 + tw / 2, y - fs * 0.35, fs * 0.4)
        )
          return;
        c.globalAlpha = ga * al;
        c.fillStyle = col;
        c.textAlign = align;
        c.textBaseline = 'alphabetic';
        c.fillText(s, x, y);
        c.textAlign = 'left';
      },
    };
    return pen;
  }
  const rectP = (u0, v0, u1, v1) => [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ];
  const xf = (pts, u, v, s, fx = 1) => pts.map((q) => [u + q[0] * s * fx, v + q[1] * s]);
  /* ================= LOOKING FOR ALICE ================= */
  // Two banks: the April walk, each on a different bank of the river, meeting at a footbridge; then her room of books and half-finished canvases.
  function banks(c, O) {
    if (O.a < 0.01) return;
    const P = stage(c, O, { dy: 0.06, box: [-1.05, -0.9, 1, 0.5] }),
      { p, ga } = P;
    const rc = (t) => [-1.08 + 2.1 * t, 0.1 + 0.34 * Math.sin(t * 4.2 - 0.9) - 0.22 * t],
      hw = (t) => 0.065 + 0.03 * t;
    const nrm = (t) => {
      const A = rc(t - 0.002),
        B = rc(t + 0.002),
        dx = B[0] - A[0],
        dy = B[1] - A[1],
        l = Math.hypot(dx, dy);
      return [-dy / l, dx / l, dx / l, dy / l];
    };
    const off = (t, s) => {
      const q = rc(t),
        n = nrm(t);
      return [q[0] + n[0] * s, q[1] + n[1] * s];
    };
    // banks + water
    P.C('bank', 90, (t) => off(t, hw(t)));
    P.C('bank', 90, (t) => off(t, -hw(t)));
    for (let j = 0; j < 46; j++) {
      const t = fr(j / 46 + p * 0.03),
        s = (R(j, 3) - 0.5) * hw(t) * 1.5,
        q = off(t, s),
        n = nrm(t),
        l = 0.025 + 0.02 * R(j, 4);
      P.L('water', q[0] - n[2] * l, q[1] - n[3] * l, q[0] + n[2] * l, q[1] + n[3] * l);
    }
    for (let j = 0; j < 26; j++) {
      const t = R(j, 7),
        sd = R(j, 8) < 0.5 ? 1 : -1,
        q = off(t, sd * (hw(t) + 0.035 + 0.03 * R(j, 9)));
      if (Math.abs(t - 0.62) < 0.06) continue;
      for (let k = -1; k <= 1; k++) P.L('reed', q[0], q[1], q[0] + k * 0.012, q[1] - 0.035 - 0.015 * R(j, k + 11));
    }
    for (const [t, sd, hgt] of [
      [0.13, -1, 0.26],
      [0.3, 1, 0.22],
      [0.82, 1, 0.3],
      [0.93, -1, 0.2],
    ]) {
      const q = off(t, sd * (hw(t) + 0.1)),
        x = q[0],
        y = q[1];
      P.L('tree', x, y, x, y - hgt * 0.35);
      const ph = [
        [x, y - hgt * 0.25],
        [x - 0.05, y - hgt * 0.5],
        [x - 0.035, y - hgt * 0.85],
        [x, y - hgt],
        [x + 0.035, y - hgt * 0.85],
        [x + 0.05, y - hgt * 0.5],
      ];
      P.KO(ph);
      P.PL('tree', ph, 1);
      P.H('treeh', ph, 0.013, 0.6 + t);
    }
    P.S('water', O.ink2, 0.8, 0.55);
    P.S('reed', O.ink2, 0.8, 0.7);
    P.S('treeh', O.ink2, 0.7, 0.7);
    P.S('tree', O.ink, 0.9);
    P.S('bank', O.ink, 1.1);
    // footbridge
    const tb = 0.6,
      b0 = off(tb, -hw(tb) - 0.05),
      b1 = off(tb, hw(tb) + 0.05),
      nb = nrm(tb),
      rl = 0.022;
    for (const s of [-1, 1]) {
      P.L('br', b0[0] + nb[2] * rl * s, b0[1] + nb[3] * rl * s, b1[0] + nb[2] * rl * s, b1[1] + nb[3] * rl * s);
    }
    for (let k = 0; k <= 6; k++) {
      const t = k / 6,
        x = lerp(b0[0], b1[0], t),
        y = lerp(b0[1], b1[1], t);
      P.L('br', x - nb[2] * rl, y - nb[3] * rl, x + nb[2] * rl, y + nb[3] * rl);
    }
    P.C('br', 20, (t) => {
      const x = lerp(b0[0], b1[0], t),
        y = lerp(b0[1], b1[1], t) + Math.sin(t * PI) * 0.03;
      return [x + nb[2] * rl * 1.6, y + nb[3] * rl * 1.6];
    });
    P.KO([
      [b0[0] - nb[2] * rl, b0[1] - nb[3] * rl],
      [b1[0] - nb[2] * rl, b1[1] - nb[3] * rl],
      [b1[0] + nb[2] * rl, b1[1] + nb[3] * rl],
      [b0[0] + nb[2] * rl, b0[1] + nb[3] * rl],
    ]);
    P.S('br', O.ink, 1);
    // the house with her lit window
    const hx0 = 0.42,
      hx1 = 0.98,
      wt = -0.66,
      wb = -0.28,
      pk = -0.9;
    P.KO([
      [hx0, wb],
      [hx0, wt],
      [(hx0 + hx1) / 2, pk],
      [hx1, wt],
      [hx1, wb],
    ]);
    P.PL(
      'house',
      [
        [hx0, wb],
        [hx0, wt],
        [(hx0 + hx1) / 2, pk],
        [hx1, wt],
        [hx1, wb],
      ],
      1,
    );
    P.L('house', hx0 - 0.03, wt + 0.02, (hx0 + hx1) / 2, pk - 0.02);
    P.L('house', (hx0 + hx1) / 2, pk - 0.02, hx1 + 0.03, wt + 0.02);
    P.H(
      'hatch',
      [
        [hx0, wt],
        [(hx0 + hx1) / 2, pk],
        [hx1, wt],
      ],
      0.022,
      0.9,
    );
    P.PL('house', rectP(0.86, -0.86, 0.91, -0.74), 0);
    const wx0 = 0.58,
      wx1 = 0.93,
      wy0 = -0.6,
      wy1 = -0.34;
    P.F(rectP(wx0, wy0, wx1, wy1), O.acc2, 0.35);
    // books on a shelf, an easel with a half-finished canvas
    for (let k = 0; k < 11; k++) {
      const x = wx0 + 0.015 + k * 0.014,
        ht = 0.06 + 0.03 * R(k, 21);
      P.L('in', x, wy1 - 0.005, x, wy1 - 0.005 - ht);
      if (k % 3 == 0) P.L('in', x + 0.004, wy1 - 0.005 - ht, x + 0.011, wy1 - 0.005 - ht);
    }
    for (let k = 0; k < 10; k++) {
      const x = wx0 + 0.015 + k * 0.015,
        ht = 0.045 + 0.025 * R(k, 22);
      P.L('in', x, wy0 + 0.11, x, wy0 + 0.11 - ht);
    }
    P.L('in', wx0 + 0.008, wy1 - 0.005, wx0 + 0.17, wy1 - 0.005);
    P.L('in', wx0 + 0.008, wy0 + 0.11, wx0 + 0.17, wy0 + 0.11);
    const ex = 0.84;
    P.L('in', ex, wy0 + 0.03, ex - 0.04, wy1);
    P.L('in', ex, wy0 + 0.03, ex + 0.035, wy1);
    P.L('in', ex, wy0 + 0.03, ex, wy1);
    const cv = [
      [ex - 0.045, wy0 + 0.03],
      [ex + 0.04, wy0 + 0.035],
      [ex + 0.038, wy0 + 0.12],
      [ex - 0.047, wy0 + 0.115],
    ];
    P.KO(cv);
    P.PL('in', cv, 1);
    P.H('paint', [cv[0], [ex, wy0 + 0.032], [ex - 0.002, wy0 + 0.117], cv[3]], 0.012, -0.7);
    P.PL('house', rectP(wx0, wy0, wx1, wy1), 1);
    P.L('house', (wx0 + wx1) / 2 + 0.005, wy0, (wx0 + wx1) / 2 + 0.005, wy0 + 0.07);
    P.PL('house', rectP(0.47, -0.44, 0.54, wb), 0);
    for (let k = 0; k < 9; k++) {
      const an = -PI / 2 + (k - 4) * 0.3,
        r0 = 0.15,
        r1 = 0.15 + 0.04 * (k % 2 ? 1 : 1.6) * P.gr;
      const mx = (wx0 + wx1) / 2,
        my = (wy0 + wy1) / 2;
      P.L(
        'ray',
        mx + Math.cos(an + PI) * r0,
        my + Math.sin(an + PI) * r0 * 0.9,
        mx + Math.cos(an + PI) * r1,
        my + Math.sin(an + PI) * r1 * 0.9,
      );
    }
    P.S('hatch', O.ink2, 0.7, 0.8);
    P.S('in', O.ink, 0.8);
    P.S('paint', O.acc, 0.9);
    P.S('house', O.ink, 1.1);
    P.S('ray', O.acc, 0.9, 0.6);
    // two trails of footsteps, one on each bank, meeting on the bridge, then walking on together
    const prog = sm(O.a * 1.5),
      fp = (k, u, v, an, sd) => {
        const ca = Math.cos(an),
          sa = Math.sin(an),
          s = sd * 0.011;
        P.E(k, u - sa * s, v + ca * s, 0.011, 0.0055, 0, TAU, an);
      };
    const N = 22;
    for (const sd of [-1, 1]) {
      const k = sd < 0 ? 'fa' : 'fb';
      for (let j = 0; j < N; j++) {
        if (j / N > prog * 1.15) break;
        const t = 0.02 + ((tb - 0.06) * j) / N,
          n = nrm(t),
          q = off(t, sd * (hw(t) + 0.055));
        fp(k, q[0], q[1], Math.atan2(n[3], n[2]), j % 2 ? 1 : -1);
      }
    }
    const join = [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2],
      door = [0.505, wb + 0.02];
    if (prog > 0.8) {
      const f = sm((prog - 0.8) / 0.2);
      for (const sd of [-1, 1]) {
        const st0 = sd < 0 ? b0 : b1,
          k = sd < 0 ? 'fa' : 'fb';
        for (let j = 0; j < 4; j++) {
          const t = (j + 0.5) / 4,
            u = lerp(st0[0], join[0], t),
            v = lerp(st0[1], join[1], t);
          fp(k, u, v, Math.atan2(join[1] - st0[1], join[0] - st0[0]), j % 2 ? 1 : -1);
        }
        const n2 = 7,
          ang = Math.atan2(door[1] - join[1], door[0] - join[0]);
        for (let j = 0; j < n2 * f; j++) {
          const t = (j + 0.5) / n2,
            u = lerp(join[0], door[0], t) - Math.sin(ang) * 0.025 * sd,
            v = lerp(join[1], door[1], t) + Math.cos(ang) * 0.025 * sd + Math.sin(t * PI) * -0.04;
          fp(k, u, v, ang, j % 2 ? 1 : -1);
        }
      }
    }
    P.S('fa', O.ink, 0.9);
    P.S('fb', O.acc, 1);
  }
  // A thousand people: a field of ~660 people, sampled in narrowing rings; one of them bends the grid like a gravity well.
  function thousand(c, O) {
    if (O.a < 0.01) return;
    const P = stage(c, O, { dy: 0.02, box: [-1, -0.84, 1, 0.84] }),
      { p, gr } = P;
    const Tu = 0.42,
      Tv = -0.04,
      W = (u, v) => {
        const dx = u - Tu,
          dy = v - Tv,
          k = 0.42 * Math.exp(-(dx * dx + dy * dy) / 0.06) * gr;
        return [u - dx * k, v - dy * k];
      };
    const M = (u, v) => (u / 1.02) ** 2 + (v / 0.84) ** 2 < 1,
      Wm = (u, v) => (M(u, v) ? W(u, v) : null);
    for (let j = 0; j <= 20; j++) {
      const u = -1 + j * 0.1;
      P.C('grid', 40, (t) => Wm(u, -0.84 + 1.68 * t));
    }
    for (let j = 0; j <= 16; j++) {
      const v = -0.8 + j * 0.1;
      P.C('grid', 50, (t) => Wm(-1.02 + 2.04 * t, v));
    }
    P.S('grid', O.ink2, 0.6, 0.32);
    const sh = sm(O.a * 1.4),
      rp = Math.max(0.9, 1.15 * P.sc);
    let n = 0;
    for (let a = 0; a < 29; a++)
      for (let b = 0; b < 23; b++) {
        n++;
        if (R(n, 9) > sh) continue;
        const u = -1 + a * 0.0714 + (R(n, 1) - 0.5) * 0.05,
          v = -0.79 + b * 0.0714 + (R(n, 2) - 0.5) * 0.05;
        if (!M(u, v)) continue;
        const q = W(u, v);
        if (Math.hypot(q[0] - Tu, q[1] - Tv) < 0.04) continue;
        P.DOTpx(R(n, 5) < 0.85 ? 'd' : 'd2', q[0], q[1], rp);
      }
    P.FL('d', O.ink, 0.6);
    P.FL('d2', O.ink2, 0.45);
    // narrowing samples
    const RS = [
        [0.82, '~1,000'],
        [0.5, '100'],
        [0.27, '10'],
        [0.11, '1'],
      ],
      s0 = [-0.22, 0.1];
    RS.forEach(([r, lab], k) => {
      const f = sm((O.a - 0.3 - k * 0.13) / 0.25);
      if (f < 0.01) return;
      const t = k / 3,
        u = lerp(s0[0], Tu, Math.sqrt(t)),
        v = lerp(s0[1], Tv, Math.sqrt(t));
      P.E('ring' + k, u, v, r, r * 0.82, -PI / 2, -PI / 2 + TAU * f);
      P.S('ring' + k, k == 3 ? O.acc : O.ink, k == 3 ? 1.3 : 1, 0.9, [3, 4]);
      P.T(lab, u + r * 0.72, v - r * 0.62, 0.05, k == 3 ? O.acc : O.ink2, f);
    });
    // words pulled into orbit
    for (let j = 0; j < 18; j++) {
      const f = fr(j / 18 - p * 0.12),
        r = 0.05 + 0.42 * f,
        an = j * 2.4 + f * 5 - p * 0.8,
        u = Tu + Math.cos(an) * r,
        v = Tv + Math.sin(an) * r * 0.8,
        ta = an + PI / 2 + 0.35,
        l = 0.012 + 0.016 * f;
      P.L('w', u - Math.cos(ta) * l, v - Math.sin(ta) * l * 0.8, u + Math.cos(ta) * l, v + Math.sin(ta) * l * 0.8);
    }
    P.S('w', O.ink, 1, 0.8);
    P.FC(Tu, Tv, 0.026, O.acc);
    P.E('halo', Tu, Tv, 0.045, 0.045);
    P.S('halo', O.acc, 0.9, 0.7);
    P.T('Alice', Tu, Tv + 0.1, 0.05, O.acc, sm((O.a - 0.7) / 0.3), 'center', `italic #px Georgia,serif`);
  }
  K.register('lookingforalice', { id: 'banks', label: 'Two banks', draw: banks });
  K.register('lookingforalice', { id: 'thousand', label: 'A thousand people', draw: thousand });
  /* ================= THE HAVES AND THE HAVE-YACHTS ================= */
  // a side-profile yacht glyph at stern (u0,v0 = waterline at stern), length L
  function hullG(P, k, u0, v0, L, det) {
    const H = L * 0.1;
    const hull = [
      [u0 - L * 0.01, v0 - H * 1.05],
      [u0 + L, v0 - H * 1.4],
      [u0 + L * 0.86, v0],
      [u0 + L * 0.02, v0],
    ];
    const d1 = [
      [u0 + L * 0.08, v0 - H * 1.08],
      [u0 + L * 0.08, v0 - H * 1.9],
      [u0 + L * 0.66, v0 - H * 1.9],
      [u0 + L * 0.76, v0 - H * 1.25],
    ];
    const d2 = [
      [u0 + L * 0.17, v0 - H * 1.9],
      [u0 + L * 0.17, v0 - H * 2.6],
      [u0 + L * 0.52, v0 - H * 2.6],
      [u0 + L * 0.6, v0 - H * 1.9],
    ];
    return {
      hull,
      d1,
      d2,
      draw() {
        P.KO(hull);
        P.KO(d1);
        P.KO(d2);
        P.PL(k, hull, 1);
        P.PL(k, d1, 1);
        P.PL(k, d2, 1);
        if (det) {
          P.L(k, u0 + L * 0.02, v0 - H * 0.45, u0 + L * 0.9, v0 - H * 0.6);
        }
      },
    };
  }
  // Gigayacht: helicopter on the pad (ski-room trips), stern garage open with a personal submarine, scale rule of super/mega/giga classes.
  function gigayacht(c, O) {
    if (O.a < 0.01) return;
    const P = stage(c, O, { dy: 0.12, kh: 1.05, box: [-1, -0.35, 1, 0.5] }),
      { p, ga, gr } = P;
    const bob = Math.sin(p * 2.1) * 0.008,
      wl = 0.14 + bob;
    // water
    for (let j = 0; j < 22; j++) {
      const v = wl + 0.02 + j * 0.016,
        ph = fr(p * 0.07 + R(j, 1)),
        n = 3 + (j % 3);
      for (let k = 0; k < n; k++) {
        const u = -1.15 + 2.3 * fr(ph + k / n + R(j, k + 2) * 0.2),
          l = 0.05 + 0.1 * R(j, k + 5);
        if (v < wl + 0.06 && u > -1 && u < 0.9) continue;
        P.L('wat', u, v, u + l, v);
      }
    }
    for (let j = 0; j < 10; j++) {
      const v = wl + 0.015 + j * 0.012;
      P.C('refl', 40, (t) => {
        const u = -0.9 + 1.7 * t;
        return R(Math.floor(t * 30), j + 40) < 0.55 ? [u, v + Math.sin(t * 30 + p * 3 + j) * 0.002] : null;
      });
    }
    P.S('wat', O.ink2, 0.8, 0.6);
    P.S('refl', O.ink2, 0.7, 0.45);
    // hull
    const hull = [
      [-0.98, wl - 0.13],
      [1.02, wl - 0.2],
      [0.8, wl],
      [-0.95, wl],
    ];
    P.KO(hull);
    P.PL('h', hull, 1);
    P.L('acc', -0.97, wl - 0.07, 0.9, wl - 0.115);
    for (let k = 0; k < 26; k++) {
      const u = -0.86 + k * 0.058;
      if (u > -0.66 && u < -0.42) continue;
      P.E('h2', u, wl - 0.035, 0.008, 0.008);
    }
    // garage door open at the stern quarter, ramp lowered to the water
    P.F(
      [
        [-0.66, wl - 0.095],
        [-0.42, wl - 0.1],
        [-0.42, wl - 0.01],
        [-0.66, wl - 0.01],
      ],
      O.ink,
      0.85,
    );
    P.PL(
      'h',
      [
        [-0.66, wl - 0.01],
        [-0.42, wl - 0.01],
        [-0.38, wl + 0.04],
        [-0.7, wl + 0.04],
      ],
      1,
    );
    // decks stepping back
    const D = [
      [
        [-0.84, wl - 0.13],
        [-0.84, wl - 0.23],
        [0.55, wl - 0.23],
        [0.72, wl - 0.17],
      ],
      [
        [-0.72, wl - 0.23],
        [-0.72, wl - 0.32],
        [0.4, wl - 0.32],
        [0.55, wl - 0.23],
      ],
      [
        [-0.56, wl - 0.32],
        [-0.56, wl - 0.41],
        [0.24, wl - 0.41],
        [0.37, wl - 0.32],
      ],
      [
        [-0.36, wl - 0.41],
        [-0.36, wl - 0.48],
        [0.08, wl - 0.48],
        [0.19, wl - 0.41],
      ],
    ];
    for (const q of D) {
      P.KO(q);
    }
    for (const q of D) P.PL('h', q, 1);
    D.forEach((q, k) => {
      const t0 = q[1][1] + 0.025,
        t1 = q[0][1] - 0.022,
        u0 = q[0][0] + 0.03,
        u1 = q[3][0] - 0.06 - (k == 0 ? 0.04 : 0);
      P.F(
        [
          [u0, t0],
          [u1 + 0.04, t0],
          [u1, t1],
          [u0, t1],
        ],
        O.ink,
        0.18,
      );
      P.PL(
        'h2',
        [
          [u0, t0],
          [u1 + 0.04, t0],
          [u1, t1],
          [u0, t1],
        ],
        1,
      );
      for (let u = u0 + 0.05; u < u1; u += 0.05) P.L('h2', u, t0, u, t1);
    });
    // radar arch
    P.PL(
      'h',
      [
        [-0.22, wl - 0.48],
        [-0.16, wl - 0.6],
        [-0.04, wl - 0.6],
        [0.02, wl - 0.48],
      ],
      0,
    );
    P.L('h', -0.1, wl - 0.6, -0.1, wl - 0.68);
    P.L('h', -0.17, wl - 0.66, -0.03, wl - 0.66);
    P.E('h', -0.1, wl - 0.7, 0.018, 0.01);
    // pool on the aft deck
    P.PL('h2', rectP(-0.83, wl - 0.25, -0.74, wl - 0.23), 1);
    P.C('acc', 12, (t) => [-0.825 + 0.08 * t, wl - 0.245 + Math.sin(t * 12 + p * 4) * 0.002]);
    P.PL(
      'h2',
      [
        [-0.76, wl - 0.23],
        [-0.76, wl - 0.27],
        [-0.745, wl - 0.27],
      ],
      0,
    );
    // helipad on the foredeck with a helicopter
    P.PL(
      'h',
      [
        [0.66, wl - 0.205],
        [0.98, wl - 0.235],
      ],
      0,
    );
    P.L('h', 0.72, wl - 0.21, 0.74, wl - 0.17);
    P.L('h', 0.92, wl - 0.23, 0.9, wl - 0.19);
    const hx = 0.83,
      hy = wl - 0.275,
      ra = Math.sin(p * 1.5) * 0.04;
    const body = [];
    for (let k = 0; k < 20; k++) {
      const an = (k / 20) * TAU;
      body.push([
        hx + Math.cos(an) * 0.075,
        hy + Math.sin(an) * 0.032 - (Math.cos(an) > 0 ? (Math.sin(an) < 0 ? 0.01 : 0) : 0),
      ]);
    }
    P.KO(body);
    P.PL('h', body, 1);
    P.PL(
      'h',
      [
        [hx - 0.07, hy - 0.005],
        [hx - 0.2, hy - 0.02],
        [hx - 0.22, hy - 0.06],
        [hx - 0.2, hy - 0.005],
      ],
      0,
    );
    P.L('h', hx - 0.06, hy + 0.005, hx - 0.2, hy - 0.005);
    P.E('acc', hx + 0.035, hy - 0.004, 0.03, 0.02, -PI / 2, PI / 3);
    P.L('h', hx, hy - 0.032, hx, hy - 0.05);
    P.L('h', hx - 0.15 * Math.cos(ra), hy - 0.05 - ra * 0.15, hx + 0.15 * Math.cos(ra), hy - 0.05 + ra * 0.15);
    P.L('h', hx - 0.05, hy + 0.045, hx + 0.06, hy + 0.042);
    P.L('h', hx - 0.03, hy + 0.03, hx - 0.03, hy + 0.045);
    P.L('h', hx + 0.04, hy + 0.03, hx + 0.04, hy + 0.044);
    // personal submarine at the surface by the garage
    const sx = -0.55 + (1 - gr) * 0.15,
      sy = wl + 0.05,
      sub = [];
    for (let k = 0; k < 22; k++) {
      const an = (k / 22) * TAU;
      sub.push([sx + Math.cos(an) * 0.11, sy + Math.sin(an) * 0.034]);
    }
    P.KO(sub);
    P.PL('h', sub, 1);
    P.E('h', sx + 0.01, sy - 0.03, 0.04, 0.035, PI, TAU);
    for (let k = -1; k <= 1; k++) P.E('h2', sx + k * 0.045, sy, 0.01, 0.01);
    P.PL(
      'h2',
      [
        [sx - 0.11, sy],
        [sx - 0.14, sy - 0.025],
        [sx - 0.14, sy + 0.025],
      ],
      1,
    );
    P.H(
      'h3',
      sub.filter((q) => q[1] > sy + 0.005),
      0.008,
      0,
    );
    // dinghy for scale
    const dx = 0.62,
      dy = wl + 0.17,
      dg = [
        [dx - 0.07, dy - 0.015],
        [dx + 0.07, dy - 0.02],
        [dx + 0.045, dy + 0.01],
        [dx - 0.055, dy + 0.008],
      ];
    P.KO(dg);
    P.PL('h', dg, 1);
    P.L('h2', dx - 0.02, dy - 0.04, dx + 0.03, dy + 0.03);
    P.S('h3', O.ink2, 0.7, 0.8);
    P.S('h2', O.ink, 0.7, 0.9);
    P.S('h', O.ink, 1.05);
    P.S('acc', O.acc, 1.3);
    // scale rule: 400 ft hull; class thresholds 98, 230, 295 ft
    const ry = wl + 0.34,
      u0 = -0.97,
      uL = 1.0,
      ft = (f) => u0 + ((uL - u0) * f) / 400;
    for (let f = 0; f < 400; f += 50) {
      if ((f / 50) % 2 == 0) P.F(rectP(ft(f), ry, ft(f + 50), ry + 0.014), O.ink, 0.75);
      P.PL('rule', rectP(ft(f), ry, ft(f + 50), ry + 0.014), 1);
    }
    for (const [f, lab] of [
      [98, "98' SUPER"],
      [230, "230' MEGA"],
      [295, "295' GIGA"],
    ]) {
      const u = ft(f);
      P.L('ra', u, ry - 0.035, u, ry + 0.03);
      P.T(lab, u, ry + 0.075, 0.042, O.acc, sm((O.a - 0.5) / 0.3));
    }
    P.T("400'", uL, ry - 0.02, 0.038, O.ink2, sm((O.a - 0.5) / 0.3), 'right');
    P.S('rule', O.ink, 0.7);
    P.S('ra', O.acc, 1.2);
  }
  // Length ladder: the size classes as hulls to one scale on one waterline, beside a football field; 5,400 superyachts vs 100 gigayachts.
  function ladder(c, O) {
    if (O.a < 0.01) return;
    const P = stage(c, O, { dy: 0.1, box: [-0.95, -0.6, 1, 0.55] }),
      { p } = P;
    const sc = 1.85 / 400,
      u0 = -0.92,
      wl = 0.08,
      rows = [
        [400, "~400'", 'THE BIGGEST'],
        [295, "295'", 'GIGA'],
        [230, "230'", 'MEGA'],
        [160, "160'", 'AVERAGE'],
        [98, "98'", 'SUPER'],
      ];
    const sh = sm(O.a * 1.4);
    for (let j = 0; j < 14; j++) {
      const v = wl + 0.02 + j * 0.018;
      P.C('w', 50, (t) => {
        const u = -1.05 + 2.1 * t;
        return R(Math.floor(t * 26 + p * 2), j) < 0.55 ? [u, v + Math.sin(t * 22 + p * 2 + j) * 0.003] : null;
      });
    }
    P.S('w', O.ink2, 0.8, 0.5);
    rows.forEach(([f, len, lab], k) => {
      const ap = sm(sh * 2 - k * 0.22),
        L = f * sc;
      if (ap < 0.01) return;
      const lift = (1 - ap) * 0.15;
      const g = hullG(P, 'r' + k, u0, wl + lift, L, 1);
      g.draw();
      const big = k == 0;
      P.H('rh' + k, [...g.hull], big ? 0.016 : 0.03 - k * 0.003, 0.5 + k * 0.3);
      P.S('rh' + k, big ? O.acc : O.ink2, 0.7, ap * 0.75);
      P.S('r' + k, big ? O.acc : O.ink, big ? 1.2 : 1, ap);
      const bu = u0 + L,
        tv = -0.26 - k * 0.075;
      P.L('t' + k, bu, wl - L * 0.14 - 0.01, bu, tv + 0.012);
      P.S('t' + k, big ? O.acc : O.ink2, 0.8, ap, [2, 3]);
      P.T(len, bu, tv, 0.048, big ? O.acc : O.ink, ap);
      P.T(lab, bu, tv - 0.055, 0.034, big ? O.acc : O.ink2, ap);
    });
    const fv = 0.38,
      fh = 0.11,
      f0 = u0,
      f1 = u0 + 360 * sc,
      fa = sm((O.a - 0.55) / 0.35);
    if (fa > 0.01) {
      P.PL('fld', rectP(f0, fv, f1, fv + fh), 1);
      P.H('ez', rectP(f0, fv, f0 + 30 * sc, fv + fh), 0.012, 0.8);
      P.H('ez', rectP(f1 - 30 * sc, fv, f1, fv + fh), 0.012, 0.8);
      for (let y = 1; y < 10; y++) {
        const u = f0 + (30 + y * 30) * sc;
        P.L('yl', u, fv, u, fv + fh);
      }
      P.S('ez', O.ink2, 0.7, fa);
      P.S('yl', O.ink2, 0.7, fa);
      P.S('fld', O.ink, 1, fa);
      P.T("FOOTBALL FIELD 360'", (f0 + f1) / 2, fv + fh + 0.06, 0.04, O.ink2, fa);
    }
    P.T('5,400 SUPERYACHTS · 100 GIGAYACHTS', (f0 + f1) / 2, fv - 0.04, 0.038, O.ink2, sm((O.a - 0.6) / 0.3));
  }
  // Crew and guests: a cutaway deck plan; a dozen guests above, up to fifty crew bunked below.
  function crew(c, O) {
    if (O.a < 0.01) return;
    const P = stage(c, O, { dy: 0.06, box: [-0.95, -0.5, 1, 0.6] }),
      { p } = P;
    const hull = [
      [-0.95, -0.08],
      [0.98, -0.16],
      [0.72, 0.36],
      [-0.9, 0.36],
    ];
    P.KO(hull);
    P.PL('h', hull, 1);
    const sup = [
        [-0.8, -0.08],
        [-0.8, -0.34],
        [0.45, -0.34],
        [0.62, -0.08],
      ],
      top = [
        [-0.55, -0.34],
        [-0.55, -0.5],
        [0.15, -0.5],
        [0.3, -0.34],
      ];
    P.KO(sup);
    P.KO(top);
    P.PL('h', sup, 1);
    P.PL('h', top, 1);
    // decks
    P.L('h', -0.93, 0.1, 0.86, 0.1);
    P.L('h', -0.93, -0.09, 0.92, -0.13);
    P.L('h', -0.8, -0.21, 0.53, -0.21);
    // engine room hatching under the crew deck
    P.H(
      'hh',
      [
        [-0.9, 0.27],
        [0.77, 0.27],
        [0.72, 0.36],
        [-0.9, 0.36],
      ],
      0.016,
      0.8,
    );
    P.L('h', -0.9, 0.27, 0.77, 0.27);
    // guest cabins on the main deck: 6 cabins x 2 guests
    const ga2 = sm((O.a - 0.25) / 0.35);
    for (let k = 0; k <= 6; k++) {
      const u = -0.72 + k * 0.2;
      P.L('h2', u, -0.21, u, -0.09);
    }
    for (let k = 0; k < 6; k++) {
      const u = -0.62 + k * 0.2;
      P.PL('h2', rectP(u - 0.07, -0.14, u + 0.07, -0.1), 1);
      if (ga2 > k / 6)
        for (const e of [-0.035, 0.035]) {
          P.FC(u + e, -0.178, 0.012, O.acc);
          P.L('gp', u + e, -0.165, u + e, -0.14);
          P.L('gp', u + e - 0.012, -0.158, u + e + 0.012, -0.158);
        }
    }
    // owner's deck and helipad
    P.PL('h2', rectP(-0.7, -0.31, 0.3, -0.24), 1);
    P.L('h2', -0.2, -0.31, -0.2, -0.24);
    P.L('h', 0.58, -0.17, 0.92, -0.2);
    P.E('h2', 0.76, -0.205, 0.08, 0.012);
    P.T('H', 0.76, -0.215, 0.035, O.ink2, 1);
    // crew deck: 25 bunks x 2 tiers
    const ca = sm((O.a - 0.35) / 0.45);
    let n = 0;
    for (let tier = 0; tier < 2; tier++)
      for (let k = 0; k < 25; k++) {
        const u = -0.86 + k * 0.064,
          v0 = -0.07 + tier * 0.085;
        P.PL('bk', rectP(u, v0 + 0.01, u + 0.055, v0 + 0.075), 1);
        if (n++ / 50 < ca) {
          P.DOT('cd', u + 0.013, v0 + 0.05, 0.008);
          P.L('cb', u + 0.022, v0 + 0.055, u + 0.048, v0 + 0.055);
        }
      }
    for (let k = 0; k < 6; k++) P.L('bk', -0.86 + k * 0.32, 0.08, -0.86 + k * 0.32, 0.1);
    P.FL('cd', O.ink, 0.9);
    P.S('cb', O.ink, 1.6);
    P.S('gp', O.acc, 1.4);
    P.S('hh', O.ink2, 0.7, 0.7);
    P.S('bk', O.ink2, 0.7, 0.85);
    P.S('h2', O.ink, 0.8);
    P.S('h', O.ink, 1.1);
    // water
    for (let j = 0; j < 8; j++) {
      const v = 0.36 + j * 0.03;
      P.C('w', 50, (t) => {
        const u = -1.1 + 2.2 * t;
        return R(Math.floor(t * 24 + p * 2), j) < 0.6 ? [u, v + Math.sin(t * 20 + p * 2 + j) * 0.004] : null;
      });
    }
    P.S('w', O.ink2, 0.8, 0.55);
    P.T('12 GUESTS', 0.97, -0.4, 0.05, O.acc, ga2, 'right');
    P.T('UP TO 50 CREW', 0.97, 0.56, 0.05, O.ink, ca, 'right');
  }
  K.register('haveyachts', { id: 'gigayacht', label: 'Gigayacht', draw: gigayacht });
  K.register('haveyachts', { id: 'ladder', label: 'Length ladder', draw: ladder });
  K.register('haveyachts', { id: 'crew', label: 'Crew and guests', draw: crew });
  /* ================= NOTES ON NIGERIA ================= */
  const corrugated = (P, k, u0, v0, u1, v1, n) => {
    for (let j = 0; j <= n; j++) {
      const t = j / n;
      P.L(k, lerp(u0, u1, t), v0, lerp(u0, u1, t) + (v1 - v0) * 0.25, v1);
    }
  };
  // Stilt town: houses on stilts over the Lagos lagoon, dugout canoes, and behind them the long bridge with its police checkpoint.
  function stilts(c, O) {
    if (O.a < 0.01) return;
    const P = stage(c, O, { dy: 0.05, box: [-1, -0.6, 1, 0.62] }),
      { p, gr } = P;
    const bv = -0.4,
      hz = -0.3;
    // bridge on piers, stalled traffic, checkpoint hut and striped barrier
    P.C('br', 60, (t) => [-1.1 + 2.15 * t, bv - 0.012 * Math.sin(t * PI)]);
    P.C('br', 60, (t) => [-1.1 + 2.15 * t, bv + 0.022 - 0.012 * Math.sin(t * PI)]);
    for (let k = 0; k < 16; k++) {
      const u = -1.05 + k * 0.14,
        y = bv + 0.022 - 0.012 * Math.sin(((u + 1.1) / 2.15) * PI);
      P.L('br', u, y, u, hz);
      P.L('br', u + 0.02, y, u + 0.02, hz);
    }
    for (let k = 0; k < 14; k++) {
      if (R(k, 31) < 0.25) continue;
      const u = -1.02 + k * 0.075 + R(k, 32) * 0.02,
        y = bv - 0.012 * Math.sin(((u + 1.1) / 2.15) * PI);
      if (u > 0.3) continue;
      P.PL(
        'car',
        [
          [u, y],
          [u, y - 0.025],
          [u + 0.012, y - 0.04],
          [u + 0.04, y - 0.04],
          [u + 0.052, y - 0.025],
          [u + 0.052, y],
        ],
        0,
      );
    }
    const hu = 0.42,
      hy = bv - 0.012 * Math.sin(((hu + 1.1) / 2.15) * PI);
    P.KO(rectP(hu, hy - 0.075, hu + 0.06, hy));
    P.PL('br', rectP(hu, hy - 0.075, hu + 0.06, hy), 1);
    P.PL(
      'br',
      [
        [hu - 0.012, hy - 0.075],
        [hu + 0.03, hy - 0.1],
        [hu + 0.072, hy - 0.075],
      ],
      0,
    );
    P.PL('br', rectP(hu + 0.012, hy - 0.06, hu + 0.048, hy - 0.04), 1);
    const bl = 0.28 * gr;
    P.L('br', hu - 0.005, hy - 0.03, hu - 0.005 - bl, hy - 0.03);
    P.L('br', hu - 0.005, hy - 0.045, hu - 0.005 - bl, hy - 0.045);
    for (let k = 0; k < 5; k++) {
      const u0 = hu - 0.005 - (k * bl) / 5;
      if (k % 2 == 0) P.F(rectP(u0 - bl / 5, hy - 0.045, u0, hy - 0.03), O.acc, 1);
    }
    P.L('br', hu - bl - 0.01, hy - 0.05, hu - bl - 0.01, hy);
    P.S('car', O.ink2, 0.8);
    P.S('br', O.ink, 0.9);
    // lagoon
    for (let j = 0; j < 26; j++) {
      const v = hz + 0.02 + j * 0.034 * (1 + j * 0.03),
        n = 2 + Math.floor(j / 4);
      for (let k = 0; k < n; k++) {
        const u = -1.1 + 2.2 * fr(R(j, k) + p * 0.04 * (j % 2 ? 1 : -1)),
          l = 0.03 + 0.05 * R(j, k + 9) * (1 + j * 0.05);
        P.L('wat', u, v, u + l, v);
      }
    }
    P.S('wat', O.ink2, 0.8, 0.55);
    // houses on stilts
    const H = [
      [-0.78, -0.1, 0.24, 0.15],
      [-0.48, -0.13, 0.2, 0.13],
      [-0.2, -0.09, 0.22, 0.14],
      [0.12, 0.16, 0.3, 0.19],
      [0.5, 0.13, 0.28, 0.18],
      [0.84, 0.18, 0.26, 0.17],
    ];
    H.forEach(([u, vf, wd, ht], k) => {
      const vw = vf + 0.11 + (k > 2 ? 0.04 : 0),
        rise = (1 - sm(gr * 1.5 - k * 0.1)) * 0.1;
      const f = vf + rise;
      for (let s = 0; s < 4; s++) {
        const x = u - wd / 2 + 0.02 + (s * (wd - 0.04)) / 3;
        P.L('st', x, f, x, vw);
        for (let q = 0; q < 3; q++) P.L('rf', x, vw + 0.01 + q * 0.025, x, vw + 0.02 + q * 0.025);
      }
      P.L('st', u - wd / 2 - 0.03, f, u + wd / 2 + 0.03, f);
      const wall = rectP(u - wd / 2, f - ht, u + wd / 2, f),
        roof = [
          [u - wd / 2 - 0.025, f - ht + 0.005],
          [u - wd / 2 + 0.03, f - ht - 0.06],
          [u + wd / 2 + 0.04, f - ht - 0.05],
          [u + wd / 2 + 0.025, f - ht + 0.005],
        ];
      P.KO(wall);
      P.KO(roof);
      P.PL('hs', wall, 1);
      P.PL('hs', roof, 1);
      corrugated(P, 'cr', roof[0][0] + 0.01, roof[0][1], roof[3][0] - 0.02, roof[1][1], Math.round(wd * 40));
      for (let q = 0; q < 4; q++) {
        const v = f - ht + 0.02 + (q * ht) / 4.5;
        P.L('pl', u - wd / 2, v, u + wd / 2, v);
      }
      P.F(rectP(u - wd * 0.3, f - ht * 0.65, u - wd * 0.08, f), O.ink, 0.8);
      P.PL('hs', rectP(u + wd * 0.1, f - ht * 0.7, u + wd * 0.32, f - ht * 0.4), 1);
    });
    for (let k = 0; k < H.length - 1; k++) {
      const A = H[k],
        B = H[k + 1];
      if (Math.abs(A[1] - B[1]) > 0.1) continue;
      P.L('st', A[0] + A[2] / 2 + 0.03, A[1] + 0.005, B[0] - B[2] / 2 - 0.03, B[1] + 0.005);
    }
    P.S('rf', O.ink2, 0.7, 0.6);
    P.S('pl', O.ink2, 0.6, 0.5);
    P.S('cr', O.ink, 0.6, 0.8);
    P.S('st', O.ink, 0.9);
    P.S('hs', O.ink, 1);
    // dugout canoes
    for (const [cu, cv, cl2, sp, sd] of [
      [-0.35, 0.45, 0.36, 0.05, 1],
      [0.55, 0.56, 0.3, -0.04, 2],
    ]) {
      const u = cu + Math.sin(p * 0.5 + sd) * 0.06 + P.d * sp,
        hull = [];
      for (let k = 0; k <= 16; k++) {
        const t = k / 16;
        hull.push([u - cl2 / 2 + cl2 * t, cv + 0.02 * Math.sin(t * PI) - 0.008]);
      }
      hull.push([u + cl2 / 2 + 0.015, cv - 0.03]);
      const top = [[u - cl2 / 2 - 0.015, cv - 0.03], ...hull];
      P.KO(top);
      P.PL('cn', top, 1);
      P.L('cn', u - cl2 / 2, cv - 0.012, u + cl2 / 2, cv - 0.012);
      P.FC(u - 0.02, cv - 0.075, 0.016, O.ink);
      P.L('cn', u - 0.02, cv - 0.06, u - 0.03, cv - 0.012);
      P.L('pd', u - 0.07, cv - 0.1, u + 0.06, cv + 0.04);
      P.F(
        [
          [u + 0.06, cv + 0.04],
          [u + 0.075, cv + 0.03],
          [u + 0.09, cv + 0.07],
          [u + 0.07, cv + 0.07],
        ],
        O.acc,
        1,
      );
      for (let q = 0; q < 3; q++)
        P.L(
          'wk',
          u - cl2 / 2 - 0.05 - q * 0.05,
          cv + 0.01 + q * 0.01,
          u - cl2 / 2 - 0.02 - q * 0.05,
          cv + 0.01 + q * 0.01,
        );
    }
    P.S('wk', O.ink2, 0.8, 0.6);
    P.S('pd', O.acc, 1.2);
    P.S('cn', O.ink, 1);
  }
  // Ibadan train: the only working passenger line, running past a slum where couches are lined up beside the track.
  function train(c, O) {
    if (O.a < 0.01) return;
    const P = stage(c, O, { dy: 0.05, box: [-1, -0.45, 1, 0.6] }),
      { p, gr } = P;
    const tv = 0.1;
    // shanty roofs and a power pole behind
    for (let k = 0; k < 12; k++) {
      const u = -1.08 + k * 0.18 + R(k, 41) * 0.04,
        wd = 0.15 + R(k, 42) * 0.06,
        top = -0.17 - R(k, 43) * 0.12,
        low = tv - 0.2,
        sl = 0.025 * (R(k, 45) < 0.5 ? 1 : -1);
      const wall = rectP(u + 0.01, top + 0.03, u + wd - 0.01, low),
        roof = [
          [u - 0.01, top + 0.03 + sl],
          [u + wd + 0.01, top + 0.03 - sl],
          [u + wd + 0.01, top - sl],
          [u - 0.01, top + sl],
        ];
      P.KO(wall);
      P.KO(roof);
      P.PL('sh', wall, 1);
      P.PL('sh', roof, 1);
      for (let q = 1; q < Math.round(wd * 45); q++) {
        const t = q / Math.round(wd * 45);
        P.L(
          'shc',
          lerp(u - 0.01, u + wd + 0.01, t),
          top + sl * (1 - 2 * t),
          lerp(u - 0.01, u + wd + 0.01, t),
          top + 0.03 + sl * (1 - 2 * t),
        );
      }
      if (R(k, 44) < 0.6) P.F(rectP(u + wd * 0.25, top + 0.06, u + wd * 0.45, top + 0.11), O.ink, 0.6);
      else P.PL('sh', rectP(u + wd * 0.55, top + 0.055, u + wd * 0.8, top + 0.1), 1);
    }
    P.L('sh', 0.7, -0.5, 0.7, tv - 0.2);
    P.L('sh', 0.64, -0.47, 0.76, -0.47);
    P.C('sh', 30, (t) => [0.7 - 1.8 * t, -0.47 + 0.04 * Math.sin(t * PI)]);
    P.S('shc', O.ink2, 0.6, 0.7);
    P.S('sh', O.ink2, 0.9);
    // track
    P.L('tr', -1.1, tv, 1.08, tv);
    P.L('tr', -1.1, tv + 0.02, 1.08, tv + 0.02);
    for (let k = 0; k < 44; k++) {
      const u = -1.1 + k * 0.05;
      P.L('tr', u, tv + 0.03, u + 0.02, tv + 0.045);
    }
    P.H('ball', rectP(-1.1, tv + 0.045, 1.08, tv + 0.07), 0.012, 0.3);
    P.S('ball', O.ink2, 0.6, 0.6);
    P.S('tr', O.ink, 0.9);
    // the train, sliding through with scroll
    const xo = -0.15 + P.d * 0.9 + (1 - gr) * 0.6,
      CL = 0.62,
      H = 0.2;
    const car = (u0, loco) => {
      const b = tv - 0.02,
        t = b - H;
      const body = loco
        ? [
            [u0, b],
            [u0, t],
            [u0 + CL * 0.72, t],
            [u0 + CL, t + 0.09],
            [u0 + CL, b],
          ]
        : rectP(u0, t, u0 + CL, b);
      P.KO(body);
      P.PL('tn', body, 1);
      P.L('tn', u0, t + 0.025, u0 + (loco ? CL * 0.74 : CL), t + 0.025);
      P.L('ac', u0, b - 0.04, u0 + CL, b - 0.04);
      P.L('ac', u0, b - 0.05, u0 + CL, b - 0.05);
      if (loco) {
        P.F(
          [
            [u0 + CL * 0.74, t + 0.035],
            [u0 + CL * 0.97, t + 0.1],
            [u0 + CL * 0.8, t + 0.1],
            [u0 + CL * 0.7, t + 0.035],
          ],
          O.ink,
          0.75,
        );
        P.PL('tn', rectP(u0 + 0.06, t + 0.05, u0 + 0.16, b - 0.07), 1);
        for (let q = 0; q < 5; q++) P.L('tn', u0 + 0.22 + q * 0.04, t + 0.05, u0 + 0.22 + q * 0.04, t + 0.11);
      } else {
        for (let q = 0; q < 7; q++)
          P.PL('tn', rectP(u0 + 0.04 + q * 0.08, t + 0.045, u0 + 0.1 + q * 0.08, t + 0.1), 1);
        P.PL('tn', rectP(u0 + CL - 0.035, t + 0.04, u0 + CL - 0.008, b - 0.005), 1);
      }
      for (const bu of [u0 + 0.1, u0 + CL - 0.1])
        for (const e of [-0.04, 0.04]) P.E('tn', bu + e, b + 0.003, 0.022, 0.022);
    };
    for (let k = 0; k < 3; k++) {
      const u0 = xo + 0.35 - k * (CL + 0.03) - (k ? 0 : 0);
      car(u0, k == 0);
    }
    P.S('ac', O.acc, 1.1);
    P.S('tn', O.ink, 1);
    P.T('LAGOS – IBADAN', xo + 0.35 - CL - 0.03 + CL / 2, tv - 0.09, 0.034, O.ink2, 1);
    // couches lined up beside the track
    const sofa = (u, v, wd, seats, k) => {
      const ap = sm(gr * 1.6 - k * 0.12),
        lf = (1 - ap) * 0.08;
      v += lf;
      const ht = 0.14,
        bk = [
          [u, v - ht * 0.45],
          [u + 0.01, v - ht],
          [u + wd - 0.01, v - ht],
          [u + wd, v - ht * 0.45],
        ];
      const arm1 = [
          [u - 0.03, v - ht * 0.55],
          [u + 0.03, v - ht * 0.55],
          [u + 0.03, v],
          [u - 0.03, v],
        ],
        arm2 = arm1.map((q) => [q[0] + wd, q[1]]),
        seat = rectP(u + 0.03, v - ht * 0.45, u + wd - 0.03, v - ht * 0.12);
      for (const q of [bk, seat, arm1, arm2]) P.KO(q);
      P.PL('so', bk, 1);
      P.PL('so', seat, 1);
      P.PL('so', arm1, 1);
      P.PL('so', arm2, 1);
      P.PL('so', rectP(u + 0.03, v - ht * 0.12, u + wd - 0.03, v), 1);
      for (let s = 1; s < seats; s++) {
        const x = u + 0.03 + ((wd - 0.06) * s) / seats;
        P.L('so', x, v - ht * 0.45, x, v - ht * 0.12);
        P.L('sb', x, v - ht * 0.95, x, v - ht * 0.5);
      }
      P.H('sh2', bk, 0.014, 0.9 + k);
      P.L('so', u, v, u, v + 0.02);
      P.L('so', u + wd, v, u + wd, v + 0.02);
    };
    [
      [-0.75, 0.42, 0.32, 3],
      [-0.32, 0.43, 0.22, 2],
      [0.0, 0.41, 0.34, 3],
      [0.44, 0.44, 0.16, 1],
      [0.7, 0.42, 0.28, 2],
    ].forEach((q, k) => sofa(q[0], q[1], q[2], q[3], k));
    for (let k = 0; k < 20; k++) {
      const u = -1 + k * 0.1 + R(k, 51) * 0.05,
        v = 0.47 + R(k, 52) * 0.05;
      P.L('gr', u, v, u + 0.01, v - 0.03);
      P.L('gr', u + 0.015, v, u + 0.02, v - 0.025);
    }
    P.S('gr', O.ink2, 0.7, 0.6);
    P.S('sh2', O.acc, 0.7, 0.8);
    P.S('sb', O.ink2, 0.6);
    P.S('so', O.ink, 1);
  }
  // Kano: the earthen, pinnacled wall and gate of the Emir's palace in dust haze; camels from the market pass in front.
  const CAMEL = [
    [0, -0.52],
    [0.1, -0.62],
    [0.22, -0.82],
    [0.36, -0.88],
    [0.5, -0.8],
    [0.6, -0.66],
    [0.7, -0.62],
    [0.8, -0.74],
    [0.86, -0.9],
    [0.9, -0.97],
    [0.99, -0.97],
    [1.03, -0.92],
    [1, -0.88],
    [0.92, -0.86],
    [0.86, -0.7],
    [0.79, -0.52],
    [0.74, -0.44],
    [0.62, -0.4],
    [0.3, -0.4],
    [0.12, -0.42],
    [0.02, -0.46],
  ];
  const CLEGS = [
    [
      [0.7, -0.42],
      [0.72, -0.22],
      [0.71, 0],
    ],
    [
      [0.64, -0.41],
      [0.62, -0.2],
      [0.66, 0],
    ],
    [
      [0.26, -0.41],
      [0.22, -0.22],
      [0.25, 0],
    ],
    [
      [0.18, -0.42],
      [0.16, -0.2],
      [0.12, 0],
    ],
  ];
  function camel(P, k, u, v, s, ph) {
    P.KO(xf(CAMEL, u, v, s));
    P.PL(k, xf(CAMEL, u, v, s), 1);
    CLEGS.forEach((L, j) => {
      const sw = Math.sin(ph + j * 1.7) * 0.05;
      P.PL(
        k,
        L.map((q, i) => [u + (q[0] + (i ? sw * i : 0)) * s, v + q[1] * s]),
        0,
      );
    });
    P.L(k, u + 0.01 * s, v - 0.5 * s, u - 0.04 * s, v - 0.3 * s);
    P.DOT(k + 'e', u + 0.95 * s, v - 0.93 * s, (0.008 * s) / 0.2);
    P.H(
      k + 'h',
      xf(
        CAMEL.slice(1, 7).concat([
          [0.5, -0.62],
          [0.25, -0.62],
        ]),
        u,
        v,
        s,
      ),
      0.012,
      0.5,
    );
  }
  function kano(c, O) {
    if (O.a < 0.01) return;
    const P = stage(c, O, { dy: 0.05, box: [-1, -0.6, 1, 0.6] }),
      { p, gr } = P;
    const gv = 0.32;
    // hazy sun
    P.E('sun', 0.62, -0.48, 0.12, 0.12);
    for (let k = 0; k < 7; k++) {
      const v = -0.56 + k * 0.025;
      const hw = Math.sqrt(Math.max(0, 0.0144 - (v + 0.48) ** 2));
      P.L('sunh', 0.62 - hw, v, 0.62 + hw, v);
    }
    P.S('sunh', O.acc, 0.8, 0.55);
    P.S('sun', O.acc, 1.1, 0.8);
    // wall with horn pinnacles
    const wt = gv - 0.3;
    P.KO(rectP(-1.1, wt, 1.1, gv));
    P.L('w', -1.1, wt, 1.08, wt);
    for (let k = 0; k < 19; k++) {
      const u = -1.08 + k * 0.12;
      if (u > -0.05 && u < 0.4) continue;
      P.C('w', 12, (t) => {
        const an = PI + PI * t;
        return [u + 0.03 + Math.cos(an) * 0.03, wt + Math.sin(an) * 0.075 * (1 - 0.35 * Math.abs(Math.cos(an)))];
      });
    }
    for (let k = 0; k < 16; k++) {
      const v = wt + 0.04 + R(k, 61) * 0.24,
        u = -1.05 + R(k, 62) * 2;
      if (u > -0.05 && u < 0.4) continue;
      P.L('wt', u, v, u + 0.06 + R(k, 63) * 0.08, v + 0.004);
    }
    // gate block
    const g0 = -0.03,
      g1 = 0.38,
      gt = -0.3,
      gate = rectP(g0, gt, g1, gv);
    P.KO(gate);
    P.PL('w', gate, 1);
    for (const u of [g0, g1]) {
      P.C('w', 14, (t) => {
        const an = PI + PI * t;
        return [u + Math.cos(an) * 0.04, gt + Math.sin(an) * 0.12];
      });
      P.L('w', u - 0.04, gt, u + 0.04, gt);
    }
    for (let k = 1; k < 4; k++) {
      const u = lerp(g0, g1, k / 4);
      P.C('w', 10, (t) => {
        const an = PI + PI * t;
        return [u + Math.cos(an) * 0.025, gt + Math.sin(an) * 0.06];
      });
    }
    // arched doorway
    const ac = (g0 + g1) / 2,
      aw = 0.09,
      ab = gv,
      at = 0.0;
    const arch = [];
    for (let k = 0; k <= 16; k++) {
      const an = PI + (PI * k) / 16;
      arch.push([ac + Math.cos(an) * aw, at + Math.sin(an) * aw * 1.1]);
    }
    const door = [[ac - aw, ab], ...arch, [ac + aw, ab]];
    P.F(door, O.ink, 0.85);
    P.PL('w', door, 0);
    P.C('w', 20, (t) => {
      const an = PI + PI * t;
      return [ac + Math.cos(an) * (aw + 0.03), at + Math.sin(an) * (aw + 0.03) * 1.1];
    });
    P.L('w', ac - aw - 0.03, at, ac - aw - 0.03, ab);
    P.L('w', ac + aw + 0.03, at, ac + aw + 0.03, ab);
    // relief ornament: chevron band and interlaced knots
    for (let k = 0; k < 10; k++) {
      const u = g0 + 0.02 + k * 0.037;
      P.PL(
        'or',
        [
          [u, gt + 0.1],
          [u + 0.0185, gt + 0.075],
          [u + 0.037, gt + 0.1],
        ],
        0,
      );
      P.PL(
        'or',
        [
          [u, gt + 0.13],
          [u + 0.0185, gt + 0.105],
          [u + 0.037, gt + 0.13],
        ],
        0,
      );
    }
    for (const u of [g0 + 0.07, g1 - 0.07]) {
      P.E('or', u, gt + 0.22, 0.035, 0.035);
      P.E('or', u, gt + 0.22, 0.035, 0.018, 0, TAU, PI / 4);
      P.E('or', u, gt + 0.22, 0.035, 0.018, 0, TAU, -PI / 4);
    }
    P.H('wh', rectP(-1.1, gv - 0.05, 1.1, gv), 0.014, -0.6);
    P.H('wm', rectP(-1.1, wt, g0, gv - 0.05), 0.03, 1.2);
    P.H('wm', rectP(g1, wt, 1.1, gv - 0.05), 0.03, 1.2);
    P.L('w', -1.1, gv, 1.1, gv);
    P.S('wm', O.ink2, 0.5, 0.35);
    P.S('wt', O.ink2, 0.7, 0.6);
    P.S('wh', O.ink2, 0.6, 0.5);
    P.S('or', O.acc, 0.9);
    P.S('w', O.ink, 1.05);
    // dust haze
    for (let k = 0; k < 160; k++) {
      const u = -1.1 + R(k, 71) * 2.2,
        v = gv - 0.05 + R(k, 72) * 0.35 + Math.sin(p + k) * 0.01;
      P.DOTpx('dust', u, v, Math.max(0.6, 0.8 * P.sc));
    }
    P.FL('dust', O.ink2, 0.45);
    // ground and camels
    P.L('gd', -1.1, gv, 1.1, gv);
    for (let k = 0; k < 30; k++) {
      const u = -1.1 + R(k, 81) * 2.2,
        v = gv + 0.06 + R(k, 82) * 0.25;
      P.L('gd', u, v, u + 0.03 + R(k, 83) * 0.04, v);
    }
    P.S('gd', O.ink2, 0.8, 0.7);
    const walk = p * 0.18;
    [
      [-0.55, 0.55, 0.28],
      [0.05, 0.6, 0.34],
      [0.62, 0.52, 0.26],
    ].forEach(([u, v, s], k) => {
      const uu = u + (walk % 1) * 0.1 + (1 - gr) * (0.2 + k * 0.1);
      camel(P, 'cm' + k, uu, v, s, p * 3 + k);
      P.S('cm' + k + 'h', O.ink2, 0.7, 0.7);
      P.FL('cm' + k + 'e', O.ink);
      P.S('cm' + k, O.ink, 1.05);
    });
  }
  K.register('nigeria', { id: 'stilts', label: 'Stilt town', draw: stilts });
  K.register('nigeria', { id: 'train', label: 'Ibadan train', draw: train });
  K.register('nigeria', { id: 'kano', label: 'Kano palace', draw: kano });
  /* ================= THE COPENHAGEN INTERPRETATION OF ETHICS ================= */
  const wifi = (P, k, u, v, s) => {
    for (let j = 1; j <= 3; j++) P.E(k, u, v, (s * j) / 3, (s * j) / 3, -PI * 0.78, -PI * 0.22);
    P.DOT(k + 'd', u, v - 0.0, s * 0.12);
  };
  // Homeless Hotspots: SXSW, Austin, March 2012. A volunteer holds a WiFi placard; the signal spreads to the phones around; $20 a day. The Texas Capitol dome stands behind.
  function hotspots(c, O) {
    if (O.a < 0.01) return;
    const P = stage(c, O, { dy: 0.02, box: [-1, -0.75, 1, 0.6] }),
      { p, gr } = P;
    // Texas Capitol
    const dx = 0.55,
      base = 0.22,
      dr = 0.17;
    const wing = rectP(0.12, base - 0.12, 0.98, base);
    P.KO(wing);
    P.PL('cap', wing, 1);
    for (let r = 0; r < 2; r++)
      for (let k = 0; k < 14; k++) {
        const u = 0.16 + k * 0.058;
        if (u > 0.43 && u < 0.67) continue;
        P.PL('cap2', rectP(u, base - 0.1 + r * 0.05, u + 0.025, base - 0.07 + r * 0.05), 1);
      }
    const port = rectP(0.42, base - 0.2, 0.68, base);
    P.KO(port);
    P.PL('cap', port, 1);
    P.PL(
      'cap',
      [
        [0.4, base - 0.2],
        [0.55, base - 0.27],
        [0.7, base - 0.2],
      ],
      1,
    );
    for (let k = 0; k < 6; k++) P.L('cap2', 0.44 + k * 0.046, base - 0.18, 0.44 + k * 0.046, base);
    const drum = rectP(dx - 0.13, base - 0.4, dx + 0.13, base - 0.27);
    P.KO(drum);
    P.PL('cap', drum, 1);
    for (let k = 0; k < 10; k++)
      P.L('cap2', dx - 0.12 + k * 0.027, base - 0.39, dx - 0.12 + k * 0.027, base - 0.28);
    P.L('cap', dx - 0.15, base - 0.4, dx + 0.15, base - 0.4);
    const dome = [];
    for (let k = 0; k <= 20; k++) {
      const an = PI + (PI * k) / 20;
      dome.push([dx + Math.cos(an) * dr * 0.82, base - 0.4 + Math.sin(an) * dr * 1.05]);
    }
    P.KO(dome);
    P.PL('cap', dome, 0);
    for (let k = 1; k < 6; k++) {
      const f = (k / 6) * 2 - 1;
      P.C('cap2', 14, (t) => {
        const ph = (t * PI) / 2;
        return [dx + dr * 0.82 * f * Math.cos(ph), base - 0.4 - dr * 1.05 * Math.sin(ph)];
      });
    }
    P.PL('cap', rectP(dx - 0.025, base - 0.66, dx + 0.025, base - 0.58), 1);
    P.PL(
      'cap',
      [
        [dx - 0.03, base - 0.66],
        [dx, base - 0.7],
        [dx + 0.03, base - 0.66],
      ],
      0,
    );
    P.L('cap', dx, base - 0.7, dx, base - 0.75);
    P.FC(dx, base - 0.76, 0.012, O.ink);
    P.H('caph', dome.filter((q, k) => k < 8).concat([[dx, base - 0.4]]), 0.016, 0.9);
    P.S('caph', O.ink2, 0.6, 0.6);
    P.S('cap2', O.ink2, 0.7, 0.8);
    P.S('cap', O.ink2, 1, 0.9);
    // signal rings spreading out
    const hx = -0.25,
      hy = -0.12;
    for (let k = 0; k < 5; k++) {
      const f = fr(k / 5 + p * 0.25),
        r = 0.12 + f * 0.85,
        al = (1 - f) * 0.8;
      P.E('sig' + k, hx, hy, r, r * 0.9, -PI * 0.9, PI * 0.25);
      P.S('sig' + k, O.acc, 1, al * gr, [2, 4]);
    }
    // phones receiving
    [
      [0.2, -0.55, -0.3],
      [0.3, 0.42, 0.25],
      [-0.75, 0.38, 0.15],
      [0.05, -0.2, -0.1],
      [-0.75, -0.55, 0.2],
    ].forEach(([u, v, rt], k) => {
      const ap = sm(gr * 2 - k * 0.2);
      if (ap < 0.01) return;
      const w = 0.05,
        h = 0.09,
        cr = Math.cos(rt),
        sr = Math.sin(rt);
      const pts = [
        [-w, -h],
        [w, -h],
        [w, h],
        [-w, h],
      ].map((q) => [u + q[0] * cr - q[1] * sr, v + q[0] * sr + q[1] * cr]);
      P.KO(pts);
      P.PL('ph', pts, 1);
      for (let b = 0; b < 3; b++) {
        const bx = -0.025 + b * 0.022,
          bh = 0.015 + b * 0.012;
        const q = [
          [bx, 0.04],
          [bx, 0.04 - bh],
        ].map((z) => [u + z[0] * cr - z[1] * sr, v + z[0] * sr + z[1] * cr]);
        P.L('pa', q[0][0], q[0][1], q[1][0], q[1][1]);
      }
    });
    P.S('pa', O.acc, 1.6);
    P.S('ph', O.ink, 0.9);
    // the volunteer, faceless, holding the placard
    const by = 0.42,
      head = [hx, -0.32];
    P.FC(head[0], head[1], 0.05, O.ink, 0.85);
    const body = [
      [hx - 0.11, -0.25],
      [hx + 0.11, -0.25],
      [hx + 0.13, 0.1],
      [hx - 0.13, 0.1],
    ];
    P.KO(body);
    P.PL('fb', body, 1);
    P.H('figh', body, 0.016, 0.4);
    P.S('figh', O.ink2, 0.6, 0.7);
    P.S('fb', O.ink, 1.05);
    P.PL(
      'fig',
      [
        [hx - 0.06, 0.1],
        [hx - 0.07, by],
      ],
      0,
    );
    P.PL(
      'fig',
      [
        [hx + 0.06, 0.1],
        [hx + 0.07, by],
      ],
      0,
    );
    P.L('fig', hx - 0.1, by, hx - 0.05, by);
    P.L('fig', hx + 0.05, by, hx + 0.1, by);
    const pl = rectP(hx - 0.17, -0.2, hx + 0.17, 0.06);
    P.KO(pl);
    P.PL('fig', pl, 1);
    P.PL('fig', rectP(hx - 0.155, -0.185, hx + 0.155, 0.045), 1);
    wifi(P, 'wf', hx, -0.0, 0.12);
    P.T('HOTSPOT', hx, 0.032, 0.03, O.ink, 1);
    P.PL(
      'fig',
      [
        [hx - 0.11, -0.22],
        [hx - 0.15, -0.08],
      ],
      0,
    );
    P.PL(
      'fig',
      [
        [hx + 0.11, -0.22],
        [hx + 0.15, -0.08],
      ],
      0,
    );
    // price tag
    const tx = hx + 0.2,
      ty = 0.12;
    P.L('fig', hx + 0.17, 0.05, tx, ty - 0.03);
    const tag = [
      [tx - 0.04, ty - 0.03],
      [tx + 0.09, ty - 0.03],
      [tx + 0.11, ty],
      [tx + 0.09, ty + 0.03],
      [tx - 0.04, ty + 0.03],
    ];
    P.KO(tag);
    P.PL('tag', tag, 1);
    P.T('$20/DAY', tx + 0.035, ty + 0.012, 0.03, O.acc, 1);
    P.S('wf', O.acc, 1.6);
    P.FL('wfd', O.acc);
    P.S('fig', O.ink, 1.05);
    P.S('tag', O.acc, 1);
    P.T('SXSW · AUSTIN · MARCH 2012', 0.3, 0.55, 0.038, O.ink2, sm((O.a - 0.5) / 0.3));
  }
  // Case files: four of the essay's examples as specimen plates, each one stamped with blame.
  function cases(c, O) {
    if (O.a < 0.01) return;
    const P0 = stage(c, O, {
        dy: 0.05,
        r: 1.6,
        under: 0.06,
        kw: O.w < O.h * 0.9 ? 0.62 : 1,
        box: [-1.6, -0.25, 1.6, 0.25],
      }),
      { p } = P0;
    const cw = 0.86,
      ch = 0.64,
      C = [
        [-1.5, 0],
        [-0.5, 0],
        [0.5, 0],
        [1.5, 0],
      ];
    const P = P0.sub(0, 0, 0.76);
    const caps = ['HOTSPOTS · AUSTIN 2012', 'WATER BILLS · DETROIT', 'SURGE PRICING', 'LOTTERY · NYC 2010'];
    C.forEach(([u, v], k) => {
      const ap = sm(O.a * 2.2 - k * 0.28);
      if (ap < 0.01) return;
      const kk = 'p' + k,
        dk = 'd' + k,
        ak = 'a' + k;
      P.KO(rectP(u - cw / 2, v - ch / 2, u + cw / 2, v + ch / 2), ap);
      P.PL(kk, rectP(u - cw / 2, v - ch / 2, u + cw / 2, v + ch / 2), 1);
      P.PL(dk, rectP(u - cw / 2 + 0.02, v - ch / 2 + 0.02, u + cw / 2 - 0.02, v + ch / 2 - 0.02), 1);
      P.T(caps[k], u, v - ch / 2 + 0.075, 0.04, O.ink2, ap);
      const y = v + 0.05;
      if (k == 0) {
        P.PL(kk, rectP(u - 0.1, y + 0.02, u + 0.1, y + 0.1), 1);
        P.L(kk, u - 0.06, y + 0.02, u - 0.09, y - 0.08);
        P.L(kk, u + 0.06, y + 0.02, u + 0.09, y - 0.08);
        for (let j = 0; j < 3; j++) P.DOT(dk + 'f', u - 0.06 + j * 0.03, y + 0.06, 0.008);
        for (let j = 1; j <= 3; j++) {
          const r = 0.07 * j + fr(p * 0.3) * 0.07;
          P.E(ak, u, y - 0.02, r, r * 0.85, -PI * 0.85, -PI * 0.15);
        }
      }
      if (k == 1) {
        P.PL(
          kk,
          [
            [u - 0.26, y - 0.14],
            [u - 0.04, y - 0.14],
            [u + 0.02, y - 0.1],
            [u + 0.02, y - 0.04],
          ],
          0,
        );
        P.PL(
          kk,
          [
            [u - 0.26, y - 0.1],
            [u - 0.06, y - 0.1],
            [u - 0.03, y - 0.07],
            [u - 0.03, y - 0.04],
          ],
          0,
        );
        P.PL(kk, rectP(u - 0.045, y - 0.04, u + 0.035, y - 0.02), 1);
        P.L(kk, u - 0.12, y - 0.14, u - 0.12, y - 0.19);
        P.L(kk, u - 0.16, y - 0.19, u - 0.08, y - 0.19);
        for (let j = 0; j < 3; j++) {
          const dv = fr(p * 0.6 + j / 3) * 0.12;
          P.E(ak, u - 0.005, y + 0.01 + dv, 0.008, 0.012);
        }
        const bill = [
          [u + 0.02, y + 0.0],
          [u + 0.24, y - 0.02],
          [u + 0.26, y + 0.18],
          [u + 0.04, y + 0.2],
        ];
        P.KO(bill);
        P.PL(kk, bill, 1);
        for (let j = 0; j < 4; j++)
          P.L(dk, u + 0.06, y + 0.04 + j * 0.03, u + 0.21 - j * 0.02, y + 0.035 + j * 0.03);
        P.E(ak, u + 0.17, y + 0.12, 0.05, 0.035, 0, TAU, -0.2);
        P.T('PAID', u + 0.17, y + 0.13, 0.026, O.acc, ap);
      }
      if (k == 2) {
        const cu = u - 0.06,
          cy = y + 0.12,
          car = [
            [cu - 0.2, cy],
            [cu - 0.2, cy - 0.05],
            [cu - 0.12, cy - 0.06],
            [cu - 0.06, cy - 0.12],
            [cu + 0.08, cy - 0.12],
            [cu + 0.14, cy - 0.06],
            [cu + 0.2, cy - 0.05],
            [cu + 0.2, cy],
          ];
        P.KO(car);
        P.PL(kk, car, 1);
        P.E(kk, cu - 0.11, cy, 0.035, 0.035);
        P.E(kk, cu + 0.11, cy, 0.035, 0.035);
        P.L(dk, cu - 0.02, cy - 0.115, cu - 0.02, cy - 0.06);
        P.PL(
          ak,
          [
            [cu - 0.2, cy - 0.2],
            [cu - 0.08, cy - 0.24],
            [cu + 0.0, cy - 0.21],
            [cu + 0.12, cy - 0.3],
            [cu + 0.2, cy - 0.33],
          ],
          0,
        );
        P.PL(
          ak,
          [
            [cu + 0.15, cy - 0.34],
            [cu + 0.2, cy - 0.33],
            [cu + 0.18, cy - 0.28],
          ],
          0,
        );
        P.T('2.1×', u + 0.26, y - 0.06, 0.05, O.acc, ap);
      }
      if (k == 3) {
        const dv = y + 0.02;
        for (let j = 0; j < 6; j++) P.DOT(dk + 'f', u - 0.32 + j * 0.045, dv, 0.014);
        P.PL(
          kk,
          [
            [u - 0.05, dv - 0.05],
            [u + 0.02, dv - 0.07],
            [u + 0.06, dv - 0.02],
            [u - 0.01, dv + 0.0],
          ],
          1,
        );
        P.PL(
          kk,
          [
            [u - 0.05, dv - 0.05],
            [u - 0.05, dv + 0.03],
            [u - 0.01, dv + 0.07],
            [u - 0.01, dv + 0.0],
          ],
          1,
        );
        P.PL(
          kk,
          [
            [u - 0.01, dv + 0.07],
            [u + 0.06, dv + 0.05],
            [u + 0.06, dv - 0.02],
          ],
          0,
        );
        P.DOT(dk + 'f', u + 0.01, dv - 0.035, 0.007);
        P.DOT(dk + 'f', u - 0.03, dv + 0.02, 0.007);
        for (let j = 0; j < 5; j++) {
          P.DOT(dk + 'f', u + 0.12 + j * 0.045, dv - 0.09, 0.014);
          P.E(ak, u + 0.12 + j * 0.045, dv + 0.1, 0.014, 0.014);
        }
        P.T('TREATED', u + 0.38, dv - 0.13, 0.024, O.ink2, ap, 'right');
        P.T('CONTROL', u + 0.38, dv + 0.16, 0.024, O.acc, ap, 'right');
      }
      // blame stamp
      const su = u + cw / 2 - 0.13,
        sv = v + ch / 2 - 0.08,
        sr = -0.25;
      const sp = [
        [-0.1, -0.03],
        [0.1, -0.03],
        [0.1, 0.03],
        [-0.1, 0.03],
      ].map((q) => [
        su + q[0] * Math.cos(sr) - q[1] * Math.sin(sr),
        sv + q[0] * Math.sin(sr) + q[1] * Math.cos(sr),
      ]);
      P.PL(ak + 's', sp, 1);
      P.S(dk, O.ink2, 0.7, ap);
      P.FL(dk + 'f', O.ink, ap);
      P.S(kk, O.ink, 1, ap);
      P.S(ak, O.acc, 1.2, ap);
      P.S(ak + 's', O.acc, 1, ap * 0.9);
      const stx = P.X(su),
        sty = P.Y(sv);
      if (P.okU(su, sv, 0.06)) {
        c.save();
        c.translate(stx, sty);
        c.rotate(sr);
        c.globalAlpha = P.ga * ap * 0.9;
        c.fillStyle = O.acc;
        c.font = `bold ${Math.max(6.5, 0.034 * P.Z)}px ${MONO}`;
        c.textAlign = 'center';
        c.fillText('BLAMED', 0, 0.012 * P.Z);
        c.restore();
        c.textAlign = 'left';
      }
    });
  }
  // Observer: the pun in the name. Problems sit as blurred probability clouds; wherever your attention touches one, it collapses into yours to blame.
  function observer(c, O) {
    if (O.a < 0.01) return;
    const P = stage(c, O, { dy: 0.05, box: [-1, -0.36, 1, 0.36] }),
      { p, gr } = P;
    const ex = 0.9,
      ey = -0.02,
      th = PI + Math.sin(p * 0.9) * 0.22,
      ha = 0.11;
    const CL = [
      [-0.85, 0.2],
      [-0.6, -0.18],
      [-0.35, 0.22],
      [-0.1, -0.12],
      [0.15, 0.2],
      [0.38, -0.2],
      [0.55, 0.16],
      [-0.9, -0.25],
    ];
    // gaze cone
    const L = 2.2,
      a0 = th - ha,
      a1 = th + ha,
      cone = [
        [ex, ey],
        [ex + Math.cos(a0) * L, ey + Math.sin(a0) * L],
        [ex + Math.cos(a1) * L, ey + Math.sin(a1) * L],
      ];
    P.H('cone', cone, 0.035, th + PI / 2, fr(p * 0.4) * 0.035 * P.Z);
    P.S('cone', O.acc, 0.6, 0.35 * gr);
    P.L('cl', ex, ey, cone[1][0], cone[1][1]);
    P.L('cl', ex, ey, cone[2][0], cone[2][1]);
    P.S('cl', O.acc, 0.9, 0.7 * gr, [3, 4]);
    // eye
    const eye = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      eye.push([ex - 0.1 + 0.2 * t, ey - 0.05 * Math.sin(t * PI)]);
    }
    for (let k = 15; k > 0; k--) {
      const t = k / 16;
      eye.push([ex - 0.1 + 0.2 * t, ey + 0.05 * Math.sin(t * PI)]);
    }
    const es = 1.4;
    for (const q of eye) {
      q[0] = ex + (q[0] - ex) * es;
      q[1] = ey + (q[1] - ey) * es;
    }
    P.KO(eye);
    P.PL('eye', eye, 1);
    P.E('eye', ex, ey, 0.05, 0.05);
    const pu = [ex + Math.cos(th) * 0.018, ey + Math.sin(th) * 0.018];
    P.FC(pu[0], pu[1], 0.026, O.ink);
    for (let k = 0; k < 5; k++) {
      const an = -PI * 0.85 + k * PI * 0.175;
      P.L(
        'eye',
        ex + Math.cos(an) * 0.17,
        ey + Math.sin(an) * 0.1,
        ex + Math.cos(an) * 0.22,
        ey + Math.sin(an) * 0.14,
      );
    }
    P.S('eye', O.ink, 1);
    CL.forEach(([u, v], k) => {
      const an = Math.atan2(v - ey, u - ex);
      let df = Math.abs(((((an - th + PI) % TAU) + TAU) % TAU) - PI);
      const col = sm((ha * 1.25 - df) / (ha * 0.5)) * sm((O.a - 0.3) / 0.3);
      const sp = sm(gr * 2 - k * 0.15);
      if (sp < 0.01) return;
      const n = Math.round(70 * (1 - col));
      for (let j = 0; j < n; j++) {
        const r = Math.sqrt(-2 * Math.log(R(j, k * 7 + 1) + 1e-4)) * 0.045,
          a2 = R(j, k * 7 + 2) * TAU;
        P.DOTpx('st', u + Math.cos(a2) * r * 1.3, v + Math.sin(a2) * r, Math.max(0.6, 0.85 * P.sc));
      }
      P.C('psi' + k, 30, (t) => [
        u - 0.15 + 0.3 * t,
        v + 0.11 + Math.sin(t * TAU * 2 + p * 2 + k) * 0.015 * (1 - col) * Math.sin(t * PI),
      ]);
      P.S('psi' + k, O.ink2, 0.7, 0.6 * sp);
      if (col > 0.02) {
        P.E('col' + k, u, v, 0.045, 0.045);
        P.L('x' + k, u - 0.025, v - 0.025, u + 0.025, v + 0.025);
        P.L('x' + k, u + 0.025, v - 0.025, u - 0.025, v + 0.025);
        P.S('col' + k, O.ink, 1.1, col);
        P.S('x' + k, O.acc, 1.8, col);
        P.T('YOURS NOW', u, v - 0.075, 0.04, O.acc, col);
      }
    });
    P.FL('st', O.ink2, 0.7);
  }
  K.register('copenhagen', { id: 'hotspots', label: 'Homeless Hotspots', draw: hotspots });
  K.register('copenhagen', { id: 'cases', label: 'Case files', draw: cases });
  K.register('copenhagen', { id: 'observer', label: 'Observer', draw: observer });
  /* ================= DOES MY SON KNOW YOU? ================= */
  const toyCar = (P, k, u, v, L, fill) => {
    const h = L * 0.32,
      body = [
        [u, v - h * 0.25],
        [u + L * 0.06, v - h * 0.55],
        [u + L * 0.28, v - h * 0.6],
        [u + L * 0.38, v - h],
        [u + L * 0.7, v - h],
        [u + L * 0.82, v - h * 0.6],
        [u + L * 0.98, v - h * 0.5],
        [u + L, v - h * 0.1],
        [u + L * 0.96, v],
      ];
    const bd = [[u, v], ...body];
    P.KO(bd);
    P.PL(k, bd, 1);
    P.PL(
      k,
      [
        [u + L * 0.42, v - h * 0.62],
        [u + L * 0.44, v - h * 0.92],
        [u + L * 0.54, v - h * 0.92],
        [u + L * 0.54, v - h * 0.62],
      ],
      1,
    );
    P.PL(
      k,
      [
        [u + L * 0.58, v - h * 0.62],
        [u + L * 0.58, v - h * 0.92],
        [u + L * 0.67, v - h * 0.92],
        [u + L * 0.76, v - h * 0.62],
      ],
      1,
    );
    if (fill)
      P.H(
        k + 'h',
        [
          [u + L * 0.02, v - h * 0.25],
          [u + L * 0.06, v - h * 0.52],
          [u + L * 0.96, v - h * 0.48],
          [u + L * 0.98, v - h * 0.12],
        ],
        0.012,
        0.7,
      );
    for (const wu of [0.22, 0.78]) {
      P.KO(
        (() => {
          const o = [];
          for (let j = 0; j < 14; j++) {
            const an = (j / 14) * TAU;
            o.push([u + L * wu + Math.cos(an) * L * 0.11, v + Math.sin(an) * L * 0.11]);
          }
          return o;
        })(),
      );
      P.E(k, u + L * wu, v, L * 0.11, L * 0.11);
      P.E(k, u + L * wu, v, L * 0.045, L * 0.045);
    }
  };
  // Toy cars: from the high chair, the busy street through the window, cars shrinking to the vanishing point and gone; a toy car for each hand on the tray.
  function toycars(c, O) {
    if (O.a < 0.01) return;
    const P = stage(c, O, { dy: 0.03, box: [-0.85, -0.55, 0.95, 0.62] }),
      { p, gr } = P;
    const W0 = -0.8,
      W1 = 0.9,
      T0 = -0.52,
      T1 = 0.24,
      vx = 0.2,
      vy = -0.18;
    const inW = (u, v) => u > W0 + 0.01 && u < W1 - 0.01 && v > T0 + 0.01 && v < T1 - 0.01;
    const clip = (u0, v0, u1, v1, k) => {
      const n = 24;
      for (let j = 0; j < n; j++) {
        const a = j / n,
          b = (j + 1) / n,
          A = [lerp(u0, u1, a), lerp(v0, v1, a)],
          B2 = [lerp(u0, u1, b), lerp(v0, v1, b)];
        if (inW(A[0], A[1]) && inW(B2[0], B2[1])) P.L(k, A[0], A[1], B2[0], B2[1]);
      }
    };
    // street: kerbs and sidewalks converge on the vanishing point
    for (const [eu, k] of [
      [-0.35, 'st'],
      [0.75, 'st'],
      [-0.95, 'st2'],
      [1.3, 'st2'],
    ])
      clip(vx, vy, eu, T1 + 0.3, k);
    for (let k = 0; k < 9; k++) {
      const t = fr(k / 9 + p * 0.3),
        s = t * t,
        u = lerp(vx, 0.2, s),
        v = lerp(vy, T1 + 0.3, s),
        l = 0.15 * s;
      clip(u, v, lerp(vx, 0.2, s + l), lerp(vy, T1 + 0.3, s + l), 'st');
    }
    // facades both sides, receding
    for (const side of [-1, 1])
      for (let k = 0; k < 6; k++) {
        const f = (t) => Math.pow(t, 1.7),
          t0 = k / 6,
          t1 = (k + 0.85) / 6,
          ex = side < 0 ? -0.95 : 1.3,
          u0 = lerp(vx, ex, f(t0)),
          u1 = lerp(vx, ex, f(t1)),
          y0 = lerp(vy, T1 + 0.3, f(t0) * 0.0) + 0,
          hh0 = 0.03 + 0.75 * f(t0) * (0.6 + R(k + side * 7, 91) * 0.4),
          hh1 = 0.03 + 0.75 * f(t1) * (0.6 + R(k + side * 7, 91) * 0.4);
        const b0 = lerp(vy, vy + (T1 + 0.3 - vy) * 0.12, f(t0)),
          b1 = lerp(vy, vy + (T1 + 0.3 - vy) * 0.12, f(t1));
        clip(u0, b0, u0, b0 - hh0, 'bd');
        clip(u1, b1, u1, b1 - hh1, 'bd');
        clip(u0, b0 - hh0, u1, b1 - hh1, 'bd');
        for (let q = 1; q < 4; q++) clip(u0, b0 - (hh0 * q) / 4, u1, b1 - (hh1 * q) / 4, 'bd2');
      }
    // cars driving away, getting smaller, gone at the vanishing point
    for (let k = 0; k < 5; k++) {
      const s = fr(k / 5 + p * 0.22),
        q = Math.pow(1 - s, 1.8),
        u = lerp(vx, 0.28, q),
        v = lerp(vy, T1 - 0.03, q),
        sz = 0.015 + 0.3 * q,
        al = sm(s < 0.88 ? 1 : (1 - s) / 0.12);
      if (al < 0.02 || !inW(u, v - sz * 0.6)) continue;
      const kk = 'car' + k,
        w = sz,
        h = sz * 0.62;
      P.KO(rectP(u - w / 2, v - h, u + w / 2, v), al);
      P.PL(
        kk,
        [
          [u - w / 2, v - h * 0.35],
          [u - w * 0.4, v - h * 0.75],
          [u - w * 0.25, v - h],
          [u + w * 0.25, v - h],
          [u + w * 0.4, v - h * 0.75],
          [u + w / 2, v - h * 0.35],
          [u + w / 2, v],
          [u - w / 2, v],
        ],
        1,
      );
      P.PL(
        kk,
        [
          [u - w * 0.33, v - h * 0.72],
          [u - w * 0.2, v - h * 0.92],
          [u + w * 0.2, v - h * 0.92],
          [u + w * 0.33, v - h * 0.72],
        ],
        1,
      );
      P.F(rectP(u - w * 0.48, v - h * 0.38, u - w * 0.3, v - h * 0.24), O.acc, al);
      P.F(rectP(u + w * 0.3, v - h * 0.38, u + w * 0.48, v - h * 0.24), O.acc, al);
      if (w > 0.06) P.PL(kk, rectP(u - w * 0.15, v - h * 0.33, u + w * 0.15, v - h * 0.18), 1);
      P.F(rectP(u - w * 0.45, v, u - w * 0.28, v + h * 0.14), O.ink, al * 0.8);
      P.F(rectP(u + w * 0.28, v, u + w * 0.45, v + h * 0.14), O.ink, al * 0.8);
      P.S(kk, O.ink, 0.9, al);
    }
    P.S('bd2', O.ink2, 0.6, 0.5);
    P.S('bd', O.ink2, 0.85);
    P.S('st2', O.ink2, 0.8);
    P.S('st', O.ink, 0.9);
    // window frame
    P.PL('wf', rectP(W0, T0, W1, T1), 1);
    P.PL('wf', rectP(W0 - 0.035, T0 - 0.035, W1 + 0.035, T1 + 0.035), 1);
    P.L('wf', (W0 + W1) / 2, T0, (W0 + W1) / 2, T1);
    P.L('wf', W0, (T0 + T1) / 2 - 0.06, W1, (T0 + T1) / 2 - 0.06);
    P.H(
      'wfh',
      [
        [W0 - 0.035, T0 - 0.035],
        [W1 + 0.035, T0 - 0.035],
        [W1, T0],
        [W0, T0],
      ],
      0.012,
      0.3,
    );
    P.S('wfh', O.ink2, 0.6, 0.7);
    P.S('wf', O.ink, 1.1);
    // high chair tray with a toy car for each hand
    const ty = 0.52;
    P.KO([
      [-0.85, ty - 0.12],
      [0.95, ty - 0.12],
      [0.98, ty + 0.1],
      [-0.88, ty + 0.1],
    ]);
    P.C('tr', 40, (t) => [-0.88 + 1.86 * t, ty + 0.06 + 0.04 * Math.sin(t * PI)]);
    P.C('tr', 40, (t) => [-0.86 + 1.82 * t, ty + 0.02 + 0.04 * Math.sin(t * PI)]);
    P.L('tr', -0.88, ty + 0.06, -0.86, ty + 0.02);
    P.L('tr', 0.98, ty + 0.06, 0.96, ty + 0.02);
    P.S('tr', O.ink, 1);
    const r = sm(gr * 1.6);
    toyCar(P, 'ta', -0.6 - (1 - r) * 0.3, ty + 0.0, 0.4, 1);
    toyCar(P, 'tb', 0.3 + (1 - r) * 0.3, ty + 0.0, 0.44, 0);
    P.S('tah', O.acc, 0.8);
    P.S('ta', O.ink, 1.1);
    P.S('tb', O.acc, 1.3);
  }
  // Father's court: a tennis court and the serve he was known for, his trophy; then the cane, the walker, the wheelchair.
  function court(c, O) {
    if (O.a < 0.01) return;
    const P = stage(c, O, { dy: 0.03, box: [-1, -0.6, 1, 0.55] }),
      { p, gr } = P;
    const cu = 0.15,
      yH = -0.7,
      A = 0.82,
      pr = (X, z) => {
        const s = 1 / (1 + 1.1 * z);
        return [cu + X * 0.8 * s, yH + A * s];
      };
    const ln = (X0, z0, X1, z1) => {
      const a = pr(X0, z0),
        b = pr(X1, z1);
      P.L('ct', a[0], a[1], b[0], b[1]);
    };
    ln(-1, 0, 1, 0);
    ln(-1, 1, 1, 1);
    ln(-1, 0, -1, 1);
    ln(1, 0, 1, 1);
    ln(-0.75, 0, -0.75, 1);
    ln(0.75, 0, 0.75, 1);
    ln(-0.75, 0.23, 0.75, 0.23);
    ln(-0.75, 0.77, 0.75, 0.77);
    ln(0, 0.23, 0, 0.77);
    ln(0, 0, 0, 0.015);
    ln(0, 1, 0, 0.985);
    const court = [pr(-1, 0), pr(1, 0), pr(1, 1), pr(-1, 1)];
    P.H('surf', court, 0.05, 0, 0);
    P.S('surf', O.ink2, 0.5, 0.25);
    // net
    const nl = pr(-1.08, 0.5),
      nr = pr(1.08, 0.5),
      nh = 0.07;
    const net = [
      [nl[0], nl[1]],
      [nr[0], nr[1]],
      [nr[0], nr[1] - nh],
      [nl[0], nl[1] - nh],
    ];
    P.KO(net, 0.5);
    P.H('net', net, 0.008, PI / 4);
    P.H('net', net, 0.008, -PI / 4);
    P.L('ct', nl[0], nl[1] - nh, nr[0], nr[1] - nh);
    P.L('ct', nl[0], nl[1], nl[0], nl[1] - nh - 0.01);
    P.L('ct', nr[0], nr[1], nr[0], nr[1] - nh - 0.01);
    P.S('net', O.ink2, 0.5, 0.6);
    P.S('ct', O.ink, 0.9);
    // the serve: toss above the near baseline, arc into the far service box
    const st = pr(0.35, -0.02),
      land = pr(-0.35, 0.66);
    const sx = st[0],
      sy = st[1] - 0.5,
      arc = (t) => {
        const u = lerp(sx, land[0], t),
          v = lerp(sy, land[1], t) - Math.sin(t * PI) * 0.08 * (1 - t);
        return [u, v];
      };
    P.C('srv', 40, arc);
    P.S('srv', O.acc, 1, 0.85, [3, 4]);
    P.L('toss', st[0], st[1], sx, sy);
    P.S('toss', O.ink2, 0.8, 0.6, [1, 3]);
    const bt = fr(p * 0.35),
      bq = arc(bt);
    P.FC(bq[0], bq[1], 0.018, O.acc);
    P.E('bl', land[0], land[1], 0.03, 0.008);
    P.S('bl', O.acc, 1);
    // the row of objects: trophy, cane, walker, wheelchair
    const gy = 0.5,
      f = (k) => sm(gr * 1.8 - k * 0.25);
    P.L('tl', -0.85, gy + 0.06, 0.95, gy + 0.06);
    P.S('tl', O.ink2, 0.8, 0.7, [1, 4]);
    let a = f(0),
      u = -0.68;
    if (a > 0.01) {
      const cup = [];
      for (let j = 0; j <= 12; j++) {
        const an = (j / 12) * PI;
        cup.push([u + Math.cos(an) * 0.08, gy - 0.2 + Math.sin(an) * 0.1]);
      }
      P.KO(cup.concat([[u - 0.08, gy - 0.2]]), a);
      P.PL('ob', cup, 0);
      P.L('ob', u - 0.08, gy - 0.2, u + 0.08, gy - 0.2);
      P.E('ob', u - 0.09, gy - 0.16, 0.035, 0.04, PI * 0.5, PI * 1.5);
      P.E('ob', u + 0.09, gy - 0.16, 0.035, 0.04, -PI * 0.5, PI * 0.5);
      P.L('ob', u - 0.01, gy - 0.1, u - 0.015, gy - 0.04);
      P.L('ob', u + 0.01, gy - 0.1, u + 0.015, gy - 0.04);
      P.PL('ob', rectP(u - 0.06, gy - 0.04, u + 0.06, gy), 1);
      P.H('obh', cup, 0.012, 0.6);
      P.T('6', u - 0.15, gy + 0.05, 0.04, O.ink2, a);
    }
    a = f(1);
    u = -0.25;
    if (a > 0.01) {
      P.L('ob2', u + 0.02, gy, u - 0.02, gy - 0.24);
      P.E('ob2', u - 0.045, gy - 0.24, 0.025, 0.025, -PI, 0);
    }
    a = f(2);
    u = 0.15;
    if (a > 0.01) {
      P.PL(
        'ob2',
        [
          [u - 0.08, gy],
          [u - 0.06, gy - 0.2],
          [u + 0.06, gy - 0.2],
          [u + 0.08, gy],
        ],
        0,
      );
      P.L('ob2', u - 0.07, gy - 0.1, u + 0.07, gy - 0.1);
      P.L('ob2', u - 0.06, gy - 0.2, u - 0.07, gy - 0.24);
      P.L('ob2', u + 0.06, gy - 0.2, u + 0.07, gy - 0.24);
      P.E('ob2', u - 0.08, gy - 0.012, 0.012, 0.012);
    }
    a = f(3);
    u = 0.62;
    if (a > 0.01) {
      const wr = 0.11,
        wcx = u - 0.02,
        wcy = gy - wr;
      P.E('ob2', wcx, wcy, wr, wr);
      P.E('ob2', wcx, wcy, wr * 0.85, wr * 0.85);
      for (let j = 0; j < 8; j++) {
        const an = (j / 8) * PI + p * 0.6;
        P.L(
          'ob2',
          wcx + Math.cos(an) * wr * 0.85,
          wcy + Math.sin(an) * wr * 0.85,
          wcx - Math.cos(an) * wr * 0.85,
          wcy - Math.sin(an) * wr * 0.85,
        );
      }
      P.PL(
        'ob2',
        [
          [u - 0.12, gy - 0.32],
          [u - 0.08, gy - 0.13],
          [u + 0.1, gy - 0.13],
        ],
        0,
      );
      P.L('ob2', u - 0.12, gy - 0.32, u - 0.17, gy - 0.33);
      P.L('ob2', u + 0.1, gy - 0.13, u + 0.14, gy - 0.05);
      P.E('ob2', u + 0.14, gy - 0.025, 0.025, 0.025);
      P.L('ob2', u - 0.06, gy - 0.2, u + 0.08, gy - 0.2);
      P.T('21', u + 0.24, gy + 0.05, 0.04, O.ink2, a);
    }
    P.S('obh', O.acc, 0.7, 0.8);
    P.S('ob', O.acc, 1.2);
    P.S('ob2', O.ink, 1.1);
  }
  // Every three weeks: a year of weeks, chemo every third, a scan every ninth, the later rows dissolving into mist (James 4).
  function calendar(c, O) {
    if (O.a < 0.01) return;
    const P = stage(c, O, { dy: 0.03, box: [-1, -0.55, 1, 0.55] }),
      { p, gr } = P;
    const cs = 0.13,
      u0 = -0.845,
      v0 = 0.38,
      rows = 6,
      cols = 13,
      shown = Math.floor(rows * cols * sm(O.a * 1.25));
    for (let r = 0; r < rows; r++)
      for (let q = 0; q < cols; q++) {
        const k = r * cols + q;
        if (k >= shown) continue;
        const u = u0 + q * cs,
          v = v0 - r * cs,
          fade = r < 3 ? 1 : Math.max(0, 1 - (r - 2.6) * 0.4);
        const kk = r < 3 ? 'g' : 'gf';
        if (r < 3) P.PL(kk, rectP(u - cs * 0.42, v - cs * 0.42, u + cs * 0.42, v + cs * 0.42), 1);
        else {
          P.L(kk, u - cs * 0.42, v + cs * 0.42, u + cs * 0.42, v + cs * 0.42);
          if (R(k, 5) < fade) P.L(kk, u - cs * 0.42, v - cs * 0.42, u - cs * 0.42, v + cs * 0.42);
        }
        if (k % 3 == 0 && R(k, 7) < fade * 1.2) P.DOT(r < 3 ? 'ch' : 'chf', u, v, 0.022);
        if (k % 9 == 0 && R(k, 8) < fade * 1.2) {
          P.E(r < 3 ? 'sc' : 'scf', u, v, 0.05, 0.05);
          P.E(r < 3 ? 'sc' : 'scf', u, v, 0.036, 0.036);
        }
      }
    P.S('g', O.ink, 0.8);
    P.S('gf', O.ink2, 0.7, 0.6);
    P.FL('ch', O.acc);
    P.FL('chf', O.acc, 0.45);
    P.S('sc', O.ink, 1);
    P.S('scf', O.ink2, 0.8, 0.5);
    // mist
    for (let j = 0; j < 16; j++) {
      const v = -0.08 - j * 0.035,
        amp = 0.012 + 0.01 * R(j, 3);
      P.C('mist', 60, (t) => {
        const u = -1.05 + 2.1 * t,
          x = t * 9 + p * 0.5 * (j % 2 ? 1 : -1) + j;
        const on = Math.sin(x * 1.3 + j) > -0.2;
        return on ? [u, v + Math.sin(x) * amp] : null;
      });
    }
    P.S('mist', O.ink2, 0.8, 0.55);
    // legend
    const lv = 0.56,
      la = sm((O.a - 0.5) / 0.3);
    P.FC(-0.8, lv - 0.012, 0.02, O.acc, la);
    P.T('CHEMO EVERY 3 WEEKS', -0.74, lv, 0.04, O.ink, la, 'left');
    P.E('lg', 0.12, lv - 0.012, 0.04, 0.04);
    P.E('lg', 0.12, lv - 0.012, 0.028, 0.028);
    P.S('lg', O.ink, 1, la);
    P.T('SCAN EVERY 9', 0.19, lv, 0.04, O.ink, la, 'left');
    // a toy car rolling along the bottom edge
    const tu = -0.9 + fr(p * 0.12) * 1.7;
    toyCar(P, 'tc', tu, 0.5, 0.13, 0);
    P.S('tc', O.acc, 1, 0.9);
  }
  K.register('doesmysonknowyou', { id: 'toycars', label: 'Toy cars', draw: toycars });
  K.register('doesmysonknowyou', { id: 'court', label: "Father's court", draw: court });
  K.register('doesmysonknowyou', { id: 'calendar', label: 'Every three weeks', draw: calendar });
  /* ================= ...AND I SHOW YOU HOW DEEP THE RABBIT HOLE GOES ================= */
  // Eight pills: the story's eight colours, one section each, with the power each one gives; a rabbit hole at the centre.
  const PILLS = [
    ['YELLOW', 'eye'],
    ['GREEN', 'bird'],
    ['BLUE', 'star'],
    ['ORANGE', 'tool'],
    ['RED', 'bell'],
    ['PINK', 'heart'],
    ['GREY', 'chip'],
    ['BLACK', 'glass'],
  ];
  function emblem(P, k, kind, u, v, s) {
    if (kind == 'eye') {
      P.C(k, 14, (t) => [u - s + 2 * s * t, v - s * 0.55 * Math.sin(t * PI)]);
      P.C(k, 14, (t) => [u - s + 2 * s * t, v + s * 0.55 * Math.sin(t * PI)]);
      P.E(k, u, v, s * 0.3, s * 0.3);
    }
    if (kind == 'bird') {
      P.C(k, 10, (t) => [u - s + s * t, v - s * 0.5 * Math.sin(t * PI)]);
      P.C(k, 10, (t) => [u + s * t, v - s * 0.5 * Math.sin(t * PI)]);
    }
    if (kind == 'star') {
      for (let j = 0; j < 4; j++) {
        const an = (j * PI) / 2;
        P.L(k, u, v, u + Math.cos(an) * s, v + Math.sin(an) * s);
      }
      for (let j = 0; j < 4; j++) {
        const an = (j * PI) / 2 + PI / 4;
        P.L(k, u, v, u + Math.cos(an) * s * 0.45, v + Math.sin(an) * s * 0.45);
      }
    }
    if (kind == 'tool') {
      P.L(k, u - s * 0.7, v + s * 0.7, u + s * 0.35, v - s * 0.35);
      P.E(k, u + s * 0.5, v - s * 0.5, s * 0.35, s * 0.35, PI * 0.25 + 0.6, PI * 0.25 + TAU - 0.6);
    }
    if (kind == 'bell') {
      P.L(k, u - s * 0.6, v, u + s * 0.6, v);
      P.PL(k, rectP(u - s, v - s * 0.45, u - s * 0.65, v + s * 0.45), 1);
      P.PL(k, rectP(u + s * 0.65, v - s * 0.45, u + s, v + s * 0.45), 1);
    }
    if (kind == 'heart') {
      P.C(k, 24, (t) => {
        const a = t * TAU,
          x = 16 * Math.pow(Math.sin(a), 3),
          y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
        return [u + (x / 17) * s, v + (y / 17) * s];
      });
    }
    if (kind == 'chip') {
      P.PL(k, rectP(u - s * 0.6, v - s * 0.6, u + s * 0.6, v + s * 0.6), 1);
      for (let j = -1; j <= 1; j++) {
        P.L(k, u + j * s * 0.35, v - s * 0.6, u + j * s * 0.35, v - s);
        P.L(k, u + j * s * 0.35, v + s * 0.6, u + j * s * 0.35, v + s);
        P.L(k, u - s * 0.6, v + j * s * 0.35, u - s, v + j * s * 0.35);
        P.L(k, u + s * 0.6, v + j * s * 0.35, u + s, v + j * s * 0.35);
      }
    }
    if (kind == 'glass') {
      P.PL(
        k,
        [
          [u - s * 0.6, v - s],
          [u + s * 0.6, v - s],
          [u - s * 0.6, v + s],
          [u + s * 0.6, v + s],
        ],
        1,
      );
      P.L(k, u - s * 0.75, v - s, u + s * 0.75, v - s);
      P.L(k, u - s * 0.75, v + s, u + s * 0.75, v + s);
    }
  }
  function pills(c, O) {
    if (O.a < 0.01) return;
    const P = stage(c, O, { dy: 0.08, box: [-1, -0.68, 1, 0.5] }),
      { p, gr } = P;
    const ox = 0.0,
      oy = 0.32,
      Rr = 0.82;
    // the rabbit hole: rings narrowing into the dark
    for (let k = 0; k < 9; k++) {
      const t = k / 9,
        ru = 0.36 * (1 - t * 0.85),
        rv = 0.1 * (1 - t * 0.8),
        yy = oy + t * 0.06 + Math.sin(p * 0.8 + k) * 0.004;
      P.E('hole', ox, yy, ru, rv, 0, TAU, Math.sin(p * 0.3) * 0.02);
    }
    const core = [];
    for (let j = 0; j < 20; j++) {
      const an = (j / 20) * TAU;
      core.push([ox + Math.cos(an) * 0.12, oy + 0.05 + Math.sin(an) * 0.035]);
    }
    P.F(core, O.ink, 0.85);
    P.S('hole', O.ink, 0.8, 0.8);
    PILLS.forEach(([name, kind], k) => {
      const ap = sm(gr * 2.2 - k * 0.13);
      if (ap < 0.01) return;
      const an = PI * 1.07 + (k / 7) * PI * 0.86,
        ca = Math.cos(an),
        sa = Math.sin(an),
        r = Rr - (1 - ap) * 0.25;
      const cu = ox + ca * r,
        cv = oy + sa * r * 0.95,
        L = 0.085,
        W = 0.042,
        ax = ca,
        ay = sa,
        nx = -ay,
        ny = ax,
        cap = (s0, s1) => {
          const o = [];
          for (let j = 0; j <= 10; j++) {
            const t = j / 10,
              aa = s0 + (s1 - s0) * t;
            o.push([Math.cos(aa), Math.sin(aa)]);
          }
          return o;
        };
      const half = (sg) => {
        const o = [
            [cu - nx * W, cv - ny * W],
            [cu + nx * W, cv + ny * W],
          ],
          ex = cu + ax * L * sg,
          ey = cv + ay * L * sg;
        for (let j = 0; j <= 12; j++) {
          const t = j / 12,
            dx = nx * Math.cos(t * PI) + ax * sg * Math.sin(t * PI),
            dy = ny * Math.cos(t * PI) + ay * sg * Math.sin(t * PI);
          o.push([ex + dx * W, ey + dy * W]);
        }
        return o;
      };
      const inner = half(-1),
        outer = half(1);
      P.KO(inner.concat());
      P.KO(outer);
      const sh = 'pf' + k;
      if (name == 'YELLOW' || name == 'ORANGE') {
        name == 'YELLOW' ? P.F(inner, O.acc2, 1) : P.H(sh, inner, 0.009, an + 0.8);
      } else if (name == 'RED') P.F(inner, O.acc, 1);
      else if (name == 'BLACK') P.F(inner, O.ink, 1);
      else if (name == 'GREY') P.F(inner, O.ink2, 0.45);
      else if (name == 'GREEN') P.H(sh, inner, 0.008, an + PI / 4);
      else if (name == 'BLUE') {
        P.H(sh, inner, 0.009, an + PI / 4);
        P.H(sh, inner, 0.009, an - PI / 4);
      } else if (name == 'PINK') P.H(sh, inner, 0.012, an);
      P.S(sh, name == 'ORANGE' ? O.acc2 : name == 'PINK' ? O.acc : O.ink, 0.8, ap);
      P.PL('pl' + k, inner, 1);
      P.PL('pl' + k, outer, 1);
      P.S('pl' + k, O.ink, 1.1, ap);
      P.T(
        name,
        ox + ca * (r + 0.17),
        oy + sa * (r + 0.17) * 0.95 + 0.015,
        0.036,
        name == 'RED' || name == 'PINK' ? O.acc : O.ink,
        ap,
      );
      emblem(P, 'em' + k, kind, ox + ca * (r - 0.2), oy + sa * (r - 0.2) * 0.95, 0.035);
      P.S('em' + k, k == 4 ? O.acc : O.ink2, 1, ap);
    });
  }
  // End of time: the epilogue. A station at the galactic core with almost no stars left, and a giant turbine Red turns by hand.
  function turbine(c, O) {
    if (O.a < 0.01) return;
    const P = stage(c, O, { dy: 0.03, box: [-1, -0.62, 1, 0.62] }),
      { p, gr } = P;
    const tx = 0.25,
      ty = 0,
      TR = 0.42 * (0.7 + 0.3 * gr);
    // what is left of the galaxy: a faint spiral and a few dying stars
    for (let arm = 0; arm < 2; arm++)
      P.C('gal', 90, (t) => {
        const r = 0.08 + t * 1.05,
          an = arm * PI + t * 5.2 + p * 0.05;
        return R(Math.floor(t * 90), arm + 3) < 0.6
          ? [tx + Math.cos(an) * r * 1.1, ty + Math.sin(an) * r * 0.45]
          : null;
      });
    P.S('gal', O.ink2, 0.7, 0.35);
    for (let k = 0; k < 14; k++) {
      const u = -1 + R(k, 101) * 2,
        v = -0.62 + R(k, 102) * 1.24;
      P.DOTpx(k < 4 ? 'sa' : 'sb', u, v, (k < 4 ? 1.5 : 0.9) * P.sc);
    }
    P.FL('sb', O.ink2, 0.5);
    P.FL('sa', O.acc2, 0.8);
    // station: ring frame with modules
    P.E('fr', tx, ty, TR + 0.08, TR + 0.08);
    P.E('fr', tx, ty, TR + 0.03, TR + 0.03);
    for (const s of [-1, 1]) {
      const mx = tx + s * (TR + 0.2);
      P.L('fr', tx + s * (TR + 0.08), ty - 0.03, mx - s * 0.07, ty - 0.03);
      P.L('fr', tx + s * (TR + 0.08), ty + 0.03, mx - s * 0.07, ty + 0.03);
      const md = rectP(mx - 0.07, ty - 0.11, mx + 0.07, ty + 0.11);
      P.KO(md);
      P.PL('fr', md, 1);
      for (let j = 1; j < 4; j++) P.L('fr2', mx - 0.07, ty - 0.11 + j * 0.055, mx + 0.07, ty - 0.11 + j * 0.055);
      P.E('fr', mx, ty - 0.13, 0.04, 0.02, PI, TAU);
    }
    for (let j = 0; j < 4; j++) {
      const an = (j * PI) / 2 + PI / 4;
      P.L(
        'fr2',
        tx + Math.cos(an) * (TR + 0.08),
        ty + Math.sin(an) * (TR + 0.08),
        tx + Math.cos(an) * (TR + 0.16),
        ty + Math.sin(an) * (TR + 0.16),
      );
    }
    P.S('fr2', O.ink2, 0.8);
    P.S('fr', O.ink, 1);
    // the turbine: curved blades turning with the scroll
    const rot = p * 1.3;
    P.E('tb', tx, ty, TR, TR);
    for (let j = 0; j < 14; j++) {
      const a0 = rot + (j / 14) * TAU;
      P.C('tb', 16, (t) => {
        const r = 0.07 + t * (TR - 0.07),
          an = a0 + t * 0.9;
        return [tx + Math.cos(an) * r, ty + Math.sin(an) * r];
      });
      P.C('tbh', 12, (t) => {
        const r = 0.1 + t * (TR - 0.12),
          an = a0 + 0.12 + t * 0.9;
        return [tx + Math.cos(an) * r, ty + Math.sin(an) * r];
      });
    }
    P.S('tbh', O.ink2, 0.6, 0.6);
    P.S('tb', O.ink, 1.05);
    // hub and crank with the red pill
    P.FC(tx, ty, 0.075, O.paper);
    P.E('hb', tx, ty, 0.075, 0.075);
    const ca = rot * 1.0,
      hx = tx + Math.cos(ca) * 0.2,
      hy = ty + Math.sin(ca) * 0.2;
    P.L('cr', tx, ty, hx, hy);
    P.E('cr', hx, hy, 0.025, 0.025);
    P.L('cr', hx, hy, hx + 0.06, hy - 0.04);
    P.S('cr', O.ink, 2.2);
    P.S('hb', O.ink, 1.1);
    const pl = [];
    for (let j = 0; j <= 10; j++) {
      const an = PI / 2 + (PI * j) / 10;
      pl.push([tx - 0.022 + Math.cos(an) * 0.022, ty + Math.sin(an) * 0.022]);
    }
    for (let j = 0; j <= 10; j++) {
      const an = -PI / 2 + (PI * j) / 10;
      pl.push([tx + 0.022 + Math.cos(an) * 0.022, ty + Math.sin(an) * 0.022]);
    }
    P.F(pl, O.acc, 1);
    P.T('GALACTIC CORE · END OF TIME', tx, ty + TR + 0.22, 0.038, O.ink2, sm((O.a - 0.5) / 0.3));
  }
  // Green's dive: sparrow, then shark, then blue whale, and the harpoon.
  const SHARK = [
    [1, 0],
    [0.86, -0.07],
    [0.62, -0.11],
    [0.52, -0.12],
    [0.42, -0.31],
    [0.36, -0.12],
    [0.16, -0.08],
    [0.06, -0.04],
    [-0.1, -0.3],
    [-0.02, -0.01],
    [-0.08, 0.17],
    [0.06, 0.04],
    [0.3, 0.08],
    [0.48, 0.09],
    [0.42, 0.25],
    [0.58, 0.09],
    [0.86, 0.06],
  ];
  const WHALE = [
    [1, 0.0],
    [0.97, -0.04],
    [0.8, -0.075],
    [0.45, -0.07],
    [0.27, -0.065],
    [0.22, -0.1],
    [0.19, -0.06],
    [0.08, -0.025],
    [-0.01, -0.02],
    [-0.09, -0.12],
    [-0.06, 0],
    [-0.09, 0.11],
    [-0.01, 0.02],
    [0.1, 0.035],
    [0.4, 0.07],
    [0.66, 0.075],
    [0.6, 0.17],
    [0.7, 0.07],
    [0.9, 0.05],
    [0.98, 0.03],
  ];
  function green(c, O) {
    if (O.a < 0.01) return;
    const P = stage(c, O, { dy: 0.04, box: [-0.9, -0.65, 1, 0.62] }),
      { p, gr } = P;
    const sea = -0.25;
    P.C('sea', 80, (t) => [-1 + 2 * t, sea + Math.sin(t * 26 + p * 2) * 0.008]);
    P.C('sea', 80, (t) => [-1 + 2 * t, sea + 0.02 + Math.sin(t * 22 - p * 1.6 + 1) * 0.006]);
    for (let j = 0; j < 20; j++) {
      const v = sea + 0.07 + j * 0.042,
        n = 1 + Math.floor(j / 5);
      for (let k = 0; k < n; k++) {
        const u = -1 + 2 * fr(R(j, k) + p * 0.02),
          l = 0.05 + 0.06 * R(j, k + 5);
        P.L('sw', u, v, u + l, v);
      }
    }
    P.S('sw', O.ink2, 0.7, 0.4);
    P.S('sea', O.ink, 0.9);
    const s1 = sm(gr * 2),
      s2 = sm(gr * 2 - 0.4),
      s3 = sm(gr * 2 - 0.8);
    // sparrow in flight
    const bx = -0.3,
      by = -0.5 - Math.sin(p * 2) * 0.02;
    if (s1 > 0.01) {
      const fl = Math.sin(p * 5) * 0.04;
      P.E('sp', bx, by, 0.07, 0.03, 0, TAU, -0.1);
      P.FC(bx + 0.07, by - 0.015, 0.025, O.paper, s1);
      P.E('sp', bx + 0.07, by - 0.015, 0.025, 0.025);
      P.PL(
        'sp',
        [
          [bx + 0.095, by - 0.02],
          [bx + 0.12, by - 0.01],
          [bx + 0.093, by - 0.005],
        ],
        0,
      );
      P.DOT('spe', bx + 0.075, by - 0.02, 0.005);
      P.PL(
        'sp',
        [
          [bx - 0.065, by],
          [bx - 0.14, by - 0.02],
          [bx - 0.13, by + 0.02],
          [bx - 0.065, by + 0.01],
        ],
        0,
      );
      P.C('sp', 12, (t) => [bx - 0.02 + t * 0.12, by - 0.02 - Math.sin(t * PI) * (0.12 + fl) - t * 0.02]);
      P.C('sp', 12, (t) => [bx - 0.04 + t * 0.1, by - 0.02 - Math.sin(t * PI) * (0.08 + fl * 0.6)]);
      P.H(
        'sph',
        [
          [bx - 0.06, by - 0.01],
          [bx + 0.05, by - 0.03],
          [bx + 0.05, by + 0.02],
          [bx - 0.06, by + 0.02],
        ],
        0.01,
        0.6,
      );
      P.S('sph', O.ink2, 0.6, s1);
      P.FL('spe', O.ink, s1);
      P.S('sp', O.ink, 1, s1);
    }
    // shark
    const shx = 0.15 + Math.sin(p * 0.7) * 0.04,
      shy = 0.06,
      SL = 0.5;
    if (s2 > 0.01) {
      const pts = xf(SHARK, shx + SL / 2, shy, SL, -1);
      P.KO(pts, s2);
      P.PL('sh', pts, 1);
      for (let j = 0; j < 3; j++)
        P.L(
          'sh',
          shx + SL / 2 - 0.27 * SL - j * 0.02,
          shy - 0.035,
          shx + SL / 2 - 0.25 * SL - j * 0.02,
          shy + 0.02,
        );
      P.DOT('she', shx + SL / 2 - 0.12 * SL, shy - 0.025, 0.007);
      P.H(
        'shh',
        pts.filter((q) => q[1] < shy + 0.0),
        0.012,
        0.15,
      );
      P.S('shh', O.ink2, 0.6, s2 * 0.8);
      P.FL('she', O.ink, s2);
      P.S('sh', O.ink, 1.05, s2);
    }
    // blue whale with ventral pleats, and the harpoon
    const wx = -0.55,
      wy = 0.44,
      WL = 1.35;
    if (s3 > 0.01) {
      const pts = xf(WHALE, wx, wy, WL);
      P.KO(pts, s3);
      P.PL('wh', pts, 1);
      for (let j = 0; j < 6; j++) {
        const y = wy + 0.02 + (j * 0.012 * WL) / 1.35;
        P.L('wh2', wx + WL * 0.62, y + 0.03, wx + WL * 0.93, y + 0.0);
      }
      P.DOT('whe', wx + WL * 0.86, wy + 0.005, 0.008);
      P.H(
        'whh',
        pts.filter((q) => q[1] < wy + 0.01),
        0.014,
        -0.08,
      );
      P.S('whh', O.ink2, 0.6, s3 * 0.8);
      P.S('wh2', O.ink2, 0.7, s3);
      P.FL('whe', O.ink, s3);
      P.S('wh', O.ink, 1.1, s3);
      const hz = sm((O.a - 0.65) / 0.3);
      if (hz > 0.01) {
        const hu = wx + WL * 0.45,
          hv = wy - 0.09,
          su = 0.95,
          sv = sea - 0.35,
          eu = lerp(su, hu, hz),
          ev = lerp(sv, hv, hz);
        P.C('hp', 30, (t) => [lerp(su, eu, t), lerp(sv, ev, t) + Math.sin(t * PI) * 0.05 * (1 - hz * 0.6)]);
        const an = Math.atan2(hv - sv, hu - su),
          ca = Math.cos(an),
          sa = Math.sin(an);
        P.L('hp', eu, ev, eu - ca * 0.08, ev - sa * 0.08);
        P.PL(
          'hp',
          [
            [eu - ca * 0.05 + sa * 0.025, ev - sa * 0.05 - ca * 0.025],
            [eu, ev],
            [eu - ca * 0.05 - sa * 0.025, ev - sa * 0.05 + ca * 0.025],
          ],
          0,
        );
        P.S('hp', O.acc, 1.3, hz);
      }
    }
    // transformation path
    P.C('tf', 30, (t) =>
      t < 0.5
        ? [lerp(bx + 0.05, shx - 0.05, t * 2) + Math.sin(t * 2 * PI) * 0.1, lerp(by + 0.06, shy - 0.1, t * 2)]
        : [
            lerp(shx, wx + WL * 0.4, (t - 0.5) * 2) - Math.sin((t - 0.5) * 2 * PI) * 0.12,
            lerp(shy + 0.1, wy - 0.1, (t - 0.5) * 2),
          ],
    );
    P.S('tf', O.acc, 0.9, 0.7 * gr, [2, 4]);
    P.T('SPARROW', bx, by + 0.09, 0.034, O.ink2, s1);
    P.T('SHARK', shx, shy + 0.15, 0.034, O.ink2, s2);
    P.T('BLUE WHALE', wx + WL * 0.35, wy + 0.16, 0.034, O.ink2, s3);
  }
  K.register('rabbithole', { id: 'pills', label: 'Eight pills', draw: pills });
  K.register('rabbithole', { id: 'turbine', label: 'End of time', draw: turbine });
  K.register('rabbithole', { id: 'green', label: "Green's dive", draw: green });
})();
