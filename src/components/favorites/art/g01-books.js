import * as K from '../pen.js';

/* Books, group one (second pass, researched): HPMOR, The Wheel of Time, Tomorrow x3, The Years of Lyndon Johnson,
   Replacing Guilt, Strangers Drowning, The Myth of Sisyphus. Research notes: scripts/research/g01-books.md */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;

  /* ---------------- shared pen helpers (local frames: F(u,v) -> screen) ---------------- */
  const LW = (O, k) => Math.max(0.45, k * O.sc);
  const Ub = (O) => Math.min(O.S * 1.05, O.w * 0.25);
  const mk = (cx, cy, U, rot = 0) => {
    const ca = Math.cos(rot),
      sa = Math.sin(rot);
    return (u, v) => [cx + (u * ca - v * sa) * U, cy + (u * sa + v * ca) * U];
  };
  const ln = (c, ok, x1, y1, x2, y2) => {
    if (Math.abs(x2 - x1) + Math.abs(y2 - y1) < 24 && ok(x1, y1, 0) && ok(x2, y2, 0)) {
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
    } else seg(c, x1, y1, x2, y2, ok, 0, 5);
  };
  const L = (c, ok, F, u1, v1, u2, v2) => {
    const A = F(u1, v1),
      B = F(u2, v2);
    ln(c, ok, A[0], A[1], B[0], B[1]);
  };
  const PL = (c, ok, F, pts, close) => {
    const Q = pts.map((q) => F(q[0], q[1]));
    for (let i = 0; i < Q.length - 1; i++) ln(c, ok, Q[i][0], Q[i][1], Q[i + 1][0], Q[i + 1][1]);
    if (close && Q.length > 2) ln(c, ok, Q[Q.length - 1][0], Q[Q.length - 1][1], Q[0][0], Q[0][1]);
  };
  const EL = (c, ok, F, u, v, ru, rv, a0 = 0, a1 = TAU, rot = 0, n = 40) => {
    const cr = Math.cos(rot),
      sr = Math.sin(rot);
    trace(
      c,
      n,
      (t) => {
        const an = a0 + (a1 - a0) * t,
          x = Math.cos(an) * ru,
          y = Math.sin(an) * rv;
        return F(u + x * cr - y * sr, v + x * sr + y * cr);
      },
      ok,
      0,
    );
  };
  const CV = (c, ok, F, n, f) =>
    trace(
      c,
      n,
      (t) => {
        const q = f(t);
        return q ? F(q[0], q[1]) : null;
      },
      ok,
      0,
    );
  const bez = (p0, p1, p2, p3) => (t) => {
    const u = 1 - t;
    return [
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ];
  };
  const ellP = (u, v, ru, rv, n = 28, a0 = 0, a1 = TAU) => {
    const o = [];
    for (let i = 0; i <= n; i++) {
      const an = a0 + ((a1 - a0) * i) / n;
      o.push([u + Math.cos(an) * ru, v + Math.sin(an) * rv]);
    }
    return o;
  };
  const fillL = (c, F, pts, col) => {
    if (!col) return;
    c.fillStyle = col;
    c.beginPath();
    pts.forEach((q, i) => {
      const s = F(q[0], q[1]);
      i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]);
    });
    c.closePath();
    c.fill();
  };
  const inP = (P) => {
    const n = P.length;
    return (x, y) => {
      let s = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const yi = P[i][1],
          yj = P[j][1];
        if (yi > y != yj > y && x < ((P[j][0] - P[i][0]) * (y - yi)) / (yj - yi) + P[i][0]) s = !s;
      }
      return s;
    };
  };
  /* hatch a local-space region: ins(u,v) test, box [u0,v0,u1,v1], angle, gap (local units) */
  function HT(c, ok, F, ins, box, ang, gap, st = 0.02) {
    const [u0, v0, u1, v1] = box,
      cx = (u0 + u1) / 2,
      cy = (v0 + v1) / 2,
      D = Math.hypot(u1 - u0, v1 - v0) / 2,
      ca = Math.cos(ang),
      sa = Math.sin(ang);
    for (let s = -D; s <= D; s += gap) {
      let pen = 0,
        lx = 0,
        ly = 0;
      for (let t = -D; t <= D + st; t += st) {
        const u = cx + t * ca - s * sa,
          v = cy + t * sa + s * ca;
        let good = t <= D && ins(u, v),
          X = 0,
          Y = 0;
        if (good) {
          [X, Y] = F(u, v);
          good = ok(X, Y, 0);
        }
        if (good) {
          if (!pen) c.moveTo(X, Y);
          pen = 1;
          lx = X;
          ly = Y;
        } else {
          if (pen) c.lineTo(lx, ly);
          pen = 0;
        }
      }
    }
  }
  const DOT = (c, ok, F, u, v, r, U) => {
    const [x, y] = F(u, v),
      rr = r * U;
    if (ok(x, y, rr)) {
      c.moveTo(x + rr, y);
      c.arc(x, y, rr, 0, TAU);
    }
  };
  const ok4 = (O, x, y, hw, hh) =>
    O.ok(x, y, hh) && O.ok(x - hw, y - hh * 0.4, 0) && O.ok(x + hw, y - hh * 0.4, 0);
  const txt = (c, O, F, s, u, v, size, col, style = '', mono = 0, align = 'center', rot = 0) => {
    const [x, y] = F(u, v);
    c.font = `${style} ${size}px ${mono ? K.MONO : 'Georgia,serif'}`;
    const tw = c.measureText(s).width;
    if (!ok4(O, x + (align == 'left' ? tw / 2 : 0), y, tw / 2 + 2, size)) return;
    c.save();
    c.translate(x, y);
    if (rot) c.rotate(rot);
    c.textAlign = align;
    c.fillStyle = col;
    c.fillText(s, 0, 0);
    c.restore();
  };
  const st = (c, col, lw) => {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke();
  };
  const B = (c) => {
    c.beginPath();
    return c;
  };
  /* guard: skip degenerate sizes (a zero-width canvas would make the frame scale 0) */
  const G = (f) => (c, O) => {
    if (Ub(O) > 4 && isFinite(O.p)) f(c, O);
  };

  /* ======================= HPMOR ======================= */
  /* Harry's Time-Turner: hourglass in two gimbal rings, McGonagall's lock, a six-hour loop dial; the mokeskin pouch */
  function turner(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      e = sm(a * 1.5),
      lw = LW(O, 0.75),
      cx = w * 0.71,
      yy = cy + U * 0.08 - dp * U * 0.12;
    let F = mk(cx, yy, U);
    const polar = (angle, radius) => [Math.sin(angle) * radius, -Math.cos(angle) * radius];

    c.save();
    // Constellations of little four-point stars picked out in the second ink.
    for (let k = 0; k < 55; k++) {
      const x = R(k, 207) * 3.45 - 1.94;
      const y = R(k, 208) * 2.94 - 1.54;
      if (Math.hypot(x, y) < 1.18 || (x > 0.6 && y > 0.35) || Math.abs(x) < 0.17) continue;
      const size = 0.018 + 0.055 * R(k, 209);
      c.fillStyle = k % 3 ? acc : ink2;
      c.globalAlpha = a * (0.45 + 0.5 * R(k, 210));
      B(c);
      if (k % 4) DOT(c, ok, F, x, y, size * 0.13, U);
      else {
        c.moveTo(...F(x, y - size));
        for (let j = 1; j <= 4; j++) {
          const [dx, dy] = polar((j * PI) / 2, size);
          c.quadraticCurveTo(...F(x, y), ...F(x + dx * 0.7, y + dy));
        }
      }
      c.fill();
    }
    c.restore();

    // Double-ringed Roman dial with chapter track and minute ticks.
    const hours = ['', 'I', 'II', 'III', 'IV', 'V', '', 'VII', 'VIII', 'IX', 'X', 'XI'];
    const Rd = 1.02,
      Ri = 0.94,
      g = sm(a * 1.3);
    c.save();
    B(c);
    EL(c, ok, F, 0, 0, Rd, Rd, -PI / 2, -PI / 2 + TAU * g, 0, 100);
    EL(c, ok, F, 0, 0, Ri, Ri, -PI / 2, -PI / 2 + TAU * g, 0, 100);
    st(c, ink2, lw * 0.72);

    // Fine minute divisions cut strictly between the inner and outer dial tracks.
    B(c);
    for (let minute = 0; minute < 60; minute++) {
      if (minute / 60 > g) continue;
      const angle = (minute * TAU) / 60;
      const inner = minute % 15 === 0 ? Ri - 0.045 : minute % 5 === 0 ? Ri - 0.025 : Ri + 0.008;
      const outer = minute % 5 === 0 ? Rd : Rd - 0.018;
      L(c, ok, F, ...polar(angle, inner), ...polar(angle, outer));
    }
    st(c, ink2, lw * 0.65);

    // Bold cardinal ticks & Roman numerals centered cleanly in the chapter band.
    for (let k = 0; k < 12; k++) {
      if (k / 12 > g || !hours[k]) continue;
      const angle = (k * TAU) / 12;
      const [tx, ty] = polar(angle, 0.815);
      txt(c, O, F, hours[k], tx, ty + 0.032, U * 0.088, k % 3 === 0 ? ink : ink2);
      if (k % 3 === 0) {
        B(c);
        L(c, ok, F, ...polar(angle, Ri - 0.045), ...polar(angle, Rd + 0.015));
        st(c, ink, lw * 0.95);
      }
    }
    // Delicate inner compass hairlines at the quadrants (broken well outside the gimbal rings).
    B(c);
    for (let k = 0; k < 4; k++) {
      const an = (k * TAU) / 4;
      if (k === 0) continue; // keep 12 o'clock clear for the chain
      L(c, ok, F, ...polar(an, 0.70), ...polar(an, 0.74));
    }
    st(c, ink2, lw * 0.55);

    // The six-hour loop arc: crisp acc sweep with an etched barbed arrowhead and dashed return half.
    const lp = sm(a * 1.6 - 0.35);
    if (lp > 0.01) {
      const Ra = Rd + 0.095;
      B(c);
      EL(c, ok, F, 0, 0, Ra, Ra, -PI / 2, -PI / 2 + PI * lp, 0, 72);
      st(c, acc, lw * 1.55);
      // Anchor bead at top start
      B(c);
      DOT(c, ok, F, 0.06, -Ra, 0.014, U);
      c.fillStyle = acc;
      c.fill();
      // Barbed arrowhead tangent at VI
      const an = -PI / 2 + PI * lp,
        ax = Math.cos(an) * Ra,
        ay = Math.sin(an) * Ra,
        tx = -Math.sin(an),
        ty = Math.cos(an),
        nx = Math.cos(an),
        ny = Math.sin(an);
      const barb = [
        [ax - tx * 0.085 + nx * 0.048, ay - ty * 0.085 + ny * 0.048],
        [ax + tx * 0.012, ay + ty * 0.012],
        [ax - tx * 0.085 - nx * 0.042, ay - ty * 0.085 - ny * 0.042],
        [ax - tx * 0.056, ay - ty * 0.056],
      ];
      fillL(c, F, barb, acc);
      B(c);
      PL(c, ok, F, barb, 1);
      st(c, acc, lw * 0.6);
      c.setLineDash([3.2 * O.sc, 4.2 * O.sc]);
      B(c);
      EL(c, ok, F, 0, 0, Ra, Ra, PI / 2, PI / 2 + PI * lp, 0, 72);
      st(c, acc, lw * 0.85);
      c.setLineDash([]);
      c.globalAlpha = lp;
      txt(c, O, F, 'VI', 0, Ra + 0.145, Math.max(10, U * 0.115), acc, 'italic');
      c.globalAlpha = 1;
    }

    // Interlocking brass chain ascending out of frame, ending in a sculpted bail collar.
    c.globalAlpha = e;
    const top = Math.max(-6, -yy / U - 0.2);
    for (let v = -0.78, k = 0; v > top; v -= 0.068, k++) {
      if (k % 2) {
        B(c);
        EL(c, ok, F, 0, v, 0.021, 0.046, 0, TAU, 0, 14);
        st(c, ink, lw * 0.85);
        B(c);
        EL(c, ok, F, 0.004, v, 0.012, 0.036, -PI * 0.35, PI * 0.35, 0, 8);
        st(c, ink2, lw * 0.5);
      } else {
        B(c);
        L(c, ok, F, -0.004, v - 0.036, -0.004, v + 0.036);
        st(c, ink, lw * 1.15);
        B(c);
        L(c, ok, F, 0.005, v - 0.032, 0.005, v + 0.032);
        st(c, ink2, lw * 0.5);
      }
    }
    // Bail loop & collar gripping the outer gimbal top
    const bail = ellP(0, -0.72, 0.052, 0.072, 20);
    fillL(c, F, bail, paper);
    B(c);
    EL(c, ok, F, 0, -0.72, 0.052, 0.072, 0, TAU, 0, 20);
    EL(c, ok, F, 0, -0.72, 0.032, 0.05, 0, TAU, 0, 16);
    st(c, ink, lw * 1.05);
    B(c);
    PL(
      c,
      ok,
      F,
      [
        [-0.046, -0.665],
        [0.046, -0.665],
        [0.038, -0.625],
        [-0.038, -0.625],
      ],
      1,
    );
    st(c, ink, lw * 1.1);

    // Gimbal rings — sculpted double bands with shading bevels, engraved degree ticks, and pivot pins.
    const t1 = p * 1.25 + 0.4,
      t2 = -p * 0.9 + 1.1,
      r1 = 0.47,
      r2 = 0.39,
      F0 = F;
    F = mk(cx, yy + U * 0.05, U * 1.45);
    const drawBand = (rx, ry, thick, col, wd, withTicks) => {
      const rxI = Math.max(0.006, rx - thick),
        ryI = Math.max(0.006, ry - thick);
      const o = ellP(0, 0, rx, ry, 72),
        inn = ellP(0, 0, rxI, ryI, 72);
      // Shaded bevel cuts following contour on lower-right side
      B(c);
      for (let k = 0; k < 160; k++) {
        const angle = (TAU * k) / 160;
        if (Math.cos(angle - 0.85) < -0.15) continue;
        L(
          c,
          ok,
          F,
          Math.cos(angle) * rx,
          Math.sin(angle) * ry,
          Math.cos(angle + 0.018) * rxI,
          Math.sin(angle + 0.018) * ryI,
        );
      }
      st(c, ink2, lw * 0.5);
      // Crisp engraved degree marks along the ring face
      if (withTicks) {
        B(c);
        for (let k = 0; k < 24; k++) {
          const angle = (TAU * k) / 24;
          const f = k % 6 === 0 ? 0.85 : 0.45;
          L(
            c,
            ok,
            F,
            Math.cos(angle) * rx,
            Math.sin(angle) * ry,
            Math.cos(angle) * (rx - thick * f),
            Math.sin(angle) * (ry - thick * f),
          );
        }
        st(c, ink, lw * 0.6);
      }
      // Assertive outer and inner band contours
      B(c);
      PL(c, ok, F, o, 1);
      PL(c, ok, F, inn, 1);
      st(c, col, wd);
    };
    const r1x = Math.max(0.045, Math.abs(Math.cos(t1)) * r1),
      r2y = Math.max(0.045, Math.abs(Math.cos(t2)) * r2);
    // Draw outer gimbal ring, then inner ring (with crisp paper halo under inner ring crossings)
    drawBand(r1x, r1, 0.036, ink, lw * 1.15, true);
    drawBand(r2, r2y, 0.032, ink, lw * 1.0, false);

    // Pivot pin collars at north/south and east/west bearings
    const pins = [
      [0, -r1 + 0.018, 0.024],
      [0, r1 - 0.018, 0.024],
      [-r2 + 0.016, 0, 0.02],
      [r2 - 0.016, 0, 0.02],
    ];
    for (const [px0, py0, pr] of pins) {
      fillL(c, F, ellP(px0, py0, pr, pr, 16), paper);
      B(c);
      EL(c, ok, F, px0, py0, pr, pr, 0, TAU, 0, 16);
      st(c, ink, lw * 0.9);
      B(c);
      DOT(c, ok, F, px0, py0, pr * 0.45, U);
      c.fillStyle = ink;
      c.fill();
    }

    // Hourglass: refined blown-glass bulbs, continuous flanking rods, turned caps, sculpted sand cones
    const hg = [];
    for (let i = 0; i <= 24; i++) {
      const v = -0.268 + (i / 24) * 0.536,
        q = Math.abs(v) / 0.268;
      hg.push([0.022 + 0.102 * Math.pow(q, 0.58) * (1 - Math.pow(q, 6.5) * 0.26), v]);
    }
    const out = hg.concat(
      hg
        .slice()
        .reverse()
        .map((q) => [-q[0], q[1]]),
    );
    fillL(c, F, out, paper);

    const fs = 0.5 + 0.35 * Math.sin(p * 0.9 + O.i),
      ins = inP(out),
      topSandLevel = -0.24 + 0.17 * (1 - fs),
      botPeak = 0.25 - 0.155 * (1 - fs) * 1.15 - 0.02;

    // Warm spot-color sand washes strictly clamped inside the blown-glass bulb contour
    const bulbHalfW = (v) => {
      const q = Math.min(1, Math.abs(v) / 0.268);
      return 0.022 + 0.102 * Math.pow(q, 0.58) * (1 - Math.pow(q, 6.5) * 0.26);
    };
    c.save();
    c.globalAlpha = 0.34;
    const upperSand = out.filter(([, y]) => y <= -0.025 && y >= topSandLevel);
    if (upperSand.length > 2) {
      const hwTop = bulbHalfW(topSandLevel) * 0.96;
      const upperPts = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12,
          u = -hwTop + t * hwTop * 2,
          dip = 0.022 * Math.exp(-((u / 0.045) ** 2));
        upperPts.push([u, Math.min(-0.032, topSandLevel + dip)]);
      }
      const lowerClip = [
        [bulbHalfW(-0.026) * 0.95, -0.026],
        [-bulbHalfW(-0.026) * 0.95, -0.026],
      ];
      fillL(c, F, upperPts.concat(lowerClip), acc);
    }
    const hwB0 = bulbHalfW(0.245) * 0.96,
      hwB1 = bulbHalfW(0.268) * 0.96;
    const lowerSand = [
      [-hwB0, 0.245],
      [0, botPeak],
      [hwB0, 0.245],
      [hwB1, 0.266],
      [-hwB1, 0.266],
    ];
    fillL(c, F, lowerSand, acc);
    c.restore();

    // Fine sand grain etching & falling stream
    B(c);
    HT(
      c,
      ok,
      F,
      (u, v) => {
        const dip = 0.022 * Math.exp(-((u / 0.045) ** 2));
        return ins(u, v) && v < -0.026 && v > topSandLevel + dip;
      },
      [-0.13, -0.27, 0.13, 0],
      0.52,
      0.019,
    );
    HT(
      c,
      ok,
      F,
      (u, v) => ins(u, v) && v > botPeak + Math.abs(u) * 1.15,
      [-0.13, 0, 0.13, 0.27],
      0.52,
      0.019,
    );
    L(c, ok, F, 0, -0.025, 0, botPeak + 0.02);
    // Tiny falling grain specks along stream
    DOT(c, ok, F, 0.008, 0.03, 0.004, U);
    DOT(c, ok, F, -0.007, 0.085, 0.0035, U);
    st(c, acc, lw * 0.85);

    // Subtle glass specular highlights along the left curve of both bulbs
    B(c);
    CV(c, ok, F, 14, (t) => {
      const v = -0.23 + t * 0.15,
        q = Math.abs(v) / 0.268;
      return [-(0.016 + 0.078 * Math.pow(q, 0.58) * (1 - Math.pow(q, 6.5) * 0.26)), v];
    });
    CV(c, ok, F, 14, (t) => {
      const v = 0.08 + t * 0.15,
        q = Math.abs(v) / 0.268;
      return [-(0.016 + 0.078 * Math.pow(q, 0.58) * (1 - Math.pow(q, 6.5) * 0.26)), v];
    });
    st(c, ink2, lw * 0.5);

    // Right-side shadow contour hatch inside glass bulbs
    B(c);
    HT(
      c,
      ok,
      F,
      (u, v) => ins(u, v) && u > 0.045 && Math.abs(v) > 0.08,
      [0.03, -0.27, 0.13, 0.27],
      -0.9,
      0.022,
    );
    st(c, ink2, lw * 0.4);

    // Assertive glass outline
    B(c);
    PL(c, ok, F, out, 1);
    st(c, ink, lw * 1.12);

    // Turned brass end-caps with continuous flanking colonnettes (bug fixed: rods now meet cleanly at waist!)
    for (const sign of [-1, 1]) {
      const cap = [
        [-0.158, sign * 0.266],
        [0.158, sign * 0.266],
        [0.164, sign * 0.284],
        [0.15, sign * 0.304],
        [-0.15, sign * 0.304],
        [-0.164, sign * 0.284],
      ];
      fillL(c, F, cap, paper);
      B(c);
      PL(c, ok, F, cap, 1);
      L(c, ok, F, -0.158, sign * 0.284, 0.158, sign * 0.284);
      st(c, ink, lw * 1.0);
      // Small finial screws on cap corners
      for (const side of [-1, 1]) {
        fillL(c, F, ellP(side * 0.132, sign * 0.314, 0.014, 0.011, 10), paper);
        B(c);
        EL(c, ok, F, side * 0.132, sign * 0.314, 0.014, 0.011, 0, TAU, 0, 10);
        st(c, ink, lw * 0.8);
      }
    }
    // Flanking continuous vertical rods with small turned waist collars at y = 0
    for (const side of [-1, 1]) {
      const rx = side * 0.132;
      B(c);
      L(c, ok, F, rx - 0.008, -0.266, rx - 0.008, 0.266);
      L(c, ok, F, rx + 0.008, -0.266, rx + 0.008, 0.266);
      st(c, ink, lw * 0.85);
      fillL(
        c,
        F,
        [
          [rx - 0.016, -0.018],
          [rx + 0.016, -0.018],
          [rx + 0.016, 0.018],
          [rx - 0.016, 0.018],
        ],
        paper,
      );
      B(c);
      PL(
        c,
        ok,
        F,
        [
          [rx - 0.016, -0.018],
          [rx + 0.016, -0.018],
          [rx + 0.016, 0.018],
          [rx - 0.016, 0.018],
        ],
        1,
      );
      st(c, ink, lw * 0.8);
    }

    // McGonagall's antique padlock, clamped cleanly over the lower-right outer ring
    const lk = sm(a * 1.7 - 0.5),
      lx = 0.26,
      ly = 0.36 + (1 - lk) * 0.25;
    if (lk > 0.01) {
      c.globalAlpha = lk;
      // Arched heavy double-contour shackle
      B(c);
      EL(c, ok, F, lx, ly + 0.005, 0.056, 0.072, PI, TAU, 0, 20);
      EL(c, ok, F, lx, ly + 0.005, 0.036, 0.052, PI, TAU, 0, 20);
      st(c, ink, lw * 1.0);
      // Chamfered brass padlock body
      const ch = 0.018,
        bw = 0.088,
        bh = 0.132;
      const body = [
        [lx - bw + ch, ly],
        [lx + bw - ch, ly],
        [lx + bw, ly + ch],
        [lx + bw, ly + bh - ch],
        [lx + bw - ch, ly + bh],
        [lx - bw + ch, ly + bh],
        [lx - bw, ly + bh - ch],
        [lx - bw, ly + ch],
      ];
      fillL(c, F, body, paper);
      c.save();
      c.globalAlpha = lk * 0.22;
      fillL(c, F, body, acc);
      c.restore();
      // Shaded right/bottom bevel hatch on lock body
      const insLock = inP(body);
      B(c);
      HT(
        c,
        ok,
        F,
        (u, v) => insLock(u, v) && (u > lx + bw * 0.48 || v > ly + bh * 0.8),
        [lx - bw, ly, lx + bw, ly + bh],
        -0.75,
        0.018,
      );
      st(c, acc, lw * 0.55);
      // Inner frame, corner rivets, and keyhole escutcheon
      B(c);
      PL(c, ok, F, body, 1);
      st(c, acc, lw * 1.25);
      B(c);
      DOT(c, ok, F, lx - bw + 0.025, ly + 0.025, 0.006, U);
      DOT(c, ok, F, lx + bw - 0.025, ly + 0.025, 0.006, U);
      DOT(c, ok, F, lx - bw + 0.025, ly + bh - 0.025, 0.006, U);
      DOT(c, ok, F, lx + bw - 0.025, ly + bh - 0.025, 0.006, U);
      c.fillStyle = ink;
      c.fill();
      // Keyhole
      const kh = [
        [lx - 0.009, ly + 0.068],
        [lx + 0.009, ly + 0.068],
        [lx + 0.015, ly + 0.102],
        [lx - 0.015, ly + 0.102],
      ];
      fillL(c, F, kh, ink);
      B(c);
      DOT(c, ok, F, lx, ly + 0.058, 0.013, U);
      c.fillStyle = ink;
      c.fill();
      c.globalAlpha = e;
    }

    // The mokeskin pouch: gathered leather drawstring sack, emerging potion vial & scroll, resting coin
    F = F0;
    const px = Math.min(0.95, (w - cx) / U - 0.42),
      py = 0.72,
      pg = sm(a * 1.5 - 0.25);
    if (pg > 0.01) {
      c.globalAlpha = pg;
      // Contact shadow ellipse beneath the pouch and spilled coin
      B(c);
      HT(
        c,
        ok,
        F,
        (u, v) => ((u - px - 0.02) / 0.28) ** 2 + ((v - (py + 0.37)) / 0.048) ** 2 < 1,
        [px - 0.3, py + 0.31, px + 0.35, py + 0.43],
        0.04,
        0.018,
      );
      HT(
        c,
        ok,
        F,
        (u, v) => ((u - (px + 0.32)) / 0.07) ** 2 + ((v - (py + 0.385)) / 0.022) ** 2 < 1,
        [px + 0.24, py + 0.35, px + 0.42, py + 0.42],
        0.04,
        0.014,
      );
      st(c, ink2, lw * 0.55);

      // Emerging items tucked behind the pouch collar: corked potion vial (left) & parchment scroll (right)
      const it = sm(a * 1.8 - 0.6),
        vy = py - 0.06 - 0.16 * it;
      // Corked blown-glass vial
      const vialBody = ellP(px - 0.095, vy + 0.175, 0.062, 0.062, 20);
      fillL(c, F, vialBody, paper);
      fillL(
        c,
        F,
        [
          [px - 0.125, vy + 0.015],
          [px - 0.065, vy + 0.015],
          [px - 0.065, vy + 0.135],
          [px - 0.125, vy + 0.135],
        ],
        paper,
      );
      c.save();
      c.globalAlpha = pg * 0.28;
      fillL(
        c,
        F,
        vialBody.filter(([, qy]) => qy > vy + 0.165),
        acc,
      );
      c.restore();
      B(c);
      PL(
        c,
        ok,
        F,
        [
          [px - 0.122, vy + 0.125],
          [px - 0.122, vy + 0.015],
          [px - 0.068, vy + 0.015],
          [px - 0.068, vy + 0.125],
        ],
        0,
      );
      EL(c, ok, F, px - 0.095, vy + 0.015, 0.033, 0.01, 0, TAU, 0, 14);
      EL(c, ok, F, px - 0.095, vy + 0.175, 0.06, 0.06, 0, TAU, 0, 20);
      // Cork stopper
      PL(
        c,
        ok,
        F,
        [
          [px - 0.116, vy + 0.012],
          [px - 0.122, vy - 0.032],
          [px - 0.068, vy - 0.032],
          [px - 0.074, vy + 0.012],
        ],
        1,
      );
      st(c, ink, lw * 0.95);
      B(c);
      EL(c, ok, F, px - 0.095, vy + 0.17, 0.048, 0.01, 0, PI, 0, 14);
      st(c, acc, lw * 0.75);

      // Rolled brass spyglass/scroll emerging to the right
      const scrollPoly = [
        [px + 0.025, py - 0.01],
        [px + 0.055, vy - 0.035],
        [px + 0.125, vy - 0.015],
        [px + 0.105, py + 0.01],
      ];
      fillL(c, F, scrollPoly, paper);
      B(c);
      PL(c, ok, F, scrollPoly, 1);
      EL(c, ok, F, px + 0.09, vy - 0.025, 0.037, 0.013, 0, TAU, 0.28, 16);
      EL(c, ok, F, px + 0.09, vy - 0.025, 0.02, 0.007, 0, TAU, 0.28, 12);
      L(c, ok, F, px + 0.05, vy + 0.035, px + 0.118, vy + 0.055);
      st(c, ink, lw * 0.95);

      // Gathered mokeskin pouch body with organic slumped bottom
      const pouch = [];
      for (let i = 0; i <= 26; i++) {
        const t = i / 26,
          v = py - 0.01 + t * 0.39,
          bulge = Math.sin(Math.min(1, t * 1.18) * PI * 0.54) ** 1.35,
          tuck = t > 0.76 ? (t - 0.76) * 0.75 : 0,
          wd = 0.08 + 0.195 * bulge - tuck + 0.012 * Math.sin(t * 11);
        pouch.push([px + wd, v]);
      }
      const sack = pouch.concat(
        pouch
          .slice()
          .reverse()
          .map((q) => [2 * px - q[0] + 0.01 * Math.sin(q[1] * 8), q[1]]),
      );
      fillL(c, F, sack, paper);
      // Curved leather volume hatching wrapping around the right belly
      const inSack = inP(sack);
      B(c);
      HT(
        c,
        ok,
        F,
        (u, v) => inSack(u, v) && (u - px > -0.04 + (v - py) * 0.12 || v > py + 0.29),
        [px - 0.28, py, px + 0.29, py + 0.39],
        -0.78,
        0.026,
      );
      HT(
        c,
        ok,
        F,
        (u, v) => inSack(u, v) && u - px > 0.08 && v > py + 0.18,
        [px, py + 0.15, px + 0.29, py + 0.39],
        0.35,
        0.032,
      );
      st(c, ink2, lw * 0.48);

      // Pleat folds radiating down from the drawstring throat
      B(c);
      PL(c, ok, F, sack, 1);
      // Gathered throat lip & ruffle
      CV(c, ok, F, 24, (t) => [px - 0.095 + t * 0.19, py - 0.01 + 0.018 * Math.sin(t * PI * 3)]);
      for (let k = 0; k < 6; k++) {
        const u = px - 0.072 + k * 0.029;
        CV(c, ok, F, 10, (t) => [u + (u - px) * t * 1.45, py + 0.015 + t * 0.135]);
      }
      st(c, ink, lw * 1.0);

      // Drawstring cord wrapping neck + toggle bead & dangling tassel loop
      B(c);
      EL(c, ok, F, px, py + 0.025, 0.094, 0.022, 0.08, PI - 0.08, 0, 18);
      CV(c, ok, F, 18, (t) => [px + 0.088 + t * 0.165, py + 0.028 + Math.sin(t * PI) * 0.095 + t * 0.085]);
      CV(c, ok, F, 16, (t) => [px + 0.082 + t * 0.13, py + 0.034 + Math.sin(t * PI) * 0.065 + t * 0.11]);
      st(c, acc, lw * 0.95);
      fillL(c, F, ellP(px + 0.245, py + 0.125, 0.02, 0.028, 12), paper);
      B(c);
      EL(c, ok, F, px + 0.245, py + 0.125, 0.02, 0.028, 0, TAU, 0, 12);
      st(c, ink, lw * 0.85);

      // Spilled gold coin / Galleon resting flat with milled rim thickness
      const cu = px + 0.315,
        cv = py + 0.365;
      const coinTop = ellP(cu, cv, 0.055, 0.021, 18);
      fillL(c, F, coinTop, paper);
      c.save();
      c.globalAlpha = pg * 0.28;
      fillL(c, F, coinTop, acc);
      c.restore();
      B(c);
      PL(c, ok, F, coinTop, 1);
      EL(c, ok, F, cu, cv, 0.038, 0.013, 0, TAU, 0, 14);
      EL(c, ok, F, cu, cv + 0.016, 0.055, 0.021, 0, PI, 0, 16);
      L(c, ok, F, cu - 0.055, cv, cu - 0.055, cv + 0.016);
      L(c, ok, F, cu + 0.055, cv, cu + 0.055, cv + 0.016);
      st(c, acc, lw * 0.95);
      c.globalAlpha = 1;
    }
    c.restore();
  }
  /* The War of Three Armies: Sunshine Regiment (smiley), Dragon Army, Chaos Legion; and a cup of Comed-Tea */

  /* Ch. 7: Muggles reached the Moon. Lunar surface, the lunar module, a bootprint, Earth in the sky */

  K.register('hpmor', { id: 'turner', label: 'Time-Turner', draw: G(turner) });

  /* ======================= THE WHEEL OF TIME ======================= */
  /* seven spokes for seven Ages, the Great Serpent biting its tail round the rim, threads of the Pattern running through */
  function wheel(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = w * 0.71,
      yy = cy + dp * U * 0.1,
      F = mk(cx, yy, U),
      rot = p * 0.5,
      e = sm(a * 1.4);
    const Rr = 0.85,
      xl = -(cx - w * 0.3) / U,
      xr = (w - 14 - cx) / U;

    c.save();
    // Threads of the Pattern: graceful warp lines gathering through the wheel hub and braiding smoothly outward
    const gT = sm(a * 1.2);
    for (let j = 0; j < 9; j++) {
      const ta = j === 3,
        ph = j * 0.82,
        y0 = (j - 4) * 0.162;
      B(c);
      CV(c, ok, F, 150, (t) => {
        const u = xl + (xr - xl) * t;
        if (t > gT) return null;
        const pin = Math.exp(-u * u * 1.85),
          braid =
            u > 0
              ? (0.048 * Math.sin(u * 6.8 + j * 1.1 + p * 1.6) + 0.016 * Math.sin(u * 13.5 - j)) * (1 - pin)
              : 0.05 * Math.sin(u * 2.8 + ph + p);
        return [u, y0 * (1 - pin * 0.78) + braid];
      });
      st(c, ta ? acc : ink2, ta ? lw * 1.4 : lw * (j % 2 ? 0.58 : 0.72));
    }
    // Delicate echo of acc on an adjacent secondary thread crossing near the wheel
    B(c);
    CV(c, ok, F, 80, (t) => {
      const u = -0.9 + t * 2.0;
      const pin = Math.exp(-u * u * 1.9);
      return [u, (1 - 4) * 0.162 * 0.35 * (1 - pin * 0.78) + 0.04 * Math.sin(u * 5.2 + p * 1.4) * (1 - pin)];
    });
    c.globalAlpha = 0.28 * gT;
    st(c, acc, lw * 0.75);
    c.globalAlpha = 1;

    // Wheel rim (felloe segments + outer iron tire band)
    const r1 = Rr,
      r2 = Rr * 0.815,
      ann = [];
    for (let i = 0; i <= 72; i++) ann.push([Math.cos((i / 72) * TAU) * r1, Math.sin((i / 72) * TAU) * r1]);
    for (let i = 72; i >= 0; i--) ann.push([Math.cos((i / 72) * TAU) * r2, Math.sin((i / 72) * TAU) * r2]);
    c.globalAlpha = e;
    fillL(c, F, ann, paper);

    // Subtle localized directional wood/metal hatching on lower-right rim face
    B(c);
    HT(
      c,
      ok,
      F,
      (u, v) => {
        const d = Math.hypot(u, v);
        return d > r2 * 1.035 && d < r1 * 0.95 && u * 0.7 + v * 0.72 > -0.05;
      },
      [-r1, -r1, r1, r1],
      0.78,
      0.025,
    );
    HT(
      c,
      ok,
      F,
      (u, v) => {
        const d = Math.hypot(u, v);
        return d > r2 * 1.035 && d < r1 * 0.95 && u * 0.7 + v * 0.72 > 0.45;
      },
      [-r1, -r1, r1, r1],
      -0.6,
      0.032,
    );
    st(c, ink2, lw * 0.46);

    // Felloe joints aligned mid-way between the 7 spokes, plus riveted iron tire plates
    B(c);
    for (const r of [r1, r1 * 0.955, r2 * 1.038, r2]) EL(c, ok, F, 0, 0, r, r, rot, rot + TAU * e, 0, 96);
    for (let k = 0; k < 7; k++) {
      if (k / 7 > e) continue;
      const an = rot + ((k + 0.5) / 7) * TAU + 0.2;
      L(
        c,
        ok,
        F,
        Math.cos(an) * r2 * 1.038,
        Math.sin(an) * r2 * 1.038,
        Math.cos(an) * r1 * 0.955,
        Math.sin(an) * r1 * 0.955,
      );
      // Tire rivet on each felloe seam
      const rm = (r1 * 0.955 + r1) * 0.5;
      DOT(c, ok, F, Math.cos(an) * rm, Math.sin(an) * rm, 0.0085, U);
    }
    st(c, ink, lw * 1.05);

    // Seven turned wooden spokes with collared bead turnings and mortise sockets
    const g = sm(a * 1.6 - 0.25),
      hub = 0.168;
    for (let k = 0; k < 7; k++) {
      const an = rot + (k / 7) * TAU + 0.2,
        ca = Math.cos(an),
        sa = Math.sin(an),
        nx = -sa,
        ny = ca,
        L1 = hub + (r2 - hub) * g;
      // Lathe-turned profile: collared base, gentle taper, decorative midpoint bead with flanking rings, flared tenon
      const W = (t) => {
        const base = 0.036 - 0.011 * t;
        const collar = 0.012 * Math.exp(-(((t - 0.12) / 0.045) ** 2));
        const bead = 0.022 * Math.exp(-(((t - 0.52) / 0.075) ** 2));
        const ring1 = 0.01 * Math.exp(-(((t - 0.42) / 0.025) ** 2));
        const ring2 = 0.01 * Math.exp(-(((t - 0.62) / 0.025) ** 2));
        const tenon = 0.011 * Math.exp(-(((t - 0.93) / 0.05) ** 2));
        return base + collar + bead + ring1 + ring2 + tenon;
      };
      const leftSide = [],
        rightSide = [];
      for (let i = 0; i <= 32; i++) {
        const t = i / 32,
          r = hub + (L1 - hub) * t,
          ww = W(t);
        leftSide.push([ca * r + nx * ww, sa * r + ny * ww]);
        rightSide.push([ca * r - nx * ww, sa * r - ny * ww]);
      }
      const spokePoly = leftSide.concat(rightSide.slice().reverse());
      fillL(c, F, spokePoly, paper);
      // Shaded longitudinal side grain/etching along one half of each turned spoke
      B(c);
      for (const ft of [0.16, 0.22, 0.28, 0.34, 0.68, 0.74, 0.8]) {
        if (ft > g) continue;
        const r = hub + (L1 - hub) * ft;
        L(c, ok, F, ca * r + nx * W(ft) * 0.15, sa * r + ny * W(ft) * 0.15, ca * r + nx * W(ft) * 0.92, sa * r + ny * W(ft) * 0.92);
      }
      CV(c, ok, F, 18, (t) => {
        const r = hub + (L1 - hub) * (0.14 + t * 0.76);
        return [ca * r + nx * W(0.14 + t * 0.76) * 0.45, sa * r + ny * W(0.14 + t * 0.76) * 0.45];
      });
      st(c, ink2, lw * 0.5);
      // Assertive turned contour + lathe collar lines
      B(c);
      PL(c, ok, F, leftSide, 0);
      PL(c, ok, F, rightSide, 0);
      for (const rt of [0.12, 0.42, 0.52, 0.62, 0.91]) {
        if (g < rt + 0.05) continue;
        const r = hub + (L1 - hub) * rt,
          ww = W(rt);
        L(c, ok, F, ca * r - nx * ww, sa * r - ny * ww, ca * r + nx * ww, sa * r + ny * ww);
      }
      st(c, ink, lw * 0.98);
    }

    // Multi-tiered turned hub (nave) with brass ferrules and cabochon acc jewel
    fillL(c, F, ellP(0, 0, hub * g, hub * g, 36), paper);
    B(c);
    HT(
      c,
      ok,
      F,
      (u, v) => Math.hypot(u, v) < hub * g * 0.94 && Math.hypot(u, v) > hub * g * 0.46 && u + v > 0.02,
      [-hub, -hub, hub, hub],
      0.8,
      0.02,
    );
    st(c, ink2, lw * 0.5);
    B(c);
    for (const r of [hub, hub * 0.74, hub * 0.46, hub * 0.28]) EL(c, ok, F, 0, 0, r * g, r * g, 0, TAU, 0, 32);
    st(c, ink, lw * 1.15);
    B(c);
    DOT(c, ok, F, 0, 0, 0.042 * g, U);
    c.fillStyle = acc;
    c.fill();
    B(c);
    DOT(c, ok, F, -0.012 * g, -0.012 * g, 0.012 * g, U);
    c.fillStyle = paper;
    c.fill();

    // The Great Serpent (Ouroboros): continuous full-circle body with scales, gripping its OWN tail in its jaws!
    const sg = sm(a * 1.5 - 0.35);
    if (sg > 0.01) {
      const sr = r1 + 0.088,
        h0 = rot * 0.3 - PI / 2 + 0.14;
      // Subtle contact shadow cast by the serpent onto the rim edge
      B(c);
      for (let i = 0; i < 60; i++) {
        const t = i / 60,
          an = h0 + TAU * t * sg;
        if (Math.sin(an) + Math.cos(an) < -0.3) continue;
        L(c, ok, F, Math.cos(an) * r1, Math.sin(an) * r1, Math.cos(an) * (sr - 0.018), Math.sin(an) * (sr - 0.018));
      }
      st(c, ink2, lw * 0.45);

      // Wrap a full ~1.01 * TAU so the slim tail tip slips directly INTO the serpent's mouth (no floating gap!)
      const span = TAU * 1.005 * sg,
        wd = (t) => 0.068 * Math.pow(1 - t * 0.8, 0.85) + 0.01;
      const P1 = [],
        P2 = [];
      for (let i = 0; i <= 140; i++) {
        const t = i / 140,
          an = h0 + span * t,
          und = 0.008 * Math.sin(t * PI * 10);
        P1.push([Math.cos(an) * (sr + und + wd(t)), Math.sin(an) * (sr + und + wd(t))]);
        P2.push([Math.cos(an) * (sr + und - wd(t)), Math.sin(an) * (sr + und - wd(t))]);
      }
      const body = P1.concat(P2.slice().reverse());
      fillL(c, F, body, paper);

      // Delicate ventral belly plates on inner edge hugging the rim
      B(c);
      for (let i = 4; i < 134; i += 2) {
        const t = i / 140,
          an = h0 + span * t,
          und = 0.008 * Math.sin(t * PI * 10),
          ww = wd(t),
          rIn = sr + und - ww,
          rMid = sr + und - ww * 0.35;
        L(c, ok, F, Math.cos(an) * rIn, Math.sin(an) * rIn, Math.cos(an) * rMid, Math.sin(an) * rMid);
      }
      st(c, ink2, lw * 0.55);

      // Overlapping dorsal crescent scales along the outer curve
      B(c);
      for (let i = 4; i < 130; i += 4) {
        const t = i / 140,
          an = h0 + span * t,
          und = 0.008 * Math.sin(t * PI * 10),
          ww = wd(t),
          da = 0.025 + 0.01 * (1 - t);
        CV(c, ok, F, 6, (s) => {
          const rr = sr + und - ww * 0.3 + ww * 1.25 * s;
          const aa = an + Math.sin(s * PI) * da;
          return [Math.cos(aa) * rr, Math.sin(aa) * rr];
        });
      }
      st(c, ink2, lw * 0.65);

      // Body silhouette contours
      B(c);
      PL(c, ok, F, P1);
      PL(c, ok, F, P2);
      st(c, ink, lw * 1.05);

      // Sculpted Serpent Head biting its tail cleanly: neck attaches at h0 (+along goes counter-clockwise into the approaching tail!).
      const hx = Math.cos(h0) * sr,
        hy = Math.sin(h0) * sr,
        tx = Math.sin(h0), // points counter-clockwise (forward from mouth toward the incoming tail)
        ty = -Math.cos(h0),
        nx = Math.cos(h0), // outward radial normal
        ny = Math.sin(h0);
      const pt = (along, across) => [hx + tx * along + nx * across, hy + ty * along + ny * across];

      // Upper jaw / skull crest sweeping forward (+tx) over the incoming tail
      const skull = [
        pt(-0.05, 0.072),
        pt(0.06, 0.112),
        pt(0.18, 0.092),
        pt(0.255, 0.036),
        pt(0.215, 0.008),
        pt(0.065, 0.022),
        pt(0.01, 0.002),
      ];
      // Lower jaw cradling beneath the incoming tail tip
      const jaw = [
        pt(-0.04, -0.066),
        pt(0.08, -0.08),
        pt(0.2, -0.052),
        pt(0.225, -0.022),
        pt(0.11, -0.012),
        pt(0.02, -0.002),
      ];
      // Lower jaw behind tail edge, then upper jaw gripping over top
      fillL(c, F, jaw, paper);
      c.save();
      c.globalAlpha = 0.25;
      fillL(c, F, jaw, acc);
      c.restore();
      B(c);
      PL(c, ok, F, jaw, 1);
      st(c, ink, lw * 1.15);

      fillL(c, F, skull, paper);
      c.save();
      c.globalAlpha = 0.34;
      fillL(c, F, skull, acc);
      c.restore();
      // Swept brow & neck horn crest angling back toward the neck
      B(c);
      PL(c, ok, F, skull, 1);
      PL(c, ok, F, [pt(0.06, 0.1), pt(-0.045, 0.138), pt(-0.01, 0.072)]);
      // Nostril & tiny upper fang clamping the tail
      L(c, ok, F, ...pt(0.202, 0.026), ...pt(0.186, -0.01));
      st(c, ink, lw * 1.25);

      // Fierce almond serpent eye in acc with dark slit pupil
      B(c);
      EL(c, ok, F, ...pt(0.115, 0.058), 0.022, 0.014, 0, TAU, h0 - PI / 2 + 0.16, 12);
      c.fillStyle = acc;
      c.fill();
      st(c, ink, lw * 0.7);
      B(c);
      DOT(c, ok, F, ...pt(0.12, 0.06), 0.006, U);
      c.fillStyle = ink;
      c.fill();
    }
    c.restore();
  }
  /* the Banner of Light: the Flame of Tar Valon and the Dragon's Fang on crimson, hung from a cross-bar, lifting in the wind */

  /* Tar Valon: the White Tower on its island in the Erinin, Shining Walls, bridges; Dragonmount's broken smoking peak beyond */

  K.register('wheeloftime', { id: 'wheel', label: 'Seven Spokes', draw: G(wheel) });

  /* ======================= TOMORROW, AND TOMORROW, AND TOMORROW ======================= */
  const PX = (c, ok, F, u, v, s) => {
    const [x0, y0] = F(u, v),
      [x1, y1] = F(u + s, v + s);
    if (ok((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) * 0.7)) c.rect(x0, y0, x1 - x0, y1 - y0);
  };
  /* a child sprite (Ichigo), 7 x 10 pixels, drawn in local units from its top-left */
  const CHILD = [
    '..xxx..',
    '.xxxxx.',
    '.x.x.x.',
    '.xxxxx.',
    '..xxx..',
    '.xxxxx.',
    'x.xxx.x',
    '..xxx..',
    '..x.x..',
    '.xx.xx.',
  ];
  function sprite(c, ok, F, u, v, s, col, paper) {
    c.beginPath();
    CHILD.forEach((r, j) => {
      for (let i = 0; i < 7; i++) if (r[i] == 'x') PX(c, ok, F, u + i * s, v + j * s, s);
    });
    c.fillStyle = col;
    c.fill();
  }
  /* Ichigo, a child of the sea: Hokusai's Great Wave (the book's cover and the game's inspiration) breaking into pixels */
  function wave(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O) * 1.18,
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = w * 0.68,
      yb = cy + U * 0.55,
      F = mk(cx, yb, U),
      xl = -(cx - w * 0.3) / U,
      xr = (w - 14 - cx) / U,
      g = sm(a * 1.3),
      rise = (1 - sm(a * 1.2)) * 0.5;

    c.save();
    // Mount Fuji in the distant trough: graceful concave volcanic slopes, scalloped snow cap, ridge hatching
    const fu = Math.min(0.95, xr - 0.42),
      fh = 0.36;
    const fLeft = [],
      fRight = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      fLeft.push([fu - 0.46 + t * 0.4, 0.04 - fh * t ** 1.48]);
      fRight.push([fu + 0.06 + t * 0.4, -fh + fh * (1 - (1 - t) ** 1.48) + 0.04]);
    }
    const fuji = fLeft.concat(fRight);
    fillL(c, F, fuji, paper);
    // Shaded eastern slope and lower volcanic flank etching
    const inFuji = inP(fuji);
    const snowEdge = (u) => {
      const d = u - fu;
      return -fh * 0.56 + 0.032 * Math.sin(d * 28) + Math.abs(d) * 0.16;
    };
    B(c);
    HT(c, ok, F, (u, v) => inFuji(u, v) && v > snowEdge(u), [fu - 0.46, -fh, fu + 0.46, 0.05], 1.18, 0.022);
    HT(
      c,
      ok,
      F,
      (u, v) => inFuji(u, v) && v > snowEdge(u) && u > fu + 0.02,
      [fu, -fh, fu + 0.46, 0.05],
      0.55,
      0.03,
    );
    st(c, ink2, lw * 0.5);
    B(c);
    PL(c, ok, F, fuji, 0);
    CV(c, ok, F, 22, (t) => {
      const u = fu - 0.18 + t * 0.36;
      return [u, snowEdge(u)];
    });
    // Subtle crater ridge notches inside snow cap
    L(c, ok, F, fu - 0.03, -fh + 0.05, fu - 0.05, snowEdge(fu - 0.05) - 0.02);
    L(c, ok, F, fu + 0.02, -fh + 0.05, fu + 0.045, snowEdge(fu + 0.045) - 0.02);
    st(c, ink, lw * 1.0);

    // Distant horizon swell behind the boats (masked behind the wave and foreground swells)
    B(c);
    CV(c, ok, F, 70, (t) => {
      const u = xl + (xr - xl) * t;
      return [u, 0.03 + 0.022 * Math.sin(u * 4.5 + p * 1.2)];
    });
    st(c, ink2, lw * 0.55);

    // The Great Wave: dramatic Hokusai sweeping curl, smooth banding, shadowed hollow beneath the crest
    const sh = (q) => [q[0] - dp * 0.06, q[1] + rise];
    const ob = bez([-1.38, 0.12], [-1.24, -1.04], [-0.46, -1.68], [0.16, -1.16]),
      lip = bez([0.16, -1.16], [0.34, -0.96], [0.18, -0.70], [-0.08, -0.84]),
      inn = bez([-0.08, -0.84], [-0.58, -1.10], [-0.74, -0.28], [-0.04, 0.12]);
    const body = [];
    for (let i = 0; i <= 36; i++) body.push(sh(ob(i / 36)));
    for (let i = 1; i <= 14; i++) body.push(sh(lip(i / 14)));
    for (let i = 1; i <= 36; i++) body.push(sh(inn(i / 36)));
    c.globalAlpha = g;
    fillL(c, F, body, paper);

    // Flowing Hokusai current bands sweeping cleanly from base into the arching crest
    for (let k = 1; k < 10; k++) {
      const f = k / 10;
      const bandW = k % 3 === 0 ? lw * 0.92 : lw * 0.56;
      B(c);
      CV(c, ok, F, 44, (t) => {
        const A = ob(0.06 + t * 0.88),
          Bq = inn(1 - (0.04 + t * 0.9));
        // Ease non-linearly so bands swell gracefully through the wide body and converge at the lip
        const e = Math.pow(f, 0.85 + 0.35 * t);
        return sh([A[0] + (Bq[0] - A[0]) * e, A[1] + (Bq[1] - A[1]) * e]);
      });
      st(c, k % 3 === 0 ? ink : ink2, bandW);
    }

    // Shadowed hatching tucked inside the deep inner hollow under the curling crest
    const inWave = inP(body);
    B(c);
    HT(
      c,
      ok,
      F,
      (u, v) => {
        const s = sh([0, 0]);
        return inWave(u, v) && u > -0.78 + s[0] && v > -1.1 + s[1] && v < -0.45 + s[1] && u < -0.25 + s[0] + (v + 0.9) * 0.25;
      },
      [-1.1, -1.25, 0.1, 0.0],
      0.42,
      0.024,
    );
    st(c, ink2, lw * 0.45);

    // Crisp assertive wave body silhouette contour
    B(c);
    PL(c, ok, F, body, 1);
    st(c, ink, lw * 1.32);

    // Sculpted foam claws hooking cleanly off the curling crest, dissolving into crisp stair-stepped pixels
    const ps = 0.036,
      fg = sm(a * 1.6 - 0.3);
    // Clean foam cap along the crest back (drawn as solid stepped pixel silhouettes, not messy wire squares)
    const snap = (val) => Math.round(val / ps) * ps;
    for (let i = 0; i < 18; i++) {
      const t = 0.46 + (i / 17) * 0.54,
        q = sh(ob(t)),
        q2 = sh(ob(Math.min(1, t + 0.02))),
        dx = q2[0] - q[0],
        dy = q2[1] - q[1],
        dl = Math.hypot(dx, dy) || 1,
        nx = -dy / dl, // outward normal
        ny = dx / dl;
      const depth = t > 0.7 ? 2 : 1;
      for (let j = 0; j < depth; j++) {
        const pu0 = snap(q[0] + nx * (j * ps * 0.72)),
          pv0 = snap(q[1] + ny * (j * ps * 0.72));
        fillL(
          c,
          F,
          [
            [pu0, pv0],
            [pu0 + ps * fg, pv0],
            [pu0 + ps * fg, pv0 + ps * fg],
            [pu0, pv0 + ps * fg],
          ],
          paper,
        );
        B(c);
        PX(c, ok, F, pu0, pv0, ps * fg);
        st(c, ink, lw * 0.78);
      }
    }

    // Pixel claws: clean hooking wave fingers curling down off the front lip
    B(c);
    for (let k = 0; k < 7; k++) {
      const t = 0.64 + k * 0.055,
        q = sh(ob(Math.min(1, t)));
      let u = snap(q[0]),
        v = snap(q[1]);
      const steps = Math.round((3 + (k % 3) + (k === 6 ? 1 : 0)) * fg);
      const pts = [[u, v]];
      for (let j = 0; j < steps; j++) {
        u += ps * (j < 2 ? 1.0 : 0.35);
        pts.push([u, v]);
        v += ps * (j < 1 ? -0.35 : 0.95);
        pts.push([u, v]);
      }
      PL(c, ok, F, pts, 0);
    }
    st(c, ink, lw * 0.95);

    // Coherent pixel spray arc breaking away from the crest lip (no scattered random confetti rectangle)
    B(c);
    for (let i = 0; i < 28; i++) {
      if (R(i, 91) > fg) continue;
      const t = i / 28,
        q = sh(ob(0.62 + t * 0.38)),
        arc = t * 0.38,
        drift = ((p * 0.22 + R(i, 95)) % 1) * 0.14,
        u = snap(q[0] + 0.04 + arc * 0.65 + (R(i, 93) - 0.5) * 0.22),
        v = snap(q[1] - 0.04 - Math.sin(t * PI) * 0.24 - R(i, 94) * 0.16 + drift * 0.6),
        sz = ps * (0.48 + 0.42 * R(i, 96));
      PX(c, ok, F, u, v, sz);
    }
    c.fillStyle = acc;
    c.fill();

    // Long boats (oshiokuri-bune) cutting through the swells with bent rowers and dipping oars
    const boat = (bu, bv, len, rt, rowers) => {
      const Fb = mk(...F(bu, bv), U, rt);
      const top = [],
        bot = [];
      for (let i = 0; i <= 18; i++) {
        const t = i / 18,
          x = -len / 2 + len * t,
          sheer = -0.055 * (2 * t - 1) ** 2 - (t > 0.85 ? (t - 0.85) * 0.22 : 0) - (t < 0.1 ? (0.1 - t) * 0.16 : 0);
        top.push([x, sheer]);
        bot.push([x, 0.036 * Math.sin(t * PI) + 0.008]);
      }
      const hull = top.concat(bot.slice().reverse());
      fillL(c, Fb, hull, paper);
      // Hull strake and shaded belly band
      B(c);
      PL(c, ok, Fb, hull, 1);
      CV(c, ok, Fb, 14, (t) => {
        const x = -len * 0.42 + len * 0.84 * t;
        return [x, 0.014 * Math.sin(t * PI) - 0.008];
      });
      st(c, ink, lw * 0.92);
      // Rowers leaning forward together in crisp hunched silhouettes with oars angled into the swell
      B(c);
      for (let k = 0; k < rowers; k++) {
        const u = -len * 0.34 + k * (len * 0.68) / Math.max(1, rowers - 1);
        const y0 = -0.042;
        // Bent back & shoulder
        CV(c, ok, Fb, 6, (s) => [u - 0.012 + s * 0.038, y0 - s * 0.028 + 0.012 * Math.sin(s * PI)]);
        // Bowed head
        DOT(c, ok, Fb, u + 0.028, y0 - 0.038, 0.011, U);
        // Oar blade angling into the trough
        L(c, ok, Fb, u + 0.012, y0 - 0.014, u - 0.045, 0.065);
      }
      st(c, ink, lw * 0.82);
    };
    boat(-0.56, 0.09 + rise, 0.88, 0.28, 7);
    boat(0.45, 0.13, 0.72, -0.09, 6);

    // Overlapping foreground sculpted sea swells masking boat keels cleanly
    const drawSwell = (vBase, amp, freq, ph, hatch) => {
      const top = [],
        bot = [];
      for (let i = 0; i <= 48; i++) {
        const t = i / 48,
          u = xl + (xr - xl) * t,
          y = vBase + amp * Math.sin(u * freq + ph + p * 1.1) + amp * 0.3 * Math.sin(u * freq * 2.1 - ph);
        top.push([u, y]);
        bot.push([u, 0.68]);
      }
      fillL(c, F, top.concat(bot.slice().reverse()), paper);
      if (hatch) {
        B(c);
        for (let row = 1; row <= 2; row++) {
          CV(c, ok, F, 44, (t) => {
            const u = xl + (xr - xl) * t,
              y =
                vBase +
                row * 0.038 +
                amp * Math.sin(u * freq + ph + p * 1.1) +
                amp * 0.3 * Math.sin(u * freq * 2.1 - ph);
            return [u, y];
          });
        }
        st(c, ink2, lw * 0.45);
      }
      B(c);
      PL(c, ok, F, top, 0);
      st(c, ink, lw * 0.9);
    };
    drawSwell(0.18, 0.038, 4.4, 0.5, true);
    drawSwell(0.32, 0.044, 3.8, 2.2, true);
    drawSwell(0.46, 0.035, 4.8, 4.1, false);

    // Ichigo, adrift on a small wooden skiff, rendered crisp in spot color acc
    const ig = sm(a * 1.7 - 0.5);
    if (ig > 0.01) {
      const su = 0.16,
        sv = -0.14 + Math.sin(p * 2) * 0.025,
        ss = 0.019;
      c.globalAlpha = ig;
      // Wake ripples cradling the raft
      B(c);
      EL(c, ok, F, su + ss * 3.5, sv + ss * 12.2, 0.19, 0.028, 0, PI, 0, 20);
      EL(c, ok, F, su + ss * 3.5, sv + ss * 12.8, 0.25, 0.036, 0.15, PI - 0.15, 0, 20);
      st(c, ink2, lw * 0.65);
      // Small wooden skiff with rim lip
      const skiff = [
        [su - 0.065, sv + ss * 10.2],
        [su + ss * 7 + 0.065, sv + ss * 10.2],
        [su + ss * 7 + 0.032, sv + ss * 10.2 + 0.048],
        [su - 0.032, sv + ss * 10.2 + 0.048],
      ];
      fillL(c, F, skiff, paper);
      B(c);
      PL(c, ok, F, skiff, 1);
      L(c, ok, F, su - 0.052, sv + ss * 10.2 + 0.02, su + ss * 7 + 0.052, sv + ss * 10.2 + 0.02);
      st(c, ink, lw * 1.05);
      sprite(c, ok, F, su, sv, ss, acc, paper);
    }
    c.restore();
  }
  /* the children's hospital game room: CRT on a cart, an 8-bit console and two corded controllers, Sam's crutch, an IV pole */

  K.register('tomorrow3', { id: 'wave', label: "Ichigo's Wave", draw: G(wave) });

  /* ======================= THE YEARS OF LYNDON JOHNSON ======================= */
  /* "The Sad Irons": Hill Country farm, windmill, water buckets and a sad iron; the REA line strides in and the window lights */
  function lights(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = w * 0.7,
      hz = cy + U * 0.36,
      F = mk(cx, hz, U),
      xl = -(cx - w * 0.28) / U,
      xr = (w - 14 - cx) / U,
      g = sm(a * 1.3);

    c.save();
    // Rolling Hill Country limestone hills with organic cedar brake tufts and subtle slope contours
    const hill = (u, k) => -0.13 - 0.1 * Math.sin(u * 1.65 + k * 2 + dp * 0.15) - 0.048 * Math.sin(u * 4.1 + k);
    for (let k = 0; k < 2; k++) {
      B(c);
      CV(c, ok, F, 90, (t) => {
        const u = xl + (xr - xl) * t * g;
        return [u, hill(u, k) * (k ? 0.58 : 1) + k * 0.08];
      });
      st(c, k ? ink : ink2, k ? lw * 0.9 : lw * 0.65);
      // Soft limestone strata contour hint tucked beneath each ridge
      B(c);
      CV(c, ok, F, 60, (t) => {
        const u = xl + (xr - xl) * t * g;
        return [u, hill(u, k) * (k ? 0.58 : 1) + k * 0.08 + 0.045 + 0.01 * Math.sin(u * 7 + k)];
      });
      st(c, ink2, lw * 0.38);
    }
    // Varied cedar / live-oak clusters along the ridges (organic scalloped tufts, not identical triangles)
    for (let i = 0; i < 28; i++) {
      const u = xl + R(i, 101) * (xr - xl),
        k = i % 2,
        v = hill(u, k) * (k ? 0.58 : 1) + k * 0.08 + 0.004,
        z = (k ? 0.72 : 1.0) * (0.75 + R(i, 104) * 0.55);
      if (R(i, 102) > g || (u > -0.58 && u < 0.35 && k === 1)) continue;
      const th = 0.055 * z,
        tw = 0.036 * z;
      const tuft = [
        [u - tw, v - 0.014 * z],
        [u - tw * 0.85, v - th * 0.58],
        [u - tw * 0.25, v - th * 0.98],
        [u + tw * 0.22, v - th * 0.88],
        [u + tw * 0.78, v - th * 0.52],
        [u + tw, v - 0.014 * z],
      ];
      fillL(c, F, tuft, paper);
      B(c);
      PL(c, ok, F, tuft, 1);
      // Shaded lower-right tuft edge + stubby trunk
      L(c, ok, F, u + tw * 0.2, v - th * 0.2, u + tw * 0.72, v - th * 0.2);
      L(c, ok, F, u, v - 0.014 * z, u, v + 0.008);
      st(c, ink2, lw * 0.55);
    }

    // The REA line: wooden poles marching in from the distant hills with double cross-arms, insulators & catenary wires
    const pg = sm(a * 1.5 - 0.1),
      N = 7,
      P = [];
    for (let k = 0; k < N; k++) {
      const t = k / (N - 1),
        u = -1.28 + t * (Math.min(xr, 1.24) - 0.02 + 1.28),
        sc = 0.26 + 0.74 * t * t,
        base = -0.02 + 0.2 * t * t;
      P.push({ u, base, top: base - 1.28 * sc, sc, on: t <= pg * 1.05 });
    }
    // Sagging catenary power wires behind the farmhouse & windmill
    B(c);
    for (let k = 0; k < N - 1; k++) {
      const A = P[k],
        Bq = P[k + 1];
      if (!Bq.on) continue;
      for (const s of [-1, 0, 1]) {
        const ax = A.u + s * 0.145 * A.sc,
          bx = Bq.u + s * 0.145 * Bq.sc,
          ay = A.top + (s === 0 ? 0.015 : 0.065) * A.sc,
          by = Bq.top + (s === 0 ? 0.015 : 0.065) * Bq.sc;
        CV(c, ok, F, 24, (t) => [ax + (bx - ax) * t, ay + (by - ay) * t + 0.055 * Math.sin(t * PI) * (A.sc + Bq.sc)]);
      }
    }
    st(c, ink2, lw * 0.55);
    // Tapered poles with angled cross-arm braces and ceramic insulator pins
    for (const q of P) {
      if (!q.on) continue;
      const pw = 0.016 * q.sc;
      const pole = [
        [q.u - pw * 0.65, q.top],
        [q.u + pw * 0.65, q.top],
        [q.u + pw, q.base],
        [q.u - pw, q.base],
      ];
      fillL(c, F, pole, paper);
      B(c);
      PL(c, ok, F, pole, 1);
      // Cross-arm & diagonal braces
      const cyArm = q.top + 0.072 * q.sc,
        aw = 0.17 * q.sc;
      L(c, ok, F, q.u - aw, cyArm, q.u + aw, cyArm);
      L(c, ok, F, q.u - aw, cyArm + 0.016 * q.sc, q.u + aw, cyArm + 0.016 * q.sc);
      L(c, ok, F, q.u, cyArm + 0.095 * q.sc, q.u - aw * 0.52, cyArm + 0.012 * q.sc);
      L(c, ok, F, q.u, cyArm + 0.095 * q.sc, q.u + aw * 0.52, cyArm + 0.012 * q.sc);
      // Insulator knobs
      for (const s of [-1, 1]) {
        DOT(c, ok, F, q.u + s * 0.145 * q.sc, cyArm - 0.012 * q.sc, 0.01 * q.sc, U);
      }
      st(c, ink, lw * 0.92);
    }

    // Horizon ground line (broken gently where the house sits)
    B(c);
    CV(c, ok, F, 70, (t) => [xl + (xr - xl) * t, 0.12 + 0.008 * Math.sin(t * 24)]);
    st(c, ink, lw * 0.65);

    // Texas Aermotor Windmill: symmetrical 4-leg truss tower, curved turbine blades, braced tail fin
    const hu = -0.15,
      hv = 0.12,
      hw = 0.34,
      hh = 0.21,
      mu = hu + 0.56,
      mt = -0.74,
      mg = sm(a * 1.6 - 0.2);
    B(c);
    // Outer legs
    L(c, ok, F, mu - 0.135, hv + 0.02, mu - 0.018, mt);
    L(c, ok, F, mu + 0.135, hv + 0.02, mu + 0.018, mt);
    // Subtle rear inner legs for true 3D truss depth
    L(c, ok, F, mu - 0.052, hv + 0.02, mu - 0.006, mt);
    L(c, ok, F, mu + 0.052, hv + 0.02, mu + 0.006, mt);
    // Symmetrical horizontal girts and X-bracing per bay
    const bays = 5;
    for (let k = 0; k < bays; k++) {
      const t0 = k / bays,
        t1 = (k + 1) / bays,
        v0 = hv + 0.02 - (hv + 0.02 - mt) * t0,
        v1 = hv + 0.02 - (hv + 0.02 - mt) * t1,
        w0 = 0.135 - (0.135 - 0.018) * t0,
        w1 = 0.135 - (0.135 - 0.018) * t1;
      if (k > 0) L(c, ok, F, mu - w0, v0, mu + w0, v0);
      L(c, ok, F, mu - w0, v0, mu + w1, v1);
      L(c, ok, F, mu + w0, v0, mu - w1, v1);
    }
    st(c, ink, lw * 0.78);

    // Turbine wheel with curved galvanized fan blades & tail vane
    const rr = 0.18 * mg,
      rt = p * 2.1;
    fillL(c, F, ellP(mu, mt, rr * 0.24, rr * 0.24, 14), paper);
    // Braced tail vane behind wheel
    const vane = [
      [mu + 0.02, mt],
      [mu + 0.27, mt - 0.01],
      [mu + 0.29, mt - 0.08],
      [mu + 0.37, mt + 0.075],
      [mu + 0.27, mt + 0.032],
    ];
    fillL(c, F, vane, paper);
    B(c);
    PL(c, ok, F, vane, 1);
    L(c, ok, F, mu + 0.27, mt - 0.01, mu + 0.27, mt + 0.032);
    st(c, ink, lw * 0.8);
    // Fan blades angled smoothly around the wheel hub
    for (let k = 0; k < 12; k++) {
      const an = rt + (k / 12) * TAU,
        an2 = an + 0.18;
      const blade = [
        [mu + Math.cos(an) * rr * 0.28, mt + Math.sin(an) * rr * 0.28],
        [mu + Math.cos(an) * rr, mt + Math.sin(an) * rr],
        [mu + Math.cos(an2) * rr * 0.96, mt + Math.sin(an2) * rr * 0.96],
        [mu + Math.cos(an2) * rr * 0.28, mt + Math.sin(an2) * rr * 0.28],
      ];
      fillL(c, F, blade, paper);
      B(c);
      PL(c, ok, F, blade, 1);
      st(c, ink, lw * 0.65);
    }
    B(c);
    EL(c, ok, F, mu, mt, rr, rr, 0, TAU, 0, 28);
    EL(c, ok, F, mu, mt, rr * 0.56, rr * 0.56, 0, TAU, 0, 20);
    st(c, ink, lw * 0.9);
    B(c);
    DOT(c, ok, F, mu, mt, 0.025, U);
    c.fillStyle = ink;
    c.fill();

    // Service drop wire from the power pole right to the farmhouse gable eave (the story of REA reaching the house!)
    const housePole = P[3];
    if (housePole && housePole.on) {
      B(c);
      CV(c, ok, F, 24, (t) => [
        housePole.u + 0.145 * housePole.sc + (hu - hw * 0.82 - (housePole.u + 0.145 * housePole.sc)) * t,
        housePole.top + 0.065 * housePole.sc + (hv - hh - 0.03 - (housePole.top + 0.065 * housePole.sc)) * t + 0.048 * Math.sin(t * PI),
      ]);
      st(c, ink, lw * 0.72);
    }

    // Hill Country clapboard farmhouse: porch posts, overhanging roof, stone chimney, warm luminous lit window (NO spiky rays!)
    const house = [
      [hu - hw, hv],
      [hu - hw, hv - hh],
      [hu, hv - hh - 0.18],
      [hu + hw, hv - hh],
      [hu + hw, hv],
    ];
    fillL(c, F, house, paper);
    // Stone chimney on far right slope
    const chim = [
      [hu + 0.16, hv - hh - 0.08],
      [hu + 0.16, hv - hh - 0.2],
      [hu + 0.22, hv - hh - 0.2],
      [hu + 0.22, hv - hh - 0.04],
    ];
    fillL(c, F, chim, paper);
    B(c);
    PL(c, ok, F, chim, 1);
    L(c, ok, F, hu + 0.15, hv - hh - 0.2, hu + 0.23, hv - hh - 0.2);
    st(c, ink, lw * 0.9);
    // Clapboard horizontal siding courses across house wall
    B(c);
    for (let s = 1; s < 6; s++) {
      const y = hv - (hh * s) / 6;
      L(c, ok, F, hu - hw, y, hu + hw, y);
    }
    st(c, ink2, lw * 0.35);
    // Shingled gable hatching
    B(c);
    HT(
      c,
      ok,
      F,
      (u, v) => u > hu && u < hu + hw && v > hv - hh - 0.18 + (u - hu) * 0.53 && v < hv - hh,
      [hu, hv - hh - 0.18, hu + hw, hv - hh],
      0.42,
      0.022,
    );
    st(c, ink2, lw * 0.55);
    // Lean-to front/side porch with post and railing
    B(c);
    PL(c, ok, F, [
      [hu - hw - 0.09, hv],
      [hu - hw - 0.09, hv - hh + 0.03],
      [hu - hw, hv - hh],
    ]);
    L(c, ok, F, hu - hw - 0.09, hv - hh + 0.03, hu - hw, hv - hh + 0.03);
    L(c, ok, F, hu - hw - 0.09, hv - 0.07, hu - hw, hv - 0.07);
    // Paneled door & step
    fillL(
      c,
      F,
      [
        [hu + 0.11, hv],
        [hu + 0.11, hv - 0.135],
        [hu + 0.2, hv - 0.135],
        [hu + 0.2, hv],
      ],
      paper,
    );
    PL(c, ok, F, [
      [hu + 0.11, hv],
      [hu + 0.11, hv - 0.135],
      [hu + 0.2, hv - 0.135],
      [hu + 0.2, hv],
    ]);
    L(c, ok, F, hu + 0.1, hv, hu + 0.21, hv);
    PL(c, ok, F, house, 0);
    // Overhanging gable eaves
    L(c, ok, F, hu - hw - 0.035, hv - hh + 0.015, hu, hv - hh - 0.18);
    L(c, ok, F, hu, hv - hh - 0.18, hu + hw + 0.035, hv - hh + 0.015);
    st(c, ink, lw * 1.05);

    // Warm electric glow from the 4-pane window (layered translucent halo washes — NO generic rays!)
    const lit = sm(a * 2.2 - 1.1),
      win = [
        [hu - 0.21, hv - 0.14],
        [hu - 0.07, hv - 0.14],
        [hu - 0.07, hv - 0.04],
        [hu - 0.21, hv - 0.04],
      ];
    if (lit > 0.01) {
      c.save();
      c.globalAlpha = lit * 0.16;
      fillL(c, F, ellP(hu - 0.14, hv - 0.09, 0.21, 0.13, 28), acc);
      c.globalAlpha = lit * 0.28;
      fillL(c, F, ellP(hu - 0.14, hv - 0.09, 0.135, 0.085, 24), acc);
      c.globalAlpha = lit * 0.68;
      fillL(c, F, win, acc);
      // Warm light spill cast softly on the dry dirt right outside the window
      c.globalAlpha = lit * 0.18;
      fillL(
        c,
        F,
        [
          [hu - 0.21, hv],
          [hu - 0.07, hv],
          [hu - 0.02, hv + 0.08],
          [hu - 0.27, hv + 0.08],
        ],
        acc,
      );
      c.restore();
    }
    B(c);
    PL(c, ok, F, win, 1);
    L(c, ok, F, hu - 0.14, hv - 0.14, hu - 0.14, hv - 0.04);
    L(c, ok, F, hu - 0.21, hv - 0.09, hu - 0.07, hv - 0.09);
    // Window sill
    L(c, ok, F, hu - 0.225, hv - 0.036, hu - 0.055, hv - 0.036);
    st(c, ink, lw * 0.9);

    // Foreground still life: weathered wooden shoulder yoke + two staved water buckets + heavy cast-iron sad iron
    const fg = sm(a * 1.5 - 0.35);
    if (fg > 0.01) {
      c.globalAlpha = fg;
      const bu = Math.min(xr - 0.35, 0.8),
        bv = 0.62,
        iu = bu - 0.72,
        iv = bv + 0.03;

      // Grounded contact shadows beneath buckets & sad iron (no more floating in empty air!)
      B(c);
      HT(
        c,
        ok,
        F,
        (u, v) => ((u - (bu - 0.33)) / 0.105) ** 2 + ((v - (bv + 0.05)) / 0.024) ** 2 < 1,
        [bu - 0.45, bv + 0.02, bu - 0.2, bv + 0.08],
        0.04,
        0.013,
      );
      HT(
        c,
        ok,
        F,
        (u, v) => ((u - (bu - 0.05)) / 0.105) ** 2 + ((v - (bv + 0.05)) / 0.024) ** 2 < 1,
        [bu - 0.17, bv + 0.02, bu + 0.08, bv + 0.08],
        0.04,
        0.013,
      );
      HT(
        c,
        ok,
        F,
        (u, v) => ((u - (iu + 0.01)) / 0.24) ** 2 + ((v - (iv + 0.015)) / 0.028) ** 2 < 1,
        [iu - 0.26, iv - 0.02, iu + 0.28, iv + 0.05],
        0.04,
        0.013,
      );
      st(c, ink2, lw * 0.55);

      // Subtle foreground shelf line grounding the still life
      B(c);
      CV(c, ok, F, 32, (t) => [iu - 0.38 + t * (bu + 0.22 - (iu - 0.38)), bv + 0.068 + 0.008 * Math.sin(t * 9)]);
      st(c, ink2, lw * 0.45);

      // Two staved water buckets with iron hoops, elliptical water surfaces & iron bail handles
      const bk = (u) => {
        const P2 = [
          [u - 0.086, bv - 0.125],
          [u + 0.086, bv - 0.125],
          [u + 0.068, bv + 0.045],
          [u - 0.068, bv + 0.045],
        ];
        fillL(c, F, P2, paper);
        const inB = inP(P2);
        // Shading hatch along right curve of bucket
        B(c);
        HT(
          c,
          ok,
          F,
          (x, y) => inB(x, y) && x > u + 0.012,
          [u, bv - 0.13, u + 0.09, bv + 0.05],
          -1.2,
          0.02,
        );
        st(c, ink2, lw * 0.48);
        B(c);
        PL(c, ok, F, P2, 1);
        // Wood stave seams
        for (const s of [-0.04, 0, 0.04]) L(c, ok, F, u + s, bv - 0.12, u + s * 0.8, bv + 0.045);
        // Iron hoops with thickness
        L(c, ok, F, u - 0.081, bv - 0.072, u + 0.081, bv - 0.072);
        L(c, ok, F, u - 0.079, bv - 0.062, u + 0.079, bv - 0.062);
        L(c, ok, F, u - 0.072, bv - 0.002, u + 0.072, bv - 0.002);
        L(c, ok, F, u - 0.07, bv + 0.008, u + 0.07, bv + 0.008);
        // Rolled top rim & subtle elliptical water meniscus
        EL(c, ok, F, u, bv - 0.125, 0.086, 0.024, 0, TAU, 0, 20);
        EL(c, ok, F, u, bv - 0.118, 0.074, 0.017, 0.2, PI - 0.2, 0, 16);
        // Hinged bail ears & raised wire bail meeting the yoke hook
        EL(c, ok, F, u, bv - 0.125, 0.088, 0.105, PI, TAU, 0, 18);
        st(c, ink, lw * 0.96);
      };
      bk(bu - 0.33);
      bk(bu - 0.05);

      // Properly carved wooden shoulder yoke spanning between the two bucket hooks
      const yoke = [
        [bu - 0.4, bv - 0.23],
        [bu - 0.24, bv - 0.268],
        [bu - 0.19, bv - 0.255],
        [bu - 0.14, bv - 0.268],
        [bu + 0.02, bv - 0.23],
        [bu + 0.01, bv - 0.212],
        [bu - 0.14, bv - 0.236],
        [bu - 0.24, bv - 0.236],
        [bu - 0.39, bv - 0.212],
      ];
      fillL(c, F, yoke, paper);
      B(c);
      PL(c, ok, F, yoke, 1);
      L(c, ok, F, bu - 0.33, bv - 0.228, bu - 0.33, bv - 0.23);
      L(c, ok, F, bu - 0.05, bv - 0.228, bu - 0.05, bv - 0.23);
      st(c, ink, lw * 1.05);

      // Heavy cast-iron Sad Iron: beveled triangular soleplate, domed body, arched detachable handle, heat wisps
      const sole = [
        [iu - 0.215, iv + 0.008],
        [iu + 0.17, iv + 0.008],
        [iu + 0.22, iv - 0.022],
        [iu - 0.19, iv - 0.022],
      ];
      const ironBody = [
        [iu - 0.195, iv - 0.022],
        [iu + 0.2, iv - 0.022],
        [iu + 0.125, iv - 0.072],
        [iu + 0.055, iv - 0.095],
        [iu - 0.155, iv - 0.088],
        [iu - 0.185, iv - 0.052],
      ];
      fillL(c, F, sole, paper);
      fillL(c, F, ironBody, paper);
      // Heavy cast-iron cross-contour hatching
      const inIron = inP(ironBody);
      B(c);
      HT(c, ok, F, inIron, [iu - 0.2, iv - 0.1, iu + 0.22, iv], -0.25, 0.015);
      HT(
        c,
        ok,
        F,
        (u, v) => inIron(u, v) && v > iv - 0.055,
        [iu - 0.2, iv - 0.06, iu + 0.22, iv],
        0.75,
        0.024,
      );
      st(c, ink2, lw * 0.56);
      B(c);
      PL(c, ok, F, sole, 1);
      PL(c, ok, F, ironBody, 1);
      // Arched forged handle with riveted latch posts
      const handle = [
        [iu - 0.125, iv - 0.09],
        [iu - 0.095, iv - 0.175],
        [iu + 0.045, iv - 0.175],
        [iu + 0.075, iv - 0.092],
      ];
      PL(c, ok, F, handle, 0);
      L(c, ok, F, iu - 0.092, iv - 0.192, iu + 0.042, iv - 0.192);
      L(c, ok, F, iu - 0.092, iv - 0.168, iu + 0.042, iv - 0.168);
      // Rivet dots on iron handle latch
      DOT(c, ok, F, iu - 0.118, iv - 0.1, 0.008, U);
      DOT(c, ok, F, iu + 0.065, iv - 0.1, 0.008, U);
      st(c, ink, lw * 1.15);
      // Delicate tapered heat wisps rising off the hot iron (echoing the warm acc lit window!)
      for (let k = 0; k < 3; k++) {
        B(c);
        CV(c, ok, F, 14, (t) => [
          iu - 0.085 + k * 0.075 + 0.018 * Math.sin(t * 7.2 + p * 2.5 + k * 1.4),
          iv - 0.22 - t * (0.14 + (k === 1 ? 0.04 : 0)),
        ]);
        c.globalAlpha = fg * (0.85 - (k === 1 ? 0 : 0.2));
        st(c, acc, lw * (k === 1 ? 0.85 : 0.65));
      }
      c.globalAlpha = 1;
    }
    c.restore();
  }
  /* Box 13 (Precinct 13, Jim Wells County): the ballot box, the late list in one hand, 87 votes; the Johnson City Windmill overhead */

  /* The Corkboard: Caro's Smith Corona Electra 210, outline pages struck through in red pencil, four volumes and the empty fifth */

  K.register('lbj', { id: 'lights', label: 'The Sad Irons', draw: G(lights) });

  /* ======================= REPLACING GUILT ======================= */
  const stampG = (c, ok, F, u, v, s, rt, ink, acc, paper, lw) => {
    const Fs = mk(...F(u, v), 1, rt),
      hw = s * 0.42,
      hh = s * 0.52;
    // True serrated postage-stamp silhouette (scalloped concave notches along all four edges)
    const notch = (p0, p1, nx, ny, count) => {
      const out = [];
      for (let k = 0; k < count; k++) {
        const t0 = k / count,
          tMid = (k + 0.5) / count,
          t1 = (k + 1) / count;
        const x0 = p0[0] + (p1[0] - p0[0]) * t0,
          y0 = p0[1] + (p1[1] - p0[1]) * t0;
        const xm = p0[0] + (p1[0] - p0[0]) * tMid,
          ym = p0[1] + (p1[1] - p0[1]) * tMid;
        const x1 = p0[0] + (p1[0] - p0[0]) * t1,
          y1 = p0[1] + (p1[1] - p0[1]) * t1;
        out.push([x0, y0]);
        out.push([xm - nx * s * 0.036, ym - ny * s * 0.036]);
        if (k === count - 1) out.push([x1, y1]);
      }
      return out;
    };
    const perim = []
      .concat(notch([-hw, -hh], [hw, -hh], 0, -1, 5))
      .concat(notch([hw, -hh], [hw, hh], 1, 0, 6).slice(1))
      .concat(notch([hw, hh], [-hw, hh], 0, 1, 5).slice(1))
      .concat(notch([-hw, hh], [-hw, -hh], -1, 0, 6).slice(1));
    fillL(c, Fs, perim, paper);
    B(c);
    PL(c, ok, Fs, perim, 1);
    st(c, ink, lw * 0.72);
    // Inner engraved stamp frame
    B(c);
    PL(
      c,
      ok,
      Fs,
      [
        [-hw * 0.72, -hh * 0.74],
        [hw * 0.72, -hh * 0.74],
        [hw * 0.72, hh * 0.74],
        [-hw * 0.72, hh * 0.74],
      ],
      1,
    );
    st(c, ink, lw * 0.62);
    // Spot-color landscape/sun motif inside the engraved frame
    c.save();
    c.globalAlpha = 0.25;
    fillL(
      c,
      Fs,
      [
        [-hw * 0.56, hh * 0.54],
        [-hw * 0.08, hh * 0.14],
        [hw * 0.2, hh * 0.34],
        [hw * 0.56, hh * 0.54],
      ],
      acc,
    );
    c.restore();
    B(c);
    EL(c, ok, Fs, hw * 0.08, -hh * 0.16, s * 0.125, s * 0.125, 0, TAU, 0, 14);
    PL(c, ok, Fs, [
      [-hw * 0.56, hh * 0.52],
      [-hw * 0.08, hh * 0.14],
      [hw * 0.2, hh * 0.34],
      [hw * 0.56, hh * 0.52],
    ]);
    st(c, acc, lw * 0.88);
  };
  /* The Stamp Collector: the robot reaches past dice and bottle caps for a real stamp; its inner counter goes unwatched */
  function stamps(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = Math.min(w * 0.7, w - 14 - U * 1.15),
      F = mk(cx, cy + U * 0.15, U),
      g = sm(a * 1.4);

    c.save();
    // Wooden workbench table with beveled lip, side apron depth, woodgrain & four perspective legs
    const tv = 0.55;
    const tTop = [
      [-0.25, tv],
      [1.15, tv],
      [1.18, tv - 0.09],
      [-0.17, tv - 0.09],
    ];
    fillL(c, F, tTop, paper);
    // Subtle woodgrain lines across table surface
    B(c);
    for (let k = 0; k < 3; k++) {
      const y = tv - 0.025 - k * 0.024;
      L(c, ok, F, -0.18 + k * 0.03, y, 1.12, y);
    }
    st(c, ink2, lw * 0.38);
    // Rear recessed legs (lighter) + front bold legs + front apron rail
    B(c);
    L(c, ok, F, -0.05, tv + 0.06, -0.05, 0.96);
    L(c, ok, F, 0.92, tv + 0.06, 0.92, 0.96);
    st(c, ink2, lw * 0.72);
    B(c);
    PL(c, ok, F, tTop, 1);
    PL(
      c,
      ok,
      F,
      [
        [-0.25, tv],
        [1.15, tv],
        [1.15, tv + 0.045],
        [-0.25, tv + 0.045],
      ],
      1,
    );
    // Front apron crossbar & sturdy square front legs
    L(c, ok, F, -0.15, tv + 0.088, 1.0, tv + 0.088);
    for (const lx0 of [-0.17, 0.98]) {
      PL(
        c,
        ok,
        F,
        [
          [lx0, tv + 0.045],
          [lx0 + 0.048, tv + 0.045],
          [lx0 + 0.048, 1.02],
          [lx0, 1.02],
        ],
        1,
      );
    }
    st(c, ink, lw * 1.02);

    // Trinkets on the table: perspective-accurate dice, fluted bottle caps, curled stamps with contact shadows
    const tg = sm(a * 1.5 - 0.2);
    c.globalAlpha = tg;
    // Contact shadow ovals beneath objects on table
    B(c);
    for (const [su, sr] of [
      [0.02, 0.09],
      [0.24, 0.075],
      [0.48, 0.085],
      [0.62, 0.075],
      [0.88, 0.08],
      [0.39, 0.095],
      [0.75, 0.082],
    ]) {
      HT(
        c,
        ok,
        F,
        (u, v) => ((u - su) / sr) ** 2 + ((v - (tv - 0.02)) / 0.018) ** 2 < 1,
        [su - sr, tv - 0.045, su + sr, tv + 0.005],
        0.04,
        0.013,
      );
    }
    st(c, ink2, lw * 0.45);

    const die = (u, v, s, n, topN) => {
      const dx = s * 0.52,
        dy = -s * 0.44;
      const front = [
          [u - s, v],
          [u - s, v - s * 1.9],
          [u + s, v - s * 1.9],
          [u + s, v],
        ],
        top = [
          [u - s, v - s * 1.9],
          [u - s + dx, v - s * 1.9 + dy],
          [u + s + dx, v - s * 1.9 + dy],
          [u + s, v - s * 1.9],
        ],
        side = [
          [u + s, v],
          [u + s, v - s * 1.9],
          [u + s + dx, v - s * 1.9 + dy],
          [u + s + dx, v + dy],
        ];
      fillL(c, F, front, paper);
      fillL(c, F, top, paper);
      fillL(c, F, side, paper);
      // Shaded right face hatching
      const inSide = inP(side);
      B(c);
      HT(c, ok, F, inSide, [u + s, v - s * 2.4, u + s + dx, v], 0.85, 0.015);
      st(c, ink2, lw * 0.46);
      B(c);
      PL(c, ok, F, front, 1);
      PL(c, ok, F, top, 1);
      PL(c, ok, F, side, 1);
      st(c, ink, lw * 0.88);
      // Front pips
      const pips = {
        1: [[0, 0]],
        2: [
          [-0.48, -0.42],
          [0.48, 0.42],
        ],
        3: [
          [-0.5, -0.48],
          [0, 0],
          [0.5, 0.48],
        ],
        5: [
          [-0.5, -0.48],
          [0.5, -0.48],
          [0, 0],
          [-0.5, 0.48],
          [0.5, 0.48],
        ],
      };
      B(c);
      for (const [a1, b1] of pips[n] || pips[1]) DOT(c, ok, F, u + a1 * s, v - s * 0.95 + b1 * s, 0.011, U);
      // Foreshortened elliptical pips on top face
      const cxT = u + dx * 0.5,
        cyT = v - s * 1.9 + dy * 0.5;
      for (const [a1, b1] of pips[topN] || pips[1]) {
        EL(c, ok, F, cxT + a1 * s * 0.65 + b1 * dx * 0.45, cyT + b1 * dy * 0.52, 0.013, 0.006, 0, TAU, 0, 10);
      }
      c.fillStyle = ink;
      c.fill();
    };
    const cap = (u, v, r) => {
      const sk = 0.022;
      const topPts = [],
        botPts = [];
      for (let i = 0; i <= 36; i++) {
        const an = (i / 36) * TAU,
          rr = r * (i % 2 ? 1 : 0.88);
        topPts.push([u + Math.cos(an) * rr, v - sk + Math.sin(an) * rr * 0.36]);
        if (an <= PI) botPts.push([u + Math.cos(an) * rr, v + Math.sin(an) * rr * 0.36]);
      }
      fillL(c, F, topPts, paper);
      B(c);
      // Vertical crimped skirt flutes along the visible front rim
      for (let i = 0; i <= 18; i += 2) {
        const an = (i / 18) * PI,
          rr = r * 0.88;
        L(
          c,
          ok,
          F,
          u + Math.cos(an) * rr,
          v - sk + Math.sin(an) * rr * 0.36,
          u + Math.cos(an) * rr,
          v + Math.sin(an) * rr * 0.36,
        );
      }
      PL(c, ok, F, topPts, 1);
      PL(c, ok, F, botPts, 0);
      EL(c, ok, F, u, v - sk, r * 0.6, r * 0.21, 0, TAU, 0, 16);
      st(c, ink, lw * 0.78);
    };
    die(0.0, tv - 0.02, 0.06, 5, 2);
    die(0.23, tv - 0.02, 0.052, 3, 1);
    cap(0.49, tv - 0.03, 0.072);
    cap(0.64, tv - 0.015, 0.06);
    die(0.87, tv - 0.02, 0.055, 1, 3);
    stampG(c, ok, F, 0.39, tv - 0.145, 0.175 * U, -0.18, ink, acc, paper, lw);
    stampG(c, ok, F, 0.75, tv - 0.135, 0.155 * U, 0.22, ink, acc, paper, lw);
    c.globalAlpha = 1;

    // The Robot: vintage riveted automaton with brass eye bezels, hopper window, unwatched split-flap 0003 counter, treads
    const ru = -0.56,
      rg = sm(a * 1.5),
      ry = (1 - rg) * 0.3,
      R0 = mk(...F(ru, ry), U);
    c.globalAlpha = rg;
    // Grounded contact shadow under the robot's chassis base (same floor depth as the table)
    B(c);
    HT(
      c,
      ok,
      R0,
      (u, v) => (u / 0.42) ** 2 + ((v - 0.34) / 0.035) ** 2 < 1,
      [-0.45, 0.29, 0.45, 0.39],
      0.03,
      0.014,
    );
    st(c, ink2, lw * 0.5);

    const head = [
        [-0.21, -0.96],
        [0.21, -0.96],
        [0.21, -0.68],
        [-0.21, -0.68],
      ],
      torso = [
        [-0.29, -0.6],
        [0.29, -0.6],
        [0.29, 0.1],
        [-0.29, 0.1],
      ],
      base = [
        [-0.34, 0.15],
        [0.34, 0.15],
        [0.37, 0.32],
        [-0.37, 0.32],
      ];
    for (const q of [head, torso, base]) fillL(c, R0, q, paper);

    // Subtle directional metal form hatching on the shaded left side of head & torso
    B(c);
    HT(c, ok, R0, (u, v) => u > -0.21 && u < -0.13 && v > -0.96 && v < -0.68, [-0.21, -0.96, -0.12, -0.68], -0.9, 0.018);
    HT(c, ok, R0, (u, v) => u > -0.29 && u < -0.21 && v > -0.6 && v < 0.1, [-0.29, -0.6, -0.2, 0.1], -0.9, 0.02);
    st(c, ink2, lw * 0.42);

    // Robot outlines, neck collars, coiled antenna spring & chassis rivets
    B(c);
    PL(c, ok, R0, head, 1);
    PL(c, ok, R0, torso, 1);
    PL(c, ok, R0, base, 1);
    // Double neck pistons
    L(c, ok, R0, -0.08, -0.68, -0.08, -0.6);
    L(c, ok, R0, 0.08, -0.68, 0.08, -0.6);
    L(c, ok, R0, -0.09, -0.64, 0.09, -0.64);
    // Coiled antenna
    L(c, ok, R0, 0, -0.96, 0, -1.08);
    for (const ay of [-0.99, -1.02, -1.05]) L(c, ok, R0, -0.018, ay, 0.018, ay - 0.008);
    // Wheel/bogie chassis hubs
    for (const u of [-0.25, -0.085, 0.085, 0.25]) {
      EL(c, ok, R0, u, 0.24, 0.06, 0.06, 0, TAU, 0, 14);
      EL(c, ok, R0, u, 0.24, 0.024, 0.024, 0, TAU, 0, 10);
    }
    L(c, ok, R0, -0.15, 0.1, -0.15, 0.15);
    L(c, ok, R0, 0.15, 0.1, 0.15, 0.15);
    st(c, ink, lw * 1.05);
    // Chassis corner rivets
    B(c);
    for (const [rx, ry0] of [
      [-0.25, -0.56],
      [0.25, -0.56],
      [-0.25, 0.06],
      [0.25, 0.06],
      [-0.175, -0.925],
      [0.175, -0.925],
    ])
      DOT(c, ok, R0, rx, ry0, 0.008, U);
    c.fillStyle = ink2;
    c.fill();

    // Glowing acc antenna beacon
    B(c);
    DOT(c, ok, R0, 0, -1.1, 0.025, U);
    c.fillStyle = acc;
    c.fill();
    B(c);
    DOT(c, ok, R0, -0.008, -1.108, 0.008, U);
    c.fillStyle = paper;
    c.fill();

    // Expressive brass lens eyes with glass glint pointing directly toward the stamp
    const look = Math.sin(p * 1.2) * 0.014;
    B(c);
    for (const s of [-1, 1]) {
      EL(c, ok, R0, s * 0.092, -0.82, 0.062, 0.062, 0, TAU, 0, 18);
      EL(c, ok, R0, s * 0.092, -0.82, 0.048, 0.048, 0, TAU, 0, 16);
    }
    st(c, ink, lw * 0.95);
    B(c);
    for (const s of [-1, 1]) DOT(c, ok, R0, s * 0.092 + 0.022 + look, -0.812, 0.022, U);
    c.fillStyle = ink;
    c.fill();
    B(c);
    for (const s of [-1, 1]) DOT(c, ok, R0, s * 0.092 + 0.014 + look, -0.822, 0.008, U);
    c.fillStyle = paper;
    c.fill();

    // Inventory hopper window with recessed inner shadow, stacked scalloped stamps & glass reflection strokes
    const iw = [
      [-0.21, -0.51],
      [0.21, -0.51],
      [0.21, -0.12],
      [-0.21, -0.12],
    ];
    B(c);
    HT(c, ok, R0, (u, v) => u > -0.21 && u < 0.21 && v > -0.51 && v < -0.44, [-0.21, -0.51, 0.21, -0.43], 0.1, 0.016);
    st(c, ink2, lw * 0.45);
    for (let k = 0; k < 3; k++)
      stampG(c, ok, R0, -0.1 + k * 0.1, -0.22 - k * 0.02, 0.135 * U, (k - 1) * 0.14, ink, acc, paper, lw * 0.8);
    // Diagonal glass reflection strokes
    B(c);
    L(c, ok, R0, -0.18, -0.42, -0.11, -0.49);
    L(c, ok, R0, -0.16, -0.37, -0.06, -0.48);
    st(c, ink2, lw * 0.42);
    B(c);
    PL(c, ok, R0, iw, 1);
    st(c, ink, lw * 0.92);

    // Split-flap mechanical odometer counter: exact '0003' inside four framed drum cells
    const cBox = [
      [-0.145, -0.082],
      [0.145, -0.082],
      [0.145, 0.036],
      [-0.145, 0.036],
    ];
    fillL(c, R0, cBox, paper);
    B(c);
    PL(c, ok, R0, cBox, 1);
    for (const dx of [-0.0725, 0, 0.0725]) L(c, ok, R0, dx, -0.082, dx, 0.036);
    st(c, ink2, lw * 0.65);
    const fz = Math.max(7.5, U * 0.078),
      [dx, dy] = R0(0, 0.004);
    c.font = `${fz}px ${K.MONO}`;
    c.textAlign = 'center';
    c.fillStyle = ink;
    if (ok4(O, dx, dy, fz * 1.8, fz)) c.fillText('0003', dx, dy);

    // Articulated robot arm: shoulder socket -> upper arm -> mechanical elbow hub -> forearm -> open pincer grasping stamp cleanly!
    const sh = R0(0.29, -0.44),
      tgt = F(0.39, tv - 0.255),
      elbow = [(sh[0] + tgt[0]) * 0.5 + U * 0.06, (sh[1] + tgt[1]) * 0.5 - U * 0.21],
      reach = sm(a * 1.6 - 0.4),
      hd = [sh[0] + (tgt[0] - sh[0]) * (0.62 + 0.38 * reach), sh[1] + (tgt[1] - sh[1]) * (0.62 + 0.38 * reach)];
    // Helper to draw a clean double-wall tubular limb segment between two screen points
    const tube = (A, Bq, halfW) => {
      const lx = Bq[0] - A[0],
        ly = Bq[1] - A[1],
        ll = Math.hypot(lx, ly) || 1,
        nx = (-ly / ll) * halfW,
        ny = (lx / ll) * halfW;
      const poly = [
        [A[0] + nx, A[1] + ny],
        [Bq[0] + nx * 0.85, Bq[1] + ny * 0.85],
        [Bq[0] - nx * 0.85, Bq[1] - ny * 0.85],
        [A[0] - nx, A[1] - ny],
      ];
      c.fillStyle = paper;
      c.beginPath();
      poly.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
      c.closePath();
      c.fill();
      B(c);
      for (let i = 0; i < 4; i++) {
        const p1 = poly[i],
          p2 = poly[(i + 1) % 4];
        ln(c, ok, p1[0], p1[1], p2[0], p2[1]);
      }
      st(c, ink, lw * 0.92);
    };
    // Shoulder collar
    fillL(c, R0, ellP(0.29, -0.44, 0.048, 0.048, 16), paper);
    B(c);
    EL(c, ok, R0, 0.29, -0.44, 0.048, 0.048, 0, TAU, 0, 16);
    st(c, ink, lw * 0.95);
    // Upper arm & forearm tubes
    tube(sh, elbow, U * 0.025);
    tube(elbow, hd, U * 0.021);
    // Mechanical elbow hinge disc (drawn cleanly ON TOP of both tube joints)
    c.beginPath();
    c.arc(elbow[0], elbow[1], U * 0.036, 0, TAU);
    c.fillStyle = paper;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.0;
    c.stroke();
    c.beginPath();
    c.arc(elbow[0], elbow[1], U * 0.013, 0, TAU);
    c.fillStyle = ink;
    c.fill();
    // Curved two-jaw pincer hand hovering cleanly above stamp edge without stabbing through it
    const angArm = Math.atan2(hd[1] - elbow[1], hd[0] - elbow[0]);
    const jawPt = (len, off) => [
      hd[0] + Math.cos(angArm) * len - Math.sin(angArm) * off,
      hd[1] + Math.sin(angArm) * len + Math.cos(angArm) * off,
    ];
    B(c);
    for (const s of [-1, 1]) {
      const j0 = jawPt(0, s * U * 0.018),
        j1 = jawPt(U * 0.048, s * U * 0.056),
        j2 = jawPt(U * 0.088, s * U * 0.022);
      ln(c, ok, j0[0], j0[1], j1[0], j1[1]);
      ln(c, ok, j1[0], j1[1], j2[0], j2[1]);
    }
    st(c, ink, lw * 1.15);

    // Clean scalloped thought balloon (NO overlapping pretzel circles!) with latitude/longitude globe & prized stamp
    const bm = sm(a * 1.8 - 0.6);
    if (bm > 0.01) {
      c.globalAlpha = bm;
      const bu = -0.14,
        bv = -1.36;
      // Smooth continuous scalloped cloud perimeter using polar harmonic lobes
      const cloud = [];
      for (let i = 0; i <= 72; i++) {
        const an = (i / 72) * TAU;
        const lobe = 1 + 0.1 * Math.abs(Math.sin(an * 4.5));
        cloud.push([bu + Math.cos(an) * 0.365 * lobe, bv + Math.sin(an) * 0.215 * lobe]);
      }
      fillL(c, R0, cloud, paper);
      // Soft under-belly hatch along bottom curve of cloud
      const inCloud = inP(cloud);
      B(c);
      HT(
        c,
        ok,
        R0,
        (u, v) => inCloud(u, v) && v > bv + 0.155,
        [bu - 0.42, bv + 0.12, bu + 0.42, bv + 0.26],
        0.1,
        0.02,
      );
      st(c, ink2, lw * 0.42);
      B(c);
      PL(c, ok, R0, cloud, 1);
      // Trailing thought bubble beads rising neatly from robot head
      EL(c, ok, R0, 0.05, -1.07, 0.026, 0.022, 0, TAU, 0, 10);
      EL(c, ok, R0, 0.0, -1.14, 0.036, 0.03, 0, TAU, 0, 12);
      st(c, ink2, lw * 0.78);
      // Etched world globe inside balloon
      const gu = bu - 0.09,
        gr = 0.115;
      B(c);
      EL(c, ok, R0, gu, bv, gr, gr, 0, TAU, 0, 26);
      EL(c, ok, R0, gu, bv, gr * 0.45, gr, 0, TAU, 0, 18);
      L(c, ok, R0, gu - gr, bv, gu + gr, bv);
      CV(c, ok, R0, 12, (t) => [gu - gr * 0.86 + t * gr * 1.72, bv - gr * 0.52 + 0.014 * Math.sin(t * PI)]);
      CV(c, ok, R0, 12, (t) => [gu - gr * 0.86 + t * gr * 1.72, bv + gr * 0.52 - 0.014 * Math.sin(t * PI)]);
      st(c, ink, lw * 0.75);
      // Prized stamp floating beside the globe
      stampG(c, ok, R0, bu + 0.16, bv, 0.13 * U, 0.09, ink, acc, paper, lw * 0.82);
    }
    c.restore();
  }
  /* Detach the grim-o-meter: a gauge of seven settings ("maybe twelve"), unplugged from the dark world and wired to the desk lamp */

  /* Rest in Motion: work is a stream, not a pile. Streams braid past carrying a shirt, a shoe, groceries, a refactor's braces */

  K.register('replacingguilt', { id: 'stamps', label: 'The Stamp Collector', draw: G(stamps) });

  /* ---- a figure of thick strokes (no likeness): joints in local units, height ~1 ---- */
  function figure(c, ok, F, J, U, col, wd) {
    c.beginPath();
    const seg2 = (a1, b1) => {
      const A = F(...J[a1]),
        Bq = F(...J[b1]);
      ln(c, ok, A[0], A[1], Bq[0], Bq[1]);
    };
    for (const [a1, b1] of [
      ['n', 'h'],
      ['n', 'e1'],
      ['e1', 'w1'],
      ['n', 'e2'],
      ['e2', 'w2'],
      ['h', 'k1'],
      ['k1', 'f1'],
      ['h', 'k2'],
      ['k2', 'f2'],
    ])
      if (J[a1] && J[b1]) seg2(a1, b1);
    c.strokeStyle = col;
    c.lineWidth = wd;
    c.lineCap = 'round';
    c.stroke();
    const n = J.n,
      hp = J.h,
      dx = hp[0] - n[0],
      dy = hp[1] - n[1],
      l = Math.hypot(dx, dy) || 1,
      nx = -dy / l,
      ny = dx / l,
      T = [
        [n[0] + nx * 0.1, n[1] + ny * 0.1],
        [n[0] - nx * 0.1, n[1] - ny * 0.1],
        [hp[0] - nx * 0.07, hp[1] - ny * 0.07],
        [hp[0] + nx * 0.07, hp[1] + ny * 0.07],
      ].map((q) => F(q[0], q[1]));
    if (T.every((q) => ok(q[0], q[1], 0))) {
      c.beginPath();
      T.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
      c.closePath();
      c.fillStyle = col;
      c.fill();
    }
    c.beginPath();
    const [hx, hy] = F(...J.hd),
      r = wd * 1.25;
    if (ok(hx, hy, r)) {
      c.arc(hx, hy, r, 0, TAU);
    }
    c.fillStyle = col;
    c.fill();
    c.lineCap = 'butt';
  }

  /* ======================= STRANGERS DROWNING ======================= */
  /* the shallow pond: someone wades in, good shoes left on the bank; the rings spread to a far horizon of other strangers */
  function pond(c, O) {
    const { w, h, S, p, a, cy, ok, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const U = Ub(O),
      dp = p - O.i,
      lw = LW(O, 0.75),
      cx = Math.min(w * 0.7, w - 14 - U * 1.1),
      F = mk(cx, cy + U * 0.3, U),
      xl = -(cx - w * 0.3) / U,
      xr = (w - 14 - cx) / U,
      g = sm(a * 1.3);

    c.save();
    // Distant horizon & atmospheric water dashes receding with scattered ripples of other strangers
    const hz = -0.62;
    B(c);
    CV(c, ok, F, 70, (t) => [xl + (xr - xl) * t * g, hz + 0.006 * Math.sin(t * 14)]);
    st(c, ink2, lw * 0.65);
    for (let i = 0; i < 14; i++) {
      if (R(i, 141) > a) continue;
      const u = xl + 0.12 + R(i, 142) * (xr - xl - 0.24),
        v = hz + 0.045 + R(i, 143) * 0.22,
        sc = 0.35 + (v - hz) * 3.1,
        ph = (p * 0.5 + R(i, 144)) % 1;
      const isEcho = i === 3 || i === 10;
      B(c);
      for (let k = 0; k < 2; k++) {
        const r = (0.032 + 0.058 * ((ph + k * 0.5) % 1)) * sc;
        EL(c, ok, F, u, v, r, r * 0.26, 0, TAU, 0, 18);
      }
      st(c, isEcho ? acc : ink2, lw * (isEcho ? 0.62 : 0.48));
      // Tiny distant hand dot at center of mid-ground rings
      B(c);
      L(c, ok, F, u, v, u, v - 0.018 * sc);
      st(c, ink2, lw * 0.6);
    }

    // The shallow pond: subtle organic shoreline contour, undercut bank lip hatch on the far shore, calm water grooves
    const pu = 0.15,
      pv = 0.3,
      pw = 1.06,
      ph = 0.37,
      pondPts = [];
    for (let i = 0; i <= 64; i++) {
      const an = (i / 64) * TAU;
      const wobble = 1 + 0.025 * Math.sin(an * 3 + 0.6) + 0.015 * Math.cos(an * 5 - 0.8);
      pondPts.push([pu + Math.cos(an) * pw * wobble, pv + Math.sin(an) * ph * wobble]);
    }
    fillL(c, F, pondPts, paper);

    // Undercut bank lip shading along the far inner curved edge (sin(an) < 0)
    B(c);
    for (let i = 34; i < 62; i++) {
      const an = (i / 64) * TAU,
        wobble = 1 + 0.025 * Math.sin(an * 3 + 0.6) + 0.015 * Math.cos(an * 5 - 0.8),
        x0 = pu + Math.cos(an) * pw * wobble,
        y0 = pv + Math.sin(an) * ph * wobble;
      L(c, ok, F, x0, y0, x0, y0 + 0.022 + 0.018 * Math.abs(Math.sin(an)));
    }
    st(c, ink2, lw * 0.45);

    // Calm water surface ripple lines broken organically across the pond
    B(c);
    for (let k = 0; k < 10; k++) {
      const v = pv - ph * 0.68 + k * ph * 0.155,
        ww = pw * Math.sqrt(Math.max(0, 1 - ((v - pv) / ph) ** 2)) * 0.82;
      CV(c, ok, F, 14, (t) => {
        const u = pu - ww + t * ww * 2 * 0.38 + R(k, 145) * ww * 1.1;
        return [u, v + 0.005 * Math.sin(t * 6 + k)];
      });
    }
    st(c, ink2, lw * 0.48);

    // Shoreline contour (assertive near edge, slightly lighter far bank)
    B(c);
    PL(c, ok, F, pondPts, 1);
    st(c, ink, lw * 1.05);

    // Grouped marsh reeds, sedge blades & velvety cattails framing the right bank and subtle grass tufts on left
    const drawReeds = (baseU, baseV, count, seed, dir) => {
      for (let k = 0; k < count; k++) {
        const u = baseU + R(k, seed) * 0.24 * dir,
          v = baseV + (R(k, seed + 1) - 0.5) * 0.16,
          hh = 0.15 + R(k, seed + 2) * 0.17,
          sway = (0.032 + 0.02 * Math.sin(p + k)) * (k % 2 ? 1 : -0.6);
        B(c);
        CV(c, ok, F, 10, (t) => [u + sway * t * t, v - hh * t]);
        st(c, ink, lw * (k % 3 === 0 ? 0.85 : 0.6));
        if (k % 3 === 0) {
          const tipU = u + sway,
            tipV = v - hh;
          fillL(c, F, ellP(tipU, tipV + 0.015, 0.014, 0.044, 10), ink);
          B(c);
          L(c, ok, F, tipU, tipV - 0.028, tipU, tipV - 0.056);
          st(c, ink, lw * 0.55);
        }
      }
    };
    drawReeds(pu + pw * 0.66, pv - 0.02, 10, 146, 1);
    drawReeds(pu - pw * 0.78, pv - 0.12, 5, 160, -1);

    // The drowning child's hand breaking the water surface + expanding acc distress rings + splash droplets
    const hu = pu + 0.26,
      hv = pv + 0.02,
      rg = sm(a * 1.6 - 0.2);
    for (let k = 0; k < 4; k++) {
      const f = (p * 0.6 + k / 4) % 1,
        r = 0.065 + 0.52 * f * rg;
      c.save();
      c.globalAlpha = (1 - f) * 0.92;
      B(c);
      EL(c, ok, F, hu, hv, r, r * 0.28, 0, TAU, 0, 36);
      st(c, acc, lw * (k === 0 ? 1.15 : 0.85));
      c.restore();
    }
    // Crisp dark/shaded forearm & open reaching hand with distinct thumb and spread desperate fingers
    const hand = [
      [hu - 0.022, hv + 0.005],
      [hu - 0.02, hv - 0.11],
      [hu - 0.058, hv - 0.165], // thumb out
      [hu - 0.042, hv - 0.184],
      [hu - 0.012, hv - 0.145],
      [hu - 0.024, hv - 0.245], // index
      [hu - 0.006, hv - 0.252],
      [hu + 0.006, hv - 0.17],
      [hu + 0.014, hv - 0.268], // middle
      [hu + 0.032, hv - 0.264],
      [hu + 0.028, hv - 0.174],
      [hu + 0.044, hv - 0.25], // ring
      [hu + 0.058, hv - 0.242],
      [hu + 0.044, hv - 0.165],
      [hu + 0.068, hv - 0.215], // pinky
      [hu + 0.078, hv - 0.202],
      [hu + 0.038, hv - 0.11],
      [hu + 0.028, hv + 0.005],
    ];
    fillL(c, F, hand, paper);
    B(c);
    PL(c, ok, F, hand, 1);
    // Subtle palm crease lines
    L(c, ok, F, hu - 0.006, hv - 0.115, hu + 0.026, hv - 0.13);
    st(c, ink, lw * 1.15);
    // Splash droplets breaking at the wrist
    B(c);
    DOT(c, ok, F, hu - 0.045, hv - 0.035, 0.006, U);
    DOT(c, ok, F, hu + 0.058, hv - 0.048, 0.005, U);
    DOT(c, ok, F, hu + 0.075, hv - 0.012, 0.004, U);
    c.fillStyle = acc;
    c.fill();

    // The wader: urgent leaning reach, legs CLEANLY ending in concentric surface ripples (no white box cutout bug!)
    const wg = sm(a * 1.6 - 0.35),
      wu = pu - 0.4 + 0.12 * wg,
      wv = pv + 0.12,
      Fw = mk(...F(wu, wv), U * 0.56);
    if (wg > 0.01) {
      c.globalAlpha = wg;
      const wLine = -0.36; // waterline in Fw local units
      // Faint refracted submerged leg stubs seen dimly below the surface ripples
      c.save();
      c.globalAlpha = wg * 0.28;
      B(c);
      L(c, ok, Fw, 0.03, wLine + 0.02, 0.07, wLine + 0.16);
      L(c, ok, Fw, -0.06, wLine + 0.02, -0.1, wLine + 0.15);
      st(c, ink2, Math.max(1.2, U * 0.034));
      c.restore();

      // Upper body leaning eagerly forward with reaching hands toward the drowning child
      figure(
        c,
        ok,
        Fw,
        {
          hd: [0.16, -1.16],
          n: [0.09, -1.03],
          h: [-0.04, -0.6],
          e1: [0.34, -0.96],
          w1: [0.62, -0.89],
          e2: [0.29, -0.82],
          w2: [0.55, -0.73],
          k1: [0.03, wLine],
          f1: [0.03, wLine],
          k2: [-0.07, wLine],
          f2: [-0.07, wLine],
        },
        U,
        ink,
        Math.max(1.6, U * 0.04),
      );
      // Concentric wading ripples cleanly encircling the wader's thighs where they break the pond
      B(c);
      EL(c, ok, Fw, -0.02, wLine, 0.22, 0.052, 0, TAU, 0, 28);
      EL(c, ok, Fw, -0.02, wLine + 0.006, 0.34, 0.082, 0.15, PI - 0.15, 0, 28);
      st(c, ink2, lw * 0.72);
      B(c);
      EL(c, ok, Fw, -0.02, wLine + 0.004, 0.27, 0.065, PI + 0.3, TAU - 0.3, 0, 20);
      st(c, ink, lw * 0.65);
      c.globalAlpha = 1;
    }

    // Pair of good dress shoes (oxfords) left hastily on the near bank with contact shadows, heels, toe caps & laces
    const sg = sm(a * 1.7 - 0.5);
    if (sg > 0.01) {
      c.globalAlpha = sg;
      for (let k = 0; k < 2; k++) {
        const su = pu - pw * 0.76 + k * 0.15,
          sv = pv + ph + 0.125 + k * 0.038,
          rot = -0.22 + k * 0.28,
          Fs = mk(...F(su, sv), U, rot);
        // Grounded contact shadow under each shoe
        B(c);
        HT(
          c,
          ok,
          Fs,
          (u, v) => ((u - 0.005) / 0.128) ** 2 + ((v - 0.034) / 0.018) ** 2 < 1,
          [-0.14, 0.01, 0.14, 0.06],
          0.05,
          0.012,
        );
        st(c, ink2, lw * 0.5);

        const sh = [
          [-0.115, 0.03],
          [-0.118, -0.034],
          [-0.045, -0.056],
          [0.015, -0.024],
          [0.098, -0.014],
          [0.125, 0.008],
          [0.118, 0.03],
        ];
        fillL(c, Fs, sh, paper);
        B(c);
        PL(c, ok, Fs, sh, 1);
        // Heel block & sole welt line
        L(c, ok, Fs, -0.115, 0.014, 0.122, 0.014);
        L(c, ok, Fs, -0.058, 0.014, -0.058, 0.03);
        // Toe cap seam & dark ankle collar opening
        CV(c, ok, Fs, 8, (t) => [0.055 + t * 0.02, -0.018 + t * 0.032]);
        fillL(c, Fs, ellP(-0.068, -0.042, 0.038, 0.014, 12), ink);
        // Tiny cross laces on vamp
        L(c, ok, Fs, -0.012, -0.034, -0.002, -0.022);
        L(c, ok, Fs, 0.008, -0.026, 0.018, -0.014);
        st(c, ink, lw * 0.98);
      }
      c.globalAlpha = 1;
    }
    c.restore();
  }
  /* twenty places: a farmhouse table set for twenty children and two parents (the couple who adopted twenty) */

  K.register('strangersdrowning', { id: 'pond', label: 'The Shallow Pond', draw: G(pond) });

  /* ======================= THE MYTH OF SISYPHUS ======================= */
  function ascent(c, O) {
    const { w, cy, ok, ink, ink2, acc, paper } = O;
    const unit = Ub(O);
    const line = LW(O, 0.8);
    const mountain = mk(w * 0.7, cy + unit * 0.12, unit);
    const grade = 0.61;
    const ridge = [
      [-1.69, 1.69 * grade],
      [1.24, -1.24 * grade],
      [1.36, -0.52],
      [1.43, -0.48],
      [1.58, 0.25],
      [1.73, 0.67],
      [1.8, 1.03],
    ];

    c.save();
    // Burning Mediterranean sun with layered editorial corona wash (NO generic clock-spoke rays!)
    const sun = [-1.04, -0.87];
    c.save();
    c.globalAlpha = 0.12;
    fillL(c, mountain, ellP(...sun, 0.42, 0.42, 56), acc);
    c.globalAlpha = 0.2;
    fillL(c, mountain, ellP(...sun, 0.305, 0.305, 56), acc);
    c.restore();
    fillL(c, mountain, ellP(...sun, 0.215, 0.215, 64), acc);
    B(c);
    EL(c, ok, mountain, sun[0], sun[1], 0.215, 0.215, 0, TAU, 0, 64);
    st(c, acc, line * 0.9);
    // Crisp concentric etched ring framing the sun disk
    c.save();
    c.globalAlpha = 0.45;
    B(c);
    EL(c, ok, mountain, sun[0], sun[1], 0.275, 0.275, 0, TAU, 0, 56);
    st(c, acc, line * 0.65);
    c.restore();

    // The summit, geological slope strata, and sheer cross-hatched cliff face
    const inside = inP(ridge);
    B(c);
    HT(c, ok, mountain, (x, y) => inside(x, y) && y > -grade * x + 0.035, [-1.7, -0.8, 1.8, 1.03], -1.09, 0.034);
    HT(c, ok, mountain, (x, y) => inside(x, y) && y > -grade * x + 0.36 && x > -0.2, [-0.3, -0.4, 1.8, 1.03], -0.45, 0.055);
    HT(c, ok, mountain, (x, y) => inside(x, y) && x > 1.22 - y * 0.46, [0.6, -0.8, 1.8, 1.03], 0.54, 0.024);
    HT(c, ok, mountain, (x, y) => inside(x, y) && x > 1.26 - y * 0.42, [0.8, -0.8, 1.8, 1.03], -0.68, 0.038);
    st(c, ink2, line * 0.54);
    // Subtle fractured cliff-face ridge lines descending from summit
    B(c);
    PL(c, ok, mountain, [
      [1.24, -1.24 * grade],
      [1.19, -0.42],
      [1.31, -0.05],
      [1.25, 0.44],
      [1.41, 0.96],
    ]);
    PL(c, ok, mountain, [
      [1.36, -0.52],
      [1.42, -0.18],
      [1.56, 0.34],
    ]);
    st(c, ink, line * 0.85);
    B(c);
    PL(c, ok, mountain, ridge);
    st(c, ink, line * 1.65);

    // Work in the plane of the path: both feet stay planted and the boulder's bottom sits flush on the slope
    const scale = unit * 0.76;
    const slope = mk(...mountain(-0.55, 0.55 * grade), scale, -Math.atan(grade));
    const radius = 0.76;
    const center = 1.45;
    // Craggy, monumental boulder with sculpted facets
    const stone = Array.from({ length: 48 }, (_, i) => {
      const angle = (TAU * i) / 48;
      const facet = 1 - R(i, 151) * 0.052 * (0.4 + 0.6 * Math.abs(Math.cos(angle)));
      const flatBase = Math.sin(angle) > 0.88 ? 0.985 : 1; // subtle heavy compression at slope contact
      const r = radius * facet * flatBase;
      return [center + Math.cos(angle) * r, -radius + Math.sin(angle) * r];
    });

    // Tight dark contact shadow wedged right under the boulder on the slope
    B(c);
    HT(
      c,
      ok,
      slope,
      (x, y) => ((x - (center - 0.14)) / 0.54) ** 2 + ((y - 0.015) / 0.048) ** 2 < 1,
      [center - 0.7, -0.04, center + 0.45, 0.06],
      0.02,
      0.016,
    );
    st(c, ink, line * 0.95);

    fillL(c, slope, stone, paper);
    const within = inP(stone);
    const box = [center - radius, -2 * radius, center + radius, 0];

    // Volumetric layered hatching modeling the boulder's curved lit upper-left shoulder vs deep lower-right shadow
    B(c);
    // Light mid-tone wrap
    HT(c, ok, slope, (x, y) => within(x, y) && (x - center) * 0.68 + (y + radius) * 0.74 > -0.1, box, -0.45, 0.03);
    // Deeper core shadow band
    HT(c, ok, slope, (x, y) => within(x, y) && (x - center) * 0.68 + (y + radius) * 0.74 > 0.24, box, 0.72, 0.028);
    // Deepest contact occlusion under lower-right belly
    HT(c, ok, slope, (x, y) => within(x, y) && (x - center) * 0.5 + (y + radius) * 0.86 > 0.46, box, 0.12, 0.024);
    st(c, ink2, line * 0.58);

    // Sculpted boulder silhouette & weathered geological fracture clefts
    B(c);
    PL(c, ok, slope, stone, true);
    PL(c, ok, slope, [
      [0.95, -1.04],
      [1.14, -1.26],
      [1.34, -1.32],
      [1.48, -1.22],
    ]);
    PL(c, ok, slope, [
      [1.08, -1.04],
      [1.22, -1.16],
      [1.31, -1.14],
    ]);
    PL(c, ok, slope, [
      [1.56, -0.92],
      [1.72, -0.78],
      [1.92, -0.68],
    ]);
    PL(c, ok, slope, [
      [1.22, -0.34],
      [1.44, -0.22],
      [1.68, -0.28],
    ]);
    st(c, ink, line * 1.55);

    // Subtle limestone pitting flecks across sunlit face
    B(c);
    for (let i = 0; i < 12; i++) {
      const pu = center - 0.58 + R(i, 171) * 0.75,
        pv = -radius * 1.65 + R(i, 172) * 0.85;
      if (within(pu, pv)) DOT(c, ok, slope, pu, pv, 0.0085, scale);
    }
    st(c, ink2, line * 0.55);

    // Sisyphus: actively braced pushing uphill — driving rear leg, bent front knee, tucked straining shoulders, both palms flush on stone!
    // Ground contact shadows under both feet
    B(c);
    L(c, ok, slope, -0.68, 0.015, -0.45, 0.015);
    L(c, ok, slope, 0.09, 0.015, 0.28, 0.015);
    st(c, ink2, line * 1.1);

    figure(
      c,
      ok,
      slope,
      {
        hd: [0.44, -0.84],
        n: [0.31, -0.76],
        h: [-0.08, -0.46],
        e1: [0.49, -0.73],
        w1: [0.71, -0.9], // flush on upper curve of boulder (x ~ 0.707 at y = -0.90)
        e2: [0.49, -0.53],
        w2: [0.71, -0.6], // flush on lower curve of boulder (x ~ 0.707 at y = -0.60)
        k1: [0.24, -0.32],
        f1: [0.13, -0.025],
        k2: [-0.33, -0.22],
        f2: [-0.63, -0.025],
      },
      unit,
      ink,
      scale * 0.072,
    );
    // Firmly planted heel-to-toe foot wedges digging into the incline
    B(c);
    for (const x of [-0.63, 0.13]) {
      L(c, ok, slope, x - 0.02, -0.02, x + 0.12, -0.02);
    }
    st(c, ink, scale * 0.048);

    // Flowing waist sash in acc (echoing the burning sun) with crisp wrapped knot and folded trailing edge
    const sash = [
      [0.06, -0.56],
      [-0.14, -0.63],
      [-0.36, -0.59],
      [-0.44, -0.5],
      [-0.25, -0.54],
      [-0.08, -0.49],
      [0.02, -0.47],
    ];
    fillL(c, slope, sash, acc);
    B(c);
    PL(c, ok, slope, [
      [-0.08, -0.53],
      [-0.25, -0.57],
      [-0.42, -0.52],
    ]);
    st(c, paper, line * 0.65);

    // Grit & dislodged trail pebbles tumbling behind his planted rear foot
    B(c);
    for (let i = 0; i < 18; i++) {
      DOT(c, ok, slope, -0.7 - R(i, 155) * 0.72, -0.02 - R(i, 157) ** 2.6 * 0.11, 0.008 + R(i, 158) * 0.006, scale);
    }
    c.fillStyle = ink2;
    c.fill();
    c.restore();
  }
  /* Attic black-figure: the boulder-pusher on the amphora's band between meanders; Death's broken chain hangs from the handle */

  K.register('sisyphus', { id: 'ascent', label: 'The Ascent', draw: G(ascent) });

})();
