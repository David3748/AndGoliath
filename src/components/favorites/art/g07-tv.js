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

})();
