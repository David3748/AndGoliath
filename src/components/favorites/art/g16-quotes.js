import * as K from '../pen.js';

/* Quotes (second pass): Thoreau, Whitman, John Paul II on football, Herbert's Guild navigators.
   Research notes: scripts/research/g16-quotes.md
   thoreau    - cabin  : the house itself, 10 x 15 ft, shingled, door at the end, chimney opposite, measured like a plan; the cove beyond.
              - survey : "Walden Pond, a reduced plan, 1846": soundings, lines A-B and C-D crossing at 102 ft, both profiles, cod-line and stone.
              - room   : cutaway of the one room: fireplace opposite the door, a window each side, bed, table, desk, three chairs.
   whitman    - book   : the 1855 first edition, green cloth quarto, gilt title sprouting leaves and roots, blind-stamped flowers.
              - hawk   : the poem's close: spotted hawk swooping at dusk over the roofs, the sun going down, a bootsole print in the grass.
   football   - goalie : "Lolek the goalie": a rough timber goal on a Wadowice field, a homemade rag ball, the town tower and Beskid hills.
              - campnou: the Mass at Camp Nou, 7 Nov 1982: the three-tier bowl full, an altar and cross on the pitch.
   navigators - course : prescience chart: futures branch everywhere, one straight safe line runs down a narrowing corridor into a still basin.
              - liner  : an immense heighliner, hold cut away to show landing-finned frigates, spice-gas chamber at the bow, space folding ahead.
              - tank   : a sealed tank of swirling orange spice gas, faint branching futures inside, the dunes of Arrakis below. */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K,
    MONO = K.MONO;

  /* ---------- shared pen helpers ---------- */
  const poly = (P, pts, ok, r = 0) => {
    let pen = 0;
    for (const q of pts) {
      if (q && ok(q[0], q[1], r)) {
        pen ? P.lineTo(q[0], q[1]) : P.moveTo(q[0], q[1]);
        pen = 1;
      } else pen = 0;
    }
  };
  const dens = (pts, st) => {
    const o = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i],
        [x2, y2] = pts[i + 1],
        n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / st));
      for (let k = 0; k < n; k++) {
        const t = k / n;
        o.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
      }
    }
    if (pts.length) o.push(pts[pts.length - 1]);
    return o;
  };
  const pl = (P, pts, ok, st = 5, r = 0) => poly(P, dens(pts, st), ok, r);
  const pc = (P, pts, ok, st = 5) => pl(P, [...pts, pts[0]], ok, st);
  const fillP = (c, pts, col) => {
    if (!col || pts.length < 3) return;
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    c.fill();
  };
  /* parallel hatch inside a polygon at angle ang, spacing sp */
  function hatch(P, pts, ang, sp, ok, st = 6, ph = 0) {
    if (!pts || pts.length < 3 || sp <= 0) return;
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      q = pts.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca]);
    let v0 = 1e9,
      v1 = -1e9;
    for (const p of q) {
      if (p[1] < v0) v0 = p[1];
      if (p[1] > v1) v1 = p[1];
    }
    const maxLines = 180;
    const step = Math.max(sp, (v1 - v0) / maxLines);
    for (let v = Math.ceil((v0 - ph) / step) * step + ph; v < v1; v += step) {
      const xs = [];
      for (let i = 0; i < q.length; i++) {
        const A = q[i],
          B = q[(i + 1) % q.length];
        if (A[1] <= v != B[1] <= v) xs.push(A[0] + ((v - A[1]) / (B[1] - A[1])) * (B[0] - A[0]));
      }
      xs.sort((m, n) => m - n);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const u1 = xs[k],
          u2 = xs[k + 1];
        seg(P, u1 * ca - v * sa, u1 * sa + v * ca, u2 * ca - v * sa, u2 * sa + v * ca, ok, 0, st);
      }
    }
  }
  const qpts = (x0, y0, cx, cy, x1, y1, n = 14) => {
    const o = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        m = 1 - t;
      o.push([m * m * x0 + 2 * m * t * cx + t * t * x1, m * m * y0 + 2 * m * t * cy + t * t * y1]);
    }
    return o;
  };
  const qc = (P, x0, y0, cx, cy, x1, y1, ok, n = 14) => poly(P, qpts(x0, y0, cx, cy, x1, y1, n), ok);
  const cpts = (x0, y0, x1, y1, x2, y2, x3, y3, n = 18) => {
    const o = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        m = 1 - t;
      o.push([
        m * m * m * x0 + 3 * m * m * t * x1 + 3 * m * t * t * x2 + t * t * t * x3,
        m * m * m * y0 + 3 * m * m * t * y1 + 3 * m * t * t * y2 + t * t * t * y3,
      ]);
    }
    return o;
  };
  const cc = (P, x0, y0, x1, y1, x2, y2, x3, y3, ok, n = 18) =>
    poly(P, cpts(x0, y0, x1, y1, x2, y2, x3, y3, n), ok);
  const circ = (P, x, y, r, ok, n = 0, a0 = 0, a1 = TAU) =>
    trace(
      P,
      n || Math.max(10, Math.ceil((r * Math.abs(a1 - a0)) / 4)),
      (t) => {
        const an = a0 + (a1 - a0) * t;
        return [x + Math.cos(an) * r, y + Math.sin(an) * r];
      },
      ok,
      0,
    );
  const ell = (P, x, y, rx, ry, ok, rot = 0, a0 = 0, a1 = TAU) => {
    const cr = Math.cos(rot),
      sr = Math.sin(rot);
    trace(
      P,
      Math.max(16, Math.ceil(((rx + ry) * Math.abs(a1 - a0)) / 6)),
      (t) => {
        const an = a0 + (a1 - a0) * t,
          u = Math.cos(an) * rx,
          v = Math.sin(an) * ry;
        return [x + u * cr - v * sr, y + u * sr + v * cr];
      },
      ok,
      0,
    );
  };
  const dot = (P, x, y, r, ok) => {
    if (ok(x, y, r)) {
      P.moveTo(x + r, y);
      P.arc(x, y, r, 0, TAU);
    }
  };
  const lab = (c, O, t, x, y, s, al = 'center', col, font) => {
    c.font = font || `${s}px ${MONO}`;
    const tw = c.measureText(t).width,
      mx = al == 'center' ? x : al == 'left' ? x + tw / 2 : x - tw / 2;
    if (!O.ok(mx, y - s * 0.35, Math.max(tw / 2, s * 0.6))) return;
    c.textAlign = al;
    c.textBaseline = 'alphabetic';
    c.fillStyle = col || O.ink2;
    c.fillText(t, x, y);
  };

  /* the free area to the right of this entry's title */
  const area = (O) => {
    const r = O.r,
      m = O.it.rs[1],
      xr = Math.max(r.x + r.w, m.x + m.w);
    return { xr, x0: cl(xr + O.S * 0.25, O.w * 0.36, O.w * 0.62), x1: O.w - Math.max(18, O.w * 0.035) };
  };

  /* ================= THOREAU ================= */
  /* an Eastern white pine: slightly curving tapered trunk with sweeping tiered boughs and feathered needle fans */
  function wpine(c, O, x, base, H, seed, g, al, lwm = 1, lean = 0) {
    if (g < 0.03) return;
    const { ok, ink, ink2, paper, sc } = O,
      lw = Math.max(0.5, 0.75 * sc) * lwm;
    H *= g;
    const top = base - H,
      sway = (R(seed, 1) - 0.5) * H * 0.045 + lean * H,
      tk = (y) => {
        const t = (base - y) / H;
        return x + sway * t + Math.sin(t * PI * 1.4 + seed) * H * 0.012;
      };
    const Tr = new Path2D(),
      Tb = new Path2D();
    const trL = [],
      trR = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14,
        y = base - t * H * 0.96,
        xc = tk(y),
        hw = H * (0.016 * (1 - t * 0.78) + (t < 0.12 ? (0.12 - t) * 0.14 : 0));
      trL.push([xc - hw, y]);
      trR.push([xc + hw, y]);
    }
    // subtle dark trunk silhouette so background pines don't bleed through foreground trunk
    if (paper) {
      c.globalAlpha = 0.92;
      fillP(c, [...trL, ...trR.slice().reverse()], paper);
    }
    pl(Tr, trL, ok, 4);
    pl(Tr, trR, ok, 4);
    for (let j = 0; j < 7; j++) {
      const t0 = 0.02 + R(seed, 100 + j) * 0.56,
        t1 = Math.min(0.76, t0 + 0.09 + R(seed, 110 + j) * 0.1),
        y0 = base - t0 * H,
        y1 = base - t1 * H,
        off = (R(seed, 120 + j) - 0.35) * H * 0.012;
      seg(Tb, tk(y0) + off, y0, tk(y1) + off * 0.7, y1, ok, 0, 4);
    }
    for (let i = 1; i < 12; i++) {
      const p0 = trR[i],
        p1 = trL[i];
      if (i % 2) seg(Tb, (p0[0] + p1[0]) * 0.52, p0[1], p0[0] - 0.5, p0[1] + 0.8, ok, 0, 3);
    }
    c.globalAlpha = al * 0.92;
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.05;
    c.stroke(Tr);
    c.globalAlpha = al * 0.5;
    c.lineWidth = lw * 0.45;
    c.stroke(Tb);

    // sweeping tiered boughs with feathered needle tufts (top drawn first, lower layered forward)
    const nt = 6 + Math.floor(R(seed, 2) * 3);
    for (let k = 0; k < nt; k++) {
      const f = k / (nt - 1),
        y = top + H * (0.035 + f * 0.62),
        xt = tk(y);
      const sides = k === 0 ? [0] : R(seed, k + 20) < 0.64 ? [-1, 1] : [k % 2 ? 1 : -1];
      for (const sd of sides) {
        const isTop = sd === 0,
          span = isTop
            ? H * 0.105
            : H * (0.09 + 0.23 * Math.pow(f, 0.86)) * (0.76 + 0.4 * R(seed, k + 9 + sd)),
          droop = isTop ? -H * 0.03 : H * (0.008 + 0.024 * f) * (R(seed, k + 17 + sd) * 0.75 + 0.45),
          tipX = isTop ? xt + sway * 0.02 : xt + sd * span,
          tipY = y + droop - (isTop ? 0 : span * 0.14);
        const Bm = new Path2D(),
          Sh = new Path2D(),
          Ne = new Path2D();
        if (!isTop) {
          cc(
            Bm,
            xt,
            y + H * 0.014,
            xt + sd * span * 0.34,
            y + droop * 1.45,
            xt + sd * span * 0.72,
            y + droop * 0.62,
            tipX,
            tipY,
            ok,
            10,
          );
        }
        const nTufts = isTop ? 1 : 2 + (span > H * 0.185 ? 1 : 0);
        for (let ti = 0; ti < nTufts; ti++) {
          const tf = nTufts === 1 ? 0.5 : 0.36 + (ti / (nTufts - 1)) * 0.58,
            cx = isTop ? xt : xt + (tipX - xt) * tf,
            cy = isTop ? y - H * 0.01 : y + droop * Math.sin(tf * PI) * 0.68 - tf * span * 0.08,
            rx = isTop
              ? H * 0.068
              : span * (0.28 + 0.14 * (1 - Math.abs(tf - 0.62))) * (0.84 + 0.24 * R(seed + ti, k + 31)),
            ry = Math.max(H * 0.02, rx * (isTop ? 0.52 : 0.32));
          const pts = [];
          const segs = 22;
          for (let i = 0; i <= segs; i++) {
            const an = (i / segs) * TAU,
              cs = Math.cos(an),
              sn = Math.sin(an);
            const lump =
              sn < 0
                ? 0.84 + 0.28 * Math.abs(Math.sin(an * 5 + seed + k * 2 + ti))
                : 0.72 + 0.12 * Math.abs(Math.sin(an * 7 + k + ti * 3));
            const skew = isTop ? 0 : sd * (-sn) * rx * 0.14;
            pts.push([cx + cs * rx * lump + skew, cy + sn * ry * (sn < 0 ? 1.16 : 0.52) * lump]);
          }
          if (paper) {
            c.globalAlpha = 0.94;
            fillP(c, pts, paper);
          }
          const upper = pts.filter((q) => q[1] <= cy + ry * 0.06);
          if (upper.length > 2) pl(Bm, upper, ok, 3);
          const lowerPoly = pts.filter((q) => q[1] >= cy - ry * 0.26);
          if (lowerPoly.length > 3) hatch(Sh, lowerPoly, sd < 0 ? 0.45 : -0.45, Math.max(1.9, ry * 0.42), ok, 3);
          const nNeedles = isTop ? 12 : 9;
          for (let j = 0; j < nNeedles; j++) {
            const u = j / (nNeedles - 1),
              ang = isTop ? -PI * 0.88 + u * PI * 0.76 : sd > 0 ? -0.92 + u * 1.32 : PI + 0.92 - u * 1.32,
              nx0 = cx + Math.cos(ang) * rx * 0.6,
              ny0 = cy + Math.sin(ang) * ry * 0.5,
              nlen = rx * (0.28 + 0.24 * R(seed + j, k * 5 + ti));
            seg(Ne, nx0, ny0, nx0 + Math.cos(ang) * nlen, ny0 + Math.sin(ang) * nlen * 0.76, ok, 0, 3);
          }
        }
        c.globalAlpha = al;
        c.strokeStyle = ink;
        c.lineWidth = lw * (isTop ? 0.85 : 0.78);
        c.stroke(Bm);
        c.globalAlpha = al * 0.48;
        c.strokeStyle = ink2;
        c.lineWidth = lw * 0.42;
        c.stroke(Sh);
        c.globalAlpha = al * 0.72;
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.44;
        c.stroke(Ne);
      }
    }
  }

  function cabin(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper, sc } = O,
      acc2 = O.acc2 || ink2;
    if (a < 0.01) return;
    const dp = p - O.i,
      lw = Math.max(0.5, 0.75 * sc),
      A = area(O),
      ga = sm(a * 1.8);
    const u = Math.min(S * 0.072, (A.x1 - A.x0) * 0.052, w * 0.011),
      gy = cy + S * 0.52,
      cxm = (A.x0 + A.x1) / 2;
    const kx = 15 * 0.55 * Math.cos(0.42) * u,
      ky = -15 * 0.55 * Math.sin(0.42) * u,
      gx = cl(cxm - (10 * u + kx) * 0.54, A.x0 + u * 2.5, A.x1 - 10 * u - kx - u * 1.4) - dp * S * 0.05;
    const pt = (X, Y, t) => [gx + X * u + kx * t, gy - Y * u + ky * t];
    c.lineCap = 'round';
    c.lineJoin = 'round';

    // the cove beyond: far wooded shore, delicate conifer treeline silhouette, glassy water & cyan twilight ripples
    const ShL = new Path2D(),
      TrL = new Path2D(),
      Wt = new Path2D(),
      Wc = new Path2D(),
      Rf = new Path2D();
    const wy = gy - u * 3.1,
      wx0 = gx + 9.2 * u + kx * 0.45,
      wx1 = A.x1 + S * 0.16,
      shore = (t) =>
        wy -
        u * (1.35 + 0.92 * Math.sin(t * 4.4 + 1.1) + 0.32 * Math.sin(t * 11 + 0.5)) -
        dp * S * 0.015;
    trace(ShL, 72, (t) => [wx0 - u * 3 + (wx1 - wx0 + u * 3) * t, shore(t)], ok, 0);
    for (let j = 0; j < 28; j++) {
      const t = (j + 0.3 + R(j, 31) * 0.5) / 28,
        x = wx0 - u * 2 + (wx1 - wx0 + u * 2) * t,
        yb = shore(t),
        hh = u * (0.9 + R(j, 32) * 1.7);
      pl(
        TrL,
        [
          [x - hh * 0.23, yb],
          [x - hh * 0.1, yb - hh * 0.48],
          [x, yb - hh],
          [x + hh * 0.11, yb - hh * 0.46],
          [x + hh * 0.25, yb],
        ],
        ok,
        3,
      );
      if (t > 0.22 && j % 2 === 0) {
        seg(Rf, x, yb + u * 0.25, x + Math.sin(p * 1.5 + j) * u * 0.12, yb + hh * 0.52, ok, 0, 3);
      }
    }
    for (let k = 0; k < 18; k++) {
      const f = k / 17,
        y = wy + u * (0.42 + f * f * 5.2),
        x0 = wx0 + u * (2.6 - f * 3.8) + R(k, 3) * u * 2.2,
        x1 = wx1 - R(k, 4) * u * 2.4,
        sh = Math.sin(p * 2.4 + k * 0.9) * u * 0.65;
      if (y > gy + S * 0.24) break;
      for (let s = x0, m = 0; s < x1; m++) {
        const l = u * (1.2 + R(k, m + 7) * 2.8);
        const P = k >= 2 && k <= 10 && (k + m) % 5 === 0 ? Wc : Wt;
        seg(P, s + sh, y, Math.min(x1, s + l) + sh, y, ok, 0, 6);
        s += l + u * (1.5 + R(k, m + 40) * 3.4);
      }
    }
    c.globalAlpha = ga * 0.72;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.stroke(ShL);
    c.globalAlpha = ga * 0.5;
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.48;
    c.stroke(TrL);
    c.globalAlpha = ga * 0.26;
    c.stroke(Rf);
    c.globalAlpha = ga * 0.45;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.44;
    c.stroke(Wt);
    c.globalAlpha = ga * 0.8;
    c.strokeStyle = acc2;
    c.lineWidth = lw * 0.62;
    c.stroke(Wc);

    // back pine grove framing the cabin roof & sloping gracefully down toward the cove
    [
      [-2.0, 18.2, 2, -0.02],
      [2.8, 22.0, 3, 0.01],
      [7.8, 19.5, 4, 0.02],
      [12.6, 17.5, 5, 0.03],
      [15.8, 13.8, 6, 0.01],
      [18.6, 11.2, 7, 0.04],
    ].forEach(([X, Hf, s, ln]) => {
      const q = pt(X, 0, 0.88 + (s % 3) * 0.08);
      wpine(
        c,
        O,
        q[0] - dp * S * 0.025,
        q[1] + u * 0.35,
        Hf * u,
        s + 40,
        sm(a * 2 - R(s, 7) * 0.55),
        ga * 0.56,
        0.8,
        ln,
      );
    });

    // the house: 10 x 15 ft, 8 ft posts, shingled gable, fieldstone footing, rear brick chimney
    const cg = sm(a * 1.7 - 0.15),
      lift = (1 - cg) * u * 1.8;
    if (cg < 0.02) {
      c.globalAlpha = 1;
      return;
    }
    const Q = (X, Y, t) => {
      const q = pt(X, Y, t);
      return [q[0], q[1] + lift];
    };
    const F0 = Q(0, 0, 0),
      F1 = Q(10, 0, 0),
      F2 = Q(10, 8, 0),
      F3 = Q(0, 8, 0),
      FA = Q(5, 12.2, 0),
      E2 = Q(10.65, 7.62, 0),
      E3 = Q(-0.65, 7.62, 0),
      E2b = Q(10.65, 7.25, 0),
      E3b = Q(-0.65, 7.25, 0),
      FAb = Q(5, 11.75, 0),
      B1 = Q(10, 0, 1),
      B2 = Q(10, 8, 1),
      BA = Q(5, 12.2, 1),
      EB = Q(10.65, 7.62, 1),
      EBb = Q(10.65, 7.25, 1);

    const front = [F0, F1, F2, FA, F3],
      side = [F1, B1, B2, F2],
      roof = [FA, BA, EB, E2],
      fasciaSide = [E2, EB, EBb, E2b],
      fasciaRakeL = [E3, FA, FAb, E3b],
      fasciaRakeR = [FA, E2, E2b, FAb];

    const chx0 = BA[0] - u * 0.92,
      chx1 = BA[0] + u * 0.62,
      chy0 = BA[1] + u * 1.15,
      chy1 = BA[1] - u * 2.95,
      chs = u * 0.56,
      chd = chs * 0.42;
    const chimFront = [
        [chx0, chy0],
        [chx0, chy1],
        [chx1, chy1],
        [chx1, chy0 + u * 0.2],
      ],
      chimSide = [
        [chx1, chy1],
        [chx1 + chs, chy1 - chd],
        [chx1 + chs, chy0 + u * 0.52],
        [chx1, chy0 + u * 0.2],
      ],
      chimCap = [
        [chx0 - u * 0.14, chy1],
        [chx0 - u * 0.14, chy1 - u * 0.48],
        [chx1 + u * 0.12, chy1 - u * 0.48],
        [chx1 + chs + u * 0.14, chy1 - chd - u * 0.48],
        [chx1 + chs + u * 0.14, chy1 - chd],
        [chx1 + u * 0.12, chy1],
      ],
      chimTop = [
        [chx0 - u * 0.14, chy1 - u * 0.48],
        [chx0 + chs - u * 0.14, chy1 - chd - u * 0.48],
        [chx1 + chs + u * 0.14, chy1 - chd - u * 0.48],
        [chx1 + u * 0.12, chy1 - u * 0.48],
      ];

    c.globalAlpha = cg;
    for (const P of [front, side, roof, fasciaSide, fasciaRakeL, fasciaRakeR, chimFront, chimSide, chimCap, chimTop])
      fillP(c, P, paper);
    c.globalAlpha = cg * 0.055;
    fillP(c, side, ink2);
    c.globalAlpha = cg;

    const H = new Path2D(),
      M = new Path2D(),
      T = new Path2D(),
      Gl = new Path2D(),
      Br = new Path2D(),
      fnd = new Path2D();

    // fieldstone foundation plinth beneath sill beams
    for (let i = 0; i < 6; i++) {
      const xa = i * (10 / 6),
        xb = (i + 1) * (10 / 6);
      if (xa >= 3.3 && xb <= 6.7) continue;
      const q0 = Q(xa, 0, 0),
        q1 = Q(xb, 0, 0),
        q2 = Q(xb, -0.52, 0),
        q3 = Q(xa, -0.52, 0);
      pc(fnd, [q0, q1, q2, q3], ok, 3);
      seg(T, q3[0] + 1, q3[1] - u * 0.16, q1[0] - 1, q1[1] + u * 0.2, ok, 0, 3);
    }
    for (let i = 0; i < 7; i++) {
      const ta = i / 7,
        tb = (i + 1) / 7,
        q0 = Q(10, 0, ta),
        q1 = Q(10, 0, tb),
        q2 = Q(10, -0.52, tb),
        q3 = Q(10, -0.52, ta);
      pc(fnd, [q0, q1, q2, q3], ok, 3);
      hatch(T, [q0, q1, q2, q3], 0.9, u * 0.28, ok, 3);
    }

    // primary contours, overhang fascia, ridge cap & corner trim
    pc(H, front, ok, 4);
    pc(H, side, ok, 4);
    pl(H, [E3, FA, E2], ok, 4);
    pc(H, roof, ok, 4);
    pc(M, fasciaSide, ok, 4);
    pc(M, fasciaRakeL, ok, 4);
    pc(M, fasciaRakeR, ok, 4);
    pl(M, [Q(5, 12.35, 0), Q(5, 12.35, 1)], ok, 4);
    for (const [X, t] of [
      [0.35, 0],
      [9.65, 0],
    ]) {
      const a1 = Q(X, 0, t),
        a2 = Q(X, 8, t);
      seg(M, a1[0], a1[1], a2[0], a2[1], ok, 0, 4);
    }
    seg(M, Q(10, 0, 0.03)[0], Q(10, 0, 0.03)[1], Q(10, 8, 0.03)[0], Q(10, 8, 0.03)[1], ok, 0, 4);
    seg(M, Q(10, 0, 0.97)[0], Q(10, 0, 0.97)[1], Q(10, 8, 0.97)[0], Q(10, 8, 0.97)[1], ok, 0, 4);

    // sun-lit front gable cedar shingles (airier spacing so it reads warmly against the shaded side)
    for (let Y = 0.68; Y < 11.7; Y += 0.68) {
      const xl = Y < 8 ? 0.35 : ((Y - 8) / 4.2) * 5 + 0.15,
        xr = Y < 8 ? 9.65 : 9.85 - ((Y - 8) / 4.2) * 5;
      if (xr - xl < 0.5) break;
      const row = Math.round(Y / 0.68);
      if (Y < 6.72) {
        const a1 = Q(xl, Y, 0),
          a2 = Q(3.36, Y, 0),
          b1 = Q(6.64, Y, 0),
          b2 = Q(xr, Y, 0);
        seg(T, a1[0], a1[1], a2[0], a2[1], ok, 0, 5);
        seg(T, b1[0], b1[1], b2[0], b2[1], ok, 0, 5);
      } else {
        const a1 = Q(xl, Y, 0),
          a2 = Q(xr, Y, 0);
        seg(T, a1[0], a1[1], a2[0], a2[1], ok, 0, 5);
      }
      for (let X = xl + 0.5 + R(row, 5) * 0.7, j = 0; X < xr - 0.3; j++) {
        if (Y < 6.72 && X > 3.25 && X < 6.75) {
          X += 1.0;
          continue;
        }
        const b = Q(X, Y, 0);
        if (R(row, j + 9) < 0.36) seg(T, b[0], b[1], b[0], b[1] + u * 0.48, ok, 0, 3);
        X += 0.95 + R(row, j + 30) * 0.95;
      }
    }
    // shaded 15-ft side wall clapboard/shingle courses
    for (let Y = 0.52; Y < 7.8; Y += 0.52) {
      const a1 = Q(10, Y, 0.03),
        a2 = Q(10, Y, 0.97);
      if (Y > 2.25 && Y < 6.75) {
        const wl = Q(10, Y, 0.32),
          wr = Q(10, Y, 0.68);
        seg(T, a1[0], a1[1], wl[0], wl[1], ok, 0, 5);
        seg(T, wr[0], wr[1], a2[0], a2[1], ok, 0, 5);
      } else seg(T, a1[0], a1[1], a2[0], a2[1], ok, 0, 5);
      const row = Math.round(Y / 0.52);
      for (let t = (0.6 + R(row, 6)) / 15, j = 0; t < 0.95; j++) {
        if (Y > 2.2 && Y < 6.75 && t > 0.3 && t < 0.7) {
          t += 0.14;
          continue;
        }
        const b = Q(10, Y, t);
        if (R(row, j + 50) < 0.42) seg(T, b[0], b[1], b[0], b[1] + u * 0.44, ok, 0, 3);
        t += (0.95 + R(row, j + 70) * 0.9) / 15;
      }
    }
    // crisp diagonal cast shadows under the eave overhang and front gable rakes
    hatch(T, [Q(10, 7.62, 0.03), Q(10, 7.62, 0.97), Q(10, 6.72, 0.97), Q(10, 6.72, 0.03)], 0.55, u * 0.28, ok, 4);
    hatch(T, [Q(0.35, 8, 0), Q(5, 11.75, 0), Q(5, 11.15, 0), Q(0.35, 7.4, 0)], -0.45, u * 0.34, ok, 4);
    hatch(T, [Q(5, 11.75, 0), Q(9.65, 8, 0), Q(9.65, 7.4, 0), Q(5, 11.15, 0)], 0.45, u * 0.34, ok, 4);

    // staggered cedar roof shingle courses
    for (let f = 0.11; f < 0.99; f += 0.11) {
      const a1 = [FA[0] + (E2[0] - FA[0]) * f, FA[1] + (E2[1] - FA[1]) * f];
      seg(T, a1[0], a1[1], a1[0] + kx, a1[1] + ky, ok, 0, 5);
      const rIdx = Math.round(f / 0.11);
      for (let t = (rIdx % 2) * 0.035 + 0.03; t < 0.98; t += 0.075 + R(rIdx, Math.round(t * 20)) * 0.03) {
        seg(
          T,
          a1[0] + kx * t,
          a1[1] + ky * t,
          a1[0] + kx * t + (E2[0] - FA[0]) * 0.105,
          a1[1] + ky * t + (E2[1] - FA[1]) * 0.105,
          ok,
          0,
          3,
        );
      }
    }

    // plank door at the gable end: casing, lintel, planks, forged hinges, latch & fieldstone doorstep
    const dOut = [Q(3.38, 0, 0), Q(3.38, 6.72, 0), Q(6.62, 6.72, 0), Q(6.62, 0, 0)],
      dIn = [Q(3.68, 0, 0), Q(3.68, 6.45, 0), Q(6.32, 6.45, 0), Q(6.32, 0, 0)],
      dLin = [Q(3.22, 6.72, 0), Q(3.22, 7.05, 0), Q(6.78, 7.05, 0), Q(6.78, 6.72, 0)];
    fillP(c, dOut, paper);
    fillP(c, dLin, paper);
    pc(M, dOut, ok, 4);
    pc(M, dIn, ok, 4);
    pc(M, dLin, ok, 4);
    for (let X = 4.21; X < 6.2; X += 0.53) {
      const a1 = Q(X, 0.08, 0),
        a2 = Q(X, 6.38, 0);
      seg(T, a1[0], a1[1], a2[0], a2[1], ok, 0, 4);
    }
    for (const Y of [1.45, 5.1]) {
      const h1 = Q(3.68, Y, 0),
        h2 = Q(4.48, Y, 0);
      seg(H, h1[0], h1[1], h2[0], h2[1], ok, 0, 3);
    }
    {
      const kn = Q(5.86, 3.15, 0);
      dot(H, kn[0], kn[1], u * 0.13, ok);
    }
    const step = [Q(3.1, -0.04, 0), Q(6.9, -0.04, 0), Q(7.1, -0.58, 0), Q(2.9, -0.58, 0)];
    fillP(c, step, paper);
    pc(fnd, step, ok, 3);

    // large 6-over-6 side window with casing, lintel, projecting sill, sash rail & cyan twilight glass glints
    const wOut = [Q(10, 2.38, 0.33), Q(10, 6.55, 0.33), Q(10, 6.55, 0.67), Q(10, 2.38, 0.67)],
      wIn = [Q(10, 2.64, 0.365), Q(10, 6.3, 0.365), Q(10, 6.3, 0.635), Q(10, 2.64, 0.635)],
      wSill = [Q(10, 2.15, 0.31), Q(10, 2.4, 0.31), Q(10, 2.4, 0.69), Q(10, 2.15, 0.69)],
      wLin = [Q(10, 6.55, 0.31), Q(10, 6.82, 0.31), Q(10, 6.82, 0.69), Q(10, 6.55, 0.69)];
    fillP(c, wOut, paper);
    fillP(c, wSill, paper);
    fillP(c, wLin, paper);
    pc(M, wOut, ok, 4);
    pc(M, wIn, ok, 4);
    pc(M, wSill, ok, 4);
    pc(M, wLin, ok, 4);
    for (const t of [0.455, 0.545]) {
      const a1 = Q(10, 2.64, t),
        a2 = Q(10, 6.3, t);
      seg(T, a1[0], a1[1], a2[0], a2[1], ok, 0, 4);
    }
    for (const Y of [3.86, 4.47, 5.08]) {
      const a1 = Q(10, Y, 0.365),
        a2 = Q(10, Y, 0.635);
      seg(Y == 4.47 ? M : T, a1[0], a1[1], a2[0], a2[1], ok, 0, 4);
    }
    seg(Gl, Q(10, 5.95, 0.39)[0], Q(10, 5.95, 0.39)[1], Q(10, 4.82, 0.51)[0], Q(10, 4.82, 0.51)[1], ok, 0, 3);
    seg(Gl, Q(10, 5.88, 0.52)[0], Q(10, 5.88, 0.52)[1], Q(10, 5.2, 0.61)[0], Q(10, 5.2, 0.61)[1], ok, 0, 3);
    seg(Gl, Q(10, 3.65, 0.41)[0], Q(10, 3.65, 0.41)[1], Q(10, 2.95, 0.49)[0], Q(10, 2.95, 0.49)[1], ok, 0, 3);

    // brick chimney: crisp running-bond pink brick courses, corbelled cap & recessed flue
    pc(H, chimFront, ok, 4);
    pc(H, chimSide, ok, 4);
    pc(H, chimCap, ok, 4);
    pc(M, chimTop, ok, 4);
    // flue inset polygon strictly interpolated inside chimTop so it sits centered on the cap
    const flLerp = (u0, v0) => [
      chimTop[0][0] * (1 - u0) * (1 - v0) +
        chimTop[3][0] * u0 * (1 - v0) +
        chimTop[1][0] * (1 - u0) * v0 +
        chimTop[2][0] * u0 * v0,
      chimTop[0][1] * (1 - u0) * (1 - v0) +
        chimTop[3][1] * u0 * (1 - v0) +
        chimTop[1][1] * (1 - u0) * v0 +
        chimTop[2][1] * u0 * v0,
    ];
    pc(M, [flLerp(0.22, 0.24), flLerp(0.78, 0.24), flLerp(0.78, 0.78), flLerp(0.22, 0.78)], ok, 3);
    for (let y = chy1 + u * 0.44, k = 0; y < chy0 - u * 0.08; y += u * 0.44, k++) {
      seg(Br, chx0, y, chx1, y, ok, 0, 4);
      for (let x = chx0 + (k % 2 ? u * 0.28 : u * 0.56); x < chx1 - u * 0.12; x += u * 0.56)
        seg(Br, x, y, x, y - u * 0.44, ok, 0, 3);
    }
    hatch(T, chimSide, 0.9, u * 0.34, ok, 3);
    seg(Br, chx0 - u * 0.14, chy1 - u * 0.24, chx1 + u * 0.12, chy1 - u * 0.24, ok, 0, 3);

    c.globalAlpha = cg;
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.45;
    c.stroke(H);
    c.lineWidth = lw * 0.92;
    c.stroke(M);
    c.lineWidth = lw * 0.72;
    c.stroke(fnd);
    c.globalAlpha = cg * 0.62;
    c.lineWidth = lw * 0.42;
    c.stroke(T);
    c.globalAlpha = cg * 0.85;
    c.strokeStyle = acc2;
    c.lineWidth = lw * 0.65;
    c.stroke(Gl);
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.68;
    c.globalAlpha = cg * 0.92;
    c.stroke(Br);

    // three graceful curling lavender smoke wisps drifting upward with scroll p
    const sg = sm(a * 2 - 0.85);
    if (sg > 0.02) {
      const sx = (chx0 + chx1 + chs * 0.4) / 2,
        sy = chy1 - u * 0.62;
      [0.65, 0.44, 0.26].forEach((al, k) => {
        const Sm = new Path2D();
        trace(
          Sm,
          44,
          (t) => {
            const tt = t * sg;
            return [
              sx +
                tt * u * (5.8 + k * 1.4) +
                Math.sin(tt * (7.5 - k * 0.8) + p * 2.1 + k * 1.6) * u * (0.28 + tt * (1.05 + k * 0.3)),
              sy - tt * u * (7.2 - k * 0.4) - k * u * 0.35 + Math.cos(tt * 5.8 + p * 1.5 + k) * u * 0.22,
            ];
          },
          ok,
          0,
        );
        c.globalAlpha = sg * al;
        c.strokeStyle = k === 0 ? ink2 : ink;
        c.lineWidth = lw * (0.8 - k * 0.18);
        c.stroke(Sm);
      });
    }

    // ground plane, stepping path to door, curated lakeside tufts & framing foreground pine
    const G = new Path2D(),
      Gr = new Path2D();
    seg(G, A.x0 - u * 4.5, gy + lift * 0.15, wx0 - u * 1.5, gy, ok, 0, 6);
    const dm = Q(5, -0.55, 0);
    cc(
      G,
      dm[0] - u * 1.45,
      dm[1],
      dm[0] - u * 1.7,
      dm[1] + u * 1.4,
      dm[0] - u * 2.4,
      dm[1] + u * 2.3,
      dm[0] - u * 3.1,
      dm[1] + u * 3.4,
      ok,
      12,
    );
    cc(
      G,
      dm[0] + u * 1.45,
      dm[1],
      dm[0] + u * 1.2,
      dm[1] + u * 1.4,
      dm[0] + u * 0.6,
      dm[1] + u * 2.3,
      dm[0] + u * 0.15,
      dm[1] + u * 3.4,
      ok,
      12,
    );
    const tufts = [
      [gx - u * 6.4, gy + u * 0.8],
      [gx - u * 5.1, gy + u * 0.9],
      [gx - u * 3.2, gy + u * 0.4],
      [gx - u * 1.0, gy + u * 0.55],
      [F1[0] + u * 1.4, gy + u * 0.15],
      [B1[0] + u * 0.8, B1[1] + u * 0.45],
      [B1[0] + u * 2.4, B1[1] + u * 0.8],
      [wx0 + u * 1.5, wy + u * 2.1],
      [wx0 + u * 3.8, wy + u * 2.35],
    ];
    tufts.forEach(([tx, ty], ti) => {
      for (let j = 0; j < 5; j++) {
        const lean = (j - 2) * u * 0.24 + Math.sin(p * 1.8 + ti + j) * u * 0.08,
          hh = u * (0.45 + R(ti, j + 10) * 0.58);
        qc(Gr, tx + (j - 2) * u * 0.12, ty, tx + lean * 0.5, ty - hh * 0.65, tx + lean, ty - hh, ok, 6);
      }
    });
    ell(G, dm[0] - u * 3.1, dm[1] + u * 1.85, u * 0.48, u * 0.24, ok, 0.1);
    c.globalAlpha = cg * 0.82;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.62;
    c.stroke(G);
    c.globalAlpha = cg * 0.65;
    c.lineWidth = lw * 0.46;
    c.stroke(Gr);

    // foreground white pine framing the LEFT margin clearly without blocking the gable or 8 FT dim
    wpine(c, O, gx - u * 5.8 - dp * S * 0.09, gy + u * 1.15, 25.5 * u, 71, sm(a * 2 - 0.25), cg, 1.08, -0.045);

    // measured-drawing architectural dimensions with extension lines & 45° tick slashes
    const dg = sm(a * 2.2 - 1.05);
    if (dg > 0.02) {
      c.globalAlpha = dg;
      const Dm = new Path2D(),
        Ex = new Path2D(),
        tk = u * 0.36,
        y0 = gy + u * 1.75;
      const dim = (x1, y1, x2, y2) => {
        const ex = x1 + (x2 - x1) * dg,
          ey = y1 + (y2 - y1) * dg;
        seg(Dm, x1, y1, ex, ey, ok, 0, 4);
        seg(Dm, x1 - tk * 0.7, y1 + tk * 0.7, x1 + tk * 0.7, y1 - tk * 0.7, ok, 0, 3);
        if (dg > 0.96) seg(Dm, x2 - tk * 0.7, y2 + tk * 0.7, x2 + tk * 0.7, y2 - tk * 0.7, ok, 0, 3);
      };
      seg(Ex, F0[0], F0[1] + u * 0.75, F0[0], y0 + u * 0.35, ok, 0, 3);
      seg(Ex, F1[0], F1[1] + u * 0.75, F1[0], y0 + u * 0.35, ok, 0, 3);
      const sx1 = F1[0] + u * 0.5,
        sy1 = y0 - u * 0.1,
        sx2 = sx1 + kx,
        sy2 = sy1 + ky;
      seg(Ex, F1[0] + u * 0.2, F1[1] + u * 0.55, sx1 + u * 0.2, sy1 + u * 0.25, ok, 0, 3);
      seg(Ex, B1[0] + u * 0.2, B1[1] + u * 0.55, sx2 + u * 0.2, sy2 + u * 0.25, ok, 0, 3);
      const vx = F0[0] - u * 1.45;
      seg(Ex, F0[0] - u * 0.35, F0[1], vx - u * 0.32, F0[1], ok, 0, 3);
      seg(Ex, F3[0] - u * 0.35, F3[1], vx - u * 0.32, F3[1], ok, 0, 3);
      dim(F0[0], y0, F1[0], y0);
      dim(sx1, sy1, sx2, sy2);
      dim(vx, F0[1], vx, F3[1]);

      c.strokeStyle = acc;
      c.globalAlpha = dg * 0.52;
      c.lineWidth = lw * 0.48;
      c.stroke(Ex);
      c.globalAlpha = dg;
      c.lineWidth = lw * 0.78;
      c.stroke(Dm);
      const fs = Math.max(8, u * 0.94);
      lab(c, O, '10 FT', (F0[0] + F1[0]) / 2, y0 + fs * 1.32, fs, 'center', acc);
      lab(c, O, '15 FT', (sx1 + sx2) / 2 + u * 1.15, (sy1 + sy2) / 2 + fs * 1.35, fs, 'left', acc);
      lab(c, O, '8 FT', vx - u * 0.55, (F0[1] + F3[1]) / 2 + fs * 0.35, fs, 'right', acc);
      const capY = y0 + fs * 3.1,
        capX = (F0[0] + F1[0] + kx * 0.7) / 2;
      const Ru = new Path2D();
      seg(Ru, capX - fs * 8.6, capY - fs * 0.28, capX - fs * 6.9, capY - fs * 0.28, ok, 0, 3);
      seg(Ru, capX + fs * 6.9, capY - fs * 0.28, capX + fs * 8.6, capY - fs * 0.28, ok, 0, 3);
      c.strokeStyle = ink2;
      c.globalAlpha = dg * 0.48;
      c.lineWidth = lw * 0.48;
      c.stroke(Ru);
      c.globalAlpha = dg;
      lab(c, O, 'COST OF MATERIALS $28.12½', capX, capY, fs * 0.84, 'center', ink2);
    }
    c.globalAlpha = 1;
  }

  /* ================= WHITMAN ================= */
  function book(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper, sc } = O,
      acc2 = O.acc2 || ink2;
    if (a < 0.01) return;
    const dp = p - O.i,
      lw = Math.max(0.5, 0.75 * sc),
      A = area(O),
      ga = sm(a * 1.7);
    const bw = Math.min(S * 1.3, (A.x1 - A.x0) * 0.55, w * 0.26),
      bh = (bw * 11.125) / 8.125,
      gy = cy + S * 0.95,
      bx = cl((A.x0 + A.x1) / 2, A.x0 + bw * 0.6, A.x1 - bw * 0.7),
      rise = (1 - sm(a * 1.5)) * S * 0.35;
    const rot = -0.05 + dp * 0.035,
      cr = Math.cos(rot),
      sr = Math.sin(rot),
      ax = bx,
      ay = gy + rise;
    const B = (x, y) => [ax + x * cr - y * sr, ay + x * sr + y * cr];
    c.lineCap = 'round';
    c.lineJoin = 'round';

    const E = new Path2D(),
      M = new Path2D(),
      Cl = new Path2D(),
      Bl = new Path2D(),
      Bd = new Path2D(),
      Cy = new Path2D(),
      G = new Path2D(),
      Gb = new Path2D(),
      GT = new Path2D();

    const th = bw * 0.088,
      tx = th * 0.92,
      ty = -th * 0.44,
      sq = bw * 0.018; // board overhang ("squares")
    const sp = bw * 0.115; // rounded spine width

    // rounded spine crown profile, overhanging front cover, inset gilt page block & curved top edge
    const cov = [B(-bw / 2, 0), B(bw / 2, 0), B(bw / 2, -bh), B(-bw / 2, -bh)];
    const spineBack = cpts(
      B(-bw / 2, 0)[0],
      B(-bw / 2, 0)[1],
      B(-bw / 2 - bw * 0.022, -bh * 0.06)[0],
      B(-bw / 2 - bw * 0.022, -bh * 0.06)[1],
      B(-bw / 2 - bw * 0.022, -bh * 0.94)[0],
      B(-bw / 2 - bw * 0.022, -bh * 0.94)[1],
      B(-bw / 2, -bh)[0],
      B(-bw / 2, -bh)[1],
      16,
    );
    const covSil = [
      B(-bw / 2, 0),
      B(bw / 2, 0),
      B(bw / 2, -bh),
      B(-bw / 2, -bh),
      ...spineBack.slice(1).reverse(),
    ];
    const pages = [
      B(bw / 2 - sq * 0.4, -bh * 0.02),
      B(bw / 2 + tx - sq * 0.6, -bh * 0.02 + ty * 0.85),
      B(bw / 2 + tx - sq * 0.6, -bh + sq * 0.9 + ty * 0.85),
      B(bw / 2 - sq * 0.4, -bh + sq * 0.9),
    ];
    const backLip = [
      B(bw / 2, 0),
      B(bw / 2 + tx, ty),
      B(bw / 2 + tx, -bh + ty),
      B(bw / 2, -bh),
    ];
    const top = [
      B(-bw / 2 + sq * 0.8, -bh + sq * 0.7),
      B(bw / 2 - sq * 0.4, -bh + sq * 0.7),
      B(bw / 2 + tx - sq * 0.6, -bh + sq * 0.7 + ty * 0.85),
      B(-bw / 2 + tx + sq * 0.4, -bh + sq * 0.7 + ty * 0.85),
    ];
    const topLip = [B(-bw / 2, -bh), B(bw / 2, -bh), B(bw / 2 + tx, -bh + ty), B(-bw / 2 + tx, -bh + ty)];

    // grounded cast shadow extending subtly right of the resting book foot
    const shPoly = [
      B(bw / 2, 0),
      B(bw / 2 + tx, ty),
      [bx + bw * 0.92, gy + 2],
      [bx + bw * 0.44, gy + 4],
    ];
    c.globalAlpha = ga * 0.36;
    const ShG = new Path2D();
    hatch(ShG, shPoly, 0.08, Math.max(2.2, bw * 0.026), ok, 4);
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.45;
    c.stroke(ShG);

    // mask interior forms cleanly
    c.globalAlpha = ga;
    for (const P of [backLip, topLip, pages, top, covSil]) fillP(c, P, paper);
    // subtle atmospheric sheen on cover board
    c.globalAlpha = ga * 0.07;
    fillP(c, cov, ink);
    c.globalAlpha = ga;

    // bold outer silhouette + gently rounded spine edge + crisp internal cover/board edges
    pc(E, cov, ok, 4);
    pl(E, spineBack, ok, 4);
    pl(E, [B(bw / 2, 0), B(bw / 2 + tx, ty), B(bw / 2 + tx, -bh + ty), B(-bw / 2 + tx, -bh + ty), B(-bw / 2, -bh)], ok, 4);
    pl(M, [B(bw / 2, -bh), B(bw / 2 + tx, -bh + ty)], ok, 4);
    pc(M, pages, ok, 4);
    // delicate headband crescent at the top of the spine
    const hb0 = B(-bw / 2 + sp * 0.08, -bh + sq * 0.4),
      hb1 = B(-bw / 2 + sp * 0.85, -bh + sq * 0.4 + ty * 0.45);
    qc(M, hb0[0], hb0[1], (hb0[0] + hb1[0]) / 2 - bw * 0.01, (hb0[1] + hb1[1]) / 2 - bw * 0.02, hb1[0], hb1[1], ok, 8);

    // stacked gilt page edges with subtle scroll-driven pink sheen along fore-edge & top
    for (let k = 1; k < 8; k++) {
      const f = k / 8,
        a1 = [pages[0][0] + (pages[1][0] - pages[0][0]) * f, pages[0][1] + (pages[1][1] - pages[0][1]) * f],
        a2 = [pages[3][0] + (pages[2][0] - pages[3][0]) * f, pages[3][1] + (pages[2][1] - pages[3][1]) * f];
      seg(k % 2 === 0 ? GT : M, a1[0], a1[1], a2[0], a2[1], ok, 0, 5);
    }
    for (let k = 1; k < 5; k++) {
      const f = k / 5,
        t1 = [top[0][0] + (top[3][0] - top[0][0]) * f, top[0][1] + (top[3][1] - top[0][1]) * f],
        t2 = [top[1][0] + (top[2][0] - top[1][0]) * f, top[1][1] + (top[2][1] - top[1][1]) * f];
      seg(k === 2 ? GT : M, t1[0], t1[1], t2[0], t2[1], ok, 0, 5);
    }

    // rounded spine with French hinge groove & raised bands
    pl(E, [B(-bw / 2 + sp, 0), B(-bw / 2 + sp, -bh)], ok, 5);
    pl(M, [B(-bw / 2 + sp * 1.12, 0), B(-bw / 2 + sp * 1.12, -bh)], ok, 5);
    for (let k = 0; k < 7; k++) {
      // variable spacing simulates rounded spine curvature (tighter left, open highlight crest)
      const f = Math.pow(k / 6, 1.35) * 0.92;
      const sx = -bw / 2 + sp * f;
      pl(Cl, [B(sx, -bh * 0.01), B(sx, -bh * 0.99)], ok, 5);
    }
    for (const f of [0.11, 0.135, 0.865, 0.89]) {
      pl(E, [B(-bw / 2, -bh * f), B(-bw / 2 + sp, -bh * f)], ok, 3);
    }
    // SELECTIVE diagonal etched cloth grain: shadow corner & groove only (keeps title pool quiet & legible!)
    hatch(
      Cl,
      [B(-bw / 2 + sp * 1.14, 0), B(bw / 2, 0), B(bw / 2, -bh * 0.24), B(-bw / 2 + sp * 1.14, -bh * 0.06)],
      0.82,
      Math.max(2.6, bw * 0.025),
      ok,
      5,
    );
    hatch(
      Cl,
      [B(bw / 2 - bw * 0.14, -bh * 0.22), B(bw / 2, -bh * 0.22), B(bw / 2, -bh * 0.98), B(bw / 2 - bw * 0.04, -bh * 0.98)],
      0.82,
      Math.max(2.8, bw * 0.027),
      ok,
      5,
    );
    hatch(
      Cl,
      [B(-bw / 2 + sp * 1.14, 0), B(-bw / 2 + sp * 1.7, 0), B(-bw / 2 + sp * 1.7, -bh), B(-bw / 2 + sp * 1.14, -bh)],
      -0.82,
      Math.max(2.8, bw * 0.028),
      ok,
      5,
    );

    // blind-stamped Victorian double frame with delicate scalloped corner brackets & dot filigree
    const fx0 = -bw / 2 + sp + bw * 0.055,
      fx1 = bw / 2 - bw * 0.055,
      fy0 = -bh * 0.045,
      fy1 = -bh * 0.955,
      mx = (fx0 + fx1) / 2,
      crn = bw * 0.042;
    const framePts = (ins) => {
      const x0 = fx0 + ins,
        x1 = fx1 - ins,
        y0 = fy0 - ins,
        y1 = fy1 + ins,
        r = Math.max(2, crn - ins * 0.4);
      return [
        B(x0 + r, y0),
        B(x1 - r, y0),
        B(x1, y0 - r),
        B(x1, y1 + r),
        B(x1 - r, y1),
        B(x0 + r, y1),
        B(x0, y1 + r),
        B(x0, y0 - r),
      ];
    };
    pc(Bl, framePts(0), ok, 4);
    pc(Bd, framePts(bw * 0.026), ok, 4);
    // corner trefoil curls inside outer frame
    for (const [cx0, cy0, sx, sy] of [
      [fx0, fy0, 1, -1],
      [fx1, fy0, -1, -1],
      [fx1, fy1, -1, 1],
      [fx0, fy1, 1, 1],
    ]) {
      const q = B(cx0 + sx * bw * 0.024, cy0 + sy * bw * 0.024);
      circ(Bl, q[0], q[1], bw * 0.011, ok);
    }

    // blind-stamped 1855 botanical floral tooling: upper S-curved garlands & central flowering stem below
    const rosette = (x, y, r, accentDew = false) => {
      for (let k = 0; k < 5; k++) {
        const an = (k / 5) * TAU - PI / 2;
        const q = B(x + Math.cos(an) * r * 0.88, y + Math.sin(an) * r * 0.88);
        ell(Bl, q[0], q[1], r * 0.54, r * 0.3, ok, an + rot);
      }
      const c0 = B(x, y);
      circ(accentDew ? Cy : Bl, c0[0], c0[1], r * 0.22, ok);
    };
    const leaf = (x, y, ang, len, wid, path = Bl) => {
      const ca = Math.cos(ang),
        sa = Math.sin(ang),
        nx = -sa,
        ny = ca;
      const p0 = B(x, y),
        p1 = B(x + ca * len, y + sa * len),
        c1 = B(x + ca * len * 0.45 + nx * wid, y + sa * len * 0.45 + ny * wid),
        c2 = B(x + ca * len * 0.45 - nx * wid, y + sa * len * 0.45 - ny * wid);
      qc(path, p0[0], p0[1], c1[0], c1[1], p1[0], p1[1], ok, 10);
      qc(path, p0[0], p0[1], c2[0], c2[1], p1[0], p1[1], ok, 10);
      seg(path, p0[0], p0[1], p1[0], p1[1], ok, 0, 3);
    };

    const fg = sm(a * 2 - 0.45);
    if (fg > 0.02) {
      // upper symmetrical S-curved fern/acanthus garlands framing the gilt title
      for (const sd of [-1, 1]) {
        const yb = -bh * 0.89;
        const gPts = cpts(
          B(mx, yb)[0],
          B(mx, yb)[1],
          B(mx + sd * bw * 0.14, yb - bh * 0.028)[0],
          B(mx + sd * bw * 0.14, yb - bh * 0.028)[1],
          B(mx + sd * bw * 0.24, yb + bh * 0.025)[0],
          B(mx + sd * bw * 0.24, yb + bh * 0.025)[1],
          B(mx + sd * bw * 0.34, yb + bh * 0.008)[0],
          B(mx + sd * bw * 0.34, yb + bh * 0.008)[1],
          18,
        );
        pl(Bl, gPts, ok, 4);
        leaf(mx + sd * bw * 0.11, yb - bh * 0.012, sd < 0 ? PI + 0.38 : -0.38, bw * 0.056, bw * 0.017);
        leaf(mx + sd * bw * 0.21, yb + bh * 0.008, sd < 0 ? PI - 0.38 : 0.38, bw * 0.052, bw * 0.016);
        leaf(mx + sd * bw * 0.29, yb + bh * 0.012, sd < 0 ? PI + 0.55 : -0.55, bw * 0.044, bw * 0.014, Bd);
      }
      rosette(mx, -bh * 0.89, bw * 0.028, true);

      // lower flowing botanical stem (graceful S-curve rather than straight ruler)
      const stPts = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24,
          y = -bh * (0.49 - t * 0.36),
          x = mx + Math.sin(t * PI * 2.1) * bw * 0.018;
        stPts.push(B(x, y));
      }
      pl(Bl, stPts, ok, 4);
      for (let k = 0; k < 3; k++) {
        const t = (0.49 - (0.43 - k * 0.115)) / 0.36,
          y = -bh * (0.43 - k * 0.115),
          x = mx + Math.sin(t * PI * 2.1) * bw * 0.018;
        rosette(x, y, bw * (0.036 - k * 0.003), k === 1);
        for (const sd of [-1, 1]) {
          leaf(x, y + bh * 0.038, sd < 0 ? PI + 0.45 : -0.45, bw * (0.088 - k * 0.006), bw * 0.024);
          if (k === 0) leaf(x, y + bh * 0.048, sd < 0 ? PI + 0.95 : -0.95, bw * 0.048, bw * 0.013, Bd);
        }
      }
      // root base rosette ornament above bottom border
      rosette(mx, -bh * 0.1, bw * 0.044, true);
      for (const sd of [-1, 1]) {
        const s0 = B(mx, -bh * 0.105),
          s1 = B(mx + sd * bw * 0.18, -bh * 0.095),
          sc1 = B(mx + sd * bw * 0.09, -bh * 0.14);
        qc(Bd, s0[0], s0[1], sc1[0], sc1[1], s1[0], s1[1], ok, 10);
      }
    }

    c.strokeStyle = ink;
    c.lineWidth = lw * 1.42;
    c.stroke(E);
    c.lineWidth = lw * 0.85;
    c.stroke(M);
    c.globalAlpha = ga * 0.36;
    c.lineWidth = lw * 0.42;
    c.stroke(Cl);
    c.globalAlpha = ga * 0.88;
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.72;
    c.stroke(Bl);
    c.globalAlpha = ga * 0.52;
    c.lineWidth = lw * 0.46;
    c.stroke(Bd);
    c.globalAlpha = ga * 0.82;
    c.strokeStyle = acc2;
    c.lineWidth = lw * 0.62;
    c.stroke(Cy);
    c.globalAlpha = ga;
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.7;
    c.stroke(GT);

    // iconic gilt title "Leaves of Grass" with dark embossed halo + flowing calligraphic roots & leaves
    const tg = sm(a * 2 - 0.32),
      fs = bw * 0.192;
    if (tg > 0.02) {
      const lines = [
        ['Leaves', -bh * 0.72],
        ['of Grass', -bh * 0.72 + fs * 1.24],
      ];
      let visible = true;
      for (const [t, y] of lines) {
        const q = B(mx, y - fs * 0.35);
        if (!ok(q[0], q[1], fs * 1.6)) visible = false;
      }
      if (visible) {
        c.save();
        c.translate(ax, ay);
        c.rotate(rot);
        c.textAlign = 'center';
        c.textBaseline = 'alphabetic';
        c.font = `italic bold ${fs}px Georgia,serif`;
        // crisp embossed shadow offset behind gilt lettering
        c.fillStyle = paper;
        c.globalAlpha = tg * 0.88;
        for (const [t, y] of lines) c.fillText(t, mx + 1.4, y + 1.6);

        c.fillStyle = acc;
        c.globalAlpha = tg;
        const TT = new Path2D(),
          TD = new Path2D();
        lines.forEach(([t, y], li) => {
          c.fillText(t, mx, y);
          const tw = c.measureText(t).width,
            n = t.length;
          for (let k = 0; k < n; k++) {
            if (t[k] == ' ') continue;
            const x = mx - tw / 2 + (tw * (k + 0.5)) / n,
              sd = R(k, 81 + li) < 0.5 ? -1 : 1,
              s = fs,
              sw = Math.sin(p * 1.4 + k * 0.8 + li) * s * 0.022;
            // flowing calligraphic rootlets beneath select letters (curved cubic tendrils, not jagged zig-zags)
            if (R(k, 82 + li) < 0.62) {
              const rLen = s * (0.28 + R(k, 87 + li) * 0.18) * tg,
                ex = x + sd * s * 0.14 + sw,
                ey = y + s * 0.05 + rLen;
              TT.moveTo(x, y + s * 0.03);
              TT.bezierCurveTo(x - sd * s * 0.06, y + rLen * 0.38, ex + sd * s * 0.06, y + rLen * 0.72, ex, ey);
              if (R(k, 86 + li) < 0.55) {
                TT.moveTo(x + sw * 0.3, y + rLen * 0.45);
                TT.quadraticCurveTo(x + sd * s * 0.14, y + rLen * 0.58, x + sd * s * 0.18 + sw, y + rLen * 0.82);
              }
            }
            // graceful twin-arc pointed leaf blades sprouting from ascenders
            if (R(k, 85 + li) < 0.48) {
              const yt = y - s * 0.68,
                lx = x + sd * s * 0.15 + sw,
                ly = yt - s * 0.25 * tg,
                tx2 = lx + sd * s * 0.22,
                ty2 = ly - s * 0.02;
              TT.moveTo(x, yt);
              TT.quadraticCurveTo(x + sd * s * 0.02, yt - s * 0.18, lx, ly);
              TT.quadraticCurveTo(lx + sd * s * 0.12, ly - s * 0.1, tx2, ty2);
              TT.moveTo(lx, ly);
              TT.quadraticCurveTo(lx + sd * s * 0.1, ly + s * 0.09, tx2, ty2);
              // occasional tiny luminous cyan dew drop on a leaf tip
              if ((k + li) % 4 === 1) {
                TD.moveTo(tx2 + s * 0.035, ty2);
                TD.arc(tx2, ty2, s * 0.035, 0, TAU);
              }
            }
          }
        });
        c.strokeStyle = acc;
        c.lineWidth = Math.max(0.55, fs * 0.034);
        c.stroke(TT);
        c.fillStyle = acc2;
        c.globalAlpha = tg * 0.88;
        c.fill(TD);
        c.restore();
      }
    }

    // living layered meadow grass parting around the resting weight of the book
    const gg = sm(a * 2 - 0.2);
    if (gg > 0.02) {
      const N = Math.round(bw * 0.56);
      const CyG = new Path2D();
      for (let i = 0; i < N; i++) {
        const u = i / Math.max(1, N - 1),
          x = bx - bw * 1.16 + (u + (R(i, 91) - 0.5) * 0.03) * bw * 2.52,
          distC = Math.abs(x - bx) / (bw * 0.55);
        // keep foreground right beneath the book shorter so the book's resting foot reads cleanly
        const dip = distC < 0.92 ? 0.28 + 0.72 * distC : 1.0,
          hh = bw * (0.09 + 0.27 * R(i, 92)) * gg * dip,
          lean = (R(i, 93) - 0.42) * hh * 0.72 + Math.sin(p * 1.9 + i * 0.42) * hh * 0.09,
          roll = R(i, 94),
          P = roll < 0.1 ? GT : roll < 0.18 ? CyG : roll < 0.56 ? G : Gb;
        qc(P, x, gy + 2, x + lean * 0.35, gy - hh * 0.62, x + lean, gy + 2 - hh, ok, 8);
        // delicate nodding rye/grass seed head on tallest outer blades
        if (distC > 0.96 && hh > bw * 0.22 && i % 6 === 0) {
          const txp = x + lean,
            typ = gy + 2 - hh;
          qc(P, txp, typ, txp + lean * 0.28, typ - bw * 0.02, txp + lean * 0.4, typ + bw * 0.035, ok, 5);
        }
      }
      seg(G, bx - bw * 1.24, gy + 1, bx + bw * 1.42, gy + 1, ok, 0, 6);
      c.globalAlpha = ga * 0.48;
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.48;
      c.stroke(Gb);
      c.globalAlpha = ga * 0.9;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.62;
      c.stroke(G);
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.68;
      c.stroke(GT);
      c.strokeStyle = acc2;
      c.globalAlpha = ga * 0.8;
      c.lineWidth = lw * 0.6;
      c.stroke(CyG);
    }

    const lg = sm(a * 2.2 - 1.05);
    if (lg > 0.02) {
      c.globalAlpha = lg;
      const f = Math.max(8, bw * 0.07),
        cxL = bx + tx * 0.45,
        cyL = gy + f * 2.15;
      const Ru = new Path2D();
      seg(Ru, cxL - f * 9.8, cyL - f * 0.28, cxL - f * 8.1, cyL - f * 0.28, ok, 0, 3);
      seg(Ru, cxL + f * 8.1, cyL - f * 0.28, cxL + f * 9.8, cyL - f * 0.28, ok, 0, 3);
      c.strokeStyle = ink2;
      c.globalAlpha = lg * 0.46;
      c.lineWidth = lw * 0.48;
      c.stroke(Ru);
      c.globalAlpha = lg;
      lab(c, O, 'BROOKLYN · 1855 · 795 COPIES', cxL, cyL, f, 'center', ink2);
    }
    c.globalAlpha = 1;
  }

  /* ================= FOOTBALL ================= */
  function goalie(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper, sc } = O,
      acc2 = O.acc2 || ink2;
    if (a < 0.01) return;
    const dp = p - O.i,
      lw = Math.max(0.5, 0.75 * sc),
      ga = sm(a * 1.7);
    // pull goal comfortably inward from right edge so hung cap & town roofs never clip
    const x1 = w - Math.max(26, w * 0.045),
      gy = cy + S * 0.84,
      gw = Math.min(S * 1.76, w * 0.31),
      gh = Math.min(S * 0.52, gw * 0.34),
      gx1 = x1 - S * 0.2,
      gx0 = gx1 - gw;
    c.lineCap = 'round';
    c.lineJoin = 'round';

    // Beskid foothills: three atmospheric receding ridges with contour-hugging slope hatch
    const HlB = new Path2D(),
      HlM = new Path2D(),
      Th = new Path2D(),
      hgx = Math.max(w * 0.33, gx0 - S * 1.65) - dp * S * 0.035;
    const hill = (t, j) =>
      gy -
      S * (0.21 + 0.095 * j) +
      S * (0.048 + 0.025 * j) * Math.sin(t * (2.6 + j * 0.7) + j * 1.9 + 0.4) +
      S * 0.015 * Math.sin(t * 9.5 + j * 2.1);
    trace(HlB, 70, (t) => [hgx + (x1 + S * 0.16 - hgx) * t, hill(t, 2)], ok, 0);
    trace(HlM, 70, (t) => [hgx + (x1 + S * 0.16 - hgx) * t, hill(t, 1)], ok, 0);
    trace(HlM, 70, (t) => [hgx + (x1 + S * 0.16 - hgx) * t, hill(t, 0)], ok, 0);
    for (let j = 0; j < 26; j++) {
      const t = 0.04 + (j / 26) * 0.92,
        x = hgx + (x1 + S * 0.16 - hgx) * t,
        y = hill(t, 1);
      // delicate contour slope hatching down the lee flank
      const len = S * (0.03 + 0.035 * R(j, 5));
      seg(Th, x, y + 1.5, x - len * 0.55, y + len, ok, 0, 3);
    }
    c.globalAlpha = ga * 0.36;
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.6;
    c.stroke(HlB);
    c.globalAlpha = ga * 0.54;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.72;
    c.stroke(HlM);
    c.globalAlpha = ga * 0.35;
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.4;
    c.stroke(Th);

    // Wadowice town skyline: varied Polish market-town gables, hipped roofs, dormers & basilica tower
    const tg = sm(a * 1.8 - 0.2),
      ry = (1 - tg) * S * 0.18,
      TW = S * 0.125,
      TH = S * 0.6,
      tx = gx0 - TW * 1.25 - dp * S * 0.07,
      tb = gy - S * 0.04 + ry,
      RF = new Path2D(),
      Wl = new Path2D(),
      RH = new Path2D(),
      Tw = new Path2D(),
      TwC = new Path2D();

    let x = tx - S * 0.85 - dp * S * 0.04,
      k = 0;
    const bldgs = [];
    while (x < x1 - S * 0.02) {
      const ww = S * (0.13 + 0.13 * R(k, 21)),
        wh = S * (0.065 + 0.065 * R(k, 22)),
        rt = Math.floor(R(k, 23) * 3); // 0=gable, 1=pitched side-roof, 2=stepped parapet
      if (Math.abs(x + ww / 2 - tx) > TW * 1.05) bldgs.push({ x, ww, wh, rt, k });
      x += ww * (0.94 + R(k, 24) * 0.14);
      k++;
    }
    c.globalAlpha = tg;
    for (const b of bldgs) {
      const { x: bx, ww, wh, rt, k: bi } = b;
      const wall = [
        [bx, tb],
        [bx, tb - wh],
        [bx + ww, tb - wh],
        [bx + ww, tb],
      ];
      let roof;
      if (rt === 0) {
        const pk = S * (0.055 + 0.04 * R(bi, 25));
        roof = [
          [bx - ww * 0.05, tb - wh],
          [bx + ww * 0.5, tb - wh - pk],
          [bx + ww * 1.05, tb - wh],
        ];
      } else if (rt === 1) {
        const pk = S * (0.05 + 0.03 * R(bi, 26));
        roof = [
          [bx - ww * 0.04, tb - wh],
          [bx + ww * 0.16, tb - wh - pk],
          [bx + ww * 0.84, tb - wh - pk],
          [bx + ww * 1.04, tb - wh],
        ];
      } else {
        const pk = S * (0.06 + 0.03 * R(bi, 27));
        roof = [
          [bx, tb - wh],
          [bx, tb - wh - pk * 0.55],
          [bx + ww * 0.25, tb - wh - pk * 0.55],
          [bx + ww * 0.25, tb - wh - pk],
          [bx + ww * 0.75, tb - wh - pk],
          [bx + ww * 0.75, tb - wh - pk * 0.55],
          [bx + ww, tb - wh - pk * 0.55],
          [bx + ww, tb - wh],
        ];
      }
      fillP(c, wall, paper);
      fillP(c, roof, paper);
      pc(Wl, wall, ok, 4);
      pc(RF, roof, ok, 4);
      // hatch roof plane ONLY (walls remain calm deep navy so skyline reads like real etched town!)
      hatch(RH, roof, rt === 1 ? 0.1 : 0.78, Math.max(2.1, S * 0.022), ok, 3);
      // occasional quiet chimney
      if (bi % 3 === 1) {
        const cx = bx + ww * 0.22,
          cyT = tb - wh - S * 0.095;
        seg(RF, cx, tb - wh - S * 0.03, cx, cyT, ok, 0, 2);
        seg(RF, cx + ww * 0.09, tb - wh - S * 0.03, cx + ww * 0.09, cyT, ok, 0, 2);
        seg(RF, cx, cyT, cx + ww * 0.09, cyT, ok, 0, 2);
      }
      // sparing recessed windows on taller walls
      if (wh > S * 0.088) {
        for (const wx of [bx + ww * 0.3, bx + ww * 0.7]) {
          seg(RH, wx, tb - wh * 0.7, wx, tb - wh * 0.44, ok, 0, 2);
        }
      }
    }

    // Wadowice baroque church tower: stepped shaft, belfry louvers, clock dial, ribbed onion helmet, lantern & cross
    const hb = tb - TH * 0.58,
      tw = [
        [tx - TW / 2, tb],
        [tx - TW / 2, hb],
        [tx + TW / 2, hb],
        [tx + TW / 2, tb],
      ];
    const helm = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26,
        yy = hb - t * TH * 0.27,
        rr =
          TW *
          0.62 *
          (t < 0.2 ? 0.96 + Math.sin((t / 0.2) * PI * 0.5) * 0.22 : Math.pow(Math.cos(((t - 0.2) / 0.8) * PI * 0.48), 0.75) * 1.18 + 0.04);
      helm.push([tx - rr, yy]);
    }
    const helmR = helm.map(([xx, yy]) => [2 * tx - xx, yy]).reverse(),
      hp = [...helm, ...helmR],
      ht = hb - TH * 0.27;
    fillP(c, tw, paper);
    fillP(c, hp, paper);
    pl(Tw, tw, ok, 4);
    pc(Tw, hp, ok, 3);
    // stepped cornice bands dividing the shaft
    for (const cyB of [hb, tb - TH * 0.22, tb - TH * 0.43]) {
      seg(Tw, tx - TW * 0.62, cyB, tx + TW * 0.62, cyB, ok, 0, 3);
    }
    // vertical meridian ribs curving smoothly up the round baroque onion helmet
    for (const frac of [-0.55, -0.22, 0.22, 0.55]) {
      const rib = helm.map((q, idx) => {
        const w0 = tx - q[0];
        return [tx + w0 * frac, q[1]];
      });
      pl(RH, rib, ok, 3);
    }
    // arched lantern cupola, side pillars, upper bulb, orb & cross
    const lh = ht - TH * 0.085;
    pl(
      Tw,
      [
        [tx - TW * 0.14, ht],
        [tx - TW * 0.14, lh],
        [tx + TW * 0.14, lh],
        [tx + TW * 0.14, ht],
      ],
      ok,
      3,
    );
    seg(Tw, tx, ht, tx, lh, ok, 0, 2);
    const bulb = [];
    for (let i = 0; i <= 14; i++) {
      const an = PI + (i / 14) * PI;
      bulb.push([tx + Math.cos(an) * TW * 0.2, lh + Math.sin(an) * TW * 0.28]);
    }
    pl(Tw, bulb, ok, 3);
    const ctop = lh - TW * 0.28;
    circ(Tw, tx, ctop - TH * 0.014, TW * 0.055, ok);
    seg(Tw, tx, ctop - TH * 0.025, tx, ctop - TH * 0.095, ok, 0, 3);
    seg(Tw, tx - TW * 0.11, ctop - TH * 0.068, tx + TW * 0.11, ctop - TH * 0.068, ok, 0, 3);
    // arched louvered belfry window & lower niche
    for (const y of [tb - TH * 0.08, tb - TH * 0.29]) {
      const wx = TW * 0.15;
      pl(
        Tw,
        [
          [tx - wx, y],
          [tx - wx, y - TH * 0.09],
          [tx, y - TH * 0.125],
          [tx + wx, y - TH * 0.09],
          [tx + wx, y],
        ],
        ok,
        3,
      );
      for (let s = 1; s < 4; s++) {
        seg(RH, tx - wx * 0.85, y - s * TH * 0.022, tx + wx * 0.85, y - s * TH * 0.022, ok, 0, 2);
      }
    }
    // clock dial with delicate ticks, hands & subtle cyan twilight rim glint
    const clY = hb + TH * 0.085,
      clR = TW * 0.23;
    circ(Tw, tx, clY, clR, ok);
    circ(TwC, tx, clY, clR * 0.82, ok, 16, -PI * 0.85, -PI * 0.15);
    for (let j = 0; j < 12; j++) {
      const an = (j / 12) * TAU;
      seg(RH, tx + Math.cos(an) * clR * 0.72, clY + Math.sin(an) * clR * 0.72, tx + Math.cos(an) * clR * 0.94, clY + Math.sin(an) * clR * 0.94, ok, 0, 2);
    }
    seg(Tw, tx, clY, tx, clY - clR * 0.65, ok, 0, 2);
    seg(Tw, tx, clY, tx + clR * 0.5, clY + clR * 0.1, ok, 0, 2);
    hatch(
      RH,
      [
        [tx + TW * 0.22, tb],
        [tx + TW / 2, tb],
        [tx + TW / 2, hb],
        [tx + TW * 0.22, hb],
      ],
      0,
      Math.max(2.0, S * 0.02),
      ok,
      4,
    );

    c.strokeStyle = ink;
    c.lineWidth = lw * 0.82;
    c.stroke(RF);
    c.lineWidth = lw * 0.66;
    c.stroke(Wl);
    c.lineWidth = lw * 0.96;
    c.stroke(Tw);
    c.lineWidth = lw * 0.4;
    c.globalAlpha = tg * 0.62;
    c.stroke(RH);
    c.strokeStyle = acc2;
    c.globalAlpha = tg * 0.72;
    c.lineWidth = lw * 0.55;
    c.stroke(TwC);

    // foreshortened school field pitch: chalk goal line, 6-yard box hint, diver's scuff mark & curated turf
    const Fd = new Path2D(),
      Ch = new Path2D(),
      Gr = new Path2D();
    seg(Fd, tx - S * 0.92, gy, x1 + S * 0.06, gy, ok, 0, 6);
    // faint scuffed chalk goal line & 6-yard box corner in perspective
    seg(Ch, gx0 - gw * 0.25, gy + S * 0.022, gx1 + gw * 0.22, gy + S * 0.022, ok, 0, 5);
    seg(Ch, gx0 - gw * 0.12, gy + S * 0.022, gx0 - gw * 0.28, gy + S * 0.18, ok, 0, 5);
    seg(Ch, gx1 + gw * 0.1, gy + S * 0.022, gx1 + gw * 0.26, gy + S * 0.18, ok, 0, 5);
    // keeper's worn scuff marks & subtle diving arc in the goalmouth
    qc(Fd, gx0 + gw * 0.28, gy + S * 0.12, gx0 + gw * 0.52, gy + S * 0.085, gx0 + gw * 0.72, gy + S * 0.115, ok, 12);
    for (let i = 0; i < 8; i++) {
      const xx = gx0 + gw * (0.28 + 0.44 * R(i, 46)),
        yy = gy + S * (0.04 + 0.095 * R(i, 47)),
        l = gw * (0.03 + 0.045 * R(i, 48));
      seg(Fd, xx, yy, xx + l, yy + l * 0.04, ok, 0, 3);
    }
    // clustered natural grass tufts along pitch margins & post bases (clear around caption!)
    const gTufts = [
      [tx - S * 0.65, gy + S * 0.06],
      [tx - S * 0.25, gy + S * 0.08],
      [gx0 - gw * 0.18, gy + S * 0.05],
      [gx0 + S * 0.01, gy + S * 0.02],
      [gx1 - S * 0.01, gy + S * 0.02],
      [gx1 + gw * 0.12, gy + S * 0.07],
      [gx0 + gw * 0.12, gy + S * 0.19],
      [gx1 - gw * 0.1, gy + S * 0.17],
    ];
    gTufts.forEach(([tx0, ty0], ti) => {
      for (let j = 0; j < 4; j++) {
        const lean = (j - 1.5) * S * 0.014 + Math.sin(p * 1.8 + ti + j) * S * 0.004,
          hh = S * (0.024 + R(ti, j + 41) * 0.032);
        qc(Gr, tx0 + (j - 1.5) * S * 0.007, ty0, tx0 + lean * 0.5, ty0 - hh * 0.65, tx0 + lean, ty0 - hh, ok, 5);
      }
    });
    c.globalAlpha = ga * 0.72;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.56;
    c.stroke(Fd);
    c.globalAlpha = ga * 0.42;
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.62;
    c.stroke(Ch);
    c.globalAlpha = ga * 0.68;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.46;
    c.stroke(Gr);

    // rough-hewn 3D timber goal with beveled side depth, rope lashings & naturally draped flat cap
    const gg = sm(a * 1.8 - 0.3);
    if (gg > 0.02) {
      const Gp = new Path2D(),
        Gg = new Path2D(),
        Gl = new Path2D(),
        pw = Math.max(3.5, gw * 0.026),
        bv = pw * 0.42,
        top = gy - gh * gg;
      const post = (xx) => {
        const front = [
            [xx - pw / 2, gy],
            [xx - pw / 2 + 0.8, top],
            [xx + pw / 2 + 0.8, top],
            [xx + pw / 2, gy],
          ],
          bev = [
            [xx + pw / 2, gy],
            [xx + pw / 2 + 0.8, top],
            [xx + pw / 2 + 0.8 + bv, top - bv * 0.45],
            [xx + pw / 2 + bv, gy - bv * 0.45],
          ];
        fillP(c, bev, paper);
        fillP(c, front, paper);
        pc(Gp, front, ok, 4);
        pc(Gp, bev, ok, 4);
        hatch(Gg, bev, 0.35, Math.max(1.8, pw * 0.45), ok, 3);
        for (let y = gy - pw * 1.8, j = 0; y > top + pw; j++) {
          seg(Gg, xx - pw * 0.25, y, xx + pw * 0.15, y - pw * 1.5, ok, 0, 3);
          y -= pw * (2.2 + R(xx | 0, j) * 2.2);
        }
        // tiny angled stake wedge at earth base
        seg(Gp, xx - pw * 0.75, gy + 1, xx + pw * 0.85, gy + 1, ok, 0, 2);
      };
      post(gx0);
      post(gx1);
      const bar = [
          [gx0 - pw * 0.75, top - pw * 0.85],
          [gx1 + pw * 0.75, top - pw * 0.72],
          [gx1 + pw * 0.75, top + pw * 0.25],
          [gx0 - pw * 0.75, top + pw * 0.14],
        ],
        barTop = [
          [gx0 - pw * 0.75, top - pw * 0.85],
          [gx0 - pw * 0.75 + bv, top - pw * 0.85 - bv * 0.45],
          [gx1 + pw * 0.75 + bv, top - pw * 0.72 - bv * 0.45],
          [gx1 + pw * 0.75, top - pw * 0.72],
        ];
      fillP(c, barTop, paper);
      fillP(c, bar, paper);
      pc(Gp, bar, ok, 4);
      pc(Gp, barTop, ok, 4);
      for (let xx = gx0 + pw * 2.5, j = 0; xx < gx1 - pw * 2; j++) {
        seg(Gg, xx, top - pw * 0.35, xx + pw * 2.2, top - pw * 0.28, ok, 0, 3);
        xx += pw * (3.2 + R(j, 9) * 3.8);
      }
      // criss-cross hemp rope lashings wrapping both upper corners
      for (const xx of [gx0, gx1]) {
        for (let j = -1; j <= 1; j++) {
          seg(Gl, xx - pw * 0.88, top + pw * (0.4 + j * 0.26), xx + pw * 0.98, top - pw * (0.88 - j * 0.22), ok, 0, 2);
          seg(Gl, xx + pw * 0.98, top + pw * (0.4 + j * 0.26), xx - pw * 0.88, top - pw * (0.88 - j * 0.22), ok, 0, 2);
        }
      }
      // flat cap draped naturally over the upper right post corner
      const cpx = gx1 + bv * 0.6,
        cpy = top - pw * 0.65,
        cs = gw * 0.056;
      const cap = [
        [cpx - cs * 0.55, cpy - cs * 0.28],
        [cpx + cs * 0.28, cpy - cs * 0.42],
        [cpx + cs * 0.72, cpy + cs * 0.08],
        [cpx + cs * 0.92, cpy + cs * 0.72], // drooping visor peak
        [cpx + cs * 0.56, cpy + cs * 0.62],
        [cpx + cs * 0.22, cpy + cs * 0.42],
        [cpx - cs * 0.42, cpy + cs * 0.25],
      ];
      fillP(c, cap, paper);
      pc(Gp, cap, ok, 3);
      qc(Gg, cpx - cs * 0.3, cpy + cs * 0.08, cpx + cs * 0.22, cpy - cs * 0.02, cpx + cs * 0.64, cpy + cs * 0.26, ok, 8);
      hatch(Gg, cap, 0.75, Math.max(1.8, cs * 0.22), ok, 3);
      c.globalAlpha = gg;
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.25;
      c.stroke(Gp);
      c.lineWidth = lw * 0.5;
      c.stroke(Gg);
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.85;
      c.stroke(Gl);
    }

    // hero homemade rag ball: spherical stitched cloth bundle tightly bound with clipped pink twine (NO atom rings!)
    const bg = sm(a * 2 - 0.55);
    if (bg > 0.02) {
      const br = Math.max(9, gw * 0.088),
        t = bg,
        bx = gx0 + gw * (0.1 + 0.42 * t) + dp * S * 0.28,
        by = gy - gh * (0.24 + 0.5 * Math.sin(t * PI * 0.82)) - dp * S * 0.11,
        spin = p * 2.4 + t * 1.6;
      const Bl = new Path2D(),
        Bp = new Path2D(),
        Bs = new Path2D(),
        MoC = new Path2D(),
        MoL = new Path2D();

      // curving rising trajectory trail coming in from the lower left
      const sx0 = gx0 - gw * 0.18,
        sy0 = gy - gh * 0.12;
      cc(MoC, sx0, sy0, gx0 + gw * 0.05, gy - gh * 0.38, bx - br * 2.6, by - br * 0.25, bx - br * 1.25, by + br * 0.12, ok, 18);
      cc(MoL, sx0 + gw * 0.06, sy0 + gh * 0.08, gx0 + gw * 0.08, gy - gh * 0.26, bx - br * 2.2, by + br * 0.22, bx - br * 1.22, by + br * 0.36, ok, 16);
      cc(MoL, sx0 + gw * 0.14, sy0 - gh * 0.08, gx0 + gw * 0.14, gy - gh * 0.52, bx - br * 2.1, by - br * 0.65, bx - br * 1.18, by - br * 0.3, ok, 16);

      // lumpy hand-bound cloth sphere outline
      const out = [];
      for (let i = 0; i <= 32; i++) {
        const an = (i / 32) * TAU,
          rr = br * (1 + 0.055 * Math.sin(an * 4 + spin * 0.7) + 0.035 * Math.cos(an * 3 - 0.8));
        out.push([bx + Math.cos(an) * rr, by + Math.sin(an) * rr]);
      }
      fillP(c, out, paper);
      pc(Bl, out, ok, 3);

      // clip patch seams, crescent shadow hatching & tightly wrapped pink twine cleanly INSIDE the sphere!
      c.save();
      c.beginPath();
      c.moveTo(out[0][0], out[0][1]);
      for (let i = 1; i < out.length; i++) c.lineTo(out[i][0], out[i][1]);
      c.closePath();
      c.clip();

      // spherical crescent cross-contour shadow hatching on lower-right underside
      for (let j = 0; j < 7; j++) {
        const f = j / 6,
          ox = bx + br * (0.1 + f * 0.28),
          oy = by + br * (0.15 + f * 0.25);
        circ(Bp, ox, oy, br * (0.85 - f * 0.12), ok, 18, 0.05, PI * 0.85);
      }
      // hand-stitched rag patch seam curves across the face
      const p1 = bx + Math.cos(spin + 0.3) * br * 0.12,
        p2 = by + Math.sin(spin + 0.3) * br * 0.12;
      qc(Bp, bx - br, by - br * 0.2, p1, p2 - br * 0.45, bx + br, by + br * 0.15, ok, 14);
      // tightly wrapped pink twine bands hugging the actual sphere curvature
      for (const ang of [spin * 0.4 + 0.55, spin * 0.4 + 0.55 + PI * 0.48]) {
        const ca = Math.cos(ang),
          sa = Math.sin(ang);
        const cxm = bx - sa * br * 0.16,
          cym = by + ca * br * 0.16;
        qc(Bs, bx - ca * br * 1.1, by - sa * br * 1.1, cxm, cym, bx + ca * br * 1.1, by + sa * br * 1.1, ok, 14);
      }
      // tiny twine knot where cords cross
      const kxN = bx + Math.cos(spin * 0.4 + 1.0) * br * 0.14,
        kyN = by + Math.sin(spin * 0.4 + 1.0) * br * 0.14;
      dot(Bs, kxN, kyN, br * 0.12, ok);
      c.strokeStyle = ink;
      c.globalAlpha = bg * 0.55;
      c.lineWidth = lw * 0.48;
      c.stroke(Bp);
      c.strokeStyle = acc;
      c.globalAlpha = bg;
      c.lineWidth = lw * 1.25;
      c.stroke(Bs);
      c.fillStyle = acc;
      c.fill(Bs);
      c.restore();

      // two short loose twine tails whipping softly behind the ball
      const Tl = new Path2D();
      qc(Tl, bx - br * 0.92, by + br * 0.08, bx - br * 1.38, by - br * 0.08 + Math.sin(p * 4) * br * 0.18, bx - br * 1.72, by + br * 0.16, ok, 8);
      qc(Tl, bx - br * 0.9, by + br * 0.16, bx - br * 1.28, by + br * 0.34 + Math.cos(p * 3.5) * br * 0.14, bx - br * 1.56, by + br * 0.28, ok, 8);

      c.globalAlpha = bg * 0.72;
      c.strokeStyle = acc2;
      c.lineWidth = lw * 0.78;
      c.stroke(MoC);
      c.globalAlpha = bg * 0.48;
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.52;
      c.stroke(MoL);
      c.globalAlpha = bg;
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.4;
      c.stroke(Bl);
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.9;
      c.stroke(Tl);
    }

    const lg = sm(a * 2.2 - 1.05);
    if (lg > 0.02) {
      c.globalAlpha = lg;
      const f = Math.max(8, S * 0.055),
        lx = gx0 + gw / 2,
        ly = gy + S * 0.28 + f;
      const Ru = new Path2D();
      seg(Ru, lx - f * 8.6, ly - f * 0.28, lx - f * 7.2, ly - f * 0.28, ok, 0, 3);
      seg(Ru, lx + f * 7.2, ly - f * 0.28, lx + f * 8.6, ly - f * 0.28, ok, 0, 3);
      c.strokeStyle = ink2;
      c.globalAlpha = lg * 0.46;
      c.lineWidth = lw * 0.48;
      c.stroke(Ru);
      c.globalAlpha = lg;
      lab(c, O, 'WADOWICE · LOLEK IN GOAL', lx, ly, f, 'center', ink2);
    }
    c.globalAlpha = 1;
  }

  /* ================= NAVIGATORS ================= */
  const starsAt = (c, O, x0, y0, x1, y1, n, seed) => {
    const { ok, ink, acc, a, sc, p } = O,
      acc2 = O.acc2 || ink,
      P = new Path2D(),
      Q = new Path2D(),
      C = new Path2D();
    for (let i = 0; i < n; i++) {
      if (R(i, seed) > a * 1.2) continue;
      const x = x0 + R(i, seed + 1) * (x1 - x0) + (p - O.i) * O.S * 0.08 * R(i, seed + 4),
        y = y0 + R(i, seed + 2) * (y1 - y0),
        r = (0.45 + Math.pow(R(i, seed + 3), 2) * 1.1) * sc,
        pick = R(i, seed + 5);
      dot(pick < 0.06 ? Q : pick < 0.16 ? C : P, x, y, r, ok);
    }
    c.fillStyle = ink;
    c.globalAlpha = sm(a * 2) * 0.56;
    c.fill(P);
    c.fillStyle = acc;
    c.globalAlpha = sm(a * 2) * 0.72;
    c.fill(Q);
    c.fillStyle = acc2;
    c.fill(C);
    c.globalAlpha = 1;
  };

  function course(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper, sc } = O,
      acc2 = O.acc2 || ink2;
    if (a < 0.01) return;
    const dp = p - O.i,
      lw = Math.max(0.5, 0.75 * sc),
      A = area(O),
      ga = sm(a * 1.7);
    const x0 = A.x0,
      x1 = A.x1,
      W = x1 - x0,
      ox = x0 + W * 0.16,
      oy = cy - S * 1.02,
      by = Math.min(h - 24, cy + S * 1.22),
      bxc = x0 + W * 0.62,
      ex = bxc,
      ey = by - S * 0.16;
    // restrained deep-space pinpoints (no confetti!)
    starsAt(c, O, x0 - S * 0.18, cy - S * 1.55, x1, cy + S * 1.45, Math.max(24, Math.round(W * 0.09)), 300);
    c.lineCap = 'round';
    c.lineJoin = 'round';

    const dx = ex - ox,
      dy = ey - oy,
      dl = Math.hypot(dx, dy),
      fx = dx / dl,
      fy = dy / dl,
      ux = -fy,
      uy = fx;
    const cAngle = Math.atan2(dy, dx);
    // anchor corridor smoothly right at the heighliner's bow emitter (no overhanging tweezers!)
    const hl = S * 0.34,
      hr = hl * 0.115,
      startT = Math.min(0.16, (hl * 0.45) / Math.max(1, dl)),
      sx = ox + dx * startT,
      sy = oy + dy * startT,
      corW = (t) => S * (0.2 * Math.pow(1 - t, 1.15) + 0.032);

    // subtle antique astrolabe range arcs centered on the heighliner origin
    const Arc = new Path2D();
    for (let k = 1; k <= 3; k++) {
      const rr = S * (0.58 * k);
      circ(Arc, ox, oy, rr, ok, 48, cAngle - 1.35, cAngle - 0.18);
      circ(Arc, ox, oy, rr, ok, 48, cAngle + 0.22, cAngle + 1.15);
    }
    c.globalAlpha = ga * 0.16;
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.45;
    c.stroke(Arc);

    // helper to test if a point lies inside the carved safe corridor halo (so futures fork around/outside it)
    const inCorridor = (px, py) => {
      const rx = px - sx,
        ry = py - sy,
        proj = rx * fx + ry * fy;
      if (proj < -S * 0.05 || proj > dl) return false;
      const t = cl(proj / (dl * (1 - startT)), 0, 1),
        perp = Math.abs(rx * ux + ry * uy);
      return perp < corW(t) + S * 0.045;
    };

    // branching futures: vibrant dendritic fan radiating out into open possibility with cyan decision nodes!
    const Fu = [new Path2D(), new Path2D(), new Path2D()],
      Nd = new Path2D(),
      fg = sm(a * 1.6);
    const grow = (x, y, ang, len, d, id) => {
      if (d > 4) return;
      const bend = (R(id, 7) - 0.5) * 0.85 + Math.sin(p * 1.15 + id) * 0.07,
        n = 10,
        pts = [];
      let xx = x,
        yy = y,
        an = ang;
      const L = len * Math.min(1, fg * 1.55 - d * 0.18);
      if (L < 2) return;
      let stopped = false;
      for (let i = 0; i <= n; i++) {
        if (d > 0 && inCorridor(xx, yy)) {
          stopped = true;
          break;
        }
        pts.push([xx, yy]);
        an += bend / n;
        xx += (Math.cos(an) * L) / n;
        yy += (Math.sin(an) * L) / n;
      }
      if (pts.length > 1) pl(Fu[Math.min(2, d)], pts, ok, 4);
      if (stopped) return;
      // intentional luminous cyan decision-node sparks on select living outer tips
      if (d === 3 && R(id, 19) < 0.28) dot(Nd, xx, yy, Math.max(1.2, S * 0.011), ok);
      if (d === 4 && R(id, 29) < 0.18) dot(Nd, xx, yy, Math.max(0.9, S * 0.008), ok);
      const k = d < 2 ? 2 : R(id, 8) < 0.28 ? 3 : 2;
      for (let j = 0; j < k; j++)
        grow(
          xx,
          yy,
          an + (j - (k - 1) / 2) * (0.48 + 0.3 * R(id, j + 9)),
          len * (0.74 + 0.14 * R(id, j + 12)),
          d + 1,
          id * 3 + j + 1,
        );
    };
    // fan branches cleanly both above-right and below-left, framing the locked safe corridor
    for (const [offAng, lenM, seed] of [
      [-1.08, 0.44, 1],
      [-0.64, 0.5, 2],
      [-0.28, 0.48, 3],
      [0.34, 0.42, 4],
      [0.82, 0.44, 5],
      [1.24, 0.36, 6],
    ]) {
      grow(sx, sy, cAngle + offAng + dp * 0.045, S * lenM, 0, seed * 7 + 1);
    }
    c.strokeStyle = ink2;
    [0.92, 0.62, 0.36].forEach((al, i) => {
      c.globalAlpha = ga * al;
      c.lineWidth = lw * (1.12 - i * 0.26);
      c.stroke(Fu[i]);
    });
    c.fillStyle = acc2;
    c.globalAlpha = ga * 0.85;
    c.fill(Nd);

    // precision etched narrowing safe corridor + dead-straight luminous pink beacon line
    const cg = sm(a * 1.9 - 0.38),
      tx = sx + (ex - sx) * cg,
      ty = sy + (ey - sy) * cg,
      Cw = new Path2D(),
      Cr = new Path2D(),
      Ch = new Path2D(),
      Sf = new Path2D(),
      Mt = new Path2D();
    const wall = (sd, inset = 0) => {
      const pts = [];
      for (let i = 0; i <= 32; i++) {
        const t = i / 32,
          wd = Math.max(2, corW(t) - inset);
        pts.push([sx + (ex - sx) * t + sd * ux * wd, sy + (ey - sy) * t + sd * uy * wd]);
      }
      return pts;
    };
    if (cg > 0.02) {
      // quiet dark mask behind the corridor so stray faint stars don't clutter the safe line
      const wL = wall(-1),
        wR = wall(1).reverse();
      c.globalAlpha = cg * 0.88;
      fillP(c, [...wL, ...wR], paper);

      for (const sd of [-1, 1]) {
        const wl = wall(sd),
          wr = wall(sd, S * 0.022);
        const nVis = Math.max(2, Math.round(33 * cg));
        pl(Cw, wl.slice(0, nVis), ok, 4);
        pl(Cr, wr.slice(0, nVis), ok, 4);
        // tapered outer architectural containment hatching (denser as corridor squeezes narrower!)
        for (let i = 1; i < 31; i++) {
          const t = i / 31;
          if (t > cg) break;
          if (t < 0.45 && i % 2 === 1) continue;
          const q = wl[i],
            hLen = S * (0.042 + 0.048 * t);
          seg(Ch, q[0], q[1], q[0] + sd * ux * hLen - fx * hLen * 0.35, q[1] + sd * uy * hLen - fy * hLen * 0.35, ok, 0, 3);
        }
      }
      // straight luminous pink course line
      seg(Sf, sx, sy, tx, ty, ok, 0, 4);
      // perspective-graduated vernier divider ticks (spacing compresses gently toward the still basin)
      for (let k = 1; k <= 14; k++) {
        const t = 1 - Math.pow(1 - k / 15, 1.38);
        if (t > cg) break;
        const q = [sx + (ex - sx) * t, sy + (ey - sy) * t],
          hl = S * (k % 3 === 0 ? 0.032 : 0.017) * (1 - t * 0.42);
        seg(Sf, q[0] - ux * hl, q[1] - uy * hl, q[0] + ux * hl, q[1] + uy * hl, ok, 0, 3);
      }
      // sleek traveling diamond beacon chevrons gliding smoothly down the corridor with scroll p
      for (let i = 0; i < 6; i++) {
        const t = (i / 6 + ((p * 0.14) % 1) + 1) % 1;
        if (t < 0.03 || t > cg - 0.02) continue;
        const q = [sx + (ex - sx) * t, sy + (ey - sy) * t],
          sz = S * (0.026 * (1 - t * 0.45));
        pl(
          Mt,
          [
            [q[0] - ux * sz * 0.85 - fx * sz * 0.9, q[1] - uy * sz * 0.85 - fy * sz * 0.9],
            [q[0] + fx * sz * 0.55, q[1] + fy * sz * 0.55],
            [q[0] + ux * sz * 0.85 - fx * sz * 0.9, q[1] + uy * sz * 0.85 - fy * sz * 0.9],
          ],
          ok,
          3,
        );
      }
    }
    c.globalAlpha = cg;
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.15;
    c.stroke(Cw);
    c.globalAlpha = cg * 0.42;
    c.lineWidth = lw * 0.48;
    c.stroke(Cr);
    c.globalAlpha = cg * 0.58;
    c.lineWidth = lw * 0.45;
    c.stroke(Ch);
    c.globalAlpha = cg;
    c.strokeStyle = acc;
    c.lineWidth = lw * 1.75;
    c.stroke(Sf);
    c.lineWidth = lw * 0.95;
    c.stroke(Mt);

    // stagnation: a carved sunken elliptical caldera basin with razor-flat glassy ruled stillness
    const bg = sm(a * 2 - 0.85);
    if (bg > 0.02) {
      const Bs = new Path2D(),
        Bi = new Path2D(),
        Bh = new Path2D(),
        Bw = new Path2D(),
        Bp = new Path2D(),
        bw = S * 0.78 * bg,
        bh = S * 0.17 * bg,
        bcy = ey + bh * 0.42,
        inRx = bw * 0.89,
        inRy = bh * 0.78,
        inCy = bcy + bh * 0.12;

      // dark backing ellipse for basin depth
      c.globalAlpha = bg;
      c.fillStyle = paper;
      c.beginPath();
      c.ellipse(ex, bcy, Math.max(0.5, bw), Math.max(0.5, bh), 0, 0, TAU);
      c.fill();

      // outer rim + stepped inner cliff rim
      ell(Bs, ex, bcy, bw, bh, ok);
      ell(Bi, ex, inCy, inRx, inRy, ok);
      // vertical/curved engraved shading along the recessed back cliff wall
      for (let i = 1; i < 26; i++) {
        const an = PI + (i / 26) * PI;
        const p0 = [ex + Math.cos(an) * bw * 0.98, bcy + Math.sin(an) * bh * 0.98],
          p1 = [ex + Math.cos(an) * inRx * 0.99, inCy + Math.sin(an) * inRy * 0.99];
        seg(Bw, p0[0], p0[1], p1[0], p1[1], ok, 0, 3);
      }
      // razor-flat mirror-ruled horizontal water lines compressing toward the back rim
      for (let k = 1; k <= 8; k++) {
        const f = Math.pow(k / 9, 1.35),
          yy = inCy - inRy + f * inRy * 2,
          ratio = 1 - Math.pow(f * 2 - 1, 2);
        if (ratio <= 0.02) continue;
        const hw = inRx * Math.sqrt(ratio) * 0.96;
        seg(Bh, ex - hw, yy, ex + hw, yy, ok, 0, 5);
      }
      // pink safe-course terminus: straight flat reflection dying out in two razor-calm rings
      seg(Bp, ex, ey - bh * 0.05, ex, inCy + inRy * 0.12, ok, 0, 4);
      ell(Bp, ex, inCy + inRy * 0.12, bw * 0.13, bh * 0.16, ok);
      ell(Bp, ex, inCy + inRy * 0.12, bw * 0.25, bh * 0.3, ok);

      c.globalAlpha = bg;
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.15;
      c.stroke(Bs);
      c.globalAlpha = bg * 0.72;
      c.lineWidth = lw * 0.65;
      c.stroke(Bi);
      c.globalAlpha = bg * 0.48;
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.42;
      c.stroke(Bw);
      c.globalAlpha = bg * 0.56;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.42;
      c.stroke(Bh);
      c.globalAlpha = bg * 0.85;
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.85;
      c.stroke(Bp);
    }

    // iconic miniature etched Guild heighliner aligned cleanly with the corridor nose (world coords for ok())
    const Hpt = (lx, ly) => [ox + lx * fx - ly * fy, oy + lx * fy + ly * fx];
    const hq = [
      Hpt(-hl * 0.55, -hr),
      Hpt(hl * 0.34, -hr),
      Hpt(hl * 0.44, -hr * 0.58),
      Hpt(hl * 0.44, hr * 0.58),
      Hpt(hl * 0.34, hr),
      Hpt(-hl * 0.55, hr),
    ];
    c.globalAlpha = ga;
    fillP(c, hq, paper);
    const Hl = new Path2D(),
      Hd = new Path2D(),
      Hc = new Path2D();
    pc(Hl, hq, ok, 3);
    // curved cross-contour cylinder rings showing 3D cylindrical mass
    for (let k = -4; k <= 3; k++) {
      const rx = k * hl * 0.105,
        r0 = Hpt(rx, -hr),
        rc = Hpt(rx + hr * 0.32, 0),
        r1 = Hpt(rx, hr);
      qc(Hd, r0[0], r0[1], rc[0], rc[1], r1[0], r1[1], ok, 8);
    }
    // longitudinal keel spine & subtle shaded lower hull half
    const k0 = Hpt(-hl * 0.52, -hr * 0.1),
      k1 = Hpt(hl * 0.34, -hr * 0.1);
    seg(Hd, k0[0], k0[1], k1[0], k1[1], ok, 0, 3);
    const s0 = Hpt(-hl * 0.52, hr * 0.48),
      s1 = Hpt(hl * 0.32, hr * 0.48);
    seg(Hd, s0[0], s0[1], s1[0], s1[1], ok, 0, 3);
    const s2 = Hpt(-hl * 0.52, hr * 0.74),
      s3 = Hpt(hl * 0.31, hr * 0.74);
    seg(Hd, s2[0], s2[1], s3[0], s3[1], ok, 0, 3);
    // luminous cyan prescience bow emitter core
    const em = Hpt(hl * 0.42, 0);
    dot(Hc, em[0], em[1], hr * 0.44, ok);
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.3;
    c.stroke(Hl);
    c.globalAlpha = ga * 0.55;
    c.lineWidth = lw * 0.46;
    c.stroke(Hd);
    c.fillStyle = acc2;
    c.globalAlpha = ga * 0.92;
    c.fill(Hc);

    c.globalAlpha = 1;
  }

  K.register('thoreau', { id: 'cabin', label: 'The house, 10 × 15', draw: cabin });

  K.register('whitman', { id: 'book', label: '1855 first edition', draw: book });

  K.register('football', { id: 'goalie', label: 'Lolek in goal', draw: goalie });

  K.register('navigators', { id: 'course', label: 'The safe course', draw: course });
})();
