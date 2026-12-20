import * as K from '../pen.js';

/* g07 - television, second pass: Looking for Alaska, Arcane, The Good Place, Pantheon, Severance, Sherlock, Ted Lasso.
   Engraved places, props and compositions from each show (research: scripts/research/g07-tv.md). No likenesses, no logos. */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K,
    MONO = K.MONO;

  /* ---------- shared pen: local units u around (X,Y), every stroke lifts at the type ---------- */
  const LW = (O) => Math.max(0.55, 0.78 * O.sc);
  function G(c, O, X, Y, u) {
    const ok = O.ok,
      g = { X, Y, u, c, O, ok };
    g.P = (x, y) => [X + x * u, Y + y * u];
    g.l = (x1, y1, x2, y2) => seg(c, X + x1 * u, Y + y1 * u, X + x2 * u, Y + y2 * u, ok, 0, 5);
    g.pl = (pts, close) => {
      for (let i = 0; i < pts.length - 1; i++) g.l(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (close && pts.length > 2) g.l(pts[pts.length - 1][0], pts[pts.length - 1][1], pts[0][0], pts[0][1]);
    };
    g.r = (x, y, w, h) =>
      g.pl(
        [
          [x, y],
          [x + w, y],
          [x + w, y + h],
          [x, y + h],
        ],
        1,
      );
    g.cv = (n, f) =>
      trace(
        c,
        n,
        (t) => {
          const q = f(t);
          return q ? [X + q[0] * u, Y + q[1] * u] : null;
        },
        ok,
        0,
      );
    g.e = (x, y, rx, ry, a0 = 0, a1 = TAU, rot = 0) => {
      const cr = Math.cos(rot),
        sr = Math.sin(rot);
      g.cv(Math.max(8, Math.ceil((Math.abs(a1 - a0) * Math.max(rx, ry) * u) / 4)), (t) => {
        const an = a0 + (a1 - a0) * t,
          a = Math.cos(an) * rx,
          b = Math.sin(an) * ry;
        return [x + a * cr - b * sr, y + a * sr + b * cr];
      });
    };
    g.path = (pts) => {
      c.beginPath();
      pts.forEach(([x, y], i) => (i ? c.lineTo(X + x * u, Y + y * u) : c.moveTo(X + x * u, Y + y * u)));
      c.closePath();
    };
    /* fills go through their own Path2D so the strokes being collected in the context path survive */
    g.p2 = (pts) => {
      const q = new Path2D();
      pts.forEach(([x, y], i) => (i ? q.lineTo(X + x * u, Y + y * u) : q.moveTo(X + x * u, Y + y * u)));
      q.closePath();
      return q;
    };
    g.e2 = (x, y, rx, ry) => {
      const q = new Path2D();
      q.ellipse(X + x * u, Y + y * u, Math.max(0.1, rx * u), Math.max(0.1, ry * u), 0, 0, TAU);
      return q;
    };
    g.ko = (pts) => {
      if (!O.paper) return;
      c.save();
      c.fillStyle = O.paper;
      c.fill(g.p2(pts));
      c.restore();
    };
    g.kr = (x, y, w, h) =>
      g.ko([
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ]);
    g.ke = (x, y, rx, ry) => {
      if (!O.paper) return;
      c.save();
      c.fillStyle = O.paper;
      c.fill(g.e2(x, y, rx, ry));
      c.restore();
    };
    g.fill = (pts, col, al) => {
      c.save();
      c.globalAlpha *= al;
      c.fillStyle = col;
      c.fill(g.p2(pts));
      c.restore();
    };
    g.fe = (x, y, rx, ry, col, al) => {
      c.save();
      c.globalAlpha *= al;
      c.fillStyle = col;
      c.fill(g.e2(x, y, rx, ry));
      c.restore();
    };
    g.st = (col, w = 1, al = 1) => {
      c.save();
      c.globalAlpha *= al;
      c.strokeStyle = col || O.ink;
      c.lineWidth = LW(O) * w;
      c.stroke();
      c.restore();
      c.beginPath();
    };
    /* hatch the inside of a local polygon (or a Path2D clip) with parallel lines spaced s px at angle ang */
    g.hatch = (pts, s, ang, col, w = 0.8, al = 0.8) => {
      let x0 = 1e9,
        y0 = 1e9,
        x1 = -1e9,
        y1 = -1e9;
      for (const [x, y] of pts) {
        const sx = X + x * u,
          sy = Y + y * u;
        x0 = Math.min(x0, sx);
        x1 = Math.max(x1, sx);
        y0 = Math.min(y0, sy);
        y1 = Math.max(y1, sy);
      }
      const cx = (x0 + x1) / 2,
        cy = (y0 + y1) / 2,
        rr = Math.hypot(x1 - x0, y1 - y0) / 2 + 2,
        ca = Math.cos(ang),
        sa = Math.sin(ang),
        q = new Path2D();
      for (let d = -rr; d <= rr; d += Math.max(1.6, s))
        seg(
          q,
          cx + ca * -rr - sa * d,
          cy + sa * -rr + ca * d,
          cx + ca * rr - sa * d,
          cy + sa * rr + ca * d,
          ok,
          0,
          6,
        );
      c.save();
      c.clip(g.p2(pts));
      c.globalAlpha *= al;
      c.strokeStyle = col || O.ink;
      c.lineWidth = LW(O) * w;
      c.stroke(q);
      c.restore();
    };
    g.tx = (s, x, y, px, font, col, al = 1, rot = 0) => {
      const sx = X + x * u,
        sy = Y + y * u;
      if (!ok(sx, sy, px * 0.55)) return;
      c.save();
      c.globalAlpha *= al;
      c.fillStyle = col || O.ink;
      c.font = `${px}px ${font || MONO}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.translate(sx, sy);
      if (rot) c.rotate(rot);
      c.fillText(s, 0, 0);
      c.restore();
    };
    return g;
  }
  const pre = (c, O) => {
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = O.ink;
    c.lineWidth = LW(O);
    c.beginPath();
  };
  /* the art stage: centre right of the title column, unit sized for phone .. desktop */
  const stage = (O, fx = 0.7, k = 1) => {
    let u = Math.min(O.S * 0.9, O.w * 0.16, O.h * 0.27) * k,
      X = O.w * fx;
    /* long titles: slide right and shrink a little so the subject clears the type */
    const tr = O.r.x + O.r.w + O.S * 0.12,
      rm = O.w - (O.g || 20) * 0.5;
    if (X - 1.7 * u < tr) {
      u = Math.max(u * 0.62, Math.min(u, (rm - tr) / 3.5));
      X = Math.min(Math.max(X, tr + 1.7 * u), rm - 1.8 * u);
    }
    return { X, Y: O.cy, u, dp: cl(O.p - O.i, -1.5, 1.5), a: O.a };
  };
  const reg = (id, v) => K.register(id, v);

  /* =============================== LOOKING FOR ALASKA =============================== */
  reg('alaska', {
    id: 'library',
    label: "Life's Library",
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      // two stacks of paperbacks; bottoms water-stained from the flood; top book open, a labyrinth lifting off its page
      const stacks = [
          { x: -0.15, n: 13, s: 3 },
          { x: 1.15, n: 7, s: 9 },
        ],
        floor = 1.02;
      let topL = null;
      g.l(-1.6, floor, 1.8, floor);
      g.st(O.ink, 0.8, 0.6 * a);
      for (const S of stacks) {
        let y = floor;
        const shown = Math.ceil(S.n * sm(a * 1.25 - (S.s > 5 ? 0.15 : 0)));
        for (let i = 0; i < S.n; i++) {
          const w = 0.78 + R(i, S.s) * 0.4,
            h = 0.075 + R(i, S.s + 1) * 0.07,
            x = S.x + (R(i, S.s + 2) - 0.5) * 0.14 - w / 2,
            d = 0.07;
          if (i >= shown) break;
          const yt = y - h;
          g.kr(x, yt, w, h);
          g.ko([
            [x + w, yt],
            [x + w + d, yt - d * 0.6],
            [x + w + d, y - d * 0.6],
            [x + w, y],
          ]);
          g.r(x, yt, w, h);
          g.pl([
            [x + w, yt],
            [x + w + d, yt - d * 0.6],
            [x + w + d, y - d * 0.6],
            [x + w, y],
          ]);
          if (i == shown - 1 || i == S.n - 1)
            g.pl([
              [x, yt],
              [x + d, yt - d * 0.6],
              [x + w + d, yt - d * 0.6],
            ]);
          const b = 0.05 + R(i, S.s + 3) * 0.05;
          g.l(x + b, yt, x + b, y);
          g.l(x + w - b, yt, x + w - b, y);
          const tl = w * (0.25 + R(i, S.s + 4) * 0.25);
          g.l(x + w / 2 - tl / 2, yt + h / 2, x + w / 2 + tl / 2, yt + h / 2);
          for (let k = 1; k < 4; k++) {
            const py = yt + (h * k) / 4;
            g.l(x + w + 0.008, py - 0.004, x + w + d - 0.01, py - d * 0.6 + 0.004);
          }
          if (i == shown - 1 && S.s == 3) topL = { x: x + w / 2 + d / 2, y: yt - d * 0.3, w };
          y = yt;
        }
        g.st(O.ink, 1, 1);
        const tw = floor - 0.24;
        g.cv(40, (t) => [S.x - 0.55 + t * 1.2, tw + Math.sin(t * 14 + S.s) * 0.012]);
        g.st(O.ink2, 0.9, a * 0.8);
        g.hatch(
          [
            [S.x - 0.55, tw],
            [S.x + 0.65, tw],
            [S.x + 0.65, floor],
            [S.x - 0.55, floor],
          ],
          4.5 * O.sc,
          -0.9,
          O.ink2,
          0.6,
          0.35 * a,
        );
      }
      for (let k = 0; k < 3; k++) g.e(0.4, floor + 0.07, 0.9 + k * 0.25, 0.035 + k * 0.012, PI * 0.05, PI * 0.95);
      g.st(O.ink2, 0.7, 0.5 * a);
      if (topL && a > 0.3) {
        const { x, y } = topL,
          f = sm((a - 0.3) / 0.5);
        for (const s of [-1, 1]) {
          g.cv(16, (t) => [x + s * t * 0.42, y - 0.02 - Math.sin(t * PI) * 0.05 + t * 0.02]);
          g.cv(16, (t) => [x + s * t * 0.42, y + 0.02 - Math.sin(t * PI) * 0.03 + t * 0.025]);
        }
        g.l(x, y - 0.02, x, y + 0.02);
        g.st(O.ink, 1, f);
        const cy = y - 0.42 - 0.08 * f - dp * 0.05,
          rx = 0.46,
          ry = 0.17,
          rot = dp * 0.6;
        for (let i = 0; i < 5; i++) {
          const r = (i + 1) / 5,
            gap = R(i, 51) * TAU + rot * (i % 2 ? 1 : -1);
          g.e(x, cy, rx * r, ry * r, gap + 0.35, gap + TAU * f - 0.05);
        }
        for (let i = 0; i < 9; i++) {
          const an = R(i, 52) * TAU + rot,
            r0 = (1 + Math.floor(R(i, 53) * 4)) / 5,
            r1 = r0 + 0.2;
          g.l(
            x + Math.cos(an) * rx * r0,
            cy + Math.sin(an) * ry * r0,
            x + Math.cos(an) * rx * r1,
            cy + Math.sin(an) * ry * r1,
          );
        }
        g.st(O.acc, 1.15, f);
        for (const s of [-1, 1]) g.cv(14, (t) => [x + s * (0.06 + t * 0.36), y - 0.05 - t * (0.35 + 0.08 * f)]);
        g.st(O.ink2, 0.6, 0.45 * f);
      }
    },
  });
  reg('alaska', {
    id: 'lake',
    label: 'The Lake',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const hz = 0.05,
        x0 = -1.7,
        x1 = 1.75;
      g.cv(120, (t) => {
        const x = x0 + (x1 - x0) * t,
          k = Math.floor(t * 60);
        return [x, hz - 0.12 - R(k, 61) * 0.13 * (0.4 + 0.6 * Math.abs(Math.sin(t * 9)))];
      });
      g.st(O.ink, 0.9, a);
      for (let k = 0; k < 70; k++) {
        const x = x0 + (x1 - x0) * R(k, 62),
          h = 0.06 + R(k, 63) * 0.12;
        g.l(x, hz, x, hz - h);
      }
      g.st(O.ink2, 0.6, 0.55 * a);
      const dx = -0.3 + dp * 0.08,
        dw = 1.25;
      g.kr(dx, hz - 0.13, dw, 0.13);
      g.pl(
        [
          [dx - 0.04, hz - 0.13],
          [dx + dw / 2, hz - 0.21],
          [dx + dw + 0.04, hz - 0.13],
        ],
        1,
      );
      g.r(dx, hz - 0.13, dw, 0.13);
      for (let k = 0; k < 8; k++) {
        const x = dx + 0.07 + k * 0.15;
        g.r(x, hz - 0.095, 0.05, 0.095);
      }
      g.st(O.ink, 0.9, a);
      for (let k = 0; k < 8; k++)
        if (R(k, 64) > 0.5) {
          const x = dx + 0.07 + k * 0.15 + 0.075;
          g.r(x, hz - 0.08, 0.04, 0.035);
        }
      g.st(O.acc, 0.8, a * 0.8);
      for (let k = 0; k < 16; k++) {
        const y = hz + 0.03 + k * k * 0.0032,
          w = 0.4 + R(k, 65) * 0.9,
          xc = x0 + 0.6 + R(k, 66) * (x1 - x0 - 1.2) + dp * 0.1 * ((k % 3) - 1);
        g.l(xc - w / 2, y, xc + w / 2, y);
      }
      g.st(O.ink2, 0.65, 0.6 * a);
      for (let k = 0; k < 4; k++) {
        const x = dx + 0.12 + k * 0.3;
        g.l(x, hz + 0.04 + k * 0.004, x + 0.06, hz + 0.04 + k * 0.004);
      }
      g.st(O.acc, 0.8, a * 0.5);
      const bx = -1.25,
        by = 0.62;
      g.cv(20, (t) => [bx - 0.45 + t * 0.9, by - 0.12 * Math.sin(t * PI)]);
      g.cv(20, (t) => [bx - 0.45 + t * 0.9, by + 0.05 - 0.12 * Math.sin(t * PI)]);
      for (let k = 0; k <= 6; k++) {
        const t = k / 6,
          x = bx - 0.45 + t * 0.9,
          y = by - 0.12 * Math.sin(t * PI);
        g.l(x, y, x, y - 0.14);
      }
      g.cv(20, (t) => [bx - 0.45 + t * 0.9, by - 0.14 - 0.12 * Math.sin(t * PI)]);
      g.l(bx - 0.45, by + 0.05, bx - 0.55, by + 0.32);
      g.l(bx + 0.45, by + 0.05, bx + 0.55, by + 0.32);
      g.st(O.ink, 1, a);
      g.hatch(
        [
          [bx - 0.43, by + 0.06],
          [bx, by - 0.06],
          [bx + 0.43, by + 0.06],
          [bx + 0.5, by + 0.3],
          [bx - 0.5, by + 0.3],
        ],
        3.4 * O.sc,
        0.15,
        O.ink2,
        0.6,
        0.45 * a,
      );
      // the swan, gliding: boat body, folded wing, S-neck, beak in the accent
      const sx = 0.75 + dp * 0.12,
        sy = 0.48,
        s = 0.62 * sm(a * 1.4);
      if (s > 0.02) {
        const sp = ([x, y]) => [sx + x * s, sy + y * s],
          cr = (P) => (t) => {
            const n = P.length - 1,
              q = Math.min(n - 1e-6, t * n),
              i = Math.floor(q),
              f = q - i,
              A = P[Math.max(0, i - 1)],
              B = P[i],
              C = P[i + 1],
              D = P[Math.min(n, i + 2)],
              f2 = f * f,
              f3 = f2 * f,
              w = [
                -0.5 * f3 + f2 - 0.5 * f,
                1.5 * f3 - 2.5 * f2 + 1,
                -1.5 * f3 + 2 * f2 + 0.5 * f,
                0.5 * f3 - 0.5 * f2,
              ];
            return sp([
              A[0] * w[0] + B[0] * w[1] + C[0] * w[2] + D[0] * w[3],
              A[1] * w[0] + B[1] * w[1] + C[1] * w[2] + D[1] * w[3],
            ]);
          };
        const body = [
          [-0.58, -0.2],
          [-0.42, -0.12],
          [-0.1, -0.13],
          [0.2, -0.12],
          [0.4, -0.04],
          [0.36, 0.05],
          [0.1, 0.08],
          [-0.3, 0.07],
          [-0.5, 0],
          [-0.58, -0.2],
        ];
        const bp = [];
        for (let i = 0; i <= 40; i++) bp.push(cr(body)(i / 40).map((v, k) => (v - (k ? Y : X)) / u));
        g.ko(bp);
        g.cv(60, cr(body));
        g.cv(
          30,
          cr([
            [-0.5, -0.14],
            [-0.25, -0.3],
            [0.05, -0.3],
            [0.28, -0.12],
          ]),
        );
        g.cv(
          20,
          cr([
            [-0.4, -0.13],
            [-0.15, -0.22],
            [0.1, -0.2],
          ]),
        );
        g.cv(
          30,
          cr([
            [0.28, -0.1],
            [0.36, -0.3],
            [0.26, -0.52],
            [0.3, -0.74],
            [0.4, -0.8],
          ]),
        );
        g.cv(
          30,
          cr([
            [0.38, -0.06],
            [0.45, -0.3],
            [0.35, -0.52],
            [0.38, -0.7],
            [0.42, -0.74],
          ]),
        );
        g.e(sx + 0.41 * s, sy - 0.78 * s, 0.05 * s, 0.04 * s);
        g.st(O.ink, 1.05, 1);
        g.pl([sp([0.45, -0.8]), sp([0.58, -0.72]), sp([0.45, -0.74])]);
        g.st(O.acc, 1.1, 1);
        for (let k = 0; k < 4; k++) {
          const y = sy + (0.12 + k * 0.05) * s;
          g.l(sx - (0.45 - k * 0.06) * s, y, sx + (0.35 - k * 0.05) * s, y);
        }
        g.st(O.ink2, 0.6, 0.6);
      }
      const fw = [
        [0.0, -0.75, 0.32, 1],
        [1.15, -0.92, 0.24, 2],
        [-0.9, -0.6, 0.2, 3],
      ];
      fw.forEach(([x, y, r, k], j) => {
        const f = sm(a * 1.6 - j * 0.2);
        if (f < 0.02) return;
        const rr = r * f,
          y2 = y - dp * 0.08;
        for (let i = 0; i < 18; i++) {
          const an = (i / 18) * TAU + k;
          g.l(
            x + Math.cos(an) * rr * 0.25,
            y2 + Math.sin(an) * rr * 0.25,
            x + Math.cos(an) * rr,
            y2 + Math.sin(an) * rr + rr * 0.08,
          );
        }
        g.st(j == 1 ? O.acc2 : O.acc, 0.9, f);
        g.cv(12, (t) => [x + Math.sin(t * 5) * 0.01, y2 + rr * 0.25 + (hz - 0.3 - y2 - rr * 0.25) * t]);
        g.st(O.ink2, 0.5, 0.35 * f);
      });
    },
  });

  /* =============================== ARCANE =============================== */
  function deco(g, x, yb, w, h, k) {
    // an Art Deco tower: stepped crown, ribbed shaft
    g.pl([
      [x - w / 2, yb],
      [x - w / 2, yb - h],
    ]);
    g.pl([
      [x + w / 2, yb],
      [x + w / 2, yb - h],
    ]);
    let ww = w,
      yy = yb - h;
    for (let i = 0; i < 3; i++) {
      const nw = ww * 0.72,
        dh = h * 0.07;
      g.pl([
        [x - ww / 2, yy],
        [x - nw / 2, yy],
        [x - nw / 2, yy - dh],
        [x + nw / 2, yy - dh],
        [x + nw / 2, yy],
        [x + ww / 2, yy],
      ]);
      ww = nw;
      yy -= dh;
    }
    if (k % 2) g.e(x, yy, ww / 2, ww * 0.5, PI, TAU);
    else g.l(x, yy, x, yy - h * 0.2);
    g.l(x, yb, x, yb - h * 0.95);
    for (let j = 1; j < 6; j++) {
      const y = yb - (h * j) / 6;
      g.l(x - w / 2, y, x + w / 2, y);
    }
  }
  reg('arcane', {
    id: 'hexgate',
    label: 'The Hexgate',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const gx = 0.2,
        gy = -0.12,
        R0 = 0.86 * (0.6 + 0.4 * sm(a * 1.3)),
        sea = 0.92;
      const tw = [
        [-1.45, 0.55, 0.16, 1.0],
        [-1.12, 0.5, 0.12, 0.7],
        [-0.9, 0.55, 0.2, 1.25],
        [1.25, 0.6, 0.16, 1.1],
        [1.55, 0.6, 0.12, 0.75],
      ];
      tw.forEach(([x, yb, w, h], i) => {
        const f = sm(a * 1.5 - 0.1 * i);
        if (f < 0.02) return;
        deco(g, x + dp * 0.06, yb, w, h * f, i);
      });
      g.st(O.ink2, 0.8, a * 0.8);
      const cliff = [
        [-1.75, sea],
        [-1.7, 0.6],
        [-1.2, 0.52],
        [-0.4, 0.58],
        [0.85, 0.58],
        [1.1, 0.66],
        [1.8, 0.62],
        [1.8, sea],
      ];
      g.ko(cliff);
      g.pl(cliff.slice(1, -1));
      g.st(O.ink, 1.1, a);
      g.hatch(cliff, 3.6 * O.sc, 1.2, O.ink, 0.7, 0.5 * a);
      for (let k = 0; k < 7; k++) {
        const y = sea + 0.02 + k * 0.035,
          o = (R(k, 71) - 0.5) * 0.6 + dp * 0.1;
        for (let j = 0; j < 4; j++) {
          const x = -1.6 + j * 0.9 + o;
          g.cv(10, (t) => [x + t * 0.32, y + Math.sin(t * TAU) * 0.008]);
        }
      }
      g.st(O.ink2, 0.6, 0.5 * a);
      const leg = [
          [gx - R0 * 0.62, gy + R0 * 0.74],
          [gx - R0 * 0.95, 0.58],
          [gx - R0 * 0.45, 0.58],
        ],
        leg2 = leg.map(([x, y]) => [2 * gx - x, y]);
      g.ko([...leg, [gx - R0 * 0.3, gy + R0 * 0.9]]);
      g.ko([...leg2, [gx + R0 * 0.3, gy + R0 * 0.9]]);
      g.pl(leg, 0);
      g.pl(leg2, 0);
      g.l(gx - R0 * 0.45, 0.58, gx - R0 * 0.3, gy + R0 * 0.93);
      g.l(gx + R0 * 0.45, 0.58, gx + R0 * 0.3, gy + R0 * 0.93);
      g.r(gx - R0 * 1.05, 0.58, R0 * 2.1, 0.04);
      g.st(O.ink, 1.1, a);
      g.hatch([...leg, [gx - R0 * 0.3, gy + R0 * 0.9]], 3 * O.sc, 0.4, O.ink2, 0.6, 0.5 * a);
      g.e(gx, gy, R0, R0);
      g.e(gx, gy, R0 * 0.86, R0 * 0.86);
      g.e(gx, gy, R0 * 0.62, R0 * 0.62);
      g.st(O.ink, 1.25, a);
      for (let i = 0; i < 36; i++) {
        const an = (i / 36) * TAU;
        g.l(
          gx + Math.cos(an) * R0 * 0.86,
          gy + Math.sin(an) * R0 * 0.86,
          gx + Math.cos(an) * R0,
          gy + Math.sin(an) * R0,
        );
      }
      g.st(O.ink, 0.7, a);
      const rot = dp * 0.7 + a * 0.6;
      for (let i = 0; i < 12; i++) {
        const an = (i / 12) * TAU + rot;
        g.e(gx, gy, R0 * 0.74, R0 * 0.74, an + 0.06, an + TAU / 12 - 0.06);
        g.l(
          gx + Math.cos(an + 0.06) * R0 * 0.66,
          gy + Math.sin(an + 0.06) * R0 * 0.66,
          gx + Math.cos(an + 0.06) * R0 * 0.82,
          gy + Math.sin(an + 0.06) * R0 * 0.82,
        );
        const am = an + TAU / 24;
        g.r(gx + Math.cos(am) * R0 * 0.74 - 0.02, gy + Math.sin(am) * R0 * 0.74 - 0.02, 0.04, 0.04);
      }
      g.st(O.ink, 0.8, a);
      const cx = gx,
        cy = gy - R0 - 0.02,
        cr = R0 * 0.2;
      g.ke(cx, cy, cr, cr);
      g.e(cx, cy, cr, cr);
      g.e(cx, cy, cr * 0.8, cr * 0.8);
      for (let i = 0; i < 12; i++) {
        const an = (i / 12) * TAU;
        g.l(
          cx + Math.cos(an) * cr * 0.66,
          cy + Math.sin(an) * cr * 0.66,
          cx + Math.cos(an) * cr * 0.78,
          cy + Math.sin(an) * cr * 0.78,
        );
      }
      const hA = -PI / 2 + dp * 0.5,
        mA = -PI / 2 + dp * 3;
      g.l(cx, cy, cx + Math.cos(hA) * cr * 0.45, cy + Math.sin(hA) * cr * 0.45);
      g.l(cx, cy, cx + Math.cos(mA) * cr * 0.65, cy + Math.sin(mA) * cr * 0.65);
      g.st(O.ink, 1, a);
      const f = sm(a * 1.4 - 0.4);
      if (f > 0.02) {
        for (let i = 0; i < 24; i++) {
          const an = (i / 24) * TAU - rot * 0.5;
          g.l(
            gx + Math.cos(an) * R0 * 0.1,
            gy + Math.sin(an) * R0 * 0.1,
            gx + Math.cos(an) * R0 * 0.6 * f,
            gy + Math.sin(an) * R0 * 0.6 * f,
          );
        }
        g.st(O.acc, 0.7, f * 0.6);
        g.e(gx, gy, R0 * 0.6, R0 * 0.6);
        g.e(gx, gy, R0 * 0.3 * f, R0 * 0.3 * f);
        g.st(O.acc, 1.1, f);
      }
      const ax = gx - 1.3 + (dp + 1) * 0.75 + a * 0.3,
        ay = gy - 0.1,
        s = 0.22;
      g.ke(ax, ay, s * 1.6, s * 0.48);
      g.e(ax, ay, s * 1.6, s * 0.48);
      for (let k = -2; k <= 2; k++) g.e(ax, ay, s * 1.6 * Math.cos(k * 0.45), s * 0.48, -PI / 2, PI / 2, 0);
      g.l(ax - s * 1.6, ay, ax - s * 2, ay - s * 0.35);
      g.l(ax - s * 1.6, ay, ax - s * 2, ay + s * 0.35);
      g.l(ax - s * 2, ay - s * 0.35, ax - s * 2, ay + s * 0.35);
      g.r(ax - s * 0.5, ay + s * 0.6, s, s * 0.22);
      g.l(ax - s * 0.4, ay + s * 0.44, ax - s * 0.45, ay + s * 0.6);
      g.l(ax + s * 0.4, ay + s * 0.44, ax + s * 0.45, ay + s * 0.6);
      g.st(O.ink, 0.9, a);
    },
  });
  reg('arcane', {
    id: 'bridge',
    label: 'Bridge of Progress',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const by = -0.02,
        x0 = -1.65,
        x1 = 1.75;
      const tw = [
        [-1.35, 0.14, 1.0],
        [-1.0, 0.2, 1.35],
        [-0.62, 0.12, 0.85],
        [-0.3, 0.22, 1.15],
        [0.55, 0.14, 0.95],
        [0.9, 0.24, 1.4],
        [1.3, 0.15, 1.0],
        [1.58, 0.12, 0.7],
      ];
      tw.forEach(([x, w, h], i) => {
        const f = sm(a * 1.5 - 0.08 * i);
        if (f > 0.02) deco(g, x - dp * 0.05, by - 0.12, w, h * 0.85 * f, i + 3);
      });
      g.st(O.ink, 0.85, a);
      for (let i = 0; i < tw.length; i++) {
        const [x, w, h] = tw[i];
        for (let k = 0; k < 4; k++)
          if (R(i, k + 80) > 0.55) {
            const y = by - 0.2 - k * h * 0.18;
            g.r(x - dp * 0.05 - w * 0.2, y - 0.03, w * 0.12, 0.03);
          }
      }
      g.st(O.acc, 0.8, a * 0.7);
      g.kr(x0, by - 0.12, x1 - x0, 0.2);
      g.l(x0, by - 0.12, x1, by - 0.12);
      g.l(x0, by, x1, by);
      g.l(x0, by + 0.07, x1, by + 0.07);
      for (let x = x0 + 0.03; x < x1; x += 0.055) g.l(x, by - 0.11, x, by - 0.01);
      for (let k = 0; k < 5; k++) {
        const xa = x0 + 0.1 + k * 0.7;
        g.e(xa + 0.3, by + 0.07, 0.3, 0.3, 0, PI);
        g.l(xa, by + 0.07, xa, by + 0.42);
        g.l(xa + 0.6, by + 0.07, xa + 0.6, by + 0.42);
      }
      g.st(O.ink, 1, a);
      const statue = (x, s) => {
        const yb = by - 0.12;
        g.ko([
          [x - 0.1, yb],
          [x - 0.1, yb - 0.12],
          [x + 0.1, yb - 0.12],
          [x + 0.1, yb],
        ]);
        g.r(x - 0.1, yb - 0.12, 0.2, 0.12);
        g.r(x - 0.12, yb - 0.15, 0.24, 0.03);
        const h = 0.62 * sm(a * 1.3);
        const pts = [
          [x - 0.07, yb - 0.15],
          [x - 0.09, yb - 0.15 - h * 0.55],
          [x - 0.05, yb - 0.15 - h * 0.82],
          [x + 0.05 * s, yb - 0.15 - h * 0.82],
          [x + 0.09, yb - 0.15 - h * 0.5],
          [x + 0.07, yb - 0.15],
        ];
        g.ko(pts);
        g.pl(pts);
        g.e(x, yb - 0.15 - h * 0.9, 0.045, 0.06);
        g.l(x + 0.06 * s, yb - 0.15 - h * 0.75, x + 0.2 * s, yb - 0.15 - h * 1.02);
        g.l(x + 0.2 * s, yb - 0.15 - h * 1.02, x + 0.2 * s, yb - 0.15 - h * 1.12);
        for (let k = 1; k < 5; k++)
          g.cv(8, (t) => [x - 0.07 + t * 0.14, yb - 0.15 - h * 0.12 * k + Math.sin(t * PI) * 0.015]);
      };
      statue(-0.95, 1);
      statue(0.45, -1);
      g.st(O.ink, 1, a);
      const ct = 1.3,
        ch = 0.95 * sm(a * 1.2);
      g.kr(ct - 0.1, by - 0.12 - ch, 0.2, ch);
      g.r(ct - 0.1, by - 0.12 - ch, 0.2, ch);
      g.pl([
        [ct - 0.12, by - 0.12 - ch],
        [ct, by - 0.24 - ch],
        [ct + 0.12, by - 0.12 - ch],
      ]);
      g.e(ct, by - 0.12 - ch * 0.8, 0.07, 0.07);
      g.l(ct, by - 0.12 - ch * 0.8, ct + 0.04, by - 0.12 - ch * 0.83);
      g.l(ct, by - 0.12 - ch * 0.8, ct, by - 0.12 - ch * 0.86);
      g.st(O.ink, 1, a);
      const zl = [
          [x0, 0.15],
          [-1.3, 0.25],
          [-1.38, 0.5],
          [-1.1, 0.62],
          [-1.22, 0.95],
          [x0, 0.95],
        ],
        zr = [
          [x1, 0.15],
          [1.42, 0.22],
          [1.5, 0.48],
          [1.2, 0.6],
          [1.32, 0.95],
          [x1, 0.95],
        ];
      for (const z of [zl, zr]) {
        g.pl(z.slice(0, -1));
        g.st(O.ink, 1, a);
        g.hatch(z, 3.2 * O.sc, 0.9, O.ink2, 0.6, 0.5 * a);
      }
      const pipes = [
        [
          [-1.3, 0.3],
          [-0.6, 0.3],
          [-0.6, 0.5],
          [0.4, 0.5],
        ],
        [
          [1.45, 0.36],
          [0.9, 0.36],
          [0.9, 0.7],
          [-0.2, 0.7],
          [-0.2, 0.95],
        ],
        [
          [-1.15, 0.8],
          [-0.5, 0.8],
          [-0.5, 0.95],
        ],
      ];
      for (const P of pipes) {
        g.pl(P);
        g.pl(P.map(([x, y]) => [x, y + 0.03]));
        for (let i = 0; i < P.length - 1; i++) {
          const [xa, ya] = P[i],
            [xb, yb] = P[i + 1];
          for (let t = 0.25; t < 1; t += 0.25) {
            const x = xa + (xb - xa) * t,
              y = ya + (yb - ya) * t;
            xa == xb ? g.l(x - 0.02, y, x + 0.05, y) : g.l(x, y - 0.015, x, y + 0.045);
          }
        }
      }
      g.st(O.ink, 0.85, a);
      for (let k = 0; k < 3; k++) {
        const x = -0.1 + k * 0.35,
          yb = 0.95;
        g.r(x, yb - 0.32 - k * 0.05, 0.07, 0.32 + k * 0.05);
        g.cv(20, (t) => [x + 0.035 + Math.sin(t * 6 + dp * 2 + k) * 0.05 * t, yb - 0.37 - k * 0.05 - t * 0.35]);
      }
      g.st(O.ink, 0.8, a);
      for (let k = 0; k < 5; k++) {
        const y = 0.38 + k * 0.11;
        g.cv(30, (t) => [-1.2 + t * 2.5, y + Math.sin(t * 9 + k + dp * 1.5) * 0.012]);
      }
      g.st(O.acc2, 0.7, a * 0.45);
      for (let k = 0; k < 7; k++) {
        const x = -1.1 + R(k, 81) * 2.3,
          y = 0.42 + R(k, 82) * 0.45;
        g.r(x, y, 0.05, 0.035);
      }
      g.st(O.acc2, 1, a * 0.85);
    },
  });
  reg('arcane', {
    id: 'hexcore',
    label: 'The Hexcore',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const cx = 0.1,
        cy = -0.22 + Math.sin(dp * 2) * 0.04,
        f = sm(a * 1.3);
      const bt = 0.62;
      g.kr(-1.5, bt, 3.1, 0.07);
      g.r(-1.5, bt, 3.1, 0.07);
      g.l(-1.35, bt + 0.07, -1.35, 1.0);
      g.l(1.45, bt + 0.07, 1.45, 1.0);
      g.l(-1.35, 0.9, 1.45, 0.9);
      g.st(O.ink, 1, a);
      g.hatch(
        [
          [-1.5, bt],
          [1.6, bt],
          [1.6, bt + 0.07],
          [-1.5, bt + 0.07],
        ],
        2.6 * O.sc,
        0,
        O.ink2,
        0.5,
        0.5 * a,
      );
      const gear = (x, y, r, n, rot) => {
        g.cv(n * 8, (t) => {
          const an = t * TAU + rot,
            k = Math.floor(t * n * 2) % 2;
          return [x + Math.cos(an) * r * (k ? 1 : 0.82), y + Math.sin(an) * r * (k ? 1 : 0.82) * 0.45];
        });
        g.e(x, y, r * 0.3, r * 0.13);
      };
      gear(-1.0, bt - 0.04, 0.22, 10, dp);
      gear(-0.62, bt - 0.03, 0.13, 8, -dp * 1.6);
      g.st(O.ink, 0.85, a);
      g.r(0.85, bt - 0.04, 0.5, 0.04);
      g.r(0.95, bt - 0.08, 0.3, 0.04);
      g.st(O.ink, 0.8, a);
      const ch = 0.46 * f,
        cw = 0.17 * f;
      const cr = [
        [cx, cy - ch],
        [cx + cw, cy - ch * 0.45],
        [cx + cw, cy + ch * 0.45],
        [cx, cy + ch],
        [cx - cw, cy + ch * 0.45],
        [cx - cw, cy - ch * 0.45],
      ];
      if (f > 0.02) {
        g.ko(cr);
        g.fill(cr, O.acc, 0.25);
        g.pl(cr, 1);
        g.l(cx, cy - ch, cx, cy + ch);
        g.l(cx - cw, cy - ch * 0.45, cx + cw * 0.2, cy - ch * 0.1);
        g.l(cx + cw * 0.2, cy - ch * 0.1, cx + cw, cy - ch * 0.45);
        g.l(cx + cw * 0.2, cy - ch * 0.1, cx + cw * 0.2, cy + ch * 0.6);
        g.st(O.acc, 1.2, 1);
      }
      const rings = [
        [0.78, 0.24, 0.0, 12],
        [0.62, 0.5, 1.1, 9],
        [0.92, 0.34, -0.9, 13],
      ];
      rings.forEach(([r, tl, tilt, n], j) => {
        const rr = r * f,
          ct = Math.cos(tilt),
          stt = Math.sin(tilt),
          spin = dp * (j % 2 ? -0.8 : 0.8) + a * 1.2 + j;
        const pt = (an) => {
          const x = Math.cos(an) * rr,
            y = Math.sin(an) * rr * tl;
          return [cx + x * ct - y * stt, cy + x * stt + y * ct];
        };
        g.cv(60, (t) => pt(t * TAU));
        g.st(O.ink2, 0.55, a * 0.5);
        for (let i = 0; i < n; i++) {
          const an = (i / n) * TAU + spin,
            [x, y] = pt(an),
            front = Math.sin(an) > 0,
            s = 0.06 * (front ? 1.15 : 0.75);
          g.kr(x - s, y - s, s * 2, s * 2);
          g.r(x - s, y - s, s * 2, s * 2);
          const k = Math.floor(R(i, j + 90) * 3);
          if (k == 0) g.l(x - s * 0.5, y, x + s * 0.5, y);
          else if (k == 1) {
            g.l(x, y - s * 0.5, x, y + s * 0.5);
            g.l(x - s * 0.4, y + s * 0.2, x + s * 0.4, y + s * 0.2);
          } else g.e(x, y, s * 0.4, s * 0.4);
        }
        g.st(O.ink, 0.85, a);
      });
      for (let i = 0; i < 16; i++) {
        const an = (i / 16) * TAU + dp;
        g.l(
          cx + Math.cos(an) * 0.26 * f,
          cy + Math.sin(an) * 0.26 * f,
          cx + Math.cos(an) * 0.5 * f,
          cy + Math.sin(an) * 0.5 * f,
        );
      }
      g.st(O.acc, 0.6, a * 0.6);
      g.pl([
        [cx - 0.18, bt],
        [cx - 0.08, bt - 0.12],
        [cx + 0.08, bt - 0.12],
        [cx + 0.18, bt],
      ]);
      g.e(cx, bt - 0.12, 0.08, 0.025);
      g.st(O.ink, 0.9, a);
      for (let k = 0; k < 3; k++) g.e(cx, bt - 0.16 - k * 0.06, 0.05 + k * 0.02, 0.012, 0, PI);
      g.st(O.acc, 0.6, a * 0.5);
    },
  });

  /* =============================== THE GOOD PLACE =============================== */
  reg('goodplace', {
    id: 'bearimy',
    label: 'Jeremy Bearimy',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const bx = -1.45,
        bw = 3.0,
        byy = -0.78,
        bh = 1.5;
      g.kr(bx - 0.06, byy - 0.06, bw + 0.12, bh + 0.12);
      g.r(bx - 0.06, byy - 0.06, bw + 0.12, bh + 0.12);
      g.r(bx, byy, bw, bh);
      g.st(O.ink, 1.1, a);
      g.hatch(
        [
          [bx - 0.06, byy - 0.06],
          [bx + bw + 0.06, byy - 0.06],
          [bx + bw, byy],
          [bx, byy],
        ],
        2.5 * O.sc,
        0,
        O.ink2,
        0.5,
        0.45 * a,
      );
      for (let k = 0; k < 5; k++) {
        const x = bx + 0.3 + R(k, 101) * (bw - 0.6),
          y = byy + 0.15 + R(k, 102) * (bh - 0.3);
        g.cv(16, (t) => [x + t * 0.5, y + Math.sin(t * 3) * 0.03]);
      }
      g.st(O.ink2, 4, 0.05 * a);
      const ty = byy + bh + 0.06;
      g.r(bx - 0.1, ty, bw + 0.2, 0.06);
      g.r(bx + bw * 0.62, ty - 0.05, 0.2, 0.05);
      g.r(bx + bw * 0.75, ty - 0.03, 0.14, 0.03);
      g.r(bx + 0.4, ty - 0.025, 0.12, 0.025);
      g.st(O.ink, 0.9, a);
      const L = 2.45,
        sx = bx + 0.28,
        sy = byy + bh * 0.64,
        f = sm(a * 1.25);
      // cursive loops: tall for J and B, a descender at the y, the stroke doubling back on itself like the drawing
      const H = [0.55, 0.18, 0.2, 0.16, 0.2, 0.18, 0.5, 0.18, 0.2, 0.16, 0.22, 0.18, 0.2],
        path = (t) => {
          const n = H.length,
            q = t * n,
            i = Math.min(n - 1, Math.floor(q)),
            fr = q - i,
            s = fr * TAU;
          const h = H[i],
            r = 0.085;
          let y = (-(1 - Math.cos(s)) / 2) * h;
          if (i == n - 1 && fr > 0.5)
            y = (fr - 0.5) * 2 * 0.32 * Math.sin((fr - 0.5) * PI) + y * (1 - (fr - 0.5) * 2);
          return [sx + t * L - Math.sin(s) * r, sy + y];
        };
      g.cv(Math.round(300 * f) + 2, (t) => path(t * f));
      g.st(O.ink, 1.6, 1);
      [0.27, 0.42, 0.58, 0.88].forEach((t) => {
        if (t > f) return;
        const [x, y] = path(t);
        g.l(x, y + 0.06, x, y + 0.14);
        g.cv(8, (q) => [x - 0.04 + q * 0.08, y + 0.17 + Math.sin(q * PI) * 0.01]);
      });
      g.st(O.ink, 0.8, a);
      const iT = 0.73;
      if (f > iT) {
        const [x, y] = path(iT),
          k = sm((f - iT) / 0.2);
        g.fe(x + 0.02, y - 0.42 - dp * 0.04, 0.045 * k, 0.045 * k, O.acc, 1);
        g.e(x + 0.02, y - 0.42 - dp * 0.04, 0.06 * k, 0.06 * k);
        g.st(O.acc, 0.8, k);
      }
    },
  });
  reg('goodplace', {
    id: 'square',
    label: 'The Neighborhood',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const gy = 0.3;
      const shops = [
        [-1.6, 0.5, 0.62, 0],
        [-1.08, 0.42, 0.82, 1],
        [-0.64, 0.55, 0.6, 2],
        [-0.07, 0.46, 0.92, 3],
        [0.41, 0.5, 0.66, 4],
        [0.93, 0.48, 0.78, 5],
        [1.43, 0.38, 0.6, 6],
      ];
      shops.forEach(([x, w, h, k], i) => {
        const f = sm(a * 1.5 - i * 0.07);
        if (f < 0.02) return;
        const hh = h * f,
          yt = gy - hh;
        g.kr(x, yt, w, hh);
        g.r(x, yt, w, hh);
        if (k % 3 == 0)
          g.pl([
            [x - 0.02, yt],
            [x + w / 2, yt - 0.16 * f],
            [x + w + 0.02, yt],
          ]);
        else if (k % 3 == 1) {
          g.r(x - 0.02, yt - 0.05, w + 0.04, 0.05);
          for (let j = 0; j < 5; j++) g.e(x + (w * (j + 0.5)) / 5, yt - 0.05, w / 10, 0.03, PI, TAU);
        } else g.e(x + w / 2, yt, w / 2, 0.12 * f, PI, TAU);
        const ay = yt + hh * 0.45;
        g.l(x + 0.02, ay + 0.05, x + w - 0.02, ay + 0.05);
        g.r(x + w * 0.12, ay + 0.08, w * 0.32, gy - ay - 0.08);
        g.r(x + w * 0.55, ay + 0.08, w * 0.33, gy - ay - 0.2);
        for (let j = 0; j < 2; j++) g.r(x + w * (0.18 + j * 0.4), yt + hh * 0.12, w * 0.22, hh * 0.2);
      });
      g.st(O.ink, 0.9, a);
      shops.forEach(([x, w, h], i) => {
        const f = sm(a * 1.5 - i * 0.07);
        if (f < 0.02) return;
        const ay = gy - h * f + h * f * 0.45,
          n = 6;
        for (let j = 0; j < n; j += 2) {
          const xa = x + (w * j) / n,
            xb = x + (w * (j + 1)) / n;
          g.fill(
            [
              [xa, ay - 0.05],
              [xb, ay - 0.05],
              [xb + 0.02, ay + 0.06],
              [xa + 0.02, ay + 0.06],
            ],
            O.acc,
            0.55,
          );
        }
        g.pl(
          [
            [x, ay - 0.05],
            [x + w, ay - 0.05],
            [x + w + 0.02, ay + 0.06],
            [x + 0.02, ay + 0.06],
          ],
          1,
        );
      });
      g.st(O.ink, 0.8, a);
      const fy = shops[3],
        f3 = sm(a * 1.5 - 0.3);
      if (f3 > 0.05) {
        const x = fy[0] + fy[1] / 2,
          y = gy - fy[2] * f3 - 0.02;
        g.pl(
          [
            [x - 0.09, y - 0.12],
            [x, y + 0.0],
            [x + 0.09, y - 0.12],
          ],
          1,
        );
        for (let k = 0; k < 3; k++) g.e(x, y - 0.15 - k * 0.065, 0.11 - k * 0.03, 0.04, PI * 0.05, PI * 2.05);
        g.cv(6, (t) => [x + t * 0.02, y - 0.33 - t * 0.04]);
        g.st(O.acc, 1.1, f3);
        for (let k = 1; k < 4; k++) g.l(x - 0.09 + k * 0.045, y - 0.12, x, y);
        g.st(O.acc, 0.6, f3);
      }
      g.l(-1.7, gy, 1.85, gy);
      for (let k = 1; k < 6; k++) {
        const y = gy + k * k * 0.022;
        g.l(-1.7, y, 1.85, y);
      }
      for (let k = -6; k <= 6; k++) g.l(0.12 + k * 0.12, gy, 0.12 + k * 0.55, gy + 0.6);
      g.st(O.ink2, 0.6, 0.5 * a);
      const fx = 0.12,
        fb = 0.66,
        ff = sm(a * 1.3);
      g.ke(fx, fb, 0.55, 0.1);
      g.e(fx, fb, 0.55, 0.1);
      g.e(fx, fb - 0.08, 0.55, 0.1, PI, TAU);
      g.l(fx - 0.55, fb, fx - 0.55, fb - 0.08);
      g.l(fx + 0.55, fb, fx + 0.55, fb - 0.08);
      g.l(fx - 0.04, fb - 0.08, fx - 0.04, fb - 0.36 * ff);
      g.l(fx + 0.04, fb - 0.08, fx + 0.04, fb - 0.36 * ff);
      g.e(fx, fb - 0.36 * ff, 0.26, 0.05);
      g.e(fx, fb - 0.36 * ff, 0.26, 0.05, 0, PI);
      g.l(fx, fb - 0.38 * ff, fx, fb - 0.56 * ff);
      g.e(fx, fb - 0.58 * ff, 0.1, 0.025);
      g.st(O.ink, 1, a);
      for (const s of [-1, 1]) {
        g.cv(16, (t) => [fx + s * t * 0.36, fb - 0.58 * ff - 0.12 * Math.sin(t * PI * 0.9) * ff + t * 0.2]);
        g.cv(16, (t) => [fx + s * (0.26 + t * 0.22), fb - 0.36 * ff - 0.05 * Math.sin(t * PI) + t * 0.28]);
      }
      g.st(O.ink2, 0.8, ff);
      const posts = [-1.45, -0.35, 0.75, 1.7];
      posts.forEach((x) => {
        g.l(x, gy + 0.5, x, gy - 0.25);
        g.e(x, gy - 0.27, 0.03, 0.03);
      });
      g.st(O.ink, 0.9, a);
      for (let i = 0; i < posts.length - 1; i++) {
        const xa = posts[i],
          xb = posts[i + 1],
          sw = 0.12 + 0.03 * Math.sin(dp * 2 + i);
        g.cv(20, (t) => [xa + (xb - xa) * t, gy - 0.25 + Math.sin(t * PI) * sw]);
      }
      g.st(O.ink, 0.6, a * 0.8);
      for (let i = 0; i < posts.length - 1; i++) {
        const xa = posts[i],
          xb = posts[i + 1],
          sw = 0.12 + 0.03 * Math.sin(dp * 2 + i);
        for (let k = 1; k < 8; k++) {
          const t = k / 8;
          g.fe(
            xa + (xb - xa) * t,
            gy - 0.22 + Math.sin(t * PI) * sw,
            0.016,
            0.016,
            O.acc,
            a * (R(k, i + 110) > 0.3 ? 1 : 0.4),
          );
        }
      }
    },
  });
  reg('goodplace', {
    id: 'door',
    label: 'The Door',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const gy = 0.5,
        dx = 0.3,
        dw = 0.42,
        dh = 1.05;
      const trees = [
        [-1.55, 1.5, 0.11],
        [-1.2, 1.25, 0.08],
        [-0.7, 1.6, 0.1],
        [1.05, 1.45, 0.09],
        [1.4, 1.7, 0.12],
        [1.75, 1.3, 0.08],
      ];
      trees.forEach(([x, h, w], i) => {
        const f = sm(a * 1.6 - i * 0.06),
          yb = gy + 0.08 + R(i, 121) * 0.14,
          xx = x + dp * 0.08 * (i % 2 ? 1 : -1);
        if (f < 0.02) return;
        g.l(xx - w / 2, yb, xx - w * 0.35, yb - h * f);
        g.l(xx + w / 2, yb, xx + w * 0.35, yb - h * f);
        for (let k = 0; k < 6; k++) {
          const bx = xx - w * 0.3 + R(k, i + 122) * w * 0.5,
            by = yb - R(k, i + 123) * h * f;
          g.l(bx, by, bx, by + 0.08);
        }
        const cy = yb - h * f,
          r = 0.3 + R(i, 124) * 0.12;
        g.cv(40, (t) => {
          const an = t * TAU,
            k = 1 + 0.12 * Math.sin(an * 7 + i);
          return [xx + Math.cos(an) * r * k, cy + Math.sin(an) * r * 0.7 * k];
        });
      });
      g.st(O.ink, 0.85, a);
      const bank = (o, t) => [-1.0 + o + t * 1.1 + Math.sin(t * 4) * 0.18, 1.02 - t * 0.45];
      g.cv(30, (t) => bank(0, t));
      g.cv(30, (t) => bank(0.38 - 0.25 * t, t));
      g.st(O.ink, 0.9, a);
      for (let k = 0; k < 9; k++) {
        const t = (k + 0.5) / 9,
          [x, y] = bank(0.08, t),
          w = (0.32 - 0.25 * t) * 0.6;
        g.l(x + 0.03, y, x + 0.03 + w, y);
      }
      g.st(O.ink2, 0.6, 0.6 * a);
      g.l(-1.7, gy + 0.08, 1.85, gy + 0.08);
      for (let k = 0; k < 26; k++) {
        const x = -1.6 + R(k, 125) * 3.3,
          y = gy + 0.12 + R(k, 126) * 0.4;
        g.l(x, y, x + 0.02, y - 0.04);
        g.l(x + 0.03, y, x + 0.03, y - 0.05);
      }
      g.st(O.ink2, 0.6, 0.5 * a);
      const f = sm(a * 1.4 - 0.2),
        tp = gy - dh;
      if (f > 0.02) {
        for (let i = 0; i < 22; i++) {
          const an = -PI / 2 + (i / 21 - 0.5) * 2.6,
            len = (0.7 + R(i, 127) * 0.6) * f;
          g.l(
            dx + Math.cos(an) * 0.25,
            tp + dh * 0.45 + Math.sin(an) * 0.25,
            dx + Math.cos(an) * len * 1.3,
            tp + dh * 0.45 + Math.sin(an) * len,
          );
        }
        g.st(O.acc, 0.6, f * 0.55);
        g.fill(
          [
            [dx - dw / 2, gy],
            [dx - dw / 2, tp + dw / 2],
            [dx + dw / 2, tp + dw / 2],
            [dx + dw / 2, gy],
          ],
          O.acc,
          0.18 * f,
        );
        g.fill(
          [
            [dx - dw / 2, gy + 0.01],
            [dx + dw / 2, gy + 0.01],
            [dx + dw * 1.4, gy + 0.3],
            [dx - dw * 1.4, gy + 0.3],
          ],
          O.acc,
          0.12 * f,
        );
      }
      const fr = 0.07;
      g.l(dx - dw / 2, gy, dx - dw / 2, tp + dw / 2);
      g.l(dx + dw / 2, gy, dx + dw / 2, tp + dw / 2);
      g.e(dx, tp + dw / 2, dw / 2, dw / 2, PI, TAU);
      g.l(dx - dw / 2 - fr, gy, dx - dw / 2 - fr, tp + dw / 2);
      g.l(dx + dw / 2 + fr, gy, dx + dw / 2 + fr, tp + dw / 2);
      g.e(dx, tp + dw / 2, dw / 2 + fr, dw / 2 + fr, PI, TAU);
      g.r(dx - dw / 2 - fr - 0.03, gy, dw + fr * 2 + 0.06, 0.03);
      g.st(O.ink, 1.2, a);
      for (let k = 0; k < 7; k++) {
        const an = PI + ((k + 0.5) / 7) * PI;
        g.l(
          dx + (Math.cos(an) * dw) / 2,
          tp + dw / 2 + (Math.sin(an) * dw) / 2,
          dx + Math.cos(an) * (dw / 2 + fr),
          tp + dw / 2 + Math.sin(an) * (dw / 2 + fr),
        );
      }
      g.st(O.ink, 0.7, a);
      for (let k = 0; k < 12; k++) {
        const x = -1 + R(k, 128) * 2.6,
          y = -0.6 + R(k, 129) * 0.9 + Math.sin(dp * 3 + k) * 0.04;
        g.fe(x, y, 0.012, 0.012, O.acc, a * f);
      }
    },
  });

  /* =============================== PANTHEON =============================== */
  /* brain in left profile: frontal lobe left, occipital right, temporal lobe below; a smooth closed spline */
  const BR = [
    [-0.85, 0.15],
    [-1, -0.15],
    [-0.78, -0.55],
    [-0.22, -0.74],
    [0.4, -0.66],
    [0.84, -0.36],
    [0.96, 0],
    [0.78, 0.2],
    [0.45, 0.24],
    [0.12, 0.42],
    [-0.35, 0.38],
    [-0.62, 0.3],
  ];
  function brainShape(t) {
    const n = BR.length,
      q = (((t % 1) + 1) % 1) * n,
      i = Math.floor(q),
      f = q - i,
      P = (k) => BR[(i + k + n) % n],
      f2 = f * f,
      f3 = f2 * f;
    const w = [
      -0.5 * f3 + f2 - 0.5 * f,
      1.5 * f3 - 2.5 * f2 + 1,
      -1.5 * f3 + 2 * f2 + 0.5 * f,
      0.5 * f3 - 0.5 * f2,
    ];
    let x = 0,
      y = 0;
    [-1, 0, 1, 2].forEach((k, j) => {
      x += P(k)[0] * w[j];
      y += P(k)[1] * w[j];
    });
    return [x * 0.74, y * 0.68];
  }
  reg('pantheon', {
    id: 'scan',
    label: 'The Scan',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const bx = -0.72,
        by = -0.08,
        f = sm(a * 1.2),
        L = Math.floor(f * 5),
        sc = 1 - L * 0.04,
        B = (x, y) => [bx + x * 0.74 * sc, by + y * 0.68 * sc];
      const out = [];
      for (let i = 0; i <= 96; i++) {
        const [x, y] = brainShape(i / 96);
        out.push([bx + x, by + y]);
      }
      const shell = (k) => out.map(([x, y]) => [bx + (x - bx) * k, by + (y - by) * k]);
      // cerebellum and stem, behind
      const [cbx, cby] = B(0.6, 0.36);
      g.ke(cbx, cby, 0.2, 0.11);
      g.e(cbx, cby, 0.2, 0.11);
      for (let k = 1; k < 4; k++) g.e(cbx, cby - 0.02 + k * 0.025, 0.19 - k * 0.03, 0.05, PI * 0.05, PI * 0.95);
      const [s0x, s0y] = B(0.22, 0.36),
        [s1x, s1y] = B(0.3, 0.9);
      g.l(s0x, s0y, s1x - 0.04, s1y);
      g.l(s0x + 0.1, s0y, s1x + 0.05, s1y);
      g.st(O.ink, 0.9, a);
      // the outer layers already read away, ghosted
      g.ko(out);
      g.pl(out, 1);
      g.st(O.ink2, 0.7, a * 0.45);
      for (let k = 1; k <= L; k++) g.pl(shell(1 - (k - 0.5) * 0.04), 1);
      g.st(O.ink2, 0.5, a * 0.35);
      const cur = shell(sc);
      g.ko(cur);
      g.pl(cur, 1);
      g.st(O.ink, 1.2, a);
      // folds: Sylvian fissure, central sulcus, and meandering gyri
      c.save();
      c.clip(g.p2(cur));
      c.beginPath();
      const fis = (pts) =>
        g.cv(30, (t) => {
          const n = pts.length - 1,
            q = t * n,
            i = Math.min(n - 1, Math.floor(q)),
            fr = q - i,
            A = pts[i],
            Bq = pts[i + 1];
          return B(A[0] + (Bq[0] - A[0]) * fr, A[1] + (Bq[1] - A[1]) * fr);
        });
      fis([
        [-0.55, 0.26],
        [-0.25, 0.12],
        [0.05, 0.02],
        [0.3, -0.08],
      ]);
      fis([
        [0.05, -0.75],
        [-0.02, -0.45],
        [-0.1, -0.2],
        [-0.16, 0.06],
      ]);
      g.st(O.ink, 1, a);
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 9; i++) {
          const k = j * 9 + i,
            x = -0.88 + i * 0.22 + (R(k, 141) - 0.5) * 0.12 + (j % 2) * 0.1,
            y = -0.62 + j * 0.19 + (R(k, 142) - 0.5) * 0.08,
            an = R(k, 143) * PI,
            ln = 0.16 + R(k, 144) * 0.1,
            ph = R(k, 145) * TAU;
          g.cv(14, (t) => {
            const d = (t - 0.5) * ln,
              w = Math.sin(t * TAU + ph) * 0.035;
            return B(x + Math.cos(an) * d - Math.sin(an) * w, y + Math.sin(an) * d + Math.cos(an) * w);
          });
        }
      g.st(O.ink, 0.65, a * 0.85);
      c.restore();
      // the laser: an arm sweeping round the cortex
      const t0 = (((0.62 + dp * 0.18 + a * 0.2) % 1) + 1) % 1,
        [ex, ey] = brainShape(t0),
        hx = bx + ex * sc,
        hy = by + ey * sc,
        an = Math.atan2(ey, ex),
        ax = hx + Math.cos(an) * 0.5,
        ay = hy + Math.sin(an) * 0.5;
      g.l(ax, ay, hx, hy);
      g.st(O.acc, 1.4, f);
      g.e(hx, hy, 0.035, 0.035);
      g.st(O.acc, 1, f);
      g.kr(ax - 0.06, ay - 0.06, 0.12, 0.12);
      g.r(ax - 0.06, ay - 0.06, 0.12, 0.12);
      g.l(ax + Math.cos(an) * 0.06, ay + Math.sin(an) * 0.06, ax + Math.cos(an) * 0.3, ay + Math.sin(an) * 0.3);
      g.st(O.ink, 1, f);
      // the read layers fly off to the right and resolve into data
      for (let k = 0; k < 6; k++) {
        const t = k / 5,
          x = 0.3 + t * 1.15,
          y = -0.05 - t * 0.12 + dp * 0.04 * (k - 2),
          w = 0.36 * (1 - t * 0.3),
          hh = 0.12;
        const show = sm(f * 1.6 - k * 0.15);
        if (show < 0.02) continue;
        const P = [
          [x - w, y],
          [x, y - hh],
          [x + w, y],
          [x, y + hh],
        ];
        g.ko(P);
        g.pl(P, 1);
        g.st(O.ink, 0.85, show);
        if (t < 0.35)
          g.cv(40, (q) => {
            const [bx2, by2] = brainShape(q);
            return [x + bx2 * w * 1.1, y + by2 * hh * 1.4];
          });
        else {
          const n = 3 + k;
          for (let i = 1; i < n; i++) {
            const s2 = i / n;
            g.l(x - w + w * s2, y - hh * s2, x + w * s2, y + hh - hh * s2);
            g.l(x - w + w * s2, y + hh * s2, x + w * s2, y - hh + hh * s2);
          }
        }
        g.st(t < 0.35 ? O.ink2 : O.acc, 0.6, show * 0.8);
      }
    },
  });
  reg('pantheon', {
    id: 'emoji',
    label: 'Emoji Messages',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const sx = -0.9,
        sw = 1.9,
        st = -0.82,
        sh = 1.2,
        ky = st + sh;
      g.r(0.95, -0.95, 0.75, 0.9);
      g.l(1.325, -0.95, 1.325, -0.05);
      g.l(0.95, -0.5, 1.7, -0.5);
      g.st(O.ink2, 0.8, a * 0.7);
      g.e(1.5, -0.75, 0.07, 0.07, PI * 0.6, PI * 2.1);
      g.cv(16, (t) => [
        1.5 + Math.cos(PI * 0.6 + t * PI * 1.5) * 0.05 + 0.025,
        -0.75 + Math.sin(PI * 0.6 + t * PI * 1.5) * 0.05,
      ]);
      g.st(O.ink2, 0.8, a * 0.7);
      const lift = (1 - sm(a * 1.3)) * 0.4;
      g.kr(sx - 0.06, st - 0.06 + lift, sw + 0.12, sh + 0.12);
      g.r(sx - 0.06, st - 0.06 + lift, sw + 0.12, sh + 0.12);
      g.r(sx, st + lift, sw, sh);
      g.st(O.ink, 1.1, a);
      const deck = [
        [sx - 0.06, ky + 0.06],
        [sx + sw + 0.06, ky + 0.06],
        [sx + sw + 0.32, ky + 0.42],
        [sx - 0.32, ky + 0.42],
      ];
      g.ko(deck);
      g.pl(deck, 1);
      g.l(sx - 0.32, ky + 0.42, sx - 0.32, ky + 0.46);
      g.l(sx + sw + 0.32, ky + 0.42, sx + sw + 0.32, ky + 0.46);
      g.l(sx - 0.32, ky + 0.46, sx + sw + 0.32, ky + 0.46);
      g.st(O.ink, 1, a);
      for (let r = 0; r < 4; r++) {
        const t0 = (r + 0.6) / 5.2,
          t1 = (r + 1.4) / 5.2,
          y0 = ky + 0.06 + 0.36 * t0,
          y1 = ky + 0.06 + 0.36 * t1,
          xa = sx - 0.06 - 0.26 * t0 + 0.05,
          xb = sx + sw + 0.06 + 0.26 * t0 - 0.05,
          n = 13;
        for (let k = 0; k < n; k++) {
          const p0 = k / n,
            p1 = (k + 0.8) / n;
          g.pl(
            [
              [xa + (xb - xa) * p0, y0],
              [xa + (xb - xa) * p1, y0],
              [xa - 0.26 * (t1 - t0) + (xb - xa + 0.52 * (t1 - t0)) * p1, y1],
              [xa - 0.26 * (t1 - t0) + (xb - xa + 0.52 * (t1 - t0)) * p0, y1],
            ],
            1,
          );
        }
      }
      g.st(O.ink, 0.5, a * 0.75);
      c.save();
      c.clip(
        g.p2([
          [sx, st + lift],
          [sx + sw, st + lift],
          [sx + sw, ky + lift],
          [sx, ky + lift],
        ]),
      );
      c.beginPath();
      g.l(sx, st + 0.12 + lift, sx + sw, st + 0.12 + lift);
      g.st(O.ink, 0.7, a);
      g.e(sx + 0.08, st + 0.06 + lift, 0.03, 0.03);
      g.st(O.acc, 0.9, a);
      const scroll = (dp + 1) * 0.22 + (1 - a) * 0.3;
      for (let i = 0; i < 8; i++) {
        const y = st + 0.3 + i * 0.24 - scroll + lift;
        if (y < st + 0.18 + lift || y > ky - 0.1 + lift) continue;
        const left = i % 3 != 1;
        if (left) {
          const n = 1 + Math.floor(R(i, 132) * 3),
            bw = 0.08 + n * 0.22,
            x = sx + 0.1;
          g.e(x + bw / 2, y, bw / 2, 0.11);
          g.st(O.acc, 0.9, a);
          for (let k = 0; k < n; k++) {
            const ex = x + 0.15 + k * 0.22,
              m = Math.floor(R(i * 3 + k, 133) * 4);
            g.e(ex, y, 0.085, 0.085);
            g.l(ex - 0.025, y - 0.025, ex - 0.025, y - 0.01);
            if (m == 1) {
              g.l(ex + 0.012, y - 0.018, ex + 0.038, y - 0.018);
            } else g.l(ex + 0.025, y - 0.025, ex + 0.025, y - 0.01);
            if (m == 2) g.e(ex, y + 0.02, 0.022, 0.016);
            else if (m == 3) g.l(ex - 0.03, y + 0.025, ex + 0.03, y + 0.025);
            else g.e(ex, y + 0.008, 0.035, 0.03, PI * 0.15, PI * 0.85);
          }
          g.st(O.ink, 0.85, a);
        } else {
          const bw = 0.5 + R(i, 134) * 0.4,
            x = sx + sw - 0.12 - bw;
          g.r(x, y - 0.08, bw, 0.16);
          for (let k = 0; k < 2; k++)
            g.l(x + 0.06, y - 0.03 + k * 0.06, x + bw * (0.85 - k * 0.3), y - 0.03 + k * 0.06);
          g.st(O.ink2, 0.75, a);
        }
      }
      c.restore();
      g.e(sx + sw / 2, st - 0.03 + lift, 0.012, 0.012);
      g.st(O.ink, 0.7, a);
    },
  });
  reg('pantheon', {
    id: 'dyson',
    label: 'Dyson Sphere',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const cx = 0.15,
        cy = 0,
        Rr = 0.78,
        f = sm(a * 1.2),
        rot = dp * 0.6 + a * 0.4,
        tilt = 0.35;
      for (let k = 0; k < 3; k++) {
        g.e(cx, cy, Rr * (1.35 + k * 0.25), Rr * (1.35 + k * 0.25), k, k + TAU * f);
      }
      g.st(O.ink2, 0.55, a * 0.35);
      for (let i = 0; i < 28; i++) {
        const an = (i / 28) * TAU + dp * 0.3,
          r1 = Rr * (0.42 + R(i, 141) * 0.25);
        g.l(
          cx + Math.cos(an) * Rr * 0.3,
          cy + Math.sin(an) * Rr * 0.3,
          cx + Math.cos(an) * r1,
          cy + Math.sin(an) * r1,
        );
      }
      g.st(O.acc, 0.7, a * 0.8);
      g.fe(cx, cy, Rr * 0.3, Rr * 0.3, O.acc, 0.35 * a);
      g.e(cx, cy, Rr * 0.3, Rr * 0.3);
      g.st(O.acc, 1.1, a);
      const P = (la, lo) => {
        const x = Math.cos(la) * Math.sin(lo),
          y = Math.sin(la),
          z = Math.cos(la) * Math.cos(lo),
          y2 = y * Math.cos(tilt) - z * Math.sin(tilt),
          z2 = y * Math.sin(tilt) + z * Math.cos(tilt);
        return [cx + x * Rr, cy + y2 * Rr, z2];
      };
      const NL = 9,
        NO = 18;
      for (let i = 0; i < NL; i++)
        for (let j = 0; j < NO; j++) {
          const la0 = -PI / 2 + (i / NL) * PI,
            la1 = la0 + PI / NL,
            lo0 = (j / NO) * TAU + rot,
            lo1 = lo0 + TAU / NO;
          const q = [P(la0, lo0), P(la0, lo1), P(la1, lo1), P(la1, lo0)];
          if (q.reduce((s, v) => s + v[2], 0) < 0) continue;
          if (R(i * NO + j, 142) > f * 0.72) continue;
          const m = 0.12,
            cxq = q.reduce((s, v) => s + v[0], 0) / 4,
            cyq = q.reduce((s, v) => s + v[1], 0) / 4;
          const pts = q.map(([x, y]) => [x + (cxq - x) * m, y + (cyq - y) * m]);
          g.ko(pts);
          g.pl(pts, 1);
          if (R(i * NO + j, 143) > 0.6)
            g.l(
              (pts[0][0] + pts[1][0]) / 2,
              (pts[0][1] + pts[1][1]) / 2,
              (pts[2][0] + pts[3][0]) / 2,
              (pts[2][1] + pts[3][1]) / 2,
            );
        }
      g.st(O.ink, 0.8, a);
      g.e(cx, cy, Rr, Rr);
      g.st(O.ink, 1, a);
      const rx = Rr * 1.55,
        ry = Rr * 0.32,
        rr = -0.18;
      g.e(cx, cy, rx, ry, PI, TAU, rr);
      g.e(cx, cy, rx * 1.04, ry * 1.06, PI, TAU, rr);
      g.st(O.ink2, 0.8, a);
      g.e(cx, cy, rx, ry, 0, PI, rr);
      g.e(cx, cy, rx * 1.04, ry * 1.06, 0, PI, rr);
      g.st(O.ink, 1, a);
      for (let i = 0; i < 10; i++) {
        const an = (i / 10) * TAU + dp * 0.8,
          x = Math.cos(an) * rx,
          y = Math.sin(an) * ry,
          X2 = cx + x * Math.cos(rr) - y * Math.sin(rr),
          Y2 = cy + x * Math.sin(rr) + y * Math.cos(rr);
        if (Math.sin(an) < 0) continue;
        g.kr(X2 - 0.03, Y2 - 0.03, 0.06, 0.06);
        g.r(X2 - 0.03, Y2 - 0.03, 0.06, 0.06);
      }
      g.st(O.ink, 0.9, a);
    },
  });

  /* =============================== SEVERANCE =============================== */
  reg('severance', {
    id: 'mdr',
    label: 'MDR Desks',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const k = 0.55,
        cs = Math.cos(PI / 6) * k,
        sn = 0.5 * k,
        oy = 0.3,
        I = (x, y, z = 0) => [(x - y) * cs, oy + (x + y) * sn - z * k];
      const L = (p, q) => g.l(p[0], p[1], q[0], q[1]),
        box = (x, y, z, w, d, h, ko = 1) => {
          const v = [
            I(x, y, z + h),
            I(x + w, y, z + h),
            I(x + w, y + d, z + h),
            I(x, y + d, z + h),
            I(x + w, y, z),
            I(x + w, y + d, z),
            I(x, y + d, z),
          ];
          if (ko) g.ko([v[0], v[1], v[4], v[5], v[6], v[3]]);
          g.pl([v[0], v[1], v[2], v[3]], 1);
          L(v[1], v[4]);
          L(v[2], v[5]);
          L(v[3], v[6]);
          L(v[4], v[5]);
          L(v[5], v[6]);
        };
      const Rm = 2.0,
        f = sm(a * 1.3);
      const fl = [I(-Rm, -Rm), I(Rm, -Rm), I(Rm, Rm), I(-Rm, Rm)];
      g.pl([fl[3], fl[0], fl[1]]);
      L(fl[0], I(-Rm, -Rm, 0.9));
      L(fl[1], I(Rm, -Rm, 0.9));
      L(fl[3], I(-Rm, Rm, 0.9));
      L(I(-Rm, -Rm, 0.9), I(Rm, -Rm, 0.9));
      L(I(-Rm, -Rm, 0.9), I(-Rm, Rm, 0.9));
      g.pl([I(-0.6, -Rm), I(-0.6, -Rm, 0.75), I(0.1, -Rm, 0.75), I(0.1, -Rm)]);
      g.st(O.ink, 0.9, a);
      for (let i = -4; i <= 4; i++) {
        L(I(i * 0.5, -Rm), I(i * 0.5, Rm));
        L(I(-Rm, i * 0.5), I(Rm, i * 0.5));
      }
      g.st(O.acc2, 0.5, a * 0.35);
      c.save();
      c.clip(g.p2(fl));
      c.beginPath();
      for (let i = -30; i < 30; i++) {
        const t = i * 0.2;
        L(I(t - Rm, -Rm), I(t + Rm, Rm));
      }
      g.st(O.ink2, 0.4, a * 0.2);
      c.restore();
      const dz = 0.36 * f;
      box(-0.05, -1.1, 0, 0.1, 2.2, 0.62 * f, 0);
      box(-1.1, -0.05, 0, 2.2, 0.1, 0.62 * f, 0);
      g.st(O.ink, 0.9, a);
      const desks = [
        [0.12, 0.12, 1],
        [-0.95, 0.12, 2],
        [0.12, -0.95, 3],
        [-0.95, -0.95, 4],
      ];
      const order = [4, 3, 2, 1].map((n) => desks.find((d) => d[2] == n));
      for (const [x, y, n] of order) {
        box(x, y, dz - 0.04, 0.83, 0.83, 0.04);
        for (const [lx, ly] of [
          [0.05, 0.05],
          [0.78, 0.05],
          [0.78, 0.78],
          [0.05, 0.78],
        ])
          L(I(x + lx, y + ly, 0), I(x + lx, y + ly, dz - 0.04));
        const mx = x + (n % 2 ? 0.12 : 0.45),
          my = y + (n < 3 ? 0.12 : 0.45);
        box(mx, my, dz, 0.28, 0.28, 0.26 * f);
        const fv =
          n < 3
            ? [
                I(mx, my + 0.28, dz + 0.04),
                I(mx + 0.28, my + 0.28, dz + 0.04),
                I(mx + 0.28, my + 0.28, dz + 0.22 * f),
                I(mx, my + 0.28, dz + 0.22 * f),
              ]
            : [
                I(mx + 0.28, my + 0.28, dz + 0.04),
                I(mx + 0.28, my, dz + 0.04),
                I(mx + 0.28, my, dz + 0.22 * f),
                I(mx + 0.28, my + 0.28, dz + 0.22 * f),
              ];
        g.st(O.ink, 0.9, a);
        g.pl(fv, 1);
        g.st(O.acc2, 0.9, a);
        g.hatch(fv, 2.2 * O.sc, 0, O.acc2, 0.6, 0.6 * a);
        g.st(O.ink, 0.8, a);
      }
    },
  });
  reg('severance', {
    id: 'refine',
    label: 'Refinement',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const bx = -1.0,
        bw = 2.0,
        by = -0.95,
        bh = 1.45,
        sx = bx + 0.12,
        sw = bw - 0.24,
        sy = by + 0.1,
        sh = bh - 0.34;
      g.kr(bx, by, bw, bh);
      g.r(bx, by, bw, bh);
      g.pl([
        [bx + bw, by],
        [bx + bw + 0.25, by + 0.12],
        [bx + bw + 0.25, by + bh - 0.12],
        [bx + bw, by + bh],
      ]);
      g.r(sx, sy, sw, sh);
      g.r(bx + 0.6, by + bh, 0.8, 0.08);
      g.r(bx + 0.3, by + bh + 0.08, 1.4, 0.04);
      g.r(bx + bw - 0.32, by + bh - 0.17, 0.14, 0.05);
      g.st(O.ink, 1.05, a);
      g.hatch(
        [
          [bx + bw, by],
          [bx + bw + 0.25, by + 0.12],
          [bx + bw + 0.25, by + bh - 0.12],
          [bx + bw, by + bh],
        ],
        3 * O.sc,
        1.1,
        O.ink2,
        0.6,
        0.5 * a,
      );
      const kb = [
        [bx + 0.1, by + bh + 0.25],
        [bx + 1.45, by + bh + 0.25],
        [bx + 1.55, by + bh + 0.5],
        [bx, by + bh + 0.5],
      ];
      g.ko(kb);
      g.pl(kb, 1);
      for (let r = 0; r < 3; r++)
        for (let k = 0; k < 12; k++) {
          const t = (r + 0.5) / 3,
            xa = bx + 0.1 - 0.1 * t + (k * (1.35 + 0.1 * t * 2)) / 12,
            y = by + bh + 0.27 + r * 0.075;
          g.r(xa + 0.012, y, 0.085, 0.055);
        }
      g.st(O.ink, 0.7, a);
      const tx = bx + 1.95,
        ty = by + bh + 0.38;
      g.ko([
        [tx - 0.2, ty + 0.12],
        [tx + 0.2, ty + 0.12],
        [tx + 0.16, ty - 0.04],
        [tx - 0.16, ty - 0.04],
      ]);
      g.pl(
        [
          [tx - 0.2, ty + 0.12],
          [tx + 0.2, ty + 0.12],
          [tx + 0.16, ty - 0.04],
          [tx - 0.16, ty - 0.04],
        ],
        1,
      );
      g.ke(tx, ty - 0.06, 0.12, 0.12);
      g.e(tx, ty - 0.06, 0.12, 0.12);
      g.st(O.ink, 1, a);
      g.e(tx - 0.03, ty - 0.1, 0.05, 0.04, PI * 1.1, PI * 1.7);
      g.st(O.ink, 0.7, a);
      g.hatch(
        (() => {
          const p = [];
          for (let i = 0; i < 20; i++) {
            const an = PI * 0.1 + (i / 19) * PI * 0.9;
            p.push([tx + Math.cos(an) * 0.12, ty - 0.06 + Math.sin(an) * 0.12]);
          }
          return p;
        })(),
        2.2 * O.sc,
        0.6,
        O.ink2,
        0.5,
        0.6 * a,
      );
      g.r(sx + 0.06, sy + 0.05, sw * 0.55, 0.08);
      g.l(sx, sy + 0.18, sx + sw, sy + 0.18);
      g.st(O.ink, 0.7, a);
      const pc = Math.round(cl(a, 0, 1) * 62);
      g.fill(
        [
          [sx + 0.07, sy + 0.06],
          [sx + 0.07 + (((sw * 0.55 - 0.02) * pc) / 100) * 1.6, sy + 0.06],
          [sx + 0.07 + (((sw * 0.55 - 0.02) * pc) / 100) * 1.6, sy + 0.12],
          [sx + 0.07, sy + 0.12],
        ],
        O.acc,
        0.6 * a,
      );
      g.tx(pc + '%', sx + sw - 0.18, sy + 0.09, u * 0.07, MONO, O.ink, a);
      const cols = 11,
        rows = 6,
        cw = sw / cols,
        rh = (sh - 0.5) / rows,
        off = Math.floor((dp + 1.5) * 3);
      const hx = 6,
        hy = 2;
      for (let r = 0; r < rows; r++)
        for (let k = 0; k < cols; k++) {
          const d = Math.floor(R(k + off * 3, r * 17 + 150) * 10),
            dd = Math.hypot(k - hx, (r - hy) * 1.3),
            hot = dd < 1.6,
            sw2 = hot ? 1 + 0.55 * sm(a * 1.3) * (1 - dd / 1.6) + 0.08 * Math.sin(dp * 9 + k + r) : 1;
          g.tx(
            String(d),
            sx + cw * (k + 0.5) + (hot ? Math.sin(dp * 13 + k * 3) * 0.008 : 0),
            sy + 0.28 + rh * (r + 0.5),
            u * 0.075 * sw2,
            MONO,
            hot ? O.acc : O.ink,
            a * (hot ? 1 : 0.8),
          );
        }
      const yb = sy + sh - 0.2;
      g.l(sx, yb - 0.04, sx + sw, yb - 0.04);
      g.st(O.ink, 0.6, a);
      for (let b = 0; b < 5; b++) {
        const x = sx + 0.08 + (b * (sw - 0.16)) / 5,
          w = (sw - 0.16) / 5 - 0.05;
        g.r(x, yb, w, 0.16);
        g.tx('0' + (b + 1), x + w * 0.22, yb + 0.08, u * 0.06, MONO, O.ink, a);
        for (let t = 0; t < 4; t++) {
          const v = R(b, t + 160) * a;
          g.l(x + w * 0.45, yb + 0.03 + t * 0.035, x + w * 0.45 + w * 0.5 * v, yb + 0.03 + t * 0.035);
        }
      }
      g.st(O.ink, 0.75, a);
    },
  });
  reg('severance', {
    id: 'lumon',
    label: 'Lumon HQ',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const gy = 0.1,
        bx = -1.5 + dp * 0.05,
        bw = 2.45,
        bh = 0.52 * (0.5 + 0.5 * sm(a * 1.3)),
        dpth = 0.35;
      const top = gy - bh,
        fr = [
          [bx, gy],
          [bx, top],
          [bx + bw, top],
          [bx + bw, gy],
        ],
        sd = [
          [bx + bw, gy],
          [bx + bw, top],
          [bx + bw + dpth, top - dpth * 0.35],
          [bx + bw + dpth, gy - dpth * 0.35],
        ];
      g.ko(fr);
      g.ko(sd);
      g.pl(fr, 1);
      g.pl(sd);
      g.pl([
        [bx, top],
        [bx + dpth, top - dpth * 0.35],
        [bx + bw + dpth, top - dpth * 0.35],
      ]);
      g.st(O.ink, 1.1, a);
      for (let k = 1; k < 44; k++) {
        const x = bx + (bw * k) / 44;
        g.l(x, gy, x, top);
      }
      for (let k = 1; k < 6; k++) {
        const y = gy - (bh * k) / 6;
        g.l(bx, y, bx + bw, y);
      }
      for (let k = 1; k < 6; k++) {
        const t = k / 6;
        g.l(bx + bw + dpth * t, gy - dpth * 0.35 * t, bx + bw + dpth * t, top - dpth * 0.35 * t);
      }
      g.st(O.ink, 0.5, a * 0.8);
      for (let k = 0; k < 9; k++) {
        const x = bx + 0.15 + k * 0.3 + dp * 0.12;
        g.l(x, top + 0.02, x + 0.28, gy - 0.02);
      }
      g.st(O.ink2, 0.9, a * 0.4);
      g.hatch(sd, 3 * O.sc, 1.3, O.ink2, 0.5, 0.5 * a);
      const lx = bx + bw * 0.45,
        ly = gy + 0.38;
      g.e(lx, ly, 1.15, 0.2);
      g.st(O.ink, 1, a);
      c.save();
      c.clip(g.e2(lx, ly, 1.15, 0.2));
      c.beginPath();
      for (let k = 0; k < 44; k += 2) {
        const x = bx + (bw * k) / 44;
        for (let q = 0; q < 4; q++) {
          const y = gy + 0.2 + q * 0.08;
          g.l(x + Math.sin(k + q) * 0.012, y, x + Math.sin(k + q) * 0.012, y + 0.05);
        }
      }
      g.st(O.ink2, 0.6, a * 0.6);
      c.restore();
      g.l(-1.75, gy, 1.85, gy);
      for (let k = 0; k < 40; k++) {
        const x = -1.7 + R(k, 171) * 3.5,
          y = gy + 0.05 + R(k, 172) * 0.7;
        g.l(x, y, x + 0.025, y);
      }
      g.st(O.ink2, 0.6, 0.5 * a);
      const wx = 1.45 - dp * 0.08,
        wy = gy + 0.05,
        wf = sm(a * 1.5 - 0.2),
        th = 1.0 * wf;
      if (wf > 0.02) {
        g.l(wx - 0.16, wy, wx - 0.05, wy - th * 0.6);
        g.l(wx + 0.16, wy, wx + 0.05, wy - th * 0.6);
        g.l(wx, wy + 0.06, wx, wy - th * 0.6);
        for (let k = 1; k < 4; k++) {
          const t = (k / 4) * 0.6;
          g.l(wx - 0.16 + (0.11 * t) / 0.6, wy - th * t, wx + 0.16 - (0.11 * t) / 0.6, wy - th * t);
        }
        g.st(O.ink, 0.9, 1);
        const tk = [
          [wx - 0.24, wy - th * 0.6],
          [wx - 0.24, wy - th * 0.86],
          [wx + 0.24, wy - th * 0.86],
          [wx + 0.24, wy - th * 0.6],
        ];
        g.ko([...tk, [wx, wy - th * 0.55]]);
        g.pl(tk);
        g.e(wx, wy - th * 0.86, 0.24, 0.07, PI, TAU);
        g.e(wx, wy - th * 0.6, 0.24, 0.07, 0, PI);
        g.e(wx, wy - th * 0.86, 0.24, 0.07, 0, PI);
        g.st(O.ink, 1.1, 1);
        g.hatch([...tk, [wx, wy - th * 0.53]], 2.6 * O.sc, PI / 2, O.acc, 0.7, 0.5);
      }
      [
        [-1.7, 0.25],
        [0.95, 0.22],
      ].forEach(([x, h]) => {
        const yb = gy + 0.02;
        g.l(x, yb, x, yb - h);
        for (let k = 0; k < 5; k++) {
          const y = yb - h * (0.4 + k * 0.12),
            s = k % 2 ? 1 : -1;
          g.l(x, y, x + s * 0.08, y - 0.07);
        }
      });
      g.st(O.ink, 0.7, a);
    },
  });

  /* =============================== SHERLOCK =============================== */
  reg('sherlock', {
    id: 'baker',
    label: '221B',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const gy = 0.9,
        x0 = -1.5,
        x1 = 1.75,
        dx = -0.55,
        dw = 0.42,
        dh = 0.95,
        f = sm(a * 1.25);
      // Join the upper floor to the windows, with a projecting cornice and two chimney pots.
      for (const left of [-1.28, 1.36]) {
        g.r(left, -1.32, 0.23, 0.22);
        for (const pot of [left + 0.025, left + 0.135]) {
          g.r(pot, -1.44, 0.068, 0.12);
          g.r(pot - 0.012, -1.47, 0.092, 0.03);
        }
      }
      g.r(x0 - 0.04, -1.14, x1 - x0 + 0.08, 0.045);
      g.l(x0, -1.06, x1, -1.06);
      g.st(O.ink, 1, a);
      for (const x of [-0.7, 0.1, 0.9]) {
        g.r(x - 0.035, -0.992, 0.39, 0.042);
      }
      g.st(O.ink, 0.9, a);
      for (let j = 0; j < 30; j++) {
        const y = gy - j * 0.065;
        if (y < -1.05) break;
        g.l(x0, y, x1, y);
        const o = j % 2 ? 0.06 : 0;
        for (let x = x0 + o; x < x1; x += 0.12) if (R(Math.round(x * 50), j) > 0.35) g.l(x, y, x, y - 0.065);
      }
      g.st(O.ink2, 0.5, 0.5 * a);
      const win = (x, y, w, h) => {
        g.kr(x, y, w, h);
        g.fill(
          [
            [x, y],
            [x + w, y],
            [x + w, y + 0.06],
            [x, y + 0.06],
          ],
          O.ink,
          0.14,
        );
        g.r(x, y, w, h);
        g.r(x - 0.03, y + h, w + 0.06, 0.03);
        g.l(x, y + h / 2, x + w, y + h / 2);
        for (let k = 1; k < 3; k++) {
          g.l(x + (w * k) / 3, y, x + (w * k) / 3, y + h);
        }
        g.l(x, y + h / 4, x + w, y + h / 4);
        g.l(x, y + h * 0.75, x + w, y + h * 0.75);
      };
      win(-0.7, -0.95, 0.32, 0.6);
      win(0.1, -0.95, 0.32, 0.6);
      win(0.9, -0.95, 0.32, 0.6);
      g.st(O.ink, 0.85, a);
      const sx = -0.12,
        sw = 1.75,
        sy = gy - 0.78;
      g.kr(sx, sy, sw, 0.78);
      g.r(sx, sy, sw, 0.78);
      g.r(sx, sy - 0.14, sw, 0.14);
      g.r(sx + 0.12, sy + 0.22, 1.0, 0.56);
      g.r(sx + 1.25, sy + 0.2, 0.35, 0.58);
      for (let k = 1; k < 4; k++) g.l(sx + 0.12 + k * 0.25, sy + 0.22, sx + 0.12 + k * 0.25, sy + 0.78);
      g.st(O.ink, 0.9, a);
      // Speedy's next door. Coffee cups on ledges, bentwood chairs and diagonal glints in the glass.
      g.tx("SPEEDY'S", sx + sw / 2, sy - 0.038, u * 0.091, 'Georgia,serif', O.ink, f);
      for (let pane = 0; pane < 4; pane++) {
        const left = sx + 0.12 + pane * 0.25;
        g.l(left, sy + 0.58, left + 0.25, sy + 0.58);
        g.l(left + 0.05, sy + 0.36, left + 0.13, sy + 0.28);
        g.l(left + 0.05, sy + 0.41, left + 0.17, sy + 0.29);
        g.e(left + 0.13, sy + 0.69, 0.056, 0.065, PI, TAU);
        g.l(left + 0.074, sy + 0.69, left + 0.074, sy + 0.78);
        g.l(left + 0.186, sy + 0.69, left + 0.186, sy + 0.78);
        if (pane % 2) continue;
        g.e(left + 0.16, sy + 0.54, 0.017, 0.014);
        g.e(left + 0.12, sy + 0.526, 0.042, 0.046, 0, PI);
        g.l(left + 0.077, sy + 0.526, left + 0.163, sy + 0.526);
      }
      g.r(sx + 1.29, sy + 0.32, 0.27, 0.26);
      g.r(sx + 1.29, sy + 0.62, 0.27, 0.12);
      g.st(O.ink2, 0.7, 0.8);
      const aw = [
        [sx - 0.02, sy + 0.0],
        [sx + sw + 0.02, sy + 0.0],
        [sx + sw + 0.1, sy + 0.25 * f],
        [sx - 0.1, sy + 0.25 * f],
      ];
      g.ko(aw);
      for (let k = 0; k < 10; k += 2) {
        const t0 = k / 10,
          t1 = (k + 1) / 10;
        g.fill(
          [
            [sx - 0.02 + (sw + 0.04) * t0, sy],
            [sx - 0.02 + (sw + 0.04) * t1, sy],
            [sx - 0.1 + (sw + 0.2) * t1, sy + 0.25 * f],
            [sx - 0.1 + (sw + 0.2) * t0, sy + 0.25 * f],
          ],
          O.acc,
          0.85,
        );
      }
      g.pl(aw, 1);
      for (let k = 0; k < 10; k++)
        g.e(sx - 0.1 + ((sw + 0.2) * (k + 0.5)) / 10, sy + 0.25 * f, (sw + 0.2) / 20, 0.035, 0, PI);
      g.st(O.ink, 0.9, a);
      g.kr(dx - 0.08, gy - dh - 0.32, dw + 0.16, dh + 0.32);
      g.r(dx - 0.08, gy - dh - 0.32, dw + 0.16, dh + 0.32);
      g.e(dx + dw / 2, gy - dh, dw / 2, (dw / 2) * 0.55, PI, TAU);
      g.l(dx, gy - dh, dx + dw, gy - dh);
      for (let k = 1; k < 6; k++) {
        const an = PI + (k / 6) * PI;
        g.l(
          dx + dw / 2,
          gy - dh,
          dx + dw / 2 + (Math.cos(an) * dw) / 2,
          gy - dh + ((Math.sin(an) * dw) / 2) * 0.55,
        );
      }
      g.st(O.ink, 0.9, a);
      const door = [
        [dx, gy],
        [dx, gy - dh],
        [dx + dw, gy - dh],
        [dx + dw, gy],
      ];
      g.fill(door, O.ink, 0.88 * f);
      c.save();
      c.globalAlpha *= f;
      for (const [px, py, pw, ph] of [
        [0.06, 0.08, 0.13, 0.3],
        [0.23, 0.08, 0.13, 0.3],
        [0.06, 0.48, 0.13, 0.4],
        [0.23, 0.48, 0.13, 0.4],
      ])
        g.r(dx + px, gy - dh + py, pw, ph);
      g.st(O.halo, 0.8, 0.9);
      g.e(dx + dw / 2, gy - dh * 0.56, 0.035, 0.035);
      g.l(dx + dw * 0.86, gy - dh * 0.45, dx + dw * 0.86, gy - dh * 0.42);
      g.st(O.acc, 1.2, 1);
      c.restore();
      g.kr(dx + 0.08, gy - dh * 0.88, 0.26, 0.095);
      g.tx('221B', dx + dw / 2, gy - dh * 0.827, u * 0.087, 'Georgia,serif', O.ink, f);
      g.r(dx - 0.15, gy, dw + 0.3, 0.05);
      g.st(O.ink, 0.9, a);
      for (let k = 0; k < 9; k++) {
        const x = x0 + 0.1 + k * 0.09;
        g.l(x, gy + 0.05, x, gy - 0.32);
        g.l(x - 0.015, gy - 0.32, x, gy - 0.36);
        g.l(x + 0.015, gy - 0.32, x, gy - 0.36);
      }
      g.l(x0 + 0.06, gy - 0.3, x0 + 0.88, gy - 0.3);
      g.st(O.ink, 0.8, a);
      g.l(x0, gy + 0.05, x1, gy + 0.05);
      g.st(O.ink, 1, a);
    },
  });
  function fleur(g, x, y, s) {
    g.cv(10, (t) => [x + Math.sin(t * PI) * s * 0.25, y - s * 0.5 + t * s * 0.8]);
    g.cv(10, (t) => [x - Math.sin(t * PI) * s * 0.25, y - s * 0.5 + t * s * 0.8]);
    g.cv(10, (t) => [
      x + s * 0.05 + Math.sin(t * PI * 1.2) * s * 0.35,
      y + s * 0.1 - Math.sin(t * PI) * s * 0.3 + t * s * 0.1,
    ]);
    g.cv(10, (t) => [
      x - s * 0.05 - Math.sin(t * PI * 1.2) * s * 0.35,
      y + s * 0.1 - Math.sin(t * PI) * s * 0.3 + t * s * 0.1,
    ]);
    g.l(x - s * 0.3, y + s * 0.15, x + s * 0.3, y + s * 0.15);
  }
  reg('sherlock', {
    id: 'wall',
    label: 'The Sitting Room',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const f = sm(a * 1.3),
        mt = 0.18,
        fx = -0.35,
        fw = 1.25;
      for (let j = 0; j < 7; j++)
        for (let i = 0; i < 11; i++) {
          const x = -1.6 + i * 0.32 + (j % 2) * 0.16,
            y = -1.0 + j * 0.32;
          if (R(i * 8 + j, 181) > a * 1.3) continue;
          fleur(g, x, y, 0.15);
        }
      g.st(O.ink2, 0.7, 0.45 * a);
      g.kr(fx - 0.1, mt, fw + 0.2, 1.0);
      g.r(fx - 0.12, mt - 0.05, fw + 0.24, 0.05);
      g.r(fx - 0.06, mt, fw + 0.12, 0.9);
      g.r(fx + 0.22, mt + 0.3, fw - 0.44, 0.6);
      g.e(fx + fw / 2, mt + 0.3, (fw - 0.44) / 2, 0.12, PI, TAU);
      g.st(O.ink, 1, a);
      g.hatch(
        [
          [fx + 0.22, mt + 0.3],
          [fx + fw - 0.22, mt + 0.3],
          [fx + fw - 0.22, mt + 0.9],
          [fx + 0.22, mt + 0.9],
        ],
        2.5 * O.sc,
        0.9,
        O.ink,
        0.6,
        0.6 * a,
      );
      for (let k = 0; k < 3; k++)
        g.cv(14, (t) => [fx + 0.45 + k * 0.15 + Math.sin(t * 5 + k) * 0.03, mt + 0.88 - t * 0.3 * f]);
      g.st(O.acc, 0.9, a * 0.8);
      const kx = fx + 0.25,
        ky = mt - 0.05,
        ks = 0.17 * f;
      if (ks > 0.01) {
        g.ke(kx, ky - ks * 0.65, ks * 0.6, ks * 0.55);
        g.e(kx, ky - ks * 0.65, ks * 0.6, ks * 0.55, PI * 0.85, PI * 2.15);
        g.pl([
          [kx - ks * 0.45, ky - ks * 0.4],
          [kx - ks * 0.4, ky],
          [kx + ks * 0.4, ky],
          [kx + ks * 0.45, ky - ks * 0.4],
        ]);
        g.e(kx - ks * 0.22, ky - ks * 0.55, ks * 0.14, ks * 0.12);
        g.e(kx + ks * 0.22, ky - ks * 0.55, ks * 0.14, ks * 0.12);
        g.pl([
          [kx - ks * 0.05, ky - ks * 0.3],
          [kx, ky - ks * 0.4],
          [kx + ks * 0.05, ky - ks * 0.3],
        ]);
        for (let k = -2; k <= 2; k++) g.l(kx + k * ks * 0.1, ky - ks * 0.12, kx + k * ks * 0.1, ky);
        g.st(O.ink, 1, 1);
      }
      const lx = fx + fw - 0.35;
      g.r(lx, ky - 0.22, 0.22, 0.15);
      g.r(lx + 0.03, ky - 0.25, 0.22, 0.15);
      g.l(lx + 0.13, ky - 0.34, lx + 0.13, ky - 0.12);
      g.l(lx + 0.1, ky - 0.34, lx + 0.16, ky - 0.34);
      g.st(O.ink, 0.8, a);
      const sx = 1.1,
        sy = -0.45,
        sr = 0.38 * f;
      if (sr > 0.02) {
        g.ke(sx, sy, sr * 1.05, sr * 1.05);
        g.fe(sx, sy, sr, sr, O.acc, 0.38);
        g.cv(60, (t) => {
          const an = t * TAU;
          return [
            sx + Math.cos(an) * sr * (1 + 0.025 * Math.sin(an * 7)),
            sy + Math.sin(an) * sr * (1 + 0.025 * Math.sin(an * 7)),
          ];
        });
        for (let k = 0; k < 4; k++) {
          const x = sx + (R(k, 182) - 0.5) * sr * 1.3,
            l = 0.05 + R(k, 183) * 0.1,
            y0 = sy + Math.sqrt(Math.max(0, sr * sr - (x - sx) * (x - sx)));
          g.l(x, y0, x, y0 + l * f);
          g.e(x, y0 + l * f + 0.012, 0.01, 0.014);
        }
        g.st(O.acc, 1.5, 1);
        g.fe(sx - sr * 0.32, sy - sr * 0.22, sr * 0.08, sr * 0.17, O.ink, 0.9);
        g.fe(sx + sr * 0.32, sy - sr * 0.22, sr * 0.08, sr * 0.17, O.ink, 0.9);
        g.e(sx, sy + sr * 0.02, sr * 0.6, sr * 0.52, PI * 0.16, PI * 0.84);
        g.l(sx - sr * 0.62, sy + sr * 0.2, sx - sr * 0.5, sy + sr * 0.3);
        g.l(sx + sr * 0.62, sy + sr * 0.2, sx + sr * 0.5, sy + sr * 0.3);
        g.st(O.ink, 1.6, 1);
        const H = [
          [-0.32, -0.22],
          [0.32, -0.22],
          [-0.45, 0.38],
          [-0.2, 0.52],
          [0.08, 0.54],
          [0.34, 0.46],
          [0.55, 0.2],
          [-0.6, -0.1],
          [0.1, -0.7],
        ];
        H.forEach(([hx, hy], k) => {
          if (k / H.length > f * 1.1) return;
          const x = sx + hx * sr,
            y = sy + hy * sr;
          g.fe(x, y, 0.016, 0.016, O.ink, 1);
          for (let j = 0; j < 4; j++) {
            const an = R(k * 4 + j, 184) * TAU,
              r0 = 0.022,
              r1 = 0.035 + R(k * 4 + j, 185) * 0.03;
            g.l(x + Math.cos(an) * r0, y + Math.sin(an) * r0, x + Math.cos(an) * r1, y + Math.sin(an) * r1);
          }
        });
        g.st(O.ink, 0.7, 1);
      }
      const bx = -1.15,
        by = -0.45 + dp * 0.03,
        bs = 0.3 * f;
      if (bs > 0.02) {
        const B = [
          [bx - bs * 0.3, by - bs * 0.3],
          [bx + bs * 0.3, by - bs * 0.3],
          [bx + bs * 0.2, by + bs * 0.55],
          [bx, by + bs * 0.75],
          [bx - bs * 0.2, by + bs * 0.55],
        ];
        g.ko(B);
        g.pl(B, 1);
        for (const s of [-1, 1]) {
          g.cv(14, (t) => [
            bx + s * (bs * 0.3 + t * bs * 0.55),
            by - bs * 0.3 - Math.sin(t * PI * 0.8) * bs * 0.35,
          ]);
          g.cv(14, (t) => [
            bx + s * (bs * 0.3 + t * bs * 0.55),
            by - bs * 0.18 - Math.sin(t * PI * 0.8) * bs * 0.45,
          ]);
        }
        g.e(bx - bs * 0.12, by, bs * 0.07, bs * 0.05);
        g.e(bx + bs * 0.12, by, bs * 0.07, bs * 0.05);
        g.l(bx, by + bs * 0.2, bx, by + bs * 0.6);
        g.st(O.ink, 1, 1);
        g.e(bx, by - bs * 0.3, bs * 0.42, bs * 0.38, PI, TAU);
        g.r(bx - bs * 0.5, by - bs * 0.32, bs * 0.14, bs * 0.26);
        g.r(bx + bs * 0.36, by - bs * 0.32, bs * 0.14, bs * 0.26);
        g.st(O.acc, 1.2, 1);
      }
    },
  });
  reg('sherlock', {
    id: 'barts',
    label: "Bart's Roof",
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const f = sm(a * 1.3),
        hz = 0.18 + dp * 0.05;
      for (let k = 0; k < 14; k++) {
        const x = -1.7 + k * 0.26,
          h = 0.1 + R(k, 191) * 0.25;
        g.pl([
          [x, hz],
          [x, hz - h],
          [x + 0.22, hz - h],
          [x + 0.22, hz],
        ]);
        if (R(k, 192) > 0.5) g.l(x + 0.11, hz - h, x + 0.11, hz - h - 0.08);
      }
      g.st(O.ink2, 0.7, 0.7 * a);
      const dx = 0.55,
        dy = hz - 0.18,
        dr = 0.36 * f;
      if (dr > 0.02) {
        g.kr(dx - dr * 1.1, dy - 0.02, dr * 2.2, 0.2);
        g.ko([
          [dx - dr, dy - 0.02],
          [dx + dr, dy - 0.02],
          [dx + dr, dy - 0.02 - dr],
          [dx - dr, dy - 0.02 - dr],
        ]);
        g.r(dx - dr * 1.1, dy - 0.02, dr * 2.2, 0.2);
        for (let k = 0; k < 12; k++) {
          const x = dx - dr * 1.05 + (k * dr * 2.1) / 11;
          g.l(x, dy - 0.02, x, dy + 0.16);
        }
        g.e(dx, dy - 0.02, dr, dr * 1.05, PI, TAU);
        for (let k = 1; k < 8; k++) {
          const t = k / 8;
          g.e(dx, dy - 0.02, dr * Math.cos((t - 0.5) * PI) * 0.98, dr * 1.05, PI, TAU, 0);
        }
        g.r(dx - dr * 0.12, dy - 0.02 - dr * 1.05 - dr * 0.3, dr * 0.24, dr * 0.3);
        g.e(dx, dy - 0.02 - dr * 1.35, dr * 0.08, dr * 0.08);
        g.l(dx, dy - 0.02 - dr * 1.43, dx, dy - 0.02 - dr * 1.62);
        g.l(dx - dr * 0.06, dy - 0.02 - dr * 1.55, dx + dr * 0.06, dy - 0.02 - dr * 1.55);
        g.st(O.ink, 0.9, a);
      }
      for (let k = 0; k < 5; k++) {
        const y = -0.95 + k * 0.1,
          o = R(k, 193) - 0.5 + dp * 0.15;
        g.cv(30, (t) => [o - 1 + t * 1.3, y + Math.sin(t * 5 + k) * 0.02]);
      }
      g.st(O.ink2, 0.55, 0.45 * a);
      const P0 = [-1.75, 0.55],
        P1 = [1.8, 0.25];
      const ed = (t, o = 0) => [P0[0] + (P1[0] - P0[0]) * t, P0[1] + (P1[1] - P0[1]) * t + o];
      const cop = [ed(0, -0.08), ed(1, -0.08), ed(1, 0), ed(0, 0)];
      g.ko([ed(0, -0.08), ed(1, -0.08), ed(1, 1), ed(0, 1)]);
      g.pl(cop, 1);
      g.st(O.ink, 1.2, a);
      for (let k = 1; k < 12; k++) {
        const p = ed(k / 12, -0.08),
          q = ed(k / 12, 0);
        g.l(p[0], p[1], q[0], q[1]);
      }
      g.st(O.ink, 0.7, a);
      for (let k = 0; k < 9; k++) {
        const t = (k + 0.5) / 9,
          p = ed(t, 0);
        g.l(p[0] - 0.03, p[1], p[0] - 0.03, p[1] + 0.28);
        g.l(p[0] + 0.03, p[1], p[0] + 0.03, p[1] + 0.28);
        g.e(p[0], p[1] + 0.12, 0.045, 0.07);
      }
      const bot = [ed(0, 0.32), ed(1, 0.32)];
      g.l(bot[0][0], bot[0][1], bot[1][0], bot[1][1]);
      g.st(O.ink, 0.8, a);
      for (let r = 0; r < 3; r++)
        for (let k = 0; k < 10; k++) {
          const t = (k + 0.5) / 10,
            p = ed(t, 0.42 + r * 0.22);
          if (p[1] > 1.1) continue;
          g.r(p[0] - 0.06, p[1], 0.12, 0.16);
        }
      g.st(O.ink2, 0.7, a * 0.8);
      g.hatch([ed(0, 0.32), ed(1, 0.32), ed(1, 1.2), ed(0, 1.2)], 4 * O.sc, 1.4, O.ink2, 0.5, 0.3 * a);
      const p = ed(0.62, 0);
      g.l(p[0], p[1] + 0.33, p[0], p[1] + 0.95 * f);
      g.l(p[0] - 0.04, p[1] + 0.95 * f - 0.06, p[0], p[1] + 0.95 * f);
      g.l(p[0] + 0.04, p[1] + 0.95 * f - 0.06, p[0], p[1] + 0.95 * f);
      g.st(O.acc, 1, f * 0.8);
    },
  });

  /* =============================== TED LASSO =============================== */
  reg('tedlasso', {
    id: 'believe',
    label: 'Believe',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const dx = -0.25,
        dw = 0.82,
        dt = -0.25;
      for (let j = 0; j < 10; j++) {
        const y = 1.0 - j * 0.2;
        g.l(-1.7, y, 1.85, y);
        for (let x = -1.7 + (j % 2) * 0.25; x < 1.85; x += 0.5) g.l(x, y, x, y - 0.2);
      }
      g.st(O.ink2, 0.5, 0.35 * a);
      g.kr(dx - 0.08, dt - 0.08, dw + 0.16, 1.4);
      g.r(dx - 0.08, dt - 0.08, dw + 0.16, 1.4);
      g.r(dx, dt, dw, 1.3);
      g.r(dx + 0.18, dt + 0.12, dw - 0.36, 0.42);
      g.l(dx + dw / 2, dt + 0.12, dx + dw / 2, dt + 0.54);
      g.e(dx + dw - 0.12, dt + 0.7, 0.035, 0.035);
      g.l(dx + dw - 0.12, dt + 0.7, dx + dw - 0.2, dt + 0.7);
      g.st(O.ink, 1, a);
      g.hatch(
        [
          [dx + 0.18, dt + 0.12],
          [dx + dw - 0.18, dt + 0.12],
          [dx + dw - 0.18, dt + 0.54],
          [dx + 0.18, dt + 0.54],
        ],
        3 * O.sc,
        0.7,
        O.ink2,
        0.5,
        0.45 * a,
      );
      const cx = dx + dw / 2 + 0.05,
        cy = -0.72,
        W = 1.25,
        H = 0.5,
        rot = -0.05 + dp * 0.02,
        j = 1 - sm(a * 1.25);
      const tear = [
        [-0.04, -0.09],
        [0.22, 0.17],
      ];
      const loc = (x, y, o) => {
        const xx = x * W + o[0],
          yy = y * H + o[1];
        return [cx + xx * Math.cos(rot) - yy * Math.sin(rot), cy + xx * Math.sin(rot) + yy * Math.cos(rot)];
      };
      const offs = [
          [-0.25 * j, -0.1 * j],
          [0, 0.12 * j],
          [0.25 * j, -0.05 * j],
        ],
        jag = (xa, xb, t, s) => xa + (xb - xa) * t + (R(Math.floor(t * 9), s) - 0.5) * 0.04;
      const polys = [0, 1, 2].map((i) => {
        const o = offs[i],
          Lt = i == 0 ? null : tear[i - 1],
          Rt = i == 2 ? null : tear[i],
          pts = [];
        if (Lt) {
          for (let k = 0; k <= 9; k++) {
            const t = k / 9;
            pts.push(loc(jag(Lt[1], Lt[0], t, i + 200), 0.5 - t, o));
          }
        } else {
          pts.push(loc(-0.5, 0.5, o), loc(-0.5, -0.5, o));
        }
        if (Rt) {
          for (let k = 0; k <= 9; k++) {
            const t = k / 9;
            pts.push(loc(jag(Rt[0], Rt[1], t, i + 201), -0.5 + t, o));
          }
        } else {
          pts.push(loc(0.5, -0.5, o), loc(0.5, 0.5, o));
        }
        return pts;
      });
      polys.forEach((P) => {
        g.ko(P);
        g.fill(P, O.acc2, 0.4);
        g.fill(P, O.acc, 0.18);
      });
      polys.forEach((P) => g.pl(P, 1));
      g.st(O.ink, 1, a);
      const letters = 'BELIEVE';
      for (let k = 0; k < 7; k++) {
        const t = (k + 0.5) / 7 - 0.5,
          pi = t * 0.92 < -0.065 ? 0 : t * 0.92 < 0.195 ? 1 : 2,
          [x, y] = loc(t * 0.92, 0.04 + Math.sin(k * 2.1) * 0.04, offs[pi]);
        g.tx(letters[k], x, y, u * 0.24, 'Bangers', O.ink, a, rot + (R(k, 201) - 0.5) * 0.12);
      }
      const tape = (x, y, ang, len) => {
        const [px, py] = loc(x, y, [0, 0]),
          ca = Math.cos(ang + rot),
          sa = Math.sin(ang + rot),
          w = 0.045,
          P = [
            [px - ca * len - sa * w, py - sa * len + ca * w],
            [px + ca * len - sa * w, py + sa * len + ca * w],
            [px + ca * len + sa * w, py + sa * len - ca * w],
            [px - ca * len + sa * w, py - sa * len - ca * w],
          ];
        g.fill(P, O.halo, 0.6);
        g.pl(P, 1);
        g.st(O.ink2, 0.7, sm(a * 2 - 1));
      };
      if (a > 0.5) {
        tape(-0.5, -0.5, -0.7, 0.12);
        tape(0.5, -0.5, 0.7, 0.12);
        tape(-0.5, 0.5, 0.7, 0.12);
        tape(0.5, 0.5, -0.7, 0.12);
        tape(-0.065, -0.47, 1.45, 0.1);
        tape(-0.065, 0.47, 1.45, 0.1);
        tape(0.195, -0.47, 1.45, 0.1);
        tape(0.195, 0.47, 1.45, 0.1);
      }
    },
  });
  reg('tedlasso', {
    id: 'darts',
    label: 'Big Fish',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      for (let k = 0; k < 16; k++) {
        const x = -1.7 + k * 0.24;
        g.l(x, -1.05, x, 1.05);
      }
      g.l(-1.7, 0.62, 1.85, 0.62);
      g.l(-1.7, 0.66, 1.85, 0.66);
      g.st(O.ink2, 0.5, 0.4 * a);
      const sb = [-1.55, -0.85, 0.75, 1.15];
      g.kr(...sb);
      g.r(...sb);
      g.r(sb[0] + 0.04, sb[1] + 0.04, sb[2] - 0.08, sb[3] - 0.08);
      g.l(sb[0] + sb[2] / 2, sb[1] + 0.2, sb[0] + sb[2] / 2, sb[1] + sb[3] - 0.08);
      g.l(sb[0] + 0.08, sb[1] + 0.2, sb[0] + sb[2] - 0.08, sb[1] + 0.2);
      g.st(O.ink, 0.9, a);
      const sc = ['501', '321', '170', '0'];
      sc.forEach((s, i) => {
        const y = sb[1] + 0.32 + i * 0.2;
        g.tx(
          s,
          sb[0] + sb[2] * 0.72,
          y,
          u * 0.085,
          'Georgia,serif',
          i == 2 ? O.acc : O.ink,
          a * sm(a * 2 - i * 0.3),
        );
        if (i < 3) g.l(sb[0] + sb[2] * 0.6, y + 0.03, sb[0] + sb[2] * 0.86, y - 0.03);
      });
      g.st(O.ink, 0.7, a);
      g.tx('501', sb[0] + sb[2] * 0.26, sb[1] + 0.32, u * 0.085, 'Georgia,serif', O.ink2, a * 0.7);
      g.tx('347', sb[0] + sb[2] * 0.26, sb[1] + 0.52, u * 0.085, 'Georgia,serif', O.ink2, a * 0.7);
      const bx = 0.6,
        by = -0.08,
        Rb = 0.82,
        rot = -PI / 2 - PI / 20;
      g.ke(bx, by, Rb * 1.2, Rb * 1.2);
      g.e(bx, by, Rb * 1.2, Rb * 1.2);
      g.e(bx, by, Rb * 1.02, Rb * 1.02);
      g.st(O.ink, 1.1, a);
      const NUMS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5],
        rr = [0.07, 0.16, 0.58, 0.64, 0.94, 1];
      const band = (a0, a1, r0, r1) => {
        const P = [];
        for (let k = 0; k <= 6; k++) {
          const an = a0 + ((a1 - a0) * k) / 6;
          P.push([bx + Math.cos(an) * Rb * r1, by + Math.sin(an) * Rb * r1]);
        }
        for (let k = 6; k >= 0; k--) {
          const an = a0 + ((a1 - a0) * k) / 6;
          P.push([bx + Math.cos(an) * Rb * r0, by + Math.sin(an) * Rb * r0]);
        }
        return P;
      };
      for (let i = 0; i < 20; i++) {
        const a0 = rot + (i / 20) * TAU,
          a1 = a0 + TAU / 20;
        if (i % 2 == 0) {
          g.fill(band(a0, a1, rr[2], rr[3]), O.acc, 0.75 * a);
          g.fill(band(a0, a1, rr[4], rr[5]), O.acc, 0.75 * a);
          g.hatch(band(a0, a1, rr[1], rr[2]), 2.4 * O.sc, a0 + PI / 2, O.ink, 0.6, 0.55 * a);
          g.hatch(band(a0, a1, rr[3], rr[4]), 2.4 * O.sc, a0 + PI / 2, O.ink, 0.6, 0.55 * a);
        }
        g.l(
          bx + Math.cos(a0) * Rb * rr[1],
          by + Math.sin(a0) * Rb * rr[1],
          bx + Math.cos(a0) * Rb,
          by + Math.sin(a0) * Rb,
        );
        const am = (a0 + a1) / 2;
        g.tx(
          String(NUMS[i]),
          bx + Math.cos(am) * Rb * 1.11,
          by + Math.sin(am) * Rb * 1.11,
          u * 0.075,
          'Georgia,serif',
          O.ink,
          a,
        );
      }
      for (const r of rr) g.e(bx, by, Rb * r, Rb * r);
      g.st(O.ink, 0.8, a);
      g.fe(bx, by, Rb * 0.07, Rb * 0.07, O.acc, a);
      const t20 = rot + TAU / 40,
        hits = [
          [t20 - 0.04, 0.61],
          [t20 + 0.05, 0.61],
          [0, 0],
        ];
      hits.forEach(([an, r], i) => {
        const k = sm(a * 1.7 - i * 0.25);
        if (k < 0.02) return;
        const hx = bx + Math.cos(an) * Rb * r,
          hy = by + Math.sin(an) * Rb * r,
          far = (1 - k) * 1.6,
          ex = hx + 0.24 + far * 0.6 + i * 0.03,
          ey = hy + 0.16 + far * 0.3 - (i == 1 ? 0.05 : 0);
        const tipx = hx + (1 - k) * 0.9,
          tipy = hy + (1 - k) * 0.45,
          ux = ex - hx,
          uy = ey - hy,
          L = Math.hypot(ux, uy),
          nx = -uy / L,
          ny = ux / L,
          dx2 = ux / L,
          dy2 = uy / L;
        const P = (t) => [tipx + dx2 * L * t, tipy + dy2 * L * t];
        const [b0x, b0y] = P(0.18),
          [b1x, b1y] = P(0.45);
        g.l(tipx, tipy, b0x, b0y);
        g.pl(
          [
            [b0x + nx * 0.025, b0y + ny * 0.025],
            [b1x + nx * 0.025, b1y + ny * 0.025],
            [b1x - nx * 0.025, b1y - ny * 0.025],
            [b0x - nx * 0.025, b0y - ny * 0.025],
          ],
          1,
        );
        for (let q = 1; q < 5; q++) {
          const [x, y] = P(0.18 + q * 0.054);
          g.l(x + nx * 0.025, y + ny * 0.025, x - nx * 0.025, y - ny * 0.025);
        }
        const [s1x, s1y] = P(0.75);
        g.l(b1x, b1y, s1x, s1y);
        const [f0x, f0y] = P(0.72),
          [f1x, f1y] = P(1);
        const fl = [
          [f0x, f0y],
          [f1x + nx * 0.08, f1y + ny * 0.08],
          [f1x, f1y],
          [f1x - nx * 0.08, f1y - ny * 0.08],
        ];
        g.ko(fl);
        g.fill(fl, O.acc, 0.5);
        g.pl(fl, 1);
        g.st(O.ink, 1, 1);
      });
    },
  });
  reg('tedlasso', {
    id: 'biscuits',
    label: 'Biscuits',
    draw(c, O) {
      const { X, Y, u, dp, a } = stage(O),
        g = G(c, O, X, Y, u);
      pre(c, O);
      const k = 0.5,
        cs = Math.cos(PI / 6) * k,
        sn = 0.5 * k,
        I = (x, y, z = 0) => [(x - y) * cs - 0.2, 0.25 + (x + y) * sn - z * k];
      const f = sm(a * 1.3),
        bw = 2.4,
        bd = 1.5,
        bh = 0.42;
      g.pl([I(-0.7, -0.6), I(3.4, -0.6)]);
      g.pl([I(-0.7, -0.6), I(-0.7, 2.6)]);
      g.st(O.ink2, 0.7, a * 0.5);
      const lidA = (1 - f) * 1.35 + 0.25,
        lz = (t) => bh + Math.sin(lidA) * bd * t,
        ly = (t) => -Math.cos(lidA) * bd * t;
      const LP = [I(0, ly(0), lz(0)), I(bw, ly(0), lz(0)), I(bw, ly(1), lz(1)), I(0, ly(1), lz(1))];
      g.ko(LP);
      g.pl(LP, 1);
      g.st(O.ink, 1, a);
      g.hatch(LP, 3 * O.sc, 0.4, O.acc, 0.7, 0.55 * a);
      const inner = [
        I(0.06, 0.06, bh),
        I(bw - 0.06, 0.06, bh),
        I(bw - 0.06, bd - 0.06, bh),
        I(0.06, bd - 0.06, bh),
      ];
      const outer = [I(0, 0, bh), I(bw, 0, bh), I(bw, bd, bh), I(0, bd, bh)];
      g.ko([I(0, 0, bh), I(bw, 0, bh), I(bw, 0, 0), I(bw, bd, 0), I(0, bd, 0), I(0, bd, bh)]);
      g.pl(outer, 1);
      g.pl(inner, 1);
      g.l(...I(bw, 0, 0), ...I(bw, 0, bh));
      g.l(...I(bw, 0, 0), ...I(bw, bd, 0));
      g.l(...I(bw, bd, 0), ...I(0, bd, 0));
      g.l(...I(0, bd, 0), ...I(0, bd, bh));
      g.l(...I(bw, bd, 0), ...I(bw, bd, bh));
      g.st(O.ink, 1.05, a);
      g.hatch([I(bw, 0, bh), I(bw, bd, bh), I(bw, bd, 0), I(bw, 0, 0)], 2.8 * O.sc, PI / 2, O.acc, 0.8, 0.65 * a);
      g.hatch([I(0, bd, bh), I(bw, bd, bh), I(bw, bd, 0), I(0, bd, 0)], 4 * O.sc, PI / 2, O.acc, 0.7, 0.45 * a);
      const nr = 3,
        nc = 6,
        pw = (bw - 0.2) / nc,
        pd = (bd - 0.2) / nr;
      for (let r = 0; r < nr; r++)
        for (let q = 0; q < nc; q++) {
          if ((r * nc + q) / (nr * nc) > f * 1.05 + 0.02) continue;
          if (r == 0 && q == nc - 1) continue;
          const x = 0.1 + q * pw + 0.02,
            y = 0.1 + r * pd + 0.02,
            z = bh - 0.08,
            w = pw - 0.04,
            d = pd - 0.04,
            hh = 0.1;
          const T = [I(x, y, z + hh), I(x + w, y, z + hh), I(x + w, y + d, z + hh), I(x, y + d, z + hh)];
          g.ko([
            I(x, y, z + hh),
            I(x + w, y, z + hh),
            I(x + w, y, z),
            I(x + w, y + d, z),
            I(x, y + d, z),
            I(x, y + d, z + hh),
          ]);
          g.pl(T, 1);
          g.l(...I(x + w, y, z + hh), ...I(x + w, y, z));
          g.l(...I(x + w, y, z), ...I(x + w, y + d, z));
          g.l(...I(x + w, y + d, z), ...I(x + w, y + d, z + hh));
          g.l(...I(x + w, y + d, z), ...I(x, y + d, z));
          g.l(...I(x, y + d, z), ...I(x, y + d, z + hh));
          for (let i = 0; i < 2; i++)
            for (let j = 0; j < 3; j++) {
              const p = I(x + (w * (i + 1)) / 3, y + (d * (j + 1)) / 4, z + hh);
              g.e(p[0], p[1], 0.008, 0.006);
            }
        }
      g.st(O.ink, 0.85, a);
      if (f > 0.5) {
        const s = sm((f - 0.5) / 0.4),
          x = 2.75,
          y = -0.05;
        const T = [I(x, y, 0.08), I(x + 0.33, y, 0.08), I(x + 0.33, y + 0.45, 0.08), I(x, y + 0.45, 0.08)];
        g.ko(T);
        g.pl(T, 1);
        g.l(...I(x + 0.33, y, 0.08), ...I(x + 0.33, y, 0));
        g.l(...I(x + 0.33, y, 0), ...I(x + 0.33, y + 0.45, 0));
        g.l(...I(x + 0.33, y + 0.45, 0), ...I(x, y + 0.45, 0));
        g.l(...I(x + 0.33, y + 0.45, 0), ...I(x + 0.33, y + 0.45, 0.08));
        for (let j = 0; j < 3; j++) {
          const q = I(x + 0.16, y + (0.45 * (j + 1)) / 4, 0.08);
          g.e(q[0], q[1], 0.008, 0.006);
        }
        g.st(O.ink, 0.85, s);
      }
      const m = I(-0.35, 1.9, 0),
        mr = 0.2,
        mh = 0.48;
      g.ke(m[0], m[1] - mh / 2, mr, mh / 2 + 0.06);
      g.l(m[0] - mr, m[1], m[0] - mr, m[1] - mh);
      g.l(m[0] + mr, m[1], m[0] + mr, m[1] - mh);
      g.e(m[0], m[1], mr, mr * 0.32, 0, PI);
      g.e(m[0], m[1] - mh, mr, mr * 0.32);
      g.e(m[0], m[1] - mh, mr * 0.85, mr * 0.26);
      g.cv(20, (t) => {
        const an = -PI / 2 + t * PI;
        return [m[0] + mr + Math.cos(an) * 0.11, m[1] - mh * 0.5 + Math.sin(an) * 0.12];
      });
      g.st(O.ink, 1, a);
      for (let s = 0; s < 3; s++)
        g.cv(20, (t) => [
          m[0] - 0.08 + s * 0.08 + Math.sin(t * 7 + s + dp * 3) * 0.035,
          m[1] - mh - 0.08 - t * 0.45 * f,
        ]);
      g.st(O.ink2, 0.8, a * 0.7);
    },
  });
})();
