import * as K from '../pen.js';

/* g09 videos (second pass, researched): Shia LaBeouf Live, Game of Zones "The North Remembers", The Broccoli Tree,
   John Green's Noble Lecture "How the World Ends", and Bartolo Colon's home run ("The impossible has happened!"). */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K,
    MONO = K.MONO;

  /* ---------- shared bits ---------- */
  const LW = (O, k = 1) => Math.max(0.45, 0.8 * O.sc * k);
  const pl = (c, P, ok, st = 4) => {
    for (let k = 1; k < P.length; k++) seg(c, P[k - 1][0], P[k - 1][1], P[k][0], P[k][1], ok, 0, st);
  };
  const ell = (c, x, y, rx, ry, ok, a0 = 0, a1 = TAU, rot = 0) => {
    const cr = Math.cos(rot),
      sr = Math.sin(rot);
    trace(
      c,
      Math.max(8, Math.ceil(((rx + ry) * Math.abs(a1 - a0)) / 6)),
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
  const ko = (c, P, O) => {
    if (O.paper) {
      c.fillStyle = O.paper;
      c.fill(P);
    }
  };
  const ST = (c, col, lw, f) => {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.beginPath();
    f();
    c.stroke();
  };
  const poly = (P) => {
    const Q = new Path2D();
    Q.moveTo(P[0][0], P[0][1]);
    for (let k = 1; k < P.length; k++) Q.lineTo(P[k][0], P[k][1]);
    Q.closePath();
    return Q;
  };
  function hatch(c, P, x0, y0, x1, y1, gap, ang, ok, st = 5) {
    c.save();
    c.clip(P);
    c.beginPath();
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      mx = (x0 + x1) / 2,
      my = (y0 + y1) / 2,
      Rr = Math.hypot(x1 - x0, y1 - y0) / 2 + 1;
    for (let d = -Rr; d <= Rr; d += gap) {
      const px = mx - sa * d,
        py = my + ca * d;
      seg(c, px - ca * Rr, py - sa * Rr, px + ca * Rr, py + sa * Rr, ok, 0, st);
    }
    c.stroke();
    c.restore();
  }
  const fill = (c, col, P, al = 1) => {
    const g = c.globalAlpha;
    c.globalAlpha = g * al;
    c.fillStyle = col;
    c.fill(P);
    c.globalAlpha = g;
  };
  // the working frame: right of the title column
  const F = (O) => {
    const { w, h, S, cy, p } = O,
      xa = Math.max(w * 0.3, O.x0 + S * 0.3),
      xb = w - Math.max(16, O.g * 0.45),
      W = xb - xa;
    return {
      xa,
      xb,
      W,
      U: Math.min(S, W * 0.46),
      dp: p - O.i,
      top: Math.max(18, cy - S * 1.6),
      bot: Math.min(h - 18, cy + S * 1.35),
    };
  };
  const txt = (c, O, s, x, y, sz, col, al = 'center') => {
    if (!O.ok(x, y - sz * 0.35, sz * 0.7)) return;
    c.font = `${sz}px ${MONO}`;
    c.textAlign = al;
    c.fillStyle = col;
    c.fillText(s, x, y);
  };
  // a little person, no features: head + shoulders silhouette
  function bust(H, B, x, y, s) {
    H.moveTo(x + s, y - s * 2.3);
    H.arc(x, y - s * 2.3, s, 0, TAU);
    B.moveTo(x - s * 1.5, y);
    B.quadraticCurveTo(x - s * 1.4, y - s * 1.25, x, y - s * 1.25);
    B.quadraticCurveTo(x + s * 1.4, y - s * 1.25, x + s * 1.5, y);
    B.closePath();
  }
  function figure(c, O, x, y, s, col, pose = 0) {
    // standing person, height ~ s*7
    const { ok } = O;
    if (!ok(x, y - s * 3.5, s * 3)) return;
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y - s * 6.3, s * 0.75, 0, TAU);
    c.moveTo(x - s * 1.1, y - s * 5.3);
    c.lineTo(x + s * 1.1, y - s * 5.3);
    c.lineTo(x + s * 0.8, y - s * 2.6);
    c.lineTo(x - s * 0.8, y - s * 2.6);
    c.fill();
    c.strokeStyle = col;
    c.lineWidth = s * 0.55;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - s * 0.4, y - s * 2.7);
    c.lineTo(x - s * 0.55, y);
    c.moveTo(x + s * 0.4, y - s * 2.7);
    c.lineTo(x + s * 0.55, y);
    if (pose == 1) {
      c.moveTo(x - s * 0.9, y - s * 5);
      c.lineTo(x - s * 0.3, y - s * 6.6);
      c.moveTo(x + s * 0.9, y - s * 5);
      c.lineTo(x + s * 0.3, y - s * 6.6);
    } else {
      c.moveTo(x - s * 1, y - s * 5);
      c.lineTo(x - s * 1.2, y - s * 3);
      c.moveTo(x + s * 1, y - s * 5);
      c.lineTo(x + s * 1.2, y - s * 3);
    }
    c.stroke();
  }

  /* ===================== SHIA LABEOUF LIVE ===================== */
  // featureless low-poly papercraft head (folded-paper facets), hung on a wire
  const HO = [
      [0, -1],
      [0.5, -0.88],
      [0.74, -0.5],
      [0.74, -0.05],
      [0.62, 0.38],
      [0.36, 0.72],
      [0, 0.84],
      [-0.36, 0.72],
      [-0.62, 0.38],
      [-0.74, -0.05],
      [-0.74, -0.5],
      [-0.5, -0.88],
    ],
    HI = [
      [0, -0.55],
      [0.38, -0.25],
      [-0.38, -0.25],
      [0, 0.05],
      [0.3, 0.42],
      [-0.3, 0.42],
    ];
  const HTRI = [
    [0, 1, 0],
    [1, 2, 1],
    [2, 3, 1],
    [3, 4, 4],
    [4, 5, 4],
    [5, 6, 3],
    [6, 7, 3],
    [7, 8, 5],
    [8, 9, 5],
    [9, 10, 2],
    [10, 11, 2],
    [11, 0, 0],
  ];
  function paperHead(c, O, x, y, s, turn, shade, lightDir = 0) {
    const { ok, ink, acc2 } = O;
    if (!ok(x, y, s * 0.5)) return;
    const sx = Math.cos(turn),
      P = ([u, v]) => [x + u * s * sx + Math.sin(turn) * s * 0.16 * (1 - Math.abs(u)), y + v * s];
    const out = HO.map(P),
      inn = HI.map(P),
      Hd = poly(out);
    // crown rigging ring / fly-wire bridle
    const topP = P([0, -1]);
    ST(c, ink, LW(O, 0.55), () => {
      ell(c, topP[0], topP[1] - s * 0.06, s * 0.055, s * 0.055, ok);
      seg(c, topP[0] - s * 0.04, topP[1] - s * 0.02, P([-0.18, -0.92])[0], P([-0.18, -0.92])[1], ok, 0, 2);
      seg(c, topP[0] + s * 0.04, topP[1] - s * 0.02, P([0.18, -0.92])[0], P([0.18, -0.92])[1], ok, 0, 2);
    });
    // neck collar polygon
    const N = poly([P([-0.26, 0.7]), P([0.26, 0.7]), P([0.3, 1.12]), P([-0.3, 1.12])]);
    ko(c, N, O);
    fill(c, ink, N, 0.16);
    ST(c, ink, LW(O, 0.45), () => {
      const nl = P([-0.26, 0.7]),
        nr = P([0.26, 0.7]),
        bl = P([-0.3, 1.12]),
        br = P([0.3, 1.12]);
      pl(c, [nl, br], ok, 2);
      pl(c, [P([0, 0.84]), P([0, 1.12])], ok, 2);
    });
    ko(c, Hd, O);
    // ears behind/at sides with crisp folded depth
    for (const sd of [-1, 1]) {
      const E = poly([P([sd * 0.72, -0.3]), P([sd * 0.9, -0.21]), P([sd * 0.87, 0.08]), P([sd * 0.71, 0.14])]);
      ko(c, E, O);
      const earAway = lightDir * sd < 0;
      if (earAway) fill(c, ink, E, 0.18);
      ST(c, ink, LW(O, 0.85), () => {
        pl(c, [P([sd * 0.72, -0.3]), P([sd * 0.9, -0.21]), P([sd * 0.87, 0.08]), P([sd * 0.71, 0.14])], ok, 3);
        const e0 = P([sd * 0.73, -0.1]),
          e1 = P([sd * 0.88, -0.06]);
        seg(c, e0[0], e0[1], e1[0], e1[1], ok, 0, 2);
      });
    }
    const tris = HTRI.map(([i, j, k]) => [out[i], out[j], inn[k]]);
    tris.push(
      [inn[0], inn[1], inn[2]],
      [inn[1], inn[3], inn[2]],
      [inn[1], inn[4], inn[3]],
      [inn[2], inn[3], inn[5]],
      [inn[3], inn[4], out[6]],
      [inn[3], out[6], inn[5]],
      [out[1], inn[1], inn[0]],
      [out[11], inn[2], inn[0]],
      [out[3], inn[4], inn[1]],
      [out[9], inn[2], inn[5]],
    );
    const ld = lightDir || (sx >= 0 ? 1 : -1);
    tris.forEach((T, k) => {
      const tcx = (T[0][0] + T[1][0] + T[2][0]) / 3,
        tcy = (T[0][1] + T[1][1] + T[2][1]) / 3,
        nx = (tcx - x) / (s || 1),
        ny = (tcy - y) / (s || 1),
        facing = nx * ld - ny * 0.25,
        TP = poly(T);
      if (shade && facing > 0.15) {
        fill(c, acc2, TP, 0.14 + 0.08 * Math.min(1, facing));
      } else if (shade && facing < -0.05) {
        const dark = Math.min(1, (-facing - 0.05) * 1.15);
        fill(c, ink, TP, 0.08 + dark * 0.2);
        c.save();
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 0.32);
        hatch(c, TP, tcx - s * 0.5, tcy - s * 0.5, tcx + s * 0.5, tcy + s * 0.5, (dark > 0.5 ? 2.4 : 3.6) * O.sc, 0.72 + (k % 3) * 0.35, ok, 2);
        c.restore();
      } else if ((k * 3) % 5 === 0) {
        fill(c, ink, TP, 0.06);
      }
    });
    // subtle folded nose-bridge & brow plane emphasis
    ST(c, ink, LW(O, 0.42), () => {
      for (const T of tris) pl(c, [T[0], T[1], T[2], T[0]], ok, 3);
    });
    ST(c, ink, LW(O, 0.72), () => {
      pl(c, [inn[0], inn[3]], ok, 2);
      pl(c, [inn[1], inn[3], inn[2]], ok, 2);
      pl(c, [inn[4], out[6], inn[5]], ok, 2);
    });
    ST(c, ink, LW(O, 1.05), () => {
      pl(c, [...out, out[0]], ok, 3);
      pl(c, [P([-0.26, 0.7]), P([-0.3, 1.12]), P([0.3, 1.12]), P([0.26, 0.7])], ok, 3);
    });
  }
  function violin(c, O, x, y, L, an, big) {
    // body length L centred at x,y, neck toward angle an
    const { ok, ink, acc, acc2 } = O,
      ca = Math.cos(an),
      sa = Math.sin(an),
      T = (u, v) => [x + u * ca - v * sa, y + u * sa + v * ca];
    if (!ok(x, y, L * 0.4)) return;
    const w1 = L * 0.32,
      w2 = L * 0.25,
      P = new Path2D(),
      pts = [];
    for (let k = 0; k <= 24; k++) {
      const t = k / 24,
        u = -L * 0.5 + L * t,
        wd =
          (t < 0.5
            ? w1 * Math.sin(PI * (t / 0.5) * 0.9 + 0.1)
            : w2 * Math.sin(PI * ((t - 0.5) / 0.5) * 0.9 + 0.12)) *
          (1 - 0.4 * Math.exp(-(((t - 0.5) / 0.075) ** 2)));
      pts.push([u, wd]);
    }
    pts.forEach(([u, v], k) => {
      const [X, Y] = T(-u, v);
      k ? P.lineTo(X, Y) : P.moveTo(X, Y);
    });
    for (let k = pts.length - 1; k >= 0; k--) {
      const [X, Y] = T(-pts[k][0], -pts[k][1]);
      P.lineTo(X, Y);
    }
    P.closePath();
    ko(c, P, O);
    fill(c, acc, P, 0.88);
    // subtle lower-bout shading echo & warm varnish highlight
    const hl = new Path2D();
    for (let k = 2; k <= 12; k++) {
      const [X, Y] = T(-pts[k][0], pts[k][1] * 0.55);
      k === 2 ? hl.moveTo(X, Y) : hl.lineTo(X, Y);
    }
    c.save();
    c.strokeStyle = acc2;
    c.lineWidth = LW(O, big ? 1.1 : 0.7);
    c.globalAlpha *= 0.6;
    c.stroke(hl);
    c.restore();
    c.strokeStyle = ink;
    c.lineWidth = LW(O, big ? 0.75 : 0.6);
    c.stroke(P);
    // fingerboard & tailpiece
    c.strokeStyle = ink;
    c.lineWidth = LW(O, big ? 1.7 : 1.15);
    c.beginPath();
    const [a0, b0] = T(L * 0.04, 0),
      [a1, b1] = T(L * 0.96, 0);
    c.moveTo(a0, b0);
    c.lineTo(a1, b1);
    c.stroke();
    c.lineWidth = LW(O, big ? 1.2 : 0.8);
    c.beginPath();
    const [t0, u0] = T(-L * 0.48, 0),
      [t1, u1] = T(-L * 0.24, 0);
    c.moveTo(t0, u0);
    c.lineTo(t1, u1);
    c.stroke();
    // scroll
    const [sx, sy] = T(L * 1.02, 0);
    c.fillStyle = ink;
    c.beginPath();
    c.arc(sx, sy, L * 0.052, 0, TAU);
    c.fill();
    // f-holes and bridge tick
    c.lineWidth = LW(O, 0.48);
    c.beginPath();
    for (const s of [-1, 1]) {
      const [f0, g0] = T(-L * 0.02, s * L * 0.1),
        [f1, g1] = T(-L * 0.2, s * L * 0.075);
      c.moveTo(f0, g0);
      c.lineTo(f1, g1);
    }
    const [br0, br1] = T(-L * 0.11, -L * 0.07),
      [br2, br3] = T(-L * 0.11, L * 0.07);
    c.moveTo(br0, br1);
    c.lineTo(br2, br3);
    c.stroke();
  }
  function stage(c, O) {
    const { p, a, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const px0 = xa + W * 0.03,
      px1 = xb - U * 0.04,
      pt = top + U * 0.04,
      apronH = U * 0.068,
      fy = bot - U * 0.04 - apronH,
      cx = (px0 + px1) / 2 - dp * U * 0.04,
      by = fy - U * 0.62,
      vy = by - U * 2.15;
    const bx0 = px0 + (px1 - px0) * 0.125,
      bx1 = px1 - (px1 - px0) * 0.125;

    // 1. Acoustic paneled back wall (recessed wings + central cyclorama)
    const Back = poly([
      [bx0, by],
      [bx0, pt],
      [bx1, pt],
      [bx1, by],
    ]);
    ko(c, Back, O);
    // subtle recessed side wing panels for theater depth
    const wingW = (bx1 - bx0) * 0.16;
    for (const [wx0, wx1] of [
      [bx0, bx0 + wingW],
      [bx1 - wingW, bx1],
    ]) {
      const WP = poly([
        [wx0, by],
        [wx0, pt],
        [wx1, pt],
        [wx1, by],
      ]);
      fill(c, ink, WP, 0.06);
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.35);
      hatch(c, WP, wx0, pt, wx1, by, 5.5 * sc, PI / 2, ok, 4);
      c.restore();
    }
    ST(c, ink2, LW(O, 0.38), () => {
      // horizontal acoustic batten lines (lighter in center so spotlight breathes)
      for (let y = by - U * 0.07; y > pt + U * 0.2; y -= U * 0.095) {
        seg(c, bx0, y, bx1, y, ok, 0, 6);
      }
      // vertical acoustic piers framing the stage back
      for (const u of [0.16, 0.32, 0.68, 0.84]) {
        const px = bx0 + (bx1 - bx0) * u;
        seg(c, px, pt + U * 0.12, px, by, ok, 0, 5);
      }
    });
    // subtle dark proscenium wing returns connecting side walls to stage edge
    for (const [sx0, sx1, side] of [
      [px0, bx0, -1],
      [bx1, px1, 1],
    ]) {
      const Wt = poly([
        [sx0, fy],
        [sx0, pt],
        [sx1, pt],
        [sx1, by],
      ]);
      fill(c, ink, Wt, 0.08);
      ST(c, ink2, LW(O, 0.4), () => {
        seg(c, sx1, pt, sx1, by, ok, 0, 5);
        for (let k = 1; k <= 3; k++) {
          const t = k / 4;
          const x = sx0 + (sx1 - sx0) * t;
          const yBot = fy + (by - fy) * t;
          seg(c, x, pt, x, yBot, ok, 0, 4);
        }
      });
      // wing leg curtain edge
      ST(c, ink, LW(O, 0.55), () => seg(c, sx1 - side * U * 0.01, pt, sx1 - side * U * 0.01, by, ok, 0, 4));
    }

    // 2. Stage floor: perspective wood planks with staggered butt joints & subtle apron
    ST(c, ink2, LW(O, 0.45), () => {
      const nPlanks = 16;
      for (let k = 0; k <= nPlanks; k++) {
        const x = px0 + ((px1 - px0) * k) / nPlanks,
          t = (by - fy) / (vy - fy);
        seg(c, x, fy, x + (cx - x) * t, by, ok, 0, 5);
        // subtle staggered plank cross-joints
        if (k < nPlanks) {
          for (let j = 0; j < 2; j++) {
            const jt = 0.22 + 0.34 * j + R(k, 10 + j) * 0.18;
            const xa0 = x + (cx - x) * jt * t,
              ya0 = fy + (by - fy) * jt;
            const xNext = px0 + ((px1 - px0) * (k + 1)) / nPlanks;
            const xb0 = xNext + (cx - xNext) * jt * t;
            seg(c, xa0, ya0, xb0, ya0, ok, 0, 2);
          }
        }
      }
      // gentle horizontal stage deck shadow below risers
      seg(c, bx0, by + U * 0.025, bx1, by + U * 0.025, ok, 0, 4);
    });
    ST(c, ink, LW(O, 0.9), () => {
      pl(
        c,
        [
          [px0, fy],
          [px1, fy],
        ],
        ok,
      );
      pl(
        c,
        [
          [bx0, by],
          [bx1, by],
        ],
        ok,
      );
    });
    // stage apron front fascia with footlights
    const Ap = poly([
      [px0, fy],
      [px1, fy],
      [px1, fy + apronH],
      [px0, fy + apronH],
    ]);
    ko(c, Ap, O);
    fill(c, ink, Ap, 0.11);
    c.save();
    c.strokeStyle = ink2;
    c.lineWidth = LW(O, 0.35);
    hatch(c, Ap, px0, fy, px1, fy + apronH, 4.2 * sc, 0, ok, 4);
    c.restore();
    ST(c, ink, LW(O, 1.0), () => {
      seg(c, px0, fy, px1, fy, ok, 0, 4);
      seg(c, px0, fy + apronH, px1, fy + apronH, ok, 0, 4);
      seg(c, px0, fy + apronH * 0.25, px1, fy + apronH * 0.25, ok, 0, 4);
    });
    // subtle footlight hoods recessed along the apron edge
    for (let k = 0; k < 5; k++) {
      const fx = cx + (k - 2) * U * 0.34,
        fw = U * 0.08,
        fh = apronH * 0.55;
      if (!ok(fx, fy, fw)) continue;
      const Fl = new Path2D();
      Fl.moveTo(fx - fw / 2, fy + U * 0.004);
      Fl.quadraticCurveTo(fx, fy - fh * 0.45, fx + fw / 2, fy + U * 0.004);
      Fl.closePath();
      fill(c, ink, Fl, 0.85);
      // tiny warm footlight bounce echo on the floor behind hood
      c.save();
      c.globalAlpha *= 0.25;
      c.fillStyle = acc2;
      c.beginPath();
      c.ellipse(fx, fy - U * 0.015, fw * 0.65, U * 0.018, 0, 0, TAU);
      c.fill();
      c.restore();
    }

    // 3. Layered theatrical spotlight beam & warm floor pool
    const sg = sm(a * 1.6 - 0.2);
    if (sg > 0.01) {
      c.save();
      // outer soft beam
      c.globalAlpha = 0.09 * sg;
      c.fillStyle = acc2;
      c.beginPath();
      c.moveTo(cx - U * 0.07, pt);
      c.lineTo(cx + U * 0.07, pt);
      c.lineTo(cx + U * 0.86, fy - U * 0.04);
      c.lineTo(cx - U * 0.86, fy - U * 0.04);
      c.closePath();
      c.fill();
      // inner hotter core beam
      c.globalAlpha = 0.1 * sg;
      c.beginPath();
      c.moveTo(cx - U * 0.035, pt);
      c.lineTo(cx + U * 0.035, pt);
      c.lineTo(cx + U * 0.48, fy - U * 0.08);
      c.lineTo(cx - U * 0.48, fy - U * 0.08);
      c.closePath();
      c.fill();
      // elliptical spotlight pool on the stage deck
      c.globalAlpha = 0.16 * sg;
      c.beginPath();
      c.ellipse(cx, fy - U * 0.16, U * 0.68, U * 0.12, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 0.22 * sg;
      c.strokeStyle = acc2;
      c.lineWidth = LW(O, 0.5);
      c.beginPath();
      c.ellipse(cx, fy - U * 0.16, U * 0.68, U * 0.12, 0, 0, TAU);
      c.stroke();
      c.restore();
    }

    // 4. Risers: men's chorus (three tiers with tuxedo shirt-front V's & folders) + children's choir
    const rg = sm(a * 1.8 - 0.2);
    for (let t = 2; t >= 0; t--) {
      const y = by - t * U * 0.14 + U * 0.05,
        stepH = U * 0.058,
        x0 = bx0 + U * 0.035 * (2 - t),
        x1 = bx1 - U * 0.035 * (2 - t),
        g = sm(rg * 3 - t * 0.6);
      if (g < 0.02) continue;
      c.save();
      c.globalAlpha *= g;
      // riser plank vertical front face with shadow hatch
      const Rf = poly([
        [x0, y],
        [x1, y],
        [x1, y + stepH],
        [x0, y + stepH],
      ]);
      ko(c, Rf, O);
      fill(c, ink, Rf, 0.15 + t * 0.03);
      ST(c, ink2, LW(O, 0.35), () => {
        for (let vx = x0 + U * 0.22; vx < x1 - U * 0.1; vx += U * 0.24) seg(c, vx, y, vx, y + stepH, ok, 0, 2);
      });
      ST(c, ink, LW(O, 0.72), () => {
        pl(
          c,
          [
            [x0, y],
            [x1, y],
            [x1, y + stepH],
            [x0, y + stepH],
            [x0, y],
          ],
          ok,
          3,
        );
      });
      // singers
      const H = new Path2D(),
        B = new Path2D(),
        V = new Path2D(),
        Fld = new Path2D(),
        s = U * 0.022,
        n = Math.floor((x1 - x0) / (s * 3.15));
      for (let k = 0; k < n; k++) {
        const jx = (R(k, 20 + t * 7) - 0.5) * s * 0.35,
          hs = s * (0.94 + R(k, 40 + t * 7) * 0.12),
          x = x0 + ((k + 0.5 + (t % 2) * 0.5) * (x1 - x0)) / (n + 0.5) + jx,
          yy = y - U * 0.008 - (1 - g) * U * 0.08;
        if (!ok(x, yy - hs * 1.6, hs * 2.6)) continue;
        bust(H, B, x, yy, hs);
        // tiny crisp white tuxedo shirt V-front
        V.moveTo(x - hs * 0.32, yy - hs * 1.24);
        V.lineTo(x + hs * 0.32, yy - hs * 1.24);
        V.lineTo(x, yy - hs * 0.42);
        V.closePath();
        // occasional open chorus folder held in front
        if ((k + t) % 3 === 0) {
          Fld.moveTo(x - hs * 0.65, yy - hs * 0.55);
          Fld.lineTo(x + hs * 0.65, yy - hs * 0.55);
          Fld.lineTo(x + hs * 0.55, yy - hs * 0.05);
          Fld.lineTo(x - hs * 0.55, yy - hs * 0.05);
          Fld.closePath();
        }
      }
      fill(c, ink, H);
      fill(c, ink, B, 0.9);
      if (O.paper) fill(c, O.paper, V, 0.92);
      fill(c, ink, Fld, 0.95);
      c.restore();
    }
    // front children's choir flanking the center quartet space
    {
      const g = sm(rg * 2 - 0.6);
      if (g > 0.02) {
        c.save();
        c.globalAlpha *= g;
        const y = by + U * 0.17,
          H = new Path2D(),
          B = new Path2D(),
          Col = new Path2D(),
          s = U * 0.017,
          x0 = bx0 + U * 0.18,
          x1 = bx1 - U * 0.18,
          n = Math.floor((x1 - x0) / (s * 3.3));
        for (let k = 0; k < n; k++) {
          const x = x0 + ((k + 0.5) * (x1 - x0)) / n;
          if (Math.abs(x - cx) < U * 0.48) continue;
          if (!ok(x, y - s * 1.6, s * 2.6)) continue;
          const hs = s * (0.93 + R(k, 80) * 0.14);
          bust(H, B, x, y, hs);
          Col.moveTo(x - hs * 0.45, y - hs * 1.22);
          Col.lineTo(x + hs * 0.45, y - hs * 1.22);
          Col.lineTo(x, y - hs * 0.85);
          Col.closePath();
        }
        fill(c, ink2, H);
        fill(c, ink2, B);
        if (O.paper) fill(c, O.paper, Col, 0.9);
        c.restore();
      }
    }

    // 5. String quartet: violin, violin, viola, cello with chairs, stands, sheet music & contact shadows
    const qg = sm(a * 2 - 0.4);
    if (qg > 0.02) {
      const qy = fy - U * 0.12,
        s = U * 0.04,
        xs = [-1.52, -0.52, 0.52, 1.52].map((k) => cx + k * U * 0.31);
      c.save();
      c.globalAlpha *= qg;
      xs.forEach((ox, k) => {
        const flip = ox < cx ? 1 : -1,
          oy = qy;
        if (!ok(ox, oy - s * 3, s * 4.5)) return;
        // soft contact shadow ellipse anchoring chair, musician & stand
        c.save();
        c.globalAlpha *= 0.2;
        c.fillStyle = ink;
        c.beginPath();
        c.ellipse(ox + flip * s * 0.5, oy + s * 0.45, s * 2.2, s * 0.36, 0, 0, TAU);
        c.fill();
        c.restore();
        // music stand + open sheet music pages
        const mx = ox + flip * s * 2.75,
          my = oy + s * 0.55;
        ST(c, ink, LW(O, 0.72), () => {
          seg(c, mx, my + s * 0.3, mx, my - s * 2.35, ok, 0, 3);
          seg(c, mx - s * 0.65, my + s * 0.35, mx, my + s * 0.05, ok, 0, 2);
          seg(c, mx + s * 0.65, my + s * 0.35, mx, my + s * 0.05, ok, 0, 2);
          seg(c, mx, my + s * 0.05, mx, my + s * 0.45, ok, 0, 2);
        });
        const Sh = poly([
          [mx - s * 1.0, my - s * 3.05],
          [mx + s * 1.0, my - s * 2.35],
          [mx + s * 0.9, my - s * 1.95],
          [mx - s * 1.1, my - s * 2.65],
        ]);
        ko(c, Sh, O);
        ST(c, ink, LW(O, 0.65), () => {
          pl(
            c,
            [
              [mx - s * 1.0, my - s * 3.05],
              [mx + s * 1.0, my - s * 2.35],
              [mx + s * 0.9, my - s * 1.95],
              [mx - s * 1.1, my - s * 2.65],
              [mx - s * 1.0, my - s * 3.05],
            ],
            ok,
            2,
          );
          seg(c, mx - s * 0.05, my - s * 2.3, mx, my - s * 2.7, ok, 0, 2);
        });
        // bentwood concert chair
        ST(c, ink2, LW(O, 0.72), () => {
          seg(c, ox - s * 1.15, oy - s * 1.25, ox + s * 1.15, oy - s * 1.25, ok, 0, 3);
          seg(c, ox - s * 0.95, oy - s * 1.25, ox - s * 1.05, oy + s * 0.35, ok, 0, 3);
          seg(c, ox + s * 0.95, oy - s * 1.25, ox + s * 1.05, oy + s * 0.35, ok, 0, 3);
          seg(c, ox - s * 0.98, oy - s * 0.45, ox + s * 0.98, oy - s * 0.45, ok, 0, 2);
          seg(c, ox - flip * s * 1.05, oy - s * 1.25, ox - flip * s * 1.22, oy - s * 3.3, ok, 0, 3);
          seg(c, ox - flip * s * 0.8, oy - s * 1.25, ox - flip * s * 0.9, oy - s * 2.9, ok, 0, 2);
          seg(c, ox - flip * s * 1.26, oy - s * 3.3, ox - flip * s * 0.82, oy - s * 3.25, ok, 0, 2);
        });
        // musician torso & head (slightly leaning into music)
        c.fillStyle = ink;
        c.beginPath();
        c.arc(ox + flip * s * 0.14, oy - s * 4.42, s * 0.62, 0, TAU);
        c.moveTo(ox - s * 0.82, oy - s * 3.55);
        c.quadraticCurveTo(ox + flip * s * 0.3, oy - s * 3.7, ox + s * 0.88, oy - s * 3.5);
        c.lineTo(ox + s * 0.72, oy - s * 1.25);
        c.lineTo(ox - s * 0.72, oy - s * 1.25);
        c.closePath();
        c.fill();
        // subtle crisp collar accent
        if (O.paper) {
          c.fillStyle = O.paper;
          c.beginPath();
          c.moveTo(ox + flip * s * 0.25, oy - s * 3.65);
          c.lineTo(ox + flip * s * 0.55, oy - s * 3.52);
          c.lineTo(ox + flip * s * 0.22, oy - s * 3.15);
          c.closePath();
          c.fill();
        }
        // legs & shoes
        c.strokeStyle = ink;
        c.lineWidth = s * 0.44;
        c.beginPath();
        c.moveTo(ox - s * 0.38, oy - s * 1.3);
        c.lineTo(ox - s * 0.18 + flip * s * 0.92, oy - s * 1.12);
        c.lineTo(ox - s * 0.25 + flip * s * 1.04, oy + s * 0.32);
        c.moveTo(ox + s * 0.4, oy - s * 1.3);
        c.lineTo(ox + s * 0.5 + flip * s * 0.88, oy - s * 1.2);
        c.lineTo(ox + s * 0.4 + flip * s * 1.0, oy + s * 0.32);
        c.stroke();
        const bw = Math.sin(p * 7 + k * 1.3);
        if (k < 3) {
          const L = s * (k === 2 ? 2.35 : 2.05),
            hx = ox + flip * s * 0.22,
            hy = oy - s * 3.82,
            vx = hx + flip * L * 0.36,
            vy2 = hy + L * 0.04;
          violin(c, O, vx, vy2, L, flip > 0 ? -0.32 : PI + 0.32, 0);
          // left arm reaching gracefully under neck
          ST(c, ink, s * 0.34, () => {
            c.moveTo(ox + flip * s * 0.45, oy - s * 3.3);
            c.quadraticCurveTo(ox + flip * s * 1.35, oy - s * 3.15, hx + flip * L * 0.92, hy - L * 0.2);
          });
          // right bowing arm + crisp bow stick with hair
          const u = bw * s * 0.72;
          ST(c, ink, LW(O, 0.78), () => {
            seg(c, vx - s * 1.35 + u, vy2 + s * 1.48, vx + s * 1.2 + u, vy2 - s * 1.2, ok, 0, 3);
          });
          ST(c, ink2, LW(O, 0.35), () => {
            seg(c, vx - s * 1.28 + u, vy2 + s * 1.56, vx + s * 1.27 + u, vy2 - s * 1.12, ok, 0, 3);
          });
          ST(c, ink, s * 0.32, () => {
            c.moveTo(ox - flip * s * 0.2, oy - s * 3.25);
            c.lineTo(vx - s * 0.8 + u * 0.65, vy2 + s * 0.95);
          });
        } else {
          // cello with endpin, scroll, bridge & bow
          const L = s * 4.35,
            vx = ox + flip * s * 0.48,
            vy2 = oy - s * 1.52;
          // endpin touching stage floor with crisp contact dot
          ST(c, ink, LW(O, 0.95), () => {
            seg(c, vx, vy2 + L * 0.48, vx + flip * s * 0.16, oy + s * 0.44, ok, 0, 3);
          });
          violin(c, O, vx, vy2, L, -PI / 2, 1);
          // left arm cradling fingerboard
          ST(c, ink, s * 0.36, () => {
            c.moveTo(ox + flip * s * 0.45, oy - s * 3.35);
            c.quadraticCurveTo(vx + flip * s * 1.2, oy - s * 3.45, vx, vy2 - L * 0.6);
          });
          const u = bw * s * 0.85;
          ST(c, ink, LW(O, 0.85), () => {
            seg(c, vx - s * 2.35 + u, vy2 + s * 0.26, vx + s * 2.25 + u, vy2 + s * 0.68, ok, 0, 3);
          });
          ST(c, ink2, LW(O, 0.35), () => {
            seg(c, vx - s * 2.3 + u, vy2 + s * 0.38, vx + s * 2.28 + u, vy2 + s * 0.78, ok, 0, 3);
          });
          ST(c, ink, s * 0.34, () => {
            c.moveTo(ox - flip * s * 0.35, oy - s * 3.25);
            c.lineTo(vx - s * 1.1 + u * 0.6, vy2 + s * 0.36);
          });
        }
      });
      c.restore();
    }

    // 6. Aerialist on flowing crimson/accent silk (sculpted acrobat silhouette + wrapped silk tails)
    const ag = sm(a * 2 - 0.6);
    if (ag > 0.02) {
      const ax = cx + (px1 - cx) * 0.56 + Math.sin(p * 2.2) * U * 0.035,
        ay = pt + U * 0.1,
        len = (by - U * 0.26 - ay) * ag,
        fx = ax + U * 0.01,
        fyy = ay + len * 0.58,
        s = U * 0.032;
      // twin hanging silk ribbons
      for (const [off, col, lw] of [
        [-U * 0.008, acc, 1.5],
        [U * 0.014, acc, 1.25],
      ]) {
        ST(c, col, LW(O, lw), () => {
          trace(c, 22, (t) => [ax + off + Math.sin(p * 2.2 + t * 2.5) * U * 0.015 * t, ay + len * t], ok, 0);
        });
      }
      // crisp edge highlight separating silk from background
      ST(c, ink, LW(O, 0.4), () => {
        trace(c, 22, (t) => [ax - U * 0.014 + Math.sin(p * 2.2 + t * 2.5) * U * 0.015 * t, ay + len * t], ok, 0);
      });
      if (ok(fx, fyy, s * 4.5)) {
        // curling silk tail flaring out below hip wrap
        ST(c, acc, LW(O, 1.55), () => {
          trace(
            c,
            18,
            (t) => [
              fx + Math.sin(t * 4.8 + p * 2) * s * 1.15 * t,
              fyy + s * 0.35 + t * s * 5.2,
            ],
            ok,
            0,
          );
        });
        // graceful arched acrobat body silhouette
        c.fillStyle = ink;
        // head tilted gracefully
        c.beginPath();
        c.arc(fx - s * 0.42, fyy - s * 1.55, s * 0.42, 0, TAU);
        c.fill();
        // arched torso
        const Tb = new Path2D();
        Tb.moveTo(fx - s * 0.3, fyy - s * 1.1);
        Tb.quadraticCurveTo(fx + s * 0.35, fyy - s * 0.4, fx + s * 0.05, fyy + s * 0.55);
        Tb.lineTo(fx - s * 0.42, fyy + s * 0.42);
        Tb.quadraticCurveTo(fx - s * 0.12, fyy - s * 0.35, fx - s * 0.58, fyy - s * 0.96);
        Tb.closePath();
        c.fill(Tb);
        // expressive legs (one extended back-out, one curved attitude)
        c.strokeStyle = ink;
        c.lineWidth = s * 0.34;
        c.beginPath();
        c.moveTo(fx - s * 0.18, fyy + s * 0.45);
        c.quadraticCurveTo(fx - s * 1.35, fyy + s * 0.18, fx - s * 2.5, fyy + s * 0.65);
        c.moveTo(fx - s * 0.05, fyy + s * 0.48);
        c.quadraticCurveTo(fx + s * 1.05, fyy + s * 1.2, fx + s * 1.95, fyy + s * 2.25);
        c.stroke();
        // graceful arms (one grasping silk high, one extended gracefully out)
        c.lineWidth = s * 0.25;
        c.beginPath();
        c.moveTo(fx - s * 0.36, fyy - s * 0.95);
        c.quadraticCurveTo(fx + s * 0.25, fyy - s * 1.7, fx, fyy - s * 2.45);
        c.moveTo(fx - s * 0.45, fyy - s * 0.92);
        c.quadraticCurveTo(fx - s * 1.25, fyy - s * 1.35, fx - s * 1.8, fyy - s * 2.0);
        c.stroke();
        // crisp silk waist wrap echo
        ST(c, acc, LW(O, 1.4), () => {
          seg(c, fx - s * 0.46, fyy + s * 0.26, fx + s * 0.26, fyy + s * 0.5, ok, 0, 2);
        });
      }
    }

    // 7. Giant folded-paper low-poly Shia heads hung on fly wires, lit coherently from center spot
    const hg = sm(a * 2 - 0.5);
    if (hg > 0.02)
      for (const [u, sz, ph, vOff, ldir] of [
        [0.21, 0.148, 0, 0.45, 1],
        [0.79, 0.125, 1.7, 0.42, -1],
      ]) {
        const hx = px0 + (px1 - px0) * u - dp * U * 0.06,
          hy = pt + U * vOff - (1 - hg) * U * 0.3;
        c.save();
        c.globalAlpha *= hg;
        ST(c, ink2, LW(O, 0.52), () => {
          seg(c, hx, pt, hx, hy - U * sz * 1.07, ok, 0, 4);
        });
        paperHead(c, O, hx, hy, U * sz, Math.sin(p * 1.3 + ph) * 0.45, 1, ldir);
        c.restore();
      }

    // 8. Proscenium side curtains with gathered folds, tieback cords/tassels & velvet shadow hatching
    const op = sm(a * 1.5),
      half = cx - px0;
    for (const sd of [-1, 1]) {
      const x0 = sd < 0 ? px0 : px1,
        xe = x0 - sd * half * (1 - op * 0.82),
        n = 7,
        tieAt = 0.62,
        tiePull = (t) => sd * U * 0.062 * Math.exp(-(((t - tieAt) / 0.28) ** 2)) * op;
      const edge = (t) => xe + Math.sin(t * 7.5 + sd) * U * 0.008 * t + tiePull(t);
      const P = new Path2D();
      P.moveTo(x0, pt);
      P.lineTo(xe, pt);
      for (let k = 1; k <= 16; k++) {
        const t = k / 16;
        P.lineTo(edge(t), pt + (fy + apronH - pt) * t);
      }
      P.lineTo(x0, fy + apronH);
      P.closePath();
      ko(c, P, O);
      c.save();
      c.clip(P);
      fill(c, acc, P, 0.22);
      // outer edge shadow & valley hatching between drapery pleats
      const outW = (xe - x0) * 0.42;
      fill(
        c,
        ink,
        poly([
          [x0, pt],
          [x0 + outW, pt],
          [x0 + outW * 0.72, fy + apronH],
          [x0, fy + apronH],
        ]),
        0.1,
      );
      ST(c, ink, LW(O, 0.55), () => {
        for (let k = 0; k <= n * 2; k++) {
          const u = k / (n * 2);
          trace(
            c,
            18,
            (t) => [x0 + (xe - x0) * u + tiePull(t) * u * 1.05 + Math.sin(t * 5.5 + k) * U * 0.006, pt + (fy + apronH - pt) * t],
            ok,
            0,
          );
        }
      });
      // crisp cross-hatch in the deepest gathered waist
      c.save();
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.3);
      hatch(c, P, Math.min(x0, xe) - U * 0.08, pt + (fy - pt) * 0.48, Math.max(x0, xe) + U * 0.08, pt + (fy - pt) * 0.76, 4.4 * sc, sd * 0.32, ok, 4);
      c.restore();
      c.restore();
      // curtain leading edge contour
      ST(c, ink, LW(O, 1.05), () => trace(c, 18, (t) => [edge(t), pt + (fy + apronH - pt) * t], ok, 0));
      // tieback sash cord & tassel at waist
      const ty = pt + (fy + apronH - pt) * tieAt,
        txE = edge(tieAt);
      ST(c, acc2, LW(O, 1.3), () => {
        trace(c, 10, (t) => [x0 + (txE - x0) * t, ty + Math.sin(t * PI) * U * 0.025], ok, 0);
      });
      ST(c, ink, LW(O, 0.7), () => {
        trace(c, 10, (t) => [x0 + (txE - x0) * t, ty + Math.sin(t * PI) * U * 0.025], ok, 0);
      });
      // small tassel drop
      ST(c, acc2, LW(O, 1.4), () => seg(c, txE, ty + U * 0.015, txE, ty + U * 0.068, ok, 0, 2));
      ST(c, ink, LW(O, 0.65), () => {
        ell(c, txE, ty + U * 0.014, U * 0.013, U * 0.013, ok);
        seg(c, txE - U * 0.012, ty + U * 0.068, txE + U * 0.012, ty + U * 0.068, ok, 0, 2);
      });
      // outer vertical proscenium frame rail
      ST(c, ink, LW(O, 1.15), () => seg(c, x0, pt - U * 0.03, x0, fy + apronH, ok, 0, 4));
    }

    // 9. Scalloped valance with velvet hatching, gold/acc2 trim braid & fringe ticks
    const V = new Path2D(),
      sw = 5,
      vw = (px1 - px0) / sw,
      valTop = pt - U * 0.03,
      valSide = pt + U * 0.075,
      valBot = pt + U * 0.21;
    V.moveTo(px0, valTop);
    V.lineTo(px1, valTop);
    V.lineTo(px1, valSide);
    for (let k = sw; k > 0; k--) {
      const x = px0 + vw * k;
      V.quadraticCurveTo(x - vw / 2, valBot, x - vw, valSide);
    }
    V.closePath();
    // cast shadow directly under valance onto curtains/backdrop
    c.save();
    c.translate(0, U * 0.028);
    fill(c, ink, V, 0.12);
    c.restore();
    ko(c, V, O);
    fill(c, acc, V, 0.36);
    c.save();
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 0.38);
    hatch(c, V, px0, valTop, px1, valBot, 3.2 * sc, 1.18, ok, 4);
    c.restore();
    // scalloped swag fold lines + acc2 trim braid + delicate fringe ticks
    ST(c, acc2, LW(O, 1.1), () => {
      for (let k = 0; k < sw; k++) {
        const x = px0 + vw * k;
        trace(
          c,
          14,
          (t) => {
            const u = 1 - t;
            return [x + vw * t, u * u * (valSide - U * 0.015) + 2 * u * t * (valBot - U * 0.02) + t * t * (valSide - U * 0.015)];
          },
          ok,
          0,
        );
      }
    });
    ST(c, ink, LW(O, 0.38), () => {
      for (let k = 0; k < sw; k++) {
        const x = px0 + vw * k;
        // subtle internal draped swag curves
        for (const d of [0.32, 0.62]) {
          trace(
            c,
            10,
            (t) => {
              const u = 1 - t;
              const y0 = valTop + (valSide - valTop) * d,
                ym = valTop + (valBot - valTop) * d;
              return [x + vw * t, u * u * y0 + 2 * u * t * ym + t * t * y0];
            },
            ok,
            0,
          );
        }
        // delicate fringe ticks along bottom curve
        for (let j = 1; j < 11; j++) {
          const t = j / 11,
            u = 1 - t,
            fx = x + vw * t,
            fy0 = u * u * valSide + 2 * u * t * valBot + t * t * valSide;
          seg(c, fx, fy0, fx, fy0 + U * 0.02, ok, 0, 2);
        }
      }
    });
    ST(c, ink, LW(O, 0.95), () => {
      seg(c, px0, valTop, px1, valTop, ok, 0, 4);
      for (let k = 0; k < sw; k++) {
        const x = px0 + vw * k;
        trace(
          c,
          14,
          (t) => {
            const u = 1 - t;
            return [x + vw * t, u * u * valSide + 2 * u * t * valBot + t * t * valSide];
          },
          ok,
          0,
        );
      }
    });
    c.restore();
  }

  /* ===================== GAME OF ZONES: THE NORTH REMEMBERS ===================== */
  // House Raptors sigil: a three-toed track (original, not the team mark)
  function track(c, O, x, y, s, col) {
    if (!O.ok(x, y, s)) return;
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y + s * 0.44, s * 0.34, s * 0.25, 0, 0, TAU);
    c.fill();
    for (const an of [-PI / 2 - 0.54, -PI / 2, -PI / 2 + 0.54]) {
      const L = s * (an === -PI / 2 ? 1.08 : 0.88);
      c.beginPath();
      c.moveTo(x + Math.cos(an + PI / 2) * s * 0.13, y + s * 0.28 + Math.sin(an + PI / 2) * s * 0.13);
      c.quadraticCurveTo(
        x + Math.cos(an) * L * 0.6 + Math.cos(an + PI / 2) * s * 0.08,
        y + s * 0.28 + Math.sin(an) * L * 0.6 + Math.sin(an + PI / 2) * s * 0.08,
        x + Math.cos(an) * L,
        y + s * 0.28 + Math.sin(an) * L,
      );
      c.quadraticCurveTo(
        x + Math.cos(an) * L * 0.6 - Math.cos(an + PI / 2) * s * 0.08,
        y + s * 0.28 + Math.sin(an) * L * 0.6 - Math.sin(an + PI / 2) * s * 0.08,
        x + Math.cos(an - PI / 2) * s * 0.13,
        y + s * 0.28 + Math.sin(an - PI / 2) * s * 0.13,
      );
      c.closePath();
      c.fill();
    }
  }
  function pennant(c, O, x, y, bw, bh, sway, col) {
    const { ok, ink, acc2, sc } = O,
      wv = (t) => Math.sin(t * 3 + sway) * bw * 0.065 * t,
      E = [[x, y]];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      E.push([x + bw + wv(t), y + bh * t]);
    }
    E.push([x + bw / 2 + wv(0.8), y + bh * 0.8], [x + wv(1), y + bh]);
    for (let k = 8; k >= 0; k--) {
      const t = k / 8;
      E.push([x + wv(t), y + bh * t]);
    }
    const P = poly(E);
    // crisp drop shadow cast slightly down-right onto stone masonry
    c.save();
    c.translate(bw * 0.09, bw * 0.07);
    fill(c, ink, P, 0.16);
    c.restore();
    ko(c, P, O);
    fill(c, col, P, 0.82);
    c.save();
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 0.36);
    hatch(c, P, x - bw * 0.1, y, x + bw * 1.15, y + bh, 3.0 * sc, PI / 2, ok, 4);
    c.restore();
    // subtle fold shadow along right edge
    c.save();
    c.clip(P);
    fill(
      c,
      ink,
      poly([
        [x + bw * 0.72, y],
        [x + bw * 1.2, y],
        [x + bw * 1.2, y + bh],
        [x + bw * 0.72 + wv(1), y + bh],
      ]),
      0.16,
    );
    // inner gold/acc2 heraldic border trim
    ST(c, acc2, LW(O, 0.6), () => {
      pl(
        c,
        [
          [x + bw * 0.1, y + bh * 0.05],
          [x + bw * 0.1 + wv(0.88), y + bh * 0.88],
          [x + bw * 0.5 + wv(0.74), y + bh * 0.73],
          [x + bw * 0.9 + wv(0.88), y + bh * 0.88],
          [x + bw * 0.9, y + bh * 0.05],
        ],
        ok,
        3,
      );
    });
    c.restore();
    // iron crossbar + finials + banner edge
    ST(c, ink, LW(O, 0.88), () => {
      seg(c, x - bw * 0.16, y, x + bw * 1.16, y, ok, 0, 3);
      pl(c, E, ok, 3);
    });
    c.fillStyle = ink;
    for (const fx of [x - bw * 0.18, x + bw * 1.18]) {
      if (!ok(fx, y, bw * 0.05)) continue;
      c.beginPath();
      c.arc(fx, y, bw * 0.048, 0, TAU);
      c.fill();
    }
    if (O.paper && bh > bw * 0.9) track(c, O, x + bw / 2 + wv(0.35), y + bh * 0.35, bw * 0.31, O.paper);
  }
  function crenels(c, x0, x1, y, mh, mw, ok) {
    const n = Math.max(2, Math.round((x1 - x0) / (mw * 2))),
      u = (x1 - x0) / (n * 2 - 1),
      P = [[x0, y + mh]];
    for (let k = 0; k < n * 2 - 1; k++) {
      const xa = x0 + k * u,
        up = k % 2 === 0;
      P.push([xa, up ? y : y + mh], [xa + u, up ? y : y + mh]);
    }
    P.push([x1, y + mh]);
    pl(c, P, ok, 3);
    return { n, u };
  }
  function snow(c, O, x0, x1, y0, y1, n, seed) {
    const { p, a, ok, sc } = O;
    // soft crisp winter flakes without heavy comic outlines
    c.save();
    const ga = c.globalAlpha;
    for (let pass = 0; pass < 2; pass++) {
      const P = new Path2D();
      for (let k = 0; k < n; k++) {
        if ((k & 1) !== pass) continue;
        if (R(k, seed) > a * 1.2) continue;
        const f = (R(k, seed + 1) + p * (0.28 + 0.25 * R(k, seed + 2))) % 1,
          x = x0 + R(k, seed + 3) * (x1 - x0) + Math.sin(f * 7 + k) * 5 * sc,
          y = y0 + f * (y1 - y0),
          r = (pass ? 0.85 + 0.95 * R(k, seed + 4) : 0.55 + 0.55 * R(k, seed + 4)) * sc;
        if (!ok(x, y, r)) continue;
        P.moveTo(x + r, y);
        P.arc(x, y, r, 0, TAU);
      }
      if (pass === 0) {
        c.globalAlpha = ga * 0.22;
        c.fillStyle = O.ink2;
        c.fill(P);
        c.globalAlpha = ga;
      } else {
        c.fillStyle = O.halo;
        c.fill(P);
        c.strokeStyle = O.ink2;
        c.lineWidth = LW(O, 0.2);
        c.globalAlpha = ga * 0.38;
        c.stroke(P);
        c.globalAlpha = ga;
      }
    }
    c.restore();
  }
  function flames(c, O, x, y, wd, ht, ph) {
    const { ok, acc, acc2, p, paper } = O;
    if (!ok(x, y - ht * 0.5, wd * 0.5)) return;
    // soft ambient heat glow halo behind flames
    c.save();
    c.globalAlpha *= 0.14;
    c.fillStyle = acc2;
    c.beginPath();
    c.ellipse(x, y - ht * 0.42, wd * 0.85, ht * 0.72, 0, 0, TAU);
    c.fill();
    c.restore();
    for (const [col, k, cnt] of [
      [acc, 1, 7],
      [acc2, 0.62, 5],
      [paper || O.halo, 0.32, 3],
    ]) {
      c.fillStyle = col;
      c.beginPath();
      for (let j = 0; j < cnt; j++) {
        const u = (j - (cnt - 1) / 2) / ((cnt - 1) * 0.58 || 1),
          h = ht * k * (0.48 + 0.52 * Math.cos(u * 1.25)) * (1 + 0.1 * Math.sin(p * 11 + j * 2.1 + ph)),
          xx = x + u * wd * 0.48 * k,
          sw = Math.sin(p * 8 + j * 1.4 + ph) * wd * 0.08 * (1 + 0.3 * Math.abs(u));
        c.moveTo(xx - wd * 0.16 * k, y);
        c.quadraticCurveTo(xx - wd * 0.2 * k + sw * 0.3, y - h * 0.48, xx + sw, y - h);
        c.quadraticCurveTo(xx + wd * 0.18 * k - sw * 0.2, y - h * 0.52, xx + wd * 0.16 * k, y);
      }
      c.fill();
    }
    // a handful of rising warm sparks/embers
    c.fillStyle = acc2;
    c.beginPath();
    for (let j = 0; j < 6; j++) {
      const f = (R(j, 425) + p * 0.5 + 3) % 1,
        ex = x + (R(j, 426) - 0.5) * wd * 0.9 + Math.sin(f * 6 + j) * wd * 0.12,
        ey = y - ht * (0.65 + f * 1.1),
        er = (0.7 + 0.5 * R(j, 427)) * O.sc * (1 - f * 0.6);
      if (!ok(ex, ey, er)) continue;
      c.moveTo(ex + er, ey);
      c.arc(ex, ey, er, 0, TAU);
    }
    c.fill();
  }
  // puffy inflatable raptor (original design), built of overlapping vinyl tubes with seams & directional shading
  function tube(c, O, P, r0, r1, seams) {
    const { ok, ink, acc, acc2, sc } = O,
      n = P.length,
      L = [],
      Rt = [];
    for (let k = 0; k < n; k++) {
      const a = P[Math.max(0, k - 1)],
        b = P[Math.min(n - 1, k + 1)],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        d = Math.hypot(dx, dy) || 1,
        r = r0 + ((r1 - r0) * k) / (n - 1),
        nx = -dy / d,
        ny = dx / d;
      L.push([P[k][0] + nx * r, P[k][1] + ny * r, nx, ny, r]);
      Rt.push([P[k][0] - nx * r, P[k][1] - ny * r]);
    }
    const Q = new Path2D();
    L.forEach(([x, y], k) => (k ? Q.lineTo(x, y) : Q.moveTo(x, y)));
    const e = P[n - 1],
      ae = Math.atan2(L[n - 1][3], L[n - 1][2]);
    Q.arc(e[0], e[1], r1, ae, ae + PI, true);
    for (let k = n - 1; k >= 0; k--) Q.lineTo(Rt[k][0], Rt[k][1]);
    const as = Math.atan2(-L[0][3], -L[0][2]);
    Q.arc(P[0][0], P[0][1], r0, as, as + PI, true);
    Q.closePath();
    return {
      draw() {
        ko(c, Q, O);
        fill(c, acc, Q, 0.34);
        c.save();
        c.clip(Q);
        // coherent cylindrical volume shading on upper-right back side (away from pyre glow on left)
        const Sh = new Path2D();
        L.forEach(([x, y], k) => (k ? Sh.lineTo(x, y) : Sh.moveTo(x, y)));
        for (let k = n - 1; k >= 0; k--) {
          const [x, y, nx, ny, r] = L[k];
          Sh.lineTo(x - nx * r * 0.72, y - ny * r * 0.72);
        }
        Sh.closePath();
        fill(c, ink, Sh, 0.08);
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 0.34);
        c.beginPath();
        for (let k = 0; k < n - 1; k++) {
          const [x0, y0, nx0, ny0, r] = L[k],
            [x1, y1, nx1, ny1, rn] = L[k + 1];
          for (let s = 0; s < 3; s++) {
            const u = (s + 0.5) / 3,
              ax = x0 + (x1 - x0) * u,
              ay = y0 + (y1 - y0) * u,
              nx = nx0 + (nx1 - nx0) * u,
              ny = ny0 + (ny1 - ny0) * u,
              rr = r + (rn - r) * u;
            // curved cross-contour hatch hugging vinyl puffiness
            seg(c, ax, ay, ax - nx * rr * 0.62, ay - ny * rr * 0.62, ok, 0, 3);
          }
        }
        c.stroke();
        // subtle warm pyre rim reflection along left/lower edge
        c.strokeStyle = acc2;
        c.lineWidth = LW(O, 1.3);
        c.globalAlpha *= 0.35;
        c.beginPath();
        Rt.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.stroke();
        c.restore();
        if (seams) {
          c.save();
          c.setLineDash([2.8 * sc, 2.2 * sc]);
          ST(c, ink, LW(O, 0.45), () => {
            trace(
              c,
              Math.max(6, n * 2),
              (t) => {
                const f = t * (n - 1),
                  k = Math.min(n - 2, f | 0),
                  u = f - k,
                  [x0, y0, nx0, ny0, rr0] = L[k],
                  [x1, y1, nx1, ny1, rr1] = L[k + 1],
                  x = x0 + (x1 - x0) * u,
                  y = y0 + (y1 - y0) * u,
                  nx = nx0 + (nx1 - nx0) * u,
                  ny = ny0 + (ny1 - ny0) * u,
                  rr = rr0 + (rr1 - rr0) * u;
                return [x - nx * rr * 0.62, y - ny * rr * 0.62];
              },
              ok,
              0,
            );
          });
          c.restore();
        }
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 1.0);
        c.stroke(Q);
      },
    };
  }
  function raptor(c, O, x, gy, s, inf, p, wallTop) {
    const k = 0.4 + 0.6 * inf,
      X = (u, v) => [x + u * s, gy - v * s],
      sw = Math.sin(p * 1.7) * 0.022 * inf;
    c.save();
    // Clip cleanly above the battlement line so feet/legs never poke beneath the wall!
    c.beginPath();
    c.rect(x - s * 1.4, gy - s * 1.6, s * 2.8, wallTop - (gy - s * 1.6) + 2);
    c.clip();
    // Guy-wires behind the wall rising cleanly to neck & tail
    ST(c, O.ink2, LW(O, 0.55), () => {
      seg(c, x + (0.26 + sw) * s, gy - 0.78 * s, x + 0.62 * s, wallTop, O.ok, 0, 4);
      seg(c, x - 0.42 * s, gy - 0.36 * s, x - 0.66 * s, wallTop, O.ok, 0, 4);
    });
    const parts = [
      tube(
        c,
        O,
        [X(-0.08, 0.44), X(-0.3, 0.4), X(-0.52, 0.3), X(-0.7, 0.17), X(-0.82, 0.08)],
        s * 0.125 * k,
        s * 0.028 * k,
        1,
      ),
      tube(c, O, [X(-0.02, 0.38), X(-0.04, 0.2), X(-0.02, 0.05)], s * 0.068 * k, s * 0.052 * k, 0),
      tube(c, O, [X(-0.12, 0.45), X(0.04, 0.51), X(0.16, 0.56)], s * 0.175 * k, s * 0.145 * k, 1),
      tube(c, O, [X(0.12, 0.38), X(0.15, 0.2), X(0.14, 0.05)], s * 0.072 * k, s * 0.055 * k, 0),
      tube(c, O, [X(0.17, 0.57), X(0.24 + sw, 0.72), X(0.28 + sw, 0.85)], s * 0.082 * k, s * 0.068 * k, 1),
    ];
    for (const q of parts) q.draw();
    // vinyl belly pleat / highlight curve on torso
    if (O.halo) {
      c.save();
      c.strokeStyle = O.halo;
      c.lineWidth = LW(O, 1.3);
      c.globalAlpha *= 0.42;
      c.beginPath();
      trace(c, 10, (t) => [x + (-0.08 + t * 0.2) * s, gy - (0.56 + Math.sin(t * PI) * 0.04 + t * 0.06) * s], O.ok, 0);
      c.stroke();
      c.restore();
    }
    // head: cohesive puffy skull + snout silhouette, goofy round teeth, nostril & gleaming eye
    const hx = x + (0.33 + sw) * s,
      hy = gy - 0.9 * s,
      Hd = new Path2D();
    Hd.moveTo(hx - s * 0.1 * k, hy - s * 0.05 * k);
    Hd.quadraticCurveTo(hx + s * 0.02 * k, hy - s * 0.11 * k, hx + s * 0.11 * k, hy - s * 0.05 * k);
    Hd.quadraticCurveTo(hx + s * 0.26 * k, hy - s * 0.045 * k, hx + s * 0.27 * k, hy + s * 0.015 * k);
    Hd.quadraticCurveTo(hx + s * 0.26 * k, hy + s * 0.05 * k, hx + s * 0.2 * k, hy + s * 0.062 * k);
    Hd.quadraticCurveTo(hx + s * 0.08 * k, hy + s * 0.092 * k, hx - s * 0.05 * k, hy + s * 0.072 * k);
    Hd.quadraticCurveTo(hx - s * 0.13 * k, hy + s * 0.045 * k, hx - s * 0.1 * k, hy - s * 0.05 * k);
    Hd.closePath();
    ko(c, Hd, O);
    fill(c, O.acc, Hd, 0.34);
    // subtle upper-head shadow hatching & vinyl highlight
    c.save();
    c.strokeStyle = O.ink;
    c.lineWidth = LW(O, 0.34);
    hatch(c, Hd, hx - s * 0.12 * k, hy - s * 0.12 * k, hx + s * 0.28 * k, hy + s * 0.02 * k, 3.0 * O.sc, 0.65, O.ok, 3);
    c.restore();
    // open goofy mouth shadow interior
    ST(c, O.ink, LW(O, 0.72), () => {
      trace(c, 8, (t) => [hx + (-0.01 + t * 0.26) * s * k, hy + (0.036 + Math.sin(t * PI) * 0.008) * s * k], O.ok, 0);
    });
    // puffy round teeth along jaw line
    c.strokeStyle = O.ink;
    c.lineWidth = LW(O, 0.42);
    for (let j = 0; j < 6; j++) {
      const tx = hx + (0.02 + j * 0.038) * s * k,
        ty = hy + s * 0.042 * k;
      if (!O.ok(tx, ty, s * 0.02)) continue;
      c.fillStyle = O.paper || O.halo;
      c.beginPath();
      c.arc(tx, ty, s * 0.013 * k, 0, PI);
      c.closePath();
      c.fill();
      c.stroke();
    }
    // outer head contour
    c.strokeStyle = O.ink;
    c.lineWidth = LW(O, 1.0);
    c.stroke(Hd);
    // nostril dot + cheeky curved snout seam
    if (O.ok(hx + s * 0.19 * k, hy - s * 0.005 * k, s * 0.015)) {
      c.fillStyle = O.ink;
      c.beginPath();
      c.arc(hx + s * 0.2 * k, hy - s * 0.005 * k, s * 0.009 * k, 0, TAU);
      c.fill();
    }
    // expressive eye with tiny specular glint
    if (O.ok(hx, hy, s * 0.03)) {
      const ex = hx + s * 0.022 * k,
        ey = hy - s * 0.032 * k;
      c.fillStyle = O.ink;
      c.beginPath();
      c.arc(ex, ey, s * 0.017 * k, 0, TAU);
      c.fill();
      if (O.halo) {
        c.fillStyle = O.halo;
        c.beginPath();
        c.arc(ex - s * 0.005 * k, ey - s * 0.005 * k, s * 0.0055 * k, 0, TAU);
        c.fill();
      }
    }
    // cute stubby inflatable T-Rex arm with two little vinyl claws (replacing black checkmark!)
    const ax0 = x + 0.19 * s,
      ay0 = gy - 0.54 * s;
    const arm = tube(
      c,
      O,
      [
        [ax0, ay0],
        [ax0 + 0.075 * s, ay0 + 0.045 * s],
        [ax0 + 0.115 * s, ay0 + 0.025 * s],
      ],
      s * 0.026 * k,
      s * 0.018 * k,
      0,
    );
    arm.draw();
    ST(c, O.ink, LW(O, 0.72), () => {
      seg(c, ax0 + 0.125 * s, ay0 + 0.02 * s, ax0 + 0.148 * s, ay0 + 0.012 * s, O.ok, 0, 2);
      seg(c, ax0 + 0.125 * s, ay0 + 0.03 * s, ax0 + 0.144 * s, ay0 + 0.038 * s, O.ok, 0, 2);
    });
    c.restore();
    // small iron anchor rings right on the parapet crest where the guy-wires tie off
    ST(c, O.ink, LW(O, 0.8), () => {
      for (const rx of [x + 0.62 * s, x - 0.66 * s]) {
        ell(c, rx, wallTop + 1, s * 0.018, s * 0.018, O.ok);
      }
    });
  }
  function pyre(c, O) {
    const { p, a, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const wx0 = xa - U * 0.04,
      wx1 = xb - U * 0.02,
      gy = bot - U * 0.1,
      wy = gy - U * 0.62,
      mh = U * 0.072,
      mw = U * 0.052;
    const ig = sm(a * 1.7 - 0.2),
      rs = Math.min(U * 1.92, (gy - top) * 0.96, W * 0.54);
    // 1. Towering goofy inflatable raptor cleanly behind the battlement wall
    if (ig > 0.02) {
      raptor(c, O, xa + W * 0.66 - dp * U * 0.04, gy + U * 0.02, rs * (0.55 + 0.45 * ig), ig, p, wy + mh * 0.95);
    }

    // 2. Northern stone battlement wall (exact flush width wx0..wx1)
    const Wp = new Path2D();
    Wp.rect(wx0, wy + mh, wx1 - wx0, gy - wy - mh);
    ko(c, Wp, O);
    // solid merlon knockouts so sky/raptor never bleed through merlons
    const nC = Math.max(2, Math.round((wx1 - wx0) / (mw * 2))),
      cu = (wx1 - wx0) / (nC * 2 - 1);
    for (let k = 0; k < nC * 2 - 1; k += 2) {
      const mx = wx0 + k * cu;
      const Mp = poly([
        [mx, wy],
        [mx + cu, wy],
        [mx + cu, wy + mh + 1],
        [mx, wy + mh + 1],
      ]);
      ko(c, Mp, O);
      // delicate stone coping cap + soft snow pillow atop each merlon
      if (O.halo) {
        c.fillStyle = O.halo;
        c.beginPath();
        c.moveTo(mx - 1, wy);
        c.quadraticCurveTo(mx + cu * 0.5, wy - mh * 0.26, mx + cu + 1, wy);
        c.closePath();
        c.fill();
      }
      ST(c, ink, LW(O, 0.55), () => seg(c, mx, wy + mh * 0.24, mx + cu, wy + mh * 0.24, ok, 0, 2));
    }
    // subtle shadow band beneath parapet overhang
    fill(
      c,
      ink,
      poly([
        [wx0, wy + mh],
        [wx1, wy + mh],
        [wx1, wy + mh + U * 0.036],
        [wx0, wy + mh + U * 0.036],
      ]),
      0.13,
    );
    // warm reflected pyre glow brushed softly on the masonry right behind the stake
    const sx = xa + W * 0.28 - dp * U * 0.08,
      sy = gy + U * 0.02,
      pr = U * 0.3,
      fg = sm(a * 2 - 0.5);
    if (fg > 0.02) {
      c.save();
      c.clip(Wp);
      c.globalAlpha *= 0.14 * fg;
      c.fillStyle = acc2;
      c.beginPath();
      c.ellipse(sx, gy - U * 0.22, U * 0.58, U * 0.42, 0, 0, TAU);
      c.fill();
      c.restore();
    }
    // staggered ashlar stone courses with sparse weathered stone hatching
    const ch = U * 0.068;
    for (let y = wy + mh + ch, r = 0; y < gy; y += ch, r++) {
      const off = r % 2 ? ch : ch * 2.1;
      for (let x = wx0 + off, cIdx = 0; x < wx1; x += ch * 2.2, cIdx++) {
        if (R(r * 31 + cIdx, 380) > 0.8) {
          const bw = Math.min(ch * 2.2, wx1 - x);
          const Bp = poly([
            [x, y - ch],
            [x + bw, y - ch],
            [x + bw, y],
            [x, y],
          ]);
          fill(c, ink, Bp, 0.08);
          c.save();
          c.strokeStyle = ink2;
          c.lineWidth = LW(O, 0.28);
          hatch(c, Bp, x, y - ch, x + bw, y, 3.6 * sc, 0.22, ok, 2);
          c.restore();
        }
      }
    }
    ST(c, ink2, LW(O, 0.4), () => {
      for (let y = wy + mh + ch, r = 0; y < gy; y += ch, r++) {
        seg(c, wx0, y, wx1, y, ok, 0, 5);
        for (let x = wx0 + (r % 2 ? ch : ch * 2.1); x < wx1; x += ch * 2.2)
          seg(c, x, y, x, y - ch, ok, 0, 4);
      }
    });
    ST(c, ink, LW(O, 1.0), () => {
      crenels(c, wx0, wx1, wy, mh, mw, ok);
      seg(c, wx0, wy + mh + U * 0.022, wx1, wy + mh + U * 0.022, ok, 0, 4);
      seg(c, wx0, gy, wx1, gy, ok, 0, 4);
    });

    // 3. House Raptors hanging banners
    const bg = sm(a * 2 - 0.3);
    if (bg > 0.02)
      for (const u of [0.09, 0.49, 0.89]) {
        const bw = U * 0.21,
          bh = (gy - wy) * 0.72 * bg;
        pennant(c, O, wx0 + (wx1 - wx0) * u - bw / 2, wy + mh * 1.45, bw, bh, p * 2 + u * 5, acc);
      }

    // 4. Ground snowdrifts along the wall base (dipping cleanly around the hot melted pyre ring)
    ST(c, ink, LW(O, 0.65), () => {
      trace(
        c,
        60,
        (t) => {
          const tx = wx0 + t * (wx1 - wx0),
            melt = Math.exp(-(((tx - sx) / (U * 0.45)) ** 2));
          return [tx, gy + U * 0.045 + Math.sin(t * 9) * U * 0.015 * (1 - melt) + melt * U * 0.018];
        },
        ok,
        0,
      );
    });
    // dark wet melted earth/stone contact ellipse under the pyre
    c.save();
    c.globalAlpha *= 0.24;
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(sx, sy + U * 0.015, pr * 1.32, U * 0.055, 0, 0, TAU);
    c.fill();
    c.restore();

    // 5. The stake on its crisscross split-log pyre with lashed rope bindings & curling smoke
    ST(c, ink, LW(O, 2.2), () => seg(c, sx, sy - U * 0.05, sx, sy - U * 0.68, ok, 0, 3));
    ST(c, ink2, LW(O, 0.55), () => seg(c, sx + U * 0.006, sy - U * 0.05, sx + U * 0.006, sy - U * 0.68, ok, 0, 2));
    // crossed rope lashings binding the stake (clean wrapped coils)
    ST(c, acc2, LW(O, 1.0), () => {
      for (let k = 0; k < 4; k++) {
        const y = sy - U * (0.35 + k * 0.04);
        seg(c, sx - U * 0.024, y - U * 0.008, sx + U * 0.024, y + U * 0.008, ok, 0, 2);
      }
    });
    ST(c, ink, LW(O, 0.65), () => {
      for (let k = 0; k < 4; k++) {
        const y = sy - U * (0.35 + k * 0.04);
        seg(c, sx - U * 0.024, y + U * 0.008, sx + U * 0.024, y - U * 0.008, ok, 0, 2);
      }
    });
    // stacked split logs with elliptical end-grain rings
    const logs = [
      [-0.78, 0.0, 0.34, 0.06],
      [-0.32, 0.02, 0.4, 0.14],
      [0.32, 0.01, 0.38, -0.14],
      [0.72, 0.0, 0.3, -0.05],
      [-0.5, 0.065, 0.32, 0.34],
      [0.5, 0.065, 0.32, -0.34],
      [0.0, 0.05, 0.42, 0.04],
    ];
    for (const [lu, lv, ll, ang] of logs) {
      const lx = sx + lu * pr * 0.72,
        ly = sy - lv * U - U * 0.025,
        hlen = ll * pr * 0.78,
        lw2 = U * 0.026,
        ca = Math.cos(ang),
        sa = Math.sin(ang);
      const Lg = poly([
        [lx - ca * hlen - sa * lw2, ly - sa * hlen + ca * lw2],
        [lx + ca * hlen - sa * lw2, ly + sa * hlen + ca * lw2],
        [lx + ca * hlen + sa * lw2, ly + sa * hlen - ca * lw2],
        [lx - ca * hlen + sa * lw2, ly - sa * hlen - ca * lw2],
      ]);
      ko(c, Lg, O);
      fill(c, ink, Lg, 0.18);
      ST(c, ink, LW(O, 0.78), () => {
        pl(
          c,
          [
            [lx - ca * hlen - sa * lw2, ly - sa * hlen + ca * lw2],
            [lx + ca * hlen - sa * lw2, ly + sa * hlen + ca * lw2],
            [lx + ca * hlen + sa * lw2, ly + sa * hlen - ca * lw2],
            [lx - ca * hlen + sa * lw2, ly - sa * hlen - ca * lw2],
            [lx - ca * hlen - sa * lw2, ly - sa * hlen + ca * lw2],
          ],
          ok,
          2,
        );
      });
      // end-grain disc facing viewer slightly
      const ex = lx + ca * hlen,
        ey = ly + sa * hlen;
      ST(c, ink, LW(O, 0.6), () => ell(c, ex, ey, lw2 * 0.55, lw2 * 0.95, ok, 0, TAU, ang));
    }
    // layered organic flames + curling tapered smoke ribbons
    if (fg > 0.02) {
      flames(c, O, sx, sy - U * 0.065, pr * 1.18 * fg, U * 0.44 * fg, 0);
      c.save();
      c.globalAlpha *= 0.38;
      for (const [off, ph, amp, ht] of [
        [-U * 0.03, 0, U * 0.065, U * 0.78],
        [U * 0.04, 1.9, U * 0.055, U * 0.62],
      ]) {
        const Sm = new Path2D(),
          ptsL = [],
          ptsR = [];
        for (let k = 0; k <= 18; k++) {
          const t = k / 18,
            mx = sx + off + Math.sin(t * 5.2 + p * 2 + ph) * amp * t,
            my = sy - U * 0.48 * fg - t * ht,
            hw = U * (0.012 + 0.048 * t * (1 - t * 0.35));
          ptsL.push([mx - hw, my]);
          ptsR.push([mx + hw, my]);
        }
        ptsL.forEach(([x, y], k) => (k ? Sm.lineTo(x, y) : Sm.moveTo(x, y)));
        for (let k = ptsR.length - 1; k >= 0; k--) Sm.lineTo(ptsR[k][0], ptsR[k][1]);
        Sm.closePath();
        fill(c, ink2, Sm, 0.35);
      }
      c.restore();
      ST(c, ink2, LW(O, 0.42), () => {
        trace(
          c,
          20,
          (t) => [sx - U * 0.025 + Math.sin(t * 5.2 + p * 2) * U * 0.065 * t, sy - U * 0.5 * fg - t * U * 0.76],
          ok,
          0,
        );
      });
    }
    snow(c, O, wx0, wx1, top, gy, 88, 410);
    c.restore();
  }

  /* ===================== THE BROCCOLI TREE ===================== */
  // a lone broccoli-shaped tree: stalks fanning from a short trunk to floret clusters that make one dome
  function broc(c, O, tx, gy, s, mode, seed) {
    // mode: 0 full, 1 blossom, 2 autumn, 3 winter bare, 4 night silhouette
    const { ok, ink, acc, acc2, sc } = O,
      crY = gy - s * 1.04,
      stalks = [
        [-0.6, -0.05],
        [-0.36, -0.32],
        [-0.1, -0.44],
        [0.14, -0.42],
        [0.4, -0.3],
        [0.62, -0.06],
      ];
    const tips = stalks.map(([u, v]) => [tx + u * s * 0.85, crY + v * s * 0.6]);
    // soft ground contact shadow anchoring tree on the bank
    c.save();
    c.globalAlpha *= mode === 4 ? 0.35 : 0.16;
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(tx + s * 0.04, gy + s * 0.012, s * 0.28, s * 0.045, 0, 0, TAU);
    c.fill();
    c.restore();
    // solid tapered trunk + flared roots
    const Tr = new Path2D();
    Tr.moveTo(tx - s * 0.14, gy + s * 0.01);
    Tr.quadraticCurveTo(tx - s * 0.085, gy - s * 0.12, tx - s * 0.065, gy - s * 0.34);
    Tr.lineTo(tx + s * 0.065, gy - s * 0.34);
    Tr.quadraticCurveTo(tx + s * 0.085, gy - s * 0.12, tx + s * 0.14, gy + s * 0.01);
    Tr.closePath();
    if (mode === 4) {
      fill(c, ink, Tr, 0.94);
    } else {
      ko(c, Tr, O);
      // subtle shaded right side of trunk
      c.save();
      c.clip(Tr);
      fill(
        c,
        ink,
        poly([
          [tx + s * 0.01, gy - s * 0.36],
          [tx + s * 0.18, gy - s * 0.36],
          [tx + s * 0.18, gy + s * 0.03],
          [tx + s * 0.02, gy + s * 0.03],
        ]),
        0.18,
      );
      ST(c, ink, LW(O, 0.35), () => {
        for (const u of [-0.045, 0, 0.045]) {
          trace(c, 6, (t) => [tx + u * s * (1 + 0.8 * (1 - t) ** 3), gy - s * 0.32 * t], ok, 0);
        }
      });
      c.restore();
      ST(c, ink, LW(O, mode === 3 ? 0.85 : 1.0), () => {
        for (const s2 of [-1, 1])
          trace(
            c,
            8,
            (t) => [tx + s2 * s * (0.062 + 0.075 * (1 - t) ** 3), gy - s * 0.34 * t],
            ok,
            0,
          );
      });
    }
    // tapered fanning broccoli stalks
    for (let i = 0; i < tips.length; i++) {
      const [x, y] = tips[i],
        bx = tx + (x - tx) * 0.12,
        by0 = gy - s * 0.3,
        w0 = s * 0.026,
        w1 = s * 0.011;
      const St = new Path2D();
      for (let k = 0; k <= 8; k++) {
        const t = k / 8,
          w = w0 + (w1 - w0) * t,
          px = bx + (x - bx) * (t * t * 0.72 + t * 0.28) - w,
          py = by0 - (by0 - y) * t;
        k ? St.lineTo(px, py) : St.moveTo(px, py);
      }
      for (let k = 8; k >= 0; k--) {
        const t = k / 8,
          w = w0 + (w1 - w0) * t,
          px = bx + (x - bx) * (t * t * 0.72 + t * 0.28) + w,
          py = by0 - (by0 - y) * t;
        St.lineTo(px, py);
      }
      St.closePath();
      if (mode === 4) {
        fill(c, ink, St, 0.94);
      } else {
        ko(c, St, O);
        fill(c, ink, St, 0.1);
        c.strokeStyle = ink;
        c.lineWidth = LW(O, mode === 3 ? 0.65 : 0.75);
        c.stroke(St);
      }
    }
    // Mode 3: Winter bare gnarled twig fan + snow flecks clinging to upper forks
    if (mode === 3) {
      ST(c, ink, LW(O, 0.48), () => {
        for (let k = 0; k < tips.length; k++) {
          const [x, y] = tips[k];
          for (let j = 0; j < 5; j++) {
            const an = -PI / 2 + (j - 2) * 0.44 + ((x - tx) / s) * 0.55,
              L = s * (0.19 + 0.1 * R(j + k * 5, seed)),
              bend = (R(j + k * 11, seed + 1) - 0.5) * 0.22;
            trace(
              c,
              7,
              (t) => [
                x + Math.cos(an + bend * t) * L * t,
                y + Math.sin(an + bend * t) * L * t,
              ],
              ok,
              0,
            );
            const mx = x + Math.cos(an + bend * 0.58) * L * 0.58,
              my = y + Math.sin(an + bend * 0.58) * L * 0.58;
            seg(c, mx, my, mx + Math.cos(an - 0.48) * L * 0.38, my + Math.sin(an - 0.48) * L * 0.38, ok, 0, 3);
            seg(c, mx, my, mx + Math.cos(an + 0.5) * L * 0.34, my + Math.sin(an + 0.5) * L * 0.34, ok, 0, 3);
            // delicate tertiary twigs at ends
            const ex = x + Math.cos(an + bend) * L,
              ey = y + Math.sin(an + bend) * L;
            seg(c, ex, ey, ex + Math.cos(an - 0.32) * L * 0.22, ey + Math.sin(an - 0.32) * L * 0.22, ok, 0, 2);
          }
        }
      });
      if (O.halo) {
        ST(c, O.halo, LW(O, 1.0), () => {
          for (const [x, y] of tips) seg(c, x - s * 0.03, y - s * 0.015, x + s * 0.03, y - s * 0.015, ok, 0, 2);
        });
      }
      return;
    }
    const FL = [];
    for (let k = 0; k < tips.length; k++) {
      const [x, y] = tips[k];
      FL.push([x, y - s * 0.08, s * (0.28 + 0.04 * R(k, seed + 1))]);
    }
    FL.push(
      [tx - s * 0.25, crY - s * 0.4, s * 0.3],
      [tx + s * 0.22, crY - s * 0.42, s * 0.3],
      [tx, crY - s * 0.56, s * 0.28],
    );
    for (const k of [6, 7, 8, 1, 2, 3, 4, 0, 5]) {
      const [x, y, r] = FL[k];
      if (!ok(x, y, r * 0.3)) continue;
      const P = new Path2D(),
        n = 11,
        pts = [];
      for (let j = 0; j <= n; j++) {
        const an = PI * 0.92 + (j / n) * PI * 1.16;
        pts.push([x + Math.cos(an) * r, y + Math.sin(an) * r * 0.82]);
      }
      P.moveTo(pts[0][0], pts[0][1]);
      for (let j = 1; j < pts.length; j++) {
        const [a0, b0] = pts[j - 1],
          [a1, b1] = pts[j],
          mx = (a0 + a1) / 2,
          my = (b0 + b1) / 2,
          dx = mx - x,
          dy = my - y,
          d = Math.hypot(dx, dy) || 1;
        P.quadraticCurveTo(mx + (dx / d) * r * 0.24, my + (dy / d) * r * 0.24, a1, b1);
      }
      P.quadraticCurveTo(x, y + r * 0.62, pts[0][0], pts[0][1]);
      P.closePath();
      if (mode === 4) {
        fill(c, ink, P, 0.94);
        continue;
      }
      ko(c, P, O);
      if (mode === 2) fill(c, acc2, P, 0.52);
      if (mode === 0) fill(c, ink, P, 0.05);
      // coherent lower-right underside volume shading & fine etching hatch inside each floret puff
      c.save();
      c.clip(P);
      fill(
        c,
        ink,
        poly([
          [x - r * 1.2, y + r * 0.14],
          [x + r * 1.2, y - r * 0.2],
          [x + r * 1.2, y + r * 0.9],
          [x - r * 1.2, y + r * 0.9],
        ]),
        mode === 2 ? 0.13 : 0.09,
      );
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.3);
      hatch(c, P, x - r * 1.1, y + r * 0.02, x + r * 1.1, y + r * 0.85, 3.0 * sc, 0.68, ok, 2);
      c.restore();
      // scalloped internal floret curls
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.42);
      c.beginPath();
      for (let j = 0; j < 13; j++) {
        const u = R(j + k * 17, seed + 2) * 2 - 1,
          v = R(j + k * 17, seed + 3) * 2 - 1;
        if (u * u + v * v > 0.78) continue;
        if (R(j + k * 7, seed + 4) > 0.38 + (0.5 * (u + v + 1)) / 2) continue;
        const px = x + u * r * 0.82,
          py = y + v * r * 0.58,
          ss = r * 0.13;
        trace(
          c,
          6,
          (t) => [px + Math.cos(PI * 0.8 + t * PI * 1.2) * ss, py + Math.sin(PI * 0.8 + t * PI * 1.2) * ss],
          ok,
          0,
        );
      }
      c.stroke();
      // crisp outer floret contour
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.92);
      c.stroke(P);
      if (mode === 1) {
        c.fillStyle = acc;
        c.beginPath();
        for (let j = 0; j < 10; j++) {
          const u = R(j + k * 11, seed + 6) * 2 - 1,
            v = R(j + k * 11, seed + 7) * 2 - 1;
          if (u * u + v * v > 0.84) continue;
          const px = x + u * r * 0.8,
            py = y + v * r * 0.55,
            rr = r * (0.068 + 0.03 * R(j + k * 5, seed + 8));
          if (!ok(px, py, rr)) continue;
          c.moveTo(px + rr, py);
          c.arc(px, py, rr, 0, TAU);
        }
        c.fill();
        if (O.halo) {
          c.fillStyle = O.halo;
          c.beginPath();
          for (let j = 0; j < 5; j++) {
            const u = R(j + k * 11, seed + 6) * 2 - 1,
              v = R(j + k * 11, seed + 7) * 2 - 1;
            if (u * u + v * v > 0.72) continue;
            const px = x + u * r * 0.8,
              py = y + v * r * 0.55,
              rr = r * 0.025;
            if (!ok(px, py, rr)) continue;
            c.moveTo(px + rr, py);
            c.arc(px, py, rr, 0, TAU);
          }
          c.fill();
        }
      }
    }
  }
  const domeArcs = (c, O, tx, gy, s) => {
    for (const [u, v, r] of [
      [-0.55, -1.08, 0.3],
      [-0.3, -1.35, 0.3],
      [0, -1.5, 0.28],
      [0.3, -1.35, 0.3],
      [0.55, -1.08, 0.3],
    ])
      ell(c, tx + u * s * 0.85, gy + v * s, r * s, r * s * 0.82, O.ok, PI * 0.95, TAU + 0.05);
  };
  function lakeLines(c, O, x0, x1, y0, y1, n, seed) {
    const { p, ok } = O;
    ST(c, O.ink2, LW(O, 0.42), () => {
      for (let k = 0; k < n; k++) {
        const v = (k + 0.5) / n,
          vv = v * v * 0.45 + v * 0.55,
          y = y0 + vv * (y1 - y0),
          x = x0 + R(k, seed + 1) * (x1 - x0) * 0.85 + Math.sin(p * 1.8 + k) * 4 * O.sc,
          l = (x1 - x0) * (0.04 + 0.09 * R(k, seed + 2)) * (0.35 + 0.65 * vv);
        seg(c, x, y, Math.min(x1, x + l), y, ok, 0, 4);
      }
    });
  }
  function stumpAt(c, O, x, gy, rw, rings) {
    const { ok, ink, acc2 } = O,
      rh = rw * 0.33,
      sh = rw * 0.72;
    // soft ground contact shadow
    c.save();
    c.globalAlpha *= 0.2;
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(x + rw * 0.2, gy + rw * 0.08, rw * 1.5, rh * 0.75, 0, 0, TAU);
    c.fill();
    c.restore();
    const B = new Path2D();
    B.moveTo(x - rw * 1.28, gy);
    B.quadraticCurveTo(x - rw * 1.04, gy - sh * 0.48, x - rw, gy - sh);
    B.ellipse(x, gy - sh, rw, rh, 0, PI, 0, true);
    B.quadraticCurveTo(x + rw * 1.04, gy - sh * 0.48, x + rw * 1.28, gy);
    B.closePath();
    ko(c, B, O);
    // right-side bark shading
    c.save();
    c.clip(B);
    fill(
      c,
      ink,
      poly([
        [x + rw * 0.1, gy - sh - rh],
        [x + rw * 1.4, gy - sh - rh],
        [x + rw * 1.4, gy + 2],
        [x + rw * 0.18, gy + 2],
      ]),
      0.18,
    );
    c.restore();
    const T = new Path2D();
    T.ellipse(x, gy - sh, rw, rh, 0, 0, TAU);
    ko(c, T, O);
    fill(c, acc2, T, 0.24);
    ST(c, ink, LW(O, 1.0), () => {
      trace(c, 10, (t) => [x - rw - rw * 0.28 * t * t, gy - sh + sh * t], ok, 0);
      trace(c, 10, (t) => [x + rw + rw * 0.28 * t * t, gy - sh + sh * t], ok, 0);
      ell(c, x, gy - sh, rw, rh, ok);
    });
    ST(c, ink, LW(O, 0.42), () => {
      for (let k = 0; k < 12; k++) {
        const u = -1 + (2 * (k + 0.5)) / 12,
          xx = x + u * rw,
          y0 = gy - sh + rh * Math.sqrt(Math.max(0, 1 - u * u));
        trace(c, 6, (t) => [xx + u * rw * 0.28 * t * t, y0 + (gy - y0) * t], ok, 0);
      }
      for (let k = 1; k <= rings; k++) {
        const f = 1 - k / (rings + 1);
        ell(c, x + rw * 0.08 * (1 - f), gy - sh, rw * 0.9 * f, rh * 0.9 * f, ok);
      }
      // subtle radial seasoning crack across cut grain
      seg(c, x, gy - sh, x + rw * 0.72, gy - sh + rh * 0.35, ok, 0, 2);
    });
    return gy - sh;
  }
  function feed(c, O) {
    const { p, a, cy, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const gap = Math.max(9, U * 0.075),
      rowGap = Math.max(18, U * 0.145),
      s = Math.min((W - gap * 2) / 3.15, (bot - top - rowGap) * 0.45, U * 0.92),
      gridW = 3 * s + 2 * gap,
      gridH = 2 * s + rowGap,
      gx = xa + (W - gridW) * 0.58,
      gyTop = Math.max(top + U * 0.08, cy - gridH * 0.5);
    const rowsY = [gyTop, gyTop + s + rowGap];
    for (let k = 0; k < 6; k++) {
      const col = k % 3,
        row = (k / 3) | 0,
        g = sm(a * 2.4 - k * 0.22);
      if (g < 0.02) continue;
      const x0 = gx + col * (s + gap),
        y0 = rowsY[row] + (row ? 1 : -1) * dp * U * 0.04 * (col + 1) * 0.3 + (1 - g) * s * 0.1,
        x1 = x0 + s,
        y1 = y0 + s,
        hy = y0 + s * 0.62,
        tx = x0 + s * 0.43,
        gyy = hy + s * 0.125;
      c.save();
      c.globalAlpha *= g;
      // delicate matted print shadow beneath each square plate
      fill(
        c,
        ink,
        poly([
          [x0 + 3 * sc, y0 + 3 * sc],
          [x1 + 5.2 * sc, y0 + 3 * sc],
          [x1 + 5.2 * sc, y1 + 5.2 * sc],
          [x0 + 3 * sc, y1 + 5.2 * sc],
        ]),
        0.1,
      );
      const Fr = poly([
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ]);
      ko(c, Fr, O);
      c.save();
      c.clip(Fr);
      if (k === 4) {
        fill(c, ink, Fr, 0.14);
        // subtle twilight deepening band across upper night sky
        fill(
          c,
          ink,
          poly([
            [x0, y0],
            [x1, y0],
            [x1, hy - s * 0.18],
            [x0, hy - s * 0.18],
          ]),
          0.11,
        );
      }
      // layered distant hillside ridges
      ST(c, ink2, LW(O, 0.42), () => {
        trace(c, 20, (t) => [x0 + s * t, hy - s * 0.085 - s * 0.025 * Math.sin(t * 4.2 + 2.1)], ok, 0);
        trace(c, 20, (t) => [x0 + s * t, hy - s * 0.048 - s * 0.032 * Math.sin(t * 5.2 + 0.8)], ok, 0);
      });
      ST(c, ink, LW(O, 0.62), () => seg(c, x0, hy, x1, hy, ok, 0, 4));
      lakeLines(c, O, x0, x1, hy + s * 0.03, y1 - s * 0.04, 9, 450 + k);
      // shimmering moon reflection path on water in panel 5 (night)
      if (k === 4) {
        const mx = x0 + s * 0.78;
        ST(c, acc, LW(O, 0.68), () => {
          for (let j = 0; j < 7; j++) {
            const t = (j + 0.5) / 7,
              ry = hy + s * 0.03 + t * (gyy - hy - s * 0.01),
              hw = s * (0.018 + t * 0.055);
            seg(c, mx - hw, ry, mx + hw, ry, ok, 0, 2);
          }
        });
      }
      // foreground shoreline bank
      const Bk = poly([
        [x0, y1],
        [x0, gyy + s * 0.02],
        ...Array.from({ length: 9 }, (_, j) => [x0 + (s * j) / 8, gyy - s * 0.042 * Math.sin((j / 8) * PI)]),
        [x1, gyy + s * 0.02],
        [x1, y1],
      ]);
      ko(c, Bk, O);
      if (k === 4) fill(c, ink, Bk, 0.14);
      if (k === 2) fill(c, acc2, Bk, 0.12);
      ST(c, ink, LW(O, 0.68), () => trace(c, 16, (t) => [x0 + t * s, gyy - s * 0.042 * Math.sin(t * PI)], ok, 0));
      const ts = s * 0.39;
      if (k === 5) {
        // felled stump + poignant dashed ghost memory dome + wood chips
        stumpAt(c, O, tx, gyy, s * 0.074, 4);
        c.save();
        c.setLineDash([2.2 * sc, 3.0 * sc]);
        ST(c, ink2, LW(O, 0.55), () => domeArcs(c, O, tx, gyy, ts));
        c.restore();
        c.fillStyle = acc2;
        c.beginPath();
        for (let j = 0; j < 11; j++) {
          const x = tx + (R(j, 470) - 0.5) * s * 0.34,
            y = gyy + R(j, 471) * s * 0.035,
            rw = s * (0.011 + 0.008 * R(j, 472));
          c.moveTo(x + rw, y);
          c.ellipse(x, y, rw, rw * 0.45, R(j, 473) * PI, 0, TAU);
        }
        c.fill();
        ST(c, ink, LW(O, 0.38), () => {
          for (let j = 0; j < 4; j++) {
            const x = tx + (R(j, 474) - 0.5) * s * 0.3;
            seg(c, x - s * 0.02, gyy + s * 0.025, x + s * 0.015, gyy + s * 0.012, ok, 0, 2);
          }
        });
      } else {
        broc(c, O, tx, gyy, ts, [1, 0, 2, 3, 4][k], 460 + k * 9);
      }
      // panel-specific seasonal vignettes
      if (k === 0) {
        // drifting spring blossom petals
        c.fillStyle = acc;
        c.beginPath();
        for (let j = 0; j < 8; j++) {
          const px = tx + (R(j, 465) - 0.4) * s * 0.65,
            py = y0 + s * 0.38 + R(j, 466) * s * 0.38,
            rr = s * 0.009;
          c.moveTo(px + rr * 1.4, py);
          c.ellipse(px, py, rr * 1.4, rr * 0.65, j * 1.2, 0, TAU);
        }
        c.fill();
      }
      if (k === 1) {
        // warm haloed summer sun (subtle etched ticks, no thick rays) + 3 onlookers with tiny shadows
        const sx = x0 + s * 0.82,
          sy = y0 + s * 0.18;
        c.save();
        c.globalAlpha *= 0.18;
        c.fillStyle = acc2;
        c.beginPath();
        c.arc(sx, sy, s * 0.088, 0, TAU);
        c.fill();
        c.restore();
        ST(c, acc, LW(O, 0.72), () => {
          ell(c, sx, sy, s * 0.048, s * 0.048, ok);
          for (let j = 0; j < 8; j++) {
            const an = (j / 8) * TAU;
            seg(
              c,
              sx + Math.cos(an) * s * 0.072,
              sy + Math.sin(an) * s * 0.072,
              sx + Math.cos(an) * s * 0.095,
              sy + Math.sin(an) * s * 0.095,
              ok,
              0,
              2,
            );
          }
        });
        for (let j = 0; j < 3; j++) {
          const fx = tx - s * 0.12 + j * s * 0.1,
            fy = gyy - s * 0.008;
          c.save();
          c.globalAlpha *= 0.22;
          c.fillStyle = ink;
          c.beginPath();
          c.ellipse(fx + s * 0.01, fy + s * 0.005, s * 0.025, s * 0.007, 0, 0, TAU);
          c.fill();
          c.restore();
          figure(c, O, fx, fy, s * 0.0145, ink);
        }
      }
      if (k === 2) {
        // drifting autumn leaves
        c.fillStyle = acc2;
        c.beginPath();
        for (let j = 0; j < 11; j++) {
          const f = (R(j, 480) + dp * 0.6 + 5) % 1,
            x = tx + (R(j, 481) - 0.5) * s * 0.65,
            y = y0 + s * 0.28 + f * s * 0.46,
            r = s * 0.013;
          c.moveTo(x + r * 1.6, y);
          c.ellipse(x, y, r * 1.6, r * 0.65, f * 7, 0, TAU);
        }
        c.fill();
      }
      if (k === 3) {
        // soft delicate snow motes + crisp snow-covered shoreline crest
        c.fillStyle = O.halo;
        c.beginPath();
        for (let j = 0; j < 20; j++) {
          const f = (R(j, 490) + p * 0.35 + 5) % 1,
            x = x0 + R(j, 491) * s,
            y = y0 + f * s,
            r = (0.7 + 0.85 * R(j, 492)) * sc;
          c.moveTo(x + r, y);
          c.arc(x, y, r, 0, TAU);
        }
        c.fill();
        c.save();
        c.strokeStyle = ink2;
        c.lineWidth = LW(O, 0.22);
        c.globalAlpha *= 0.45;
        c.stroke();
        c.restore();
        ST(c, ink, LW(O, 1.35), () =>
          trace(c, 16, (t) => [x0 + t * s, gyy - 1.4 * sc - s * 0.042 * Math.sin(t * PI)], ok, 0),
        );
      }
      if (k === 4) {
        // calm luminous night moon with soft outer halo & only a sparse trio of distant pinpoints
        const mx = x0 + s * 0.78,
          my = y0 + s * 0.2;
        if (ok(mx, my, s * 0.09)) {
          c.save();
          c.globalAlpha *= 0.16;
          c.fillStyle = acc;
          c.beginPath();
          c.arc(mx, my, s * 0.095, 0, TAU);
          c.fill();
          c.restore();
          c.fillStyle = acc;
          c.beginPath();
          c.arc(mx, my, s * 0.056, 0, TAU);
          c.fill();
        }
        c.fillStyle = ink2;
        c.beginPath();
        for (let j = 0; j < 5; j++) {
          const x = x0 + (0.12 + R(j, 495) * 0.56) * s,
            y = y0 + (0.08 + R(j, 496) * 0.28) * s,
            r = 0.85 * sc;
          c.moveTo(x + r, y);
          c.arc(x, y, r, 0, TAU);
        }
        c.fill();
      }
      c.restore();
      // crisp double-ruled editorial plate border
      ST(c, ink, LW(O, 0.95), () =>
        pl(
          c,
          [
            [x0, y0],
            [x1, y0],
            [x1, y1],
            [x0, y1],
            [x0, y0],
          ],
          ok,
          4,
        ),
      );
      ST(c, ink2, LW(O, 0.42), () =>
        pl(
          c,
          [
            [x0 - 3 * sc, y0 - 3 * sc],
            [x1 + 3 * sc, y0 - 3 * sc],
            [x1 + 3 * sc, y1 + 3 * sc],
            [x0 - 3 * sc, y1 + 3 * sc],
            [x0 - 3 * sc, y0 - 3 * sc],
          ],
          ok,
          4,
        ),
      );
      c.restore();
    }
    c.restore();
  }

  /* ===================== JOHN GREEN, NOBLE LECTURE "HOW THE WORLD ENDS" ===================== */
  function arched(c, O, x, y, wd, ht, lit, panes = 1) {
    // arched window with stone sill, keystone & warm evening glow; x centre, y sill
    const { ok, ink, acc, acc2 } = O,
      P = new Path2D(),
      r = wd / 2,
      ay = y - ht + r;
    P.moveTo(x - r, y);
    P.lineTo(x - r, ay);
    P.arc(x, ay, r, PI, 0);
    P.lineTo(x + r, y);
    P.closePath();
    if (lit && ok(x, y - ht / 2, r * 0.8)) {
      fill(c, acc, P, lit * 0.88);
      // warmer interior candlelit core
      c.save();
      c.clip(P);
      c.globalAlpha *= lit * 0.55;
      c.fillStyle = acc2;
      c.beginPath();
      c.ellipse(x, y - ht * 0.42, r * 0.72, ht * 0.36, 0, 0, TAU);
      c.fill();
      c.restore();
    }
    // outer recessed brick arch surround
    ST(c, ink, LW(O, 0.35), () => {
      ell(c, x, ay, r * 1.18, r * 1.18, ok, PI, TAU);
    });
    ST(c, ink, LW(O, 0.72), () => {
      pl(
        c,
        [
          [x - r, y],
          [x - r, ay],
        ],
        ok,
        3,
      );
      ell(c, x, ay, r, r, ok, PI, TAU);
      pl(
        c,
        [
          [x + r, ay],
          [x + r, y],
          [x - r, y],
        ],
        ok,
        3,
      );
    });
    if (panes) {
      // projecting stone sill + keystone
      const Ks = poly([
        [x - r * 0.24, ay - r * 1.28],
        [x + r * 0.24, ay - r * 1.28],
        [x + r * 0.16, ay - r * 0.88],
        [x - r * 0.16, ay - r * 0.88],
      ]);
      ko(c, Ks, O);
      ST(c, ink, LW(O, 0.55), () => {
        pl(
          c,
          [
            [x - r * 0.24, ay - r * 1.28],
            [x + r * 0.24, ay - r * 1.28],
            [x + r * 0.16, ay - r * 0.88],
            [x - r * 0.16, ay - r * 0.88],
            [x - r * 0.24, ay - r * 1.28],
          ],
          ok,
          2,
        );
        seg(c, x - r * 1.22, y + wd * 0.06, x + r * 1.22, y + wd * 0.06, ok, 0, 2);
      });
      // crisp mullions & fanlight spoke ticks
      ST(c, ink, LW(O, 0.36), () => {
        seg(c, x, y, x, ay, ok, 0, 3);
        for (let k = 1; k < 4; k++) {
          const yy = y - ((ht - r) * k) / 4;
          seg(c, x - r, yy, x + r, yy, ok, 0, 3);
        }
        for (const an of [PI + 0.78, PI * 1.5, TAU - 0.78]) {
          seg(c, x, ay, x + Math.cos(an) * r, ay + Math.sin(an) * r, ok, 0, 2);
        }
      });
    }
  }
  // graceful etched Harvard Yard American elm: vase-shaped arching trunk + airy layered leaf canopy
  function elm(c, O, ex, gy, h, sd) {
    const { ok, ink, ink2, sc } = O,
      ey = gy - h,
      forkY = gy - h * 0.44;
    if (!ok(ex, gy - h * 0.5, h * 0.55)) return;
    // soft ground shadow ellipse
    c.save();
    c.globalAlpha *= 0.12;
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(ex + h * 0.08, gy + h * 0.008, h * 0.28, h * 0.025, 0, 0, TAU);
    c.fill();
    c.restore();
    // airy scalloped foliage lobes (drawn before front bark highlights so trunk anchors cleanly)
    const lobes = [
      [-0.24, 0.22, 0.19],
      [0.24, 0.24, 0.18],
      [-0.14, 0.1, 0.22],
      [0.14, 0.12, 0.21],
      [0, 0.05, 0.24],
    ];
    for (const [lu, lv, lr] of lobes) {
      const lx = ex + lu * h,
        ly = ey + lv * h,
        rr = lr * h;
      const P = new Path2D();
      const n = 10,
        pts = [];
      for (let j = 0; j < n; j++) {
        const an = (j / n) * TAU,
          jit = 0.88 + 0.18 * R(j + Math.round(lu * 100), sd + 5);
        pts.push([lx + Math.cos(an) * rr * jit, ly + Math.sin(an) * rr * 0.66 * jit]);
      }
      P.moveTo(pts[0][0], pts[0][1]);
      for (let j = 0; j < n; j++) {
        const a0 = pts[j],
          a1 = pts[(j + 1) % n],
          mx = (a0[0] + a1[0]) / 2,
          my = (a0[1] + a1[1]) / 2,
          dx = mx - lx,
          dy = my - ly,
          d = Math.hypot(dx, dy) || 1;
        P.quadraticCurveTo(mx + (dx / d) * rr * 0.14, my + (dy / d) * rr * 0.1, a1[0], a1[1]);
      }
      P.closePath();
      ko(c, P, O);
      fill(c, ink2, P, 0.09);
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.3);
      hatch(c, P, lx - rr, ly + rr * 0.02, lx + rr, ly + rr * 0.72, 3.6 * sc, 0.58, ok, 2);
      c.restore();
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.45);
      c.stroke(P);
      c.restore();
    }
    // subtle feathery leaf cluster arcs inside upper lit crown
    ST(c, ink2, LW(O, 0.38), () => {
      for (let k = 0; k < 14; k++) {
        const an = PI * 0.85 + R(k, sd) * PI * 1.3,
          dist = (0.12 + R(k, sd + 1) * 0.25) * h,
          lx = ex + Math.cos(an) * dist * 1.15,
          ly = ey + h * 0.14 + Math.sin(an) * dist * 0.58;
        ell(c, lx, ly, h * 0.045, h * 0.032, ok, PI * 0.9, TAU + 0.1);
      }
    });
    // tapered solid trunk with flared root buttress & ascending vase boughs
    const tw0 = h * 0.03,
      tw1 = h * 0.015;
    const Tr = new Path2D();
    Tr.moveTo(ex - tw0 * 1.45, gy);
    Tr.quadraticCurveTo(ex - tw0, gy - h * 0.14, ex - tw1, forkY);
    Tr.lineTo(ex + tw1, forkY);
    Tr.quadraticCurveTo(ex + tw0, gy - h * 0.14, ex + tw0 * 1.45, gy);
    Tr.closePath();
    ko(c, Tr, O);
    fill(c, ink2, Tr, 0.45);
    c.save();
    c.clip(Tr);
    fill(
      c,
      ink,
      poly([
        [ex, forkY],
        [ex + tw0 * 1.6, forkY],
        [ex + tw0 * 1.6, gy],
        [ex + tw0 * 0.15, gy],
      ]),
      0.35,
    );
    c.restore();
    ST(c, ink2, LW(O, 0.72), () => {
      trace(c, 7, (t) => [ex - tw1 - (tw0 * 1.45 - tw1) * (1 - t) ** 2.2, forkY + (gy - forkY) * t], ok, 0);
      trace(c, 7, (t) => [ex + tw1 + (tw0 * 1.45 - tw1) * (1 - t) ** 2.2, forkY + (gy - forkY) * t], ok, 0);
      // graceful vase-shaped primary limbs arching upward into canopy
      for (const [tx, ty, bend] of [
        [-0.22, -0.3, -0.06],
        [-0.08, -0.36, -0.02],
        [0.09, -0.35, 0.02],
        [0.24, -0.28, 0.06],
      ]) {
        trace(
          c,
          8,
          (t) => [
            ex + tx * h * t + bend * h * Math.sin(t * PI) * 0.4,
            forkY + ty * h * Math.sqrt(t),
          ],
          ok,
          0,
        );
      }
    });
  }
  function urnFinial(c, O, x, y, s) {
    // classical turned urn on small plinth resting on y
    const { ok, ink } = O;
    if (!ok(x, y - s * 1.5, s * 1.2)) return;
    const U = new Path2D();
    U.moveTo(x - s * 0.55, y);
    U.lineTo(x + s * 0.55, y);
    U.lineTo(x + s * 0.42, y - s * 0.35);
    U.lineTo(x + s * 0.22, y - s * 0.55);
    U.quadraticCurveTo(x + s * 0.62, y - s * 1.15, x + s * 0.35, y - s * 1.55);
    U.lineTo(x + s * 0.44, y - s * 1.72);
    U.lineTo(x + s * 0.14, y - s * 1.78);
    U.lineTo(x, y - s * 2.15);
    U.lineTo(x - s * 0.14, y - s * 1.78);
    U.lineTo(x - s * 0.44, y - s * 1.72);
    U.lineTo(x - s * 0.35, y - s * 1.55);
    U.quadraticCurveTo(x - s * 0.62, y - s * 1.15, x - s * 0.22, y - s * 0.55);
    U.lineTo(x - s * 0.42, y - s * 0.35);
    U.closePath();
    ko(c, U, O);
    fill(c, ink, U, 0.12);
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 0.62);
    c.stroke(U);
  }
  function steeple(c, O) {
    const { p, a, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const gy = bot - U * 0.06,
      u = Math.min(U, (gy - top) / 2.38, W * 0.42),
      cx = xa + W * 0.56 - dp * U * 0.04;

    // 1. Graceful Harvard Yard American elms framing the church
    const eg = sm(a * 1.5);
    c.save();
    c.globalAlpha *= eg;
    for (const [ox, hh, sd] of [
      [-1.48, 0.84, 620],
      [-1.02, 1.06, 600],
      [1.06, 0.98, 610],
    ]) {
      const ex = cx + ox * u;
      if (ex < xa - u * 0.05 || ex > xb) continue;
      elm(c, O, ex, gy, hh * u, sd);
    }
    c.restore();

    // 2. Red-brick nave with granite foundation, corner quoins, entablature dentils & tall glowing arched windows
    const nw = u * 0.64,
      nh = u * 0.44,
      ny = gy - nh,
      B = poly([
        [cx - nw, gy],
        [cx - nw, ny],
        [cx + nw, ny],
        [cx + nw, gy],
      ]);
    ko(c, B, O);
    // subtle right-side architectural shading & cornice shadow band
    c.save();
    c.clip(B);
    fill(
      c,
      ink,
      poly([
        [cx - nw, ny],
        [cx + nw, ny],
        [cx + nw, ny + u * 0.03],
        [cx - nw, ny + u * 0.03],
      ]),
      0.16,
    );
    fill(
      c,
      ink,
      poly([
        [cx + nw * 0.84, ny],
        [cx + nw, ny],
        [cx + nw, gy],
        [cx + nw * 0.84, gy],
      ]),
      0.14,
    );
    c.strokeStyle = ink2;
    c.lineWidth = LW(O, 0.28);
    c.beginPath();
    for (let y = gy - 2, r = 0; y > ny + u * 0.01; y -= 2.6 * sc, r++) {
      seg(c, cx - nw, y, cx + nw, y, ok, 0, 6);
      // subtle staggered vertical brick joints
      for (let bx = cx - nw + (r % 2 ? 4 * sc : 8 * sc); bx < cx + nw; bx += 8.2 * sc) {
        if (R(r * 19 + Math.round(bx), 630) > 0.62) seg(c, bx, y, bx, y - 2.6 * sc, ok, 0, 2);
      }
    }
    c.stroke();
    c.restore();
    // corner granite quoins flanking left & right nave edges
    const qh = nh / 9;
    for (let k = 0; k < 9; k++) {
      const qy = gy - k * qh,
        qw = k % 2 ? u * 0.048 : u * 0.032;
      for (const sd of [-1, 1]) {
        const qx0 = sd < 0 ? cx - nw : cx + nw - qw;
        const Qp = poly([
          [qx0, qy],
          [qx0 + qw, qy],
          [qx0 + qw, qy - qh],
          [qx0, qy - qh],
        ]);
        ko(c, Qp, O);
        if (sd > 0) fill(c, ink, Qp, 0.14);
        ST(c, ink, LW(O, 0.45), () =>
          pl(
            c,
            [
              [qx0, qy],
              [qx0 + qw, qy],
              [qx0 + qw, qy - qh],
              [qx0, qy - qh],
              [qx0, qy],
            ],
            ok,
            2,
          ),
        );
      }
    }
    // cornice + dentil course + granite water-table base
    ST(c, ink, LW(O, 1.0), () => {
      pl(
        c,
        [
          [cx - nw, gy],
          [cx - nw, ny],
          [cx + nw, ny],
          [cx + nw, gy],
        ],
        ok,
      );
      seg(c, cx - nw - u * 0.035, ny, cx + nw + u * 0.035, ny, ok, 0, 4);
      seg(c, cx - nw - u * 0.038, ny - u * 0.026, cx + nw + u * 0.038, ny - u * 0.026, ok, 0, 4);
      seg(c, cx - nw - u * 0.015, gy - u * 0.04, cx + nw + u * 0.015, gy - u * 0.04, ok, 0, 3);
    });
    ST(c, ink, LW(O, 0.42), () => {
      for (let dx = cx - nw; dx <= cx + nw; dx += u * 0.032) {
        seg(c, dx, ny, dx, ny - u * 0.018, ok, 0, 2);
      }
    });
    // glowing evening lecture windows
    const lit = 0.36 + 0.28 * sm(a * 2 - 0.5);
    for (const s of [-1, 1])
      for (let k = 0; k < 2; k++) {
        const x = cx + s * (u * 0.36 + k * u * 0.155);
        arched(c, O, x, gy - u * 0.085, u * 0.088, u * 0.245, lit);
      }

    // 3. Classical Doric portico with deep recessed interior, fluted columns, pediment & fanlight door
    const pw = u * 0.27,
      ph = u * 0.38,
      py = gy - u * 0.044;
    // shaded recessed porch backing behind columns
    const Rec = poly([
      [cx - pw + u * 0.01, py],
      [cx - pw + u * 0.01, py - ph + u * 0.04],
      [cx + pw - u * 0.01, py - ph + u * 0.04],
      [cx + pw - u * 0.01, py],
    ]);
    ko(c, Rec, O);
    fill(c, ink, Rec, 0.14);
    // glowing paneled entrance door + semicircular fanlight transom
    if (ok(cx, py - ph * 0.4, u * 0.08)) {
      const dw = u * 0.092,
        dh = ph * 0.62;
      c.save();
      c.fillStyle = acc;
      c.globalAlpha *= 0.68;
      c.fillRect(cx - dw / 2, py - dh, dw, dh);
      c.globalAlpha *= 0.55;
      c.fillStyle = acc2;
      c.fillRect(cx - dw * 0.3, py - dh * 0.9, dw * 0.6, dh * 0.72);
      c.restore();
      ST(c, ink, LW(O, 0.65), () => {
        pl(
          c,
          [
            [cx - dw / 2, py],
            [cx - dw / 2, py - dh],
            [cx + dw / 2, py - dh],
            [cx + dw / 2, py],
          ],
          ok,
          2,
        );
        seg(c, cx, py, cx, py - dh, ok, 0, 2);
        ell(c, cx, py - dh, dw * 0.5, dw * 0.45, ok, PI, TAU);
      });
    }
    // granite steps with soft ground contact shadow
    c.save();
    c.globalAlpha *= 0.18;
    c.fillStyle = ink;
    c.fillRect(cx - pw - u * 0.06, gy, (pw + u * 0.06) * 2, u * 0.02);
    c.restore();
    for (let k = 0; k < 3; k++) {
      const sy = gy - k * u * 0.015,
        hw = pw + u * 0.055 - k * u * 0.014;
      const Sp = poly([
        [cx - hw, sy],
        [cx + hw, sy],
        [cx + hw, sy - u * 0.015],
        [cx - hw, sy - u * 0.015],
      ]);
      ko(c, Sp, O);
      if (k === 1) fill(c, ink, Sp, 0.08);
      ST(c, ink, LW(O, 0.8), () =>
        pl(
          c,
          [
            [cx - hw, sy],
            [cx - hw, sy - u * 0.015],
            [cx + hw, sy - u * 0.015],
            [cx + hw, sy],
          ],
          ok,
          3,
        ),
      );
    }
    // four tapered fluted Doric columns with plinth bases & echinus capitals
    for (let k = 0; k < 4; k++) {
      const x = cx - pw + u * 0.02 + (k * (pw * 2 - u * 0.04)) / 3,
        cw = u * 0.025,
        cTop = py - ph + u * 0.045,
        C = poly([
          [x - cw, py - u * 0.012],
          [x - cw * 0.86, cTop],
          [x + cw * 0.86, cTop],
          [x + cw, py - u * 0.012],
        ]);
      ko(c, C, O);
      c.save();
      c.clip(C);
      fill(
        c,
        ink,
        poly([
          [x + cw * 0.2, cTop],
          [x + cw * 1.1, cTop],
          [x + cw * 1.1, py],
          [x + cw * 0.25, py],
        ]),
        0.18,
      );
      c.restore();
      ST(c, ink, LW(O, 0.72), () => {
        seg(c, x - cw, py - u * 0.012, x - cw * 0.86, cTop, ok, 0, 3);
        seg(c, x + cw, py - u * 0.012, x + cw * 0.86, cTop, ok, 0, 3);
        // base plinth & capital abacus
        seg(c, x - cw * 1.25, py, x + cw * 1.25, py, ok, 0, 2);
        seg(c, x - cw * 1.25, py - u * 0.012, x + cw * 1.25, py - u * 0.012, ok, 0, 2);
        seg(c, x - cw * 1.32, cTop + u * 0.012, x + cw * 1.32, cTop + u * 0.012, ok, 0, 2);
        seg(c, x - cw * 1.38, cTop, x + cw * 1.38, cTop, ok, 0, 2);
      });
      ST(c, ink2, LW(O, 0.34), () => {
        for (const f of [-0.42, 0, 0.42]) seg(c, x + f * cw, py - u * 0.012, x + f * cw * 0.86, cTop + u * 0.012, ok, 0, 3);
      });
    }
    // triangular pediment with recessed tympanum, double raking cornice & oculus medallion
    const pY = py - ph,
      pPk = pY - u * 0.145,
      PedOuter = [
        [cx - pw - u * 0.038, pY],
        [cx, pPk],
        [cx + pw + u * 0.038, pY],
      ],
      PedInner = [
        [cx - pw + u * 0.015, pY - u * 0.012],
        [cx, pPk + u * 0.028],
        [cx + pw - u * 0.015, pY - u * 0.012],
      ];
    ko(c, poly([[cx - pw - u * 0.038, pY + u * 0.045], ...PedOuter, [cx + pw + u * 0.038, pY + u * 0.045]]), O);
    fill(c, ink, poly(PedInner), 0.1);
    ST(c, ink, LW(O, 0.95), () => {
      pl(c, [...PedOuter, PedOuter[0]], ok, 3);
      pl(
        c,
        [
          [cx - pw - u * 0.038, pY],
          [cx - pw - u * 0.038, pY + u * 0.045],
          [cx + pw + u * 0.038, pY + u * 0.045],
          [cx + pw + u * 0.038, pY],
        ],
        ok,
        3,
      );
    });
    ST(c, ink, LW(O, 0.55), () => {
      pl(c, [...PedInner, PedInner[0]], ok, 3);
      ell(c, cx, pY - u * 0.052, u * 0.026, u * 0.026, ok);
      ell(c, cx, pY - u * 0.052, u * 0.018, u * 0.018, ok);
    });

    // 4. Tower stage by stage: brick clock base, belfry with bell & classical urns, louvered upper lantern stages
    const st = [
      [u * 0.3, u * 0.32, 0],
      [u * 0.25, u * 0.28, 1],
      [u * 0.195, u * 0.2, 2],
      [u * 0.132, u * 0.135, 2],
    ];
    let y = ny - u * 0.056;
    const grow = a * 6.5 - 1.2;
    st.forEach(([sw, sh, kind], k) => {
      const g = sm(grow - k);
      if (g < 0.01) {
        y -= sh;
        return;
      }
      const y0 = y,
        y1 = y - sh,
        hw = sw / 2;
      c.save();
      c.globalAlpha *= g;
      const Bx = poly([
        [cx - hw, y0],
        [cx - hw, y1],
        [cx + hw, y1],
        [cx + hw, y0],
      ]);
      ko(c, Bx, O);
      // consistent right-side vertical shadow band across every tower stage
      c.save();
      c.clip(Bx);
      fill(
        c,
        ink,
        poly([
          [cx + hw * 0.62, y1],
          [cx + hw, y1],
          [cx + hw, y0],
          [cx + hw * 0.62, y0],
        ]),
        0.14,
      );
      fill(
        c,
        ink,
        poly([
          [cx - hw, y1],
          [cx + hw, y1],
          [cx + hw, y1 + u * 0.018],
          [cx - hw, y1 + u * 0.018],
        ]),
        0.15,
      );
      if (kind === 0) {
        c.strokeStyle = ink2;
        c.lineWidth = LW(O, 0.28);
        c.beginPath();
        for (let yy = y0 - 2; yy > y1; yy -= 2.6 * sc) seg(c, cx - hw, yy, cx + hw, yy, ok, 0, 6);
        c.stroke();
      }
      c.restore();
      if (kind === 0) {
        // sculpted circular clock face with molded ring, hour ticks & hands
        const cly = y0 - sh * 0.54,
          clr = sw * 0.19;
        const Cd = new Path2D();
        Cd.arc(cx, cly, clr, 0, TAU);
        ko(c, Cd, O);
        ST(c, ink, LW(O, 0.75), () => {
          ell(c, cx, cly, clr, clr, ok);
          ell(c, cx, cly, clr * 0.84, clr * 0.84, ok);
        });
        ST(c, ink, LW(O, 0.45), () => {
          for (let h = 0; h < 12; h++) {
            const an = (h / 12) * TAU;
            seg(
              c,
              cx + Math.cos(an) * clr * 0.68,
              cly + Math.sin(an) * clr * 0.68,
              cx + Math.cos(an) * clr * 0.82,
              cly + Math.sin(an) * clr * 0.82,
              ok,
              0,
              2,
            );
          }
          // clock hands set to evening lecture hour (~7:15)
          seg(c, cx, cly, cx - clr * 0.34, cly + clr * 0.28, ok, 0, 2);
          seg(c, cx, cly, cx + clr * 0.56, cly - clr * 0.05, ok, 0, 2);
        });
      }
      if (kind === 1) {
        // deeply recessed belfry arch + sculpted bronze bell + clapper + classical urn finials
        const aw = sw * 0.44,
          ah = sh * 0.72,
          ay = y0 - sh * 0.12;
        const Ap = new Path2D();
        Ap.moveTo(cx - aw / 2, ay);
        Ap.lineTo(cx - aw / 2, ay - ah + aw / 2);
        Ap.arc(cx, ay - ah + aw / 2, aw / 2, PI, 0);
        Ap.lineTo(cx + aw / 2, ay);
        Ap.closePath();
        fill(c, ink, Ap, 0.24);
        arched(c, O, cx, ay, aw, ah, 0, 0);
        const bx = cx,
          by = y0 - sh * 0.42,
          Bl = new Path2D();
        Bl.moveTo(bx - sw * 0.12, by + sw * 0.1);
        Bl.quadraticCurveTo(bx - sw * 0.095, by + sw * 0.02, bx - sw * 0.08, by - sw * 0.09);
        Bl.quadraticCurveTo(bx, by - sw * 0.15, bx + sw * 0.08, by - sw * 0.09);
        Bl.quadraticCurveTo(bx + sw * 0.095, by + sw * 0.02, bx + sw * 0.12, by + sw * 0.1);
        Bl.closePath();
        if (ok(bx, by, sw * 0.12)) {
          fill(c, acc, Bl, 0.92);
          c.strokeStyle = ink;
          c.lineWidth = LW(O, 0.62);
          c.stroke(Bl);
          // clapper + crown yoke
          c.fillStyle = ink;
          c.beginPath();
          c.arc(bx, by + sw * 0.12, sw * 0.02, 0, TAU);
          c.fill();
          ST(c, ink, LW(O, 0.75), () => seg(c, bx - sw * 0.09, by - sw * 0.14, bx + sw * 0.09, by - sw * 0.14, ok, 0, 2));
        }
        // classical urn finials perched on belfry corners
        for (const sd of [-1, 1]) {
          urnFinial(c, O, cx + sd * hw * 0.96, y1 - u * 0.002, u * 0.028);
        }
      }
      if (kind === 2) {
        // paired louvered arched openings with crisp horizontal slat lines
        for (const f of [-0.26, 0.26]) {
          const lx = cx + f * sw,
            lw = sw * 0.2,
            lh = sh * 0.6,
            ly = y0 - sh * 0.15;
          arched(c, O, lx, ly, lw, lh, 0, 0);
          ST(c, ink, LW(O, 0.34), () => {
            for (let sy = ly - lh * 0.16; sy > ly - lh * 0.72; sy -= lh * 0.14) {
              seg(c, lx - lw * 0.44, sy, lx + lw * 0.44, sy, ok, 0, 2);
            }
          });
        }
        if (k === 2) {
          for (const sd of [-1, 1]) {
            urnFinial(c, O, cx + sd * hw * 0.95, y1 - u * 0.002, u * 0.02);
          }
        }
      }
      // corner pilasters & projecting cornice moldings
      ST(c, ink, LW(O, 0.92), () => {
        pl(
          c,
          [
            [cx - hw, y0],
            [cx - hw, y1],
            [cx + hw, y1],
            [cx + hw, y0],
          ],
          ok,
          3,
        );
        seg(c, cx - hw - u * 0.024, y1, cx + hw + u * 0.024, y1, ok, 0, 3);
        seg(c, cx - hw - u * 0.015, y0, cx + hw + u * 0.015, y0, ok, 0, 3);
      });
      ST(c, ink, LW(O, 0.4), () => {
        seg(c, cx - hw * 0.8, y0, cx - hw * 0.8, y1, ok, 0, 3);
        seg(c, cx + hw * 0.8, y0, cx + hw * 0.8, y1, ok, 0, 3);
        for (let yy = y0 - 2; yy > y1; yy -= 2.8 * sc)
          seg(c, cx + hw * 0.65, yy, cx + hw, yy - hw * 0.04, ok, 0, 3);
      });
      c.restore();
      y = y1 - u * 0.016;
    });

    // 5. Tall faceted octagonal spire with shaded right facet, shingle courses, finial orb & weathervane
    const g = sm(grow - 4);
    if (g > 0.01) {
      const sh = Math.max(0, Math.min(u * 0.86, y - top - u * 0.14)) * g,
        hw = u * 0.058,
        tipY = y - sh;
      c.save();
      c.globalAlpha *= g;
      const Sp = poly([
        [cx - hw, y],
        [cx, tipY],
        [cx + hw, y],
      ]);
      ko(c, Sp, O);
      // right-side octagonal facet shade + cross-hatching
      const Rf = poly([
        [cx + hw * 0.25, y],
        [cx, tipY],
        [cx + hw, y],
      ]);
      fill(c, ink, Rf, 0.18);
      c.save();
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.32);
      hatch(c, Rf, cx, tipY, cx + hw, y, 2.6 * sc, 0.12, ok, 3);
      c.restore();
      // subtle shingle course ticks across spire face
      ST(c, ink2, LW(O, 0.32), () => {
        for (let k = 1; k < 14; k++) {
          const t = k / 14,
            w = hw * (1 - t);
          seg(c, cx - w, y - sh * t, cx + w, y - sh * t, ok, 0, 2);
        }
      });
      // octagonal facet ridge lines + crisp outer silhouette
      ST(c, ink, LW(O, 0.45), () => {
        seg(c, cx - hw * 0.32, y, cx, tipY, ok, 0, 3);
        seg(c, cx + hw * 0.28, y, cx, tipY, ok, 0, 3);
      });
      ST(c, ink, LW(O, 0.95), () => {
        pl(
          c,
          [
            [cx - hw, y],
            [cx, tipY],
            [cx + hw, y],
          ],
          ok,
          3,
        );
        seg(c, cx, tipY, cx, tipY - u * 0.095, ok, 0, 2);
      });
      // finial collar orb + weathervane arrow
      const vy = tipY - u * 0.064,
        vt = Math.cos(p * 1.2);
      c.fillStyle = acc2;
      c.beginPath();
      c.arc(cx, vy + u * 0.025, u * 0.015, 0, TAU);
      c.fill();
      ST(c, ink, LW(O, 0.8), () => {
        seg(c, cx - u * 0.065 * vt, vy, cx + u * 0.065 * vt, vy, ok, 0, 2);
        ell(c, cx, vy + u * 0.025, u * 0.015, u * 0.015, ok);
      });
      if (ok(cx + u * 0.065 * vt, vy, u * 0.02)) {
        c.fillStyle = acc;
        c.beginPath();
        c.moveTo(cx + u * 0.088 * vt, vy);
        c.lineTo(cx + u * 0.048 * vt, vy - u * 0.016);
        c.lineTo(cx + u * 0.048 * vt, vy + u * 0.016);
        c.closePath();
        c.fill();
        // tail feather notch on weathervane
        c.beginPath();
        c.moveTo(cx - u * 0.065 * vt, vy);
        c.lineTo(cx - u * 0.082 * vt, vy - u * 0.014);
        c.lineTo(cx - u * 0.056 * vt, vy);
        c.lineTo(cx - u * 0.082 * vt, vy + u * 0.014);
        c.closePath();
        c.fill();
      }
      c.restore();
    }

    // 6. Ground terrace, subtle brick walkway & lawn hatching echoes
    ST(c, ink2, LW(O, 0.42), () => {
      // perspective walkway leading from foreground edge up to the Doric steps
      seg(c, cx - pw * 0.72, gy, cx - pw * 1.05, gy + U * 0.09, ok, 0, 2);
      seg(c, cx + pw * 0.72, gy, cx + pw * 1.05, gy + U * 0.09, ok, 0, 2);
      for (let k = 1; k <= 3; k++) {
        const t = k / 4,
          hy = gy + U * 0.09 * t,
          hw = pw * (0.72 + 0.33 * t);
        seg(c, cx - hw, hy, cx + hw, hy, ok, 0, 2);
      }
      // gentle sparse lawn-ground hatching ticks
      for (let k = 0; k < 18; k++) {
        const gx = xa + (xb - xa) * R(k, 650),
          gt = gy + U * (0.015 + R(k, 651) * 0.055);
        if (Math.abs(gx - cx) < pw * 1.1) continue;
        seg(c, gx, gt, gx + U * (0.04 + 0.08 * R(k, 652)), gt, ok, 0, 2);
      }
    });
    ST(c, ink, LW(O, 1.0), () => seg(c, xa - U * 0.05, gy, xb, gy, ok, 0, 4));
    c.restore();
  }

  /* ===================== THE IMPOSSIBLE HAS HAPPENED (Colon, Petco Park, 7 May 2016) ===================== */
  function baseball(c, O, x, y, r) {
    const { ok, ink, acc, paper } = O;
    if (!ok(x, y, r * 1.3)) return;
    // crisp paper halo so ball separates cleanly from sky or stands
    const H = new Path2D();
    H.arc(x, y, r * 1.24, 0, TAU);
    ko(c, H, O);
    const B = new Path2D();
    B.arc(x, y, r, 0, TAU);
    ko(c, B, O);
    // subtle lower-right spherical shadow crescent
    c.save();
    c.clip(B);
    c.globalAlpha *= 0.14;
    c.fillStyle = ink;
    c.beginPath();
    c.arc(x + r * 0.25, y + r * 0.25, r * 1.05, 0, TAU);
    c.fill();
    c.restore();
    // crisp double curving seams + tiny individual red stitch ticks
    ST(c, acc, LW(O, 0.85), () => {
      ell(c, x - r * 1.22, y, r * 0.85, r * 0.85, ok, -0.78, 0.78);
      ell(c, x + r * 1.22, y, r * 0.85, r * 0.85, ok, PI - 0.78, PI + 0.78);
    });
    ST(c, acc, LW(O, 0.45), () => {
      for (const sd of [-1, 1]) {
        const cx = x + sd * r * 1.22;
        for (let k = -3; k <= 3; k++) {
          const an = (sd < 0 ? 0 : PI) + k * 0.2;
          const sx = cx + Math.cos(an) * r * 0.85,
            sy = y + Math.sin(an) * r * 0.85;
          seg(c, sx - r * 0.08, sy - r * 0.06, sx + r * 0.08, sy + r * 0.06, ok, 0, 2);
        }
      }
    });
    ST(c, ink, LW(O, 0.92), () => ell(c, x, y, r, r, ok));
    if (paper) {
      // tiny upper-left highlight crescent
      c.save();
      c.strokeStyle = O.halo || paper;
      c.lineWidth = LW(O, 0.8);
      c.globalAlpha *= 0.65;
      c.beginPath();
      c.arc(x, y, r * 0.72, PI * 1.08, PI * 1.48);
      c.stroke();
      c.restore();
    }
  }
  function homer(c, O) {
    const { p, a, cy, ok, ink, ink2, acc, acc2, sc, S } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // Pull left foul pole right enough so the entire Western Metal Supply Co. building sits cleanly inside frame!
    const hx = xa + W * 0.71 - dp * U * 0.06,
      hy = bot - U * 0.08,
      Lp = [xa + W * 0.29 - dp * U * 0.04, cy + S * 0.08],
      Rp = [xb - U * 0.01, cy + S * 0.16],
      CF = [xa + W * 0.62 - dp * U * 0.05, cy - S * 0.02];
    const lerp = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t],
      H = [hx, hy];
    const wall = (t) => {
      const u = 1 - t;
      return [
        u * u * Lp[0] + 2 * u * t * CF[0] + t * t * Rp[0],
        u * u * Lp[1] + 2 * u * t * (CF[1] - U * 0.11) + t * t * Rp[1],
      ];
    };

    // 1. Varied downtown San Diego skyline in atmospheric distance beyond right-center field
    ST(c, ink2, LW(O, 0.45), () => {
      const towers = [
        [0.64, 0.085, 0.36, 1],
        [0.71, 0.072, 0.56, 2],
        [0.77, 0.095, 0.44, 0],
        [0.84, 0.07, 0.62, 1],
        [0.9, 0.088, 0.39, 0],
        [0.96, 0.068, 0.48, 2],
      ];
      for (let k = 0; k < towers.length; k++) {
        const [fu, fw, fh, crown] = towers[k],
          x = xa + W * fu,
          tw = U * fw,
          th = U * fh,
          [, wy] = wall(Math.min(0.95, Math.max(0.5, fu))),
          yb = wy - U * 0.32;
        if (x + tw > xb + U * 0.05) continue;
        // outer stepped silhouette
        const Tpts = [[x, yb], [x, yb - th]];
        if (crown === 1) {
          Tpts.push([x + tw * 0.18, yb - th], [x + tw * 0.18, yb - th - U * 0.065], [x + tw * 0.82, yb - th - U * 0.065], [x + tw * 0.82, yb - th]);
        } else if (crown === 2) {
          Tpts.push([x + tw * 0.35, yb - th], [x + tw * 0.5, yb - th - U * 0.09], [x + tw * 0.65, yb - th]);
        }
        Tpts.push([x + tw, yb - th], [x + tw, yb]);
        const Tp = poly(Tpts);
        ko(c, Tp, O);
        // subtle right-side shade face
        fill(
          c,
          ink2,
          poly([
            [x + tw * 0.72, yb - th],
            [x + tw, yb - th],
            [x + tw, yb],
            [x + tw * 0.72, yb],
          ]),
          0.11,
        );
        pl(c, Tpts, ok, 3);
        // clean vertical mullion & sparse floor line suggestion (not bare ladders!)
        for (const m of [0.28, 0.52]) seg(c, x + tw * m, yb - U * 0.04, x + tw * m, yb - th + U * 0.03, ok, 0, 2);
        for (let yy = yb - U * 0.08; yy > yb - th + U * 0.04; yy -= U * 0.075)
          seg(c, x + tw * 0.12, yy, x + tw * 0.68, yy, ok, 0, 2);
      }
    });

    // 2. Curved Petco Park outfield stands with aisle stair radials & orange Mets section
    const sg = sm(a * 1.6);
    c.save();
    c.globalAlpha *= sg;
    // solid backing so distant skyscrapers never peek through seating bowl
    const StPts = [];
    for (let k = 0; k <= 30; k++) StPts.push(wall(k / 30));
    for (let k = 30; k >= 0; k--) {
      const t = k / 30,
        [x, y] = wall(t);
      StPts.push([x, y - 7.8 * U * 0.046 * (1 - t * 0.28)]);
    }
    const Stand = poly(StPts);
    ko(c, Stand, O);
    fill(c, ink, Stand, 0.045);
    // seating rows + mid-fascia band
    ST(c, ink2, LW(O, 0.42), () => {
      for (let r = 1; r <= 7; r++)
        trace(
          c,
          44,
          (t) => {
            const [x, y] = wall(t);
            return [x, y - r * U * 0.046 * (1 - t * 0.28)];
          },
          ok,
          0,
        );
      // radial aisle stairways cutting cleanly through stands
      for (const t of [0.09, 0.34, 0.55, 0.74, 0.91]) {
        const [x, y] = wall(t),
          h = 7.6 * U * 0.046 * (1 - t * 0.28);
        seg(c, x, y, x, y - h, ok, 0, 3);
      }
    });
    // top coping rail of the grandstand bowl
    ST(c, ink, LW(O, 0.68), () =>
      trace(
        c,
        44,
        (t) => {
          const [x, y] = wall(t);
          return [x, y - 7.8 * U * 0.046 * (1 - t * 0.28)];
        },
        ok,
        0,
      ),
    );
    // orange travelling Mets fans section cleanly framed between left-field aisles
    c.fillStyle = acc;
    c.beginPath();
    for (let k = 0; k < 76; k++) {
      const t = 0.11 + R(k, 700) * 0.21,
        rr = 0.9 + R(k, 701) * 5.8,
        [x, y] = wall(t),
        yy = y - rr * U * 0.046 * (1 - t * 0.28) + U * 0.008,
        r = 1.55 * sc;
      if (!ok(x, yy, r)) continue;
      c.moveTo(x + r, yy);
      c.arc(x, yy, r, 0, TAU);
    }
    c.fill();
    // rest of crowd in muted ink
    c.fillStyle = ink2;
    c.beginPath();
    for (let k = 0; k < 115; k++) {
      const t = 0.36 + R(k, 702) * 0.62,
        rr = 0.9 + R(k, 703) * 5.8,
        [x, y] = wall(t),
        yy = y - rr * U * 0.046 * (1 - t * 0.28) + U * 0.008,
        r = 1.05 * sc;
      if (!ok(x, yy, r)) continue;
      c.moveTo(x + r, yy);
      c.arc(x, yy, r, 0, TAU);
    }
    c.fill();
    c.restore();

    // 3. Outfield padded wall with panel seams + warning track curve + delicate mowed grass echoes
    const WfacePts = [];
    for (let k = 0; k <= 32; k++) WfacePts.push(wall(k / 32));
    for (let k = 32; k >= 0; k--) {
      const [x, y] = wall(k / 32);
      WfacePts.push([x, y + U * 0.042]);
    }
    const Wface = poly(WfacePts);
    ko(c, Wface, O);
    fill(c, ink, Wface, 0.14);
    ST(c, ink2, LW(O, 0.35), () => {
      for (let k = 1; k < 24; k++) {
        const [x, y] = wall(k / 24);
        seg(c, x, y, x, y + U * 0.042, ok, 0, 2);
      }
      // warning track dirt curve hugging the wall base
      trace(
        c,
        44,
        (t) => {
          const [x, y] = wall(t);
          return [x, y + U * 0.088];
        },
        ok,
        0,
      );
    });
    ST(c, ink, LW(O, 1.0), () => trace(c, 50, wall, ok, 0));
    ST(c, ink, LW(O, 0.65), () =>
      trace(
        c,
        50,
        (t) => {
          const [x, y] = wall(t);
          return [x, y + U * 0.042];
        },
        ok,
        0,
      ),
    );

    // 4. Field geometry: mowed grass echoes, infield dirt skin, bases, pitcher's mound, batter's boxes & dropped bat
    const L1 = lerp(H, Lp, 0.24),
      R1 = lerp(H, Rp, 0.26),
      B2 = [L1[0] + R1[0] - hx, L1[1] + R1[1] - hy];
    // subtle alternating mowed outfield grass direction ticks
    c.save();
    c.globalAlpha *= 0.22;
    ST(c, ink2, LW(O, 0.38), () => {
      for (let k = 1; k <= 5; k++) {
        const t = k / 6,
          A0 = lerp(H, Lp, 0.36 + t * 0.56),
          B0 = lerp(H, Rp, 0.38 + t * 0.54);
        seg(c, A0[0], A0[1], B0[0], B0[1], ok, 0, 4);
      }
    });
    c.restore();
    // infield dirt arc fill (subtle earthy tone via ink2 wash)
    const A = lerp(H, Lp, 0.34),
      B = lerp(H, Rp, 0.36),
      M = [(A[0] + B[0]) / 2 - U * 0.04, Math.min(A[1], B[1]) - U * 0.17];
    const Dirt = new Path2D();
    Dirt.moveTo(H[0], H[1]);
    Dirt.lineTo(A[0], A[1]);
    Dirt.quadraticCurveTo(M[0], M[1], B[0], B[1]);
    Dirt.closePath();
    fill(c, ink2, Dirt, 0.08);
    ST(c, ink2, LW(O, 0.58), () => {
      trace(
        c,
        30,
        (t) => {
          const u = 1 - t;
          return [u * u * A[0] + 2 * u * t * M[0] + t * t * B[0], u * u * A[1] + 2 * u * t * M[1] + t * t * B[1]];
        },
        ok,
        0,
      );
      pl(c, [L1, B2, R1], ok, 3);
    });
    // crisp foul lines
    ST(c, ink, LW(O, 1.05), () => {
      pl(c, [H, Lp], ok, 4);
      pl(c, [H, lerp(H, Rp, 0.96)], ok, 4);
    });
    // pitcher's mound with shaded slope & white pitching rubber
    const mx = (L1[0] + R1[0]) / 2,
      my = (H[1] + B2[1]) / 2 + U * 0.012;
    fill(
      c,
      ink2,
      poly(
        Array.from({ length: 16 }, (_, j) => {
          const an = (j / 16) * TAU;
          return [mx + Math.cos(an) * U * 0.056, my + Math.sin(an) * U * 0.02];
        }),
      ),
      0.18,
    );
    ST(c, ink2, LW(O, 0.65), () => ell(c, mx, my, U * 0.056, U * 0.02, ok));
    ST(c, ink, LW(O, 0.8), () => seg(c, mx - U * 0.016, my - U * 0.002, mx + U * 0.016, my - U * 0.002, ok, 0, 2));
    // crisp chalk batter's boxes flanking home plate
    ST(c, ink2, LW(O, 0.45), () => {
      for (const sd of [-1, 1]) {
        const bx = hx + sd * U * 0.058,
          bw2 = U * 0.036,
          bh2 = U * 0.018;
        pl(
          c,
          [
            [bx - bw2, hy - bh2],
            [bx + bw2, hy - bh2],
            [bx + bw2, hy + bh2],
            [bx - bw2, hy + bh2],
            [bx - bw2, hy - bh2],
          ],
          ok,
          2,
        );
      }
    });
    // 1st, 2nd, 3rd bases
    c.fillStyle = O.paper || O.halo;
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 0.65);
    for (const [x, y] of [L1, B2, R1]) {
      if (!ok(x, y, U * 0.03)) continue;
      c.beginPath();
      c.moveTo(x - U * 0.026, y);
      c.lineTo(x, y - U * 0.013);
      c.lineTo(x + U * 0.026, y);
      c.lineTo(x, y + U * 0.013);
      c.closePath();
      c.fill();
      c.stroke();
    }
    // home plate pentagon
    if (ok(hx, hy, U * 0.04)) {
      c.beginPath();
      c.moveTo(hx - U * 0.03, hy - U * 0.01);
      c.lineTo(hx + U * 0.03, hy - U * 0.01);
      c.lineTo(hx + U * 0.03, hy + U * 0.002);
      c.lineTo(hx, hy + U * 0.014);
      c.lineTo(hx - U * 0.03, hy + U * 0.002);
      c.closePath();
      c.fill();
      c.stroke();
    }
    // dropped bat next to batter's box with tapered barrel, handle knob & ground contact shadow
    {
      const b0 = [hx + U * 0.08, hy + U * 0.026],
        b1 = [hx + U * 0.25, hy - U * 0.004];
      c.save();
      c.globalAlpha *= 0.22;
      ST(c, ink, LW(O, 2.2), () => seg(c, b0[0] + 2, b0[1] + 3.5, b1[0] + 2, b1[1] + 3.5, ok, 0, 2));
      c.restore();
      const Bat = poly([
        [b0[0], b0[1] - U * 0.005],
        [b1[0], b1[1] - U * 0.013],
        [b1[0], b1[1] + U * 0.013],
        [b0[0], b0[1] + U * 0.005],
      ]);
      fill(c, ink, Bat, 0.88);
      c.fillStyle = ink;
      c.beginPath();
      c.arc(b0[0] - U * 0.005, b0[1], U * 0.0085, 0, TAU);
      c.fill();
    }
    // tiny left fielder watching the ball soar over the wall
    const [fx, fy] = wall(0.09);
    c.save();
    c.globalAlpha *= 0.2;
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(fx, fy + U * 0.12, U * 0.024, U * 0.008, 0, 0, TAU);
    c.fill();
    c.restore();
    figure(c, O, fx, fy + U * 0.12, U * 0.017, ink, 1);

    // 5. Iconic Western Metal Supply Co. brick building (completely inside frame!) & bold foul pole
    const bg = sm(a * 1.8 - 0.2),
      bw = Math.min(U * 0.72, Lp[0] - xa - U * 0.06),
      bh = U * 0.78 * bg,
      bx1 = Lp[0],
      by = Lp[1] + U * 0.042,
      bx0 = bx1 - bw,
      dep = U * 0.17;
    if (bg > 0.02) {
      // soft contact shadow grounding building base on warning track
      c.save();
      c.globalAlpha *= 0.16;
      c.fillStyle = ink;
      c.fillRect(bx0, by, bw + dep * 0.8, U * 0.025);
      c.restore();
      const Fc = poly([
          [bx0, by],
          [bx0, by - bh],
          [bx1, by - bh],
          [bx1, by],
        ]),
        Sd = poly([
          [bx1, by],
          [bx1, by - bh],
          [bx1 + dep, by - bh - dep * 0.34],
          [bx1 + dep, by - dep * 0.34],
        ]);
      ko(c, Fc, O);
      ko(c, Sd, O);
      // running-bond brick wall facade
      c.save();
      c.clip(Fc);
      fill(c, ink, Fc, 0.04);
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.28);
      c.beginPath();
      for (let y = by - 2, r = 0; y > by - bh; y -= 2.5 * sc, r++) {
        seg(c, bx0, y, bx1, y, ok, 0, 6);
        for (let vx = bx0 + (r % 2 ? 4 * sc : 8 * sc); vx < bx1; vx += 8.5 * sc) {
          if (R(r * 17 + Math.round(vx), 740) > 0.65) seg(c, vx, y, vx, y - 2.5 * sc, ok, 0, 2);
        }
      }
      c.stroke();
      c.restore();
      // shadowed angled side wall with tiered corner balconies
      fill(c, ink, Sd, 0.12);
      c.save();
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.36);
      hatch(c, Sd, bx1, by - bh - dep, bx1 + dep, by, 2.8 * sc, 0.42, ok, 3);
      c.restore();
      // 4×5 recessed industrial loft windows with lintels & sills
      for (let f = 0; f < 4; f++)
        for (let k = 0; k < 5; k++) {
          const wx = bx0 + (bw * (k + 0.5)) / 5,
            wy = by - (bh * (f + 0.56)) / 4.85,
            ww = bw * 0.1,
            wh = bh * 0.12;
          if (!ok(wx, wy, ww)) continue;
          const Wp = poly([
            [wx - ww / 2, wy - wh / 2],
            [wx + ww / 2, wy - wh / 2],
            [wx + ww / 2, wy + wh / 2],
            [wx - ww / 2, wy + wh / 2],
          ]);
          fill(c, ink, Wp, 0.58 * bg);
          ST(c, ink, LW(O, 0.55), () => {
            seg(c, wx - ww * 0.65, wy + wh * 0.52, wx + ww * 0.65, wy + wh * 0.52, ok, 0, 2);
            seg(c, wx - ww * 0.62, wy - wh * 0.56, wx + ww * 0.62, wy - wh * 0.56, ok, 0, 2);
          });
        }
      // crisp signage band with knock-out background so text pops cleanly at phone scale!
      if (bh > U * 0.42) {
        const sy = by - bh * 0.895,
          sh2 = bh * 0.105,
          Sg = poly([
            [bx0 + bw * 0.03, sy - sh2 * 0.68],
            [bx1 - bw * 0.03, sy - sh2 * 0.68],
            [bx1 - bw * 0.03, sy + sh2 * 0.34],
            [bx0 + bw * 0.03, sy + sh2 * 0.34],
          ]);
        ko(c, Sg, O);
        ST(c, ink, LW(O, 0.5), () =>
          pl(
            c,
            [
              [bx0 + bw * 0.03, sy - sh2 * 0.68],
              [bx1 - bw * 0.03, sy - sh2 * 0.68],
              [bx1 - bw * 0.03, sy + sh2 * 0.34],
              [bx0 + bw * 0.03, sy + sh2 * 0.34],
              [bx0 + bw * 0.03, sy - sh2 * 0.68],
            ],
            ok,
            2,
          ),
        );
        txt(c, O, 'WESTERN METAL SUPPLY CO.', (bx0 + bx1) / 2, sy, Math.max(5.5, bw * 0.062), ink);
      }
      // building outer frame, cornice brackets & rooftop parapet rail
      ST(c, ink, LW(O, 1.0), () => {
        pl(
          c,
          [
            [bx0, by],
            [bx0, by - bh],
            [bx1, by - bh],
            [bx1, by],
          ],
          ok,
          3,
        );
        pl(
          c,
          [
            [bx1, by - bh],
            [bx1 + dep, by - bh - dep * 0.34],
            [bx1 + dep, by - dep * 0.34],
          ],
          ok,
          3,
        );
        seg(c, bx0 - U * 0.015, by - bh, bx1 + U * 0.012, by - bh, ok, 0, 3);
        seg(c, bx0, by - bh - U * 0.038, bx1, by - bh - U * 0.038, ok, 0, 3);
      });
      // rooftop string-post silhouettes
      c.fillStyle = ink;
      c.beginPath();
      for (let k = 0; k < 10; k++) {
        const x = bx0 + (bw * (k + 0.5)) / 10,
          y = by - bh - U * 0.022,
          r = U * 0.011;
        if (!ok(x, y, r)) continue;
        c.moveTo(x + r, y);
        c.arc(x, y, r, 0, TAU);
      }
      c.fill();
      // tiered corner steel observation balconies wrapping around the foul pole corner
      ST(c, ink, LW(O, 0.68), () => {
        for (let f = 1; f < 4; f++) {
          const y = by - (bh * f) / 4.25;
          pl(
            c,
            [
              [bx1, y],
              [bx1 + dep * 1.42, y - dep * 0.3],
              [bx1 + dep * 1.42, y - dep * 0.3 - U * 0.038],
            ],
            ok,
            2,
          );
          seg(c, bx1, y - U * 0.038, bx1 + dep * 1.42, y - dep * 0.3 - U * 0.038, ok, 0, 2);
        }
      });
      // iconic bold left-field foul pole running right up the corner of the building
      ST(c, acc, LW(O, 2.2), () => seg(c, bx1, by, bx1, by - bh - U * 0.04, ok, 0, 3));
      // delicate perforated fair-screen wing attached to upper pole
      ST(c, acc, LW(O, 0.45), () => {
        seg(c, bx1, by - bh * 0.96, bx1 + U * 0.036, by - bh * 0.96, ok, 0, 2);
        seg(c, bx1 + U * 0.036, by - bh * 0.96, bx1 + U * 0.036, by - bh * 0.3, ok, 0, 2);
        for (let sy = by - bh * 0.35; sy > by - bh * 0.96; sy -= U * 0.06) {
          seg(c, bx1, sy, bx1 + U * 0.036, sy, ok, 0, 2);
        }
      });
    }

    // 6. High home run arc (MATHEMATICALLY GUARANTEED inside frame!) & crisp stitched baseball
    const land = [Lp[0] + U * 0.16, Lp[1] - U * 0.18],
      peakY = top + U * 0.34,
      ctrlX = hx * 0.38 + land[0] * 0.62,
      ctrlY = 2 * peakY - 0.5 * (hy + land[1]),
      arc = (t) => {
        const u = 1 - t;
        return [
          u * u * hx + 2 * u * t * ctrlX + t * t * land[0],
          u * u * hy + 2 * u * t * ctrlY + t * t * land[1],
        ];
      },
      prog = sm(a * 1.5 - 0.15) * (0.76 + 0.06 * Math.sin((p - O.i) * 2));
    // full subtle dashed trajectory tail to landing zone
    c.save();
    c.globalAlpha *= 0.3;
    c.setLineDash([2.2 * sc, 4.6 * sc]);
    ST(c, acc, LW(O, 0.68), () => trace(c, 50, (t) => arc(prog + (1 - prog) * t), ok, 0));
    c.restore();
    // small landing target ring echo in the orange left-field seats
    c.save();
    c.globalAlpha *= 0.55;
    ST(c, acc, LW(O, 0.72), () => ell(c, land[0], land[1], U * 0.036, U * 0.016, ok));
    c.restore();
    // bold active dashed flight arc from home plate to the baseball
    c.save();
    c.setLineDash([2.8 * sc, 3.8 * sc]);
    ST(c, acc, LW(O, 1.05), () => trace(c, 55, (t) => arc(t * prog), ok, 0));
    c.restore();
    const [bx, byy] = arc(prog);
    baseball(c, O, bx, byy, U * 0.044);
    c.restore();
  }

  /* ---------- register (strongest first) ---------- */
  K.register('shialabeouf', { id: 'stage', label: 'The Stage', draw: stage });

  K.register('gameofzones', { id: 'pyre', label: 'The Sacrifice', draw: pyre });

  K.register('broccolitree', { id: 'feed', label: 'The Feed', draw: feed });

  K.register('johngreen', { id: 'steeple', label: 'Memorial Church', draw: steeple });

  K.register('impossible', { id: 'homer', label: 'Down the Line', draw: homer });

})();
