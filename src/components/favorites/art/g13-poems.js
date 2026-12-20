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
  const star = (P, x, y, r, ok, rot = -PI / 2, n = 5, inner = 0.42) => {
    const q = [];
    for (let k = 0; k < n * 2; k++) {
      const an = rot + (k * PI) / n,
        rr = k % 2 ? r * inner : r;
      q.push([x + Math.cos(an) * rr, y + Math.sin(an) * rr]);
    }
    poly(P, q, ok, 3);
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
  const scrawl = (P, x, y, len, s, ok, seed, ang = 0) => {
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      n = Math.max(4, Math.round(len / (s * 0.55)));
    trace(
      P,
      n * 6,
      (t) => {
        const k = t * n,
          ph = k * TAU,
          u = t * len + Math.cos(ph) * s * 0.22,
          v = -s * (0.25 + 0.35 * R(seed, k | 0)) * (0.5 - 0.5 * Math.cos(ph)) + s * 0.08 * Math.sin(k * 0.9);
        return [x + u * ca - v * sa, y + u * sa + v * ca];
      },
      ok,
      0,
    );
  };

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
  function margins(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, paper, sc, cy } = O;
    if (a < 0.01) return;
    const { U, lw, xr, tBot, d, ga } = base(O);
    const BW = Math.min(S * 0.8 * 2.55, xr - Math.max(w * 0.4, O.x0 + 20)),
      BH = Math.min(S * 0.74, BW / 2.4),
      bx = xr - BW / 2 - 6 + d * U * 0.06,
      by = Math.max(tBot + S * 0.07, cy + S * 0.17) + (1 - sm(a)) * S * 0.25,
      rot = -0.035 + d * 0.03;
    const ca = Math.cos(rot),
      sa = Math.sin(rot),
      hw = BW / 2;
    const top = (u) => -0.07 * u * u + 0.05 * Math.exp(-Math.abs(u) * 14),
      bot = (u) => 1 - 0.035 * u * u + 0.05 * Math.exp(-Math.abs(u) * 14);
    const L = (u, f) => {
      const v = top(u) + (bot(u) - top(u)) * f,
        X = u * hw,
        Y = v * BH;
      return [bx + X * ca - Y * sa, by + X * sa + Y * ca];
    };
    c.globalAlpha = ga;
    const edge = [];
    for (let i = 0; i <= 40; i++) edge.push(L(-1 + i / 20, 0));
    for (let i = 40; i >= 0; i--) edge.push(L(-1 + i / 20, 1));
    fillPoly(c, edge, paper, 0.95);
    const Pg = new Path2D();
    ln(Pg, edge.slice(0, 41), ok, 3);
    ln(Pg, edge.slice(41), ok, 3);
    ln(Pg, [L(-1, 0), L(-1, 1)], ok, 3);
    ln(Pg, [L(1, 0), L(1, 1)], ok, 3);
    trace(Pg, 20, (t) => L(0, t), ok, 0);
    for (let k = 1; k <= 3; k++) {
      const off = k * 1.6 * sc;
      trace(
        Pg,
        40,
        (t) => {
          const u = -1 + t * 2,
            q = L(u, 1);
          return [q[0] + (u < 0 ? -1 : 1) * off * 0.4, q[1] + off];
        },
        ok,
        0,
      );
    }
    S_(c, Pg, ink, lw * 1.1, ga);
    c.globalAlpha = ga;
    // greeked text, rows per page; remember word spans for annotating
    const rows = 12,
      T = new Path2D(),
      words = [],
      rf = (r) => 0.1 + (r / (rows - 1)) * 0.8;
    for (const side of [-1, 1])
      for (let r = 0; r < rows; r++) {
        const f = rf(r),
          us = side < 0 ? -0.9 : 0.12,
          ue0 = side < 0 ? -0.12 : 0.9,
          ue = r == rows - 1 || r == 5 ? us + (ue0 - us) * 0.55 : ue0;
        let u = us;
        while (u < ue) {
          const u2 = Math.min(ue, u + 0.03 + 0.09 * R(r * 31 + side, (u * 97) | 0));
          const P0 = L(u, f),
            P1 = L(u2, f);
          seg(T, P0[0], P0[1], P1[0], P1[1], ok, 0, 4);
          words.push([side, r, u, u2, f]);
          u = u2 + 0.025;
        }
      }
    S_(c, T, ink2, Math.max(0.55, BH * 0.01), ga * 0.85);
    c.globalAlpha = ga;
    // her annotations in pink ink, appearing in reading order: underlines, circled words
    const an = sm(a * 1.5 - 0.3),
      A = new Path2D(),
      ul = [
        [-1, 1],
        [-1, 2],
        [-1, 6],
        [-1, 9],
        [-1, 10],
        [1, 0],
        [1, 1],
        [1, 2],
        [1, 3],
        [1, 9],
        [1, 10],
      ];
    ul.forEach(([side, r], k) => {
      if (an < (k + 1) / (ul.length + 3)) return;
      const f = rf(r) + 0.035,
        u0 = side < 0 ? -0.9 : 0.12,
        u1 = side < 0 ? -0.12 - 0.15 * R(r, 3) : 0.9 - 0.2 * R(r, 4);
      trace(
        A,
        24,
        (t) => {
          const q = L(u0 + (u1 - u0) * t, f);
          return [q[0], q[1] + Math.sin(t * 19 + r) * 0.6 * sc];
        },
        ok,
        0,
      );
    });
    for (const [side, r, j] of [
      [-1, 4, 2],
      [1, 11, 1],
      [-1, 8, 3],
    ]) {
      const ws = words.filter((q) => q[0] == side && q[1] == r);
      const q = ws[Math.min(j, ws.length - 1)];
      if (!q || an < 0.4) continue;
      const m = L((q[2] + q[3]) / 2, q[4]),
        rx = (q[3] - q[2]) * hw * 0.62 + 3 * sc,
        ry = BH * 0.045;
      ell(A, m[0], m[1], rx, ry, ok, 0.3, TAU + 0.6, rot + 0.05);
    }
    S_(c, A, acc, lw * 1.1, ga);
    c.globalAlpha = ga;
    // stars beside what he should find important; angry notes in the margins
    const M = new Path2D();
    for (const [side, r] of [
      [-1, 1],
      [-1, 9],
      [1, 2],
    ]) {
      if (an < 0.55) continue;
      const q = L(side < 0 ? -0.955 : 0.955, rf(r));
      star(M, q[0], q[1], BH * 0.045, ok, -PI / 2 + rot);
    }
    if (an > 0.7) {
      const q = L(-0.975, 0.4);
      scrawl(M, q[0], q[1], BH * 0.42, BH * 0.07, ok, 7, PI / 2 + rot);
      const q2 = L(-0.6, 0.99);
      scrawl(M, q2[0], q2[1] - BH * 0.02, BW * 0.22, BH * 0.06, ok, 9, rot);
      const q3 = L(0.965, 0.62);
      ln(
        M,
        [
          [q3[0], q3[1] - BH * 0.12],
          [q3[0], q3[1] + BH * 0.02],
        ],
        ok,
        2,
      );
      dots(c, [[q3[0], q3[1] + BH * 0.06, 1.1 * sc]], acc, ok);
    }
    if (an > 0.8) {
      const s0 = L(-0.975, 0.3),
        s1 = L(-0.8, 0.2);
      ln(M, [s0, lerp(s0, s1, 0.5), s1], ok, 3);
      const ang = Math.atan2(s1[1] - s0[1], s1[0] - s0[0]),
        hl = BH * 0.04;
      ln(
        M,
        [
          [s1[0] - Math.cos(ang - 0.5) * hl, s1[1] - Math.sin(ang - 0.5) * hl],
          s1,
          [s1[0] - Math.cos(ang + 0.5) * hl, s1[1] - Math.sin(ang + 0.5) * hl],
        ],
        ok,
        2,
      );
    }
    S_(c, M, acc, lw * 0.9, ga);
    c.globalAlpha = ga;
    // the Rilke passage she skipped (love as being consumed in flames): right page rows 5-7 left bare, bracketed, a small flame
    const k0 = L(0.93, rf(5) - 0.03),
      k1 = L(0.93, rf(7) + 0.03),
      G = new Path2D();
    ln(G, [[k0[0] - 2 * sc, k0[1]], k0, k1, [k1[0] - 2 * sc, k1[1]]], ok, 2);
    const fx = (k0[0] + k1[0]) / 2 + BH * 0.05,
      fy = (k0[1] + k1[1]) / 2,
      fh = BH * 0.11 * (0.9 + 0.1 * Math.sin(p * 5));
    trace(
      G,
      24,
      (t) => {
        const T = t * TAU,
          ss = Math.sin(T / 2);
        return [fx + fh * 0.38 * Math.sin(T) * ss, fy + fh * 0.45 - fh * (0.5 + 0.5 * Math.cos(T))];
      },
      ok,
      0,
    );
    S_(c, G, ink, lw * 0.8, ga);
    c.globalAlpha = ga;
    // the pen lying across the spread
    const pa = rot - 0.55 + Math.sin(p * 0.9) * 0.04,
      pl = BH * 1.0,
      p0 = L(0.4, 0.82),
      ux = Math.cos(pa),
      uy = Math.sin(pa),
      nx = -uy * BH * 0.03,
      ny = ux * BH * 0.03,
      p1 = [p0[0] + ux * pl, p0[1] + uy * pl];
    const pq = [
      [p0[0] + nx, p0[1] + ny],
      [p1[0] + nx, p1[1] + ny],
      [p1[0] - nx, p1[1] - ny],
      [p0[0] - nx, p0[1] - ny],
    ];
    fillPoly(c, pq, paper, 1);
    fillPoly(c, pq, acc, 0.35);
    const Pn = new Path2D();
    poly(Pn, pq, ok, 4);
    const tip = [p0[0] - ux * BH * 0.09, p0[1] - uy * BH * 0.09];
    ln(Pn, [pq[0], tip, pq[3]], ok, 2);
    ln(
      Pn,
      [
        [p0[0] + ux * pl * 0.25 + nx, p0[1] + uy * pl * 0.25 + ny],
        [p0[0] + ux * pl * 0.25 - nx, p0[1] + uy * pl * 0.25 - ny],
      ],
      ok,
      2,
    );
    ln(
      Pn,
      [
        [p0[0] + ux * pl * 0.32 + nx * 1.1, p0[1] + uy * pl * 0.32 + ny * 1.1],
        [p0[0] + ux * pl * 0.75 + nx * 1.1, p0[1] + uy * pl * 0.75 + ny * 1.1],
      ],
      ok,
      3,
    );
    S_(c, Pn, ink, lw * 0.9, ga);
    c.globalAlpha = 1;
  }
  function boxes(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, paper, sc, cy } = O;
    if (a < 0.01) return;
    const { U, lw, xr, tTop, tBot, d, ga } = base(O);
    c.globalAlpha = ga;
    /* the window: a sheet nailed over it, curtains drawn */
    const wh = Math.min(S * 1.05, tTop - Math.max(24, cy - S * 1.5) - S * 0.22),
      ww = wh * 0.8,
      wx1 = xr - U * 0.3 + d * U * 0.05,
      wx0 = wx1 - ww,
      wy1 = tTop - S * 0.1,
      wy0 = wy1 - wh,
      fr = ww * 0.07;
    const W = new Path2D();
    poly(
      W,
      [
        [wx0, wy0],
        [wx1, wy0],
        [wx1, wy1],
        [wx0, wy1],
      ],
      ok,
      4,
    );
    poly(
      W,
      [
        [wx0 + fr, wy0 + fr],
        [wx1 - fr, wy0 + fr],
        [wx1 - fr, wy1 - fr],
        [wx0 + fr, wy1 - fr],
      ],
      ok,
      4,
    );
    ln(
      W,
      [
        [wx0 - fr * 0.8, wy1],
        [wx1 + fr * 0.8, wy1],
      ],
      ok,
      4,
    );
    ln(
      W,
      [
        [wx0 - fr * 0.8, wy1 + fr * 0.6],
        [wx1 + fr * 0.8, wy1 + fr * 0.6],
      ],
      ok,
      4,
    );
    ln(
      W,
      [
        [wx0 - fr * 0.8, wy1],
        [wx0 - fr * 0.8, wy1 + fr * 0.6],
      ],
      ok,
      3,
    );
    ln(
      W,
      [
        [wx1 + fr * 0.8, wy1],
        [wx1 + fr * 0.8, wy1 + fr * 0.6],
      ],
      ok,
      3,
    );
    S_(c, W, ink, lw * 1.1, ga);
    c.globalAlpha = ga;
    // the sheet: hung from nails along the top, sagging between them, folds falling from each nail
    const sx0 = wx0 + fr * 0.4,
      sx1 = wx1 - fr * 0.4,
      sy0 = wy0 + fr * 0.4,
      sy1 = wy1 - fr * 0.2 + wh * 0.04,
      nn = 4,
      nails = [];
    for (let k = 0; k < nn; k++) nails.push([sx0 + ((sx1 - sx0) * k) / (nn - 1), sy0]);
    const sag = (x) => {
      const u = ((x - sx0) / (sx1 - sx0)) * (nn - 1),
        f = u - Math.floor(u);
      return sy0 + wh * 0.05 * Math.sin(f * PI);
    };
    const shape = [];
    for (let i = 0; i <= 30; i++) {
      const x = sx0 + ((sx1 - sx0) * i) / 30;
      shape.push([x, sag(x)]);
    }
    for (let i = 12; i >= 0; i--) {
      const x = sx0 + ((sx1 - sx0) * i) / 12;
      shape.push([x, sy1 + wh * 0.015 * Math.sin(i * 1.7)]);
    }
    fillPoly(c, shape, paper, 0.95);
    const Sh = new Path2D();
    ln(Sh, shape, ok, 3);
    ln(Sh, [shape[shape.length - 1], shape[0]], ok, 3);
    S_(c, Sh, ink, lw * 0.9, ga);
    c.globalAlpha = ga;
    const Fo = new Path2D();
    for (let k = 0; k < nn; k++) {
      const [nx, ny] = nails[k];
      for (let j = -2; j <= 2; j++) {
        if (!j) continue;
        const L = wh * (0.3 + 0.55 * R(k, j + 5)),
          tx = nx + j * ww * 0.07;
        trace(
          Fo,
          12,
          (t) => [nx + (tx - nx) * Math.sqrt(t) + Math.sin(t * 3 + k) * ww * 0.01, ny + wh * 0.02 + L * t],
          (x, y, r) => ok(x, y, r) && x > sx0 + 1 && x < sx1 - 1,
          0,
        );
      }
    }
    for (let k = 0; k < nn - 1; k++) {
      const xa = nails[k][0],
        xb = nails[k + 1][0];
      for (let j = 1; j <= 2; j++) {
        const yy = sy0 + wh * (0.05 + 0.05 * j);
        trace(
          Fo,
          10,
          (t) => {
            const x = xa + (xb - xa) * (0.15 + 0.7 * t);
            return [x, yy + wh * 0.06 * Math.sin(t * PI)];
          },
          ok,
          0,
        );
      }
    }
    S_(c, Fo, ink2, lw * 0.6, ga);
    c.globalAlpha = ga;
    dots(
      c,
      nails.map(([x, y]) => [x, y + 1, Math.max(1.3, 1.8 * sc)]),
      ink,
      ok,
    );
    // the curtains, drawn: rod, drapes hanging at both sides with long folds
    const cr = sm(a * 1.4),
      rodY = wy0 - fr * 1.4,
      R0 = new Path2D();
    ln(
      R0,
      [
        [wx0 - ww * 0.24, rodY],
        [wx1 + ww * 0.24, rodY],
      ],
      ok,
      4,
    );
    const drape = (x0, x1, side) => {
      const yb = wy1 + fr * 2,
        q = [
          [x0, rodY],
          [x1, rodY],
        ];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        q.push([x1 + (side < 0 ? 1 : -1) * Math.sin(t * PI) * ww * 0.05, rodY + (yb - rodY) * t]);
      }
      q.push([x0, yb]);
      fillPoly(c, q, paper, 0.96);
      const P = new Path2D();
      ln(P, q, ok, 4);
      ln(P, [q[q.length - 1], q[0]], ok, 4);
      for (let k = 1; k < 5; k++) {
        const x = x0 + ((x1 - x0) * k) / 5;
        trace(
          P,
          14,
          (t) => [x + Math.sin(t * PI * 2 + k) * ww * 0.008, rodY + 3 * sc + (yb - rodY - 3 * sc) * t],
          ok,
          0,
        );
      }
      return P;
    };
    const cw = ww * (0.34 - 0.1 * cr);
    const Cl = drape(wx0 - ww * 0.22, wx0 - ww * 0.22 + cw, -1),
      Cr = drape(wx1 + ww * 0.22 - cw, wx1 + ww * 0.22, 1);
    S_(c, Cl, ink, lw * 0.8, ga);
    S_(c, Cr, ink, lw * 0.8, ga);
    S_(c, R0, ink, lw * 1.3, ga);
    c.globalAlpha = ga;
    dots(
      c,
      [
        [wx0 - ww * 0.25, rodY, 2.2 * sc],
        [wx1 + ww * 0.25, rodY, 2.2 * sc],
      ],
      ink,
      ok,
    );
    // the bare bulb hanging dark (lights off)
    const lbx = wx0 - ww * 0.62,
      lby = wy0 + wh * 0.22,
      bs0 = Math.max(5, U * 0.055),
      Lb = new Path2D();
    seg(Lb, lbx, Math.max(16, cy - S * 1.3), lbx, lby - bs0 * 1.3, ok, 0, 5);
    ell(Lb, lbx, lby + bs0 * 0.2, bs0 * 0.85, bs0, ok, -PI * 0.3, PI * 1.3);
    ln(
      Lb,
      [
        [lbx - bs0 * 0.45, lby - bs0 * 1.3],
        [lbx + bs0 * 0.45, lby - bs0 * 1.3],
        [lbx + bs0 * 0.45, lby - bs0 * 0.6],
        [lbx - bs0 * 0.45, lby - bs0 * 0.6],
        [lbx - bs0 * 0.45, lby - bs0 * 1.3],
      ],
      ok,
      2,
    );
    S_(c, Lb, ink, lw * 0.8, ga);
    c.globalAlpha = ga;
    /* the moving boxes; she writes the labels on the inside */
    const fy = Math.min(h - 18, cy + S * 1.05),
      bs = Math.min(S * 0.5, (fy - tBot - S * 0.08) * 0.6),
      dv = [bs * 0.36, -bs * 0.24],
      rise = (1 - sm(a * 1.2)) * S * 0.3;
    const box = (x, y, bw, bh, open) => {
      y += rise;
      const f = [
          [x, y - bh],
          [x + bw, y - bh],
          [x + bw, y],
          [x, y],
        ],
        t2 = [f[1][0] + dv[0], f[1][1] + dv[1]],
        t3 = [f[0][0] + dv[0], f[0][1] + dv[1]],
        s2 = [f[2][0] + dv[0], f[2][1] + dv[1]];
      fillPoly(c, [f[0], t3, t2, s2, f[2], f[3]], paper, 0.96);
      const P = new Path2D();
      poly(P, f, ok, 4);
      ln(P, [f[0], t3, t2, f[1]], ok, 4);
      ln(P, [t2, s2, f[2]], ok, 4);
      const Hh = new Path2D();
      for (let k = 1; k < 7; k++) {
        const u = k / 7;
        seg(
          Hh,
          f[1][0] + dv[0] * u,
          f[1][1] + dv[1] * u + 1,
          f[2][0] + dv[0] * u,
          f[2][1] + dv[1] * u - 1,
          ok,
          0,
          4,
        );
      }
      if (!open) {
        ln(P, [lerp(f[0], t3, 0.5), lerp(f[1], t2, 0.5)], ok, 4);
        const tp = bw * 0.06;
        ln(
          P,
          [
            [x + bw / 2 - tp, y - bh],
            [x + bw / 2 - tp, y - bh * 0.74],
          ],
          ok,
          3,
        );
        ln(
          P,
          [
            [x + bw / 2 + tp, y - bh],
            [x + bw / 2 + tp, y - bh * 0.74],
          ],
          ok,
          3,
        );
      }
      S_(c, Hh, ink2, lw * 0.5, ga);
      S_(c, P, ink, lw * 1.05, ga);
      c.globalAlpha = ga;
    };
    const bx0 = xr - bs * 2.05 + d * U * 0.08;
    box(bx0, fy, bs * 1.25, bs * 0.82, 0);
    box(bx0 + bs * 1.32, fy, bs * 0.62, bs * 0.6, 0);
    // top box, open: back flap up, front flap folded down outward showing her label inside
    const ox = bx0 + bs * 0.12,
      oy = fy - bs * 0.82,
      obw = bs,
      obh = bs * 0.62,
      yy = oy + rise,
      fa = sm(a * 1.5 - 0.2);
    const bk0 = [ox + dv[0], yy - obh + dv[1]],
      bk1 = [ox + obw + dv[0], yy - obh + dv[1]];
    const bf = [
      bk0,
      bk1,
      [bk1[0] + dv[0] * 0.15, bk1[1] - obh * 0.6 * fa],
      [bk0[0] + dv[0] * 0.15, bk0[1] - obh * 0.6 * fa],
    ];
    fillPoly(c, bf, paper, 0.96);
    const Bf = new Path2D();
    poly(Bf, bf, ok, 4);
    S_(c, Bf, ink, lw * 0.9, ga);
    c.globalAlpha = ga;
    box(ox, oy, obw, obh, 1);
    const Sf = new Path2D(),
      sF = [
        [ox + obw, yy - obh],
        [bk1[0], bk1[1]],
        [bk1[0] + obh * 0.45 * fa, bk1[1] - obh * 0.12 * fa],
      ],
      sF2 = [
        [ox, yy - obh],
        [bk0[0], bk0[1]],
        [ox - obh * 0.4 * fa + dv[0] * 0.2, yy - obh - obh * 0.15 * fa],
      ];
    fillPoly(c, sF, paper, 0.96);
    fillPoly(c, sF2, paper, 0.96);
    poly(Sf, sF, ok, 4);
    poly(Sf, sF2, ok, 4);
    const ff = [
      [ox, yy - obh],
      [ox + obw, yy - obh],
      [ox + obw - obw * 0.03, yy - obh + obh * 0.62 * fa],
      [ox + obw * 0.03, yy - obh + obh * 0.62 * fa],
    ];
    // front flap hangs down over the front face, its inside (with the writing) facing us
    fillPoly(c, ff, paper, 1);
    poly(Sf, ff, ok, 4);
    S_(c, Sf, ink, lw * 0.9, ga);
    c.globalAlpha = ga;
    const Wr = new Path2D(),
      cx = (ff[0][0] + ff[1][0]) / 2,
      cyy = yy - obh + obh * 0.31 * fa;
    if (fa > 0.3) {
      scrawl(Wr, cx - obw * 0.34, cyy - obh * 0.02, obw * 0.68, obh * 0.22 * fa, ok, 11);
      scrawl(Wr, cx - obw * 0.22, cyy + obh * 0.2 * fa, obw * 0.44, obh * 0.17 * fa, ok, 13);
    }
    S_(c, Wr, acc, lw * 1.1, ga);
    c.globalAlpha = ga;
    // keys on the small box
    const kx = bx0 + bs * 1.32 + bs * 0.31 + dv[0] * 0.5,
      ky = fy - bs * 0.6 + rise + dv[1] * 0.5,
      kr = bs * 0.08,
      Kk = new Path2D();
    ell(Kk, kx, ky, kr, kr * 0.45, ok);
    for (const [an, l] of [
      [-0.4, 2.6],
      [0.25, 2.2],
      [2.9, 2.4],
    ]) {
      const ex = kx + Math.cos(an) * kr,
        ey = ky + Math.sin(an) * kr * 0.45,
        tx = ex + Math.cos(an) * kr * l,
        ty = ey + Math.sin(an) * kr * l * 0.45;
      ell(Kk, ex + Math.cos(an) * kr * 0.45, ey + Math.sin(an) * kr * 0.2, kr * 0.45, kr * 0.3, ok);
      ln(
        Kk,
        [
          [ex + Math.cos(an) * kr * 0.9, ey + Math.sin(an) * kr * 0.4],
          [tx, ty],
          [tx + kr * 0.3, ty + kr * 0.25],
        ],
        ok,
        2,
      );
    }
    S_(c, Kk, ink, lw * 0.9, ga);
    const Fl = new Path2D();
    seg(Fl, bx0 - bs * 0.6, fy + rise, xr, fy + rise, ok, 0, 5);
    for (let k = 0; k < 6; k++) {
      const x = bx0 - bs * 0.4 + k * bs * 0.45;
      seg(Fl, x, fy + rise + 3 * sc, x + bs * 0.25, fy + rise + 3 * sc, ok, 0, 5);
    }
    S_(c, Fl, ink2, lw * 0.8, ga);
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
  function wisp(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, acc2, paper, sc, cy } = O;
    if (a < 0.01) return;
    const { U, lw, xr, d, ga } = base(O);
    const xa = Math.max(O.x0 + O.T * 2, w * 0.36),
      xb = w - 16,
      Hy = cy + S * 0.34,
      bot = Math.min(h - 16, cy + S * 1.15),
      top = Math.max(16, cy - S * 1.2);
    const wq = (q) => [
        xr - U * 1.0 + Math.sin(q * 1.9 + 1) * U * 0.35 - (q - O.i) * U * 0.3,
        Hy - U * 0.42 + Math.sin(q * 2.7) * U * 0.1,
      ],
      [wx, wy] = wq(p);
    c.globalAlpha = ga;
    // starless night: horizontal hatching, thinning towards the horizon, parted only by the false light
    const gr = U * (0.12 + 0.1 * sm(a)),
      N = new Path2D();
    for (let y = top; y < Hy - 3;) {
      const f = (y - top) / (Hy - top);
      trace(
        N,
        Math.round((xb - xa) / 7),
        (t) => {
          const x = xa + (xb - xa) * t;
          const dd = Math.hypot(x - wx, y - wy);
          if (dd < gr * (1 + 0.5 * R(y | 0, (x / 11) | 0))) return null;
          return [x, y];
        },
        ok,
        0,
      );
      y += (2.6 + f * f * 6) * sc;
    }
    S_(c, N, ink, lw * 0.5, ga * 0.75);
    c.globalAlpha = ga;
    const Sh = new Path2D();
    trace(
      Sh,
      60,
      (t) => {
        const x = xa + (xb - xa) * t;
        return [x, Hy - U * 0.06 * (0.5 + 0.5 * Math.sin(x * 0.02 + 2)) * sm((x - xa) / (U * 0.8))];
      },
      ok,
      0,
    );
    S_(c, Sh, ink, lw, ga);
    // the marsh water: broken engraved lines, the wisp's reflection in the accent
    const Wt = new Path2D(),
      Rf = new Path2D();
    for (let k = 0; ; k++) {
      const y = Hy + 4 * sc + k * (3.4 + k * 0.5) * sc;
      if (y > bot) break;
      let x = xa + R(k, 71) * 20 - d * U * 0.15 * (1 + k * 0.1);
      while (x < xb) {
        const L = (14 + R(k, x | 0) * 50) * sc,
          g = (4 + R(k + 3, x | 0) * 12) * sc;
        if (Math.abs(x + L / 2 - wx) > U * 0.18) seg(Wt, Math.max(xa, x), y, Math.min(xb, x + L), y, ok, 0, 6);
        x += L + g;
      }
      const hw = U * (0.12 - 0.008 * k) * (0.6 + 0.4 * Math.sin(p * 6 + k * 1.9));
      if (hw > 1) seg(Rf, wx - hw, y, wx + hw, y, ok, 0, 4);
    }
    S_(c, Wt, ink2, lw * 0.6, ga);
    S_(c, Rf, acc, lw * 1.1, ga);
    c.globalAlpha = ga;
    // tussock causeway out into the marsh; the small walker on it, following the light
    const cwy = (t) => Hy + (bot - Hy) * (0.78 - 0.6 * t),
      cwx = (t) => xa + U * 0.3 + (wx - U * 0.3 - xa - U * 0.3) * t;
    const Tu = new Path2D(),
      Rd = new Path2D();
    for (let k = 0; k < 9; k++) {
      const t = k / 8,
        x = cwx(t),
        y = cwy(t),
        s = U * (0.17 - 0.1 * t);
      if (!ok(x, y, s)) continue;
      ell(Tu, x, y, s, s * 0.25, ok, PI, TAU);
      for (let j = 0; j < 6; j++) {
        const bx = x + (j / 5 - 0.5) * s * 1.4,
          L = s * (0.9 + 0.9 * R(k, j)) * sm(a * 1.4);
        trace(
          Rd,
          6,
          (u) => [bx + Math.sin(p * 1.3 + j + k) * L * 0.1 * u * u + (j - 2.5) * s * 0.06 * u, y - L * u],
          ok,
          0,
        );
      }
    }
    S_(c, Tu, ink, lw * 0.9, ga);
    S_(c, Rd, ink, lw * 0.6, ga);
    c.globalAlpha = ga;
    const Re = new Path2D(),
      Ht = new Path2D();
    for (let i = 0; i < 22; i++) {
      const x = xa + (xb - xa) * (0.6 + 0.4 * R(i, 72)),
        b = Hy + (bot - Hy) * (0.1 + 0.5 * R(i, 73)),
        L = U * (0.4 + 0.6 * R(i, 74)) * sm(a * 1.4 - R(i, 75) * 0.4),
        sw = Math.sin(p * 1.4 + i) * L * 0.1 + L * 0.06;
      if (L < 2 || Math.abs(x - wx) < U * 0.15) continue;
      trace(Re, 8, (t) => [x + sw * t * t, b - L * t], ok, 0);
      if (R(i, 76) < 0.45) {
        const X = x + sw * 0.64,
          Y = b - L * 0.8;
        if (ok(X, Y, 3 * sc)) {
          Ht.moveTo(X + 2 * sc, Y);
          Ht.ellipse(X, Y, 2 * sc, L * 0.08, -Math.atan2(2 * sw * 0.8, L), 0, TAU);
        }
      }
    }
    S_(c, Re, ink, lw * 0.75, ga);
    c.fillStyle = ink;
    c.globalAlpha = ga;
    c.fill(Ht);
    // the walker: small, leaning forward, one arm reaching for the light
    const t = 0.84 + 0.03 * Math.sin(p * 2),
      fx = cwx(t),
      fy = cwy(t) - U * 0.02,
      s = Math.max(4, U * 0.1),
      bob = Math.sin(p * 9) * s * 0.04,
      Fw = new Path2D();
    const hip = [fx, fy - s * 1.15 + bob],
      nk = [fx + s * 0.32, fy - s * 2.05 + bob],
      hd = [fx + s * 0.45, fy - s * 2.4 + bob],
      st = Math.sin(p * 9) * 0.35;
    ln(Fw, [[fx - s * 0.35 - st * s, fy], hip, [fx + s * 0.4 + st * s, fy]], ok, 2);
    ln(Fw, [hip, nk], ok, 2);
    ln(Fw, [nk, [fx + s * 0.95, fy - s * 2.2], [fx + s * 1.35, fy - s * 2.5]], ok, 2);
    ln(Fw, [nk, [fx + s * 0.05, fy - s * 1.5]], ok, 2);
    S_(c, Fw, ink, lw * 1.3, ga);
    dots(c, [[hd[0], hd[1], s * 0.27]], ink, ok);
    // the ignis fatuus
    glow(c, wx, wy, U * 0.42, acc, ok, 0.075, 7);
    dots(c, [[wx, wy, Math.max(1.6, U * 0.022)]], acc, ok);
    const Ig = new Path2D();
    for (let k = 0; k < 3; k++) {
      const r = U * (0.06 + k * 0.045),
        a0 = p * (k % 2 ? 1 : -1.2) + k;
      ell(Ig, wx, wy, r, r, ok, a0, a0 + PI * (1.1 - k * 0.25));
    }
    S_(c, Ig, acc, lw * 0.8, ga);
    const Tr = [];
    for (let k = 1; k < 12; k++) {
      const [x, y] = wq(p - k * 0.04);
      Tr.push([x, y, Math.max(0.4, (1.6 - k * 0.12) * sc)]);
    }
    c.globalAlpha = ga * 0.7;
    dots(c, Tr, acc, ok);
    const x2 = xa + (xb - xa) * 0.35 + Math.sin(p * 1.1) * U * 0.2,
      y2 = Hy - U * 0.2 + Math.sin(p * 1.7) * U * 0.05;
    c.globalAlpha = ga * sm(a * 2 - 1);
    glow(c, x2, y2, U * 0.12, acc2, ok, 0.1, 4);
    dots(c, [[x2, y2, 1.2 * sc]], acc2, ok);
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
  const spline = (Q, n = 8) => {
    const out = [];
    for (let i = 0; i < Q.length - 1; i++) {
      const p0 = Q[Math.max(0, i - 1)],
        p1 = Q[i],
        p2 = Q[i + 1],
        p3 = Q[Math.min(Q.length - 1, i + 2)];
      for (let k = 0; k < n; k++) {
        const t = k / n,
          t2 = t * t,
          t3 = t2 * t,
          f = (j) =>
            0.5 *
            (2 * p1[j] +
              (-p0[j] + p2[j]) * t +
              (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 +
              (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
        out.push([f(0), f(1)]);
      }
    }
    out.push(Q[Q.length - 1]);
    return out;
  };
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
  function wave(c, O, x, y, Ww, Hw, lw, ga, p) {
    const { ok, ink, ink2, acc, paper, sc } = O,
      T = (q) => [x + q[0] * Ww, y - q[1] * Hw];
    const o = spline(WAVE_O).map(T),
      fr = spline(WAVE_F).map(T);
    fillPoly(c, [...fr, ...o.slice(0, o.length - 3).reverse()], paper, 0.97);
    fillPoly(c, [...o, [x + 1.25 * Ww, y]], paper, 0.97);
    const P = new Path2D();
    ln(P, o, ok, 2);
    ln(P, fr, ok, 2);
    // face lines following the back of the wave up to the crest
    for (let j = 1; j < 5; j++) {
      const k = 1 - j * 0.17,
        Q = WAVE_O.slice(0, 6).map(([u, v]) => [0.25 + (u - 0.25) * k + j * 0.02, v * k]);
      ln(P, spline(Q).map(T), ok, 2);
    }
    S_(c, P, ink, lw * 0.9, ga);
    // the dark hollow under the lip
    const tube = [...fr, ...spline(WAVE_O.slice(4)).map(T)],
      Hh = new Path2D();
    hatch(Hh, x - 0.6 * Ww, y - Hw, x + 0.1 * Ww, y, Math.max(1.5, 1.8 * sc), PI * 0.3, ok, (X, Y) =>
      pip(tube, X, Y),
    );
    S_(c, Hh, ink2, lw * 0.6, ga);
    // spray off the lip
    const D = [];
    for (let k = 0; k < 16; k++) {
      const t = k / 15,
        q = T([
          -0.1 - 0.45 * t + 0.08 * Math.sin(k * 3.1),
          1.02 + 0.18 * R(k, 3) * Math.sin(t * PI) + 0.04 * Math.sin(p * 3 + k),
        ]);
      D.push([q[0], q[1], (0.6 + R(k, 4) * 1.1) * sc]);
    }
    c.globalAlpha = ga;
    dots(c, D, ink, ok);
  }
  function fourmen(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, acc2, paper, sc, cy } = O;
    if (a < 0.01) return;
    const { U, lw, xr, d, ga } = base(O);
    const xa = Math.max(O.x0 + O.T * 1.5, w * 0.34),
      xb = w - 16,
      Hy = cy + S * 0.46,
      top = Math.max(18, cy - S * 1.2),
      bot = Math.min(h - 16, cy + S * 1.15),
      tR = O.r.x + O.r.w;
    const sX = xr - U * 0.7,
      sr = U * 0.4,
      sY = Hy + sr * (0.25 + 0.5 * cl(d + 0.3, 0, 1)) - sr * 0.35 * sm(a),
      lx = Math.max(tR + U * 0.3, xa + U * 0.2) + d * U * 0.1;
    c.globalAlpha = ga;
    const N = new Path2D();
    for (let y = top; y < Hy - 2;) {
      const f = (y - top) / (Hy - top);
      trace(
        N,
        Math.round((xb - xa) / 8),
        (t) => {
          const x = xa + (xb - xa) * t;
          return Math.hypot(x - sX, (y - sY) * 1.2) < sr * 2.1 ? null : [x, y];
        },
        ok,
        0,
      );
      y += (2.3 + f * f * 7) * sc;
    }
    S_(c, N, ink, lw * 0.5, ga * 0.65);
    c.globalAlpha = ga;
    // WILD MEN: the sun caught in flight - a dotted day-arc from the zenith down, three suns along it, the last one setting
    const Z = [lx + (sX - lx) * 0.32, top + U * 0.62],
      C = [sX - U * 0.05, Z[1] - U * 0.08],
      arc = (t) => [
        (1 - t) * (1 - t) * Z[0] + 2 * (1 - t) * t * C[0] + t * t * sX,
        (1 - t) * (1 - t) * Z[1] + 2 * (1 - t) * t * C[1] + t * t * sY,
      ];
    const Fl = new Path2D();
    c.setLineDash([2 * sc, 3 * sc]);
    trace(Fl, 40, (t) => arc(t * 0.85), ok, 0);
    S_(c, Fl, acc, lw * 0.8, ga * 0.85);
    c.setLineDash([]);
    c.globalAlpha = ga;
    const Fs = new Path2D();
    for (const [t, k] of [
      [0.06, 0],
      [0.34, 1],
      [0.6, 2],
    ]) {
      if (sm(a * 1.6 - 0.2 - k * 0.2) < 0.5) continue;
      const [x, y] = arc(t),
        r = sr * (0.22 + 0.04 * k);
      fillPoly(
        c,
        Array.from({ length: 16 }, (_, j) => [
          x + Math.cos((j / 16) * TAU) * r * 1.3,
          y + Math.sin((j / 16) * TAU) * r * 1.3,
        ]),
        paper,
        0.9,
      );
      ell(Fs, x, y, r, r, ok);
      ell(Fs, x, y, r * 0.6, r * 0.6, ok);
      for (let j = 0; j < 12; j++) {
        const an = (j / 12) * TAU + p * 0.4,
          l = j % 2 ? 1.45 : 1.8;
        seg(
          Fs,
          x + Math.cos(an) * r * 1.2,
          y + Math.sin(an) * r * 1.2,
          x + Math.cos(an) * r * l,
          y + Math.sin(an) * r * l,
          ok,
          0,
          3,
        );
      }
    }
    S_(c, Fs, acc, lw * 0.85, ga);
    c.globalAlpha = ga;
    const Ss = new Path2D();
    for (let r = 0; r < 5; r++) {
      const rr = sr * (1 - r * 0.19);
      trace(
        Ss,
        50,
        (t) => {
          const an = PI + t * PI,
            y = sY + Math.sin(an) * rr;
          return y < Hy ? [sX + Math.cos(an) * rr, y] : null;
        },
        ok,
        0,
      );
    }
    for (let i = 0; i <= 22; i++) {
      const an = PI + (i / 22) * PI,
        y0 = sY + Math.sin(an) * sr * 1.1;
      if (y0 > Hy) continue;
      const r1 = sr * (1.4 + 0.3 * (i % 2));
      seg(
        Ss,
        sX + Math.cos(an) * sr * 1.1,
        y0,
        sX + Math.cos(an) * r1,
        Math.min(Hy - 1, sY + Math.sin(an) * r1),
        ok,
        0,
        4,
      );
    }
    S_(c, Ss, acc, lw * 1.1, ga);
    c.globalAlpha = ga;
    // WISE MEN: forked lightning
    const la = sm(a * 2 - 0.6);
    if (la > 0.01) {
      const B = new Path2D();
      bolt(B, lx, top + 4, PI / 2 - 0.06, (Hy - top) * 0.9 * la, ok, 7, 2, 4);
      S_(c, B, O.halo, lw * 4, ga * la);
      S_(c, B, acc, lw * 1.7, ga * la);
      c.globalAlpha = ga;
    }
    // GRAVE MEN: meteors, top right
    const Me = new Path2D(),
      Mh = [];
    for (let k = 0; k < 3; k++) {
      const t = sm(a * 1.5 - 0.3 - k * 0.15),
        x0 = xr - U * (0.02 + k * 0.3),
        y0 = top + U * (0.0 + k * 0.08),
        L = U * (0.36 + 0.08 * k) * t,
        an = PI * 0.76;
      if (t < 0.02) continue;
      const hx = x0 + Math.cos(an) * L,
        hy = y0 + Math.sin(an) * L;
      for (let j = 0; j < 3; j++) seg(Me, x0 + (j - 1) * 1.2 * sc, y0, hx, hy + (j - 1) * 0.5 * sc, ok, 0, 4);
      Mh.push([hx, hy, 1.9 * sc]);
    }
    S_(c, Me, acc2, lw * 0.75, ga);
    c.globalAlpha = ga;
    dots(c, Mh, acc2, ok);
    for (const [x, y] of Mh) glow(c, x, y, U * 0.06, acc2, ok, 0.15, 3);
    const Hz = new Path2D();
    seg(Hz, xa, Hy, xb, Hy, ok, 0, 6);
    S_(c, Hz, ink, lw * 1.1, ga);
    // sea, the sun's glitter path, frail deeds dancing as glints in the bay
    const wvx = lx + U * 0.75 - d * U * 0.12,
      wvy = Math.min(bot - U * 0.05, Hy + (bot - Hy) * 0.62),
      Ww = U * 0.62 * sm(a * 1.2),
      Hw = U * 0.7 * sm(a * 1.2);
    const Sea = new Path2D(),
      Gl = new Path2D();
    for (let k = 1; ; k++) {
      const yy = Hy + k * (2.5 + k * 0.7) * sc;
      if (yy > bot) break;
      trace(
        Sea,
        Math.round((xb - xa) / 6),
        (t) => {
          const x = xa + (xb - xa) * t;
          if (Math.abs(x - sX) < sr * 0.95) return null;
          return [x, yy + Math.sin(x * 0.05 + p * 2 + k) * 0.8 * sc];
        },
        ok,
        0,
      );
    }
    S_(c, Sea, ink2, lw * 0.55, ga);
    c.globalAlpha = ga;
    for (let k = 1; ; k++) {
      const yy = Hy + k * (2.5 + k * 0.7) * sc;
      if (yy > bot) break;
      const hw = sr * (0.9 - k * 0.05) * (0.5 + 0.5 * Math.abs(Math.sin(k * 1.7 + p * 3)));
      if (hw > 2) seg(Gl, sX - hw, yy, sX + hw, yy, ok, 0, 4);
      for (let j = 0; j < 4; j++) {
        const gx = wvx + Ww * (1.4 + j * 0.5 + 0.3 * Math.sin(p * 4 + j + k)),
          gs = (1.5 + R(k, j) * 2.5) * sc;
        if (R(k, j + 9) < 0.45 && gx < sX - sr) seg(Gl, gx - gs, yy, gx + gs, yy, ok, 0, 3);
      }
    }
    S_(c, Gl, acc, lw * 1.1, ga);
    c.globalAlpha = ga;
    // GOOD MEN: the last wave going by, breaking
    if (Ww > 3) wave(c, O, wvx, wvy, Ww, Hw, lw, ga, p);
    c.globalAlpha = 1;
  }
  function height(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, acc2, paper, sc, cy } = O;
    if (a < 0.01) return;
    const { U, lw, xr, d, ga } = base(O);
    const xa = Math.max(O.x0 + O.T * 1.5, w * 0.34),
      xb = w - 16,
      Hy = cy + S * 0.72,
      top = Math.max(16, cy - S * 1.2),
      bot = Math.min(h - 16, cy + S * 1.15);
    const cx = xr - U * 0.55 + d * U * 0.1,
      ct = cy - S * 0.42 + (1 - sm(a)) * S * 0.35;
    c.globalAlpha = ga;
    const sX = xa + (cx - xa) * 0.38,
      sr = U * 0.32,
      sY = Hy + sr * 0.72;
    const N = new Path2D();
    for (let y = top; y < Hy - 2;) {
      const f = (y - top) / (Hy - top);
      trace(
        N,
        Math.round((xb - xa) / 8),
        (t) => {
          const x = xa + (xb - xa) * t;
          return Math.hypot(x - sX, (y - sY) * 1.4) < sr * 2.6 ? null : [x, y];
        },
        ok,
        0,
      );
      y += (2.2 + f * f * 6) * sc;
    }
    S_(c, N, ink, lw * 0.5, ga * 0.75);
    c.globalAlpha = ga;
    // the last sliver of sun far off on the horizon
    const Ss = new Path2D();
    for (let r = 0; r < 4; r++) {
      const rr = sr * (1 - r * 0.22);
      trace(
        Ss,
        40,
        (t) => {
          const an = PI + t * PI,
            y = sY + Math.sin(an) * rr;
          return y < Hy ? [sX + Math.cos(an) * rr, y] : null;
        },
        ok,
        0,
      );
    }
    for (let i = 0; i <= 16; i++) {
      const an = PI + 0.3 + (i / 16) * (PI - 0.6),
        y0 = sY + Math.sin(an) * sr * 1.15;
      if (y0 > Hy) continue;
      const r1 = sr * (1.6 + 0.5 * (i % 2)) * sm(a);
      seg(
        Ss,
        sX + Math.cos(an) * sr * 1.15,
        y0,
        sX + Math.cos(an) * r1,
        Math.min(Hy - 1, sY + Math.sin(an) * r1),
        ok,
        0,
        4,
      );
    }
    seg(Ss, xa, Hy, cx - U * 0.6, Hy, ok, 0, 6);
    S_(c, Ss, acc, lw, ga);
    c.globalAlpha = ga;
    const Wa = new Path2D(),
      Gp = new Path2D();
    for (let k = 1; ; k++) {
      const yy = Hy + k * (2.6 + k * 0.6) * sc;
      if (yy > bot) break;
      trace(
        Wa,
        Math.round((cx - xa) / 6),
        (t) => {
          const x = xa + (cx - U * 0.5 - xa) * t;
          return Math.abs(x - sX) < sr * 0.8 ? null : [x, yy];
        },
        ok,
        0,
      );
      const hw = sr * (0.8 - k * 0.05) * (0.5 + 0.5 * Math.abs(Math.sin(k * 1.9 + p * 3)));
      if (hw > 1.5) seg(Gp, sX - hw, yy, sX + hw, yy, ok, 0, 3);
    }
    S_(c, Wa, ink2, lw * 0.5, ga);
    S_(c, Gp, acc, lw, ga);
    c.globalAlpha = ga;
    // the crag: a high headland rising from the right, flat-topped, strata hatched
    const cl0 = cx - U * 0.55,
      cr0 = xb + 4,
      edge = (t) => [
        cl0 - U * 0.18 * Math.sin(t * 5.3) - U * 0.25 * t + U * 0.06 * R((t * 20) | 0, 9),
        ct + (bot - ct) * t,
      ],
      topE = (t) => [cl0 + (cr0 - cl0) * t, ct - U * 0.05 * Math.sin(t * 10.4) * t];
    const out = [];
    for (let i = 0; i <= 24; i++) out.push(edge(i / 24));
    out.push([cr0, bot]);
    for (let i = 12; i >= 0; i--) out.push(topE(i / 12));
    fillPoly(c, out, paper, 0.96);
    const Cf = new Path2D();
    ln(Cf, out.slice(0, 25), ok, 3);
    trace(Cf, 30, topE, ok, 0);
    S_(c, Cf, ink, lw * 1.2, ga);
    const Hc = new Path2D(),
      inC = (x, y, r) => ok(x, y, r) && pip(out, x, y);
    for (let k = 0; k < 26; k++) {
      const y = ct + U * 0.08 + (k * (bot - ct)) / 26,
        [ex] = edge((y - ct) / (bot - ct));
      trace(
        Hc,
        14,
        (t) => {
          const x = ex + 3 * sc + (cr0 - ex) * t * (0.35 + 0.65 * R(k, 91));
          return [x, y + Math.sin(x * 0.07 + k) * 1.2 * sc];
        },
        inC,
        0,
      );
    }
    for (let k = 0; k < 14; k++) {
      const y0 = ct + U * 0.1 + R(k, 92) * (bot - ct) * 0.85,
        [ex] = edge((y0 - ct) / (bot - ct)),
        x = ex + U * 0.06 + R(k, 93) * U * 0.3;
      seg(Hc, x, y0, x - U * 0.05, y0 + U * 0.18, inC, 0, 3);
    }
    S_(c, Hc, ink2, lw * 0.55, ga);
    c.globalAlpha = ga;
    // the father on the sad height: a lone figure at the brink, one arm raised (curse, bless)
    const fx = cl0 + U * 0.12,
      fy = ct - U * 0.01,
      s = Math.max(4, U * 0.1),
      F = new Path2D(),
      nk = [fx - s * 0.05, fy - s * 1.95];
    fillPoly(
      c,
      [
        [nk[0] - s * 0.22, nk[1] + s * 0.08],
        [nk[0] + s * 0.22, nk[1] + s * 0.08],
        [fx + s * 0.38, fy - s * 0.45],
        [fx - s * 0.36, fy - s * 0.45],
      ],
      ink,
      1,
    );
    ln(
      F,
      [
        [fx - s * 0.18, fy],
        [fx - s * 0.12, fy - s * 0.5],
      ],
      ok,
      2,
    );
    ln(
      F,
      [
        [fx + s * 0.15, fy],
        [fx + s * 0.1, fy - s * 0.5],
      ],
      ok,
      2,
    );
    const ar = Math.sin(p * 1.1) * 0.15;
    ln(
      F,
      [
        [nk[0] - s * 0.18, nk[1] + s * 0.15],
        [nk[0] - s * 0.55, nk[1] - s * 0.35],
        [nk[0] - s * 0.65 + ar * s, nk[1] - s * 0.95],
      ],
      ok,
      2,
    );
    ln(
      F,
      [
        [nk[0] + s * 0.2, nk[1] + s * 0.15],
        [nk[0] + s * 0.32, nk[1] + s * 0.8],
      ],
      ok,
      2,
    );
    ln(
      F,
      [
        [fx + s * 0.38, fy],
        [fx + s * 0.48, fy - s * 1.3],
      ],
      ok,
      2,
    );
    S_(c, F, ink, lw * 1.3, ga);
    dots(c, [[nk[0] - s * 0.02, nk[1] - s * 0.32, s * 0.24]], ink, ok);
    // blind eyes blazing like meteors: streaks crossing the night above him
    const Me = new Path2D(),
      Mh = [];
    for (const [k, ox, oy, L] of [
      [0, -1.6, -1.5, 1.3],
      [1, -0.6, -2.0, 1.0],
      [2, -2.4, -0.95, 0.7],
    ]) {
      const t = sm(a * 1.6 - 0.4 - k * 0.15);
      if (t < 0.02) continue;
      const x0 = fx + U * ox + U * 0.8,
        y0 = fy + U * oy - U * 0.1,
        an = PI * 0.83 + k * 0.05,
        hx = x0 + Math.cos(an) * U * L * t,
        hy = y0 + Math.sin(an) * U * L * t;
      for (let j = 0; j < 3; j++) seg(Me, x0, y0 + (j - 1) * 1.1 * sc, hx, hy, ok, 0, 4);
      Mh.push([hx, hy, 2 * sc]);
    }
    S_(c, Me, acc2, lw * 0.7, ga);
    c.globalAlpha = ga;
    dots(c, Mh, acc2, ok);
    for (const [x, y] of Mh) glow(c, x, y, U * 0.08, acc2, ok, 0.15, 3);
    c.globalAlpha = 1;
  }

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
  const PHI = (1 + Math.sqrt(5)) / 2;
  const SOLIDS = (() => {
    const mk = (V, el) => {
      const n = Math.hypot(...V[0]),
        L = el / n;
      V = V.map((v) => v.map((x) => x / n));
      const E = [];
      for (let i = 0; i < V.length; i++)
        for (let j = i + 1; j < V.length; j++)
          if (Math.abs(Math.hypot(V[i][0] - V[j][0], V[i][1] - V[j][1], V[i][2] - V[j][2]) - L) < 1e-3)
            E.push([i, j]);
      return { V, E };
    };
    const pm = [1, -1],
      T = [
        [1, 1, 1],
        [1, -1, -1],
        [-1, 1, -1],
        [-1, -1, 1],
      ],
      C = [],
      Oc = [],
      I = [],
      D = [];
    for (const x of pm)
      for (const y of pm)
        for (const z of pm) {
          C.push([x, y, z]);
          D.push([x, y, z]);
        }
    for (const s of pm) Oc.push([s, 0, 0], [0, s, 0], [0, 0, s]);
    for (const a of pm)
      for (const b of pm) {
        I.push([0, a, b * PHI], [a, b * PHI, 0], [b * PHI, 0, a]);
        D.push([0, a / PHI, b * PHI], [a / PHI, b * PHI, 0], [b * PHI, 0, a / PHI]);
      }
    return [mk(T, Math.sqrt(8)), mk(C, 2), mk(Oc, Math.SQRT2), mk(D, 2 / PHI), mk(I, 2)];
  })();
  function solid(c, O, k, x, y, r, ry, rx, lw, ga) {
    const { ok, ink, ink2, acc } = O,
      { V, E } = SOLIDS[k],
      cy = Math.cos(ry),
      sy = Math.sin(ry),
      cx = Math.cos(rx),
      sx = Math.sin(rx);
    const Pv = V.map(([a, b, cz]) => {
      const X = a * cy + cz * sy,
        Z = -a * sy + cz * cy,
        Y = b * cx - Z * sx,
        Z2 = b * sx + Z * cx;
      return [x + X * r, y + Y * r, Z2];
    });
    const Bk = new Path2D(),
      Fr = new Path2D();
    for (const [i, j] of E) {
      const P = Pv[i][2] + Pv[j][2] < -0.05 ? Bk : Fr;
      seg(P, Pv[i][0], Pv[i][1], Pv[j][0], Pv[j][1], ok, 0, 3);
    }
    c.setLineDash([1.5 * O.sc, 2 * O.sc]);
    S_(c, Bk, ink2, lw * 0.6, ga * 0.8);
    c.setLineDash([]);
    S_(c, Fr, k % 2 ? acc : ink, lw * 1.1, ga);
    c.globalAlpha = ga;
  }
  function hat(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, acc2, paper, sc, cy } = O;
    if (a < 0.01) return;
    const { U, lw, xr, tTop, tBot, d, ga } = base(O);
    c.globalAlpha = ga;
    // a top hat turned over on the stage: crown down, brim and opening up
    const hx = xr - U * 0.9 + d * U * 0.05,
      hb = Math.min(h - 24, cy + S * 0.95),
      hw = U * 0.36,
      hh = U * 0.52,
      mouth = hb - hh,
      ry = hw * 0.3;
    const crown = [
      [hx - hw, mouth],
      [hx + hw, mouth],
    ];
    for (let i = 0; i <= 20; i++) {
      const an = (i / 20) * PI;
      crown.push([hx + Math.cos(an) * hw * 1.06, hb + Math.sin(an) * ry * 0.9]);
    }
    crown.splice(2, 0, [hx + hw * 1.06, hb]);
    fillPoly(
      c,
      [
        [hx - hw, mouth],
        [hx + hw, mouth],
        [hx + hw * 1.06, hb],
        ...Array.from({ length: 21 }, (_, i) => {
          const an = (i / 20) * PI;
          return [hx + Math.cos(an) * hw * 1.06, hb + Math.sin(an) * ry * 0.9];
        }),
        [hx - hw * 1.06, hb],
      ],
      paper,
      0.96,
    );
    const Hp = new Path2D();
    ln(
      Hp,
      [
        [hx - hw, mouth],
        [hx - hw * 1.06, hb],
      ],
      ok,
      3,
    );
    ln(
      Hp,
      [
        [hx + hw, mouth],
        [hx + hw * 1.06, hb],
      ],
      ok,
      3,
    );
    ell(Hp, hx, hb, hw * 1.06, ry * 0.9, ok, 0, PI);
    S_(c, Hp, ink, lw * 1.2, ga);
    c.globalAlpha = ga;
    // crown shading and the band just under the brim
    const Cs = new Path2D();
    for (let k = 0; k < 9; k++) {
      const u = 0.3 + k * 0.08;
      trace(
        Cs,
        10,
        (t) => {
          const yy = mouth + hh * (0.3 + t * 0.66),
            wv = hw * (1 + (0.06 * (yy - mouth)) / hh);
          return [hx + u * wv, yy + Math.sqrt(Math.max(0, 1 - u * u)) * ry * 0.9];
        },
        ok,
        0,
      );
    }
    S_(c, Cs, ink2, lw * 0.55, ga);
    const Bd = new Path2D();
    for (const f of [0.08, 0.26])
      trace(
        Bd,
        24,
        (t) => {
          const an = t * PI,
            wv = hw * (1 + 0.06 * f);
          return [hx + Math.cos(an) * wv, mouth + hh * f + Math.sin(an) * ry * 0.9];
        },
        ok,
        0,
      );
    hatch(
      Bd,
      hx - hw * 1.1,
      mouth,
      hx + hw * 1.1,
      mouth + hh * 0.3,
      Math.max(1.8, 2.4 * sc),
      PI / 2,
      ok,
      (x, y) => {
        const u = (x - hx) / hw;
        if (Math.abs(u) > 0.98) return false;
        const o = Math.sqrt(1 - u * u) * ry * 0.9;
        return y > mouth + hh * 0.08 + o && y < mouth + hh * 0.26 + o;
      },
    );
    S_(c, Bd, acc, lw * 1.2, ga);
    c.globalAlpha = ga;
    // the brim ring and the dark opening
    const bR = [];
    for (let i = 0; i <= 36; i++) {
      const an = (i / 36) * TAU;
      bR.push([hx + Math.cos(an) * hw * 1.55, mouth + Math.sin(an) * ry * 1.35]);
    }
    fillPoly(c, bR, paper, 0.96);
    const Br = new Path2D();
    ln(Br, bR, ok, 3);
    ell(Br, hx, mouth + ry * 0.12, hw * 1.55, ry * 1.35, ok, 0.15, PI - 0.15);
    ell(Br, hx, mouth, hw, ry, ok);
    S_(c, Br, ink, lw * 1.15, ga);
    c.globalAlpha = ga;
    const In = new Path2D();
    hatch(
      In,
      hx - hw,
      mouth - ry,
      hx + hw,
      mouth + ry,
      Math.max(1.4, 1.7 * sc),
      PI / 2.3,
      ok,
      (x, y) => ((x - hx) / hw) ** 2 + ((y - mouth) / (ry * 0.9)) ** 2 < 1,
    );
    S_(c, In, ink, lw * 0.6, ga);
    c.globalAlpha = ga;
    // the wand lying beside it, white tips
    const wa = -0.32,
      wl = U * 1.0,
      w0 = [hx - hw * 2.9, hb + ry * 0.4],
      w1 = [w0[0] + Math.cos(wa) * wl, w0[1] + Math.sin(wa) * wl],
      nx = -Math.sin(wa) * U * 0.025,
      ny = Math.cos(wa) * U * 0.025;
    const wq = [
      [w0[0] + nx, w0[1] + ny],
      [w1[0] + nx, w1[1] + ny],
      [w1[0] - nx, w1[1] - ny],
      [w0[0] - nx, w0[1] - ny],
    ];
    fillPoly(c, wq, ink, 1);
    for (const t of [0, 0.86]) {
      const A = lerp(w0, w1, t),
        B = lerp(w0, w1, t + 0.14);
      fillPoly(
        c,
        [
          [A[0] + nx, A[1] + ny],
          [B[0] + nx, B[1] + ny],
          [B[0] - nx, B[1] - ny],
          [A[0] - nx, A[1] - ny],
        ],
        O.halo,
        1,
      );
    }
    const Wo = new Path2D();
    poly(Wo, wq, ok, 3);
    S_(c, Wo, ink, lw * 0.8, ga);
    c.globalAlpha = ga;
    // the five solids rising out of it in a spiral, each turning
    const rise = sm(a * 1.25),
      top = Math.max(22, cy - S * 1.15);
    const pathP = (t) => [
      hx + Math.sin(t * PI * 1.2 + 0.4) * U * 0.75 * t - U * 0.25 * t,
      mouth - ry - (mouth - ry - top) * t,
    ];
    const Tr = [];
    for (let k = 0; k < 40; k++) {
      const [x, y] = pathP((k / 40) * rise);
      Tr.push([x + Math.sin(k * 2.3) * U * 0.05, y, (0.5 + R(k, 5)) * sc * (0.6 + 0.4 * Math.sin(p * 3 + k))]);
    }
    c.globalAlpha = ga * 0.8;
    dots(c, Tr, acc, ok);
    c.globalAlpha = ga;
    for (let k = 0; k < 5; k++) {
      const t = ((k + 1) / 5.4) * rise;
      if (t < 0.05) continue;
      const [x, y] = pathP(t),
        r = U * (0.15 + 0.035 * k) * sm(rise * 5 - k * 0.8);
      if (r < 2) continue;
      solid(c, O, k, x, y, r, p * (0.6 + k * 0.12) + k, 0.5 + 0.3 * Math.sin(p * 0.7 + k), lw, ga);
    }
    // mankind watching: a row of heads and shoulders, seen from behind, at the foot
    const ay = Math.min(h - 14, cy + S * 1.22),
      Au = new Path2D(),
      hs = U * 0.11,
      ax0 = Math.max(w * 0.42, xr - U * 3.2);
    for (let x = ax0, k = 0; x < xr + hs; x += hs * 2.3, k++) {
      const sx = x + R(k, 7) * hs * 0.5,
        sy = ay - R(k, 8) * hs * 0.3,
        q = [];
      for (let i = 0; i <= 12; i++) {
        const an = PI + (i / 12) * PI;
        q.push([sx + Math.cos(an) * hs * 1.1, sy + Math.sin(an) * hs * 0.55]);
      }
      const hd = [];
      for (let i = 0; i <= 16; i++) {
        const an = (i / 16) * TAU;
        hd.push([sx + Math.cos(an) * hs * 0.5, sy - hs * 0.95 + Math.sin(an) * hs * 0.6]);
      }
      const body = [...q, [sx + hs * 1.1, ay + hs], [sx - hs * 1.1, ay + hs]];
      fillPoly(c, body, paper, 0.95);
      fillPoly(c, hd, paper, 0.95);
      ln(Au, q, ok, 3);
      ln(Au, hd, ok, 3);
      hatch(
        Au,
        sx - hs * 1.1,
        sy - hs * 1.6,
        sx + hs * 1.1,
        ay + hs,
        Math.max(1.6, 2 * sc),
        PI / 4,
        ok,
        (xx, yy) => pip(hd, xx, yy) || pip(body, xx, yy),
      );
    }
    S_(c, Au, ink2, lw * 0.6, ga);
    c.globalAlpha = 1;
  }

  K.register('mountaindew', { id: 'fridge', label: 'Empty Fridge', draw: fridge });
  K.register('mountaindew', { id: 'margins', label: 'Her Margins', draw: margins });
  K.register('mountaindew', { id: 'boxes', label: 'Sheet & Boxes', draw: boxes });
  K.register('thosedying', { id: 'hand', label: 'Amputated Hand', draw: amputee });
  K.register('thosedying', { id: 'wisp', label: 'Ignis Fatuus', draw: wisp });
  K.register('donotgogentle', { id: 'villanelle', label: 'Two Refrains', draw: villanelle });
  K.register('donotgogentle', { id: 'fourmen', label: 'Four Men', draw: fourmen });
  K.register('donotgogentle', { id: 'height', label: 'Sad Height', draw: height });
  K.register('witchcraft', { id: 'circle', label: 'Compass Circle', draw: compassCircle });
  K.register('witchcraft', { id: 'hat', label: "Magician's Hat", draw: hat });
})();
