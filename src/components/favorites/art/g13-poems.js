import * as K from '../pen.js';

/* g13 poems (second pass, researched: see scripts/research/g13-poems.md)
   mountaindew   - fridge (the empty fridge and its one 20-oz bottle) / margins (her underlined, starred, scolded book) / boxes (sheet nailed over the window, boxes labelled inside)
   thosedying    - hand (God's right hand, amputated; souls rising to nothing) / wisp (ignis fatuus over a starless marsh, a small walker following)
   donotgogentle - villanelle (19 lines, the two refrains braided down to the couplet) / fourmen (lightning, last wave, sun in flight, meteors) / height (the father on the sad height)
   witchcraft    - circle (compass construction that turns into a pentagram) / hat (a magician's hat producing the five Platonic solids for a watching crowd) */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;

  /* ---------- shared helpers ---------- */
  const base = (O) => {
    const { w, h, S, sc } = O;
    return {
      U: Math.max(40, Math.min(S * 0.9, w * 0.2, h * 0.33)),
      lw: Math.max(0.5, 0.75 * sc),
      xr: w - Math.max(20, O.g * 0.6),
      tTop: O.it.y0,
      tBot: O.it.my + O.it.ms * 0.5,
      d: O.p - O.i,
      ga: sm(O.a * 1.6),
    };
  };
  const ln = (P, q, ok, st = 5) => {
    for (let k = 0; k < q.length - 1; k++) seg(P, q[k][0], q[k][1], q[k + 1][0], q[k + 1][1], ok, 0, st);
  };
  const poly = (P, q, ok, st = 5) => ln(P, [...q, q[0]], ok, st);
  const ell = (P, x, y, rx, ry, ok, a0 = 0, a1 = TAU, rot = 0) => {
    const n = Math.max(10, Math.ceil((Math.abs(a1 - a0) * Math.max(rx, ry)) / 4)),
      cr = Math.cos(rot),
      sr = Math.sin(rot);
    trace(
      P,
      n,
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
  const fillPoly = (c, q, col, al = 1) => {
    if (!col) return;
    const g = c.globalAlpha;
    c.globalAlpha = g * al;
    c.fillStyle = col;
    c.beginPath();
    q.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    c.closePath();
    c.fill();
    c.globalAlpha = g;
  };
  const S_ = (c, P, col, lw, al = 1) => {
    c.globalAlpha = al;
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke(P);
  };
  const pip = (q, x, y) => {
    let s = false;
    for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
      const [xi, yi] = q[i],
        [xj, yj] = q[j];
      if (yi > y != yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) s = !s;
    }
    return s;
  };
  // parallel hatching at angle ang over a box, only where inside(x,y)
  const hatch = (P, x0, y0, x1, y1, st, ang, ok, inside) => {
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      cx = (x0 + x1) / 2,
      cy = (y0 + y1) / 2,
      Rr = Math.hypot(x1 - x0, y1 - y0) / 2,
      n = Math.max(2, Math.ceil(Rr / 3));
    const f = inside ? (x, y, r) => inside(x, y) && ok(x, y, r) : ok;
    for (let o = -Rr; o <= Rr; o += st)
      trace(
        P,
        n,
        (t) => {
          const s = (t * 2 - 1) * Rr,
            x = cx + ca * s - sa * o,
            y = cy + sa * s + ca * o;
          return x >= x0 && x <= x1 && y >= y0 && y <= y1 ? [x, y] : null;
        },
        f,
        0,
      );
  };
  const glow = (c, x, y, r, col, ok, al = 0.08, n = 5) => {
    const g = c.globalAlpha;
    c.fillStyle = col;
    for (let k = n; k > 0; k--) {
      const rr = (r * k) / n;
      if (!ok(x, y, rr * 0.3)) continue;
      c.globalAlpha = g * al;
      c.beginPath();
      c.arc(x, y, rr, 0, TAU);
      c.fill();
    }
    c.globalAlpha = g;
  };
  const dots = (c, list, col, ok) => {
    c.fillStyle = col;
    c.beginPath();
    for (const [x, y, r] of list)
      if (r > 0.2 && ok(x, y, r)) {
        c.moveTo(x + r, y);
        c.arc(x, y, r, 0, TAU);
      }
    c.fill();
  };

  const spark = (c, x, y, s, col, ok) => {
    if (s < 0.6 || !ok(x, y, s)) return;
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, y - s);
    c.quadraticCurveTo(x, y, x + s * 0.7, y);
    c.quadraticCurveTo(x, y, x, y + s);
    c.quadraticCurveTo(x, y, x - s * 0.7, y);
    c.quadraticCurveTo(x, y, x, y - s);
    c.fill();
  };
  const rrect = (P, x0, y0, x1, y1, r, ok) => {
    ln(
      P,
      [
        [x0 + r, y0],
        [x1 - r, y0],
      ],
      ok,
    );
    ell(P, x1 - r, y0 + r, r, r, ok, -PI / 2, 0);
    ln(
      P,
      [
        [x1, y0 + r],
        [x1, y1 - r],
      ],
      ok,
    );
    ell(P, x1 - r, y1 - r, r, r, ok, 0, PI / 2);
    ln(
      P,
      [
        [x1 - r, y1],
        [x0 + r, y1],
      ],
      ok,
    );
    ell(P, x0 + r, y1 - r, r, r, ok, PI / 2, PI);
    ln(
      P,
      [
        [x0, y1 - r],
        [x0, y0 + r],
      ],
      ok,
    );
    ell(P, x0 + r, y0 + r, r, r, ok, PI, PI * 1.5);
  };
  const lerp = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
  // scribbled handwriting: a run of loops along a line

  /* =====================================================================
   MOUNTAIN DEW COMMERCIAL DISGUISED AS A LOVE POEM (Olzmann)
   ===================================================================== */
  // a 20-oz contour soda bottle, generic: profile radius by height fraction
  const BOT = [
    [0, 0.86],
    [0.03, 0.96],
    [0.08, 1],
    [0.3, 1],
    [0.37, 0.9],
    [0.43, 0.9],
    [0.5, 1],
    [0.6, 1],
    [0.68, 0.86],
    [0.76, 0.56],
    [0.83, 0.36],
    [0.88, 0.34],
    [0.9, 0.4],
    [0.92, 0.36],
    [1, 0.36],
  ];
  const botR = (t) => {
    for (let k = 1; k < BOT.length; k++)
      if (t <= BOT[k][0]) {
        const [t0, r0] = BOT[k - 1],
          [t1, r1] = BOT[k],
          u = (t - t0) / (t1 - t0);
        return r0 + (r1 - r0) * (u * u * (3 - 2 * u));
      }
    return 0.36;
  };
  function bottle(c, O, x, by, bh, lw, glowOn) {
    const { ok, ink, acc, paper } = O,
      bw = bh * 0.155,
      top = by - bh,
      L = (t) => by - bh * t,
      g0 = c.globalAlpha;
    if (glowOn) glow(c, x, by - bh * 0.5, bh * 0.62, acc, ok, 0.08, 5);
    const sideL = [],
      sideR = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      sideL.push([x - botR(t) * bw, L(t)]);
      sideR.push([x + botR(t) * bw, L(t)]);
    }
    fillPoly(c, [...sideL, ...[...sideR].reverse()], paper, 0.92);
    // the soda inside: accent wash, flutes and level line
    const lv = 0.8,
      Q = [];
    for (let i = 0; i <= 30; i++) {
      const t = (i / 30) * lv;
      Q.push([x - botR(t) * bw * 0.9, L(t)]);
    }
    for (let i = 30; i >= 0; i--) {
      const t = (i / 30) * lv;
      Q.push([x + botR(t) * bw * 0.9, L(t)]);
    }
    fillPoly(c, Q, acc, 0.3);
    const F = new Path2D();
    for (let i = 1; i < 9; i++) {
      const u = -1 + i / 4.5;
      trace(
        F,
        16,
        (t) => {
          const tt = 0.06 + t * (lv - 0.1);
          return [x + u * botR(tt) * bw * 0.85, L(tt)];
        },
        (xx, yy, r) => ok(xx, yy, r) && (yy < L(0.48) || yy > L(0.32)),
        0,
      );
    }
    ln(
      F,
      [
        [x - botR(lv) * bw * 0.9, L(lv)],
        [x + botR(lv) * bw * 0.9, L(lv)],
      ],
      ok,
      3,
    );
    S_(c, F, acc, lw * 0.6, g0);
    const P = new Path2D();
    ln(P, sideL, ok, 3);
    ln(P, sideR, ok, 3);
    ell(P, x, by, bw * 0.86, bw * 0.18, ok, 0, PI);
    ln(
      P,
      [
        [x - bw * 0.36, top],
        [x + bw * 0.36, top],
      ],
      ok,
      3,
    );
    ln(
      P,
      [
        [x - bw * 0.4, L(0.9)],
        [x + bw * 0.4, L(0.9)],
      ],
      ok,
      3,
    );
    S_(c, P, ink, lw * 1.1, g0);
    const Cp = new Path2D();
    for (let k = -2; k <= 2; k++) seg(Cp, x + k * bw * 0.12, top + 1, x + k * bw * 0.12, L(0.92), ok, 0, 3);
    S_(c, Cp, ink, lw * 0.5, g0);
    // label band with its tiny size mark
    const lb0 = L(0.32),
      lb1 = L(0.48);
    fillPoly(
      c,
      [
        [x - bw * 0.93, lb0],
        [x + bw * 0.93, lb0],
        [x + bw * 0.93, lb1],
        [x - bw * 0.93, lb1],
      ],
      paper,
      1,
    );
    const Lb = new Path2D();
    ln(
      Lb,
      [
        [x - bw * 0.93, lb0],
        [x + bw * 0.93, lb0],
      ],
      ok,
      3,
    );
    ln(
      Lb,
      [
        [x - bw * 0.93, lb1],
        [x + bw * 0.93, lb1],
      ],
      ok,
      3,
    );
    S_(c, Lb, acc, lw, g0);
    const fs = Math.min((lb0 - lb1) * 0.62, bw * 0.62);
    if (fs >= 4.5 && ok(x, (lb0 + lb1) / 2, fs)) {
      c.font = `bold ${fs}px ${K.MONO}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = ink;
      c.fillText('20 OZ', x, (lb0 + lb1) / 2 + 0.5);
    }
    const Hh = new Path2D();
    trace(Hh, 12, (t) => [x - bw * 0.55, L(0.52 + t * 0.14)], ok, 0);
    trace(Hh, 12, (t) => [x - bw * 0.55, L(0.08 + t * 0.2)], ok, 0);
    S_(c, Hh, paper, lw * 1.4, g0 * 0.9);
    c.globalAlpha = g0;
  }
  function fridge(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, paper, sc, cy } = O;
    if (a < 0.01) return;
    const { U, lw, xr, tTop, d, ga } = base(O);
    const topY = Math.max(24 + S * 0.05, cy - S * 1.5),
      botY = tTop - 7 * sc,
      Fh = botY - topY,
      Fw = Fh * 0.56,
      sd = Fw * 0.13,
      fx1 = xr - sd - Fh * 0.05 + d * U * 0.06,
      fx0 = fx1 - Fw,
      mTop = topY + Fh * 0.29,
      rc = Fw * 0.06;
    const s = sm(a * 1.3) * (0.94 + 0.06 * Math.sin(p * 1.7)),
      Dw = Fw * 0.66 * s;
    c.globalAlpha = ga;
    // the light falling out of the open fridge onto the wall
    const lx = fx0 + Fw * 0.5,
      lcy = (mTop + botY) / 2;
    glow(c, lx, lcy, Fh * 0.62 * s, acc, ok, 0.05, 6);
    const Ry = new Path2D();
    for (let k = 0; k < 11; k++) {
      const an = PI * 0.62 + (k / 10) * PI * 0.95,
        r0 = Fh * 0.42,
        r1 = Fh * (0.58 + 0.1 * R(k, 5)) * s;
      seg(
        Ry,
        lx + Math.cos(an) * r0,
        lcy + Math.sin(an) * r0,
        lx + Math.cos(an) * r1,
        lcy + Math.sin(an) * r1,
        (x, y, r) => ok(x, y, r) && y < botY - 2 && (x < fx0 - Dw - 2 || y < mTop - Fh * 0.06),
        0,
        4,
      );
    }
    S_(c, Ry, acc, lw * 0.7, ga * 0.8);
    c.globalAlpha = ga;
    // body: knock-out, side face, top face
    fillPoly(
      c,
      [
        [fx0, topY],
        [fx0 + sd, topY - sd * 0.7],
        [fx1 + sd, topY - sd * 0.7],
        [fx1 + sd, botY - sd * 0.7],
        [fx1, botY],
        [fx0, botY],
      ],
      paper,
      0.95,
    );
    const B = new Path2D();
    rrect(B, fx0, topY, fx1, botY, rc, ok);
    ln(
      B,
      [
        [fx1 - rc * 0.3, topY + 1],
        [fx1 + sd, topY - sd * 0.7],
        [fx1 + sd, botY - sd * 0.7],
        [fx1, botY],
      ],
      ok,
    );
    ln(
      B,
      [
        [fx0 + rc * 0.4, topY],
        [fx0 + sd, topY - sd * 0.7],
        [fx1 + sd, topY - sd * 0.7],
      ],
      ok,
    );
    ln(
      B,
      [
        [fx0, mTop],
        [fx1, mTop],
      ],
      ok,
    );
    const hx = fx0 + Fw * 0.12;
    ln(
      B,
      [
        [hx, topY + Fh * 0.08],
        [hx, mTop - Fh * 0.07],
      ],
      ok,
      4,
    );
    ln(
      B,
      [
        [hx + Fw * 0.04, topY + Fh * 0.08],
        [hx + Fw * 0.04, mTop - Fh * 0.07],
      ],
      ok,
      4,
    );
    S_(c, B, ink, lw * 1.2, ga);
    const Hs = new Path2D();
    for (let k = 1; k < 9; k++) {
      const x = fx1 + (sd * k) / 9;
      seg(Hs, x, topY - (sd * 0.7 * k) / 9 + 2, x, botY - (sd * 0.7 * k) / 9 - 1, ok, 0, 5);
    }
    for (let k = 0; k < 7; k++) {
      const x = fx1 - Fw * (0.05 + k * 0.035);
      seg(Hs, x, topY + Fh * 0.04, x, mTop - Fh * 0.05, ok, 0, 5);
    }
    S_(c, Hs, ink2, lw * 0.55, ga);
    c.globalAlpha = ga;
    // interior: liner, back wall in perspective
    const e = Fw * 0.06,
      i0 = [fx0 + e, mTop + e * 0.8],
      i1 = [fx1 - e, botY - e * 1.2],
      bk = Fw * 0.15,
      b0 = [i0[0] + bk, i0[1] + bk * 0.75],
      b1 = [i1[0] - bk * 0.6, i1[1] - bk * 0.75];
    const I = new Path2D();
    poly(I, [i0, [i1[0], i0[1]], i1, [i0[0], i1[1]]], ok, 4);
    poly(I, [b0, [b1[0], b0[1]], b1, [b0[0], b1[1]]], ok, 4);
    ln(I, [i0, b0], ok, 3);
    ln(
      I,
      [
        [i1[0], i0[1]],
        [b1[0], b0[1]],
      ],
      ok,
      3,
    );
    ln(I, [i1, b1], ok, 3);
    ln(
      I,
      [
        [i0[0], i1[1]],
        [b0[0], b1[1]],
      ],
      ok,
      3,
    );
    S_(c, I, ink, lw * 0.8, ga);
    // two bare wire shelves; the crisper drawer, empty
    const ih = i1[1] - i0[1],
      Wr = new Path2D(),
      Sh = new Path2D(),
      shelfY = [];
    for (const f of [0.22, 0.68]) {
      const fy = i0[1] + ih * f,
        by2 = b0[1] + (b1[1] - b0[1]) * f;
      shelfY.push(fy);
      ln(
        Sh,
        [
          [i0[0], fy],
          [i1[0], fy],
        ],
        ok,
        3,
      );
      ln(
        Sh,
        [
          [b0[0], by2],
          [b1[0], by2],
        ],
        ok,
        3,
      );
      const n = Math.max(6, Math.round((i1[0] - i0[0]) / (4.5 * sc)));
      for (let k = 1; k < n; k++) {
        const u = k / n;
        seg(Wr, i0[0] + (i1[0] - i0[0]) * u, fy, b0[0] + (b1[0] - b0[0]) * u, by2, ok, 0, 3);
      }
    }
    const cr0 = i0[1] + ih * 0.8;
    ln(
      Sh,
      [
        [i0[0], cr0],
        [i1[0], cr0],
      ],
      ok,
      3,
    );
    ln(
      Sh,
      [
        [i0[0] + e, cr0 + ih * 0.1],
        [i1[0] - e, cr0 + ih * 0.1],
      ],
      ok,
      3,
    );
    S_(c, Sh, ink, lw * 0.9, ga);
    S_(c, Wr, ink2, lw * 0.45, ga);
    c.globalAlpha = ga;
    // the bulb, lit
    const bx = (b0[0] + b1[0]) / 2,
      byb = b0[1] + e * 0.6;
    glow(c, bx, byb, e * 1.6, acc, ok, 0.12, 3);
    dots(c, [[bx, byb, Math.max(1.1, e * 0.35)]], acc, ok);
    // the one thing in it: a single twenty-ounce bottle on the middle shelf
    const bh = ih * 0.42 * sm(a * 1.5 - 0.2);
    if (bh > 2) bottle(c, O, (i0[0] + i1[0]) / 2 + Fw * 0.04, shelfY[1] - 1, bh, lw, 1);
    c.globalAlpha = ga;
    // the open door: knock-out, liner, three empty door bins
    if (Dw > 2) {
      const hT = [fx0, mTop],
        oT = [fx0 - Dw, mTop - Fh * 0.04 * s],
        oB = [fx0 - Dw, botY + Fh * 0.04 * s],
        hB = [fx0, botY];
      fillPoly(c, [hT, oT, oB, hB], paper, 0.95);
      const D = new Path2D();
      poly(D, [hT, oT, oB, hB], ok, 4);
      const in0 = lerp(hT, oT, 0.1),
        in1 = lerp(hB, oB, 0.1),
        in2 = lerp(hT, oT, 0.92),
        in3 = lerp(hB, oB, 0.92);
      poly(D, [lerp(in0, in1, 0.03), lerp(in2, in3, 0.03), lerp(in2, in3, 0.97), lerp(in0, in1, 0.97)], ok, 4);
      S_(c, D, ink, lw * 1.1, ga);
      const Bn = new Path2D();
      for (const f of [0.24, 0.52, 0.82]) {
        const A = lerp(in0, in1, f),
          Bq = lerp(in2, in3, f),
          A2 = lerp(in0, in1, f - 0.07),
          B2 = lerp(in2, in3, f - 0.07);
        ln(Bn, [A, Bq], ok, 3);
        ln(Bn, [A2, B2], ok, 3);
        for (let k = 0; k <= 6; k++) {
          const u = k / 6;
          seg(Bn, ...lerp(A, Bq, u), ...lerp(A2, B2, u), ok, 0, 3);
        }
      }
      S_(c, Bn, ink2, lw * 0.6, ga);
      c.globalAlpha = ga;
    }
    // and her last dime, on top of the fridge
    const dx = fx0 + Fw * 0.62,
      dy = topY - sd * 0.35,
      dr = Math.max(2.6, Fw * 0.075);
    c.globalAlpha = ga * sm(a * 2 - 0.6);
    fillPoly(
      c,
      Array.from({ length: 20 }, (_, k) => [
        dx + Math.cos((k / 20) * TAU) * dr,
        dy + Math.sin((k / 20) * TAU) * dr * 0.38,
      ]),
      paper,
      1,
    );
    const Dm = new Path2D();
    ell(Dm, dx, dy, dr, dr * 0.38, ok);
    ell(Dm, dx, dy + dr * 0.14, dr, dr * 0.38, ok, 0, PI);
    ell(Dm, dx, dy, dr * 0.66, dr * 0.24, ok);
    S_(c, Dm, ink, lw * 0.8, c.globalAlpha);
    spark(c, dx + dr * 0.9, dy - dr * 1.1, dr * 0.9 * (0.6 + 0.4 * Math.sin(p * 3.3)), acc, ok);
    c.globalAlpha = 1;
  }

  /* =====================================================================
   THOSE - DYING THEN (Dickinson, Fr 1551)
   ===================================================================== */
  function cloudBank(c, O, x, y, cw, ch, seed, lw, ga) {
    const { ok, ink, ink2, paper } = O;
    const nb = 8,
      B = [];
    for (let i = 0; i < nb; i++) {
      const u = -1 + (2 * (i + 0.5)) / nb;
      B.push([
        x + u * cw * 0.44,
        y - ch * 0.55 * (1 - u * u) + ch * 0.1,
        ch * (0.3 + 0.3 * (1 - u * u) + 0.12 * R(seed, i)),
      ]);
    }
    const env = (X) => {
      let m = 1e9;
      for (const [bx, by, r] of B) {
        const dx = X - bx;
        if (Math.abs(dx) < r) {
          const v = by - Math.sqrt(r * r - dx * dx);
          if (v < m) m = v;
        }
      }
      return m;
    };
    const xl = B[0][0] - B[0][2] * 0.95,
      xe = B[nb - 1][0] + B[nb - 1][2] * 0.95,
      base = y + ch * 0.32,
      top = [];
    for (let X = xl; X <= xe; X += 2) top.push([X, Math.min(env(X), base)]);
    const outline = [...top, [xe, base], [xl, base]];
    fillPoly(c, outline, paper, 0.96);
    const P = new Path2D();
    ln(P, top, ok, 3);
    trace(P, 30, (t) => [xe + (xl - xe) * t, base + Math.sin(t * 9 + seed) * ch * 0.025], ok, 0);
    // inner puffs: a lower row of partial arcs for depth
    const In = new Path2D(),
      ins = (X, Y, r) => ok(X, Y, r) && pip(outline, X, Y);
    for (let i = 0; i < nb - 1; i++) {
      const [bx, by, r] = B[i],
        [bx2, by2, r2] = B[i + 1],
        mx = (bx + bx2) / 2,
        my = Math.max(by, by2) + r * 0.45,
        rr = (r + r2) * 0.32;
      ell(In, mx, my, rr, rr * 0.9, ins, PI * 1.08, PI * 1.85);
    }
    S_(c, P, ink, lw, ga);
    S_(c, In, ink2, lw * 0.7, ga);
    const H = new Path2D();
    for (let k = 0; k < 8; k++) {
      const yy = base - 2 * O.sc - k * ch * 0.055;
      trace(
        H,
        30,
        (t) => [xl + (xe - xl) * t, yy],
        (X, Y, r) => ins(X, Y, r) && R(k, (X / 9) | 0) > 0.15,
        0,
      );
    }
    S_(c, H, ink2, lw * 0.5, ga);
    c.globalAlpha = ga;
    return outline;
  }
  function handOf(L) {
    // a right hand in blessing, local frame: u along the arm from the wrist, v across
    const q = [],
      add = (u, v) => q.push(L(u, v));
    add(0, -0.36);
    add(0.5, -0.42);
    for (const [b, l, wd] of [
      [-0.29, 0.95, 0.11],
      [-0.07, 1.02, 0.11],
    ]) {
      add(0.58, b - wd);
      add(0.58 + l * 0.8, b - wd * 0.92);
      for (let k = 0; k <= 6; k++) {
        const an = -PI / 2 + (k / 6) * PI;
        add(0.58 + l * 0.8 + Math.cos(an) * wd, b + Math.sin(an) * wd);
      }
      add(0.6, b + wd);
    }
    for (const [b, wd] of [
      [0.14, 0.1],
      [0.32, 0.09],
    ]) {
      add(0.66, b - wd);
      for (let k = 0; k <= 6; k++) {
        const an = -PI / 2 + (k / 6) * PI;
        add(0.76 + Math.cos(an) * wd * 1.2, b + Math.sin(an) * wd);
      }
    }
    add(0.55, 0.42);
    add(0, 0.36);
    return { palm: q, thumb: [L(0.18, -0.36), L(0.4, -0.62), L(0.66, -0.68), L(0.74, -0.56), L(0.5, -0.4)] };
  }
  function amputee(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, paper, sc, cy } = O;
    if (a < 0.01) return;
    const { U, lw, xr, d, ga } = base(O);
    c.globalAlpha = ga;
    const cx = xr - U * 0.85 + d * U * 0.08,
      cyy = Math.max(26 + U * 0.35, cy - S * 0.92) - (1 - sm(a)) * S * 0.2,
      cw = U * 2.1,
      ch = U * 0.62;
    // the gloria behind the cloud, broken and empty
    const G = new Path2D();
    for (let i = 0; i < 40; i++) {
      if (R(i, 61) < 0.4) continue;
      const an = PI * 1.05 + (i / 39) * PI * 0.9 + p * 0.03,
        r0 = U * 0.6,
        r1 = U * (0.95 + 0.5 * R(i, 62)) * sm(a * 1.3);
      seg(
        G,
        cx + Math.cos(an) * r0,
        cyy + Math.sin(an) * r0 * 0.7,
        cx + Math.cos(an) * r1,
        cyy + Math.sin(an) * r1 * 0.7,
        ok,
        0,
        5,
      );
    }
    S_(c, G, ink2, lw * 0.5, ga * 0.7);
    c.globalAlpha = ga;
    // the arm: a draped sleeve out of the cloud, down and to the left, ending in a clean cut
    const an = PI * 0.72 + Math.sin(p * 0.8) * 0.03,
      ux = Math.cos(an),
      uy = Math.sin(an),
      nx = -uy,
      ny = ux,
      s0 = [cx - cw * 0.1, cyy + ch * 0.05],
      AL = U * 0.85,
      aw = U * 0.13;
    const A = (u, v) => [s0[0] + ux * u * AL + nx * v * aw, s0[1] + uy * u * AL + ny * v * aw];
    const sleeve = [
      A(0, -1.5),
      A(0.55, -1.25),
      A(0.62, -1.5),
      A(0.78, -1.4),
      A(0.8, -1),
      A(1, -1),
      A(1, 1),
      A(0.8, 1),
      A(0.78, 1.4),
      A(0.62, 1.55),
      A(0.55, 1.3),
      A(0, 1.55),
    ];
    fillPoly(c, sleeve, paper, 0.96);
    const Sv = new Path2D();
    ln(Sv, sleeve, ok, 3);
    for (let k = -2; k <= 2; k++)
      trace(Sv, 10, (t) => A(0.05 + t * 0.5, k * 0.42 + 0.12 * Math.sin(t * 4 + k)), ok, 0);
    ln(Sv, [A(0.8, -1), A(0.8, 1)], ok, 3);
    S_(c, Sv, ink, lw * 1.1, ga);
    c.globalAlpha = ga;
    // the stump: elliptical cross-section, hatched in the accent, like broken statuary
    const e0 = A(1, 0),
      er = aw,
      stump = [];
    for (let k = 0; k <= 24; k++) {
      const t = (k / 24) * TAU;
      stump.push([
        e0[0] + nx * Math.cos(t) * er + ux * Math.sin(t) * er * 0.38,
        e0[1] + ny * Math.cos(t) * er + uy * Math.sin(t) * er * 0.38,
      ]);
    }
    fillPoly(c, stump, paper, 1);
    const St = new Path2D();
    ln(St, stump, ok, 2);
    S_(c, St, ink, lw * 1.2, ga);
    const Hs = new Path2D();
    hatch(Hs, e0[0] - er, e0[1] - er, e0[0] + er, e0[1] + er, Math.max(1.6, 2 * sc), an + PI / 4, ok, (x, y) =>
      pip(stump, x, y),
    );
    S_(c, Hs, acc, lw * 0.7, ga);
    c.globalAlpha = ga;
    // where the hand was: a dotted ghost
    const hs = U * 0.62,
      H = (u, v) => [
        e0[0] + ux * (u * hs + er * 0.3) + nx * v * hs,
        e0[1] + uy * (u * hs + er * 0.3) + ny * v * hs,
      ];
    const hd = handOf(H),
      Gh = new Path2D();
    ln(Gh, hd.palm, ok, 3);
    ln(Gh, hd.thumb, ok, 3);
    c.setLineDash([2 * sc, 3.2 * sc]);
    S_(c, Gh, ink2, lw * 0.85, ga * (0.8 - 0.3 * sm(a)));
    c.setLineDash([]);
    c.globalAlpha = ga;
    cloudBank(c, O, cx, cyy, cw, ch, 3, lw, ga);
    // those dying then: small souls rising along a path that ends short of the hand
    const tip = H(1.15, -0.18),
      src = [xr - U * 0.25, Math.min(h - 20, cy + S * 1.05)];
    const path = (t) => [
      src[0] + (tip[0] - src[0]) * t + Math.sin(t * PI * 1.6) * U * 0.35 * (1 - t),
      src[1] + (tip[1] - src[1]) * (t * 0.9 + 0.1 * t * t),
    ];
    const Tr = new Path2D();
    c.setLineDash([1.5 * sc, 4 * sc]);
    trace(Tr, 50, (t) => (t < 0.86 ? path(t) : null), ok, 0);
    S_(c, Tr, ink2, lw * 0.6, ga * 0.6);
    c.setLineDash([]);
    c.globalAlpha = ga;
    const F = new Path2D(),
      heads = [],
      n = 10;
    for (let k = 0; k < n; k++) {
      const t = ((((k / n + p * 0.12) % 1) + 1) % 1) * 0.95;
      const fade = t > 0.75 ? cl((0.95 - t) / 0.2, 0, 1) : 1,
        [x, y] = path(t),
        s = (2.6 + 3.4 * (1 - t)) * sc * sm(a * 1.6 - k * 0.05) * (0.5 + 0.5 * fade);
      if (s < 0.8) continue;
      const ox = Math.sin(k * 2.1 + p) * (t > 0.7 ? (t - 0.7) * 7 : 0) * s,
        X = x + ox;
      glow(c, X, y - s * 0.8, s * 2.6, acc, ok, 0.07 * fade, 3);
      c.globalAlpha = ga;
      ln(
        F,
        [
          [X - s * 0.9, y - s * 2.1],
          [X - s * 0.2, y - s * 1.3],
          [X, y - s * 1.2],
          [X + s * 0.2, y - s * 1.3],
          [X + s * 0.9, y - s * 2.1],
        ],
        ok,
        2,
      );
      ln(
        F,
        [
          [X, y - s * 1.2],
          [X, y + s * 0.3],
        ],
        ok,
        2,
      );
      ln(
        F,
        [
          [X - s * 0.45, y + s * 1.25],
          [X, y + s * 0.3],
          [X + s * 0.45, y + s * 1.25],
        ],
        ok,
        2,
      );
      heads.push([X, y - s * 1.75, s * 0.42]);
    }
    S_(c, F, ink, lw * 0.9, ga);
    c.globalAlpha = ga;
    dots(c, heads, ink, ok);
    c.globalAlpha = 1;
  }

  /* =====================================================================
   DO NOT GO GENTLE INTO THAT GOOD NIGHT (Thomas)
   ===================================================================== */
  function bolt(P, x, y, an, L, ok, seed, dep, st) {
    let px = x,
      py = y;
    const n = 7;
    for (let i = 1; i <= n; i++) {
      const j = (R(seed, i) - 0.5) * 0.9,
        nx = px + (Math.cos(an + j) * L) / n,
        ny = py + (Math.sin(an + j) * L) / n;
      seg(P, px, py, nx, ny, ok, 0, st);
      if (dep > 0 && R(seed, i + 20) < 0.32)
        bolt(
          P,
          nx,
          ny,
          an + (R(seed, i + 30) < 0.5 ? -1 : 1) * (0.5 + R(seed, i + 40) * 0.4),
          L * 0.45,
          ok,
          seed * 3 + i,
          dep - 1,
          st,
        );
      px = nx;
      py = ny;
    }
  }
  const moon = (P, x, y, r, ok) => {
    ell(P, x, y, r, r, ok, PI * 0.3, PI * 1.7);
    ell(P, x + r * 0.45, y, r * 0.78, r * 0.86, ok, PI * 0.62, PI * 1.38);
  };
  const sunG = (P, x, y, r, ok, n = 8) => {
    ell(P, x, y, r, r, ok);
    for (let k = 0; k < n; k++) {
      const an = (k / n) * TAU;
      seg(
        P,
        x + Math.cos(an) * r * 1.4,
        y + Math.sin(an) * r * 1.4,
        x + Math.cos(an) * r * 2,
        y + Math.sin(an) * r * 2,
        ok,
        0,
        3,
      );
    }
  };
  function villanelle(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, acc2, paper, sc, cy } = O;
    if (a < 0.01) return;
    const { U, lw, xr, d, ga } = base(O);
    const top = Math.max(22, cy - S * 1.18),
      bot = Math.min(h - 22, cy + S * 1.08),
      lh = (bot - top) / (19 + 5 * 0.75 + 0.5),
      xL = Math.max(w * 0.5, xr - U * 2.4),
      xR = xr - U * 0.38,
      cw = xR - xL;
    // 19 lines in 6 stanzas (3,3,3,3,3,4); A1 = first refrain, A2 = second
    const A1 = new Set([0, 5, 11, 17]),
      A2 = new Set([2, 8, 14, 18]),
      lines = [];
    let y = top,
      k = 0;
    for (let s = 0; s < 6; s++) {
      const n = s < 5 ? 3 : 4;
      for (let j = 0; j < n; j++) {
        lines.push([k, s, y + d * lh * (s - 2.5) * 0.12]);
        y += lh;
        k++;
      }
      y += lh * 0.75;
    }
    const show = sm(a * 1.2),
      Ln = new Path2D(),
      Rh = [];
    c.globalAlpha = ga;
    // the setting sun at the foot, behind the quatrain
    const sx = xL + cw * 0.55,
      sy = lines[18][2] + lh * 1.25,
      sr = Math.min(U * 0.75, cw * 0.4);
    const Su = new Path2D();
    for (let r = 0; r < 5; r++) {
      const rr = sr * (1 - r * 0.18) * sm(a * 1.3);
      ell(Su, sx, sy, rr, rr, ok, PI, TAU);
    }
    for (let i = 0; i <= 20; i++) {
      const an = PI + (i / 20) * PI,
        r0 = sr * 1.08,
        r1 = sr * (1.25 + 0.25 * (i % 2)) * sm(a * 1.3);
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
    ln(
      Su,
      [
        [xL - U * 0.1, sy],
        [xR + U * 0.2, sy],
      ],
      ok,
      5,
    );
    S_(c, Su, acc2, lw * 0.8, ga * 0.5);
    c.globalAlpha = ga;
    const ends = { A1: [], A2: [] },
      wordy = (P, x0, x1, yy, seed) => {
        let x = x0;
        while (x < x1 - 1) {
          const e = Math.min(x1, x + (0.06 + 0.14 * R(seed, x | 0)) * cw);
          trace(
            P,
            Math.max(2, Math.round((e - x) / 4)),
            (t) => [x + (e - x) * t, yy + Math.sin((x + (e - x) * t) * 0.11 + seed) * 0.5 * sc],
            ok,
            0,
          );
          x = e + cw * 0.035;
        }
      };
    const A1p = new Path2D(),
      A2p = new Path2D();
    for (const [k, s, yy] of lines) {
      const f = cl(show * 21 - k, 0, 1);
      if (f <= 0) continue;
      const isA1 = A1.has(k),
        isA2 = A2.has(k);
      const len = cw * (isA1 || isA2 ? 0.92 : 0.6 + 0.3 * R(k, 81)),
        x0 = xL + (isA2 ? cw * 0.06 : 0),
        x1 = x0 + len * f;
      if (isA1) {
        wordy(A1p, x0, x1, yy, k);
        ends.A1.push([x1, yy, x0]);
      } else if (isA2) {
        wordy(A2p, x0, x1, yy, k);
        ends.A2.push([x1, yy, x0]);
      } else wordy(Ln, x0, x1, yy, k);
      const rb = s < 5 ? (k % 3 == 1 ? 'B' : 'A') : k == 16 ? 'B' : 'A';
      Rh.push([rb, xR + U * 0.17, yy, isA1 || isA2, isA1 ? acc : acc2]);
    }
    S_(c, Ln, ink2, Math.max(0.6, lh * 0.1), ga);
    S_(c, A1p, acc, Math.max(1, lh * 0.2), ga);
    S_(c, A2p, acc2, Math.max(1, lh * 0.2), ga);
    c.globalAlpha = ga;
    // a crescent marks each A1 (night), a small sun each A2 (light)
    const gr = Math.max(2.4, lh * 0.34),
      M = new Path2D(),
      Sg = new Path2D();
    for (const [, yy, x0] of ends.A1) moon(M, x0 - gr * 2.4, yy, gr, ok);
    for (const [, yy, x0] of ends.A2) sunG(Sg, x0 - gr * 2.6, yy, gr * 0.6, ok);
    S_(c, M, acc, lw, ga);
    S_(c, Sg, acc2, lw, ga);
    c.globalAlpha = ga;
    // the braid: each refrain's thread swings out to the right from one appearance to the next; the two meet at the couplet
    const thread = (E, amp, col, ph, dash) => {
      if (E.length < 2) return;
      const P = new Path2D();
      for (let i = 0; i < E.length - 1; i++) {
        const [xa, ya] = E[i],
          [xb, yb] = E[i + 1],
          x0 = Math.max(xa, xb) + U * 0.03;
        const sw = U * amp * (1 + 0.15 * Math.sin(p * 1.3 + i + ph));
        trace(P, 30, (t) => [x0 + Math.sin(t * PI) * sw, ya + (yb - ya) * t], ok, 0);
      }
      c.setLineDash(dash ? [3 * sc, 2.5 * sc] : []);
      S_(c, P, col, lw * 0.9, ga * 0.85);
      c.setLineDash([]);
    };
    thread(ends.A1, 0.3, acc, 0, 0);
    thread(ends.A2, 0.18, acc2, 2, 1);
    c.globalAlpha = ga;
    // rhyme letters at the right edge
    const fs = Math.max(7, lh * 0.9);
    c.font = `italic ${fs}px ${O.C.meta}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const [t, x, yy, hl, col] of Rh)
      if (ok(x, yy, fs * 0.6)) {
        c.fillStyle = hl ? col : ink2;
        c.globalAlpha = ga * (hl ? 1 : 0.8);
        c.fillText(t, x, yy);
      }
    c.globalAlpha = 1;
  }

  const WAVE_O = [
      [1.25, 0],
      [0.75, 0.08],
      [0.4, 0.4],
      [0.18, 0.8],
      [-0.08, 1],
      [-0.34, 0.94],
      [-0.5, 0.72],
      [-0.48, 0.5],
      [-0.36, 0.42],
      [-0.26, 0.5],
      [-0.3, 0.6],
    ],
    WAVE_F = [
      [-1.05, 0],
      [-0.65, 0.04],
      [-0.36, 0.16],
      [-0.18, 0.36],
      [-0.14, 0.56],
      [-0.24, 0.7],
    ];

  /* =====================================================================
   BEST WITCHCRAFT IS GEOMETRY (Dickinson, Fr 1158)
   ===================================================================== */
  function compassCircle(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, acc2, paper, sc, cy } = O;
    if (a < 0.01) return;
    const { U, lw, xr, tTop, tBot, d, ga } = base(O);
    const r = Math.min(S * 0.44, (tTop - (cy - S * 1.25)) * 0.4, U * 0.75),
      X = xr - r * 1.5 + d * U * 0.06,
      Y = tTop - S * 0.05 - r * 1.32,
      s = sm(a * 1.15),
      rot = d * 0.2 - PI / 2;
    const ph = (k0, k1) => cl((s - k0) / (k1 - k0), 0, 1),
      cr = Math.cos(rot),
      sr = Math.sin(rot),
      L = (u, v) => [X + u * cr - v * sr, Y + u * sr + v * cr];
    c.globalAlpha = ga;
    // outer magic ring: a protractor band of degree ticks, turning slowly
    const Rg = new Path2D(),
      rr0 = r * 1.16,
      rr1 = r * 1.3,
      fR = ph(0, 0.3);
    ell(Rg, X, Y, rr0, rr0, ok, 0, TAU * fR);
    ell(Rg, X, Y, rr1, rr1, ok, 0, TAU * fR);
    for (let k = 0; k < 72 * fR; k++) {
      const an = (k / 72) * TAU + p * 0.08,
        l = k % 6 ? 0.35 : 0.75;
      seg(
        Rg,
        X + Math.cos(an) * rr0,
        Y + Math.sin(an) * rr0,
        X + Math.cos(an) * (rr0 + (rr1 - rr0) * l),
        Y + Math.sin(an) * (rr0 + (rr1 - rr0) * l),
        ok,
        0,
        3,
      );
    }
    S_(c, Rg, ink2, lw * 0.6, ga);
    c.globalAlpha = ga;
    // the plain circle, the diameters, the golden arc (Ptolemy's pentagon construction: centre M, through A, down to Q)
    const P1 = new Path2D(),
      f1 = ph(0.05, 0.35);
    trace(
      P1,
      Math.round(90 * f1) + 1,
      (t) => {
        const an = t * f1 * TAU;
        return L(Math.cos(an) * r, Math.sin(an) * r);
      },
      ok,
      0,
    );
    S_(c, P1, ink, lw * 1.2, ga);
    c.globalAlpha = ga;
    const Dd = new Path2D(),
      f2 = ph(0.2, 0.4) * r * 1.12;
    seg(Dd, ...L(-f2, 0), ...L(f2, 0), ok, 0, 4);
    seg(Dd, ...L(0, -f2), ...L(0, f2), ok, 0, 4);
    const mx = 0,
      my = r / 2,
      mr = Math.hypot(r, r / 2),
      aS = Math.atan2(-my, r),
      f3 = ph(0.35, 0.55);
    trace(
      Dd,
      40,
      (t) => {
        const T = aS + (-PI / 2 - aS) * t * f3;
        return L(mx + Math.cos(T) * mr, my + Math.sin(T) * mr);
      },
      ok,
      0,
    );
    c.setLineDash([3.5 * sc, 3 * sc]);
    S_(c, Dd, ink2, lw * 0.7, ga);
    c.setLineDash([]);
    c.globalAlpha = ga;
    const V = [];
    for (let k = 0; k < 5; k++) {
      const T = (k * TAU) / 5;
      V.push([Math.cos(T) * r, Math.sin(T) * r]);
    }
    const Pg = new Path2D(),
      f5 = ph(0.58, 0.75) * 5;
    for (let k = 0; k < 5; k++) {
      if (f5 <= k) break;
      const A = V[k],
        B = V[(k + 1) % 5],
        t = cl(f5 - k, 0, 1);
      seg(Pg, ...L(...A), ...L(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t), ok, 0, 4);
    }
    S_(c, Pg, ink2, lw * 0.8, ga);
    const St = new Path2D(),
      f6 = ph(0.68, 1) * 5;
    for (let k = 0; k < 5; k++) {
      if (f6 <= k) break;
      const A = V[(k * 2) % 5],
        B = V[(k * 2 + 2) % 5],
        t = cl(f6 - k, 0, 1);
      seg(St, ...L(...A), ...L(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t), ok, 0, 4);
    }
    S_(c, St, acc, lw * 1.9, ga);
    c.globalAlpha = ga;
    // points and letters
    const fs = Math.max(8, r * 0.15),
      lab = [],
      Pd = [],
      pts = [[0, 0, 'O'], [mx, my, 'M'], [0, my - mr, 'Q'], ...V.map((v, k) => [v[0], v[1], 'ABCDE'[k]])];
    pts.forEach(([u, v, l], k) => {
      if (ph(0.2 + k * 0.05, 0.3 + k * 0.05) < 0.5) return;
      const [x, y] = L(u, v);
      Pd.push([x, y, 1.8 * sc]);
      const n = Math.hypot(u, v),
        ox = n > 1 ? u / n : 0.7,
        oy = n > 1 ? v / n : 0.7,
        q = L(ox * fs * 1.1, oy * fs * 1.1);
      lab.push([l, q[0] - X + x, q[1] - Y + y]);
    });
    dots(c, Pd, ink, ok);
    c.font = `italic ${fs}px ${O.C.meta}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = ink2;
    for (const [t, x, y] of lab) if (ok(x, y, fs * 0.6)) c.fillText(t, x, y);
    if (f6 >= 5)
      V.forEach((v, k) => {
        const [x, y] = L(...v);
        spark(c, x, y, r * 0.1 * (0.6 + 0.4 * Math.sin(p * 4 + k * 1.7)), acc, ok);
      });
    // the compass, the magician's wand: needle at the centre, pencil leg riding the circle as you scroll
    const T = f1 * TAU + (PI / 2 + 0.6 * Math.sin(d * 2.4)) * ph(0.35, 0.7),
      Nn = [X, Y],
      Pn = L(Math.cos(T) * r, Math.sin(T) * r),
      Lc = r * 1.55,
      b = r,
      bx = (Nn[0] + Pn[0]) / 2,
      byy = (Nn[1] + Pn[1]) / 2;
    let nx = -(Pn[1] - Nn[1]) / b,
      ny = (Pn[0] - Nn[0]) / b;
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    const hg = Math.sqrt(Lc * Lc - (b * b) / 4),
      H = [bx + nx * hg, byy + ny * hg];
    const leg = (F, col) => {
      const dx = F[0] - H[0],
        dy = F[1] - H[1],
        l = Math.hypot(dx, dy),
        px = -dy / l,
        py = dx / l,
        wd = r * 0.075;
      const Q = [
        [H[0] + px * wd, H[1] + py * wd],
        [F[0] - (dx / l) * r * 0.16 + px * wd * 0.45, F[1] - (dy / l) * r * 0.16 + py * wd * 0.45],
        F,
        [F[0] - (dx / l) * r * 0.16 - px * wd * 0.45, F[1] - (dy / l) * r * 0.16 - py * wd * 0.45],
        [H[0] - px * wd, H[1] - py * wd],
      ];
      fillPoly(c, Q, paper, 1);
      const P = new Path2D();
      ln(P, Q, ok, 3);
      S_(c, P, ink, lw * 1.05, c.globalAlpha);
      const T2 = new Path2D();
      ln(T2, [Q[1], F, Q[3]], ok, 2);
      S_(c, T2, col, lw * 1.6, c.globalAlpha);
    };
    const cg = ga * sm(a * 2 - 0.2);
    c.globalAlpha = cg;
    leg(Nn, ink);
    c.globalAlpha = cg;
    leg(Pn, acc);
    fillPoly(
      c,
      Array.from({ length: 14 }, (_, j) => [
        H[0] + Math.cos((j / 14) * TAU) * r * 0.09,
        H[1] + Math.sin((j / 14) * TAU) * r * 0.09,
      ]),
      paper,
      1,
    );
    const Hd = new Path2D();
    ell(Hd, H[0], H[1], r * 0.09, r * 0.09, ok);
    ell(Hd, H[0], H[1], r * 0.03, r * 0.03, ok);
    ln(
      Hd,
      [
        [H[0] + nx * r * 0.09 - ny * r * 0.035, H[1] + ny * r * 0.09 + nx * r * 0.035],
        [H[0] + nx * r * 0.28 - ny * r * 0.03, H[1] + ny * r * 0.28 + nx * r * 0.03],
        [H[0] + nx * r * 0.28 + ny * r * 0.03, H[1] + ny * r * 0.28 - nx * r * 0.03],
        [H[0] + nx * r * 0.09 + ny * r * 0.035, H[1] + ny * r * 0.09 - nx * r * 0.035],
      ],
      ok,
      2,
    );
    S_(c, Hd, ink, lw, cg);
    // straightedge below the title
    c.globalAlpha = ga;
    const ra = -0.05 + d * 0.04,
      rl = Math.min(U * 2.4, xr - w * 0.45),
      rh = U * 0.12,
      rx = xr - rl - U * 0.1,
      ry = tBot + S * 0.2,
      ux = Math.cos(ra),
      uy = Math.sin(ra),
      R2 = (t, v) => [rx + ux * t - uy * v, ry + uy * t + ux * v],
      rf = ph(0, 0.3) * rl;
    fillPoly(c, [R2(0, 0), R2(rf, 0), R2(rf, rh), R2(0, rh)], paper, 0.95);
    const Ru = new Path2D();
    ln(Ru, [R2(0, 0), R2(rf, 0)], ok);
    ln(Ru, [R2(0, rh), R2(rf, rh)], ok);
    ln(Ru, [R2(0, 0), R2(0, rh)], ok, 3);
    for (let t = U * 0.06, k = 1; t < rf; t += U * 0.06, k++)
      seg(Ru, ...R2(t, 0), ...R2(t, rh * (k % 5 ? 0.28 : 0.55)), ok, 0, 3);
    S_(c, Ru, ink, lw * 0.8, ga);
    c.globalAlpha = 1;
  }
  /* the five Platonic solids, unit circumradius, edges found by length */

  K.register('mountaindew', { id: 'fridge', label: 'Empty Fridge', draw: fridge });

  K.register('thosedying', { id: 'hand', label: 'Amputated Hand', draw: amputee });

  K.register('donotgogentle', { id: 'villanelle', label: 'Two Refrains', draw: villanelle });

  K.register('witchcraft', { id: 'circle', label: 'Compass Circle', draw: compassCircle });

})();
