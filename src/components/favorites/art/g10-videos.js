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

  // sieve of Eratosthenes, 1..100: composites struck out, twin primes circled and bowed in the accent

  K.register('twinprimes', { id: 'sunset', label: 'Setting sun', draw: sunset });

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

  // Pemberley Digital: the corner office window over the bay, the Golden Gate (accent) and the Bay Bridge beyond

  K.register('lizziebennet', { id: 'costume', label: 'Costume theatre', draw: costume });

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

  K.register('dinnerparty', { id: 'web', label: 'Layers of betrayal', draw: web });

})();
