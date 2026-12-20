import * as K from '../pen.js';

/* Videos, group 10 (second pass): How They Fool Ya, Ain't No Twin Primes, The Lizzie Bennet Diaries, The Dinner Party.
   Research notes: scripts/research/g10-videos.md */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg, MONO } = K;
  const LW = (O, k) => Math.max(0.4, k * O.sc);
  const ell = (P, x, y, rx, ry, ok, a0 = 0, a1 = TAU, n = 40, ro = 0) => {
    const cs = Math.cos(ro),
      sn = Math.sin(ro);
    trace(
      P,
      n,
      (t) => {
        const an = a0 + (a1 - a0) * t,
          ex = Math.cos(an) * rx,
          ey = Math.sin(an) * ry;
        return [x + ex * cs - ey * sn, y + ex * sn + ey * cs];
      },
      ok,
      0,
    );
  };
  const poly = (P, pts, ok, close, st = 6) => {
    for (let i = 0; i < pts.length - (close ? 0 : 1); i++) {
      const A = pts[i],
        B = pts[(i + 1) % pts.length];
      seg(P, A[0], A[1], B[0], B[1], ok, 0, st);
    }
  };
  const txt = (c, s, x, y, ok, r) => {
    if (ok(x, y, r)) c.fillText(s, x, y);
  };
  const knock = (c, O, f) => {
    if (!O.paper) return;
    c.fillStyle = O.paper;
    c.beginPath();
    f();
    c.fill();
  };
  const kpoly = (c, O, pts) =>
    knock(c, O, () => {
      c.moveTo(pts[0][0], pts[0][1]);
      for (const q of pts) c.lineTo(q[0], q[1]);
      c.closePath();
    });
  const rx = (O) => O.w - Math.max(26, O.g * 0.75);
  const st = (a, t0, d) => sm((a - t0) / d);
  const reset = (c) => {
    c.globalAlpha = 1;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
  };
  const sinc = (x) => (Math.abs(x) < 1e-6 ? 1 : Math.sin(x) / x);
  const PR = [];
  {
    const z = new Uint8Array(600);
    for (let n = 2; n < 600; n++) {
      if (z[n]) continue;
      PR.push(n);
      for (let m = n * n; m < 600; m += n) z[m] = 1;
    }
  }
  const isP = (n) => {
    if (n < 2) return false;
    for (let q = 2; q * q <= n; q++) if (n % q == 0) return false;
    return true;
  };
  // a small chord circle: six points, every chord, drawn on with s
  const chordCircle = (c, O, x, y, r, s, lw, ro = -0.4) => {
    const { ok } = O,
      pt = [0, 0.93, 2.1, 3.02, 4.27, 5.18].map((t) => [x + Math.cos(t + ro) * r, y + Math.sin(t + ro) * r]);
    c.lineWidth = lw * 1.4;
    c.beginPath();
    ell(c, x, y, r, r, ok, ro, ro + TAU * sm(s * 1.6), 60);
    c.stroke();
    c.lineWidth = lw;
    c.beginPath();
    let k = 0;
    for (let i = 0; i < 6; i++)
      for (let j = i + 1; j < 6; j++, k++) {
        const u = sm((s - 0.25 - k * 0.035) / 0.2);
        if (u <= 0) continue;
        const [x1, y1] = pt[i],
          [x2, y2] = pt[j];
        seg(c, x1, y1, x1 + (x2 - x1) * u, y1 + (y2 - y1) * u, ok, 0, 5);
      }
    c.stroke();
    c.fillStyle = c.strokeStyle;
    c.beginPath();
    for (const [px, py] of pt)
      if (ok(px, py, 3)) {
        c.moveTo(px + lw * 2.4, py);
        c.arc(px, py, lw * 2.4, 0, TAU);
      }
    c.fill();
  };
  // a round-headed panel: fill path, and its outline with pen lifts
  const arch = (c, x, y, w, h) => {
    const r = w / 2;
    c.moveTo(x, y + h);
    c.lineTo(x, y + r);
    for (let i = 0; i <= 24; i++) {
      const an = PI + (i / 24) * PI;
      c.lineTo(x + r + Math.cos(an) * r, y + r + Math.sin(an) * r);
    }
    c.lineTo(x + w, y + h);
    c.closePath();
  };
  const archT = (c, x, y, w, h, ok) => {
    const r = w / 2;
    seg(c, x, y + h, x, y + r, ok, 0, 5);
    trace(
      c,
      30,
      (t) => {
        const an = PI + t * PI;
        return [x + r + Math.cos(an) * r, y + r + Math.sin(an) * r];
      },
      ok,
      0,
    );
    seg(c, x + w, y + r, x + w, y + h, ok, 0, 5);
    seg(c, x + w, y + h, x, y + h, ok, 0, 5);
  };
  const b4 = (n) => n.toString(4);
  const crv = (pts) => (t) => {
    const n = pts.length - 1,
      f = cl(t, 0, 1) * n,
      i = Math.min(n - 1, Math.floor(f)),
      u = f - i,
      P0 = pts[Math.max(0, i - 1)],
      P1 = pts[i],
      P2 = pts[i + 1],
      P3 = pts[Math.min(n, i + 2)],
      q = (k) =>
        0.5 *
        (2 * P1[k] +
          (-P0[k] + P2[k]) * u +
          (2 * P0[k] - 5 * P1[k] + 4 * P2[k] - P3[k]) * u * u +
          (-P0[k] + 3 * P1[k] - 3 * P2[k] + P3[k]) * u * u * u);
    return [q(0), q(1)];
  };
  // a string with a small subscript (the base), aligned as asked
  const subTxt = (c, s, sub, x, y, fs, ok, align) => {
    const f0 = c.font,
      f1 = f0.replace(/[\d.]+px/, `${(fs * 0.62).toFixed(1)}px`);
    c.textAlign = 'left';
    const w1 = c.measureText(s).width;
    c.font = f1;
    const w2 = c.measureText(sub).width;
    c.font = f0;
    const x0 = align == 'right' ? x - w1 - w2 : align == 'center' ? x - (w1 + w2) / 2 : x;
    if (ok(x0 + w1 / 2, y, fs * 0.4)) c.fillText(s, x0, y);
    c.font = f1;
    if (ok(x0 + w1 + w2 / 2, y, 2)) c.fillText(sub, x0 + w1, y + fs * 0.3);
    c.font = f0;
    c.textAlign = align;
  };

  /* ================= HOW THEY FOOL YA ================= */
  // three arched plates, one per verse: chord circle (31), Borwein integrals (pi/2 - eps), Paterson primes (31 -> 133 = 7*19)
  function verses(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      nar = w < h * 0.9,
      PW = Math.min(w * (nar ? 0.62 : 0.46), S * 3.6),
      pw = PW / 3.22,
      gp = (PW - pw * 3) / 2,
      ph = Math.min(pw * 1.62, h * 0.66, nar ? S * 0.84 : 1e9),
      x00 = rx(O) - PW,
      yc = O.cy + (nar ? S * 0.47 : 0);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const fsN = Math.max(9, pw * 0.115),
      fs = Math.max(7.5, pw * 0.092),
      meta = O.C.meta;
    for (let k = 0; k < 3; k++) {
      const s = st(a, 0.05 + k * 0.12, 0.3);
      if (s <= 0) continue;
      const x = x00 + k * (pw + gp),
        y = yc - ph * 0.5 + (1 - s) * S * 0.18 + dp * S * (0.03 + 0.04 * k),
        cx = x + pw / 2;
      c.globalAlpha = s;
      c.strokeStyle = ink;
      knock(c, O, () => arch(c, x, y, pw, ph));
      c.lineWidth = LW(O, 1.1);
      c.beginPath();
      archT(c, x, y, pw, ph, ok);
      c.stroke();
      const m = pw * 0.05;
      c.lineWidth = LW(O, 0.5);
      c.beginPath();
      archT(c, x + m, y + m, pw - 2 * m, ph - 2 * m, ok);
      c.stroke();
      c.font = `italic ${fsN}px ${meta}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = ink2;
      txt(c, ['I', 'II', 'III'][k], cx, y + pw * 0.25, ok, fsN * 0.5);
      c.lineWidth = LW(O, 0.5);
      c.beginPath();
      seg(c, x + pw * 0.22, y + pw * 0.39, x + pw * 0.78, y + pw * 0.39, ok, 0, 5);
      c.stroke();
      const s2 = st(a, 0.3 + k * 0.12, 0.45),
        yb = y + ph - m,
        y2 = y + pw * 0.39;
      if (k == 0) {
        c.strokeStyle = ink;
        chordCircle(c, O, cx, y2 + pw * 0.4, pw * 0.3, s2, LW(O, 0.6), -0.4 + dp * 0.25);
        c.font = `${fs}px ${MONO}`;
        c.fillStyle = ink2;
        txt(c, '1 2 4 8 16', cx, yb - ph * 0.17, ok, fs * 0.4);
        c.globalAlpha = s * st(a, 0.7, 0.2);
        c.font = `italic ${fsN * 1.3}px ${meta}`;
        c.fillStyle = acc;
        txt(c, '31', cx - fs * 0.7, yb - ph * 0.075, ok, fs * 0.5);
        c.font = `italic ${fs}px ${meta}`;
        c.fillStyle = ink2;
        const qx = cx + fs * 1.5,
          qy = yb - ph * 0.075;
        txt(c, '32', qx, qy, ok, fs * 0.4);
        if (ok(qx, qy, fs * 0.6)) {
          c.strokeStyle = acc;
          c.lineWidth = LW(O, 1);
          c.beginPath();
          c.moveTo(qx - fs * 0.8, qy + fs * 0.35);
          c.lineTo(qx + fs * 0.8, qy - fs * 0.35);
          c.stroke();
        }
      }
      if (k == 1) {
        const gx0 = x + pw * 0.12,
          gw = pw * 0.76,
          gy = y2 + pw * 0.62,
          gh = pw * 0.42,
          X = 3.6 * PI,
          sh = dp * 0.8;
        c.lineWidth = LW(O, 0.5);
        c.strokeStyle = ink;
        c.beginPath();
        seg(c, gx0, gy, gx0 + gw, gy, ok, 0, 5);
        seg(c, gx0 + gw / 2, gy + gh * 0.25, gx0 + gw / 2, gy - gh * 1.1, ok, 0, 5);
        c.stroke();
        for (let q = 0; q < 8; q++) {
          const u = st(s2, q * 0.07, 0.3);
          if (u <= 0) continue;
          c.strokeStyle = q == 7 ? acc : ink;
          c.lineWidth = LW(O, q == 7 ? 1.1 : q ? 0.4 : 0.8);
          c.globalAlpha = s * (q == 7 || !q ? 1 : 0.55);
          c.beginPath();
          trace(
            c,
            70,
            (t) => {
              const xx = (t * 2 - 1) * X * u + sh;
              let v = 1;
              for (let j = 0; j <= q; j++) v *= sinc(xx / (2 * j + 1));
              return [gx0 + gw / 2 + (((xx - sh) / X) * gw) / 2, gy - v * gh];
            },
            ok,
            0,
          );
          c.stroke();
        }
        c.globalAlpha = s;
        c.font = `italic ${fs}px ${meta}`;
        c.fillStyle = ink2;
        txt(c, '÷1 … ÷13 : π/2', cx, yb - ph * 0.17, ok, fs * 0.4);
        c.fillStyle = acc;
        c.globalAlpha = s * st(a, 0.72, 0.2);
        txt(c, '÷15 : π/2 − ε', cx, yb - ph * 0.075, ok, fs * 0.4);
      }
      if (k == 2) {
        const fb = fsN * 1.5;
        c.fillStyle = ink2;
        c.font = `${fs * 0.85}px ${MONO}`;
        const list = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
        for (let q = 0; q < 10; q++) {
          const u = st(s2, q * 0.05, 0.12);
          if (u <= 0) continue;
          c.globalAlpha = s * u;
          const col = q % 5,
            row = (q / 5) | 0;
          txt(c, String(list[q]), x + pw * (0.17 + col * 0.165), y2 + pw * (0.16 + row * 0.15), ok, fs * 0.3);
        }
        c.globalAlpha = s * st(s2, 0.5, 0.2);
        c.font = `italic ${fb}px ${meta}`;
        c.fillStyle = ink;
        txt(c, '31', cx, y2 + pw * 0.64, ok, fb * 0.4);
        c.font = `${fs * 1.1}px ${MONO}`;
        subTxt(c, '= 133', '4', cx, y2 + pw * 0.64 + fb * 0.9, fs * 1.1, ok, 'center');
        c.globalAlpha = s * st(a, 0.75, 0.2);
        c.fillStyle = acc;
        c.font = `italic ${fs * 1.15}px ${meta}`;
        txt(c, '133 = 7 · 19', cx, yb - ph * 0.075, ok, fs * 0.4);
      }
    }
    reset(c);
  }
  // the hymn board: rose window of chords, cards 1 2 4 8 16 31, the 32 fallen to the floor
  function hymn(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc } = O;
    if (a < 0.01) return;
    const dp = p - O.i;
    let BW = Math.min(S * 1.05, w * 0.2);
    const geo = (bw) => {
      const ch = bw * 0.34;
      return { ch, BH: bw * 0.62 + 6 * ch * 1.22 + bw * 0.12 };
    };
    let G = geo(BW);
    if (G.BH > h * 0.86) {
      BW *= (h * 0.86) / G.BH;
      G = geo(BW);
    }
    const nar = w < h,
      { ch, BH } = G,
      bx = rx(O) - BW - (nar ? BW * 0.05 : S * 0.55),
      by = O.cy - BH * 0.5 + dp * S * 0.05,
      fa = st(a, 0, 0.4);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    c.globalAlpha = fa;
    knock(c, O, () => arch(c, bx, by, BW, BH));
    c.lineWidth = LW(O, 1.3);
    c.beginPath();
    archT(c, bx, by, BW, BH, ok);
    c.stroke();
    const m = BW * 0.06;
    c.lineWidth = LW(O, 0.55);
    c.beginPath();
    archT(c, bx + m, by + m, BW - 2 * m, BH - 2 * m, ok);
    c.stroke();
    c.lineWidth = LW(O, 1);
    c.beginPath();
    poly(
      c,
      [
        [bx - BW * 0.06, by + BH],
        [bx + BW * 1.06, by + BH],
        [bx + BW * 1.06, by + BH + BW * 0.05],
        [bx - BW * 0.06, by + BH + BW * 0.05],
      ],
      ok,
      1,
      5,
    );
    c.stroke();
    // wood grain, faint
    c.strokeStyle = ink2;
    c.lineWidth = LW(O, 0.35);
    c.globalAlpha = fa * 0.45;
    c.beginPath();
    for (let k = 1; k < 9; k++) {
      const x = bx + m + ((BW - 2 * m) * k) / 9;
      trace(
        c,
        24,
        (t) => {
          const y = by + BW * 0.62 + (BH - BW * 0.62 - m) * t;
          return [x + Math.sin(t * 6 + k * 1.7) * BW * 0.012, y];
        },
        ok,
        0,
      );
    }
    c.stroke();
    // rose window: the chord circle
    c.globalAlpha = fa;
    c.strokeStyle = ink;
    const rr = BW * 0.25,
      rcx = bx + BW / 2,
      rcy = by + BW * 0.42;
    c.lineWidth = LW(O, 0.5);
    c.beginPath();
    ell(c, rcx, rcy, rr * 1.18, rr * 1.18, ok, 0, TAU, 40);
    c.stroke();
    chordCircle(c, O, rcx, rcy, rr, st(a, 0.15, 0.6), LW(O, 0.6), -0.4 + dp * 0.3);
    // number rails and cards
    const cw = BW * 0.74,
      cx0 = bx + (BW - cw) / 2,
      y0 = by + BW * 0.72,
      nums = ['1', '2', '4', '8', '16', '31'];
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let k = 0; k < 6; k++) {
      const yy = y0 + k * ch * 1.22,
        s = st(a, 0.25 + k * 0.08, 0.18);
      c.globalAlpha = fa;
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.6);
      c.beginPath();
      seg(c, cx0 - BW * 0.04, yy + ch * 1.08, cx0 + cw + BW * 0.04, yy + ch * 1.08, ok, 0, 5);
      c.stroke();
      if (s <= 0) continue;
      const X = cx0 + (1 - s) * BW * 0.5;
      c.globalAlpha = s;
      const Q = [
        [X, yy],
        [X + cw, yy],
        [X + cw, yy + ch],
        [X, yy + ch],
      ];
      kpoly(c, O, Q);
      c.strokeStyle = k == 5 ? acc : ink;
      c.lineWidth = LW(O, k == 5 ? 1.2 : 0.8);
      c.beginPath();
      poly(c, Q, ok, 1, 5);
      c.stroke();
      c.font = `bold ${ch * 0.74}px ${O.C.meta}`;
      c.fillStyle = k == 5 ? acc : ink;
      txt(c, nums[k], X + cw / 2, yy + ch * 0.54, ok, ch * 0.2);
    }
    // the expected 32, fallen against the ledge, struck through
    const s = st(a, 0.75, 0.2);
    if (s > 0) {
      const fx = nar ? bx - cw * 1.05 : bx + BW * 1.2,
        fy = by + BH + BW * 0.05,
        ro = -0.42 * s - 0.15,
        cs = Math.cos(ro),
        sn = Math.sin(ro),
        P = (u, v) => [fx + u * cs - v * sn, fy + u * sn + v * cs];
      c.globalAlpha = s;
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.8);
      c.beginPath();
      if (nar) seg(c, bx - BW * 0.06, fy, bx - BW * 0.06 - cw * 1.3, fy, ok, 0, 5);
      else seg(c, bx + BW * 1.06, fy, bx + BW * 1.06 + cw * 1.3, fy, ok, 0, 5);
      c.stroke();
      const Q = [P(0, 0), P(cw * 0.8, 0), P(cw * 0.8, -ch), P(0, -ch)];
      kpoly(c, O, Q);
      c.strokeStyle = ink2;
      c.beginPath();
      poly(c, Q, ok, 1, 5);
      c.stroke();
      const [tx, ty] = P(cw * 0.4, -ch * 0.48);
      if (ok(tx, ty, ch * 0.3)) {
        c.save();
        c.translate(tx, ty);
        c.rotate(ro);
        c.font = `bold ${ch * 0.62}px ${O.C.meta}`;
        c.fillStyle = ink2;
        c.fillText('32', 0, 0);
        c.strokeStyle = acc;
        c.lineWidth = LW(O, 1.3);
        c.beginPath();
        c.moveTo(-cw * 0.34, ch * 0.32);
        c.lineTo(cw * 0.34, -ch * 0.32);
        c.stroke();
        c.restore();
      }
    }
    reset(c);
  }
  // the third verse as a ledger: prime, in base 4, read in base 10, verdict
  function paterson(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      ps = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31],
      n = ps.length,
      LWd = Math.min(w * 0.42, S * 2.6),
      rh = Math.min(S * 2.7, h * 0.84) / (n + 1.8),
      fs = Math.max(7.5, rh * 0.6),
      x0 = rx(O) - LWd,
      top = O.cy - (rh * (n + 1.8)) / 2 + dp * S * 0.05,
      fa = st(a, 0, 0.35);
    const cx = [0.2, 0.47, 0.73, 0.9].map((u) => x0 + LWd * u);
    c.lineCap = 'round';
    c.strokeStyle = ink;
    c.globalAlpha = fa;
    knock(c, O, () => c.rect(x0, top, LWd, rh * (n + 1.8)));
    c.lineWidth = LW(O, 1.1);
    c.beginPath();
    seg(c, x0, top, x0 + LWd, top, ok, 0, 6);
    c.stroke();
    c.lineWidth = LW(O, 0.5);
    c.beginPath();
    seg(c, x0, top + 3 * sc, x0 + LWd, top + 3 * sc, ok, 0, 6);
    seg(c, x0, top + rh * 1.4, x0 + LWd, top + rh * 1.4, ok, 0, 6);
    seg(c, x0, top + rh * (n + 1.8), x0 + LWd, top + rh * (n + 1.8), ok, 0, 6);
    c.stroke();
    c.globalAlpha = fa * 0.35;
    c.beginPath();
    for (let k = 1; k <= n; k++) {
      const y = top + rh * (1.4 + k);
      seg(c, x0, y, x0 + LWd, y, ok, 0, 6);
    }
    for (const u of [0.34, 0.61, 0.82]) {
      const x = x0 + LWd * u;
      seg(c, x, top + rh * 0.2, x, top + rh * (n + 1.6), ok, 0, 6);
    }
    c.stroke();
    c.globalAlpha = fa;
    c.strokeStyle = acc;
    c.lineWidth = LW(O, 0.7);
    c.beginPath();
    seg(c, x0 + LWd * 0.06, top + rh * 0.1, x0 + LWd * 0.06, top + rh * (n + 1.7), ok, 0, 6);
    c.stroke();
    c.font = `italic ${Math.min(fs * 0.9, LWd * 0.055)}px ${O.C.meta}`;
    c.fillStyle = ink2;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    [
      ['prime', 0],
      ['base 4', 1],
      ['base 10', 2],
    ].forEach(([s, i]) => txt(c, s, cx[i], top + rh * 0.75, ok, fs * 0.3));
    for (let k = 0; k < n; k++) {
      const s = st(a, 0.2 + k * 0.055, 0.12);
      if (s <= 0) continue;
      const pr = ps[k],
        q = b4(pr),
        last = k == n - 1,
        y = top + rh * (1.4 + k + 0.55);
      c.globalAlpha = s;
      c.font = `${fs}px ${MONO}`;
      c.fillStyle = last ? acc : ink;
      txt(c, String(pr), cx[0], y, ok, fs * 0.3);
      c.fillStyle = ink2;
      subTxt(c, q, '4', cx[1], y, fs, ok, 'center');
      c.fillStyle = last ? acc : ink;
      txt(c, q, cx[2], y, ok, fs * 0.3);
      const vx = cx[3],
        r = fs * 0.35;
      c.lineWidth = LW(O, last ? 1.3 : 0.9);
      c.strokeStyle = last ? acc : ink;
      c.beginPath();
      if (!last) {
        seg(c, vx - r, y, vx - r * 0.3, y + r * 0.7, ok, 0, 3);
        seg(c, vx - r * 0.3, y + r * 0.7, vx + r * 1.1, y - r * 0.9, ok, 0, 3);
      } else {
        seg(c, vx - r, y - r, vx + r, y + r, ok, 0, 3);
        seg(c, vx - r, y + r, vx + r, y - r, ok, 0, 3);
      }
      c.stroke();
    }
    const s = st(a, 0.85, 0.15);
    if (s > 0) {
      c.globalAlpha = s;
      c.font = `italic ${fs * 1.05}px ${O.C.meta}`;
      c.fillStyle = acc;
      c.textAlign = 'right';
      txt(c, '133 = 7 × 19', x0 + LWd, top + rh * (n + 1.8) + fs * 1.1, ok, fs * 0.4);
      const yr = top + rh * (1.4 + n);
      c.strokeStyle = acc;
      c.lineWidth = LW(O, 0.8);
      c.beginPath();
      trace(c, 40, (t) => [x0 + LWd * (0.1 + 0.86 * t * s), yr - rh * 0.06 + Math.sin(t * 28) * rh * 0.05], ok, 0);
      c.stroke();
    }
    reset(c);
  }
  K.register('foolya', { id: 'verses', label: 'Three verses', draw: verses });
  K.register('foolya', { id: 'hymn', label: 'Hymn board', draw: hymn });
  K.register('foolya', { id: 'paterson', label: 'Base-4 ledger', draw: paterson });

  /* ================= AIN'T NO TWIN PRIMES ================= */
  const TW = [];
  for (const q of PR) if (isP(q + 2) && TW.length < 26) TW.push(q);
  // the sun going down: 26 twin rays (the bridge's 26 repeats), each a pair of lines labelled with a twin pair
  function sunset(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      r = Math.min(S * 0.46, w * 0.095),
      cx = rx(O) - Math.min(S * 1.45, w * 0.26),
      hz = O.cy + S * 0.62,
      cy = hz + r * (0.12 + 0.6 * (1 - sm(a)) + cl(dp, -1, 1) * 0.35),
      fa = st(a, 0, 0.4);
    const xL = cx - Math.min(S * 2.3, w * 0.42),
      xR = rx(O);
    c.lineCap = 'round';
    c.strokeStyle = ink;
    c.globalAlpha = fa;
    c.lineWidth = LW(O, 1);
    c.beginPath();
    seg(c, xL, hz, xR, hz, ok, 0, 6);
    c.stroke();
    const okU = (x, y, rr) => y < hz - 1.5 && ok(x, y, rr);
    // the sun: double rim and banded hatching that opens toward the horizon
    c.lineWidth = LW(O, 1.1);
    c.beginPath();
    ell(c, cx, cy, r, r, okU, 0, TAU, 64);
    c.stroke();
    c.lineWidth = LW(O, 0.5);
    c.beginPath();
    ell(c, cx, cy, r * 1.07, r * 1.07, okU, 0, TAU, 64);
    c.stroke();
    c.strokeStyle = acc;
    c.lineWidth = LW(O, 0.9);
    c.beginPath();
    for (let k = 0; k < 16; k++) {
      const t = k / 15,
        yy = cy - r * 0.95 + t * t * r * 1.9;
      if (yy > hz - 2) break;
      const hw = Math.sqrt(Math.max(0, r * r - (yy - cy) ** 2)) * 0.95;
      seg(c, cx - hw, yy, cx + hw, yy, okU, 0, 5);
    }
    c.stroke();
    // the rays
    const d = Math.max(1.3, 1.7 * sc),
      fs = Math.max(7, Math.min(S * 0.062, r * 0.17)),
      pi = new Path2D(),
      pa = new Path2D(),
      lab = [];
    for (let k = 0; k < 26; k++) {
      const s = st(a, 0.2 + k * 0.022, 0.15);
      if (s <= 0) continue;
      const an = PI + ((k + 0.5) / 26) * PI,
        ca = Math.cos(an),
        sa = Math.sin(an),
        q = TW[k],
        r0 = r * 1.2,
        r1 = r * (1.5 + 0.85 * Math.sqrt(q / 571)),
        re = r0 + (r1 - r0) * s;
      for (const [P, o] of [
        [pi, -d],
        [pa, d],
      ]) {
        const ox = -sa * o,
          oy = ca * o;
        trace(
          P,
          12,
          (t) => {
            const rr = r0 + (re - r0) * t;
            return [cx + ca * rr + ox, cy + sa * rr + oy];
          },
          okU,
          0,
        );
      }
      const ex = r1 + fs * 0.6;
      if (s > 0.9) lab.push([cx + ca * ex, cy + sa * ex, an, `${q}·${q + 2}`, k]);
    }
    c.globalAlpha = fa;
    c.lineWidth = LW(O, 0.75);
    c.strokeStyle = ink;
    c.stroke(pi);
    c.strokeStyle = acc;
    c.stroke(pa);
    const every = fs < 7.5 ? 2 : 1;
    c.font = `${fs}px ${MONO}`;
    c.textBaseline = 'middle';
    c.fillStyle = ink2;
    for (const [x, y, an, s, k] of lab) {
      if (k % every && k != 25) continue;
      const left = Math.cos(an) < 0;
      if (y > hz - fs * 0.6 || !ok(x, y, fs * 0.35)) continue;
      c.save();
      c.translate(x, y);
      c.rotate(left ? an + PI : an);
      c.textAlign = left ? 'right' : 'left';
      c.fillText(s, 0, 0);
      c.restore();
    }
    // reflection: broken strokes on the water, an accent column under the sun, rippling with p
    c.lineWidth = LW(O, 0.6);
    for (const pass of [0, 1]) {
      c.strokeStyle = pass ? acc : ink;
      c.globalAlpha = fa * (pass ? 0.9 : 0.45);
      c.beginPath();
      for (let j = 0; j < 9; j++) {
        const yy = hz + (j + 1) * Math.max(4, 5.5 * sc) * (1 + j * 0.12);
        if (yy > O.h - 18) break;
        const sh = Math.sin(p * 3 + j * 1.3) * r * 0.12;
        if (pass) {
          const hw = r * (0.95 - j * 0.08) * (1 - 0.3 * cl(dp, 0, 1));
          if (hw < 2) continue;
          for (let q = 0; q < 3; q++) {
            const x1 = cx - hw + sh + q * hw * 0.7;
            seg(c, x1, yy, x1 + hw * 0.5, yy, ok, 0, 5);
          }
        } else
          for (let q = 0; q < 7; q++) {
            const x1 = xL + (xR - xL) * R(j * 7 + q, 51) + sh,
              l = S * (0.08 + 0.12 * R(j * 7 + q, 52));
            if (Math.abs(x1 - cx) < r * 1.1) continue;
            seg(c, x1, yy, Math.min(xR, x1 + l), yy, ok, 0, 5);
          }
      }
      c.stroke();
    }
    reset(c);
  }
  // dividers on a log scale: closing from 70,000,000 (2013) to 246 (2014); 246 down to 2 is still open
  function bound(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      PW = Math.min(w * 0.42, S * 3.3),
      xL = rx(O) - PW,
      y0 = O.cy + S * 0.5,
      bh = Math.max(10, S * 0.15),
      X = (u) => xL + (PW * (u + 0.15)) / 8.3,
      fa = st(a, 0, 0.4),
      xe = xL + PW * sm(a * 1.6);
    const L2 = Math.log10(2),
      LZ = Math.log10(7e7),
      LP = Math.log10(246);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    c.globalAlpha = fa;
    knock(c, O, () => c.rect(xL, y0, xe - xL, bh));
    c.lineWidth = LW(O, 1.1);
    c.beginPath();
    poly(
      c,
      [
        [xL, y0],
        [xe, y0],
        [xe, y0 + bh],
        [xL, y0 + bh],
      ],
      ok,
      1,
      6,
    );
    c.stroke();
    c.lineWidth = LW(O, 0.55);
    c.beginPath();
    const labs = ['1', '10', '100', '1k', '10k', '100k', '1M', '10M', '100M'];
    for (let dcd = 0; dcd <= 8; dcd++)
      for (let m = 1; m < 10; m++) {
        if (dcd == 8 && m > 1) break;
        const x = X(dcd + Math.log10(m));
        if (x > xe) continue;
        seg(c, x, y0, x, y0 + bh * (m == 1 ? 0.62 : m == 5 ? 0.4 : 0.26), ok, 0, 20);
      }
    c.stroke();
    const fs = Math.max(7, Math.min(S * 0.07, PW * 0.026));
    c.font = `${fs}px ${MONO}`;
    c.textAlign = 'center';
    c.textBaseline = 'top';
    c.fillStyle = ink2;
    for (let dcd = 0; dcd <= 8; dcd++) {
      const x = X(dcd);
      if (x < xe) txt(c, labs[dcd], x, y0 + bh + fs * 0.45, ok, fs * 0.4);
    }
    // what is left to prove: 2 to 246, hatched in the accent
    const hs = st(a, 0.55, 0.3);
    if (hs > 0) {
      c.strokeStyle = acc;
      c.lineWidth = LW(O, 0.6);
      c.globalAlpha = hs;
      c.beginPath();
      const xa = X(L2),
        xb = xa + (X(LP) - xa) * hs,
        gp = Math.max(3, 4 * sc);
      for (let x = xa; x < xb + bh; x += gp) {
        const x1 = Math.max(xa, x - bh),
          x2 = Math.min(xb, x);
        if (x2 > x1) seg(c, x2, y0 + (x - x2), x1, y0 + (x - x1), ok, 0, 5);
      }
      c.stroke();
    }
    // twin-pair hops at the small end
    const tw = st(a, 0.35, 0.3);
    if (tw > 0) {
      c.strokeStyle = acc;
      c.lineWidth = LW(O, 0.9);
      c.globalAlpha = tw;
      c.beginPath();
      for (const q of [3, 5, 11, 17, 29, 41, 59, 71]) {
        const x1 = X(Math.log10(q)),
          x2 = X(Math.log10(q + 2)),
          hh = Math.max(4 * sc, (x2 - x1) * 0.6) * tw;
        trace(c, 10, (t) => [x1 + (x2 - x1) * t, y0 - 2 * sc - Math.sin(t * PI) * hh], ok, 0);
      }
      c.stroke();
    }
    // the marks
    const mk = (u, top, lab, col, s) => {
      if (s <= 0) return;
      const x = X(u),
        yt = y0 - S * top;
      c.globalAlpha = s;
      c.strokeStyle = col;
      c.lineWidth = LW(O, 0.7);
      c.beginPath();
      seg(c, x, y0 - 2 * sc, x, yt + fs * 0.3, ok, 0, 4);
      c.stroke();
      c.textBaseline = 'bottom';
      c.textAlign = lab[2];
      const tx = x + (lab[2] == 'left' ? 4 : -4) * O.sc;
      c.fillStyle = col;
      c.font = `italic ${fs * 1.3}px ${O.C.meta}`;
      txt(c, lab[0], tx, yt + fs * 1.3, ok, fs * 0.4);
      if (lab[1]) {
        c.font = `${fs * 0.9}px ${MONO}`;
        c.fillStyle = ink2;
        txt(c, lab[1], tx, yt, ok, fs * 0.3);
      }
      c.textAlign = 'center';
    };
    mk(LZ, 0.3, ['70,000,000', '2013', 'right'], ink, st(a, 0.3, 0.2));
    mk(LP, 0.26, ['246', '2014', 'left'], ink, st(a, 0.45, 0.2));
    // a brace under the open stretch, 2 to 246, with its question mark
    const bs = st(a, 0.65, 0.2);
    if (bs > 0) {
      const xa = X(L2),
        xb = X(LP),
        yb = y0 + bh + fs * 1.9,
        dd = fs * 0.5,
        xm = (xa + xb) / 2;
      c.globalAlpha = bs;
      c.strokeStyle = acc;
      c.lineWidth = LW(O, 0.9);
      c.beginPath();
      trace(
        c,
        24,
        (t) => {
          const x = xa + (xb - xa) * t,
            e = Math.min(t, 1 - t) * 2;
          return [
            x,
            yb + dd * Math.min(1, e * 4) + (Math.abs(t - 0.5) < 0.06 ? dd * (1 - Math.abs(t - 0.5) / 0.06) : 0),
          ];
        },
        ok,
        0,
      );
      c.stroke();
      c.fillStyle = acc;
      c.font = `italic ${fs * 1.4}px ${O.C.meta}`;
      c.textBaseline = 'top';
      txt(c, '2 ?', xm, yb + dd * 2.3, ok, fs * 0.4);
    }
    // the dividers: left point on 2, right point closing from 70 million to 246 as the entry arrives
    const t = sm(cl(1 + dp * 1.6, 0, 1)),
      ur = LZ + (LP - LZ) * t,
      xa = X(L2),
      xb = X(ur),
      Lg = (X(LZ) - xa) * 0.52,
      hs2 = (xb - xa) / 2,
      ht = Math.sqrt(Math.max(0, Lg * Lg - hs2 * hs2)),
      ax = (xa + xb) / 2,
      ay = y0 - 2 * sc - ht,
      ds = st(a, 0.15, 0.35);
    if (ds > 0) {
      c.globalAlpha = ds;
      if (t > 0.05) {
        c.strokeStyle = ink2;
        c.lineWidth = LW(O, 0.5);
        c.setLineDash([3 * sc, 3 * sc]);
        c.beginPath();
        const gx = X(LZ),
          gh = Math.sqrt(Math.max(0, Lg * Lg - ((gx - xa) / 2) ** 2));
        seg(c, (xa + gx) / 2, y0 - 2 * sc - gh, gx, y0 - 2 * sc, ok, 0, 4);
        c.stroke();
        c.setLineDash([]);
      }
      const leg = (tx, ty) => {
        const dx = tx - ax,
          dy = ty - ay,
          L = Math.hypot(dx, dy) || 1,
          nx = -dy / L,
          ny = dx / L,
          wd = Lg * 0.03,
          kx = ax + dx * 0.9,
          ky = ay + dy * 0.9;
        const Q = [
          [ax + nx * wd, ay + ny * wd],
          [kx + nx * wd * 0.45, ky + ny * wd * 0.45],
          [kx - nx * wd * 0.45, ky - ny * wd * 0.45],
          [ax - nx * wd, ay - ny * wd],
        ];
        kpoly(c, O, Q);
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 0.9);
        c.beginPath();
        poly(c, Q, ok, 1, 5);
        c.stroke();
        c.lineWidth = LW(O, 0.45);
        c.beginPath();
        seg(c, ax + dx * 0.1, ay + dy * 0.1, kx, ky, ok, 0, 5);
        c.stroke();
        c.lineWidth = LW(O, 0.8);
        c.beginPath();
        seg(c, kx, ky, tx, ty, ok, 0, 3);
        c.stroke();
      };
      leg(xa, y0 - 2 * sc);
      leg(xb, y0 - 2 * sc);
      const hr = Lg * 0.055;
      knock(c, O, () => c.arc(ax, ay, hr, 0, TAU));
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 1);
      c.beginPath();
      ell(c, ax, ay, hr, hr, ok, 0, TAU, 24);
      c.stroke();
      c.fillStyle = ink;
      if (ok(ax, ay, 2)) {
        c.beginPath();
        c.arc(ax, ay, hr * 0.3, 0, TAU);
        c.fill();
      }
      const kw = hr * 0.55,
        kh = hr * 2.4,
        Hq = [
          [ax - kw, ay - hr * 0.9],
          [ax + kw, ay - hr * 0.9],
          [ax + kw, ay - hr * 0.9 - kh],
          [ax - kw, ay - hr * 0.9 - kh],
        ];
      kpoly(c, O, Hq);
      c.lineWidth = LW(O, 0.8);
      c.beginPath();
      poly(c, Hq, ok, 1, 4);
      c.lineWidth = LW(O, 0.4);
      for (let k = 1; k < 6; k++) {
        const yy = ay - hr * 0.9 - (kh * k) / 6;
        seg(c, ax - kw, yy, ax + kw, yy, ok, 0, 4);
      }
      c.stroke();
    }
    reset(c);
  }
  // sieve of Eratosthenes, 1..100: composites struck out, twin primes circled and bowed in the accent
  function sieve(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      Bd = Math.min(S * 2.1, w * 0.38, h * 0.62),
      q = Bd / 10,
      bx = rx(O) - Bd,
      by = O.cy - Bd * 0.5 + dp * S * 0.07,
      fa = sm(a * 2);
    const spf = (n) => {
      for (let d = 2; d * d <= n; d++) if (n % d == 0) return d;
      return n;
    };
    c.strokeStyle = ink;
    c.lineCap = 'butt';
    c.globalAlpha = fa;
    const box = (m, l) => {
      c.lineWidth = l;
      c.beginPath();
      poly(
        c,
        [
          [bx - m, by - m],
          [bx + Bd + m, by - m],
          [bx + Bd + m, by + Bd + m],
          [bx - m, by + Bd + m],
        ],
        ok,
        1,
        5,
      );
      c.stroke();
    };
    knock(c, O, () => c.rect(bx, by, Bd, Bd));
    box(q * 0.16, LW(O, 2.2));
    box(0, LW(O, 0.7));
    c.lineWidth = LW(O, 0.4);
    c.beginPath();
    for (let i = 1; i < 10; i++) {
      seg(c, bx + i * q, by, bx + i * q, by + Bd, ok, 0, 6);
      seg(c, bx, by + i * q, bx + Bd, by + i * q, ok, 0, 6);
    }
    c.stroke();
    const fs = q * 0.36;
    c.font = `${fs}px ${MONO}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const tw = new Set();
    for (let n = 2; n <= 98; n++)
      if (isP(n) && isP(n + 2)) {
        tw.add(n);
        tw.add(n + 2);
      }
    const ord = { 2: 0, 3: 1, 5: 2, 7: 3 },
      cen = (n) => [bx + (((n - 1) % 10) + 0.5) * q, by + ((((n - 1) / 10) | 0) + 0.5) * q];
    c.lineCap = 'round';
    const sk = new Path2D(),
      ci = new Path2D(),
      ca = new Path2D();
    for (let n = 1; n <= 100; n++) {
      const [x, y] = cen(n);
      if (!ok(x, y, q * 0.4)) continue;
      const pr = isP(n);
      c.fillStyle = pr ? (tw.has(n) ? acc : ink) : ink2;
      c.globalAlpha = fa * (pr ? 1 : 0.75);
      c.fillText(String(n), x, y + fs * 0.05);
      if (n > 1 && !pr) {
        const s = sm((a - 0.3 - ord[spf(n)] * 0.13 - (n / 100) * 0.08) / 0.1);
        if (s > 0) {
          const d = q * 0.3;
          sk.moveTo(x - d, y + d);
          sk.lineTo(x - d + 2 * d * s, y + d - 2 * d * s);
        }
      }
      if (pr) {
        const s = st(a, 0.75, 0.12);
        if (s > 0) {
          const P = tw.has(n) ? ca : ci,
            r = q * 0.38;
          P.moveTo(x + r, y);
          P.arc(x, y, r, 0, TAU * s);
        }
      }
    }
    c.globalAlpha = 1;
    c.lineWidth = LW(O, 0.7);
    c.strokeStyle = ink2;
    c.stroke(sk);
    c.strokeStyle = ink;
    c.stroke(ci);
    c.lineWidth = LW(O, 1.1);
    c.strokeStyle = acc;
    c.stroke(ca);
    const s = st(a, 0.85, 0.12);
    if (s > 0) {
      c.lineWidth = LW(O, 1);
      c.strokeStyle = acc;
      c.beginPath();
      for (const n of tw) {
        if (!tw.has(n + 2) || !isP(n + 2)) continue;
        const [x1, y1] = cen(n),
          [x2, y2] = cen(n + 2);
        if (y1 != y2) continue;
        trace(
          c,
          12,
          (t) => {
            t *= s;
            return [x1 + (x2 - x1) * t, y1 - q * 0.42 - Math.sin(t * PI) * q * 0.18];
          },
          ok,
          0,
        );
      }
      c.stroke();
    }
    reset(c);
  }
  K.register('twinprimes', { id: 'sunset', label: 'Setting sun', draw: sunset });
  K.register('twinprimes', { id: 'bound', label: 'Bounded gaps', draw: bound });
  K.register('twinprimes', { id: 'sieve', label: 'Sieve to 100', draw: sieve });

  /* ================= THE LIZZIE BENNET DIARIES ================= */
  // costume theatre: hat stand with Mrs Bennet's garden hat, Darcy's newsie cap and bowtie; side table with Bing's head mirror, Mr Bennet's pipe, Jane's pink flower
  function costume(c, O) {
    const { w, h, S, p, a, ok, ink, acc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      H = Math.min(S * 2.4, h * 0.78, w * 0.62),
      U = H / 2.4,
      xs = rx(O) - U * 0.9,
      yf = O.cy + H * 0.52,
      top = yf - H,
      fa = st(a, 0, 0.35),
      sw = Math.sin(p * 1.7) * 0.05;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    c.globalAlpha = fa;
    c.lineWidth = LW(O, 0.7);
    c.beginPath();
    seg(c, xs - U * 2.6, yf, xs + U * 0.85, yf, ok, 0, 6);
    c.stroke();
    // the stand: pole, splayed feet, finial, four hooks
    c.lineWidth = LW(O, 1.6);
    c.beginPath();
    seg(c, xs, yf - U * 0.12, xs, top + U * 0.12, ok, 0, 5);
    c.stroke();
    c.lineWidth = LW(O, 0.5);
    c.beginPath();
    seg(c, xs + U * 0.035, yf - U * 0.15, xs + U * 0.035, top + U * 0.2, ok, 0, 5);
    c.stroke();
    c.lineWidth = LW(O, 1.2);
    c.beginPath();
    for (const s of [-1, 1])
      trace(
        c,
        14,
        (t) => [xs + s * U * 0.4 * t, yf - U * 0.14 + t * U * 0.14 - Math.sin(t * PI) * U * 0.05],
        ok,
        0,
      );
    seg(c, xs, yf - U * 0.12, xs + U * 0.05, yf + U * 0.03, ok, 0, 4);
    c.stroke();
    c.beginPath();
    ell(c, xs, top + U * 0.05, U * 0.07, U * 0.07, ok, 0, TAU, 16);
    c.stroke();
    const hooks = [
        [-1, top + U * 0.34],
        [1, top + U * 0.3],
        [-1, top + U * 0.64],
        [1, top + U * 0.6],
      ],
      hk = [];
    c.lineWidth = LW(O, 1);
    c.beginPath();
    for (const [s, y] of hooks) {
      trace(
        c,
        14,
        (t) => [
          xs + s * U * 0.26 * Math.sin(t * PI * 0.75),
          y - U * 0.05 + t * U * 0.04 - Math.sin(t * PI) * U * 0.07,
        ],
        ok,
        0,
      );
      hk.push([xs + s * U * 0.26 * Math.sin(PI * 0.75), y - U * 0.01]);
    }
    c.stroke();
    const fillPts = (f, n) =>
      knock(c, O, () => {
        for (let i = 0; i <= n; i++) {
          const q = f(i / n);
          i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]);
        }
      });
    // Mrs Bennet's floppy garden hat, hung by its crown on the upper left hook: wavy brim, domed crown, ribbon band and tails
    const s1 = st(a, 0.15, 0.3);
    if (s1 > 0) {
      const [hx, hy] = hk[0],
        ro = -0.22 + sw,
        cs = Math.cos(ro),
        sn = Math.sin(ro),
        bw = U * 0.6,
        P = (u, v) => [hx + u * cs - v * sn, hy + u * sn + v * cs],
        cy0 = bw * 0.62;
      c.globalAlpha = s1;
      const brim = (t) => {
        const an = t * TAU,
          rr = 1 + 0.06 * Math.sin(an * 7 + 1);
        return P(
          Math.cos(an) * bw * rr,
          cy0 + Math.sin(an) * bw * 0.4 * rr + Math.max(0, Math.sin(an)) * bw * 0.06,
        );
      };
      fillPts(brim, 56);
      c.lineWidth = LW(O, 1);
      c.beginPath();
      trace(c, 72, brim, ok, 0);
      c.stroke();
      c.lineWidth = LW(O, 0.4);
      c.beginPath();
      for (let k = 0; k < 22; k++) {
        const t = 0.08 + k * 0.038,
          [x1, y1] = brim(t),
          an = t * TAU,
          q = P(Math.cos(an) * bw * 0.82, cy0 + Math.sin(an) * bw * 0.33);
        seg(c, x1, y1, q[0], q[1], ok, 0, 4);
      }
      c.stroke();
      const cr = bw * 0.42,
        cb = cy0 - bw * 0.02,
        crown = (t) => {
          const an = PI + t * PI;
          return P(Math.cos(an) * cr, cb + Math.sin(an) * bw * 0.6);
        };
      knock(c, O, () => {
        for (let i = 0; i <= 24; i++) {
          const q = crown(i / 24);
          i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]);
        }
        for (let i = 0; i <= 12; i++) {
          const an = (i / 12) * PI,
            q = P(Math.cos(an) * cr, cb + Math.sin(an) * cr * 0.36);
          c.lineTo(q[0], q[1]);
        }
      });
      c.lineWidth = LW(O, 1);
      c.beginPath();
      trace(c, 30, crown, ok, 0);
      trace(
        c,
        16,
        (t) => {
          const an = t * PI;
          return P(Math.cos(an) * cr, cb + Math.sin(an) * cr * 0.36);
        },
        ok,
        0,
      );
      c.stroke();
      c.lineWidth = LW(O, 0.4);
      c.beginPath();
      for (let k = 0; k < 6; k++) {
        const u = cr * (0.35 + k * 0.11);
        trace(
          c,
          8,
          (t) =>
            P(
              u,
              cb -
                bw * 0.6 * Math.sqrt(Math.max(0, 1 - (u / cr) ** 2)) * (1 - t) +
                cr * 0.36 * Math.sqrt(Math.max(0, 1 - (u / cr) ** 2)) * t * 0.6,
            ),
          ok,
          0,
        );
      }
      c.stroke();
      c.strokeStyle = acc;
      c.lineWidth = LW(O, 2.4);
      c.beginPath();
      trace(
        c,
        16,
        (t) => {
          const an = t * PI;
          return P(Math.cos(an) * cr * 1.01, cb - bw * 0.1 + Math.sin(an) * cr * 0.36);
        },
        ok,
        0,
      );
      c.stroke();
      c.lineWidth = LW(O, 1.2);
      c.beginPath();
      const bk = P(cr * 0.85, cb - bw * 0.02);
      ell(c, bk[0] - U * 0.05, bk[1], U * 0.05, U * 0.03, ok, 0, TAU, 12, ro + 0.4);
      ell(c, bk[0] + U * 0.05, bk[1], U * 0.05, U * 0.03, ok, 0, TAU, 12, ro - 0.4);
      trace(c, 12, (t) => P(cr * 0.85 + t * bw * 0.08, cb + t * bw * 0.55 + Math.sin(t * 5) * bw * 0.03), ok, 0);
      trace(c, 12, (t) => P(cr * 0.8 - t * bw * 0.02, cb + t * bw * 0.62), ok, 0);
      c.stroke();
      c.strokeStyle = ink;
    }
    // Darcy's newsie cap, in profile on the upper right hook: full crown overhanging a short peak, seams, top button
    const s2 = st(a, 0.25, 0.3);
    if (s2 > 0) {
      const [hx, hy] = hk[1],
        ro = 0.12 - sw,
        cs = Math.cos(ro),
        sn = Math.sin(ro),
        W = U * 0.5,
        Hc = U * 0.2,
        P = (u, v) => {
          u -= W * 0.3;
          v += Hc * 1.02;
          return [hx + u * cs - v * sn, hy + u * sn + v * cs];
        };
      c.globalAlpha = s2;
      const crw = crv(
        [
          [0, 0],
          [-W * 0.06, -Hc * 0.55],
          [W * 0.18, -Hc * 0.98],
          [W * 0.62, -Hc * 1.08],
          [W * 1.06, -Hc * 0.78],
          [W * 1.14, -Hc * 0.38],
          [W * 0.96, -Hc * 0.06],
          [W, 0],
        ].map((q) => P(q[0], q[1])),
      );
      const peak = [P(W * 0.78, 0), P(W * 1.36, Hc * 0.22), P(W * 1.3, Hc * 0.36), P(W * 0.74, Hc * 0.14)];
      kpoly(c, O, peak);
      c.lineWidth = LW(O, 1);
      c.beginPath();
      poly(c, peak, ok, 1, 3);
      c.stroke();
      fillPts(crw, 40);
      c.beginPath();
      trace(c, 50, crw, ok, 0);
      const b0 = P(0, 0),
        b1 = P(W, 0);
      seg(c, b0[0], b0[1], b1[0], b1[1], ok, 0, 3);
      c.stroke();
      c.lineWidth = LW(O, 0.55);
      c.beginPath();
      const bt = P(W * 0.5, -Hc * 1.06);
      for (const u of [0.12, 0.42, 0.8]) {
        const e = P(W * u, 0);
        trace(
          c,
          12,
          (t) => [
            bt[0] + (e[0] - bt[0]) * t + Math.sin(t * PI) * (u - 0.45) * W * 0.25,
            bt[1] + (e[1] - bt[1]) * t,
          ],
          ok,
          0,
        );
      }
      c.stroke();
      c.lineWidth = LW(O, 0.35);
      c.beginPath();
      for (let k = 0; k < 5; k++) {
        const q1 = P(W * (0.82 + k * 0.06), -Hc * (0.7 - k * 0.1)),
          q2 = P(W * (0.86 + k * 0.05), -Hc * (0.2 - k * 0.02));
        seg(c, q1[0], q1[1], q2[0], q2[1], ok, 0, 3);
      }
      c.stroke();
      if (ok(bt[0], bt[1], 3)) {
        c.fillStyle = ink;
        c.beginPath();
        c.arc(bt[0], bt[1], U * 0.022, 0, TAU);
        c.fill();
      }
    }
    // his bowtie, from the lower right hook
    const s3 = st(a, 0.35, 0.3);
    if (s3 > 0) {
      const [hx, hy] = hk[3],
        bwid = U * 0.22,
        ty = hy + U * 0.2 + sw * U;
      c.globalAlpha = s3;
      c.lineWidth = LW(O, 0.6);
      c.beginPath();
      seg(c, hx, hy, hx, ty - U * 0.04, ok, 0, 3);
      c.stroke();
      const L = [
          [hx, ty],
          [hx - bwid, ty - bwid * 0.42],
          [hx - bwid * 0.92, ty + bwid * 0.4],
        ],
        Rr = [
          [hx, ty],
          [hx + bwid, ty - bwid * 0.42],
          [hx + bwid * 0.92, ty + bwid * 0.4],
        ];
      kpoly(c, O, L);
      kpoly(c, O, Rr);
      c.lineWidth = LW(O, 1);
      c.beginPath();
      poly(c, L, ok, 1, 4);
      poly(c, Rr, ok, 1, 4);
      c.stroke();
      c.lineWidth = LW(O, 0.4);
      c.beginPath();
      for (let k = 1; k < 5; k++) {
        const f = k / 5;
        seg(c, hx - bwid * f, ty - bwid * 0.42 * f, hx - bwid * 0.92 * f, ty + bwid * 0.4 * f, ok, 0, 3);
        seg(c, hx + bwid * f, ty - bwid * 0.42 * f, hx + bwid * 0.92 * f, ty + bwid * 0.4 * f, ok, 0, 3);
      }
      c.stroke();
      const kn = [
        [hx - bwid * 0.14, ty - bwid * 0.2],
        [hx + bwid * 0.14, ty - bwid * 0.2],
        [hx + bwid * 0.14, ty + bwid * 0.2],
        [hx - bwid * 0.14, ty + bwid * 0.2],
      ];
      kpoly(c, O, kn);
      c.lineWidth = LW(O, 1);
      c.beginPath();
      poly(c, kn, ok, 1, 3);
      c.stroke();
    }
    // side table with the head mirror, the pipe, the flower
    const s4 = st(a, 0.2, 0.3);
    if (s4 > 0) {
      const tx = xs - U * 1.6 + dp * U * 0.06,
        ty = yf - U * 0.62,
        tw = U * 0.7;
      c.globalAlpha = s4;
      knock(c, O, () => c.ellipse(tx, ty, tw, tw * 0.2, 0, 0, TAU));
      c.lineWidth = LW(O, 1);
      c.beginPath();
      ell(c, tx, ty, tw, tw * 0.2, ok);
      seg(c, tx - tw, ty, tx - tw, ty + U * 0.05, ok, 0, 4);
      seg(c, tx + tw, ty, tx + tw, ty + U * 0.05, ok, 0, 4);
      ell(c, tx, ty + U * 0.05, tw, tw * 0.2, ok, 0, PI, 24);
      c.stroke();
      c.lineWidth = LW(O, 1.3);
      c.beginPath();
      seg(c, tx, ty + tw * 0.2 + U * 0.05, tx, yf - U * 0.04, ok, 0, 5);
      for (const s of [-1, 1]) trace(c, 10, (t) => [tx + s * tw * 0.5 * t, yf - U * 0.04 + t * U * 0.04], ok, 0);
      c.stroke();
      // Bing's head mirror: band and round reflector with its sight hole
      const mx = tx - tw * 0.45,
        my = ty - U * 0.17;
      c.lineWidth = LW(O, 0.9);
      c.beginPath();
      ell(c, mx + U * 0.12, ty - U * 0.02, U * 0.26, U * 0.07, ok, 0, TAU, 30);
      c.stroke();
      const mr = U * 0.15;
      knock(c, O, () => c.ellipse(mx, my, mr * 0.55, mr, 0, 0, TAU));
      c.lineWidth = LW(O, 1);
      c.beginPath();
      ell(c, mx, my, mr * 0.55, mr, ok, 0, TAU, 30);
      ell(c, mx, my, mr * 0.4, mr * 0.78, ok, 0, TAU, 24);
      c.stroke();
      c.lineWidth = LW(O, 0.4);
      c.beginPath();
      for (let k = 1; k < 5; k++)
        ell(
          c,
          mx + mr * 0.04 * k,
          my,
          mr * 0.4 * (1 - k * 0.18),
          mr * 0.78 * (1 - k * 0.18),
          ok,
          -PI * 0.4,
          PI * 0.4,
          10,
        );
      c.stroke();
      c.fillStyle = ink;
      if (ok(mx, my, 2)) {
        c.beginPath();
        c.ellipse(mx, my, mr * 0.07, mr * 0.12, 0, 0, TAU);
        c.fill();
      }
      // Mr Bennet's pipe
      const px = tx + tw * 0.05,
        py = ty - U * 0.02;
      c.lineWidth = LW(O, 1);
      const bowl = [
        [px, py],
        [px + U * 0.12, py],
        [px + U * 0.135, py - U * 0.17],
        [px - U * 0.015, py - U * 0.17],
      ];
      kpoly(c, O, bowl);
      c.beginPath();
      poly(c, bowl, ok, 1, 3);
      ell(c, px + U * 0.06, py - U * 0.17, U * 0.075, U * 0.02, ok, 0, TAU, 16);
      trace(
        c,
        16,
        (t) => [px - t * U * 0.36, py - U * 0.05 - Math.sin(t * PI * 0.8) * U * 0.06 + t * U * 0.02],
        ok,
        0,
      );
      trace(c, 16, (t) => [px - t * U * 0.36, py - U * 0.01 - Math.sin(t * PI * 0.8) * U * 0.06], ok, 0);
      c.stroke();
      c.lineWidth = LW(O, 0.4);
      c.beginPath();
      for (let k = 1; k < 5; k++) {
        const x = px + (U * 0.12 * k) / 5;
        seg(c, x, py - 1, x + U * 0.004, py - U * 0.16, ok, 0, 4);
      }
      c.stroke();
      // Jane's pink flower
      const fx = tx + tw * 0.62,
        fy = ty - U * 0.1,
        fr = U * 0.11;
      c.fillStyle = acc;
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.6);
      for (let k = 0; k < 6; k++) {
        const an = (k / 6) * TAU + 0.3 + sw * 2,
          ex = fx + Math.cos(an) * fr * 0.62,
          ey = fy + Math.sin(an) * fr * 0.38;
        if (!ok(ex, ey, fr * 0.4)) continue;
        c.beginPath();
        c.ellipse(ex, ey, fr * 0.5, fr * 0.26, an, 0, TAU);
        c.fill();
        c.stroke();
      }
      if (ok(fx, fy, 3)) {
        c.fillStyle = O.paper || ink;
        c.beginPath();
        c.arc(fx, fy, fr * 0.18, 0, TAU);
        c.fill();
        c.stroke();
      }
      c.beginPath();
      trace(c, 10, (t) => [fx + t * U * 0.2, fy + fr * 0.3 + t * U * 0.06], ok, 0);
      c.stroke();
    }
    reset(c);
  }
  // the camera's frame on the bedroom: REC, episode counter to 100, 3:20, string lights, three matching T-shirts, the sofa
  function vlog(c, O) {
    const { w, h, S, p, a, ok, ink, acc, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      FW = Math.min(w * 0.46, S * 2.9, h * 1.1),
      FH = FW * 0.5625,
      x1 = rx(O),
      x0 = x1 - FW,
      y0 = O.cy - FH * 0.5 + dp * S * 0.04,
      y1 = y0 + FH,
      fa = st(a, 0, 0.4),
      par = dp * FW * 0.03;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 0.35);
    c.globalAlpha = 0.3 * fa;
    c.beginPath();
    const sp = Math.max(6, 8 * sc);
    for (let x = x0 + sp; x < x1; x += sp) {
      const v = sm(a * 2.2 - ((x - x0) / FW) * 0.9);
      if (v > 0) seg(c, x, y0 + FH * 0.03, x, y0 + FH * 0.03 + FH * 0.6 * v, ok, 0, 6);
    }
    c.stroke();
    const s0 = st(a, 0.35, 0.3);
    if (s0 > 0) {
      c.globalAlpha = s0;
      const A = [x0 + FW * 0.03, y0 + FH * 0.07],
        B = [x1 - FW * 0.03, y0 + FH * 0.1],
        sag = FH * 0.06,
        cat = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + Math.sin(t * PI) * sag];
      c.lineWidth = LW(O, 0.5);
      c.beginPath();
      trace(c, 50, (t) => cat(t * s0), ok, 0);
      c.stroke();
      for (let k = 1; k < 18; k++) {
        const t = k / 18;
        if (t > s0) break;
        const [x, y] = cat(t);
        if (!ok(x, y, 3 * sc)) continue;
        c.fillStyle = k % 3 ? ink : acc;
        c.beginPath();
        c.ellipse(x, y + 3 * sc, 1.5 * sc, 2.5 * sc, 0, 0, TAU);
        c.fill();
      }
    }
    // a rail with three matching T-shirts on hangers
    const ry = y0 + FH * 0.22;
    c.globalAlpha = fa;
    c.lineWidth = LW(O, 0.9);
    c.beginPath();
    seg(c, x0 + FW * 0.2 + par, ry, x0 + FW * 0.8 + par, ry, ok, 0, 5);
    c.stroke();
    for (let k = 0; k < 3; k++) {
      const s = st(a, 0.2 + k * 0.1, 0.25);
      if (s <= 0) continue;
      const cx = x0 + FW * (0.32 + k * 0.18) + par,
        tw = FW * 0.075,
        th = FH * 0.36,
        ty = ry + FH * 0.06 + (1 - s) * FH * 0.08,
        swg = Math.sin(p * 2 + k) * 0.04;
      c.globalAlpha = s;
      const P = (u, v) => [
        cx + u * tw * Math.cos(swg) - v * th * Math.sin(swg),
        ty + u * tw * Math.sin(swg) + v * th * Math.cos(swg),
      ];
      c.lineWidth = LW(O, 0.7);
      c.beginPath();
      const hk = P(0, -0.12);
      seg(c, hk[0], hk[1], hk[0], ry, ok, 0, 3);
      trace(c, 8, (t) => [hk[0] + Math.sin(t * PI) * tw * 0.12, ry - Math.sin(t * PI) * tw * 0.14], ok, 0);
      poly(c, [P(-1.05, 0.02), hk, P(1.05, 0.02)], ok, 0, 3);
      c.stroke();
      const shirt = [
        P(-0.32, 0),
        P(-1, 0.12),
        P(-1.15, 0.42),
        P(-0.82, 0.5),
        P(-0.72, 0.32),
        P(-0.72, 1),
        P(0.72, 1),
        P(0.72, 0.32),
        P(0.82, 0.5),
        P(1.15, 0.42),
        P(1, 0.12),
        P(0.32, 0),
      ];
      kpoly(c, O, shirt);
      c.lineWidth = LW(O, 0.9);
      c.beginPath();
      poly(c, shirt, ok, 0, 3);
      trace(c, 10, (t) => P(0.32 - 0.64 * t, Math.sin(t * PI) * 0.11), ok, 0);
      c.stroke();
      c.strokeStyle = acc;
      c.lineWidth = LW(O, 0.7);
      c.beginPath();
      for (let l = 0; l < 3; l++) {
        const v = 0.36 + l * 0.1,
          hw = 0.45 - l * 0.06;
        trace(c, 14, (t) => P(-hw + 2 * hw * t, v + Math.sin(t * 22 + l) * 0.012), ok, 0);
      }
      c.stroke();
      c.strokeStyle = ink;
    }
    // the sofa back where they sit, two cushions
    const s1 = st(a, 0.3, 0.3);
    if (s1 > 0) {
      c.globalAlpha = s1;
      const sy = y0 + FH * 0.72 + (1 - s1) * FH * 0.15,
        sx0 = x0 + FW * 0.12,
        sx1 = x1 - FW * 0.12;
      const back = [
        [sx0, y1],
        [sx0, sy + FH * 0.04],
        [sx0 + FW * 0.03, sy],
        [sx1 - FW * 0.03, sy],
        [sx1, sy + FH * 0.04],
        [sx1, y1],
      ];
      kpoly(c, O, back);
      c.lineWidth = LW(O, 1.1);
      c.beginPath();
      poly(c, back, ok, 0, 4);
      c.stroke();
      c.lineWidth = LW(O, 0.8);
      c.beginPath();
      for (const u of [0.3, 0.7]) {
        const cx = sx0 + (sx1 - sx0) * u,
          cw = (sx1 - sx0) * 0.18;
        trace(
          c,
          24,
          (t) => {
            const an = PI + t * PI;
            return [cx + Math.cos(an) * cw, y1 - FH * 0.01 + Math.sin(an) * FH * 0.13];
          },
          ok,
          0,
        );
      }
      c.stroke();
      c.lineWidth = LW(O, 0.4);
      c.beginPath();
      for (let k = 1; k < 30; k++) {
        const x = sx0 + ((sx1 - sx0) * k) / 30;
        seg(c, x, sy + FH * 0.03, x, sy + FH * 0.07, ok, 0, 4);
      }
      c.stroke();
    }
    // camera furniture
    c.globalAlpha = fa;
    c.lineWidth = LW(O, 1.6);
    c.lineCap = 'butt';
    const bl = FW * 0.07;
    c.beginPath();
    for (const [X, Y, sx, sy] of [
      [x0, y0, 1, 1],
      [x1, y0, -1, 1],
      [x1, y1, -1, -1],
      [x0, y1, 1, -1],
    ]) {
      seg(c, X + sx * bl, Y, X, Y, ok, 0, 4);
      seg(c, X, Y, X, Y + sy * bl, ok, 0, 4);
    }
    c.stroke();
    c.lineWidth = LW(O, 0.45);
    c.globalAlpha = 0.55 * fa;
    c.beginPath();
    poly(
      c,
      [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ],
      ok,
      1,
      5,
    );
    c.stroke();
    const fs = Math.max(8, FW * 0.04);
    c.font = `${fs}px ${MONO}`;
    c.textBaseline = 'middle';
    c.globalAlpha = fa;
    const ry2 = y0 - fs * 1.1,
      rx0 = x0 + fs * 0.4;
    if (ok(rx0, ry2, fs)) {
      c.fillStyle = acc;
      c.beginPath();
      c.arc(rx0, ry2, fs * 0.36, 0, TAU);
      c.fill();
    }
    c.fillStyle = ink;
    c.textAlign = 'left';
    txt(c, 'REC', rx0 + fs * 0.7, ry2, ok, fs * 0.8);
    const ep = Math.round(1 + 99 * sm(cl((dp + 1) / 2, 0, 1))),
      sec = Math.round(200 * a);
    c.textAlign = 'right';
    txt(
      c,
      `EP ${String(ep).padStart(3, '0')}/100  ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`,
      x1,
      ry2,
      ok,
      fs,
    );
    reset(c);
  }
  // Pemberley Digital: the corner office window over the bay, the Golden Gate (accent) and the Bay Bridge beyond
  function pemberley(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      WW = Math.min(w * 0.47, S * 2.9, h * 1.2),
      WH = WW * 0.66,
      x1 = rx(O),
      x0 = x1 - WW,
      y0 = O.cy - WH * 0.62,
      y1 = y0 + WH,
      fa = st(a, 0, 0.4),
      vx = dp * WW * 0.12;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const inW = (x, y, r) => x > x0 + 2 && x < x1 - 2 && y > y0 + 2 && y < y1 - 2 && ok(x, y, r);
    const hz = y0 + WH * 0.5;
    c.strokeStyle = ink;
    c.globalAlpha = fa;
    // the headlands on the left, the far shore
    const hill = (t) => hz - WH * (0.2 * Math.sin(t * PI * 0.9 + 0.3) + 0.03 * Math.sin(t * 13)) * (1 - t * 0.3);
    c.lineWidth = LW(O, 0.8);
    c.beginPath();
    trace(c, 50, (t) => [x0 + WW * 0.6 * t + vx * 0.4, hill(t)], inW, 0);
    trace(
      c,
      30,
      (t) => [x0 + WW * (0.55 + 0.45 * t) + vx * 0.4, hz - WH * (0.04 + 0.025 * Math.sin(t * 9))],
      inW,
      0,
    );
    c.stroke();
    c.lineWidth = LW(O, 0.35);
    c.globalAlpha = fa * 0.5;
    c.beginPath();
    for (let k = 1; k < 14; k++) {
      const t = k / 14,
        xx = x0 + WW * 0.6 * t + vx * 0.4,
        hy = hill(t);
      seg(c, xx, hy + WH * 0.02, xx - WH * 0.03, hz - 1, inW, 0, 4);
    }
    c.stroke();
    c.globalAlpha = fa * 0.55;
    c.strokeStyle = ink2;
    c.beginPath();
    for (let k = 0; k < 5; k++) {
      const yy = y0 + WH * (0.12 + k * 0.045),
        xs = x0 + WW * (0.12 + 0.25 * R(k, 61)) + vx * 0.3;
      seg(c, xs, yy, xs + WW * (0.22 + 0.2 * R(k, 62)), yy, inW, 0, 5);
    }
    c.stroke();
    // the Golden Gate: two towers with stacked portals, main cable, suspenders, deck
    const gs = st(a, 0.2, 0.4);
    if (gs > 0) {
      c.globalAlpha = gs;
      c.strokeStyle = acc;
      const dk = hz - WH * 0.05,
        t1 = x0 + WW * 0.13 + vx,
        t2 = x0 + WW * 0.48 + vx,
        th = WH * 0.44,
        tw = WW * 0.022,
        sp = t2 - t1;
      c.lineWidth = LW(O, 1.3);
      c.beginPath();
      for (const tx of [t1, t2]) {
        const yt = dk - th * gs;
        seg(c, tx - tw, dk + WH * 0.05, tx - tw * 0.75, yt, inW, 0, 4);
        seg(c, tx + tw, dk + WH * 0.05, tx + tw * 0.75, yt, inW, 0, 4);
        for (const f of [0.3, 0.56, 0.78, 0.97])
          seg(
            c,
            tx - tw * (1 - 0.25 * f),
            dk - th * gs * f,
            tx + tw * (1 - 0.25 * f),
            dk - th * gs * f,
            inW,
            0,
            3,
          );
      }
      c.stroke();
      const ct = dk - th * gs * 0.97,
        cab = (x) => {
          if (x < t1) return ct + Math.min(1, (t1 - x) / (sp * 0.5)) * (dk - ct) * 0.9;
          if (x > t2) return ct + Math.min(1, (x - t2) / (sp * 0.5)) * (dk - ct) * 0.9;
          const u = (x - t1) / sp;
          return ct + 4 * u * (1 - u) * (dk - ct) * 0.85;
        };
      c.lineWidth = LW(O, 0.9);
      c.beginPath();
      seg(c, t1 - sp * 0.55, dk, t2 + sp * 0.55, dk, inW, 0, 5);
      trace(
        c,
        90,
        (t) => {
          const x = t1 - sp * 0.5 + sp * 2 * t;
          return [x, cab(x)];
        },
        inW,
        0,
      );
      c.stroke();
      c.lineWidth = LW(O, 0.35);
      c.beginPath();
      for (let x = t1 - sp * 0.48; x < t2 + sp * 0.48; x += Math.max(3, 4 * sc)) {
        const y = cab(x);
        if (y < dk - 2) seg(c, x, y, x, dk, inW, 0, 8);
      }
      c.stroke();
    }
    // the Bay Bridge in the distance: a chain of suspension spans
    const bs = st(a, 0.35, 0.4);
    if (bs > 0) {
      c.globalAlpha = bs * 0.85;
      c.strokeStyle = ink2;
      const dk = hz - WH * 0.07,
        xa = x0 + WW * 0.66 + vx * 0.6,
        xb = x1 + WW * 0.04 + vx * 0.6,
        n = 4,
        tsz = WH * 0.12 * bs,
        sp = (xb - xa) / n;
      c.lineWidth = LW(O, 0.7);
      c.beginPath();
      seg(c, xa - sp * 0.6, dk, xb, dk, inW, 0, 5);
      for (let k = 0; k < n; k++) {
        const tx = xa + sp * (k + 0.5);
        seg(c, tx, dk + WH * 0.02, tx, dk - tsz, inW, 0, 4);
      }
      for (let k = 0; k < n - 1; k++) {
        const ta = xa + sp * (k + 0.5),
          tb = ta + sp;
        trace(c, 24, (t) => [ta + sp * t, dk - tsz + 4 * t * (1 - t) * tsz * 0.8], inW, 0);
      }
      trace(c, 12, (t) => [xa + sp * 0.5 - sp * 0.6 * t, dk - tsz + t * tsz * 0.9], inW, 0);
      trace(c, 12, (t) => [xa + sp * (n - 0.5) + sp * 0.6 * t, dk - tsz + t * tsz * 0.9], inW, 0);
      c.stroke();
    }
    // the bay: ripples drifting with p
    c.strokeStyle = ink;
    c.globalAlpha = fa * 0.55;
    c.lineWidth = LW(O, 0.45);
    c.beginPath();
    for (let j = 0; j < 10; j++) {
      const yy = hz + WH * 0.04 + j * WH * 0.03 + j * j * WH * 0.002,
        sh = p * WW * 0.05 * (1 + j * 0.2);
      for (let q = 0; q < 6; q++) {
        const xx = x0 + (((((q * 0.2 + R(j, q + 70) * 0.1) * WW + sh) % WW) + WW) % WW),
          l = WW * (0.03 + (0.02 * j) / 10);
        seg(c, xx, yy, xx + l, yy, inW, 0, 5);
      }
    }
    c.stroke();
    // the window: frame, sill, mullions, transom, a glint
    c.globalAlpha = fa;
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 2);
    c.beginPath();
    poly(
      c,
      [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ],
      ok,
      1,
      5,
    );
    c.stroke();
    c.lineWidth = LW(O, 0.6);
    c.beginPath();
    const m = WW * 0.025;
    poly(
      c,
      [
        [x0 - m, y0 - m],
        [x1 + m, y0 - m],
        [x1 + m, y1 + m],
        [x0 - m, y1 + m],
      ],
      ok,
      1,
      5,
    );
    seg(c, x0 - m * 2, y1 + m * 2.4, x1 + m * 2, y1 + m * 2.4, ok, 0, 5);
    seg(c, x0 - m * 2, y1 + m, x0 - m * 2, y1 + m * 2.4, ok, 0, 5);
    seg(c, x1 + m * 2, y1 + m, x1 + m * 2, y1 + m * 2.4, ok, 0, 5);
    c.stroke();
    c.lineWidth = LW(O, 1.3);
    c.beginPath();
    for (const u of [1 / 3, 2 / 3]) seg(c, x0 + WW * u, y0, x0 + WW * u, y1, ok, 0, 5);
    seg(c, x0, y0 + WH * 0.24, x1, y0 + WH * 0.24, ok, 0, 5);
    c.stroke();
    c.lineWidth = LW(O, 0.4);
    c.globalAlpha = fa * 0.5;
    c.beginPath();
    for (let k = 0; k < 3; k++) {
      const gx = x0 + WW * (0.74 + k * 0.025);
      seg(c, gx, y0 + WH * 0.34, gx + WW * 0.07, y0 + WH * 0.34 - WW * 0.07, inW, 0, 4);
    }
    c.stroke();
    reset(c);
  }
  K.register('lizziebennet', { id: 'costume', label: 'Costume theatre', draw: costume });
  K.register('lizziebennet', { id: 'vlog', label: 'Episode 1', draw: vlog });
  K.register('lizziebennet', { id: 'pemberley', label: 'Pemberley view', draw: pemberley });

  /* ================= THE DINNER PARTY ================= */
  // from above: five friends' places at a round table, betrayal arrows drawn seat to seat until every pair is linked
  function web(c, O) {
    const { w, h, S, p, a, ok, ink, acc, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      Rt = Math.min(S * 0.9, w * 0.16, h * 0.3),
      tx = rx(O) - Rt * 1.45,
      ty = O.cy + dp * S * 0.06,
      rot = -PI / 2 + dp * 0.18,
      fa = st(a, 0, 0.4),
      seat = (k) => rot + (k * TAU) / 5;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    c.globalAlpha = fa;
    for (let k = 0; k < 5; k++) {
      const an = seat(k);
      c.lineWidth = LW(O, 0.9);
      c.beginPath();
      trace(
        c,
        16,
        (t) => {
          const b = an - 0.5 + t;
          return [tx + Math.cos(b) * Rt * 1.42, ty + Math.sin(b) * Rt * 1.42];
        },
        ok,
        0,
      );
      trace(
        c,
        16,
        (t) => {
          const b = an - 0.42 + t * 0.84;
          return [tx + Math.cos(b) * Rt * 1.35, ty + Math.sin(b) * Rt * 1.35];
        },
        ok,
        0,
      );
      for (const s of [-1, 1]) {
        const b = an + s * 0.5;
        seg(
          c,
          tx + Math.cos(b) * Rt * 1.42,
          ty + Math.sin(b) * Rt * 1.42,
          tx + Math.cos(an + s * 0.42) * Rt * 1.12,
          ty + Math.sin(an + s * 0.42) * Rt * 1.12,
          ok,
          0,
          4,
        );
      }
      c.stroke();
    }
    knock(c, O, () => c.arc(tx, ty, Rt * 1.1, 0, TAU));
    c.lineWidth = LW(O, 1.1);
    c.beginPath();
    ell(c, tx, ty, Rt, Rt, ok, 0, TAU, 72);
    c.stroke();
    c.lineWidth = LW(O, 0.7);
    c.beginPath();
    trace(
      c,
      120,
      (t) => {
        const an = t * TAU,
          rr = Rt * (1.09 + 0.015 * Math.sin(an * 24));
        return [tx + Math.cos(an) * rr, ty + Math.sin(an) * rr];
      },
      ok,
      0,
    );
    c.stroke();
    c.lineWidth = LW(O, 0.35);
    c.beginPath();
    for (let k = 0; k < 48; k++) {
      const an = (k / 48) * TAU;
      seg(
        c,
        tx + Math.cos(an) * Rt * 1.01,
        ty + Math.sin(an) * Rt * 1.01,
        tx + Math.cos(an) * Rt * 1.08,
        ty + Math.sin(an) * Rt * 1.08,
        ok,
        0,
        5,
      );
    }
    c.stroke();
    const pr = Rt * 0.17,
      pts = [];
    for (let k = 0; k < 5; k++) {
      const s = st(a, 0.1 + k * 0.05, 0.2);
      if (s <= 0) continue;
      const an = seat(k),
        px = tx + Math.cos(an) * Rt * 0.74,
        py = ty + Math.sin(an) * Rt * 0.74,
        ux = Math.cos(an),
        uy = Math.sin(an),
        vx = -uy,
        vy = ux;
      pts[k] = [px, py];
      c.globalAlpha = s;
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.9);
      c.beginPath();
      ell(c, px, py, pr, pr, ok, 0, TAU, 30);
      c.stroke();
      c.lineWidth = LW(O, 0.5);
      c.beginPath();
      ell(c, px, py, pr * 0.66, pr * 0.66, ok, 0, TAU, 24);
      for (const sd of [-1, 1]) {
        const ox = px + vx * sd * pr * 1.35,
          oy = py + vy * sd * pr * 1.35;
        seg(c, ox + ux * pr * 0.8, oy + uy * pr * 0.8, ox - ux * pr * 0.8, oy - uy * pr * 0.8, ok, 0, 4);
        if (sd < 0)
          for (const f of [-0.12, 0, 0.12])
            seg(
              c,
              ox - ux * pr * 0.8 + vx * f * pr,
              oy - uy * pr * 0.8 + vy * f * pr,
              ox - ux * pr * 1.1 + vx * f * pr,
              oy - uy * pr * 1.1 + vy * f * pr,
              ok,
              0,
              3,
            );
      }
      c.stroke();
      const gx = px - ux * pr * 1.25 + vx * pr * 1.25,
        gy = py - uy * pr * 1.25 + vy * pr * 1.25;
      if (k != 2) {
        c.lineWidth = LW(O, 0.7);
        c.beginPath();
        ell(c, gx, gy, pr * 0.3, pr * 0.3, ok, 0, TAU, 16);
        c.stroke();
      } else {
        c.globalAlpha = s * 0.5;
        c.fillStyle = acc;
        if (ok(gx, gy, pr)) {
          c.beginPath();
          c.ellipse(
            gx - ux * pr * 0.4 + vx * pr * 0.5,
            gy - uy * pr * 0.4 + vy * pr * 0.5,
            pr * 0.75,
            pr * 0.42,
            an + 0.6,
            0,
            TAU,
          );
          c.fill();
        }
        c.globalAlpha = s;
        c.lineWidth = LW(O, 0.7);
        c.beginPath();
        ell(c, gx, gy, pr * 0.16, pr * 0.36, ok, 0, TAU, 16, an + 0.6);
        c.stroke();
      }
    }
    c.globalAlpha = fa;
    for (let k = 0; k < 3; k++) {
      const an = (k / 3) * TAU + rot,
        x = tx + Math.cos(an) * Rt * 0.12,
        y = ty + Math.sin(an) * Rt * 0.12;
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.7);
      c.beginPath();
      ell(c, x, y, Rt * 0.045, Rt * 0.045, ok, 0, TAU, 12);
      c.stroke();
      if (ok(x, y, 2)) {
        c.fillStyle = acc;
        c.beginPath();
        c.arc(x, y, Rt * 0.018, 0, TAU);
        c.fill();
      }
    }
    // the betrayals: the ring first, then the star across the table, one after another
    const order = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
      [0, 2],
      [2, 4],
      [4, 1],
      [1, 3],
      [3, 0],
    ];
    c.strokeStyle = acc;
    order.forEach(([i, j], k) => {
      const s = st(a, 0.35 + k * 0.055, 0.12);
      if (s <= 0 || !pts[i] || !pts[j]) return;
      const [x1, y1] = pts[i],
        [x2, y2] = pts[j],
        dx = x2 - x1,
        dy = y2 - y1,
        L = Math.hypot(dx, dy),
        ux = dx / L,
        uy = dy / L,
        bend = (k < 5 ? -0.14 : 0.06) * L,
        mx = (x1 + x2) / 2 - uy * bend,
        my = (y1 + y2) / 2 + ux * bend;
      const A = [x1 + ux * pr * 1.1, y1 + uy * pr * 1.1],
        B = [x2 - ux * pr * 1.15, y2 - uy * pr * 1.15],
        Q = (t) => [
          (1 - t) * (1 - t) * A[0] + 2 * t * (1 - t) * mx + t * t * B[0],
          (1 - t) * (1 - t) * A[1] + 2 * t * (1 - t) * my + t * t * B[1],
        ];
      c.globalAlpha = 1;
      c.lineWidth = LW(O, k < 5 ? 1 : 0.8);
      c.setLineDash(k < 5 ? [] : [4 * sc, 3 * sc]);
      c.beginPath();
      trace(c, 30, (t) => Q(t * s), ok, 0);
      c.stroke();
      c.setLineDash([]);
      if (s > 0.98) {
        const [ex, ey] = Q(1),
          [qx, qy] = Q(0.94),
          an = Math.atan2(ey - qy, ex - qx),
          hl = pr * 0.42;
        c.beginPath();
        for (const s2 of [-1, 1])
          seg(c, ex, ey, ex - Math.cos(an + s2 * 0.45) * hl, ey - Math.sin(an + s2 * 0.45) * hl, ok, 0, 3);
        c.stroke();
      }
    });
    reset(c);
  }
  // the main course: the cloche lifted off a platter bearing a dagger, light spilling from beneath, candlesticks either side
  function cloche(c, O) {
    const { w, h, S, p, a, ok, ink, acc, sc } = O;
    if (a < 0.01) return;
    const Pr = Math.min(S * 0.78, w * 0.15, h * 0.26),
      px = rx(O) - Pr * 1.75,
      yT = O.cy + S * 0.6,
      py = yT - Pr * 0.12,
      ry = Pr * 0.3,
      fa = st(a, 0, 0.4);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    c.globalAlpha = fa;
    c.lineWidth = LW(O, 1);
    c.beginPath();
    seg(c, px - Pr * 2.1, yT + Pr * 0.18, rx(O), yT + Pr * 0.18, ok, 0, 6);
    c.stroke();
    c.lineWidth = LW(O, 0.4);
    c.beginPath();
    for (let k = 0; k < 26; k++) {
      const x = px - Pr * 2.05 + (k * (rx(O) - px + Pr * 2.05)) / 26;
      trace(c, 8, (t) => [x + Math.sin(t * 3 + k) * 2 * sc, yT + Pr * 0.2 + t * Pr * 0.32], ok, 0);
    }
    c.stroke();
    for (const s of [-1, 1]) {
      const cx = px + s * Pr * 1.55,
        b = yT + Pr * 0.06,
        hh = Pr * 1.5,
        cw = Pr * 0.06;
      c.lineWidth = LW(O, 0.9);
      c.beginPath();
      ell(c, cx, b, cw * 2.4, cw * 0.6, ok, 0, TAU, 20);
      for (const sd of [-1, 1])
        trace(c, 20, (t) => [cx + sd * cw * (0.5 + 0.7 * Math.cos(t * PI * 1.5) ** 2), b - hh * 0.55 * t], ok, 0);
      ell(c, cx, b - hh * 0.55, cw * 1.5, cw * 0.4, ok, 0, TAU, 16);
      seg(c, cx - cw * 0.6, b - hh * 0.55, cx - cw * 0.6, b - hh, ok, 0, 4);
      seg(c, cx + cw * 0.6, b - hh * 0.55, cx + cw * 0.6, b - hh, ok, 0, 4);
      ell(c, cx, b - hh, cw * 0.6, cw * 0.18, ok, 0, TAU, 12);
      c.stroke();
      const fx = cx,
        fy = b - hh - cw * 0.3,
        fr = cw * 1.1,
        ln = Math.sin(p * 2.3 + s) * 0.3;
      if (ok(fx, fy - fr * 1.5, fr)) {
        c.fillStyle = acc;
        c.beginPath();
        c.moveTo(fx - fr * 0.6, fy);
        c.quadraticCurveTo(fx - fr * 0.7, fy - fr * 1.6, fx + ln * fr * 1.5, fy - fr * 3);
        c.quadraticCurveTo(fx + fr * 0.7, fy - fr * 1.6, fx + fr * 0.6, fy);
        c.closePath();
        c.fill();
      }
    }
    // the platter
    knock(c, O, () => c.ellipse(px, py, Pr * 1.15, ry * 1.15, 0, 0, TAU));
    c.lineWidth = LW(O, 1.1);
    c.beginPath();
    ell(c, px, py, Pr * 1.15, ry * 1.15, ok, 0, TAU, 60);
    c.stroke();
    c.lineWidth = LW(O, 0.5);
    c.beginPath();
    ell(c, px, py, Pr * 0.9, ry * 0.9, ok, 0, TAU, 50);
    c.stroke();
    c.lineWidth = LW(O, 0.35);
    c.beginPath();
    for (let k = 0; k < 12; k++) {
      const an = (0.05 + k * 0.03) * PI;
      seg(
        c,
        px + Math.cos(an) * Pr * 0.92,
        py + Math.sin(an) * ry * 0.92,
        px + Math.cos(an) * Pr * 1.13,
        py + Math.sin(an) * ry * 1.13,
        ok,
        0,
        4,
      );
    }
    c.stroke();
    // the dagger on it
    const ds = st(a, 0.35, 0.25);
    if (ds > 0) {
      c.globalAlpha = ds;
      const ro = -0.12,
        cs = Math.cos(ro),
        sn = Math.sin(ro),
        P = (u, v) => [px + u * cs - v * sn * 0.4, py + u * sn * 0.4 + v * cs * 0.4],
        L = Pr * 0.95;
      const blade = [
        P(-L * 0.15, -Pr * 0.08),
        P(L * 0.82, -Pr * 0.03),
        P(L * 0.98, 0),
        P(L * 0.82, Pr * 0.03),
        P(-L * 0.15, Pr * 0.08),
      ];
      kpoly(c, O, blade);
      c.lineWidth = LW(O, 1);
      c.beginPath();
      poly(c, blade, ok, 1, 3);
      c.stroke();
      c.strokeStyle = acc;
      c.lineWidth = LW(O, 0.9);
      c.beginPath();
      const f0 = P(-L * 0.1, 0),
        f1 = P(L * 0.72, 0);
      seg(c, f0[0], f0[1], f1[0], f1[1], ok, 0, 3);
      c.stroke();
      c.strokeStyle = ink;
      const gd = [
        P(-L * 0.17, -Pr * 0.24),
        P(-L * 0.11, -Pr * 0.24),
        P(-L * 0.11, Pr * 0.24),
        P(-L * 0.17, Pr * 0.24),
      ];
      kpoly(c, O, gd);
      c.lineWidth = LW(O, 1);
      c.beginPath();
      poly(c, gd, ok, 1, 3);
      c.stroke();
      const gp = [
        P(-L * 0.6, -Pr * 0.06),
        P(-L * 0.17, -Pr * 0.06),
        P(-L * 0.17, Pr * 0.06),
        P(-L * 0.6, Pr * 0.06),
      ];
      kpoly(c, O, gp);
      c.beginPath();
      poly(c, gp, ok, 1, 3);
      c.stroke();
      c.lineWidth = LW(O, 0.45);
      c.beginPath();
      for (let k = 1; k < 9; k++) {
        const u = -L * 0.6 + (L * 0.43 * k) / 9,
          q1 = P(u, -Pr * 0.06),
          q2 = P(u + L * 0.04, Pr * 0.06);
        seg(c, q1[0], q1[1], q2[0], q2[1], ok, 0, 3);
      }
      c.stroke();
      const pm = P(-L * 0.67, 0);
      c.lineWidth = LW(O, 1);
      c.beginPath();
      ell(c, pm[0], pm[1], Pr * 0.07, Pr * 0.045, ok, 0, TAU, 14);
      c.stroke();
      c.lineWidth = LW(O, 0.6);
      c.beginPath();
      const g = P(L * 0.25, Pr * 0.9);
      for (let k = 0; k < 5; k++) {
        const an = -PI * 0.9 + k * 0.4;
        ell(
          c,
          g[0] + Math.cos(an) * Pr * 0.1,
          g[1] + Math.sin(an) * Pr * 0.05,
          Pr * 0.06,
          Pr * 0.025,
          ok,
          0,
          TAU,
          10,
          an,
        );
      }
      c.stroke();
    }
    // the cloche, lifted and tipped back from its right edge
    const lift = st(a, 0.25, 0.5),
      hx = px + Pr * 0.98,
      hy = py,
      ang = 0.8 * lift,
      ly = -Pr * 0.3 * lift,
      cs = Math.cos(ang),
      sn = Math.sin(ang),
      T = (u, v) => {
        const x = u - hx,
          y = v - hy;
        return [hx + x * cs - y * sn, hy + ly + x * sn + y * cs];
      };
    if (lift > 0.05) {
      c.strokeStyle = acc;
      c.lineWidth = LW(O, 0.6);
      c.globalAlpha = fa * lift;
      c.beginPath();
      for (let k = 0; k < 13; k++) {
        const u = -Pr * 0.85 + (k * Pr * 1.7) / 12,
          b = [px + u, py - ry * 0.15],
          tp = T(px + u, py),
          dx = tp[0] - b[0],
          dy = tp[1] - b[1];
        seg(
          c,
          b[0] + dx * 0.2,
          b[1] + dy * 0.2,
          b[0] + dx * 0.8 - (k - 6) * Pr * 0.025,
          b[1] + dy * 0.8 - Pr * 0.12 * lift,
          ok,
          0,
          4,
        );
      }
      c.stroke();
    }
    c.globalAlpha = fa;
    c.strokeStyle = ink;
    const dome = (t) => {
      const an = PI + t * PI;
      return T(px + Math.cos(an) * Pr * 0.98, py + Math.sin(an) * Pr * 0.82);
    };
    knock(c, O, () => {
      for (let i = 0; i <= 30; i++) {
        const q = dome(i / 30);
        i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]);
      }
      for (let i = 0; i <= 30; i++) {
        const an = (i / 30) * PI,
          q = T(px + Math.cos(an) * Pr * 0.98, py + Math.sin(an) * ry);
        c.lineTo(q[0], q[1]);
      }
    });
    c.lineWidth = LW(O, 1.2);
    c.beginPath();
    trace(c, 40, dome, ok, 0);
    trace(
      c,
      40,
      (t) => {
        const an = t * TAU;
        return T(px + Math.cos(an) * Pr * 0.98, py + Math.sin(an) * ry);
      },
      ok,
      0,
    );
    c.stroke();
    c.lineWidth = LW(O, 0.6);
    c.beginPath();
    trace(
      c,
      30,
      (t) => {
        const an = t * PI;
        return T(px + Math.cos(an) * Pr * 0.98, py - ry * 0.15 + Math.sin(an) * ry * 0.85);
      },
      ok,
      0,
    );
    c.stroke();
    c.lineWidth = LW(O, 0.4);
    c.beginPath();
    for (let k = 0; k < 9; k++) {
      const an = PI + (0.56 + k * 0.05) * PI;
      trace(
        c,
        14,
        (t) => T(px + Math.cos(an) * Pr * 0.98 * (1 - t * 0.12), py + Math.sin(an) * Pr * 0.82 * (0.2 + 0.75 * t)),
        ok,
        0,
      );
    }
    c.stroke();
    const k0 = T(px, py - Pr * 0.82),
      k1 = T(px, py - Pr * 0.95);
    c.lineWidth = LW(O, 1);
    c.beginPath();
    seg(c, k0[0], k0[1], k1[0], k1[1], ok, 0, 3);
    ell(c, k1[0], k1[1], Pr * 0.08, Pr * 0.05, ok, 0, TAU, 16, ang);
    c.stroke();
    reset(c);
  }
  K.register('dinnerparty', { id: 'web', label: 'Layers of betrayal', draw: web });
  K.register('dinnerparty', { id: 'cloche', label: 'Main course', draw: cloche });
})();
