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
  function woods(c, O) {
    const { S, p, a, cy, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const gy = cy + S * 0.52,
      cbx = xa + W * 0.62 - dp * U * 0.1,
      cw = U * 0.62,
      chh = U * 0.3;
    const mg = sm(a * 1.6 - 0.2),
      mx = xa + W * 0.86 - dp * U * 0.04,
      my = top + U * 0.32 + (1 - mg) * U * 0.2,
      mr = U * 0.13;
    if (mg > 0.01) {
      c.globalAlpha = mg;
      ST(c, acc, LW(O, 0.7), () => {
        for (let k = 0; k < 8; k++) ell(c, mx, my, mr * (1 - k * 0.12), mr * (1 - k * 0.12), ok);
      });
      c.globalAlpha = 1;
    }
    ST(c, ink, LW(O), () => seg(c, xa - U * 0.2, gy, xb, gy, ok, 0, 4));
    for (const [L, n, par, wid] of [
      [0, 11, 0.05, 0.025],
      [1, 7, 0.12, 0.05],
      [2, 4, 0.28, 0.09],
    ]) {
      const col = L ? ink : ink2;
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5 + (R(k, 300 + L) - 0.5) * 0.7) / n,
          x = xa + W * u - dp * U * par,
          tw = U * wid * (0.8 + 0.4 * R(k, 310 + L)),
          b = gy + L * U * 0.06;
        if (Math.abs(x - cbx) < cw * (L < 2 ? 0.85 : 0.7)) continue;
        if (Math.abs(x - mx) < mr * 1.3 && L < 2) continue;
        const g = sm(a * 1.8 - R(k, 320 + L) * 0.5 - L * 0.12),
          ty = b - (b - top + U * 0.1) * g;
        if (g < 0.02) continue;
        ST(c, col, LW(O, L ? 1 : 0.65), () => {
          for (const s of [-1, 1]) {
            trace(
              c,
              10,
              (t) => [x + s * tw * (0.5 - 0.12 * t) + s * tw * 0.35 * (1 - t) ** 6, b - (b - ty) * t],
              ok,
              0,
            );
          }
          for (let j = 0; j < 2 + L; j++) {
            const yy = b - (b - top) * (0.3 + 0.6 * R(j + k * 7, 330 + L)),
              s = R(j + k * 5, 340 + L) < 0.5 ? -1 : 1,
              bl = U * (0.1 + 0.14 * R(j, 350 + L)) * (0.6 + L * 0.3);
            if (yy < ty) continue;
            trace(c, 8, (t) => [x + s * (tw * 0.4 + bl * t), yy - bl * t * 0.5 + bl * t * t * 0.25], ok, 0);
          }
        });
        if (L) {
          const sd = x < mx ? 1 : -1;
          ST(c, ink, LW(O, 0.4), () => {
            for (let yy = b - 3; yy > ty; yy -= (L > 1 ? 3 : 4.5) * sc)
              seg(c, x + sd * tw * 0.05, yy, x + sd * tw * 0.4, yy - tw * 0.12, ok, 0, 3);
          });
        }
      }
    }
    // the cottage with a light on
    const cg = sm(a * 2 - 0.35);
    if (cg > 0.02) {
      const x0 = cbx - cw / 2,
        x1 = cbx + cw / 2,
        ry = gy - chh * cg,
        rh = U * 0.26 * cg;
      const B = poly([
        [x0, gy],
        [x0, ry],
        [cbx, ry - rh],
        [x1, ry],
        [x1, gy],
      ]);
      ko(c, B, O);
      c.globalAlpha = 0.25 * cg;
      c.fillStyle = acc;
      c.beginPath();
      c.moveTo(cbx - cw * 0.32, gy);
      c.lineTo(cbx - cw * 0.05, gy);
      c.lineTo(cbx + cw * 0.1, gy + U * 0.25);
      c.lineTo(cbx - cw * 0.6, gy + U * 0.25);
      c.fill();
      c.globalAlpha = 1;
      ST(c, ink, LW(O), () => {
        pl(
          c,
          [
            [x0, gy],
            [x0, ry],
            [x1, ry],
            [x1, gy],
          ],
          ok,
        );
        pl(
          c,
          [
            [x0 - cw * 0.1, ry + U * 0.01],
            [cbx, ry - rh],
            [x1 + cw * 0.1, ry + U * 0.01],
          ],
          ok,
        );
      });
      ST(c, ink, LW(O, 0.55), () => {
        for (let k = 1; k < 7; k++) {
          const y = ry + ((gy - ry) * k) / 7;
          seg(c, x0, y, x1, y, ok, 0, 4);
          for (const xx of [x0, x1]) ell(c, xx, y - (gy - ry) / 14, U * 0.012, (gy - ry) / 14, ok);
        }
      });
      const RF = poly([
        [x0 - cw * 0.1, ry + U * 0.01],
        [cbx, ry - rh],
        [x1 + cw * 0.1, ry + U * 0.01],
      ]);
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.45);
      hatch(c, RF, x0 - cw * 0.1, ry - rh, x1 + cw * 0.1, ry, 3.2 * sc, -0.55, ok);
      const chx = cbx + cw * 0.24;
      ST(c, ink, LW(O, 0.9), () =>
        pl(
          c,
          [
            [chx, ry - rh * 0.45],
            [chx, ry - rh * 1.05],
            [chx + cw * 0.1, ry - rh * 1.05],
            [chx + cw * 0.1, ry - rh * 0.25],
          ],
          ok,
        ),
      );
      ST(c, ink2, LW(O, 0.55), () => {
        for (let j = 0; j < 2; j++)
          trace(
            c,
            24,
            (t) => [
              chx + cw * 0.05 + Math.sin(t * 5 + p * 2 + j) * U * 0.03 * t + t * U * 0.12,
              ry - rh * 1.1 - t * U * 0.45 * cg,
            ],
            ok,
            0,
          );
      });
      const wx = cbx - cw * 0.22,
        wy = ry + (gy - ry) * 0.42,
        ws = U * 0.05;
      if (ok(wx, wy, ws)) {
        c.fillStyle = acc;
        c.fillRect(wx - ws, wy - ws * 0.85, ws * 2, ws * 1.7);
        ST(c, ink, LW(O, 0.8), () => {
          c.rect(wx - ws, wy - ws * 0.85, ws * 2, ws * 1.7);
          c.moveTo(wx, wy - ws * 0.85);
          c.lineTo(wx, wy + ws * 0.85);
          c.moveTo(wx - ws, wy);
          c.lineTo(wx + ws, wy);
        });
      }
      const dx = cbx + cw * 0.12,
        dw = cw * 0.18;
      ST(c, ink, LW(O, 0.9), () =>
        pl(
          c,
          [
            [dx, gy],
            [dx, gy - (gy - ry) * 0.72],
            [dx + dw, gy - (gy - ry) * 0.72],
            [dx + dw, gy],
          ],
          ok,
        ),
      );
      if (ok(dx + dw * 0.5, gy - (gy - ry) * 0.36, dw * 0.3)) {
        c.fillStyle = acc2;
        c.globalAlpha = 0.7;
        c.fillRect(dx + dw * 0.62, gy - (gy - ry) * 0.72, dw * 0.38, (gy - ry) * 0.72);
        c.globalAlpha = 1;
      }
      // grindstone and axe beside the cottage, sparks flying
      const gx = x1 + U * 0.17,
        gr = U * 0.075,
        gyy = gy - gr * 1.25;
      ST(c, ink, LW(O, 0.9), () => {
        ell(c, gx, gyy, gr, gr, ok);
        ell(c, gx, gyy, gr * 0.2, gr * 0.2, ok);
        pl(
          c,
          [
            [gx - gr * 0.9, gy],
            [gx, gyy],
            [gx + gr * 0.9, gy],
          ],
          ok,
        );
        seg(c, gx, gyy, gx + gr * 1.4, gyy + gr * 0.2, ok, 0, 3);
      });
      ST(c, ink, LW(O, 0.4), () => {
        for (let k = 1; k < 6; k++)
          ell(c, gx, gyy, gr * (0.2 + 0.16 * k), gr * (0.2 + 0.16 * k), ok, PI * 0.1, PI * 0.9);
      });
      const an = -2.2,
        hx = gx - gr * 0.2,
        hy = gyy - gr * 0.95;
      ST(c, ink, LW(O, 1.8), () =>
        seg(c, hx, hy, hx + Math.cos(an) * U * 0.25, hy + Math.sin(an) * U * 0.25, ok, 0, 3),
      );
      if (ok(hx, hy, U * 0.05)) {
        c.fillStyle = ink2;
        c.beginPath();
        c.moveTo(hx - U * 0.01, hy + U * 0.005);
        c.lineTo(hx + U * 0.05, hy - U * 0.045);
        c.lineTo(hx + U * 0.065, hy + U * 0.03);
        c.lineTo(hx + U * 0.02, hy + U * 0.03);
        c.closePath();
        c.fill();
      }
      ST(c, acc, LW(O, 0.7), () => {
        for (let k = 0; k < 7; k++) {
          const ph = (p * 2.5 + R(k, 360)) % 1,
            a2 = -PI * 0.85 + R(k, 361) * 0.9,
            r0 = U * 0.02 + ph * U * 0.12;
          seg(
            c,
            hx + U * 0.04 + Math.cos(a2) * r0,
            hy + Math.sin(a2) * r0,
            hx + U * 0.04 + Math.cos(a2) * (r0 + U * 0.025),
            hy + Math.sin(a2) * (r0 + U * 0.025),
            ok,
            0,
            3,
          );
        }
      });
    }
    // the path from the foreground to the door
    const P = (t) => [
      xb - U * 0.25 + (cbx + cw * 0.21 - (xb - U * 0.25)) * t + Math.sin(t * 4.5) * U * 0.18 * (1 - t),
      bot - (bot - gy) * t,
    ];
    ST(c, ink2, LW(O, 0.55), () => {
      for (const s of [-1, 1])
        trace(
          c,
          40,
          (t) => {
            const [x, y] = P(t);
            return [x + s * U * 0.1 * (1 - t * 0.8), y];
          },
          ok,
          0,
        );
    });
    const fg = sm(a * 1.6 - 0.4);
    c.fillStyle = ink;
    c.beginPath();
    for (let k = 0; k < 13; k++) {
      if (k / 13 > fg) break;
      const t = 0.04 + (k / 14) * 0.92,
        [x, y] = P(t),
        s = U * 0.022 * (1 - t * 0.6),
        off = (k % 2 ? 1 : -1) * s;
      if (!ok(x + off, y, s * 2)) continue;
      c.moveTo(x + off + s * 0.5, y);
      c.ellipse(x + off, y, s * 0.5, s * 1.1 * (0.4 + 0.6 * (1 - t)), 0.3, 0, TAU);
    }
    c.fill();
    // a dead phone in the leaves
    const phg = sm(a * 2 - 0.5);
    if (phg > 0.02) {
      const px = xa + W * 0.3,
        py = bot - U * 0.18,
        pw = U * 0.1,
        ph = U * 0.19,
        an = 0.35,
        ca = Math.cos(an),
        sa = Math.sin(an),
        T = (u, v) => [px + u * ca - v * sa, py + (u * sa + v * ca) * 0.6];
      if (ok(px, py, ph)) {
        c.globalAlpha = phg;
        const Q = [T(-pw / 2, -ph / 2), T(pw / 2, -ph / 2), T(pw / 2, ph / 2), T(-pw / 2, ph / 2)],
          B = poly(Q),
          Sc = poly([
            T(-pw * 0.4, -ph * 0.4),
            T(pw * 0.4, -ph * 0.4),
            T(pw * 0.4, ph * 0.38),
            T(-pw * 0.4, ph * 0.38),
          ]);
        c.fillStyle = ink2;
        c.beginPath();
        for (let k = 0; k < 16; k++) {
          const x = px + (R(k, 370) - 0.5) * U * 0.8,
            y = py + (R(k, 371) - 0.5) * U * 0.2,
            s = U * 0.022,
            a2 = R(k, 372) * TAU;
          if (!ok(x, y, s * 2)) continue;
          c.moveTo(x + s * 1.6, y);
          c.ellipse(x, y, s * 1.6, s * 0.6, a2 * 0.2, 0, TAU);
        }
        c.fill();
        ko(c, B, O);
        fill(c, ink, Sc, 0.85);
        ST(c, ink, LW(O, 0.9), () => pl(c, [...Q, Q[0]], ok, 3));
        ST(c, acc, LW(O, 0.8), () => {
          const Bq = [
            T(-pw * 0.2, -ph * 0.06),
            T(pw * 0.16, -ph * 0.06),
            T(pw * 0.16, ph * 0.06),
            T(-pw * 0.2, ph * 0.06),
          ];
          pl(c, [...Bq, Bq[0]], ok, 2);
          pl(
            c,
            [
              T(pw * 0.16, -ph * 0.025),
              T(pw * 0.22, -ph * 0.025),
              T(pw * 0.22, ph * 0.025),
              T(pw * 0.16, ph * 0.025),
            ],
            ok,
            2,
          );
          pl(c, [T(-pw * 0.26, ph * 0.12), T(pw * 0.28, -ph * 0.12)], ok, 2);
        });
        c.globalAlpha = 1;
      }
    }
    // an open bear trap on the path, chained to a stake
    const tg = sm(a * 2 - 0.6);
    if (tg > 0.02) {
      const [tx0, ty0] = P(0.3),
        tx = tx0 - U * 0.02,
        ty = ty0,
        rr = U * 0.14,
        ry = rr * 0.38;
      c.globalAlpha = tg;
      if (ok(tx, ty, rr)) {
        ST(c, ink, LW(O, 1.1), () => {
          ell(c, tx, ty, rr, ry, ok);
          ell(c, tx, ty, rr * 0.82, ry * 0.82, ok);
          seg(c, tx - rr * 1.6, ty, tx + rr * 1.6, ty, ok, 0, 3);
        });
        ST(c, ink, LW(O, 0.7), () => {
          for (const o of [1, 0])
            for (let k = 0; k < 18; k++) {
              const a0 = PI * (o + 0.06 + (0.88 * k) / 18),
                a1 = PI * (o + 0.06 + (0.88 * (k + 0.5)) / 18),
                a2 = PI * (o + 0.06 + (0.88 * (k + 1)) / 18);
              pl(
                c,
                [
                  [tx + Math.cos(a0) * rr * 0.82, ty + Math.sin(a0) * ry * 0.82],
                  [tx + Math.cos(a1) * rr * 0.6, ty + Math.sin(a1) * ry * 0.45],
                  [tx + Math.cos(a2) * rr * 0.82, ty + Math.sin(a2) * ry * 0.82],
                ],
                ok,
                2,
              );
            }
          ell(c, tx, ty, rr * 0.2, ry * 0.25, ok);
          for (const s of [-1, 1]) ell(c, tx + s * rr * 1.35, ty, rr * 0.25, ry * 0.35, ok);
        });
        ST(c, ink2, LW(O, 0.6), () => {
          for (let k = 0; k < 7; k++) {
            const x = tx + rr * 1.6 + k * U * 0.025,
              y = ty + Math.sin(k * 0.9) * U * 0.01 + k * U * 0.008;
            ell(c, x, y, U * 0.014, U * 0.007, ok, 0, TAU, k % 2 ? 0 : PI / 2);
          }
        });
        ST(c, ink, LW(O, 1.4), () =>
          seg(c, tx + rr * 1.6 + U * 0.19, ty + U * 0.04, tx + rr * 1.6 + U * 0.2, ty - U * 0.06, ok, 0, 3),
        );
      }
      c.globalAlpha = 1;
    }
  }
  function clap(c, O) {
    const { S, p, a, cy, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const cx = xa + W * 0.52 - dp * U * 0.06,
      ly = bot - U * 0.1,
      bw = top + U * 0.42;
    ST(c, ink2, LW(O, 0.6), () => {
      seg(c, xa, bw, xb, bw, ok, 0, 5);
      seg(c, xa, bw - U * 0.2, xb, bw - U * 0.2, ok, 0, 5);
      for (let k = 0; k <= 24; k++) {
        const x = xa + (W * k) / 24;
        seg(c, x, bw - U * 0.2, x, bw - U * 0.12, ok, 0, 4);
      }
      seg(c, xa, bw - U * 0.12, xb, bw - U * 0.12, ok, 0, 5);
    });
    for (const u of [0.12, 0.88]) {
      const dx = xa + W * u,
        dw = U * 0.12;
      ST(c, ink, LW(O, 0.7), () =>
        pl(
          c,
          [
            [dx - dw / 2, bw + U * 0.01],
            [dx - dw / 2, bw - U * 0.1],
            [dx + dw / 2, bw - U * 0.1],
            [dx + dw / 2, bw + U * 0.01],
          ],
          ok,
          3,
        ),
      );
      txt(c, O, 'EXIT', dx, bw - U * 0.115, Math.max(6, U * 0.04), acc);
    }
    const rows = 9,
      LR = 5,
      LK = 2,
      rowY = (t) => bw + U * 0.06 + (ly - U * 0.2 - bw - U * 0.06) * (t * t * 0.55 + t * 0.45),
      seatX = (t, sd, k, sw) => cx + sd * (U * 0.07 * (0.6 + t) + (k + 0.5) * sw * 1.12),
      curve = (x, t) => Math.pow(Math.abs(x - cx) / W, 2) * U * 0.5 * (0.3 + t);
    for (let r = 0; r < rows; r++) {
      const t = r / (rows - 1),
        y = rowY(t),
        sw = U * (0.045 + 0.085 * t),
        sh = sw * 1.05,
        g = sm(a * 2.2 - (1 - t) * 1.2);
      if (g < 0.02) continue;
      const half = (W * 0.5 + U * 0.1) * (0.75 + 0.25 * t),
        n = Math.floor(half / (sw * 1.12)),
        Bk = new Path2D();
      for (const sd of [-1, 1])
        for (let k = 0; k < n; k++) {
          if (r == LR && sd == -1 && k == LK) continue;
          const x = seatX(t, sd, k, sw),
            yy = y + curve(x, t) - (1 - g) * U * 0.05;
          if (x < xa - U * 0.1 || x > xb + U * 0.05) continue;
          if (!ok(x, yy - sh * 0.5, sw * 0.8)) continue;
          Bk.moveTo(x - sw * 0.45, yy);
          Bk.lineTo(x - sw * 0.45, yy - sh * 0.6);
          Bk.quadraticCurveTo(x - sw * 0.45, yy - sh, x, yy - sh);
          Bk.quadraticCurveTo(x + sw * 0.45, yy - sh, x + sw * 0.45, yy - sh * 0.6);
          Bk.lineTo(x + sw * 0.45, yy);
          Bk.closePath();
        }
      c.globalAlpha = g;
      ko(c, Bk, O);
      fill(c, acc, Bk, 0.22);
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.5);
      c.stroke(Bk);
      c.globalAlpha = 1;
    }
    // the lone standing figure in the follow-spot, clapping
    const t = LR / (rows - 1),
      y = rowY(t),
      sw = U * (0.045 + 0.085 * t),
      fx = seatX(t, -1, LK, sw),
      fy = y + curve(fx, t),
      fg = sm(a * 2 - 0.6);
    if (fg > 0.02) {
      c.fillStyle = acc2;
      c.globalAlpha = 0.2 * fg;
      c.beginPath();
      c.moveTo(xb - U * 0.3, top);
      c.lineTo(xb - U * 0.22, top);
      c.lineTo(fx + sw * 1.6, fy + sw * 0.2);
      c.lineTo(fx - sw * 1.6, fy + sw * 0.2);
      c.fill();
      c.globalAlpha = 0.35 * fg;
      c.beginPath();
      c.ellipse(fx, fy, sw * 1.6, sw * 0.4, 0, 0, TAU);
      c.fill();
      c.globalAlpha = fg;
      const s = sw * 0.42,
        clp = Math.max(0, Math.sin(p * 14));
      figure(c, O, fx, fy - sw * 0.1, s, ink, 0);
      ST(c, ink, s * 0.5, () => {
        c.moveTo(fx - s * 0.9, fy - sw * 0.1 - s * 5.1);
        c.lineTo(fx - s * 0.25 - clp * s * 0.5, fy - sw * 0.1 - s * 4.4);
        c.moveTo(fx + s * 0.9, fy - sw * 0.1 - s * 5.1);
        c.lineTo(fx + s * 0.25 + clp * s * 0.5, fy - sw * 0.1 - s * 4.4);
      });
      ST(c, acc, LW(O, 0.8), () => {
        for (let k = 0; k < 6; k++) {
          const an = -PI / 2 + (k - 2.5) * 0.42,
            r0 = s * (1.6 + 1.6 * (1 - clp)),
            r1 = r0 + s * 1.4,
            yc = fy - sw * 0.1 - s * 4.6;
          seg(
            c,
            fx + Math.cos(an) * r0,
            yc + Math.sin(an) * r0,
            fx + Math.cos(an) * r1,
            yc + Math.sin(an) * r1,
            ok,
            0,
            2,
          );
        }
      });
      c.globalAlpha = 1;
    }
    // the stage lip with footlights; curtain legs framing the view from the stage
    ST(c, ink, LW(O), () => {
      seg(c, xa - U * 0.1, ly, xb, ly, ok, 0, 4);
      seg(c, xa - U * 0.1, ly + U * 0.04, xb, ly + U * 0.04, ok, 0, 4);
    });
    c.fillStyle = acc;
    c.beginPath();
    for (let k = 0; k < 14; k++) {
      const x = xa + (W * (k + 0.5)) / 14,
        rr = U * 0.018;
      if (!ok(x, ly, rr)) continue;
      c.moveTo(x + rr, ly);
      c.arc(x, ly, rr, PI, 0, true);
    }
    c.fill();
    for (const sd of [-1, 1]) {
      const x0 = sd < 0 ? xa - U * 0.05 : xb,
        x1 = x0 - sd * U * 0.28 * sm(a * 1.4),
        P = poly([
          [x0, top - U * 0.1],
          [x1, top - U * 0.1],
          [x1 + sd * U * 0.03, ly],
          [x0, ly],
        ]);
      ko(c, P, O);
      fill(c, acc, P, 0.16);
      ST(c, ink, LW(O, 0.5), () => {
        for (let k = 0; k <= 6; k++) {
          const xx = x0 + ((x1 - x0) * k) / 6;
          trace(
            c,
            16,
            (t) => [
              xx + Math.sin(t * 7 + k) * U * 0.008 + (sd * U * 0.03 * t * k) / 6,
              top - U * 0.1 + (ly - top + U * 0.1) * t,
            ],
            ok,
            0,
          );
        }
      });
    }
    const hg = sm(a * 2 - 0.8);
    if (hg > 0.02) {
      c.globalAlpha = hg;
      paperHead(c, O, xb - U * 0.55, ly - U * 0.13, U * 0.1, 0.6 + Math.sin(p) * 0.2, 1);
      c.globalAlpha = 1;
    }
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
  function trophy(c, O, x, y, s) {
    // ball over a net rim on a tapering vase (gold = acc)
    const { ok, ink, acc } = O;
    if (!ok(x, y - s * 0.6, s * 0.5)) return;
    const V = poly([
      [x - s * 0.09, y],
      [x + s * 0.09, y],
      [x + s * 0.22, y - s * 0.62],
      [x - s * 0.22, y - s * 0.62],
    ]);
    ko(c, V, O);
    fill(c, acc, V, 0.8);
    ST(c, ink, LW(O, 0.6), () => {
      pl(
        c,
        [
          [x - s * 0.09, y],
          [x - s * 0.22, y - s * 0.62],
          [x + s * 0.22, y - s * 0.62],
          [x + s * 0.09, y],
          [x - s * 0.09, y],
        ],
        ok,
        3,
      );
      for (let k = 1; k < 5; k++) {
        const t = k / 5;
        seg(c, x - s * (0.09 + 0.13 * t), y - s * 0.62 * t, x + s * (0.09 + 0.13 * t), y - s * 0.62 * t, ok, 0, 3);
      }
    });
    const rx = x,
      ry = y - s * 0.66;
    ST(c, ink, LW(O, 0.5), () => {
      for (let k = 0; k <= 6; k++) {
        const u = -1 + k / 3;
        seg(c, rx + u * s * 0.2, ry, rx + u * s * 0.12, ry + s * 0.14, ok, 0, 2);
      }
    });
    const by = ry - s * 0.17,
      B = new Path2D();
    B.arc(rx, by, s * 0.17, 0, TAU);
    ko(c, B, O);
    fill(c, acc, B);
    ST(c, ink, LW(O, 0.7), () => {
      ell(c, rx, by, s * 0.17, s * 0.17, ok);
      seg(c, rx - s * 0.17, by, rx + s * 0.17, by, ok, 0, 2);
      ell(c, rx, by, s * 0.06, s * 0.17, ok);
      ell(c, rx - s * 0.25, by, s * 0.15, s * 0.15, ok, -0.75, 0.75);
      ell(c, rx + s * 0.25, by, s * 0.15, s * 0.15, ok, PI - 0.75, PI + 0.75);
    });
    ST(c, acc, LW(O, 1.5), () => ell(c, rx, ry, s * 0.2, s * 0.04, ok));
  }
  function throne(c, O) {
    const { S, p, a, cy, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const gy = bot - U * 0.06,
      cx = xa + W * 0.56 - dp * U * 0.06,
      u = Math.min(U, (gy - top) / 2.25);
    const bg = sm(a * 1.6 - 0.1);
    for (const s of [-1, 1]) {
      const x = cx + s * W * 0.42;
      ST(c, ink2, LW(O, 0.8), () => {
        seg(c, x - u * 0.07, gy, x - u * 0.07, top, ok, 0, 5);
        seg(c, x + u * 0.07, gy, x + u * 0.07, top, ok, 0, 5);
      });
      ST(c, ink2, LW(O, 0.4), () => {
        for (let k = -2; k <= 2; k++) seg(c, x + k * u * 0.028, gy, x + k * u * 0.028, top, ok, 0, 5);
      });
      if (bg > 0.02) {
        const bw = u * 0.26;
        pennant(c, O, cx + s * W * 0.27 - bw / 2, top + u * 0.05, bw, (gy - top) * 0.55 * bg, p * 1.5 + s, acc);
      }
    }
    ST(c, ink, LW(O), () => {
      for (let k = 0; k < 3; k++) {
        const y = gy - k * u * 0.07,
          hw = u * (0.95 - k * 0.13);
        pl(
          c,
          [
            [cx - hw, y],
            [cx - hw, y - u * 0.07],
            [cx + hw, y - u * 0.07],
            [cx + hw, y],
          ],
          ok,
          4,
        );
      }
    });
    // throne back: a fan of swords rising blade by blade
    const sy = gy - u * 0.21,
      seat = sy - u * 0.36,
      n = 17;
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1),
        an = -PI + 0.25 + t * (PI - 0.5),
        g = sm(a * 2.2 - Math.abs(t - 0.5) * 1.4 - 0.15);
      if (g < 0.02) continue;
      const L = u * (0.95 + 0.35 * Math.cos((t - 0.5) * PI) + 0.15 * R(k, 420)) * g,
        ox = cx + Math.cos(an) * u * 0.18,
        oy = seat - u * 0.12,
        ex = ox + Math.cos(an) * L,
        ey = oy + Math.sin(an) * L,
        nx = -Math.sin(an),
        ny = Math.cos(an),
        bw = u * 0.025;
      const E = [
        [ox + nx * bw, oy + ny * bw],
        [ex + nx * bw * 0.6, ey + ny * bw * 0.6],
        [ex + Math.cos(an) * bw * 2.5, ey + Math.sin(an) * bw * 2.5],
        [ex - nx * bw * 0.6, ey - ny * bw * 0.6],
        [ox - nx * bw, oy - ny * bw],
      ];
      ko(c, poly(E), O);
      ST(c, ink, LW(O, 0.6), () => {
        pl(c, E, ok, 3);
        seg(c, ox + Math.cos(an) * L * 0.15, oy + Math.sin(an) * L * 0.15, ex, ey, ok, 0, 3);
      });
      const gx = ox + Math.cos(an) * u * 0.12,
        gyy = oy + Math.sin(an) * u * 0.12;
      ST(c, ink, LW(O, 1.1), () =>
        seg(c, gx + nx * bw * 3, gyy + ny * bw * 3, gx - nx * bw * 3, gyy - ny * bw * 3, ok, 0, 2),
      );
    }
    const SB = poly([
      [cx - u * 0.42, sy],
      [cx - u * 0.42, seat],
      [cx + u * 0.42, seat],
      [cx + u * 0.42, sy],
    ]);
    ko(c, SB, O);
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 0.45);
    hatch(c, SB, cx - u * 0.42, seat, cx + u * 0.42, sy, 3 * sc, 0.8, ok);
    ST(c, ink, LW(O), () => {
      pl(
        c,
        [
          [cx - u * 0.42, sy],
          [cx - u * 0.42, seat],
          [cx + u * 0.42, seat],
          [cx + u * 0.42, sy],
        ],
        ok,
      );
      for (const s of [-1, 1])
        pl(
          c,
          [
            [cx + s * u * 0.42, seat + u * 0.1],
            [cx + s * u * 0.52, seat - u * 0.02],
            [cx + s * u * 0.52, sy],
          ],
          ok,
        );
      seg(c, cx - u * 0.36, seat + u * 0.06, cx + u * 0.36, seat + u * 0.06, ok, 0, 3);
    });
    const tg = sm(a * 2 - 0.8);
    if (tg > 0.02) {
      c.globalAlpha = tg;
      trophy(c, O, cx, seat - u * 1.32 - (1 - tg) * u * 0.15, u * 0.5);
      c.globalAlpha = 1;
    }
    for (const s of [-1, 1]) {
      const tx = cx + s * u * 1.12,
        ty = gy - u * 0.85;
      ST(c, ink, LW(O, 1.3), () => seg(c, tx, gy - u * 0.21, tx, ty, ok, 0, 3));
      ST(c, ink, LW(O), () =>
        pl(
          c,
          [
            [tx - u * 0.05, ty],
            [tx + u * 0.05, ty],
            [tx + u * 0.025, ty + u * 0.08],
            [tx - u * 0.025, ty + u * 0.08],
            [tx - u * 0.05, ty],
          ],
          ok,
          3,
        ),
      );
      const fg = sm(a * 2 - 0.5);
      if (fg > 0.02) flames(c, O, tx, ty, u * 0.14, u * 0.2 * fg, s);
    }
  }
  function ravenGlyph(c, O, x, y, s, flap) {
    const { ok, ink } = O;
    if (!ok(x, y, s * 1.2)) return;
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(x, y, s * 0.5, s * 0.17, -0.1, 0, TAU);
    c.moveTo(x + s * 0.63, y - s * 0.08);
    c.arc(x + s * 0.5, y - s * 0.08, s * 0.13, 0, TAU);
    c.moveTo(x + s * 0.6, y - s * 0.12);
    c.lineTo(x + s * 0.86, y - s * 0.03);
    c.lineTo(x + s * 0.6, y - s * 0.01);
    c.moveTo(x - s * 0.4, y);
    c.lineTo(x - s * 0.85, y - s * 0.12);
    c.lineTo(x - s * 0.85, y + s * 0.14);
    c.closePath();
    const wy = flap * s * 0.75;
    c.moveTo(x - s * 0.12, y - s * 0.05);
    c.quadraticCurveTo(x - s * 0.1, y - wy * 0.6 - s * 0.1, x - s * 0.55, y - wy - s * 0.05);
    c.quadraticCurveTo(x - s * 0.1, y - wy * 0.3, x + s * 0.25, y - s * 0.05);
    c.fill();
    const g = c.globalAlpha;
    c.globalAlpha = g * 0.6;
    c.beginPath();
    c.moveTo(x + s * 0.05, y - s * 0.05);
    c.quadraticCurveTo(x + s * 0.1, y - wy * 0.5, x - s * 0.25, y - wy * 0.9 - s * 0.02);
    c.quadraticCurveTo(x + s * 0.1, y - wy * 0.2, x + s * 0.3, y - s * 0.04);
    c.fill();
    c.globalAlpha = g;
  }
  function raven(c, O) {
    const { S, p, a, cy, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const X = (u, v) => [xa + W * u - dp * U * 0.03, top + (bot - top) * v];
    ST(c, ink2, LW(O, 0.6), () => {
      const [a0, b0] = X(0.02, 0.02),
        [a1, b1] = X(0.99, 0.98);
      pl(
        c,
        [
          [a0, b0],
          [a1, b0],
          [a1, b1],
          [a0, b1],
          [a0, b0],
        ],
        ok,
        5,
      );
      pl(
        c,
        [
          [a0 + U * 0.03, b0 + U * 0.03],
          [a1 - U * 0.03, b0 + U * 0.03],
          [a1 - U * 0.03, b1 - U * 0.03],
          [a0 + U * 0.03, b1 - U * 0.03],
          [a0 + U * 0.03, b0 + U * 0.03],
        ],
        ok,
        5,
      );
    });
    // the Great Lakes up north; the Gulf coast down south
    const lakes = [
      [
        [0.5, 0.1],
        [0.6, 0.07],
        [0.7, 0.09],
        [0.72, 0.13],
        [0.62, 0.15],
        [0.52, 0.15],
      ],
      [
        [0.6, 0.17],
        [0.63, 0.17],
        [0.64, 0.36],
        [0.61, 0.38],
        [0.59, 0.28],
      ],
      [
        [0.67, 0.17],
        [0.72, 0.16],
        [0.76, 0.22],
        [0.74, 0.31],
        [0.68, 0.3],
        [0.66, 0.22],
      ],
      [
        [0.71, 0.36],
        [0.8, 0.31],
        [0.82, 0.33],
        [0.73, 0.39],
      ],
      [
        [0.82, 0.25],
        [0.9, 0.23],
        [0.91, 0.26],
        [0.83, 0.28],
      ],
    ];
    c.globalAlpha = sm(a * 1.6);
    for (const L of lakes) {
      const Pts = L.map(([u, v]) => X(u, v)),
        Q = poly(Pts),
        xs = Pts.map((q) => q[0]),
        ys = Pts.map((q) => q[1]);
      ko(c, Q, O);
      c.strokeStyle = ink2;
      c.lineWidth = LW(O, 0.35);
      hatch(c, Q, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), 3.6 * sc, 0, ok);
      ST(c, ink, LW(O, 0.8), () => pl(c, [...Pts, Pts[0]], ok, 3));
    }
    c.globalAlpha = 1;
    const gulf = (t) =>
      X(0.05 + t * 0.6, 0.88 + Math.sin(t * 3.2) * 0.05 - t * 0.04 + (t > 0.7 ? (t - 0.7) * 0.4 : 0));
    ST(c, ink, LW(O, 0.9), () => trace(c, 40, gulf, ok, 0));
    ST(c, ink2, LW(O, 0.4), () => {
      for (let j = 1; j < 4; j++)
        trace(
          c,
          40,
          (t) => {
            const [x, y] = gulf(t);
            return [x, y + j * U * 0.035];
          },
          ok,
          0,
        );
    });
    ST(c, ink2, LW(O, 0.5), () => {
      for (let k = 0; k < 9; k++) {
        const [x, y] = X(0.3 + R(k, 430) * 0.35, 0.4 + R(k, 431) * 0.3),
          s = U * 0.05;
        pl(
          c,
          [
            [x - s, y],
            [x, y - s * 1.1],
            [x + s, y],
          ],
          ok,
          2,
        );
        seg(c, x, y - s * 1.1, x + s * 0.3, y - s * 0.5, ok, 0, 2);
      }
      for (let k = 0; k < 12; k++) {
        const [x, y] = X(0.72 + R(k, 432) * 0.2, 0.42 + R(k, 433) * 0.22),
          s = U * 0.03;
        pl(
          c,
          [
            [x - s * 0.6, y],
            [x, y - s * 1.5],
            [x + s * 0.6, y],
          ],
          ok,
          2,
        );
        seg(c, x, y, x, y + s * 0.4, ok, 0, 2);
      }
    });
    // San Antonio: a mission facade with its curved parapet
    const [mx, my] = X(0.22, 0.76),
      ms = U * 0.26;
    if (ok(mx, my - ms * 0.4, ms * 0.5)) {
      const bz = (t) => {
        const u = 1 - t;
        return [
          u ** 3 * (mx - ms * 0.28) +
            3 * u * u * t * (mx - ms * 0.22) +
            3 * u * t * t * (mx + ms * 0.22) +
            t ** 3 * (mx + ms * 0.28),
          u ** 3 * (my - ms * 0.5) +
            3 * u * u * t * (my - ms * 0.8) +
            3 * u * t * t * (my - ms * 0.8) +
            t ** 3 * (my - ms * 0.5),
        ];
      };
      const MP = [
        [mx - ms * 0.6, my],
        [mx - ms * 0.6, my - ms * 0.5],
        [mx - ms * 0.28, my - ms * 0.5],
      ];
      for (let k = 1; k <= 16; k++) MP.push(bz(k / 16));
      MP.push([mx + ms * 0.6, my - ms * 0.5], [mx + ms * 0.6, my]);
      ko(c, poly(MP), O);
      ST(c, ink, LW(O, 0.9), () => {
        pl(c, MP, ok, 2);
        seg(c, mx - ms * 0.75, my, mx + ms * 0.75, my, ok, 0, 2);
        ell(c, mx, my - ms * 0.18, ms * 0.1, ms * 0.14, ok, PI, TAU);
        seg(c, mx - ms * 0.1, my - ms * 0.18, mx - ms * 0.1, my, ok, 0, 2);
        seg(c, mx + ms * 0.1, my - ms * 0.18, mx + ms * 0.1, my, ok, 0, 2);
        for (const s of [-1, 1]) ell(c, mx + s * ms * 0.38, my - ms * 0.3, ms * 0.04, ms * 0.06, ok);
      });
      txt(c, O, 'SAN ANTONIO', mx, my + U * 0.09, Math.max(6, U * 0.055), ink);
    }
    // Toronto: a needle tower in the snow, the North
    const [nx, ny] = X(0.84, 0.46),
      ns = Math.min(U * 0.62, (ny - top) * 0.95);
    if (ok(nx, ny - ns * 0.5, ns * 0.2)) {
      ST(c, ink, LW(O, 0.9), () => {
        pl(
          c,
          [
            [nx - ns * 0.06, ny],
            [nx - ns * 0.012, ny - ns * 0.62],
            [nx - ns * 0.008, ny - ns * 0.95],
          ],
          ok,
          2,
        );
        pl(
          c,
          [
            [nx + ns * 0.06, ny],
            [nx + ns * 0.012, ny - ns * 0.62],
            [nx + ns * 0.008, ny - ns * 0.95],
          ],
          ok,
          2,
        );
        seg(c, nx, ny - ns * 0.95, nx, ny - ns * 1.05, ok, 0, 2);
      });
      const Pd = new Path2D();
      Pd.ellipse(nx, ny - ns * 0.64, ns * 0.07, ns * 0.035, 0, 0, TAU);
      ko(c, Pd, O);
      fill(c, acc, Pd, 0.6);
      ST(c, ink, LW(O, 0.8), () => {
        ell(c, nx, ny - ns * 0.64, ns * 0.07, ns * 0.035, ok);
        ell(c, nx, ny - ns * 0.79, ns * 0.025, ns * 0.012, ok);
      });
      txt(c, O, 'TORONTO', nx, ny + U * 0.09, Math.max(6, U * 0.055), ink);
      txt(c, O, 'THE NORTH', nx, ny + U * 0.17, Math.max(5, U * 0.045), acc);
    }
    snow(c, O, X(0.7, 0)[0], xb - U * 0.05, top + U * 0.05, X(0, 0.6)[1], 40, 440);
    const [cxr, cyr] = X(0.12, 0.22),
      cr = U * 0.13;
    if (ok(cxr, cyr, cr)) {
      ST(c, ink, LW(O, 0.6), () => {
        ell(c, cxr, cyr, cr * 0.7, cr * 0.7, ok);
        for (let k = 0; k < 8; k++) {
          const an = (k * PI) / 4 - PI / 2,
            L = k % 2 ? cr * 0.55 : cr;
          pl(
            c,
            [
              [cxr + Math.cos(an + 0.2) * cr * 0.15, cyr + Math.sin(an + 0.2) * cr * 0.15],
              [cxr + Math.cos(an) * L, cyr + Math.sin(an) * L],
              [cxr + Math.cos(an - 0.2) * cr * 0.15, cyr + Math.sin(an - 0.2) * cr * 0.15],
            ],
            ok,
            2,
          );
        }
      });
      txt(c, O, 'N', cxr, cyr - cr * 1.12, Math.max(6, U * 0.05), ink);
    }
    // the trade's route drawing on, a raven carrying a sealed scroll north
    const rt = (t) => {
      const u = 1 - t,
        a0 = [mx + ms * 0.4, my - ms * 0.7],
        b0 = X(0.35, 0.28),
        c0 = X(0.62, 0.6),
        d0 = [nx - ns * 0.12, ny - ns * 0.45];
      return [
        u ** 3 * a0[0] + 3 * u * u * t * b0[0] + 3 * u * t * t * c0[0] + t ** 3 * d0[0],
        u ** 3 * a0[1] + 3 * u * u * t * b0[1] + 3 * u * t * t * c0[1] + t ** 3 * d0[1],
      ];
    };
    const prog = sm(a * 1.4 - 0.15);
    c.setLineDash([3 * sc, 4 * sc]);
    ST(c, acc, LW(O, 1), () => trace(c, 50, (t) => rt(t * prog), ok, 0));
    c.setLineDash([]);
    if (prog > 0.05) {
      const t = cl(prog * 0.94 + Math.sin(p * 0.8) * 0.03, 0, 1),
        [rx, ry] = rt(t),
        [qx, qy] = rt(Math.max(0, t - 0.03)),
        s = U * 0.24;
      c.save();
      c.translate(rx, ry);
      c.rotate(cl(Math.atan2(ry - qy, rx - qx), -0.6, 0.6) * 0.6);
      c.translate(-rx, -ry);
      ravenGlyph(c, O, rx, ry, s, Math.sin(p * 9));
      if (ok(rx, ry + s * 0.2, s * 0.15)) {
        c.fillStyle = O.paper || O.halo;
        c.fillRect(rx - s * 0.12, ry + s * 0.14, s * 0.4, s * 0.12);
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 0.6);
        c.strokeRect(rx - s * 0.12, ry + s * 0.14, s * 0.4, s * 0.12);
        c.fillStyle = acc;
        c.beginPath();
        c.arc(rx + s * 0.08, ry + s * 0.2, s * 0.05, 0, TAU);
        c.fill();
      }
      c.restore();
    }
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
  function shore(c, O) {
    const { S, p, a, cy, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const gy = bot - U * 0.18,
      hy = gy - U * 0.32,
      tx = xa + W * 0.56 - dp * U * 0.06,
      ts = Math.min(U * 0.95, (gy - top) / 1.55, W * 0.36) * (0.7 + 0.3 * sm(a * 1.5));
    ST(c, ink2, LW(O, 0.6), () =>
      trace(
        c,
        60,
        (t) => [
          xa - U * 0.2 + (W + U * 0.2) * t,
          hy - U * 0.05 - U * 0.05 * Math.sin(t * 4 + 0.6) * sm(t * 2.5) - U * 0.015 * Math.sin(t * 17),
        ],
        ok,
        0,
      ),
    );
    ST(c, ink2, LW(O, 0.4), () => {
      for (let k = 0; k < 20; k++) {
        const x = xa + W * R(k, 500),
          y = hy - U * 0.06 - U * 0.04 * Math.sin(((x - xa) / W) * 4 + 0.6);
        seg(c, x, y, x, y - U * 0.02, ok, 0, 2);
      }
    });
    ST(c, ink, LW(O, 0.8), () => seg(c, xa - U * 0.2, hy, xb, hy, ok, 0, 4));
    lakeLines(c, O, xa - U * 0.1, xb, hy + U * 0.03, gy - U * 0.05, 40, 505);
    c.globalAlpha = 0.35 * sm(a * 2);
    ST(c, ink, LW(O, 0.5), () => {
      for (let k = 0; k < 9; k++) {
        const y = hy + U * 0.04 + k * U * 0.025,
          hw = ts * 0.7 * (1 - k / 10),
          x = tx + Math.sin(k * 1.7 + p * 3) * U * 0.02;
        seg(c, x - hw, y, x + hw, y, ok, 0, 4);
      }
    });
    c.globalAlpha = 1;
    const bank = (t) => [xa - U * 0.2 + (W + U * 0.2) * t, gy - U * 0.05 * Math.sin(t * PI)];
    ST(c, ink, LW(O), () => trace(c, 50, bank, ok, 0));
    ST(c, ink, LW(O, 0.4), () => {
      for (let k = 0; k < 50; k++) {
        const x = xa + W * R(k, 510),
          y = gy + U * (0.02 + R(k, 511) * 0.14),
          l = U * 0.03;
        seg(c, x, y, x + l * 0.3, y - l, ok, 0, 2);
      }
    });
    const pg = sm(a * 2 - 0.6);
    if (pg > 0.02) {
      c.globalAlpha = pg;
      for (const [u, ss] of [
        [-0.42, 1],
        [-0.3, 0.92],
        [0.38, 1.05],
      ])
        figure(c, O, tx + u * ts, gy - U * 0.01, ts * 0.024 * ss, ink, u > 0 ? 1 : 0);
      c.globalAlpha = 1;
    }
    const tg = sm(a * 1.8 - 0.15);
    c.globalAlpha = tg;
    broc(c, O, tx, gy, ts, 0, 520);
    c.globalAlpha = 1;
    // a bicycle leaning on the trunk (he passed the tree on his commute)
    const bg = sm(a * 2 - 0.5);
    if (bg > 0.02) {
      const bx = tx + ts * 0.12,
        by = gy,
        wr = ts * 0.075;
      c.globalAlpha = bg;
      ST(c, ink, LW(O, 0.8), () => {
        ell(c, bx, by - wr, wr, wr, ok);
        ell(c, bx + wr * 2.6, by - wr, wr, wr, ok);
        pl(
          c,
          [
            [bx, by - wr],
            [bx + wr * 1.1, by - wr * 2.1],
            [bx + wr * 2.2, by - wr * 2.1],
            [bx + wr * 2.6, by - wr],
            [bx + wr * 1.3, by - wr],
            [bx, by - wr],
          ],
          ok,
          2,
        );
        seg(c, bx + wr * 1.3, by - wr, bx + wr * 1.05, by - wr * 2.4, ok, 0, 2);
        seg(c, bx + wr * 0.8, by - wr * 2.4, bx + wr * 1.3, by - wr * 2.4, ok, 0, 2);
        seg(c, bx + wr * 2.2, by - wr * 2.1, bx + wr * 2.1, by - wr * 2.6, ok, 0, 2);
        seg(c, bx + wr * 1.9, by - wr * 2.6, bx + wr * 2.4, by - wr * 2.65, ok, 0, 2);
      });
      ST(c, ink2, LW(O, 0.35), () => {
        for (const xx of [bx, bx + wr * 2.6])
          for (let j = 0; j < 8; j++) {
            const an = (j / 8) * PI;
            seg(
              c,
              xx - Math.cos(an) * wr,
              by - wr - Math.sin(an) * wr,
              xx + Math.cos(an) * wr,
              by - wr + Math.sin(an) * wr,
              ok,
              0,
              3,
            );
          }
      });
      c.globalAlpha = 1;
    }
    // the photographer's camera on a tripod, facing it
    const cg = sm(a * 2 - 0.7);
    if (cg > 0.02) {
      const cx = xa + W * 0.12,
        cyy = gy + U * 0.08,
        th = ts * 0.36;
      c.globalAlpha = cg;
      ST(c, ink, LW(O, 0.8), () => {
        for (const s of [-1, 0, 1]) seg(c, cx, cyy - th, cx + s * th * 0.32, cyy, ok, 0, 3);
      });
      if (ok(cx, cyy - th, th * 0.2)) {
        fill(
          c,
          ink,
          poly([
            [cx - th * 0.15, cyy - th * 1.12],
            [cx + th * 0.12, cyy - th * 1.12],
            [cx + th * 0.12, cyy - th * 0.98],
            [cx - th * 0.15, cyy - th * 0.98],
          ]),
        );
        c.fillStyle = ink;
        c.fillRect(cx + th * 0.12, cyy - th * 1.1, th * 0.1, th * 0.1);
        c.fillStyle = acc;
        c.beginPath();
        c.arc(cx - th * 0.08, cyy - th * 1.16, th * 0.025, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
    }
  }
  function unsaw(c, O) {
    const { S, p, a, cy, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const gy = bot - U * 0.12,
      hy = cy + S * 0.22,
      cx = xa + W * 0.45 - dp * U * 0.06,
      rw = Math.min(U * 0.3, W * 0.12);
    ST(c, ink2, LW(O, 0.6), () =>
      trace(c, 50, (t) => [xa + W * t, hy - U * 0.04 - U * 0.03 * Math.sin(t * 4 + 0.6)], ok, 0),
    );
    ST(c, ink, LW(O, 0.7), () => seg(c, xa, hy + U * 0.01, xb, hy + U * 0.01, ok, 0, 4));
    lakeLines(c, O, xa, xb, hy + U * 0.04, gy - U * 0.15, 26, 530);
    // the ghost of the tree that was: bare stalks and the dome, dashed, breathing with p
    const gg = sm(a * 1.6) * (0.3 + 0.2 * Math.cos((p - O.i) * 3));
    c.globalAlpha = gg;
    c.setLineDash([3 * sc, 5 * sc]);
    const ts = Math.min(U * 0.95, (gy - top) / 1.6);
    broc(c, O, cx, gy, ts, 3, 540);
    ST(c, ink2, LW(O, 0.7), () => domeArcs(c, O, cx, gy, ts));
    c.setLineDash([]);
    c.globalAlpha = 1;
    const nr = Math.round(12 * sm(a * 1.8 - 0.1)),
      tY = stumpAt(c, O, cx, gy, rw, nr);
    // new shoots coming back from the stump
    const sg = sm(a * 2 - 0.7);
    if (sg > 0.02)
      for (const [ox, an, ln] of [
        [-0.7, -1.9, 0.5],
        [-0.35, -1.6, 0.75],
        [0.2, -1.35, 0.6],
        [0.7, -1.15, 0.45],
      ]) {
        const x = cx + ox * rw,
          y = tY + rw * 0.15,
          L = U * 0.5 * ln * sg;
        ST(c, acc, LW(O, 1), () =>
          trace(
            c,
            10,
            (t) => [x + Math.cos(an) * L * t + Math.sin(t * 3 + p) * U * 0.01, y + Math.sin(an) * L * t],
            ok,
            0,
          ),
        );
        c.fillStyle = acc;
        for (const t of [0.45, 0.7, 0.95]) {
          const lx = x + Math.cos(an) * L * t,
            ly = y + Math.sin(an) * L * t,
            s = U * 0.035 * sg,
            aa = an + ((t * 10) % 2 > 1 ? 1 : -1) * 0.9 + Math.sin(p * 2 + t) * 0.1;
          if (!ok(lx, ly, s)) continue;
          c.beginPath();
          c.ellipse(lx + Math.cos(aa) * s * 0.6, ly + Math.sin(aa) * s * 0.6, s * 0.65, s * 0.28, aa, 0, TAU);
          c.fill();
        }
      }
    // the sawn limb lying in the grass, the kerf showing; a handsaw beside it
    const lx = cx + rw * 1.7,
      ly = gy + U * 0.02,
      lw = Math.min(U * 0.6, xb - lx - U * 0.1),
      lr = rw * 0.45,
      lg = sm(a * 2 - 0.4);
    if (lg > 0.02 && lw > U * 0.2) {
      c.globalAlpha = lg;
      const B = poly([
        [lx, ly - lr * 2],
        [lx + lw, ly - lr * 1.7],
        [lx + lw, ly],
        [lx, ly],
      ]);
      ko(c, B, O);
      ST(c, ink, LW(O, 0.9), () => {
        seg(c, lx, ly - lr * 2, lx + lw, ly - lr * 1.7, ok, 0, 4);
        seg(c, lx, ly, lx + lw, ly, ok, 0, 4);
        ell(c, lx + lw, ly - lr * 0.85, lr * 0.32, lr * 0.85, ok, -PI / 2, PI / 2);
      });
      ST(c, ink, LW(O, 0.4), () => {
        for (let k = 1; k < 9; k++) {
          const x = lx + (lw * k) / 9;
          seg(c, x, ly - lr * (2 - (0.3 * k) / 9) + 2, x + lw * 0.06, ly - lr * (1.4 - (0.3 * k) / 9), ok, 0, 3);
        }
      });
      const E = new Path2D();
      E.ellipse(lx, ly - lr, lr * 0.38, lr, 0, 0, TAU);
      ko(c, E, O);
      ST(c, ink, LW(O, 0.8), () => ell(c, lx, ly - lr, lr * 0.38, lr, ok));
      ST(c, ink2, LW(O, 0.4), () => {
        for (let k = 1; k < 5; k++) ell(c, lx, ly - lr, (lr * 0.38 * k) / 5, (lr * k) / 5, ok);
      });
      const kx = lx + lw * 0.55;
      if (ok(kx, ly - lr, lr * 0.5)) {
        c.fillStyle = ink;
        c.beginPath();
        c.moveTo(kx - lr * 0.07, ly - lr * 1.86);
        c.lineTo(kx + lr * 0.07, ly - lr * 1.86);
        c.lineTo(kx + lr * 0.015, ly - lr * 0.25);
        c.lineTo(kx - lr * 0.015, ly - lr * 0.25);
        c.fill();
      }
      const hx = lx + lw * 0.18,
        hy = ly + U * 0.1,
        sl = lw * 0.75;
      if (ok(hx + sl / 2, hy, sl * 0.25)) {
        const Bl = poly([
          [hx, hy],
          [hx + sl, hy - U * 0.03],
          [hx + sl, hy + U * 0.02],
          [hx, hy + U * 0.08],
        ]);
        ko(c, Bl, O);
        fill(c, ink2, Bl, 0.25);
        ST(c, ink, LW(O, 0.7), () => {
          pl(
            c,
            [
              [hx, hy],
              [hx + sl, hy - U * 0.03],
              [hx + sl, hy + U * 0.02],
            ],
            ok,
            3,
          );
          const T = [];
          for (let k = 0; k <= 20; k++) {
            const t = k / 20;
            T.push([hx + sl * (1 - t), hy + U * 0.02 + t * U * 0.06 + (k % 2 ? U * 0.012 : 0)]);
          }
          pl(c, T, ok, 2);
        });
        const HD = [
          [hx, hy - U * 0.02],
          [hx - U * 0.12, hy - U * 0.01],
          [hx - U * 0.13, hy + U * 0.1],
          [hx, hy + U * 0.1],
        ];
        fill(c, acc2, poly(HD), 0.8);
        ST(c, ink, LW(O, 0.7), () => pl(c, [...HD, HD[0]], ok, 2));
      }
      c.globalAlpha = 1;
    }
    ST(c, ink, LW(O, 0.4), () => {
      for (let k = 0; k < 40; k++) {
        const x = xa + W * R(k, 550),
          y = gy + U * (0.02 + R(k, 551) * 0.12),
          l = U * 0.03;
        seg(c, x, y, x + l * 0.3, y - l, ok, 0, 2);
      }
    });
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
  function pulpit(c, O) {
    const { S, p, a, cy, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const vx = xa + W * 0.5 - dp * U * 0.08,
      vy = cy - S * 0.2,
      fl = bot,
      ce = top;
    const bw0 = vx - W * 0.19,
      bw1 = vx + W * 0.19,
      bt = vy - (vy - ce) * 0.36,
      bb = vy + (fl - vy) * 0.36;
    ST(c, ink2, LW(O, 0.6), () => {
      pl(
        c,
        [
          [bw0, bt],
          [bw1, bt],
          [bw1, bb],
          [bw0, bb],
          [bw0, bt],
        ],
        ok,
        4,
      );
      for (const [x, y, ex, ey] of [
        [xa - U * 0.2, ce, bw0, bt],
        [xb, ce, bw1, bt],
        [xa - U * 0.2, fl + U * 0.3, bw0, bb],
        [xb, fl + U * 0.3, bw1, bb],
      ])
        seg(c, x, y, ex, ey, ok, 0, 5);
    });
    // tall arched clear-glass windows along both side walls
    const wg = sm(a * 1.6);
    if (wg > 0.02) {
      c.globalAlpha = wg;
      for (const sd of [-1, 1]) {
        const ex = sd < 0 ? xa - U * 0.1 : xb - U * 0.02,
          ex1 = sd < 0 ? bw0 : bw1,
          ys0 = vy + (fl - vy) * 0.12;
        for (let k = 0; k < 3; k++) {
          const t = 0.12 + k * 0.26,
            x = ex + (ex1 - ex) * t,
            s = 1 - t * 0.64,
            ys = ys0 + (bb - ys0) * t * 0.55;
          arched(c, O, x, ys, U * 0.15 * s, U * 0.75 * s, 0.1, 1);
        }
      }
      c.globalAlpha = 1;
    }
    arched(c, O, (bw0 + bw1) / 2, bb - (bb - bt) * 0.25, (bw1 - bw0) * 0.26, (bb - bt) * 0.6, 0.1, 1);
    // packed box pews receding, heads above the pew backs
    const pg = sm(a * 1.9 - 0.2);
    for (let r = 7; r >= 0; r--) {
      const t = r / 7,
        y = bb + (fl - U * 0.25 - bb) * (t * t * 0.6 + t * 0.4),
        sp = 1 - 0.62 * (1 - t),
        g = sm(pg * 2.5 - (1 - t) * 1.2);
      if (g < 0.02) continue;
      for (const sd of [-1, 1]) {
        const x0 = vx + sd * U * 0.1 * sp,
          x1 = vx + sd * (W * 0.5 + U * 0.1) * sp,
          H = new Path2D(),
          B = new Path2D(),
          s = U * 0.022 * sp,
          n = Math.floor(Math.abs(x1 - x0) / (s * 3));
        for (let k = 0; k < n; k++) {
          const x = x0 + ((x1 - x0) * (k + 0.5)) / n;
          if (!ok(x, y - s * 2, s * 2.5)) continue;
          bust(H, B, x, y - U * 0.04 * sp + s * 0.4, s);
        }
        c.globalAlpha = g;
        fill(c, ink, H);
        fill(c, ink, B, 0.75);
        ko(
          c,
          poly([
            [x0, y],
            [x1, y],
            [x1, y - U * 0.05 * sp],
            [x0, y - U * 0.05 * sp],
          ]),
          O,
        );
        ST(c, ink, LW(O, 0.6), () => {
          pl(
            c,
            [
              [x0, y - U * 0.05 * sp],
              [x1, y - U * 0.05 * sp],
            ],
            ok,
            4,
          );
          pl(
            c,
            [
              [x0, y],
              [x1, y],
            ],
            ok,
            4,
          );
          for (let j = 0; j <= 3; j++) {
            const x = x0 + ((x1 - x0) * j) / 3;
            seg(c, x, y, x, y - U * 0.05 * sp, ok, 0, 3);
          }
        });
        c.globalAlpha = 1;
      }
    }
    // the raised pulpit, right of centre: wineglass on a stem, curved stair, sounding board
    const ux = xa + W * 0.75 - dp * U * 0.1,
      uy = bb + U * 0.04,
      us = Math.min(U * 0.6, (bb - top) * 0.55),
      ug = sm(a * 2 - 0.35);
    if (ug > 0.02) {
      c.globalAlpha = ug;
      const Cup = new Path2D();
      Cup.moveTo(ux - us * 0.32, uy - us * 0.62);
      Cup.lineTo(ux + us * 0.32, uy - us * 0.62);
      Cup.quadraticCurveTo(ux + us * 0.3, uy - us * 0.25, ux + us * 0.06, uy - us * 0.2);
      Cup.lineTo(ux + us * 0.05, uy);
      Cup.lineTo(ux - us * 0.05, uy);
      Cup.lineTo(ux - us * 0.06, uy - us * 0.2);
      Cup.quadraticCurveTo(ux - us * 0.3, uy - us * 0.25, ux - us * 0.32, uy - us * 0.62);
      Cup.closePath();
      ko(c, Cup, O);
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.4);
      hatch(c, Cup, ux, uy - us * 0.62, ux + us * 0.32, uy, 3 * sc, 1.1, ok);
      c.lineWidth = LW(O, 0.9);
      c.stroke(Cup);
      ST(c, ink, LW(O, 0.6), () => {
        seg(c, ux - us * 0.34, uy - us * 0.58, ux + us * 0.34, uy - us * 0.58, ok, 0, 3);
        for (const f of [-0.18, 0, 0.18])
          seg(c, ux + f * us, uy - us * 0.58, ux + f * us * 0.75, uy - us * 0.32, ok, 0, 3);
      });
      ST(c, ink, LW(O, 0.7), () => {
        trace(c, 14, (t) => [ux - us * 0.32 - t * us * 0.5, uy - us * 0.55 + t * us * 0.55], ok, 0);
        trace(c, 14, (t) => [ux - us * 0.32 - t * us * 0.5, uy - us * 0.8 + t * us * 0.6], ok, 0);
        for (let k = 1; k < 7; k++) {
          const t = k / 7;
          seg(
            c,
            ux - us * 0.32 - t * us * 0.5,
            uy - us * 0.55 + t * us * 0.55,
            ux - us * 0.32 - t * us * 0.5,
            uy - us * 0.8 + t * us * 0.6,
            ok,
            0,
            2,
          );
        }
      });
      ST(c, ink, LW(O, 0.9), () =>
        seg(c, ux - us * 0.12, uy - us * 0.62, ux + us * 0.1, uy - us * 0.72, ok, 0, 2),
      );
      ST(c, ink, LW(O, 0.7), () =>
        trace(
          c,
          8,
          (t) => [ux + us * 0.05 + t * us * 0.04, uy - us * 0.72 - t * us * 0.12 + t * t * us * 0.02],
          ok,
          0,
        ),
      );
      if (ok(ux + us * 0.1, uy - us * 0.83, us * 0.03)) {
        c.fillStyle = acc;
        c.beginPath();
        c.arc(ux + us * 0.095, uy - us * 0.835, us * 0.022, 0, TAU);
        c.fill();
      }
      ST(c, ink, LW(O, 0.8), () => {
        seg(c, ux, uy - us * 0.62, ux, uy - us * 1.25, ok, 0, 3);
        pl(
          c,
          [
            [ux - us * 0.36, uy - us * 1.25],
            [ux + us * 0.36, uy - us * 1.25],
            [ux + us * 0.3, uy - us * 1.35],
            [ux - us * 0.3, uy - us * 1.35],
            [ux - us * 0.36, uy - us * 1.25],
          ],
          ok,
          3,
        );
        seg(c, ux, uy - us * 1.35, ux, uy - us * 1.45, ok, 0, 2);
      });
      c.globalAlpha = 1;
    }
    // the livestream camera on its tripod in the aisle, its light blinking
    const kx = vx + U * 0.02,
      ky = fl - U * 0.02,
      ks = U * 0.4,
      kg = sm(a * 2 - 0.6);
    if (kg > 0.02) {
      c.globalAlpha = kg;
      ST(c, ink, LW(O, 0.9), () => {
        for (const s of [-1, 0, 1]) seg(c, kx, ky - ks * 0.75, kx + s * ks * 0.28, ky, ok, 0, 3);
      });
      if (ok(kx, ky - ks * 0.85, ks * 0.2)) {
        fill(
          c,
          ink,
          poly([
            [kx - ks * 0.18, ky - ks * 0.95],
            [kx + ks * 0.12, ky - ks * 0.95],
            [kx + ks * 0.12, ky - ks * 0.76],
            [kx - ks * 0.18, ky - ks * 0.76],
          ]),
        );
        c.fillStyle = ink;
        c.beginPath();
        c.moveTo(kx + ks * 0.12, ky - ks * 0.92);
        c.lineTo(kx + ks * 0.24, ky - ks * 0.96);
        c.lineTo(kx + ks * 0.24, ky - ks * 0.74);
        c.lineTo(kx + ks * 0.12, ky - ks * 0.79);
        c.fill();
        c.globalAlpha = kg * (0.5 + 0.5 * Math.max(0, Math.sin(p * 6)));
        c.fillStyle = acc;
        c.beginPath();
        c.arc(kx - ks * 0.12, ky - ks * 1.0, ks * 0.028, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
    }
  }
  function notyet(c, O) {
    const { S, p, a, cy, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const cx = xa + W * 0.6 - dp * U * 0.05,
      y0 = top + U * 0.04,
      y1 = bot - U * 0.08,
      hh = y1 - y0,
      bw = Math.min(U * 0.62, W * 0.22, hh * 0.3),
      nk = (y0 + y1) / 2;
    ST(c, ink, LW(O), () => {
      for (const [y, d] of [
        [y0, 1],
        [y1, -1],
      ]) {
        pl(
          c,
          [
            [cx - bw * 1.3, y],
            [cx + bw * 1.3, y],
          ],
          ok,
        );
        pl(
          c,
          [
            [cx - bw * 1.3, y + d * U * 0.05],
            [cx + bw * 1.3, y + d * U * 0.05],
          ],
          ok,
        );
      }
    });
    ST(c, ink, LW(O, 0.8), () => {
      for (const s of [-1, 1]) {
        const x = cx + s * bw * 1.15;
        trace(c, 40, (t) => [x + Math.sin(t * PI * 6) * U * 0.012 * s, y0 + U * 0.05 + (hh - U * 0.1) * t], ok, 0);
      }
    });
    const half = hh / 2 - U * 0.07,
      prof = (t) =>
        bw * Math.pow(Math.sin(Math.min(1, t) * PI * 0.5), 0.55) * (1 - 0.1 * Math.pow(t, 8)) + bw * 0.05;
    const up = (t) => [nk - t * half, prof(t)],
      dn = (t) => [nk + t * half, prof(t)];
    const G = new Path2D();
    for (let k = 0; k <= 30; k++) {
      const [y, r] = up(1 - k / 30);
      k ? G.lineTo(cx + r, y) : G.moveTo(cx + r, y);
    }
    for (let k = 0; k <= 30; k++) {
      const [y, r] = dn(k / 30);
      G.lineTo(cx + r, y);
    }
    for (let k = 30; k >= 0; k--) {
      const [y, r] = dn(k / 30);
      G.lineTo(cx - r, y);
    }
    for (let k = 0; k <= 30; k++) {
      const [y, r] = up(k / 30);
      G.lineTo(cx - r, y);
    }
    G.closePath();
    ko(c, G, O);
    // sand: nearly all run down
    const sandTop = nk + half * (0.4 - 0.06 * sm(a)),
      S2 = new Path2D();
    S2.moveTo(cx - bw * 1.1, y1);
    S2.lineTo(cx - bw * 1.1, sandTop + half * 0.25);
    S2.quadraticCurveTo(cx - bw * 0.4, sandTop + U * 0.02, cx, sandTop);
    S2.quadraticCurveTo(cx + bw * 0.4, sandTop + U * 0.02, cx + bw * 1.1, sandTop + half * 0.25);
    S2.lineTo(cx + bw * 1.1, y1);
    S2.closePath();
    c.save();
    c.clip(G);
    fill(c, acc2, S2, 0.18);
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 0.4);
    hatch(c, S2, cx - bw, sandTop, cx + bw, y1, 2.6 * sc, 0.3, ok);
    // the Earth held in the upper bulb, turning, a warming band round its middle
    const er = bw * 0.7,
      ey = nk - half * 0.55,
      Ep = new Path2D();
    Ep.arc(cx, ey, er, 0, TAU);
    ko(c, Ep, O);
    const band = new Path2D();
    band.rect(cx - er, ey - er * 0.22, er * 2, er * 0.44);
    c.save();
    c.clip(Ep);
    fill(c, acc, band, 0.45);
    c.restore();
    ST(c, ink, LW(O, 0.5), () => {
      for (let k = -2; k <= 2; k++) {
        const yy = ey + k * er * 0.36,
          rr = er * Math.sqrt(1 - (k * 0.36) ** 2);
        ell(c, cx, yy, rr, rr * 0.12, ok);
      }
      for (let k = 0; k < 6; k++) {
        const ph = ((k / 6 + p * 0.06) % 1) * PI,
          rx = er * Math.cos(ph);
        ell(c, cx, ey, Math.abs(rx), er, ok, -PI / 2, PI / 2, rx < 0 ? PI : 0);
      }
    });
    ST(c, ink, LW(O, 0.9), () => ell(c, cx, ey, er, er, ok));
    c.restore();
    // the last grains hang in the neck: not yet
    c.fillStyle = acc;
    c.beginPath();
    for (let k = 0; k < 6; k++) {
      const y = nk + U * 0.015 + (k * (sandTop - nk - U * 0.03)) / 6 + Math.sin(p * 2 + k) * U * 0.004,
        r = (1.5 - k * 0.12) * sc;
      if (!ok(cx, y, r)) continue;
      c.moveTo(cx + r, y);
      c.arc(cx, y, r, 0, TAU);
    }
    c.fill();
    ST(c, ink, LW(O, 0.9), () => {
      const pts = [];
      for (let k = 0; k <= 30; k++) {
        const [y, r] = up(1 - k / 30);
        pts.push([cx + r, y]);
      }
      for (let k = 0; k <= 30; k++) {
        const [y, r] = dn(k / 30);
        pts.push([cx + r, y]);
      }
      pl(c, pts, ok, 3);
      pl(
        c,
        pts.map(([x, y]) => [2 * cx - x, y]),
        ok,
        3,
      );
    });
    ST(c, ink2, LW(O, 0.5), () => {
      trace(
        c,
        20,
        (t) => {
          const [y, r] = up(0.3 + t * 0.5);
          return [cx - r * 0.8, y];
        },
        ok,
        0,
      );
      trace(
        c,
        20,
        (t) => {
          const [y, r] = dn(0.4 + t * 0.4);
          return [cx - r * 0.8, y];
        },
        ok,
        0,
      );
    });
    // Memorial Church's 1926 bell, hung in a frame beside the glass, swinging a little
    const eg = sm(a * 2 - 0.5),
      es = Math.min(U * 0.5, (xb - cx - bw * 1.4) * 0.62),
      fx = cx + bw * 1.4 + (xb - cx - bw * 1.4) * 0.5,
      fy = y1,
      fh = es * 1.45;
    if (eg > 0.02 && es > U * 0.16) {
      c.globalAlpha = eg;
      const s = es,
        by = fy - fh + s * 0.06;
      ST(c, ink, LW(O, 0.9), () => {
        pl(
          c,
          [
            [fx - s * 0.62, fy],
            [fx - s * 0.55, fy - fh],
            [fx + s * 0.55, fy - fh],
            [fx + s * 0.62, fy],
          ],
          ok,
          3,
        );
        seg(c, fx - s * 0.7, fy - fh - s * 0.04, fx + s * 0.7, fy - fh - s * 0.04, ok, 0, 3);
        seg(c, fx - s * 0.75, fy, fx + s * 0.75, fy, ok, 0, 3);
      });
      const sw = Math.sin((p - O.i) * 2.2) * 0.14 * eg;
      c.save();
      c.translate(fx, by);
      c.rotate(sw);
      const Bl = new Path2D();
      Bl.moveTo(-s * 0.2, s * 0.16);
      Bl.quadraticCurveTo(0, s * 0.04, s * 0.2, s * 0.16);
      Bl.bezierCurveTo(s * 0.25, s * 0.5, s * 0.3, s * 0.78, s * 0.46, s * 0.9);
      Bl.lineTo(-s * 0.46, s * 0.9);
      Bl.bezierCurveTo(-s * 0.3, s * 0.78, -s * 0.25, s * 0.5, -s * 0.2, s * 0.16);
      Bl.closePath();
      const okL = (x, y, r) => {
        const cs = Math.cos(sw),
          sn = Math.sin(sw);
        return ok(fx + x * cs - y * sn, by + x * sn + y * cs, r);
      };
      if (okL(0, s * 0.5, s * 0.3)) {
        ko(c, Bl, O);
        c.strokeStyle = ink;
        c.lineWidth = LW(O, 0.4);
        hatch(c, Bl, s * 0.05, 0, s * 0.5, s * 0.92, 2.4 * sc, 1.3, okL);
        c.lineWidth = LW(O, 0.9);
        c.stroke(Bl);
        ST(c, ink, LW(O, 0.6), () => {
          seg(c, -s * 0.36, s * 0.8, s * 0.36, s * 0.8, okL, 0, 3);
          seg(c, -s * 0.27, s * 0.62, s * 0.27, s * 0.62, okL, 0, 3);
          pl(
            c,
            [
              [-s * 0.08, s * 0.09],
              [-s * 0.08, -s * 0.06],
              [s * 0.08, -s * 0.06],
              [s * 0.08, s * 0.09],
            ],
            okL,
            2,
          );
        });
        c.fillStyle = acc;
        c.beginPath();
        c.arc(0, s * 0.95, s * 0.05, 0, TAU);
        c.fill();
        ST(c, ink, LW(O, 0.6), () => seg(c, 0, s * 0.2, 0, s * 0.9, okL, 0, 2));
      }
      c.restore();
      txt(c, O, '1926', fx, fy + U * 0.08, Math.max(6, U * 0.055), ink);
      c.globalAlpha = 1;
    }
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
  function trot(c, O) {
    const { S, p, a, cy, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const d = Math.min(U * 0.5, (bot - top) * 0.27, W * 0.2),
      hx = xa + W * 0.4 - dp * U * 0.05,
      hy = bot - U * 0.1,
      P = [
        [hx, hy],
        [hx + d, hy - d],
        [hx, hy - 2 * d],
        [hx - d, hy - d],
      ],
      rr = d * 2.75,
      A0 = -PI * 0.75,
      A1 = -PI * 0.25,
      at = (A) => [hx + Math.cos(A) * rr, hy + Math.sin(A) * rr];
    // outfield wall and foul lines, 365 ft marked down the left-field line
    ST(c, ink, LW(O), () => {
      trace(c, 60, (t) => at(A0 + (A1 - A0) * t), ok, 0);
      trace(
        c,
        60,
        (t) => {
          const [x, y] = at(A0 + (A1 - A0) * t);
          return [x + (x - hx) * 0.03, y + (y - hy) * 0.03];
        },
        ok,
        0,
      );
    });
    ST(c, ink, LW(O, 0.9), () => {
      pl(c, [[hx, hy], at(A0)], ok, 4);
      pl(c, [[hx, hy], at(A1)], ok, 4);
    });
    const mk = at(A0 + 0.16);
    txt(
      c,
      O,
      '365',
      mk[0] + (hx - mk[0]) * 0.08,
      mk[1] + (hy - mk[1]) * 0.08 + U * 0.04,
      Math.max(7, U * 0.075),
      ink,
    );
    // the landing: a burst in the seats just past the wall
    const lg = sm(a * 2 - 0.5);
    if (lg > 0.02) {
      const A = A0 + 0.1,
        lx = hx + Math.cos(A) * rr * 1.13,
        ly = hy + Math.sin(A) * rr * 1.13;
      ST(c, acc, LW(O, 0.8), () => {
        for (let k = 0; k < 8; k++) {
          const an = (k / 8) * TAU,
            r0 = U * 0.035,
            r1 = U * (0.065 + 0.03 * Math.sin(p * 5 + k)) * lg;
          seg(
            c,
            lx + Math.cos(an) * r0,
            ly + Math.sin(an) * r0,
            lx + Math.cos(an) * r1,
            ly + Math.sin(an) * r1,
            ok,
            0,
            2,
          );
        }
      });
      baseball(c, O, lx, ly, U * 0.025);
    }
    // infield: diamond, dirt arc, mound
    ST(c, ink2, LW(O, 0.6), () => {
      pl(c, [...P, P[0]], ok, 4);
      trace(
        c,
        40,
        (t) => {
          const A = A0 + (A1 - A0) * t,
            r = d * 1.55;
          return [hx + Math.cos(A) * r, hy + Math.sin(A) * r];
        },
        ok,
        0,
      );
      ell(c, hx, hy - d, d * 0.11, d * 0.11, ok);
    });
    c.fillStyle = O.paper || O.halo;
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 0.7);
    for (let k = 1; k < 4; k++) {
      const [x, y] = P[k],
        s = U * 0.03;
      if (!ok(x, y, s)) continue;
      c.beginPath();
      c.moveTo(x - s, y);
      c.lineTo(x, y - s);
      c.lineTo(x + s, y);
      c.lineTo(x, y + s);
      c.closePath();
      c.fill();
      c.stroke();
    }
    if (ok(hx, hy, U * 0.04)) {
      c.beginPath();
      c.moveTo(hx - U * 0.03, hy - U * 0.03);
      c.lineTo(hx + U * 0.03, hy - U * 0.03);
      c.lineTo(hx + U * 0.03, hy);
      c.lineTo(hx, hy + U * 0.025);
      c.lineTo(hx - U * 0.03, hy);
      c.closePath();
      c.fill();
      c.stroke();
    }
    // the trot: dashes laid round the bases as the entry arrives, the runner at their head
    const prog = sm(a * 1.3 - 0.05),
      loop = (t) => {
        t = cl(t, 0, 1) * 4;
        const k = Math.min(3, Math.floor(t)),
          f = t - k,
          A = P[k],
          B = P[(k + 1) % 4];
        return [hx + (A[0] + (B[0] - A[0]) * f - hx) * 1.07, hy - d + (A[1] + (B[1] - A[1]) * f - hy + d) * 1.07];
      };
    c.setLineDash([3 * sc, 3.5 * sc]);
    ST(c, acc, LW(O, 1.4), () => trace(c, 80, (t) => loop(t * prog), ok, 0));
    c.setLineDash([]);
    const [rx, ry] = loop(cl(prog - 0.02 + Math.sin((p - O.i) * 1.5) * 0.02, 0, 1));
    if (ok(rx, ry, U * 0.03)) {
      c.fillStyle = acc;
      c.beginPath();
      c.arc(rx, ry, U * 0.024, 0, TAU);
      c.fill();
      c.strokeStyle = ink;
      c.stroke();
    }
    // the stopwatch: 30.6 seconds
    const sr = Math.min(U * 0.36, W * 0.16),
      sx = Math.min(xb - sr * 1.2, xa + W * 0.82) - dp * U * 0.03,
      syy = Math.max(top + sr * 1.4, cy - S * 0.85),
      wg = sm(a * 1.6 - 0.1);
    if (wg > 0.02) {
      c.globalAlpha = wg;
      const D = new Path2D();
      D.arc(sx, syy, sr, 0, TAU);
      ko(c, D, O);
      ST(c, ink, LW(O, 1.2), () => {
        ell(c, sx, syy, sr, sr, ok);
        ell(c, sx, syy, sr * 0.92, sr * 0.92, ok);
        pl(
          c,
          [
            [sx - sr * 0.1, syy - sr * 1.0],
            [sx - sr * 0.1, syy - sr * 1.18],
            [sx + sr * 0.1, syy - sr * 1.18],
            [sx + sr * 0.1, syy - sr * 1.0],
          ],
          ok,
          2,
        );
        pl(
          c,
          [
            [sx - sr * 0.2, syy - sr * 1.18],
            [sx + sr * 0.2, syy - sr * 1.18],
            [sx + sr * 0.2, syy - sr * 1.28],
            [sx - sr * 0.2, syy - sr * 1.28],
            [sx - sr * 0.2, syy - sr * 1.18],
          ],
          ok,
          2,
        );
        seg(c, sx + sr * 0.7, syy - sr * 0.72, sx + sr * 0.84, syy - sr * 0.88, ok, 0, 2);
      });
      ST(c, ink, LW(O, 0.5), () => {
        for (let k = 0; k < 60; k++) {
          const an = -PI / 2 + (k / 60) * TAU,
            r0 = sr * (k % 5 ? 0.84 : 0.76);
          seg(
            c,
            sx + Math.cos(an) * r0,
            syy + Math.sin(an) * r0,
            sx + Math.cos(an) * sr * 0.9,
            syy + Math.sin(an) * sr * 0.9,
            ok,
            0,
            2,
          );
        }
      });
      const el = 30.6 * sm(a * 1.5 - 0.1),
        an = -PI / 2 + (el / 60) * TAU,
        Wd = new Path2D();
      Wd.moveTo(sx, syy);
      Wd.arc(sx, syy, sr * 0.74, -PI / 2, an);
      Wd.closePath();
      fill(c, acc, Wd, 0.25);
      ST(c, acc, LW(O, 1.6), () =>
        seg(
          c,
          sx - Math.cos(an) * sr * 0.12,
          syy - Math.sin(an) * sr * 0.12,
          sx + Math.cos(an) * sr * 0.82,
          syy + Math.sin(an) * sr * 0.82,
          ok,
          0,
          2,
        ),
      );
      if (ok(sx, syy, sr * 0.08)) {
        c.fillStyle = ink;
        c.beginPath();
        c.arc(sx, syy, sr * 0.05, 0, TAU);
        c.fill();
      }
      txt(c, O, el.toFixed(1), sx, syy + sr * 0.52, Math.max(8, sr * 0.26), ink);
      c.globalAlpha = 1;
    }
    const tg2 = sm(a * 2 - 0.6);
    if (tg2 > 0.02) {
      c.globalAlpha = tg2;
      const fz = Math.max(6, U * 0.055),
        tx2 = sx,
        ty2 = syy + sr * 1.45;
      ['7 MAY 2016 · PETCO PARK', '2ND INN. · 1-1 COUNT · 2-RUN HR', 'CAREER PA 226 · AGE 42'].forEach((l, k) =>
        txt(c, O, l, tx2, ty2 + k * fz * 1.6, fz, k == 1 ? acc : ink),
      );
      c.globalAlpha = 1;
    }
  }
  function dugout(c, O) {
    const { S, p, a, cy, ok, ink, ink2, acc, acc2, sc } = O;
    if (a < 0.01) return;
    const { xa, xb, W, U, dp, top, bot } = F(O);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const x0 = xa + W * 0.02 - dp * U * 0.04,
      x1 = xb - dp * U * 0.04,
      rt = top + U * 0.12,
      rb = rt + U * 0.13,
      fl = bot - U * 0.06,
      bw = fl - U * 0.55,
      u = U;
    const Rf = poly([
      [x0, rt],
      [x1, rt],
      [x1, rb],
      [x0, rb],
    ]);
    ko(c, Rf, O);
    ST(c, ink, LW(O), () => {
      pl(
        c,
        [
          [x0, rb],
          [x0, rt],
          [x1, rt],
          [x1, rb],
          [x0, rb],
        ],
        ok,
        4,
      );
    });
    ST(c, ink2, LW(O, 0.35), () => {
      for (let y = rt + 3 * sc; y < rb; y += 3 * sc) seg(c, x0, y, x1, y, ok, 0, 12);
    });
    const Un = poly([
      [x0, rb],
      [x1, rb],
      [x1 - u * 0.15, rb + u * 0.12],
      [x0 + u * 0.15, rb + u * 0.12],
    ]);
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 0.35);
    hatch(c, Un, x0, rb, x1, rb + u * 0.12, 2.4 * sc, 0, ok, 12);
    // back wall: helmet cubbies and the bat rack
    const cg = sm(a * 1.7 - 0.1),
      cbx0 = x0 + u * 0.25,
      cbx1 = x0 + (x1 - x0) * 0.55,
      cby0 = rb + u * 0.18,
      cby1 = bw - u * 0.04,
      nC = 8,
      nR = 2;
    ST(c, ink, LW(O, 0.6), () => {
      for (let r = 0; r <= nR; r++) {
        const y = cby0 + ((cby1 - cby0) * r) / nR;
        seg(c, cbx0, y, cbx1, y, ok, 0, 4);
      }
      for (let k = 0; k <= nC; k++) {
        const x = cbx0 + ((cbx1 - cbx0) * k) / nC;
        seg(c, x, cby0, x, cby1, ok, 0, 4);
      }
    });
    const helmet = (x, y, hr, al) => {
      const Hm = new Path2D();
      Hm.moveTo(x - hr, y);
      Hm.arc(x, y, hr, PI, 0);
      Hm.lineTo(x + hr * 1.45, y);
      Hm.lineTo(x + hr * 1.45, y + hr * 0.18);
      Hm.lineTo(x - hr, y + hr * 0.18);
      Hm.closePath();
      ko(c, Hm, O);
      fill(c, ink, Hm, al);
      c.fillStyle = O.paper || O.halo;
      c.beginPath();
      c.arc(x - hr * 0.45, y - hr * 0.2, hr * 0.2, 0, TAU);
      c.fill();
    };
    for (let r = 0; r < nR; r++)
      for (let k = 0; k < nC; k++) {
        if (R(k + r * 9, 750) > cg * 1.1) continue;
        const x = cbx0 + ((cbx1 - cbx0) * (k + 0.42)) / nC,
          y = cby0 + ((cby1 - cby0) * (r + 0.88)) / nR,
          hr = ((cbx1 - cbx0) / nC) * 0.3;
        if (!ok(x, y - hr * 0.5, hr)) continue;
        helmet(x, y, hr, 0.8);
      }
    const rx0 = cbx1 + u * 0.18,
      rx1 = x1 - u * 0.6,
      nb = Math.floor((rx1 - rx0) / (u * 0.05));
    ST(c, ink, LW(O, 0.6), () => {
      seg(c, rx0, bw - u * 0.12, rx1, bw - u * 0.12, ok, 0, 4);
      seg(c, rx0, cby0 + u * 0.04, rx1, cby0 + u * 0.04, ok, 0, 4);
    });
    ST(c, ink, LW(O, 0.6), () => {
      for (let k = 0; k < nb; k++) {
        if (R(k, 760) > cg * 1.15) continue;
        const x = rx0 + ((k + 0.5) * (rx1 - rx0)) / nb,
          yb = bw - u * 0.08,
          yt = cby0 + u * 0.01;
        pl(
          c,
          [
            [x - u * 0.004, yt + u * 0.02],
            [x - u * 0.013, yb],
            [x + u * 0.013, yb],
            [x + u * 0.004, yt + u * 0.02],
          ],
          ok,
          2,
        );
        ell(c, x, yt + u * 0.015, u * 0.011, u * 0.006, ok);
      }
    });
    // the empty bench, a towel, a water cooler and cups
    const bh = bw + u * 0.18;
    ST(c, ink, LW(O), () => {
      seg(c, x0 + u * 0.15, bh, x1 - u * 0.35, bh, ok, 0, 4);
      seg(c, x0 + u * 0.15, bh + u * 0.03, x1 - u * 0.35, bh + u * 0.03, ok, 0, 4);
      for (let k = 0; k < 6; k++) {
        const x = x0 + u * 0.2 + ((x1 - x0 - u * 0.6) * k) / 5;
        seg(c, x, bh + u * 0.03, x, bh + u * 0.14, ok, 0, 3);
      }
    });
    ST(c, ink2, LW(O, 0.6), () => seg(c, x0 + u * 0.1, bw, x1 - u * 0.1, bw, ok, 0, 5));
    const tw = x0 + (x1 - x0) * 0.3,
      ts = Math.sin(p * 2) * u * 0.01,
      TW = [
        [tw, bh],
        [tw + u * 0.02 + ts, bh + u * 0.1],
        [tw + u * 0.13 + ts, bh + u * 0.1],
        [tw + u * 0.12, bh],
      ];
    ko(c, poly(TW), O);
    fill(c, acc, poly(TW), 0.5);
    ST(c, ink, LW(O, 0.6), () => pl(c, TW, ok, 2));
    const wx = x1 - u * 0.52,
      wy = bh - u * 0.005;
    if (ok(wx, wy - u * 0.12, u * 0.1)) {
      const Cl = poly([
        [wx - u * 0.07, wy],
        [wx - u * 0.07, wy - u * 0.2],
        [wx + u * 0.07, wy - u * 0.2],
        [wx + u * 0.07, wy],
      ]);
      ko(c, Cl, O);
      fill(c, acc2, Cl, 0.55);
      ST(c, ink, LW(O, 0.8), () => {
        pl(
          c,
          [
            [wx - u * 0.07, wy],
            [wx - u * 0.07, wy - u * 0.2],
            [wx + u * 0.07, wy - u * 0.2],
            [wx + u * 0.07, wy],
            [wx - u * 0.07, wy],
          ],
          ok,
          2,
        );
        ell(c, wx, wy - u * 0.2, u * 0.07, u * 0.015, ok);
        seg(c, wx, wy - u * 0.05, wx + u * 0.04, wy - u * 0.05, ok, 0, 2);
      });
      ST(c, ink, LW(O, 0.5), () => {
        for (let k = 0; k < 3; k++) ell(c, wx - u * 0.12, wy - u * 0.04 - k * u * 0.035, u * 0.02, u * 0.006, ok);
      });
    }
    // the tunnel at the end, dark, teammates hiding in it
    const tx = x1 - u * 0.18,
      tw2 = u * 0.3,
      ty = bh + u * 0.14,
      tH = ty - (rb + u * 0.2),
      Tn = new Path2D();
    Tn.moveTo(tx - tw2 / 2, ty);
    Tn.lineTo(tx - tw2 / 2, ty - tH + tw2 / 2);
    Tn.arc(tx, ty - tH + tw2 / 2, tw2 / 2, PI, 0);
    Tn.lineTo(tx + tw2 / 2, ty);
    Tn.closePath();
    if (ok(tx, ty - tH / 2, tw2 * 0.3)) {
      ko(c, Tn, O);
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.5);
      hatch(c, Tn, tx - tw2 / 2, ty - tH, tx + tw2 / 2, ty, 1.8 * sc, 0.8, ok, 14);
      hatch(c, Tn, tx - tw2 / 2, ty - tH, tx + tw2 / 2, ty, 2.6 * sc, -0.8, ok, 14);
      c.lineWidth = LW(O, 0.9);
      c.stroke(Tn);
      const tg = sm(a * 2 - 0.6);
      if (tg > 0.02) {
        c.globalAlpha = tg;
        c.fillStyle = O.paper || O.halo;
        for (let k = 0; k < 3; k++) {
          const hx = tx - tw2 * 0.25 + k * tw2 * 0.25,
            hy = ty - tH * 0.45 + (k % 2) * u * 0.03 + Math.sin(p * 3 + k) * u * 0.005;
          c.beginPath();
          c.arc(hx, hy, u * 0.028, 0, TAU);
          c.fill();
        }
        c.globalAlpha = 1;
      }
    }
    // steps up to the field, the padded rail
    ST(c, ink, LW(O), () => {
      for (let k = 0; k < 3; k++) {
        const y = fl - k * u * 0.055,
          xs = x0 + u * 0.1 + k * u * 0.02;
        seg(c, xs, y, x1 - u * 0.1 - k * u * 0.02, y, ok, 0, 4);
      }
    });
    const ry = bh - u * 0.04;
    fill(
      c,
      acc,
      poly([
        [x0, ry - u * 0.03],
        [x1, ry - u * 0.03],
        [x1, ry + u * 0.01],
        [x0, ry + u * 0.01],
      ]),
      0.35,
    );
    ST(c, ink, LW(O, 1.6), () => seg(c, x0, ry, x1, ry, ok, 0, 4));
    ST(c, ink, LW(O, 0.8), () => {
      for (let k = 0; k < 7; k++) {
        const x = x0 + ((x1 - x0) * (k + 0.5)) / 7;
        seg(c, x, ry, x, fl - u * 0.11, ok, 0, 3);
      }
    });
    // one batting helmet left on the top step
    const hx = x0 + (x1 - x0) * 0.62,
      hy = fl - u * 0.11,
      hr = u * 0.07,
      hg = sm(a * 2 - 0.5);
    if (hg > 0.02 && ok(hx, hy - hr * 0.5, hr)) {
      c.globalAlpha = hg;
      helmet(hx, hy, hr, 0.85);
      ST(c, ink, LW(O, 0.4), () => ell(c, hx - hr * 0.45, hy - hr * 0.2, hr * 0.2, hr * 0.2, ok));
      c.globalAlpha = 1;
    }
  }

  /* ---------- register (strongest first) ---------- */
  K.register('shialabeouf', { id: 'stage', label: 'The Stage', draw: stage });
  K.register('shialabeouf', { id: 'woods', label: 'The Woods', draw: woods });
  K.register('shialabeouf', { id: 'clap', label: 'Slow Clap', draw: clap });
  K.register('gameofzones', { id: 'pyre', label: 'The Sacrifice', draw: pyre });
  K.register('gameofzones', { id: 'raven', label: 'The Trade', draw: raven });
  K.register('gameofzones', { id: 'throne', label: "O'Brien Throne", draw: throne });
  K.register('broccolitree', { id: 'shore', label: 'Vättern Shore', draw: shore });
  K.register('broccolitree', { id: 'feed', label: 'The Feed', draw: feed });
  K.register('broccolitree', { id: 'unsaw', label: 'Unsaw', draw: unsaw });
  K.register('johngreen', { id: 'steeple', label: 'Memorial Church', draw: steeple });
  K.register('johngreen', { id: 'pulpit', label: 'The Pulpit', draw: pulpit });
  K.register('johngreen', { id: 'notyet', label: 'But Not Yet', draw: notyet });
  K.register('impossible', { id: 'homer', label: 'Down the Line', draw: homer });
  K.register('impossible', { id: 'trot', label: '30.6 Seconds', draw: trot });
  K.register('impossible', { id: 'dugout', label: 'Silent Treatment', draw: dugout });
})();
