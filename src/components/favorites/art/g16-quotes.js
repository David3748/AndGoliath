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
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      q = pts.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca]);
    let v0 = 1e9,
      v1 = -1e9;
    for (const p of q) {
      if (p[1] < v0) v0 = p[1];
      if (p[1] > v1) v1 = p[1];
    }
    for (let v = Math.ceil((v0 - ph) / sp) * sp + ph; v < v1; v += sp) {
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
  /* a white pine: trunk with tiers of needle sprays */
  /* drawn and stroked tree by tree: tiers of scalloped needle clumps, lower clumps over upper */
  function wpine(c, O, x, base, H, seed, g, al, lwm = 1) {
    if (g < 0.03) return;
    const { ok, ink, paper, sc } = O,
      lw = Math.max(0.5, 0.75 * sc) * lwm;
    H *= g;
    const top = base - H,
      tx = x + (R(seed, 1) - 0.5) * H * 0.08,
      tk = (y) => x + (tx - x) * ((base - y) / H);
    const Tr = new Path2D();
    seg(Tr, x - H * 0.012, base, tk(top + H * 0.1), top + H * 0.1, ok, 0, 5);
    seg(Tr, x + H * 0.012, base, tk(top + H * 0.1), top + H * 0.1, ok, 0, 5);
    c.globalAlpha = al;
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.stroke(Tr);
    const nt = 5 + Math.floor(R(seed, 2) * 3);
    for (let k = 0; k < nt; k++) {
      const f = k / (nt - 1),
        y = top + H * (0.04 + f * 0.66),
        xt = tk(y);
      for (const sd of R(seed, k + 20) < 0.45 ? [-1, 1] : [k % 2 ? 1 : -1]) {
        const len = H * (0.08 + 0.24 * f) * (0.7 + 0.5 * R(seed, k + 9 + sd)),
          cx = xt + sd * len * 0.55,
          cy = y + H * 0.01,
          rx = len * 0.62,
          ry = H * (0.03 + 0.025 * R(seed, k + 30));
        const pts = [];
        for (let i = 0; i <= 30; i++) {
          const an = (i / 30) * TAU,
            s = Math.sin(an),
            b =
              s < 0 ? 1 + 0.2 * Math.abs(Math.sin(an * 7 + seed + k)) : 1 + 0.1 * Math.abs(Math.sin(an * 11 + k));
          pts.push([cx + Math.cos(an) * rx * b, cy + s * ry * (s < 0 ? 1.25 : 0.75) * b]);
        }
        const L = new Path2D(),
          F = new Path2D();
        seg(L, xt, y + ry * 0.4, cx, cy + ry * 0.3, ok, 0, 4);
        pc(L, pts, ok, 3);
        hatch(
          F,
          pts.filter((q) => q[1] > cy - ry * 0.2),
          -0.35,
          Math.max(1.5, ry * 0.32),
          ok,
          3,
        );
        for (let j = 0; j < 6; j++) {
          const t = (j + 0.5) / 6,
            q = [cx - rx + 2 * rx * t, cy + ry * 0.7];
          seg(F, q[0], q[1], q[0] + sd * ry * 0.25, q[1] + ry * 0.55, ok, 0, 3);
        }
        if (paper) {
          c.globalAlpha = 1;
          fillP(c, pts, paper);
        }
        c.globalAlpha = al;
        c.lineWidth = lw * 0.8;
        c.stroke(L);
        c.lineWidth = lw * 0.45;
        c.stroke(F);
      }
    }
  }
  function cabin(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper, sc } = O;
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
      gx = cl(cxm - (10 * u + kx) * 0.62, A.x0, A.x1 - 10 * u - kx - u) - dp * S * 0.05;
    const pt = (X, Y, t) => [gx + X * u + kx * t, gy - Y * u + ky * t]; // X along gable end (0..10), Y height, t 0..1 along the 15 ft side
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // the cove beyond: far shore, water
    const L = new Path2D(),
      Wt = new Path2D(),
      Hh = new Path2D();
    const wy = gy - u * 3.2,
      wx0 = gx + 10 * u + kx * 0.6,
      wx1 = A.x1 + S * 0.2,
      shore = (t) => wy - u * (1.6 + 1.1 * Math.sin(t * 5 + 1.3) + 0.5 * Math.sin(t * 17)) - dp * S * 0.02;
    trace(
      L,
      80,
      (t) => {
        const x = wx0 - u * 4 + (wx1 - wx0 + u * 4) * t;
        return [x, shore(t)];
      },
      ok,
      0,
    );
    for (let k = 0; k < 26; k++) {
      const y = wy + u * (0.6 + k * k * 0.045),
        x0 = wx0 + u * (2.5 - k * 0.35) + R(k, 3) * u * 3,
        x1 = wx1 - R(k, 4) * u * 6,
        sh = Math.sin(p * 3 + k) * u * 0.8;
      if (y > gy + S * 0.3) break;
      for (let s = x0, m = 0; s < x1; m++) {
        const l = u * (1 + R(k, m + 7) * 2.4);
        seg(Wt, s + sh, y, Math.min(x1, s + l) + sh, y, ok, 0, 6);
        s += l + u * (1.2 + R(k, m + 40) * 3);
      }
    }
    for (let j = 0; j < 22; j++) {
      const t = (j + R(j, 31)) / 22,
        x = wx0 - u * 4 + (wx1 - wx0 + u * 4) * t,
        yb = shore(t),
        hh = u * (1.2 + R(j, 32) * 1.6);
      for (let m = 0; m < 3; m++)
        seg(Hh, x - hh * 0.25, yb - hh * m * 0.3, x + hh * 0.25, yb - hh * (m * 0.3 + 0.2), ok, 0, 4);
    }
    c.globalAlpha = ga * 0.7;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.stroke(L);
    c.lineWidth = lw * 0.55;
    c.stroke(Hh);
    c.globalAlpha = ga * 0.45;
    c.stroke(Wt);
    // back pines
    [
      [-6, 13, 6],
      [13, 17, 5],
      [-1, 19, 2],
      [8.5, 20, 4],
      [3.5, 22, 3],
      [-3.5, 15, 1],
    ].forEach(([X, Hf, s]) => {
      const q = pt(X, 0, 0.85 + (s % 3) * 0.1);
      wpine(c, O, q[0] - dp * S * 0.03, q[1] + u * 0.4, Hf * u, s + 40, sm(a * 2 - R(s, 7) * 0.6), ga * 0.6, 0.85);
    });
    // the house
    const cg = sm(a * 1.7 - 0.15),
      lift = (1 - cg) * u * 2;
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
      E2 = Q(10.6, 7.6, 0),
      E3 = Q(-0.6, 7.6, 0),
      B1 = Q(10, 0, 1),
      B2 = Q(10, 8, 1),
      BA = Q(5, 12.2, 1),
      EB = Q(10.6, 7.6, 1);
    const front = [F0, F1, F2, FA, F3],
      side = [F1, B1, B2, F2],
      roof = [FA, BA, EB, E2];
    const chx0 = BA[0] - u * 1.1,
      chx1 = BA[0] + u * 0.6,
      chy0 = BA[1] + u * 1.4,
      chy1 = BA[1] - u * 2.6,
      chs = u * 0.55;
    const chim = [
      [chx0, chy0],
      [chx0, chy1],
      [chx1, chy1],
      [chx1 + chs, chy1 - chs * 0.45],
      [chx1 + chs, chy0 + u * 0.6],
    ];
    c.globalAlpha = cg;
    for (const P of [front, side, roof, chim]) fillP(c, P, paper);
    const H = new Path2D(),
      T = new Path2D(),
      Br = new Path2D();
    pc(H, front, ok, 4);
    pc(H, side, ok, 4);
    pl(H, [E3, FA, E2], ok, 4);
    pl(H, [FA, BA, EB, E2], ok, 4);
    // shingle courses: front face, gable, side wall, roof
    for (let Y = 0.55; Y < 12; Y += 0.55) {
      const xl = Y < 8 ? 0 : ((Y - 8) / 4.2) * 5,
        xr = Y < 8 ? 10 : 10 - ((Y - 8) / 4.2) * 5;
      if (xr - xl < 0.4) break;
      const a1 = Q(xl, Y, 0),
        a2 = Q(xr, Y, 0);
      seg(T, a1[0], a1[1], a2[0], a2[1], ok, 0, 5);
      const row = Math.round(Y / 0.55);
      for (let X = xl + 0.3 + R(row, 5) * 0.6, j = 0; X < xr - 0.2; j++) {
        const b = Q(X, Y, 0);
        if (R(row, j + 9) < 0.55) seg(T, b[0], b[1], b[0], b[1] + u * 0.5, ok, 0, 4);
        X += 0.7 + R(row, j + 30) * 0.7;
      }
    }
    for (let Y = 0.55; Y < 8; Y += 0.55) {
      const a1 = Q(10, Y, 0),
        a2 = Q(10, Y, 1);
      seg(T, a1[0], a1[1], a2[0], a2[1], ok, 0, 5);
      const row = Math.round(Y / 0.55);
      for (let t = (0.3 + R(row, 6)) / 15, j = 0; t < 1; j++) {
        const b = Q(10, Y, t);
        if (R(row, j + 50) < 0.55) seg(T, b[0], b[1], b[0], b[1] + u * 0.5, ok, 0, 4);
        t += (0.8 + R(row, j + 70) * 0.8) / 15;
      }
    }
    for (let f = 0.12; f < 1; f += 0.12) {
      const a1 = [FA[0] + (E2[0] - FA[0]) * f, FA[1] + (E2[1] - FA[1]) * f];
      seg(T, a1[0], a1[1], a1[0] + kx, a1[1] + ky, ok, 0, 5);
      for (let t = (Math.round(f / 0.12) % 2) * 0.03 + 0.03; t < 1; t += 0.06) {
        seg(
          T,
          a1[0] + kx * t,
          a1[1] + ky * t,
          a1[0] + kx * t + (E2[0] - FA[0]) * 0.1,
          a1[1] + ky * t + (E2[1] - FA[1]) * 0.1,
          ok,
          0,
          4,
        );
      }
    }
    // door at the end
    const D = [Q(3.6, 0, 0), Q(3.6, 6.6, 0), Q(6.4, 6.6, 0), Q(6.4, 0, 0)];
    fillP(c, D, paper);
    pl(H, D, ok, 4);
    for (let X = 4.3; X < 6.4; X += 0.7) {
      const a1 = Q(X, 0.1, 0),
        a2 = Q(X, 6.5, 0);
      seg(T, a1[0], a1[1], a2[0], a2[1], ok, 0, 5);
    }
    {
      const k = Q(5.9, 3.2, 0);
      dot(H, k[0], k[1], u * 0.12, ok);
    }
    // the large side window (6 over 6)
    const wv = [Q(10, 2.6, 0.36), Q(10, 6.4, 0.36), Q(10, 6.4, 0.64), Q(10, 2.6, 0.64)];
    fillP(c, wv, paper);
    pc(H, wv, ok, 4);
    for (const t of [0.45, 0.55]) {
      const a1 = Q(10, 2.6, t),
        a2 = Q(10, 6.4, t);
      seg(T, a1[0], a1[1], a2[0], a2[1], ok, 0, 4);
    }
    for (const Y of [3.85, 4.5, 5.15]) {
      const a1 = Q(10, Y, 0.36),
        a2 = Q(10, Y, 0.64);
      seg(Y == 4.5 ? H : T, a1[0], a1[1], a2[0], a2[1], ok, 0, 4);
    }
    hatch(T, [Q(10, 2.6, 0.36), Q(10, 4.5, 0.36), Q(10, 4.5, 0.45), Q(10, 2.6, 0.45)], -0.9, u * 0.35, ok, 4);
    // brick chimney
    pc(H, chim, ok, 4);
    seg(H, chx1, chy1, chx1, chy0 + u * 0.35, ok, 0, 4);
    for (let y = chy1 + u * 0.36, k = 0; y < chy0; y += u * 0.36, k++) {
      seg(Br, chx0, y, chx1, y, ok, 0, 4);
      for (let x = chx0 + (k % 2 ? u * 0.28 : u * 0.56); x < chx1; x += u * 0.56)
        seg(Br, x, y, x, y - u * 0.36, ok, 0, 3);
    }
    hatch(
      Br,
      [
        [chx1, chy1],
        [chx1 + chs, chy1 - chs * 0.45],
        [chx1 + chs, chy0 + u * 0.6],
        [chx1, chy0 + u * 0.35],
      ],
      1.3,
      u * 0.22,
      ok,
      3,
    );
    // shade on the side wall under the eave
    hatch(T, [Q(10, 8, 0), Q(10, 8, 1), Q(10, 7.2, 1), Q(10, 7.2, 0)], 0, u * 0.2, ok, 4);
    c.globalAlpha = cg;
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.15;
    c.stroke(H);
    c.lineWidth = lw * 0.5;
    c.stroke(T);
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.6;
    c.globalAlpha = cg * 0.9;
    c.stroke(Br);
    // smoke from the chimney, drifting with the scroll
    const sg = sm(a * 2 - 0.9);
    if (sg > 0.02) {
      const Sm = new Path2D(),
        sx = (chx0 + chx1) / 2,
        sy = chy1 - u * 0.3;
      for (let k = 0; k < 2; k++)
        trace(
          Sm,
          50,
          (t) => {
            const tt = t * sg;
            return [
              sx + tt * u * 6 + Math.sin(tt * 9 + p * 2 + k * 1.5) * u * (0.4 + tt * 1.2),
              sy - tt * u * 7 - k * u * 0.4 + Math.cos(tt * 7 + p * 1.6 + k * 2) * u * 0.3,
            ];
          },
          ok,
          0,
        );
      c.globalAlpha = sg * 0.55;
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.7;
      c.stroke(Sm);
    }
    // ground, path to the door, front pine
    const G = new Path2D();
    seg(G, A.x0 - u * 4, gy + lift * 0.2, wx0 - u * 2, gy, ok, 0, 6);
    for (let k = 0; k < 70; k++) {
      const x = gx - u * 6 + R(k, 51) * (kx + u * 24),
        y = gy + u * (0.3 + R(k, 52) * 3.2),
        l = u * (0.3 + R(k, 53) * 0.6);
      seg(G, x, y, x + (R(k, 54) - 0.5) * l, y - l, ok, 0, 3);
    }
    const dm = Q(5, 0, 0);
    pl(
      G,
      [
        [dm[0] - u * 1.2, dm[1]],
        [dm[0] - u * 1.6, dm[1] + u * 2],
        [dm[0] - u * 2.8, dm[1] + u * 4],
      ],
      ok,
      4,
    );
    pl(
      G,
      [
        [dm[0] + u * 1.2, dm[1]],
        [dm[0] + u * 0.9, dm[1] + u * 2],
        [dm[0] + u * 0.2, dm[1] + u * 4],
      ],
      ok,
      4,
    );
    c.globalAlpha = cg;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.55;
    c.stroke(G);
    wpine(c, O, gx - u * 4.5 - dp * S * 0.08, gy + u * 1.2, 26 * u, 71, sm(a * 2 - 0.3), cg, 1.1);
    // measured-drawing dimensions: 10 ft, 15 ft, 8 ft posts, and the cost
    const dg = sm(a * 2.2 - 1.1);
    if (dg > 0.02) {
      c.globalAlpha = dg;
      const Dm = new Path2D(),
        tk = u * 0.45,
        y0 = gy + u * 1.6;
      const dim = (x1, y1, x2, y2, nx, ny) => {
        const ex = x1 + (x2 - x1) * dg,
          ey = y1 + (y2 - y1) * dg;
        seg(Dm, x1, y1, ex, ey, ok, 0, 4);
        seg(Dm, x1 - nx * tk, y1 - ny * tk, x1 + nx * tk, y1 + ny * tk, ok, 0, 3);
        if (dg > 0.97) seg(Dm, x2 - nx * tk, y2 - ny * tk, x2 + nx * tk, y2 + ny * tk, ok, 0, 3);
      };
      dim(F0[0], y0, F1[0], y0, 0, 1);
      dim(F1[0] + u * 0.3, y0, F1[0] + u * 0.3 + kx, y0 + ky, 0.4, 1);
      dim(F0[0] - u * 1.4, F0[1], F0[0] - u * 1.4, F3[1], 1, 0);
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.7;
      c.stroke(Dm);
      const fs = Math.max(8, u * 0.95);
      lab(c, O, '10 FT', (F0[0] + F1[0]) / 2, y0 + fs * 1.25, fs, 'center', acc);
      lab(c, O, '15 FT', F1[0] + kx * 0.55 + u * 1.2, y0 + ky * 0.55 + fs * 1.5, fs, 'left', acc);
      lab(c, O, '8 FT', F0[0] - u * 1.9, (F0[1] + F3[1]) / 2 + fs * 0.35, fs, 'right', acc);
      lab(c, O, 'COST OF MATERIALS $28.12½', (F0[0] + F1[0] + kx) / 2, y0 + fs * 3, fs * 0.85, 'center', ink2);
    }
    c.globalAlpha = 1;
  }

  /* Walden Pond, a reduced plan, 1846 */

  /* cutaway of the one room */

  /* ================= WHITMAN ================= */
  function book(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper, sc } = O;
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
    const B = (x, y) => [ax + x * cr - y * sr, ay + x * sr + y * cr]; // x across the cover, y up negative, pivot at the foot
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const E = new Path2D(),
      Cl = new Path2D(),
      Bl = new Path2D(),
      G = new Path2D(),
      GT = new Path2D();
    const th = bw * 0.075,
      tx = th * 0.95,
      ty = -th * 0.45;
    const cov = [B(-bw / 2, 0), B(bw / 2, 0), B(bw / 2, -bh), B(-bw / 2, -bh)];
    const pages = [
        B(bw / 2, -bh * 0.006),
        B(bw / 2 + tx, -bh * 0.006 + ty),
        B(bw / 2 + tx, -bh + ty),
        B(bw / 2, -bh),
      ],
      top = [B(-bw / 2, -bh), B(bw / 2, -bh), B(bw / 2 + tx, -bh + ty), B(-bw / 2 + tx, -bh + ty)];
    c.globalAlpha = ga;
    for (const P of [pages, top, cov]) fillP(c, P, paper);
    c.globalAlpha = ga * 0.08;
    fillP(c, cov, ink);
    c.globalAlpha = ga;
    pc(E, cov, ok, 4);
    pc(E, pages, ok, 4);
    pc(E, top, ok, 4);
    // gilt page edges
    for (let k = 1; k < 6; k++) {
      const f = k / 6,
        a1 = [pages[0][0] + (pages[1][0] - pages[0][0]) * f, pages[0][1] + (pages[1][1] - pages[0][1]) * f],
        a2 = [pages[3][0] + (pages[2][0] - pages[3][0]) * f, pages[3][1] + (pages[2][1] - pages[3][1]) * f];
      seg(GT, a1[0], a1[1], a2[0], a2[1], ok, 0, 5);
    }
    // green cloth: fine diagonal grain over the board
    hatch(Cl, cov, 0.9, Math.max(2.2, bw * 0.022), ok, 6);
    // the rounded spine edge, with bands
    const sp = bw * 0.1;
    pl(E, [B(-bw / 2 + sp, 0), B(-bw / 2 + sp, -bh)], ok, 5);
    hatch(
      Cl,
      [B(-bw / 2, 0), B(-bw / 2 + sp, 0), B(-bw / 2 + sp, -bh), B(-bw / 2, -bh)],
      -0.9,
      Math.max(1.8, bw * 0.016),
      ok,
      5,
    );
    for (const f of [0.12, 0.14, 0.86, 0.88]) {
      pl(E, [B(-bw / 2, -bh * f), B(-bw / 2 + sp, -bh * f)], ok, 3);
    }
    // blind-stamped frames
    for (const m of [0.06, 0.085]) {
      const q = [
        B(-bw / 2 + sp + bw * m * 0.6, -bh * m * 0.7),
        B(bw / 2 - bw * m, -bh * m * 0.7),
        B(bw / 2 - bw * m, -bh + bh * m * 0.7),
        B(-bw / 2 + sp + bw * m * 0.6, -bh + bh * m * 0.7),
      ];
      pc(Bl, q, ok, 4);
    }
    // blind-stamped flowers: branches at the top, a vertical axis of flowers below the title, an ornament at the foot
    const mx = sp / 2,
      flower = (x, y, r) => {
        for (let k = 0; k < 5; k++) {
          const an = (k / 5) * TAU;
          const q = B(x + Math.cos(an) * r * 0.9, y + Math.sin(an) * r * 0.9);
          ell(Bl, q[0], q[1], r * 0.55, r * 0.32, ok, an + rot);
        }
        const q = B(x, y);
        circ(Bl, q[0], q[1], r * 0.25, ok);
      };
    const fg = sm(a * 2 - 0.5);
    if (fg > 0.02) {
      pl(Bl, [B(mx, -bh * 0.5), B(mx, -bh * 0.13)], ok, 4);
      for (let k = 0; k < 3; k++) {
        const y = -bh * (0.46 - k * 0.11);
        flower(mx, y, bw * 0.035);
        for (const sd of [-1, 1]) {
          const l1 = B(mx, y + bh * 0.04),
            l2 = B(mx + sd * bw * 0.08, y + bh * 0.015);
          pl(Bl, [l1, [(l1[0] + l2[0]) / 2, (l1[1] + l2[1]) / 2 - bw * 0.02], l2], ok, 3);
        }
      }
      for (const sd of [-1, 1]) {
        const pts = [],
          yb = -bh * 0.89;
        for (let i = 0; i <= 20; i++) {
          const t = i / 20;
          pts.push(B(mx + sd * bw * 0.36 * t, yb + Math.sin(t * PI) * bh * 0.03 - t * bh * 0.01));
        }
        pl(Bl, pts, ok, 4);
        for (let k = 1; k < 5; k++) {
          const t = k / 5,
            q = B(mx + sd * bw * 0.36 * t, yb + Math.sin(t * PI) * bh * 0.03 - t * bh * 0.01);
          ell(Bl, q[0], q[1] - bw * 0.015, bw * 0.022, bw * 0.01, ok, -sd * 0.8 + rot);
        }
      }
      flower(mx, -bh * 0.1, bw * 0.045);
    }
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.1;
    c.stroke(E);
    c.globalAlpha = ga * 0.38;
    c.lineWidth = lw * 0.5;
    c.stroke(Cl);
    c.globalAlpha = ga * 0.85;
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.7;
    c.stroke(Bl);
    c.globalAlpha = ga;
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.6;
    c.stroke(GT);
    // the gilt title, letters sprouting leaves and spreading roots
    const tg = sm(a * 2 - 0.35),
      fs = bw * 0.19;
    if (tg > 0.02) {
      const lines = [
        ['Leaves', -bh * 0.72],
        ['of Grass', -bh * 0.72 + fs * 1.25],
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
        c.fillStyle = acc;
        c.globalAlpha = tg;
        const TT = new Path2D();
        lines.forEach(([t, y], li) => {
          c.fillText(t, mx, y);
          const tw = c.measureText(t).width,
            n = t.length;
          for (let k = 0; k < n; k++) {
            if (t[k] == ' ') continue;
            const x = mx - tw / 2 + (tw * (k + 0.5)) / n,
              sd = R(k, 81 + li) < 0.5 ? -1 : 1,
              s = fs;
            if (R(k, 82 + li) < 0.7) {
              let rx = x,
                ry = y + s * 0.04;
              TT.moveTo(rx, ry);
              for (let j = 1; j <= 6; j++) {
                rx += (R(k * 7 + j, 83 + li) - 0.5) * s * 0.18;
                ry += s * 0.075 * tg;
                TT.lineTo(rx, ry);
                if (j == 3 && R(k, 86 + li) < 0.6) {
                  TT.lineTo(rx + sd * s * 0.12, ry + s * 0.1 * tg);
                  TT.moveTo(rx, ry);
                }
              }
              if (R(k, 84 + li) < 0.5) {
                TT.moveTo(x, y + s * 0.12);
                TT.quadraticCurveTo(x + sd * s * 0.12, y + s * 0.2, x + sd * s * 0.18, y + s * 0.3 * tg);
              }
            }
            if (R(k, 85 + li) < 0.55) {
              const yt = y - s * 0.7,
                lx = x + sd * s * 0.16,
                ly = yt - s * 0.26 * tg;
              TT.moveTo(x, yt);
              TT.quadraticCurveTo(x, yt - s * 0.14, lx, ly);
              TT.moveTo(lx, ly);
              TT.quadraticCurveTo(lx + sd * s * 0.12, ly - s * 0.07, lx + sd * s * 0.22, ly + s * 0.02);
              TT.quadraticCurveTo(lx + sd * s * 0.08, ly + s * 0.08, lx, ly);
            }
          }
        });
        c.strokeStyle = acc;
        c.lineWidth = Math.max(0.5, fs * 0.035);
        c.stroke(TT);
        c.restore();
      }
    }
    // grass at the foot of the book
    const gg = sm(a * 2 - 0.2);
    if (gg > 0.02) {
      const N = Math.round(bw / 2);
      for (let i = 0; i < N; i++) {
        const x = bx - bw * 1.1 + R(i, 91) * bw * 2.5,
          hh = bw * (0.08 + 0.28 * R(i, 92)) * gg,
          lean = (R(i, 93) - 0.4) * hh * 0.6 + Math.sin(p * 2 + i) * hh * 0.05,
          P = R(i, 94) < 0.12 ? GT : G;
        trace(P, 8, (t) => [x + lean * t * t, gy + 2 - hh * t], ok, 0);
      }
      seg(G, bx - bw * 1.2, gy + 1, bx + bw * 1.4, gy + 1, ok, 0, 6);
    }
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.6;
    c.stroke(G);
    c.strokeStyle = acc;
    c.stroke(GT);
    const lg = sm(a * 2.2 - 1.1);
    if (lg > 0.02) {
      c.globalAlpha = lg;
      const f = Math.max(8, bw * 0.07);
      lab(c, O, 'BROOKLYN · 1855 · 795 COPIES', bx + tx / 2, gy + f * 2, f, 'center', ink2);
    }
    c.globalAlpha = 1;
  }

  /* ================= FOOTBALL ================= */
  function goalie(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      lw = Math.max(0.5, 0.75 * sc),
      ga = sm(a * 1.7);
    // the title runs nearly full width, so the scene sits in the band beneath it
    const x1 = w - Math.max(18, w * 0.035),
      gy = cy + S * 0.84,
      gw = Math.min(S * 1.9, w * 0.34),
      gh = Math.min(S * 0.5, gw * 0.34),
      gx1 = x1 - S * 0.12,
      gx0 = gx1 - gw;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // the Beskid foothills, low behind the town
    const Hl = new Path2D(),
      Th = new Path2D(),
      hgx = Math.max(w * 0.35, gx0 - S * 1.6) - dp * S * 0.04,
      hill = (t, j) =>
        gy -
        S * (0.22 + 0.09 * j) +
        S * (0.05 + 0.03 * j) * Math.sin(t * (3 + j) + j * 2) +
        S * 0.02 * Math.sin(t * 11 + j);
    for (let j = 0; j < 2; j++) trace(Hl, 80, (t) => [hgx + (x1 + S * 0.3 - hgx) * t, hill(t, j)], ok, 0);
    for (let j = 0; j < 30; j++) {
      const t = R(j, 5),
        x = hgx + (x1 + S * 0.3 - hgx) * t,
        y = hill(t, 0);
      seg(Th, x, y + 2, x - S * 0.02, y + S * 0.05, ok, 0, 3);
    }
    c.globalAlpha = ga * 0.5;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.7;
    c.stroke(Hl);
    c.lineWidth = lw * 0.4;
    c.stroke(Th);
    // the town: roofs and the church tower with its baroque helmet and lantern
    const tg = sm(a * 1.8 - 0.2),
      ry = (1 - tg) * S * 0.2,
      TW = S * 0.12,
      TH = S * 0.56,
      tx = gx0 - TW * 1.2 - dp * S * 0.08,
      tb = gy - S * 0.05 + ry,
      RF = new Path2D(),
      RH = new Path2D(),
      Tw = new Path2D();
    let x = tx - S * 0.9 - dp * S * 0.04,
      k = 0;
    const roofs = [];
    while (x < x1 + S * 0.1) {
      const ww = S * (0.15 + 0.1 * R(k, 21)),
        hh = S * (0.07 + 0.05 * R(k, 22));
      if (Math.abs(x + ww / 2 - tx) > TW * 1.1)
        roofs.push([
          [x, tb],
          [x, tb - hh],
          [x + ww * 0.5, tb - hh - ww * 0.32],
          [x + ww, tb - hh],
          [x + ww, tb],
        ]);
      x += ww * 1.04;
      k++;
    }
    const hb = tb - TH * 0.6,
      tw = [
        [tx - TW / 2, tb],
        [tx - TW / 2, hb],
        [tx + TW / 2, hb],
        [tx + TW / 2, tb],
      ];
    const helm = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24,
        yy = hb - t * TH * 0.26,
        rr = TW * 0.6 * (t < 0.22 ? 1 + t * 0.4 : Math.sin(PI * 0.5 * (1 - (t - 0.22) / 0.78)) * 1.09 + 0.05);
      helm.push([tx - rr, yy]);
    }
    const helmR = helm.map(([xx, yy]) => [2 * tx - xx, yy]).reverse(),
      hp = [...helm, ...helmR],
      ht = hb - TH * 0.26;
    c.globalAlpha = tg;
    for (const q of roofs) {
      fillP(c, q, paper);
      pl(RF, q, ok, 4);
      hatch(RH, q, 0.9, Math.max(2, S * 0.022), ok, 4);
    }
    fillP(c, tw, paper);
    fillP(c, hp, paper);
    pl(Tw, tw, ok, 4);
    pc(Tw, hp, ok, 3);
    seg(Tw, tx - TW * 0.62, hb, tx + TW * 0.62, hb, ok, 0, 3);
    const lh = ht - TH * 0.08;
    pl(
      Tw,
      [
        [tx - TW * 0.13, ht],
        [tx - TW * 0.13, lh],
        [tx + TW * 0.13, lh],
        [tx + TW * 0.13, ht],
      ],
      ok,
      3,
    );
    const bulb = [];
    for (let i = 0; i <= 14; i++) {
      const an = PI + (i / 14) * PI;
      bulb.push([tx + Math.cos(an) * TW * 0.2, lh + Math.sin(an) * TW * 0.28]);
    }
    pl(Tw, bulb, ok, 3);
    const ctop = lh - TW * 0.28;
    seg(Tw, tx, ctop, tx, ctop - TH * 0.09, ok, 0, 3);
    seg(Tw, tx - TW * 0.12, ctop - TH * 0.06, tx + TW * 0.12, ctop - TH * 0.06, ok, 0, 3);
    for (const y of [tb - TH * 0.12, tb - TH * 0.34])
      pl(
        Tw,
        [
          [tx - TW * 0.13, y],
          [tx - TW * 0.13, y - TH * 0.1],
          [tx, y - TH * 0.13],
          [tx + TW * 0.13, y - TH * 0.1],
          [tx + TW * 0.13, y],
        ],
        ok,
        3,
      );
    circ(Tw, tx, hb + TH * 0.08, TW * 0.22, ok);
    seg(Tw, tx, hb + TH * 0.08, tx, hb + TH * 0.08 - TW * 0.15, ok, 0, 2);
    seg(Tw, tx, hb + TH * 0.08, tx + TW * 0.11, hb + TH * 0.08, ok, 0, 2);
    hatch(
      RH,
      [
        [tx + TW * 0.18, tb],
        [tx + TW / 2, tb],
        [tx + TW / 2, hb],
        [tx + TW * 0.18, hb],
      ],
      0,
      Math.max(1.8, S * 0.017),
      ok,
      4,
    );
    hatch(RH, [...helmR, [tx, ht]], -0.6, Math.max(1.8, S * 0.017), ok, 3);
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.stroke(RF);
    c.stroke(Tw);
    c.lineWidth = lw * 0.4;
    c.globalAlpha = tg * 0.7;
    c.stroke(RH);
    // the school field, scuffed in the goalmouth
    const Fd = new Path2D();
    seg(Fd, tx - S * 0.9, gy, x1, gy, ok, 0, 6);
    for (let i = 0; i < 80; i++) {
      const xx = tx - S * 0.8 + R(i, 41) * (x1 - tx + S * 0.8),
        yy = gy + S * 0.03 + R(i, 42) * S * 0.32,
        l = S * (0.02 + 0.025 * R(i, 43));
      seg(Fd, xx, yy, xx + (R(i, 44) - 0.5) * l, yy - l, ok, 0, 3);
    }
    for (let i = 0; i < 10; i++) {
      const xx = gx0 + gw * (0.3 + 0.4 * R(i, 46)),
        yy = gy + S * (0.04 + 0.08 * R(i, 47)),
        l = gw * (0.04 + 0.06 * R(i, 48));
      seg(Fd, xx, yy, xx + l, yy + l * 0.05, ok, 0, 3);
    }
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.5;
    c.stroke(Fd);
    // the goal: rough timber posts and crossbar, lashed at the corners, no net
    const gg = sm(a * 1.8 - 0.3);
    if (gg > 0.02) {
      const Gp = new Path2D(),
        Gg = new Path2D(),
        pw = Math.max(3, gw * 0.024),
        top = gy - gh * gg;
      const post = (xx) => {
        const q = [
          [xx - pw / 2, gy],
          [xx - pw / 2 + 1, top],
          [xx + pw / 2 + 1, top],
          [xx + pw / 2, gy],
        ];
        fillP(c, q, paper);
        pl(Gp, q, ok, 4);
        for (let y = gy - pw * 2, j = 0; y > top + pw; j++) {
          seg(Gg, xx - pw * 0.3, y, xx + pw * 0.2, y - pw * 1.4, ok, 0, 3);
          y -= pw * (2 + R(xx | 0, j) * 2);
        }
      };
      post(gx0);
      post(gx1);
      const bar = [
        [gx0 - pw / 2, top - pw],
        [gx1 + pw / 2, top - pw * 0.6],
        [gx1 + pw / 2, top + pw * 0.3],
        [gx0 - pw / 2, top],
      ];
      fillP(c, bar, paper);
      pc(Gp, bar, ok, 4);
      for (let xx = gx0 + pw * 3, j = 0; xx < gx1 - pw * 2; j++) {
        seg(Gg, xx, top - pw * 0.55, xx + pw * 2, top - pw * 0.45, ok, 0, 3);
        xx += pw * (3 + R(j, 9) * 4);
      }
      for (const xx of [gx0, gx1])
        for (let j = 0; j < 3; j++)
          seg(Gg, xx - pw * 0.8, top + pw * (0.5 + j * 0.5), xx + pw * 0.8, top - pw * (0.2 - j * 0.5), ok, 0, 2);
      // a flat cap hung on the post
      const cpx = gx1,
        cpy = top + gh * 0.22,
        cs = gw * 0.05,
        cap = [];
      for (let i = 0; i <= 16; i++) {
        const t = PI + (i / 16) * PI;
        cap.push([cpx + Math.cos(t) * cs, cpy + Math.sin(t) * cs * 0.55]);
      }
      cap.push([cpx + cs * 1.5, cpy + cs * 0.1], [cpx - cs, cpy + cs * 0.05]);
      fillP(c, cap, paper);
      pc(Gp, cap, ok, 3);
      hatch(Gg, cap, 0.7, cs * 0.18, ok, 3);
      c.globalAlpha = gg;
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.1;
      c.stroke(Gp);
      c.lineWidth = lw * 0.5;
      c.stroke(Gg);
    }
    // the homemade rag ball: a lumpy bundle of cloth patches, bound crosswise with string, flying at the goal
    const bg = sm(a * 2 - 0.6);
    if (bg > 0.02) {
      const br = Math.max(7, gw * 0.085),
        t = bg,
        bx = gx0 + gw * (0.08 + 0.4 * t) + dp * S * 0.3,
        by = gy - gh * (0.2 + 0.55 * Math.sin(t * PI * 0.8)) - dp * S * 0.12,
        spin = p * 2.5 + t * 1.5;
      const Bl = new Path2D(),
        Bp = new Path2D(),
        Bs = new Path2D(),
        Mo = new Path2D(),
        out = [];
      for (let i = 0; i <= 28; i++) {
        const an = (i / 28) * TAU,
          rr = br * (1 + 0.07 * Math.sin(an * 5 + 1) + 0.05 * Math.sin(an * 3 + 2));
        out.push([bx + Math.cos(an) * rr, by + Math.sin(an) * rr]);
      }
      fillP(c, out, paper);
      pc(Bl, out, ok, 3);
      hatch(
        Bp,
        out.filter((q, i) => i > 8 && i < 22),
        -0.8,
        Math.max(1.5, br * 0.16),
        ok,
        3,
      );
      for (let j = 0; j < 3; j++) {
        const a0 = spin + j * 2.1;
        trace(
          Bp,
          10,
          (u) => {
            const an = a0 + u * 1.2;
            return [
              bx + Math.cos(an) * br * (0.55 + 0.2 * Math.sin(u * PI)),
              by + Math.sin(an) * br * (0.55 + 0.2 * Math.sin(u * PI)),
            ];
          },
          ok,
          0,
        );
      }
      for (const off of [0, PI / 2]) ell(Bs, bx, by, br * 1.03, br * 0.3, ok, spin * 0.5 + off + 0.4);
      const kn = [bx + Math.cos(spin * 0.5 + 0.4) * 0, by];
      circ(Bs, kn[0], kn[1], br * 0.16, ok);
      for (let j = 0; j < 3; j++) {
        const yy = by + (j - 1) * br * 0.45;
        trace(Mo, 12, (u) => [bx - br * 1.5 - u * gw * 0.22, yy + (j - 1) * u * br * 0.3], ok, 0);
      }
      c.globalAlpha = bg;
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.1;
      c.stroke(Bl);
      c.lineWidth = lw * 0.45;
      c.stroke(Bp);
      c.strokeStyle = acc;
      c.lineWidth = lw * 1.2;
      c.stroke(Bs);
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.5;
      c.globalAlpha = bg * 0.6;
      c.stroke(Mo);
    }
    const lg = sm(a * 2.2 - 1.1);
    if (lg > 0.02) {
      c.globalAlpha = lg;
      const f = Math.max(8, S * 0.055);
      lab(c, O, 'WADOWICE · LOLEK IN GOAL', gx0 + gw / 2, gy + S * 0.28 + f, f, 'center', ink2);
    }
    c.globalAlpha = 1;
  }

  /* ================= NAVIGATORS ================= */
  const starsAt = (c, O, x0, y0, x1, y1, n, seed) => {
    const { ok, ink, acc, a, sc, p } = O,
      P = new Path2D(),
      Q = new Path2D();
    for (let i = 0; i < n; i++) {
      if (R(i, seed) > a * 1.2) continue;
      const x = x0 + R(i, seed + 1) * (x1 - x0) + (p - O.i) * O.S * 0.1 * R(i, seed + 4),
        y = y0 + R(i, seed + 2) * (y1 - y0),
        r = (0.5 + R(i, seed + 3) * 1.1) * sc;
      dot(R(i, seed + 5) < 0.07 ? Q : P, x, y, r, ok);
    }
    c.fillStyle = ink;
    c.globalAlpha = sm(a * 2) * 0.7;
    c.fill(P);
    c.fillStyle = acc;
    c.fill(Q);
    c.globalAlpha = 1;
  };
  function course(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      lw = Math.max(0.5, 0.75 * sc),
      A = area(O),
      ga = sm(a * 1.7);
    const x0 = A.x0,
      x1 = A.x1,
      W = x1 - x0,
      ox = x0 + W * 0.12,
      oy = cy - S * 1.05,
      by = Math.min(h - 24, cy + S * 1.25),
      bxc = x0 + W * 0.58;
    starsAt(c, O, x0 - S * 0.3, cy - S * 1.6, x1, cy + S * 1.5, Math.round(W * 0.35), 300);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // the futures: a branching fan of possible paths, forking and fading
    const Fu = [new Path2D(), new Path2D(), new Path2D()],
      fg = sm(a * 1.6);
    const grow = (x, y, ang, len, d, id) => {
      if (d > 5) return;
      const bend = (R(id, 7) - 0.5) * 0.9 + Math.sin(p * 1.2 + id) * 0.08,
        n = 10,
        pts = [];
      let xx = x,
        yy = y,
        an = ang;
      const L = len * Math.min(1, fg * 1.6 - d * 0.18);
      if (L < 2) return;
      for (let i = 0; i <= n; i++) {
        pts.push([xx, yy]);
        an += bend / n;
        xx += (Math.cos(an) * L) / n;
        yy += (Math.sin(an) * L) / n;
      }
      pl(Fu[Math.min(2, d >> 1)], pts, ok, 4);
      const k = R(id, 8) < 0.25 ? 3 : 2;
      for (let j = 0; j < k; j++)
        grow(
          xx,
          yy,
          an + (j - (k - 1) / 2) * (0.5 + 0.3 * R(id, j + 9)),
          len * (0.72 + 0.15 * R(id, j + 12)),
          d + 1,
          id * 3 + j + 1,
        );
    };
    for (let j = 0; j < 5; j++) grow(ox, oy, -0.5 + j * 0.42 + dp * 0.05, S * 0.42, 0, j + 1);
    c.strokeStyle = ink2;
    [0.85, 0.5, 0.25].forEach((al, i) => {
      c.globalAlpha = ga * al;
      c.lineWidth = lw * (0.75 - i * 0.18);
      c.stroke(Fu[i]);
    });
    // the clear, safe course: one straight line down a narrowing corridor into a flat, still basin
    const cg = sm(a * 1.9 - 0.4),
      ex = bxc,
      ey = by - S * 0.12,
      tx = ox + (ex - ox) * cg,
      ty = oy + (ey - oy) * cg,
      Cw = new Path2D(),
      Ch = new Path2D(),
      Sf = new Path2D(),
      Mt = new Path2D();
    const nx = -(ey - oy),
      ny = ex - ox,
      nl = Math.hypot(nx, ny),
      ux = nx / nl,
      uy = ny / nl;
    const wall = (sd) => {
      const pts = [];
      for (let i = 0; i <= 30; i++) {
        const t = i / 30,
          wd = S * (0.32 * (1 - t) + 0.04);
        pts.push([ox + (ex - ox) * t + sd * ux * wd, oy + (ey - oy) * t + sd * uy * wd]);
      }
      return pts;
    };
    if (cg > 0.02) {
      for (const sd of [-1, 1]) {
        const wl = wall(sd);
        pl(Cw, wl.slice(0, Math.max(2, Math.round(31 * cg))), ok, 4);
        for (let i = 1; i < 30; i++) {
          if (i / 30 > cg) break;
          const q = wl[i],
            l = S * 0.07 * (1 - i / 40);
          seg(Ch, q[0], q[1], q[0] + sd * ux * l, q[1] + sd * uy * l, ok, 0, 3);
        }
      }
      seg(Sf, ox, oy, tx, ty, ok, 0, 4);
      for (let t = 0.05; t < cg; t += 0.05) {
        const q = [ox + (ex - ox) * t, oy + (ey - oy) * t];
        seg(
          Sf,
          q[0] - ux * S * 0.025,
          q[1] - uy * S * 0.025,
          q[0] + ux * S * 0.025,
          q[1] + uy * S * 0.025,
          ok,
          0,
          3,
        );
      }
      for (let i = 0; i < 40; i++) {
        const t = (R(i, 21) + p * 0.07 * (1 + R(i, 22))) % 1;
        if (t > cg) continue;
        const wd = S * (0.3 * (1 - t) + 0.03) * (R(i, 23) - 0.5) * 2;
        dot(Mt, ox + (ex - ox) * t + ux * wd, oy + (ey - oy) * t + uy * wd, Math.max(0.7, S * 0.006), ok);
      }
    }
    c.globalAlpha = cg;
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.stroke(Cw);
    c.lineWidth = lw * 0.5;
    c.stroke(Ch);
    c.strokeStyle = acc;
    c.lineWidth = lw * 1.6;
    c.stroke(Sf);
    c.fillStyle = acc;
    c.fill(Mt);
    // stagnation: a flat, still basin, its surface ruled level
    const bg = sm(a * 2 - 0.9);
    if (bg > 0.02) {
      const Bs = new Path2D(),
        Bh = new Path2D(),
        bw = S * 0.75,
        bh = S * 0.16;
      ell(Bs, ex, ey + bh * 0.4, bw * bg, bh * bg, ok);
      for (let k = 1; k < 6; k++) {
        const f = k / 6,
          yy = ey + bh * 0.4 - bh * bg + f * bh * 2 * bg,
          hw = bw * bg * Math.sqrt(Math.max(0, 1 - Math.pow(1 - f * 2, 2))) * 0.92;
        seg(Bh, ex - hw, yy, ex + hw, yy, ok, 0, 5);
      }
      c.globalAlpha = bg;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.9;
      c.stroke(Bs);
      c.lineWidth = lw * 0.45;
      c.globalAlpha = bg * 0.7;
      c.stroke(Bh);
    }
    // the heighliner at the origin, small
    const Hl = new Path2D(),
      hl = S * 0.32,
      hq = [
        [ox - hl * 0.55, oy - hl * 0.08],
        [ox + hl * 0.45, oy - hl * 0.08],
        [ox + hl * 0.55, oy],
        [ox + hl * 0.45, oy + hl * 0.08],
        [ox - hl * 0.55, oy + hl * 0.08],
      ];
    pc(Hl, hq, ok, 3);
    for (let k = 1; k < 8; k++) {
      const xx = ox - hl * 0.55 + k * hl * 0.125;
      seg(Hl, xx, oy - hl * 0.08, xx, oy + hl * 0.08, ok, 0, 2);
    }
    c.globalAlpha = ga;
    fillP(c, hq, paper);
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.stroke(Hl);
    c.globalAlpha = 1;
  }

  K.register('thoreau', { id: 'cabin', label: 'The house, 10 × 15', draw: cabin });

  K.register('whitman', { id: 'book', label: '1855 first edition', draw: book });

  K.register('football', { id: 'goalie', label: 'Lolek in goal', draw: goalie });

  K.register('navigators', { id: 'course', label: 'The safe course', draw: course });

})();
