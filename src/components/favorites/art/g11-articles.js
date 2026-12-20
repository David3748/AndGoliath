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
    c.save();
    const P = stage(c, O, { dy: 0.06, box: [-1.05, -0.9, 1, 0.5] }),
      { p, gr } = P;
    const rc = (t) => [-1.08 + 2.1 * t, 0.1 + 0.34 * Math.sin(t * 4.2 - 0.9) - 0.22 * t],
      hw = (t) => 0.068 + 0.032 * t;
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
    // banks, subtle cut-bank shadow depth on the upper shoreline, and flowing water
    const upperPts = [],
      lowerPts = [],
      bankShadow = [];
    for (let j = 0; j <= 80; j++) {
      const t = j / 80;
      upperPts.push(off(t, -hw(t)));
      lowerPts.push(off(t, hw(t)));
      bankShadow.push(off(t, -hw(t) + 0.016));
    }
    const shadowPoly = upperPts.concat(bankShadow.slice().reverse());
    P.H('banksh', shadowPoly, 0.011, 0.55);
    P.C('bank2', 80, (t) => off(t, -hw(t) - 0.012));
    P.C('bank2', 80, (t) => off(t, hw(t) + 0.012));
    P.C('bank', 90, (t) => off(t, hw(t)));
    P.C('bank', 90, (t) => off(t, -hw(t)));
    // delicate current lines aligned along the bend tangent
    for (let j = 0; j < 52; j++) {
      const t = fr(j / 52 + p * 0.028),
        s = (R(j, 3) - 0.45) * hw(t) * 1.48,
        q = off(t, s),
        n = nrm(t),
        l = 0.024 + 0.026 * R(j, 4);
      P.C('water', 6, (u) => {
        const dt = (u - 0.5) * 0.03 * (l / 0.03),
          tt = cl(t + dt, 0.005, 0.995),
          qq = off(tt, s + Math.sin(u * PI) * 0.003);
        return qq;
      });
    }
    // shoreline sedge/reeds and tiny bank pebbles
    for (let j = 0; j < 28; j++) {
      const t = R(j, 7),
        sd = R(j, 8) < 0.5 ? 1 : -1;
      if (Math.abs(t - 0.6) < 0.08) continue;
      const q = off(t, sd * (hw(t) + 0.03 + 0.035 * R(j, 9))),
        h0 = 0.03 + 0.022 * R(j, 15);
      for (let k = -1; k <= 1; k++) {
        const tipX = q[0] + k * 0.013 + (R(j, k + 18) - 0.5) * 0.008,
          tipY = q[1] - h0 * (k === 0 ? 1.15 : 0.85);
        P.C('reed', 5, (u) => [lerp(q[0], tipX, u), lerp(q[1], tipY, u) - Math.sin(u * PI) * 0.004]);
      }
    }
    for (let j = 0; j < 18; j++) {
      const t = 0.04 + 0.92 * R(j, 23),
        sd = R(j, 24) < 0.5 ? -1 : 1;
      if (Math.abs(t - 0.6) < 0.07) continue;
      const q = off(t, sd * (hw(t) + 0.018 + 0.012 * R(j, 25)));
      P.DOT('peb', q[0], q[1], 0.0045 + 0.003 * R(j, 26));
    }
    // sculpted deciduous riverbank trees with branching trunks and crescent shadow hatching
    const drawTree = (x, y, hgt, seed, lean) => {
      // grounded contact shadow ellipse
      const shPts = [];
      for (let j = 0; j < 12; j++) {
        const an = (j / 12) * TAU;
        shPts.push([x + 0.018 + Math.cos(an) * hgt * 0.16, y + 0.004 + Math.sin(an) * 0.011]);
      }
      P.F(shPts, O.ink2, 0.18);
      // tapered trunk & root flare
      const tx = x + lean * hgt * 0.12,
        ty = y - hgt * 0.42;
      P.L('tree', x - 0.009, y + 0.004, x - 0.003, ty);
      P.L('tree', x + 0.009, y + 0.004, x + 0.004, ty);
      P.L('tree', x - 0.02, y + 0.006, x - 0.006, y - 0.008);
      P.L('tree', x + 0.022, y + 0.005, x + 0.006, y - 0.009);
      // inner branches peeking into crown
      P.L('tree', tx, ty + hgt * 0.08, tx - hgt * 0.08, ty - hgt * 0.1);
      P.L('tree', tx, ty + hgt * 0.05, tx + hgt * 0.09, ty - hgt * 0.13);
      // organic multi-lobe poplar/birch canopy
      const cy = y - hgt * 0.62,
        rx = hgt * (0.2 + 0.04 * R(seed, 1)),
        ry = hgt * 0.38,
        crown = [];
      for (let j = 0; j < 20; j++) {
        const an = (j / 20) * TAU,
          lobe =
            1 +
            0.14 * Math.sin(an * 3 + seed * 1.7) +
            0.09 * Math.cos(an * 5 + seed * 2.3) +
            (Math.sin(an) > 0.2 ? -0.1 : 0);
        crown.push([tx + Math.cos(an) * rx * lobe, cy + Math.sin(an) * ry * lobe]);
      }
      P.KO(crown);
      // shadow-side crescent hatch (lower-right away from upper-left light)
      const shade = crown.filter((q) => q[0] - tx > -rx * 0.18 || q[1] - cy > ry * 0.18);
      if (shade.length >= 3) P.H('treeh', shade, 0.011, 0.72 + seed * 0.08);
      P.PL('tree', crown, 1);
      // inner foliage leaf-cluster arcs for handmade texture
      P.C('treeh', 8, (u) => [tx - rx * 0.45 + u * rx * 0.55, cy - ry * 0.2 + Math.sin(u * PI) * 0.016]);
      P.C('treeh', 8, (u) => [tx - rx * 0.2 + u * rx * 0.6, cy + ry * 0.12 + Math.sin(u * PI) * 0.014]);
      // short grass tuft at root
      for (let k = -1; k <= 1; k++)
        P.L('reed', x + k * 0.018, y + 0.005, x + k * 0.025, y - 0.016 - Math.abs(k) * 0.005);
    };
    for (const [t, sd, hgt, sd2, ln] of [
      [0.13, -1, 0.27, 1, -0.35],
      [0.3, 1, 0.23, 2, 0.25],
      [0.83, 1, 0.31, 3, -0.2],
      [0.93, -1, 0.22, 4, 0.3],
    ]) {
      const q = off(t, sd * (hw(t) + 0.105));
      drawTree(q[0], q[1], hgt, sd2, ln);
    }
    P.S('banksh', O.ink2, 0.55, 0.4);
    P.S('water', O.ink2, 0.75, 0.55);
    P.S('peb', O.ink2, 0.85, 0.65);
    P.S('reed', O.ink2, 0.8, 0.75);
    P.S('bank2', O.ink2, 0.6, 0.4);
    P.S('treeh', O.ink2, 0.7, 0.75);
    P.S('tree', O.ink, 0.95);
    P.S('bank', O.ink, 1.15);

    // arched timber footbridge with stone abutments, planked deck, and raised curved handrails
    const tb = 0.6,
      b0 = off(tb, -hw(tb) - 0.055),
      b1 = off(tb, hw(tb) + 0.055),
      nb = nrm(tb),
      tx = nb[2],
      ty = nb[3],
      rl = 0.028;
    // deck arch polygon (slightly lifted at center toward upper-left/up)
    const archH = (t) => -Math.sin(t * PI) * 0.026;
    const deckL = [],
      deckR = [];
    for (let j = 0; j <= 16; j++) {
      const t = j / 16,
        bx = lerp(b0[0], b1[0], t),
        by = lerp(b0[1], b1[1], t) + archH(t);
      deckL.push([bx - tx * rl, by - ty * rl]);
      deckR.push([bx + tx * rl, by + ty * rl]);
    }
    // subtle shadow on the water beneath the bridge
    P.F(
      [
        [b0[0] + tx * rl, b0[1] + ty * rl + 0.008],
        [b1[0] + tx * rl, b1[1] + ty * rl + 0.008],
        [b1[0] + tx * rl * 2.1, b1[1] + ty * rl * 2.1 + 0.012],
        [b0[0] + tx * rl * 2.1, b0[1] + ty * rl * 2.1 + 0.012],
      ],
      O.ink2,
      0.16,
    );
    const deckPoly = deckL.concat(deckR.slice().reverse());
    P.KO(deckPoly);
    // stone abutment footings anchored into each bank
    for (const [end, dir] of [
      [b0, -1],
      [b1, 1],
    ]) {
      const ax = end[0] + nb[0] * dir * 0.012,
        ay = end[1] + nb[1] * dir * 0.012;
      const abut = [
        [ax - tx * (rl + 0.014), ay - ty * (rl + 0.014)],
        [ax + tx * (rl + 0.014), ay + ty * (rl + 0.014)],
        [end[0] + tx * (rl + 0.014), end[1] + ty * (rl + 0.014)],
        [end[0] - tx * (rl + 0.014), end[1] - ty * (rl + 0.014)],
      ];
      P.KO(abut);
      P.PL('br', abut, 1);
    }
    P.PL('br', deckL, 0);
    P.PL('br', deckR, 0);
    // plank seams across deck
    for (let k = 0; k <= 10; k++) {
      const t = k / 10,
        bx = lerp(b0[0], b1[0], t),
        by = lerp(b0[1], b1[1], t) + archH(t);
      P.L('brp', bx - tx * rl, by - ty * rl, bx + tx * rl, by + ty * rl);
    }
    // raised vertical posts and curved handrails on BOTH sides of the bridge
    const railH = 0.036;
    for (const s of [-1, 1]) {
      const rpts = [];
      for (let j = 0; j <= 16; j++) {
        const t = j / 16,
          bx = lerp(b0[0], b1[0], t) + tx * rl * s,
          by = lerp(b0[1], b1[1], t) + ty * rl * s + archH(t);
        rpts.push([bx, by - railH]);
        if (j % 4 === 0) P.L('br', bx, by, bx, by - railH - 0.004);
      }
      P.PL('br', rpts, 0);
    }
    P.S('brp', O.ink2, 0.65, 0.7);
    P.S('br', O.ink, 1.05);

    // the house with her warm lit window, bookcase, easel, and proper brick chimney
    const hx0 = 0.42,
      hx1 = 0.98,
      wt = -0.66,
      wb = -0.28,
      pk = -0.9,
      hmid = (hx0 + hx1) / 2;
    // soft grounded contact shadow beneath house foundation
    P.F(
      [
        [hx0 - 0.02, wb],
        [hx1 + 0.02, wb],
        [hx1 + 0.035, wb + 0.026],
        [hx0 - 0.01, wb + 0.026],
      ],
      O.ink2,
      0.16,
    );
    // brick chimney rising cleanly out of the right roof slope (flushed before roof KO clips its base)
    const ch0 = 0.805,
      ch1 = 0.875,
      chTop = -0.915,
      chBot = -0.715;
    P.KO(rectP(ch0, chTop, ch1, chBot));
    P.PL('ch', rectP(ch0, chTop, ch1, chBot), 1);
    // chimney cap & clay pot
    P.KO(rectP(ch0 - 0.01, chTop - 0.014, ch1 + 0.01, chTop));
    P.PL('ch', rectP(ch0 - 0.01, chTop - 0.014, ch1 + 0.01, chTop), 1);
    P.PL('ch2', rectP(ch0 + 0.018, chTop - 0.036, ch1 - 0.018, chTop - 0.014), 1);
    for (let y = chTop + 0.028; y < chBot - 0.04; y += 0.028) P.L('ch2', ch0, y, ch1, y);
    P.H('chh', rectP(ch0 + (ch1 - ch0) * 0.55, chTop, ch1, chBot - 0.02), 0.014, 0.7);
    P.S('chh', O.ink2, 0.7, 0.75);
    P.S('ch2', O.ink2, 0.65, 0.7);
    P.S('ch', O.ink, 1.05);
    // house body knockout and outline
    const housePoly = [
      [hx0, wb],
      [hx0, wt],
      [hmid, pk],
      [hx1, wt],
      [hx1, wb],
    ];
    P.KO(housePoly);
    // subtle horizontal clapboard wood-siding lines clipped around window and door
    const wx0 = 0.575,
      wx1 = 0.935,
      wy0 = -0.605,
      wy1 = -0.34;
    for (let y = wt + 0.035; y < wb; y += 0.036) {
      if (y > wy0 && y < wy1) {
        P.L('house2', hx0, y, wx0 - 0.01, y);
        P.L('house2', wx1 + 0.01, y, hx1, y);
      } else {
        P.L('house2', hx0, y, hx1, y);
      }
    }
    // stone foundation plinth line
    P.L('house2', hx0, wb - 0.022, hx1, wb - 0.022);
    // roof overhang eaves & fascia thickness
    const ovL = [hx0 - 0.048, wt + 0.032],
      ovP = [hmid, pk - 0.028],
      ovR = [hx1 + 0.048, wt + 0.032];
    const roofBand = [
      ovL,
      ovP,
      ovR,
      [hx1 + 0.038, wt + 0.048],
      [hmid, pk - 0.004],
      [hx0 - 0.038, wt + 0.048],
    ];
    P.KO(roofBand);
    P.PL('house', roofBand, 1);
    // cast shadow strip under gable eaves
    P.H(
      'hatch',
      [
        [hx0, wt],
        [hmid, pk],
        [hx1, wt],
        [hx1, wt + 0.024],
        [hmid, pk + 0.028],
        [hx0, wt + 0.024],
      ],
      0.012,
      -0.4,
    );
    // gable shingle hatching: lighter left slope, denser right slope
    P.H(
      'hatch',
      [
        [hx0, wt],
        [hmid, pk],
        [hmid, wt],
      ],
      0.028,
      0.12,
    );
    P.H(
      'hatch2',
      [
        [hmid, pk],
        [hx1, wt],
        [hmid, wt],
      ],
      0.016,
      0.08,
    );
    P.PL('house', housePoly, 1);
    // warm interior light spill wash around the window (no spiky eyelashes)
    P.F(rectP(wx0 - 0.022, wy0 - 0.014, wx1 + 0.022, wy1 + 0.022), O.acc2, 0.16);
    P.F(rectP(wx0, wy0, wx1, wy1), O.acc2, 0.38);
    // soft warm threshold light spill on the doorstep outside
    P.F(
      [
        [0.468, wb],
        [0.542, wb],
        [0.558, wb + 0.048],
        [0.452, wb + 0.048],
      ],
      O.acc2,
      0.22,
    );
    // bookcase with varied/leaning books and solid shelf ledges
    const sh1 = wy1 - 0.008,
      sh2 = wy0 + 0.118,
      sb0 = wx0 + 0.01,
      sb1 = wx0 + 0.178;
    P.F(rectP(sb0, sh1, sb1, sh1 + 0.008), O.ink, 0.65);
    P.F(rectP(sb0, sh2, sb1, sh2 + 0.008), O.ink, 0.65);
    P.L('in', sb0, wy0 + 0.015, sb0, sh1 + 0.008);
    P.L('in', sb1, wy0 + 0.015, sb1, sh1 + 0.008);
    // bottom row of books
    for (let k = 0; k < 10; k++) {
      const bx = sb0 + 0.01 + k * 0.0155,
        ht = 0.052 + 0.036 * R(k, 21),
        tilt = k === 8 ? 0.014 : k === 3 ? -0.006 : 0;
      P.L('in', bx, sh1, bx + tilt, sh1 - ht);
      if (k % 3 === 1) {
        P.F(
          [
            [bx, sh1],
            [bx + 0.011, sh1],
            [bx + 0.011 + tilt, sh1 - ht],
            [bx + tilt, sh1 - ht],
          ],
          k === 4 ? O.acc : O.ink,
          k === 4 ? 0.68 : 0.2,
        );
      }
      if (k % 2 === 0) P.L('in', bx + tilt, sh1 - ht, bx + 0.012 + tilt, sh1 - ht);
    }
    // upper row of books
    for (let k = 0; k < 9; k++) {
      const bx = sb0 + 0.012 + k * 0.0165,
        ht = 0.042 + 0.032 * R(k, 22),
        tilt = k === 6 ? -0.012 : 0;
      P.L('in', bx, sh2, bx + tilt, sh2 - ht);
      if (k === 2) {
        P.F(
          [
            [bx, sh2],
            [bx + 0.011, sh2],
            [bx + 0.011 + tilt, sh2 - ht],
            [bx + tilt, sh2 - ht],
          ],
          O.acc,
          0.6,
        );
      }
      if (k % 3 === 0) P.L('in', bx + tilt, sh2 - ht, bx + 0.013 + tilt, sh2 - ht);
    }
    // hanging studio pendant lamp above easel/books (gives warm window light a physical source)
    const lx = 0.785;
    P.L('in', lx, wy0, lx, wy0 + 0.036);
    P.F(
      [
        [lx - 0.01, wy0 + 0.036],
        [lx + 0.01, wy0 + 0.036],
        [lx + 0.022, wy0 + 0.056],
        [lx - 0.022, wy0 + 0.056],
      ],
      O.ink,
      0.85,
    );
    P.FC(lx, wy0 + 0.06, 0.008, O.acc2, 0.9);
    // wooden A-frame easel with tilted half-finished canvas of the two banks
    const ex = 0.845,
      eTop = wy0 + 0.058,
      eLedge = wy0 + 0.168;
    // rear leg behind canvas
    P.L('in', ex + 0.004, eTop + 0.02, ex + 0.038, wy1 - 0.004);
    // splayed front legs
    P.L('in', ex, eTop, ex - 0.044, wy1 - 0.002);
    P.L('in', ex, eTop, ex + 0.034, wy1 - 0.002);
    // tilted canvas frame
    const cv = [
      [ex - 0.046, eTop + 0.018],
      [ex + 0.042, eTop + 0.012],
      [ex + 0.045, eLedge],
      [ex - 0.043, eLedge + 0.004],
    ];
    P.KO(cv);
    // half-finished painting wash echoing the river & spot color
    P.F(
      [
        [cv[0][0] + 0.004, cv[0][1] + 0.004],
        [cv[1][0] - 0.012, cv[1][1] + 0.004],
        [cv[1][0] - 0.014, eLedge - 0.038],
        [cv[0][0] + 0.004, eLedge - 0.028],
      ],
      O.acc,
      0.38,
    );
    P.H('paint', [cv[0], [ex + 0.006, eTop + 0.015], [ex - 0.002, eLedge - 0.01], cv[3]], 0.011, -0.65);
    P.PL('in', cv, 1);
    // bottom shelf ledge holding canvas
    P.L('in', ex - 0.054, eLedge + 0.005, ex + 0.052, eLedge + 0.001);
    // framed window casing, projecting sill, and thin casement mullions
    P.PL('house', rectP(wx0, wy0, wx1, wy1), 1);
    P.PL('house', rectP(wx0 - 0.014, wy1, wx1 + 0.014, wy1 + 0.015), 1);
    P.L('house2', (wx0 + wx1) / 2 + 0.002, wy0, (wx0 + wx1) / 2 + 0.002, wy1);
    // framed paneled front door with threshold step & doorknob
    const dx0 = 0.464,
      dx1 = 0.542,
      dy0 = -0.452;
    P.KO(rectP(dx0, dy0, dx1, wb));
    P.PL('house', rectP(dx0, dy0, dx1, wb), 1);
    P.PL('house2', rectP(dx0 + 0.012, dy0 + 0.015, dx1 - 0.012, dy0 + 0.072), 1);
    P.PL('house2', rectP(dx0 + 0.012, dy0 + 0.088, dx1 - 0.012, wb - 0.018), 1);
    P.FC(dx1 - 0.018, dy0 + 0.082, 0.0055, O.acc, 0.9);
    // stone doorstep
    P.KO(rectP(dx0 - 0.012, wb, dx1 + 0.012, wb + 0.016));
    P.PL('house', rectP(dx0 - 0.012, wb, dx1 + 0.012, wb + 0.016), 1);
    P.S('hatch2', O.ink2, 0.65, 0.7);
    P.S('hatch', O.ink2, 0.7, 0.8);
    P.S('house2', O.ink2, 0.65, 0.65);
    P.S('in', O.ink, 0.85);
    P.S('paint', O.acc, 0.95);
    P.S('house', O.ink, 1.1);

    // alternating heel-and-sole footprints along each bank, meeting on the bridge, curving cleanly to the door
    const prog = sm(O.a * 1.5),
      fp = (k, u, v, an, sd) => {
        const ca = Math.cos(an),
          sa = Math.sin(an),
          s = sd * 0.0115,
          fu = u - sa * s,
          fv = v + ca * s;
        // sole oval
        P.E(k, fu + ca * 0.005, fv + sa * 0.005, 0.0095, 0.0052, 0, TAU, an);
        // small heel dot behind
        P.DOT(k, fu - ca * 0.0095, fv - sa * 0.0095, 0.0036);
      };
    const N = 21;
    for (const sd of [-1, 1]) {
      const k = sd < 0 ? 'fa' : 'fb';
      for (let j = 0; j < N; j++) {
        if (j / N > prog * 1.15) break;
        const t = 0.02 + ((tb - 0.065) * j) / N,
          n = nrm(t),
          q = off(t, sd * (hw(t) + 0.056));
        fp(k, q[0], q[1], Math.atan2(n[3], n[2]), j % 2 ? 1 : -1);
      }
    }
    const join = [lerp(b0[0], b1[0], 0.5), lerp(b0[1], b1[1], 0.5) + archH(0.5)],
      door = [0.503, wb + 0.032];
    if (prog > 0.78) {
      const f = sm((prog - 0.78) / 0.22);
      // first walk onto the bridge from both ends to meet at center
      for (const sd of [-1, 1]) {
        const st0 = sd < 0 ? b0 : b1,
          k = sd < 0 ? 'fa' : 'fb',
          anM = Math.atan2(join[1] - st0[1], join[0] - st0[0]);
        for (let j = 0; j < 3; j++) {
          const t = (j + 0.35) / 3,
            u = lerp(st0[0], join[0], t),
            v = lerp(st0[1], join[1], t);
          fp(k, u, v, anM, j % 2 ? 1 : -1);
        }
      }
      // then walk together up off the upper abutment (b0) along a graceful S-curve to the front door
      const pathPt = (t) => {
        if (t < 0.28) {
          const s = t / 0.28;
          return [lerp(join[0], b0[0], s), lerp(join[1], b0[1], s)];
        }
        const s = (t - 0.28) / 0.72,
          c1 = [b0[0] + 0.02, b0[1] - 0.22],
          c2 = [door[0] - 0.14, door[1] + 0.12],
          ms = 1 - s;
        return [
          ms * ms * ms * b0[0] + 3 * ms * ms * s * c1[0] + 3 * ms * s * s * c2[0] + s * s * s * door[0],
          ms * ms * ms * b0[1] + 3 * ms * ms * s * c1[1] + 3 * ms * s * s * c2[1] + s * s * s * door[1],
        ];
      };
      // subtle worn garden stepping-path border ticks
      P.C('step', 18, (t) => pathPt(0.28 + t * 0.68));
      const n2 = 10;
      for (const sd of [-1, 1]) {
        const k = sd < 0 ? 'fa' : 'fb';
        for (let j = 0; j < Math.floor(n2 * f + 0.5); j++) {
          const t = 0.08 + (0.86 * j) / n2,
            q0 = pathPt(t),
            q1 = pathPt(Math.min(1, t + 0.02)),
            an = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]),
            offS = sd * 0.02;
          fp(k, q0[0] - Math.sin(an) * offS, q0[1] + Math.cos(an) * offS, an, j % 2 ? 1 : -1);
        }
      }
      P.S('step', O.ink2, 0.55, 0.25, [2, 5]);
    }
    P.S('fa', O.ink, 0.95);
    P.S('fb', O.acc, 1.05);
    c.restore();
  }
  // A thousand people: a field of ~660 people, sampled in narrowing rings; one of them bends the grid like a gravity well.

  K.register('lookingforalice', { id: 'banks', label: 'Two banks', draw: banks });

  /* ================= THE HAVES AND THE HAVE-YACHTS ================= */
  // a side-profile yacht glyph at stern (u0,v0 = waterline at stern), length L

  // Gigayacht: helicopter on the pad (ski-room trips), stern garage open with a personal submarine, scale rule of super/mega/giga classes.
  function gigayacht(c, O) {
    if (O.a < 0.01) return;
    c.save();
    const P = stage(c, O, { dy: 0.12, kh: 1.05, box: [-1, -0.35, 1, 0.5] }),
      { p, gr } = P;
    const bob = Math.sin(p * 2.1) * 0.008,
      wl = 0.14 + bob;
    // calm open water with tighter reflections mirrored strictly beneath the hull, sub & dinghy
    for (let j = 0; j < 20; j++) {
      const v = wl + 0.024 + j * 0.0155,
        ph = fr(p * 0.06 + R(j, 1)),
        n = 2 + (j % 3);
      for (let k = 0; k < n; k++) {
        const u = -1.16 + 2.32 * fr(ph + k / n + R(j, k + 2) * 0.22),
          l = 0.045 + 0.095 * R(j, k + 5);
        if (v < wl + 0.08 && u > -0.98 && u < 0.88) continue;
        P.L('wat', u, v, u + l, v);
      }
    }
    // mirrored horizontal reflection strokes under the gigayacht hull
    for (let j = 0; j < 11; j++) {
      const t = j / 10,
        v = wl + 0.012 + j * 0.0115,
        uL = lerp(-0.94, -0.78, t),
        uR = lerp(0.82, 0.58, t);
      P.C('refl', 34, (s) => {
        const u = lerp(uL, uR, s);
        const keep = R(Math.floor(s * 24), j + 40) < 0.62 - t * 0.25;
        return keep ? [u, v + Math.sin(s * 28 + p * 2.6 + j) * 0.0018] : null;
      });
    }
    P.S('wat', O.ink2, 0.72, 0.52);
    P.S('refl', O.ink2, 0.68, 0.42);

    // sculpted ocean-going hull: stepped swim-platform stern, crisp flared bow & sheer curve
    const hull = [
      [-0.98, wl - 0.135],
      [-0.78, wl - 0.145],
      [0.3, wl - 0.168],
      [0.78, wl - 0.19],
      [1.04, wl - 0.212],
      [0.99, wl - 0.155],
      [0.9, wl - 0.07],
      [0.81, wl],
      [-0.91, wl],
      [-0.96, wl - 0.04],
      [-0.99, wl - 0.055],
    ];
    P.KO(hull);
    // subtle dark boot-top waterline shadow strip & lower hull form hatching
    const boot = [
      [-0.92, wl - 0.018],
      [0.83, wl - 0.018],
      [0.81, wl],
      [-0.91, wl],
    ];
    P.F(boot, O.ink, 0.72);
    P.H(
      'hh',
      [
        [-0.95, wl - 0.05],
        [0.87, wl - 0.052],
        [0.83, wl - 0.018],
        [-0.92, wl - 0.018],
      ],
      0.011,
      0.04,
    );
    // sweeping hull sheerline accent stripe echoing helicopter glass & scale markers
    P.C('acc', 24, (t) => [lerp(-0.96, 0.94, t), lerp(wl - 0.08, wl - 0.125, t) - Math.sin(t * PI) * 0.004]);
    // hull portholes (skipping open stern garage)
    for (let k = 0; k < 24; k++) {
      const u = -0.86 + k * 0.062;
      if (u > -0.69 && u < -0.39) continue;
      if (u > 0.7) continue;
      P.FC(u, wl - 0.036, 0.0055, O.ink2, 0.55);
      P.E('h2', u, wl - 0.036, 0.008, 0.0072);
    }
    // larger rectangular owner's midship windows
    for (let k = 0; k < 5; k++) {
      const u = -0.18 + k * 0.11;
      P.F(rectP(u, wl - 0.072, u + 0.072, wl - 0.052), O.ink, 0.25);
      P.PL('h2', rectP(u, wl - 0.072, u + 0.072, wl - 0.052), 1);
    }
    // bow anchor hawsepipe pocket
    P.FC(0.845, wl - 0.085, 0.01, O.ink, 0.6);
    P.L('h2', 0.845, wl - 0.085, 0.842, wl - 0.062);
    P.L('h2', 0.834, wl - 0.064, 0.85, wl - 0.064);
    P.PL('h', hull, 1);
    P.S('hh', O.ink2, 0.65, 0.68);
    P.S('h2', O.ink, 0.72, 0.9);
    P.S('h', O.ink, 1.08);
    P.S('acc', O.acc, 1.35);

    // recessed stern garage bay with lifted hinged door and angled launch ramp into water
    const g0 = -0.67,
      g1 = -0.41,
      gt = wl - 0.105,
      gb = wl - 0.006;
    P.KO(rectP(g0, gt, g1, gb));
    P.F(rectP(g0, gt, g1, gb), O.ink, 0.86);
    // inner bulkhead rib lines peeking inside dark bay
    for (let u = g0 + 0.04; u < g1; u += 0.05) P.L('grib', u, gt + 0.012, u, gb - 0.01);
    // hinged garage door lifted overhead
    P.F(
      [
        [g0, gt],
        [g1, gt],
        [g1 + 0.015, gt - 0.032],
        [g0 - 0.015, gt - 0.032],
      ],
      O.ink2,
      0.3,
    );
    P.PL(
      'h',
      [
        [g0, gt],
        [g1, gt],
        [g1 + 0.015, gt - 0.032],
        [g0 - 0.015, gt - 0.032],
      ],
      1,
    );
    P.PL('h', rectP(g0, gt, g1, gb), 1);
    // sloped launch ramp/cradle dipping cleanly into waterline
    P.KO([
      [g0 + 0.005, gb],
      [g1 - 0.005, gb],
      [g1 + 0.025, wl + 0.038],
      [g0 - 0.025, wl + 0.038],
    ]);
    P.PL(
      'h',
      [
        [g0 + 0.005, gb],
        [g1 - 0.005, gb],
        [g1 + 0.025, wl + 0.038],
        [g0 - 0.025, wl + 0.038],
      ],
      1,
    );
    P.S('grib', O.paper, 0.5, 0.25);
    P.S('h', O.ink, 1.08);

    // flush superstructure decks with swept overhangs, bridge wings, ribbon glazing & stanchion rails
    const decks = [
      [
        [-0.85, wl - 0.14],
        [-0.81, wl - 0.232],
        [0.54, wl - 0.232],
        [0.72, wl - 0.18],
      ],
      [
        [-0.73, wl - 0.232],
        [-0.69, wl - 0.322],
        [0.39, wl - 0.322],
        [0.55, wl - 0.232],
      ],
      [
        [-0.57, wl - 0.322],
        [-0.53, wl - 0.412],
        [0.24, wl - 0.412],
        [0.38, wl - 0.322],
      ],
      [
        [-0.37, wl - 0.412],
        [-0.33, wl - 0.484],
        [0.09, wl - 0.484],
        [0.21, wl - 0.412],
      ],
    ];
    for (const q of decks) P.KO(q);
    // crisp under-eave shadow band on each deck ceiling
    decks.forEach((q, k) => {
      const topY = q[1][1],
        botY = q[0][1],
        uL = q[0][0],
        uR = q[3][0];
      // subtle deck overhang fascia cap
      P.L('h', q[1][0] - 0.035, topY, q[2][0] + 0.028, topY);
      P.F(
        [
          [q[1][0] - 0.02, topY],
          [q[2][0] + 0.02, topY],
          [q[2][0] + 0.014, topY + 0.013],
          [q[1][0] - 0.014, topY + 0.013],
        ],
        O.ink2,
        0.2,
      );
      // dark tinted ribbon glazing with mullions and diagonal glass sheen
      const t0 = topY + 0.026,
        t1 = botY - 0.022,
        w0 = uL + 0.045,
        w1 = uR - 0.075 - (k === 0 ? 0.035 : 0);
      const glz = [
        [w0, t0],
        [w1 + 0.042, t0],
        [w1, t1],
        [w0 - 0.008, t1],
      ];
      P.F(glz, O.ink, 0.24);
      P.PL('h2', glz, 1);
      for (let u = w0 + 0.055; u < w1 - 0.01; u += 0.055) {
        P.L('h2', u, t0, u - 0.006, t1);
        if (Math.floor((u - w0) / 0.055) % 3 === 1)
          P.L('glint', u + 0.008, t1 - 0.004, u + 0.024, t0 + 0.004);
      }
      // thin aft terrace guardrail with stanchion posts
      P.L('rail', uL - 0.02, botY - 0.016, q[1][0], botY - 0.016);
      P.PL('h', q, 1);
    });
    // upper radar arch, sculpted funnel housing, satcom radomes, mast & nav light
    P.KO([
      [-0.23, wl - 0.484],
      [-0.17, wl - 0.608],
      [-0.03, wl - 0.608],
      [0.03, wl - 0.484],
    ]);
    P.PL(
      'h',
      [
        [-0.23, wl - 0.484],
        [-0.17, wl - 0.608],
        [-0.03, wl - 0.608],
        [0.03, wl - 0.484],
      ],
      1,
    );
    // exhaust louver slits on funnel flank
    for (let j = 0; j < 3; j++) P.L('h2', -0.17 + j * 0.012, wl - 0.56 + j * 0.014, -0.05, wl - 0.56 + j * 0.014);
    // twin satcom spheres
    for (const dx of [-0.145, -0.055]) {
      P.FC(dx, wl - 0.625, 0.016, O.paper, 1);
      P.E('h', dx, wl - 0.625, 0.016, 0.015);
    }
    // central mast, scanner bar, yardarm & tiny accent nav beacon
    P.L('h', -0.1, wl - 0.608, -0.1, wl - 0.715);
    P.L('h', -0.175, wl - 0.672, -0.025, wl - 0.672);
    P.F(rectP(-0.125, wl - 0.695, -0.075, wl - 0.686), O.ink, 0.8);
    P.FC(-0.1, wl - 0.718, 0.007, O.acc, 0.95);

    // aft deck infinity pool & tiny sun parasol for human scale
    P.F(rectP(-0.835, wl - 0.252, -0.735, wl - 0.232), O.acc2, 0.45);
    P.PL('h2', rectP(-0.835, wl - 0.252, -0.735, wl - 0.232), 1);
    P.C('acc', 12, (t) => [-0.83 + 0.088 * t, wl - 0.244 + Math.sin(t * 14 + p * 3.5) * 0.002]);
    // tiny deck umbrella beside pool
    P.L('h2', -0.705, wl - 0.232, -0.705, wl - 0.278);
    P.PL(
      'h',
      [
        [-0.732, wl - 0.27],
        [-0.705, wl - 0.285],
        [-0.678, wl - 0.27],
      ],
      1,
    );

    // cantilevered foredeck helipad with underside girder truss & landing circle (no extra text)
    P.KO([
      [0.64, wl - 0.214],
      [1.01, wl - 0.242],
      [1.01, wl - 0.228],
      [0.64, wl - 0.2],
    ]);
    P.PL(
      'h',
      [
        [0.64, wl - 0.214],
        [1.01, wl - 0.242],
        [1.01, wl - 0.228],
        [0.64, wl - 0.2],
      ],
      1,
    );
    // angled structural support struts anchored solidly to bow hull
    P.L('h', 0.71, wl - 0.205, 0.74, wl - 0.172);
    P.L('h', 0.83, wl - 0.215, 0.8, wl - 0.184);
    P.L('h', 0.93, wl - 0.224, 0.9, wl - 0.194);
    P.L('h2', 0.74, wl - 0.172, 0.9, wl - 0.194);
    // safety rim net ticks
    for (let u = 0.67; u <= 0.99; u += 0.04) {
      const y = lerp(wl - 0.214, wl - 0.242, (u - 0.64) / 0.37);
      P.L('h2', u, y, u, y - 0.01);
    }
    // helicopter seated solidly on skids atop the cantilevered pad
    const hx = 0.825,
      hy = wl - 0.276,
      padTilt = -0.075,
      ra = Math.sin(p * 1.5) * 0.04;
    // landing skids planted cleanly onto pad surface
    P.L('h', hx - 0.056, hy + 0.048, hx + 0.064, hy + 0.04);
    P.L('h', hx + 0.064, hy + 0.04, hx + 0.076, hy + 0.032);
    P.L('h', hx - 0.032, hy + 0.026, hx - 0.036, hy + 0.046);
    P.L('h', hx + 0.034, hy + 0.024, hx + 0.038, hy + 0.042);
    // tail boom tapering cleanly into swept vertical fin + fenestron disc
    const tail = [
      [hx - 0.055, hy - 0.012],
      [hx - 0.195, hy - 0.022],
      [hx - 0.218, hy - 0.068],
      [hx - 0.2, hy - 0.068],
      [hx - 0.184, hy - 0.026],
      [hx - 0.205, hy - 0.002],
      [hx - 0.19, hy - 0.01],
      [hx - 0.052, hy + 0.008],
    ];
    P.KO(tail);
    P.PL('h', tail, 1);
    P.E('h2', hx - 0.198, hy - 0.028, 0.011, 0.011);
    // sculpted teardrop fuselage cabin
    const heliBody = [
      [hx - 0.068, hy - 0.006],
      [hx - 0.05, hy - 0.026],
      [hx - 0.005, hy - 0.034],
      [hx + 0.045, hy - 0.025],
      [hx + 0.076, hy - 0.002],
      [hx + 0.072, hy + 0.018],
      [hx + 0.032, hy + 0.028],
      [hx - 0.035, hy + 0.024],
      [hx - 0.064, hy + 0.01],
    ];
    P.KO(heliBody);
    // tinted cockpit windscreen (spot color echo)
    const wind = [
      [hx + 0.012, hy - 0.028],
      [hx + 0.045, hy - 0.024],
      [hx + 0.073, hy - 0.002],
      [hx + 0.068, hy + 0.012],
      [hx + 0.012, hy + 0.01],
    ];
    P.F(wind, O.acc, 0.55);
    P.PL('h2', wind, 1);
    P.H(
      'hh',
      [
        [hx - 0.056, hy + 0.008],
        [hx + 0.066, hy + 0.014],
        [hx + 0.032, hy + 0.028],
        [hx - 0.035, hy + 0.024],
      ],
      0.009,
      0.05,
    );
    P.PL('h', heliBody, 1);
    // rotor mast hub + dual swept blades in slight perspective
    P.L('h', hx - 0.004, hy - 0.034, hx - 0.004, hy - 0.056);
    P.FC(hx - 0.004, hy - 0.056, 0.006, O.ink, 0.9);
    P.L('h', hx - 0.165 * Math.cos(ra), hy - 0.056 - ra * 0.15 + padTilt * 0.05, hx + 0.155 * Math.cos(ra), hy - 0.056 + ra * 0.15 - padTilt * 0.05);

    // flush hull/superstructure before foreground sub & dinghy
    P.S('hh', O.ink2, 0.65, 0.68);
    P.S('glint', O.paper, 0.7, 0.65);
    P.S('rail', O.ink2, 0.65, 0.75);
    P.S('h2', O.ink, 0.72, 0.9);
    P.S('h', O.ink, 1.08);
    P.S('acc', O.acc, 1.35);

    // personal submarine floating cleanly in the water by the open garage
    const sx = -0.545 + (1 - gr) * 0.14,
      sy = wl + 0.052,
      sub = [];
    for (let k = 0; k < 24; k++) {
      const an = (k / 24) * TAU;
      sub.push([sx + Math.cos(an) * 0.115, sy + Math.sin(an) * 0.036]);
    }
    P.KO(sub);
    // acrylic dome conning tower (warm O.acc2 echo)
    P.F(
      [
        [sx - 0.025, sy - 0.028],
        [sx + 0.045, sy - 0.028],
        [sx + 0.036, sy - 0.058],
        [sx - 0.014, sy - 0.058],
      ],
      O.acc2,
      0.45,
    );
    P.E('sub', sx + 0.01, sy - 0.028, 0.038, 0.034, PI, TAU);
    // tail fin & shrouded thruster
    P.PL(
      'sub2',
      [
        [sx - 0.112, sy],
        [sx - 0.146, sy - 0.026],
        [sx - 0.146, sy + 0.026],
      ],
      1,
    );
    P.H(
      'subh',
      sub.filter((q) => q[1] > sy + 0.004),
      0.0085,
      0,
    );
    for (let k = -1; k <= 1; k++) {
      P.FC(sx + k * 0.045, sy - 0.004, 0.009, O.acc2, 0.45);
      P.E('sub2', sx + k * 0.045, sy - 0.004, 0.01, 0.01);
    }
    P.PL('sub', sub, 1);
    // waterline ripple rings embracing the submarine
    P.C('subw', 16, (t) => [sx - 0.15 + 0.3 * t, sy + 0.038 + Math.sin(t * PI) * 0.006]);
    P.C('subw', 10, (t) => [sx - 0.11 + 0.22 * t, sy + 0.049 + Math.sin(t * PI) * 0.004]);

    // crisp rowboat/RIB dinghy for scale with flared bow, thwart & resting oars
    const dx = 0.62,
      dy = wl + 0.165,
      dg = [
        [dx - 0.072, dy - 0.018],
        [dx + 0.068, dy - 0.024],
        [dx + 0.084, dy - 0.032],
        [dx + 0.052, dy + 0.012],
        [dx - 0.058, dy + 0.01],
      ];
    P.KO(dg);
    P.H(
      'subh',
      [
        [dx - 0.062, dy - 0.004],
        [dx + 0.062, dy - 0.006],
        [dx + 0.052, dy + 0.012],
        [dx - 0.058, dy + 0.01],
      ],
      0.009,
      0.08,
    );
    P.PL('sub', dg, 1);
    P.L('sub2', dx - 0.01, dy - 0.016, dx - 0.01, dy - 0.004);
    P.L('sub2', dx - 0.045, dy - 0.032, dx + 0.025, dy - 0.008);
    P.F(
      [
        [dx - 0.058, dy - 0.038],
        [dx - 0.042, dy - 0.035],
        [dx - 0.044, dy - 0.026],
        [dx - 0.06, dy - 0.029],
      ],
      O.acc,
      0.85,
    );
    // tiny trailing ripple wake behind dinghy
    P.L('subw', dx - 0.09, dy + 0.014, dx - 0.15, dy + 0.018);
    P.L('subw', dx - 0.085, dy + 0.022, dx - 0.13, dy + 0.027);
    P.S('subw', O.ink2, 0.72, 0.55);
    P.S('subh', O.ink2, 0.68, 0.75);
    P.S('sub2', O.ink, 0.75, 0.9);
    P.S('sub', O.ink, 1.08);

    // precision drafting scale rule: 400 ft hull; class thresholds 98, 230, 295 ft
    const ry = wl + 0.34,
      u0 = -0.97,
      uL = 1.0,
      ft = (f) => u0 + ((uL - u0) * f) / 400;
    for (let f = 0; f < 400; f += 50) {
      if ((f / 50) % 2 === 0) P.F(rectP(ft(f), ry, ft(f + 50), ry + 0.014), O.ink, 0.8);
      P.PL('rule', rectP(ft(f), ry, ft(f + 50), ry + 0.014), 1);
      // finer 25' minor tick mark
      P.L('rule', ft(f + 25), ry, ft(f + 25), ry - 0.01);
    }
    // crisp end caps
    P.L('rule', u0, ry - 0.024, u0, ry + 0.026);
    P.L('rule', uL, ry - 0.024, uL, ry + 0.026);
    const labA = sm((O.a - 0.5) / 0.3);
    for (const [f, lab] of [
      [98, "98' SUPER"],
      [230, "230' MEGA"],
      [295, "295' GIGA"],
    ]) {
      const u = ft(f);
      P.L('ra', u, ry - 0.036, u, ry + 0.03);
      P.T(lab, u, ry + 0.075, 0.042, O.acc, labA);
    }
    P.T("400'", uL, ry - 0.022, 0.038, O.ink2, labA, 'right');
    P.S('rule', O.ink, 0.72);
    P.S('ra', O.acc, 1.25);
    c.restore();
  }
  // Length ladder: the size classes as hulls to one scale on one waterline, beside a football field; 5,400 superyachts vs 100 gigayachts.

  // Crew and guests: a cutaway deck plan; a dozen guests above, up to fifty crew bunked below.

  K.register('haveyachts', { id: 'gigayacht', label: 'Gigayacht', draw: gigayacht });

  /* ================= NOTES ON NIGERIA ================= */
  const corrugated = (P, k, u0, v0, u1, v1, n) => {
    for (let j = 0; j <= n; j++) {
      const t = j / n;
      P.L(k, lerp(u0, u1, t), v0, lerp(u0, u1, t) + (v1 - v0) * 0.18, v1);
    }
  };
  // Stilt town: houses on stilts over the Lagos lagoon, dugout canoes, and behind them the long bridge with its police checkpoint.
  function stilts(c, O) {
    if (O.a < 0.01) return;
    c.save();
    const P = stage(c, O, { dy: 0.05, box: [-1, -0.6, 1, 0.62] }),
      { p, gr } = P;
    const bv = -0.4,
      hz = -0.295;
    const bridgeY = (u) => bv - 0.014 * Math.sin(cl((u + 1.1) / 2.15, 0, 1) * PI);
    // distant lagoon horizon anchoring all bridge piers in the water
    P.L('hz', -1.14, hz, 1.08, hz);
    // bridge box-girder deck & flared concrete T-cap piers
    P.C('br', 64, (t) => [-1.1 + 2.15 * t, bridgeY(-1.1 + 2.15 * t)]);
    P.C('br', 64, (t) => [-1.1 + 2.15 * t, bridgeY(-1.1 + 2.15 * t) + 0.026]);
    P.C('br2', 64, (t) => [-1.1 + 2.15 * t, bridgeY(-1.1 + 2.15 * t) + 0.018]);
    for (let k = 0; k < 15; k++) {
      const u = -1.04 + k * 0.148,
        y = bridgeY(u) + 0.026;
      // flared pier cap
      P.PL(
        'br',
        [
          [u - 0.016, y],
          [u + 0.036, y],
          [u + 0.022, y + 0.016],
          [u - 0.002, y + 0.016],
        ],
        0,
      );
      P.L('br', u, y + 0.016, u, hz);
      P.L('br', u + 0.02, y + 0.016, u + 0.02, hz);
      // waterline base ripple at pier foot
      P.L('hz', u - 0.018, hz + 0.006, u + 0.038, hz + 0.006);
      P.L('br2', u + 0.004, hz + 0.016, u + 0.016, hz + 0.016);
    }
    // varied stalled Lagos traffic: danfo minibuses, sedans, compact box van
    let cuPos = -1.04;
    for (let k = 0; k < 14; k++) {
      cuPos += 0.08 + R(k, 32) * 0.035;
      if (cuPos > 0.08) break;
      if (R(k, 31) < 0.18) continue;
      const u = cuPos,
        y = bridgeY(u),
        kind = k % 3;
      if (kind === 0) {
        // danfo-style flat-front minibus with subtle roof rack & spot-color stripe echo
        const vw = 0.064,
          vh = 0.044;
        P.KO(rectP(u, y - vh, u + vw, y - 0.004));
        P.PL('car', rectP(u, y - vh, u + vw, y - 0.004), 1);
        P.L('car', u + 0.008, y - vh * 0.45, u + vw - 0.004, y - vh * 0.45);
        P.FC(u + 0.012, y - 0.002, 0.005, O.ink, 0.8);
        P.FC(u + vw - 0.012, y - 0.002, 0.005, O.ink, 0.8);
        if (k === 6 || k === 9) P.F(rectP(u + 0.004, y - vh * 0.42, u + vw - 0.004, y - vh * 0.25), O.acc2, 0.65);
      } else if (kind === 1) {
        // sedan
        P.PL(
          'car',
          [
            [u, y - 0.005],
            [u, y - 0.022],
            [u + 0.014, y - 0.036],
            [u + 0.038, y - 0.036],
            [u + 0.052, y - 0.022],
            [u + 0.056, y - 0.005],
          ],
          1,
        );
        P.FC(u + 0.012, y - 0.002, 0.0045, O.ink, 0.8);
        P.FC(u + 0.044, y - 0.002, 0.0045, O.ink, 0.8);
        if (k > 7) P.FC(u + 0.002, y - 0.018, 0.004, O.acc, 0.85);
      } else {
        // small utility pickup/van
        P.PL(
          'car',
          [
            [u, y - 0.005],
            [u, y - 0.03],
            [u + 0.036, y - 0.03],
            [u + 0.036, y - 0.02],
            [u + 0.056, y - 0.02],
            [u + 0.056, y - 0.005],
          ],
          1,
        );
        P.FC(u + 0.012, y - 0.002, 0.0045, O.ink, 0.8);
        P.FC(u + 0.044, y - 0.002, 0.0045, O.ink, 0.8);
      }
    }
    // police checkpoint hut and counterweight striped barrier boom
    const hu = 0.42,
      hy = bridgeY(hu);
    P.KO(rectP(hu, hy - 0.078, hu + 0.068, hy));
    P.F(rectP(hu + 0.012, hy - 0.062, hu + 0.054, hy - 0.038), O.ink2, 0.25);
    P.PL('br', rectP(hu, hy - 0.078, hu + 0.068, hy), 1);
    P.KO([
      [hu - 0.016, hy - 0.076],
      [hu + 0.034, hy - 0.106],
      [hu + 0.084, hy - 0.076],
    ]);
    P.PL(
      'br',
      [
        [hu - 0.016, hy - 0.076],
        [hu + 0.034, hy - 0.106],
        [hu + 0.084, hy - 0.076],
      ],
      1,
    );
    P.PL('br', rectP(hu + 0.012, hy - 0.062, hu + 0.054, hy - 0.038), 1);
    // barrier pivot post + counterweight + alternating red/paper striped boom
    const bl = 0.29 * gr,
      pvX = hu - 0.012;
    P.L('br', pvX, hy - 0.052, pvX, hy);
    P.F(rectP(pvX + 0.004, hy - 0.048, pvX + 0.02, hy - 0.03), O.ink, 0.78);
    P.KO(rectP(pvX - bl, hy - 0.046, pvX, hy - 0.03));
    for (let k = 0; k < 6; k++) {
      const u1 = pvX - (k * bl) / 6;
      if (k % 2 === 0) P.F(rectP(u1 - bl / 6, hy - 0.046, u1, hy - 0.03), O.acc, 0.96);
    }
    P.PL('br', rectP(pvX - bl, hy - 0.046, pvX, hy - 0.03), 1);
    P.L('br', pvX - bl - 0.006, hy - 0.048, pvX - bl - 0.006, hy);
    P.S('hz', O.ink2, 0.65, 0.45);
    P.S('br2', O.ink2, 0.6, 0.5);
    P.S('car', O.ink2, 0.85, 0.88);
    P.S('br', O.ink, 0.95);

    // lagoon water: tighter ripples near horizon, longer calm glides in foreground
    for (let j = 0; j < 26; j++) {
      const t = j / 25,
        v = hz + 0.022 + j * 0.032 * (1 + j * 0.028),
        n = 2 + Math.floor((1 - t * 0.45) * 4);
      for (let k = 0; k < n; k++) {
        const u = -1.12 + 2.24 * fr(R(j, k) + p * 0.035 * (j % 2 ? 1 : -1)),
          l = 0.028 + 0.068 * R(j, k + 9) * (0.65 + t * 1.1);
        P.L('wat', u, v, u + l, v);
      }
    }
    P.S('wat', O.ink2, 0.72, 0.48);

    // Makoko houses on stilts: far cluster (lighter atmospheric ink2) + near cluster (rich assertive ink)
    const H = [
      [-0.78, -0.1, 0.24, 0.15, 0, 0],
      [-0.48, -0.13, 0.2, 0.13, 1, 1],
      [-0.2, -0.09, 0.22, 0.14, 0, 0],
      [0.12, 0.16, 0.3, 0.19, 1, 2],
      [0.5, 0.13, 0.28, 0.18, 0, 1],
      [0.84, 0.18, 0.26, 0.17, 1, 0],
    ];
    // draw catwalk boardwalks joining neighboring houses in each cluster first (behind walls)
    for (let k = 0; k < H.length - 1; k++) {
      const A = H[k],
        B = H[k + 1];
      if (Math.abs(A[1] - B[1]) > 0.1) continue;
      const far = k < 3,
        catK = far ? 'stF' : 'st',
        u0 = A[0] + A[2] / 2 + 0.02,
        u1 = B[0] - B[2] / 2 - 0.02,
        vy = lerp(A[1], B[1], 0.5) + 0.004;
      P.L(catK, u0, vy, u1, vy);
      P.L(catK, u0, vy + 0.01, u1, vy + 0.01);
      for (let x = u0 + 0.02; x < u1; x += 0.028) P.L(far ? 'plF' : 'pl', x, vy, x, vy + 0.01);
    }
    // subtle laundry line strung between right-cluster houses 3 and 4
    const lA = [0.27, 0.02],
      lB = [0.36, 0.01];
    P.C('laund', 14, (t) => [lerp(lA[0], lB[0], t), lerp(lA[1], lB[1], t) + Math.sin(t * PI) * 0.032]);
    for (const [lt, col] of [
      [0.24, O.ink2],
      [0.52, O.acc2],
      [0.78, O.acc],
    ]) {
      const lx = lerp(lA[0], lB[0], lt),
        ly = lerp(lA[1], lB[1], lt) + Math.sin(lt * PI) * 0.032;
      P.F(
        [
          [lx - 0.009, ly],
          [lx + 0.009, ly],
          [lx + 0.011, ly + 0.026],
          [lx - 0.011, ly + 0.026],
        ],
        col,
        0.65,
      );
    }
    P.S('laund', O.ink2, 0.6, 0.65);

    H.forEach(([u, vf, wd, ht, roofStyle, rust], k) => {
      const far = k < 3,
        hsK = far ? 'hsF' : 'hs',
        stK = far ? 'stF' : 'st',
        plK = far ? 'plF' : 'pl',
        crK = far ? 'crF' : 'cr',
        vw = vf + 0.115 + (far ? 0 : 0.04),
        rise = (1 - sm(gr * 1.5 - k * 0.1)) * 0.09,
        f = vf + rise;
      // organic wooden stilts with slight lean, diagonal cross-brace & wavering water reflections
      const stXs = [];
      for (let s = 0; s < 4; s++) {
        const x = u - wd / 2 + 0.02 + (s * (wd - 0.04)) / 3,
          lean = (R(k, s + 50) - 0.5) * 0.016;
        stXs.push([x, x + lean]);
        P.L(stK, x, f, x + lean, vw);
        // tiny waterline ripple ring around each pile
        P.L('rf', x + lean - 0.014, vw + 0.004, x + lean + 0.014, vw + 0.004);
        // wavering submerged reflection beneath water line
        for (let q = 0; q < 4; q++) {
          const wy = vw + 0.014 + q * 0.022,
            sw = Math.sin(p * 1.8 + k * 2 + s + q) * 0.004;
          P.L('rf', x + lean + sw, wy, x + lean - sw, wy + 0.014);
        }
      }
      // diagonal timber cross-bracing between outer stilts
      P.L(plK, stXs[0][0], f + 0.015, stXs[1][1], vw - 0.012);
      P.L(plK, stXs[3][0], f + 0.015, stXs[2][1], vw - 0.012);
      // heavy timber platform deck & front landing step on near houses
      P.F(rectP(u - wd / 2 - 0.032, f, u + wd / 2 + 0.032, f + 0.014), far ? O.ink2 : O.ink, far ? 0.45 : 0.72);
      P.PL(stK, rectP(u - wd / 2 - 0.032, f, u + wd / 2 + 0.032, f + 0.014), 1);
      if (!far && k === 3) {
        P.L(stK, u - wd * 0.28, f + 0.014, u - wd * 0.34, vw);
        P.L(stK, u - wd * 0.12, f + 0.014, u - wd * 0.18, vw);
        for (let q = 1; q <= 3; q++) {
          const t = q / 4;
          P.L(stK, lerp(u - wd * 0.28, u - wd * 0.34, t), lerp(f + 0.014, vw, t), lerp(u - wd * 0.12, u - wd * 0.18, t), lerp(f + 0.014, vw, t));
        }
      }
      // house plank walls
      const wall = rectP(u - wd / 2, f - ht, u + wd / 2, f);
      P.KO(wall);
      // horizontal weathered plank siding
      for (let q = 1; q < 5; q++) {
        const v = f - ht + (q * ht) / 5;
        P.L(plK, u - wd / 2, v, u + wd / 2, v);
      }
      // dark eave cast shadow strip below roof overhang
      P.F(rectP(u - wd / 2, f - ht, u + wd / 2, f - ht + 0.02), O.ink, far ? 0.18 : 0.32);
      // recessed timber doorway with vertical depth hatch
      const d0 = u - wd * 0.3,
        d1 = u - wd * 0.07,
        dt = f - ht * 0.68;
      P.F(rectP(d0, dt, d1, f), O.ink, far ? 0.65 : 0.85);
      P.PL(hsK, rectP(d0 - 0.005, dt - 0.005, d1 + 0.005, f), 0);
      // window with open wooden shutter propped outward
      const w0 = u + wd * 0.1,
        w1 = u + wd * 0.32,
        wt = f - ht * 0.68,
        wb = f - ht * 0.38;
      P.F(rectP(w0, wt, w1, wb), O.ink2, far ? 0.3 : 0.45);
      P.PL(hsK, rectP(w0, wt, w1, wb), 1);
      if (!far) {
        P.PL(
          hsK,
          [
            [w0, wt],
            [w1, wt],
            [w1 + 0.018, wt - 0.018],
            [w0 + 0.018, wt - 0.018],
          ],
          1,
        );
      }
      P.PL(hsK, wall, 1);
      // distinct corrugated zinc roof pitch (shed vs pitched) with subtle rust wash echo
      const roof =
        roofStyle === 0
          ? [
              [u - wd / 2 - 0.028, f - ht + 0.006],
              [u - wd / 2 + 0.022, f - ht - 0.058],
              [u + wd / 2 + 0.04, f - ht - 0.05],
              [u + wd / 2 + 0.028, f - ht + 0.006],
            ]
          : [
              [u - wd / 2 - 0.028, f - ht + 0.004],
              [u - wd / 2 + 0.012, f - ht - 0.046],
              [u + wd / 2 + 0.032, f - ht - 0.064],
              [u + wd / 2 + 0.026, f - ht + 0.004],
            ];
      P.KO(roof);
      if (rust === 2) P.F(roof, O.acc2, 0.28);
      else if (rust === 1) P.F(roof, O.ink2, 0.16);
      corrugated(P, crK, roof[0][0] + 0.012, roof[0][1], roof[3][0] - 0.018, Math.min(roof[1][1], roof[2][1]) + 0.004, Math.round(wd * 38));
      P.PL(hsK, roof, 1);
    });
    P.S('rf', O.ink2, 0.65, 0.5);
    P.S('plF', O.ink2, 0.55, 0.42);
    P.S('crF', O.ink2, 0.55, 0.62);
    P.S('stF', O.ink2, 0.78, 0.78);
    P.S('hsF', O.ink2, 0.9, 0.85);
    P.S('pl', O.ink2, 0.6, 0.55);
    P.S('cr', O.ink, 0.65, 0.8);
    P.S('st', O.ink, 0.95);
    P.S('hs', O.ink, 1.08);

    // sculpted Makoko dugout canoes with leaning paddlers, woven hat & painted O.acc paddle blade
    for (const [cu, cv, cl2, sp, sd] of [
      [-0.35, 0.45, 0.37, 0.05, 1],
      [0.55, 0.56, 0.31, -0.04, 2],
    ]) {
      const u = cu + Math.sin(p * 0.5 + sd) * 0.06 + P.d * sp,
        dir = sd === 1 ? 1 : -1;
      // soft broken hull reflection beneath water
      for (let q = 0; q < 4; q++) {
        const wy = cv + 0.022 + q * 0.014,
          half = cl2 * (0.36 - q * 0.06);
        P.L('wk', u - half, wy, u + half, wy);
      }
      // hand-hewn curved dugout profile with lifted prow & stern
      const top = [],
        bot = [];
      for (let k = 0; k <= 16; k++) {
        const t = k / 16,
          x = u - cl2 / 2 + cl2 * t,
          lift = Math.pow((t - 0.5) * 2, 2);
        top.push([x + (t - 0.5) * 0.032, cv - 0.018 - lift * 0.022]);
        bot.push([x, cv + 0.016 - lift * 0.028]);
      }
      const hullPoly = top.concat(bot.slice().reverse());
      P.KO(hullPoly);
      // dark inner gunwale curve & lower shadowed belly hatch
      P.H(
        'cnh',
        [
          [u - cl2 * 0.42, cv - 0.004],
          [u + cl2 * 0.42, cv - 0.004],
          [u + cl2 * 0.32, cv + 0.015],
          [u - cl2 * 0.32, cv + 0.015],
        ],
        0.009,
        0.05,
      );
      P.PL('cn', hullPoly, 1);
      P.C('cn2', 14, (t) => [lerp(u - cl2 * 0.45, u + cl2 * 0.45, t), cv - 0.01 - Math.sin(t * PI) * 0.005]);
      // seated leaning paddler silhouette with wide-brimmed woven hat & bent gripping arms
      const px = u - 0.028 * dir,
        py = cv - 0.014;
      // torso leaning subtly into stroke
      const shX = px + 0.018 * dir,
        shY = py - 0.05;
      P.L('cn', px, py, shX, shY);
      // head + wide woven hat brim
      P.FC(shX + 0.004 * dir, shY - 0.017, 0.014, O.ink, 0.95);
      P.L('cn', shX - 0.024, shY - 0.022, shX + 0.03, shY - 0.022);
      // diagonal paddle shaft gripped by both arms
      const pTopX = shX - 0.042 * dir,
        pTopY = shY - 0.038,
        pBotX = shX + 0.072 * dir,
        pBotY = cv + 0.032;
      // bent upper & lower arms reaching onto shaft
      P.L('cn', shX, shY + 0.008, lerp(pTopX, pBotX, 0.25), lerp(pTopY, pBotY, 0.25));
      P.L('cn', shX + 0.004 * dir, shY + 0.02, lerp(pTopX, pBotX, 0.52), lerp(pTopY, pBotY, 0.52));
      P.L('pd', pTopX, pTopY, pBotX, pBotY);
      // painted accent paddle blade dipping cleanly into the lagoon
      P.F(
        [
          [pBotX - 0.005 * dir, pBotY - 0.005],
          [pBotX + 0.012 * dir, pBotY - 0.012],
          [pBotX + 0.03 * dir, pBotY + 0.024],
          [pBotX + 0.008 * dir, pBotY + 0.028],
        ],
        O.acc,
        1,
      );
      // concentric entry ripples around paddle tip
      P.E('wk', pBotX + 0.016 * dir, cv + 0.022, 0.032, 0.008);
      // delicate trailing V-wake behind canoe
      for (let q = 0; q < 3; q++) {
        const bx = u - (cl2 / 2 + 0.04 + q * 0.052) * dir;
        P.L('wk', bx, cv + 0.008 + q * 0.01, bx - 0.032 * dir, cv + 0.008 + q * 0.01);
      }
    }
    P.S('cnh', O.ink2, 0.65, 0.7);
    P.S('cn2', O.ink2, 0.7, 0.75);
    P.S('wk', O.ink2, 0.72, 0.58);
    P.S('pd', O.acc, 1.25);
    P.S('cn', O.ink, 1.05);
    c.restore();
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
    c.save();
    const P = stage(c, O, { dy: 0.05, box: [-1, -0.36, 1, 0.36] }),
      { p, gr } = P;
    const ex = 0.85,
      ey = -0.02,
      th = PI + Math.sin(p * 0.9) * 0.22,
      ha = 0.115;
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
    // layered gaze cone wash + curved wavefront arcs (aperture ripples fading with distance)
    const L = 2.08,
      a0 = th - ha,
      a1 = th + ha;
    for (let s = 0; s < 3; s++) {
      const rL = L * (0.42 + s * 0.29);
      P.F(
        [
          [ex, ey],
          [ex + Math.cos(a0) * rL, ey + Math.sin(a0) * rL],
          [ex + Math.cos(a1) * rL, ey + Math.sin(a1) * rL],
        ],
        O.acc,
        (0.055 - s * 0.013) * gr,
      );
    }
    const arcStep = 0.14,
      phase = fr(p * 0.35) * arcStep;
    for (let r = 0.28 + phase; r < L; r += arcStep) {
      P.E('wf', ex, ey, r, r, a0 + 0.008, a1 - 0.008);
    }
    P.S('wf', O.acc, 0.72, 0.42 * gr);
    P.L('cl', ex, ey, ex + Math.cos(a0) * L, ey + Math.sin(a0) * L);
    P.L('cl', ex, ey, ex + Math.cos(a1) * L, ey + Math.sin(a1) * L);
    P.S('cl', O.acc, 0.9, 0.72 * gr, [3, 4]);

    // subtle hairline orbital/field axis ticks behind probability clouds
    CL.forEach(([u, v], k) => {
      const an = Math.atan2(v - ey, u - ex);
      let df = Math.abs(((((an - th + PI) % TAU) + TAU) % TAU) - PI);
      const col = sm((ha * 1.25 - df) / (ha * 0.5)) * sm((O.a - 0.3) / 0.3);
      const sp = sm(gr * 2 - k * 0.15);
      if (sp < 0.01) return;
      if (col < 0.96) {
        // faint dashed probability orbital contour shells around unobserved cloud
        const fFade = 1 - col;
        P.E('orb' + k, u, v, 0.072 * (0.9 + 0.15 * Math.sin(p + k)), 0.05 * (0.9 + 0.12 * Math.cos(p + k)), 0, TAU, k * 0.3);
        P.S('orb' + k, O.ink2, 0.6, 0.32 * fFade * sp, [2, 3]);
        // deterministic Gaussian stipple cloud: heavier core + soft outer halo
        const n = Math.round(78 * fFade);
        for (let j = 0; j < n; j++) {
          const r = Math.sqrt(-2 * Math.log(R(j, k * 7 + 1) + 1e-4)) * 0.042,
            a2 = R(j, k * 7 + 2) * TAU,
            rad = j < n * 0.32 ? 1.05 : 0.78;
          P.DOTpx('st', u + Math.cos(a2) * r * 1.32, v + Math.sin(a2) * r, Math.max(0.55, rad * P.sc));
        }
      }
      // wave-packet baseline psi(x): smooth oscillating wavepacket collapses into a sharp Dirac spike
      const wBase = v + 0.115;
      P.L('psb' + k, u - 0.14, wBase, u + 0.14, wBase);
      P.S('psb' + k, O.ink2, 0.45, 0.25 * sp);
      P.C('psi' + k, 38, (t) => {
        const x = (t - 0.5) * 2,
          env = Math.exp(-x * x * 4.5),
          osc = Math.sin(t * TAU * 2.5 + p * 2 + k) * 0.022 * (1 - col) * env,
          spike = -Math.exp(-x * x * 42) * 0.036 * col;
        return [u + x * 0.135, wBase + osc + spike];
      });
      P.S('psi' + k, col > 0.4 ? O.acc : O.ink2, col > 0.4 ? 0.95 : 0.72, (0.62 + 0.32 * col) * sp);
      if (col > 0.02) {
        // faint ghost ring showing the cloud that just collapsed inward
        P.E('gh' + k, u, v, 0.072, 0.072);
        P.S('gh' + k, O.ink2, 0.6, 0.32 * col, [2, 3]);
        // crisp double-ring specimen seal + compass impact ticks + bold X mark
        P.FC(u, v, 0.044, O.paper, 0.92 * col);
        P.E('col' + k, u, v, 0.046, 0.046);
        P.E('col2' + k, u, v, 0.056, 0.056);
        for (let m = 0; m < 4; m++) {
          const ma = (m * PI) / 2;
          P.L('col' + k, u + Math.cos(ma) * 0.058, v + Math.sin(ma) * 0.058, u + Math.cos(ma) * 0.072, v + Math.sin(ma) * 0.072);
        }
        P.L('x' + k, u - 0.026, v - 0.026, u + 0.026, v + 0.026);
        P.L('x' + k, u + 0.026, v - 0.026, u - 0.026, v + 0.026);
        P.FC(u, v, 0.0085, O.ink, col);
        P.S('col2' + k, O.ink2, 0.65, 0.55 * col);
        P.S('col' + k, O.ink, 1.15, col);
        P.S('x' + k, O.acc, 1.85, col);
        // hairline leader tick connecting exact label cleanly to seal
        P.L('ld' + k, u, v - 0.062, u, v - 0.076);
        P.S('ld' + k, O.acc, 0.7, 0.75 * col);
        P.T('YOURS NOW', u, v - 0.088, 0.04, O.acc, col);
      }
    });
    P.FL('st', O.ink2, 0.72);

    // sculptural etched human eye in profile/three-quarter gaze looking left
    const eTop = [],
      eBot = [];
    for (let k = 0; k <= 20; k++) {
      const t = k / 20,
        sx = ex - 0.145 + 0.285 * t,
        curveU = Math.sin(t * PI) * 0.074 * (1 - 0.14 * (t - 0.42)),
        curveB = Math.sin(t * PI) * 0.062 * (1 + 0.08 * (t - 0.5));
      eTop.push([sx, ey - curveU]);
      eBot.push([sx, ey + curveB]);
    }
    const eyePoly = eTop.concat(eBot.slice(1, -1).reverse());
    // orbital hollow / upper eyelid crease & under-eye contour etching
    P.C('lid', 18, (t) => [ex - 0.13 + 0.26 * t, ey - 0.078 * Math.sin(t * PI) - 0.026 - 0.012 * t]);
    P.C('lid2', 16, (t) => [ex - 0.09 + 0.21 * t, ey + 0.068 * Math.sin(t * PI) + 0.024]);
    const browShade = [
      [ex - 0.09, ey - 0.09],
      [ex + 0.09, ey - 0.098],
      [ex + 0.125, ey - 0.056],
      [ex - 0.11, ey - 0.044],
    ];
    P.H('esh', browShade, 0.013, 0.15);
    P.S('esh', O.ink2, 0.55, 0.34);
    P.S('lid2', O.ink2, 0.6, 0.48);
    P.S('lid', O.ink, 0.85, 0.8);

    // sclera knockout, upper-lid shadow band, inner caruncle tear duct (left corner)
    P.KO(eyePoly);
    P.F(
      eTop.concat(
        eTop
          .slice()
          .reverse()
          .map(([x, y]) => [x, y + 0.018]),
      ),
      O.ink2,
      0.16,
    );
    // tiny inner tear-duct corner facing left toward the beam
    P.FC(ex - 0.128, ey + 0.002, 0.012, O.acc, 0.38);

    // detailed iris, radial iris striae, dark pupil aligned along gaze direction & specular catchlight
    const gazeOx = Math.cos(th) * 0.032,
      gazeOy = Math.sin(th) * 0.018,
      ix = ex + gazeOx,
      iy = ey + gazeOy,
      irR = 0.054,
      puR = 0.024;
    P.FC(ix, iy, irR, O.ink2, 0.14);
    P.E('eye', ix, iy, irR, irR * 0.96);
    for (let j = 0; j < 18; j++) {
      const ia = (j / 18) * TAU;
      P.L('iris', ix + Math.cos(ia) * (puR + 0.005), iy + Math.sin(ia) * (puR + 0.005), ix + Math.cos(ia) * (irR - 0.003), iy + Math.sin(ia) * (irR - 0.003));
    }
    P.FC(ix, iy, puR, O.ink, 0.98);
    // crisp specular glint crescent
    P.FC(ix - 0.012, iy - 0.012, 0.0085, O.paper, 0.95);
    P.S('iris', O.ink2, 0.55, 0.65);

    // assertive upper lid contour & lower lid contour
    P.PL('eyeLid', eTop, 0);
    P.PL('eye', eBot, 0);
    // graceful forward-sweeping upper eyelashes (properly attached to upper lid rim!)
    for (let k = 1; k <= 7; k++) {
      const idx = Math.round(lerp(3, 17, (k - 1) / 6)),
        pt = eTop[idx],
        sweep = lerp(-0.046, 0.018, (k - 1) / 6),
        len = 0.028 + 0.018 * Math.sin((k / 8) * PI);
      P.C('lash', 6, (u) => [
        pt[0] + sweep * u - Math.sin(u * PI * 0.6) * 0.008,
        pt[1] - len * u + Math.pow(u, 2) * 0.004,
      ]);
    }
    // subtle delicate lower lashes
    for (let k = 0; k < 4; k++) {
      const idx = 5 + k * 3,
        pt = eBot[idx];
      P.L('eye', pt[0], pt[1], pt[0] - 0.008 + k * 0.004, pt[1] + 0.018);
    }
    P.S('lash', O.ink, 0.95);
    P.S('eye', O.ink, 1.0);
    P.S('eyeLid', O.ink, 1.6);
    c.restore();
  }

  K.register('copenhagen', { id: 'observer', label: 'Observer', draw: observer });
  /* ================= DOES MY SON KNOW YOU? ================= */
  const toyCar = (P, k, cxCar, groundY, L, dir, style) => {
    // dir: 1 = facing right (nose at +L/2), -1 = facing left (nose at -L/2)
    const tx = (x) => cxCar + dir * (x - 0.5) * L;
    const wR = L * 0.112,
      wY = groundY - wR,
      h = L * 0.34,
      yB = groundY - wR * 0.58;
    // soft grounded contact shadow ellipse right on the tray surface
    const sh = [];
    for (let j = 0; j < 14; j++) {
      const an = (j / 14) * TAU;
      sh.push([cxCar + Math.cos(an) * L * 0.49, groundY + Math.sin(an) * L * 0.032]);
    }
    P.F(sh, P.O.ink2, 0.22);
    // silhouette body with sculpted hood, sloped windshield, fastback rear, bumpers
    const body = [
      [tx(0.02), yB],
      [tx(0.0), yB - h * 0.16],
      [tx(0.04), yB - h * 0.42],
      [tx(0.22), yB - h * 0.48],
      [tx(0.36), yB - h * 0.9],
      [tx(0.68), yB - h * 0.92],
      [tx(0.84), yB - h * 0.5],
      [tx(0.97), yB - h * 0.42],
      [tx(1.0), yB - h * 0.16],
      [tx(0.98), yB],
    ];
    P.KO(body);
    if (style === 'hatch') {
      P.F(body, P.O.acc2, 0.26);
      P.H(
        k + 'h',
        [
          [tx(0.04), yB - h * 0.06],
          [tx(0.06), yB - h * 0.42],
          [tx(0.96), yB - h * 0.4],
          [tx(0.98), yB - h * 0.06],
        ],
        0.011,
        dir > 0 ? -0.65 : 0.65,
      );
    } else {
      P.F(body, P.O.acc, 0.24);
      P.H(
        k + 'h',
        [
          [tx(0.04), yB - h * 0.05],
          [tx(0.96), yB - h * 0.05],
          [tx(0.96), yB - h * 0.24],
          [tx(0.04), yB - h * 0.24],
        ],
        0.012,
        dir > 0 ? 0.6 : -0.6,
      );
    }
    // lower door trim crease & bumper nubs
    P.L(k + '2', tx(0.04), yB - h * 0.22, tx(0.96), yB - h * 0.22);
    // side windows with crisp pillar divider & steering wheel hint
    const winR = [
      [tx(0.26), yB - h * 0.5],
      [tx(0.38), yB - h * 0.82],
      [tx(0.49), yB - h * 0.82],
      [tx(0.49), yB - h * 0.5],
    ];
    const winF = [
      [tx(0.53), yB - h * 0.5],
      [tx(0.53), yB - h * 0.82],
      [tx(0.66), yB - h * 0.82],
      [tx(0.79), yB - h * 0.5],
    ];
    P.KO(winR);
    P.KO(winF);
    P.F(winR, P.O.ink2, 0.14);
    P.F(winF, P.O.ink2, 0.14);
    P.PL(k + '2', winR, 1);
    P.PL(k + '2', winF, 1);
    // tiny steering wheel angled inside front window
    P.L(k + '2', tx(0.72), yB - h * 0.51, tx(0.68), yB - h * 0.64);
    // headlight & taillight spot accents
    P.F(rectP(Math.min(tx(0.95), tx(0.995)), yB - h * 0.36, Math.max(tx(0.95), tx(0.995)), yB - h * 0.23), P.O.acc2, 0.9);
    P.F(rectP(Math.min(tx(0.005), tx(0.05)), yB - h * 0.36, Math.max(tx(0.005), tx(0.05)), yB - h * 0.22), P.O.acc, 0.9);
    P.PL(k, body, 1);
    // circular wheel-well fender arches + rounded tires & hubcap rings
    for (const wu of [0.23, 0.77]) {
      const wx = tx(wu);
      // subtle dark fender recess behind wheel
      P.FC(wx, wY - wR * 0.08, wR * 1.18, P.O.paper, 1);
      P.E(k, wx, wY - wR * 0.05, wR * 1.18, wR * 1.12, PI, TAU);
      // tire ring & bright hubcap center
      P.FC(wx, wY, wR, P.O.ink, 0.92);
      P.FC(wx, wY, wR * 0.56, P.O.paper, 0.95);
      P.E(k + 'w', wx, wY, wR * 0.56, wR * 0.56);
      P.FC(wx, wY, wR * 0.22, style === 'hatch' ? P.O.ink : P.O.acc, 0.95);
    }
  };
  // Toy cars: from the high chair, the busy street through the window, cars shrinking to the vanishing point and gone; a toy car for each hand on the tray.
  function toycars(c, O) {
    if (O.a < 0.01) return;
    c.save();
    const P = stage(c, O, { dy: 0.03, box: [-0.85, -0.55, 0.95, 0.62] }),
      { p, gr } = P;
    const W0 = -0.8,
      W1 = 0.9,
      T0 = -0.52,
      T1 = 0.24,
      vx = 0.2,
      vy = -0.18,
      vNear = T1 + 0.32;
    const cw0 = W0 + 0.006,
      cw1 = W1 - 0.006,
      ct0 = T0 + 0.006,
      ct1 = T1 - 0.006;
    // exact parametric Liang-Barsky clip to the window glass opening
    const clip = (u0, v0, u1, v1, k) => {
      const dx = u1 - u0,
        dy = v1 - v0;
      let t0 = 0,
        t1 = 1;
      const test = (p0, q0) => {
        if (Math.abs(p0) < 1e-9) return q0 >= 0;
        const r = q0 / p0;
        if (p0 < 0) {
          if (r > t1) return false;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return false;
          if (r < t1) t1 = r;
        }
        return true;
      };
      if (test(-dx, u0 - cw0) && test(dx, cw1 - u0) && test(-dy, v0 - ct0) && test(dy, ct1 - v0) && t1 > t0) {
        P.L(k, u0 + dx * t0, v0 + dy * t0, u0 + dx * t1, v0 + dy * t1);
      }
    };
    // subtle distant horizon & city skyline right around the vanishing point
    clip(W0, vy, W1, vy, 'sky');
    const sky = [
      [vx - 0.14, vy],
      [vx - 0.14, vy - 0.06],
      [vx - 0.09, vy - 0.06],
      [vx - 0.09, vy - 0.1],
      [vx - 0.04, vy - 0.1],
      [vx - 0.04, vy - 0.04],
      [vx + 0.02, vy - 0.04],
      [vx + 0.02, vy - 0.085],
      [vx + 0.08, vy - 0.085],
      [vx + 0.08, vy - 0.05],
      [vx + 0.14, vy - 0.05],
      [vx + 0.14, vy],
    ];
    for (let j = 0; j < sky.length - 1; j++) clip(sky[j][0], sky[j][1], sky[j + 1][0], sky[j + 1][1], 'sky');
    P.S('sky', O.ink2, 0.55, 0.35);

    // true 1-point perspective street: curbs, sidewalks & converging lane dashes
    for (const [eu, k] of [
      [-0.34, 'st'],
      [0.74, 'st'],
      [-1.06, 'st2'],
      [1.44, 'st2'],
    ])
      clip(vx, vy, eu, vNear, k);
    for (let k = 0; k < 10; k++) {
      const t = fr(k / 10 + p * 0.28),
        s = t * t,
        s2 = Math.min(1, s + 0.13 * s);
      clip(lerp(vx, 0.2, s), lerp(vy, vNear, s), lerp(vx, 0.2, s2), lerp(vy, vNear, s2), 'st');
    }
    // true 1-point perspective facades seated EXACTLY on the outer sidewalk lines
    for (const side of [-1, 1]) {
      const ex = side < 0 ? -1.06 : 1.44;
      for (let k = 0; k < 6; k++) {
        const f = (t) => Math.pow(t, 1.7),
          t0 = k / 6,
          t1 = (k + 0.88) / 6,
          f0 = f(t0),
          f1 = f(t1),
          hNear = 0.62 + 0.36 * R(k + side * 7, 91);
        const u0 = lerp(vx, ex, f0),
          b0 = lerp(vy, vNear, f0),
          top0 = lerp(vy, vy - hNear, f0),
          u1 = lerp(vx, ex, f1),
          b1 = lerp(vy, vNear, f1),
          top1 = lerp(vy, vy - hNear, f1);
        clip(u0, b0, u0, top0, 'bd');
        clip(u1, b1, u1, top1, 'bd');
        clip(u0, top0, u1, top1, 'bd');
        // floor cornice bands converging mathematically to (vx, vy)
        for (let q = 1; q < 4; q++) {
          const frac = q / 4;
          clip(u0, lerp(b0, top0, frac), u1, lerp(b1, top1, frac), 'bd2');
        }
        // delicate receding sidewalk lamp posts between every other building
        if (k >= 1 && k % 2 === 1) {
          const lEx = side < 0 ? -0.44 : 0.84,
            lu = lerp(vx, lEx, f0),
            lb = lerp(vy, vNear, f0),
            lh = 0.44 * f0;
          clip(lu, lb, lu, lb - lh, 'st2');
          clip(lu, lb - lh, lu + (side < 0 ? 0.05 : -0.05) * f0, lb - lh, 'st2');
        }
      }
    }
    P.S('bd2', O.ink2, 0.55, 0.44);
    P.S('bd', O.ink2, 0.82, 0.8);
    P.S('st2', O.ink2, 0.72, 0.7);
    P.S('st', O.ink, 0.9);

    // receding cars driving away toward the vanishing point with sleek rear geometry
    for (let k = 0; k < 5; k++) {
      const s = fr(k / 5 + p * 0.22),
        q = Math.pow(1 - s, 1.8),
        u = lerp(vx, 0.28, q),
        v = lerp(vy, T1 - 0.025, q),
        sz = 0.015 + 0.3 * q,
        al = sm(s < 0.88 ? 1 : (1 - s) / 0.12);
      if (al < 0.02 || ! (u > cw0 + 0.01 && u < cw1 - 0.01 && v - sz * 0.6 > ct0 + 0.01 && v < ct1)) continue;
      const kk = 'car' + k,
        w = sz,
        h = sz * 0.62;
      // ground contact shadow connecting rear tires
      P.F(rectP(u - w * 0.48, v + h * 0.02, u + w * 0.48, v + h * 0.11), O.ink2, al * 0.22);
      // rounded rear tires planted squarely on the asphalt
      P.F(rectP(u - w * 0.45, v - h * 0.02, u - w * 0.27, v + h * 0.12), O.ink, al * 0.88);
      P.F(rectP(u + w * 0.27, v - h * 0.02, u + w * 0.45, v + h * 0.12), O.ink, al * 0.88);
      // car body & sloped greenhouse cabin
      const cBody = [
        [u - w * 0.5, v - h * 0.35],
        [u - w * 0.4, v - h * 0.72],
        [u - w * 0.24, v - h],
        [u + w * 0.24, v - h],
        [u + w * 0.4, v - h * 0.72],
        [u + w * 0.5, v - h * 0.35],
        [u + w * 0.48, v],
        [u - w * 0.48, v],
      ];
      P.KO(cBody, al);
      // rear windshield glass with subtle diagonal sheen
      const rGlass = [
        [u - w * 0.33, v - h * 0.72],
        [u - w * 0.21, v - h * 0.92],
        [u + w * 0.21, v - h * 0.92],
        [u + w * 0.33, v - h * 0.72],
      ];
      P.F(rGlass, O.ink2, al * 0.22);
      P.PL(kk, rGlass, 1);
      if (w > 0.09) P.L(kk + 'g', u - w * 0.1, v - h * 0.88, u - w * 0.18, v - h * 0.76);
      // side mirrors
      if (w > 0.07) {
        P.L(kk, u - w * 0.4, v - h * 0.66, u - w * 0.5, v - h * 0.66);
        P.L(kk, u + w * 0.4, v - h * 0.66, u + w * 0.5, v - h * 0.66);
      }
      // crisp taillights (spot-color echo!)
      P.F(rectP(u - w * 0.46, v - h * 0.42, u - w * 0.28, v - h * 0.26), O.acc, al * 0.92);
      P.F(rectP(u + w * 0.28, v - h * 0.42, u + w * 0.46, v - h * 0.26), O.acc, al * 0.92);
      // recessed license plate
      if (w > 0.06) P.PL(kk, rectP(u - w * 0.15, v - h * 0.34, u + w * 0.15, v - h * 0.18), 1);
      // rear bumper ridge
      P.L(kk, u - w * 0.49, v - h * 0.12, u + w * 0.49, v - h * 0.12);
      P.PL(kk, cBody, 1);
      P.S(kk + 'g', O.paper, 0.6, al * 0.7);
      P.S(kk, O.ink, 0.95, al);
    }

    // subtle diagonal glass sheen across upper-left window pane
    P.L('wgl', W0 + 0.08, T0 + 0.18, W0 + 0.2, T0 + 0.04);
    P.L('wgl', W0 + 0.14, T0 + 0.21, W0 + 0.27, T0 + 0.06);
    P.S('wgl', O.paper, 1.0, 0.42);

    // architectural window casing, recessed reveal hatching, double mullions & projecting sill
    const midX = (W0 + W1) / 2,
      midY = (T0 + T1) / 2 - 0.06;
    P.H(
      'wfh',
      [
        [W0 - 0.042, T0 - 0.042],
        [W1 + 0.042, T0 - 0.042],
        [W1, T0],
        [W0, T0],
      ],
      0.011,
      0.3,
    );
    P.H(
      'wfh',
      [
        [W0 - 0.042, T0 - 0.042],
        [W0, T0],
        [W0, T1],
        [W0 - 0.042, T1],
      ],
      0.012,
      -0.4,
    );
    P.PL('wf', rectP(W0, T0, W1, T1), 1);
    P.PL('wf', rectP(W0 - 0.042, T0 - 0.042, W1 + 0.042, T1 + 0.01), 1);
    // mitered casing corner ticks
    P.L('wf2', W0 - 0.042, T0 - 0.042, W0, T0);
    P.L('wf2', W1 + 0.042, T0 - 0.042, W1, T0);
    // double-lined mullion bars with clean crisp crossing
    P.KO(rectP(midX - 0.01, T0, midX + 0.01, T1));
    P.KO(rectP(W0, midY - 0.008, W1, midY + 0.008));
    P.L('wf', midX - 0.01, T0, midX - 0.01, T1);
    P.L('wf', midX + 0.01, T0, midX + 0.01, T1);
    P.L('wf', W0, midY - 0.008, midX - 0.01, midY - 0.008);
    P.L('wf', midX + 0.01, midY - 0.008, W1, midY - 0.008);
    P.L('wf', W0, midY + 0.008, midX - 0.01, midY + 0.008);
    P.L('wf', midX + 0.01, midY + 0.008, W1, midY + 0.008);
    // projecting window sill ledge & underside shadow band
    P.KO(rectP(W0 - 0.068, T1, W1 + 0.068, T1 + 0.036));
    P.F(rectP(W0 - 0.056, T1 + 0.036, W1 + 0.056, T1 + 0.056), O.ink2, 0.16);
    P.PL('wf', rectP(W0 - 0.068, T1, W1 + 0.068, T1 + 0.036), 1);
    P.L('wf2', W0 - 0.062, T1 + 0.018, W1 + 0.062, T1 + 0.018);
    P.S('wfh', O.ink2, 0.6, 0.62);
    P.S('wf2', O.ink2, 0.65, 0.65);
    P.S('wf', O.ink, 1.15);

    // high chair tray with rounded raised rim, recessed top & apron shadow hatch
    const ty = 0.54;
    const trayTop = (t) => [-0.88 + 1.86 * t, ty - 0.015 + 0.036 * Math.sin(t * PI)];
    const trayRim = (t) => [-0.9 + 1.9 * t, ty + 0.03 + 0.042 * Math.sin(t * PI)];
    const trayBot = (t) => [-0.88 + 1.86 * t, ty + 0.072 + 0.044 * Math.sin(t * PI)];
    const tPoly = [];
    for (let j = 0; j <= 24; j++) tPoly.push(trayTop(j / 24));
    for (let j = 24; j >= 0; j--) tPoly.push(trayBot(j / 24));
    P.KO(tPoly);
    // apron underside shadow hatching
    const aPoly = [];
    for (let j = 0; j <= 24; j++) aPoly.push(trayRim(j / 24));
    for (let j = 24; j >= 0; j--) aPoly.push(trayBot(j / 24));
    P.H('trh', aPoly, 0.012, 0.05);
    P.C('tr', 40, (t) => trayTop(t));
    P.C('tr2', 40, (t) => trayRim(t));
    P.C('tr', 40, (t) => trayBot(t));
    P.L('tr', -0.88, ty - 0.015, -0.9, ty + 0.03);
    P.L('tr', -0.9, ty + 0.03, -0.88, ty + 0.072);
    P.L('tr', 0.98, ty - 0.015, 1.0, ty + 0.03);
    P.L('tr', 1.0, ty + 0.03, 0.98, ty + 0.072);
    P.S('trh', O.ink2, 0.55, 0.48);
    P.S('tr2', O.ink2, 0.72, 0.7);
    P.S('tr', O.ink, 1.08);

    // a toy car for each hand, seated solidly on the tray surface nose-to-nose
    const r = sm(gr * 1.6),
      lcX = -0.38 - (1 - r) * 0.25,
      rcX = 0.48 + (1 - r) * 0.25;
    const groundAt = (x) => ty - 0.015 + 0.036 * Math.sin(cl((x + 0.88) / 1.86, 0, 1) * PI) + 0.008;
    toyCar(P, 'ta', lcX, groundAt(lcX), 0.42, 1, 'hatch');
    toyCar(P, 'tb', rcX, groundAt(rcX), 0.44, -1, 'solid');
    P.S('tah', O.acc, 0.82, 0.82);
    P.S('tbh', O.acc, 0.75, 0.75);
    P.S('ta2', O.ink, 0.75, 0.85);
    P.S('tb2', O.acc, 0.8, 0.9);
    P.S('taw', O.ink, 0.72);
    P.S('tbw', O.ink, 0.72);
    P.S('ta', O.ink, 1.15);
    P.S('tb', O.acc, 1.25);
    c.restore();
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
      P.C(k, 16, (t) => [u - s * 1.05 + 2.1 * s * t, v - s * 0.58 * Math.sin(t * PI)]);
      P.C(k, 16, (t) => [u - s * 1.05 + 2.1 * s * t, v + s * 0.58 * Math.sin(t * PI)]);
      P.E(k, u, v, s * 0.36, s * 0.36);
      P.FC(u, v, s * 0.16, P.O.ink, 0.9);
    }
    if (kind == 'bird') {
      P.C(k, 12, (t) => [u - s * 1.15 + s * 1.15 * t, v + s * 0.18 - s * 0.65 * Math.sin(t * PI * 0.92)]);
      P.C(k, 12, (t) => [u + s * 1.15 * t, v + s * 0.18 - s * 0.65 * Math.sin(t * PI * 0.92)]);
      P.C(k, 10, (t) => [u - s * 0.8 + s * 0.8 * t, v + s * 0.24 - s * 0.42 * Math.sin(t * PI)]);
      P.C(k, 10, (t) => [u + s * 0.8 * t, v + s * 0.24 - s * 0.42 * Math.sin(t * PI)]);
    }
    if (kind == 'star') {
      const pts = [];
      for (let j = 0; j < 8; j++) {
        const an = (j * PI) / 4 - PI / 2,
          rr = j % 2 === 0 ? s * 1.05 : s * 0.34;
        pts.push([u + Math.cos(an) * rr, v + Math.sin(an) * rr]);
      }
      P.PL(k, pts, 1);
      P.FC(u, v, s * 0.12, P.O.ink, 0.85);
    }
    if (kind == 'tool') {
      // sculpted wrench: tapered shaft, pommel ring & open C-jaw
      P.L(k, u - s * 0.72, v + s * 0.72, u + s * 0.28, v - s * 0.28);
      P.L(k, u - s * 0.56, v + s * 0.84, u + s * 0.4, v - s * 0.12);
      P.E(k, u - s * 0.68, v + s * 0.82, s * 0.16, s * 0.16);
      P.E(k, u + s * 0.52, v - s * 0.52, s * 0.38, s * 0.38, PI * 0.25 + 0.55, PI * 0.25 + TAU - 0.55);
    }
    if (kind == 'bell') {
      // barbell/strength emblem (Red's power) with double plates & collars
      P.L(k, u - s * 0.96, v, u + s * 0.96, v);
      for (const sd of [-1, 1]) {
        const pIn = u + sd * s * 0.58,
          pMid = u + sd * s * 0.76,
          pOut = u + sd * s * 0.94;
        P.F(rectP(Math.min(pIn, pMid), v - s * 0.52, Math.max(pIn, pMid), v + s * 0.52), P.O.acc, 0.35);
        P.PL(k, rectP(Math.min(pIn, pMid), v - s * 0.52, Math.max(pIn, pMid), v + s * 0.52), 1);
        P.PL(k, rectP(Math.min(pMid, pOut), v - s * 0.34, Math.max(pMid, pOut), v + s * 0.34), 1);
      }
    }
    if (kind == 'heart') {
      const hp = [];
      for (let j = 0; j < 26; j++) {
        const a = (j / 26) * TAU,
          x = 16 * Math.pow(Math.sin(a), 3),
          y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
        hp.push([u + (x / 16) * s, v + (y / 16) * s]);
      }
      P.F(hp, P.O.acc, 0.22);
      P.PL(k, hp, 1);
    }
    if (kind == 'chip') {
      P.PL(k, rectP(u - s * 0.62, v - s * 0.62, u + s * 0.62, v + s * 0.62), 1);
      P.PL(k, rectP(u - s * 0.36, v - s * 0.36, u + s * 0.36, v + s * 0.36), 1);
      P.FC(u - s * 0.48, v - s * 0.48, s * 0.08, P.O.ink, 0.8);
      for (let j = -1; j <= 1; j++) {
        const o = j * s * 0.35;
        P.L(k, u + o, v - s * 0.62, u + o, v - s * 0.98);
        P.L(k, u + o, v + s * 0.62, u + o, v + s * 0.98);
        P.L(k, u - s * 0.62, v + o, u - s * 0.98, v + o);
        P.L(k, u + s * 0.62, v + o, u + s * 0.98, v + o);
      }
    }
    if (kind == 'glass') {
      // curved waisted hourglass bulbs with caps & lower sand mound
      P.L(k, u - s * 0.72, v - s * 0.94, u + s * 0.72, v - s * 0.94);
      P.L(k, u - s * 0.72, v + s * 0.94, u + s * 0.72, v + s * 0.94);
      P.C(k, 12, (t) => [u - s * 0.56 * Math.cos(t * PI * 0.5) - s * 0.06, v - s * 0.9 + t * s * 0.9]);
      P.C(k, 12, (t) => [u + s * 0.56 * Math.cos(t * PI * 0.5) + s * 0.06, v - s * 0.9 + t * s * 0.9]);
      P.C(k, 12, (t) => [u - s * 0.56 * Math.sin(t * PI * 0.5) - s * 0.06, v + t * s * 0.9]);
      P.C(k, 12, (t) => [u + s * 0.56 * Math.sin(t * PI * 0.5) + s * 0.06, v + t * s * 0.9]);
      P.F(
        [
          [u - s * 0.42, v + s * 0.88],
          [u + s * 0.42, v + s * 0.88],
          [u, v + s * 0.46],
        ],
        P.O.ink,
        0.55,
      );
      P.DOT(k, u, v + s * 0.2, s * 0.05);
      P.DOT(k, u, v + s * 0.34, s * 0.05);
    }
  }
  function pills(c, O) {
    if (O.a < 0.01) return;
    c.save();
    const P = stage(c, O, { dy: 0.08, box: [-1, -0.68, 1, 0.5] }),
      { p, gr } = P;
    const ox = 0.0,
      oy = 0.33,
      Rr = 0.73;
    // descending etched rabbit hole: earthen lip rim, narrowing shaft rings, shadowed north wall & core abyss
    const outerRu = 0.4,
      outerRv = 0.118;
    // subtle curved earth rim lip arcs around opening
    P.E('hlip', ox, oy - 0.004, outerRu * 1.09, outerRv * 1.14, 0.25, PI - 0.25);
    P.E('hlip', ox, oy - 0.006, outerRu * 1.05, outerRv * 1.08, PI + 0.35, TAU - 0.35);
    // shadowed north/inner descending wall crescent shading
    const northOuter = [],
      northInner = [];
    for (let j = 0; j <= 20; j++) {
      const aa = PI * 1.05 + (j / 20) * PI * 0.9;
      northOuter.push([ox + Math.cos(aa) * outerRu, oy + Math.sin(aa) * outerRv]);
      northInner.push([ox + Math.cos(aa) * outerRu * 0.52, oy + 0.042 + Math.sin(aa) * outerRv * 0.52]);
    }
    P.F(northOuter.concat(northInner.reverse()), O.ink2, 0.2);
    // converging perspective shaft rings pulling downward into dark core
    for (let k = 0; k < 10; k++) {
      const t = k / 10,
        ease = t * (1.28 - 0.28 * t),
        ru = outerRu * (1 - ease * 0.78),
        rv = outerRv * (1 - ease * 0.76),
        yy = oy + ease * 0.072 + Math.sin(p * 0.8 + k) * 0.003;
      P.E(k === 0 ? 'hrm' : 'hole', ox, yy, ru, rv, 0, TAU, Math.sin(p * 0.3) * 0.015);
    }
    // subtle vertical curving earth striations descending into abyss
    for (let j = 0; j < 18; j++) {
      const aa = (j / 18) * TAU;
      P.L(
        'hstr',
        ox + Math.cos(aa) * outerRu * 0.96,
        oy + Math.sin(aa) * outerRv * 0.96,
        ox + Math.cos(aa) * outerRu * 0.32,
        oy + 0.068 + Math.sin(aa) * outerRv * 0.3,
      );
    }
    const core = [];
    for (let j = 0; j < 20; j++) {
      const an = (j / 20) * TAU;
      core.push([ox + Math.cos(an) * 0.115, oy + 0.066 + Math.sin(an) * 0.03]);
    }
    P.F(core, O.ink, 0.94);
    P.S('hlip', O.ink2, 0.65, 0.45);
    P.S('hstr', O.ink2, 0.55, 0.34);
    P.S('hole', O.ink, 0.78, 0.78);
    P.S('hrm', O.ink, 1.2, 0.92);

    // eight capsules radiating evenly around the rabbit hole with clear aligned labels
    PILLS.forEach(([name, kind], k) => {
      const ap = sm(gr * 2.2 - k * 0.13);
      if (ap < 0.01) return;
      const an = PI * 1.07 + (k / 7) * PI * 0.86,
        ca = Math.cos(an),
        sa = Math.sin(an),
        r = Rr - (1 - ap) * 0.24;
      const cu = ox + ca * r,
        cv = oy + sa * r * 0.94,
        L = 0.082,
        W = 0.042,
        ax = ca,
        ay = sa,
        nx = -ay,
        ny = ax;
      const half = (sg, wScale = 1, lScale = 1) => {
        const w = W * wScale,
          l = L * lScale,
          o = [
            [cu - nx * w, cv - ny * w],
            [cu + nx * w, cv + ny * w],
          ],
          ex = cu + ax * l * sg,
          ey = cv + ay * l * sg;
        for (let j = 0; j <= 12; j++) {
          const t = j / 12,
            dx = nx * Math.cos(t * PI) + ax * sg * Math.sin(t * PI),
            dy = ny * Math.cos(t * PI) + ay * sg * Math.sin(t * PI);
          o.push([ex + dx * w, ey + dy * w]);
        }
        return o;
      };
      const inner = half(-1, 0.95, 1),
        outer = half(1, 1.04, 1),
        fullDrop = half(-1, 0.96, 1).concat(half(1, 1.04, 1));
      // soft offset float shadow behind capsule
      P.F(
        fullDrop.map(([qx, qy]) => [qx + 0.012, qy + 0.014]),
        O.ink2,
        0.15 * ap,
      );
      P.KO(inner);
      P.KO(outer);
      // subtle cylindrical edge shading on the clear outer cap half
      P.C('cs' + k, 12, (t) => {
        const s = lerp(-0.08, L * 0.85, t);
        return [cu + ax * s + nx * W * 0.68, cv + ay * s + ny * W * 0.68];
      });
      P.S('cs' + k, O.ink2, 0.7, 0.36 * ap);
      // distinct tactile color/texture treatment for every named pill
      const sh = 'pf' + k;
      if (name == 'YELLOW') {
        P.F(inner, O.acc2, 0.92 * ap);
      } else if (name == 'ORANGE') {
        P.F(inner, O.acc2, 0.45 * ap);
        P.H(sh, inner, 0.0085, an + 0.8);
      } else if (name == 'RED') {
        P.F(inner, O.acc, 0.98 * ap);
      } else if (name == 'BLACK') {
        P.F(inner, O.ink, 0.98 * ap);
      } else if (name == 'GREY') {
        P.F(inner, O.ink2, 0.42 * ap);
        P.H(sh, inner, 0.009, an + PI / 2);
      } else if (name == 'GREEN') {
        P.F(inner, O.acc2, 0.22 * ap);
        P.H(sh, inner, 0.008, an + PI / 4);
      } else if (name == 'BLUE') {
        P.F(inner, O.ink2, 0.16 * ap);
        P.H(sh, inner, 0.009, an + PI / 4);
        P.H(sh, inner, 0.009, an - PI / 4);
      } else if (name == 'PINK') {
        P.F(inner, O.acc, 0.28 * ap);
        P.H(sh, inner, 0.01, an + 0.1);
      }
      P.S(sh, name == 'ORANGE' ? O.acc2 : name == 'PINK' ? O.acc : O.ink, 0.8, ap);
      // crisp glossy lengthwise specular highlight streak along capsule shoulder
      P.L(
        'gl' + k,
        cu - ax * L * 0.78 - nx * W * 0.46,
        cv - ay * L * 0.78 - ny * W * 0.46,
        cu + ax * L * 0.65 - nx * W * 0.46,
        cv + ay * L * 0.65 - ny * W * 0.46,
      );
      P.S('gl' + k, O.paper, 1.35, (name == 'BLACK' || name == 'RED' ? 0.8 : 0.6) * ap);
      // assertive capsule outlines with overlapping collar lip where outer slides over inner
      P.PL('pl' + k, inner, 1);
      P.PL('pl' + k, outer, 1);
      P.S('pl' + k, O.ink, 1.15, ap);
      // non-overlapping radial label positioned cleanly OUTSIDE each capsule cap
      const rLab = r + L + W + 0.038,
        lu = ox + ca * rLab,
        lv = oy + sa * rLab * 0.94 + 0.012,
        algn = ca < -0.35 ? 'right' : ca > 0.35 ? 'left' : 'center';
      P.T(name, lu, lv, 0.035, name == 'RED' || name == 'PINK' ? O.acc : O.ink, ap, algn);
      // crisp emblem centered cleanly inside the arc
      emblem(P, 'em' + k, kind, ox + ca * (r - 0.195), oy + sa * (r - 0.195) * 0.94, 0.04);
      P.S('em' + k, k == 4 ? O.acc : O.ink, 1.0, ap);
    });
    c.restore();
  }
  // End of time: the epilogue. A station at the galactic core with almost no stars left, and a giant turbine Red turns by hand.

  // Green's dive: sparrow, then shark, then blue whale, and the harpoon.

  K.register('rabbithole', { id: 'pills', label: 'Eight pills', draw: pills });

})();
