import * as K from '../pen.js';

/* East of Eden: alternatives to the default 'botany'.
   'ranges' — the novel's first page: the dark Santa Lucias to the west, the sunlit Gabilans to the east, the Salinas River on its sand, mustard, lupines and poppies.
   'ice'    — Adam's lettuce: ice-bunker reefer cars rolling east from the Salinas ice plant toward a Sierra pass where a snow slide comes down; a cartouche reads timshel. */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;
  const L = (P, x1, y1, x2, y2, ok, st = 6) => seg(P, x1, y1, x2, y2, ok, 0, st);
  const poly = (P, pts, ok, close = 1, st = 6) => {
    const n = pts.length;
    for (let k = 0; k < n - (close ? 0 : 1); k++) {
      const A = pts[k],
        B = pts[(k + 1) % n];
      seg(P, A[0], A[1], B[0], B[1], ok, 0, st);
    }
  };
  const fillPoly = (c, pts, col) => {
    c.fillStyle = col;
    c.beginPath();
    pts.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    c.closePath();
    c.fill();
  };
  const okAll = (ok, pts, r = 0) => pts.every((q) => ok(q[0], q[1], r));
  const circ = (P, x, y, r, ok) =>
    trace(
      P,
      Math.max(10, Math.ceil((r * TAU) / 4)),
      (t) => [x + Math.cos(t * TAU) * r, y + Math.sin(t * TAU) * r],
      ok,
      0,
    );

  /* ================= the two ranges ================= */

  /* ================= lettuce on ice ================= */
  function reefer(c, O, x, y, U, P, F, id) {
    // side elevation; x,y = left end at rail top; returns body pts
    const { ok, paper } = O,
      lw = O.sc,
      L2 = U * 1.05,
      Hh = U * 0.48,
      yb = y - U * 0.12,
      yt = yb - Hh;
    const body = [
      [x, yt],
      [x + L2, yt],
      [x + L2, yb],
      [x, yb],
    ];
    if (okAll(ok, body, 2)) fillPoly(c, body, paper);
    poly(P, body, ok);
    // roof with overhang and roofwalk, ice hatches at both ends (one propped open)
    L(P, x - U * 0.02, yt, x + L2 + U * 0.02, yt, ok);
    L(F, x + U * 0.1, yt - U * 0.025, x + L2 - U * 0.1, yt - U * 0.025, ok, 5);
    for (const hx of [x + U * 0.08, x + L2 - U * 0.2]) {
      const open = id % 2 == 0 && hx > x + L2 / 2;
      if (open) {
        poly(
          P,
          [
            [hx, yt],
            [hx + U * 0.04, yt - U * 0.1],
            [hx + U * 0.14, yt - U * 0.1],
            [hx + U * 0.12, yt],
          ],
          ok,
          0,
        );
      } else
        poly(
          P,
          [
            [hx, yt],
            [hx, yt - U * 0.04],
            [hx + U * 0.12, yt - U * 0.04],
            [hx + U * 0.12, yt],
          ],
          ok,
          0,
        );
    }
    // vertical boards, end posts, sliding door with bars
    for (let k = 1; k < 26; k++) {
      const bx = x + (L2 * k) / 26;
      L(F, bx, yt + 1, bx, yb - 1, ok, 6);
    }
    const dx = x + L2 * 0.4,
      dw = L2 * 0.2;
    poly(
      P,
      [
        [dx, yt + Hh * 0.08],
        [dx + dw, yt + Hh * 0.08],
        [dx + dw, yb],
        [dx, yb],
      ],
      ok,
    );
    L(P, dx - dw * 0.1, yt + Hh * 0.05, dx + dw * 1.6, yt + Hh * 0.05, ok, 5);
    for (const f of [0.3, 0.7]) L(P, dx + dw * f, yt + Hh * 0.2, dx + dw * f, yb - Hh * 0.1, ok, 5);
    // underframe and two trucks
    L(P, x + U * 0.03, yb + U * 0.02, x + L2 - U * 0.03, yb + U * 0.02, ok);
    const wr = U * 0.065;
    for (const tx of [x + L2 * 0.17, x + L2 * 0.83]) {
      for (const s of [-1, 1]) {
        const wx = tx + s * U * 0.085;
        circ(P, wx, y - wr, wr, ok);
        L(F, wx - wr * 0.6, y - wr, wx + wr * 0.6, y - wr, ok, 3);
      }
      poly(
        P,
        [
          [tx - U * 0.17, yb + U * 0.02],
          [tx + U * 0.17, yb + U * 0.02],
          [tx + U * 0.13, y - wr * 1.2],
          [tx - U * 0.13, y - wr * 1.2],
        ],
        ok,
      );
    }
    // coupler
    L(P, x + L2, yb - U * 0.02, x + L2 + U * 0.06, yb - U * 0.02, ok, 4);
    return body;
  }
  function ice(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i } = O;
    if (a < 0.01) return;
    const ink = O.ink,
      acc = O.acc,
      acc2 = O.acc2,
      paper = O.paper,
      lw = Math.max(0.5, 0.7 * sc),
      d = p - i,
      ga = sm(a * 2);
    let xa = Math.max(w * 0.3, Math.min(O.r.x + O.r.w + S * 0.1, w * 0.5));
    if (w - 16 - xa < w * 0.55) xa = O.x0 + S * 0.05;
    const xb = w - 16,
      W = xb - xa,
      ry = cy + S * 0.6,
      U = Math.min(S * 0.72, W / 6.9);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    /* the Sierra, east (right): snow peaks, a snow slide fanning onto the line, a timber snowshed */
    const up = sm(a * 1.6),
      mx0 = xa + U * 3,
      hz = ry - U * 0.15;
    const yM = (x) => {
      const t = (x - mx0) / (xb - mx0);
      if (t < 0) return hz;
      return (
        hz -
        U *
          2.3 *
          up *
          Math.min(1, t * 2.2) *
          (0.62 + 0.14 * Math.sin(t * 17 + 1) + 0.12 * Math.abs(Math.sin(t * 9 + 0.4)) + 0.06 * Math.sin(t * 41))
      );
    };
    {
      const P = new Path2D(),
        H = new Path2D(),
        Sn = new Path2D();
      trace(
        P,
        120,
        (t) => {
          const x = mx0 - U * 0.6 + (xb - mx0 + U * 0.6) * t;
          return [x, yM(x)];
        },
        ok,
        0,
      );
      const st = Math.max(2.2, 2.8 * sc),
        snowY = hz - U * 1.2 * up;
      for (let x = mx0; x < xb; x += st) {
        const y0 = yM(x);
        if (hz - y0 < 3) continue;
        const ys = Math.max(y0, snowY + Math.sin(x * 0.07) * U * 0.12);
        if (ys > y0 + 2) {
          // snow cap: only a few contour flecks
          if (R(x | 0, 851) < 0.25)
            L(Sn, x, y0 + (ys - y0) * R(x | 0, 852), x + st * 1.5, y0 + (ys - y0) * R(x | 0, 852) + st, ok, 4);
        }
        L(H, x, ys, x - cl((yM(x + 3) - yM(x - 3)) / 6, -0.5, 0.5) * (hz - ys) * 0.4, hz, ok, 6);
      }
      c.globalAlpha = ga;
      c.lineWidth = lw * 1.1;
      c.stroke(P);
      c.lineWidth = lw * 0.45;
      c.globalAlpha = ga * 0.75;
      c.stroke(H);
      c.globalAlpha = ga * 0.6;
      c.stroke(Sn);
    }
    /* the snow slide: a fan of snow pouring down a couloir and heaped across the rails */
    const sl = sm(a * 2 - 0.7),
      sx = xa + U * 6.45,
      sy = yM(sx) + U * 0.25;
    if (sl > 0.01) {
      const P = new Path2D(),
        D = new Path2D(),
        yb2 = sy + (ry - sy) * sl,
        edge = (sd, t) => [sx + sd * U * (0.08 + 0.5 * t * t), sy + (yb2 - sy) * t];
      const fan = [];
      for (let k = 0; k <= 20; k++) fan.push(edge(-1, k / 20));
      for (let k = 20; k >= 0; k--) fan.push(edge(1, k / 20));
      if (okAll(ok, fan, 1)) fillPoly(c, fan, paper);
      trace(P, 30, (t) => edge(-1, t), ok, 0);
      trace(P, 30, (t) => edge(1, t), ok, 0);
      for (let k = 0; k < 4; k++) {
        const o = (k - 1.5) / 2;
        trace(
          P,
          20,
          (t) => {
            const q = edge(o, t);
            return [q[0] + Math.sin(t * 9 + k) * U * 0.02, q[1]];
          },
          ok,
          0,
        );
      }
      for (let k = 0; k < 26; k++) {
        const t = 0.4 + 0.6 * R(k, 861),
          o = R(k, 862) * 2 - 1,
          q = edge(o * 0.85, t),
          r = (1.2 + R(k, 863) * 2.2) * sc * t;
        if (r > 0.4 && ok(q[0], q[1], r)) {
          D.moveTo(q[0] + r, q[1]);
          D.arc(q[0], q[1], r, 0, TAU);
        }
      }
      c.globalAlpha = ga;
      c.fillStyle = paper;
      c.fill(D);
      c.lineWidth = lw * 0.6;
      c.stroke(P);
      c.stroke(D);
      if (sl > 0.6) {
        const hd = (sl - 0.6) / 0.4,
          pts = [];
        for (let k = 0; k <= 30; k++) {
          const t = k / 30;
          pts.push([sx - U * 0.6 + U * 1.2 * t, ry - Math.sin(t * PI) ** 0.7 * U * 0.2 * hd]);
        }
        if (okAll(ok, pts, 1)) fillPoly(c, pts, paper);
        const Pd = new Path2D();
        poly(Pd, pts, ok, 0, 4);
        c.lineWidth = lw;
        c.stroke(Pd);
      }
    }
    /* rails and ties */
    {
      const P = new Path2D(),
        T = new Path2D(),
        x0 = xa - S * 0.2;
      L(P, x0, ry, xb, ry, ok);
      L(P, x0, ry + U * 0.035, xb, ry + U * 0.035, ok);
      const tsp = U * 0.12,
        off = (((-d * S * 0.4) % tsp) + tsp) % tsp;
      for (let x = x0 + off; x < xb; x += tsp)
        L(T, x - U * 0.02, ry + U * 0.07, x + U * 0.02, ry + U * 0.035, ok, 4);
      c.globalAlpha = ga;
      c.lineWidth = lw;
      c.stroke(P);
      c.lineWidth = lw * 0.6;
      c.stroke(T);
    }
    /* the ice plant platform, west (left): stacked blocks, lettuce crates */
    {
      const P = new Path2D(),
        F = new Path2D(),
        bx = xa + U * 0.05,
        by = ry - U * 0.02,
        pw = U * 1.2,
        ph = U * 0.22,
        pr = sm(a * 1.8);
      poly(
        P,
        [
          [bx, by - ph],
          [bx + pw, by - ph],
          [bx + pw, by],
          [bx, by],
        ],
        ok,
      );
      for (let k = 1; k < 6; k++) L(F, bx + (pw * k) / 6, by - ph, bx + (pw * k) / 6, by, ok, 5);
      // a shed roof over it on two posts
      const rt = by - ph - U * 0.9 * pr;
      L(P, bx + U * 0.05, by - ph, bx + U * 0.05, rt, ok);
      L(P, bx + pw - U * 0.05, by - ph, bx + pw - U * 0.05, rt + U * 0.06, ok);
      poly(
        P,
        [
          [bx - U * 0.08, rt],
          [bx + pw + U * 0.08, rt + U * 0.08],
          [bx + pw + U * 0.08, rt + U * 0.13],
          [bx - U * 0.08, rt + U * 0.05],
        ],
        ok,
      );
      for (let k = 1; k < 12; k++) {
        const t = k / 12;
        L(
          F,
          bx - U * 0.08 + (pw + U * 0.16) * t,
          rt + U * 0.08 * t,
          bx - U * 0.08 + (pw + U * 0.16) * t,
          rt + U * 0.05 + U * 0.08 * t,
          ok,
          3,
        );
      }
      // ice blocks: little cubes in two stacks
      const bs = U * 0.15,
        cube = (x, y) => {
          const top = [
              [x, y - bs],
              [x + bs, y - bs],
              [x + bs * 1.35, y - bs * 1.3],
              [x + bs * 0.35, y - bs * 1.3],
            ],
            fr = [
              [x, y],
              [x + bs, y],
              [x + bs, y - bs],
              [x, y - bs],
            ],
            sd = [
              [x + bs, y],
              [x + bs * 1.35, y - bs * 0.3],
              [x + bs * 1.35, y - bs * 1.3],
              [x + bs, y - bs],
            ];
          if (!okAll(ok, [...fr, ...top], 1)) return;
          fillPoly(c, [...fr.slice(0, 2), ...sd.slice(1, 3), ...top.slice(3)], paper);
          poly(P, fr, ok);
          poly(P, top, ok);
          poly(P, sd, ok);
          for (let k = 1; k < 4; k++)
            L(
              F,
              x + bs + (bs * 0.35 * k) / 4,
              y - (bs * 0.3 * k) / 4,
              x + bs + (bs * 0.35 * k) / 4,
              y - bs - (bs * 0.3 * k) / 4,
              ok,
              3,
            );
          L(F, x + bs * 0.2, y - bs * 0.75, x + bs * 0.45, y - bs * 0.5, ok, 3);
        };
      c.globalAlpha = ga;
      const nb = Math.round(6 * pr);
      let n = 0;
      for (const [cx, cyy] of [
        [0, 0],
        [1, 0],
        [2, 0],
        [0, 1],
        [1, 1],
        [0.5, 2],
      ]) {
        if (n++ >= nb) break;
        cube(bx + U * 0.08 + cx * bs * 1.02, by - ph - cyy * bs * 1.02);
      }
      // lettuce crates: slatted box with heads in the accent
      const lc = sm(a * 2 - 0.5);
      for (const [k, cx, cyy] of [
        [0, 0.7, 0],
        [1, 0.92, 0],
        [2, 0.81, 1],
      ]) {
        if (lc < 0.02) break;
        const x = bx + pw * cx - U * 0.08,
          y = by - ph - cyy * U * 0.13,
          cw = U * 0.2,
          ch = U * 0.12;
        if (
          !okAll(
            ok,
            [
              [x, y],
              [x + cw, y - ch],
            ],
            2,
          )
        )
          continue;
        const hd = new Path2D();
        for (let m = 0; m < 3; m++) {
          const hx = x + cw * (0.2 + m * 0.3),
            hy = y - ch - U * 0.015,
            r = U * 0.045 * lc;
          hd.moveTo(hx + r, hy);
          hd.arc(hx, hy, r, PI, TAU);
        }
        c.fillStyle = acc;
        c.globalAlpha = ga * 0.85;
        c.fill(hd);
        c.globalAlpha = ga;
        c.lineWidth = lw * 0.6;
        c.stroke(hd);
        fillPoly(
          c,
          [
            [x, y],
            [x + cw, y],
            [x + cw, y - ch],
            [x, y - ch],
          ],
          paper,
        );
        poly(
          P,
          [
            [x, y],
            [x + cw, y],
            [x + cw, y - ch],
            [x, y - ch],
          ],
          ok,
        );
        for (let m = 1; m < 3; m++) L(F, x, y - (ch * m) / 3, x + cw, y - (ch * m) / 3, ok, 4);
      }
      c.globalAlpha = ga;
      c.lineWidth = lw;
      c.stroke(P);
      c.lineWidth = lw * 0.5;
      c.stroke(F);
    }
    /* the train rolling east: three reefers behind a small engine, smoke trailing back */
    {
      const roll = (1 - sm(a * 1.4)) * -U * 3.2 + -d * S * 0.25,
        x0 = xa + U * 1.4 + roll,
        P = new Path2D(),
        F = new Path2D(),
        gap = U * 0.08;
      let x = x0;
      c.globalAlpha = ga;
      for (let k = 0; k < 3; k++) {
        reefer(c, O, x, ry, U, P, F, k);
        x += U * 1.05 + gap;
      }
      // engine: tender, cab, boiler, stack, domes, drivers
      const ex = x,
        eU = U,
        ey = ry;
      const tender = [
        [ex, ey - eU * 0.48],
        [ex + eU * 0.38, ey - eU * 0.48],
        [ex + eU * 0.38, ey - eU * 0.12],
        [ex, ey - eU * 0.12],
      ];
      if (okAll(ok, tender, 2)) fillPoly(c, tender, paper);
      poly(P, tender, ok);
      for (const s of [0.1, 0.28]) {
        circ(P, ex + eU * s, ey - eU * 0.06, eU * 0.06, ok);
      }
      const cabx = ex + eU * 0.44,
        cab = [
          [cabx, ey - eU * 0.66],
          [cabx + eU * 0.26, ey - eU * 0.66],
          [cabx + eU * 0.26, ey - eU * 0.2],
          [cabx, ey - eU * 0.2],
        ];
      if (okAll(ok, cab, 2)) fillPoly(c, cab, paper);
      poly(P, cab, ok);
      poly(
        P,
        [
          [cabx - eU * 0.03, ey - eU * 0.66],
          [cabx + eU * 0.29, ey - eU * 0.66],
          [cabx + eU * 0.29, ey - eU * 0.7],
          [cabx - eU * 0.03, ey - eU * 0.7],
        ],
        ok,
      );
      poly(
        F,
        [
          [cabx + eU * 0.05, ey - eU * 0.58],
          [cabx + eU * 0.2, ey - eU * 0.58],
          [cabx + eU * 0.2, ey - eU * 0.42],
          [cabx + eU * 0.05, ey - eU * 0.42],
        ],
        ok,
      );
      const bx0 = cabx + eU * 0.26,
        bx1 = bx0 + eU * 0.62,
        bt = ey - eU * 0.48,
        bb = ey - eU * 0.24;
      const boil = [
        [bx0, bt],
        [bx1, bt],
        [bx1, bb],
        [bx0, bb],
      ];
      if (okAll(ok, boil, 2)) fillPoly(c, boil, paper);
      poly(P, boil, ok);
      for (let k = 1; k < 4; k++) L(F, bx0 + ((bx1 - bx0) * k) / 4, bt, bx0 + ((bx1 - bx0) * k) / 4, bb, ok, 4);
      poly(
        P,
        [
          [bx0 + eU * 0.18, bt],
          [bx0 + eU * 0.2, bt - eU * 0.08],
          [bx0 + eU * 0.3, bt - eU * 0.08],
          [bx0 + eU * 0.32, bt],
        ],
        ok,
        0,
      );
      const stx = bx1 - eU * 0.12;
      poly(
        P,
        [
          [stx - eU * 0.04, bt],
          [stx - eU * 0.07, bt - eU * 0.2],
          [stx + eU * 0.07, bt - eU * 0.2],
          [stx + eU * 0.04, bt],
        ],
        ok,
        0,
      );
      poly(
        P,
        [
          [bx1, bb],
          [bx1 + eU * 0.14, ey - eU * 0.02],
          [bx1, ey - eU * 0.02],
        ],
        ok,
        0,
      );
      for (let k = 1; k < 4; k++)
        L(
          F,
          bx1,
          ey - eU * 0.02 - (((bb - ey + eU * 0.02) * -k) / 4) * 0 - (eU * 0.22 * k) / 4,
          bx1 + (eU * 0.14 * k) / 4,
          ey - eU * 0.02,
          ok,
          3,
        );
      const dr = eU * 0.1;
      for (const s of [0.15, 0.38]) circ(P, bx0 + eU * s, ey - dr, dr, ok);
      L(P, bx0 + eU * 0.15, ey - dr, bx0 + eU * 0.38, ey - dr, ok, 4);
      circ(P, bx1 - eU * 0.08, ey - eU * 0.05, eU * 0.05, ok);
      c.lineWidth = lw;
      c.stroke(P);
      c.lineWidth = lw * 0.5;
      c.stroke(F);
      // smoke drifting back over the cars
      const Sm = new Path2D();
      for (let k = 0; k < 11; k++) {
        const t = k / 11,
          q = (((p * 0.8 + t) % 1) + 1) % 1,
          sx2 = stx - q * U * 1.9,
          sy2 = bt - eU * 0.26 - q * U * 0.6 - Math.sin(q * 5 + k) * U * 0.05,
          r = U * (0.035 + 0.1 * q);
        for (let j = 0; j < 3; j++) {
          const ax = sx2 + (j - 1) * r * 0.8,
            ay = sy2 - (j == 1 ? r * 0.35 : 0);
          if (ok(ax, ay, r))
            trace(
              Sm,
              16,
              (tt) => [
                ax + Math.cos(PI * 0.8 + tt * PI * 1.5) * r * 0.7,
                ay + Math.sin(PI * 0.8 + tt * PI * 1.5) * r * 0.7,
              ],
              ok,
              0,
            );
        }
      }
      c.globalAlpha = ga * 0.6;
      c.lineWidth = lw * 0.6;
      c.stroke(Sm);
      c.globalAlpha = ga;
    }
    /* cartouche: timshel */
    {
      const inscription = 'תמשל';
      const tf = Math.max(12, S * 0.135),
        tx = xa + U * 2.3,
        ty = ry - U * 1.55,
        ts = sm(a * 2 - 0.9);
      if (ts > 0.01) {
        c.save();
        c.direction = 'rtl';
        c.font = `${tf}px "Frank Ruhl Libre", "Times New Roman", "DejaVu Sans", serif`;
        const tw = c.measureText(inscription).width,
          bw = tw + tf * 1.6,
          bh = tf * 1.5,
          x = tx - bw / 2,
          y = ty - bh / 2;
        if (
          okAll(
            ok,
            [
              [x, y],
              [x + bw, y],
              [x + bw, y + bh],
              [x, y + bh],
            ],
            3,
          )
        ) {
          c.globalAlpha = ga * ts;
          fillPoly(
            c,
            [
              [x, y],
              [x + bw, y],
              [x + bw, y + bh],
              [x, y + bh],
            ],
            paper,
          );
          c.lineWidth = lw;
          c.strokeRect(x, y, bw, bh);
          c.lineWidth = lw * 0.5;
          c.strokeRect(x + 3, y + 3, bw - 6, bh - 6);
          c.beginPath();
          for (const s of [-1, 1]) {
            const ex = tx + (s * bw) / 2;
            c.moveTo(ex, ty);
            c.quadraticCurveTo(ex + s * tf * 0.6, ty - tf * 0.5, ex + s * tf * 0.9, ty);
            c.quadraticCurveTo(ex + s * tf * 0.6, ty + tf * 0.5, ex, ty);
          }
          c.stroke();
          c.fillStyle = ink;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(inscription, tx, ty);
        }
        c.restore();
      }
    }
    c.globalAlpha = 1;
    c.textBaseline = 'alphabetic';
  }

  K.register('eden', { id: 'ice', label: 'Lettuce on ice', draw: ice });
})();
