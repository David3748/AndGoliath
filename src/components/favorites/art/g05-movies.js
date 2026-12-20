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
  /* falling rain streaks: two depth layers, optional storm-flash glint zone */
  function rainFall(c, O, x0, x1, y0, y1, dens, seed, sl, al) {
    const { a, p, ok, ink, acc, S, sc } = O,
      H = y1 - y0;
    if (H < 10) return;
    const n = Math.min(260, Math.round((x1 - x0) / dens)),
      L = Math.max(7, S * 0.09),
      fall = p * S * 3,
      pFar = new Path2D(),
      pNear = new Path2D(),
      pa = new Path2D();
    for (let k = 0; k < n; k++) {
      if (R(k, seed) > a * 1.1) continue;
      const near = R(k, seed + 6) > 0.58,
        yy = (R(k, seed + 1) * H + fall * (near ? 1.05 : 0.72) * (0.85 + 0.3 * R(k, seed + 2))) % H,
        y = y0 + yy,
        x = x0 + R(k, seed + 3) * (x1 - x0) + yy * sl,
        l =
          L *
          (near ? 0.95 + 0.55 * R(k, seed + 4) : 0.45 + 0.45 * R(k, seed + 4)) *
          cl(yy / (H * 0.07), 0, 1) *
          cl((H - yy) / (H * 0.05), 0, 1);
      if (l < 2 || !ok(x, y, 1) || !ok(x - sl * l, y - l, 1)) continue;
      const inFlash = x > x0 + (x1 - x0) * 0.62 && y < y0 + H * 0.58;
      const P = inFlash && R(k, seed + 5) < 0.06 ? pa : near ? pNear : pFar;
      P.moveTo(x, y);
      P.lineTo(x - sl * l, y - l);
    }
    c.save();
    c.lineCap = 'round';
    ST(c, pFar, ink, Math.max(0.35, 0.45 * sc), al * 0.42);
    ST(c, pNear, ink, Math.max(0.5, 0.68 * sc), al * 0.78);
    ST(c, pa, acc, Math.max(0.5, 0.68 * sc), al * 0.72);
    c.restore();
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
    const { ok, ink, acc, acc2, sc } = O,
      // ordered back-to-front: recessed wings, main facade, projecting corner turrets, soaring twin central spires
      B = [
        [-0.5, -0.19, 0.36, 'hip', 0.14, 0],
        [0.19, 0.5, 0.36, 'hip', 0.14, 0],
        [-0.19, 0.19, 0.54, 'gab', 0.24, 1],
        [-0.51, -0.41, 0.52, 'pyr', 0.29, 2],
        [0.41, 0.51, 0.52, 'pyr', 0.29, 2],
        [-0.245, -0.165, 0.64, 'pyr', 0.26, 2],
        [0.165, 0.245, 0.64, 'pyr', 0.26, 2],
        [-0.132, -0.036, 0.85, 'pyr', 0.39, 3],
        [0.036, 0.132, 0.85, 'pyr', 0.39, 3],
        [-0.036, 0.036, 0.72, 'gab', 0.16, 2],
      ];
    const out = new Path2D(),
      det = new Path2D(),
      hat = new Path2D(),
      hatD = new Path2D(),
      win = new Path2D(),
      lit = new Path2D(),
      lit2 = new Path2D(),
      rim = new Path2D();
    c.save();
    for (const [u0, u1, t, rt, rh, tier] of B) {
      const x0 = x + u0 * rw,
        x1 = x + u1 * rw,
        bw = x1 - x0,
        yt = y - t * hh,
        ry = y - (t + rh) * hh,
        xm = (x0 + x1) / 2,
        ov = tier >= 2 ? rw * 0.011 : rw * 0.006;
      const roof =
        rt == 'pyr'
          ? [
              [x0 - ov, yt],
              [xm, ry],
              [x1 + ov, yt],
            ]
          : rt == 'gab'
            ? [
                [x0 - ov * 0.5, yt],
                [x0 + bw * 0.19, ry],
                [x1 - bw * 0.19, ry],
                [x1 + ov * 0.5, yt],
              ]
            : [
                [x0 - ov, yt],
                [x0 + bw * 0.12, ry],
                [x1 - bw * 0.12, ry],
                [x1 + ov, yt],
              ];
      const body = [[x0, y], [x0, yt], ...roof, [x1, yt], [x1, y]];
      c.globalAlpha = al;
      knock(c, O, shape(body));
      poly(out, body, ok, 1, 5);
      // eaves overhang line & cornice band
      seg(det, x0 - ov, yt, x1 + ov, yt, ok, 0, 5);
      seg(det, x0, yt + hh * 0.032, x1, yt + hh * 0.032, ok, 0, 5);
      // storm-lit right roof ridge echo (lightning strikes from right)
      if (u1 >= 0.02) {
        const apex = rt == 'pyr' ? roof[1] : roof[roof.length - 2];
        seg(rim, apex[0], apex[1], x1 + ov * 0.9, yt, ok, 0, 4);
        seg(rim, x1, yt, x1, y, ok, 0, 5);
      }
      // spire finial needle
      if (rt == 'pyr') {
        seg(out, xm, ry, xm, ry - hh * (tier == 3 ? 0.1 : 0.06), ok, 0, 3);
        const cr = hh * 0.012;
        if (ok(xm, ry - hh * 0.04, cr)) {
          det.moveTo(xm - cr, ry - hh * 0.04);
          det.lineTo(xm + cr, ry - hh * 0.04);
        }
        // shingle ridge lines on left shadow slope vs sparse on right
        hatch(hatD, [[x0 - ov, yt], [xm, ry], [xm, yt]], 1.05, Math.max(1.8, 2.2 * sc), ok, 5);
        hatch(hat, [[xm, ry], [x1 + ov, yt], [xm, yt]], -1.12, Math.max(2.6, 3.2 * sc), ok, 5);
        seg(det, xm, ry, xm, yt, ok, 0, 4);
      } else {
        // left half darker slate cross-hatch, right lighter
        hatch(hat, [[x0, yt], ...roof, [x1, yt]], 0.08, Math.max(2.2, 2.7 * sc), ok, 6);
        hatch(hatD, [[x0, yt], roof[1], [xm, yt]], 1.15, Math.max(2.2, 2.7 * sc), ok, 5);
        // subtle rooftop dormers on wide wings
        if (bw > rw * 0.25) {
          for (const df of [0.28, 0.5, 0.72]) {
            const dx = x0 + bw * df,
              dy = yt - hh * 0.01,
              dw = rw * 0.012,
              dh = hh * 0.06;
            poly(
              det,
              [
                [dx - dw, dy],
                [dx - dw, dy - dh * 0.55],
                [dx, dy - dh],
                [dx + dw, dy - dh * 0.55],
                [dx + dw, dy],
              ],
              ok,
              1,
              3,
            );
          }
        }
      }
      // masonry stringcourses across lower floors
      const nFloors = Math.max(1, Math.round((t * hh) / (hh * 0.13)));
      for (let r = 1; r < nFloors; r++) {
        const sy = y - r * hh * 0.13;
        if (sy > yt + hh * 0.05) seg(det, x0, sy, x1, sy, ok, 0, 6);
      }
      // stone side shadow on LEFT face (facing away from lightning)
      const shW = Math.min(bw * 0.34, rw * 0.042);
      if (shW > 1.5) {
        hatch(
          hatD,
          [
            [x0, y],
            [x0, yt + hh * 0.032],
            [x0 + shW, yt + hh * 0.032],
            [x0 + shW, y],
          ],
          PI / 2,
          Math.max(1.8, 2.3 * sc),
          ok,
          6,
        );
      }
      // recessed Gothic corner buttress piers on central towers
      if (tier >= 2) {
        const pw = Math.max(1.2, rw * 0.008);
        seg(det, x0 + pw, yt + hh * 0.032, x0 + pw, y, ok, 0, 5);
        seg(det, x1 - pw, yt + hh * 0.032, x1 - pw, y, ok, 0, 5);
      }
      // narrow pointed lancet Gothic windows — restrained, intentional lit cell accents
      const nw = Math.max(1, Math.round(bw / (rw * 0.038)));
      for (let r = 0; r < nFloors; r++)
        for (let k = 0; k < nw; k++) {
          const wx = x0 + ((k + 0.5) * bw) / nw,
            wy = y - hh * 0.045 - r * hh * 0.13,
            ws = rw * 0.0046,
            wh = hh * 0.072;
          if (wy - wh < yt + hh * 0.055 || !ok(wx, wy - wh * 0.4, 2)) continue;
          const seed = (k * 17 + r * 29 + Math.round(u0 * 100)) | 0;
          const rv = R(seed, 607);
          const P = rv < 0.025 ? lit : rv < 0.07 ? lit2 : win;
          P.moveTo(wx - ws, wy);
          P.lineTo(wx - ws, wy - wh * 0.62);
          P.quadraticCurveTo(wx - ws * 0.85, wy - wh * 0.9, wx, wy - wh);
          P.quadraticCurveTo(wx + ws * 0.85, wy - wh * 0.9, wx + ws, wy - wh * 0.62);
          P.lineTo(wx + ws, wy);
          P.closePath();
        }
    }
    // solid foundation shadow band grounding the reformatory to the hill
    const fnd = new Path2D();
    seg(fnd, x - rw * 0.53, y, x + rw * 0.53, y, ok, 0, 6);
    ST(c, hat, ink, Math.max(0.38, 0.45 * sc), al * 0.65);
    ST(c, hatD, ink, Math.max(0.45, 0.55 * sc), al * 0.85);
    ST(c, det, ink, Math.max(0.42, 0.5 * sc), al * 0.72);
    ST(c, out, ink, Math.max(0.65, 0.85 * sc), al);
    ST(c, fnd, ink, Math.max(0.95, 1.35 * sc), al);
    FL(c, win, ink, al * 0.9);
    FL(c, lit2, acc2, al * 0.95);
    FL(c, lit, acc, al);
    // crisp lightning rim highlight on right-facing eaves
    ST(c, rim, acc, Math.max(0.55, 0.75 * sc), al * 0.5);
    c.restore();
  }
  function shawEscape(c, O) {
    const { h, S, p, a, cy, ok, ink, ink2, acc, acc2, paper, sc, i } = O;
    if (a < 0.01) return;
    const { xl, xr, W } = stage(O),
      ga = sm(a * 1.7),
      lw = Math.max(0.55, 0.75 * sc),
      hY = cy - S * 0.36,
      gy = Math.min(h - S * 0.4, cy + S * 0.62),
      bt = gy - S * 0.34;
    c.save();
    c.lineCap = 'butt';
    // atmospheric rain across the storm sky and yard
    rainFall(c, O, xl - S * 0.6, O.w - 14, cy - S * 1.75, gy + S * 0.3, 3.0 * sc, 511, 0.19, 0.75);
    const rw = Math.min(W * 0.82, S * 2.2),
      rh = S * 0.7,
      rx = xr - rw * 0.5 - W * 0.02 + (p - i) * S * 0.05;
    // tapered lightning bolt with forked branches and electric core
    {
      const lx = rx + rw * 0.37,
        ly = cy - S * 1.76,
        gr = sm(a * 1.6 - 0.25),
        pts = [[lx, ly]],
        y2 = hY - rh * 0.44,
        steps = 10;
      let x = lx,
        y = ly;
      for (let k = 1; k <= steps; k++) {
        x += (R(k, 621) - 0.48) * S * (0.14 - k * 0.006);
        y = ly + ((y2 - ly) * k) / steps;
        pts.push([x, y]);
      }
      const n = Math.max(1, Math.floor(gr * steps));
      const fl = 0.72 + 0.28 * Math.sin(p * 7.3 + 1);
      // tapered bolt polygon (wide at cloud deck, razor-fine at turret tip)
      const leftE = [],
        rightE = [];
      for (let k = 0; k <= n; k++) {
        const hw = Math.max(0.5 * sc, (1 - k / steps) * 2.8 * sc);
        leftE.push([pts[k][0] - hw, pts[k][1]]);
        rightE.push([pts[k][0] + hw, pts[k][1]]);
      }
      const boltPoly = shape([...leftE, ...rightE.reverse()]);
      // forked secondary branches
      const Br = new Path2D(),
        Br2 = new Path2D();
      for (const [b, dir] of [
        [2, 1],
        [4, -1],
        [6, 1],
      ]) {
        if (b >= n) continue;
        let bx = pts[b][0],
          by = pts[b][1];
        for (let m = 0; m < 4; m++) {
          const nx = bx + dir * (R(b * 7 + m, 623) * 0.7 + 0.35) * S * (0.08 - m * 0.014),
            ny = by + S * (0.06 + R(b * 5 + m, 624) * 0.03);
          seg(m < 2 ? Br : Br2, bx, by, nx, ny, ok, 0, 4);
          bx = nx;
          by = ny;
        }
      }
      c.save();
      c.lineJoin = 'miter';
      c.lineCap = 'round';
      // soft outer glow echo
      const Core = new Path2D();
      for (let k = 0; k < n; k++) seg(Core, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], ok, 0, 4);
      ST(c, Core, acc, Math.max(3.2, 5.2 * sc), ga * fl * 0.16);
      FL(c, boltPoly, acc, ga * fl);
      ST(c, Br, acc, Math.max(0.9, 1.35 * sc), ga * fl * 0.9);
      ST(c, Br2, acc, Math.max(0.45, 0.7 * sc), ga * fl * 0.65);
      // bright hairline core on upper segment for crisp figure-ground bite
      if (paper) {
        const TopCore = new Path2D();
        for (let k = 0; k < Math.min(n, 5); k++)
          seg(TopCore, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], ok, 0, 3);
        ST(c, TopCore, paper, Math.max(0.6, 0.9 * sc), ga * fl * 0.72);
      }
      c.restore();
    }
    // subtle low storm-cloud bank lines tucked behind the spires
    {
      const Cl = new Path2D();
      for (let k = 0; k < 5; k++) {
        const y = hY - rh * (0.48 + k * 0.14),
          x0 = rx - rw * (0.62 - k * 0.04) + R(k, 619) * S * 0.2,
          x1 = rx + rw * (0.42 - k * 0.06);
        seg(Cl, x0, y, x1, y, ok, 0, 8);
      }
      ST(c, Cl, ink2, lw * 0.45, ga * 0.3);
    }
    reformatory(c, O, rx, hY + (1 - sm(a * 1.3)) * rh * 1.2, rw, rh, ga);
    // low stone perimeter wall/terrace beneath reformatory + receding storm-swept grounds
    {
      const P = new Path2D(),
        Wline = new Path2D(),
        G = new Path2D(),
        Sh = new Path2D();
      seg(P, xl - S * 0.55, hY, xr, hY, ok, 0, 6);
      // distant low perimeter wall strip under the yard wings
      const wy = hY + (bt - hY) * 0.16;
      seg(Wline, xl - S * 0.5, wy, xr, wy, ok, 0, 6);
      for (let px0 = xl - S * 0.45; px0 < xr; px0 += S * 0.28) {
        seg(Wline, px0, hY + (wy - hY) * 0.4, px0, wy, ok, 0, 3);
      }
      // gentle rolling perspective ground contours between wall and culvert bank
      for (let k = 0; k < 8; k++) {
        const t = (k + 1) / 9,
          y = wy + (bt - wy) * t ** 1.32,
          x0 = xl - S * 0.52 + R(k, 630) * S * 0.14,
          x1 = xr - R(k, 631) * S * 0.12;
        trace(
          G,
          28,
          (u) => {
            const xx = x0 + (x1 - x0) * u;
            return [xx, y + Math.sin(u * PI * 2.5 + k * 1.3) * S * 0.012];
          },
          ok,
          0,
        );
      }
      // subtle dark hill shadow band just above the bank crest
      for (let k = 0; k < 6; k++) {
        const xx = xl - S * 0.45 + R(k, 632) * (W + S * 0.35),
          yy = bt - S * (0.04 + R(k + 9, 632) * 0.09);
        seg(Sh, xx, yy, xx + S * (0.14 + R(k + 3, 632) * 0.22), yy, ok, 0, 4);
      }
      ST(c, P, ink, lw * 1.05, ga);
      ST(c, Wline, ink, lw * 0.55, ga * 0.55);
      ST(c, G, ink2, lw * 0.48, ga * 0.48);
      ST(c, Sh, ink, lw * 0.5, ga * 0.4);
    }
    const px = xl + W * 0.3,
      py = gy - S * 0.165,
      pr = S * 0.162;
    // weathered stone/concrete culvert retaining wall with coping slab, masonry courses, damp staining & windswept grass
    {
      const copeH = S * 0.036,
        bank = [
          [xl - S * 0.55, bt],
          [xr, bt],
          [xr, gy - S * 0.015],
          [xl - S * 0.55, gy - S * 0.015],
        ],
        P = new Path2D(),
        T = new Path2D(),
        M = new Path2D(),
        Stain = new Path2D();
      c.globalAlpha = ga;
      knock(c, O, shape(bank));
      // top coping slab line & bottom waterline contact edge
      seg(P, xl - S * 0.55, bt, xr, bt, ok, 0, 5);
      seg(P, xl - S * 0.55, bt + copeH, xr, bt + copeH, ok, 0, 5);
      // natural wind-bent clumps of grass & weeds along top edge (swept left with the rain)
      for (let x = xl - S * 0.52; x < xr; x += S * 0.026) {
        const clmp = R(Math.round(x / 7), 634);
        if (clmp < 0.22) continue;
        const nBl = clmp > 0.72 ? 4 : 2;
        for (let b = 0; b < nBl; b++) {
          const bx = x + (R(x + b * 11, 635) - 0.5) * S * 0.022,
            bh = S * (0.024 + R(x + b * 17, 636) * 0.052) * (clmp > 0.72 ? 1.2 : 0.9),
            lean = -bh * (0.28 + R(x + b * 23, 637) * 0.28);
          trace(
            T,
            5,
            (u) => [bx + lean * u * u, bt - bh * u + Math.sin(u * PI) * 0.6],
            ok,
            0,
          );
        }
      }
      // coursed concrete/ashlar block joints across the wall
      const hole = (x, y) =>
        x > px - pr * 1.9 && x < px + pr * 0.52 && y > py - pr * 1.12 && y < py + pr * 1.12;
      const rows = 4;
      for (let r = 1; r <= rows; r++) {
        const yy = bt + copeH + ((gy - S * 0.015 - (bt + copeH)) * r) / rows;
        if (r < rows) seg(M, xl - S * 0.55, yy, xr, yy, (x, y, rad) => ok(x, y, rad) && !hole(x, y), 0, 5);
        const yPrev = bt + copeH + ((gy - S * 0.015 - (bt + copeH)) * (r - 1)) / rows;
        const step = S * 0.22;
        for (let xx = xl - S * 0.5 + (r % 2) * step * 0.5; xx < xr; xx += step) {
          const jx = xx + (R((xx + r * 31) | 0, 638) - 0.5) * S * 0.03;
          if (!hole(jx, (yPrev + yy) / 2)) seg(M, jx, yPrev, jx, yy, ok, 0, 3);
        }
      }
      // diagonal base hatch across wall face
      const H = new Path2D();
      hatch(
        H,
        [
          [xl - S * 0.55, bt + copeH],
          [xr, bt + copeH],
          [xr, gy - S * 0.015],
          [xl - S * 0.55, gy - S * 0.015],
        ],
        0.78,
        Math.max(2.6, 3.2 * sc),
        (x, y, r) => ok(x, y, r) && !hole(x, y),
        5,
      );
      // localized damp vertical staining near waterline and beneath pipe exit
      for (let xx = xl - S * 0.5; xx < xr; xx += Math.max(3, 3.8 * sc)) {
        const nearPipe = Math.exp(-(((xx - (px + pr * 0.2)) / (pr * 2.2)) ** 2));
        const stH = (gy - bt) * (0.22 + 0.36 * R(xx | 0, 639) + 0.28 * nearPipe);
        if (!hole(xx, gy - stH * 0.5)) seg(Stain, xx, gy - S * 0.015, xx, gy - S * 0.015 - stH, ok, 0, 3);
      }
      // recessed dark shadow directly underneath the coping overhang
      const CopSh = new Path2D();
      seg(CopSh, xl - S * 0.55, bt + copeH + lw * 1.1, xr, bt + copeH + lw * 1.1, ok, 0, 6);
      ST(c, H, ink, lw * 0.45, ga * 0.62);
      ST(c, Stain, ink, lw * 0.42, ga * 0.52);
      ST(c, M, ink, lw * 0.52, ga * 0.6);
      ST(c, CopSh, ink, lw * 1.1, ga * 0.55);
      ST(c, P, ink, lw * 1.25, ga);
      ST(c, T, ink, lw * 0.65, ga * 0.92);
    }
    // heavy corrugated drainage pipe with stone collar, curved cylinder shading, recessed interior ribs & arching torrent
    {
      const g2 = sm(a * 1.5 - 0.2),
        P = new Path2D(),
        D = new Path2D(),
        Sh = new Path2D(),
        Col = new Path2D();
      const bx0 = px - pr * 1.82;
      // dark cast shadow thrown down and left underneath pipe onto the wet bank
      const pSh = [
        [bx0, py + pr * 0.94],
        [px + pr * 0.22, py + pr * 0.94],
        [px + pr * 0.34, gy - S * 0.012],
        [bx0 - pr * 0.14, gy - S * 0.012],
      ];
      hatch(Sh, pSh, 0.22, Math.max(1.8, 2.2 * sc), ok, 5);
      ST(c, Sh, ink, lw * 0.65, ga * 0.72);
      // heavy recessed stone headwall collar where the pipe emerges
      const colPts = ellPts(bx0, py, pr * 0.24, pr * 1.14, 24, -PI / 2, PI / 2);
      poly(Col, colPts, ok, 0, 4);
      ST(c, Col, ink, lw * 1.3, ga * 0.85);
      // main pipe barrel
      const body = [
        [bx0, py - pr],
        [px, py - pr],
        [px, py + pr],
        [bx0, py + pr],
      ];
      c.globalAlpha = ga;
      knock(c, O, shape(body));
      seg(P, bx0, py - pr, px, py - pr, ok, 0, 4);
      seg(P, bx0, py + pr, px, py + pr, ok, 0, 4);
      // corrugated pipe flange bands curving cleanly around the cylindrical profile
      for (const u of [0.46, 0.96, 1.46])
        for (const df of [0, 0.075])
          trace(
            df ? D : P,
            18,
            (t) => {
              const an = -PI / 2 + t * PI;
              return [px - pr * (u + df) + Math.cos(an) * pr * 0.36, py + Math.sin(an) * pr];
            },
            ok,
            0,
          );
      // cylindrical shading lines: sparse near lit top, dense curving down underside into shadow
      for (const yf of [0.05, 0.26, 0.44, 0.59, 0.72, 0.82, 0.9, 0.96]) {
        const yy = py + pr * yf;
        seg(D, bx0, yy, px - pr * 0.08, yy, ok, 0, 6);
      }
      // outer bevelled concrete rim of the pipe mouth
      const rim = ellPts(px, py, pr * 0.48, pr * 1.07, 40);
      knock(c, O, shape(rim));
      poly(P, rim, ok, 1, 4);
      // dark recessed interior tunnel with inner ring-lip bevel
      const inner = ellPts(px + pr * 0.03, py + pr * 0.02, pr * 0.34, pr * 0.84, 34);
      FL(c, shape(inner), ink, ga);
      // subtle inner wet-concrete bevel glint on upper-left rim
      const Bevel = new Path2D();
      trace(
        Bevel,
        18,
        (t) => {
          const an = PI * 0.65 + t * PI * 0.72;
          return [px + pr * 0.03 + Math.cos(an) * pr * 0.39, py + Math.sin(an) * pr * 0.93];
        },
        ok,
        0,
      );
      ST(c, Bevel, ink2, lw * 0.6, ga * 0.7);
      // subtle dark concentric ring arc hinting depth inside mouth
      if (paper) {
        const InRing = new Path2D();
        trace(
          InRing,
          14,
          (t) => {
            const an = -PI * 0.35 + t * PI * 0.75;
            return [px - pr * 0.08 + Math.cos(an) * pr * 0.24, py + Math.sin(an) * pr * 0.56];
          },
          ok,
          0,
        );
        ST(c, InRing, paper, lw * 0.45, ga * 0.3);
      }
      ST(c, P, ink, lw * 1.35, ga);
      ST(c, D, ink, lw * 0.52, ga * 0.82);
      // heavy arching effluent torrent pouring from lower interior lip into the creek
      const impactX = px + pr * 0.42 + S * 0.22;
      const streamPtsTop = [],
        streamPtsBot = [];
      for (let k = 0; k <= 14; k++) {
        const t = k / 14;
        streamPtsTop.push([
          px + pr * 0.08 + (impactX + S * 0.03 - (px + pr * 0.08)) * t,
          py + pr * 0.16 + (gy + S * 0.025 - (py + pr * 0.16)) * t ** 1.78,
        ]);
        streamPtsBot.push([
          px + pr * 0.06 + (impactX - S * 0.055 - (px + pr * 0.06)) * t,
          py + pr * 0.68 + (gy + S * 0.028 - (py + pr * 0.68)) * t ** 2.05,
        ]);
      }
      const streamPoly = shape([...streamPtsTop, ...streamPtsBot.slice().reverse()]);
      c.globalAlpha = ga * g2;
      knock(c, O, streamPoly);
      FL(c, streamPoly, ink2, ga * g2 * 0.55);
      const Wt = new Path2D(),
        Foam = new Path2D();
      for (let k = 0; k < 10; k++) {
        const f = k / 9,
          y0 = py + pr * (0.18 + f * 0.52),
          tx = impactX + (f - 0.5) * S * 0.1;
        trace(
          k == 0 || k == 3 ? Foam : Wt,
          16,
          (t) => [px + pr * 0.08 + (tx - (px + pr * 0.08)) * t, y0 + (gy + S * 0.025 - y0) * t ** 1.85],
          ok,
          0,
        );
      }
      ST(c, Wt, ink, lw * 0.72, ga * g2 * 0.9);
      if (paper) ST(c, Foam, paper, lw * 0.65, ga * g2 * 0.65);
      // churning splash foam collar & droplets at creek impact
      const Sp = new Path2D(),
        SpR = new Path2D();
      for (const r of [0.065, 0.125]) {
        const sx = impactX,
          sy = gy + S * 0.028;
        trace(
          SpR,
          18,
          (t) => {
            const an = -PI * 0.1 + t * PI * 1.2;
            return [sx + Math.cos(an) * S * r, sy + Math.sin(an) * S * r * 0.24];
          },
          ok,
          0,
        );
      }
      for (let k = 0; k < 16; k++) {
        const an = -PI * (0.12 + R(k, 648) * 0.76),
          r = S * (0.025 + R(k, 649) * 0.075),
          x = impactX + Math.cos(an) * r,
          y = gy + S * 0.01 + Math.sin(an) * r * 0.62,
          dr = (0.7 + R(k, 650) * 0.75) * sc;
        if (ok(x, y, dr)) {
          Sp.moveTo(x + dr, y);
          Sp.arc(x, y, dr, 0, TAU);
        }
      }
      ST(c, SpR, ink, lw * 0.65, ga * g2 * 0.8);
      FL(c, Sp, ink2, ga * g2 * 0.92);
    }
    // storm-lashed creek water: shoreline shadow, perspective ripples, lightning shimmer, rain-impact rings
    {
      const P = new Path2D(),
        Sh = new Path2D(),
        Rr = new Path2D(),
        Tk = new Path2D(),
        Gl = new Path2D(),
        y1 = Math.min(h - 16, gy + S * 0.45);
      // dark contact shadow along base of culvert wall
      seg(Sh, xl - S * 0.55, gy - S * 0.008, xr, gy - S * 0.008, ok, 0, 6);
      seg(Sh, xl - S * 0.55, gy + S * 0.014, xr, gy + S * 0.014, ok, 0, 6);
      for (let y = gy + S * 0.025, k = 0; y < y1; k++, y += S * (0.024 + k * 0.011)) {
        let x = xl - S * 0.55 + R(k, 640) * S * 0.09;
        while (x < xr) {
          const l = S * (0.07 + R((k * 13 + x) | 0, 641) * 0.24);
          seg(P, x, y, Math.min(xr, x + l), y, ok, 0, 6);
          x += l + S * (0.028 + R(x | 0, 642) * 0.065);
        }
      }
      // subtle lightning-flash shimmer echoes on right-side creek surface
      const shX = rx + rw * 0.34;
      for (let k = 0; k < 5; k++) {
        const yy = gy + S * (0.06 + k * 0.065),
          hw = S * (0.08 + R(k, 651) * 0.14);
        seg(Gl, shX - hw, yy, shX + hw, yy, ok, 0, 4);
      }
      // crisp raindrop impact rings with tiny vertical splash ticks
      for (let k = 0; k < 14; k++) {
        const ph = (p * 1.3 + R(k, 645)) % 1,
          x = xl - S * 0.42 + R(k, 646) * (W + S * 0.42),
          y = gy + S * 0.055 + R(k, 647) * (y1 - gy - S * 0.09),
          r = S * (0.014 + ph * 0.048);
        if (!ok(x, y, r)) continue;
        Rr.moveTo(x + r, y);
        Rr.ellipse(x, y, r, r * 0.24, 0, 0, TAU);
        if (ph < 0.45) seg(Tk, x, y, x - 0.6 * sc, y - S * 0.022 * (1 - ph), ok, 0, 2);
      }
      ST(c, Sh, ink, lw * 1.15, ga * 0.72);
      ST(c, P, ink, lw * 0.56, ga * 0.82);
      ST(c, Gl, acc, lw * 0.65, ga * 0.42);
      ST(c, Rr, ink, lw * 0.48, ga * 0.58);
      ST(c, Tk, ink, lw * 0.55, ga * 0.55);
    }
    // Andy: expressive shin-deep silhouette, chest arched back, upturned face, wide bent arms raised in cathartic release
    const fx = xl + W * 0.68,
      fy = gy + S * 0.145,
      fs = S * 0.38;
    if (ok(fx, fy - fs * 0.52, fs * 0.52)) {
      const lift = sm(a * 1.6 - 0.45);
      // wavering dark vertical reflection straight beneath him in the creek
      const Ref = new Path2D();
      for (let k = 0; k < 6; k++) {
        const ry = fy + S * (0.025 + k * 0.032),
          rw2 = fs * (0.13 - k * 0.013) + Math.sin(k * 2.1 + p * 3) * fs * 0.02;
        seg(Ref, fx - rw2, ry, fx + rw2, ry, ok, 0, 3);
      }
      ST(c, Ref, ink, lw * 1.05, ga * 0.45);
      // clean elliptical water knock-out ring around shins (replaces boxy rectangle)
      const ko = shape(ellPts(fx, fy + fs * 0.01, fs * 0.24, fs * 0.055, 24));
      c.globalAlpha = ga;
      knock(c, O, ko);
      const Hip = fy - fs * 0.36,
        ShY = fy - fs * 0.69,
        HdY = fy - fs * 0.84;
      const Fig = new Path2D();
      // sturdy braced legs planted in the rushing creek
      Fig.moveTo(fx - fs * 0.088, fy);
      Fig.lineTo(fx - fs * 0.068, fy - fs * 0.19);
      Fig.lineTo(fx - fs * 0.065, Hip);
      Fig.lineTo(fx + fs * 0.065, Hip);
      Fig.lineTo(fx + fs * 0.072, fy - fs * 0.19);
      Fig.lineTo(fx + fs * 0.095, fy);
      Fig.lineTo(fx + fs * 0.042, fy);
      Fig.lineTo(fx + fs * 0.02, fy - fs * 0.2);
      Fig.lineTo(fx, Hip + fs * 0.05);
      Fig.lineTo(fx - fs * 0.02, fy - fs * 0.2);
      Fig.lineTo(fx - fs * 0.038, fy);
      Fig.closePath();
      // broadened chest & shoulders arching subtly open to the storm
      Fig.moveTo(fx - fs * 0.062, Hip + fs * 0.02);
      Fig.lineTo(fx - fs * 0.105, ShY);
      Fig.quadraticCurveTo(fx, ShY - fs * 0.025, fx + fs * 0.105, ShY);
      Fig.lineTo(fx + fs * 0.062, Hip + fs * 0.02);
      Fig.closePath();
      FL(c, Fig, ink, ga);
      // raised bent muscular arms sweeping up with open hands
      c.save();
      c.strokeStyle = ink;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.lineWidth = Math.max(1.5, fs * 0.055);
      c.globalAlpha = ga;
      c.beginPath();
      const ang = 0.28 + lift * 1.98;
      for (const sd of [-1, 1]) {
        const sx = fx + sd * fs * 0.095,
          sy = ShY + fs * 0.025;
        const ex = sx + sd * Math.sin(ang) * fs * 0.19,
          ey = sy + Math.cos(ang) * fs * 0.175;
        const hx = ex + sd * Math.sin(ang + 0.32 * lift) * fs * 0.16,
          hy = ey + Math.cos(ang + 0.32 * lift) * fs * 0.185;
        c.moveTo(sx, sy);
        c.lineTo(ex, ey);
        c.lineTo(hx, hy);
      }
      c.stroke();
      // subtle upturned head tilted back facing the rain
      c.fillStyle = ink;
      c.beginPath();
      c.ellipse(fx + fs * 0.01, HdY, fs * 0.062, fs * 0.072, -0.22, 0, TAU);
      c.fill();
      c.restore();
      // subtle lightning rim glint on right shoulder & arm facing the bolt
      const Rim = new Path2D();
      const rAng = 0.28 + lift * 1.98;
      const rsx = fx + fs * 0.1,
        rsy = ShY + fs * 0.01,
        rex = rsx + Math.sin(rAng) * fs * 0.19,
        rey = rsy + Math.cos(rAng) * fs * 0.175;
      seg(Rim, fx + fs * 0.1, ShY - fs * 0.01, rex, rey - 0.8 * sc, ok, 0, 2);
      seg(Rim, rex, rey - 0.8 * sc, rex + Math.sin(rAng + 0.32 * lift) * fs * 0.15, rey + Math.cos(rAng + 0.32 * lift) * fs * 0.18 - 0.8 * sc, ok, 0, 2);
      ST(c, Rim, acc, lw * 0.72, ga * 0.75);
      // concentric ripples widening out around Andy's shins
      const P = new Path2D();
      for (const r of [0.13, 0.23, 0.34]) {
        P.moveTo(fx + fs * r, fy + fs * 0.01);
        P.ellipse(fx, fy + fs * 0.01, fs * r, fs * r * 0.19, 0, 0, TAU);
      }
      ST(c, P, ink, lw * 0.72, ga * 0.85);
    }
    c.restore();
    c.globalAlpha = 1;
  }

  K.register('shawshank', { id: 'escape', label: 'The pipe and the storm', draw: shawEscape });

  /* =================== THE GODFATHER PART II =================== */
  /* 1901: the quarantine window at Ellis Island, the Statue across the harbour in Willis amber */
  function gfEllis(c, O) {
    const { h, S, p, a, cy, ok, ink, ink2, acc, acc2, paper, sc, i } = O;
    if (a < 0.01) return;
    const { xl, xr, W } = stage(O),
      ga = sm(a * 1.6),
      lw = Math.max(0.55, 0.75 * sc),
      d = p - i;
    c.save();
    c.lineCap = 'butt';
    const ww = Math.min(W * 0.74, S * 1.55),
      wx1 = xr - W * 0.05,
      wx0 = wx1 - ww,
      wy1 = cy + S * 0.55,
      wy0 = cy - S * 1.5,
      ar = ww / 2,
      ay = wy0 + ar,
      cx = wx0 + ar,
      ft = S * 0.055;
    const inW = (x, y, m = 0) =>
      x > wx0 - m && x < wx1 + m && y < wy1 + m && (y > ay || Math.hypot(x - cx, y - ay) < ar + m);
    const winPts = (m) => [
      [wx0 - m, wy1 + m],
      ...ellPts(cx, ay, ar + m, ar + m, 44, PI, TAU),
      [wx1 + m, wy1 + m],
    ];
    // the dark stone room around the window: smooth organic cross-hatch vignette + recessed masonry surround
    {
      const rev = S * 0.095,
        reg = [
          [wx0 - S * 0.72, wy0 - S * 0.24],
          [xr + S * 0.26, wy0 - S * 0.24],
          [xr + S * 0.26, Math.min(h - 14, wy1 + S * 0.65)],
          [wx0 - S * 0.72, Math.min(h - 14, wy1 + S * 0.65)],
        ];
      // smooth elliptical falloff (no boxy grid blob)
      const vc = [cx, (wy0 + wy1) * 0.5],
        vr = [ar + S * 0.66, (wy1 - wy0) * 0.5 + S * 0.44];
      const dEll = (x, y) => Math.hypot((x - vc[0]) / vr[0], (y - vc[1]) / vr[1]);
      const H1 = new Path2D(),
        H2 = new Path2D(),
        H3 = new Path2D();
      // outer airy single hatch
      hatch(
        H1,
        reg,
        -0.78,
        Math.max(3.2, 4.1 * sc),
        (x, y, r) => ok(x, y, r) && !inW(x, y, ft + rev * 0.5) && dEll(x, y) < 0.96,
        6,
      );
      // mid cross-hatch nearer window reveal
      hatch(
        H2,
        reg,
        0.78,
        Math.max(4.4, 5.6 * sc),
        (x, y, r) => ok(x, y, r) && !inW(x, y, ft + rev * 0.5) && dEll(x, y) < 0.76 && y < wy1 + S * 0.14,
        6,
      );
      // dense dark wall shadow right beside the stone arch reveal
      hatch(
        H3,
        reg,
        0,
        Math.max(3.4, 4.4 * sc),
        (x, y, r) =>
          ok(x, y, r) && !inW(x, y, ft + 1) && inW(x, y, ft + rev * 1.15) && y < wy1 + ft,
        5,
      );
      // subtle radial stone voussoir joints around the arched surround
      const Vj = new Path2D();
      for (let k = 0; k <= 10; k++) {
        const an = PI + (k * PI) / 10;
        seg(
          Vj,
          cx + Math.cos(an) * (ar + ft * 0.9),
          ay + Math.sin(an) * (ar + ft * 0.9),
          cx + Math.cos(an) * (ar + ft + rev * 0.9),
          ay + Math.sin(an) * (ar + ft + rev * 0.9),
          ok,
          0,
          4,
        );
      }
      // faint horizontal ashlar courses flanking the lower reveal
      for (let k = 1; k < 6; k++) {
        const yy = ay + ((wy1 - ay) * k) / 6;
        seg(Vj, wx0 - ft - rev * 1.4, yy, wx0 - ft, yy, ok, 0, 4);
        seg(Vj, wx1 + ft, yy, wx1 + ft + rev * 1.4, yy, ok, 0, 4);
      }
      ST(c, H1, ink2, lw * 0.42, ga * 0.42);
      ST(c, H2, ink2, lw * 0.44, ga * 0.46);
      ST(c, H3, ink, lw * 0.5, ga * 0.5);
      ST(c, Vj, ink2, lw * 0.48, ga * 0.45);
    }
    // the harbour through the glass: graded horizon haze, distant shoreline, reflective water, steamship, Statue
    const okI = (x, y, r) => ok(x, y, r) && inW(x, y, -ft * 0.25),
      hz = cy + S * 0.12;
    {
      const Hz = new Path2D(),
        Wt = new Path2D(),
        Sh = new Path2D();
      // graded sky etching: tight warm bands near horizon fading smoothly to airy sky at the arch top
      for (let t = 0.03; t < 0.95; ) {
        const y = hz - (hz - wy0) * t;
        seg(Hz, wx0, y, wx1, y, okI, 0, 7);
        t += 0.026 + t * 0.072;
      }
      // faint distant harbor shoreline / New Jersey edge flanking the panes
      const landL = [
        [wx0, hz],
        [wx0 + ww * 0.06, hz - S * 0.032],
        [wx0 + ww * 0.15, hz - S * 0.024],
        [wx0 + ww * 0.22, hz],
      ];
      const landR = [
        [wx1 - ww * 0.24, hz],
        [wx1 - ww * 0.16, hz - S * 0.026],
        [wx1 - ww * 0.06, hz - S * 0.038],
        [wx1, hz - S * 0.015],
        [wx1, hz],
      ];
      poly(Sh, landL, okI, 0, 4);
      poly(Sh, landR, okI, 0, 4);
      hatch(Sh, landL, 0, Math.max(2, 2.4 * sc), okI, 4);
      hatch(Sh, landR, 0, Math.max(2, 2.4 * sc), okI, 4);
      // perspective harbour water ripples: fine near horizon, wider toward the sill
      for (let y = hz + S * 0.018, k = 0; y < wy1; k++, y += S * (0.019 + k * 0.0085)) {
        let x = wx0 + R(k, 700) * S * 0.07;
        while (x < wx1) {
          const l = S * (0.055 + R((k * 7 + x) | 0, 701) * 0.16);
          seg(Wt, x, y, x + l, y, okI, 0, 6);
          x += l + S * 0.035;
        }
      }
      ST(c, Hz, acc2, lw * 0.58, ga * 0.58);
      ST(c, Sh, ink2, lw * 0.45, ga * 0.35);
      ST(c, Wt, ink, lw * 0.54, ga * 0.78);
      const Hl = new Path2D();
      seg(Hl, wx0, hz, wx1, hz, okI, 0, 6);
      ST(c, Hl, ink, lw * 0.75, ga);
    }
    // 1901 Atlantic immigrant steamship: raked twin funnels, tiered promenade decks, masts, rigging, smoke & reflection
    {
      const bx = wx0 + ww * 0.21 + d * S * 0.12,
        by = hz + S * 0.078,
        L = Math.min(S * 0.54, ww * 0.31),
        P = new Path2D(),
        Dk = new Path2D(),
        Sm = new Path2D(),
        Rig = new Path2D(),
        Ref = new Path2D();
      const hull = [
          [bx - L * 0.52, by - S * 0.044],
          [bx + L * 0.46, by - S * 0.05],
          [bx + L * 0.52, by - S * 0.054],
          [bx + L * 0.45, by],
          [bx - L * 0.45, by],
        ],
        dkDeck = [
          [bx - L * 0.29, by - S * 0.046],
          [bx - L * 0.29, by - S * 0.078],
          [bx + L * 0.26, by - S * 0.082],
          [bx + L * 0.28, by - S * 0.049],
        ],
        upDeck = [
          [bx - L * 0.21, by - S * 0.079],
          [bx - L * 0.21, by - S * 0.104],
          [bx + L * 0.2, by - S * 0.107],
          [bx + L * 0.2, by - S * 0.082],
        ];
      c.globalAlpha = ga;
      for (const q of [hull, dkDeck, upDeck]) knock(c, O, shape(q));
      FL(c, shape(hull), ink, ga * 0.88);
      poly(P, hull, okI, 1, 4);
      poly(P, dkDeck, okI, 1, 4);
      poly(P, upDeck, okI, 1, 4);
      // waterline boot-top glint & porthole dots along promenade deck
      if (paper) {
        const wl = new Path2D();
        seg(wl, bx - L * 0.46, by - S * 0.012, bx + L * 0.46, by - S * 0.012, okI, 0, 4);
        ST(c, wl, paper, lw * 0.55, ga * 0.72);
      }
      for (let k = 0; k < 8; k++) {
        const px = bx - L * 0.24 + (k * L * 0.48) / 7,
          py = by - S * 0.064;
        if (okI(px, py, 1)) {
          Dk.moveTo(px + 0.85 * sc, py);
          Dk.arc(px, py, 0.85 * sc, 0, TAU);
        }
      }
      // raked twin funnels with dark upper collars & drifting coal smoke
      for (const fx of [-0.08, 0.08]) {
        const x = bx + fx * L,
          rk = -S * 0.014,
          f = [
            [x - S * 0.02, by - S * 0.104],
            [x - S * 0.018 + rk, by - S * 0.185],
            [x + S * 0.018 + rk, by - S * 0.185],
            [x + S * 0.02, by - S * 0.104],
          ],
          cap = [
            [x - S * 0.018 + rk * 0.8, by - S * 0.16],
            [x - S * 0.018 + rk, by - S * 0.185],
            [x + S * 0.018 + rk, by - S * 0.185],
            [x + S * 0.018 + rk * 0.8, by - S * 0.16],
          ];
        knock(c, O, shape(f));
        poly(P, f, okI, 1, 3);
        FL(c, shape(cap), ink, ga);
        // subtle ochre funnel band echo
        const band = [
          [x - S * 0.019 + rk * 0.55, by - S * 0.142],
          [x - S * 0.019 + rk * 0.8, by - S * 0.16],
          [x + S * 0.019 + rk * 0.8, by - S * 0.16],
          [x + S * 0.019 + rk * 0.55, by - S * 0.142],
        ];
        FL(c, shape(band), acc2, ga * 0.9);
        for (const sOff of [0, 0.012]) {
          trace(
            Sm,
            20,
            (t) => [
              x + rk - t * S * (0.28 + sOff * 4) + Math.sin(t * 7 + p * 2 + fx * 20) * S * 0.012,
              by - S * (0.188 + sOff) - t * S * 0.068 - Math.sin(t * 3.1) * S * 0.016,
            ],
            okI,
            0,
          );
        }
      }
      // bow & stern raked masts + crisp wire stays
      const mBow = [bx + L * 0.36, by - S * 0.21],
        mSt = [bx - L * 0.36, by - S * 0.205];
      seg(P, bx + L * 0.38, by - S * 0.048, mBow[0], mBow[1], okI, 0, 4);
      seg(P, bx - L * 0.34, by - S * 0.046, mSt[0], mSt[1], okI, 0, 4);
      seg(Rig, mBow[0], mBow[1], bx + L * 0.51, by - S * 0.054, okI, 0, 4);
      seg(Rig, mSt[0], mSt[1], bx - L * 0.51, by - S * 0.044, okI, 0, 4);
      seg(Rig, mSt[0], mSt[1] + S * 0.01, mBow[0], mBow[1] + S * 0.01, okI, 0, 4);
      // delicate hull reflection & V-wake on harbour water
      for (let k = 0; k < 4; k++) {
        const ry = by + S * (0.015 + k * 0.018),
          hw = L * (0.38 - k * 0.06);
        seg(Ref, bx - hw, ry, bx + hw, ry, okI, 0, 3);
      }
      seg(Ref, bx - L * 0.44, by + S * 0.005, bx - L * 0.85, by + S * 0.045, okI, 0, 4);
      ST(c, P, ink, lw * 0.82, ga);
      FL(c, Dk, ink, ga * 0.8);
      ST(c, Rig, ink, lw * 0.38, ga * 0.55);
      ST(c, Sm, ink2, lw * 0.62, ga * 0.52);
      ST(c, Ref, ink, lw * 0.52, ga * 0.42);
    }
    // sculpted Statue of Liberty on Bedloe's Island — shifted subtly right so mullions frame her cleanly
    {
      const sx = wx0 + ww * 0.515,
        u = Math.min(S * 1.18, ww * 0.78),
        rise = (1 - sm(a * 1.4 - 0.1)) * u * 0.25,
        by = hz + rise,
        P = new Path2D(),
        Hh = new Path2D(),
        Hd = new Path2D(),
        Ref = new Path2D();
      // Bedloe's Island shoreline & Fort Wood star-wall bastions
      const isl = [
          [sx - u * 0.34, by],
          [sx - u * 0.27, by - u * 0.036],
          [sx + u * 0.27, by - u * 0.036],
          [sx + u * 0.34, by],
        ],
        fort = [
          [sx - u * 0.2, by - u * 0.036],
          [sx - u * 0.18, by - u * 0.095],
          [sx + u * 0.18, by - u * 0.095],
          [sx + u * 0.2, by - u * 0.036],
        ],
        pedBase = [
          [sx - u * 0.098, by - u * 0.095],
          [sx - u * 0.088, by - u * 0.14],
          [sx + u * 0.088, by - u * 0.14],
          [sx + u * 0.098, by - u * 0.095],
        ],
        ped = [
          [sx - u * 0.076, by - u * 0.14],
          [sx - u * 0.062, by - u * 0.375],
          [sx + u * 0.062, by - u * 0.375],
          [sx + u * 0.076, by - u * 0.14],
        ],
        cap = [
          [sx - u * 0.074, by - u * 0.375],
          [sx - u * 0.078, by - u * 0.405],
          [sx + u * 0.078, by - u * 0.405],
          [sx + u * 0.074, by - u * 0.375],
        ];
      // sculpted classical draped figure with contrapposto waist/mantle silhouette
      const b0 = by - u * 0.405,
        robe = [
          [sx - u * 0.068, b0],
          [sx - u * 0.062, b0 - u * 0.11],
          [sx - u * 0.056, b0 - u * 0.23],
          [sx - u * 0.045, b0 - u * 0.335],
          [sx - u * 0.025, b0 - u * 0.355],
          [sx + u * 0.028, b0 - u * 0.36],
          [sx + u * 0.052, b0 - u * 0.28],
          [sx + u * 0.048, b0 - u * 0.19],
          [sx + u * 0.062, b0 - u * 0.08],
          [sx + u * 0.068, b0],
        ],
        arm = [
          [sx - u * 0.04, b0 - u * 0.32],
          [sx - u * 0.068, b0 - u * 0.495],
          [sx - u * 0.046, b0 - u * 0.5],
          [sx - u * 0.016, b0 - u * 0.35],
        ],
        hx = sx - u * 0.002,
        hy = b0 - u * 0.398,
        tab = [
          [sx + u * 0.036, b0 - u * 0.19],
          [sx + u * 0.066, b0 - u * 0.27],
          [sx + u * 0.082, b0 - u * 0.25],
          [sx + u * 0.056, b0 - u * 0.175],
        ];
      c.globalAlpha = ga;
      for (const q of [isl, fort, pedBase, ped, cap, robe, arm, tab]) knock(c, O, shape(q));
      for (const q of [isl, fort, pedBase, ped, cap, robe, arm, tab]) poly(P, q, okI, 1, 3);
      // bastion vertical facets on Fort Wood
      for (const fu of [-0.12, -0.04, 0.04, 0.12])
        seg(P, sx + u * fu, by - u * 0.095, sx + u * (fu * 1.08), by - u * 0.036, okI, 0, 3);
      // neoclassical pedestal recessed gallery arches & rusticated stone bands + right-side shadow hatching
      for (const gf of [-0.038, -0.013, 0.013, 0.038]) {
        const ax = sx + u * gf,
          ay0 = by - u * 0.338;
        P.moveTo(ax - u * 0.007, ay0);
        P.lineTo(ax - u * 0.007, ay0 - u * 0.022);
        P.arc(ax, ay0 - u * 0.022, u * 0.007, PI, 0);
        P.lineTo(ax + u * 0.007, ay0);
      }
      for (let k = 1; k < 4; k++)
        seg(
          P,
          sx - u * 0.068,
          by - u * (0.14 + k * 0.052),
          sx + u * 0.068,
          by - u * (0.14 + k * 0.052),
          okI,
          0,
          4,
        );
      // lit left side, shaded right side of pedestal & fort
      hatch(
        Hh,
        [
          [sx + u * 0.008, by - u * 0.375],
          [sx + u * 0.062, by - u * 0.375],
          [sx + u * 0.076, by - u * 0.14],
          [sx + u * 0.008, by - u * 0.14],
        ],
        PI / 2,
        Math.max(1.5, 1.85 * sc),
        okI,
        4,
      );
      hatch(
        Hh,
        [
          [sx + u * 0.02, by - u * 0.095],
          [sx + u * 0.18, by - u * 0.095],
          [sx + u * 0.2, by - u * 0.036],
          [sx + u * 0.02, by - u * 0.036],
        ],
        0.9,
        Math.max(1.8, 2.2 * sc),
        okI,
        4,
      );
      // flowing diagonal drapery folds across the copper robe
      for (let k = 0; k < 7; k++) {
        const x0 = sx - u * 0.048 + k * u * 0.015,
          y0 = b0 - u * (0.28 - Math.abs(k - 3) * 0.025);
        trace(
          Hd,
          10,
          (t) => [x0 + Math.sin(t * PI) * u * 0.008 + t * u * 0.012, y0 + t * (b0 - y0 - u * 0.01)],
          okI,
          0,
        );
      }
      // diagonal mantle sash
      seg(Hd, sx - u * 0.042, b0 - u * 0.25, sx + u * 0.048, b0 - u * 0.12, okI, 0, 4);
      seg(Hd, sx - u * 0.046, b0 - u * 0.21, sx + u * 0.052, b0 - u * 0.07, okI, 0, 4);
      // head & iconic seven-pointed coronet (tapered spikes)
      P.moveTo(hx + u * 0.021, hy);
      P.arc(hx, hy, u * 0.021, 0, TAU);
      for (let k = 0; k < 7; k++) {
        const an = -PI + 0.18 + (k * (PI - 0.36)) / 6,
          cA = Math.cos(an),
          sA = Math.sin(an),
          pA = -sA,
          nA = cA;
        P.moveTo(hx + cA * u * 0.021 + pA * u * 0.004, hy + sA * u * 0.021 + nA * u * 0.004);
        P.lineTo(hx + cA * u * 0.068, hy + sA * u * 0.064);
        P.lineTo(hx + cA * u * 0.021 - pA * u * 0.004, hy + sA * u * 0.021 - nA * u * 0.004);
      }
      // flanged torch gallery/balcony beneath flame
      const tx = sx - u * 0.054,
        ty = b0 - u * 0.515;
      seg(P, tx - u * 0.022, ty + u * 0.014, tx + u * 0.022, ty + u * 0.014, okI, 0, 3);
      seg(P, tx - u * 0.015, ty + u * 0.022, tx + u * 0.015, ty + u * 0.022, okI, 0, 3);
      // subtle water reflection directly beneath Bedloe's Island
      for (let k = 0; k < 5; k++) {
        const ry = by + S * (0.015 + k * 0.024),
          hw = u * (0.24 - k * 0.036);
        seg(Ref, sx - hw, ry, sx + hw, ry, okI, 0, 3);
      }
      ST(c, Ref, ink, lw * 0.5, ga * 0.36);
      ST(c, Hh, ink, lw * 0.45, ga * 0.78);
      ST(c, Hd, ink, lw * 0.5, ga * 0.88);
      ST(c, P, ink, lw * 0.84, ga);
      // sculpted copper flame in acc with delicate atmospheric halo ring (NO spiky generic rays)
      const fl = u * 0.048 * (1 + 0.1 * Math.sin(p * 5));
      if (okI(tx, ty - fl * 0.4, fl)) {
        // soft warm outer aura disk
        const glow = new Path2D();
        glow.arc(tx, ty - fl * 0.45, fl * 1.45, 0, TAU);
        FL(c, glow, acc2, ga * 0.28);
        c.fillStyle = acc;
        c.globalAlpha = ga;
        c.beginPath();
        c.moveTo(tx, ty - fl * 1.05);
        c.bezierCurveTo(tx + fl * 0.6, ty - fl * 0.42, tx + fl * 0.48, ty + fl * 0.12, tx, ty + fl * 0.12);
        c.bezierCurveTo(tx - fl * 0.48, ty + fl * 0.12, tx - fl * 0.6, ty - fl * 0.42, tx, ty - fl * 1.05);
        c.fill();
        if (paper) {
          c.fillStyle = paper;
          c.globalAlpha = ga * 0.7;
          c.beginPath();
          c.ellipse(tx, ty - fl * 0.22, fl * 0.18, fl * 0.34, -0.1, 0, TAU);
          c.fill();
        }
      }
    }
    // the window: double-molded arch frame, cleanly spaced glazing bars, profiled stone sill & undercut shadow
    {
      const P = new Path2D(),
        Pd = new Path2D(),
        G = new Path2D(),
        Gh = new Path2D(),
        out = winPts(ft),
        mid = winPts(ft * 0.46),
        inn = winPts(0);
      poly(P, out, ok, 1, 5);
      poly(Pd, mid, ok, 1, 5);
      poly(P, inn, ok, 1, 5);
      // vertical & horizontal sash mullions framing Liberty's silhouette in the central pane
      for (const f of [0.3, 0.7]) seg(G, wx0 + ww * f, ay, wx0 + ww * f, wy1, ok, 0, 5);
      for (const f of [0.34, 0.67]) seg(G, wx0, ay + (wy1 - ay) * f, wx1, ay + (wy1 - ay) * f, ok, 0, 5);
      seg(G, wx0, ay, wx1, ay, ok, 0, 5);
      // refined radial fanlight bars stopping at a slightly smaller inner arch so Liberty's flame reads clearly
      const rFan = ar * 0.42;
      for (let k = 1; k < 5; k++) {
        const an = PI + (k * PI) / 5;
        seg(G, cx + Math.cos(an) * rFan, ay + Math.sin(an) * rFan, cx + Math.cos(an) * ar, ay + Math.sin(an) * ar, ok, 0, 5);
      }
      trace(
        G,
        28,
        (t) => {
          const an = PI + t * PI;
          return [cx + Math.cos(an) * rFan, ay + Math.sin(an) * rFan];
        },
        ok,
        0,
      );
      // crisp light bevel edge on sash bars so they feel machined, not blurry
      if (paper) {
        for (const f of [0.3, 0.7])
          seg(Gh, wx0 + ww * f - 0.8 * sc, ay, wx0 + ww * f - 0.8 * sc, wy1, ok, 0, 5);
        for (const f of [0.34, 0.67])
          seg(Gh, wx0, ay + (wy1 - ay) * f - 0.8 * sc, wx1, ay + (wy1 - ay) * f - 0.8 * sc, ok, 0, 5);
      }
      // profiled stone sill with upper slab, lip undercut shadow, and lower apron molding
      const sill = [
        [wx0 - ft * 1.85, wy1 + ft],
        [wx1 + ft * 1.85, wy1 + ft],
        [wx1 + ft * 1.85, wy1 + ft * 1.55],
        [wx1 + ft * 1.45, wy1 + ft * 2.15],
        [wx0 - ft * 1.45, wy1 + ft * 2.15],
        [wx0 - ft * 1.85, wy1 + ft * 1.55],
      ];
      c.globalAlpha = ga;
      knock(c, O, shape(sill));
      poly(P, sill, ok, 1, 5);
      seg(Pd, wx0 - ft * 1.82, wy1 + ft * 1.55, wx1 + ft * 1.82, wy1 + ft * 1.55, ok, 0, 5);
      ST(c, G, ink, Math.max(1.05, 1.95 * sc), ga);
      if (paper) ST(c, Gh, paper, Math.max(0.45, 0.65 * sc), ga * 0.45);
      ST(c, Pd, ink, lw * 0.55, ga * 0.75);
      ST(c, P, ink, lw * 1.15, ga);
    }
    // projected warm amber light pool across floorboards + faint mullion shadow interruptions + boy's cast shadow
    {
      const sh = -S * 0.44,
        y0 = wy1 + ft * 2.25,
        y1 = Math.min(h - 14, wy1 + S * 0.76),
        beam = [
          [wx0, y0],
          [wx1, y0],
          [wx1 + sh, y1],
          [wx0 + sh, y1],
        ],
        Lb = new Path2D(),
        Flb = new Path2D();
      // skip two projected diagonal strips where the window's vertical mullions block the sun
      const inMul = (x, y) => {
        const t = (y - y0) / Math.max(1, y1 - y0);
        for (const f of [0.3, 0.7]) {
          const mx = wx0 + ww * f + sh * t;
          if (Math.abs(x - mx) < ft * 0.34) return true;
        }
        return false;
      };
      // graded amber light lines: denser beneath sill, opening softly into floor air
      for (let t = 0.02; t < 1; ) {
        const y = y0 + (y1 - y0) * t;
        const lx = wx0 + sh * t,
          rx = wx1 + sh * t;
        seg(Lb, lx, y, rx, y, (x, yy, r) => ok(x, yy, r) && !inMul(x, yy), 0, 6);
        t += 0.032 + t * 0.038;
      }
      // faint perspective floorboard seams catching the light
      for (let k = 0; k <= 5; k++) {
        const f = k / 5;
        seg(Flb, wx0 + ww * f, y0, wx0 + ww * f + sh * 1.05, y1, ok, 0, 5);
      }
      ST(c, Flb, ink2, lw * 0.36, ga * 0.28 * sm(a * 1.5 - 0.35));
      ST(c, Lb, acc2, lw * 0.72, ga * 0.76 * sm(a * 1.5 - 0.4));
      // soft cast shadow of the boy stretching back diagonally across the warm amber floor
      const bx0 = wx0 + ww * 0.28,
        shPoly = [
          [bx0 - S * 0.055, y0 + S * 0.01],
          [bx0 + S * 0.055, y0 + S * 0.01],
          [bx0 + sh * 0.56 + S * 0.07, y0 + (y1 - y0) * 0.58],
          [bx0 + sh * 0.56 - S * 0.08, y0 + (y1 - y0) * 0.58],
        ];
      const Bsh = new Path2D();
      hatch(Bsh, shPoly, -0.35, Math.max(2.6, 3.4 * sc), ok, 5);
      ST(c, Bsh, ink, lw * 0.45, ga * 0.34);
    }
    // the young immigrant boy at the sill (1901 Vito), seen from behind: flat cap, coat collar, small hand on the sill
    {
      const bx = wx0 + ww * 0.285,
        by = wy1 + ft * 1.15,
        u = S * 0.36;
      if (ok(bx, by - u * 0.35, u * 0.35)) {
        const coat = new Path2D();
        // slightly angled shoulders leaning toward the Statue, raised right arm resting hand on sill edge
        coat.moveTo(bx - u * 0.24, by);
        coat.quadraticCurveTo(bx - u * 0.25, by - u * 0.28, bx - u * 0.14, by - u * 0.37);
        coat.lineTo(bx - u * 0.06, by - u * 0.4);
        coat.lineTo(bx + u * 0.07, by - u * 0.39);
        coat.quadraticCurveTo(bx + u * 0.2, by - u * 0.33, bx + u * 0.23, by - u * 0.16);
        coat.lineTo(bx + u * 0.25, by);
        coat.closePath();
        // slightly turned head & classic 1901 flat newsboy cap
        coat.moveTo(bx + u * 0.095, by - u * 0.51);
        coat.ellipse(bx + u * 0.015, by - u * 0.51, u * 0.088, u * 0.105, 0.1, 0, TAU);
        coat.moveTo(bx - u * 0.085, by - u * 0.545);
        coat.quadraticCurveTo(bx - u * 0.03, by - u * 0.655, bx + u * 0.105, by - u * 0.61);
        coat.quadraticCurveTo(bx + u * 0.145, by - u * 0.575, bx + u * 0.11, by - u * 0.545);
        coat.closePath();
        FL(c, coat, ink, ga);
        // tiny silhouette of boy's right hand resting on the sill edge facing the glass
        const hand = new Path2D();
        hand.ellipse(bx + u * 0.26, by - u * 0.03, u * 0.042, u * 0.025, -0.2, 0, TAU);
        FL(c, hand, ink, ga);
        // subtle warm amber rim edge along shoulder & cap catching the harbor window light
        const Rim = new Path2D();
        seg(Rim, bx + u * 0.07, by - u * 0.39, bx + u * 0.2, by - u * 0.29, ok, 0, 3);
        seg(Rim, bx + u * 0.05, by - u * 0.625, bx + u * 0.125, by - u * 0.56, ok, 0, 3);
        ST(c, Rim, acc2, lw * 0.8, ga * 0.8);
      }
    }
    c.restore();
    c.globalAlpha = 1;
  }
  /* 1917: the Feast of San Rocco down East 6th Street: tenements, fire escapes, the saint's effigy pinned with bills, fireworks over the roofs */

  /* Lake Tahoe as winter comes: the empty chair on the shore, the boathouse on its pilings, the little fishing boat out on the grey water */

  K.register('godfather2', { id: 'ellis', label: 'Ellis Island window', draw: gfEllis });

  /* =================== DUNE: PART TWO =================== */
  /* the first ride: a thumper on a far dune, the worm's ridged back arching out under Canopus, hooks prising up a plate, the rider on the ropes */
  function duneRide(c, O) {
    const { h, S, p, a, cy, ok, ink, ink2, acc, acc2, paper, sc, i } = O;
    if (a < 0.01) return;
    const { xl, xr, W } = stage(O),
      ga = sm(a * 1.6),
      lw = Math.max(0.55, 0.75 * sc),
      d = p - i,
      hz = cy - S * 0.48;
    c.save();
    c.lineCap = 'butt';
    // Canopus, low and enormous: graded line density opening toward the hot horizon haze
    {
      const sx = xr - W * 0.24,
        sy = hz - S * 0.4,
        sr = S * 0.37,
        P = new Path2D(),
        P2 = new Path2D();
      let y = sy - sr + 2;
      while (y < Math.min(sy + sr, hz)) {
        const t = (y - (sy - sr)) / (2 * sr);
        const ch = Math.sqrt(Math.max(0, sr * sr - (y - sy) ** 2));
        seg(t < 0.55 ? P : P2, sx - ch, y, sx + ch, y, ok, 0, 8);
        y += Math.max(2.1, (2.2 + t * 1.8) * sc);
      }
      ST(c, P, acc, lw * 0.75, ga * 0.85);
      ST(c, P2, acc2, lw * 0.65, ga * 0.68);
      const Cc = new Path2D();
      trace(
        Cc,
        64,
        (t) => {
          const an = PI + t * PI * 1.02;
          const yy = sy + Math.sin(an) * sr;
          return yy < hz ? [sx + Math.cos(an) * sr, yy] : null;
        },
        ok,
        0,
      );
      ST(c, Cc, acc, lw * 1.05, ga * 0.95);
      // delicate horizon shimmer echo beneath Canopus
      const Hm = new Path2D();
      for (let k = 0; k < 3; k++) {
        const hy = hz + S * (0.02 + k * 0.024),
          hw = sr * (0.62 - k * 0.16);
        seg(Hm, sx - hw, hy, sx + hw, hy, ok, 0, 5);
      }
      ST(c, Hm, acc2, lw * 0.55, ga * 0.42);
    }
    // the dune sea: sweeping S-curve knife-edge crests with clean clipped lee-face shadow hatching (no floating stepped blocks)
    const ys = Math.min(h - S * 0.32, cy + S * 0.66);
    const dunes = [
      [hz, 0.085, 0.46, 1, 0.56],
      [hz + S * 0.22, 0.125, 0.68, 2, 0.78],
      [hz + S * 0.49, 0.155, 0.92, 3, 1.0],
    ];
    for (const [y0, amp, f, k, al] of dunes) {
      const P = new Path2D(),
        Hh = new Path2D(),
        x0 = xl - S * 0.6,
        x1 = xr + S * 0.05,
        n = 90,
        pts = [];
      for (let m = 0; m <= n; m++) {
        const t = m / n,
          x = x0 + (x1 - x0) * t,
          ph = t * f * 6.8 + k * 2.3 + d * 0.22,
          u = (((ph / TAU) % 1) + 1) % 1,
          saw = u < 0.72 ? Math.sin(((u / 0.72) * PI) / 2) : Math.cos((((u - 0.72) / 0.28) * PI) / 2);
        pts.push([x, y0 - S * amp * (saw * 0.86 + 0.14 * Math.sin(t * 10 + k))]);
      }
      const body = [...pts, [x1, ys + S * 0.3], [x0, ys + S * 0.3]];
      c.globalAlpha = ga;
      knock(c, O, shape(body));
      poly(P, pts, ok, 0, 4);
      // group contiguous descending lee-slope runs into clean smooth polygons anchored inside the dune silhouette
      let runStart = -1;
      for (let m = 0; m <= n; m++) {
        const desc = m < n && pts[m + 1][1] > pts[m][1] + 0.15;
        if (desc && runStart < 0) runStart = m;
        if (!desc && runStart >= 0) {
          if (m - runStart >= 2) {
            const crest = pts.slice(runStart, m + 1);
            const drop = S * amp * 1.15;
            const lowEdge = [];
            for (let j = m; j >= runStart; j--) {
              const t = (j - runStart) / (m - runStart);
              const env = Math.sin(t * PI * 0.92 + 0.08);
              lowEdge.push([pts[j][0] + S * 0.02 * (1 - t), pts[j][1] + drop * (0.28 + 0.72 * env)]);
            }
            const leePoly = [...crest, ...lowEdge];
            hatch(Hh, leePoly, -0.18, Math.max(2.2, 2.7 * sc), ok, 5);
            // crisp wind-carved knife ridge edge highlight on crest
          }
          runStart = -1;
        }
      }
      ST(c, Hh, ink, lw * 0.44, ga * 0.65 * al);
      ST(c, P, ink, lw * (0.72 + al * 0.25), ga * al);
    }
    // the thumper on the left dune crest: anchored spike tripod, drum piston hammer, cast shadow & seismic pulse rings
    {
      const tx = xl + W * 0.12,
        ty = hz + S * 0.2,
        P = new Path2D(),
        Sh = new Path2D();
      // anchor spike & side tripod braces grounded into the crest
      seg(P, tx, ty + S * 0.008, tx, ty - S * 0.145, ok, 0, 3);
      seg(P, tx - S * 0.026, ty + S * 0.005, tx, ty - S * 0.075, ok, 0, 3);
      seg(P, tx + S * 0.026, ty + S * 0.005, tx, ty - S * 0.075, ok, 0, 3);
      // mechanical drum collar & hammer cap
      P.moveTo(tx - S * 0.017, ty - S * 0.145);
      P.lineTo(tx + S * 0.017, ty - S * 0.145);
      P.lineTo(tx + S * 0.013, ty - S * 0.186);
      P.lineTo(tx - S * 0.013, ty - S * 0.186);
      P.closePath();
      seg(P, tx - S * 0.01, ty - S * 0.11, tx + S * 0.01, ty - S * 0.11, ok, 0, 2);
      // cast shadow leaning left away from Canopus
      seg(Sh, tx, ty, tx - S * 0.11, ty + S * 0.028, ok, 0, 3);
      ST(c, Sh, ink, lw * 0.9, ga * 0.35);
      ST(c, P, ink, lw * 1.05, ga);
      // small warm spot echo on the active piston top
      const dot = new Path2D();
      dot.arc(tx, ty - S * 0.166, S * 0.009, 0, TAU);
      FL(c, dot, acc, ga * 0.9);
      const Pu = new Path2D();
      for (let k = 0; k < 3; k++) {
        const ph = (p * 1.6 + k / 3) % 1,
          r = S * (0.045 + ph * 0.28);
        trace(
          Pu,
          30,
          (t) => {
            const an = PI * (1 + t);
            return [tx + Math.cos(an) * r, ty + Math.sin(an) * r * 0.26];
          },
          ok,
          0,
        );
      }
      ST(c, Pu, acc, lw * 0.72, ga * 0.68);
    }
    // Shai-Hulud: colossal muscular arched worm with cylindrical perspective ring-plates & deep shadowed belly
    const xa = xl - S * 0.06,
      xb = xr - W * 0.01,
      Hm = S * 0.8 * (0.3 + 0.7 * sm(a * 1.3)),
      rBase = S * 0.285;
    const radAt = (t) => rBase * (0.86 + 0.18 * Math.sin(PI * t));
    const sp = (t) => [
        xa + (xb - xa) * t,
        ys + rBase * 0.56 - Hm * Math.pow(Math.sin(PI * t), 1.25) * (1.16 - 0.36 * t),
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
          [nx, ny] = nrm(t),
          rr = radAt(t);
        return [x + nx * rr, y + ny * rr];
      },
      bot = (t) => {
        const [x, y] = sp(t),
          [nx, ny] = nrm(t),
          rr = radAt(t);
        return [x - nx * rr, y - ny * rr];
      };
    {
      const N = 80,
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
        RgS = new Path2D(),
        Fl = new Path2D(),
        Hh = new Path2D(),
        nR = 28,
        ph = (p * 0.35) % 1;
      // overlapping curved armor ring-plates (annuli) with dark bevelled lip edges
      for (let k = 0; k < nR; k++) {
        const t = (k + ph) / nR,
          rr = radAt(t),
          a2 = top(t),
          b2 = bot(t),
          [nx, ny] = nrm(t),
          tg = [-ny, nx];
        // primary overlapping armor plate seam
        trace(
          Rg,
          16,
          (u) => {
            const x = a2[0] + (b2[0] - a2[0]) * u + tg[0] * rr * 0.24 * Math.sin(u * PI),
              y = a2[1] + (b2[1] - a2[1]) * u + tg[1] * rr * 0.24 * Math.sin(u * PI);
            return y < ys - 1 ? [x, y] : null;
          },
          ok,
          0,
        );
        // bevelled plate shadow lip tucked just behind seam
        trace(
          RgS,
          14,
          (u) => {
            const x = a2[0] + (b2[0] - a2[0]) * u + tg[0] * rr * (0.24 * Math.sin(u * PI) - 0.055),
              y = a2[1] + (b2[1] - a2[1]) * u + tg[1] * rr * (0.24 * Math.sin(u * PI) - 0.055);
            return y < ys - 1 && u > 0.06 ? [x, y] : null;
          },
          ok,
          0,
        );
      }
      // longitudinal chitinous fluting following true cylindrical cosine foreshortening (dense in belly shadow)
      for (let j = 1; j <= 10; j++) {
        const ang = (j / 11) * PI * 0.92;
        const f = 0.5 - 0.5 * Math.cos(ang);
        if (f < 0.26) continue; // keep upper sunlit ridge stark and luminous
        trace(
          f > 0.62 ? Hh : Fl,
          120,
          (t) => {
            const a2 = top(t),
              b2 = bot(t),
              x = a2[0] + (b2[0] - a2[0]) * f,
              y = a2[1] + (b2[1] - a2[1]) * f;
            return y < ys - 1 && (t * nR + 0.1) % 1 < 0.82 ? [x, y] : null;
          },
          ok,
          0,
        );
      }
      // diagonal cross-hatch darkening along the deep underside belly and right-side diving flank
      const bellyPts = [...T.map((q, k) => {
        const b = B[k];
        return [q[0] + (b[0] - q[0]) * 0.54, q[1] + (b[1] - q[1]) * 0.54];
      }), ...B.slice().reverse()];
      hatch(
        Hh,
        bellyPts,
        0.52,
        Math.max(2.2, 2.7 * sc),
        (x, y, r) => ok(x, y, r) && y < ys - 1,
        5,
      );
      // assertive outer dorsal contour
      poly(P, T, (x, y, r) => ok(x, y, r) && y < ys, 0, 4);
      ST(c, Fl, ink, lw * 0.42, ga * 0.55);
      ST(c, Hh, ink, lw * 0.48, ga * 0.78);
      ST(c, RgS, ink, lw * 0.5, ga * 0.68);
      ST(c, Rg, ink, lw * 0.82, ga * 0.94);
      ST(c, P, ink, lw * 1.45, ga);
    }
    // foreground sand heaved into wind-rippled mounds where Shai-Hulud breaches and dives
    {
      const x0 = xl - S * 0.6,
        x1 = xr + S * 0.05,
        ex = [top(0.08)[0], top(0.93)[0]],
        sf = (x) =>
          ys -
          S * 0.075 * ex.reduce((m, e) => m + Math.exp(-(((x - e) / (rBase * 1.55)) ** 2)), 0) +
          S * 0.012 * Math.sin(x / (S * 0.21)),
        pts = [];
      for (let k = 0; k <= 84; k++) {
        const x = x0 + ((x1 - x0) * k) / 84;
        pts.push([x, sf(x)]);
      }
      c.globalAlpha = ga;
      knock(c, O, shape([...pts, [x1, h], [x0, h]]));
      const P = new Path2D(),
        Rp = new Path2D(),
        Sh = new Path2D();
      poly(P, pts, ok, 0, 4);
      // crisp dark contact shadow where the colossal arch breaks the sand
      seg(Sh, ex[0] - rBase * 0.45, sf(ex[0]) + S * 0.012, ex[0] + rBase * 1.25, sf(ex[0] + rBase * 0.8) + S * 0.016, ok, 0, 4);
      seg(Sh, ex[1] - rBase * 1.25, sf(ex[1] - rBase * 0.8) + S * 0.016, ex[1] + rBase * 0.45, sf(ex[1]) + S * 0.012, ok, 0, 4);
      // sweeping aeolian wind-ripples across the foreground dune
      for (let j = 1; j < 7; j++) {
        const yo = S * (0.036 * j + 0.0085 * j * j);
        trace(
          Rp,
          64,
          (t) => {
            const x = x0 + (x1 - x0) * t,
              y = sf(x) + yo + S * 0.011 * Math.sin(t * 18 + j * 0.8);
            return y < h - 16 && (t * 8 + j * 0.37) % 1 < 0.72 ? [x, y] : null;
          },
          ok,
          0,
        );
      }
      ST(c, Sh, ink, lw * 1.1, ga * 0.52);
      ST(c, P, ink, lw * 1.2, ga);
      ST(c, Rp, ink, lw * 0.48, ga * 0.6);
    }
    // cascading sand curtains pouring off its flanks & dynamic breaching plumes (replacing polka dots)
    {
      const Cur = new Path2D(),
        D = new Path2D();
      // sleek streaming sand ribbons slipping backward off the upper arched ring-plates
      for (let k = 0; k < 42; k++) {
        const t = 0.14 + R(k, 750) * 0.72,
          q = top(t),
          len = S * (0.08 + R(k, 751) * 0.22),
          fall = (p * 1.2 + R(k, 752)) % 1,
          y0 = q[1] + fall * Math.min(S * 0.14, (ys - q[1]) * 0.45),
          x0 = q[0] + (R(k, 753) - 0.5) * rBase * 0.25 - fall * S * 0.04;
        if (y0 + len < ys) {
          trace(
            Cur,
            6,
            (u) => [x0 - u * S * 0.045, y0 + u * len],
            ok,
            0,
          );
        }
      }
      // dynamic arched plumes / rooster-tails exploding at breach (left) and dive (right)
      for (const [tt, dir] of [
        [0.08, -1],
        [0.93, 1],
      ]) {
        const ex = top(tt)[0];
        for (let k = 0; k < 10; k++) {
          const sp2 = 0.15 + R(k + tt * 100, 754) * 0.9,
            rad = S * (0.09 + R(k + tt * 100, 755) * 0.22);
          trace(
            Cur,
            8,
            (u) => [
              ex + dir * u * rad * Math.cos(sp2 * 0.7),
              ys - S * 0.04 - Math.sin(u * PI * 0.85) * rad * 0.65 * sp2,
            ],
            ok,
            0,
          );
        }
        // restrained fine sand flecks right around the spray tips
        for (let k = 0; k < 24; k++) {
          const an = -PI / 2 + dir * (0.2 + R(k + tt * 50, 756) * 1.05),
            r0 = S * (0.06 + R(k + tt * 50, 757) * 0.28),
            x = ex + Math.cos(an) * r0,
            y = ys - S * 0.045 - Math.abs(Math.sin(an)) * r0 * 0.75,
            r = (0.5 + R(k, 758) * 0.55) * sc;
          if (ok(x, y, r)) {
            D.moveTo(x + r, y);
            D.arc(x, y, r, 0, TAU);
          }
        }
      }
      ST(c, Cur, ink2, lw * 0.52, ga * 0.62);
      FL(c, D, ink2, ga * 0.78);
    }
    // two curved maker hooks prising up a plate edge right ahead of the rider; taut ropes; heroic Fremen silhouette
    {
      const th = 0.41,
        a2 = top(th),
        b2 = bot(th),
        rr = radAt(th),
        [nx, ny] = nrm(th),
        tg = [-ny, nx],
        lift = rr * 0.21 * sm(a * 1.8 - 0.6),
        P = new Path2D();
      const E = (u) => [a2[0] + (b2[0] - a2[0]) * u, a2[1] + (b2[1] - a2[1]) * u],
        cur = [],
        lip = [];
      for (let k = 0; k <= 10; k++) {
        const u = (k / 10) * 0.44,
          q = E(u),
          bo = rr * 0.24 * Math.sin(u * PI);
        cur.push([q[0] + tg[0] * bo, q[1] + tg[1] * bo]);
        lip.push([
          q[0] + tg[0] * (bo + lift * (1 - u * 1.15)),
          q[1] + tg[1] * (bo + lift * (1 - u * 1.15)) - lift * 0.36 * (1 - u * 1.9),
        ]);
      }
      if (lift > 1) {
        const vent = [...cur, ...lip.slice().reverse()];
        FL(c, shape(vent), acc, ga);
        // crisp lifted armor bevel edge shadowing the exposed crimson inner flesh
        poly(P, lip, ok, 0, 3);
      }
      const rd = top(0.515),
        u = S * 0.3;
      // rider leaning sharply back bracing against the massive pull
      const hip = [rd[0] + u * 0.06, rd[1] - u * 0.32],
        sh = [rd[0] + u * 0.14, rd[1] - u * 0.64],
        hands = [rd[0] - u * 0.17, rd[1] - u * 0.56];
      const hooks = [lip[1], lip[5]].map((q) => [q[0], q[1]]);
      const hookTops = [];
      for (const [hx, hy] of hooks) {
        const t2 = [hx - S * 0.055, hy - S * 0.21];
        hookTops.push(t2);
        // angled steel maker hook shaft + curved gripping barb wedged beneath lifted plate
        seg(P, hx, hy, t2[0], t2[1], ok, 0, 3);
        trace(
          P,
          8,
          (t) => {
            const an = PI * 0.42 + t * PI * 1.15;
            return [hx + S * 0.012 + Math.cos(an) * S * 0.019, hy + S * 0.01 + Math.sin(an) * S * 0.019];
          },
          ok,
          0,
        );
      }
      ST(c, P, ink, lw * 1.25, ga);
      // taut strained braided tether ropes snapping straight from hook handles into rider's gloved hands
      const Rp = new Path2D();
      for (const t2 of hookTops) {
        seg(Rp, t2[0], t2[1], hands[0], hands[1], ok, 0, 3);
      }
      ST(c, Rp, ink, lw * 0.85, ga * 0.95);
      // subtle sunlit metallic acc echo on hook tips
      const Hg = new Path2D();
      for (const t2 of hookTops) seg(Hg, t2[0], t2[1], t2[0] + 1.5 * sc, t2[1] + 4 * sc, ok, 0, 2);
      ST(c, Hg, acc, lw * 0.72, ga * 0.8);
      if (ok(rd[0], rd[1] - u * 0.48, u * 0.55)) {
        // dramatic billowing desert cloak/scarf whipping back with crisp angular folds
        const fl = Math.sin(p * 3) * u * 0.04;
        const cloak = new Path2D();
        cloak.moveTo(sh[0] - u * 0.02, sh[1] - u * 0.02);
        cloak.quadraticCurveTo(sh[0] + u * 0.3, sh[1] - u * 0.04 + fl, sh[0] + u * 0.66, sh[1] + u * 0.11 + fl);
        cloak.lineTo(sh[0] + u * 0.46, sh[1] + u * 0.16 + fl * 0.7);
        cloak.lineTo(sh[0] + u * 0.54, sh[1] + u * 0.25 + fl * 0.8);
        cloak.quadraticCurveTo(sh[0] + u * 0.22, sh[1] + u * 0.34, hip[0] + u * 0.02, hip[1] + u * 0.06);
        cloak.closePath();
        FL(c, cloak, ink, ga);
        // subtle backlit paper/acc2 edge line defining scarf folds
        if (paper) {
          const cf = new Path2D();
          trace(cf, 8, (t) => [sh[0] + u * 0.06 + t * u * 0.44, sh[1] + u * 0.06 + t * u * 0.09 + fl * t], ok, 0);
          ST(c, cf, paper, lw * 0.48, ga * 0.45);
        }
        // warm Canopus rim edge along top of scarf
        const sRim = new Path2D();
        trace(
          sRim,
          10,
          (t) => [sh[0] - u * 0.02 + t * u * 0.66, sh[1] - u * 0.03 + t * t * u * 0.14 + fl * t],
          ok,
          0,
        );
        ST(c, sRim, acc, lw * 0.7, ga * 0.72);
        // braced Fremen body leaning powerfully back against the worm's forward surge
        c.save();
        c.strokeStyle = ink;
        c.fillStyle = ink;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.globalAlpha = ga;
        // front & back braced legs planted firmly on the worm's dorsal ridge
        c.lineWidth = Math.max(1.8, u * 0.088);
        c.beginPath();
        c.moveTo(rd[0] - u * 0.11, rd[1] + rBase * 0.04);
        c.lineTo(rd[0] - u * 0.03, rd[1] - u * 0.16);
        c.lineTo(hip[0], hip[1]);
        c.moveTo(rd[0] + u * 0.12, rd[1] + rBase * 0.06);
        c.lineTo(rd[0] + u * 0.08, rd[1] - u * 0.14);
        c.lineTo(hip[0], hip[1]);
        c.stroke();
        // angled torso
        c.beginPath();
        c.moveTo(hip[0] - u * 0.055, hip[1]);
        c.lineTo(sh[0] - u * 0.08, sh[1]);
        c.lineTo(sh[0] + u * 0.075, sh[1] + u * 0.02);
        c.lineTo(hip[0] + u * 0.065, hip[1]);
        c.closePath();
        c.fill();
        // taut outstretched arms gripping both tether ropes
        c.lineWidth = Math.max(1.4, u * 0.065);
        c.beginPath();
        c.moveTo(sh[0] - u * 0.06, sh[1] + u * 0.03);
        c.lineTo(hands[0], hands[1]);
        c.moveTo(sh[0] + u * 0.02, sh[1] + u * 0.04);
        c.lineTo(hands[0] + u * 0.04, hands[1] + u * 0.04);
        c.stroke();
        // hooded stillsuit head silhouette turned forward into the wind
        c.beginPath();
        c.ellipse(sh[0] - u * 0.015, sh[1] - u * 0.095, u * 0.066, u * 0.076, -0.25, 0, TAU);
        c.fill();
        c.restore();
      }
    }
    c.restore();
    c.globalAlpha = 1;
  }
  /* Giedi Prime: the colour bled out under a white sun, inky anti-fireworks blooming like jellyfish over the triangular coliseum */

  K.register('dune2', { id: 'ride', label: 'The first ride', draw: duneRide });

  /* =================== SPIDER-MAN: INTO THE SPIDER-VERSE =================== */
  /* shared: sculpted generic diving silhouette (no costume, no likeness), soaring headfirst along ang */
  function diver(c, x, y, s, ang, col, al, koPaper = null) {
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    const buildBody = () => {
      const P = new Path2D();
      // tucked arching torso (loose wind-whipped silhouette, strictly generic)
      P.moveTo(-0.085 * s, -0.26 * s);
      P.quadraticCurveTo(0.02 * s, -0.31 * s, 0.095 * s, -0.24 * s);
      P.lineTo(0.078 * s, 0.02 * s);
      P.lineTo(0.042 * s, 0.1 * s);
      P.lineTo(-0.055 * s, 0.09 * s);
      P.lineTo(-0.088 * s, -0.02 * s);
      P.closePath();
      // head tilted forward toward destination
      P.moveTo(0.082 * s, -0.39 * s);
      P.arc(0.004 * s, -0.39 * s, 0.078 * s, 0, TAU);
      return P;
    };
    const drawLimbs = (lwMul, strokeCol, alpha) => {
      c.strokeStyle = strokeCol;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.lineWidth = Math.max(1.2, s * lwMul);
      c.globalAlpha = alpha;
      c.beginPath();
      // arms flung dynamically wide in breathless leap-of-faith suspension
      c.moveTo(-0.075 * s, -0.21 * s);
      c.lineTo(-0.27 * s, -0.34 * s);
      c.lineTo(-0.41 * s, -0.21 * s);
      c.moveTo(0.078 * s, -0.21 * s);
      c.lineTo(0.28 * s, -0.33 * s);
      c.lineTo(0.41 * s, -0.18 * s);
      // one knee tucked sharply upward, opposite leg extended back dynamically
      c.moveTo(-0.038 * s, 0.08 * s);
      c.lineTo(-0.18 * s, 0.25 * s);
      c.lineTo(-0.08 * s, 0.43 * s);
      c.moveTo(0.032 * s, 0.08 * s);
      c.lineTo(0.14 * s, 0.34 * s);
      c.lineTo(0.06 * s, 0.51 * s);
      c.stroke();
    };
    const body = buildBody();
    if (koPaper) {
      drawLimbs(0.115, koPaper, al * 0.92);
      c.strokeStyle = koPaper;
      c.lineWidth = Math.max(2, s * 0.06);
      c.globalAlpha = al * 0.92;
      c.stroke(body);
    }
    drawLimbs(0.072, col, al);
    FL(c, body, col, al);
    c.restore();
  }
  /* offset-press copy: stroke a path again, shifted, in another plate colour */
  const plate = (c, P, dx, dy, col, lw, al) => {
    c.save();
    c.translate(dx, dy);
    ST(c, P, col, lw, al);
    c.restore();
  };

  /* the leap of faith: the camera turned 180 degrees, so the fall reads as rising. A ring of 3D leaning skyscrapers
   plunges toward the glowing street grid at the top of the frame, window light in crisp Ben-Day halftone rhythms,
   shadowed side walls in deep line hatch; the small sculpted figure climbs the page in chromatic echoes; the page
   is sliced into splash-page comic panels and printed slightly out of register */
  function svLeap(c, O) {
    const { h, S, p, a, cy, ok, ink, ink2, acc, acc2, paper, sc, i } = O;
    if (a < 0.01) return;
    const { xl, xr, W, xc } = stage(O),
      ga = sm(a * 1.6),
      lw = Math.max(0.55, 0.75 * sc),
      d = p - i;
    const top = Math.max(14, cy - S * 1.2),
      bot = Math.min(h - 14, cy + S * 1.05),
      Hh = bot - top,
      vx = xc + W * 0.04 + d * S * 0.05,
      vy = top + Hh * 0.068;
    // panel gutters (two crisp angled diagonals); nothing inside them except border edges
    const gut = [
        [0.37, 0.08],
        [0.71, -0.1],
      ],
      gw = Math.max(5.5, 7 * sc);
    const gx = (k, y) => xl + W * gut[k][0] + (y - cy) * gut[k][1];
    const inG = (x, y, m = 0) => {
      for (let k = 0; k < 2; k++) if (Math.abs(x - gx(k, y)) < gw + m) return true;
      return false;
    };
    const inB = (x, y, m = 0) =>
      x - m > xl + 1.5 && x + m < xr - 1.5 && y - m > top + 1.5 && y + m < bot - 1.5;
    const ok2 = (x, y, r = 0) => inB(x, y, r) && !inG(x, y, r * 0.6) && ok(x, y, r);
    const grow = sm(a * 1.5),
      rot = d * 0.045;
    const Ed = new Path2D(),
      EdD = new Path2D(),
      Hc = new Path2D(),
      Sh = new Path2D(),
      Dt = new Path2D(),
      Lt = new Path2D(),
      Lt2 = new Path2D();
    // 7 plunging 3D skyscrapers: each has a curtain-wall facade AND a shaded receding canyon side wall
    const N = 7;
    for (let k = 0; k < N; k++) {
      const th = PI / 2 + rot + (k - (N - 1) / 2) * 0.35 + (R(k, 811) - 0.5) * 0.04,
        dl = 0.085 + R(k, 812) * 0.036,
        sideDir = k < (N - 1) / 2 ? -1 : 1,
        sideW = dl * (0.42 + R(k, 814) * 0.16),
        r0 = Hh * 0.088,
        r1 = Hh * (1.14 + R(k, 813) * 0.28) * (0.3 + 0.7 * grow);
      const P = (r, t) => [vx + Math.cos(th + t * dl) * r, vy + Math.sin(th + t * dl) * r];
      const Ps = (r, u) => [
        vx + Math.cos(th + sideDir * (dl + u * sideW)) * r,
        vy + Math.sin(th + sideDir * (dl + u * sideW)) * r,
      ];
      const A = P(r0, -1),
        B = P(r1, -1),
        C = P(r1, 1),
        D = P(r0, 1);
      // outer vertical corners of the front curtain wall
      seg(Ed, A[0], A[1], B[0], B[1], ok2, 0, 10);
      seg(Ed, D[0], D[1], C[0], C[1], ok2, 0, 10);
      // far receding edge of the 3D shaded side wall
      const S0 = Ps(r0, 1),
        S1 = Ps(r1, 1);
      seg(EdD, S0[0], S0[1], S1[0], S1[1], ok2, 0, 10);
      // dense parallel shadow lines plunging along the side wall face
      for (let j = 1; j <= 5; j++) {
        const u = j / 6;
        const sa = Ps(r0 * 1.05, u),
          sb = Ps(r1, u);
        seg(Sh, sa[0], sa[1], sb[0], sb[1], ok2, 0, 8);
      }
      // foreshortened floor spandrels, ordered window light rhythm, and subtle side-wall floor ticks
      for (let r = r0 * 1.12, m = 0; r < r1; r *= 1.095, m++) {
        const A1 = P(r, -1),
          B1 = P(r, 1),
          E1 = Ps(r, 1);
        seg(Ed, A1[0], A1[1], B1[0], B1[1], ok2, 0, 4);
        seg(Sh, sideDir < 0 ? A1[0] : B1[0], sideDir < 0 ? A1[1] : B1[1], E1[0], E1[1], ok2, 0, 3);
        const depthT = (r - r0) / Math.max(1, r1 - r0);
        for (let n = 0; n < 4; n++) {
          const rv = R(m * 7 + n * 13 + k * 41, 816);
          if (rv > 0.36) continue;
          const [x, y] = P(r * 1.046, -0.72 + n * 0.48),
            s = Math.max(0.55, (0.45 + 0.55 * depthT) * 2.7 * sc);
          if (ok2(x, y, s + 0.8)) {
            const rv2 = R(m + n * 5 + k * 17, 817);
            const Q = rv2 < 0.14 ? Lt : rv2 < 0.32 ? Lt2 : Dt;
            Q.moveTo(x + s, y);
            Q.arc(x, y, s, 0, TAU);
          }
        }
      }
      // crisp architectural vertical mullions across curtain-wall front
      for (const t of [-0.5, 0, 0.5]) {
        const a1 = P(r0 * 1.12, t),
          b1 = P(r1, t);
        seg(Hc, a1[0], a1[1], b1[0], b1[1], ok2, 0, 8);
      }
    }
    // dizzying overhead street canyon grid at the vanishing point (top center)
    {
      const g = sm(a * 2 - 0.35),
        Gr = new Path2D();
      // faint converging avenue grid lines diving into the glow
      for (let m = -3; m <= 3; m++) {
        seg(Gr, vx + m * Hh * 0.012, vy - Hh * 0.05, vx + m * Hh * 0.048, vy + Hh * 0.085, ok2, 0, 3);
      }
      for (let m = 0; m < 4; m++) {
        const yy = vy - Hh * 0.02 + m * Hh * 0.022;
        seg(Gr, vx - Hh * 0.055, yy, vx + Hh * 0.055, yy, ok2, 0, 3);
      }
      ST(c, Gr, ink2, lw * 0.45, ga * 0.45 * g);
      // distant glowing street lamps & tiny car headlight specks
      for (let m = 0; m < 30; m++) {
        const an = R(m, 818) * TAU,
          rr = Hh * 0.072 * Math.sqrt(R(m, 819)),
          x = vx + Math.cos(an) * rr,
          y = vy + Math.sin(an) * rr * 0.65,
          s = (0.5 + R(m, 820) * 0.85) * sc * g;
        if (s > 0.2 && ok2(x, y, s)) {
          const Q = m % 3 == 0 ? Lt2 : Lt;
          Q.moveTo(x + s, y);
          Q.arc(x, y, s, 0, TAU);
        }
      }
    }
    c.save();
    // clip all towers, offset plates, and dots strictly inside the splash-page border
    c.beginPath();
    c.rect(xl + 0.5, top + 0.5, xr - xl - 1, bot - top - 1);
    c.clip();
    c.lineCap = 'round';
    plate(c, Ed, 2.2 * sc + d * S * 0.014, 1.15 * sc, acc2, lw * 0.88, ga * 0.58);
    ST(c, Sh, ink, lw * 0.52, ga * 0.65);
    ST(c, Hc, ink, lw * 0.42, ga * 0.46);
    ST(c, EdD, ink, lw * 0.72, ga * 0.8);
    ST(c, Ed, ink, lw * 1.05, ga);
    FL(c, Dt, ink, ga * 0.84);
    FL(c, Lt2, acc2, ga * 0.88);
    FL(c, Lt, acc, ga * 0.95);
    // radial comic speed lines streaming straight toward the glowing vanishing street
    const Sp = new Path2D();
    for (let m = 0; m < 18; m++) {
      const an = PI * 0.18 + (m / 17) * PI * 0.64;
      const rA = Hh * (0.24 + R(m, 823) * 0.28),
        rB = rA + Hh * (0.18 + R(m, 824) * 0.24);
      const x1 = vx + Math.cos(an) * rA,
        y1 = vy + Math.sin(an) * rA,
        x2 = vx + Math.cos(an) * rB,
        y2 = vy + Math.sin(an) * rB;
      // keep central diver halo clean and uncluttered
      if (Math.hypot((x1 + x2) * 0.5 - (vx + Hh * 0.02), (y1 + y2) * 0.5 - (vy + Hh * 0.52)) < S * 0.28)
        continue;
      seg(Sp, x1, y1, x2, y2, ok2, 0, 4);
    }
    ST(c, Sp, ink, lw * 0.56, ga * 0.58);
    // the sculpted figure, soaring headfirst toward the street; stepped chromatic echoes trail behind
    {
      const s = S * 0.36,
        fx = vx + Hh * 0.02;
      let fy = vy + Hh * (0.6 - 0.09 * sm(a * 1.4)) - d * S * 0.1;
      for (let m = 0; m < 8 && !ok(fx, fy, s * 0.55); m++) fy += s * 0.45;
      const ang = 0.1 + d * 0.07;
      for (let e = 3; e >= 1; e--) {
        diver(
          c,
          fx - e * s * 0.06,
          fy + e * s * 0.32,
          s * (1 - e * 0.04),
          ang - e * 0.055,
          e == 1 ? acc : acc2,
          ga * (0.58 - e * 0.14),
        );
      }
      if (ok(fx, fy, s * 0.5)) {
        diver(c, fx, fy, s, ang, ink, ga, paper);
      }
    }
    c.restore();
    // razor-sharp outer splash-page comic border and angled gutter divider lines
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
            (x, y, r) => x >= xl && x <= xr && y >= top && y <= bot && ok(x, y, r),
            0,
            10,
          );
        }
      c.save();
      c.lineJoin = 'miter';
      ST(c, Bd, ink, lw * 1.45, ga);
      c.restore();
    }
    c.globalAlpha = 1;
  }

  /* Brooklyn, printed: a row of brownstones with stoops and cornices, a water tank on the roof, a lamppost with
   stickers, shaded in Ben-Day dots and hatch; the colour plates slide into register as the entry arrives */

  /* the Super-Collider: a ring tunnel of gold and chrome segments seen down its axis, the beam line on the floor,
   a burst of dots at the far end; bands of the picture slip sideways into other dimensions in the accent plates */

  K.register('spiderverse', { id: 'leap', label: 'Leap of faith', draw: svLeap });

})();
