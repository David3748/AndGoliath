import * as K from '../pen.js';

/* g05 movies, second pass: drawn from the films' real places, props and shots (notes: scripts/research/g05-movies.md).
   Shawshank: the pipe in the storm, the poster hole, the oak and the wall.  Godfather II: Ellis Island window, San Rocco festa, Lake Tahoe.
   Dune Part Two: the first worm ride, the Giedi Prime arena.  Into the Spider-Verse: the leap of faith, Brooklyn in print, the collider.
   Places, objects and compositions only: no likenesses, no costumes, no logos. */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;
  /* ---------- helpers ---------- */
  const poly = (P, pts, ok, closed = 1, st = 6) => {
    const n = closed ? pts.length : pts.length - 1;
    for (let k = 0; k < n; k++) {
      const A = pts[k],
        B = pts[(k + 1) % pts.length];
      seg(P, A[0], A[1], B[0], B[1], ok, 0, st);
    }
  };
  const shape = (pts) => {
    const P = new Path2D();
    pts.forEach((q, k) => (k ? P.lineTo(q[0], q[1]) : P.moveTo(q[0], q[1])));
    P.closePath();
    return P;
  };
  const knock = (c, O, P) => {
    if (O.paper) {
      c.fillStyle = O.paper;
      c.fill(P);
    }
  };
  const ST = (c, P, col, lw, al) => {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.globalAlpha = al;
    c.stroke(P);
  };
  const FL = (c, P, col, al) => {
    c.fillStyle = col;
    c.globalAlpha = al;
    c.fill(P);
  };
  /* scanline hatch of any polygon at angle ang, spacing sp */
  function hatch(P, pts, ang, sp, ok, st = 7, j0 = 0) {
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      U = pts.map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca]);
    let v0 = 1e9,
      v1 = -1e9;
    for (const q of U) {
      v0 = Math.min(v0, q[1]);
      v1 = Math.max(v1, q[1]);
    }
    for (let v = v0 + sp * (0.5 + j0); v < v1; v += sp) {
      const xs = [];
      for (let i = 0; i < U.length; i++) {
        const A = U[i],
          B = U[(i + 1) % U.length];
        if (A[1] <= v != B[1] <= v) xs.push(A[0] + ((v - A[1]) / (B[1] - A[1])) * (B[0] - A[0]));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const u1 = xs[i],
          u2 = xs[i + 1];
        seg(P, u1 * ca - v * sa, u1 * sa + v * ca, u2 * ca - v * sa, u2 * sa + v * ca, ok, 0, st);
      }
    }
  }
  const ellPts = (x, y, rx, ry, n = 40, a0 = 0, a1 = TAU, rot = 0) => {
    const o = [],
      cr = Math.cos(rot),
      sr = Math.sin(rot);
    for (let k = 0; k <= n; k++) {
      const t = a0 + ((a1 - a0) * k) / n,
        u = Math.cos(t) * rx,
        v = Math.sin(t) * ry;
      o.push([x + u * cr - v * sr, y + u * sr + v * cr]);
    }
    return o;
  };
  const stage = (O) => {
    const { w, S, g } = O,
      xr = w - Math.max(22, g * 0.55),
      W = Math.min(S * 2.7, w * 0.52);
    return { xr, W, xl: xr - W, xc: xr - W / 2 };
  };
  /* falling rain streaks */
  function rainFall(c, O, x0, x1, y0, y1, dens, seed, sl, al) {
    const { a, p, ok, ink, acc, S, sc } = O,
      H = y1 - y0;
    if (H < 10) return;
    const n = Math.round((x1 - x0) / dens),
      L = Math.max(7, S * 0.085),
      fall = p * S * 3,
      pi = new Path2D(),
      pa = new Path2D();
    for (let k = 0; k < n; k++) {
      if (R(k, seed) > a * 1.1) continue;
      const yy = (R(k, seed + 1) * H + fall * (0.8 + 0.4 * R(k, seed + 2))) % H,
        y = y0 + yy,
        x = x0 + R(k, seed + 3) * (x1 - x0) + yy * sl,
        l = L * (0.6 + 0.7 * R(k, seed + 4)) * cl(yy / (H * 0.08), 0, 1) * cl((H - yy) / (H * 0.06), 0, 1);
      if (l < 2 || !ok(x, y, 1) || !ok(x - sl * l, y - l, 1)) continue;
      const P = R(k, seed + 5) < 0.07 ? pa : pi;
      P.moveTo(x, y);
      P.lineTo(x - sl * l, y - l);
    }
    c.lineCap = 'round';
    ST(c, pi, ink, Math.max(0.45, 0.6 * sc), al);
    ST(c, pa, acc, Math.max(0.45, 0.6 * sc), al);
    c.lineCap = 'butt';
  }
  /* a small generic standing silhouette (no likeness): arms angle from hanging (0) to raised (1) */
  function stander(c, x, y, s, arm, col, lean = 0) {
    const sh = y - s * 0.74,
      hip = y - s * 0.42,
      hx = x + lean * s * 0.06;
    c.strokeStyle = col;
    c.fillStyle = col;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.lineWidth = Math.max(1, s * 0.06);
    c.beginPath();
    c.moveTo(x - s * 0.07, y);
    c.lineTo(x - s * 0.03, hip);
    c.moveTo(x + s * 0.07, y);
    c.lineTo(x + s * 0.03, hip);
    const an = 0.15 + arm * 2.35;
    for (const sd of [-1, 1]) {
      c.moveTo(hx + sd * s * 0.08, sh + s * 0.02);
      const ex = hx + sd * Math.sin(an) * s * 0.2,
        ey = sh + s * 0.02 + Math.cos(an) * s * 0.2;
      c.lineTo(ex, ey);
      c.lineTo(ex + sd * Math.sin(an + 0.15 * arm) * s * 0.18, ey + Math.cos(an + 0.15 * arm) * s * 0.18);
    }
    c.stroke();
    c.beginPath();
    c.moveTo(hx - s * 0.085, sh);
    c.lineTo(hx + s * 0.085, sh);
    c.lineTo(x + s * 0.06, hip);
    c.lineTo(x - s * 0.06, hip);
    c.closePath();
    c.fill();
    c.beginPath();
    c.arc(hx + lean * s * 0.03, sh - s * 0.11, s * 0.065, 0, TAU);
    c.fill();
    c.lineCap = 'butt';
  }

  /* =================== THE SHAWSHANK REDEMPTION =================== */
  /* the Gothic Mansfield reformatory as a skyline silhouette, centre x, base y, width rw, height unit hh */
  function reformatory(c, O, x, y, rw, hh, al) {
    const { ok, ink, acc, sc } = O,
      B = [
        [-0.5, -0.19, 0.36, 'hip', 0.13],
        [0.19, 0.5, 0.36, 'hip', 0.13],
        [-0.5, -0.41, 0.5, 'pyr', 0.26],
        [0.41, 0.5, 0.5, 'pyr', 0.26],
        [-0.19, 0.19, 0.52, 'gab', 0.22],
        [-0.24, -0.17, 0.62, 'pyr', 0.24],
        [0.17, 0.24, 0.62, 'pyr', 0.24],
        [-0.13, -0.04, 0.82, 'pyr', 0.36],
        [0.04, 0.13, 0.82, 'pyr', 0.36],
        [-0.025, 0.025, 0.7, 'pyr', 0.12],
      ];
    const out = new Path2D(),
      hat = new Path2D(),
      win = new Path2D(),
      lit = new Path2D();
    for (const [u0, u1, t, rt, rh] of B) {
      const x0 = x + u0 * rw,
        x1 = x + u1 * rw,
        yt = y - t * hh,
        ry = y - (t + rh) * hh,
        xm = (x0 + x1) / 2;
      const roof =
        rt == 'pyr'
          ? [
              [x0 - rw * 0.008, yt],
              [xm, ry],
              [x1 + rw * 0.008, yt],
            ]
          : rt == 'gab'
            ? [
                [x0, yt],
                [x0 + (x1 - x0) * 0.2, ry],
                [x1 - (x1 - x0) * 0.2, ry],
                [x1, yt],
              ]
            : [
                [x0 - rw * 0.005, yt],
                [x0 + (x1 - x0) * 0.12, ry],
                [x1 - (x1 - x0) * 0.12, ry],
                [x1 + rw * 0.005, yt],
              ];
      const body = [[x0, y], [x0, yt], ...roof, [x1, yt], [x1, y]];
      c.globalAlpha = al;
      knock(c, O, shape(body));
      poly(out, body, ok, 1, 5);
      hatch(hat, [[x0, yt], ...roof, [x1, yt]], 1.1, Math.max(2, 2.4 * sc), ok, 6);
      const nw = Math.max(1, Math.round((x1 - x0) / (rw * 0.034))),
        fl = Math.max(1, Math.round((t * hh) / (hh * 0.12)));
      for (let r = 0; r < fl; r++)
        for (let k = 0; k < nw; k++) {
          const wx = x0 + ((k + 0.5) * (x1 - x0)) / nw,
            wy = y - hh * 0.06 - r * hh * 0.12,
            ws = rw * 0.0042,
            wh = hh * 0.06;
          if (wy - wh < yt + hh * 0.02 || !ok(wx, wy, 2)) continue;
          const P = R((k * 7 + r * 13 + u0 * 90) | 0, 601) < 0.07 ? lit : win;
          P.moveTo(wx - ws, wy);
          P.lineTo(wx - ws, wy - wh * 0.75);
          P.arc(wx, wy - wh * 0.75, ws, PI, 0);
          P.lineTo(wx + ws, wy);
          P.closePath();
        }
      if (u1 - u0 > 0.15) {
        hatch(
          hat,
          [
            [x1 - (x1 - x0) * 0.18, y],
            [x1 - (x1 - x0) * 0.18, yt],
            [x1, yt],
            [x1, y],
          ],
          PI / 2,
          Math.max(2.2, 2.6 * sc),
          ok,
          6,
        );
      }
    }
    ST(c, out, ink, Math.max(0.55, 0.75 * sc), al);
    ST(c, hat, ink, Math.max(0.4, 0.45 * sc), al * 0.8);
    FL(c, win, ink, al * 0.85);
    FL(c, lit, acc, al);
  }
  function shawEscape(c, O) {
    const { h, S, p, a, cy, ok, ink, ink2, acc, sc, i } = O;
    if (a < 0.01) return;
    const { xl, xr, W } = stage(O),
      ga = sm(a * 1.7),
      lw = Math.max(0.55, 0.75 * sc),
      hY = cy - S * 0.36,
      gy = Math.min(h - S * 0.4, cy + S * 0.62),
      bt = gy - S * 0.34;
    c.lineCap = 'butt';
    rainFall(c, O, xl - S * 0.6, O.w - 14, cy - S * 1.75, gy + S * 0.3, 3.2 * sc, 511, 0.17, 0.72);
    const rw = Math.min(W * 0.82, S * 2.2),
      rh = S * 0.7,
      rx = xr - rw * 0.5 - W * 0.02 + (p - i) * S * 0.05;
    {
      const lx = rx + rw * 0.36,
        ly = cy - S * 1.75,
        gr = sm(a * 1.6 - 0.25),
        P = new Path2D(),
        P2 = new Path2D();
      let x = lx,
        y = ly;
      const pts = [[x, y]],
        y2 = hY - rh * 0.45;
      for (let k = 1; k <= 8; k++) {
        x += (R(k, 621) - 0.5) * S * 0.16;
        y += (y2 - ly) / 8;
        pts.push([x, y]);
      }
      const n = Math.floor(gr * 8);
      for (let k = 0; k < n; k++) seg(P, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], ok, 0, 4);
      for (const b of [2, 4, 5])
        if (b < n) {
          let bx = pts[b][0],
            by = pts[b][1];
          for (let m = 0; m < 3; m++) {
            const nx = bx + (R(b * 5 + m, 623) + 0.2) * S * 0.09,
              ny = by + S * 0.07;
            seg(P2, bx, by, nx, ny, ok, 0, 4);
            bx = nx;
            by = ny;
          }
        }
      const fl = 0.65 + 0.35 * Math.sin(p * 7.3 + 1);
      c.lineJoin = 'miter';
      ST(c, P, acc, Math.max(1.2, 2 * sc), ga * fl);
      ST(c, P2, acc, Math.max(0.6, 1 * sc), ga * fl * 0.8);
      c.lineJoin = 'round';
    }
    reformatory(c, O, rx, hY + (1 - sm(a * 1.3)) * rh * 1.2, rw, rh, ga);
    {
      const P = new Path2D(),
        G = new Path2D();
      seg(P, xl - S * 0.55, hY, xr, hY, ok, 0, 6);
      for (let k = 0; k < 6; k++) {
        const y = hY + (bt - hY) * ((k + 1) / 7) ** 1.3;
        seg(G, xl - S * 0.4 + R(k, 630) * S * 0.2, y, xr - R(k, 631) * S * 0.3, y, ok, 0, 8);
      }
      ST(c, P, ink, lw, ga);
      ST(c, G, ink, lw * 0.45, ga * 0.5);
    }
    const px = xl + W * 0.3,
      py = gy - S * 0.17,
      pr = S * 0.155;
    {
      const bank = [
          [xl - S * 0.55, bt],
          [xr, bt],
          [xr, gy - S * 0.02],
          [xl - S * 0.55, gy - S * 0.02],
        ],
        P = new Path2D(),
        T = new Path2D();
      c.globalAlpha = ga;
      knock(c, O, shape(bank));
      seg(P, xl - S * 0.55, bt, xr, bt, ok, 0, 5);
      for (let x = xl - S * 0.5; x < xr; x += S * 0.03) {
        const s = S * (0.03 + R(x | 0, 633) * 0.035);
        seg(T, x, bt, x + s * 0.3, bt - s, ok, 0, 3);
        seg(T, x + S * 0.01, bt, x - s * 0.25, bt - s * 0.8, ok, 0, 3);
      }
      ST(c, P, ink, lw * 1.2, ga);
      ST(c, T, ink, lw * 0.6, ga);
      const H = new Path2D(),
        hole = (x, y) => x > px - pr * 1.75 && x < px + pr * 0.5 && y > py - pr * 1.05 && y < py + pr * 1.05;
      hatch(H, bank, 0.75, Math.max(2.6, 3.3 * sc), (x, y, r) => ok(x, y, r) && !hole(x, y), 5);
      ST(c, H, ink, lw * 0.5, ga * 0.75);
    }
    {
      const g2 = sm(a * 1.5 - 0.2),
        P = new Path2D(),
        D = new Path2D(),
        body = [
          [px - pr * 1.7, py - pr],
          [px, py - pr],
          [px, py + pr],
          [px - pr * 1.7, py + pr],
        ];
      c.globalAlpha = ga;
      knock(c, O, shape(body));
      seg(P, px - pr * 1.7, py - pr, px, py - pr, ok, 0, 4);
      seg(P, px - pr * 1.7, py + pr, px, py + pr, ok, 0, 4);
      for (const u of [0.5, 1.1])
        trace(
          P,
          16,
          (t) => {
            const an = -PI / 2 + t * PI;
            return [px - pr * u + Math.cos(an) * pr * 0.36, py + Math.sin(an) * pr];
          },
          ok,
          0,
        );
      for (let k = 1; k < 9; k++) {
        const yy = py + pr * ((k / 9) * 2 - 1) * 0.97;
        if (yy > py + pr * 0.05) seg(D, px - pr * 1.7, yy, px - pr * 0.1, yy, ok, 0, 6);
      }
      const rim = ellPts(px, py, pr * 0.44, pr * 1.04, 36);
      knock(c, O, shape(rim));
      poly(P, rim, ok, 1, 4);
      const inner = shape(ellPts(px + pr * 0.04, py + pr * 0.03, pr * 0.31, pr * 0.8, 30));
      FL(c, inner, ink, ga);
      ST(c, P, ink, lw * 1.2, ga);
      ST(c, D, ink, lw * 0.5, ga * 0.8);
      const Wt = new Path2D();
      for (let k = 0; k < 11; k++) {
        const y0 = py + pr * (-0.1 + k * 0.08),
          v = S * (0.06 + k * 0.022);
        trace(Wt, 16, (t) => [px + pr * 0.1 + v * t, y0 + (gy + S * 0.02 - y0) * t * t], ok, 0);
      }
      ST(c, Wt, ink2, lw * 0.75, ga * g2);
      const Sp = new Path2D();
      for (let k = 0; k < 10; k++) {
        const an = -PI * (0.15 + R(k, 648) * 0.7),
          r = S * (0.03 + R(k, 649) * 0.05),
          x = px + pr * 0.4 + S * 0.12 + Math.cos(an) * r,
          y = gy + Math.sin(an) * r * 0.6;
        if (ok(x, y, 1)) {
          Sp.moveTo(x + 1.1 * sc, y);
          Sp.arc(x, y, 1.1 * sc, 0, TAU);
        }
      }
      FL(c, Sp, ink2, ga * g2);
    }
    {
      const P = new Path2D(),
        Rr = new Path2D(),
        y1 = Math.min(h - 16, gy + S * 0.45);
      for (let y = gy, k = 0; y < y1; k++, y += S * (0.03 + k * 0.012)) {
        let x = xl - S * 0.55 + R(k, 640) * S * 0.1;
        while (x < xr) {
          const l = S * (0.08 + R((k * 13 + x) | 0, 641) * 0.22);
          seg(P, x, y, Math.min(xr, x + l), y, ok, 0, 6);
          x += l + S * (0.03 + R(x | 0, 642) * 0.06);
        }
      }
      for (let k = 0; k < 18; k++) {
        const ph = (p * 1.3 + R(k, 645)) % 1,
          x = xl - S * 0.4 + R(k, 646) * (W + S * 0.4),
          y = gy + S * 0.05 + R(k, 647) * (y1 - gy - S * 0.08),
          r = S * (0.012 + ph * 0.06);
        if (!ok(x, y, r)) continue;
        Rr.moveTo(x + r, y);
        Rr.ellipse(x, y, r, r * 0.25, 0, 0, TAU);
      }
      ST(c, P, ink, lw * 0.6, ga * 0.85);
      ST(c, Rr, ink, lw * 0.5, ga * 0.6);
    }
    const fx = xl + W * 0.68,
      fy = gy + S * 0.13,
      fs = S * 0.34;
    if (ok(fx, fy - fs * 0.5, fs * 0.5)) {
      c.globalAlpha = ga;
      stander(c, fx, fy, fs, sm(a * 1.6 - 0.45), ink);
      const Q = new Path2D();
      Q.rect(fx - fs * 0.22, fy - fs * 0.02, fs * 0.44, fs * 0.12);
      knock(c, O, Q);
      const P = new Path2D();
      for (const r of [0.12, 0.22]) {
        P.moveTo(fx + fs * r, fy);
        P.ellipse(fx, fy, fs * r, fs * r * 0.2, 0, 0, TAU);
      }
      ST(c, P, ink, lw * 0.7, ga);
    }
    c.globalAlpha = 1;
  }

  K.register('shawshank', { id: 'escape', label: 'The pipe and the storm', draw: shawEscape });

  /* =================== THE GODFATHER PART II =================== */
  /* 1901: the quarantine window at Ellis Island, the Statue across the harbour in Willis amber */
  function gfEllis(c, O) {
    const { h, S, p, a, cy, ok, ink, ink2, acc, acc2, sc, i } = O;
    if (a < 0.01) return;
    const { xl, xr, W } = stage(O),
      ga = sm(a * 1.6),
      lw = Math.max(0.55, 0.75 * sc),
      d = p - i;
    c.lineCap = 'butt';
    const ww = Math.min(W * 0.74, S * 1.55),
      wx1 = xr - W * 0.05,
      wx0 = wx1 - ww,
      wy1 = cy + S * 0.55,
      wy0 = cy - S * 1.5,
      ar = ww / 2,
      ay = wy0 + ar,
      ft = S * 0.055;
    const inW = (x, y, m = 0) =>
      x > wx0 - m && x < wx1 + m && y < wy1 + m && (y > ay || Math.hypot(x - (wx0 + ar), y - ay) < ar + m);
    const winPts = (m) => [
      [wx0 - m, wy1 + m],
      ...ellPts(wx0 + ar, ay, ar + m, ar + m, 40, PI, TAU),
      [wx1 + m, wy1 + m],
    ];
    // the dark room around the window: hatched wall
    {
      const Hh = new Path2D(),
        reg = [
          [wx0 - S * 0.75, cy - S * 1.75],
          [xr + S * 0.3, cy - S * 1.75],
          [xr + S * 0.3, Math.min(h - 14, wy1 + S * 0.75)],
          [wx0 - S * 0.75, Math.min(h - 14, wy1 + S * 0.75)],
        ];
      const vc = [wx0 + ar, (wy0 + wy1) / 2],
        vr = [ar + S * 0.75, (wy1 - wy0) / 2 + S * 0.55],
        vg = (x, y) =>
          ((x - vc[0]) / vr[0]) ** 2 + ((y - vc[1]) / vr[1]) ** 2 <
          0.82 + 0.25 * R(Math.floor(x / (9 * sc)), Math.floor(y / (9 * sc)) + 740);
      hatch(
        Hh,
        reg,
        -0.85,
        Math.max(2.8, 3.5 * sc),
        (x, y, r) => ok(x, y, r) && !inW(x, y, ft + 2) && vg(x, y),
        6,
      );
      hatch(
        Hh,
        reg,
        0.85,
        Math.max(5.5, 7 * sc),
        (x, y, r) => ok(x, y, r) && !inW(x, y, ft + 2) && vg(x, y) && y < wy1 + S * 0.3,
        6,
      );
      ST(c, Hh, ink2, lw * 0.45, ga * 0.55);
    }
    // the harbour through the glass: haze, water, the steamship, the Statue
    const okI = (x, y, r) => ok(x, y, r) && inW(x, y, -ft * 0.5),
      hz = cy + S * 0.12;
    {
      const Hz = new Path2D(),
        Wt = new Path2D();
      for (let y = wy0 + S * 0.1; y < hz - S * 0.05; y += S * 0.055) {
        seg(Hz, wx0, y, wx1, y, okI, 0, 7);
      }
      for (let y = hz + S * 0.02, k = 0; y < wy1; k++, y += S * (0.025 + k * 0.008)) {
        let x = wx0 + R(k, 700) * S * 0.08;
        while (x < wx1) {
          const l = S * (0.05 + R((k * 7 + x) | 0, 701) * 0.14);
          seg(Wt, x, y, x + l, y, okI, 0, 6);
          x += l + S * 0.04;
        }
      }
      ST(c, Hz, acc2, lw * 0.6, ga * 0.55);
      ST(c, Wt, ink, lw * 0.55, ga * 0.8);
      const Hl = new Path2D();
      seg(Hl, wx0, hz, wx1, hz, okI, 0, 6);
      ST(c, Hl, ink, lw * 0.7, ga);
    }
    {
      const bx = wx0 + ww * 0.19 + d * S * 0.12,
        by = hz + S * 0.06,
        L = Math.min(S * 0.5, ww * 0.3),
        P = new Path2D(),
        Sm = new Path2D();
      const hull = [
          [bx - L / 2, by - S * 0.035],
          [bx + L / 2, by - S * 0.045],
          [bx + L * 0.44, by],
          [bx - L * 0.44, by],
        ],
        sup = [
          [bx - L * 0.25, by - S * 0.035],
          [bx - L * 0.25, by - S * 0.07],
          [bx + L * 0.2, by - S * 0.075],
          [bx + L * 0.2, by - S * 0.04],
        ];
      c.globalAlpha = ga;
      for (const q of [hull, sup]) knock(c, O, shape(q));
      poly(P, hull, okI, 1, 4);
      poly(P, sup, okI, 1, 4);
      hatch(P, hull, 0, Math.max(1.5, 1.8 * sc), okI, 4);
      for (const fx of [-0.08, 0.08]) {
        const x = bx + fx * L,
          f = [
            [x - S * 0.018, by - S * 0.07],
            [x - S * 0.016, by - S * 0.15],
            [x + S * 0.016, by - S * 0.15],
            [x + S * 0.018, by - S * 0.07],
          ];
        knock(c, O, shape(f));
        poly(P, f, okI, 1, 3);
        trace(
          Sm,
          20,
          (t) => [
            x - t * S * 0.32 + Math.sin(t * 7 + p * 2 + fx * 20) * S * 0.015,
            by - S * 0.15 - t * S * 0.07 - Math.sin(t * 3) * S * 0.02,
          ],
          okI,
          0,
        );
      }
      for (const mx of [-0.38, 0.36]) seg(P, bx + mx * L, by - S * 0.04, bx + mx * L, by - S * 0.2, okI, 0, 4);
      ST(c, P, ink, lw * 0.8, ga);
      ST(c, Sm, ink2, lw * 0.7, ga * 0.6);
    }
    {
      const sx = wx0 + ww * 0.53,
        u = Math.min(S * 1.18, ww * 0.78),
        rise = (1 - sm(a * 1.4 - 0.1)) * u * 0.25,
        by = hz + rise,
        P = new Path2D(),
        Hh = new Path2D(),
        Hd = new Path2D();
      const isl = [
          [sx - u * 0.3, by],
          [sx - u * 0.22, by - u * 0.04],
          [sx + u * 0.22, by - u * 0.04],
          [sx + u * 0.3, by],
        ],
        fort = [
          [sx - u * 0.17, by - u * 0.04],
          [sx - u * 0.15, by - u * 0.1],
          [sx + u * 0.15, by - u * 0.1],
          [sx + u * 0.17, by - u * 0.04],
        ],
        ped = [
          [sx - u * 0.075, by - u * 0.1],
          [sx - u * 0.06, by - u * 0.38],
          [sx + u * 0.06, by - u * 0.38],
          [sx + u * 0.075, by - u * 0.1],
        ],
        cap = [
          [sx - u * 0.07, by - u * 0.38],
          [sx - u * 0.07, by - u * 0.41],
          [sx + u * 0.07, by - u * 0.41],
          [sx + u * 0.07, by - u * 0.38],
        ];
      const b0 = by - u * 0.41,
        robe = [
          [sx - u * 0.07, b0],
          [sx - u * 0.055, b0 - u * 0.2],
          [sx - u * 0.04, b0 - u * 0.35],
          [sx + u * 0.035, b0 - u * 0.36],
          [sx + u * 0.05, b0 - u * 0.2],
          [sx + u * 0.065, b0],
        ];
      const arm = [
          [sx - u * 0.035, b0 - u * 0.33],
          [sx - u * 0.062, b0 - u * 0.5],
          [sx - u * 0.042, b0 - u * 0.505],
          [sx - u * 0.012, b0 - u * 0.36],
        ],
        hx = sx - u * 0.002,
        hy = b0 - u * 0.395,
        tab = [
          [sx + u * 0.035, b0 - u * 0.2],
          [sx + u * 0.06, b0 - u * 0.27],
          [sx + u * 0.075, b0 - u * 0.25],
          [sx + u * 0.05, b0 - u * 0.18],
        ];
      c.globalAlpha = ga;
      for (const q of [isl, fort, ped, cap, robe, arm, tab]) knock(c, O, shape(q));
      for (const q of [isl, fort, ped, cap, robe, arm, tab]) poly(P, q, okI, 1, 3);
      hatch(Hh, ped, PI / 2, Math.max(1.6, 2 * sc), okI, 4);
      hatch(Hd, robe, PI / 2 - 0.05, Math.max(1.1, 1.3 * sc), okI, 4);
      hatch(Hd, arm, PI / 2, Math.max(1.3, 1.6 * sc), okI, 4);
      for (let k = 1; k < 4; k++)
        seg(P, sx - u * 0.065, by - u * (0.1 + k * 0.07), sx + u * 0.065, by - u * (0.1 + k * 0.07), okI, 0, 4);
      P.moveTo(hx + u * 0.022, hy);
      P.arc(hx, hy, u * 0.022, 0, TAU);
      for (let k = 0; k < 7; k++) {
        const an = -PI + 0.2 + (k * (PI - 0.4)) / 6;
        P.moveTo(hx + Math.cos(an) * u * 0.024, hy + Math.sin(an) * u * 0.024);
        P.lineTo(hx + Math.cos(an) * u * 0.065, hy + Math.sin(an) * u * 0.06);
      }
      ST(c, Hh, ink, lw * 0.45, ga * 0.8);
      ST(c, Hd, ink, lw * 0.5, ga);
      ST(c, P, ink, lw * 0.8, ga);
      const tx = sx - u * 0.048,
        ty = b0 - u * 0.52,
        fl = u * 0.045 * (1 + 0.12 * Math.sin(p * 5));
      c.fillStyle = acc;
      c.globalAlpha = ga;
      c.beginPath();
      c.moveTo(tx, ty - fl);
      c.quadraticCurveTo(tx + fl * 0.55, ty - fl * 0.2, tx, ty);
      c.quadraticCurveTo(tx - fl * 0.55, ty - fl * 0.2, tx, ty - fl);
      c.fill();
      const Gl = new Path2D();
      for (let k = 0; k < 10; k++) {
        const an = (k / 10) * TAU,
          r0 = u * 0.05,
          r1 = u * (0.08 + R(k, 702) * 0.04);
        seg(
          Gl,
          tx + Math.cos(an) * r0,
          ty - fl * 0.5 + Math.sin(an) * r0,
          tx + Math.cos(an) * r1,
          ty - fl * 0.5 + Math.sin(an) * r1,
          okI,
          0,
          3,
        );
      }
      ST(c, Gl, acc, lw * 0.5, ga * 0.7);
    }
    // the window: frame, glazing bars, sill
    {
      const P = new Path2D(),
        G = new Path2D(),
        out = winPts(ft),
        inn = winPts(0);
      poly(P, out, ok, 1, 5);
      poly(P, inn, ok, 1, 5);
      for (const f of [1 / 3, 2 / 3]) seg(G, wx0 + ww * f, ay, wx0 + ww * f, wy1, ok, 0, 5);
      for (const f of [0.33, 0.66]) seg(G, wx0, ay + (wy1 - ay) * f, wx1, ay + (wy1 - ay) * f, ok, 0, 5);
      seg(G, wx0, ay, wx1, ay, ok, 0, 5);
      for (let k = 1; k < 5; k++) {
        const an = PI + (k * PI) / 5;
        seg(
          G,
          wx0 + ar + Math.cos(an) * ar * 0.35,
          ay + Math.sin(an) * ar * 0.35,
          wx0 + ar + Math.cos(an) * ar,
          ay + Math.sin(an) * ar,
          ok,
          0,
          5,
        );
      }
      trace(
        G,
        24,
        (t) => {
          const an = PI + t * PI;
          return [wx0 + ar + Math.cos(an) * ar * 0.35, ay + Math.sin(an) * ar * 0.35];
        },
        ok,
        0,
      );
      const sill = [
        [wx0 - ft * 1.6, wy1 + ft],
        [wx1 + ft * 1.6, wy1 + ft],
        [wx1 + ft * 1.3, wy1 + ft * 2],
        [wx0 - ft * 1.3, wy1 + ft * 2],
      ];
      c.globalAlpha = ga;
      knock(c, O, shape(sill));
      poly(P, sill, ok, 1, 5);
      ST(c, G, ink, Math.max(1, 2.2 * sc), ga);
      ST(c, P, ink, lw, ga);
    }
    // amber light thrown onto the floor
    {
      const Lb = new Path2D(),
        sh = -S * 0.4,
        y0 = wy1 + ft * 2.2,
        y1 = Math.min(h - 16, wy1 + S * 0.7),
        beam = [
          [wx0, y0],
          [wx1, y0],
          [wx1 + sh, y1],
          [wx0 + sh, y1],
        ];
      hatch(Lb, beam, 0, Math.max(2.4, 3 * sc), ok, 6);
      ST(c, Lb, acc2, lw * 0.7, ga * 0.7 * sm(a * 1.5 - 0.4));
    }
    // the boy at the sill, seen from behind (a plain silhouette)
    {
      const bx = wx0 + ww * 0.3,
        by = wy1 + ft * 1.1,
        u = S * 0.32;
      if (ok(bx, by - u * 0.3, u * 0.3)) {
        c.fillStyle = ink;
        c.globalAlpha = ga;
        c.beginPath();
        c.moveTo(bx - u * 0.26, by);
        c.quadraticCurveTo(bx - u * 0.25, by - u * 0.32, bx - u * 0.08, by - u * 0.36);
        c.lineTo(bx + u * 0.08, by - u * 0.36);
        c.quadraticCurveTo(bx + u * 0.25, by - u * 0.32, bx + u * 0.26, by);
        c.closePath();
        c.fill();
        c.beginPath();
        c.ellipse(bx, by - u * 0.5, u * 0.11, u * 0.13, 0, 0, TAU);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }
  /* 1917: the Feast of San Rocco down East 6th Street: tenements, fire escapes, the saint's effigy pinned with bills, fireworks over the roofs */

  /* Lake Tahoe as winter comes: the empty chair on the shore, the boathouse on its pilings, the little fishing boat out on the grey water */

  K.register('godfather2', { id: 'ellis', label: 'Ellis Island window', draw: gfEllis });

  /* =================== DUNE: PART TWO =================== */
  /* the first ride: a thumper on a far dune, the worm's ridged back arching out under Canopus, hooks prising up a plate, the rider on the ropes */
  function duneRide(c, O) {
    const { h, S, p, a, cy, ok, ink, ink2, acc, acc2, sc, i } = O;
    if (a < 0.01) return;
    const { xl, xr, W } = stage(O),
      ga = sm(a * 1.6),
      lw = Math.max(0.55, 0.75 * sc),
      d = p - i,
      hz = cy - S * 0.48;
    c.lineCap = 'butt';
    // Canopus, low and enormous
    {
      const sx = xr - W * 0.25,
        sy = hz - S * 0.42,
        sr = S * 0.36,
        P = new Path2D();
      for (let y = sy - sr + 2; y < Math.min(sy + sr, hz); y += Math.max(2.4, 3 * sc)) {
        const ch = Math.sqrt(Math.max(0, sr * sr - (y - sy) ** 2));
        seg(P, sx - ch, y, sx + ch, y, ok, 0, 8);
      }
      ST(c, P, acc, lw * 0.7, ga * 0.8);
      const Cc = new Path2D();
      trace(
        Cc,
        60,
        (t) => {
          const an = PI + t * PI * 1.02;
          const y = sy + Math.sin(an) * sr;
          return y < hz ? [sx + Math.cos(an) * sr, y] : null;
        },
        ok,
        0,
      );
      ST(c, Cc, acc, lw, ga);
    }
    // the dune sea: sharp crests, lee faces hatched
    const ys = Math.min(h - S * 0.32, cy + S * 0.66);
    const dunes = [
      [hz, 0.08, 0.45, 1, 0.6],
      [hz + S * 0.22, 0.12, 0.7, 2, 0.8],
      [hz + S * 0.5, 0.15, 0.95, 3, 1],
    ];
    for (const [y0, amp, f, k, al] of dunes) {
      const P = new Path2D(),
        Hh = new Path2D(),
        x0 = xl - S * 0.6,
        x1 = xr + S * 0.05,
        n = 80,
        pts = [];
      for (let m = 0; m <= n; m++) {
        const t = m / n,
          x = x0 + (x1 - x0) * t,
          ph = t * f * 7 + k * 2.3 + d * 0.25,
          u = (((ph / TAU) % 1) + 1) % 1,
          saw = u < 0.72 ? Math.sin(((u / 0.72) * PI) / 2) : Math.cos((((u - 0.72) / 0.28) * PI) / 2);
        pts.push([x, y0 - S * amp * (saw * 0.85 + 0.15 * Math.sin(t * 11 + k))]);
      }
      const body = [...pts, [x1, ys + S * 0.3], [x0, ys + S * 0.3]];
      c.globalAlpha = ga;
      knock(c, O, shape(body));
      poly(P, pts, ok, 0, 4);
      for (let m = 0; m < n; m++) {
        const A = pts[m],
          B = pts[m + 1];
        if (B[1] > A[1] + 0.2) {
          const dep = S * amp * 1.1;
          for (let j = 1; j * Math.max(2, 2.4 * sc) < dep; j++) {
            const off = j * Math.max(2, 2.4 * sc);
            seg(Hh, A[0], A[1] + off, B[0], B[1] + off, ok, 0, 4);
          }
        }
      }
      ST(c, Hh, ink, lw * 0.42, ga * 0.7 * al);
      ST(c, P, ink, lw * 0.85, ga * al);
    }
    // the thumper on a far crest, pulsing
    {
      const tx = xl + W * 0.12,
        ty = hz + S * 0.2,
        P = new Path2D();
      seg(P, tx, ty, tx, ty - S * 0.14, ok, 0, 3);
      P.moveTo(tx - S * 0.018, ty - S * 0.14);
      P.lineTo(tx + S * 0.018, ty - S * 0.14);
      P.lineTo(tx + S * 0.012, ty - S * 0.18);
      P.lineTo(tx - S * 0.012, ty - S * 0.18);
      P.closePath();
      ST(c, P, ink, lw, ga);
      const Pu = new Path2D();
      for (let k = 0; k < 3; k++) {
        const ph = (p * 1.6 + k / 3) % 1,
          r = S * (0.04 + ph * 0.3);
        trace(
          Pu,
          30,
          (t) => {
            const an = PI * (1 + t);
            return [tx + Math.cos(an) * r, ty + Math.sin(an) * r * 0.28];
          },
          ok,
          0,
        );
      }
      ST(c, Pu, acc, lw * 0.7, ga * 0.7);
    }
    // the worm: a long asymmetric hump of ridged plates breaking the sand
    const xa = xl - S * 0.05,
      xb = xr - W * 0.02,
      Hm = S * 0.78 * (0.3 + 0.7 * sm(a * 1.3)),
      rr = S * 0.27;
    const sp = (t) => [
        xa + (xb - xa) * t,
        ys + rr * 0.55 - Hm * Math.pow(Math.sin(PI * t), 1.3) * (1.15 - 0.4 * t),
      ],
      nrm = (t) => {
        const A = sp(t - 0.002),
          B = sp(t + 0.002),
          dx = B[0] - A[0],
          dy = B[1] - A[1],
          L = Math.hypot(dx, dy);
        return [dy / L, -dx / L];
      };
    const top = (t) => {
        const [x, y] = sp(t),
          [nx, ny] = nrm(t);
        return [x + nx * rr, y + ny * rr];
      },
      bot = (t) => {
        const [x, y] = sp(t),
          [nx, ny] = nrm(t);
        return [x - nx * rr, y - ny * rr];
      };
    {
      const N = 70,
        T = [],
        B = [];
      for (let k = 0; k <= N; k++) {
        const t = k / N;
        T.push(top(t));
        B.push(bot(t));
      }
      const body = [...T, ...B.slice().reverse()];
      c.globalAlpha = ga;
      knock(c, O, shape(body));
      const P = new Path2D(),
        Rg = new Path2D(),
        Hh = new Path2D(),
        nR = 26,
        ph = (p * 0.35) % 1;
      poly(P, T, (x, y, r) => ok(x, y, r) && y < ys, 0, 4);
      for (let k = 0; k < nR; k++) {
        const t = (k + ph) / nR,
          a2 = top(t),
          b2 = bot(t),
          [nx, ny] = nrm(t),
          tg = [-ny, nx];
        for (const o of [0, 0.07])
          trace(
            Rg,
            12,
            (u) => {
              const x = a2[0] + (b2[0] - a2[0]) * u + tg[0] * rr * (0.22 * Math.sin(u * PI) + o),
                y = a2[1] + (b2[1] - a2[1]) * u + tg[1] * rr * (0.22 * Math.sin(u * PI) + o);
              return y < ys - 1 ? [x, y] : null;
            },
            ok,
            0,
          );
      }
      for (let j = 1; j < 8; j++) {
        const f = 0.35 + j * 0.08;
        trace(
          Hh,
          140,
          (t) => {
            const a2 = top(t),
              b2 = bot(t),
              x = a2[0] + (b2[0] - a2[0]) * f,
              y = a2[1] + (b2[1] - a2[1]) * f;
            return y < ys - 1 && (t * nR + ph * 0) % 1 < 0.8 ? [x, y] : null;
          },
          ok,
          0,
        );
      }
      ST(c, Hh, ink, lw * 0.42, ga * 0.8);
      ST(c, Rg, ink, lw * 0.7, ga);
      ST(c, P, ink, lw * 1.3, ga);
    }
    // the foreground sand it breaks through, heaped where it rises and dives
    {
      const x0 = xl - S * 0.6,
        x1 = xr + S * 0.05,
        ex = [top(0.08)[0], top(0.93)[0]],
        sf = (x) =>
          ys -
          S * 0.06 * ex.reduce((m, e) => m + Math.exp(-(((x - e) / (rr * 1.6)) ** 2)), 0) +
          S * 0.012 * Math.sin(x / (S * 0.2)),
        pts = [];
      for (let k = 0; k <= 80; k++) {
        const x = x0 + ((x1 - x0) * k) / 80;
        pts.push([x, sf(x)]);
      }
      c.globalAlpha = ga;
      knock(c, O, shape([...pts, [x1, h], [x0, h]]));
      const P = new Path2D(),
        Rp = new Path2D();
      poly(P, pts, ok, 0, 4);
      for (let j = 1; j < 6; j++) {
        const yo = S * (0.04 * j + 0.01 * j * j);
        trace(
          Rp,
          60,
          (t) => {
            const x = x0 + (x1 - x0) * t,
              y = sf(x) + yo + S * 0.01 * Math.sin(t * 20 + j);
            return y < h - 16 && (t * 9 + j * 0.37) % 1 < 0.7 ? [x, y] : null;
          },
          ok,
          0,
        );
      }
      ST(c, P, ink, lw * 1.1, ga);
      ST(c, Rp, ink, lw * 0.45, ga * 0.6);
    }
    // sand pouring off its back and spraying where it ploughs in
    {
      const D = new Path2D();
      for (let k = 0; k < 170; k++) {
        const t = 0.1 + R(k, 750) * 0.8,
          q = top(t);
        const fall = (p * 1.4 + R(k, 751)) % 1,
          x = q[0] + (R(k, 752) - 0.5) * rr * 0.5 + fall * S * 0.03,
          y = q[1] + fall * (ys - q[1]),
          r = (0.6 + R(k, 753) * 0.9) * sc;
        if (y < ys - 2 && ok(x, y, r)) {
          D.moveTo(x + r, y);
          D.arc(x, y, r, 0, TAU);
        }
      }
      for (const [tt, dir] of [
        [0.08, -1],
        [0.93, 1],
      ]) {
        const ex = top(tt)[0];
        for (let k = 0; k < 50; k++) {
          const an = -PI / 2 + dir * (0.15 + R(k, 754) * 1.1),
            r0 = S * (0.04 + R(k, 755) * 0.35),
            x = ex + Math.cos(an) * r0,
            y = ys - S * 0.05 - Math.abs(Math.sin(an)) * r0 * 0.8,
            r = (0.7 + R(k, 756)) * sc;
          if (ok(x, y, r)) {
            D.moveTo(x + r, y);
            D.arc(x, y, r, 0, TAU);
          }
        }
      }
      FL(c, D, ink2, ga * 0.85);
    }
    // two maker hooks prise up a plate edge to expose the vent; the rider stands braced on the ropes behind them
    {
      const th = 0.4,
        a2 = top(th),
        b2 = bot(th),
        [nx, ny] = nrm(th),
        tg = [-ny, nx],
        lift = rr * 0.16 * sm(a * 1.8 - 0.6),
        P = new Path2D();
      const E = (u) => [a2[0] + (b2[0] - a2[0]) * u, a2[1] + (b2[1] - a2[1]) * u],
        cur = [],
        lip = [];
      for (let k = 0; k <= 8; k++) {
        const u = (k / 8) * 0.42,
          q = E(u),
          bo = rr * 0.22 * Math.sin(u * PI);
        cur.push([q[0] + tg[0] * bo, q[1] + tg[1] * bo]);
        lip.push([
          q[0] + tg[0] * (bo + lift * (1 - u * 1.2)),
          q[1] + tg[1] * (bo + lift * (1 - u * 1.2)) - lift * 0.3 * (1 - u * 2),
        ]);
      }
      if (lift > 1) {
        const vent = [...cur, ...lip.slice().reverse()];
        FL(c, shape(vent), acc, ga);
        poly(P, lip, ok, 0, 3);
      }
      const rd = top(0.5),
        u = S * 0.26,
        hands = [rd[0] - u * 0.18, rd[1] - u * 0.58];
      const hooks = [lip[1], lip[5]].map((q) => [q[0], q[1]]);
      for (const [hx, hy] of hooks) {
        const t2 = [hx - S * 0.06, hy - S * 0.26];
        seg(P, hx, hy, t2[0], t2[1], ok, 0, 3);
        trace(
          P,
          8,
          (t) => {
            const an = PI * 0.5 + t * PI * 1.2;
            return [hx + S * 0.012 + Math.cos(an) * S * 0.018, hy + S * 0.01 + Math.sin(an) * S * 0.018];
          },
          ok,
          0,
        );
      }
      ST(c, P, ink, lw * 1.2, ga);
      const Rp = new Path2D();
      for (const [hx, hy] of hooks) {
        const t2 = [hx - S * 0.06, hy - S * 0.26];
        trace(
          Rp,
          12,
          (t) => [t2[0] + (hands[0] - t2[0]) * t, t2[1] + (hands[1] - t2[1]) * t + Math.sin(t * PI) * S * 0.025],
          ok,
          0,
        );
      }
      ST(c, Rp, ink, lw * 0.7, ga);
      if (ok(rd[0], rd[1] - u * 0.5, u * 0.5)) {
        c.globalAlpha = ga;
        stander(c, rd[0], rd[1] + rr * 0.05, u, 0.5, ink, 1.2);
        c.fillStyle = ink;
        c.beginPath();
        const cx2 = rd[0] + u * 0.02,
          cy2 = rd[1] - u * 0.72,
          fl = Math.sin(p * 3) * u * 0.05;
        c.moveTo(cx2, cy2);
        c.quadraticCurveTo(cx2 + u * 0.35, cy2 + u * 0.05 + fl, cx2 + u * 0.6, cy2 + u * 0.22 + fl);
        c.lineTo(cx2 + u * 0.08, cy2 + u * 0.38);
        c.closePath();
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }
  /* Giedi Prime: the colour bled out under a white sun, inky anti-fireworks blooming like jellyfish over the triangular coliseum */

  K.register('dune2', { id: 'ride', label: 'The first ride', draw: duneRide });

  /* =================== SPIDER-MAN: INTO THE SPIDER-VERSE =================== */
  /* shared: a generic small diving figure (no costume, no likeness), head toward (dx,dy) */
  function diver(P, x, y, s, ang) {
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      T = (u, v) => [x + u * ca - v * sa, y + u * sa + v * ca];
    const L = [
      [
        [0, -0.32],
        [0, 0.08],
      ],
      [
        [0, -0.22],
        [-0.26, -0.36],
      ],
      [
        [0, -0.22],
        [0.26, -0.36],
      ],
      [
        [-0.26, -0.36],
        [-0.36, -0.26],
      ],
      [
        [0.26, -0.36],
        [0.38, -0.24],
      ],
      [
        [0, 0.08],
        [-0.15, 0.36],
      ],
      [
        [0, 0.08],
        [0.17, 0.3],
      ],
      [
        [0.17, 0.3],
        [0.1, 0.46],
      ],
    ];
    for (const [A, B] of L) {
      const a = T(A[0] * s, A[1] * s),
        b = T(B[0] * s, B[1] * s);
      P.moveTo(a[0], a[1]);
      P.lineTo(b[0], b[1]);
    }
    const hd = T(0, -0.43 * s);
    P.moveTo(hd[0] + s * 0.09, hd[1]);
    P.arc(hd[0], hd[1], s * 0.09, 0, TAU);
  }
  /* offset-press copy: stroke a path again, shifted, in another plate colour */
  const plate = (c, P, dx, dy, col, lw, al) => {
    c.save();
    c.translate(dx, dy);
    ST(c, P, col, lw, al);
    c.restore();
  };

  /* the leap of faith: the camera turned 180 degrees, so the fall reads as rising. A ring of leaning towers hangs
   from the street at the top of the frame, window light in halftone dots, shadow in line; the small figure climbs
   the page in stepped echoes; the page is cut into splash-page panels and printed slightly out of register */
  function svLeap(c, O) {
    const { h, S, p, a, cy, ok, ink, acc, acc2, sc, i } = O;
    if (a < 0.01) return;
    const { xl, xr, W, xc } = stage(O),
      ga = sm(a * 1.6),
      lw = Math.max(0.55, 0.75 * sc),
      d = p - i;
    const top = Math.max(14, cy - S * 1.2),
      bot = Math.min(h - 14, cy + S * 1.05),
      Hh = bot - top,
      vx = xc + W * 0.04 + d * S * 0.05,
      vy = top + Hh * 0.06;
    // panel gutters (two diagonals); nothing but borders is drawn inside them
    const gut = [
        [0.38, 0.08],
        [0.7, -0.1],
      ],
      gw = Math.max(5, 7 * sc);
    const gx = (k, y) => xl + W * gut[k][0] + (y - cy) * gut[k][1];
    const inG = (x, y) => {
      for (let k = 0; k < 2; k++) if (Math.abs(x - gx(k, y)) < gw) return true;
      return false;
    };
    const inB = (x, y) => x > xl && x < xr && y > top && y < bot;
    const ok2 = (x, y, r) => inB(x, y) && !inG(x, y) && ok(x, y, r);
    const grow = sm(a * 1.5),
      rot = d * 0.05;
    const Ed = new Path2D(),
      Hc = new Path2D(),
      Dt = new Path2D(),
      Lt = new Path2D();
    const N = 7;
    for (let k = 0; k < N; k++) {
      const th = PI / 2 + rot + (k - (N - 1) / 2) * 0.36 + (R(k, 811) - 0.5) * 0.05,
        dl = 0.1 + R(k, 812) * 0.05,
        r0 = Hh * 0.08,
        r1 = Hh * (1.1 + R(k, 813) * 0.3) * (0.3 + 0.7 * grow);
      const P = (r, t) => [vx + Math.cos(th + t * dl) * r, vy + Math.sin(th + t * dl) * r];
      const A = P(r0, -1),
        B = P(r1, -1),
        C = P(r1, 1),
        D = P(r0, 1);
      seg(Ed, A[0], A[1], B[0], B[1], ok2, 0, 10);
      seg(Ed, D[0], D[1], C[0], C[1], ok2, 0, 10); // floors: lines across the face, closer together toward the street; mullions along the tower
      for (let r = r0 * 1.15, m = 0; r < r1; r *= 1.09, m++) {
        const A1 = P(r, -1),
          B1 = P(r, 1);
        seg(Ed, A1[0], A1[1], B1[0], B1[1], ok2, 0, 4);
        for (let n = 0; n < 4; n++) {
          if (R(m * 5 + n + k * 37, 816) > 0.3) continue;
          const [x, y] = P(r * 1.045, -0.75 + n * 0.5),
            s = Math.max(0.5, (r / Hh) * 3.2 * sc);
          if (ok2(x, y, s)) {
            const Q = R(m + n * 3 + k * 11, 817) < 0.25 ? Lt : Dt;
            Q.moveTo(x + s, y);
            Q.arc(x, y, s, 0, TAU);
          }
        }
      }
      for (const t of [-0.5, 0, 0.5]) {
        const a1 = P(r0 * 1.15, t),
          b1 = P(r1, t);
        seg(Hc, a1[0], a1[1], b1[0], b1[1], ok2, 0, 8);
      }
      // shadow side: lines running along the tower
      const sh = k < (N - 1) / 2 ? -1 : 1;
      for (let j = 1; j < 4; j++) {
        const t = sh * (1 - j * 0.07);
        const a1 = P(r0 * 1.4, t),
          b1 = P(r1, t);
        seg(Hc, a1[0], a1[1], b1[0], b1[1], ok2, 0, 8);
      }
    }
    // the street far below (now at the top): cross streets as small converging lines and a glow of dots
    {
      const g = sm(a * 2 - 0.4);
      for (let m = 0; m < 26; m++) {
        const an = R(m, 818) * TAU,
          rr = Hh * 0.07 * Math.sqrt(R(m, 819)),
          x = vx + Math.cos(an) * rr,
          y = vy + Math.sin(an) * rr * 0.7,
          s = (0.6 + R(m, 820)) * sc * g;
        if (s > 0.2 && ok2(x, y, s)) {
          Lt.moveTo(x + s, y);
          Lt.arc(x, y, s, 0, TAU);
        }
      }
    }
    c.lineCap = 'round';
    plate(c, Ed, 2.6 * sc + d * S * 0.015, 1.4 * sc, acc2, lw * 0.9, ga * 0.6);
    ST(c, Hc, ink, lw * 0.45, ga * 0.5);
    ST(c, Ed, ink, lw, ga);
    FL(c, Dt, ink, ga * 0.8);
    FL(c, Lt, acc, ga);
    // the figure, head toward the street, rising up the page; stepped echoes trail beneath it
    {
      const s = S * 0.32,
        fx = vx + Hh * 0.02;
      let fy = vy + Hh * (0.62 - 0.1 * sm(a * 1.4)) - d * S * 0.1;
      for (let m = 0; m < 8 && !ok(fx, fy, s * 0.55); m++) fy += s * 0.45;
      const F = new Path2D(),
        Ec = new Path2D();
      diver(F, fx, fy, s, PI + 0.12 + d * 0.08);
      for (let e = 1; e <= 3; e++) {
        const E = new Path2D();
        diver(E, fx - e * s * 0.05, fy + e * s * 0.34, s, PI + 0.12 + d * 0.08 - e * 0.05);
        c.lineWidth = Math.max(1, s * 0.075);
        ST(c, E, e == 1 ? acc : acc2, Math.max(1, s * 0.07), ga * (0.55 - e * 0.14));
      }
      if (ok(fx, fy, s * 0.5)) {
        c.lineCap = 'round';
        ST(c, F, ink, Math.max(1.4, s * 0.085), ga);
      }
      // speed lines toward the street
      for (let m = 0; m < 9; m++) {
        const x = fx + (m - 4) * s * 0.13,
          y0 = fy + s * 0.6 + R(m, 821) * s * 0.4,
          L = s * (0.6 + R(m, 822) * 0.9);
        seg(Ec, x, y0, x + (vx - x) * 0.08, y0 + L, ok2, 0, 4);
      }
      ST(c, Ec, ink, lw * 0.6, ga * 0.7);
    }
    // panel borders and gutters
    {
      const Bd = new Path2D(),
        g = sm(a * 2 - 0.2);
      poly(
        Bd,
        [
          [xl, top],
          [xr, top],
          [xr, bot],
          [xl, bot],
        ],
        ok,
        1,
        10,
      );
      for (let k = 0; k < 2; k++)
        for (const sd of [-1, 1]) {
          const y1 = top + (bot - top) * g;
          seg(
            Bd,
            gx(k, top) + sd * gw,
            top,
            gx(k, y1) + sd * gw,
            y1,
            (x, y, r) => inB(x, y) && ok(x, y, r),
            0,
            10,
          );
        }
      ST(c, Bd, ink, lw * 1.3, ga);
    }
    c.lineCap = 'butt';
    c.globalAlpha = 1;
  }

  /* Brooklyn, printed: a row of brownstones with stoops and cornices, a water tank on the roof, a lamppost with
   stickers, shaded in Ben-Day dots and hatch; the colour plates slide into register as the entry arrives */

  /* the Super-Collider: a ring tunnel of gold and chrome segments seen down its axis, the beam line on the floor,
   a burst of dots at the far end; bands of the picture slip sideways into other dimensions in the accent plates */

  K.register('spiderverse', { id: 'leap', label: 'Leap of faith', draw: svLeap });

})();
