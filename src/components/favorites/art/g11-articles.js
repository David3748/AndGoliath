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

  K.register('lookingforalice', { id: 'banks', label: 'Two banks', draw: banks });

  /* ================= THE HAVES AND THE HAVE-YACHTS ================= */
  // a side-profile yacht glyph at stern (u0,v0 = waterline at stern), length L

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

  // Crew and guests: a cutaway deck plan; a dozen guests above, up to fifty crew bunked below.

  K.register('haveyachts', { id: 'gigayacht', label: 'Gigayacht', draw: gigayacht });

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

  // Kano: the earthen, pinnacled wall and gate of the Emir's palace in dust haze; camels from the market pass in front.

  K.register('nigeria', { id: 'stilts', label: 'Stilt town', draw: stilts });

  /* ================= THE COPENHAGEN INTERPRETATION OF ETHICS ================= */

  // Homeless Hotspots: SXSW, Austin, March 2012. A volunteer holds a WiFi placard; the signal spreads to the phones around; $20 a day. The Texas Capitol dome stands behind.

  // Case files: four of the essay's examples as specimen plates, each one stamped with blame.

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

  // Every three weeks: a year of weeks, chemo every third, a scan every ninth, the later rows dissolving into mist (James 4).

  K.register('doesmysonknowyou', { id: 'toycars', label: 'Toy cars', draw: toycars });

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

  // Green's dive: sparrow, then shark, then blue whale, and the harpoon.

  K.register('rabbithole', { id: 'pills', label: 'Eight pills', draw: pills });

})();
