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
  function paperHead(c, O, x, y, s, turn, shade) {
    const { ok, ink } = O;
    if (!ok(x, y, s * 0.5)) return;
    const sx = Math.cos(turn),
      P = ([u, v]) => [x + u * s * sx + Math.sin(turn) * s * 0.15 * (1 - Math.abs(u)), y + v * s];
    const out = HO.map(P),
      inn = HI.map(P),
      Hd = poly(out);
    const N = poly([P([-0.24, 0.74]), P([0.24, 0.74]), P([0.27, 1.15]), P([-0.27, 1.15])]);
    ko(c, N, O);
    ko(c, Hd, O);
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
    tris.forEach((T, k) => {
      const cx = (T[0][0] + T[1][0] + T[2][0]) / 3,
        lit = (cx - x) * sx > 0;
      if ((k * 5) % 3 == 0 || (lit && shade)) {
        fill(c, ink, poly(T), 0.12 + 0.1 * ((k * 7) % 3));
      }
    });
    ST(c, ink, LW(O, 0.5), () => {
      for (const T of tris) pl(c, [T[0], T[1], T[2], T[0]], ok, 3);
    });
    ST(c, ink, LW(O, 0.9), () => {
      pl(c, [...out, out[0]], ok, 3);
      pl(c, [P([-0.24, 0.74]), P([-0.27, 1.15]), P([0.27, 1.15]), P([0.24, 0.74])], ok, 3);
      for (const sd of [-1, 1])
        pl(c, [P([sd * 0.74, -0.3]), P([sd * 0.88, -0.22]), P([sd * 0.86, 0.08]), P([sd * 0.72, 0.12])], ok, 3);
    });
  }
  function violin(c, O, x, y, L, an, big) {
    // body length L centred at x,y, neck toward angle an
    const { ok, ink, acc } = O,
      ca = Math.cos(an),
      sa = Math.sin(an),
      T = (u, v) => [x + u * ca - v * sa, y + u * sa + v * ca];
    if (!ok(x, y, L * 0.4)) return;
    const w1 = L * 0.3,
      w2 = L * 0.24,
      P = new Path2D(),
      pts = [];
    for (let k = 0; k <= 24; k++) {
      const t = k / 24,
        u = -L * 0.5 + L * t,
        wd =
          (t < 0.5
            ? w1 * Math.sin(PI * (t / 0.5) * 0.9 + 0.1)
            : w2 * Math.sin(PI * ((t - 0.5) / 0.5) * 0.9 + 0.12)) *
          (1 - 0.38 * Math.exp(-(((t - 0.5) / 0.07) ** 2)));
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
    fill(c, acc, P, 0.85);
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 0.6);
    c.stroke(P);
    c.lineWidth = LW(O, big ? 1.5 : 1.1);
    c.beginPath();
    const [a0, b0] = T(L * 0.05, 0),
      [a1, b1] = T(L * 0.95, 0);
    c.moveTo(a0, b0);
    c.lineTo(a1, b1);
    c.stroke();
    const [sx, sy] = T(L * 1.0, 0);
    c.beginPath();
    c.arc(sx, sy, L * 0.045, 0, TAU);
    c.stroke();
    c.lineWidth = LW(O, 0.5);
    c.beginPath();
    for (const s of [-1, 1]) {
      const [f0, g0] = T(-L * 0.02, s * L * 0.09),
        [f1, g1] = T(-L * 0.18, s * L * 0.07);
      c.moveTo(f0, g0);
      c.lineTo(f1, g1);
    }
    c.stroke();
  }
  function stage(c, O) {
    const { S, p, a, cy, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const px0 = xa + W * 0.02,
      px1 = xb,
      pt = top + U * 0.04,
      fy = bot - U * 0.04,
      cx = (px0 + px1) / 2 - dp * U * 0.04,
      by = fy - U * 0.62,
      vy = by - U * 2.2;
    const bx0 = px0 + (px1 - px0) * 0.12,
      bx1 = px1 - (px1 - px0) * 0.12;
    ST(c, ink, LW(O), () => {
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
    ST(c, ink2, LW(O, 0.45), () => {
      for (let k = 0; k <= 14; k++) {
        const x = px0 + ((px1 - px0) * k) / 14,
          t = (by - fy) / (vy - fy);
        seg(c, x, fy, x + (cx - x) * t, by, ok, 0, 5);
      }
    });
    ST(c, ink2, LW(O, 0.4), () => {
      for (let y = by - U * 0.06; y > pt + U * 0.25; y -= U * 0.09) seg(c, bx0, y, bx1, y, ok, 0, 6);
    });
    const sg = sm(a * 1.6 - 0.2);
    if (sg > 0.01) {
      c.globalAlpha = 0.13 * sg;
      c.fillStyle = acc2;
      c.beginPath();
      c.moveTo(cx - U * 0.06, pt);
      c.lineTo(cx + U * 0.06, pt);
      c.lineTo(cx + U * 0.75, fy - U * 0.02);
      c.lineTo(cx - U * 0.75, fy - U * 0.02);
      c.fill();
      c.globalAlpha = 1;
    }
    // risers: the men's chorus (three tiers), the children's choir in front
    const rg = sm(a * 1.8 - 0.2);
    for (let t = 2; t >= 0; t--) {
      const y = by - t * U * 0.13 + U * 0.05,
        x0 = bx0 + U * 0.03 * (2 - t),
        x1 = bx1 - U * 0.03 * (2 - t),
        g = sm(rg * 3 - t * 0.6);
      if (g < 0.02) continue;
      const H = new Path2D(),
        B = new Path2D(),
        s = U * 0.022,
        n = Math.floor((x1 - x0) / (s * 3.1));
      for (let k = 0; k < n; k++) {
        const x = x0 + ((k + 0.5 + (t % 2) * 0.5) * (x1 - x0)) / (n + 0.5),
          yy = y - U * 0.012 - (1 - g) * U * 0.08;
        if (!ok(x, yy - s * 1.6, s * 2.6)) continue;
        bust(H, B, x, yy, s);
      }
      c.globalAlpha = g;
      fill(c, ink, H);
      fill(c, ink, B, 0.8);
      ST(c, ink2, LW(O, 0.6), () => {
        pl(
          c,
          [
            [x0, y],
            [x1, y],
          ],
          ok,
        );
        pl(
          c,
          [
            [x0, y],
            [x0, y + U * 0.05],
          ],
          ok,
        );
        pl(
          c,
          [
            [x1, y],
            [x1, y + U * 0.05],
          ],
          ok,
        );
      });
      c.globalAlpha = 1;
    }
    {
      const g = sm(rg * 2 - 0.6);
      if (g > 0.02) {
        const y = by + U * 0.16,
          H = new Path2D(),
          B = new Path2D(),
          s = U * 0.016,
          x0 = bx0 + U * 0.2,
          x1 = bx1 - U * 0.2,
          n = Math.floor((x1 - x0) / (s * 3.4));
        for (let k = 0; k < n; k++) {
          const x = x0 + ((k + 0.5) * (x1 - x0)) / n;
          if (Math.abs(x - cx) < U * 0.5) continue;
          if (!ok(x, y - s * 1.6, s * 2.6)) continue;
          bust(H, B, x, y, s);
        }
        c.globalAlpha = g;
        fill(c, ink2, H);
        fill(c, ink2, B);
        c.globalAlpha = 1;
      }
    }
    // the string quartet: violin, violin, viola, cello, each with chair and music stand
    const qg = sm(a * 2 - 0.4);
    if (qg > 0.02) {
      const qy = fy - U * 0.1,
        s = U * 0.038,
        xs = [-1.55, -0.55, 0.55, 1.55].map((k) => cx + k * U * 0.3);
      c.globalAlpha = qg;
      xs.forEach((ox, k) => {
        const flip = ox < cx ? 1 : -1,
          oy = qy;
        if (!ok(ox, oy - s * 3, s * 4)) return;
        const mx = ox + flip * s * 2.6,
          my = oy + s * 0.6;
        ST(c, ink, LW(O, 0.7), () => {
          seg(c, mx, my + s * 0.4, mx, my - s * 2.2, ok, 0, 3);
          seg(c, mx - s * 0.9, my - s * 2.9, mx + s * 0.9, my - s * 2.1, ok, 0, 3);
          seg(c, mx - s * 0.6, my + s * 0.4, mx + s * 0.6, my + s * 0.4, ok, 0, 3);
        });
        ST(c, ink2, LW(O, 0.7), () => {
          seg(c, ox - s * 1.1, oy - s * 1.2, ox + s * 1.1, oy - s * 1.2, ok, 0, 3);
          seg(c, ox - s * 0.9, oy - s * 1.2, ox - s * 1, oy + s * 0.3, ok, 0, 3);
          seg(c, ox + s * 0.9, oy - s * 1.2, ox + s * 1, oy + s * 0.3, ok, 0, 3);
          seg(c, ox - flip * s * 1, oy - s * 1.2, ox - flip * s * 1.15, oy - s * 3.2, ok, 0, 3);
        });
        c.fillStyle = ink;
        c.beginPath();
        c.arc(ox, oy - s * 4.4, s * 0.62, 0, TAU);
        c.moveTo(ox - s * 0.85, oy - s * 3.6);
        c.lineTo(ox + s * 0.85, oy - s * 3.6);
        c.lineTo(ox + s * 0.7, oy - s * 1.3);
        c.lineTo(ox - s * 0.7, oy - s * 1.3);
        c.fill();
        c.strokeStyle = ink;
        c.lineWidth = s * 0.45;
        c.beginPath();
        c.moveTo(ox - s * 0.4, oy - s * 1.3);
        c.lineTo(ox - s * 0.2 + flip * s * 0.9, oy - s * 1.1);
        c.lineTo(ox - s * 0.3 + flip * s * 1, oy + s * 0.3);
        c.moveTo(ox + s * 0.4, oy - s * 1.3);
        c.lineTo(ox + s * 0.5 + flip * s * 0.9, oy - s * 1.2);
        c.lineTo(ox + s * 0.4 + flip * s * 1, oy + s * 0.3);
        c.stroke();
        const bw = Math.sin(p * 7 + k * 1.3);
        if (k < 3) {
          const L = s * (k == 2 ? 2.3 : 2.0),
            an = flip > 0 ? PI - 0.3 : 0.3,
            hx = ox + flip * s * 0.2,
            hy = oy - s * 3.8,
            bx = hx - Math.cos(an) * L * 0.15,
            byy = hy - Math.sin(an) * L * 0.15;
          // body sits under the chin, neck reaching out and slightly up toward the stand
          violin(
            c,
            O,
            hx + Math.cos(an + PI) * 0 + flip * L * 0.35,
            hy + L * 0.05,
            L,
            flip > 0 ? -0.3 : PI + 0.3,
            0,
          );
          ST(c, ink, s * 0.38, () => {
            c.moveTo(ox + flip * s * 0.6, oy - s * 3.3);
            c.lineTo(hx + flip * L * 0.95, hy - L * 0.22);
          });
          ST(c, ink, LW(O, 0.7), () => {
            const u = bw * s * 0.8,
              x = hx + flip * L * 0.3,
              y = hy + L * 0.05;
            seg(c, x - s * 1.4 + u, y + s * 1.5, x + s * 1.2 + u, y - s * 1.2, ok, 0, 3);
          });
        } else {
          const L = s * 4.2,
            vx = ox + flip * s * 0.4,
            vy2 = oy - s * 1.5;
          violin(c, O, vx, vy2, L, -PI / 2, 1);
          ST(c, ink, LW(O, 0.8), () => {
            seg(c, vx, vy2 + L * 0.5, vx + flip * s * 0.3, oy + s * 0.4, ok, 0, 3);
            const u = bw * s * 0.9;
            seg(c, vx - s * 2.3 + u, vy2 + s * 0.3, vx + s * 2.2 + u, vy2 + s * 0.7, ok, 0, 3);
          });
        }
      });
      c.globalAlpha = 1;
    }
    // an aerialist on a silk, swaying
    const ag = sm(a * 2 - 0.6);
    if (ag > 0.02) {
      const ax = cx + (px1 - cx) * 0.55 + Math.sin(p * 2.2) * U * 0.04,
        ay = pt + U * 0.12,
        len = (by - U * 0.35 - ay) * ag;
      ST(c, acc, LW(O, 1.1), () => {
        trace(c, 20, (t) => [ax + Math.sin(p * 2.2 + t * 2) * U * 0.012 * t, ay + len * t], ok, 0);
        trace(c, 20, (t) => [ax + U * 0.012 + Math.sin(p * 2.2 + t * 2) * U * 0.012 * t, ay + len * t], ok, 0);
      });
      const fx = ax + U * 0.006,
        fyy = ay + len * 0.62,
        s = U * 0.024;
      if (ok(fx, fyy, s * 4)) {
        c.fillStyle = ink;
        c.beginPath();
        c.arc(fx, fyy - s * 1.6, s * 0.55, 0, TAU);
        c.fill();
        ST(c, ink, s * 0.45, () => {
          c.moveTo(fx, fyy - s * 1);
          c.lineTo(fx, fyy + s * 1.2);
          c.moveTo(fx, fyy + s * 1.2);
          c.lineTo(fx - s * 2, fyy + s * 0.4);
          c.moveTo(fx, fyy + s * 1.2);
          c.lineTo(fx + s * 1.9, fyy + s * 2.2);
          c.moveTo(fx, fyy - s * 0.6);
          c.lineTo(fx + s * 1.6, fyy - s * 1.9);
        });
      }
    }
    // papercraft heads flown in over the stage
    const hg = sm(a * 2 - 0.5);
    if (hg > 0.02)
      for (const [u, sz, ph] of [
        [0.2, 0.15, 0],
        [0.8, 0.12, 1.7],
      ]) {
        const hx = px0 + (px1 - px0) * u - dp * U * 0.06,
          hy = pt + U * 0.45 - (1 - hg) * U * 0.3;
        c.globalAlpha = hg;
        ST(c, ink2, LW(O, 0.5), () => seg(c, hx, pt, hx, hy - U * sz, ok, 0, 4));
        paperHead(c, O, hx, hy, U * sz, Math.sin(p * 1.3 + ph) * 0.5, 1);
        c.globalAlpha = 1;
      }
    // proscenium curtains that open as the entry arrives, and the valance
    const op = sm(a * 1.5),
      half = cx - px0;
    for (const sd of [-1, 1]) {
      const x0 = sd < 0 ? px0 : px1,
        xe = x0 - sd * half * (1 - op * 0.82),
        n = 7,
        tie = (t) => sd * U * 0.05 * sm(t * 1.4) * op;
      const edge = (t) => xe + Math.sin(t * 9 + sd) * U * 0.01 * t + tie(t);
      const P = new Path2D();
      P.moveTo(x0, pt);
      P.lineTo(xe, pt);
      for (let k = 1; k <= 12; k++) {
        const t = k / 12;
        P.lineTo(edge(t), pt + (fy - pt) * t);
      }
      P.lineTo(x0, fy);
      P.closePath();
      ko(c, P, O);
      c.save();
      c.clip(P);
      fill(c, acc, P, 0.18);
      ST(c, ink, LW(O, 0.55), () => {
        for (let k = 0; k <= n * 2; k++) {
          const u = k / (n * 2);
          trace(
            c,
            16,
            (t) => [x0 + (xe - x0) * u + tie(t) * u + Math.sin(t * 6 + k) * U * 0.008, pt + (fy - pt) * t],
            ok,
            0,
          );
        }
      });
      c.restore();
      ST(c, ink, LW(O, 0.9), () => trace(c, 16, (t) => [edge(t), pt + (fy - pt) * t], ok, 0));
    }
    const V = new Path2D(),
      sw = 5,
      vw = (px1 - px0) / sw;
    V.moveTo(px0, pt - U * 0.03);
    V.lineTo(px1, pt - U * 0.03);
    V.lineTo(px1, pt + U * 0.07);
    for (let k = sw; k > 0; k--) {
      const x = px0 + vw * k;
      V.quadraticCurveTo(x - vw / 2, pt + U * 0.2, x - vw, pt + U * 0.07);
    }
    V.closePath();
    ko(c, V, O);
    fill(c, acc, V, 0.35);
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 0.4);
    hatch(c, V, px0, pt - U * 0.03, px1, pt + U * 0.2, 3 * sc, 1.2, ok);
    ST(c, ink, LW(O), () => {
      seg(c, px0, pt - U * 0.03, px1, pt - U * 0.03, ok, 0, 4);
      for (let k = 0; k < sw; k++) {
        const x = px0 + vw * k;
        trace(
          c,
          14,
          (t) => {
            const u = 1 - t;
            return [x + vw * t, u * u * (pt + U * 0.07) + 2 * u * t * (pt + U * 0.2) + t * t * (pt + U * 0.07)];
          },
          ok,
          0,
        );
      }
    });
  }

  /* ===================== GAME OF ZONES: THE NORTH REMEMBERS ===================== */
  // House Raptors sigil: a three-toed track (original, not the team mark)
  function track(c, O, x, y, s, col) {
    if (!O.ok(x, y, s)) return;
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y + s * 0.45, s * 0.32, s * 0.26, 0, 0, TAU);
    c.fill();
    for (const an of [-PI / 2 - 0.55, -PI / 2, -PI / 2 + 0.55]) {
      const L = s * (an == -PI / 2 ? 1.05 : 0.85);
      c.beginPath();
      c.moveTo(x + Math.cos(an + PI / 2) * s * 0.12, y + s * 0.3 + Math.sin(an + PI / 2) * s * 0.12);
      c.lineTo(x + Math.cos(an) * L, y + s * 0.3 + Math.sin(an) * L);
      c.lineTo(x - Math.cos(an + PI / 2) * s * 0.12, y + s * 0.3 - Math.sin(an + PI / 2) * s * 0.12);
      c.fill();
    }
  }
  function pennant(c, O, x, y, bw, bh, sway, col) {
    const { ok, ink, sc } = O,
      wv = (t) => Math.sin(t * 3 + sway) * bw * 0.07 * t,
      E = [[x, y]];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      E.push([x + bw + wv(t), y + bh * t]);
    }
    E.push([x + bw / 2 + wv(0.82), y + bh * 0.82], [x + wv(1), y + bh]);
    for (let k = 8; k >= 0; k--) {
      const t = k / 8;
      E.push([x + wv(t), y + bh * t]);
    }
    const P = poly(E);
    ko(c, P, O);
    fill(c, col, P, 0.75);
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 0.4);
    hatch(c, P, x, y, x + bw, y + bh, 3.2 * sc, PI / 2, ok);
    ST(c, ink, LW(O, 0.8), () => {
      seg(c, x - bw * 0.15, y, x + bw * 1.15, y, ok, 0, 3);
      pl(c, E, ok, 3);
    });
    if (O.paper && bh > bw * 0.9) track(c, O, x + bw / 2 + wv(0.35), y + bh * 0.34, bw * 0.3, O.paper);
  }
  function crenels(c, x0, x1, y, mh, mw, ok) {
    const n = Math.max(2, Math.round((x1 - x0) / (mw * 2))),
      u = (x1 - x0) / (n * 2 - 1),
      P = [[x0, y + mh]];
    for (let k = 0; k < n * 2 - 1; k++) {
      const xa = x0 + k * u,
        up = k % 2 == 0;
      P.push([xa, up ? y : y + mh], [xa + u, up ? y : y + mh]);
    }
    P.push([x1, y + mh]);
    pl(c, P, ok, 3);
  }
  function snow(c, O, x0, x1, y0, y1, n, seed) {
    const { p, a, ok, sc } = O;
    c.fillStyle = O.halo;
    c.strokeStyle = O.ink2;
    c.lineWidth = LW(O, 0.35);
    const P = new Path2D();
    for (let k = 0; k < n; k++) {
      if (R(k, seed) > a * 1.2) continue;
      const f = (R(k, seed + 1) + p * (0.3 + 0.3 * R(k, seed + 2))) % 1,
        x = x0 + R(k, seed + 3) * (x1 - x0) + Math.sin(f * 8 + k) * 6 * sc,
        y = y0 + f * (y1 - y0),
        r = (1 + 1.3 * R(k, seed + 4)) * sc;
      if (!ok(x, y, r)) continue;
      P.moveTo(x + r, y);
      P.arc(x, y, r, 0, TAU);
    }
    c.fill(P);
    c.stroke(P);
  }
  function flames(c, O, x, y, wd, ht, ph) {
    const { ok, acc, acc2, p } = O;
    if (!ok(x, y - ht * 0.5, wd * 0.5)) return;
    for (const [col, k] of [
      [acc, 1],
      [acc2, 0.55],
    ]) {
      c.fillStyle = col;
      c.beginPath();
      for (let j = 0; j < 5; j++) {
        const u = (j - 2) / 2.4,
          h = ht * k * (0.55 + 0.45 * Math.cos(u * 1.3)) * (1 + 0.12 * Math.sin(p * 13 + j * 2 + ph)),
          xx = x + u * wd * 0.5 * k,
          sw = Math.sin(p * 9 + j + ph) * wd * 0.06;
        c.moveTo(xx - wd * 0.16 * k, y);
        c.quadraticCurveTo(xx - wd * 0.18 * k, y - h * 0.5, xx + sw, y - h);
        c.quadraticCurveTo(xx + wd * 0.18 * k, y - h * 0.5, xx + wd * 0.16 * k, y);
      }
      c.fill();
    }
  }
  // puffy inflatable raptor (original design), built of tubes with seams
  function tube(c, O, P, r0, r1, seams) {
    const { ok, ink } = O,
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
        fill(c, O.acc, Q, 0.3);
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 0.4);
        c.save();
        c.clip(Q);
        c.beginPath();
        for (let k = 0; k < n; k++) {
          const [x, y, nx, ny, r] = L[k];
          for (let j = 1; j < 6; j++) {
            const t = (j / 6) * 0.55;
            seg(
              c,
              x - nx * r * 2 * t,
              y - ny * r * 2 * t,
              x - nx * r * 2 * t + ny * r * 0.3,
              y - ny * r * 2 * t - nx * r * 0.3,
              ok,
              0,
              3,
            );
          }
        }
        c.stroke();
        c.restore();
        c.lineWidth = LW(O, 0.9);
        c.stroke(Q);
        if (seams) {
          c.lineWidth = LW(O, 0.45);
          c.beginPath();
          trace(
            c,
            n - 1,
            (t) => {
              const k = Math.round(t * (n - 1)),
                [x, y, nx, ny, r] = L[k];
              return [x - nx * r * 0.6, y - ny * r * 0.6];
            },
            ok,
            0,
          );
          c.stroke();
        }
      },
    };
  }
  function raptor(c, O, x, gy, s, inf, p) {
    const k = 0.4 + 0.6 * inf,
      X = (u, v) => [x + u * s, gy - v * s],
      sw = Math.sin(p * 1.7) * 0.025 * inf;
    const parts = [
      tube(
        c,
        O,
        [X(-0.08, 0.44), X(-0.3, 0.4), X(-0.52, 0.3), X(-0.7, 0.17), X(-0.82, 0.08)],
        s * 0.12 * k,
        s * 0.025 * k,
        1,
      ),
      tube(c, O, [X(-0.02, 0.36), X(-0.04, 0.18), X(0.0, 0.03)], s * 0.065 * k, s * 0.05 * k, 0),
      tube(c, O, [X(-0.12, 0.44), X(0.04, 0.5), X(0.16, 0.55)], s * 0.17 * k, s * 0.14 * k, 1),
      tube(c, O, [X(0.12, 0.36), X(0.15, 0.18), X(0.13, 0.03)], s * 0.07 * k, s * 0.055 * k, 0),
      tube(c, O, [X(0.18, 0.58), X(0.25 + sw, 0.72), X(0.28 + sw, 0.85)], s * 0.08 * k, s * 0.065 * k, 1),
    ];
    for (const q of parts) q.draw();
    // feet
    ST(c, O.ink, LW(O, 0.9), () => {
      for (const fx of [0, 0.13]) {
        const [a0, b0] = X(fx, 0.0);
        pl(
          c,
          [
            [a0 - s * 0.06, b0],
            [a0 + s * 0.09, b0],
            [a0 + s * 0.11, b0 - s * 0.02],
          ],
          O.ok,
          3,
        );
      }
    });
    // head: skull + long snout, puffy round teeth, eye
    const hx = x + (0.34 + sw) * s,
      hy = gy - 0.9 * s,
      Hd = new Path2D();
    Hd.ellipse(hx, hy, s * 0.12 * k, s * 0.075 * k, -0.15, 0, TAU);
    const Sn = new Path2D();
    Sn.ellipse(hx + s * 0.13 * k, hy + s * 0.025 * k, s * 0.12 * k, s * 0.05 * k, 0.05, 0, TAU);
    for (const P of [Hd, Sn]) {
      ko(c, P, O);
      fill(c, O.acc, P, 0.3);
    }
    ST(c, O.ink, LW(O, 0.9), () => {
      ell(c, hx, hy, s * 0.12 * k, s * 0.075 * k, O.ok, PI * 0.55, TAU + 0.2, -0.15);
      ell(c, hx + s * 0.13 * k, hy + s * 0.025 * k, s * 0.12 * k, s * 0.05 * k, O.ok, -PI * 0.75, PI * 0.8, 0.05);
    });
    ST(c, O.ink, LW(O, 0.6), () =>
      seg(c, hx - s * 0.03 * k, hy + s * 0.045 * k, hx + s * 0.24 * k, hy + s * 0.04 * k, O.ok, 0, 3),
    );
    c.strokeStyle = O.ink;
    c.lineWidth = LW(O, 0.4);
    for (let j = 0; j < 6; j++) {
      const tx = hx + (0.0 + j * 0.04) * s * k,
        ty = hy + s * 0.045 * k;
      if (!O.ok(tx, ty, s * 0.02)) continue;
      c.fillStyle = O.paper || O.halo;
      c.beginPath();
      c.arc(tx, ty, s * 0.012 * k, 0, PI);
      c.fill();
      c.stroke();
    }
    if (O.ok(hx, hy, s * 0.03)) {
      c.fillStyle = O.ink;
      c.beginPath();
      c.arc(hx + s * 0.02 * k, hy - s * 0.03 * k, s * 0.014 * k, 0, TAU);
      c.fill();
    }
    ST(c, O.ink, s * 0.024 * k, () => {
      c.moveTo(x + 0.22 * s, gy - 0.52 * s);
      c.lineTo(x + 0.3 * s, gy - 0.47 * s);
      c.lineTo(x + 0.32 * s, gy - 0.5 * s);
    });
    ST(c, O.ink2, LW(O, 0.5), () => {
      seg(c, x + 0.22 * s, gy - 0.8 * s, x + 0.6 * s, gy, O.ok, 0, 4);
      seg(c, x - 0.4 * s, gy - 0.36 * s, x - 0.68 * s, gy, O.ok, 0, 4);
    });
  }
  function pyre(c, O) {
    const { S, p, a, cy, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const gy = bot - U * 0.1,
      wy = gy - U * 0.62,
      mh = U * 0.07,
      mw = U * 0.05;
    const ig = sm(a * 1.7 - 0.2),
      rs = Math.min(U * 1.95, (gy - top) * 0.98, W * 0.55);
    if (ig > 0.02) raptor(c, O, xa + W * 0.68 - dp * U * 0.04, gy - U * 0.0, rs * (0.55 + 0.45 * ig), ig, p);
    const Wp = new Path2D();
    Wp.rect(xa - U * 0.2, wy + mh, W + U * 0.4, gy - wy - mh);
    ko(c, Wp, O);
    ST(c, ink, LW(O), () => {
      crenels(c, xa - U * 0.2, xb + U * 0.2, wy, mh, mw, ok);
      seg(c, xa - U * 0.2, gy, xb, gy, ok, 0, 4);
    });
    ST(c, ink2, LW(O, 0.4), () => {
      const ch = U * 0.065;
      for (let y = wy + mh + ch, r = 0; y < gy; y += ch, r++) {
        seg(c, xa - U * 0.2, y, xb, y, ok, 0, 5);
        for (let x = xa - U * 0.2 + (r % 2 ? ch : ch * 2.1); x < xb; x += ch * 2.2)
          seg(c, x, y, x, y - ch, ok, 0, 4);
      }
    });
    const bg = sm(a * 2 - 0.3);
    if (bg > 0.02)
      for (const u of [0.06, 0.46, 0.92]) {
        const bw = U * 0.2,
          bh = (gy - wy) * 0.72 * bg;
        pennant(c, O, xa + W * u - bw / 2, wy + mh * 1.3, bw, bh, p * 2 + u * 5, acc);
      }
    ST(c, ink, LW(O, 0.6), () => {
      trace(c, 60, (t) => [xa - U * 0.2 + t * (W + U * 0.2), gy + U * 0.04 + Math.sin(t * 9) * U * 0.015], ok, 0);
    });
    // the stake on its pyre, fire catching as the entry settles
    const sx = xa + W * 0.28 - dp * U * 0.08,
      sy = gy + U * 0.02,
      pr = U * 0.28,
      fg = sm(a * 2 - 0.5);
    const Py = poly([
      [sx - pr, sy],
      [sx - pr * 0.55, sy - U * 0.13],
      [sx + pr * 0.55, sy - U * 0.13],
      [sx + pr, sy],
    ]);
    ko(c, Py, O);
    ST(c, ink, LW(O, 1.8), () => seg(c, sx, sy - U * 0.05, sx, sy - U * 0.66, ok, 0, 3));
    ST(c, ink2, LW(O, 0.6), () => {
      for (let k = 0; k < 4; k++) {
        const y = sy - U * (0.32 + k * 0.045);
        ell(c, sx, y, U * 0.03, U * 0.01, ok);
      }
    });
    if (fg > 0.02) {
      flames(c, O, sx, sy - U * 0.08, pr * 1.15 * fg, U * 0.42 * fg, 0);
      ST(c, ink2, LW(O, 0.5), () => {
        for (let j = 0; j < 3; j++)
          trace(
            c,
            24,
            (t) => [
              sx + (j - 1) * U * 0.05 + Math.sin(t * 5 + p * 2 + j) * U * 0.04 * t,
              sy - U * 0.5 * fg - t * U * 0.7,
            ],
            ok,
            0,
          );
      });
    }
    ST(c, ink, LW(O, 0.7), () => {
      for (let k = 0; k < 24; k++) {
        const u = (R(k, 400) - 0.5) * 1.8,
          v = R(k, 401),
          y = sy - v * U * 0.12,
          hw = pr * (1 - v * 0.5),
          an = (R(k, 402) - 0.5) * 0.9,
          L = U * (0.12 + 0.08 * R(k, 403)),
          x = sx + u * hw * 0.55;
        seg(
          c,
          x - Math.cos(an) * L,
          y - Math.sin(an) * L * 0.4,
          x + Math.cos(an) * L,
          y + Math.sin(an) * L * 0.4,
          ok,
          0,
          3,
        );
      }
    });
    snow(c, O, xa - U * 0.1, xb, top, gy, 90, 410);
  }

  /* ===================== THE BROCCOLI TREE ===================== */
  // a lone broccoli-shaped tree: stalks fanning from a short trunk to floret clusters that make one dome
  function broc(c, O, tx, gy, s, mode, seed) {
    // mode: 0 full, 1 blossom, 2 autumn, 3 winter bare, 4 night silhouette
    const { ok, ink, acc, acc2 } = O,
      crY = gy - s * 1.05,
      stalks = [
        [-0.6, -0.05],
        [-0.35, -0.32],
        [-0.1, -0.44],
        [0.15, -0.42],
        [0.4, -0.3],
        [0.62, -0.06],
      ];
    const tips = stalks.map(([u, v]) => [tx + u * s * 0.85, crY + v * s * 0.6]);
    ST(c, ink, LW(O, mode == 3 ? 0.8 : 1), () => {
      for (const s2 of [-1, 1])
        trace(
          c,
          8,
          (t) => [tx + s2 * s * (0.07 - 0.02 * t) + s2 * s * 0.04 * (1 - t) ** 4, gy - s * 0.32 * t],
          ok,
          0,
        );
      for (const [x, y] of tips)
        for (const o of [-1, 1])
          trace(
            c,
            10,
            (t) => {
              const bx = tx + (x - tx) * 0.15 + o * s * 0.012;
              return [
                bx + (x - bx) * t * t * 0.8 + (x - bx) * t * 0.2 + o * s * 0.012 * (1 - t),
                gy - s * 0.3 - (gy - s * 0.3 - y) * t,
              ];
            },
            ok,
            0,
          );
    });
    if (mode == 3) {
      ST(c, ink, LW(O, 0.45), () => {
        for (let k = 0; k < tips.length; k++) {
          const [x, y] = tips[k];
          for (let j = 0; j < 5; j++) {
            const an = -PI / 2 + (j - 2) * 0.45 + ((x - tx) / s) * 0.6,
              L = s * (0.18 + 0.1 * R(j + k * 5, seed));
            trace(c, 6, (t) => [x + Math.cos(an) * L * t, y + Math.sin(an) * L * t], ok, 0);
            const mx = x + Math.cos(an) * L * 0.6,
              my = y + Math.sin(an) * L * 0.6;
            seg(c, mx, my, mx + Math.cos(an - 0.5) * L * 0.35, my + Math.sin(an - 0.5) * L * 0.35, ok, 0, 3);
            seg(c, mx, my, mx + Math.cos(an + 0.5) * L * 0.3, my + Math.sin(an + 0.5) * L * 0.3, ok, 0, 3);
          }
        }
      });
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
      [tx, crY - s * 0.55, s * 0.27],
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
        P.quadraticCurveTo(mx + (dx / d) * r * 0.22, my + (dy / d) * r * 0.22, a1, b1);
      }
      P.quadraticCurveTo(x, y + r * 0.6, pts[0][0], pts[0][1]);
      P.closePath();
      if (mode == 4) {
        fill(c, ink, P, 0.9);
        continue;
      }
      ko(c, P, O);
      if (mode == 2) fill(c, acc2, P, 0.45);
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.85);
      c.stroke(P);
      c.lineWidth = LW(O, 0.4);
      c.beginPath();
      for (let j = 0; j < 14; j++) {
        const u = R(j + k * 17, seed + 2) * 2 - 1,
          v = R(j + k * 17, seed + 3) * 2 - 1;
        if (u * u + v * v > 0.8) continue;
        if (R(j + k * 7, seed + 4) > 0.35 + (0.5 * (u + v + 1)) / 2) continue;
        const px = x + u * r * 0.85,
          py = y + v * r * 0.6,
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
      if (mode == 1) {
        c.fillStyle = acc;
        c.beginPath();
        for (let j = 0; j < 9; j++) {
          const u = R(j + k * 11, seed + 6) * 2 - 1,
            v = R(j + k * 11, seed + 7) * 2 - 1;
          if (u * u + v * v > 0.85) continue;
          const px = x + u * r * 0.8,
            py = y + v * r * 0.55,
            rr = r * 0.08;
          if (!ok(px, py, rr)) continue;
          c.moveTo(px + rr, py);
          c.arc(px, py, rr, 0, TAU);
        }
        c.fill();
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
    ST(c, O.ink2, LW(O, 0.45), () => {
      for (let k = 0; k < n; k++) {
        const v = R(k, seed),
          y = y0 + v * (y1 - y0),
          x = x0 + R(k, seed + 1) * (x1 - x0) + Math.sin(p * 2 + k) * 6 * O.sc,
          l = (x1 - x0) * (0.03 + 0.07 * R(k, seed + 2)) * (0.4 + 0.6 * v);
        seg(c, x, y, Math.min(x1, x + l), y, ok, 0, 4);
      }
    });
  }
  function stumpAt(c, O, x, gy, rw, rings) {
    const { ok, ink } = O,
      rh = rw * 0.32,
      sh = rw * 0.7,
      B = new Path2D();
    B.moveTo(x - rw * 1.25, gy);
    B.quadraticCurveTo(x - rw * 1.02, gy - sh * 0.5, x - rw, gy - sh);
    B.ellipse(x, gy - sh, rw, rh, 0, PI, 0, true);
    B.quadraticCurveTo(x + rw * 1.02, gy - sh * 0.5, x + rw * 1.25, gy);
    B.closePath();
    ko(c, B, O);
    const T = new Path2D();
    T.ellipse(x, gy - sh, rw, rh, 0, 0, TAU);
    ko(c, T, O);
    ST(c, ink, LW(O, 1), () => {
      trace(c, 10, (t) => [x - rw - rw * 0.25 * t * t, gy - sh + sh * t], ok, 0);
      trace(c, 10, (t) => [x + rw + rw * 0.25 * t * t, gy - sh + sh * t], ok, 0);
      ell(c, x, gy - sh, rw, rh, ok);
    });
    ST(c, ink, LW(O, 0.45), () => {
      for (let k = 0; k < 12; k++) {
        const u = -1 + (2 * (k + 0.5)) / 12,
          xx = x + u * rw,
          y0 = gy - sh + rh * Math.sqrt(1 - u * u);
        trace(c, 6, (t) => [xx + u * rw * 0.25 * t * t, y0 + (gy - y0) * t], ok, 0);
      }
      for (let k = 1; k <= rings; k++) {
        const f = 1 - k / (rings + 1);
        ell(c, x + rw * 0.1 * (1 - f), gy - sh, rw * 0.92 * f, rh * 0.92 * f, ok);
      }
    });
    return gy - sh;
  }
  function feed(c, O) {
    const { S, p, a, cy, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const gap = Math.max(6, U * 0.06),
      s = Math.min((W - gap * 2) / 3.05, (cy - S * 0.32 - top) * 0.98, (bot - cy - S * 0.3) * 0.98, U * 0.8),
      gx = xb - 3 * s - 2 * gap;
    const rowsY = [cy - S * 0.32 - s, cy + S * 0.3];
    for (let k = 0; k < 6; k++) {
      const col = k % 3,
        row = (k / 3) | 0,
        g = sm(a * 2.4 - k * 0.22);
      if (g < 0.02) continue;
      const x0 = gx + col * (s + gap),
        y0 = rowsY[row] + (row ? 1 : -1) * dp * U * 0.05 * (col + 1) * 0.3 + (1 - g) * s * 0.1,
        x1 = x0 + s,
        y1 = y0 + s,
        hy = y0 + s * 0.62,
        tx = x0 + s * 0.42,
        gyy = hy + s * 0.12;
      c.globalAlpha = g;
      const Fr = poly([
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ]);
      ko(c, Fr, O);
      c.save();
      c.clip(Fr);
      if (k == 4) fill(c, ink, Fr, 0.12);
      ST(c, ink2, LW(O, 0.5), () =>
        trace(c, 20, (t) => [x0 + s * t, hy - s * 0.06 - s * 0.03 * Math.sin(t * 5 + 1)], ok, 0),
      );
      ST(c, ink, LW(O, 0.6), () => seg(c, x0, hy, x1, hy, ok, 0, 4));
      lakeLines(c, O, x0, x1, hy + s * 0.03, y1 - s * 0.05, 8, 450 + k);
      const Bk = poly([
        [x0, y1],
        [x0, gyy + s * 0.02],
        ...Array.from({ length: 9 }, (_, j) => [x0 + (s * j) / 8, gyy - s * 0.04 * Math.sin((j / 8) * PI)]),
        [x1, gyy + s * 0.02],
        [x1, y1],
      ]);
      ko(c, Bk, O);
      ST(c, ink, LW(O, 0.6), () => trace(c, 16, (t) => [x0 + t * s, gyy - s * 0.04 * Math.sin(t * PI)], ok, 0));
      const ts = s * 0.38;
      if (k == 5) {
        stumpAt(c, O, tx, gyy, s * 0.07, 4);
        c.setLineDash([2 * sc, 3 * sc]);
        ST(c, ink2, LW(O, 0.5), () => domeArcs(c, O, tx, gyy, ts));
        c.setLineDash([]);
        c.fillStyle = acc2;
        c.beginPath();
        for (let j = 0; j < 12; j++) {
          const x = tx + (R(j, 470) - 0.5) * s * 0.3,
            y = gyy + R(j, 471) * s * 0.03;
          c.moveTo(x + 1.2 * sc, y);
          c.arc(x, y, 1.2 * sc, 0, TAU);
        }
        c.fill();
      } else broc(c, O, tx, gyy, ts, [1, 0, 2, 3, 4][k], 460 + k * 9);
      if (k == 1) {
        const sx = x0 + s * 0.85,
          sy = y0 + s * 0.17;
        ST(c, acc, LW(O, 0.6), () => {
          ell(c, sx, sy, s * 0.05, s * 0.05, ok);
          for (let j = 0; j < 10; j++) {
            const an = (j / 10) * TAU;
            seg(
              c,
              sx + Math.cos(an) * s * 0.07,
              sy + Math.sin(an) * s * 0.07,
              sx + Math.cos(an) * s * 0.1,
              sy + Math.sin(an) * s * 0.1,
              ok,
              0,
              2,
            );
          }
        });
        for (let j = 0; j < 3; j++) figure(c, O, tx - s * 0.12 + j * s * 0.1, gyy - s * 0.01, s * 0.014, ink);
      }
      if (k == 2) {
        c.fillStyle = acc2;
        c.beginPath();
        for (let j = 0; j < 10; j++) {
          const f = (R(j, 480) + dp * 0.6 + 5) % 1,
            x = tx + (R(j, 481) - 0.5) * s * 0.6,
            y = y0 + s * 0.3 + f * s * 0.45,
            r = s * 0.012;
          c.moveTo(x + r * 1.6, y);
          c.ellipse(x, y, r * 1.6, r * 0.7, f * 7, 0, TAU);
        }
        c.fill();
      }
      if (k == 3) {
        c.fillStyle = O.halo;
        c.strokeStyle = ink2;
        c.lineWidth = LW(O, 0.3);
        c.beginPath();
        for (let j = 0; j < 22; j++) {
          const f = (R(j, 490) + p * 0.4 + 5) % 1,
            x = x0 + R(j, 491) * s,
            y = y0 + f * s,
            r = (0.8 + R(j, 492)) * sc;
          c.moveTo(x + r, y);
          c.arc(x, y, r, 0, TAU);
        }
        c.fill();
        c.stroke();
        ST(c, ink, LW(O, 1.3), () =>
          trace(c, 16, (t) => [x0 + t * s, gyy - 1.5 * sc - s * 0.04 * Math.sin(t * PI)], ok, 0),
        );
      }
      if (k == 4) {
        const mx = x0 + s * 0.8,
          my = y0 + s * 0.2;
        if (ok(mx, my, s * 0.06)) {
          c.fillStyle = acc;
          c.beginPath();
          c.arc(mx, my, s * 0.055, 0, TAU);
          c.fill();
        }
        c.fillStyle = ink2;
        c.beginPath();
        for (let j = 0; j < 10; j++) {
          const x = x0 + R(j, 495) * s,
            y = y0 + R(j, 496) * s * 0.4,
            r = 0.9 * sc;
          c.moveTo(x + r, y);
          c.arc(x, y, r, 0, TAU);
        }
        c.fill();
      }
      c.restore();
      ST(c, ink, LW(O, 0.9), () =>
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
      ST(c, ink2, LW(O, 0.4), () =>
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
      c.globalAlpha = 1;
    }
  }

  /* ===================== JOHN GREEN, NOBLE LECTURE "HOW THE WORLD ENDS" ===================== */
  function arched(c, O, x, y, wd, ht, lit, panes = 1) {
    // arched window, x centre, y sill
    const { ok, ink, acc } = O,
      P = new Path2D();
    P.moveTo(x - wd / 2, y);
    P.lineTo(x - wd / 2, y - ht + wd / 2);
    P.arc(x, y - ht + wd / 2, wd / 2, PI, 0);
    P.lineTo(x + wd / 2, y);
    P.closePath();
    if (lit && ok(x, y - ht / 2, wd * 0.4)) fill(c, acc, P, lit);
    ST(c, ink, LW(O, 0.6), () => {
      pl(
        c,
        [
          [x - wd / 2, y],
          [x - wd / 2, y - ht + wd / 2],
        ],
        ok,
        3,
      );
      ell(c, x, y - ht + wd / 2, wd / 2, wd / 2, ok, PI, TAU);
      pl(
        c,
        [
          [x + wd / 2, y - ht + wd / 2],
          [x + wd / 2, y],
          [x - wd / 2, y],
        ],
        ok,
        3,
      );
    });
    if (panes)
      ST(c, ink, LW(O, 0.35), () => {
        seg(c, x, y, x, y - ht + wd * 0.05, ok, 0, 3);
        for (let k = 1; k < 4; k++) {
          const yy = y - ((ht - wd / 2) * k) / 4;
          seg(c, x - wd / 2, yy, x + wd / 2, yy, ok, 0, 3);
        }
      });
  }
  function steeple(c, O) {
    const { S, p, a, cy, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const gy = bot - U * 0.04,
      u = Math.min(U, (gy - top) / 2.35, W * 0.42),
      cx = xa + W * 0.56 - dp * U * 0.04;
    const eg = sm(a * 1.5);
    for (const [ox, hh, sd] of [
      [-1.05, 1.05, 600],
      [1.08, 0.95, 610],
      [-1.5, 0.8, 620],
    ]) {
      const ex = cx + ox * u,
        ey = gy - hh * u;
      if (ex < xa - u * 0.1 || ex > xb) continue;
      c.globalAlpha = eg;
      ST(c, ink2, LW(O, 0.8), () => {
        seg(c, ex, gy, ex, ey + u * 0.25, ok, 0, 4);
        for (const s of [-1, 1]) trace(c, 8, (t) => [ex + s * u * 0.2 * t, ey + u * 0.25 - u * 0.25 * t], ok, 0);
      });
      ST(c, ink2, LW(O, 0.5), () => {
        for (let k = 0; k < 26; k++) {
          const an = PI + R(k, sd) * PI,
            rr = u * (0.18 + 0.12 * R(k, sd + 1)),
            x = ex + Math.cos(an) * u * 0.3 * R(k, sd + 2) * 1.3,
            y = ey + Math.sin(an) * u * 0.2 * R(k, sd + 3);
          ell(c, x, y, rr * 0.4, rr * 0.3, ok, PI * 0.9, TAU + 0.2);
        }
      });
      c.globalAlpha = 1;
    }
    // nave: red brick with tall arched windows, lit for the evening lecture
    const nw = u * 0.62,
      nh = u * 0.42,
      ny = gy - nh,
      B = poly([
        [cx - nw, gy],
        [cx - nw, ny],
        [cx + nw, ny],
        [cx + nw, gy],
      ]);
    ko(c, B, O);
    c.strokeStyle = ink2;
    c.lineWidth = LW(O, 0.3);
    c.save();
    c.clip(B);
    c.beginPath();
    for (let y = gy - 2; y > ny; y -= 2.6 * sc) seg(c, cx - nw, y, cx + nw, y, ok, 0, 6);
    c.stroke();
    c.restore();
    ST(c, ink, LW(O), () => {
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
      seg(c, cx - nw - u * 0.03, ny, cx + nw + u * 0.03, ny, ok, 0, 4);
      seg(c, cx - nw - u * 0.03, ny - u * 0.025, cx + nw + u * 0.03, ny - u * 0.025, ok, 0, 4);
    });
    const lit = 0.35 + 0.25 * sm(a * 2 - 0.5);
    for (const s of [-1, 1])
      for (let k = 0; k < 2; k++) {
        const x = cx + s * (u * 0.36 + k * u * 0.15);
        arched(c, O, x, gy - u * 0.08, u * 0.085, u * 0.24, lit);
      }
    // Doric portico with pediment and steps
    const pw = u * 0.26,
      ph = u * 0.36,
      py = gy - u * 0.04;
    ST(c, ink, LW(O), () => {
      for (let k = 0; k < 3; k++) {
        const y = gy - k * u * 0.014;
        seg(c, cx - pw - u * 0.05 + k * u * 0.01, y, cx + pw + u * 0.05 - k * u * 0.01, y, ok, 0, 3);
      }
    });
    const Ped = [
      [cx - pw - u * 0.03, py - ph],
      [cx, py - ph - u * 0.13],
      [cx + pw + u * 0.03, py - ph],
    ];
    ko(c, poly([[cx - pw - u * 0.03, py - ph + u * 0.04], ...Ped, [cx + pw + u * 0.03, py - ph + u * 0.04]]), O);
    for (let k = 0; k < 4; k++) {
      const x = cx - pw + u * 0.02 + (k * (pw * 2 - u * 0.04)) / 3,
        cw = u * 0.024,
        C = poly([
          [x - cw, py],
          [x - cw * 0.85, py - ph + u * 0.04],
          [x + cw * 0.85, py - ph + u * 0.04],
          [x + cw, py],
        ]);
      ko(c, C, O);
      ST(c, ink, LW(O, 0.7), () => {
        seg(c, x - cw, py, x - cw * 0.85, py - ph + u * 0.04, ok, 0, 3);
        seg(c, x + cw, py, x + cw * 0.85, py - ph + u * 0.04, ok, 0, 3);
        seg(c, x - cw * 1.3, py - ph + u * 0.055, x + cw * 1.3, py - ph + u * 0.055, ok, 0, 3);
      });
      ST(c, ink2, LW(O, 0.35), () => {
        for (const f of [-0.4, 0, 0.4]) seg(c, x + f * cw, py, x + f * cw * 0.85, py - ph + u * 0.06, ok, 0, 3);
      });
    }
    ST(c, ink, LW(O, 0.9), () => {
      pl(c, [...Ped, Ped[0]], ok, 3);
      pl(
        c,
        [
          [cx - pw - u * 0.03, py - ph],
          [cx - pw - u * 0.03, py - ph + u * 0.04],
          [cx + pw + u * 0.03, py - ph + u * 0.04],
          [cx + pw + u * 0.03, py - ph],
        ],
        ok,
        3,
      );
      ell(c, cx, py - ph - u * 0.045, u * 0.022, u * 0.022, ok);
    });
    if (ok(cx, py - ph * 0.4, u * 0.05)) {
      c.fillStyle = acc;
      c.globalAlpha = 0.6;
      c.fillRect(cx - u * 0.04, py - ph * 0.62, u * 0.08, ph * 0.6);
      c.globalAlpha = 1;
    }
    // the tower stage by stage, after the Old North Church: brick, white belfry with the bell, two lanterns, the tall thin spire
    const st = [
      [u * 0.3, u * 0.32, 0],
      [u * 0.25, u * 0.28, 1],
      [u * 0.2, u * 0.2, 2],
      [u * 0.13, u * 0.13, 2],
    ];
    let y = ny - u * 0.06;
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
      c.globalAlpha = g;
      const Bx = poly([
        [cx - hw, y0],
        [cx - hw, y1],
        [cx + hw, y1],
        [cx + hw, y0],
      ]);
      ko(c, Bx, O);
      if (kind == 0) {
        c.strokeStyle = ink2;
        c.lineWidth = LW(O, 0.3);
        c.save();
        c.clip(Bx);
        c.beginPath();
        for (let yy = y0 - 2; yy > y1; yy -= 2.6 * sc) seg(c, cx - hw, yy, cx + hw, yy, ok, 0, 6);
        c.stroke();
        c.restore();
        ST(c, ink, LW(O, 0.7), () => ell(c, cx, y0 - sh * 0.55, sw * 0.16, sw * 0.16, ok));
      }
      if (kind == 1) {
        arched(c, O, cx, y0 - sh * 0.12, sw * 0.42, sh * 0.72, 0, 0);
        const bx = cx,
          by = y0 - sh * 0.42,
          Bl = new Path2D();
        Bl.moveTo(bx - sw * 0.1, by + sw * 0.08);
        Bl.quadraticCurveTo(bx - sw * 0.09, by - sw * 0.12, bx, by - sw * 0.13);
        Bl.quadraticCurveTo(bx + sw * 0.09, by - sw * 0.12, bx + sw * 0.1, by + sw * 0.08);
        Bl.closePath();
        if (ok(bx, by, sw * 0.1)) {
          fill(c, acc, Bl);
          c.strokeStyle = ink;
          c.lineWidth = LW(O, 0.6);
          c.stroke(Bl);
        }
        for (const s of [-1, 1]) {
          const ux = cx + s * hw;
          ST(c, ink, LW(O, 0.6), () => {
            ell(c, ux, y1 - u * 0.03, u * 0.015, u * 0.022, ok);
            seg(c, ux - u * 0.015, y1, ux + u * 0.015, y1, ok, 0, 2);
          });
        }
      }
      if (kind == 2) {
        for (const f of [-0.26, 0.26]) arched(c, O, cx + f * sw, y0 - sh * 0.15, sw * 0.2, sh * 0.6, 0, 0);
      }
      ST(c, ink, LW(O, 0.9), () => {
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
        seg(c, cx - hw - u * 0.02, y1, cx + hw + u * 0.02, y1, ok, 0, 3);
        seg(c, cx - hw - u * 0.01, y0, cx + hw + u * 0.01, y0, ok, 0, 3);
      });
      ST(c, ink, LW(O, 0.35), () => {
        for (let yy = y0 - 2; yy > y1; yy -= 2.8 * sc)
          seg(c, cx + hw * 0.75, yy, cx + hw, yy - hw * 0.05, ok, 0, 3);
      });
      c.globalAlpha = 1;
      y = y1 - u * 0.015;
    });
    const g = sm(grow - 4);
    if (g > 0.01) {
      const sh = Math.max(0, Math.min(u * 0.85, y - top - u * 0.12)) * g,
        hw = u * 0.055;
      c.globalAlpha = g;
      ko(
        c,
        poly([
          [cx - hw, y],
          [cx, y - sh],
          [cx + hw, y],
        ]),
        O,
      );
      ST(c, ink, LW(O, 0.9), () => {
        pl(
          c,
          [
            [cx - hw, y],
            [cx, y - sh],
            [cx + hw, y],
          ],
          ok,
          3,
        );
        seg(c, cx, y - sh, cx, y - sh - u * 0.09, ok, 0, 2);
      });
      ST(c, ink, LW(O, 0.35), () => {
        for (let k = 1; k < 12; k++) {
          const t = k / 12;
          seg(c, cx + hw * 0.3 * (1 - t), y - sh * t, cx + hw * (1 - t), y - sh * t, ok, 0, 2);
        }
      });
      const vy = y - sh - u * 0.06,
        vt = Math.cos(p * 1.2);
      ST(c, ink, LW(O, 0.8), () => {
        seg(c, cx - u * 0.06 * vt, vy, cx + u * 0.06 * vt, vy, ok, 0, 2);
        ell(c, cx, vy + u * 0.025, u * 0.012, u * 0.012, ok);
      });
      if (ok(cx + u * 0.06 * vt, vy, u * 0.02)) {
        c.fillStyle = acc;
        c.beginPath();
        c.moveTo(cx + u * 0.08 * vt, vy);
        c.lineTo(cx + u * 0.05 * vt, vy - u * 0.015);
        c.lineTo(cx + u * 0.05 * vt, vy + u * 0.015);
        c.fill();
      }
      c.globalAlpha = 1;
    }
    ST(c, ink, LW(O), () => seg(c, xa - U * 0.1, gy, xb, gy, ok, 0, 4));
  }

  /* ===================== THE IMPOSSIBLE HAS HAPPENED (Colon, Petco Park, 7 May 2016) ===================== */
  function baseball(c, O, x, y, r) {
    const { ok, ink, acc } = O;
    if (!ok(x, y, r)) return;
    const B = new Path2D();
    B.arc(x, y, r, 0, TAU);
    ko(c, B, O);
    ST(c, ink, LW(O, 0.7), () => ell(c, x, y, r, r, ok));
    ST(c, acc, LW(O, 0.7), () => {
      ell(c, x - r * 1.25, y, r * 0.85, r * 0.85, ok, -0.75, 0.75);
      ell(c, x + r * 1.25, y, r * 0.85, r * 0.85, ok, PI - 0.75, PI + 0.75);
    });
  }
  function homer(c, O) {
    const { S, p, a, cy, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const hx = xa + W * 0.7 - dp * U * 0.06,
      hy = bot - U * 0.08,
      Lp = [xa + W * 0.2 - dp * U * 0.04, cy + S * 0.05],
      Rp = [xb + U * 0.1, cy + S * 0.18],
      CF = [xa + W * 0.56 - dp * U * 0.05, cy - S * 0.02];
    const lerp = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t],
      H = [hx, hy];
    const wall = (t) => {
      const u = 1 - t;
      return [
        u * u * Lp[0] + 2 * u * t * CF[0] + t * t * Rp[0],
        u * u * Lp[1] + 2 * u * t * (CF[1] - U * 0.12) + t * t * Rp[1],
      ];
    };
    // stands above the wall, with the orange section of travelling fans
    const sg = sm(a * 1.6);
    c.globalAlpha = sg;
    ST(c, ink2, LW(O, 0.45), () => {
      for (let r = 1; r < 8; r++)
        trace(
          c,
          50,
          (t) => {
            const [x, y] = wall(t);
            return [x, y - r * U * 0.045 * (1 - t * 0.3)];
          },
          ok,
          0,
        );
    });
    c.fillStyle = acc;
    c.beginPath();
    for (let k = 0; k < 70; k++) {
      const t = 0.12 + R(k, 700) * 0.22,
        rr = 1 + R(k, 701) * 6,
        [x, y] = wall(t),
        yy = y - rr * U * 0.045 * (1 - t * 0.3) + U * 0.01,
        r = 1.4 * sc;
      if (!ok(x, yy, r)) continue;
      c.moveTo(x + r, yy);
      c.arc(x, yy, r, 0, TAU);
    }
    c.fill();
    c.fillStyle = ink2;
    c.beginPath();
    for (let k = 0; k < 110; k++) {
      const t = 0.36 + R(k, 702) * 0.64,
        rr = 1 + R(k, 703) * 6,
        [x, y] = wall(t),
        yy = y - rr * U * 0.045 * (1 - t * 0.3) + U * 0.01,
        r = 1 * sc;
      if (!ok(x, yy, r)) continue;
      c.moveTo(x + r, yy);
      c.arc(x, yy, r, 0, TAU);
    }
    c.fill();
    c.globalAlpha = 1;
    // downtown towers beyond right field
    ST(c, ink2, LW(O, 0.5), () => {
      for (let k = 0; k < 6; k++) {
        const x = xa + W * (0.62 + k * 0.07),
          th = U * (0.35 + 0.4 * R(k, 710)),
          [, wy] = wall(0.6 + k * 0.06),
          yb = wy - U * 0.34;
        pl(
          c,
          [
            [x, yb],
            [x, yb - th],
            [x + U * 0.09, yb - th],
            [x + U * 0.09, yb],
          ],
          ok,
          3,
        );
        for (let yy = yb - U * 0.04; yy > yb - th; yy -= U * 0.05)
          seg(c, x + U * 0.015, yy, x + U * 0.075, yy, ok, 0, 3);
      }
    });
    ST(c, ink, LW(O), () => trace(c, 60, wall, ok, 0));
    ST(c, ink, LW(O, 0.6), () =>
      trace(
        c,
        60,
        (t) => {
          const [x, y] = wall(t);
          return [x, y + U * 0.04];
        },
        ok,
        0,
      ),
    );
    // the Western Metal Supply Co. building: four brick storeys, its corner the foul pole
    const bg = sm(a * 1.8 - 0.2),
      bw = Math.min(U * 0.62, Lp[0] - xa + U * 0.5),
      bh = U * 0.72 * bg,
      bx1 = Lp[0],
      by = Lp[1] + U * 0.04,
      bx0 = bx1 - bw,
      dep = U * 0.16;
    if (bg > 0.02) {
      const Fc = poly([
          [bx0, by],
          [bx0, by - bh],
          [bx1, by - bh],
          [bx1, by],
        ]),
        Sd = poly([
          [bx1, by],
          [bx1, by - bh],
          [bx1 + dep, by - bh - dep * 0.35],
          [bx1 + dep, by - dep * 0.35],
        ]);
      ko(c, Fc, O);
      ko(c, Sd, O);
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.3);
      c.save();
      c.clip(Fc);
      c.beginPath();
      for (let y = by - 2; y > by - bh; y -= 2.4 * sc) seg(c, bx0, y, bx1, y, ok, 0, 6);
      c.stroke();
      c.restore();
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.4);
      hatch(c, Sd, bx1, by - bh - dep, bx1 + dep, by, 2.6 * sc, 0.4, ok);
      ST(c, ink, LW(O, 0.9), () => {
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
            [bx1 + dep, by - bh - dep * 0.35],
            [bx1 + dep, by - dep * 0.35],
          ],
          ok,
          3,
        );
        seg(c, bx0 - U * 0.01, by - bh, bx1 + U * 0.01, by - bh, ok, 0, 3);
      });
      c.fillStyle = ink;
      for (let f = 0; f < 4; f++)
        for (let k = 0; k < 5; k++) {
          const wx = bx0 + (bw * (k + 0.5)) / 5,
            wy = by - (bh * (f + 0.55)) / 4.6,
            ww = bw * 0.09,
            wh = bh * 0.11;
          if (!ok(wx, wy, ww)) continue;
          c.globalAlpha = 0.55 * bg;
          c.fillRect(wx - ww / 2, wy - wh / 2, ww, wh);
        }
      c.globalAlpha = 1;
      if (bh > U * 0.4)
        txt(c, O, 'WESTERN METAL SUPPLY CO.', (bx0 + bx1) / 2, by - bh * 0.9, Math.max(5, bw * 0.058), ink);
      ST(c, acc, LW(O, 1.8), () => seg(c, bx1, by, bx1, by - bh, ok, 0, 3));
      ST(c, ink, LW(O, 0.6), () => {
        for (let f = 1; f < 4; f++) {
          const y = by - (bh * f) / 4.2;
          pl(
            c,
            [
              [bx1, y],
              [bx1 + dep * 1.4, y - dep * 0.3],
              [bx1 + dep * 1.4, y - dep * 0.3 - U * 0.035],
            ],
            ok,
            2,
          );
          seg(c, bx1, y - U * 0.035, bx1 + dep * 1.4, y - dep * 0.3 - U * 0.035, ok, 0, 2);
        }
      });
      c.fillStyle = ink;
      c.beginPath();
      for (let k = 0; k < 10; k++) {
        const x = bx0 + (bw * (k + 0.5)) / 10,
          y = by - bh - U * 0.022,
          r = U * 0.012;
        if (!ok(x, y, r)) continue;
        c.moveTo(x + r, y);
        c.arc(x, y, r, 0, TAU);
      }
      c.fill();
      ST(c, ink, LW(O, 0.5), () => seg(c, bx0, by - bh - U * 0.035, bx1, by - bh - U * 0.035, ok, 0, 3));
    }
    // the field: foul lines, infield, bases, mound, plate
    const L1 = lerp(H, Lp, 0.22),
      R1 = lerp(H, Rp, 0.24),
      B2 = [L1[0] + R1[0] - hx, L1[1] + R1[1] - hy];
    ST(c, ink, LW(O, 0.9), () => {
      pl(c, [H, Lp], ok, 4);
      pl(c, [H, lerp(H, Rp, 0.95)], ok, 4);
    });
    ST(c, ink2, LW(O, 0.6), () => {
      const A = lerp(H, Lp, 0.33),
        B = lerp(H, Rp, 0.35),
        M = [(A[0] + B[0]) / 2 - U * 0.05, Math.min(A[1], B[1]) - U * 0.18];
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
    c.fillStyle = O.paper || O.halo;
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 0.6);
    for (const [x, y] of [L1, B2, R1]) {
      if (!ok(x, y, U * 0.03)) continue;
      c.beginPath();
      c.moveTo(x - U * 0.025, y);
      c.lineTo(x, y - U * 0.012);
      c.lineTo(x + U * 0.025, y);
      c.lineTo(x, y + U * 0.012);
      c.closePath();
      c.fill();
      c.stroke();
    }
    ST(c, ink2, LW(O, 0.6), () =>
      ell(c, (L1[0] + R1[0]) / 2, (H[1] + B2[1]) / 2 + U * 0.01, U * 0.05, U * 0.018, ok),
    );
    if (ok(hx, hy, U * 0.04)) {
      c.beginPath();
      c.moveTo(hx - U * 0.03, hy - U * 0.01);
      c.lineTo(hx + U * 0.03, hy - U * 0.01);
      c.lineTo(hx + U * 0.03, hy);
      c.lineTo(hx, hy + U * 0.012);
      c.lineTo(hx - U * 0.03, hy);
      c.closePath();
      c.fill();
      c.stroke();
    }
    ST(c, ink, LW(O, 1.4), () => seg(c, hx + U * 0.06, hy + U * 0.02, hx + U * 0.25, hy - U * 0.01, ok, 0, 2));
    const [fx, fy] = wall(0.1);
    figure(c, O, fx, fy + U * 0.12, U * 0.016, ink, 1);
    // the ball's high arc, from the plate to the left-field seats just fair of the building
    const land = [Lp[0] + U * 0.12, Lp[1] - U * 0.2],
      apex = Math.max(top + U * 0.05, cy - S * 1.45),
      arc = (t) => [
        hx + (land[0] - hx) * t,
        hy + (land[1] - hy) * t - (hy - apex) * 1.15 * 4 * t * (1 - t) * (1 - 0.25 * t),
      ],
      prog = sm(a * 1.5 - 0.15) * 0.9 + 0.1 * (Math.sin((p - O.i) * 2) * 0.5 + 0.5);
    c.setLineDash([2.5 * sc, 4 * sc]);
    ST(c, acc, LW(O, 0.9), () => trace(c, 60, (t) => arc(t * prog), ok, 0));
    c.setLineDash([]);
    const [bx, byy] = arc(prog);
    baseball(c, O, bx, byy, U * 0.035);
  }

  /* ---------- register (strongest first) ---------- */
  K.register('shialabeouf', { id: 'stage', label: 'The Stage', draw: stage });

  K.register('gameofzones', { id: 'pyre', label: 'The Sacrifice', draw: pyre });

  K.register('broccolitree', { id: 'feed', label: 'The Feed', draw: feed });

  K.register('johngreen', { id: 'steeple', label: 'Memorial Church', draw: steeple });

  K.register('impossible', { id: 'homer', label: 'Down the Line', draw: homer });

})();
