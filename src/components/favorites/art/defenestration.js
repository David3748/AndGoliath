import * as K from '../pen.js';

/* Defenestration, second pass: the two Defenestrations of Prague, drawn from the record.
   castle   - 23 May 1618: the Ludwig Wing of the Old Royal Palace, the Bohemian Chancellery window open, the two governors and
              their secretary falling into the castle ditch, the heap they landed on, the Baroque obelisks that mark the spot.
   townhall - 30 July 1419: the Gothic south wing of the New Town Hall (no tower yet: that came in 1452-56), seven councillors
              thrown onto the halberds and glaives of the Hussite crowd, the chalice banner, the stone thrown from the window. */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;
  const poly = (P, pts, ok, st = 6) => {
    for (let k = 0; k < pts.length; k++) {
      const A = pts[k],
        B = pts[(k + 1) % pts.length];
      seg(P, A[0], A[1], B[0], B[1], ok, 0, st);
    }
  };
  const fillPoly = (c, pts) => {
    c.beginPath();
    pts.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    c.closePath();
  };
  // 45 degree hatching clipped to a rectangle
  function hatch(P, x, y, w, h, st, ok, flip) {
    for (let d = -h + st * 0.5; d < w; d += st) {
      const t0 = Math.max(0, -d / h),
        t1 = Math.min(1, (w - d) / h);
      if (t1 <= t0) continue;
      let ax = x + d + t0 * h,
        ay = y + h - t0 * h,
        bx = x + d + t1 * h,
        by = y + h - t1 * h;
      if (flip) {
        ax = 2 * x + w - ax;
        bx = 2 * x + w - bx;
      }
      if (ok(ax, ay) && ok(bx, by) && ok((ax + bx) / 2, (ay + by) / 2)) {
        P.moveTo(ax, ay);
        P.lineTo(bx, by);
      }
    }
  }

  /* a small falling figure in period dress: hat, ruff, doublet, trunk hose, boots, and a cloak streaming upward.
   s = height, rot = tumble, k = pose seed */
  function figure(c, O, x, y, s, rot, k) {
    if (!O.ok(x, y, s * 0.6)) return;
    const ink = O.ink,
      hl = O.halo,
      lw = Math.max(0.6, s * 0.045);
    const sw = Math.sin(k * 2.3),
      sw2 = Math.cos(k * 1.7),
      cr = Math.cos(rot),
      sr = Math.sin(rot),
      L = (u, v) => [x + u * cr - v * sr, y + u * sr + v * cr];
    // cloak first, in world space: from the shoulders, streaming up in the rush of air
    const sh = L(0, -s * 0.26),
      wl = s * 0.2;
    c.fillStyle = ink;
    c.beginPath();
    c.moveTo(sh[0] - wl * 0.5, sh[1]);
    c.bezierCurveTo(
      sh[0] - wl * (1.1 + 0.3 * sw),
      sh[1] - s * 0.25,
      sh[0] - wl * (0.6 + 0.5 * sw2),
      sh[1] - s * 0.5,
      sh[0] - wl * (0.2 + 0.6 * sw),
      sh[1] - s * (0.62 + 0.06 * sw2),
    );
    c.quadraticCurveTo(
      sh[0] + wl * 0.2 * sw,
      sh[1] - s * 0.42,
      sh[0] + wl * (0.5 + 0.4 * sw2),
      sh[1] - s * (0.55 + 0.05 * sw),
    );
    c.bezierCurveTo(
      sh[0] + wl * (0.9 + 0.2 * sw),
      sh[1] - s * 0.3,
      sh[0] + wl * 0.8,
      sh[1] - s * 0.1,
      sh[0] + wl * 0.5,
      sh[1],
    );
    c.closePath();
    c.fill();
    c.strokeStyle = hl;
    c.lineWidth = lw * 0.5;
    c.beginPath();
    for (const f of [-0.3, 0.15]) {
      c.moveTo(sh[0] + wl * f, sh[1] - s * 0.06);
      c.quadraticCurveTo(sh[0] + wl * (f - 0.15), sh[1] - s * 0.3, sh[0] + wl * (f + 0.1 * sw), sh[1] - s * 0.5);
    }
    c.stroke();
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.strokeStyle = ink;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // legs in hose, flung, with boots
    const leg = (hx, kx, ky, fx, fy) => {
      c.lineWidth = lw * 1.25;
      c.beginPath();
      c.moveTo(hx, s * 0.1);
      c.lineTo(kx, ky);
      c.lineWidth = lw;
      c.lineTo(fx, fy);
      c.stroke();
      c.fillStyle = ink;
      c.beginPath();
      c.ellipse(fx, fy, s * 0.05, s * 0.028, Math.atan2(fy - ky, fx - kx), 0, TAU);
      c.fill();
    };
    leg(-s * 0.05, -s * (0.13 + 0.08 * sw2), s * (0.3 + 0.03 * sw), -s * (0.06 + 0.14 * sw2), s * 0.5);
    leg(s * 0.05, s * (0.18 + 0.06 * sw), s * (0.27 - 0.05 * sw2), s * (0.26 + 0.1 * sw), s * (0.44 - 0.1 * sw2));
    // arms thrown up and out
    c.lineWidth = lw;
    c.beginPath();
    c.moveTo(-s * 0.08, -s * 0.22);
    c.lineTo(-s * (0.24 + 0.06 * sw), -s * (0.36 + 0.1 * sw2));
    c.lineTo(-s * (0.3 + 0.08 * sw), -s * (0.55 + 0.05 * sw));
    c.moveTo(s * 0.08, -s * 0.22);
    c.lineTo(s * (0.25 + 0.08 * sw2), -s * (0.32 - 0.12 * sw));
    c.lineTo(s * (0.38 + 0.05 * sw2), -s * (0.46 - 0.18 * sw));
    c.stroke();
    // trunk hose (puffed), doublet with a buttoned front
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(0, s * 0.09, s * 0.11, s * 0.075, 0, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(-s * 0.085, -s * 0.27);
    c.lineTo(s * 0.085, -s * 0.27);
    c.lineTo(s * 0.07, s * 0.04);
    c.lineTo(0, s * 0.08);
    c.lineTo(-s * 0.07, s * 0.04);
    c.closePath();
    c.fill();
    c.strokeStyle = hl;
    c.lineWidth = lw * 0.5;
    c.beginPath();
    c.moveTo(0, -s * 0.24);
    c.lineTo(0, s * 0.05);
    for (let m = 0; m < 3; m++) {
      c.moveTo(-s * 0.06, s * (0.06 + m * 0.022));
      c.lineTo(s * 0.06, s * (0.06 + m * 0.022));
    }
    c.stroke();
    // ruff, head, broad hat (one of them has lost his)
    c.fillStyle = hl;
    c.beginPath();
    c.ellipse(0, -s * 0.3, s * 0.1, s * 0.04, 0, 0, TAU);
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.55;
    c.stroke();
    c.fillStyle = ink;
    c.beginPath();
    c.arc(0, -s * 0.4, s * 0.068, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(-s * 0.03, -s * 0.35);
    c.lineTo(0, -s * 0.31);
    c.lineTo(s * 0.03, -s * 0.35);
    c.fill();
    if (k % 3 != 2) {
      c.beginPath();
      c.ellipse(s * 0.01, -s * 0.46, s * 0.14, s * 0.03, -0.1, 0, TAU);
      c.fill();
      c.beginPath();
      c.moveTo(-s * 0.06, -s * 0.46);
      c.quadraticCurveTo(-s * 0.06, -s * 0.56, 0, -s * 0.565);
      c.quadraticCurveTo(s * 0.07, -s * 0.56, s * 0.07, -s * 0.47);
      c.closePath();
      c.fill();
    }
    c.restore();
    if (k % 3 == 2) {
      const hx = x + s * 0.15 * sw,
        hy = y - s * (0.8 + 0.1 * sw2);
      if (O.ok(hx, hy, s * 0.2)) {
        c.save();
        c.translate(hx, hy);
        c.rotate(sw * 2);
        c.fillStyle = ink;
        c.beginPath();
        c.ellipse(0, 0, s * 0.14, s * 0.03, 0, 0, TAU);
        c.fill();
        c.beginPath();
        c.moveTo(-s * 0.06, 0);
        c.quadraticCurveTo(-s * 0.06, -s * 0.1, 0, -s * 0.105);
        c.quadraticCurveTo(s * 0.07, -s * 0.1, s * 0.07, -s * 0.01);
        c.closePath();
        c.fill();
        c.restore();
      }
    }
  }
  const label = (c, O, t, x, y, f, ital, col, an = 0, align = 'center') => {
    c.save();
    c.translate(x, y);
    c.rotate(an);
    c.font = `${ital ? 'italic ' : ''}${f}px ${O.C.meta}`;
    c.textAlign = align;
    c.textBaseline = 'middle';
    const tw = c.measureText(t).width,
      ux = Math.cos(an),
      uy = Math.sin(an),
      o = align == 'center' ? 0 : align == 'left' ? tw / 2 : -tw / 2;
    if (O.ok(x + ux * o, y + uy * o, Math.max(f, tw * 0.5))) {
      c.fillStyle = col;
      c.fillText(t, 0, 0);
    }
    c.restore();
  };

  /* ================= 1618: the Ludwig Wing, Prague Castle ================= */
  function castle(c, O) {
    const { w, h, cy, S, a, p, ok, sc } = O;
    if (a < 0.01) return;
    const ink = O.ink,
      acc = O.acc,
      lw = Math.max(0.5, 0.75 * sc),
      d = p - O.i,
      ga = sm(a * 1.6);
    const BW = Math.min(S * 1.5, w * 0.3),
      wx1 = w - Math.max(24, O.g * 0.7),
      wx0 = wx1 - BW,
      gy = Math.min(h - 24, cy + S * 1.2) - d * S * 0.12,
      FH = Math.min(S * 0.42, BW * 0.42);
    const yr = cy - S * 0.95 - FH * 1.0 - d * S * 0.16; // eaves; the window row sits two storeys below
    const rows = [];
    for (let y = yr + FH * 0.35; y < gy - FH * 0.9; y += FH) rows.push(y);
    const cols = 4,
      cw = BW / cols,
      ww = cw * 0.5,
      wh = FH * 0.6,
      WR = 1,
      WC = 0; // the Chancellery window: second row, nearest the garden
    const Wp = (r, k) => ({ x: wx0 + cw * (k + 0.5) - ww / 2, y: rows[r] + FH * 0.14 });
    const rise = gy + 4 - (gy + 4 - (yr - BW * 0.5)) * sm(a * 1.3);
    c.save();
    c.globalAlpha = ga;
    c.beginPath();
    c.rect(wx0 - BW * 2.4, rise, BW * 3.6, h);
    c.clip();
    c.lineCap = 'butt';
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    const fine = new Path2D(),
      thin = new Path2D(),
      mid = new Path2D(),
      bold = new Path2D(),
      hk = new Path2D();
    // steep hipped roof with tile lines
    const rt = yr - BW * 0.5,
      rl = wx0 + BW * 0.22,
      rr = wx1 - BW * 0.22;
    poly(
      bold,
      [
        [wx0 - BW * 0.05, yr],
        [rl, rt],
        [rr, rt],
        [wx1 + BW * 0.05, yr],
      ],
      ok,
    );
    for (let k = 1; k < 18; k++) {
      const t = k / 18,
        xb = wx0 - BW * 0.05 + BW * 1.1 * t,
        xt = rl + (rr - rl) * t;
      seg(fine, xb, yr, xt, rt, ok, 0, 5);
    }
    for (let k = 1; k < 6; k++) {
      const t = k / 6,
        y = yr + (rt - yr) * t;
      seg(
        fine,
        wx0 - BW * 0.05 + (rl - wx0 + BW * 0.05) * t,
        y,
        wx1 + BW * 0.05 - (wx1 + BW * 0.05 - rr) * t,
        y,
        ok,
        0,
        5,
      );
    }
    // dormer on the roof
    {
      const dx = wx0 + BW * 0.5,
        dw = BW * 0.13,
        dy = yr - (yr - rt) * 0.45;
      poly(
        mid,
        [
          [dx - dw, yr - (yr - rt) * 0.12],
          [dx - dw, dy],
          [dx, dy - dw * 0.9],
          [dx + dw, dy],
          [dx + dw, yr - (yr - rt) * 0.12],
        ],
        ok,
      );
      seg(thin, dx, dy - dw * 0.2, dx, yr - (yr - rt) * 0.15, ok);
    }
    // eaves cornice
    seg(bold, wx0 - BW * 0.06, yr, wx1 + BW * 0.06, yr, ok, 0, 6);
    seg(mid, wx0 - BW * 0.03, yr + FH * 0.07, wx1 + BW * 0.03, yr + FH * 0.07, ok, 0, 6);
    // wall outline with a battered plinth into the ditch
    const pb = gy - FH * 0.75;
    seg(bold, wx0, yr + FH * 0.07, wx0, pb, ok, 0, 6);
    seg(mid, wx1, yr + FH * 0.07, wx1, pb, ok, 0, 6);
    seg(bold, wx0, pb, wx0 - BW * 0.1, gy, ok, 0, 6);
    seg(mid, wx1, pb, wx1 + BW * 0.04, gy, ok, 0, 6);
    seg(mid, wx0, pb, wx1, pb, ok, 0, 6);
    for (let y = pb + FH * 0.12; y < gy; y += FH * 0.13) {
      const t = (y - pb) / (gy - pb);
      seg(fine, wx0 - BW * 0.1 * t, y, wx1 + BW * 0.04 * t, y, ok, 0, 4);
    }
    // corner quoins
    for (let y = yr + FH * 0.1, j = 0; y < pb - FH * 0.12; y += FH * 0.2, j++) {
      const q = BW * (j % 2 ? 0.07 : 0.11);
      poly(
        thin,
        [
          [wx0, y],
          [wx0 + q, y],
          [wx0 + q, y + FH * 0.2],
          [wx0, y + FH * 0.2],
        ],
        ok,
        4,
      );
      poly(
        thin,
        [
          [wx1, y],
          [wx1 - q, y],
          [wx1 - q, y + FH * 0.2],
          [wx1, y + FH * 0.2],
        ],
        ok,
        4,
      );
    }
    // shading on the wall: sparse vertical hatching, heavier at the left return
    const inW = (x, y) => {
      for (let r = 0; r < rows.length; r++)
        for (let k = 0; k < cols; k++) {
          const q = Wp(r, k);
          if (x > q.x - ww * 0.22 && x < q.x + ww * 1.22 && y > q.y - wh * 0.3 && y < q.y + wh * 1.2) return true;
        }
      return false;
    };
    const okW = (x, y, r) => ok(x, y, r) && !inW(x, y);
    for (let x = wx0 + BW * 0.13; x < wx1 - BW * 0.12; x += Math.max(3.4, 4.4 * sc))
      seg(
        fine,
        x,
        yr + FH * 0.12,
        x,
        pb,
        (X, Y, r) => okW(X, Y, r) && R(Math.floor(Y / 7), Math.floor(x)) < 0.55,
        0,
        3,
      );
    // string courses at each floor
    for (const y of rows) {
      seg(mid, wx0, y - FH * 0.06, wx1, y - FH * 0.06, ok, 0, 6);
    }
    c.lineWidth = lw * 0.5;
    c.globalAlpha = ga * 0.75;
    c.stroke(fine);
    c.globalAlpha = ga;
    c.lineWidth = lw * 0.9;
    c.stroke(thin);
    c.lineWidth = lw * 1.35;
    c.stroke(mid);
    c.lineWidth = lw * 2.1;
    c.stroke(bold);
    // Renaissance cross windows in stone frames
    const fr = new Path2D(),
      gl = new Path2D();
    rows.forEach((y0, r) => {
      for (let k = 0; k < cols; k++) {
        const { x, y } = Wp(r, k),
          isW = r == WR && k == WC;
        if (!ok(x + ww / 2, y + wh / 2, ww * 0.3)) continue;
        poly(
          fr,
          [
            [x - ww * 0.12, y - ww * 0.12],
            [x + ww * 1.12, y - ww * 0.12],
            [x + ww * 1.12, y + wh + ww * 0.1],
            [x - ww * 0.12, y + wh + ww * 0.1],
          ],
          ok,
          5,
        );
        poly(
          fr,
          [
            [x, y],
            [x + ww, y],
            [x + ww, y + wh],
            [x, y + wh],
          ],
          ok,
          5,
        );
        seg(fr, x - ww * 0.22, y - ww * 0.2, x + ww * 1.22, y - ww * 0.2, ok);
        seg(fr, x - ww * 0.16, y - ww * 0.28, x + ww * 1.16, y - ww * 0.28, ok);
        seg(fr, x - ww * 0.2, y + wh + ww * 0.16, x + ww * 1.2, y + wh + ww * 0.16, ok);
        if (!isW) {
          seg(fr, x + ww / 2, y, x + ww / 2, y + wh, ok);
          seg(fr, x, y + wh * 0.36, x + ww, y + wh * 0.36, ok);
          hatch(hk, x, y, ww / 2, wh * 0.36, Math.max(2, 2.5 * sc), ok);
          hatch(hk, x + ww / 2, y + wh * 0.36, ww / 2, wh * 0.64, Math.max(2, 2.5 * sc), ok);
        }
      }
    });
    c.lineWidth = lw * 0.5;
    c.stroke(hk);
    c.lineWidth = lw * 1.15;
    c.stroke(fr);
    // the Chancellery window: thrown open, the room dark, both casements swung out
    const Wd = Wp(WR, WC),
      ix = Wd.x + ww / 2,
      iy = Wd.y + wh * 0.5,
      open = sm((a - 0.25) / 0.4);
    if (ok(ix, iy, ww * 0.3)) {
      const room = new Path2D();
      hatch(room, Wd.x, Wd.y, ww, wh, Math.max(1.5, 1.9 * sc), ok);
      hatch(room, Wd.x, Wd.y, ww, wh, Math.max(1.5, 1.9 * sc), ok, 1);
      c.lineWidth = lw * 0.7;
      c.globalAlpha = ga * (0.35 + 0.65 * open);
      c.stroke(room);
      c.globalAlpha = ga;
      const cs = new Path2D();
      for (const sd of [-1, 1]) {
        const hx = sd < 0 ? Wd.x : Wd.x + ww,
          th = PI * 0.5 * open,
          fx = hx + sd * ww * 0.5 * Math.sin(th) * 0.9,
          dy = wh * 0.08 * Math.sin(th),
          q = [
            [hx, Wd.y],
            [fx, Wd.y - dy],
            [fx, Wd.y + wh + dy],
            [hx, Wd.y + wh],
          ];
        c.fillStyle = O.paper;
        fillPoly(c, q);
        c.fill();
        poly(cs, q, ok, 4);
        seg(cs, (hx + fx) / 2, Wd.y - dy / 2, (hx + fx) / 2, Wd.y + wh + dy / 2, ok, 0, 4);
        seg(cs, hx, Wd.y + wh * 0.36, fx, Wd.y + wh * 0.36, ok, 0, 4);
      }
      c.lineWidth = lw;
      c.stroke(cs);
      // the window picked out in the accent
      c.strokeStyle = acc;
      c.lineWidth = Math.max(1, 1.4 * sc);
      c.beginPath();
      poly(
        c,
        [
          [Wd.x - ww * 0.2, Wd.y - ww * 0.2],
          [Wd.x + ww * 1.2, Wd.y - ww * 0.2],
          [Wd.x + ww * 1.2, Wd.y + wh + ww * 0.18],
          [Wd.x - ww * 0.2, Wd.y + wh + ww * 0.18],
        ],
        ok,
        4,
      );
      c.stroke();
      c.strokeStyle = ink;
    }
    c.restore();
    // ground: the ditch floor and the garden terrace beyond, the heap below the window
    c.save();
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineCap = 'round';
    const gx0 = Math.max(O.x0, wx0 - BW * 2.3),
      hx = wx0 - BW * 0.34,
      hw = BW * 0.36,
      hh = FH * 0.55,
      gp = new Path2D(),
      gf = new Path2D();
    seg(gp, gx0, gy, wx1 + BW * 0.04, gy, ok, 0, 5);
    for (let k = 1; k < 5; k++) {
      const y = gy + k * Math.max(2.6, 3.4 * sc);
      seg(
        gf,
        gx0 + k * BW * 0.1,
        y,
        wx1 - k * BW * 0.05,
        y,
        (x, yy, r) => ok(x, yy, r) && R(Math.floor(x / 9), k) < 0.75,
        0,
        4,
      );
    }
    // the heap: a hatched mound with straw
    const hs = sm((a - 0.2) / 0.4),
      mound = (t) => [
        hx - hw + t * hw * 2,
        gy - hh * hs * Math.pow(Math.sin(PI * t), 1.3) * (1 + 0.12 * Math.sin(t * 19)),
      ];
    trace(gp, 40, mound, ok, 0);
    for (let k = 0; k < 26; k++) {
      const t = 0.06 + (k / 26) * 0.88,
        [x, y] = mound(t);
      seg(gf, x, y + 2, x - hh * 0.25, gy, ok, 0, 3);
      if (k % 3 == 0 && hs > 0.5) {
        const an = -PI / 2 + (R(k, 301) - 0.5) * 2;
        seg(gf, x, y, x + Math.cos(an) * hh * 0.35, y + Math.sin(an) * hh * 0.35, ok, 0, 3);
      }
    }
    // two Baroque obelisks on the garden terrace mark the landing
    const ob = (x, H) => {
      const bw = H * 0.2,
        pw = H * 0.13,
        tw = H * 0.06,
        b0 = gy,
        b1 = gy - H * 0.14,
        b2 = b1 - H * 0.04,
        tp = b2 - H * 0.82;
      const sh = [
        [x - bw, b0],
        [x - bw, b1],
        [x - pw * 1.2, b1],
        [x - pw * 1.2, b2],
        [x - pw, b2],
        [x - tw, tp + H * 0.07],
        [x, tp],
        [x + tw, tp + H * 0.07],
        [x + pw, b2],
        [x + pw * 1.2, b2],
        [x + pw * 1.2, b1],
        [x + bw, b1],
        [x + bw, b0],
      ];
      c.fillStyle = O.paper;
      fillPoly(c, sh);
      if (ok(x, b1 - H * 0.3, H * 0.15)) c.fill();
      for (let k = 0; k < sh.length - 1; k++) seg(gp, sh[k][0], sh[k][1], sh[k + 1][0], sh[k + 1][1], ok, 0, 4);
      seg(gp, x - bw, b1, x + bw, b1, ok, 0, 4);
      for (let m = 1; m < 9; m++) {
        const t = m / 9,
          y = b2 + (tp + H * 0.07 - b2) * t,
          hw2 = pw + (tw - pw) * t;
        seg(gf, x + hw2 * 0.2, y, x + hw2 * 0.9, y, ok, 0, 3);
      }
    };
    const os = sm((a - 0.35) / 0.35);
    if (os > 0.01) {
      const H = FH * 1.25 * os;
      ob(hx - hw - BW * 0.3, H);
      ob(hx - hw - BW * 0.62, H * 0.92);
    }
    c.lineWidth = lw * 1.2;
    c.stroke(gp);
    c.lineWidth = lw * 0.55;
    c.stroke(gf);
    if (hs > 0.6) {
      c.globalAlpha = ga * sm((hs - 0.6) / 0.3);
      label(c, O, 'the heap', hx - hw * 0.2, gy - hh - Math.max(9, FH * 0.2), Math.max(8, FH * 0.2), 1, O.ink2);
      c.globalAlpha = ga;
    }
    // dimension line up the wall: sill to ditch floor
    const dx = wx1 + Math.max(10, BW * 0.12),
      ds = sm((a - 0.5) / 0.3);
    if (ds > 0.01 && dx < w - 14) {
      const yA = Wd.y + wh,
        yB = gy;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      seg(c, dx, yB, dx, yB - (yB - yA) * ds, ok, 0, 4);
      seg(c, dx - 4 * sc, yA, dx + 4 * sc, yA, ok, 0, 3);
      seg(c, dx - 4 * sc, yB, dx + 4 * sc, yB, ok, 0, 3);
      c.stroke();
      if (ds > 0.95) {
        c.fillStyle = ink;
        for (const [y, s] of [
          [yA, 1],
          [yB, -1],
        ]) {
          c.beginPath();
          c.moveTo(dx, y);
          c.lineTo(dx - 2.5 * sc, y + s * 7 * sc);
          c.lineTo(dx + 2.5 * sc, y + s * 7 * sc);
          c.closePath();
          if (ok(dx, y, 4)) c.fill();
        }
        label(c, O, 'c. 70 ft', dx - 6 * sc, (yA + yB) / 2, Math.max(8, FH * 0.2), 1, O.ink2, -PI / 2);
      }
    }
    c.restore();
    // three men out of the window: Martinic, Slavata and the secretary Fabricius
    const F = 0.12 + 0.62 * sm(a * 1.2) + d * 0.5,
      fs = Math.max(12, FH * 0.9);
    for (let k = 0; k < 3; k++) {
      const f = cl(F - k * 0.17, 0, 1);
      if (f <= 0) continue;
      const lx = hx + (k - 1) * hw * 0.5,
        ly = gy - hh * 0.55 - fs * 0.12,
        e = f * f;
      const x = ix + (lx - ix) * (1 - Math.pow(1 - f, 1.6)) + Math.sin(f * PI) * BW * 0.1 * (k - 1),
        y = iy + (ly - iy) * e,
        rot =
          f < 1
            ? R(k, 310) - 0.5 + f * (2.4 + k * 1.3) * (k % 2 ? 1 : -1) + d * 0.2
            : (PI / 2) * (k % 2 ? 1 : -1) * 0.9;
      c.globalAlpha = ga * sm(f * 8);
      figure(c, O, x, y, fs * (1 - 0.15 * (1 - f)), rot, k + 1);
    }
    c.globalAlpha = ga * sm((a - 0.55) / 0.3);
    label(
      c,
      O,
      'Prague Castle, 23 May 1618',
      (gx0 + wx0) / 2 + BW * 0.1,
      gy + Math.max(14, FH * 0.5),
      Math.max(9, FH * 0.24),
      1,
      ink,
    );
    c.globalAlpha = 1;
  }

  /* ================= 1419: the New Town Hall, Charles Square ================= */
  function halberd(P, Pa, x, y, s, kind, lean, ok) {
    // shaft from y down out of frame; head at y. kind 0 halberd (axe, spike, beak), 1 glaive (curved blade), 2 plain spear
    const ux = Math.sin(lean),
      uy = -Math.cos(lean),
      nx = -uy,
      ny = ux,
      X = (a, b) => [x + ux * a + nx * b, y + uy * a + ny * b];
    const bot = X(-s * 9, 0);
    seg(P, x, y, bot[0], bot[1], ok, 0, 8);
    if (kind == 0) {
      const pts = [
        X(s * 0.15, 0),
        X(s * 0.15, s * 0.42),
        X(s * 0.55, s * 0.55),
        X(s * 0.8, s * 0.38),
        X(s * 0.55, s * 0.12),
        X(s * 0.55, 0),
      ];
      for (let k = 0; k < pts.length - 1; k++)
        seg(Pa, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], ok, 0, 4);
      const sp = X(s * 1.25, 0),
        b = X(s * 0.4, -s * 0.32);
      seg(Pa, x, y, sp[0], sp[1], ok, 0, 4);
      seg(Pa, X(s * 0.45, 0)[0], X(s * 0.45, 0)[1], b[0], b[1], ok, 0, 4);
    } else if (kind == 1) {
      trace(Pa, 10, (t) => X(s * (0.1 + t * 1.1), s * (0.18 * Math.sin(t * PI) + 0.22 * t * t)), ok, 0);
      trace(Pa, 10, (t) => X(s * (0.1 + t * 1.1), -s * 0.02 + s * 0.05 * t), ok, 0);
    } else {
      const a1 = X(s * 0.8, 0),
        b1 = X(s * 0.2, s * 0.12),
        b2 = X(s * 0.2, -s * 0.12);
      seg(Pa, b1[0], b1[1], a1[0], a1[1], ok, 0, 4);
      seg(Pa, b2[0], b2[1], a1[0], a1[1], ok, 0, 4);
      seg(Pa, b1[0], b1[1], b2[0], b2[1], ok, 0, 4);
    }
  }
  function townhall(c, O) {
    const { w, h, cy, S, a, p, ok, sc } = O;
    if (a < 0.01) return;
    const ink = O.ink,
      acc = O.acc,
      lw = Math.max(0.5, 0.75 * sc),
      d = p - O.i,
      ga = sm(a * 1.6);
    const BW = Math.min(S * 1.45, w * 0.3),
      hx1 = w - Math.max(24, O.g * 0.7),
      hx0 = hx1 - BW,
      base = cy + S * 0.12 - d * S * 0.12,
      FH = Math.min(S * 0.46, BW * 0.3);
    const ey = base - FH * 2.05,
      ridge = ey - FH * 1.45,
      nW = 4,
      cw = BW / nW,
      ww = cw * 0.38,
      wh = FH * 0.78;
    const rise = base + 4 - (base + 4 - ridge + FH * 0.2) * sm(a * 1.3);
    c.save();
    c.globalAlpha = ga;
    c.beginPath();
    c.rect(hx0 - BW * 0.5, rise, BW * 1.6, base - rise + FH * 0.2);
    c.clip();
    c.lineCap = 'butt';
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    const fine = new Path2D(),
      thin = new Path2D(),
      mid = new Path2D(),
      bold = new Path2D(),
      hk = new Path2D();
    // steep Gothic roof, hatched with tiles, two little dormers
    poly(
      bold,
      [
        [hx0 - BW * 0.03, ey],
        [hx0 + BW * 0.1, ridge],
        [hx1 - BW * 0.1, ridge],
        [hx1 + BW * 0.03, ey],
      ],
      ok,
    );
    for (let k = 1; k < 7; k++) {
      const t = k / 7,
        y = ey + (ridge - ey) * t;
      seg(fine, hx0 - BW * 0.03 + BW * 0.13 * t, y, hx1 + BW * 0.03 - BW * 0.13 * t, y, ok, 0, 5);
    }
    for (let k = 1; k < 26; k++) {
      const t = k / 26;
      seg(
        fine,
        hx0 - BW * 0.03 + BW * 1.06 * t,
        ey,
        hx0 + BW * 0.1 + BW * 0.8 * t,
        ridge,
        (x, y, r) => ok(x, y, r) && R(k, Math.floor(y / 5)) < 0.7,
        0,
        4,
      );
    }
    for (const f of [0.3, 0.7]) {
      const dx = hx0 + BW * f,
        dw = BW * 0.04,
        dy = ey - (ey - ridge) * 0.55;
      poly(
        mid,
        [
          [dx - dw, ey - (ey - ridge) * 0.15],
          [dx - dw, dy],
          [dx, dy - dw * 1.6],
          [dx + dw, dy],
          [dx + dw, ey - (ey - ridge) * 0.15],
        ],
        ok,
        4,
      );
    }
    // facade
    seg(bold, hx0 - BW * 0.03, ey, hx1 + BW * 0.03, ey, ok, 0, 6);
    seg(mid, hx0, ey + FH * 0.08, hx1, ey + FH * 0.08, ok, 0, 6);
    seg(bold, hx0, ey, hx0, base, ok, 0, 6);
    seg(mid, hx1, ey, hx1, base, ok, 0, 6);
    seg(bold, hx0 - BW * 0.05, base, hx1 + BW * 0.05, base, ok, 0, 6);
    seg(mid, hx0, ey + FH * 1.08, hx1, ey + FH * 1.08, ok, 0, 6);
    // buttresses between bays, stepped
    for (let k = 1; k < nW; k++) {
      const x = hx0 + k * cw;
      poly(
        thin,
        [
          [x - cw * 0.05, base],
          [x - cw * 0.05, ey + FH * 0.5],
          [x, ey + FH * 0.38],
          [x + cw * 0.05, ey + FH * 0.5],
          [x + cw * 0.05, base],
        ],
        ok,
        5,
      );
      seg(thin, x - cw * 0.05, ey + FH * 1.2, x + cw * 0.05, ey + FH * 1.25, ok);
    }
    // ashlar courses, broken round the openings
    const opens = [];
    for (let k = 0; k < nW; k++) {
      const x = hx0 + cw * (k + 0.5) - ww / 2;
      opens.push([x, ey + FH * 0.2, ww, wh]);
    }
    const ar = [hx0 + cw * 0.5, hx0 + cw * 1.5, hx0 + cw * 2.5, hx0 + cw * 3.5].map((x) => [
      x - cw * 0.3,
      ey + FH * 1.3,
      cw * 0.6,
      base - ey - FH * 1.3,
    ]);
    const inO = (x, y) =>
      opens
        .concat(ar)
        .some(([ox, oy, ow, oh]) => x > ox - 3 && x < ox + ow + 3 && y > oy - ow * 0.6 && y < oy + oh + 3);
    for (let y = ey + FH * 0.2; y < base; y += FH * 0.16)
      seg(
        fine,
        hx0,
        y,
        hx1,
        y,
        (x, yy, r) => ok(x, yy, r) && !inO(x, yy) && R(Math.floor(x / 11), Math.floor(yy)) < 0.8,
        0,
        3,
      );
    c.lineWidth = lw * 0.5;
    c.globalAlpha = ga * 0.75;
    c.stroke(fine);
    c.globalAlpha = ga;
    c.lineWidth = lw * 0.9;
    c.stroke(thin);
    c.lineWidth = lw * 1.35;
    c.stroke(mid);
    c.lineWidth = lw * 2.1;
    c.stroke(bold);
    // pointed windows with two lancets and a quatrefoil; the arcade below
    const fr = new Path2D(),
      gl = new Path2D(),
      arch = (P, x, y, W, H) => {
        const r = W * 0.85;
        trace(
          P,
          10,
          (t) => {
            const an = PI + t * (PI / 2 - Math.acos(0.5 / 0.85) * 0) * 0;
            return null;
          },
          ok,
          0,
        );
        // two arcs meeting at a point
        const sx = x,
          ex = x + W,
          top = y - W * 0.75;
        trace(
          P,
          12,
          (t) => [
            sx + (x + W / 2 - sx) * Math.sin((t * PI) / 2),
            y - (y - top) * (1 - Math.cos((t * PI) / 2)) * 1,
          ],
          ok,
          0,
        );
        trace(
          P,
          12,
          (t) => [ex - (ex - x - W / 2) * Math.sin((t * PI) / 2), y - (y - top) * (1 - Math.cos((t * PI) / 2))],
          ok,
          0,
        );
        seg(P, x, y, x, y + H, ok, 0, 5);
        seg(P, x + W, y, x + W, y + H, ok, 0, 5);
        seg(P, x, y + H, x + W, y + H, ok, 0, 5);
      };
    const openK = [0, 1, 2, 3],
      openA = sm((a - 0.25) / 0.35);
    opens.forEach(([x, y, W, H], k) => {
      if (!ok(x + W / 2, y + H / 2, W * 0.3)) return;
      arch(fr, x, y + W * 0.75, W, H - W * 0.75);
      arch(fr, x - W * 0.12, y + W * 0.75, W * 1.24, H - W * 0.75 + W * 0.08);
      const cx = x + W / 2,
        qy = y + W * 0.62,
        qr = W * 0.16;
      for (let j = 0; j < 4; j++) {
        const an = (j * PI) / 2;
        trace(
          gl,
          10,
          (t) => [
            cx + Math.cos(an) * qr * 0.7 + Math.cos(an + t * TAU) * qr * 0.55,
            qy + Math.sin(an) * qr * 0.7 + Math.sin(an + t * TAU) * qr * 0.55,
          ],
          ok,
          0,
        );
      }
      // the windows are open: dark rooms (cross-hatched) once the crowd is in
      const yy = y + W * 0.9,
        hh = H - W * 0.9;
      if (openA > 0.02) {
        const room = new Path2D();
        hatch(room, x + W * 0.06, yy, W * 0.88, hh, Math.max(1.6, 2 * sc), ok);
        hatch(room, x + W * 0.06, yy, W * 0.88, hh, Math.max(1.6, 2 * sc), ok, 1);
        c.globalAlpha = ga * openA;
        c.lineWidth = lw * 0.6;
        c.stroke(room);
        c.globalAlpha = ga;
      } else {
        seg(gl, cx, yy, cx, y + H, ok);
        hatch(hk, x, yy, W / 2, hh, Math.max(2, 2.6 * sc), ok);
      }
    });
    ar.forEach(([x, y, W, H]) => {
      if (!ok(x + W / 2, y + H / 2, W * 0.3)) return;
      arch(fr, x, y + W * 0.6, W, H - W * 0.6);
      hatch(hk, x + W * 0.08, y + W * 0.7, W * 0.84, H - W * 0.72, Math.max(2.2, 2.8 * sc), ok);
    });
    c.lineWidth = lw * 0.5;
    c.stroke(hk);
    c.lineWidth = lw * 0.8;
    c.stroke(gl);
    c.lineWidth = lw * 1.2;
    c.stroke(fr);
    c.restore();
    // the crowd's polearms: halberds, glaives and spears, a thicket below the windows
    c.save();
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineCap = 'round';
    const px0 = Math.max(O.x0 + O.T * 0.4, hx0 - BW * 0.55),
      px1 = hx1 + BW * 0.04,
      pt = base + FH * 1.05,
      N = Math.round((px1 - px0) / Math.max(11, S * 0.07)),
      ps = Math.max(5, FH * 0.3);
    const P = new Path2D(),
      Pa = new Path2D(),
      up = sm((a - 0.15) / 0.45);
    for (let k = 0; k < N; k++) {
      const x = px0 + ((k + 0.5) / N) * (px1 - px0) + (R(k, 400) - 0.5) * 6 * sc,
        y = pt + (R(k, 401) * 0.9 + 0.1) * FH * 0.9 + (1 - up) * S * 1.2 + Math.sin(p * 2.2 + k) * FH * 0.04,
        lean = (R(k, 402) - 0.5) * 0.32 + Math.sin(p * 1.3 + k * 0.7) * 0.03;
      if (y > h - 10) continue;
      halberd(P, Pa, x, y, ps * (0.85 + R(k, 403) * 0.35), k % 5 == 1 ? 1 : k % 4 == 3 ? 2 : 0, lean, ok);
    }
    c.lineWidth = lw * 0.9;
    c.stroke(P);
    c.lineWidth = lw * 1.3;
    c.stroke(Pa);
    // the crowd itself: a band of heads and hoods under the raised shafts
    {
      const hy = pt + FH * 1.45 + (1 - up) * S * 1.2,
        M = Math.round((px1 - px0) / Math.max(8, S * 0.045)),
        hd = new Path2D(),
        hh2 = new Path2D(),
        hr = Math.max(3, S * 0.022);
      for (let k = 0; k < M; k++) {
        const x = px0 + ((k + 0.5) / M) * (px1 - px0) + (R(k, 440) - 0.5) * hr,
          y = hy + (R(k, 441) - 0.5) * hr * 2.2 + (k % 2) * hr * 0.8;
        if (y > h - 12 || !ok(x, y, hr * 1.4)) continue;
        c.fillStyle = O.paper;
        c.beginPath();
        c.arc(x, y, hr, 0, TAU);
        c.fill();
        hd.moveTo(x + hr, y);
        hd.arc(x, y, hr, 0, TAU);
        if (R(k, 442) < 0.45) {
          hd.moveTo(x - hr * 1.3, y - hr * 0.3);
          hd.quadraticCurveTo(x, y - hr * 2.1, x + hr * 1.3, y - hr * 0.3);
        }
        hh2.moveTo(x - hr * 1.6, y + hr * 1.1);
        hh2.quadraticCurveTo(x, y + hr * 0.4, x + hr * 1.6, y + hr * 1.1);
        for (let m = -1; m <= 1; m++) {
          hh2.moveTo(x + m * hr * 0.6, y + hr * 1.2);
          hh2.lineTo(x + m * hr * 0.8, y + hr * 2.6);
        }
      }
      c.lineWidth = lw * 0.8;
      c.stroke(hd);
      c.lineWidth = lw * 0.6;
      c.stroke(hh2);
    }
    // the chalice banner of the Hussites over the crowd
    const bs = sm((a - 0.3) / 0.4);
    if (bs > 0.01) {
      const bx = hx0 + BW * 0.6,
        by = pt - FH * 0.5 + (1 - bs) * S,
        bw = FH * 1.3,
        bh = FH * 0.75,
        wv = Math.sin(p * 2) * bh * 0.06;
      if (ok(bx + bw * 0.5, by + bh * 0.5, bh * 0.6)) {
        c.lineWidth = lw * 1.2;
        c.beginPath();
        seg(c, bx, by - FH * 0.15, bx, h - 12, ok, 0, 8);
        c.stroke();
        const fl = [
          [bx, by],
          [bx + bw * 0.5, by + wv],
          [bx + bw, by - wv * 0.5],
          [bx + bw * 0.82, by + bh * 0.5],
          [bx + bw, by + bh - wv * 0.5],
          [bx + bw * 0.5, by + bh + wv],
          [bx, by + bh],
        ];
        c.fillStyle = O.paper;
        fillPoly(c, fl);
        c.fill();
        c.lineWidth = lw * 1.1;
        c.stroke();
        // the chalice: bowl, knop, stem, foot
        const cx = bx + bw * 0.38,
          cy2 = by + bh * 0.5,
          u = bh * 0.36;
        c.fillStyle = acc;
        c.beginPath();
        c.moveTo(cx - u * 0.55, cy2 - u * 0.62);
        c.quadraticCurveTo(cx - u * 0.55, cy2 + u * 0.05, cx, cy2 + u * 0.08);
        c.quadraticCurveTo(cx + u * 0.55, cy2 + u * 0.05, cx + u * 0.55, cy2 - u * 0.62);
        c.closePath();
        c.rect(cx - u * 0.07, cy2 + u * 0.08, u * 0.14, u * 0.38);
        c.ellipse(cx, cy2 + u * 0.22, u * 0.13, u * 0.07, 0, 0, TAU);
        c.moveTo(cx - u * 0.36, cy2 + u * 0.62);
        c.quadraticCurveTo(cx, cy2 + u * 0.32, cx + u * 0.36, cy2 + u * 0.62);
        c.closePath();
        c.fill();
      }
    }
    c.restore();
    // the stone, thrown from the window at the procession
    const st = cl((a - 0.35) / 0.35 + d * 0.4, 0, 1);
    if (st > 0.01 && st < 1) {
      const w0 = opens[0],
        sx = w0[0] + w0[2] / 2,
        sy = w0[1] + w0[3] * 0.7,
        tx = hx0 - BW * 0.32,
        ty = pt + FH * 0.2,
        x = sx + (tx - sx) * st,
        y = sy + (ty - sy) * st * st - FH * 0.6 * Math.sin(st * PI),
        r = Math.max(2.2, FH * 0.07);
      if (ok(x, y, r * 3)) {
        c.save();
        c.globalAlpha = ga;
        c.fillStyle = ink;
        c.beginPath();
        for (let j = 0; j < 7; j++) {
          const an = (j / 7) * TAU,
            rr = r * (0.8 + R(j, 420) * 0.4);
          j
            ? c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr)
            : c.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr);
        }
        c.fill();
        c.strokeStyle = acc;
        c.lineWidth = lw;
        c.beginPath();
        for (let j = 1; j < 4; j++) {
          const s0 = Math.max(0, st - j * 0.05),
            x0 = sx + (tx - sx) * s0,
            y0 = sy + (ty - sy) * s0 * s0 - FH * 0.6 * Math.sin(s0 * PI);
          seg(
            c,
            x0,
            y0 + (j - 2) * r * 0.8,
            x0 + (x - x0) * 0.6,
            y0 + (y - y0) * 0.6 + (j - 2) * r * 0.8,
            ok,
            0,
            3,
          );
        }
        c.stroke();
        c.restore();
      }
    }
    // seven councillors: the burgomaster and six others
    const F = 0.2 + 0.62 * sm(a * 1.2) + d * 0.45,
      fs = Math.max(11, FH * 0.56);
    for (let k = 0; k < 7; k++) {
      const f = cl(F - [0, 0.42, 0.18, 0.62, 0.08, 0.3, 0.52][k], 0, 1);
      if (f <= 0) continue;
      const w0 = opens[[0, 1, 2, 3, 1, 2, 3][k]],
        sx = w0[0] + w0[2] / 2,
        sy = w0[1] + w0[3] * 0.75;
      const tx = sx - cw * (0.25 + 0.35 * R(k, 430)) - (k > 3 ? cw * 0.45 : 0),
        ty = pt + FH * 0.25 - fs * 0.25,
        x = sx + (tx - sx) * (1 - Math.pow(1 - f, 1.8)),
        y = sy + (ty - sy) * Math.pow(f, 1.5);
      c.globalAlpha = ga * sm(f * 8);
      figure(
        c,
        O,
        x,
        y,
        fs,
        (R(k, 431) - 0.5) * 0.8 + f * (2 + R(k, 432) * 2) * (k % 2 ? 1 : -1) + d * 0.3,
        k + 3,
      );
    }
    c.globalAlpha = ga * sm((a - 0.55) / 0.3);
    label(
      c,
      O,
      'New Town Hall, Prague, 30 July 1419',
      (hx0 + hx1) / 2,
      ridge - FH * 0.35,
      Math.max(9, FH * 0.24),
      1,
      ink,
    );
    c.globalAlpha = 1;
  }

  K.register('defenestration', { id: 'castle', label: 'Prague, 1618', draw: castle });
  K.register('defenestration', { id: 'townhall', label: 'Prague, 1419', draw: townhall });
})();
