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
    if (r < 0.8 || al <= 0) return;
    const g = c.globalAlpha,
      steps = Math.min(18, Math.max(n * 2, 10)),
      peak = 1 - Math.pow(1 - cl(al, 0, 0.45), Math.max(1, n)),
      sa = 1 - Math.pow(1 - peak, 1 / steps);
    c.fillStyle = col;
    for (let k = steps; k > 0; k--) {
      const u = k / steps,
        rr = r * (0.15 + 0.85 * Math.pow(u, 0.85));
      if (!ok(x, y, rr * 0.25)) continue;
      c.globalAlpha = g * sa * (0.65 + 0.35 * (1 - u));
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
  function bottle(c, O, x, by, bh, lw, glowOn, p = 0) {
    const { ok, ink, ink2, acc, acc2, paper } = O,
      bw = bh * 0.165,
      top = by - bh,
      L = (t) => by - bh * t,
      g0 = c.globalAlpha;
    if (glowOn) glow(c, x, by - bh * 0.46, bh * 0.68, acc, ok, 0.085, 8);
    // subtle cast shadow ellipse beneath the bottle base
    const sg = c.globalAlpha;
    c.globalAlpha = sg * 0.42;
    fillPoly(
      c,
      Array.from({ length: 18 }, (_, k) => {
        const an = (k / 18) * TAU;
        return [x + Math.cos(an) * bw * 1.18, by + 0.5 + Math.sin(an) * bw * 0.22];
      }),
      paper,
      1,
    );
    c.globalAlpha = sg;
    const sideL = [],
      sideR = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      sideL.push([x - botR(t) * bw, L(t)]);
      sideR.push([x + botR(t) * bw, L(t)]);
    }
    fillPoly(c, [...sideL, ...[...sideR].reverse()], paper, 0.96);
    // the soda inside: accent wash, meniscus, subtle vertical flutes and drifting fizz
    const lv = 0.78,
      menR = botR(lv) * bw * 0.89,
      menRy = Math.max(1.2, menR * 0.2),
      Q = [];
    for (let i = 0; i <= 30; i++) {
      const t = (i / 30) * lv;
      Q.push([x - botR(t) * bw * 0.89, L(t)]);
    }
    for (let i = 30; i >= 0; i--) {
      const t = (i / 30) * lv;
      Q.push([x + botR(t) * bw * 0.89, L(t)]);
    }
    fillPoly(c, Q, acc, 0.36);
    // meniscus top sheen
    fillPoly(
      c,
      Array.from({ length: 18 }, (_, k) => {
        const an = (k / 18) * TAU;
        return [x + Math.cos(an) * menR, L(lv) + Math.sin(an) * menRy];
      }),
      acc,
      0.28,
    );
    const lb0 = L(0.3),
      lb1 = L(0.49),
      curve = Math.max(1.2, bw * 0.14);
    const F = new Path2D();
    for (let i = 1; i < 9; i++) {
      const u = Math.sin(((-1 + i / 4.5) * PI) / 2);
      trace(
        F,
        18,
        (t) => {
          const tt = 0.05 + t * (lv - 0.07),
            yy = L(tt);
          return [x + u * botR(tt) * bw * 0.84, yy];
        },
        (xx, yy, r) => ok(xx, yy, r) && (yy < lb1 - 0.5 || yy > lb0 + 0.5),
        0,
      );
    }
    ell(F, x, L(lv), menR, menRy, ok);
    S_(c, F, acc, lw * 0.55, g0 * 0.92);
    // tiny rising fizz bubbles drifting smoothly with scroll
    const bz = [];
    for (let k = 0; k < 7; k++) {
      const u = (((R(k, 17) + p * (0.28 + 0.18 * R(k, 18))) % 1) + 1) % 1;
      const tt = 0.51 + u * (lv - 0.54);
      const bx2 = x + (R(k, 19) - 0.5) * botR(tt) * bw * 1.25;
      bz.push([bx2, L(tt), (0.6 + 0.7 * R(k, 20)) * (lw * 0.7)]);
    }
    c.globalAlpha = g0 * 0.85;
    dots(c, bz, ink, ok);
    c.globalAlpha = g0;
    // curved wrap label band with its tiny size mark
    const lbPts = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16,
        ang = PI - u * PI;
      lbPts.push([x + Math.cos(ang) * botR(0.49) * bw * 0.97, lb1 + Math.sin(ang) * curve * 0.65]);
    }
    for (let i = 16; i >= 0; i--) {
      const u = i / 16,
        ang = PI - u * PI;
      lbPts.push([x + Math.cos(ang) * botR(0.3) * bw * 0.97, lb0 + Math.sin(ang) * curve * 0.75]);
    }
    fillPoly(c, lbPts, paper, 1);
    const Lb = new Path2D();
    trace(
      Lb,
      16,
      (u) => {
        const ang = PI - u * PI;
        return [x + Math.cos(ang) * botR(0.49) * bw * 0.97, lb1 + Math.sin(ang) * curve * 0.65];
      },
      ok,
      0,
    );
    trace(
      Lb,
      16,
      (u) => {
        const ang = PI - u * PI;
        return [x + Math.cos(ang) * botR(0.3) * bw * 0.97, lb0 + Math.sin(ang) * curve * 0.75];
      },
      ok,
      0,
    );
    // subtle label accent sub-band rules
    trace(
      Lb,
      14,
      (u) => {
        const ang = PI - u * PI;
        return [x + Math.cos(ang) * botR(0.46) * bw * 0.93, lb1 + (lb0 - lb1) * 0.14 + Math.sin(ang) * curve * 0.62];
      },
      ok,
      0,
    );
    trace(
      Lb,
      14,
      (u) => {
        const ang = PI - u * PI;
        return [x + Math.cos(ang) * botR(0.33) * bw * 0.93, lb0 - (lb0 - lb1) * 0.14 + Math.sin(ang) * curve * 0.68];
      },
      ok,
      0,
    );
    S_(c, Lb, acc, lw * 0.9, g0);
    // outer glass contour, neck collar ring, base ellipse
    const P = new Path2D();
    ln(P, sideL, ok, 3);
    ln(P, sideR, ok, 3);
    ell(P, x, by, bw * 0.86, bw * 0.2, ok, 0, PI);
    // neck molding ring beneath cap
    ell(P, x, L(0.895), bw * 0.42, bw * 0.09, ok, 0, PI);
    ell(P, x, L(0.92), bw * 0.37, bw * 0.08, ok, 0, PI);
    // screw cap elliptical crown
    ell(P, x, top + 0.5, bw * 0.37, bw * 0.09, ok);
    S_(c, P, ink, lw * 1.15, g0);
    // cap fill & vertical knurling
    const Cp = new Path2D();
    for (let k = -3; k <= 3; k++) {
      const u = Math.sin((k / 3.4) * (PI / 2));
      seg(Cp, x + u * bw * 0.34, top + bw * 0.06 + 0.5, x + u * bw * 0.34, L(0.925), ok, 0, 3);
    }
    S_(c, Cp, ink2, lw * 0.5, g0 * 0.95);
    const fs = Math.min((lb0 - lb1) * 0.55, bw * 0.6);
    if (fs >= 4.5 && ok(x, (lb0 + lb1) / 2, fs)) {
      c.font = `bold ${fs}px ${K.MONO}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = ink;
      c.fillText('20 OZ', x, (lb0 + lb1) / 2 + curve * 0.62);
    }
    // dual specular glass highlights (left warm ink, right faint cool cyan rim)
    const Hh = new Path2D();
    trace(Hh, 12, (t) => [x - botR(0.54 + t * 0.19) * bw * 0.64, L(0.54 + t * 0.19)], ok, 0);
    trace(Hh, 12, (t) => [x - botR(0.08 + t * 0.19) * bw * 0.62, L(0.08 + t * 0.19)], ok, 0);
    S_(c, Hh, ink, lw * 1.0, g0 * 0.72);
    const Hr = new Path2D();
    trace(Hr, 12, (t) => [x + botR(0.56 + t * 0.16) * bw * 0.76, L(0.56 + t * 0.16)], ok, 0);
    trace(Hr, 10, (t) => [x + botR(0.1 + t * 0.15) * bw * 0.74, L(0.1 + t * 0.15)], ok, 0);
    S_(c, Hr, acc2, lw * 0.65, g0 * 0.75);
    c.globalAlpha = g0;
  }
  function fridge(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, acc2, paper, sc, cy } = O;
    if (a < 0.01) return;
    const { U, lw, xr, tTop, d, ga } = base(O);
    const topY = Math.max(24 + S * 0.05, cy - S * 1.5),
      botY = tTop - 7 * sc,
      Fh = botY - topY,
      Fw = Fh * 0.56,
      sd = Fw * 0.15,
      fx1 = xr - sd - Fh * 0.05 + d * U * 0.06,
      fx0 = fx1 - Fw,
      mTop = topY + Fh * 0.285,
      rc = Fw * 0.075,
      plinthH = Math.max(4, Fh * 0.045),
      cabBot = botY - plinthH;
    const s = sm(a * 1.3) * (0.94 + 0.06 * Math.sin(p * 1.7)),
      Dw = Fw * 0.68 * s;
    c.globalAlpha = ga;
    // soft light pool spilling out from the open door onto the dark ground
    const lx = fx0 + Fw * 0.44,
      lcy = (mTop + cabBot) / 2;
    glow(c, lx, lcy, Fh * 0.68 * s, acc, ok, 0.036, 9);
    glow(c, fx0 - Dw * 0.18, lcy + Fh * 0.06, Fh * 0.48 * s, acc2, ok, 0.025, 8);
    // crisp etched light-spill rays radiating out to the left & above the open doorway
    const Ry = new Path2D();
    for (let k = 0; k < 15; k++) {
      const an = PI * 0.72 + (k / 14) * PI * 0.74,
        r0 = Fh * 0.34,
        r1 = Fh * (0.58 + 0.18 * R(k, 5) + 0.03 * Math.sin(p * 1.5 + k)) * s;
      seg(
        Ry,
        lx + Math.cos(an) * r0,
        lcy + Math.sin(an) * r0,
        lx + Math.cos(an) * r1,
        lcy + Math.sin(an) * r1,
        (x, y, r) => ok(x, y, r) && y < botY + 6 && (x < fx0 - Dw - 1 || y < mTop - Fh * 0.055),
        0,
        4,
      );
    }
    S_(c, Ry, acc2, lw * 0.55, ga * 0.48);
    // grounded floor shadow line beneath the fridge feet
    const Fl = new Path2D();
    seg(Fl, fx0 - Fw * 0.08, botY + 2 * sc, fx1 + sd + Fw * 0.1, botY + 2 * sc, ok, 0, 5);
    S_(c, Fl, ink2, lw * 0.6, ga * 0.45);
    c.globalAlpha = ga;
    // cabinet body knock-out (rounded top-right silhouette + recessed base)
    const sdX = sd,
      sdY = sd * 0.68;
    const bodyFill = [
      [fx0, topY + rc],
      [fx0 + rc * 0.35, topY + rc * 0.2],
      [fx0 + rc, topY],
      [fx0 + sdX, topY - sdY],
      [fx1 + sdX - rc * 0.4, topY - sdY],
      [fx1 + sdX, topY - sdY + rc * 0.45],
      [fx1 + sdX, cabBot - sdY],
      [fx1, cabBot],
      [fx0, cabBot],
    ];
    fillPoly(c, bodyFill, paper, 0.98);
    // leveling feet & recessed kickplate plinth
    const footW = Fw * 0.09,
      fL = fx0 + Fw * 0.08,
      fR = fx1 - Fw * 0.17;
    fillPoly(
      c,
      [
        [fx0 + Fw * 0.03, cabBot],
        [fx1 - Fw * 0.02, cabBot],
        [fx1 + sdX * 0.72, cabBot - sdY * 0.72],
        [fx1 + sdX * 0.72, botY - sdY * 0.72 - 1],
        [fx1 - Fw * 0.02, botY - 1],
        [fx0 + Fw * 0.03, botY - 1],
      ],
      paper,
      0.98,
    );
    const Pt = new Path2D();
    ln(
      Pt,
      [
        [fx0 + Fw * 0.03, cabBot],
        [fx0 + Fw * 0.03, botY - 1.2 * sc],
        [fx1 - Fw * 0.02, botY - 1.2 * sc],
        [fx1 - Fw * 0.02, cabBot],
      ],
      ok,
      3,
    );
    ln(
      Pt,
      [
        [fx1 - Fw * 0.02, botY - 1.2 * sc],
        [fx1 + sdX * 0.72, botY - sdY * 0.72 - 1],
        [fx1 + sdX * 0.72, cabBot - sdY * 0.72],
      ],
      ok,
      3,
    );
    // kickplate louver vents
    for (let k = 0; k < 3; k++) {
      const vy = cabBot + plinthH * (0.28 + k * 0.22);
      seg(Pt, fx0 + Fw * 0.2, vy, fx1 - Fw * 0.2, vy, ok, 0, 4);
    }
    // stubby leveling feet
    for (const fx of [fL, fR]) {
      ln(
        Pt,
        [
          [fx, botY - 1.2 * sc],
          [fx + footW * 0.12, botY + 1.4 * sc],
          [fx + footW * 0.88, botY + 1.4 * sc],
          [fx + footW, botY - 1.2 * sc],
        ],
        ok,
        2,
      );
    }
    S_(c, Pt, ink2, lw * 0.75, ga);
    // outer cabinet silhouette & rounded top corner perspective
    const B = new Path2D();
    rrect(B, fx0, topY, fx1, cabBot, rc, ok);
    // top plane receding back
    ln(
      B,
      [
        [fx0 + rc * 0.48, topY + rc * 0.1],
        [fx0 + sdX + rc * 0.28, topY - sdY],
        [fx1 + sdX - rc * 0.45, topY - sdY],
      ],
      ok,
      4,
    );
    // rounded back-right top shoulder
    ell(B, fx1 + sdX - rc * 0.45, topY - sdY + rc * 0.45, rc * 0.45, rc * 0.45, ok, -PI / 2, 0);
    // right side panel receding back
    ln(
      B,
      [
        [fx1 + sdX, topY - sdY + rc * 0.45],
        [fx1 + sdX, cabBot - sdY],
        [fx1, cabBot],
      ],
      ok,
      4,
    );
    ln(
      B,
      [
        [fx1 - rc * 0.25, topY + rc * 0.25],
        [fx1 + sdX - rc * 0.22, topY - sdY + rc * 0.18],
      ],
      ok,
      3,
    );
    // horizontal chrome mullion divider between freezer & main compartment
    ln(
      B,
      [
        [fx0, mTop],
        [fx1, mTop],
      ],
      ok,
      4,
    );
    ln(
      B,
      [
        [fx0 + 1, mTop - Math.max(2, Fh * 0.012)],
        [fx1 - 1, mTop - Math.max(2, Fh * 0.012)],
      ],
      ok,
      4,
    );
    S_(c, B, ink, lw * 1.25, ga);
    // freezer door subtle embossed inset molding & sculpted vintage chrome pull handle
    const Fm = new Path2D();
    const fPad = Fw * 0.055;
    rrect(Fm, fx0 + fPad, topY + fPad * 0.85, fx1 - fPad, mTop - Fh * 0.028, rc * 0.52, ok);
    // chrome pull handle with curved mounting brackets
    const hx = fx0 + Fw * 0.14,
      hy0 = topY + Fh * 0.07,
      hy1 = mTop - Fh * 0.068,
      hw = Math.max(3.5, Fw * 0.045);
    ln(
      Fm,
      [
        [hx, hy0],
        [hx + hw, hy0],
        [hx + hw, hy1],
        [hx, hy1],
        [hx, hy0],
      ],
      ok,
      3,
    );
    // handle mounting shadow notches
    seg(Fm, hx - 1, hy0 + hw * 0.7, hx + hw + 1, hy0 + hw * 0.7, ok, 0, 3);
    seg(Fm, hx - 1, hy1 - hw * 0.7, hx + hw + 1, hy1 - hw * 0.7, ok, 0, 3);
    // handle highlight spine
    seg(Fm, hx + hw * 0.34, hy0 + hw * 0.9, hx + hw * 0.34, hy1 - hw * 0.9, ok, 0, 3);
    S_(c, Fm, ink, lw * 0.85, ga);
    // freezer sheen hatching & right-side etched cross-hatching for solid 3D form
    const sidePoly = [
      [fx1, topY + rc * 0.6],
      [fx1 + sdX, topY - sdY + rc * 0.45],
      [fx1 + sdX, cabBot - sdY],
      [fx1, cabBot],
    ];
    const Hs = new Path2D();
    // primary vertical shading denser near rear edge
    for (let k = 1; k < 10; k++) {
      const u = Math.pow(k / 10, 0.78),
        x = fx1 + sdX * u,
        yA = topY - sdY * u + rc * 0.45,
        yB = cabBot - sdY * u - 1;
      seg(Hs, x, yA, x, yB, ok, 0, 5);
    }
    // secondary diagonal cross-hatching toward the lower rear flank
    hatch(
      Hs,
      fx1 + sdX * 0.2,
      topY + Fh * 0.12,
      fx1 + sdX,
      cabBot,
      Math.max(4.5, 4.2 * sc),
      -0.65,
      ok,
      (x, y) => pip(sidePoly, x, y) && y > topY + Fh * 0.32 - (x - fx1) * 1.4,
    );
    // subtle diagonal sheen strokes on upper-right of freezer door
    const fzPoly = [
      [fx0 + fPad + 2, topY + fPad + 1],
      [fx1 - fPad - 2, topY + fPad + 1],
      [fx1 - fPad - 2, mTop - Fh * 0.036],
      [fx0 + fPad + 2, mTop - Fh * 0.036],
    ];
    hatch(
      Hs,
      fx0 + Fw * 0.52,
      topY + fPad,
      fx1 - fPad,
      mTop - Fh * 0.03,
      Math.max(4.2, 3.8 * sc),
      -0.72,
      ok,
      (x, y) => pip(fzPoly, x, y) && x - fx0 + (y - topY) * 0.65 > Fw * 0.66,
    );
    S_(c, Hs, ink2, lw * 0.5, ga * 0.85);
    // hinges along the left outer cabinet edge
    const Hg = new Path2D();
    for (const hyt of [topY + Fh * 0.04, mTop - Fh * 0.015, cabBot - Fh * 0.045]) {
      ln(
        Hg,
        [
          [fx0 - 2.5 * sc, hyt - 2.2 * sc],
          [fx0 + 1 * sc, hyt - 2.2 * sc],
          [fx0 + 1 * sc, hyt + 2.2 * sc],
          [fx0 - 2.5 * sc, hyt + 2.2 * sc],
          [fx0 - 2.5 * sc, hyt - 2.2 * sc],
        ],
        ok,
        2,
      );
    }
    S_(c, Hg, ink, lw * 0.85, ga);
    c.globalAlpha = ga;
    // interior: recessed liner gasket, perspective side walls, cool cyan frost wash
    const e = Fw * 0.06,
      i0 = [fx0 + e, mTop + e * 0.72],
      i1 = [fx1 - e, cabBot - e * 0.9],
      bk = Fw * 0.16,
      b0 = [i0[0] + bk, i0[1] + bk * 0.68],
      b1 = [i1[0] - bk * 0.58, i1[1] - bk * 0.68];
    const backPoly = [b0, [b1[0], b0[1]], b1, [b0[0], b1[1]]];
    // subtle cold cyan glow on the empty interior back wall
    fillPoly(c, backPoly, acc2, 0.055);
    // shaded interior left wall hatching
    const leftWall = [i0, b0, [b0[0], b1[1]], [i0[0], i1[1]]];
    const Iw = new Path2D();
    hatch(Iw, i0[0], i0[1], b0[0], i1[1], Math.max(4, 3.6 * sc), 0.12, ok, (x, y) => pip(leftWall, x, y));
    S_(c, Iw, acc2, lw * 0.42, ga * 0.48);
    const I = new Path2D();
    poly(I, [i0, [i1[0], i0[1]], i1, [i0[0], i1[1]]], ok, 4);
    poly(I, backPoly, ok, 4);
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
    S_(c, I, ink, lw * 0.85, ga);
    // recessed thermostat / cooling vent housing on back wall
    const vx0 = b0[0] + (b1[0] - b0[0]) * 0.25,
      vx1 = b1[0] - (b1[0] - b0[0]) * 0.25,
      vy0 = b0[1] + (b1[1] - b0[1]) * 0.08,
      vy1 = b0[1] + (b1[1] - b0[1]) * 0.2;
    const Vt = new Path2D();
    poly(Vt, [[vx0, vy0], [vx1, vy0], [vx1, vy1], [vx0, vy1]], ok, 3);
    for (let k = 1; k <= 3; k++) {
      const yy = vy0 + ((vy1 - vy0) * k) / 4;
      seg(Vt, vx0 + 2 * sc, yy, vx1 - 2 * sc, yy, ok, 0, 3);
    }
    S_(c, Vt, ink2, lw * 0.55, ga * 0.72);
    // two bare wire shelves with side mounting clips & recessed crisper drawer
    const ih = i1[1] - i0[1],
      Wr = new Path2D(),
      Sh = new Path2D(),
      shelfY = [];
    for (const f of [0.24, 0.68]) {
      const fy = i0[1] + ih * f,
        by2 = b0[1] + (b1[1] - b0[1]) * f,
        flx = i0[0] + (b0[0] - i0[0]) * 0.04,
        frx = i1[0] - (i1[0] - b1[0]) * 0.04;
      shelfY.push(fy);
      // bullnose front wire rail + back rail + subtle double front lip
      ln(
        Sh,
        [
          [flx, fy],
          [frx, fy],
        ],
        ok,
        3,
      );
      ln(
        Sh,
        [
          [flx, fy + 1.2 * sc],
          [frx, fy + 1.2 * sc],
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
      // side wire rails connecting front to back
      ln(Sh, [[flx, fy], [b0[0], by2]], ok, 3);
      ln(Sh, [[frx, fy], [b1[0], by2]], ok, 3);
      const n = Math.max(7, Math.round((frx - flx) / (4.4 * sc)));
      for (let k = 1; k < n; k++) {
        const u = k / n;
        seg(Wr, flx + (frx - flx) * u, fy, b0[0] + (b1[0] - b0[0]) * u, by2, ok, 0, 3);
      }
      // mid cross-wire for realistic rack stiffness
      const my2 = fy + (by2 - fy) * 0.48;
      seg(
        Wr,
        flx + (b0[0] - flx) * 0.48,
        my2,
        frx + (b1[0] - frx) * 0.48,
        my2,
        ok,
        0,
        3,
      );
    }
    // empty glass-topped crisper drawer box in perspective
    const cr0 = i0[1] + ih * 0.79,
      crB = b0[1] + (b1[1] - b0[1]) * 0.81,
      crBot = i1[1] - ih * 0.025,
      crW = i1[0] - i0[0],
      crPoly = [
        [i0[0] + e * 0.25, cr0 + 1.5 * sc],
        [i1[0] - e * 0.25, cr0 + 1.5 * sc],
        [i1[0] - e * 0.25, crBot],
        [i0[0] + e * 0.25, crBot],
      ];
    fillPoly(c, crPoly, acc2, 0.045);
    const Cr = new Path2D();
    // glass shelf cover top
    ln(Cr, [[i0[0], cr0], [i1[0], cr0]], ok, 3);
    ln(Cr, [[b0[0], crB], [b1[0], crB]], ok, 3);
    ln(Cr, [[i0[0], cr0], [b0[0], crB]], ok, 3);
    ln(Cr, [[i1[0], cr0], [b1[0], crB]], ok, 3);
    // drawer front face & curved recessed handle lip
    poly(Cr, crPoly, ok, 3);
    const hcx = (i0[0] + i1[0]) / 2;
    ln(
      Cr,
      [
        [hcx - crW * 0.16, cr0 + 4.5 * sc],
        [hcx + crW * 0.16, cr0 + 4.5 * sc],
      ],
      ok,
      3,
    );
    S_(c, Sh, ink, lw * 0.88, ga);
    S_(c, Wr, ink2, lw * 0.42, ga * 0.9);
    S_(c, Cr, ink, lw * 0.78, ga);
    // subtle diagonal hatch lines showing empty drawer depth
    const Ch = new Path2D();
    hatch(
      Ch,
      i0[0] + e * 0.3,
      cr0 + 2 * sc,
      i1[0] - e * 0.3,
      crBot,
      Math.max(4, 3.8 * sc),
      0.55,
      ok,
      (x, y) => pip(crPoly, x, y),
    );
    S_(c, Ch, ink2, lw * 0.38, ga * 0.5);
    c.globalAlpha = ga;
    // the bulb, lit warmly inside a small ceiling bezel
    const bx = (b0[0] + b1[0]) / 2,
      byb = b0[1] + e * 0.46,
      pulse = 0.88 + 0.12 * Math.sin(p * 2.4);
    glow(c, bx, byb, e * 2.1 * pulse, acc, ok, 0.1, 7);
    const Bl = new Path2D();
    ell(Bl, bx, byb - e * 0.18, e * 0.52, e * 0.24, ok, PI, TAU);
    S_(c, Bl, ink2, lw * 0.7, ga);
    dots(c, [[bx, byb, Math.max(1.2, e * 0.34)]], acc, ok);
    dots(c, [[bx, byb, Math.max(0.6, e * 0.14)]], ink, ok);
    // the one thing in it: a single twenty-ounce bottle on the middle shelf
    const bh = ih * 0.42 * sm(a * 1.5 - 0.2);
    if (bh > 2) bottle(c, O, (i0[0] + i1[0]) / 2 + Fw * 0.04, shelfY[1] - 0.5, bh, lw, 1, p);
    c.globalAlpha = ga;
    // open door: thick outer bevel return, liner gasket, three sculpted 3D door bins
    if (Dw > 2) {
      const hT = [fx0, mTop],
        oT = [fx0 - Dw, mTop - Fh * 0.042 * s],
        oB = [fx0 - Dw, cabBot + Fh * 0.042 * s],
        hB = [fx0, cabBot],
        th = Math.max(3, Fw * 0.045 * s),
        oT2 = [oT[0] - th, oT[1] + th * 0.12],
        oB2 = [oB[0] - th, oB[1] - th * 0.12];
      // knock-out for door face + side thickness
      fillPoly(c, [hT, oT, oT2, oB2, oB, hB], paper, 0.98);
      const D = new Path2D();
      poly(D, [hT, oT, oB, hB], ok, 4);
      // door outer thickness bevel
      ln(D, [oT, oT2, oB2, oB], ok, 3);
      const in0 = lerp(hT, oT, 0.09),
        in1 = lerp(hB, oB, 0.09),
        in2 = lerp(hT, oT, 0.91),
        in3 = lerp(hB, oB, 0.91);
      // molded inner door liner gasket
      poly(D, [lerp(in0, in1, 0.03), lerp(in2, in3, 0.03), lerp(in2, in3, 0.97), lerp(in0, in1, 0.97)], ok, 4);
      S_(c, D, ink, lw * 1.15, ga);
      // subtle shading hatch on door outer bevel edge
      const Dh = new Path2D();
      for (let k = 1; k < 5; k++) {
        const u = k / 5;
        seg(Dh, ...lerp(oT, oB, u), ...lerp(oT2, oB2, u), ok, 0, 3);
      }
      S_(c, Dh, ink2, lw * 0.45, ga * 0.8);
      // three sculpted 3D door bins (slanted bottoms, front guard rail bars, inner shadows)
      const Bn = new Path2D(),
        Brail = new Path2D();
      for (const f of [0.25, 0.54, 0.84]) {
        const A = lerp(in0, in1, f),
          Bq = lerp(in2, in3, f),
          Atop = lerp(in0, in1, f - 0.09),
          Btop = lerp(in2, in3, f - 0.09),
          Aback = lerp(in0, in1, f - 0.035),
          Bback = lerp(in2, in3, f - 0.035);
        // bin floor & back ledge
        fillPoly(c, [A, Bq, Bback, Aback], acc2, 0.05);
        ln(Bn, [A, Bq], ok, 3);
        ln(Bn, [Aback, Bback], ok, 3);
        ln(Bn, [A, Atop], ok, 3);
        ln(Bn, [Bq, Btop], ok, 3);
        // front retaining rail bar + center strut
        ln(Brail, [Atop, Btop], ok, 3);
        seg(Brail, ...lerp(A, Bq, 0.5), ...lerp(Atop, Btop, 0.5), ok, 0, 3);
        // subtle angled inner hatch inside each empty bin
        for (let k = 1; k <= 5; k++) {
          const u = k / 6;
          seg(Bn, ...lerp(A, Bq, u), ...lerp(Aback, Bback, u), ok, 0, 3);
        }
      }
      S_(c, Bn, ink2, lw * 0.52, ga * 0.85);
      S_(c, Brail, ink, lw * 0.8, ga * 0.95);
      // graceful drifting cold vapor wisps spilling out the bottom doorway threshold
      const Vp = new Path2D();
      for (let k = 0; k < 3; k++) {
        const phase = p * 1.15 + k * 2.1,
          vxStart = fx0 - Dw * (0.1 + k * 0.22),
          vyStart = botY - Fh * (0.04 + k * 0.07);
        trace(
          Vp,
          20,
          (t) => [
            vxStart - t * Fw * (0.28 + 0.14 * k) + Math.sin(t * 4.2 + phase) * 3.5 * sc,
            vyStart + t * Fh * 0.08 + Math.cos(t * 3 + phase) * 1.8 * sc,
          ],
          ok,
          0,
        );
      }
      S_(c, Vp, acc2, lw * 0.6, ga * 0.45 * s);
      c.globalAlpha = ga;
    }
    // and her last dime, resting flat on top of the fridge with cast shadow and milled rim
    const dx = fx0 + Fw * 0.64,
      dy = topY - sdY * 0.48,
      dr = Math.max(2.8, Fw * 0.078),
      dga = ga * sm(a * 2 - 0.6);
    c.globalAlpha = dga;
    // tiny shadow underneath the dime
    fillPoly(
      c,
      Array.from({ length: 16 }, (_, k) => [
        dx + dr * 0.18 + Math.cos((k / 16) * TAU) * dr * 1.05,
        dy + dr * 0.22 + Math.sin((k / 16) * TAU) * dr * 0.36,
      ]),
      paper,
      0.8,
    );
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
    ell(Dm, dx, dy + dr * 0.18, dr, dr * 0.38, ok, 0, PI);
    ell(Dm, dx, dy, dr * 0.68, dr * 0.24, ok);
    // milled reeding ticks along the front rim
    for (let k = -4; k <= 4; k++) {
      const an = PI * 0.5 + k * 0.28;
      seg(
        Dm,
        dx + Math.cos(an) * dr,
        dy + Math.sin(an) * dr * 0.38,
        dx + Math.cos(an) * dr,
        dy + Math.sin(an) * dr * 0.38 + dr * 0.18,
        ok,
        0,
        2,
      );
    }
    S_(c, Dm, ink, lw * 0.85, dga);
    glow(c, dx + dr * 0.85, dy - dr * 1.05, dr * 2.1, acc, ok, 0.06, 5);
    spark(c, dx + dr * 0.9, dy - dr * 1.05, dr * 0.95 * (0.62 + 0.38 * Math.sin(p * 3.3)), acc, ok);
    c.globalAlpha = 1;
  }

  /* =====================================================================
   THOSE - DYING THEN (Dickinson, Fr 1551)
   ===================================================================== */
  function cloudBank(c, O, x, y, cw, ch, seed, lw, ga) {
    const { ok, ink, ink2, acc2, paper } = O;
    const nb = 9,
      B = [];
    for (let i = 0; i < nb; i++) {
      const u = -1 + (2 * (i + 0.5)) / nb,
        dome = Math.pow(Math.max(0, 1 - u * u), 0.72);
      B.push([
        x + u * cw * 0.45,
        y - ch * 0.58 * dome + ch * 0.1,
        ch * (0.24 + 0.34 * dome + 0.11 * R(seed, i)),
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
    const xl = B[0][0] - B[0][2] * 0.94,
      xe = B[nb - 1][0] + B[nb - 1][2] * 0.94,
      baseY = y + ch * 0.3,
      top = [],
      bot = [];
    for (let X = xl; X <= xe; X += 2) top.push([X, Math.min(env(X), baseY - ch * 0.04)]);
    // scalloped billowing underside puffs instead of a flat ruler edge
    const nbBot = 7;
    for (let i = 0; i <= 48; i++) {
      const u = 1 - i / 48,
        X = xl + (xe - xl) * u,
        scallop = Math.abs(Math.sin(u * PI * nbBot)) * ch * (0.08 + 0.05 * Math.sin(u * PI)),
        arch = Math.sin(u * PI) * ch * 0.09;
      bot.push([X, baseY + scallop - arch * 0.35 + ch * 0.02]);
    }
    const outline = [...top, ...bot];
    fillPoly(c, outline, paper, 0.98);
    // luminous cyan silver-lining rim arcs along the top crown
    const Rim = new Path2D();
    for (let i = 1; i < nb - 1; i++) {
      if (R(seed + 4, i) < 0.25) continue;
      const [bx, by, r] = B[i];
      ell(Rim, bx, by + lw * 0.9, r * 0.95, r * 0.95, ok, PI * 1.18, PI * 1.82);
    }
    S_(c, Rim, acc2, lw * 0.85, ga * 0.72);
    const P = new Path2D();
    ln(P, top, ok, 3);
    ln(P, bot, ok, 3);
    S_(c, P, ink, lw * 1.15, ga);
    // nested baroque contour form lines & billowing inner lobe creases
    const In = new Path2D(),
      ins = (X, Y, r) => ok(X, Y, r) && pip(outline, X, Y);
    for (let i = 1; i < nb - 1; i++) {
      const [bx, by, r] = B[i];
      ell(In, bx, by + r * 0.14, r * 0.78, r * 0.74, ins, PI * 1.12, PI * 1.88);
      if (i % 2 === 1) ell(In, bx, by + r * 0.32, r * 0.56, r * 0.5, ins, PI * 1.18, PI * 1.8);
    }
    // lower overlapping belly puffs
    for (let i = 0; i < nb - 1; i++) {
      const [bx, by, r] = B[i],
        [bx2, by2, r2] = B[i + 1],
        mx = (bx + bx2) / 2,
        my = Math.max(by, by2) + r * 0.42,
        rr = (r + r2) * 0.3;
      ell(In, mx, my, rr, rr * 0.72, ins, PI * 1.08, PI * 1.9);
    }
    S_(c, In, ink2, lw * 0.65, ga * 0.88);
    // coherent curved belly cross-hatching concentrated in the shadowed lower recess
    const H = new Path2D();
    for (let k = 0; k < 10; k++) {
      const v = k / 9,
        yy = baseY + ch * 0.08 - v * ch * 0.34,
        stepW = Math.max(3, 4 * O.sc);
      trace(
        H,
        36,
        (t) => {
          const X = xl + (xe - xl) * t,
            curveY = yy + Math.sin(t * PI * 3 + seed * 0.7) * ch * 0.03;
          return [X, curveY];
        },
        (X, Y, r) => {
          const u = (X - xl) / Math.max(1, xe - xl);
          return ins(X, Y, r) && v < 0.72 - 0.35 * Math.abs(u - 0.46) && R(k, (X / stepW) | 0) > 0.1;
        },
        0,
      );
    }
    hatch(
      H,
      x - cw * 0.42,
      y + ch * 0.02,
      x + cw * 0.42,
      baseY + ch * 0.14,
      Math.max(4.6, 4.4 * O.sc),
      0.55,
      ins,
      (X, Y) => Y > baseY - ch * 0.1 + Math.abs(X - x) * 0.12,
    );
    S_(c, H, ink2, lw * 0.45, ga * 0.72);
    c.globalAlpha = ga;
    return outline;
  }
  function handOf(L) {
    // classical right hand in blessing (manus benedictionis), local frame: u along arm, v across
    const q = [],
      add = (u, v) => q.push(L(u, v));
    // wrist and gracefully widening heel of palm
    add(0, -0.32);
    add(0.24, -0.35);
    add(0.5, -0.39);
    // index finger: slightly tapered, subtle knuckle poise, rounded tip
    add(0.64, -0.38);
    add(0.95, -0.37);
    add(1.26, -0.35);
    add(1.42, -0.32);
    for (let k = 0; k <= 6; k++) {
      const an = -PI / 2 + (k / 6) * PI;
      add(1.42 + Math.cos(an) * 0.085, -0.24 + Math.sin(an) * 0.085);
    }
    add(1.22, -0.17);
    add(0.92, -0.16);
    add(0.64, -0.16);
    // middle finger: longest, slender classical arc
    add(0.96, -0.14);
    add(1.3, -0.11);
    add(1.49, -0.08);
    for (let k = 0; k <= 6; k++) {
      const an = -PI / 2 + (k / 6) * PI;
      add(1.49 + Math.cos(an) * 0.085, -0.0 + Math.sin(an) * 0.085);
    }
    add(1.24, 0.075);
    add(0.94, 0.08);
    add(0.66, 0.085);
    // curled ring finger overlapping palm
    for (let k = 0; k <= 6; k++) {
      const an = -PI * 0.55 + (k / 6) * PI * 1.05;
      add(0.76 + Math.cos(an) * 0.14, 0.17 + Math.sin(an) * 0.085);
    }
    // curled pinky finger tucked gracefully inward
    for (let k = 0; k <= 6; k++) {
      const an = -PI * 0.5 + (k / 6) * PI * 1.02;
      add(0.68 + Math.cos(an) * 0.12, 0.31 + Math.sin(an) * 0.075);
    }
    // curved hypothenar edge back to wrist
    add(0.46, 0.39);
    add(0.22, 0.36);
    add(0, 0.32);
    // expressive poised thumb tucked gently inward
    const thumb = [
      L(0.14, -0.32),
      L(0.32, -0.5),
      L(0.54, -0.58),
      L(0.7, -0.55),
      L(0.75, -0.46),
      L(0.66, -0.41),
      L(0.48, -0.4),
      L(0.34, -0.35),
    ];
    // subtle knuckle & fold crease echoes inside the ghost hand
    const creases = [
      [L(0.56, -0.3), L(0.58, 0.25)],
      [L(0.98, -0.35), L(0.98, -0.18)],
      [L(1.03, -0.13), L(1.03, 0.06)],
      [L(0.26, -0.26), L(0.48, -0.02)],
    ];
    return { palm: q, thumb, creases };
  }
  function amputee(c, O) {
    const { w, h, S, p, a, ok, ink, ink2, acc, acc2, paper, sc, cy } = O;
    if (a < 0.01) return;
    const { U, lw, xr, d, ga } = base(O);
    c.globalAlpha = ga;
    const cx = xr - U * 0.85 + d * U * 0.08,
      cyy = Math.max(28 + U * 0.35, cy - S * 0.92) - (1 - sm(a)) * S * 0.2,
      cw = U * 2.15,
      ch = U * 0.64;
    // ambient heavenly cyan halo behind the cloud bank
    glow(c, cx, cyy - ch * 0.04, U * 1.15 * sm(a * 1.2), acc2, ok, 0.028, 10);
    // the baroque broken gloria radiating above and below the cloud, with silent gaps
    const Gp = new Path2D(),
      Gs = new Path2D();
    for (let i = 0; i < 48; i++) {
      if (R(i, 61) < 0.28) continue;
      const an = (i / 48) * TAU + p * 0.025,
        isMain = i % 3 === 0,
        r0 = U * (isMain ? 0.56 : 0.64),
        r1 = U * (isMain ? 1.15 + 0.4 * R(i, 62) : 0.85 + 0.28 * R(i, 63)) * sm(a * 1.3),
        sx = Math.cos(an),
        sy = Math.sin(an) * 0.68;
      if (Math.abs(an - PI * 0.72) < 0.28) continue; // leave air around the sleeve
      seg(
        isMain ? Gp : Gs,
        cx + sx * r0,
        cyy + sy * r0,
        cx + sx * r1,
        cyy + sy * r1,
        ok,
        0,
        5,
      );
    }
    S_(c, Gp, acc2, lw * 0.62, ga * 0.55);
    S_(c, Gs, ink2, lw * 0.42, ga * 0.45);
    c.globalAlpha = ga;
    // the arm: classical draped bishop/robe sleeve emerging from inside the cloud recess
    const an = PI * 0.72 + Math.sin(p * 0.8) * 0.03,
      ux = Math.cos(an),
      uy = Math.sin(an),
      nx = -uy,
      ny = ux,
      s0 = [cx - cw * 0.08, cyy + ch * 0.04],
      AL = U * 0.86,
      aw = U * 0.125;
    const A = (u, v) => [s0[0] + ux * u * AL + nx * v * aw, s0[1] + uy * u * AL + ny * v * aw];
    // outer billowing robe sleeve + turned-back linen cuff
    const sleeve = [
      A(0, -1.45),
      A(0.28, -1.3),
      A(0.54, -1.38),
      A(0.68, -1.56),
      A(0.79, -1.36),
      A(0.79, -0.98),
      A(1, -1),
      A(1, 1),
      A(0.79, 0.98),
      A(0.78, 1.44),
      A(0.62, 1.62),
      A(0.45, 1.4),
      A(0.22, 1.32),
      A(0, 1.5),
    ];
    fillPoly(c, sleeve, paper, 0.98);
    // cylindrical shaded cross-hatching along the lower-right underside of the sleeve
    const Sh = new Path2D();
    hatch(
      Sh,
      s0[0] - AL * 1.1,
      s0[1] - AL * 0.2,
      s0[0] + AL * 0.6,
      s0[1] + AL * 1.2,
      Math.max(4, 3.8 * sc),
      an + PI * 0.42,
      ok,
      (x, y) => {
        if (!pip(sleeve, x, y)) return false;
        const proj = (x - s0[0]) * nx + (y - s0[1]) * ny;
        return proj < -aw * 0.15;
      },
    );
    S_(c, Sh, ink2, lw * 0.46, ga * 0.72);
    const Sv = new Path2D();
    ln(Sv, sleeve, ok, 3);
    // curved gravity-drooping drapery fold creases
    for (const [v0, v1, bend] of [
      [-0.85, -0.68, 0.16],
      [-0.35, -0.22, 0.18],
      [0.2, 0.34, 0.14],
      [0.72, 0.95, 0.22],
    ]) {
      trace(
        Sv,
        14,
        (t) => A(0.06 + t * 0.68, v0 + (v1 - v0) * t + bend * Math.sin(t * PI)),
        ok,
        0,
      );
    }
    // turned-back linen cuff rim & double stitched wrist hem
    ln(Sv, [A(0.79, -0.98), A(0.79, 0.98)], ok, 3);
    ln(Sv, [A(0.84, -0.98), A(0.84, 0.98)], ok, 3);
    S_(c, Sv, ink, lw * 1.1, ga);
    c.globalAlpha = ga;
    // the stump: broken classical marble cross-section with bevelled rim & fracture core
    const e0 = A(1, 0),
      er = aw,
      stump = [];
    for (let k = 0; k <= 28; k++) {
      const t = (k / 28) * TAU;
      stump.push([
        e0[0] + nx * Math.cos(t) * er + ux * Math.sin(t) * er * 0.38,
        e0[1] + ny * Math.cos(t) * er + uy * Math.sin(t) * er * 0.38,
      ]);
    }
    glow(c, e0[0], e0[1], er * 2.1, acc, ok, 0.065, 6);
    fillPoly(c, stump, paper, 1);
    const Hs = new Path2D();
    // primary pink chiselled hatching
    hatch(
      Hs,
      e0[0] - er * 1.2,
      e0[1] - er * 1.2,
      e0[0] + er * 1.2,
      e0[1] + er * 1.2,
      Math.max(1.8, 1.9 * sc),
      an + PI / 4,
      ok,
      (x, y) => pip(stump, x, y),
    );
    // darker cross-hatching on the lower half for carved volume
    hatch(
      Hs,
      e0[0] - er * 1.2,
      e0[1] - er * 1.2,
      e0[0] + er * 1.2,
      e0[1] + er * 1.2,
      Math.max(2.4, 2.6 * sc),
      an - PI / 4,
      ok,
      (x, y) => pip(stump, x, y) && (x - e0[0]) * nx + (y - e0[1]) * ny < er * 0.15,
    );
    S_(c, Hs, acc, lw * 0.65, ga);
    const St = new Path2D();
    ln(St, stump, ok, 2);
    // delicate inner bevel ring hinting at stone thickness
    trace(
      St,
      20,
      (t) => {
        const tt = t * TAU;
        return [
          e0[0] + nx * Math.cos(tt) * er * 0.42 + ux * Math.sin(tt) * er * 0.16,
          e0[1] + ny * Math.cos(tt) * er * 0.42 + uy * Math.sin(tt) * er * 0.16,
        ];
      },
      ok,
      0,
    );
    S_(c, St, ink, lw * 1.2, ga);
    // three tiny fractured stone chips suspended right below the clean cut
    const chips = [
      [e0[0] + ux * er * 0.55 - nx * er * 0.4, e0[1] + uy * er * 0.55 - ny * er * 0.4, 1.3 * sc],
      [e0[0] + ux * er * 0.9 + nx * er * 0.15, e0[1] + uy * er * 0.9 + ny * er * 0.15, 0.9 * sc],
      [e0[0] + ux * er * 1.25 - nx * er * 0.55, e0[1] + uy * er * 1.25 - ny * er * 0.55, 0.7 * sc],
    ];
    dots(c, chips, acc, ok);
    c.globalAlpha = ga;
    // where the hand was: a classical blessing hand etched as a haunted dotted ghost
    const hs = U * 0.58,
      H = (u, v) => [
        e0[0] + ux * (u * hs + er * 0.42) + nx * v * hs,
        e0[1] + uy * (u * hs + er * 0.42) + ny * v * hs,
      ];
    const hd = handOf(H),
      Gh = new Path2D(),
      Gc = new Path2D();
    ln(Gh, hd.palm, ok, 3);
    ln(Gh, hd.thumb, ok, 3);
    for (const cr of hd.creases) ln(Gc, cr, ok, 3);
    c.setLineDash([2.2 * sc, 2.8 * sc]);
    S_(c, Gh, ink2, lw * 0.9, ga * (0.85 - 0.25 * sm(a)));
    c.setLineDash([1.2 * sc, 2.4 * sc]);
    S_(c, Gc, ink2, lw * 0.52, ga * 0.55);
    c.setLineDash([]);
    // subtle wrist-gap echo lines bridging stump to ghost hand
    const Wg = new Path2D();
    for (const v of [-0.28, 0, 0.28]) seg(Wg, ...A(1.03, v * 2.2), ...H(-0.02, v), ok, 0, 2);
    c.setLineDash([1.2 * sc, 2.6 * sc]);
    S_(c, Wg, acc, lw * 0.5, ga * 0.45);
    c.setLineDash([]);
    c.globalAlpha = ga;
    cloudBank(c, O, cx, cyy, cw, ch, 3, lw, ga);
    // those dying then: graceful robed etched spirit silhouettes ascending toward the absent hand
    const tip = H(1.48, -0.14),
      src = [xr - U * 0.22, Math.min(h - 20, cy + S * 1.06)];
    const path = (t) => [
      src[0] + (tip[0] - src[0]) * t + Math.sin(t * PI * 1.85) * U * 0.38 * (1 - t * 0.8),
      src[1] + (tip[1] - src[1]) * (t * 0.92 + 0.08 * t * t),
    ];
    const Tr = new Path2D();
    c.setLineDash([1.6 * sc, 4.4 * sc]);
    trace(Tr, 54, (t) => (t < 0.88 ? path(t) : null), ok, 0);
    S_(c, Tr, ink2, lw * 0.52, ga * 0.5);
    c.setLineDash([]);
    c.globalAlpha = ga;
    const F = new Path2D(),
      Ft = new Path2D(),
      heads = [],
      n = 9;
    for (let k = 0; k < n; k++) {
      const t = ((((k / n + p * 0.12) % 1) + 1) % 1) * 0.95;
      const fade = t > 0.72 ? cl((0.95 - t) / 0.23, 0, 1) : 1,
        [x, y] = path(t),
        s = (2.8 + 3.6 * (1 - t * 0.88)) * sc * sm(a * 1.6 - k * 0.05) * (0.48 + 0.52 * fade);
      if (s < 0.9) continue;
      // gentle upward drift & dissolving scatter near the empty fingertips
      const sway = Math.sin(k * 2.1 + p * 1.4) * (t > 0.65 ? (t - 0.65) * 9 : 1.1) * s * 0.35,
        X = x + sway,
        Y = y;
      // color transitions subtly from luminous pink below to pale cyan near the ghost hand
      const glowCol = t > 0.56 ? acc2 : acc;
      glow(c, X, Y - s * 0.9, s * 2.4, glowCol, ok, 0.065 * fade, 6);
      c.globalAlpha = ga * (0.38 + 0.62 * fade);
      // tapered flowing shroud/robe tail trailing slightly behind the ascent
      const tailLean = (src[0] - tip[0]) * 0.0018 * s;
      ln(
        Ft,
        [
          [X - s * 0.32, Y - s * 0.95],
          [X - s * 0.44 + tailLean, Y + s * 0.45],
          [X + tailLean * 1.6, Y + s * 1.45],
          [X + s * 0.42 + tailLean, Y + s * 0.45],
          [X + s * 0.32, Y - s * 0.95],
        ],
        ok,
        2,
      );
      // graceful uplifted supplicating arms reaching toward the blessing hand
      ln(
        F,
        [
          [X - s * 0.78, Y - s * 2.05],
          [X - s * 0.46, Y - s * 1.45],
          [X - s * 0.2, Y - s * 1.15],
          [X + s * 0.2, Y - s * 1.15],
          [X + s * 0.46, Y - s * 1.45],
          [X + s * 0.78, Y - s * 2.05],
        ],
        ok,
        2,
      );
      // tiny tilted silhouette head
      heads.push([X, Y - s * 1.55, s * 0.36]);
    }
    S_(c, Ft, ink2, lw * 0.7, ga * 0.85);
    S_(c, F, ink, lw * 0.95, ga);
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
    // crisp pointed crescent moon (two smooth arcs meeting sharply at horns)
    trace(
      P,
      14,
      (t) => {
        const an = PI * 0.28 + t * (PI * 1.44);
        return [x + Math.cos(an) * r, y + Math.sin(an) * r];
      },
      ok,
      0,
    );
    trace(
      P,
      14,
      (t) => {
        const an = PI * 1.72 - t * (PI * 1.44),
          u = Math.sin(t * PI);
        return [x + Math.cos(an) * r * (1 - 0.56 * u), y + Math.sin(an) * r];
      },
      ok,
      0,
    );
  };
  const sunG = (P, x, y, r, ok, n = 8) => {
    ell(P, x, y, r * 0.92, r * 0.92, ok);
    for (let k = 0; k < n; k++) {
      const an = (k / n) * TAU,
        long = k % 2 === 0 ? 2.15 : 1.72;
      seg(
        P,
        x + Math.cos(an) * r * 1.32,
        y + Math.sin(an) * r * 1.32,
        x + Math.cos(an) * r * long,
        y + Math.sin(an) * r * long,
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
    const top = Math.max(24, cy - S * 1.18),
      bot = Math.min(h - 30, cy + S * 1.05),
      lh = (bot - top) / (19 + 5 * 0.72 + 1.0),
      xL = Math.max(w * 0.42, xr - U * 2.55),
      xR = xr - U * 0.58,
      cw = xR - xL,
      rhymeX = xR + U * 0.14,
      threadBaseX = rhymeX + U * 0.1;
    // 19 lines in 6 stanzas (3,3,3,3,3,4); A1 = first refrain, A2 = second
    const A1 = new Set([0, 5, 11, 17]),
      A2 = new Set([2, 8, 14, 18]),
      lines = [],
      stanzaRanges = [];
    let y = top,
      k = 0;
    for (let s = 0; s < 6; s++) {
      const n = s < 5 ? 3 : 4,
        yStart = y + d * lh * (s - 2.5) * 0.12;
      for (let j = 0; j < n; j++) {
        lines.push([k, s, y + d * lh * (s - 2.5) * 0.12]);
        y += lh;
        k++;
      }
      stanzaRanges.push([yStart, y - lh + d * lh * (s - 2.5) * 0.12]);
      y += lh * 0.72;
    }
    const show = sm(a * 1.2),
      Ln = new Path2D(),
      Rh = [];
    c.globalAlpha = ga;
    // woodcut setting sun over dark water at the foot, behind the final quatrain
    const sx = xL + cw * 0.52,
      sy = lines[18][2] + lh * 0.92,
      sr = Math.min(U * 0.72, cw * 0.36),
      sunRev = sm(a * 1.3);
    // soft warm-cool twilight glow along the horizon
    glow(c, sx, sy - sr * 0.12, sr * 1.55 * sunRev, acc2, ok, 0.032, 9);
    glow(c, sx, sy - sr * 0.05, sr * 0.95 * sunRev, acc, ok, 0.024, 7);
    const Su = new Path2D(),
      SuFine = new Path2D();
    // concentric engraved dusk sun rings
    for (let r = 0; r < 5; r++) {
      const rr = sr * (1 - r * 0.18) * sunRev;
      ell(r === 0 ? Su : SuFine, sx, sy, rr, rr, ok, PI, TAU);
    }
    // subtle woodcut horizontal scan hatching inside the sun disk
    for (let row = 1; row <= 6; row++) {
      const yy = sy - sr * sunRev * (row / 7.2),
        halfW = Math.sqrt(Math.max(0, sr * sr * sunRev * sunRev - (sy - yy) * (sy - yy)));
      if (halfW > 2) seg(SuFine, sx - halfW * 0.92, yy, sx + halfW * 0.92, yy, ok, 0, 4);
    }
    // alternating primary & fine woodcut sunbeams fanning upward into the night
    for (let i = 0; i <= 24; i++) {
      const an = PI + (i / 24) * PI,
        isLong = i % 2 === 0,
        r0 = sr * 1.07,
        r1 = sr * (isLong ? 1.48 + 0.12 * R(i, 91) : 1.24 + 0.06 * R(i, 92)) * sunRev;
      seg(
        isLong ? Su : SuFine,
        sx + Math.cos(an) * r0,
        sy + Math.sin(an) * r0,
        sx + Math.cos(an) * r1,
        sy + Math.sin(an) * r1,
        ok,
        0,
        4,
      );
    }
    // double-ruled ocean horizon line
    ln(Su, [[xL - U * 0.16, sy], [threadBaseX + U * 0.24, sy]], ok, 5);
    ln(SuFine, [[xL - U * 0.1, sy + 2.4 * sc], [threadBaseX + U * 0.18, sy + 2.4 * sc]], ok, 5);
    // tapering water-reflection shimmer bars below the horizon
    for (let m = 1; m <= 4; m++) {
      const ry = sy + (m * 3.6 + 1.8) * sc,
        shimmer = 1 + 0.08 * Math.sin(p * 2.1 + m * 1.7),
        rw = sr * (0.68 - m * 0.13) * shimmer * sunRev;
      if (rw > 2) seg(SuFine, sx - rw, ry, sx + rw, ry, ok, 0, 4);
    }
    S_(c, Su, acc2, lw * 0.85, ga * 0.56);
    S_(c, SuFine, acc2, lw * 0.45, ga * 0.4);
    c.globalAlpha = ga;
    // subtle left-margin architectural stanza brackets linking (3,3,3,3,3,4)
    const Br = new Path2D(),
      bx = xL - Math.max(2.4, lh * 0.34) * 4.4;
    for (const [y0, y1] of stanzaRanges) {
      const tick = 2.6 * sc;
      ln(Br, [[bx + tick, y0 - lh * 0.16], [bx, y0 - lh * 0.16], [bx, y1 + lh * 0.16], [bx + tick, y1 + lh * 0.16]], ok, 3);
    }
    S_(c, Br, ink2, lw * 0.52, ga * 0.55);
    // poised calligraphic verse strokes (tauter, cleaner, rhythmic book-plate line breaks)
    const ends = { A1: [], A2: [] },
      wordy = (P, x0, x1, yy, seed, tight = false) => {
        let x = x0,
          wIdx = 0;
        while (x < x1 - 2) {
          const wordLen = (0.075 + 0.13 * R(seed, 31 + wIdx)) * cw,
            e = Math.min(x1, x + wordLen);
          if (e - x > 1.8 * sc) {
            trace(
              P,
              Math.max(2, Math.round((e - x) / 4.5)),
              (t) => [
                x + (e - x) * t,
                yy + Math.sin(t * PI) * (tight ? -0.18 : 0.22) * sc * (R(seed, wIdx + 7) > 0.5 ? 1 : -1),
              ],
              ok,
              0,
            );
          }
          x = e + cw * 0.032;
          wIdx++;
        }
      };
    const A1p = new Path2D(),
      A2p = new Path2D(),
      Lead = new Path2D();
    for (const [idx, s, yy] of lines) {
      const f = cl(show * 21 - idx, 0, 1);
      if (f <= 0) continue;
      const isA1 = A1.has(idx),
        isA2 = A2.has(idx);
      const len = cw * (isA1 || isA2 ? 0.94 : 0.58 + 0.31 * R(idx, 81)),
        x0 = xL + (isA2 ? cw * 0.04 : 0),
        x1 = x0 + len * f;
      if (isA1) {
        // soft illuminated rubrication wash under refrain A1
        fillPoly(
          c,
          [
            [x0 - 1, yy - lh * 0.18],
            [x1 + 1, yy - lh * 0.18],
            [x1 + 1, yy + lh * 0.18],
            [x0 - 1, yy + lh * 0.18],
          ],
          acc,
          0.11,
        );
        wordy(A1p, x0, x1, yy, idx, true);
        ends.A1.push([x1, yy, x0, f]);
        if (f > 0.95) seg(Lead, x1 + cw * 0.025, yy, rhymeX - U * 0.065, yy, ok, 0, 3);
      } else if (isA2) {
        fillPoly(
          c,
          [
            [x0 - 1, yy - lh * 0.18],
            [x1 + 1, yy - lh * 0.18],
            [x1 + 1, yy + lh * 0.18],
            [x0 - 1, yy + lh * 0.18],
          ],
          acc2,
          0.11,
        );
        wordy(A2p, x0, x1, yy, idx, true);
        ends.A2.push([x1, yy, x0, f]);
        if (f > 0.95) seg(Lead, x1 + cw * 0.025, yy, rhymeX - U * 0.065, yy, ok, 0, 3);
      } else wordy(Ln, x0, x1, yy, idx, false);
      const rb = s < 5 ? (idx % 3 === 1 ? 'B' : 'A') : idx === 16 ? 'B' : 'A';
      Rh.push([rb, rhymeX, yy, isA1 || isA2, isA1 ? acc : acc2]);
    }
    S_(c, Lead, ink2, lw * 0.42, ga * 0.42);
    S_(c, Ln, ink2, Math.max(0.65, lh * 0.088), ga * 0.9);
    S_(c, A1p, acc, Math.max(1.05, lh * 0.175), ga);
    S_(c, A2p, acc2, Math.max(1.05, lh * 0.175), ga);
    c.globalAlpha = ga;
    // crisp crescent moons mark A1 (night), radiant suns mark A2 (light)
    const gr = Math.max(2.5, lh * 0.34),
      M = new Path2D(),
      Sg = new Path2D(),
      sunDots = [];
    for (const [, yy, x0] of ends.A1) moon(M, x0 - gr * 2.15, yy, gr, ok);
    for (const [, yy, x0] of ends.A2) {
      sunG(Sg, x0 - gr * 2.35, yy, gr * 0.58, ok);
      sunDots.push([x0 - gr * 2.35, yy, Math.max(0.7, gr * 0.2)]);
    }
    S_(c, M, acc, lw * 1.05, ga);
    S_(c, Sg, acc2, lw * 0.95, ga);
    dots(c, sunDots, acc2, ok);
    c.globalAlpha = ga;
    // the braid: launched CLEANLY to the right of the rhyme gutter (zero collision with letters!)
    const thread = (E, amp, col, ph, dash) => {
      if (E.length < 2) return;
      const P = new Path2D(),
        anchorDots = [],
        pulseDots = [];
      for (let i = 0; i < E.length; i++) {
        anchorDots.push([threadBaseX, E[i][1], 1.15 * sc]);
      }
      for (let i = 0; i < E.length - 1; i++) {
        const ya = E[i][1],
          yb = E[i + 1][1],
          sw = U * amp * (1 + 0.12 * Math.sin(p * 1.35 + i + ph));
        trace(
          P,
          30,
          (t) => [threadBaseX + Math.sin(t * PI) * sw, ya + (yb - ya) * t],
          ok,
          0,
        );
        // subtle luminous bead traveling continuously down each braid loop with scroll
        const bt = (((p * 0.45 + i * 0.31 + ph * 0.17) % 1) + 1) % 1;
        pulseDots.push([threadBaseX + Math.sin(bt * PI) * sw, ya + (yb - ya) * bt, 1.35 * sc]);
      }
      c.setLineDash(dash ? [3.2 * sc, 2.6 * sc] : []);
      S_(c, P, col, lw * 0.95, ga * 0.88);
      c.setLineDash([]);
      dots(c, anchorDots, col, ok);
      dots(c, pulseDots, ink, ok);
    };
    thread(ends.A1, 0.28, acc, 0, 0);
    thread(ends.A2, 0.17, acc2, 2.1, 1);
    // luminous clasp spark where the two refrains meet at the final couplet
    if (ends.A1.length >= 4 && ends.A2.length >= 4) {
      const cyMeet = (ends.A1[3][1] + ends.A2[3][1]) / 2;
      glow(c, threadBaseX, cyMeet, lh * 1.1, acc, ok, 0.08, 6);
      spark(c, threadBaseX, cyMeet, Math.max(2.8, lh * 0.36) * (0.78 + 0.22 * Math.sin(p * 2.8)), ink, ok);
    }
    c.globalAlpha = ga;
    // rhyme letters cleanly isolated in their own vertical gutter
    const fs = Math.max(7.2, lh * 0.88);
    c.font = `italic ${fs}px ${O.C.meta}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (const [t, x, yy, hl, col] of Rh)
      if (ok(x, yy, fs * 0.6)) {
        c.fillStyle = hl ? col : ink2;
        c.globalAlpha = ga * (hl ? 1 : 0.78);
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
    // Centre the construction over its straightedge in the illustration column.
    const { U, lw, xr, d, ga } = base(O);
    const r = S * 0.66,
      X = xr - U * 1.32 + d * U * 0.06,
      Y = cy - S * 0.18,
      s = sm(a * 1.15),
      rot = d * 0.2 - PI / 2;
    const ph = (k0, k1) => cl((s - k0) / (k1 - k0), 0, 1),
      cr = Math.cos(rot),
      sr = Math.sin(rot),
      L = (u, v) => [X + u * cr - v * sr, Y + u * sr + v * cr];
    c.globalAlpha = ga;
    // soft atmospheric cyan & pink glow beneath the geometric plate
    glow(c, X, Y, r * 1.62 * ph(0, 0.45), acc2, ok, 0.026, 9);
    glow(c, X, Y, r * 0.92 * ph(0.45, 0.95), acc, ok, 0.03, 8);
    // outer engraved astrolabe/protractor ring with three concentric bands
    const Rg = new Path2D(),
      RgF = new Path2D(),
      rr0 = r * 1.13,
      rr1 = r * 1.29,
      rr2 = r * 1.34,
      fR = ph(0, 0.3);
    ell(RgF, X, Y, rr0, rr0, ok, 0, TAU * fR);
    ell(Rg, X, Y, rr1, rr1, ok, 0, TAU * fR);
    ell(RgF, X, Y, rr2, rr2, ok, 0, TAU * fR);
    const tickDots = [];
    for (let k = 0; k < 72 * fR; k++) {
      const an = (k / 72) * TAU + p * 0.075,
        isMajor = k % 6 === 0,
        isMed = k % 2 === 0,
        l = isMajor ? 0.88 : isMed ? 0.56 : 0.32;
      seg(
        isMajor ? Rg : RgF,
        X + Math.cos(an) * rr0,
        Y + Math.sin(an) * rr0,
        X + Math.cos(an) * (rr0 + (rr1 - rr0) * l),
        Y + Math.sin(an) * (rr0 + (rr1 - rr0) * l),
        ok,
        0,
        3,
      );
      if (isMajor) tickDots.push([X + Math.cos(an) * (rr1 + rr2) * 0.5, Y + Math.sin(an) * (rr1 + rr2) * 0.5, 0.72 * sc]);
    }
    S_(c, Rg, ink2, lw * 0.72, ga * 0.95);
    S_(c, RgF, ink2, lw * 0.42, ga * 0.65);
    dots(c, tickDots, acc2, ok);
    c.globalAlpha = ga;
    // primary inscribed circle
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
    S_(c, P1, ink, lw * 1.25, ga);
    c.globalAlpha = ga;
    // perpendicular axes & Ptolemy's golden construction arcs (M->A->Q in cyan, A->B symmetry swing)
    const Dd = new Path2D(),
      ArcC = new Path2D(),
      f2 = ph(0.2, 0.4) * r * 1.11;
    seg(Dd, ...L(-f2, 0), ...L(f2, 0), ok, 0, 4);
    seg(Dd, ...L(0, -f2), ...L(0, f2), ok, 0, 4);
    const mx = 0,
      my = r / 2,
      mr = Math.hypot(r, r / 2),
      aS = Math.atan2(-my, r),
      f3 = ph(0.35, 0.55);
    trace(
      ArcC,
      40,
      (t) => {
        const T = aS + (-PI / 2 - aS) * t * f3;
        return L(mx + Math.cos(T) * mr, my + Math.sin(T) * mr);
      },
      ok,
      0,
    );
    const V = [];
    for (let k = 0; k < 5; k++) {
      const T = (k * TAU) / 5;
      V.push([Math.cos(T) * r, Math.sin(T) * r]);
    }
    // subtle symmetric compass-transfer chord arc swung from A (V[0]) across B & E (short arc through PI)
    const chordR = Math.hypot(V[1][0] - V[0][0], V[1][1] - V[0][1]),
      aB = Math.atan2(V[1][1] - V[0][1], V[1][0] - V[0][0]),
      aE = Math.atan2(V[4][1] - V[0][1], V[4][0] - V[0][0]) + TAU,
      f3b = ph(0.45, 0.65);
    trace(
      ArcC,
      36,
      (t) => {
        const T = aB + (aE - aB) * t * f3b;
        return L(V[0][0] + Math.cos(T) * chordR * 0.995, V[0][1] + Math.sin(T) * chordR * 0.995);
      },
      ok,
      0,
    );
    c.setLineDash([3.2 * sc, 2.8 * sc]);
    S_(c, Dd, ink2, lw * 0.62, ga * 0.72);
    S_(c, ArcC, acc2, lw * 0.78, ga * 0.78);
    c.setLineDash([]);
    c.globalAlpha = ga;
    // regular pentagon
    const Pg = new Path2D(),
      f5 = ph(0.56, 0.74) * 5;
    for (let k = 0; k < 5; k++) {
      if (f5 <= k) break;
      const A = V[k],
        B = V[(k + 1) % 5],
        t = cl(f5 - k, 0, 1);
      seg(Pg, ...L(...A), ...L(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t), ok, 0, 4);
    }
    S_(c, Pg, ink2, lw * 0.85, ga * 0.95);
    // inner pentagon vertices (intersection points of the pentagram)
    const phiInv = 0.38196601125,
      Vi = [];
    for (let k = 0; k < 5; k++) {
      const T = (k * TAU) / 5 + PI / 5;
      Vi.push([Math.cos(T) * r * phiInv, Math.sin(T) * r * phiInv]);
    }
    // subtle jewelled alternating facet wash on the 5 star points
    const f6 = ph(0.68, 1) * 5;
    if (f6 > 4.6) {
      const fw = cl((f6 - 4.6) / 0.4, 0, 1);
      for (let k = 0; k < 5; k++) {
        const tip = L(...V[k]),
          pL = L(...Vi[(k + 4) % 5]),
          pR = L(...Vi[k]);
        fillPoly(c, [tip, pL, [X, Y]], acc, 0.085 * fw);
        fillPoly(c, [tip, pR, [X, Y]], acc2, 0.055 * fw);
      }
    }
    // bold luminous pentagram + crisp hairline inner core glint
    const St = new Path2D(),
      StCore = new Path2D();
    for (let k = 0; k < 5; k++) {
      if (f6 <= k) break;
      const A = V[(k * 2) % 5],
        B = V[(k * 2 + 2) % 5],
        t = cl(f6 - k, 0, 1),
        endU = A[0] + (B[0] - A[0]) * t,
        endV = A[1] + (B[1] - A[1]) * t;
      seg(St, ...L(...A), ...L(endU, endV), ok, 0, 4);
      seg(StCore, ...L(...A), ...L(endU, endV), ok, 0, 4);
    }
    S_(c, St, acc, lw * 2.1, ga);
    S_(c, StCore, ink, lw * 0.45, ga * 0.65);
    c.globalAlpha = ga;
    // inner pentagon micro-dots in luminous cyan
    if (f6 > 4.8) {
      dots(
        c,
        Vi.map((v) => [...L(...v), 1.25 * sc]),
        acc2,
        ok,
      );
    }
    // vertex dots & collision-free labels with tiny paper knockout pads
    const fs = Math.max(8, r * 0.16),
      Pd = [],
      lab = [],
      pts = [
        [0, 0, 'O', 0.9, -0.85],
        [mx, my, 'M', 1.05, 0.45],
        [0, my - mr, 'Q', -1.0, 0.1],
      ];
    pts.forEach(([u, v, l, ou, ov], k) => {
      if (ph(0.2 + k * 0.05, 0.3 + k * 0.05) < 0.5) return;
      const [x, y] = L(u, v);
      Pd.push([x, y, 1.7 * sc]);
      lab.push([l, x + ou * fs * 0.85, y + ov * fs * 0.85]);
    });
    V.forEach((v, k) => {
      if (ph(0.35 + k * 0.05, 0.45 + k * 0.05) < 0.5) return;
      const [x, y] = L(...v),
        ang = Math.atan2(y - Y, x - X);
      Pd.push([x, y, 1.85 * sc]);
      // place A..E cleanly outside the outer astrolabe ring band (zero overlap with ticks/legs!)
      lab.push(['ABCDE'[k], X + Math.cos(ang) * (rr2 + fs * 0.82), Y + Math.sin(ang) * (rr2 + fs * 0.82)]);
    });
    dots(c, Pd, ink, ok);
    // crisp paper knockout pads behind every label so lines never muddy text
    const padR = fs * 0.62;
    c.fillStyle = paper;
    c.globalAlpha = ga * 0.88;
    for (const [, x, y] of lab)
      if (ok(x, y, padR)) {
        c.beginPath();
        c.arc(x, y, padR, 0, TAU);
        c.fill();
      }
    c.font = `italic ${fs}px ${O.C.meta}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = ink2;
    c.globalAlpha = ga;
    for (const [t, x, y] of lab) if (ok(x, y, fs * 0.6)) c.fillText(t, x, y);
    if (f6 >= 5)
      V.forEach((v, k) => {
        const [x, y] = L(...v);
        spark(c, x, y, r * 0.11 * (0.62 + 0.38 * Math.sin(p * 3.8 + k * 1.7)), acc, ok);
      });
    // 18th-century engraved brass drafting compass riding the circle as you scroll
    const T = f1 * TAU + (PI / 2 + 0.58 * Math.sin(d * 2.4)) * ph(0.35, 0.7),
      Nn = [X, Y],
      Pn = L(Math.cos(T) * r, Math.sin(T) * r),
      Lc = r * 1.52,
      b = Math.max(1, Math.hypot(Pn[0] - Nn[0], Pn[1] - Nn[1])),
      bx = (Nn[0] + Pn[0]) / 2,
      byy = (Nn[1] + Pn[1]) / 2;
    let nx = -(Pn[1] - Nn[1]) / b,
      ny = (Pn[0] - Nn[0]) / b;
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    const hg = Math.sqrt(Math.max(1, Lc * Lc - (b * b) / 4)),
      H = [bx + nx * hg, byy + ny * hg];
    const leg = (F, tipCol, isNib) => {
      const dx = F[0] - H[0],
        dy = F[1] - H[1],
        l = Math.max(1, Math.hypot(dx, dy)),
        ux = dx / l,
        uy = dy / l,
        px = -uy,
        py = ux,
        wd = r * 0.072;
      const cuffT = l - r * 0.24,
        cuff = [H[0] + ux * cuffT, H[1] + uy * cuffT];
      const Q = [
        [H[0] + px * wd, H[1] + py * wd],
        [cuff[0] + px * wd * 0.44, cuff[1] + py * wd * 0.44],
        F,
        [cuff[0] - px * wd * 0.44, cuff[1] - py * wd * 0.44],
        [H[0] - px * wd, H[1] - py * wd],
      ];
      fillPoly(c, Q, paper, 1);
      // shaded inner half of faceted metal leg
      const halfQ = [H, [H[0] - px * wd, H[1] - py * wd], [cuff[0] - px * wd * 0.44, cuff[1] - py * wd * 0.44], cuff];
      const ShL = new Path2D();
      hatch(
        ShL,
        Math.min(H[0], F[0]) - wd,
        Math.min(H[1], F[1]) - wd,
        Math.max(H[0], F[0]) + wd,
        Math.max(H[1], F[1]) + wd,
        Math.max(2.6, 2.8 * sc),
        Math.atan2(dy, dx) + PI * 0.35,
        ok,
        (x, y) => pip(halfQ, x, y),
      );
      S_(c, ShL, ink2, lw * 0.42, c.globalAlpha * 0.85);
      // outer body bevel contour & center ridge line
      const P = new Path2D();
      ln(P, Q, ok, 3);
      seg(P, H[0], H[1], cuff[0], cuff[1], ok, 0, 3);
      // stepped shoulder collar ring (needle shoulder vs. lead holder cuff)
      seg(P, Q[1][0], Q[1][1], Q[3][0], Q[3][1], ok, 0, 2);
      if (isNib) {
        // tiny tightening screw ear on the chalk/lead holder cuff
        const sx2 = Q[1][0] + px * wd * 0.38,
          sy2 = Q[1][1] + py * wd * 0.38;
        seg(P, Q[1][0], Q[1][1], sx2, sy2, ok, 0, 2);
        ell(P, sx2 + px * wd * 0.14, sy2 + py * wd * 0.14, wd * 0.18, wd * 0.18, ok);
      }
      S_(c, P, ink, lw * 1.05, c.globalAlpha);
      // steel needle / luminous pink chalk tip
      const T2 = new Path2D();
      ln(T2, [Q[1], F, Q[3]], ok, 2);
      S_(c, T2, tipCol, lw * 1.7, c.globalAlpha);
    };
    const cg = ga * sm(a * 2 - 0.2);
    c.globalAlpha = cg;
    // curved brass quadrant lock arc bridging the two legs below the hinge
    const a1 = Math.atan2(Nn[1] - H[1], Nn[0] - H[0]),
      a2 = Math.atan2(Pn[1] - H[1], Pn[0] - H[0]),
      qa = r * 0.62,
      qMin = Math.min(a1, a2),
      qMax = Math.max(a1, a2);
    if (qMax - qMin < PI) {
      const Qa = new Path2D();
      ell(Qa, H[0], H[1], qa, qa, ok, qMin - 0.08, qMax + 0.08);
      ell(Qa, H[0], H[1], qa * 0.91, qa * 0.91, ok, qMin - 0.08, qMax + 0.08);
      S_(c, Qa, ink2, lw * 0.72, cg * 0.9);
      const midA = (qMin + qMax) / 2;
      dots(c, [[H[0] + Math.cos(midA) * qa * 0.955, H[1] + Math.sin(midA) * qa * 0.955, 1.45 * sc]], ink, ok);
    }
    leg(Nn, ink, false);
    c.globalAlpha = cg;
    // faint glowing track ring under the moving nib point
    glow(c, Pn[0], Pn[1], r * 0.14, acc, ok, 0.08, 4);
    leg(Pn, acc, true);
    // circular turned box-joint hinge head & knurled finial handle
    const hr = r * 0.095;
    fillPoly(
      c,
      Array.from({ length: 16 }, (_, j) => [
        H[0] + Math.cos((j / 16) * TAU) * hr,
        H[1] + Math.sin((j / 16) * TAU) * hr,
      ]),
      paper,
      1,
    );
    const fin = [
      [H[0] + nx * hr - ny * hr * 0.42, H[1] + ny * hr + nx * hr * 0.42],
      [H[0] + nx * hr * 2.9 - ny * hr * 0.34, H[1] + ny * hr * 2.9 + nx * hr * 0.34],
      [H[0] + nx * hr * 3.1, H[1] + ny * hr * 3.1],
      [H[0] + nx * hr * 2.9 + ny * hr * 0.34, H[1] + ny * hr * 2.9 - nx * hr * 0.34],
      [H[0] + nx * hr + ny * hr * 0.42, H[1] + ny * hr - nx * hr * 0.42],
    ];
    fillPoly(c, fin, paper, 1);
    const Hd = new Path2D();
    ell(Hd, H[0], H[1], hr, hr, ok);
    ell(Hd, H[0], H[1], hr * 0.62, hr * 0.62, ok);
    ell(Hd, H[0], H[1], hr * 0.28, hr * 0.28, ok);
    // screw slot line
    seg(
      Hd,
      H[0] - ny * hr * 0.24,
      H[1] + nx * hr * 0.24,
      H[0] + ny * hr * 0.24,
      H[1] - nx * hr * 0.24,
      ok,
      0,
      2,
    );
    ln(Hd, fin, ok, 2);
    // knurling ticks across the finial grip
    for (let k = 1; k <= 4; k++) {
      const f = 1.2 + k * 0.38;
      seg(
        Hd,
        H[0] + nx * hr * f - ny * hr * 0.34,
        H[1] + ny * hr * f + nx * hr * 0.34,
        H[0] + nx * hr * f + ny * hr * 0.34,
        H[1] + ny * hr * f - nx * hr * 0.34,
        ok,
        0,
        2,
      );
    }
    S_(c, Hd, ink, lw * 0.95, cg);
    // beveled architect's brass/wood scale straightedge below the title (closed ends + end-caps!)
    c.globalAlpha = ga;
    const ra = -0.045 + d * 0.038,
      rl = Math.min(U * 2.48, xr - w * 0.44),
      rh = Math.max(10, U * 0.135),
      rx = xr - rl - U * 0.08,
      ry = Y + r * 1.75,
      ux = Math.cos(ra),
      uy = Math.sin(ra),
      R2 = (t, v) => [rx + ux * t - uy * v, ry + uy * t + ux * v],
      rf = ph(0, 0.3) * rl;
    if (rf > 4) {
      fillPoly(c, [R2(0, 0), R2(rf, 0), R2(rf, rh), R2(0, rh)], paper, 0.98);
      // subtle angled hatching along the chamfered lower bevel strip
      const Rb = new Path2D();
      for (let t = U * 0.04; t < rf - 1; t += Math.max(4, U * 0.04)) {
        seg(Rb, ...R2(t, rh * 0.68), ...R2(Math.min(rf, t + rh * 0.26), rh), ok, 0, 2);
      }
      S_(c, Rb, ink2, lw * 0.45, ga * 0.7);
      const Ru = new Path2D();
      // complete closed outer frame + chamfered bevel ridge
      ln(Ru, [R2(0, 0), R2(rf, 0), R2(rf, rh), R2(0, rh), R2(0, 0)], ok, 4);
      ln(Ru, [R2(0, rh * 0.66), R2(rf, rh * 0.66)], ok, 3);
      // crisp major/half/minor drafting scale graduations
      const step = U * 0.048;
      for (let t = step * 2, k = 1; t < rf - step * 1.4; t += step, k++) {
        const len = k % 10 === 0 ? 0.56 : k % 5 === 0 ? 0.4 : 0.23;
        seg(Ru, ...R2(t, 0), ...R2(t, rh * len), ok, 0, 3);
      }
      // small hanging eyelet hole near the left end-cap
      const [ex, ey] = R2(rh * 0.42, rh * 0.34);
      ell(Ru, ex, ey, rh * 0.14, rh * 0.14, ok);
      S_(c, Ru, ink, lw * 0.85, ga);
      // brass end-cap seam lines & tiny rivet dots at both ends
      if (rf > rh * 2) {
        const Ec = new Path2D();
        ln(Ec, [R2(rh * 0.82, 0), R2(rh * 0.82, rh)], ok, 2);
        ln(Ec, [R2(rf - rh * 0.52, 0), R2(rf - rh * 0.52, rh)], ok, 2);
        S_(c, Ec, acc2, lw * 0.62, ga * 0.75);
        dots(
          c,
          [
            [...R2(rf - rh * 0.26, rh * 0.32), 0.9 * sc],
            [...R2(rf - rh * 0.26, rh * 0.82), 0.75 * sc],
          ],
          ink2,
          ok,
        );
      }
    }
    c.globalAlpha = 1;
  }

  K.register('mountaindew', { id: 'fridge', label: 'Empty Fridge', draw: fridge });

  K.register('thosedying', { id: 'hand', label: 'Amputated Hand', draw: amputee });

  K.register('donotgogentle', { id: 'villanelle', label: 'Two Refrains', draw: villanelle });

  K.register('witchcraft', { id: 'circle', label: 'Compass Circle', draw: compassCircle });

})();
