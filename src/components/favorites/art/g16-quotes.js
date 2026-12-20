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
  const chaikin = (pts, n) => {
    for (let k = 0; k < n; k++) {
      const o = [];
      for (let i = 0; i < pts.length; i++) {
        const A = pts[i],
          B = pts[(i + 1) % pts.length];
        o.push(
          [A[0] * 0.75 + B[0] * 0.25, A[1] * 0.75 + B[1] * 0.25],
          [A[0] * 0.25 + B[0] * 0.75, A[1] * 0.25 + B[1] * 0.75],
        );
      }
      pts = o;
    }
    return pts;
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
  const WALDEN = (() => {
    const P = [
      [-1, 0.06],
      [-0.96, -0.1],
      [-0.86, -0.2],
      [-0.74, -0.25],
      [-0.66, -0.38],
      [-0.6, -0.55],
      [-0.5, -0.64],
      [-0.4, -0.6],
      [-0.35, -0.46],
      [-0.3, -0.34],
      [-0.15, -0.34],
      [0.02, -0.4],
      [0.2, -0.38],
      [0.38, -0.44],
      [0.56, -0.4],
      [0.74, -0.32],
      [0.88, -0.2],
      [0.98, -0.04],
      [0.99, 0.12],
      [0.9, 0.24],
      [0.74, 0.32],
      [0.55, 0.36],
      [0.38, 0.44],
      [0.18, 0.47],
      [0, 0.43],
      [-0.2, 0.4],
      [-0.38, 0.34],
      [-0.56, 0.31],
      [-0.74, 0.27],
      [-0.88, 0.2],
    ];
    return chaikin(P, 2);
  })();
  const inPoly = (x, y, P) => {
    let s = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [xi, yi] = P[i],
        [xj, yj] = P[j];
      if (yi > y != yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) s = !s;
    }
    return s;
  };
  const wDepth = (x, y) => {
    const dx = (x - 0.14) / 1.12,
      dy = y / (y < 0 ? 0.42 : 0.47);
    return Math.max(0, 1 - Math.pow(dx * dx + dy * dy, 0.8));
  };
  function survey(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      lw = Math.max(0.5, 0.75 * sc),
      A = area(O),
      ga = sm(a * 1.8);
    const sx = Math.min((A.x1 - A.x0) * 0.46, S * 1.75, w * 0.3),
      sy = sx,
      cx = (A.x0 + A.x1) / 2 + sx * 0.04,
      my = cy - S * 0.12 - dp * S * 0.06,
      rot = -0.04 + dp * 0.03,
      cr = Math.cos(rot),
      sr = Math.sin(rot);
    const M = (x, y) => {
      const X = x * sx,
        Y = y * sy;
      return [cx + X * cr - Y * sr, my + X * sr + Y * cr];
    };
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const sh = WALDEN.map(([x, y]) => M(x, y)),
      dg = sm(a * 1.6);
    const Sh = new Path2D(),
      Tk = new Path2D(),
      Ln = new Path2D(),
      Pr = new Path2D(),
      Ph = new Path2D(),
      Ac = new Path2D();
    const n = sh.length,
      nd = Math.round(n * dg);
    poly(Sh, dens(sh.slice(0, nd + 1).concat(dg > 0.99 ? [sh[0]] : []), 4), ok);
    // shore hachures, ticked outward
    for (let i = 0; i < nd; i++) {
      const A1 = sh[i],
        B1 = sh[(i + 1) % n],
        nx = B1[1] - A1[1],
        ny = -(B1[0] - A1[0]),
        L = Math.hypot(nx, ny) || 1,
        l = sx * (0.025 + 0.02 * R(i, 61));
      seg(Tk, A1[0], A1[1], A1[0] - (nx / L) * l, A1[1] - (ny / L) * l, ok, 0, 3);
    }
    // the two lines: greatest length A-B and greatest breadth C-D, crossing at the deepest point
    const lg = sm(a * 2 - 0.7),
      Ap = M(-1.08, 0.06),
      Bp = M(1.07, 0.01),
      Cp = M(0.14, -0.5),
      Dp = M(0.14, 0.56);
    if (lg > 0.02) {
      for (let t = 0; t < lg; t += 0.03) {
        const t2 = Math.min(t + 0.018, 1);
        seg(
          Ln,
          Ap[0] + (Bp[0] - Ap[0]) * t,
          Ap[1] + (Bp[1] - Ap[1]) * t,
          Ap[0] + (Bp[0] - Ap[0]) * t2,
          Ap[1] + (Bp[1] - Ap[1]) * t2,
          ok,
          0,
          4,
        );
        seg(
          Ln,
          Cp[0] + (Dp[0] - Cp[0]) * t,
          Cp[1] + (Dp[1] - Cp[1]) * t,
          Cp[0] + (Dp[0] - Cp[0]) * t2,
          Cp[1] + (Dp[1] - Cp[1]) * t2,
          ok,
          0,
          4,
        );
      }
    }
    // soundings
    const fs = Math.max(7, sx * 0.052),
      sg = sm(a * 2 - 0.5);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = ink2;
    if (sg > 0.02) {
      c.globalAlpha = sg;
      c.font = `${fs}px ${MONO}`;
      let k = 0;
      for (let gy = -0.56; gy < 0.5; gy += 0.13)
        for (let gx = -0.96; gx < 1; gx += 0.15) {
          k++;
          const x = gx + (R(k, 71) - 0.5) * 0.08 + (Math.round(gy / 0.13) % 2) * 0.07,
            y = gy + (R(k, 72) - 0.5) * 0.06;
          if (!inPoly(x, y, WALDEN) || Math.hypot(x - 0.14, y) < 0.1) continue;
          if (R(k, 73) > sg * 0.95 || R(k, 75) < 0.22) continue;
          const d = Math.round(wDepth(x, y) * 96 + 3 + R(k, 74) * 4),
            q = M(x, y);
          if (ok(q[0], q[1], fs)) c.fillText(String(d), q[0], q[1]);
        }
      const q = M(0.14, 0);
      c.font = `bold ${fs * 1.25}px ${MONO}`;
      c.fillStyle = acc;
      if (ok(q[0], q[1], fs * 1.6)) c.fillText('102', q[0], q[1]);
      for (let r = 1; r <= 2; r++) circ(Ac, q[0], q[1], fs * (1.5 + r * 0.6), ok);
    }
    c.textBaseline = 'alphabetic';
    // the house on the north shore by the cove
    const hq = M(-0.47, -0.71),
      hs = sx * 0.028;
    c.globalAlpha = sg;
    if (ok(hq[0], hq[1], hs * 2)) {
      c.fillStyle = ink;
      c.fillRect(hq[0] - hs / 2, hq[1] - hs / 2, hs, hs);
    }
    lab(
      c,
      O,
      'House',
      hq[0] + hs * 1.4,
      hq[1] + fs * 0.35,
      fs * 1.05,
      'left',
      ink2,
      `italic ${fs * 1.15}px Georgia,serif`,
    );
    // line letters
    const lf = `italic ${fs * 1.3}px Georgia,serif`;
    if (lg > 0.5) {
      c.globalAlpha = sm(lg * 2 - 1);
      lab(c, O, 'A', Ap[0] - fs * 0.7, Ap[1] + fs * 0.4, fs, 'right', ink, lf);
      lab(c, O, 'B', Bp[0] + fs * 0.7, Bp[1] + fs * 0.4, fs, 'left', ink, lf);
      lab(c, O, 'C', Cp[0], Cp[1] - fs * 0.5, fs, 'center', ink, lf);
      lab(c, O, 'D', Dp[0], Dp[1] + fs * 1.3, fs, 'center', ink, lf);
    }
    // profiles of the two sections, below the plan
    const pg = sm(a * 2 - 1),
      py = my + sy * 0.66 + fs * 2.5,
      pw = sx * 1.9,
      px0 = cx - pw / 2 - sx * 0.05,
      pd = sy * 0.22;
    const fAB = (t) => {
        const x = -1 + 2 * t,
          yy = 0.03;
        return inPoly(x, yy, WALDEN) ? wDepth(x, yy) : 0;
      },
      fCD = (t) => {
        const yy = -0.42 + 0.89 * t;
        return wDepth(0.14, yy) * (1 - Math.pow(Math.abs(t - 0.48) * 2.1, 6));
      };
    if (pg > 0.02) {
      c.globalAlpha = pg;
      const prof = (x0, wid, y0, dep, f) => {
        const top = [],
          bot = [];
        for (let i = 0; i <= 40; i++) {
          const t = i / 40,
            x = x0 + wid * t,
            d = Math.max(0, f(t));
          top.push([x, y0]);
          bot.push([x, y0 + d * dep]);
        }
        pl(Pr, top, ok, 5);
        pl(Pr, bot, ok, 4);
        hatch(Ph, [...top, ...bot.slice().reverse()], -0.6, Math.max(2.4, sx * 0.016), ok, 4);
      };
      const w1 = pw * 0.62 * pg;
      prof(px0, w1, py, pd, fAB);
      const x2 = px0 + pw * 0.7,
        w2 = pw * 0.3 * pg;
      prof(x2, w2, py, pd * 1.1, fCD);
      const ff = fs * 0.9;
      lab(c, O, 'SECTION A–B', px0 + w1 / 2, py + pd * 1.15 + ff * 1.4, ff, 'center', ink2);
      lab(c, O, 'C–D', x2 + w2 / 2, py + pd * 1.2 + ff * 1.4, ff, 'center', ink2);
      // the cod-line and its stone at the deepest point of A-B
      const sxp = px0 + w1 * 0.53,
        dd = Math.max(0, fAB(0.53)) * pd;
      seg(Ac, sxp, py - fs * 1.4, sxp, py + dd - fs * 0.3, ok, 0, 3);
      if (ok(sxp, py + dd, fs)) {
        Ac.moveTo(sxp + fs * 0.45, py + dd - fs * 0.2);
        Ac.ellipse(sxp, py + dd - fs * 0.2, fs * 0.45, fs * 0.3, 0, 0, TAU);
      }
    }
    // cartouche, north arrow and scale in rods
    const tg = sm(a * 2 - 0.8);
    c.globalAlpha = tg;
    const tf = Math.max(9, sx * 0.075);
    const ct = M(0.72, -0.76);
    lab(c, O, 'WALDEN POND', ct[0], ct[1], tf, 'center', ink, `${tf}px Georgia,serif`);
    lab(
      c,
      O,
      'A Reduced Plan · 1846',
      ct[0],
      ct[1] + tf * 1.1,
      tf * 0.8,
      'center',
      ink2,
      `italic ${tf * 0.8}px Georgia,serif`,
    );
    const na = M(-0.92, -0.6);
    seg(Ac, na[0], na[1] + tf * 1.6, na[0], na[1] - tf * 0.6, ok, 0, 3);
    pl(
      Ac,
      [
        [na[0] - tf * 0.3, na[1]],
        [na[0], na[1] - tf * 0.6],
        [na[0] + tf * 0.3, na[1]],
      ],
      ok,
      3,
    );
    lab(c, O, 'N', na[0], na[1] - tf * 0.9, tf * 0.8, 'center', ink2, `italic ${tf * 0.8}px Georgia,serif`);
    const sc0 = M(-0.95, 0.62);
    const sl = sx * 0.32;
    for (let k = 0; k < 4; k += 2) {
      const q = [sc0[0] + (sl * k) / 4, sc0[1]];
      hatch(
        Pr,
        [q, [q[0] + sl / 4, q[1]], [q[0] + sl / 4, q[1] + tf * 0.25], [q[0], q[1] + tf * 0.25]],
        0,
        tf * 0.08,
        ok,
        3,
      );
    }
    seg(Pr, sc0[0], sc0[1], sc0[0] + sl, sc0[1], ok, 0, 4);
    seg(Pr, sc0[0], sc0[1] + tf * 0.25, sc0[0] + sl, sc0[1] + tf * 0.25, ok, 0, 4);
    lab(c, O, '40 RODS', sc0[0] + sl / 2, sc0[1] + tf * 1.2, tf * 0.6, 'center', ink2);
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.15;
    c.stroke(Sh);
    c.lineWidth = lw * 0.5;
    c.stroke(Tk);
    c.globalAlpha = Math.min(ga, lg);
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.7;
    c.stroke(Ln);
    c.globalAlpha = Math.max(pg, tg);
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.stroke(Pr);
    c.lineWidth = lw * 0.4;
    c.globalAlpha *= 0.8;
    c.stroke(Ph);
    c.globalAlpha = sg;
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.8;
    c.stroke(Ac);
    c.globalAlpha = 1;
  }

  /* cutaway of the one room */
  function room(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      lw = Math.max(0.5, 0.75 * sc),
      A = area(O),
      ga = sm(a * 1.8);
    const u = Math.min(S * 0.1, (A.x1 - A.x0) / 20, w * 0.015),
      c30 = Math.cos(PI / 6) * u,
      s30 = Math.sin(PI / 6) * u,
      rise = (1 - sm(a * 1.6)) * u * 3;
    const ox = cl((A.x0 + A.x1) / 2 - (15 * c30 - 10 * c30) / 2, A.x0 + 10 * c30, A.x1 - 15 * c30),
      oy = cy - S * 0.25 + rise - dp * S * 0.05;
    const I = (x, y, z) => [ox + x * c30 - y * c30, oy + x * s30 + y * s30 - z * u];
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const E = new Path2D(),
      T = new Path2D(),
      Ac = new Path2D(),
      AT = new Path2D();
    const face = (pts, shade, ang) => {
      fillP(c, pts, paper);
      pc(E, pts, ok, 4);
      if (shade) hatch(T, pts, ang, shade, ok, 4);
    };
    c.globalAlpha = ga;
    // floor and boards
    const fl = [I(0, 0, 0), I(15, 0, 0), I(15, 10, 0), I(0, 10, 0)];
    fillP(c, fl, paper);
    pc(E, fl, ok, 4);
    for (let y = 0.8; y < 10; y += 0.8) {
      const a1 = I(0, y, 0),
        a2 = I(15, y, 0);
      seg(T, a1[0], a1[1], a2[0], a2[1], ok, 0, 6);
    }
    // trap door to the cellar
    {
      const td = [I(5, 6.5, 0), I(7.5, 6.5, 0), I(7.5, 8.5, 0), I(5, 8.5, 0)];
      pc(E, td, ok, 4);
      const r1 = I(6.9, 7.5, 0);
      dot(E, r1[0], r1[1], u * 0.12, ok);
    }
    // back walls: the end wall (x=0) with the brick fireplace, the side wall (y=0) with its large window
    const Hw = 8;
    face([I(0, 0, 0), I(0, 10, 0), I(0, 10, Hw), I(0, 0, Hw)], u * 0.5, -0.5);
    face([I(0, 0, 0), I(15, 0, 0), I(15, 0, Hw), I(0, 0, Hw)], 0, 0);
    for (let z = 1; z < Hw; z += 1.3) {
      const a1 = I(0.2, 0, z),
        a2 = I(14.8, 0, z);
      seg(T, a1[0], a1[1], a2[0], a2[1], ok, 0, 8);
    }
    // garret joists
    for (let x = 0; x <= 15; x += 2.5) {
      const a1 = I(x, 0, Hw),
        a2 = I(x, 1.2, Hw);
      seg(E, a1[0], a1[1], a2[0], a2[1], ok, 0, 4);
    }
    for (let y = 2.5; y < 10; y += 2.5) {
      const a1 = I(0, y, Hw),
        a2 = I(1.2, y, Hw);
      seg(E, a1[0], a1[1], a2[0], a2[1], ok, 0, 4);
    }
    {
      const wv = [I(6, 0, 2.6), I(9.5, 0, 2.6), I(9.5, 0, 6.4), I(6, 0, 6.4)];
      fillP(c, wv, paper);
      pc(E, wv, ok, 4);
      const m1 = I(7.75, 0, 2.6),
        m2 = I(7.75, 0, 6.4);
      seg(E, m1[0], m1[1], m2[0], m2[1], ok, 0, 4);
      for (const z of [3.85, 5.15]) {
        const b1 = I(6, 0, z),
          b2 = I(9.5, 0, z);
        seg(T, b1[0], b1[1], b2[0], b2[1], ok, 0, 4);
      }
      const b1 = I(6, 0, 4.5),
        b2 = I(9.5, 0, 4.5);
      seg(E, b1[0], b1[1], b2[0], b2[1], ok, 0, 4);
    }
    // the fireplace: brick breast on the end wall, opposite the door
    const fp = [I(0, 3.5, 0), I(0, 6.5, 0), I(0, 6.5, Hw), I(0, 3.5, Hw)];
    fillP(c, fp, paper);
    pc(E, fp, ok, 4);
    for (let z = 0.35, k = 0; z < Hw; z += 0.35, k++) {
      const a1 = I(0, 3.5, z),
        a2 = I(0, 6.5, z);
      seg(AT, a1[0], a1[1], a2[0], a2[1], ok, 0, 4);
      for (let y = 3.5 + (k % 2 ? 0.3 : 0.6); y < 6.5; y += 0.6) {
        const b1 = I(0, y, z),
          b2 = I(0, y, z - 0.35);
        seg(AT, b1[0], b1[1], b2[0], b2[1], ok, 0, 3);
      }
    }
    {
      const mo = [I(0, 4.1, 0), I(0, 5.9, 0), I(0, 5.9, 2.4), I(0, 4.1, 2.4)];
      fillP(c, mo, paper);
      pc(E, mo, ok, 4);
      hatch(T, mo, -0.4, u * 0.18, ok, 3);
      for (const y of [4.5, 5.5]) {
        const a1 = I(0.2, y, 0),
          a2 = I(0.9, y, 0),
          a3 = I(0.2, y, 0.6);
        pl(E, [a3, a1, a2], ok, 3);
      }
      const kq = I(0.9, 5, 0);
      ell(E, kq[0], kq[1] - u * 0.45, u * 0.5, u * 0.42, ok);
      seg(E, kq[0] - u * 0.3, kq[1] - u * 0.85, kq[0] + u * 0.3, kq[1] - u * 0.85, ok, 0, 3);
    }
    // looking-glass, three inches across, on the side wall
    {
      const lq = I(12, 0, 5.2);
      ell(E, lq[0], lq[1], u * 0.3, u * 0.36, ok);
    }
    // furniture, back to front
    const box = (x, y, z, dx, dy, dz, P = E, sh = 0) => {
      const top = [I(x, y, z + dz), I(x + dx, y, z + dz), I(x + dx, y + dy, z + dz), I(x, y + dy, z + dz)],
        fx = [I(x + dx, y, z), I(x + dx, y + dy, z), I(x + dx, y + dy, z + dz), I(x + dx, y, z + dz)],
        fy = [I(x, y + dy, z), I(x + dx, y + dy, z), I(x + dx, y + dy, z + dz), I(x, y + dy, z + dz)];
      for (const f of [top, fx, fy]) fillP(c, f, paper);
      pc(P, top, ok, 4);
      pc(P, fx, ok, 4);
      pc(P, fy, ok, 4);
      if (sh) hatch(T, fy, 1.05, u * 0.22, ok, 3);
    };
    const legs = (x, y, z, dx, dy, P = E) => {
      for (const [lx, ly] of [
        [x, y],
        [x + dx, y],
        [x + dx, y + dy],
        [x, y + dy],
      ]) {
        const a1 = I(lx, ly, 0),
          a2 = I(lx, ly, z);
        seg(P, a1[0], a1[1], a2[0], a2[1], ok, 0, 3);
      }
    };
    const chair = (x, y, dir, P) => {
      const s = 1.4;
      legs(x, y, 1.5, s, s, P);
      box(x, y, 1.5, s, s, 0.15, P);
      const p1 = [x, y],
        p2 = dir ? [x + s, y] : [x, y + s];
      for (const q of [p1, p2]) {
        const a1 = I(q[0], q[1], 1.65),
          a2 = I(q[0], q[1], 3.4);
        seg(P, a1[0], a1[1], a2[0], a2[1], ok, 0, 3);
      }
      for (const z of [2.5, 3.0, 3.4]) {
        const a1 = I(p1[0], p1[1], z),
          a2 = I(p2[0], p2[1], z);
        seg(P, a1[0], a1[1], a2[0], a2[1], ok, 0, 3);
      }
    };
    // desk under the window, bed along the side wall, table with the lamp in the middle
    legs(6.3, 0.2, 2.3, 2.8, 1.5);
    box(6.6, 0.2, 0, 0.9, 1.4, 2.3, E, 1);
    box(6.2, 0.1, 2.3, 3, 1.7, 0.25);
    legs(10.5, 0.1, 0.9, 4.3, 3);
    box(10.5, 0.1, 0.9, 4.3, 3, 0.5, E, 1);
    box(10.5, 0.1, 0.9, 0.25, 3, 1.6);
    box(13.4, 0.4, 1.4, 1.1, 2.4, 0.35);
    for (let x = 11; x < 13.2; x += 0.45) {
      const a1 = I(x, 0.15, 1.4),
        a2 = I(x, 3.05, 1.4);
      seg(T, a1[0], a1[1], a2[0], a2[1], ok, 0, 4);
    }
    {
      const a1 = I(12.9, 0.1, 1.42),
        a2 = I(12.9, 3.1, 1.42);
      seg(E, a1[0], a1[1], a2[0], a2[1], ok, 0, 4);
    }
    const cg = sm(a * 2 - 0.6);
    chair(7.5, 1.9, 1, Ac);
    legs(5.5, 4.2, 2.4, 3, 2);
    box(5.5, 4.2, 2.4, 3, 2, 0.2);
    {
      const lq = I(7, 5.2, 2.6);
      ell(E, lq[0], lq[1], u * 0.25, u * 0.12, ok);
      seg(E, lq[0], lq[1], lq[0], lq[1] - u * 0.9, ok, 0, 3);
      ell(E, lq[0], lq[1] - u * 1, u * 0.18, u * 0.1, ok);
    }
    // three chairs: one for solitude, two for friendship, three for society
    chair(4, 4.6, 0, Ac);
    chair(9, 6.6, 1, Ac);
    // the front walls, cut low, with the door at the end
    const cut = 1.2;
    face([I(15, 0, 0), I(15, 10, 0), I(15, 10, cut), I(15, 0, cut)], u * 0.45, 1.1);
    face([I(0, 10, 0), I(15, 10, 0), I(15, 10, cut), I(0, 10, cut)], u * 0.45, -1.1);
    {
      const d = [I(15, 3.6, 0), I(15, 6.4, 0), I(15, 6.4, cut), I(15, 3.6, cut)];
      fillP(c, d, paper);
      pc(E, d, ok, 4);
    }
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.stroke(E);
    c.lineWidth = lw * 0.45;
    c.globalAlpha = ga * 0.85;
    c.stroke(T);
    c.globalAlpha = ga;
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.5;
    c.stroke(AT);
    c.globalAlpha = Math.max(cg, ga * 0.4);
    c.lineWidth = lw * 1.5;
    c.stroke(Ac);
    const fs = Math.max(8, u * 0.9),
      dg = sm(a * 2.2 - 1.2);
    c.globalAlpha = dg;
    const b = I(15, 10, 0),
      b2 = I(0, 10, 0),
      b3 = I(15, 0, 0);
    lab(c, O, '15 FT', (b[0] + b2[0]) / 2 - fs * 1.2, (b[1] + b2[1]) / 2 + fs * 1.8, fs, 'center', acc);
    lab(c, O, '10 FT', (b[0] + b3[0]) / 2 + fs * 1.6, (b[1] + b3[1]) / 2 + fs * 1.8, fs, 'center', acc);
    lab(
      c,
      O,
      'BED · TABLE · DESK · THREE CHAIRS',
      I(7.5, 5, 0)[0],
      I(15, 10, 0)[1] + fs * 4,
      fs * 0.85,
      'center',
      ink2,
    );
    c.globalAlpha = 1;
  }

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
  function hawk(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      lw = Math.max(0.5, 0.75 * sc),
      A = area(O),
      ga = sm(a * 1.7);
    const x0 = A.x0 - S * 0.3,
      x1 = A.x1,
      W = x1 - x0,
      hz = cy + S * 0.38;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // the sun going down, rays, and the last scud of day
    const su = sm(a * 1.5),
      sx = x0 + W * 0.62 - dp * S * 0.04,
      sr = Math.min(S * 0.42, W * 0.16),
      sy = hz + sr * (0.35 - 0.45 * su);
    const Su = new Path2D(),
      Sc = new Path2D();
    circ(Su, sx, sy, sr, ok, 0, PI, TAU);
    for (let k = 1; k < 4; k++) circ(Su, sx, sy, sr * (1 - k * 0.2), ok, 0, PI, TAU);
    for (let k = 0; k < 28; k++) {
      const an = PI + ((k + 0.5) / 28) * PI,
        r0 = sr * 1.15,
        r1 = sr * (1.5 + 0.45 * (k % 3 == 0) + 0.15 * Math.sin(k * 1.7)) * su;
      seg(
        Su,
        sx + Math.cos(an) * r0,
        sy + Math.sin(an) * r0,
        sx + Math.cos(an) * r1,
        sy + Math.sin(an) * r1,
        ok,
        0,
        4,
      );
    }
    for (let k = 0; k < 9; k++) {
      const y = hz - S * (0.62 + 0.07 * k) - R(k, 3) * S * 0.05,
        xc = sx + (R(k, 1) - 0.45) * sr * 5 + dp * S * 0.12 * (1 + k * 0.2),
        l = sr * (0.9 + R(k, 2) * 1.4) * su;
      for (let j = 0; j < 3; j++) {
        const yy = y + j * sr * 0.045,
          ll = l * (1 - j * 0.28),
          x0s = xc - ll / 2 + j * sr * 0.12;
        trace(
          Sc,
          24,
          (t) => [x0s + ll * t, yy + Math.sin(t * PI * 2 + k) * sr * 0.025 - Math.sin(t * PI) * sr * 0.04],
          ok,
          0,
        );
      }
    }
    c.globalAlpha = ga;
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.8;
    c.stroke(Su);
    c.lineWidth = lw * 0.6;
    c.strokeStyle = ink2;
    c.globalAlpha = ga * 0.7;
    c.stroke(Sc);
    // the roofs of the world: 1850s Brooklyn row houses, chimneys, steeples
    const Rf = new Path2D(),
      Rh = new Path2D(),
      sk = [];
    let x = x0 - dp * S * 0.08,
      k = 0;
    while (x < x1 + S * 0.2) {
      const ww = S * (0.12 + 0.12 * R(k, 11)),
        hh = S * (0.12 + 0.2 * R(k, 12)),
        ty = R(k, 13);
      let pts;
      if (ty < 0.12) {
        const st = S * (0.28 + 0.14 * R(k, 14));
        pts = [
          [x, hz],
          [x, hz - hh * 1.3],
          [x + ww * 0.3, hz - hh * 1.3],
          [x + ww * 0.5, hz - hh * 1.3 - st],
          [x + ww * 0.7, hz - hh * 1.3],
          [x + ww, hz - hh * 1.3],
          [x + ww, hz],
        ];
      } else if (ty < 0.5)
        pts = [
          [x, hz],
          [x, hz - hh],
          [x + ww * 0.5, hz - hh - ww * 0.4],
          [x + ww, hz - hh],
          [x + ww, hz],
        ];
      else
        pts = [
          [x, hz],
          [x, hz - hh],
          [x + ww, hz - hh],
          [x + ww, hz],
        ];
      sk.push(pts);
      if (ty >= 0.12 && R(k, 15) < 0.7) {
        const cx = x + ww * (0.2 + 0.6 * R(k, 16)),
          tp = hz - hh - (ty < 0.5 ? ww * 0.4 * (1 - Math.abs(cx - x - ww * 0.5) / (ww * 0.5)) : 0);
        sk.push([
          [cx, tp + 2],
          [cx, tp - S * 0.06],
          [cx + S * 0.035, tp - S * 0.06],
          [cx + S * 0.035, tp + 2],
        ]);
      }
      x += ww * (0.92 + 0.1 * R(k, 17));
      k++;
    }
    const rg = sm(a * 2 - 0.2),
      ry = (1 - rg) * S * 0.3;
    c.globalAlpha = rg;
    for (const P of sk) {
      const q = P.map(([u, v]) => [u, v + ry]);
      fillP(c, q, paper);
      pl(Rf, q, ok, 4);
      hatch(Rh, q, 0, Math.max(2.2, S * 0.018), ok, 5);
    }
    const Wn = new Path2D();
    for (let j = 0; j < sk.length; j++) {
      const P = sk[j];
      if (P.length < 5 || R(j, 21) > 0.55) continue;
      const xa = P[0][0],
        xb = P[P.length - 1][0],
        yy = hz - S * 0.07 + ry;
      dot(Wn, xa + (xb - xa) * (0.3 + 0.4 * R(j, 22)), yy, Math.max(1, S * 0.008), ok);
    }
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.9;
    c.stroke(Rf);
    c.lineWidth = lw * 0.4;
    c.globalAlpha = rg * 0.6;
    c.stroke(Rh);
    c.globalAlpha = rg;
    c.fillStyle = acc;
    c.fill(Wn);
    // the spotted hawk, stooping down at the speaker: wings half-swept, fingered primaries, barred flight feathers, spotted breast
    const hg = sm(a * 2 - 0.5);
    if (hg > 0.02) {
      const hs = Math.min(S * 0.6, W * 0.19),
        t = hg,
        hx = x0 + W * (0.84 - 0.14 * t) + dp * S * 0.25,
        hy = cy - S * (1.0 - 0.28 * t) + dp * S * 0.1,
        ang = 2.3 + dp * 0.12,
        ca = Math.cos(ang),
        sa = Math.sin(ang);
      const Hk = new Path2D(),
        Hf = new Path2D(),
        Hs = new Path2D(),
        M = (u, v) => [hx + u * hs * ca - v * hs * sa, hy + u * hs * sa + v * hs * ca];
      const body = [
        M(0.5, 0),
        M(0.46, -0.05),
        M(0.36, -0.08),
        M(0.18, -0.12),
        M(-0.05, -0.11),
        M(-0.28, -0.07),
        M(-0.3, -0.05),
        M(-0.62, -0.15),
        M(-0.66, -0.08),
        M(-0.67, 0),
        M(-0.66, 0.08),
        M(-0.62, 0.15),
        M(-0.3, 0.05),
        M(-0.28, 0.07),
        M(-0.05, 0.11),
        M(0.18, 0.12),
        M(0.36, 0.08),
        M(0.46, 0.05),
      ];
      for (const sd of [-1, 1]) {
        const lead = [M(0.14, sd * 0.08), M(0.26, sd * 0.32), M(0.24, sd * 0.52), M(0.12, sd * 0.72)],
          trail = [];
        for (let f = 0; f < 5; f++) {
          trail.push(M(0.06 - f * 0.075, sd * (1.0 - f * 0.045)), M(-0.0 - f * 0.075, sd * (0.86 - f * 0.04)));
        }
        trail.push(M(-0.34, sd * 0.62), M(-0.3, sd * 0.42), M(-0.22, sd * 0.24), M(-0.1, sd * 0.1));
        const wg = [...lead, ...trail];
        fillP(c, wg, paper);
        pc(Hk, wg, ok, 3);
        // barring across the flight feathers, and spotted coverts
        for (let f = 0; f < 6; f++) {
          const q = f / 6,
            a1 = M(0.18 - q * 0.08, sd * (0.2 + q * 0.55)),
            a2 = M(-0.24 - q * 0.06, sd * (0.28 + q * 0.4));
          for (let b = 1; b < 4; b++) {
            const m = b / 4,
              xx = a1[0] + (a2[0] - a1[0]) * m,
              yy = a1[1] + (a2[1] - a1[1]) * m;
            const d = M(0.02, 0),
              o = M(0, 0),
              dx = d[0] - o[0],
              dy = d[1] - o[1];
            seg(Hf, xx - dx, yy - dy, xx + dx, yy + dy, ok, 0, 2);
          }
        }
        for (let f = 0; f < 5; f++) {
          const a1 = M(0.04 - f * 0.075, sd * (0.95 - f * 0.045)),
            a2 = M(-0.1 - f * 0.06, sd * (0.66 - f * 0.03));
          seg(Hf, a1[0], a1[1], a2[0], a2[1], ok, 0, 2);
        }
        for (let s2 = 0; s2 < 10; s2++) {
          const q = M(0.1 - R(s2, 31 + sd) * 0.24, sd * (0.14 + R(s2, 33 + sd) * 0.36));
          dot(Hs, q[0], q[1], hs * 0.011, ok);
        }
      }
      fillP(c, body, paper);
      pc(Hk, body, ok, 3);
      for (let s2 = 0; s2 < 12; s2++) {
        const q = M(0.3 - s2 * 0.05, (R(s2, 35) - 0.5) * 0.14);
        dot(Hs, q[0], q[1], hs * 0.012, ok);
      }
      for (let f = 0; f < 5; f++) {
        const a1 = M(-0.32, (f - 2) * 0.03),
          a2 = M(-0.66, (f - 2) * 0.065);
        seg(Hf, a1[0], a1[1], a2[0], a2[1], ok, 0, 3);
      }
      for (const m of [0.42, 0.52, 0.6]) {
        const a1 = M(-m, -0.1 * (m + 0.1)),
          a2 = M(-m, 0.1 * (m + 0.1));
        seg(Hf, a1[0], a1[1], a2[0], a2[1], ok, 0, 2);
      }
      const ey = M(0.42, -0.035);
      dot(Hs, ey[0], ey[1], hs * 0.014, ok);
      pl(Hk, [M(0.5, -0.02), M(0.56, 0.01), M(0.5, 0.035)], ok, 2);
      c.globalAlpha = hg;
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.05;
      c.stroke(Hk);
      c.lineWidth = lw * 0.45;
      c.stroke(Hf);
      c.fillStyle = ink;
      c.fill(Hs);
    }
    // grass in the foreground, and a bootsole print pressed into it
    const gg = sm(a * 2 - 0.35),
      G = new Path2D(),
      Bt = new Path2D(),
      bt = hz + S * 0.12,
      yb = Math.min(h - 20, cy + S * 1.35);
    if (gg > 0.02) {
      const N = Math.round(W / 3);
      for (let i = 0; i < N; i++) {
        const xx = x0 + R(i, 41) * W,
          yy = bt + R(i, 42) * (yb - bt),
          hh = S * (0.05 + 0.1 * R(i, 43)) * gg * (0.6 + (0.6 * (yy - bt)) / (yb - bt)),
          le = (R(i, 44) - 0.3) * hh * 0.7 + Math.sin(p * 2.2 + i * 0.3) * hh * 0.08;
        trace(G, 6, (t) => [xx + le * t * t, yy - hh * t], ok, 0);
      }
      const bx = x0 + W * 0.55,
        by = (bt + yb) / 2 + S * 0.05,
        bl = Math.min(S * 0.75, W * 0.22),
        rr = -0.25,
        cr = Math.cos(rr),
        sr = Math.sin(rr),
        Q = (u, v) => [bx + u * bl * cr - v * bl * 0.5 * sr, by + u * bl * sr + v * bl * 0.5 * cr];
      const sole = [];
      for (let i = 0; i <= 40; i++) {
        const t = (i / 40) * TAU,
          u = Math.cos(t) * 0.5,
          wd = u > 0.1 ? 0.36 : u < -0.25 ? 0.27 : 0.22 + 0.12 * ((u + 0.25) / 0.35);
        sole.push(Q(u, Math.sin(t) * wd));
      }
      fillP(c, sole, paper);
      pc(Bt, sole, ok, 3);
      pl(Bt, [Q(-0.22, -0.27), Q(-0.22, 0.27)], ok, 3);
      for (let i = 0; i < 14; i++) {
        const t = (i / 14) * TAU,
          q = Q(0.18 + Math.cos(t) * 0.24, Math.sin(t) * 0.26);
        dot(Bt, q[0], q[1], bl * 0.012, ok);
      }
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * TAU,
          q = Q(-0.37 + Math.cos(t) * 0.09, Math.sin(t) * 0.17);
        dot(Bt, q[0], q[1], bl * 0.012, ok);
      }
      c.globalAlpha = gg;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.55;
      c.stroke(G);
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.9;
      c.stroke(Bt);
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
  function campnou(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      lw = Math.max(0.5, 0.75 * sc),
      ga = sm(a * 1.7);
    const x1 = w - Math.max(18, w * 0.035),
      rx = Math.min(S * 1.75, w * 0.3),
      ry = rx * 0.36,
      bx = x1 - rx * 1.05,
      by = cy + S * 0.72 - dp * S * 0.05,
      rot = -0.03 + dp * 0.02,
      cR = Math.cos(rot),
      sR = Math.sin(rot);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // tiers: three rings rising outward, aisles, and the crowd
    const tiers = [
        [0.58, 0],
        [0.76, 0.1],
        [0.9, 0.22],
        [1, 0.34],
      ],
      St = new Path2D(),
      Ai = new Path2D(),
      Cr = new Path2D(),
      Ca = new Path2D();
    const E = (f, lift, an) => {
      const u = Math.cos(an) * rx * f,
        v = Math.sin(an) * ry * f;
      return [bx + u * cR - v * sR, by + u * sR + v * cR - lift * ry];
    };
    const tg = sm(a * 1.6);
    for (const [f, l] of tiers) trace(St, 120, (t) => E(f, l, t * TAU * tg + PI / 2), ok, 0);
    const outerB = [];
    for (let i = 0; i <= 60; i++) outerB.push(E(1, 0.34, (i / 60) * PI));
    for (let i = 60; i >= 0; i--) outerB.push(E(1, -0.25, (i / 60) * PI));
    trace(St, 60, (t) => E(1, -0.25, t * PI), ok, 0);
    for (const an of [0, PI]) {
      const q1 = E(1, 0.34, an),
        q2 = E(1, -0.25, an);
      seg(St, q1[0], q1[1], q2[0], q2[1], ok, 0, 4);
    }
    hatch(Ai, outerB, 0, Math.max(2.4, S * 0.022), ok, 6);
    for (let k = 0; k < 36; k++) {
      const an = (k / 36) * TAU,
        q1 = E(0.58, 0, an),
        q2 = E(1, 0.34, an);
      if (k / 36 > tg) break;
      seg(Ai, q1[0], q1[1], q2[0], q2[1], ok, 0, 4);
    }
    const cg = sm(a * 2 - 0.4),
      nC = Math.round(rx * 5);
    for (let i = 0; i < nC; i++) {
      if (R(i, 61) > cg) continue;
      const ti = Math.floor(R(i, 62) * 3),
        f0 = tiers[ti],
        f1 = tiers[ti + 1],
        u = R(i, 63),
        f = f0[0] + (f1[0] - f0[0]) * u,
        l = f0[1] + (f1[1] - f0[1]) * u,
        an = R(i, 64) * TAU,
        q = E(f, l, an);
      dot(R(i, 65) < 0.08 ? Ca : Cr, q[0], q[1], Math.max(0.6, S * 0.006), ok);
    }
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.stroke(St);
    c.lineWidth = lw * 0.4;
    c.globalAlpha = ga * 0.6;
    c.stroke(Ai);
    c.globalAlpha = ga;
    c.fillStyle = ink;
    c.fill(Cr);
    c.fillStyle = acc;
    c.fill(Ca);
    // the pitch and its markings
    const pg = sm(a * 1.8 - 0.2),
      Pt = new Path2D(),
      PX = (u, v) => {
        const X = u * rx * 0.5,
          Y = v * ry * 0.5;
        return [bx + X * cR - Y * sR, by + X * sR + Y * cR];
      };
    if (pg > 0.02) {
      c.globalAlpha = pg;
      const pitch = [PX(-0.9, -0.82), PX(0.9, -0.82), PX(0.9, 0.82), PX(-0.9, 0.82)];
      pc(Pt, pitch, ok, 5);
      pl(Pt, [PX(0, -0.82), PX(0, 0.82)], ok, 5);
      const cc = PX(0, 0);
      ell(Pt, cc[0], cc[1], rx * 0.08, ry * 0.16, ok, rot);
      for (const sd of [-1, 1]) {
        pl(Pt, [PX(sd * 0.9, -0.42), PX(sd * 0.68, -0.42), PX(sd * 0.68, 0.42), PX(sd * 0.9, 0.42)], ok, 4);
        pl(Pt, [PX(sd * 0.9, -0.18), PX(sd * 0.82, -0.18), PX(sd * 0.82, 0.18), PX(sd * 0.9, 0.18)], ok, 4);
      }
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.6;
      c.stroke(Pt);
    }
    // the congregation in rows on the pitch, and the altar with its canopy and cross
    const ag = sm(a * 2 - 0.7);
    if (ag > 0.02) {
      const Cg = new Path2D(),
        Al = new Path2D(),
        Ah = new Path2D();
      for (let r2 = 0; r2 < 9; r2++)
        for (let j = 0; j < 22; j++) {
          if (R(r2 * 22 + j, 71) > ag * 1.1) continue;
          const q = PX(-0.55 + j * 0.055, -0.55 + r2 * 0.13);
          dot(Cg, q[0], q[1], Math.max(0.6, S * 0.006), ok);
        }
      const al = PX(0.72, -0.05),
        aw = rx * 0.24,
        ah = ry * 0.15,
        ch = S * 0.58 * ag;
      const plat = [
          [al[0] - aw / 2, al[1]],
          [al[0] + aw / 2, al[1]],
          [al[0] + aw / 2 + ah, al[1] - ah],
          [al[0] - aw / 2 + ah, al[1] - ah],
        ],
        front = [
          [al[0] - aw / 2, al[1]],
          [al[0] + aw / 2, al[1]],
          [al[0] + aw / 2, al[1] + ah * 0.8],
          [al[0] - aw / 2, al[1] + ah * 0.8],
        ];
      fillP(c, front, paper);
      fillP(c, plat, paper);
      pc(Al, front, ok, 3);
      pc(Al, plat, ok, 3);
      for (let s = 1; s < 3; s++) {
        const y = al[1] + (ah * 0.8 * s) / 3;
        seg(Al, al[0] - aw / 2, y, al[0] + aw / 2, y, ok, 0, 3);
      }
      const cx0 = al[0] - aw * 0.32 + ah * 0.5,
        cx1 = al[0] + aw * 0.32 + ah * 0.5,
        cyb = al[1] - ah * 0.5,
        cyt = cyb - ch * 0.45;
      for (const xx of [cx0, cx1]) seg(Al, xx, cyb, xx, cyt, ok, 0, 3);
      const can = [
        [cx0 - aw * 0.08, cyt],
        [(cx0 + cx1) / 2, cyt - ch * 0.16],
        [cx1 + aw * 0.08, cyt],
        [cx1 + aw * 0.08, cyt + ch * 0.04],
        [cx0 - aw * 0.08, cyt + ch * 0.04],
      ];
      fillP(c, can, paper);
      pc(Al, can, ok, 3);
      hatch(Ah, can, 1.2, Math.max(1.6, S * 0.012), ok, 3);
      const crx = al[0] + aw * 0.55,
        cb = al[1] - ah,
        ct = cb - ch;
      seg(Ah, crx, cb, crx, ct, ok, 0, 3);
      seg(Ah, crx - ch * 0.16, ct + ch * 0.22, crx + ch * 0.16, ct + ch * 0.22, ok, 0, 3);
      c.globalAlpha = ag;
      c.fillStyle = ink;
      c.fill(Cg);
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.9;
      c.stroke(Al);
      c.strokeStyle = acc;
      c.lineWidth = lw * 1.2;
      c.stroke(Ah);
    }
    const lg = sm(a * 2.2 - 1.1);
    if (lg > 0.02) {
      c.globalAlpha = lg;
      const f = Math.max(8, S * 0.055);
      lab(c, O, 'CAMP NOU · 7 XI 1982 · 120,000', bx, by + ry * 0.95 + f * 1.6, f, 'center', ink2);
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
  function liner(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      lw = Math.max(0.5, 0.75 * sc),
      A = area(O),
      ga = sm(a * 1.7);
    const x1 = A.x1,
      sl = (1 - sm(a * 1.5)) * S * 0.8 + dp * S * 0.25,
      hx0 = O.x0 + S * 0.2 - sl,
      hx1 = w * 0.74 - sl,
      hy = cy - S * 0.58,
      hr = Math.min(S * 0.25, h * 0.075);
    starsAt(c, O, O.x0, cy - S * 1.5, x1, cy + S * 1.5, Math.round(w * 0.3), 340);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // space folding ahead of the bow: a ruled sheet pinched into a crease
    const fx = Math.min(x1 - S * 0.35, hx1 + S * 0.9),
      fy = hy + S * 0.1,
      Fg = new Path2D(),
      Fa = new Path2D(),
      fg = sm(a * 2 - 0.6),
      pinch = 0.35 + 0.65 * fg;
    for (let k = -6; k <= 6; k++)
      trace(
        Fg,
        50,
        (t) => {
          const y = fy + (t - 0.5) * S * 1.8,
            dy = (y - fy) / (S * 0.9),
            x = fx + k * S * 0.07 * (1 - pinch * Math.exp(-dy * dy * 3) * 0.9);
          return [x, y];
        },
        ok,
        0,
      );
    for (let k = -6; k <= 6; k++)
      trace(
        Fg,
        50,
        (t) => {
          const x = fx + (t - 0.5) * S * 0.9,
            dx = (x - fx) / (S * 0.45),
            y = fy + k * S * 0.14 * (1 - pinch * Math.exp(-dx * dx * 3) * 0.6);
          return [x, y];
        },
        ok,
        0,
      );
    ell(Fa, fx, fy, S * 0.05 * fg, S * 0.38 * fg, ok);
    c.globalAlpha = fg * 0.55;
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.5;
    c.stroke(Fg);
    c.globalAlpha = fg;
    c.strokeStyle = acc;
    c.lineWidth = lw;
    c.stroke(Fa);
    // the hull: an immense ribbed cylinder
    const L = hx1 - hx0;
    if (L < S * 0.5) {
      c.globalAlpha = 1;
      return;
    }
    const hull = [];
    for (let i = 0; i <= 12; i++) {
      const t = (i / 12) * PI;
      hull.push([hx1 + Math.sin(t) * hr * 0.55, hy - Math.cos(t) * hr]);
    }
    hull.push([hx0, hy + hr], [hx0, hy - hr]);
    c.globalAlpha = ga;
    fillP(c, hull, paper);
    const Hu = new Path2D(),
      Rb = new Path2D(),
      Hh = new Path2D(),
      Fr = new Path2D(),
      Gs = new Path2D();
    pc(Hu, hull, ok, 4);
    const nr = Math.max(8, Math.round(L / (hr * 0.38)));
    for (let k = 0; k <= nr; k++) {
      const x = hx0 + (k * L) / nr;
      ell(Rb, x, hy, hr * 0.16, hr, ok, 0, -PI / 2, PI / 2);
    }
    hatch(
      Hh,
      [
        [hx0, hy + hr * 0.55],
        [hx1, hy + hr * 0.55],
        [hx1, hy + hr],
        [hx0, hy + hr],
      ],
      0,
      Math.max(1.8, hr * 0.09),
      ok,
      5,
    );
    // the hold, cut away: rows of landing-finned frigates in their clamps
    const cx0 = hx0 + L * 0.22,
      cx1 = hx0 + L * 0.78,
      ch0 = hy - hr * 0.72,
      ch1 = hy + hr * 0.72,
      cut = [
        [cx0, ch0],
        [cx1, ch0],
        [cx1, ch1],
        [cx0, ch1],
      ],
      og = sm(a * 2 - 0.4);
    if (og > 0.02) {
      fillP(c, cut, paper);
      pc(Hu, cut, ok, 4);
      const fw = hr * 0.42;
      for (let row = 0; row < 2; row++) {
        const yb = row ? ch1 - hr * 0.08 : hy - hr * 0.06,
          fh = hr * 0.58;
        let m = 0;
        for (let x = cx0 + fw * 0.9; x < cx1 - fw * 0.6; x += fw * 1.35, m++) {
          if (R(m, row + 81) > og * 1.15) continue;
          const fr = [
            [x, yb - fh],
            [x + fw * 0.22, yb - fh * 0.82],
            [x + fw * 0.32, yb - fh * 0.35],
            [x + fw * 0.3, yb - fh * 0.12],
            [x - fw * 0.3, yb - fh * 0.12],
            [x - fw * 0.32, yb - fh * 0.35],
            [x - fw * 0.22, yb - fh * 0.82],
          ];
          pc(Fr, fr, ok, 3);
          for (const sd of [-1, 1])
            pl(
              Fr,
              [
                [x + sd * fw * 0.3, yb - fh * 0.32],
                [x + sd * fw * 0.48, yb],
                [x + sd * fw * 0.2, yb - fh * 0.12],
              ],
              ok,
              3,
            );
          seg(Fr, x, yb - fh * 0.12, x, yb, ok, 0, 2);
          seg(Hh, x - fw * 0.25, yb - fh * 0.5, x + fw * 0.25, yb - fh * 0.5, ok, 0, 3);
          seg(Fr, x, yb - fh, x, yb - fh - hr * 0.08, ok, 0, 2);
        }
        seg(Hu, cx0, yb + 1, cx1, yb + 1, ok, 0, 5);
      }
      for (let k = 1; k < 5; k++) {
        const x = cx0 + ((cx1 - cx0) * k) / 5;
        seg(Rb, x, ch0, x, ch0 + hr * 0.12, ok, 0, 3);
      }
    }
    // the navigator's chamber at the bow, swirling with spice gas
    const nx = hx1 - hr * 0.15,
      nr2 = hr * 0.42,
      ng = sm(a * 2 - 0.7);
    if (ng > 0.02) {
      const ring = [];
      for (let i = 0; i <= 24; i++) {
        const t = (i / 24) * TAU;
        ring.push([nx + Math.cos(t) * nr2, hy + Math.sin(t) * nr2]);
      }
      fillP(c, ring, paper);
      pc(Hu, ring, ok, 3);
      for (let k = 0; k < 3; k++)
        trace(
          Gs,
          50,
          (t) => {
            const an = t * TAU * 1.6 + p * 2 + k * 2.1,
              rr = nr2 * (0.15 + 0.7 * t) * ng;
            return [nx + Math.cos(an) * rr, hy + Math.sin(an) * rr * 0.85];
          },
          ok,
          0,
        );
      for (let i = 0; i < 14; i++) {
        const an = R(i, 91) * TAU + p,
          rr = nr2 * 0.85 * R(i, 92);
        dot(Gs, nx + Math.cos(an) * rr, hy + Math.sin(an) * rr, Math.max(0.5, hr * 0.02), ok);
      }
    }
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.1;
    c.stroke(Hu);
    c.lineWidth = lw * 0.5;
    c.stroke(Rb);
    c.lineWidth = lw * 0.4;
    c.globalAlpha = ga * 0.7;
    c.stroke(Hh);
    c.globalAlpha = og;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.7;
    c.stroke(Fr);
    c.globalAlpha = ng;
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.8;
    c.stroke(Gs);
    const lg = sm(a * 2.2 - 1.1);
    if (lg > 0.02) {
      c.globalAlpha = lg;
      const f = Math.max(8, S * 0.05);
      lab(c, O, 'HEIGHLINER · FRIGATES IN THE HOLD', (cx0 + cx1) / 2, hy + hr + f * 1.8, f, 'center', ink2);
    }
    c.globalAlpha = 1;
  }
  function tank(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      lw = Math.max(0.5, 0.75 * sc),
      A = area(O),
      ga = sm(a * 1.7);
    const x0 = A.x0 - S * 0.4,
      x1 = A.x1,
      W = x1 - x0,
      tr = Math.min(S * 0.42, W * 0.16),
      tx = cl(x0 + W * 0.62, A.x0 + tr * 1.5, x1 - tr * 1.6),
      tb = cy + S * 0.72 + (1 - sm(a * 1.5)) * S * 0.3,
      th = Math.min(S * 1.7, tb - (cy - S * 1.35)),
      tt = tb - th,
      er = tr * 0.28;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // the dunes of Arrakis: long crests with wind ripples
    const Dn = new Path2D(),
      Dr = new Path2D(),
      dg = sm(a * 1.6);
    for (let j = 0; j < 4; j++) {
      const yb = tb + S * (0.05 + j * 0.14),
        off = dp * (0.1 + j * 0.08);
      trace(
        Dn,
        90,
        (t) => {
          const x = x0 + (x1 - x0 + S * 0.3) * t;
          return [
            x,
            yb - S * 0.08 * (1 + 0.5 * j) * Math.pow(Math.max(0, Math.sin(t * (3 + j) + j * 1.7 + off)), 1.6),
          ];
        },
        ok,
        0,
      );
      for (let k = 0; k < 14; k++) {
        const xx = x0 + R(k + j * 20, 1) * W,
          yy = yb + S * 0.03,
          l = S * 0.12;
        if (R(k + j * 20, 2) > dg) continue;
        trace(Dr, 10, (t) => [xx + l * t, yy + Math.sin(t * PI) * S * 0.01 - t * S * 0.02], ok, 0);
      }
    }
    c.globalAlpha = dg * 0.8;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.7;
    c.stroke(Dn);
    c.lineWidth = lw * 0.4;
    c.stroke(Dr);
    // the tank: a sealed glass cylinder banded in metal, on a pedestal, piped at the crown
    const Tk = new Path2D(),
      Bd = new Path2D(),
      Gs = new Path2D(),
      Pf = new Path2D(),
      Mt = new Path2D(),
      Sl = new Path2D();
    const body = [
      [tx - tr, tt],
      [tx + tr, tt],
      [tx + tr, tb],
      [tx - tr, tb],
    ];
    c.globalAlpha = ga;
    fillP(c, body, paper);
    seg(Tk, tx - tr, tt, tx - tr, tb, ok, 0, 5);
    seg(Tk, tx + tr, tt, tx + tr, tb, ok, 0, 5);
    ell(Tk, tx, tt, tr, er, ok);
    ell(Tk, tx, tb, tr, er, ok, 0, 0, PI);
    for (const f of [0.18, 0.5, 0.82]) {
      const y = tt + th * f;
      ell(Bd, tx, y, tr, er, ok, 0, 0, PI);
      ell(Bd, tx, y + tr * 0.06, tr, er, ok, 0, 0, PI);
      for (let k = 0; k < 7; k++) {
        const an = 0.2 + (k / 6) * (PI - 0.4);
        dot(Bd, tx + Math.cos(an) * tr, y + Math.sin(an) * er + tr * 0.03, Math.max(0.6, tr * 0.018), ok);
      }
    }
    const ped = [
      [tx - tr * 1.15, tb + er * 0.6],
      [tx + tr * 1.15, tb + er * 0.6],
      [tx + tr * 1.3, tb + er * 0.6 + tr * 0.35],
      [tx - tr * 1.3, tb + er * 0.6 + tr * 0.35],
    ];
    fillP(c, ped, paper);
    pc(Tk, ped, ok, 4);
    hatch(Bd, ped, 0.9, Math.max(1.8, tr * 0.07), ok, 3);
    const cap = [
      [tx - tr * 0.75, tt - er * 0.4],
      [tx + tr * 0.75, tt - er * 0.4],
      [tx + tr * 0.55, tt - er * 0.4 - tr * 0.25],
      [tx - tr * 0.55, tt - er * 0.4 - tr * 0.25],
    ];
    fillP(c, cap, paper);
    pc(Tk, cap, ok, 4);
    pl(
      Tk,
      [
        [tx + tr * 0.3, tt - er * 0.4 - tr * 0.25],
        [tx + tr * 0.3, tt - tr * 0.6],
        [tx + tr * 1.3, tt - tr * 0.6],
        [tx + tr * 1.3, tt - tr * 1.0],
      ],
      ok,
      4,
    );
    pl(
      Tk,
      [
        [tx - tr * 0.3, tt - er * 0.4 - tr * 0.25],
        [tx - tr * 0.3, tt - tr * 0.8],
        [tx - tr * 1.1, tt - tr * 0.8],
      ],
      ok,
      4,
    );
    seg(Bd, tx - tr * 0.7, tt + th * 0.08, tx - tr * 0.7, tb - th * 0.08, ok, 0, 5);
    seg(Bd, tx - tr * 0.6, tt + th * 0.12, tx - tr * 0.6, tt + th * 0.3, ok, 0, 5);
    // the orange gas: rising vortices and motes of melange
    const gg = sm(a * 2 - 0.35),
      ins = (x, y) => Math.abs(x - tx) < tr * 0.92 && y > tt + er && y < tb - er * 0.3;
    for (let k = 0; k < 6; k++) {
      const pts = [];
      for (let i = 0; i <= 60; i++) {
        const t = i / 60,
          y = tb - er - (th - er * 2) * t * gg,
          an = t * TAU * (2.2 + k * 0.3) + p * 1.8 + k * 1.1,
          xx = tx + Math.sin(an) * tr * (0.25 + 0.6 * R(k, 31)) * (0.6 + 0.4 * Math.sin(t * PI));
        pts.push(ins(xx, y) ? [xx, y] : null);
      }
      poly(Gs, pts, ok);
    }
    for (let i = 0; i < 90; i++) {
      if (R(i, 41) > gg) continue;
      const xx = tx + (R(i, 42) - 0.5) * tr * 1.8,
        yy = tb - er - ((R(i, 43) + p * 0.05 * (1 + R(i, 44))) % 1) * (th - er * 2);
      if (ins(xx, yy)) dot(Mt, xx, yy, Math.max(0.5, tr * 0.012 * (1 + R(i, 45))), ok);
    }
    // prescience: faint branching paths inside the gas, one held straight
    const pg = sm(a * 2 - 0.8);
    if (pg > 0.02) {
      const br = (x, y, an, len, d, id) => {
        if (d > 4 || len < 3) return;
        const ex = x + Math.cos(an) * len * pg,
          ey = y + Math.sin(an) * len * pg;
        if (!ins(ex, ey)) return;
        seg(Pf, x, y, ex, ey, ok, 0, 3);
        br(ex, ey, an - 0.45 - R(id, 51) * 0.3, len * 0.75, d + 1, id * 2 + 1);
        br(ex, ey, an + 0.45 + R(id, 52) * 0.3, len * 0.75, d + 1, id * 2 + 2);
      };
      br(tx, tb - er * 1.5, -PI / 2 - 0.5, th * 0.18, 0, 1);
      br(tx, tb - er * 1.5, -PI / 2 + 0.5, th * 0.18, 0, 2);
      seg(Sl, tx, tb - er * 1.5, tx, tb - er * 1.5 - (th - er * 3) * pg, ok, 0, 4);
    }
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.1;
    c.stroke(Tk);
    c.lineWidth = lw * 0.6;
    c.stroke(Bd);
    c.globalAlpha = gg * 0.85;
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.7;
    c.stroke(Gs);
    c.fillStyle = acc;
    c.fill(Mt);
    c.globalAlpha = pg * 0.6;
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.5;
    c.stroke(Pf);
    c.globalAlpha = pg;
    c.strokeStyle = acc;
    c.lineWidth = lw * 1.3;
    c.stroke(Sl);
    const lg = sm(a * 2.2 - 1.1);
    if (lg > 0.02) {
      c.globalAlpha = lg;
      const f = Math.max(8, S * 0.05);
      lab(c, O, 'MELANGE', tx, tb + er + tr * 0.35 + f * 1.8, f, 'center', ink2);
    }
    c.globalAlpha = 1;
  }

  K.register('thoreau', { id: 'cabin', label: 'The house, 10 × 15', draw: cabin });
  K.register('thoreau', { id: 'survey', label: 'A reduced plan, 1846', draw: survey });
  K.register('thoreau', { id: 'room', label: 'Three chairs', draw: room });
  K.register('whitman', { id: 'book', label: '1855 first edition', draw: book });
  K.register('whitman', { id: 'hawk', label: 'The spotted hawk', draw: hawk });
  K.register('football', { id: 'goalie', label: 'Lolek in goal', draw: goalie });
  K.register('football', { id: 'campnou', label: 'Camp Nou, 1982', draw: campnou });
  K.register('navigators', { id: 'course', label: 'The safe course', draw: course });
  K.register('navigators', { id: 'liner', label: 'Heighliner', draw: liner });
  K.register('navigators', { id: 'tank', label: 'Spice tank', draw: tank });
})();
