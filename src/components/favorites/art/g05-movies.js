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
  function shawPoster(c, O) {
    const { h, S, p, a, cy, ok, ink, ink2, acc, sc, i } = O;
    if (a < 0.01) return;
    const { xl, xr, W } = stage(O),
      ga = sm(a * 1.7),
      lw = Math.max(0.55, 0.75 * sc),
      d = p - i,
      fy = cy + S * 0.4;
    c.lineCap = 'butt';
    // dressed stone of the cell wall down to the floor, then the floor in perspective
    {
      const P = new Path2D(),
        F = new Path2D(),
        cs = S * 0.17,
        y0 = cy - S * 1.5;
      let r = 0;
      for (let y = fy; y > y0; y -= cs, r++) {
        seg(P, xl - S * 0.45, y, xr, y, ok, 0, 7);
        for (let x = xl - S * 0.45 + (r % 2 ? cs * 0.95 : 0) + R(r, 650) * cs * 0.3; x < xr; x += cs * 1.9)
          seg(P, x, y, x, Math.max(y - cs, y0), ok, 0, 7);
      }
      const y1 = Math.min(h - 16, cy + S * 1.15);
      for (let k = 0; k < 4; k++) {
        const y = fy + (y1 - fy) * ((k + 1) / 4) ** 1.5;
        seg(F, xl - S * 0.45, y, xr, y, ok, 0, 8);
      }
      for (let k = 0; k < 8; k++) {
        const x = xl - S * 0.3 + (k * W) / 7;
        seg(F, x, fy, x + (x - (xl + W * 0.5)) * 0.5, y1, ok, 0, 8);
      }
      ST(c, P, ink, lw * 0.5, ga * 0.32);
      ST(c, F, ink, lw * 0.45, ga * 0.3);
      const E = new Path2D();
      seg(E, xl - S * 0.45, fy, xr, fy, ok, 0, 6);
      ST(c, E, ink, lw * 1.1, ga);
    }
    const ph = Math.min(S * 1.2, W * 0.66),
      pw = ph * 0.7,
      pxc = xl + W * 0.44,
      pyc = cy - S * 0.9,
      rot = -0.035 + d * 0.025,
      cr = Math.cos(rot),
      sr = Math.sin(rot);
    const T = (u, v) => [pxc + u * cr - v * sr, pyc + u * sr + v * cr];
    const sheet = [T(-pw / 2, -ph / 2), T(pw / 2, -ph / 2), T(pw / 2, ph / 2), T(-pw / 2, ph / 2)];
    {
      const sh = sheet.map(([x, y]) => [x + S * 0.03, y + S * 0.035]),
        Hs = new Path2D();
      hatch(Hs, sh, 0.8, Math.max(2, 2.3 * sc), ok, 5);
      ST(c, Hs, ink, lw * 0.4, ga * 0.5);
    }
    c.globalAlpha = ga;
    knock(c, O, shape(sheet));
    const P = new Path2D(),
      F = new Path2D(),
      ins = pw * 0.06,
      inner = [
        T(-pw / 2 + ins, -ph / 2 + ins),
        T(pw / 2 - ins, -ph / 2 + ins),
        T(pw / 2 - ins, ph * 0.28),
        T(-pw / 2 + ins, ph * 0.28),
      ];
    poly(P, sheet, ok, 1, 5);
    poly(F, inner, ok, 1, 5);
    const sc0 = T(0, -ph * 0.08),
      spot = (x, y) => ((x - sc0[0]) / (pw * 0.31)) ** 2 + ((y - sc0[1]) / (ph * 0.3)) ** 2 < 1;
    {
      const Hh = new Path2D();
      hatch(Hh, inner, rot + 0.02, Math.max(1.8, 2.1 * sc), (x, y, r) => ok(x, y, r) && !spot(x, y), 5);
      ST(c, Hh, ink2, lw * 0.45, ga * 0.8);
      const S2 = new Path2D();
      poly(S2, ellPts(sc0[0], sc0[1], pw * 0.31, ph * 0.3, 40, 0, TAU, rot), ok, 1, 4);
      ST(c, S2, acc, lw, ga);
    }
    {
      const B = new Path2D(),
        bar = (v, u0, u1, t) => {
          for (let k = 0; k < t; k++) {
            const A = T(u0, v + k * 1.6 * sc),
              C = T(u1, v + k * 1.6 * sc);
            seg(B, A[0], A[1], C[0], C[1], ok, 0, 5);
          }
        };
      bar(ph * 0.34, -pw * 0.36, pw * 0.36, 4);
      bar(ph * 0.42, -pw * 0.22, pw * 0.22, 2);
      bar(ph * 0.47, -pw * 0.3, -pw * 0.05, 1);
      bar(ph * 0.47, pw * 0.05, pw * 0.3, 1);
      ST(c, B, ink, lw * 0.8, ga);
    }
    ST(c, P, ink, lw * 1.1, ga);
    ST(c, F, ink, lw * 0.6, ga);
    c.fillStyle = acc;
    c.globalAlpha = ga;
    c.beginPath();
    for (const [u, v] of [
      [-0.44, -0.47],
      [0.44, -0.47],
      [-0.44, 0.47],
      [0.44, 0.47],
    ]) {
      const [x, y] = T(u * pw, v * ph);
      if (ok(x, y, 3)) {
        c.moveTo(x + 2.2 * sc, y);
        c.arc(x, y, 2.2 * sc, 0, TAU);
      }
    }
    c.fill();
    // the warden's rock went straight through: a torn hole, the tunnel receding into the wall
    {
      const [hx, hy] = T(pw * 0.04, ph * 0.02),
        hr = pw * 0.27 * sm(a * 1.4 - 0.15);
      if (hr > 2) {
        const n = 15,
          edge = [];
        for (let k = 0; k < n; k++) {
          const an = (k / n) * TAU + 0.2,
            rr = hr * (0.78 + R(k, 660) * 0.4);
          edge.push([hx + Math.cos(an) * rr, hy + Math.sin(an) * rr * 0.92]);
        }
        knock(c, O, shape(edge));
        const Rg = new Path2D(),
          Rd = new Path2D(),
          ctr = (m) => [hx + (hr * 0.16 * m) / 7, hy - (hr * 0.1 * m) / 7];
        for (let m = 1; m < 8; m++) {
          const f = 1 - m * 0.105,
            [cx2, cy2] = ctr(m);
          poly(
            Rg,
            edge.map(([x, y], k) => [
              cx2 + (x - hx) * f + (R(k + m * 17, 661) - 0.5) * hr * 0.07,
              cy2 + (y - hy) * f + (R(k + m * 19, 662) - 0.5) * hr * 0.07,
            ]),
            () => true,
            1,
            4,
          );
        }
        for (let k = 0; k < n; k += 2) {
          const [x, y] = edge[k],
            [cx2, cy2] = ctr(7);
          seg(Rd, x, y, cx2 + (x - hx) * 0.26, cy2 + (y - hy) * 0.26, () => true, 0, 4);
        }
        ST(c, Rd, ink, lw * 0.45, ga * 0.8);
        ST(c, Rg, ink, lw * 0.65, ga);
        const [cx2, cy2] = ctr(7);
        c.globalAlpha = ga;
        c.fillStyle = ink;
        c.fill(shape(edge.map(([x, y]) => [cx2 + (x - hx) * 0.27, cy2 + (y - hy) * 0.27])));
        const Fp = new Path2D();
        for (let k = 1; k < n; k += 4) {
          const A = edge[k],
            B = edge[(k + 1) % n],
            m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2],
            o = [m[0] + (m[0] - hx) * 0.5, m[1] + (m[1] - hy) * 0.5],
            f = [A, B, o];
          knock(c, O, shape(f));
          poly(Fp, f, ok, 1, 3);
          hatch(Fp, f, 0.4, Math.max(1.6, 1.8 * sc), ok, 4);
        }
        ST(c, Fp, ink, lw * 0.6, ga);
        const E = new Path2D();
        poly(E, edge, ok, 1, 3);
        ST(c, E, ink, lw * 1.1, ga);
      }
    }
    // the Bible open on the floor, a hammer-shaped hollow cut just past Exodus
    const bx = xl + W * 0.36,
      by = Math.min(h - 20, cy + S * 0.84),
      bw = Math.min(S * 0.95, W * 0.4),
      bh = bw * 0.34,
      sk = bw * 0.16;
    {
      const lft = [
          [bx - bw / 2, by],
          [bx, by + bh * 0.12],
          [bx + sk, by - bh],
          [bx - bw / 2 + sk, by - bh * 1.06],
        ],
        rgt = [
          [bx, by + bh * 0.12],
          [bx + bw / 2, by],
          [bx + bw / 2 + sk, by - bh * 1.06],
          [bx + sk, by - bh],
        ],
        blk = [
          [bx - bw / 2, by],
          [bx, by + bh * 0.12],
          [bx + bw / 2, by],
          [bx + bw / 2, by + bh * 0.17],
          [bx, by + bh * 0.3],
          [bx - bw / 2, by + bh * 0.17],
        ];
      c.globalAlpha = ga;
      for (const q of [blk, lft, rgt]) knock(c, O, shape(q));
      const P3 = new Path2D(),
        Tl = new Path2D();
      poly(P3, blk, ok, 1, 4);
      poly(P3, lft, ok, 1, 4);
      poly(P3, rgt, ok, 1, 4);
      for (let k = 1; k < 5; k++) {
        seg(Tl, bx - bw / 2, by + (bh * 0.17 * k) / 5, bx, by + bh * 0.12 + (bh * 0.18 * k) / 5, ok, 0, 5);
        seg(Tl, bx + bw / 2, by + (bh * 0.17 * k) / 5, bx, by + bh * 0.12 + (bh * 0.18 * k) / 5, ok, 0, 5);
      }
      const Lp = (u, v) => [bx - bw / 2 + u * bw * 0.5 + sk * v, by - bh * v + bh * 0.12 * u * (1 - v)],
        L = (u, v) => [bx + u * bw * 0.5 + sk * v, by - bh * v + bh * 0.12 * (1 - u) * (1 - v)];
      for (let k = 2; k < 10; k++) {
        const v = k / 11,
          A = Lp(0.1, v),
          B = Lp(0.9, v);
        seg(Tl, A[0], A[1], B[0], B[1], ok, 0, 5);
      }
      ST(c, Tl, ink2, lw * 0.45, ga);
      const cav = [
        L(0.16, 0.2),
        L(0.16, 0.6),
        L(0.36, 0.6),
        L(0.36, 0.8),
        L(0.86, 0.8),
        L(0.86, 0.52),
        L(0.36, 0.52),
        L(0.36, 0.2),
      ];
      const Cv = new Path2D();
      poly(Cv, cav, ok, 1, 3);
      hatch(Cv, cav, 0.3, Math.max(1.3, 1.5 * sc), ok, 4);
      ST(c, Cv, ink, lw * 0.6, ga);
      ST(c, P3, ink, lw, ga);
      const [ex, ey] = Lp(0.18, 0.88);
      if (ok(ex, ey, bw * 0.1)) {
        c.fillStyle = acc;
        c.globalAlpha = ga;
        c.font = `italic ${Math.max(6, bw * 0.06)}px Georgia`;
        c.textAlign = 'left';
        c.fillText('EXODUS', ex, ey);
      }
    }
    // the rock hammer, lying on the floor beside it
    {
      const L = S * 0.78 * sm(a * 1.4 - 0.2) + S * 0.01,
        hx = xl + W * 0.66,
        hy = Math.min(h - 24, cy + S * 0.8),
        an = -0.22 + d * 0.04,
        ca = Math.cos(an),
        sa = Math.sin(an),
        tx = hx + ca * L,
        ty = hy + sa * L,
        hw = S * 0.022,
        nx = -sa,
        ny = ca;
      const handle = [
        [hx - nx * hw, hy - ny * hw],
        [tx - nx * hw * 0.8, ty - ny * hw * 0.8],
        [tx + nx * hw * 0.8, ty + ny * hw * 0.8],
        [hx + nx * hw, hy + ny * hw],
      ];
      const V = (m, l) => [tx + nx * S * m + ca * S * l, ty + ny * S * m + sa * S * l],
        hd = [V(-0.15, 0), V(-0.02, -0.03), V(0.08, -0.042), V(0.08, 0.042), V(-0.02, 0.03)];
      c.globalAlpha = ga;
      knock(c, O, shape(handle));
      const P2 = new Path2D(),
        G = new Path2D();
      poly(P2, handle, ok, 1, 4);
      for (const f of [-0.35, 0.3])
        seg(G, hx + nx * hw * f, hy + ny * hw * f, tx + nx * hw * f * 0.8, ty + ny * hw * f * 0.8, ok, 0, 5);
      knock(c, O, shape(hd));
      poly(P2, hd, ok, 1, 3);
      hatch(G, hd, an + PI / 2, Math.max(1.5, 1.8 * sc), ok, 4);
      ST(c, G, ink, lw * 0.5, ga);
      ST(c, P2, ink, lw * 1.1, ga);
      const Sh = new Path2D();
      seg(
        Sh,
        hx + nx * hw * 2,
        hy + ny * hw * 2 + S * 0.01,
        tx + nx * hw * 2,
        ty + ny * hw * 2 + S * 0.01,
        ok,
        0,
        5,
      );
      ST(c, Sh, ink, lw * 0.5, ga * 0.6);
    }
    c.globalAlpha = 1;
  }
  function shawOak(c, O) {
    const { h, S, p, a, cy, ok, ink, acc, sc } = O;
    if (a < 0.01) return;
    const { xl, xr, W } = stage(O),
      ga = sm(a * 1.7),
      lw = Math.max(0.55, 0.75 * sc),
      hY = cy + S * 0.3;
    c.lineCap = 'butt';
    const Cr = Math.min(S * 0.95, W * 0.38) * (0.6 + 0.4 * sm(a * 1.3)),
      ox = xr - Math.min(S * 0.95, W * 0.38) * 1.32,
      oy = cy + S * 0.42,
      sw = Math.sin(p * 1.3) * 0.025;
    // hayfield: horizon, a low hedgerow far off, stubble
    {
      const P = new Path2D(),
        G = new Path2D(),
        x1 = ox - Cr * 0.4;
      seg(P, xl - S * 0.55, hY, xr + S * 0.1, hY, ok, 0, 6);
      {
        let x = xl - S * 0.55,
          k = 0;
        while (x < x1) {
          const r = S * (0.012 + R(k, 684) * 0.03),
            hb = r * (0.6 + R(k, 685) * 0.5),
            bump = ellPts(x + r, hY, r, hb, 14, PI, TAU);
          poly(P, bump, ok, 0, 3);
          hatch(G, [...bump, [x + r * 2, hY]], PI / 2 + 0.2, Math.max(1.6, 2 * sc), ok, 3);
          x += r * 2 * (0.75 + R(k, 686) * 0.3);
          k++;
        }
      }
      for (let k = 0; k < 5; k++) {
        const y = hY + S * 0.06 * (k + 1) * (1 + k * 0.35);
        if (y > h - 16) break;
        let x = xl - S * 0.55 + R(k, 670) * S * 0.1;
        while (x < xr + S * 0.1) {
          if (R(x | 0, 672) < 0.6) {
            seg(G, x, y, x - S * 0.006, y - S * 0.02 * (1 + k * 0.25), ok, 0, 3);
            seg(G, x + S * 0.008, y, x + S * 0.012, y - S * 0.018 * (1 + k * 0.25), ok, 0, 3);
          }
          x += S * (0.03 + R(x | 0, 671) * 0.04) * (1 + k * 0.25);
        }
      }
      ST(c, P, ink, lw * 0.7, ga);
      ST(c, G, ink, lw * 0.45, ga * 0.55);
    }
    // the dry-stone wall from the near field to the tree's foot
    {
      const A = [xl - S * 0.2, Math.min(h - 26, cy + S * 0.8)],
        B = [ox - S * 0.14, oy - S * 0.02],
        P = new Path2D(),
        Hh = new Path2D(),
        n = 22,
        q = (t) => 1 - (1 - t) ** 1.5;
      const at = (t) => [A[0] + (B[0] - A[0]) * q(t), A[1] + (B[1] - A[1]) * q(t)],
        ht = (t) => S * 0.19 * (1 - q(t) * 0.75);
      const top = [],
        bot = [];
      for (let k = 0; k <= n; k++) {
        const t = k / n,
          [x, y] = at(t);
        top.push([x, y - ht(t)]);
        bot.push([x, y]);
      }
      c.globalAlpha = ga;
      knock(c, O, shape([...top, ...bot.slice().reverse()]));
      poly(P, top, ok, 0, 4);
      poly(P, bot, ok, 0, 4);
      for (let r = 0; r < 3; r++)
        for (let k = 0; k < n; k++) {
          const t0 = (k + (r % 2 ? 0.5 : 0) + R(k + r * 31, 672) * 0.15) / n,
            t1 = Math.min(1, (k + 1 + (r % 2 ? 0.5 : 0)) / n);
          if (t0 >= 1) continue;
          const [x0, y0] = at(t0),
            [x1, y1] = at(t1),
            h0 = ht(t0),
            h1 = ht(t1),
            v0 = r / 3,
            v1 = (r + 1) / 3,
            j = 0.12;
          const st = [
            [x0 + (x1 - x0) * j, y0 - h0 * v0 - h0 * 0.03],
            [x1 - (x1 - x0) * j, y1 - h1 * v0 - h1 * 0.03],
            [x1 - (x1 - x0) * j * 0.6, y1 - h1 * v1 + h1 * 0.04],
            [x0 + (x1 - x0) * j * 0.6, y0 - h0 * v1 + h0 * 0.04],
          ];
          poly(P, st, ok, 1, 3);
          if (R(k * 3 + r, 673) < 0.45) hatch(Hh, st, 0.9, Math.max(1.3, 1.7 * sc), ok, 3);
        }
      ST(c, Hh, ink, lw * 0.45, ga * 0.8);
      ST(c, P, ink, lw * 0.75, ga);
    }
    // the white oak: short flared trunk, limbs forking wide, leaf masses at their ends
    {
      const P = new Path2D(),
        Bk = new Path2D(),
        tw = S * 0.085 * (0.7 + 0.3 * sm(a * 1.3)),
        tt = oy - S * 0.5;
      const tr = [
        [ox - tw * 2, oy],
        [ox - tw * 1.1, oy - S * 0.08],
        [ox - tw * 0.95, tt + S * 0.12],
        [ox - tw * 1.7, tt - S * 0.02],
        [ox + tw * 1.7, tt - S * 0.02],
        [ox + tw * 0.95, tt + S * 0.12],
        [ox + tw * 1.1, oy - S * 0.08],
        [ox + tw * 2.1, oy],
      ];
      c.globalAlpha = ga;
      knock(c, O, shape(tr));
      poly(P, tr.slice(0, 4), ok, 0, 4);
      poly(P, tr.slice(4), ok, 0, 4);
      for (let k = -3; k <= 3; k++)
        trace(
          Bk,
          14,
          (t) => [
            ox + k * tw * 0.27 * (1 + (1 - t) * 0.5) + Math.sin(t * 11 + k) * tw * 0.07,
            oy - (oy - tt - S * 0.04) * t,
          ],
          ok,
          0,
        );
      const br = [[], [], [], []],
        cls = [];
      const grow = (x, y, an, len, d, id) => {
        const ex = x + Math.cos(an) * len,
          ey = y + Math.sin(an) * len * 0.85,
          mx = (x + ex) / 2 - Math.sin(an) * len * 0.12,
          my = (y + ey) / 2 + Math.cos(an) * len * 0.1;
        br[d].push([x, y, mx, my, ex, ey]);
        if (d >= 1) cls.push([ex, ey, Cr * (d == 3 ? 0.16 : d == 2 ? 0.2 : 0.25), id]);
        if (d < 3) {
          const sp = 0.42 + R(id, 680) * 0.25;
          grow(ex, ey, an - sp + sw, len * 0.68, d + 1, id * 2);
          grow(ex, ey, an + sp * 0.9 + sw, len * 0.64, d + 1, id * 2 + 1);
        }
      };
      [-2.45, -1.9, -1.3, -0.75].forEach((an, k) =>
        grow(
          ox + (k - 1.5) * tw * 0.45,
          tt + Math.abs(k - 1.5) * S * 0.02,
          an + sw,
          Cr * (0.5 + R(k, 681) * 0.1),
          0,
          k + 3,
        ),
      );
      br.forEach((L, d) => {
        const Q = new Path2D();
        for (const [x0, y0, mx, my, x1, y1] of L)
          trace(
            Q,
            10,
            (t) => {
              const s = 1 - t;
              return [s * s * x0 + 2 * s * t * mx + t * t * x1, s * s * y0 + 2 * s * t * my + t * t * y1];
            },
            ok,
            1,
          );
        ST(c, Q, ink, Math.max(0.6, (3.2 - d * 0.8) * sc), ga);
      });
      ST(c, Bk, ink, lw * 0.5, ga);
      ST(c, P, ink, lw * 1.4, ga);
      cls.sort((u, v) => u[1] - v[1]);
      for (const [x, y, r, k] of cls) {
        if (!ok(x, y, r * 0.4)) continue;
        const pts = [],
          nb = 7;
        for (let m = 0; m <= nb * 4; m++) {
          const t = (m / (nb * 4)) * TAU,
            bump = 1 + 0.13 * Math.abs(Math.sin((t * nb) / 2 + k));
          pts.push([x + Math.cos(t) * r * bump, y + Math.sin(t) * r * 0.7 * bump]);
        }
        const L = new Path2D(),
          Hh = new Path2D();
        c.globalAlpha = ga;
        knock(c, O, shape(pts));
        poly(L, pts, ok, 1, 3);
        hatch(
          Hh,
          [
            [x - r * 1.2, y - r * 0.05],
            [x + r * 1.2, y - r * 0.35],
            [x + r * 1.2, y + r],
            [x - r * 1.2, y + r],
          ],
          0.35,
          Math.max(1.8, 2.3 * sc),
          (X, Y, rr) => ok(X, Y, rr) && ((X - x) / r) ** 2 + ((Y - y) / (r * 0.68)) ** 2 < 0.9,
          3,
        );
        for (let m = 0; m < 4; m++) {
          const tx = x + (R(k * 5 + m, 678) - 0.6) * r * 1.1,
            ty = y + (R(k * 5 + m, 679) - 0.7) * r * 0.5;
          if (ok(tx, ty, 2)) {
            L.moveTo(tx - r * 0.1, ty);
            L.quadraticCurveTo(tx, ty + r * 0.1, tx + r * 0.1, ty);
          }
        }
        ST(c, Hh, ink, lw * 0.42, ga * 0.85);
        ST(c, L, ink, lw * 0.75, ga);
      }
      // ground shadow under the crown
      const Sh = new Path2D();
      for (let k = 0; k < 4; k++) {
        const y = oy + S * (0.015 + k * 0.02),
          hw = Cr * (1 - k * 0.2);
        seg(Sh, ox - hw, y, ox + hw, y, ok, 0, 5);
      }
      ST(c, Sh, ink, lw * 0.45, ga * 0.5);
    }
    // the rock and the tin box at the wall's foot, in its shade
    {
      const rx = ox - S * 0.42,
        ry = oy + S * 0.04,
        rr = S * 0.075,
        rk = [
          [rx - rr, ry],
          [rx - rr * 0.75, ry - rr * 0.65],
          [rx + rr * 0.15, ry - rr * 0.9],
          [rx + rr, ry - rr * 0.35],
          [rx + rr * 0.95, ry],
        ],
        P = new Path2D(),
        Hh = new Path2D();
      c.globalAlpha = ga;
      knock(c, O, shape(rk));
      poly(P, rk, ok, 1, 3);
      hatch(Hh, rk, 1.2, Math.max(1.3, 1.5 * sc), ok, 3);
      const bx = rx + rr * 1.25,
        bw = rr * 1.1,
        bh = rr * 0.55,
        bxp = [
          [bx, ry],
          [bx + bw, ry],
          [bx + bw * 1.25, ry - bh * 0.5],
          [bx + bw * 1.25, ry - bh * 1.3],
          [bx + bw * 0.25, ry - bh * 1.3],
          [bx, ry - bh * 0.8],
        ],
        lid = [
          [bx, ry - bh * 0.8],
          [bx + bw, ry - bh * 0.8],
          [bx + bw * 1.25, ry - bh * 1.3],
        ];
      const bs = sm(a * 2 - 1);
      if (bs > 0.05) {
        knock(c, O, shape(bxp));
        poly(P, bxp, ok, 1, 3);
        poly(P, lid, ok, 0, 3);
        seg(P, bx + bw, ry, bx + bw, ry - bh * 0.8, ok, 0, 3);
      }
      ST(c, Hh, ink, lw * 0.5, ga);
      ST(c, P, ink, lw, ga);
      if (bs > 0.05) {
        c.fillStyle = acc;
        c.globalAlpha = ga * bs;
        c.fillRect(bx + bw * 0.3, ry - bh * 0.6, bw * 0.4, bh * 0.3);
      }
    }
    c.globalAlpha = 1;
  }
  K.register('shawshank', { id: 'escape', label: 'The pipe and the storm', draw: shawEscape });
  K.register('shawshank', { id: 'poster', label: 'Behind the poster', draw: shawPoster });
  K.register('shawshank', { id: 'oak', label: 'The oak and the wall', draw: shawOak });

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
  function gfFesta(c, O) {
    const { h, S, p, a, cy, ok, ink, ink2, acc, acc2, sc, i } = O;
    if (a < 0.01) return;
    const { xl, xr, W } = stage(O),
      ga = sm(a * 1.6),
      lw = Math.max(0.55, 0.75 * sc),
      d = p - i;
    c.lineCap = 'butt';
    const vx = xl + W * 0.5 + d * S * 0.06,
      vy = cy - S * 0.02,
      Yb = Math.min(h - 20, cy + S * 1.0) - vy,
      Yt = -S * 1.42,
      Pt = (xN, z, Y) => [vx + (xN - vx) / z, vy + Y / z];
    const sides = [xl - S * 0.15, xr + S * 0.1],
      bz = [1, 1.55, 2.25, 3.2, 4.6, 6.8],
      Ht = [0, 0.18, 0.06, 0.24, 0.1].map((v, k) => Yt + v * S + R(k, 710) * S * 0.08);
    // fireworks in the slot of sky (drawn first, roofs knock them out)
    {
      const P = new Path2D(),
        D = new Path2D();
      [
        [-0.05, -1.15, 0.34, 0],
        [0.22, -0.85, 0.24, 1],
        [-0.24, -0.75, 0.2, 2],
      ].forEach(([u, v, r, k]) => {
        const g = sm(a * 1.8 - 0.35 - k * 0.15);
        if (g < 0.02) return;
        const cx = vx + u * S,
          cy2 = vy + v * S,
          rr = r * S * g,
          rot = p * 0.35 + k;
        for (let m = 0; m < 18; m++) {
          const an = rot + (m / 18) * TAU,
            r0 = rr * 0.25,
            r1 = rr * (0.85 + R(m + k * 20, 711) * 0.25);
          trace(
            P,
            8,
            (t) => {
              const rr2 = r0 + (r1 - r0) * t;
              return [cx + Math.cos(an) * rr2, cy2 + Math.sin(an) * rr2 + t * t * rr * 0.15];
            },
            ok,
            0,
          );
          const ex = cx + Math.cos(an) * r1,
            ey = cy2 + Math.sin(an) * r1 + rr * 0.15;
          if (ok(ex, ey, 2)) {
            D.moveTo(ex + 1.4 * sc, ey);
            D.arc(ex, ey, 1.4 * sc, 0, TAU);
          }
        }
      });
      ST(c, P, acc, lw * 0.75, ga);
      FL(c, D, acc, ga);
    }
    // both rows of tenements
    sides.forEach((xN, sd) => {
      const P = new Path2D(),
        Wn = new Path2D(),
        Fe = new Path2D(),
        Hh = new Path2D(),
        dir = sd ? -1 : 1;
      for (let k = bz.length - 2; k >= 0; k--) {
        const z0 = bz[k],
          z1 = bz[k + 1],
          yt = Ht[k],
          face = [Pt(xN, z0, Yb), Pt(xN, z0, yt), Pt(xN, z1, yt), Pt(xN, z1, Yb)];
        c.globalAlpha = ga;
        knock(c, O, shape(face));
        poly(P, face, ok, 0, 5);
        const cn = yt + S * 0.06;
        seg(P, ...Pt(xN + dir * S * 0.05, z0, cn), ...Pt(xN + dir * S * 0.05, z1, cn), ok, 0, 5);
        seg(P, ...Pt(xN, z0, yt), ...Pt(xN + dir * S * 0.05, z0, cn), ok, 0, 4);
        for (let m = 0; m < 8; m++) {
          const z = z0 + ((z1 - z0) * (m + 0.5)) / 8;
          seg(P, ...Pt(xN + dir * S * 0.05, z, cn), ...Pt(xN + dir * S * 0.05, z, cn + S * 0.03), ok, 0, 3);
        }
        // chimneys on the roof
        if (R(k + sd * 9, 712) < 0.75) {
          const zc = z0 + (z1 - z0) * (0.3 + R(k, 713) * 0.4),
            ch = [
              Pt(xN, zc, yt),
              Pt(xN, zc, yt - S * 0.16),
              Pt(xN, zc + 0.12, yt - S * 0.16),
              Pt(xN, zc + 0.12, yt),
            ];
          knock(c, O, shape(ch));
          poly(P, ch, ok, 1, 3);
          hatch(Hh, ch, PI / 2, Math.max(1.5, 1.8 * sc), ok, 3);
        }
        // windows with lintels
        const fl = 5,
          fh = (Yb - yt - S * 0.25) / fl,
          nw = 3;
        for (let j = 0; j < fl; j++)
          for (let m = 0; m < nw; m++) {
            const za = z0 + ((z1 - z0) * (m + 0.25)) / nw,
              zb = z0 + ((z1 - z0) * (m + 0.7)) / nw,
              ya = yt + S * 0.18 + j * fh,
              yb = ya + fh * 0.55;
            const q = [Pt(xN, za, ya), Pt(xN, zb, ya), Pt(xN, zb, yb), Pt(xN, za, yb)];
            poly(Wn, q, ok, 1, 4);
            seg(Wn, ...Pt(xN, za, ya - fh * 0.08), ...Pt(xN, zb, ya - fh * 0.08), ok, 0, 4);
            if (z0 < 3) hatch(Hh, q, PI / 2, Math.max(1.4, 1.7 * sc), ok, 3);
          }
        // fire escapes on alternate buildings
        if ((k + sd) % 2 == 0)
          for (let j = 1; j < fl; j++) {
            const yf = yt + S * 0.18 + j * fh + fh * 0.6,
              za = z0 + (z1 - z0) * 0.2,
              zb = z0 + (z1 - z0) * 0.8,
              o = xN + dir * S * 0.14;
            seg(Fe, ...Pt(xN, za, yf), ...Pt(xN, zb, yf), ok, 0, 4);
            seg(Fe, ...Pt(o, za, yf), ...Pt(o, zb, yf), ok, 0, 4);
            seg(Fe, ...Pt(o, za, yf - fh * 0.3), ...Pt(o, zb, yf - fh * 0.3), ok, 0, 4);
            for (let m = 0; m <= 4; m++) {
              const z = za + ((zb - za) * m) / 4;
              seg(Fe, ...Pt(o, z, yf), ...Pt(o, z, yf - fh * 0.3), ok, 0, 3);
            }
            seg(Fe, ...Pt(o, za, yf), ...Pt(xN, za, yf), ok, 0, 3);
            seg(Fe, ...Pt(o, zb, yf), ...Pt(xN, zb, yf), ok, 0, 3);
            seg(Fe, ...Pt(o, za + (zb - za) * 0.15, yf), ...Pt(o, za + (zb - za) * 0.75, yf - fh), ok, 0, 3);
          }
        seg(P, ...Pt(xN, z1, yt), ...Pt(xN, z1, Math.min(Ht[k + 1] ?? yt, yt)), ok, 0, 4);
      }
      ST(c, Hh, ink, lw * 0.45, ga * 0.75);
      ST(c, Wn, ink, lw * 0.6, ga);
      ST(c, Fe, ink, lw * 0.65, ga);
      ST(c, P, ink, lw * 0.9, ga);
    });
    // the street, kerbs and a string of festa lights across it
    {
      const P = new Path2D(),
        Lb = new Path2D();
      for (const [xN, sd] of [
        [sides[0], 1],
        [sides[1], -1],
      ]) {
        const k = xN + sd * S * 0.28;
        seg(P, ...Pt(k, 1, Yb), ...Pt(k, 6.8, Yb), ok, 0, 6);
      }
      for (const z of [1.35, 2, 3]) {
        const A = Pt(sides[0], z, Yt + S * 0.45),
          B = Pt(sides[1], z, Yt + S * 0.45),
          sag = (S * 0.18) / z;
        trace(P, 30, (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + sag * 4 * t * (1 - t)], ok, 0);
        for (let m = 1; m < 16; m++) {
          const t = m / 16,
            x = A[0] + (B[0] - A[0]) * t,
            y = A[1] + (B[1] - A[1]) * t + sag * 4 * t * (1 - t) + (S * 0.012) / z,
            r = (S * 0.012) / z + 0.6;
          if (ok(x, y, r)) {
            Lb.moveTo(x + r, y);
            Lb.arc(x, y, r, 0, TAU);
          }
        }
      }
      ST(c, P, ink, lw * 0.6, ga);
      FL(c, Lb, acc, ga * sm(a * 2 - 0.6));
    }
    // the crowd and the saint carried on his bier, ribbons of pinned bills
    {
      const z = 1.75 + (1 - sm(a * 1.4)) * 1.2,
        s = 1 / z,
        cxp = vx,
        gy = vy + Yb / z,
        Hh = new Path2D(),
        P = new Path2D(),
        Cr = new Path2D();
      for (let m = 0; m < 64; m++) {
        const zz = 1.4 + R(m, 714) ** 0.7 * 2.2,
          uu = R(m, 715) * 2 - 1,
          X = (sides[0] + sides[1]) / 2 + (uu * Math.abs(uu) ** 0.3 * (sides[1] - sides[0] - S * 0.7)) / 2,
          [x, y] = Pt(X, zz, Yb),
          r = (S * 0.05) / zz;
        if (ok(x, y - r * 2, r)) {
          Cr.moveTo(x + r, y - r * 2.2);
          Cr.arc(x, y - r * 2.2, r, 0, TAU);
          Cr.moveTo(x - r * 1.4, y);
          Cr.quadraticCurveTo(x, y - r * 2.6, x + r * 1.4, y);
        }
      }
      c.globalAlpha = ga;
      c.fillStyle = ink2;
      c.fill(Cr);
      const u = S * s * 1.45,
        bw = u * 0.5,
        by = gy - u * 0.3,
        bier = [
          [cxp - bw / 2, by],
          [cxp + bw / 2, by],
          [cxp + bw / 2, by - u * 0.05],
          [cxp - bw / 2, by - u * 0.05],
        ];
      knock(c, O, shape(bier));
      poly(P, bier, ok, 1, 3);
      for (const f of [-0.55, 0.55])
        seg(P, cxp - bw * 0.7, by - u * 0.02 + f * u * 0.0, cxp + bw * 0.7, by - u * 0.02, ok, 0, 3);
      const y0 = by - u * 0.05,
        robe = [
          [cxp - u * 0.1, y0],
          [cxp - u * 0.06, y0 - u * 0.42],
          [cxp + u * 0.06, y0 - u * 0.42],
          [cxp + u * 0.1, y0],
        ];
      knock(c, O, shape(robe));
      poly(P, robe, ok, 1, 3);
      hatch(Hh, robe, PI / 2 - 0.1, Math.max(1.3, 1.6 * sc), ok, 3);
      const hy = y0 - u * 0.5;
      P.moveTo(cxp + u * 0.05, hy);
      P.arc(cxp, hy, u * 0.05, 0, TAU);
      ST(c, Hh, ink, lw * 0.45, ga);
      ST(c, P, ink, lw * 0.8, ga);
      const Ha = new Path2D();
      Ha.arc(cxp, hy, u * 0.085, 0, TAU);
      ST(c, Ha, acc, lw * 0.9, ga);
      const Rb = new Path2D(),
        Bl = new Path2D(),
        sw = Math.sin(p * 2.2) * u * 0.02;
      for (const sd of [-1, 1])
        for (let r = 0; r < 2; r++) {
          const x0 = cxp + sd * u * (0.05 + r * 0.03),
            ytop = y0 - u * 0.38;
          trace(Rb, 10, (t) => [x0 + sd * t * u * 0.06 + sw * t, ytop + t * u * 0.42], ok, 0);
          for (let m = 0; m < 4; m++) {
            const t = (m + 0.6) / 4.4,
              x = x0 + sd * t * u * 0.06 + sw * t,
              y = ytop + t * u * 0.42;
            if (ok(x, y, 2)) Bl.rect(x - u * 0.025, y - u * 0.012, u * 0.05, u * 0.024);
          }
        }
      ST(c, Rb, ink, lw * 0.6, ga);
      FL(c, Bl, acc2, ga);
      ST(c, Bl, ink, lw * 0.4, ga);
    }
    c.globalAlpha = 1;
  }
  /* Lake Tahoe as winter comes: the empty chair on the shore, the boathouse on its pilings, the little fishing boat out on the grey water */
  function gfTahoe(c, O) {
    const { h, S, p, a, cy, ok, ink, ink2, acc, acc2, sc, i } = O;
    if (a < 0.01) return;
    const { xl, xr, W } = stage(O),
      ga = sm(a * 1.6),
      lw = Math.max(0.55, 0.75 * sc),
      d = p - i,
      hz = cy - S * 0.55,
      sy = Math.min(h - S * 0.45, cy + S * 0.5);
    c.lineCap = 'butt';
    // the Sierra across the lake: two jagged ridges with hachured shadow slopes, snow left bare on the tops
    {
      const x0 = xl - S * 0.6,
        x1 = xr,
        gr = 0.4 + 0.6 * sm(a * 1.4),
        pkf = (t, l) => {
          let v = 0;
          for (const [f, w2, ph] of [
            [3.3, 0.55, 1.1 + l * 2],
            [7.9, 0.3, 0.4 + l],
            [19, 0.15, 2.2 + l * 3],
          ])
            v += w2 * (1 - Math.abs(Math.sin(t * f + ph))) ** 1.4;
          return v;
        };
      for (const [lay, amp, base, al] of [
        [0, 0.7, 0.1, 0.55],
        [1, 0.5, 0.02, 1],
      ]) {
        const P = new Path2D(),
          Hh = new Path2D(),
          n = 90,
          pk = [];
        for (let k = 0; k <= n; k++) {
          const t = k / n,
            x = x0 + (x1 - x0) * t;
          pk.push([
            x,
            hz - S * (base + amp * pkf(t, lay) * (0.5 + 0.5 * Math.abs(Math.sin(t * 2.2 + lay * 1.3 + 0.5)))) * gr,
          ]);
        }
        const mtn = [...pk, [x1, hz], [x0, hz]];
        c.globalAlpha = ga * al;
        knock(c, O, shape(mtn));
        poly(P, pk, ok, 0, 4);
        for (let k = 0; k < n; k++) {
          const A = pk[k],
            B = pk[k + 1],
            sl = (B[1] - A[1]) / (B[0] - A[0]);
          const dn = sl > 0;
          if (!dn && k % 3) continue;
          const x = (A[0] + B[0]) / 2,
            y = (A[1] + B[1]) / 2,
            top = hz - y,
            L = Math.min(top - S * 0.01, top * (dn ? 0.75 : 0.3)),
            sn = pk.slice(Math.max(0, k - 3), k + 4).every((q) => q[1] >= y - 1) ? S * 0.06 : S * 0.012;
          if (L > sn) seg(Hh, x, y + sn, x - S * 0.03 * (dn ? 1 : -1), y + L, ok, 0, 5);
        }
        ST(c, Hh, ink, lw * 0.45, ga * al * 0.85);
        ST(c, P, ink, lw * (lay ? 1 : 0.7), ga * al);
      }
      const Hh = new Path2D();
      for (let x = x0; x < x1; x += S * 0.026) {
        const ph = S * (0.03 + R(x | 0, 721) * 0.035);
        Hh.moveTo(x - ph * 0.25, hz);
        Hh.lineTo(x, hz - ph);
        Hh.lineTo(x + ph * 0.25, hz);
      }
      ST(c, Hh, ink, lw * 0.5, ga * 0.8);
    }
    // the lake: long broken lines, closer and wider toward us
    {
      const P = new Path2D();
      for (let y = hz + S * 0.03, k = 0; y < sy; k++, y += S * (0.018 + k * 0.0045)) {
        let x = xl - S * 0.6 + R(k, 722) * S * 0.1;
        while (x < xr) {
          const l = S * (0.06 + R((k * 11 + x) | 0, 723) * 0.2);
          seg(P, x, y, Math.min(xr, x + l), y, ok, 0, 6);
          x += l + S * (0.03 + R(x | 0, 724) * 0.05);
        }
      }
      ST(c, P, ink, lw * 0.5, ga * 0.7);
    }
    // the fishing boat far out, two small figures and a line in the water
    {
      const bx = xl + W * 0.38 + d * S * 0.05,
        by = hz + S * 0.24,
        L = S * 0.42,
        P = new Path2D(),
        hull = [
          [bx - L / 2, by - L * 0.08],
          [bx + L / 2, by - L * 0.11],
          [bx + L * 0.38, by],
          [bx - L * 0.42, by],
        ];
      c.globalAlpha = ga;
      knock(c, O, shape(hull));
      poly(P, hull, ok, 1, 3);
      hatch(P, hull, 0, Math.max(1.4, 1.6 * sc), ok, 3);
      ST(c, P, ink, lw * 0.8, ga);
      if (ok(bx, by - L * 0.25, L * 0.2)) {
        c.globalAlpha = ga;
        stander(c, bx - L * 0.2, by - L * 0.08, L * 0.42, 0, ink);
        c.fillStyle = ink;
        c.beginPath();
        c.arc(bx + L * 0.15, by - L * 0.26, L * 0.04, 0, TAU);
        c.fill();
        c.fillRect(bx + L * 0.1, by - L * 0.22, L * 0.1, L * 0.12);
      }
      const Ln = new Path2D();
      trace(
        Ln,
        16,
        (t) => [bx + L * 0.2 + t * L * 0.6, by - L * 0.2 - Math.sin(t * PI) * L * 0.12 + t * L * 0.25],
        ok,
        0,
      );
      ST(c, Ln, acc, lw * 0.6, ga);
      const Rp = new Path2D();
      for (const r of [0.6, 0.9]) {
        Rp.moveTo(bx + L * r, by + L * 0.02);
        Rp.ellipse(bx, by + L * 0.02, L * r, L * r * 0.08, 0, 0, TAU);
      }
      ST(c, Rp, ink, lw * 0.4, ga * 0.6);
    }
    // the boathouse on its pilings with a long dock
    {
      const bw = Math.min(S * 0.75, W * 0.3),
        bx = xr - bw * 0.55 - W * 0.04,
        wb = cy + S * 0.28,
        wt = wb - S * 0.32,
        rp = wt - S * 0.26,
        P = new Path2D(),
        Hh = new Path2D();
      const wall = [
          [bx - bw / 2, wb],
          [bx - bw / 2, wt],
          [bx, rp],
          [bx + bw / 2, wt],
          [bx + bw / 2, wb],
        ],
        roof = [
          [bx - bw * 0.58, wt + S * 0.02],
          [bx, rp - S * 0.03],
          [bx + bw * 0.58, wt + S * 0.02],
        ];
      c.globalAlpha = ga;
      knock(c, O, shape(wall));
      poly(P, wall, ok, 1, 4);
      poly(P, roof, ok, 0, 4);
      for (let x = bx - bw / 2 + bw * 0.07; x < bx + bw / 2; x += bw * 0.07)
        seg(Hh, x, wb, x, Math.max(wt, rp + (Math.abs(x - bx) / (bw / 2)) * (wt - rp)), ok, 0, 5);
      const dr = [
        [bx - bw * 0.22, wb],
        [bx - bw * 0.22, wb - S * 0.2],
        [bx + bw * 0.22, wb - S * 0.2],
        [bx + bw * 0.22, wb],
      ];
      knock(c, O, shape(dr));
      poly(P, dr, ok, 1, 3);
      hatch(P, dr, 0, Math.max(1.6, 2 * sc), ok, 4);
      const win = [
        [bx - bw * 0.08, wt - S * 0.02],
        [bx - bw * 0.08, wt - S * 0.12],
        [bx + bw * 0.08, wt - S * 0.12],
        [bx + bw * 0.08, wt - S * 0.02],
      ];
      knock(c, O, shape(win));
      poly(P, win, ok, 1, 3);
      seg(P, bx, wt - S * 0.02, bx, wt - S * 0.12, ok, 0, 3);
      for (let k = 0; k < 6; k++) {
        const x = bx - bw / 2 + (bw * k) / 5;
        seg(P, x, wb, x, wb + S * 0.1, ok, 0, 3);
      }
      seg(P, bx - bw / 2 - S * 0.02, wb + S * 0.02, bx + bw / 2 + S * 0.02, wb + S * 0.02, ok, 0, 4);
      const dk = [bx - bw / 2, wb + S * 0.02];
      seg(P, dk[0], dk[1], dk[0] - S * 0.5, sy + S * 0.04, ok, 0, 5);
      seg(P, dk[0], dk[1] + S * 0.03, dk[0] - S * 0.5, sy + S * 0.09, ok, 0, 5);
      for (let k = 1; k < 6; k++) {
        const t = k / 6,
          x = dk[0] - S * 0.5 * t,
          y = dk[1] + (sy + S * 0.04 - dk[1]) * t;
        seg(P, x, y, x, y + S * 0.08, ok, 0, 3);
      }
      ST(c, Hh, ink, lw * 0.45, ga * 0.8);
      ST(c, P, ink, lw * 0.85, ga);
    }
    // the shore and the empty chair, its back to us, facing the water
    {
      const P = new Path2D(),
        G = new Path2D();
      trace(
        P,
        40,
        (t) => [xl - S * 0.5 + (xr - xl + S * 0.5) * t, sy + S * 0.04 * Math.sin(t * 5) + S * 0.03],
        ok,
        0,
      );
      for (let k = 0; k < 40; k++) {
        const x = xl - S * 0.4 + R(k, 725) * (W + S * 0.4),
          y = sy + S * (0.08 + R(k, 726) * 0.25),
          r = S * (0.008 + R(k, 727) * 0.012);
        if (ok(x, y, r)) {
          G.moveTo(x + r, y);
          G.ellipse(x, y, r, r * 0.6, 0, 0, TAU);
        }
      }
      ST(c, P, ink, lw, ga);
      ST(c, G, ink, lw * 0.5, ga * 0.7);
      const cx2 = xl + W * 0.52,
        cyb = Math.min(h - 22, sy + S * 0.42),
        u = S * 0.42,
        Ch = new Path2D(),
        Hh = new Path2D();
      const back = [
        [cx2 - u * 0.28, cyb - u * 0.45],
        [cx2 - u * 0.34, cyb - u * 1.0],
        [cx2 + u * 0.34, cyb - u * 1.0],
        [cx2 + u * 0.28, cyb - u * 0.45],
      ];
      c.globalAlpha = ga;
      knock(c, O, shape(back));
      for (let k = 0; k < 5; k++) {
        const f0 = k / 5,
          f1 = (k + 0.82) / 5,
          sl = [
            [cx2 - u * 0.28 + u * 0.56 * f0, cyb - u * 0.45],
            [cx2 - u * 0.34 + u * 0.68 * f0, cyb - u * 1.0 + Math.sin(f0 * PI) * -u * 0.04],
            [cx2 - u * 0.34 + u * 0.68 * f1, cyb - u * 1.0 + Math.sin(f1 * PI) * -u * 0.04],
            [cx2 - u * 0.28 + u * 0.56 * f1, cyb - u * 0.45],
          ];
        poly(Ch, sl, ok, 1, 3);
        hatch(Hh, sl, PI / 2, Math.max(1.6, 2 * sc), ok, 3);
      }
      for (const sd of [-1, 1]) {
        seg(Ch, cx2 + sd * u * 0.32, cyb, cx2 + sd * u * 0.28, cyb - u * 0.5, ok, 0, 3);
        seg(Ch, cx2 + sd * u * 0.5, cyb - u * 0.52, cx2 + sd * u * 0.2, cyb - u * 0.48, ok, 0, 3);
        seg(Ch, cx2 + sd * u * 0.46, cyb, cx2 + sd * u * 0.46, cyb - u * 0.52, ok, 0, 3);
      }
      seg(Ch, cx2 - u * 0.3, cyb - u * 0.3, cx2 + u * 0.3, cyb - u * 0.3, ok, 0, 3);
      ST(c, Hh, ink, lw * 0.45, ga * 0.7);
      ST(c, Ch, ink, lw * 0.9, ga);
    }
    // late leaves drifting down across the scene
    {
      const L = new Path2D(),
        L2 = new Path2D();
      for (let k = 0; k < 16; k++) {
        if (R(k, 728) > a) continue;
        const ph = (p * 0.45 + R(k, 729)) % 1,
          x = xl - S * 0.3 + R(k, 730) * (W + S * 0.3) + Math.sin(ph * 9 + k) * S * 0.08,
          y = cy - S * 1.5 + ph * S * 2.6,
          r = S * 0.022,
          rt = ph * 8 + k;
        if (!ok(x, y, r)) continue;
        const Q = R(k, 731) < 0.5 ? L : L2;
        Q.moveTo(x + Math.cos(rt) * r, y + Math.sin(rt) * r);
        Q.ellipse(x, y, r, r * 0.45, rt, 0, TAU);
      }
      FL(c, L, acc, ga * 0.85);
      FL(c, L2, acc2, ga * 0.85);
    }
    c.globalAlpha = 1;
  }
  K.register('godfather2', { id: 'ellis', label: 'Ellis Island window', draw: gfEllis });
  K.register('godfather2', { id: 'festa', label: 'Feast of San Rocco', draw: gfFesta });
  K.register('godfather2', { id: 'tahoe', label: 'Lake Tahoe, late autumn', draw: gfTahoe });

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
  function duneArena(c, O) {
    const { h, S, p, a, cy, ok, ink, ink2, sc, i } = O;
    if (a < 0.01) return;
    const { xl, xr, W, xc } = stage(O),
      ga = sm(a * 1.6),
      lw = Math.max(0.55, 0.75 * sc),
      d = p - i;
    c.lineCap = 'butt';
    // the blinding sun: a hard ring and long fine glare lines
    {
      const sx = xr - W * 0.2,
        sy = cy - S * 1.12,
        sr = S * 0.15,
        P = new Path2D();
      trace(P, 50, (t) => [sx + Math.cos(t * TAU) * sr, sy + Math.sin(t * TAU) * sr], ok, 0);
      ST(c, P, ink, Math.max(1.2, 2 * sc), ga);
      const G = new Path2D();
      for (let k = 0; k < 48; k++) {
        const an = (k / 48) * TAU + d * 0.05,
          r1 = sr * (1.4 + (k % 3 ? 0.6 : 1.8) * sm(a * 1.5));
        seg(
          G,
          sx + Math.cos(an) * sr * 1.2,
          sy + Math.sin(an) * sr * 1.2,
          sx + Math.cos(an) * r1,
          sy + Math.sin(an) * r1,
          ok,
          0,
          5,
        );
      }
      ST(c, G, ink, lw * 0.45, ga * 0.7);
    }
    // the spires behind, ribbed and tapering
    const Ax = [xc - W * 0.48, cy + S * 0.7],
      Bx = [xc + W * 0.5, cy + S * 0.76],
      Cx = [xc + W * 0.02, cy - S * 0.14];
    {
      const P = new Path2D(),
        Rb = new Path2D();
      [
        [-0.32, 1.05, 0.075],
        [-0.12, 1.35, 0.09],
        [0.1, 1.2, 0.08],
        [0.3, 0.95, 0.065],
      ].forEach(([u, hgt, wd], k) => {
        const bx = Cx[0] + u * W,
          by = Cx[1] + S * 0.1,
          tH = S * hgt * (0.3 + 0.7 * sm(a * 1.4 - k * 0.08)),
          tw = S * wd;
        const sp = [
          [bx - tw, by],
          [bx - tw * 0.75, by - tH * 0.6],
          [bx - tw * 0.25, by - tH],
          [bx + tw * 0.25, by - tH],
          [bx + tw * 0.75, by - tH * 0.6],
          [bx + tw, by],
        ];
        c.globalAlpha = ga;
        knock(c, O, shape(sp));
        poly(P, sp, ok, 0, 4);
        for (let m = 1; m < 14; m++) {
          const f = m / 14,
            y = by - tH * f,
            hw = tw * (1 - f * 0.75) * (f < 0.6 ? 1 : 1);
          seg(Rb, bx - hw, y, bx + hw, y - tw * 0.15, ok, 0, 4);
        }
        hatch(Rb, sp.slice(3).concat([[bx, by]]), PI / 2, Math.max(1.6, 2 * sc), ok, 4);
      });
      ST(c, Rb, ink, lw * 0.5, ga * 0.85);
      ST(c, P, ink, lw * 0.9, ga);
    }
    // the triangular coliseum: tiers stepping down to a sand floor, a ribbed outer wall
    {
      const G = [((Ax[0] + Bx[0]) / 2) * 0.8 + Cx[0] * 0.2, ((Ax[1] + Bx[1]) / 2) * 0.88 + Cx[1] * 0.12],
        sc2 = (Q, f) => [G[0] + (Q[0] - G[0]) * f, G[1] + (Q[1] - G[1]) * f],
        P = new Path2D(),
        T = new Path2D(),
        Wl = new Path2D();
      const outer = [Ax, Bx, Cx],
        wallH = S * 0.18,
        wall = [Ax, Bx, [Bx[0], Bx[1] + wallH], [Ax[0], Ax[1] + wallH]];
      c.globalAlpha = ga;
      knock(c, O, shape([Ax, Cx, Bx, [Bx[0], Bx[1] + wallH], [Ax[0], Ax[1] + wallH]]));
      poly(P, wall, ok, 1, 4);
      for (let k = 1; k < 26; k++) {
        const t = k / 26,
          x = Ax[0] + (Bx[0] - Ax[0]) * t,
          y = Ax[1] + (Bx[1] - Ax[1]) * t;
        seg(Wl, x, y, x, y + wallH, ok, 0, 4);
        if (k % 2)
          hatch(
            Wl,
            [
              [x, y],
              [x + (Bx[0] - Ax[0]) / 26, y + (Bx[1] - Ax[1]) / 26],
              [x + (Bx[0] - Ax[0]) / 26, y + wallH],
              [x, y + wallH],
            ],
            PI / 2 + 0.1,
            Math.max(1.4, 1.7 * sc),
            ok,
            3,
          );
      }
      const tiers = 8;
      for (let k = 0; k <= tiers; k++) {
        const f = 1 - k * 0.075;
        const tri = outer.map((Q) => sc2(Q, f));
        poly(T, tri, ok, 1, 4);
        if (k < tiers) {
          const f1 = f - 0.075,
            t2 = outer.map((Q) => sc2(Q, f1));
          for (const e of [1, 2]) {
            const A = tri[e],
              B = tri[(e + 1) % 3],
              A2 = t2[e],
              B2 = t2[(e + 1) % 3];
            if (k % 2 == 0)
              hatch(
                T,
                [
                  A,
                  B,
                  [B[0] + (B2[0] - B[0]) * 0.45, B[1] + (B2[1] - B[1]) * 0.45],
                  [A[0] + (A2[0] - A[0]) * 0.45, A[1] + (A2[1] - A[1]) * 0.45],
                ],
                e == 1 ? -0.6 : 0.6,
                Math.max(1.6, 2 * sc),
                ok,
                3,
              );
          }
        }
      }
      for (let k = 0; k < tiers; k++) {
        const f0 = 1 - k * 0.075,
          f1 = f0 - 0.075;
        for (let e = 0; e < 3; e++) {
          const A = outer[e],
            B = outer[(e + 1) % 3];
          for (let m = 1; m < 14; m++) {
            const t = m / 14,
              Q = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t],
              u = sc2(Q, f0),
              v = sc2(Q, f1);
            if (m % 2 == k % 2) seg(T, u[0], u[1], v[0], v[1], ok, 0, 3);
          }
        }
      }
      const fl = outer.map((Q) => sc2(Q, 1 - tiers * 0.075)),
        D = new Path2D();
      for (let k = 0; k < 70; k++) {
        const u = R(k, 760),
          v = R(k, 761) * (1 - u),
          x = fl[0][0] + (fl[1][0] - fl[0][0]) * u + (fl[2][0] - fl[0][0]) * v,
          y = fl[0][1] + (fl[1][1] - fl[0][1]) * u + (fl[2][1] - fl[0][1]) * v;
        if (ok(x, y, 1)) {
          D.moveTo(x + 0.8 * sc, y);
          D.arc(x, y, 0.8 * sc, 0, TAU);
        }
      }
      poly(P, outer, ok, 1, 4);
      ST(c, Wl, ink, lw * 0.5, ga * 0.85);
      ST(c, T, ink, lw * 0.55, ga);
      ST(c, P, ink, lw * 1.1, ga);
      FL(c, D, ink, ga * 0.8);
    }
    // the anti-fireworks: domes of ink with drooping tendrils, blotting the white sky
    {
      const F = new Path2D(),
        Tn = new Path2D();
      [
        [-0.28, -1.05, 0.2, 0],
        [0.05, -1.32, 0.16, 1],
        [-0.05, -0.7, 0.13, 2],
        [0.26, -0.62, 0.11, 3],
        [-0.42, -0.48, 0.09, 4],
      ].forEach(([u, v, r, k]) => {
        const g = sm(a * 1.9 - 0.35 - k * 0.12);
        if (g < 0.03) return;
        const cx = xc + u * W + Math.sin(p * 0.8 + k) * S * 0.03,
          cyy = cy + v * S + (p - i) * S * 0.08 * (k % 2 ? 1 : -1),
          R0 = S * r * g,
          n = 22,
          pts = [];
        for (let m = 0; m <= n; m++) {
          const an = PI + (m / n) * PI,
            rr = R0 * (1 + 0.18 * Math.sin(m * 1.9 + k) + 0.1 * R(m + k * 30, 762));
          pts.push([cx + Math.cos(an) * rr, cyy + Math.sin(an) * rr * 0.75]);
        }
        for (let m = n; m >= 0; m--) {
          const t = m / n,
            x = cx - R0 + 2 * R0 * t,
            y = cyy + R0 * 0.12 * Math.sin(t * PI * 5 + k);
          pts.push([x, y]);
        }
        if (!ok(cx, cyy, R0 * 0.6)) return;
        F.moveTo(pts[0][0], pts[0][1]);
        for (const q of pts) F.lineTo(q[0], q[1]);
        F.closePath();
        for (let m = 0; m < 11; m++) {
          const x0 = cx - R0 * 0.9 + m * R0 * 0.18,
            L = R0 * (1.2 + R(m + k * 11, 763) * 1.4) * g;
          trace(
            Tn,
            14,
            (t) => [x0 + Math.sin(t * 5 + m + p * 1.5) * R0 * 0.08 * t, cyy + R0 * 0.05 + t * L],
            ok,
            0,
          );
        }
        for (let m = 0; m < 14; m++) {
          const an = R(m + k * 7, 764) * TAU,
            rr = R0 * (1.3 + R(m, 765) * 0.8),
            x = cx + Math.cos(an) * rr,
            y = cyy + Math.sin(an) * rr * 0.7,
            s2 = R0 * (0.04 + R(m, 766) * 0.06);
          if (ok(x, y, s2)) {
            F.moveTo(x + s2, y);
            F.arc(x, y, s2, 0, TAU);
          }
        }
      });
      FL(c, F, ink, ga);
      ST(c, Tn, ink, lw * 0.8, ga);
    }
    c.globalAlpha = 1;
  }
  K.register('dune2', { id: 'ride', label: 'The first ride', draw: duneRide });
  K.register('dune2', { id: 'arena', label: 'Giedi Prime', draw: duneArena });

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
  function svPrint(c, O) {
    const { h, S, p, a, cy, ok, ink, acc, acc2, sc, i } = O;
    if (a < 0.01) return;
    const { xl, xr, W } = stage(O),
      ga = sm(a * 1.6),
      lw = Math.max(0.55, 0.75 * sc),
      d = p - i;
    const gy = Math.min(h - S * 0.2, cy + S * 0.78),
      U = Math.min(S * 1.45, W * 0.6),
      n = 3,
      bw = (W * 0.86) / n,
      x0 = xl + W * 0.1 + d * S * 0.06;
    const Ln = new Path2D(),
      Ht = new Path2D(),
      Dt = new Path2D(),
      Ac = new Path2D();
    const rise = sm(a * 1.3);
    for (let b = 0; b < n; b++) {
      const bx = x0 + b * bw,
        fl = b == 1 ? 4 : 3,
        fh = U * 0.23,
        H = fl * fh * (0.55 + 0.45 * rise),
        yt = gy - H - U * 0.12,
        xr2 = bx + bw;
      // facade, cornice with brackets
      poly(
        Ln,
        [
          [bx, gy],
          [bx, yt],
          [xr2, yt],
          [xr2, gy],
        ],
        ok,
        0,
        8,
      );
      seg(Ln, bx - bw * 0.03, yt, xr2 + bw * 0.03, yt, ok, 0, 6);
      seg(Ln, bx - bw * 0.03, yt + fh * 0.16, xr2 + bw * 0.03, yt + fh * 0.16, ok, 0, 6);
      for (let m = 0; m <= 6; m++) {
        const x = bx + (bw * m) / 6;
        seg(Ln, x, yt + fh * 0.16, x, yt + fh * 0.28, ok, 0, 2);
      }
      // stoop: steps rising to a door on the left, railings
      const sx = bx + bw * 0.08,
        sw = bw * 0.3,
        st = 6,
        sh0 = U * 0.12,
        dTop = gy - sh0;
      for (let s = 0; s < st; s++) {
        const y = gy - (sh0 * s) / st,
          x = sx + ((sw * s) / st) * 0.55;
        seg(Ln, x, y, sx + sw, y, ok, 0, 3);
      }
      seg(Ln, sx, gy, sx + sw * 0.55, dTop, ok, 0, 6);
      seg(Ln, sx - bw * 0.02, gy - U * 0.05, sx + sw * 0.5, dTop - U * 0.06, ok, 0, 6);
      const dx0 = sx + sw * 0.45,
        dw = bw * 0.17,
        dh = fh * 0.92;
      poly(
        Ln,
        [
          [dx0, dTop],
          [dx0, dTop - dh],
          [dx0 + dw, dTop - dh],
          [dx0 + dw, dTop],
        ],
        ok,
        0,
        4,
      );
      trace(Ln, 10, (t) => [dx0 + dw * t, dTop - dh - Math.sin(t * PI) * dw * 0.35], ok, 0);
      // windows: tall sash, lintels; the panes in dots
      for (let f = 0; f < fl; f++) {
        const wy = dTop - fh * (f + (f ? 0 : 0)) - (f ? fh * 0.1 : 0);
        for (let m = 0; m < (f ? 3 : 2); m++) {
          const ww = bw * 0.15,
            wx = f ? bx + bw * (0.12 + m * 0.29) : bx + bw * (0.58 + m * 0.2),
            wt = wy - fh * 0.78,
            wb = wy - fh * 0.12;
          if (wt < yt + fh * 0.3) continue;
          poly(
            Ln,
            [
              [wx, wb],
              [wx, wt],
              [wx + ww, wt],
              [wx + ww, wb],
            ],
            ok,
            1,
            4,
          );
          seg(Ln, wx - ww * 0.12, wt - fh * 0.06, wx + ww * 1.12, wt - fh * 0.06, ok, 0, 3);
          seg(Ln, wx, (wt + wb) / 2, wx + ww, (wt + wb) / 2, ok, 0, 2);
          const sp = Math.max(2.6, 3.4 * sc);
          for (let y = wt + sp * 0.6; y < wb; y += sp)
            for (let x = wx + sp * 0.6; x < wx + ww; x += sp) {
              const r = sp * 0.3;
              if (ok(x, y, r)) {
                Dt.moveTo(x + r, y);
                Dt.arc(x, y, r, 0, TAU);
              }
            }
        }
      }
      // right-hand party wall in shadow: hatch
      if (b == n - 1) {
        const sp = Math.max(2.4, 3 * sc);
        for (let y = yt + sp; y < gy; y += sp) seg(Ht, xr2, y, xr2 + bw * 0.12, y - bw * 0.06, ok, 0, 3);
        seg(Ln, xr2 + bw * 0.12, yt - bw * 0.06, xr2 + bw * 0.12, gy - bw * 0.06, ok, 0, 6);
      }
    }
    // the water tank on the tall middle roof: barrel on stilts with a conical cap
    {
      const g = sm(a * 1.8 - 0.5),
        bx = x0 + bw * 1.5,
        roof = gy - 4 * U * 0.23 * (0.55 + 0.45 * rise) - U * 0.12,
        tw = bw * 0.34,
        th = U * 0.3 * g,
        leg = U * 0.14 * g,
        yb = roof - leg,
        yt = yb - th;
      if (g > 0.02) {
        poly(
          Ln,
          [
            [bx - tw / 2, yb],
            [bx - tw / 2, yt],
            [bx + tw / 2, yt],
            [bx + tw / 2, yb],
          ],
          ok,
          1,
          6,
        );
        poly(
          Ln,
          [
            [bx - tw * 0.56, yt],
            [bx, yt - th * 0.45],
            [bx + tw * 0.56, yt],
          ],
          ok,
          0,
          6,
        );
        for (const u of [-0.38, -0.12, 0.12, 0.38]) seg(Ln, bx + u * tw, yb, bx + u * tw * 1.15, roof, ok, 0, 3);
        seg(Ln, bx - tw * 0.44, yb + leg * 0.5, bx + tw * 0.44, yb + leg * 0.5, ok, 0, 4);
        for (let m = 1; m < 4; m++)
          trace(Ln, 12, (t) => [bx - tw / 2 + tw * t, yt + (th * m) / 4 + Math.sin(t * PI) * th * 0.04], ok, 0);
        const sp = Math.max(2.4, 3 * sc);
        for (let x = bx + tw * 0.1; x < bx + tw / 2; x += sp) seg(Ht, x, yt + 2, x, yb - 2, ok, 0, 3);
      }
    }
    // sidewalk, kerb, lamppost with stickers
    seg(Ln, xl, gy, xr, gy, ok, 0, 16);
    seg(Ln, xl, gy + U * 0.07, xr, gy + U * 0.07, ok, 0, 16);
    {
      const lx = xr - W * 0.06,
        lt = gy - U * 0.95 * rise;
      seg(Ln, lx, gy + U * 0.07, lx, lt, ok, 0, 10);
      trace(Ln, 10, (t) => [lx - Math.sin((t * PI) / 2) * W * 0.07, lt - Math.sin(t * PI) * U * 0.05], ok, 0);
      const hx = lx - W * 0.07;
      poly(
        Ln,
        [
          [hx - U * 0.04, lt],
          [hx + U * 0.04, lt],
          [hx + U * 0.025, lt + U * 0.04],
          [hx - U * 0.025, lt + U * 0.04],
        ],
        ok,
        1,
        3,
      );
      for (let m = 0; m < 3; m++) {
        const y = gy - U * (0.3 + m * 0.11),
          sw = U * 0.12,
          sh = U * 0.08,
          x = lx - sw / 2 + (m % 2 ? 1 : -1) * U * 0.01,
          g = sm(a * 2 - 0.6 - m * 0.15);
        if (g < 0.05) continue;
        const Q = [
          [x, y],
          [x + sw, y + sh * 0.1 * (m - 1)],
          [x + sw, y + sh],
          [x, y + sh],
        ];
        poly(Ac, Q, ok, 1, 3);
        seg(Ac, x, y + sh * 0.32, x + sw, y + sh * 0.32, ok, 0, 3);
        seg(Ac, x + sw * 0.15, y + sh * 0.68, x + sw * 0.85, y + sh * 0.68, ok, 0, 3);
      }
    }
    // the panel frame, and its sky: halftone gradient, dots growing toward the top, hidden behind the roofs
    {
      const sp = Math.max(5, 6.5 * sc),
        y0 = Math.max(12, cy - S * 1.15),
        y1 = gy - U * 0.5,
        fb = gy + U * 0.2,
        hb = (b) =>
          4 * U * 0.23 * (b == 1 ? 1 : 0.75) * (0.55 + 0.45 * rise) +
          U * 0.12 +
          (b == 1 ? U * 0.5 * sm(a * 1.8 - 0.5) : 0);
      const Fr = new Path2D();
      poly(
        Fr,
        [
          [xl, y0],
          [xr, y0],
          [xr, fb],
          [xl, fb],
        ],
        ok,
        1,
        10,
      );
      poly(
        Fr,
        [
          [xl + 3 * sc, y0 + 3 * sc],
          [xr - 3 * sc, y0 + 3 * sc],
          [xr - 3 * sc, fb - 3 * sc],
          [xl + 3 * sc, fb - 3 * sc],
        ],
        ok,
        1,
        10,
      );
      ST(c, Fr, ink, lw * 0.8, ga);
      for (let y = y0 + sp; y < y1; y += sp * 0.87) {
        const row = Math.round((y - y0) / sp);
        for (let x = xl + sp * 0.7 + ((row % 2) * sp) / 2; x < xr - sp * 0.5; x += sp) {
          const bi = Math.floor((x - x0) / bw);
          if (bi >= 0 && bi < n && y > gy - hb(bi)) continue;
          const t = 1 - (y - y0) / (y1 - y0),
            r = sp * 0.44 * t * sm(a * 1.5 - (1 - t) * 0.4);
          if (r > 0.35 && ok(x, y, r + 2)) {
            Ac.moveTo(x + r, y);
            Ac.arc(x, y, r, 0, TAU);
          }
        }
      }
    }
    // misregistration: the plates converge as a rises, drift with scrolling
    const off = (2.4 + (1 - sm(a * 1.2)) * 6 + Math.abs(d) * 5) * sc;
    c.lineCap = 'round';
    plate(c, Ln, off, off * 0.55, acc, lw * 0.9, ga * 0.6);
    plate(c, Ln, -off * 0.6, -off * 0.35, acc2, lw * 0.8, ga * 0.5);
    ST(c, Ht, ink, lw * 0.5, ga * 0.7);
    ST(c, Ln, ink, lw, ga);
    FL(c, Dt, ink, ga * 0.55);
    c.save();
    c.translate(off * 0.5, off * 0.3);
    FL(c, Ac, acc, ga * 0.75);
    c.restore();
    c.lineCap = 'butt';
    c.globalAlpha = 1;
  }

  /* the Super-Collider: a ring tunnel of gold and chrome segments seen down its axis, the beam line on the floor,
   a burst of dots at the far end; bands of the picture slip sideways into other dimensions in the accent plates */
  function svCollider(c, O) {
    const { h, S, p, a, cy, ok, ink, acc, acc2, sc, i } = O;
    if (a < 0.01) return;
    const { xl, xr, W, xc } = stage(O),
      ga = sm(a * 1.6),
      lw = Math.max(0.55, 0.75 * sc),
      d = p - i;
    const vx = xc + W * 0.06,
      Rm = Math.min(W * 0.5, S * 1.05),
      vy = ok(vx, cy - S * 0.12, Rm * 0.35) ? cy - S * 0.12 : cy + S * 0.5,
      top = Math.max(12, cy - S * 1.2),
      bot = Math.min(h - 12, cy + S * 1.0);
    // glitch bands: y ranges shifted sideways
    const bands = [0, 1, 2].map((k) => {
      const y = vy + (R(k, 831) - 0.5) * Rm * 1.5,
        hh = Rm * (0.04 + R(k, 832) * 0.06);
      return [
        y,
        hh,
        (R(k, 833) - 0.5) * S * 0.16 * (0.3 + 0.7 * sm(a * 1.6 - 0.5)) * (1 + Math.sin(p * 3 + k) * 0.25),
      ];
    });
    const sh = (x, y) => {
      for (const [y0, hh, dx] of bands) if (y > y0 && y < y0 + hh) return x + dx;
      return x;
    };
    const inB = (x, y) => x > xl && x < xr && y > top && y < bot;
    const okb = (x, y, r) => inB(x, y) && ok(x, y, r);
    const Rg = new Path2D(),
      Rb = new Path2D(),
      Hh = new Path2D(),
      Dt = new Path2D(),
      Bm = new Path2D();
    const fly = (((p * 1.5) % 1) + 1) % 1,
      NR = 7,
      sq = 0.78;
    const ring = (r, P, n = 64) =>
      trace(
        P,
        n,
        (t) => {
          const an = t * TAU,
            x = vx + Math.cos(an) * r,
            y = vy + Math.sin(an) * r * sq;
          return [sh(x, y), y];
        },
        okb,
        0,
      );
    const rr = [];
    for (let k = 0; k < NR; k++) {
      const z = k + 1 - fly,
        r = (Rm / (z * 0.55 + 0.45)) * (0.4 + 0.6 * sm(a * 1.3));
      rr.push(r);
    }
    for (let k = 0; k < NR; k++) {
      const r = rr[k];
      if (r < Rm * 0.1) continue;
      ring(r, Rg);
      if (k < 4) ring(r * 0.9, Rg);
      // segment flanges: short radial plates around each ring
      for (let m = 0; m < 24; m++) {
        const an = (m / 24) * TAU,
          c1 = Math.cos(an),
          s1 = Math.sin(an) * sq,
          x1 = vx + c1 * r,
          y1 = vy + s1 * r,
          x2 = vx + c1 * r * 0.9,
          y2 = vy + s1 * r * 0.9;
        if (k >= 4) continue;
        seg(Rb, sh(x1, y1), y1, sh(x2, y2), y2, okb, 0, 2);
      }
    }
    // long ribs between rings, and hatch on the lower walls (chrome in shadow)
    for (let m = 0; m < 16; m++) {
      const an = (m / 16) * TAU + 0.1,
        c1 = Math.cos(an),
        s1 = Math.sin(an) * sq;
      trace(
        Rb,
        20,
        (t) => {
          const r = rr[0] + (rr[NR - 1] - rr[0]) * t,
            x = vx + c1 * r,
            y = vy + s1 * r;
          return [sh(x, y), y];
        },
        okb,
        0,
      );
    }
    {
      const sp = Math.max(2.4, 3 * sc);
      for (let k = 0; k + 1 < NR; k++) {
        const r0 = rr[k],
          r1 = rr[k + 1];
        if (k % 2) continue;
        for (let an = 0.35; an < PI - 0.35; an += (sp / r0) * 1.6) {
          const x1 = vx + Math.cos(an) * r0 * 0.93,
            y1 = vy + Math.sin(an) * r0 * 0.93 * sq,
            x2 = vx + Math.cos(an) * r1,
            y2 = vy + Math.sin(an) * r1 * sq;
          seg(Hh, sh(x1, y1), y1, sh(x2, y2), y2, okb, 0, 3);
        }
      }
    }
    // the beam pipe along the floor and the beam in it
    for (const u of [-0.07, 0.07])
      trace(
        Bm,
        24,
        (t) => {
          const r = rr[0] * 0.9 * (1 - t),
            x = vx + u * r,
            y = vy + r * sq * 0.92;
          return [sh(x, y), y];
        },
        okb,
        0,
      );
    // a burst of halftone dots at the far end
    {
      const g = sm(a * 2 - 0.3);
      for (let m = 0; m < 90; m++) {
        const an = R(m, 834) * TAU,
          u = Math.sqrt(R(m, 835)),
          rr0 = Rm * 0.32 * u * g,
          x = vx + Math.cos(an) * rr0,
          y = vy + Math.sin(an) * rr0 * sq,
          s = (1 - u) * 3.2 * sc * g + 0.4 * sc;
        if (okb(x, y, s)) {
          Dt.moveTo(sh(x, y) + s, y);
          Dt.arc(sh(x, y), y, s, 0, TAU);
        }
      }
    }
    c.lineCap = 'round';
    // other-dimension plates: the bands repeat in the accents, displaced
    for (const [y0, hh, dx] of bands) {
      c.save();
      c.beginPath();
      c.rect(xl, y0, W, hh);
      c.clip();
      plate(c, Rg, -dx * 0.35, 0, acc2, lw * 0.9, ga * 0.6);
      plate(c, Rg, dx * 0.18 + 2 * sc, 1 * sc, acc, lw * 0.9, ga * 0.6);
      c.restore();
      const E = new Path2D();
      seg(E, xl, y0, xr, y0, okb, 0, 10);
      seg(E, xl, y0 + hh, xr, y0 + hh, okb, 0, 10);
      ST(c, E, acc2, lw * 0.4, ga * 0.35);
    }
    ST(c, Hh, ink, lw * 0.45, ga * 0.55);
    ST(c, Rb, ink, lw * 0.55, ga * 0.7);
    ST(c, Rg, ink, lw * 1.15, ga);
    ST(c, Bm, ink, lw * 0.8, ga);
    const Bl = new Path2D();
    trace(
      Bl,
      24,
      (t) => {
        const r = rr[0] * 0.9 * (1 - t),
          x = vx,
          y = vy + r * sq * 0.92;
        return [sh(x, y), y];
      },
      okb,
      0,
    );
    ST(c, Bl, acc, lw * 1.8, ga);
    FL(c, Dt, acc, ga * 0.9);
    c.lineCap = 'butt';
    c.globalAlpha = 1;
  }
  K.register('spiderverse', { id: 'leap', label: 'Leap of faith', draw: svLeap });
  K.register('spiderverse', { id: 'print', label: 'Brooklyn in print', draw: svPrint });
  K.register('spiderverse', { id: 'collider', label: 'The collider', draw: svCollider });
})();
