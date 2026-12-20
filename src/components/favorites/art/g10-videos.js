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
    const { ok, ink, ink2, acc, paper } = O,
      pt = [0, 0.93, 2.1, 3.02, 4.27, 5.18].map((t) => [x + Math.cos(t + ro) * r, y + Math.sin(t + ro) * r]);
    c.save();
    // subtle recessed crescent shadow beneath lower-right rim of the medallion
    c.strokeStyle = ink2;
    c.lineWidth = lw * 1.1;
    c.globalAlpha *= 0.28;
    c.beginPath();
    ell(c, x + lw * 2.2, y + lw * 2.2, r * 1.07, r * 1.07, ok, 0.1, PI * 0.92, 32);
    c.stroke();
    c.restore();

    // double engraved bezel ring around the chord disc
    c.save();
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.7;
    c.globalAlpha *= 0.7;
    c.beginPath();
    ell(c, x, y, r * 1.11, r * 1.11, ok, ro, ro + TAU * sm(s * 1.6), 60);
    c.stroke();
    c.restore();

    c.lineWidth = lw * 1.8;
    c.beginPath();
    ell(c, x, y, r, r, ok, ro, ro + TAU * sm(s * 1.6), 64);
    c.stroke();

    // internal chords: slightly crispier weight so all 15 chords stay distinct at phone scale
    c.lineWidth = lw * 0.92;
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

    // radial registration ticks outside the rim for each of the 6 vertices
    c.save();
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.95;
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const t = [0, 0.93, 2.1, 3.02, 4.27, 5.18][i] + ro;
      seg(
        c,
        x + Math.cos(t) * r * 1.03,
        y + Math.sin(t) * r * 1.03,
        x + Math.cos(t) * r * 1.18,
        y + Math.sin(t) * r * 1.18,
        ok,
        0,
        3,
      );
    }
    c.stroke();
    c.restore();

    // vertex dots: paper halo + crisp dark dot (small accent core echo on last draw)
    for (const [px, py] of pt) {
      if (!ok(px, py, 4)) continue;
      if (paper) {
        c.fillStyle = paper;
        c.beginPath();
        c.arc(px, py, lw * 3.1, 0, TAU);
        c.fill();
      }
      c.fillStyle = ink;
      c.beginPath();
      c.arc(px, py, lw * 2.15, 0, TAU);
      c.fill();
    }
  };
  // a round-headed panel: fill path, and its outline with pen lifts
  const arch = (c, x, y, w, h) => {
    const r = w / 2;
    c.moveTo(x, y + h);
    c.lineTo(x, y + r);
    for (let i = 0; i <= 28; i++) {
      const an = PI + (i / 28) * PI;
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
      36,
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
  // small horizontal diamond/dot rule ornament
  const divRule = (c, x0, x1, y, lw, ok, ink, acc) => {
    const mx = (x0 + x1) / 2,
      d = lw * 2.4;
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    seg(c, x0, y, mx - d * 1.9, y, ok, 0, 5);
    seg(c, mx + d * 1.9, y, x1, y, ok, 0, 5);
    c.stroke();
    if (ok(mx, y, d + 2)) {
      c.fillStyle = acc || ink;
      c.beginPath();
      c.moveTo(mx, y - d);
      c.lineTo(mx + d * 1.15, y);
      c.lineTo(mx, y + d);
      c.lineTo(mx - d * 1.15, y);
      c.closePath();
      c.fill();
    }
  };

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
    const { w, h, S, p, a, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      nar = w < h * 0.9,
      PW = Math.min(w * (nar ? 0.62 : 0.46), S * 3.6),
      pw = PW / 3.22,
      gp = (PW - pw * 3) / 2,
      ph = Math.min(pw * 1.62, h * 0.66, nar ? S * 0.84 : 1e9),
      x00 = rx(O) - PW,
      yc = O.cy + (nar ? S * 0.47 : 0);
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const fsN = Math.max(9.5, pw * 0.12),
      fs = Math.max(8, pw * 0.095),
      meta = O.C.meta,
      dTh = Math.max(2.5, pw * 0.032),
      m = pw * 0.058;
    for (let k = 0; k < 3; k++) {
      const s = st(a, 0.05 + k * 0.12, 0.3);
      if (s <= 0) continue;
      const x = x00 + k * (pw + gp),
        y = yc - ph * 0.5 + (1 - s) * S * 0.18 + dp * S * (0.03 + 0.04 * k),
        cx = x + pw / 2,
        ar = pw / 2;
      c.globalAlpha = s;

      // soft grounded contact shadow directly beneath the standing plate
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.65);
      for (let sh = 0; sh < 4; sh++) {
        const sy = y + ph + dTh + (sh + 1) * LW(O, 1.8),
          pad = pw * (0.04 * sh - 0.02);
        c.globalAlpha = s * (0.34 - sh * 0.075);
        c.beginPath();
        seg(c, x + pad + dTh * 0.6, sy, x + pw - pad + dTh * 1.1, sy, ok, 0, 5);
        c.stroke();
      }
      c.restore();

      // extruded tablet thickness on the right and bottom (light from upper-left)
      knock(c, O, () => arch(c, x + dTh, y + dTh * 0.72, pw, ph));
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 1.05);
      c.beginPath();
      trace(
        c,
        20,
        (t) => {
          const an = -PI * 0.25 + t * PI * 0.25;
          return [x + dTh + ar + Math.cos(an) * ar, y + dTh * 0.72 + ar + Math.sin(an) * ar];
        },
        ok,
        0,
      );
      seg(c, x + pw + dTh, y + dTh * 0.72 + ar, x + pw + dTh, y + ph + dTh * 0.72, ok, 0, 5);
      seg(c, x + pw + dTh, y + ph + dTh * 0.72, x + dTh, y + ph + dTh * 0.72, ok, 0, 5);
      seg(c, x + dTh, y + ph + dTh * 0.72, x, y + ph, ok, 0, 3);
      seg(c, x + pw + dTh, y + ph + dTh * 0.72, x + pw, y + ph, ok, 0, 3);
      c.stroke();

      // diagonal etching hatch on the shadowed right side wall & bottom lip
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.42);
      c.globalAlpha = s * 0.55;
      c.beginPath();
      const nh = Math.max(8, Math.floor((ph - ar) / Math.max(3.5, pw * 0.032)));
      for (let q = 0; q <= nh; q++) {
        const yy = y + ar + ((ph - ar) * q) / nh;
        seg(c, x + pw, yy, x + pw + dTh, yy + dTh * 0.72, ok, 0, 2);
      }
      const nb = 14;
      for (let q = 1; q < nb; q++) {
        const xx = x + (pw * q) / nb;
        seg(c, xx, y + ph, xx + dTh, y + ph + dTh * 0.72, ok, 0, 2);
      }
      c.stroke();
      c.restore();

      // front face of the arched tablet
      knock(c, O, () => arch(c, x, y, pw, ph));

      // subtle inner left-arch shadow hatch (recessed bezel catching upper-left light)
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.36);
      c.globalAlpha = s * 0.34;
      c.beginPath();
      const ri = ar - m;
      for (let q = 0; q < 14; q++) {
        const an = PI + (q / 14) * (PI * 0.62);
        seg(
          c,
          cx + Math.cos(an) * (ar - m * 0.15),
          y + ar + Math.sin(an) * (ar - m * 0.15),
          cx + Math.cos(an) * (ri - m * 0.05),
          y + ar + Math.sin(an) * (ri - m * 0.05),
          ok,
          0,
          2,
        );
      }
      c.stroke();
      c.restore();

      // assertive outer arch contour + crisp inner recessed double frame
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 1.45);
      c.beginPath();
      archT(c, x, y, pw, ph, ok);
      c.stroke();
      c.lineWidth = LW(O, 0.6);
      c.beginPath();
      archT(c, x + m, y + m, pw - 2 * m, ph - 2 * m, ok);
      c.stroke();

      // fine keystone tick at arch apex & springing ticks at left/right shoulders
      c.lineWidth = LW(O, 0.75);
      c.beginPath();
      seg(c, cx, y + LW(O, 0.6), cx, y + m, ok, 0, 2);
      seg(c, x + LW(O, 0.6), y + ar, x + m, y + ar, ok, 0, 2);
      seg(c, x + pw - m, y + ar, x + pw - LW(O, 0.6), y + ar, ok, 0, 2);
      c.stroke();

      // Roman numeral header & diamond-dot engraved rule
      c.font = `italic ${fsN * 1.05}px ${meta}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = ink;
      txt(c, ['I', 'II', 'III'][k], cx, y + pw * 0.255, ok, fsN * 0.55);
      const y2 = y + pw * 0.385;
      divRule(c, x + pw * 0.19, x + pw * 0.81, y2, LW(O, 0.55), ok, ink2, acc);

      const s2 = st(a, 0.3 + k * 0.12, 0.45),
        yb = y + ph - m;

      if (k == 0) {
        // Plate I: chord circle (31 regions from 6 points)
        const cr = pw * 0.315,
          ccy = y2 + pw * 0.44;
        c.strokeStyle = ink;
        chordCircle(c, O, cx, ccy, cr, s2, LW(O, 0.62), -0.4 + dp * 0.25);

        // fine hairline rule separating medallion from the sequence below
        c.save();
        c.strokeStyle = ink2;
        c.lineWidth = LW(O, 0.42);
        c.globalAlpha = s * 0.5;
        c.beginPath();
        seg(c, x + pw * 0.2, yb - ph * 0.225, x + pw * 0.8, yb - ph * 0.225, ok, 0, 4);
        c.stroke();
        c.restore();

        c.font = `${fs}px ${MONO}`;
        c.fillStyle = ink2;
        txt(c, '1 2 4 8 16', cx, yb - ph * 0.165, ok, fs * 0.45);

        // subtle accent pill underline beneath 31 and deliberate double-stroke slash on 32
        const s3 = st(a, 0.7, 0.2);
        c.globalAlpha = s * s3;
        c.font = `italic ${fsN * 1.4}px ${meta}`;
        c.fillStyle = acc;
        txt(c, '31', cx - fs * 0.78, yb - ph * 0.072, ok, fs * 0.55);
        c.strokeStyle = acc;
        c.lineWidth = LW(O, 0.7);
        c.beginPath();
        seg(c, cx - fs * 1.55, yb - ph * 0.032, cx + fs * 0.02, yb - ph * 0.032, ok, 0, 3);
        c.stroke();

        c.font = `italic ${fs * 1.05}px ${meta}`;
        c.fillStyle = ink2;
        const qx = cx + fs * 1.48,
          qy = yb - ph * 0.072;
        txt(c, '32', qx, qy, ok, fs * 0.45);
        if (ok(qx, qy, fs * 0.65)) {
          c.strokeStyle = acc;
          c.lineWidth = LW(O, 1.15);
          c.beginPath();
          seg(c, qx - fs * 0.82, qy + fs * 0.34, qx + fs * 0.84, qy - fs * 0.38, ok, 0, 3);
          c.stroke();
          c.lineWidth = LW(O, 0.45);
          c.beginPath();
          seg(c, qx - fs * 0.72, qy + fs * 0.46, qx + fs * 0.76, qy - fs * 0.22, ok, 0, 3);
          c.stroke();
        }
      }

      if (k == 1) {
        // Plate II: Borwein integrals converging until ÷15 dips below π/2
        const gx0 = x + pw * 0.13,
          gw = pw * 0.74,
          gcx = gx0 + gw / 2,
          gy = y2 + pw * 0.64,
          gh = pw * 0.46,
          X = 3.6 * PI,
          sh = dp * 0.8;

        // subtle tick grid on x-axis at ±π, ±2π, ±3π and peak tick at y=1
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 0.58);
        c.beginPath();
        seg(c, gx0, gy, gx0 + gw, gy, ok, 0, 5);
        seg(c, gcx, gy + gh * 0.26, gcx, gy - gh * 1.14, ok, 0, 5);
        for (let m2 = -3; m2 <= 3; m2++) {
          if (!m2) continue;
          const tx = gcx + ((m2 * PI) / X) * (gw / 2);
          if (tx > gx0 + 1 && tx < gx0 + gw - 1) seg(c, tx, gy - LW(O, 1.7), tx, gy + LW(O, 1.7), ok, 0, 2);
        }
        seg(c, gcx - LW(O, 2.2), gy - gh, gcx + LW(O, 2.2), gy - gh, ok, 0, 2);
        c.stroke();

        // delicate hairline baseline for central peak wash beneath ÷15 curve
        if (s2 > 0.25) {
          c.save();
          const u7 = st(s2, 7 * 0.07, 0.3);
          c.fillStyle = acc;
          c.globalAlpha = s * u7 * 0.14;
          c.beginPath();
          let started = false;
          const npts = 64;
          for (let i = 0; i <= npts; i++) {
            const t = i / npts,
              xx = (t * 2 - 1) * X * u7 + sh;
            let v = 1;
            for (let j = 0; j <= 7; j++) v *= sinc(xx / (2 * j + 1));
            if (v < 0) v = 0;
            const px = gcx + (((xx - sh) / X) * gw) / 2,
              py = gy - v * gh;
            if (!ok(px, py, 1)) continue;
            if (!started) {
              c.moveTo(px, gy);
              started = true;
            }
            c.lineTo(px, py);
          }
          if (started) {
            c.lineTo(gcx + (u7 * gw) / 2, gy);
            c.closePath();
            c.fill();
          }
          c.restore();
        }

        // intermediate curves q=1..6 (faintly converging fan), q=0 envelope (crisp ink), q=7 (bold acc)
        for (const q of [1, 2, 3, 4, 5, 6, 0, 7]) {
          const u = st(s2, q * 0.07, 0.3);
          if (u <= 0) continue;
          c.strokeStyle = q == 7 ? acc : q == 0 ? ink : ink2;
          c.lineWidth = LW(O, q == 7 ? 1.45 : q == 0 ? 0.85 : 0.38);
          c.globalAlpha = s * (q == 7 ? 1 : q == 0 ? 0.92 : 0.28 + q * 0.04);
          c.beginPath();
          trace(
            c,
            84,
            (t) => {
              const xx = (t * 2 - 1) * X * u + sh;
              let v = 1;
              for (let j = 0; j <= q; j++) v *= sinc(xx / (2 * j + 1));
              return [gcx + (((xx - sh) / X) * gw) / 2, gy - v * gh];
            },
            ok,
            0,
          );
          c.stroke();
        }

        // crisp peak dot at (0, 1)
        if (s2 > 0.5 && ok(gcx, gy - gh, 3)) {
          c.globalAlpha = s;
          if (paper) {
            c.fillStyle = paper;
            c.beginPath();
            c.arc(gcx, gy - gh, LW(O, 2.3), 0, TAU);
            c.fill();
          }
          c.fillStyle = acc;
          c.beginPath();
          c.arc(gcx, gy - gh, LW(O, 1.5), 0, TAU);
          c.fill();
        }

        // subtle separator rule above formulas
        c.save();
        c.strokeStyle = ink2;
        c.lineWidth = LW(O, 0.42);
        c.globalAlpha = s * 0.5;
        c.beginPath();
        seg(c, x + pw * 0.2, yb - ph * 0.225, x + pw * 0.8, yb - ph * 0.225, ok, 0, 4);
        c.stroke();
        c.restore();

        c.globalAlpha = s;
        c.font = `italic ${fs * 1.02}px ${meta}`;
        c.fillStyle = ink2;
        txt(c, '÷1 … ÷13 : π/2', cx, yb - ph * 0.165, ok, fs * 0.45);
        c.fillStyle = acc;
        c.globalAlpha = s * st(a, 0.72, 0.2);
        txt(c, '÷15 : π/2 − ε', cx, yb - ph * 0.072, ok, fs * 0.45);
      }

      if (k == 2) {
        // Plate III: Paterson primes ledger (2..29, 31 = 133_4, 133 = 7 * 19)
        const fb = fsN * 1.55;
        const list = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
        const gyTop = y2 + pw * 0.11,
          rowH = pw * 0.155,
          gxL = x + pw * 0.125,
          gxR = x + pw * 0.875;

        // delicate ledger hairline framing the 2x5 prime grid
        c.save();
        c.strokeStyle = ink2;
        c.lineWidth = LW(O, 0.38);
        c.globalAlpha = s * 0.42;
        c.beginPath();
        seg(c, gxL, gyTop + rowH * 0.85, gxR, gyTop + rowH * 0.85, ok, 0, 4);
        seg(c, gxL, gyTop + rowH * 1.88, gxR, gyTop + rowH * 1.88, ok, 0, 4);
        c.stroke();
        c.restore();

        c.font = `${fs * 0.88}px ${MONO}`;
        for (let q = 0; q < 10; q++) {
          const u = st(s2, q * 0.05, 0.12);
          if (u <= 0) continue;
          const col = q % 5,
            row = (q / 5) | 0,
            px = x + pw * (0.18 + col * 0.16),
            py = gyTop + pw * 0.07 + row * rowH;
          const isFactor = list[q] == 7 || list[q] == 19;
          c.globalAlpha = s * u;
          c.fillStyle = isFactor ? acc : ink2;
          txt(c, String(list[q]), px, py, ok, fs * 0.35);
          // subtle proofreader circle echoing the 7 · 19 factorization punchline
          if (isFactor && a > 0.72) {
            c.save();
            c.strokeStyle = acc;
            c.lineWidth = LW(O, 0.65);
            c.globalAlpha = s * st(a, 0.75, 0.2) * 0.82;
            c.beginPath();
            ell(c, px, py - fs * 0.03, fs * (list[q] == 19 ? 0.82 : 0.62), fs * 0.64, ok, 0, TAU, 18, -0.08);
            c.stroke();
            c.restore();
          }
        }

        // centerpiece 31 and base-4 expansion
        c.globalAlpha = s * st(s2, 0.5, 0.2);
        c.font = `italic ${fb * 1.05}px ${meta}`;
        c.fillStyle = ink;
        const y31 = y2 + pw * 0.65;
        txt(c, '31', cx, y31, ok, fb * 0.45);
        c.font = `${fs * 1.12}px ${MONO}`;
        c.fillStyle = ink2;
        subTxt(c, '= 133', '4', cx, y31 + fb * 0.86, fs * 1.12, ok, 'center');

        // delicate separator tick pointing into the verdict 133 = 7 · 19
        c.save();
        c.strokeStyle = ink2;
        c.lineWidth = LW(O, 0.42);
        c.globalAlpha = s * 0.5;
        c.beginPath();
        seg(c, x + pw * 0.2, yb - ph * 0.225, x + pw * 0.8, yb - ph * 0.225, ok, 0, 4);
        c.stroke();
        c.restore();

        c.globalAlpha = s * st(a, 0.75, 0.2);
        c.fillStyle = acc;
        c.font = `italic ${fs * 1.2}px ${meta}`;
        txt(c, '133 = 7 · 19', cx, yb - ph * 0.072, ok, fs * 0.45);
      }
    }
    c.restore();
    reset(c);
  }
  // the hymn board: rose window of chords, cards 1 2 4 8 16 31, the 32 fallen to the floor

  // the third verse as a ledger: prime, in base 4, read in base 10, verdict

  K.register('foolya', { id: 'verses', label: 'Three verses', draw: verses });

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
      cy = hz + r * (0.1 + 0.6 * (1 - sm(a)) + cl(dp, -1, 1) * 0.35),
      fa = st(a, 0, 0.4);
    const xL = cx - Math.min(S * 2.3, w * 0.42),
      xR = rx(O);
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const okU = (x, y, rr) => y < hz - 1 && ok(x, y, rr);

    // sun disc strictly clipped above the horizon line
    c.save();
    c.beginPath();
    c.rect(0, 0, w, hz - 0.5);
    c.clip();

    // subtle warm translucent wash inside the dome (respects both light & dark themes)
    if (ok(cx, cy - r * 0.4, r * 0.5)) {
      c.globalAlpha = fa * 0.1;
      c.fillStyle = acc;
      c.beginPath();
      c.arc(cx, cy, r * 0.94, 0, TAU);
      c.fill();
    }

    // woodcut horizontal bands: slightly thickening downward toward the sea horizon
    c.globalAlpha = fa;
    c.strokeStyle = acc;
    for (let k = 0; k < 15; k++) {
      const t = k / 14,
        yy = cy - r * 0.92 + t * t * r * 1.72;
      if (yy > hz - 1.5) break;
      const hw = Math.sqrt(Math.max(0, r * r * 0.93 * 0.93 - (yy - cy) ** 2));
      if (hw < 2) continue;
      c.lineWidth = LW(O, 0.55 + t * 0.95);
      c.beginPath();
      seg(c, cx - hw, yy, cx + hw, yy, okU, 0, 5);
      c.stroke();
    }

    // assertive outer rim, fine inner bezel rim, and outer astrolabe ring
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 1.55);
    c.beginPath();
    ell(c, cx, cy, r, r, okU, PI, TAU, 72);
    c.stroke();
    c.lineWidth = LW(O, 0.55);
    c.beginPath();
    ell(c, cx, cy, r * 0.93, r * 0.93, okU, PI, TAU, 64);
    c.stroke();
    c.lineWidth = LW(O, 0.65);
    c.beginPath();
    ell(c, cx, cy, r * 1.075, r * 1.075, okU, PI, TAU, 72);
    c.stroke();

    // radial engraving ticks inside the thin rim channel
    c.save();
    c.globalAlpha = fa * 0.55;
    c.lineWidth = LW(O, 0.45);
    c.beginPath();
    for (let k = 0; k <= 36; k++) {
      const an = PI + (k / 36) * PI,
        tx = cx + Math.cos(an) * r,
        ty = cy + Math.sin(an) * r;
      if (ty > hz - 1) continue;
      const len = k % 6 == 0 ? 1.072 : 1.045;
      seg(c, tx, ty, cx + Math.cos(an) * r * len, cy + Math.sin(an) * r * len, okU, 0, 2);
    }
    c.stroke();
    c.restore();

    c.restore(); // end horizon clip for sun disc

    // horizon: composed double-line sea edge (main line + subtle echo shimmer beneath)
    c.globalAlpha = fa;
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 1.25);
    c.beginPath();
    seg(c, xL, hz, xR, hz, ok, 0, 6);
    c.stroke();
    c.save();
    c.globalAlpha = fa * 0.36;
    c.lineWidth = LW(O, 0.5);
    c.beginPath();
    seg(c, xL + (xR - xL) * 0.08, hz + LW(O, 2.2), cx - r * 1.08, hz + LW(O, 2.2), ok, 0, 5);
    seg(c, cx + r * 1.08, hz + LW(O, 2.2), xR - (xR - xL) * 0.06, hz + LW(O, 2.2), ok, 0, 5);
    c.stroke();
    c.restore();

    // 26 twin prime rays fanned comfortably above the horizon so BOTH 3·5 and 569·571 stay visible
    const pad = 0.072 * PI,
      d = Math.max(1.35, 1.75 * sc),
      fs = Math.max(7, Math.min(S * 0.058, r * 0.155)),
      rRing = r * 1.15,
      pi = new Path2D(),
      pa = new Path2D(),
      dotsI = [],
      dotsA = [],
      lab = [];

    // subtle hairline semicircular guide arc joining the inner base of the rays
    c.save();
    c.strokeStyle = ink2;
    c.globalAlpha = fa * 0.38;
    c.lineWidth = LW(O, 0.45);
    c.beginPath();
    ell(c, cx, cy, rRing, rRing, okU, PI + pad * 0.65, TAU - pad * 0.65, 60);
    c.stroke();
    c.restore();

    for (let k = 0; k < 26; k++) {
      const s = st(a, 0.2 + k * 0.022, 0.15);
      if (s <= 0) continue;
      const an = PI + pad + (k / 25) * (PI - 2 * pad),
        ca = Math.cos(an),
        sa = Math.sin(an),
        q = TW[k],
        r0 = rRing + LW(O, 2),
        r1 = r * (1.42 + 0.78 * Math.sqrt(q / 571)),
        re = r0 + (r1 - r0) * s;
      for (const [P, o, dots] of [
        [pi, -d, dotsI],
        [pa, d, dotsA],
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
        if (s > 0.85) dots.push([cx + ca * re + ox, cy + sa * re + oy]);
      }
      const ex = r1 + fs * 0.78;
      if (s > 0.9) lab.push([cx + ca * ex, cy + sa * ex, an, `${q}·${q + 2}`, k]);
    }
    c.globalAlpha = fa;
    c.lineWidth = LW(O, 0.82);
    c.strokeStyle = ink;
    c.stroke(pi);
    c.strokeStyle = acc;
    c.stroke(pa);

    // paired twin terminal beads at the outer tip of each ray
    const dotR = Math.max(0.9, LW(O, 1.05));
    c.fillStyle = ink;
    c.beginPath();
    for (const [dx, dy] of dotsI) {
      if (okU(dx, dy, 2)) {
        c.moveTo(dx + dotR, dy);
        c.arc(dx, dy, dotR, 0, TAU);
      }
    }
    c.fill();
    c.fillStyle = acc;
    c.beginPath();
    for (const [dx, dy] of dotsA) {
      if (okU(dx, dy, 2)) {
        c.moveTo(dx + dotR, dy);
        c.arc(dx, dy, dotR, 0, TAU);
      }
    }
    c.fill();

    // radial twin-prime labels (never clipped by the horizon)
    const every = fs < 7.2 ? 2 : 1;
    c.font = `${fs}px ${MONO}`;
    c.textBaseline = 'middle';
    c.fillStyle = ink2;
    for (const [x, y, an, s, k] of lab) {
      if (k % every && k != 25 && k != 0) continue;
      const left = Math.cos(an) < 0;
      if (y > hz - fs * 0.45 || !ok(x, y, fs * 0.35)) continue;
      c.save();
      c.translate(x, y);
      c.rotate(left ? an + PI : an);
      c.textAlign = left ? 'right' : 'left';
      c.fillText(s, 0, 0);
      c.restore();
    }

    // reflection on the sea: warm contact bar right under the sun, receding perspective wave troughs & accent sun-path
    const baseGap = Math.max(3.2, 4.2 * sc);
    // crisp top reflection bar right at the waterline
    c.save();
    c.strokeStyle = acc;
    c.globalAlpha = fa * 0.92;
    c.lineWidth = LW(O, 1.45);
    c.beginPath();
    const chw = Math.sqrt(Math.max(0, r * r - (hz - cy) ** 2)) * 0.98;
    seg(c, cx - chw, hz + LW(O, 2.6), cx + chw, hz + LW(O, 2.6), ok, 0, 5);
    c.stroke();
    c.restore();

    for (let j = 0; j < 11; j++) {
      const yy = hz + baseGap * 1.3 + j * baseGap * (1 + j * 0.16);
      if (yy > O.h - 16) break;
      const depth = j / 10,
        sh = Math.sin(p * 3 + j * 1.35) * r * (0.06 + depth * 0.08),
        hw = r * (0.94 - j * 0.065) * (1 - 0.25 * cl(dp, 0, 1));

      // darker ink wave troughs flanking and threading the glinting path
      c.save();
      c.strokeStyle = ink;
      c.globalAlpha = fa * (0.48 - depth * 0.18);
      c.lineWidth = LW(O, 0.45 + depth * 0.55);
      c.beginPath();
      const nw = 5 + (j < 4 ? 2 : 0);
      for (let q = 0; q < nw; q++) {
        const u = R(j * 9 + q, 51),
          x1 = xL + (xR - xL) * (0.04 + 0.92 * u) + sh * 0.7,
          len = S * (0.045 + depth * 0.11) * (0.65 + 0.7 * R(j * 9 + q, 52));
        // keep distant ink troughs framing the sun column rather than cutting over its bright center
        if (Math.abs(x1 + len * 0.5 - cx) < hw * 0.68 && q % 2 == 0) continue;
        seg(c, Math.max(xL, x1), yy, Math.min(xR, x1 + len), yy, ok, 0, 5);
      }
      c.stroke();
      c.restore();

      // accent sun-path shimmer strokes, tapering from solid horizontal glints to loose broken ripples
      if (hw > 3) {
        c.save();
        c.strokeStyle = acc;
        c.globalAlpha = fa * (0.88 - depth * 0.48);
        c.lineWidth = LW(O, Math.max(0.55, 1.15 - depth * 0.45));
        c.beginPath();
        const segs = j < 2 ? 2 : j < 6 ? 3 : 2;
        for (let q = 0; q < segs; q++) {
          const frac = (q + 0.15) / segs,
            x1 = cx - hw + sh + frac * hw * 2,
            sw = (hw * 1.45) / segs * (0.6 + 0.35 * R(j * 5 + q, 61));
          if (x1 < cx + hw + sh) seg(c, x1, yy, Math.min(cx + hw + sh, x1 + sw), yy, ok, 0, 4);
        }
        c.stroke();
        c.restore();
      }
    }
    c.restore();
    reset(c);
  }
  // dividers on a log scale: closing from 70,000,000 (2013) to 246 (2014); 246 down to 2 is still open

  // sieve of Eratosthenes, 1..100: composites struck out, twin primes circled and bowed in the accent

  K.register('twinprimes', { id: 'sunset', label: 'Setting sun', draw: sunset });

  /* ================= THE LIZZIE BENNET DIARIES ================= */
  // costume theatre: hat stand with Mrs Bennet's garden hat, Darcy's newsie cap and bowtie; side table with Bing's head mirror, Mr Bennet's pipe, Jane's pink flower
  function costume(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      H = Math.min(S * 2.4, h * 0.78, w * 0.62),
      U = H / 2.4,
      xs = rx(O) - U * 0.9,
      yf = O.cy + H * 0.52,
      top = yf - H,
      fa = st(a, 0, 0.35),
      sw = Math.sin(p * 1.7) * 0.04;
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';

    const fillPts = (f, n) =>
      knock(c, O, () => {
        for (let i = 0; i <= n; i++) {
          const q = f(i / n);
          i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]);
        }
        c.closePath();
      });

    // floor line with subtle tapered ends
    c.strokeStyle = ink;
    c.globalAlpha = fa;
    c.lineWidth = LW(O, 0.75);
    c.beginPath();
    seg(c, xs - U * 2.65, yf, xs + U * 0.85, yf, ok, 0, 6);
    c.stroke();

    // soft hatched contact shadow beneath the hat stand tripod
    c.save();
    c.strokeStyle = ink2;
    c.lineWidth = LW(O, 0.55);
    for (let sh = 0; sh < 3; sh++) {
      const sy = yf + (sh + 1) * LW(O, 1.5),
        hw = U * (0.48 - sh * 0.09);
      c.globalAlpha = fa * (0.28 - sh * 0.07);
      c.beginPath();
      seg(c, xs - hw + U * 0.02, sy, xs + hw + U * 0.06, sy, ok, 0, 5);
      c.stroke();
    }
    c.restore();

    // hat stand: turned wooden column with tapered profile, collar rings, bell base, and three cabriole feet resting squarely on yf
    const pw0 = U * 0.026,
      pw1 = U * 0.044,
      pTop = top + U * 0.14,
      pBot = yf - U * 0.17;
    knock(c, O, () => {
      c.moveTo(xs - pw0, pTop);
      c.lineTo(xs + pw0, pTop);
      c.lineTo(xs + pw1, pBot);
      c.lineTo(xs - pw1, pBot);
      c.closePath();
    });
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 1.25);
    c.beginPath();
    seg(c, xs - pw0, pTop, xs - pw1, pBot, ok, 0, 5);
    seg(c, xs + pw0, pTop, xs + pw1, pBot, ok, 0, 5);
    c.stroke();

    // right-side wood turning shading line along the pole
    c.save();
    c.strokeStyle = ink2;
    c.lineWidth = LW(O, 0.45);
    c.globalAlpha = fa * 0.55;
    c.beginPath();
    seg(c, xs + pw0 * 0.4, pTop + U * 0.04, xs + pw1 * 0.42, pBot - U * 0.03, ok, 0, 5);
    seg(c, xs + pw0 * 0.05, pTop + U * 0.1, xs + pw1 * 0.08, pBot - U * 0.08, ok, 0, 5);
    c.stroke();
    c.restore();

    // turned collar rings on the column (below finial, upper hook hub, lower hook hub, and waist)
    c.strokeStyle = ink;
    for (const [cyRing, rw] of [
      [top + U * 0.15, U * 0.055],
      [top + U * 0.34, U * 0.068],
      [top + U * 0.76, U * 0.066],
      [yf - U * 0.2, U * 0.072],
    ]) {
      knock(c, O, () => c.ellipse(xs, cyRing, rw, U * 0.018, 0, 0, TAU));
      c.lineWidth = LW(O, 0.95);
      c.beginPath();
      ell(c, xs, cyRing, rw, U * 0.018, ok, 0, TAU, 16);
      c.stroke();
    }

    // bell-shaped base plinth connecting column smoothly to the three splayed feet
    const bell = [
      [xs - U * 0.06, yf - U * 0.19],
      [xs + U * 0.06, yf - U * 0.19],
      [xs + U * 0.105, yf - U * 0.11],
      [xs - U * 0.105, yf - U * 0.11],
    ];
    kpoly(c, O, bell);
    c.lineWidth = LW(O, 1.15);
    c.beginPath();
    poly(c, bell, ok, 1, 3);
    c.stroke();

    // three sculpted cabriole feet landing squarely ON yf (never piercing below the floor)
    c.lineWidth = LW(O, 1.35);
    for (const s of [-1, 1]) {
      c.beginPath();
      trace(
        c,
        16,
        (t) => [
          xs + s * (U * 0.08 + U * 0.34 * t),
          yf - U * 0.125 + Math.pow(t, 1.35) * U * 0.115 - Math.sin(t * PI) * U * 0.045,
        ],
        ok,
        0,
      );
      c.stroke();
      // underside edge line for real leg thickness
      c.lineWidth = LW(O, 0.7);
      c.beginPath();
      trace(
        c,
        14,
        (t) => [
          xs + s * (U * 0.07 + U * 0.32 * t),
          yf - U * 0.095 + Math.pow(t, 1.3) * U * 0.085 - Math.sin(t * PI) * U * 0.032,
        ],
        ok,
        0,
      );
      c.stroke();
      c.lineWidth = LW(O, 1.35);
      // rounded pad foot resting on yf
      if (ok(xs + s * U * 0.42, yf - U * 0.01, 3)) {
        c.fillStyle = ink;
        c.beginPath();
        c.ellipse(xs + s * U * 0.42, yf - U * 0.012, U * 0.028, U * 0.014, 0, 0, TAU);
        c.fill();
      }
    }
    // front-center foreshortened curved leg ending cleanly at yf
    c.lineWidth = LW(O, 1.25);
    c.beginPath();
    trace(
      c,
      12,
      (t) => [xs + U * 0.035 * Math.sin(t * PI * 0.6), yf - U * 0.11 + t * U * 0.096],
      ok,
      0,
    );
    c.stroke();
    if (ok(xs + U * 0.033, yf - U * 0.01, 3)) {
      c.fillStyle = ink;
      c.beginPath();
      c.ellipse(xs + U * 0.033, yf - U * 0.013, U * 0.024, U * 0.013, 0, 0, TAU);
      c.fill();
    }

    // turned acorn finial on top
    knock(c, O, () => {
      c.ellipse(xs, top + U * 0.085, U * 0.05, U * 0.062, 0, 0, TAU);
    });
    c.lineWidth = LW(O, 1.15);
    c.beginPath();
    ell(c, xs, top + U * 0.085, U * 0.05, U * 0.062, ok, 0, TAU, 18);
    c.stroke();
    c.lineWidth = LW(O, 0.5);
    c.beginPath();
    ell(c, xs, top + U * 0.095, U * 0.052, U * 0.018, ok, 0, PI, 10);
    c.stroke();
    if (ok(xs, top + U * 0.018, 2)) {
      c.fillStyle = ink;
      c.beginPath();
      c.arc(xs, top + U * 0.018, U * 0.014, 0, TAU);
      c.fill();
    }

    // four curved brass-style S-hooks emerging from the upper and lower collared hubs
    const hooks = [
        [-1, top + U * 0.34, 0.33],
        [1, top + U * 0.34, 0.31],
        [-1, top + U * 0.76, 0.25],
        [1, top + U * 0.76, 0.27],
      ],
      hk = [];
    c.lineWidth = LW(O, 1.05);
    for (const [s, y, reach] of hooks) {
      const tipX = xs + s * U * reach,
        tipY = y - U * 0.055;
      c.beginPath();
      trace(
        c,
        16,
        (t) => [
          xs + s * (U * 0.05 + U * (reach - 0.05) * t),
          y + Math.sin(t * PI) * U * 0.048 - t * U * 0.055 - Math.sin(t * PI * 2) * U * 0.012,
        ],
        ok,
        0,
      );
      c.stroke();
      if (ok(tipX, tipY, 3)) {
        c.fillStyle = ink;
        c.beginPath();
        c.arc(tipX, tipY, U * 0.019, 0, TAU);
        c.fill();
      }
      hk.push([tipX, tipY]);
    }

    // Mrs Bennet's floppy garden hat, draped naturally on the upper-left hook (clear of Darcy's cap & bowtie)
    const s1 = st(a, 0.15, 0.3);
    if (s1 > 0) {
      const [hx, hy] = hk[0],
        ro = -0.25 + sw,
        cs = Math.cos(ro),
        sn = Math.sin(ro),
        bw = U * 0.52,
        P = (u, v) => [hx - U * 0.15 + u * cs - v * sn, hy + U * 0.03 + u * sn + v * cs],
        cy0 = bw * 0.58;
      c.globalAlpha = s1;
      const brim = (t) => {
        const an = t * TAU,
          rr = 1 + 0.065 * Math.sin(an * 7 + 0.9) + 0.025 * Math.cos(an * 3);
        return P(
          Math.cos(an) * bw * rr,
          cy0 + Math.sin(an) * bw * 0.39 * rr + Math.max(0, Math.sin(an)) * bw * 0.075,
        );
      };
      fillPts(brim, 64);

      // delicate underside straw brim shading on lower edge (light from upper-left)
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.42);
      c.globalAlpha = s1 * 0.44;
      c.beginPath();
      for (let k = 0; k < 28; k++) {
        const t = 0.05 + (k / 27) * 0.46,
          an = t * TAU,
          [x1, y1] = brim(t),
          q = P(Math.cos(an) * bw * 0.72, cy0 + Math.sin(an) * bw * 0.28);
        seg(c, x1, y1, q[0], q[1], ok, 0, 4);
      }
      // two subtle concentric woven straw braid arcs across the brim
      for (const f of [0.68, 0.84]) {
        trace(
          c,
          44,
          (t) => {
            const an = t * TAU,
              rr = 1 + 0.04 * Math.sin(an * 7 + 0.9);
            return P(Math.cos(an) * bw * f * rr, cy0 + Math.sin(an) * bw * 0.39 * f * rr);
          },
          ok,
          0,
        );
      }
      c.stroke();
      c.restore();

      // crisp outer scalloped brim contour
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 1.3);
      c.beginPath();
      trace(c, 80, brim, ok, 0);
      c.stroke();

      // domed crown of the straw hat
      const cr = bw * 0.42,
        cb = cy0 - bw * 0.02,
        crown = (t) => {
          const an = PI + t * PI;
          return P(Math.cos(an) * cr, cb + Math.sin(an) * bw * 0.56);
        };
      knock(c, O, () => {
        for (let i = 0; i <= 26; i++) {
          const q = crown(i / 26);
          i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]);
        }
        for (let i = 0; i <= 14; i++) {
          const an = (i / 14) * PI,
            q = P(Math.cos(an) * cr, cb + Math.sin(an) * cr * 0.34);
          c.lineTo(q[0], q[1]);
        }
        c.closePath();
      });

      // coherent right-side vertical straw hatching on the crown dome
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.4);
      c.globalAlpha = s1 * 0.48;
      c.beginPath();
      for (let k = 0; k < 8; k++) {
        const u = cr * (0.14 + k * 0.115),
          topH = bw * 0.56 * Math.sqrt(Math.max(0, 1 - (u / cr) ** 2));
        trace(
          c,
          8,
          (t) => P(u, cb - topH * (1 - t) + cr * 0.32 * Math.sqrt(Math.max(0, 1 - (u / cr) ** 2)) * t * 0.55),
          ok,
          0,
        );
      }
      c.stroke();
      c.restore();

      c.strokeStyle = ink;
      c.lineWidth = LW(O, 1.25);
      c.beginPath();
      trace(c, 34, crown, ok, 0);
      trace(
        c,
        18,
        (t) => {
          const an = t * PI;
          return P(Math.cos(an) * cr, cb + Math.sin(an) * cr * 0.34);
        },
        ok,
        0,
      );
      c.stroke();

      // sculpted accent ribbon band with crisp ink outlines, bow loops, and notched draping tails
      const rTop = (t) => {
          const an = t * PI;
          return P(Math.cos(an) * cr * 1.02, cb - bw * 0.135 + Math.sin(an) * cr * 0.34);
        },
        rBot = (t) => {
          const an = t * PI;
          return P(Math.cos(an) * cr * 1.02, cb - bw * 0.03 + Math.sin(an) * cr * 0.35);
        };
      c.fillStyle = acc;
      c.beginPath();
      for (let i = 0; i <= 18; i++) {
        const q = rTop(i / 18);
        i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]);
      }
      for (let i = 18; i >= 0; i--) {
        const q = rBot(i / 18);
        c.lineTo(q[0], q[1]);
      }
      c.closePath();
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.72);
      c.beginPath();
      trace(c, 20, rTop, ok, 0);
      trace(c, 20, rBot, ok, 0);
      c.stroke();

      // bow knot, two folded loops & two softly draped swallowtail ribbons
      const bk = P(cr * 0.76, cb - bw * 0.015);
      for (const sd of [-1, 1]) {
        const lp = [
          P(cr * 0.76, cb - bw * 0.015),
          P(cr * (0.76 + sd * 0.34), cb - bw * 0.13),
          P(cr * (0.76 + sd * 0.37), cb + bw * 0.06),
        ];
        c.fillStyle = acc;
        c.beginPath();
        c.moveTo(lp[0][0], lp[0][1]);
        c.quadraticCurveTo(lp[1][0], lp[1][1], lp[2][0], lp[2][1]);
        c.closePath();
        c.fill();
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 0.72);
        c.beginPath();
        c.moveTo(lp[0][0], lp[0][1]);
        c.quadraticCurveTo(lp[1][0], lp[1][1], lp[2][0], lp[2][1]);
        c.closePath();
        c.stroke();
      }
      // two draping notched tails curving over the brim lip
      c.strokeStyle = acc;
      c.lineWidth = LW(O, 2.5);
      c.beginPath();
      trace(
        c,
        14,
        (t) => P(cr * 0.8 + t * bw * 0.12 + Math.sin(t * 4) * bw * 0.025, cb + t * bw * 0.52),
        ok,
        0,
      );
      trace(
        c,
        14,
        (t) => P(cr * 0.7 - t * bw * 0.04 + Math.sin(t * 3.5) * bw * 0.02, cb + t * bw * 0.58),
        ok,
        0,
      );
      c.stroke();
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.45);
      c.beginPath();
      trace(
        c,
        14,
        (t) => P(cr * 0.8 + t * bw * 0.12 + Math.sin(t * 4) * bw * 0.025, cb + t * bw * 0.52),
        ok,
        0,
      );
      trace(
        c,
        14,
        (t) => P(cr * 0.7 - t * bw * 0.04 + Math.sin(t * 3.5) * bw * 0.02, cb + t * bw * 0.58),
        ok,
        0,
      );
      c.stroke();
      if (ok(bk[0], bk[1], 3)) {
        c.fillStyle = acc;
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 0.75);
        c.beginPath();
        c.arc(bk[0], bk[1], U * 0.024, 0, TAU);
        c.fill();
        c.stroke();
      }
    }

    // Darcy's newsie cap, cleanly separated on the upper-right hook: full 8-panel billowing tweed crown + curved stitched peak
    const s2 = st(a, 0.25, 0.3);
    if (s2 > 0) {
      const [hx, hy] = hk[1],
        ro = 0.08 - sw,
        cs = Math.cos(ro),
        sn = Math.sin(ro),
        W = U * 0.48,
        Hc = U * 0.22,
        P = (u, v) => {
          u -= W * 0.16;
          v += Hc * 0.85;
          return [hx + u * cs - v * sn, hy + u * sn + v * cs];
        };
      c.globalAlpha = s2;
      const crw = crv(
        [
          [0, 0],
          [-W * 0.08, -Hc * 0.58],
          [W * 0.18, -Hc * 1.02],
          [W * 0.62, -Hc * 1.12],
          [W * 1.08, -Hc * 0.82],
          [W * 1.16, -Hc * 0.4],
          [W * 0.96, -Hc * 0.04],
          [W, 0],
        ].map((q) => P(q[0], q[1])),
      );
      const peak = [
        P(W * 0.72, -Hc * 0.02),
        P(W * 1.38, Hc * 0.2),
        P(W * 1.31, Hc * 0.38),
        P(W * 0.68, Hc * 0.16),
      ];
      kpoly(c, O, peak);
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 1.2);
      c.beginPath();
      poly(c, peak, ok, 1, 3);
      c.stroke();
      // stitched peak brim line
      c.lineWidth = LW(O, 0.42);
      c.beginPath();
      const ps0 = P(W * 0.76, Hc * 0.08),
        ps1 = P(W * 1.3, Hc * 0.28);
      seg(c, ps0[0], ps0[1], ps1[0], ps1[1], ok, 0, 3);
      c.stroke();

      fillPts(crw, 44);
      // delicate tweed/herringbone hatch shading on lower rear panel & underside overhang
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.38);
      c.globalAlpha = s2 * 0.45;
      c.beginPath();
      for (let k = 0; k < 7; k++) {
        const q1 = P(W * (0.04 + k * 0.075), -Hc * (0.58 - k * 0.05)),
          q2 = P(W * (0.09 + k * 0.07), -Hc * 0.06);
        seg(c, q1[0], q1[1], q2[0], q2[1], ok, 0, 3);
      }
      for (let k = 0; k < 6; k++) {
        const q1 = P(W * (0.76 + k * 0.062), -Hc * (0.72 - k * 0.09)),
          q2 = P(W * (0.81 + k * 0.058), -Hc * (0.2 - k * 0.025));
        seg(c, q1[0], q1[1], q2[0], q2[1], ok, 0, 3);
      }
      c.stroke();
      c.restore();

      c.strokeStyle = ink;
      c.lineWidth = LW(O, 1.25);
      c.beginPath();
      trace(c, 52, crw, ok, 0);
      const b0 = P(0, 0),
        b1 = P(W, 0);
      seg(c, b0[0], b0[1], b1[0], b1[1], ok, 0, 3);
      c.stroke();

      // billowing 8-panel seams converging to the covered top button
      c.lineWidth = LW(O, 0.62);
      c.beginPath();
      const bt = P(W * 0.5, -Hc * 1.1);
      for (const u of [0.1, 0.38, 0.68, 0.92]) {
        const e = P(W * u, 0);
        trace(
          c,
          12,
          (t) => [
            bt[0] + (e[0] - bt[0]) * t + Math.sin(t * PI) * (u - 0.45) * W * 0.28,
            bt[1] + (e[1] - bt[1]) * t,
          ],
          ok,
          0,
        );
      }
      c.stroke();
      if (ok(bt[0], bt[1], 3)) {
        if (paper) {
          c.fillStyle = paper;
          c.beginPath();
          c.arc(bt[0], bt[1], U * 0.03, 0, TAU);
          c.fill();
        }
        c.fillStyle = ink;
        c.beginPath();
        c.arc(bt[0], bt[1], U * 0.022, 0, TAU);
        c.fill();
      }
    }

    // Darcy's butterfly bowtie draped from the lower-right hook by its actual neckband loop
    const s3 = st(a, 0.35, 0.3);
    if (s3 > 0) {
      const [hx, hy] = hk[3],
        bwid = U * 0.215,
        ty = hy + U * 0.23 + sw * U * 0.6;
      c.globalAlpha = s3;
      // draped neckband loop hanging cleanly from the knob tip
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.85);
      c.beginPath();
      trace(c, 12, (t) => [hx - Math.sin(t * PI) * U * 0.026, hy + t * (ty - hy - bwid * 0.16)], ok, 0);
      trace(c, 12, (t) => [hx + Math.sin(t * PI) * U * 0.026, hy + t * (ty - hy - bwid * 0.16)], ok, 0);
      c.stroke();

      // sculpted flared butterfly wings (curved concave top/bottom contours instead of sharp triangles)
      for (const sd of [-1, 1]) {
        knock(c, O, () => {
          c.moveTo(hx + sd * bwid * 0.08, ty - bwid * 0.16);
          c.quadraticCurveTo(hx + sd * bwid * 0.58, ty - bwid * 0.42, hx + sd * bwid, ty - bwid * 0.34);
          c.quadraticCurveTo(hx + sd * bwid * 1.07, ty, hx + sd * bwid * 0.96, ty + bwid * 0.36);
          c.quadraticCurveTo(hx + sd * bwid * 0.54, ty + bwid * 0.4, hx + sd * bwid * 0.08, ty + bwid * 0.16);
          c.closePath();
        });
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 1.2);
        c.beginPath();
        c.moveTo(hx + sd * bwid * 0.08, ty - bwid * 0.16);
        c.quadraticCurveTo(hx + sd * bwid * 0.58, ty - bwid * 0.42, hx + sd * bwid, ty - bwid * 0.34);
        c.quadraticCurveTo(hx + sd * bwid * 1.07, ty, hx + sd * bwid * 0.96, ty + bwid * 0.36);
        c.quadraticCurveTo(hx + sd * bwid * 0.54, ty + bwid * 0.4, hx + sd * bwid * 0.08, ty + bwid * 0.16);
        c.stroke();
        // silk pleat creases radiating out from the pinched knot + soft lower fold hatching
        c.save();
        c.strokeStyle = ink2;
        c.lineWidth = LW(O, 0.45);
        c.globalAlpha = s3 * 0.65;
        c.beginPath();
        for (const f of [-0.14, 0, 0.16]) {
          seg(c, hx + sd * bwid * 0.14, ty + bwid * f * 0.5, hx + sd * bwid * 0.72, ty + bwid * f * 1.65, ok, 0, 3);
        }
        c.stroke();
        c.restore();
      }
      // wrapped center knot with rounded corners
      const kw = bwid * 0.15,
        kh = bwid * 0.21;
      knock(c, O, () => {
        c.moveTo(hx - kw, ty - kh);
        c.quadraticCurveTo(hx, ty - kh * 1.15, hx + kw, ty - kh);
        c.lineTo(hx + kw, ty + kh);
        c.quadraticCurveTo(hx, ty + kh * 1.15, hx - kw, ty + kh);
        c.closePath();
      });
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 1.15);
      c.beginPath();
      c.moveTo(hx - kw, ty - kh);
      c.quadraticCurveTo(hx, ty - kh * 1.15, hx + kw, ty - kh);
      c.lineTo(hx + kw, ty + kh);
      c.quadraticCurveTo(hx, ty + kh * 1.15, hx - kw, ty + kh);
      c.closePath();
      c.stroke();
    }

    // side table with Bing's head mirror, Mr Bennet's curved briar pipe, and Jane's pink flower
    const s4 = st(a, 0.2, 0.3);
    if (s4 > 0) {
      const tx = xs - U * 1.62 + dp * U * 0.06,
        ty = yf - U * 0.62,
        tw = U * 0.76,
        ry = tw * 0.2;
      c.globalAlpha = s4;

      // contact shadow directly beneath the side table pedestal base
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.55);
      for (let sh = 0; sh < 3; sh++) {
        const sy = yf + (sh + 1) * LW(O, 1.5),
          hw = tw * (0.48 - sh * 0.1);
        c.globalAlpha = s4 * (0.28 - sh * 0.07);
        c.beginPath();
        seg(c, tx - hw + U * 0.015, sy, tx + hw + U * 0.035, sy, ok, 0, 5);
        c.stroke();
      }
      c.restore();

      // turned baluster pedestal & flaring concave plinth foot resting squarely on yf
      knock(c, O, () => {
        c.moveTo(tx - U * 0.04, ty + ry + U * 0.06);
        c.lineTo(tx + U * 0.04, ty + ry + U * 0.06);
        c.lineTo(tx + U * 0.055, yf - U * 0.1);
        c.lineTo(tx - U * 0.055, yf - U * 0.1);
        c.closePath();
      });
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 1.2);
      c.beginPath();
      seg(c, tx - U * 0.036, ty + ry + U * 0.06, tx - U * 0.052, yf - U * 0.1, ok, 0, 4);
      seg(c, tx + U * 0.036, ty + ry + U * 0.06, tx + U * 0.052, yf - U * 0.1, ok, 0, 4);
      c.stroke();
      // turned pedestal collar & center bead
      knock(c, O, () => c.ellipse(tx, yf - U * 0.25, U * 0.072, U * 0.022, 0, 0, TAU));
      c.lineWidth = LW(O, 0.9);
      c.beginPath();
      ell(c, tx, yf - U * 0.25, U * 0.072, U * 0.022, ok, 0, TAU, 16);
      c.stroke();
      // curved splayed pedestal feet landing squarely on yf
      c.lineWidth = LW(O, 1.25);
      for (const s of [-1, 1]) {
        c.beginPath();
        trace(
          c,
          12,
          (t) => [tx + s * (U * 0.05 + tw * 0.44 * t), yf - U * 0.1 + Math.pow(t, 1.35) * U * 0.095],
          ok,
          0,
        );
        c.stroke();
      }
      // thin disc plinth base line tying the feet to yf
      c.lineWidth = LW(O, 0.7);
      c.beginPath();
      seg(c, tx - tw * 0.42, yf - U * 0.008, tx + tw * 0.42, yf - U * 0.008, ok, 0, 5);
      c.stroke();

      // tabletop apron rim & beveled wood thickness
      knock(c, O, () => {
        c.ellipse(tx, ty + U * 0.055, tw, ry, 0, 0, PI);
        c.lineTo(tx - tw, ty);
        c.ellipse(tx, ty, tw, ry, 0, PI, TAU);
        c.closePath();
      });
      // tabletop bevel rim shading (right/bottom edge hatched)
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.36);
      c.globalAlpha = s4 * 0.44;
      c.beginPath();
      for (let k = 0; k < 16; k++) {
        const an = (k / 15) * PI;
        if (Math.cos(an) < -0.55) continue;
        const rx0 = tx + Math.cos(an) * tw,
          ry0 = ty + Math.sin(an) * ry;
        seg(c, rx0, ry0, rx0, ry0 + U * 0.052, ok, 0, 2);
      }
      c.stroke();
      c.restore();

      c.strokeStyle = ink;
      c.lineWidth = LW(O, 1.25);
      c.beginPath();
      ell(c, tx, ty, tw, ry, ok, 0, TAU, 56);
      seg(c, tx - tw, ty, tx - tw, ty + U * 0.055, ok, 0, 3);
      seg(c, tx + tw, ty, tx + tw, ty + U * 0.055, ok, 0, 3);
      ell(c, tx, ty + U * 0.055, tw, ry, ok, 0, PI, 32);
      c.stroke();
      // subtle inner molded tabletop rim & soft wood-grain contour
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.4);
      c.globalAlpha = s4 * 0.38;
      c.beginPath();
      ell(c, tx, ty, tw * 0.91, ry * 0.85, ok, 0, TAU, 44);
      trace(
        c,
        18,
        (t) => [tx - tw * 0.6 + t * tw * 1.2, ty + ry * (0.28 + 0.1 * Math.sin(t * PI * 1.6))],
        ok,
        0,
      );
      c.stroke();
      c.restore();

      // 1) Bing's head mirror (left): headband in perspective, hinged swivel arm, concave reflector & clear sight hole
      const mx = tx - tw * 0.54,
        my = ty - U * 0.18,
        mr = U * 0.155;
      // soft contact shadow under mirror & band
      c.save();
      c.fillStyle = ink2;
      c.globalAlpha = s4 * 0.15;
      if (ok(mx + U * 0.04, ty + U * 0.02, mr)) {
        c.beginPath();
        c.ellipse(mx + U * 0.12, ty + U * 0.015, U * 0.25, U * 0.055, 0, 0, TAU);
        c.fill();
      }
      c.restore();
      // double-line headband resting flat behind/right of the reflector
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.95);
      c.beginPath();
      ell(c, mx + U * 0.12, ty - U * 0.005, U * 0.22, U * 0.058, ok, -0.35, PI * 1.15, 28);
      c.stroke();
      c.lineWidth = LW(O, 0.55);
      c.beginPath();
      ell(c, mx + U * 0.12, ty - U * 0.026, U * 0.215, U * 0.052, ok, -0.3, PI * 1.12, 26);
      c.stroke();
      // hinged metal swivel bracket joining headband to the mirror rim
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 1.1);
      c.beginPath();
      seg(c, mx + mr * 0.48, ty - U * 0.04, mx + mr * 0.36, my + mr * 0.5, ok, 0, 2);
      c.stroke();
      if (ok(mx + mr * 0.36, my + mr * 0.5, 2)) {
        c.fillStyle = ink;
        c.beginPath();
        c.arc(mx + mr * 0.36, my + mr * 0.5, U * 0.018, 0, TAU);
        c.fill();
      }
      // concave circular reflector with bezel rim, curved glass specular hatching & clear sight hole
      knock(c, O, () => c.ellipse(mx, my, mr * 0.58, mr, 0, 0, TAU));
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 1.25);
      c.beginPath();
      ell(c, mx, my, mr * 0.58, mr, ok, 0, TAU, 32);
      c.stroke();
      c.lineWidth = LW(O, 0.6);
      c.beginPath();
      ell(c, mx, my, mr * 0.43, mr * 0.8, ok, 0, TAU, 26);
      c.stroke();
      // curved specular reflection arcs on right concave dish
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.4);
      c.globalAlpha = s4 * 0.52;
      c.beginPath();
      for (let k = 1; k < 5; k++) {
        ell(
          c,
          mx + mr * 0.045 * k,
          my + mr * 0.04 * k,
          mr * 0.39 * (1 - k * 0.16),
          mr * 0.74 * (1 - k * 0.16),
          ok,
          -PI * 0.38,
          PI * 0.38,
          10,
        );
      }
      c.stroke();
      c.restore();
      // clear circular sight hole
      if (ok(mx, my, 3)) {
        c.fillStyle = ink;
        c.beginPath();
        c.ellipse(mx, my, mr * 0.08, mr * 0.14, 0, 0, TAU);
        c.fill();
      }

      // 2) Mr Bennet's curved briar pipe (center, cleanly separated from head mirror!)
      const px = tx + tw * 0.12,
        py = ty - U * 0.005;
      // soft contact shadow right under bowl heel and stem
      c.save();
      c.fillStyle = ink2;
      c.globalAlpha = s4 * 0.16;
      if (ok(px, py + U * 0.015, U * 0.2)) {
        c.beginPath();
        c.ellipse(px + U * 0.02, py + U * 0.014, U * 0.16, U * 0.032, 0, 0, TAU);
        c.fill();
      }
      c.restore();
      // gracefully curved tapered stem sweeping smoothly left-and-up (clear of the headband!)
      const stemTop = (t) => [
        px - U * 0.01 - t * U * 0.31,
        py - U * 0.058 - Math.sin(t * PI * 0.85) * U * 0.045 - t * U * 0.06,
      ];
      const stemBot = (t) => [
        px - U * 0.01 - t * U * 0.31,
        py - U * (0.018 + 0.016 * (1 - t)) - Math.sin(t * PI * 0.85) * U * 0.042 - t * U * 0.052,
      ];
      knock(c, O, () => {
        for (let i = 0; i <= 18; i++) {
          const q = stemTop(i / 18);
          i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]);
        }
        for (let i = 18; i >= 0; i--) {
          const q = stemBot(i / 18);
          c.lineTo(q[0], q[1]);
        }
        c.closePath();
      });
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 1.15);
      c.beginPath();
      trace(c, 20, stemTop, ok, 0);
      trace(c, 20, stemBot, ok, 0);
      // bite lip at tip of stem
      const bt0 = stemTop(1),
        bb0 = stemBot(1);
      seg(c, bt0[0], bt0[1], bb0[0], bb0[1], ok, 0, 2);
      c.stroke();
      // brass shank ferrule collar band joining briar wood to vulcanite stem
      const cf0 = stemTop(0.32),
        cf1 = stemBot(0.32);
      c.lineWidth = LW(O, 1.35);
      c.beginPath();
      seg(c, cf0[0], cf0[1], cf1[0], cf1[1], ok, 0, 2);
      c.stroke();

      // sculpted billiard briar bowl (rounded heel, subtly tapered belly)
      knock(c, O, () => {
        c.moveTo(px - U * 0.025, py - U * 0.165);
        c.lineTo(px + U * 0.125, py - U * 0.165);
        c.quadraticCurveTo(px + U * 0.138, py - U * 0.05, px + U * 0.088, py + U * 0.004);
        c.quadraticCurveTo(px + U * 0.04, py + U * 0.02, px - U * 0.01, py - U * 0.01);
        c.quadraticCurveTo(px - U * 0.032, py - U * 0.06, px - U * 0.025, py - U * 0.165);
        c.closePath();
      });
      // briar wood grain hatching along shaded right side of bowl
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.4);
      c.globalAlpha = s4 * 0.5;
      c.beginPath();
      for (let k = 0; k < 5; k++) {
        const f = 0.25 + k * 0.16;
        trace(
          c,
          8,
          (t) => [
            px - U * 0.02 + f * U * 0.14 + Math.sin(t * PI) * U * 0.008,
            py - U * 0.155 + t * U * (0.15 - (k > 3 ? 0.02 : 0)),
          ],
          ok,
          0,
        );
      }
      c.stroke();
      c.restore();

      c.strokeStyle = ink;
      c.lineWidth = LW(O, 1.25);
      c.beginPath();
      c.moveTo(px - U * 0.025, py - U * 0.165);
      c.quadraticCurveTo(px - U * 0.032, py - U * 0.06, px - U * 0.01, py - U * 0.01);
      c.quadraticCurveTo(px + U * 0.04, py + U * 0.02, px + U * 0.088, py + U * 0.004);
      c.quadraticCurveTo(px + U * 0.138, py - U * 0.05, px + U * 0.125, py - U * 0.165);
      c.stroke();
      // bowl rim lip + dark recessed tobacco chamber
      knock(c, O, () => c.ellipse(px + U * 0.05, py - U * 0.165, U * 0.075, U * 0.023, 0, 0, TAU));
      c.lineWidth = LW(O, 1.15);
      c.beginPath();
      ell(c, px + U * 0.05, py - U * 0.165, U * 0.075, U * 0.023, ok, 0, TAU, 18);
      c.stroke();
      if (ok(px + U * 0.05, py - U * 0.165, 3)) {
        c.fillStyle = ink;
        c.beginPath();
        c.ellipse(px + U * 0.05, py - U * 0.165, U * 0.048, U * 0.012, 0, 0, TAU);
        c.fill();
      }

      // 3) Jane's pink flower (right edge of tabletop): sculpted overlapping petals, vein ticks, stem & leaf
      const fx = tx + tw * 0.56,
        fy = ty - U * 0.095,
        fr = U * 0.125;
      // soft shadow under blossom & stem
      c.save();
      c.fillStyle = ink2;
      c.globalAlpha = s4 * 0.14;
      if (ok(fx + U * 0.02, ty + U * 0.018, fr)) {
        c.beginPath();
        c.ellipse(fx + U * 0.03, ty + U * 0.018, fr * 0.95, fr * 0.25, 0, 0, TAU);
        c.fill();
      }
      c.restore();

      // gently curved botanical stem + small sculpted leaf resting along the tabletop
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.95);
      c.beginPath();
      trace(c, 12, (t) => [fx + t * U * 0.22, fy + fr * 0.24 + Math.sin(t * PI * 0.85) * U * 0.055 + t * U * 0.03], ok, 0);
      c.stroke();
      // small sculpted leaf off the stem
      const lx = fx + U * 0.1,
        ly = fy + fr * 0.42;
      knock(c, O, () => {
        c.moveTo(lx, ly);
        c.quadraticCurveTo(lx + U * 0.06, ly - U * 0.05, lx + U * 0.11, ly - U * 0.012);
        c.quadraticCurveTo(lx + U * 0.055, ly + U * 0.032, lx, ly);
      });
      c.lineWidth = LW(O, 0.72);
      c.beginPath();
      c.moveTo(lx, ly);
      c.quadraticCurveTo(lx + U * 0.06, ly - U * 0.05, lx + U * 0.11, ly - U * 0.012);
      c.quadraticCurveTo(lx + U * 0.055, ly + U * 0.032, lx, ly);
      seg(c, lx, ly, lx + U * 0.09, ly - U * 0.012, ok, 0, 2);
      c.stroke();

      // 6 sculpted overlapping petals with delicate ink outlines and inner vein ticks
      for (let k = 0; k < 6; k++) {
        const an = (k / 6) * TAU + 0.22 + sw * 1.4,
          ex = fx + Math.cos(an) * fr * 0.56,
          ey = fy + Math.sin(an) * fr * 0.34,
          pLen = fr * (0.56 + 0.05 * Math.sin(k * 2.1)),
          pWid = fr * (0.31 + 0.04 * Math.cos(k * 1.7));
        if (!ok(ex, ey, fr * 0.45)) continue;
        c.save();
        c.translate(ex, ey);
        c.rotate(an);
        c.fillStyle = acc;
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 0.72);
        c.beginPath();
        c.ellipse(0, 0, pLen, pWid, 0, 0, TAU);
        c.fill();
        c.stroke();
        // tiny radial petal vein tick
        c.lineWidth = LW(O, 0.35);
        c.globalAlpha = s4 * 0.55;
        c.beginPath();
        c.moveTo(-pLen * 0.45, 0);
        c.lineTo(pLen * 0.18, 0);
        c.stroke();
        c.restore();
      }
      // crisp center eye + tiny stamen dots
      if (ok(fx, fy, 4)) {
        c.fillStyle = paper || ink;
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 0.75);
        c.beginPath();
        c.arc(fx, fy, fr * 0.19, 0, TAU);
        c.fill();
        c.stroke();
        c.fillStyle = ink;
        for (let k = 0; k < 5; k++) {
          const an = (k / 5) * TAU;
          c.beginPath();
          c.arc(fx + Math.cos(an) * fr * 0.09, fy + Math.sin(an) * fr * 0.065, LW(O, 0.55), 0, TAU);
          c.fill();
        }
      }
    }
    c.restore();
    reset(c);
  }
  // the camera's frame on the bedroom: REC, episode counter to 100, 3:20, string lights, three matching T-shirts, the sofa

  // Pemberley Digital: the corner office window over the bay, the Golden Gate (accent) and the Bay Bridge beyond

  K.register('lizziebennet', { id: 'costume', label: 'Costume theatre', draw: costume });

  /* ================= THE DINNER PARTY ================= */
  // from above: five friends' places at a round table, betrayal arrows drawn seat to seat until every pair is linked
  function web(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, paper, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      Rt = Math.min(S * 0.9, w * 0.16, h * 0.3),
      tx = rx(O) - Rt * 1.45,
      ty = O.cy + dp * S * 0.06,
      rot = -PI / 2 + dp * 0.18,
      fa = st(a, 0, 0.4),
      seat = (k) => rot + (k * TAU) / 5;
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';

    // subtle offset drop shadow under the entire round table overhang (light from upper-left)
    c.save();
    c.fillStyle = ink2;
    c.globalAlpha = fa * 0.09;
    if (ok(tx + Rt * 0.08, ty + Rt * 0.08, Rt)) {
      c.beginPath();
      c.arc(tx + Rt * 0.055, ty + Rt * 0.065, Rt * 1.11, 0, TAU);
      c.fill();
    }
    c.restore();

    // five sculptural curved dining chairs around the table
    for (let k = 0; k < 5; k++) {
      const an = seat(k);
      c.globalAlpha = fa;
      // subtle inner seat edge peeking beneath the tablecloth
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.65);
      c.globalAlpha = fa * 0.55;
      c.beginPath();
      trace(
        c,
        16,
        (t) => {
          const b = an - 0.39 + t * 0.78;
          return [tx + Math.cos(b) * Rt * 1.16, ty + Math.sin(b) * Rt * 1.16];
        },
        ok,
        0,
      );
      c.stroke();
      c.restore();

      // chair backrest body knockout & assertive bentwood outer rim
      knock(c, O, () => {
        for (let i = 0; i <= 18; i++) {
          const b = an - 0.49 + (i / 18) * 0.98,
            px = tx + Math.cos(b) * Rt * 1.43,
            py = ty + Math.sin(b) * Rt * 1.43;
          i ? c.lineTo(px, py) : c.moveTo(px, py);
        }
        for (let i = 18; i >= 0; i--) {
          const b = an - 0.44 + (i / 18) * 0.88,
            px = tx + Math.cos(b) * Rt * 1.33,
            py = ty + Math.sin(b) * Rt * 1.33;
          c.lineTo(px, py);
        }
        c.closePath();
      });

      // delicate hatching across the curved backrest thickness (heavier on lower-right chairs)
      const shade = 0.25 + 0.45 * Math.max(0, Math.cos(an - PI * 0.25));
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.38);
      c.globalAlpha = fa * shade;
      c.beginPath();
      for (let q = 1; q < 14; q++) {
        const t = q / 14,
          bo = an - 0.47 + t * 0.94,
          bi = an - 0.43 + t * 0.86;
        seg(
          c,
          tx + Math.cos(bo) * Rt * 1.425,
          ty + Math.sin(bo) * Rt * 1.425,
          tx + Math.cos(bi) * Rt * 1.335,
          ty + Math.sin(bi) * Rt * 1.335,
          ok,
          0,
          2,
        );
      }
      c.stroke();
      c.restore();

      c.strokeStyle = ink;
      c.lineWidth = LW(O, 1.15);
      c.beginPath();
      trace(
        c,
        20,
        (t) => {
          const b = an - 0.49 + t * 0.98;
          return [tx + Math.cos(b) * Rt * 1.43, ty + Math.sin(b) * Rt * 1.43];
        },
        ok,
        0,
      );
      trace(
        c,
        18,
        (t) => {
          const b = an - 0.44 + t * 0.88;
          return [tx + Math.cos(b) * Rt * 1.33, ty + Math.sin(b) * Rt * 1.33];
        },
        ok,
        0,
      );
      for (const s of [-1, 1]) {
        const bOuter = an + s * 0.49,
          bInner = an + s * 0.44;
        seg(
          c,
          tx + Math.cos(bOuter) * Rt * 1.43,
          ty + Math.sin(bOuter) * Rt * 1.43,
          tx + Math.cos(bOuter - s * 0.08) * Rt * 1.12,
          ty + Math.sin(bOuter - s * 0.08) * Rt * 1.12,
          ok,
          0,
          4,
        );
        seg(
          c,
          tx + Math.cos(bOuter) * Rt * 1.43,
          ty + Math.sin(bOuter) * Rt * 1.43,
          tx + Math.cos(bInner) * Rt * 1.33,
          ty + Math.sin(bInner) * Rt * 1.33,
          ok,
          0,
          2,
        );
      }
      c.stroke();
      // rounded chair-post finial dots at the corners of each backrest
      for (const s of [-1, 1]) {
        const bPost = an + s * 0.465,
          px = tx + Math.cos(bPost) * Rt * 1.38,
          py = ty + Math.sin(bPost) * Rt * 1.38;
        if (ok(px, py, 2)) {
          c.fillStyle = ink;
          c.beginPath();
          c.arc(px, py, LW(O, 1.35), 0, TAU);
          c.fill();
        }
      }
    }

    // draped round linen tablecloth with scalloped overhang & directional fold shading
    c.globalAlpha = fa;
    knock(c, O, () => {
      for (let i = 0; i <= 120; i++) {
        const an = (i / 120) * TAU,
          rr = Rt * (1.095 + 0.017 * Math.sin(an * 24));
        const px = tx + Math.cos(an) * rr,
          py = ty + Math.sin(an) * rr;
        i ? c.lineTo(px, py) : c.moveTo(px, py);
      }
      c.closePath();
    });
    // fold-valley shading lines around the skirt (stronger on the shadowed lower-right side)
    c.save();
    c.strokeStyle = ink2;
    c.lineWidth = LW(O, 0.42);
    for (let k = 0; k < 48; k++) {
      const an = (k / 48) * TAU,
        fold = 0.5 + 0.5 * Math.sin(an * 24 - PI * 0.5),
        dir = 0.42 + 0.58 * Math.max(0, Math.cos(an - PI * 0.25));
      c.globalAlpha = fa * (0.2 + 0.48 * fold * dir);
      const rOut = Rt * (1.09 + 0.016 * Math.sin(an * 24));
      c.beginPath();
      seg(
        c,
        tx + Math.cos(an) * Rt * 1.005,
        ty + Math.sin(an) * Rt * 1.005,
        tx + Math.cos(an) * rOut,
        ty + Math.sin(an) * rOut,
        ok,
        0,
        4,
      );
      c.stroke();
    }
    c.restore();

    // tablecloth rim contour, delicate stitched linen hem, and outer scalloped edge
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 1.35);
    c.beginPath();
    ell(c, tx, ty, Rt, Rt, ok, 0, TAU, 72);
    c.stroke();
    c.save();
    c.strokeStyle = ink2;
    c.lineWidth = LW(O, 0.42);
    c.globalAlpha = fa * 0.5;
    c.setLineDash([2.5 * sc, 2.5 * sc]);
    c.beginPath();
    ell(c, tx, ty, Rt * 0.968, Rt * 0.968, ok, 0, TAU, 64);
    c.stroke();
    c.restore();
    c.lineWidth = LW(O, 0.9);
    c.beginPath();
    trace(
      c,
      128,
      (t) => {
        const an = t * TAU,
          rr = Rt * (1.095 + 0.017 * Math.sin(an * 24));
        return [tx + Math.cos(an) * rr, ty + Math.sin(an) * rr];
      },
      ok,
      0,
    );
    c.stroke();

    // five place settings: rimmed ceramic plates, sculpted forks & knives, wine glasses (seat 2 knocked over & spilling!)
    const pr = Rt * 0.168,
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

      // subtle cast shadow beneath each plate on the linen cloth (light from upper-left)
      c.save();
      c.fillStyle = ink2;
      c.globalAlpha = s * 0.13;
      if (ok(px + pr * 0.08, py + pr * 0.08, pr)) {
        c.beginPath();
        c.arc(px + pr * 0.07, py + pr * 0.09, pr * 1.02, 0, TAU);
        c.fill();
      }
      c.restore();

      // ceramic plate knockout, assertive outer rim, delicate inner well ring & lower-right rim shading
      knock(c, O, () => c.arc(px, py, pr, 0, TAU));
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 1.15);
      c.beginPath();
      ell(c, px, py, pr, pr, ok, 0, TAU, 34);
      c.stroke();
      c.lineWidth = LW(O, 0.55);
      c.beginPath();
      ell(c, px, py, pr * 0.68, pr * 0.68, ok, 0, TAU, 26);
      c.stroke();
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.42);
      c.globalAlpha = s * 0.42;
      c.beginPath();
      ell(c, px, py, pr * 0.84, pr * 0.84, ok, -0.25, PI * 0.9, 18);
      c.stroke();
      c.restore();

      // sculpted silverware: dinner fork on the left (sd=-1), dinner knife on the right (sd=1)
      const placePt = (ox, oy, u, v) => [ox + ux * u + vx * v, oy + uy * u + vy * v];
      // Fork (left side relative to seat facing center)
      {
        const fx = px - vx * pr * 1.32,
          fy = py - vy * pr * 1.32;
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 0.85);
        c.beginPath();
        const h0 = placePt(fx, fy, pr * 0.78, 0),
          neck = placePt(fx, fy, -pr * 0.28, 0),
          shL = placePt(fx, fy, -pr * 0.48, -pr * 0.14),
          shR = placePt(fx, fy, -pr * 0.48, pr * 0.14);
        seg(c, h0[0], h0[1], neck[0], neck[1], ok, 0, 3);
        seg(c, neck[0], neck[1], shL[0], shL[1], ok, 0, 2);
        seg(c, neck[0], neck[1], shR[0], shR[1], ok, 0, 2);
        for (const f of [-0.13, 0, 0.13]) {
          const t0 = placePt(fx, fy, -pr * 0.48, f * pr),
            t1 = placePt(fx, fy, -pr * 0.98, f * pr);
          seg(c, t0[0], t0[1], t1[0], t1[1], ok, 0, 2);
        }
        c.stroke();
      }
      // Knife (right side relative to seat facing center)
      {
        const kx = px + vx * pr * 1.32,
          ky = py + vy * pr * 1.32;
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 0.9);
        c.beginPath();
        const h0 = placePt(kx, ky, pr * 0.78, 0),
          h1 = placePt(kx, ky, -pr * 0.06, 0);
        seg(c, h0[0], h0[1], h1[0], h1[1], ok, 0, 3);
        c.stroke();
        // curved knife blade
        const bl0 = placePt(kx, ky, -pr * 0.06, -pr * 0.04),
          blTip = placePt(kx, ky, -pr * 0.96, 0),
          blMid = placePt(kx, ky, -pr * 0.52, pr * 0.13);
        knock(c, O, () => {
          c.moveTo(bl0[0], bl0[1]);
          c.lineTo(blTip[0], blTip[1]);
          c.quadraticCurveTo(blMid[0], blMid[1], bl0[0], bl0[1]);
          c.closePath();
        });
        c.lineWidth = LW(O, 0.65);
        c.beginPath();
        c.moveTo(bl0[0], bl0[1]);
        c.lineTo(blTip[0], blTip[1]);
        c.quadraticCurveTo(blMid[0], blMid[1], bl0[0], bl0[1]);
        c.stroke();
      }

      // wine glasses: upright goblets at seats 0,1,3,4; tipped glass with organic spilled wine pool at seat 2!
      const gx = px - ux * pr * 1.24 + vx * pr * 1.18,
        gy = py - uy * pr * 1.24 + vy * pr * 1.18;
      if (k != 2) {
        c.save();
        // delicate wine meniscus tint echo inside upright glass
        if (ok(gx, gy, pr * 0.35)) {
          c.fillStyle = acc;
          c.globalAlpha = s * 0.24;
          c.beginPath();
          c.arc(gx, gy, pr * 0.21, 0, TAU);
          c.fill();
        }
        c.restore();
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 0.85);
        c.beginPath();
        ell(c, gx, gy, pr * 0.3, pr * 0.3, ok, 0, TAU, 18);
        c.stroke();
        c.lineWidth = LW(O, 0.42);
        c.beginPath();
        ell(c, gx, gy, pr * 0.16, pr * 0.16, ok, 0, TAU, 12);
        c.stroke();
        // tiny rim glint dot
        if (ok(gx - pr * 0.11, gy - pr * 0.11, 2)) {
          c.fillStyle = paper || ink;
          c.beginPath();
          c.arc(gx - pr * 0.11, gy - pr * 0.11, LW(O, 0.7), 0, TAU);
          c.fill();
        }
      } else {
        // organic spilled wine pool flowing DIRECTLY out of the tipped goblet mouth!
        const dirA = an + 0.52,
          dxG = Math.cos(dirA),
          dyG = Math.sin(dirA),
          // mouth of the tipped goblet pointing inward toward the pool
          mouthX = gx - dxG * pr * 0.36,
          mouthY = gy - dyG * pr * 0.36,
          poolX = mouthX - dxG * pr * 0.62,
          poolY = mouthY - dyG * pr * 0.62;

        // outer soft wine stain
        c.save();
        c.fillStyle = acc;
        c.globalAlpha = s * 0.32;
        if (ok(poolX, poolY, pr)) {
          c.beginPath();
          c.ellipse(poolX, poolY, pr * 0.88, pr * 0.46, dirA + 0.12, 0, TAU);
          c.fill();
        }
        // deeper core pool right against the glass rim
        c.globalAlpha = s * 0.58;
        if (ok(poolX, poolY, pr * 0.7)) {
          c.beginPath();
          c.ellipse(mouthX - dxG * pr * 0.42, mouthY - dyG * pr * 0.42, pr * 0.52, pr * 0.28, dirA - 0.08, 0, TAU);
          c.fill();
        }
        // two tiny escaped wine droplets
        c.globalAlpha = s * 0.52;
        for (const [ox, oy, rr] of [
          [-dxG * pr * 1.38 + dyG * pr * 0.22, -dyG * pr * 1.38 - dxG * pr * 0.22, pr * 0.11],
          [-dxG * pr * 1.05 - dyG * pr * 0.52, -dyG * pr * 1.05 + dxG * pr * 0.52, pr * 0.08],
        ]) {
          if (ok(mouthX + ox, mouthY + oy, 3)) {
            c.beginPath();
            c.arc(mouthX + ox, mouthY + oy, rr, 0, TAU);
            c.fill();
          }
        }
        c.restore();

        // tipped wine glass: foot + stem + flared goblet bowl connected cleanly into the spill
        const footX = gx + dxG * pr * 0.52,
          footY = gy + dyG * pr * 0.52,
          neckX = gx + dxG * pr * 0.16,
          neckY = gy + dyG * pr * 0.16,
          pxG = -dyG,
          pyG = dxG;
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 0.85);
        c.beginPath();
        // stem
        seg(c, footX, footY, neckX, neckY, ok, 0, 2);
        // foreshortened round glass foot
        ell(c, footX, footY, pr * 0.09, pr * 0.24, ok, 0, TAU, 12, dirA);
        // flared goblet bowl sides connecting cleanly to the oval mouth
        c.moveTo(neckX, neckY);
        c.quadraticCurveTo(gx + pxG * pr * 0.24, gy + pyG * pr * 0.24, mouthX + pxG * pr * 0.26, mouthY + pyG * pr * 0.26);
        c.moveTo(neckX, neckY);
        c.quadraticCurveTo(gx - pxG * pr * 0.24, gy - pyG * pr * 0.24, mouthX - pxG * pr * 0.26, mouthY - pyG * pr * 0.26);
        c.stroke();
        // open oval rim of the tipped goblet
        c.lineWidth = LW(O, 0.9);
        c.beginPath();
        ell(c, mouthX, mouthY, pr * 0.1, pr * 0.26, ok, 0, TAU, 16, dirA);
        c.stroke();
      }
    }

    // the betrayals: Layer 1 (solid outer cycle) then Layer 2 (dashed inner pentagram star)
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
        isRing = k < 5,
        bend = (isRing ? -0.145 : 0.065) * L,
        mx = (x1 + x2) / 2 - uy * bend,
        my = (y1 + y2) / 2 + ux * bend;
      const A = [x1 + ux * pr * 1.18, y1 + uy * pr * 1.18],
        B = [x2 - ux * pr * 1.24, y2 - uy * pr * 1.24],
        Q = (t) => [
          (1 - t) * (1 - t) * A[0] + 2 * t * (1 - t) * mx + t * t * B[0],
          (1 - t) * (1 - t) * A[1] + 2 * t * (1 - t) * my + t * t * B[1],
        ];
      c.save();
      c.globalAlpha = isRing ? 1 : 0.86;
      c.lineWidth = LW(O, isRing ? 1.35 : 0.95);
      c.setLineDash(isRing ? [] : [5 * sc, 3.5 * sc]);
      c.beginPath();
      trace(c, 32, (t) => Q(t * s), ok, 0);
      c.stroke();
      c.setLineDash([]);

      // crisp small origin dot anchoring each arrow at its sender's plate rim
      if (isRing && ok(A[0], A[1], 3)) {
        c.fillStyle = acc;
        c.beginPath();
        c.arc(A[0], A[1], LW(O, 1.55), 0, TAU);
        c.fill();
      }

      // sharp filled barbed/chevron arrowhead for unmistakable direction at phone scale
      if (s > 0.96) {
        const [ex, ey] = Q(1),
          [qx, qy] = Q(0.92),
          ang = Math.atan2(ey - qy, ex - qx),
          hl = pr * (isRing ? 0.52 : 0.44),
          hw = 0.42;
        if (ok(ex, ey, hl)) {
          c.fillStyle = acc;
          c.beginPath();
          c.moveTo(ex, ey);
          c.lineTo(ex - Math.cos(ang + hw) * hl, ey - Math.sin(ang + hw) * hl);
          c.lineTo(ex - Math.cos(ang) * hl * 0.66, ey - Math.sin(ang) * hl * 0.66);
          c.lineTo(ex - Math.cos(ang - hw) * hl, ey - Math.sin(ang - hw) * hl);
          c.closePath();
          c.fill();
        }
      }
      c.restore();
    });

    // centerpiece: three lit votive candles in brass saucers drawn ON TOP with clean paper knockout
    c.globalAlpha = fa;
    for (let k = 0; k < 3; k++) {
      const an = (k / 3) * TAU + rot,
        x = tx + Math.cos(an) * Rt * 0.135,
        y = ty + Math.sin(an) * Rt * 0.135,
        cr = Rt * 0.056;
      // soft ambient halo glow around candle saucer
      c.save();
      c.fillStyle = acc;
      c.globalAlpha = fa * 0.14;
      if (ok(x, y, cr * 1.6)) {
        c.beginPath();
        c.arc(x, y, cr * 1.55, 0, TAU);
        c.fill();
      }
      c.restore();
      knock(c, O, () => c.arc(x, y, cr, 0, TAU));
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.9);
      c.beginPath();
      ell(c, x, y, cr, cr, ok, 0, TAU, 16);
      c.stroke();
      c.lineWidth = LW(O, 0.45);
      c.beginPath();
      ell(c, x, y, cr * 0.66, cr * 0.66, ok, 0, TAU, 12);
      c.stroke();
      // glowing wick ember center
      if (ok(x, y, 3)) {
        c.fillStyle = acc;
        c.beginPath();
        c.arc(x, y, cr * 0.34, 0, TAU);
        c.fill();
        if (paper) {
          c.fillStyle = paper;
          c.beginPath();
          c.arc(x - cr * 0.05, y - cr * 0.05, cr * 0.14, 0, TAU);
          c.fill();
        }
      }
    }

    c.restore();
    reset(c);
  }
  // the main course: the cloche lifted off a platter bearing a dagger, light spilling from beneath, candlesticks either side

  K.register('dinnerparty', { id: 'web', label: 'Layers of betrayal', draw: web });

})();
