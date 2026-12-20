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
      // two stacks of water-damaged paperbacks; top book open with a dimensional labyrinth rising off its gutter
      const stacks = [
          { x: -0.15, n: 13, s: 3 },
          { x: 1.15, n: 7, s: 9 },
        ],
        floor = 1.02;
      let topL = null;
      // soft horizon / tabletop line and pooled floor puddle linking both stacks
      g.l(-1.52, floor, 1.78, floor);
      g.st(O.ink, 0.85, 0.6 * a);
      for (let k = 0; k < 3; k++) {
        const rx = 0.72 + k * 0.24,
          ry = 0.036 + k * 0.015;
        g.e(0.42, floor + 0.065 + k * 0.008, rx, ry, PI * (0.04 + k * 0.03), PI * (0.96 - k * 0.04));
      }
      g.l(-0.1, floor + 0.045, 0.14, floor + 0.045);
      g.l(0.68, floor + 0.072, 0.96, floor + 0.072);
      g.st(O.ink2, 0.65, 0.45 * a);
      for (const S of stacks) {
        // grounded contact shadow right beneath each bottom book
        g.fill(
          [
            [S.x - 0.56, floor],
            [S.x + 0.7, floor],
            [S.x + 0.78, floor + 0.038],
            [S.x - 0.48, floor + 0.038],
          ],
          O.ink,
          0.16 * a,
        );
        g.hatch(
          [
            [S.x - 0.5, floor],
            [S.x + 0.66, floor],
            [S.x + 0.72, floor + 0.028],
            [S.x - 0.46, floor + 0.028],
          ],
          2.6 * O.sc,
          0.08,
          O.ink,
          0.55,
          0.32 * a,
        );
        let y = floor;
        const shown = Math.ceil(S.n * sm(a * 1.25 - (S.s > 5 ? 0.15 : 0)));
        const bookClips = [];
        for (let i = 0; i < S.n; i++) {
          if (i >= shown) break;
          const w = 0.78 + R(i, S.s) * 0.36,
            h = 0.072 + R(i, S.s + 1) * 0.068,
            lean = (i / S.n) * (S.s === 3 ? -0.025 : 0.015),
            x = S.x + lean + (R(i, S.s + 2) - 0.5) * 0.13 - w / 2,
            d = 0.085,
            dx = d,
            dy = d * 0.58,
            yt = y - h,
            isTop = i === shown - 1 || i === S.n - 1,
            isCloth = (S.s === 3 && (i === 4 || i === 9)) || (S.s === 9 && i === 3),
            isAcc = S.s === 3 && i === 9;
          const front = [
              [x, yt],
              [x + w, yt],
              [x + w, y],
              [x, y],
            ],
            side = [
              [x + w, yt],
              [x + w + dx, yt - dy],
              [x + w + dx, y - dy],
              [x + w, y],
            ],
            top = [
              [x, yt],
              [x + dx, yt - dy],
              [x + w + dx, yt - dy],
              [x + w, yt],
            ];
          g.ko(front);
          g.ko(side);
          if (isTop) g.ko(top);
          // spot color echo on two cloth-bound spines, subtle dark spine wash on one lower book
          if (isAcc) g.fill(front, O.acc, 0.28 * a);
          else if (isCloth) g.fill(front, O.acc2, 0.26 * a);
          else if (i % 4 === 1) g.fill(front, O.ink2, 0.08 * a);
          // shadow tint on the right-facing page block
          g.fill(side, O.ink, 0.07 * a);
          // crisp contact shadow band under the book immediately above
          if (i < shown - 1 && !isTop) {
            g.fill(
              [
                [x, yt],
                [x + w, yt],
                [x + w, yt + Math.min(0.022, h * 0.28)],
                [x, yt + Math.min(0.022, h * 0.28)],
              ],
              O.ink,
              0.12 * a,
            );
          }
          // subtle spine outline with cover overhang lip and rounded left edge
          g.r(x, yt, w, h);
          g.pl(side, 1);
          if (isTop) g.pl([top[0], top[1], top[2]], 0);
          // spine hinge creases
          const b = 0.055 + R(i, S.s + 3) * 0.045;
          g.l(x + b, yt, x + b, y);
          g.l(x + w - b, yt, x + w - b, y);
          // cover-lip horizontal notch at top & bottom of page block
          g.l(x + w + 0.008, yt + 0.01, x + w + dx - 0.008, yt - dy + 0.01);
          g.l(x + w + 0.008, y - 0.01, x + w + dx - 0.008, y - dy - 0.01);
          // varied editorial spine bands & title block rules
          const style = Math.floor(R(i, S.s + 5) * 3);
          const tl = w * (0.24 + R(i, S.s + 4) * 0.24);
          if (style === 0) {
            g.l(x + w / 2 - tl / 2, yt + h / 2, x + w / 2 + tl / 2, yt + h / 2);
          } else if (style === 1) {
            g.l(x + b + 0.04, yt + h * 0.36, x + w - b - 0.04, yt + h * 0.36);
            g.l(x + b + 0.04, yt + h * 0.64, x + w - b - 0.04, yt + h * 0.64);
          } else {
            g.l(x + w / 2 - tl / 2, yt + h * 0.42, x + w / 2 + tl / 2, yt + h * 0.42);
            g.l(x + w / 2 - tl * 0.3, yt + h * 0.64, x + w / 2 + tl * 0.3, yt + h * 0.64);
            g.e(x + b + 0.045, yt + h * 0.5, 0.012, 0.012);
          }
          // fine page deckle lines inside the right-hand page edge
          g.st(O.ink, 0.95, 1);
          const np = Math.max(2, Math.floor(h / 0.028));
          for (let k = 1; k < np; k++) {
            const py = yt + (h * k) / np;
            g.l(x + w + 0.01, py - 0.005, x + w + dx - 0.01, py - dy + 0.005);
          }
          g.st(O.ink2, 0.5, 0.65 * a);
          bookClips.push(front, side);
          if (i === shown - 1 && S.s === 3) topL = { x: x + w / 2 + dx * 0.45, y: yt - dy * 0.45, w };
          y = yt;
        }
        // water-damage tide stain clipped STRICTLY inside the book union silhouette (no floating lines/hatch!)
        const tw = floor - 0.25;
        if (bookClips.length) {
          const union = new Path2D();
          for (const poly of bookClips) {
            poly.forEach(([px, py], idx) => {
              const sx = X + px * u,
                sy = Y + py * u;
              idx ? union.lineTo(sx, sy) : union.moveTo(sx, sy);
            });
            union.closePath();
          }
          c.save();
          c.clip(union);
          // damp lower tint inside only the lower submerged books
          c.globalAlpha = 0.1 * a;
          c.fillStyle = O.ink2;
          c.fillRect(X + (S.x - 0.9) * u, Y + tw * u, 1.9 * u, (floor - tw + 0.04) * u);
          // tight diagonal hatch inside submerged books
          c.globalAlpha = 0.34 * a;
          c.strokeStyle = O.ink2;
          c.lineWidth = LW(O) * 0.55;
          const q = new Path2D();
          for (let d = -1.3; d < 1.6; d += 0.042) {
            seg(
              q,
              X + (S.x + d - 0.28) * u,
              Y + (floor + 0.02) * u,
              X + (S.x + d) * u,
              Y + (tw - 0.03) * u,
              O.ok,
              0,
              6,
            );
          }
          c.stroke(q);
          // double capillary drying tide-mark line across the soaked books
          c.beginPath();
          g.cv(36, (t) => [S.x - 0.72 + t * 1.54, tw + Math.sin(t * 13 + S.s) * 0.011 + Math.cos(t * 5 + S.s) * 0.007]);
          g.st(O.ink, 0.85, 0.75 * a);
          c.beginPath();
          g.cv(32, (t) => [S.x - 0.72 + t * 1.54, tw + 0.055 + Math.sin(t * 11 + S.s * 2) * 0.009]);
          g.st(O.ink2, 0.55, 0.45 * a);
          c.restore();
        }
      }
      // open paperback resting on top of the tall stack + rising architectural labyrinth
      if (topL && a > 0.3) {
        const { x, y } = topL,
          f = sm((a - 0.3) / 0.5);
        const span = 0.45;
        // contact shadow cast onto top book
        g.fill(
          [
            [x - span + 0.03, y + 0.012],
            [x + span + 0.05, y + 0.012],
            [x + span + 0.01, y + 0.055],
            [x - span + 0.07, y + 0.055],
          ],
          O.ink,
          0.18 * f,
        );
        // left and right gull-wing curved page blocks with thick fanned edges
        for (const s of [-1, 1]) {
          const topPts = [],
            botPts = [];
          for (let i = 0; i <= 14; i++) {
            const t = i / 14;
            topPts.push([x + s * t * span, y - 0.012 - Math.sin(t * PI) * 0.068 + t * 0.014]);
            botPts.push([x + s * t * span, y + 0.038 - Math.sin(t * PI) * 0.032 + t * 0.018]);
          }
          const pageFace = [...topPts, ...botPts.slice().reverse()];
          g.ko(pageFace);
          if (s === 1) g.fill(pageFace, O.ink, 0.06 * f);
          // outer paperback cover slightly extending below the pages
          g.cv(16, (t) => [x + s * t * (span + 0.02), y + 0.05 - Math.sin(t * PI) * 0.024 + t * 0.018]);
          g.cv(16, (t) => [x + s * t * span, y - 0.012 - Math.sin(t * PI) * 0.068 + t * 0.014]);
          g.cv(16, (t) => [x + s * t * span, y + 0.038 - Math.sin(t * PI) * 0.032 + t * 0.018]);
          g.l(x + s * span, y + 0.002, x + s * span, y + 0.056);
          // faint intermediate fanned page lines
          for (let k = 1; k <= 2; k++) {
            const r = k / 3;
            g.cv(12, (t) => [
              x + s * t * span,
              y - 0.012 + r * 0.05 - Math.sin(t * PI) * (0.068 - r * 0.036) + t * (0.014 + r * 0.004),
            ]);
          }
          // subtle curved lines of printed text suggested on the upper surface
          for (let row = 0; row < 2; row++) {
            const ry = -0.002 + row * 0.018;
            g.cv(10, (t) => {
              const tt = 0.14 + t * 0.68;
              return [x + s * tt * span, y + ry - Math.sin(tt * PI) * 0.058 + tt * 0.016];
            });
          }
        }
        g.l(x, y - 0.012, x, y + 0.052);
        g.st(O.ink, 1.0, f);
        // slender cloth bookmark ribbon echoing O.acc draping out of the spine gutter
        g.cv(16, (t) => [x + 0.01 + Math.sin(t * 2.8) * 0.025 + t * 0.04, y + 0.032 + t * 0.24]);
        g.st(O.acc, 1.85, 0.9 * f);
        // dimensional labyrinth rising off the open pages
        const cy = y - 0.44 - 0.07 * f - dp * 0.05,
          rx = 0.46,
          ry = 0.165,
          rot = dp * 0.55,
          wallH = 0.045 * f;
        // delicate curved lifting ink-threads from the book gutter to the labyrinth outer rim
        for (const s of [-1, 1]) {
          g.cv(14, (t) => [x + s * (0.04 + t * 0.42), y - 0.035 - t * (y - 0.035 - cy)]);
          g.cv(14, (t) => [x + s * (0.02 + t * 0.22), y - 0.03 - t * (y - 0.03 - (cy + ry * 0.6))]);
        }
        g.st(O.ink2, 0.55, 0.36 * f);
        // soft labyrinth base shadow disc
        g.fe(x, cy + wallH * 0.75, rx * 1.02, ry * 1.02, O.acc, 0.06 * f);
        // lower wall extrusion pass for subtle engraved relief height
        for (let i = 0; i < 5; i++) {
          const r = (i + 1) / 5,
            gap = R(i, 51) * TAU + rot * (i % 2 ? 1 : -1),
            a0 = gap + 0.38,
            a1 = gap + TAU * f - 0.08;
          g.e(x, cy + wallH, rx * r, ry * r, a0, a1);
        }
        g.st(O.ink2, 0.65, 0.42 * f);
        // vertical wall corner drops on radial labyrinth baffles
        for (let i = 0; i < 10; i++) {
          const an = R(i, 52) * TAU + rot,
            r0 = (1 + Math.floor(R(i, 53) * 4)) / 5,
            r1 = r0 + 0.2,
            px0 = x + Math.cos(an) * rx * r0,
            py0 = cy + Math.sin(an) * ry * r0,
            px1 = x + Math.cos(an) * rx * r1,
            py1 = cy + Math.sin(an) * ry * r1;
          g.l(px0, py0, px0, py0 + wallH);
          g.l(px1, py1, px1, py1 + wallH);
          g.l(px0, py0 + wallH, px1, py1 + wallH);
        }
        g.st(O.ink2, 0.5, 0.38 * f);
        // crisp upper labyrinth wall ridges in spot color O.acc
        for (let i = 0; i < 5; i++) {
          const r = (i + 1) / 5,
            gap = R(i, 51) * TAU + rot * (i % 2 ? 1 : -1),
            a0 = gap + 0.38,
            a1 = gap + TAU * f - 0.08;
          g.e(x, cy, rx * r, ry * r, a0, a1);
          // end-cap ticks tying upper rim to wall skirt
          g.l(x + Math.cos(a0) * rx * r, cy + Math.sin(a0) * ry * r, x + Math.cos(a0) * rx * r, cy + wallH + Math.sin(a0) * ry * r);
          g.l(x + Math.cos(a1) * rx * r, cy + Math.sin(a1) * ry * r, x + Math.cos(a1) * rx * r, cy + wallH + Math.sin(a1) * ry * r);
        }
        for (let i = 0; i < 10; i++) {
          const an = R(i, 52) * TAU + rot,
            r0 = (1 + Math.floor(R(i, 53) * 4)) / 5,
            r1 = r0 + 0.2;
          g.l(x + Math.cos(an) * rx * r0, cy + Math.sin(an) * ry * r0, x + Math.cos(an) * rx * r1, cy + Math.sin(an) * ry * r1);
        }
        g.st(O.acc, 1.25, f);
        // tiny glowing center dot marking the heart of the labyrinth
        g.fe(x, cy, 0.022 * f, 0.012 * f, O.acc, 0.9 * f);
      }
    },
  });

  /* =============================== ARCANE =============================== */
  function deco(g, x, yb, w, h, k, idx) {
    // monumental Art Deco tower: knockout silhouette, stepped crown, fluted ribs, shaded right face, recessed lancet windows
    const hw = w / 2,
      body = [
        [x - hw, yb],
        [x - hw, yb - h],
        [x + hw, yb - h],
        [x + hw, yb],
      ];
    g.ko(body);
    // stepped ziggurat setbacks
    let ww = w,
      yy = yb - h;
    for (let i = 0; i < 3; i++) {
      const nw = ww * 0.68,
        dh = h * 0.072;
      g.ko([
        [x - nw / 2, yy],
        [x - nw / 2, yy - dh],
        [x + nw / 2, yy - dh],
        [x + nw / 2, yy],
      ]);
      g.hatch(
        [
          [x + nw * 0.14, yy - dh],
          [x + nw / 2, yy - dh],
          [x + nw / 2, yy],
          [x + nw * 0.14, yy],
        ],
        2.6 * g.O.sc,
        -1.2,
        g.O.ink2,
        0.5,
        0.35 * g.O.a,
      );
      g.pl([
        [x - ww / 2, yy],
        [x - nw / 2, yy],
        [x - nw / 2, yy - dh],
        [x + nw / 2, yy - dh],
        [x + nw / 2, yy],
        [x + ww / 2, yy],
      ]);
      // crisp setback cornice overhang
      g.l(x - nw / 2 - 0.008, yy - dh, x + nw / 2 + 0.008, yy - dh);
      ww = nw;
      yy -= dh;
    }
    // right-side shaft shadow hatching (light from upper left)
    g.hatch(
      [
        [x + hw * 0.34, yb - h],
        [x + hw, yb - h],
        [x + hw, yb],
        [x + hw * 0.34, yb],
      ],
      2.6 * g.O.sc,
      -1.35,
      g.O.ink2,
      0.5,
      0.34 * g.O.a,
    );
    // shaft contours & Art Deco vertical fluting
    g.l(x - hw, yb, x - hw, yb - h);
    g.l(x + hw, yb, x + hw, yb - h);
    g.l(x, yb, x, yb - h);
    g.l(x - hw * 0.45, yb, x - hw * 0.45, yb - h * 0.96);
    g.l(x + hw * 0.45, yb, x + hw * 0.45, yb - h * 0.96);
    // horizontal spandrel bands
    for (let j = 1; j < 6; j++) {
      const y = yb - (h * j) / 6;
      g.l(x - hw, y, x + hw, y);
    }
    // alternating dome cupola or stepped spire needle
    if (k % 2) {
      g.e(x, yy, ww / 2, ww * 0.52, PI, TAU);
      g.l(x, yy - ww * 0.52, x, yy - ww * 0.52 - h * 0.09);
    } else {
      g.pl([
        [x - ww * 0.34, yy],
        [x, yy - h * 0.22],
        [x + ww * 0.34, yy],
      ]);
      g.l(x, yy - h * 0.22, x, yy - h * 0.28);
    }
    g.st(g.O.ink, 0.85, g.O.a);
    // recessed lancet window lights strictly inside architectural window bays
    for (let j = 1; j < 5; j++) {
      if (R(idx, j + 80) > 0.58) {
        const y = yb - (h * j) / 6 - 0.045,
          wx = x - hw * 0.28 - (j % 2 ? 0 : hw * 0.44);
        g.fill(
          [
            [wx - 0.008, y],
            [wx + 0.012, y],
            [wx + 0.012, y + 0.032],
            [wx - 0.008, y + 0.032],
          ],
          g.O.acc,
          0.55 * g.O.a,
        );
      }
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
      // Piltover skyline: symmetrical pyramidal rhythm of Art Deco towers
      const tw = [
        [-1.36, 0.14, 0.96],
        [-1.02, 0.21, 1.38],
        [-0.64, 0.13, 0.88],
        [-0.3, 0.23, 1.18],
        [0.54, 0.15, 0.96],
        [0.9, 0.25, 1.44],
        [1.3, 0.16, 1.0],
        [1.58, 0.12, 0.72],
      ];
      tw.forEach(([x, w, h], i) => {
        const f = sm(a * 1.5 - 0.08 * i);
        if (f > 0.02) deco(g, x - dp * 0.04, by - 0.12, w, h * 0.85 * f, i + 3, i);
      });
      // heroic clock tower with arched belfry, Roman dial ticks, pitched copper spire
      const ct = 1.3,
        ch = 0.98 * sm(a * 1.2);
      if (ch > 0.05) {
        const cbx = ct - 0.11,
          cby = by - 0.12 - ch;
        g.kr(cbx, cby, 0.22, ch);
        g.hatch(
          [
            [ct + 0.04, cby],
            [cbx + 0.22, cby],
            [cbx + 0.22, by - 0.12],
            [ct + 0.04, by - 0.12],
          ],
          2.6 * O.sc,
          -1.35,
          O.ink2,
          0.5,
          0.36 * a,
        );
        g.r(cbx, cby, 0.22, ch);
        g.r(cbx - 0.015, cby + 0.26, 0.25, 0.025);
        g.r(cbx - 0.015, cby - 0.02, 0.25, 0.02);
        // pointed pitched spire with central rib & finial
        g.ko([
          [cbx - 0.02, cby - 0.02],
          [ct, cby - 0.28],
          [cbx + 0.24, cby - 0.02],
        ]);
        g.pl([
          [cbx - 0.02, cby - 0.02],
          [ct, cby - 0.28],
          [cbx + 0.24, cby - 0.02],
        ], 1);
        g.l(ct, cby - 0.28, ct, cby - 0.35);
        g.l(ct, cby - 0.28, ct, cby - 0.02);
        // arched belfry louvers beneath dial
        for (const lx of [ct - 0.055, ct + 0.055]) {
          g.e(lx, cby + 0.38, 0.024, 0.026, PI, TAU);
          g.l(lx - 0.024, cby + 0.38, lx - 0.024, cby + 0.48);
          g.l(lx + 0.024, cby + 0.38, lx + 0.024, cby + 0.48);
        }
        // recessed clock face with tick marks & tapered hands
        const cfy = cby + 0.135;
        g.ke(ct, cfy, 0.075, 0.075);
        g.e(ct, cfy, 0.075, 0.075);
        g.e(ct, cfy, 0.064, 0.064);
        for (let t = 0; t < 12; t++) {
          const an = (t / 12) * TAU,
            r0 = t % 3 ? 0.052 : 0.044;
          g.l(ct + Math.cos(an) * r0, cfy + Math.sin(an) * r0, ct + Math.cos(an) * 0.062, cfy + Math.sin(an) * 0.062);
        }
        g.l(ct, cfy, ct + 0.036, cfy - 0.026);
        g.l(ct, cfy, ct, cfy - 0.052);
        g.st(O.ink, 0.95, a);
      }
      // monumental vaulted masonry Bridge of Progress deck & parapet
      g.kr(x0, by - 0.12, x1 - x0, 0.2);
      g.fill(
        [
          [x0, by + 0.01],
          [x1, by + 0.01],
          [x1, by + 0.07],
          [x0, by + 0.07],
        ],
        O.ink,
        0.1 * a,
      );
      g.l(x0, by - 0.12, x1, by - 0.12);
      g.l(x0, by - 0.095, x1, by - 0.095);
      g.l(x0, by, x1, by);
      g.l(x0, by + 0.07, x1, by + 0.07);
      // balustrades punctuated by stone parapet piers & small globe lanterns
      for (let x = x0 + 0.04; x < x1 - 0.02; x += 0.05) {
        const isPier = Math.abs(((x - x0 - 0.1) % 0.7) + 0.7) % 0.7 < 0.05;
        if (!isPier) g.l(x, by - 0.095, x, by - 0.005);
      }
      g.st(O.ink, 0.9, a);
      // vaulted stone arches with radial voussoirs, keystones, spandrel shadow hatching, tapered river piers
      const span = (x1 - x0 - 0.16) / 5;
      for (let k = 0; k < 5; k++) {
        const xa = x0 + 0.08 + k * span,
          cx = xa + span / 2,
          R0 = span * 0.45,
          Ri = span * 0.37;
        // piers dropping down to the chasm river
        const pierPts = [
          [xa - 0.032, by + 0.07],
          [xa + 0.032, by + 0.07],
          [xa + 0.052, by + 0.44],
          [xa - 0.052, by + 0.44],
        ];
        g.ko(pierPts);
        g.hatch(
          [
            [xa, by + 0.07],
            [xa + 0.032, by + 0.07],
            [xa + 0.052, by + 0.44],
            [xa, by + 0.44],
          ],
          2.2 * O.sc,
          -1.4,
          O.ink2,
          0.5,
          0.4 * a,
        );
        g.pl(pierPts, 1);
        if (k === 4) {
          const xb = xa + span,
            rp = [
              [xb - 0.032, by + 0.07],
              [xb + 0.032, by + 0.07],
              [xb + 0.052, by + 0.44],
              [xb - 0.052, by + 0.44],
            ];
          g.ko(rp);
          g.pl(rp, 1);
        }
        // outer & inner arch soffit rings
        g.e(cx, by + 0.07, R0, 0.27, 0, PI);
        g.e(cx, by + 0.07, Ri, 0.22, 0, PI);
        // radial voussoir joints + central keystone
        for (let v = 1; v < 8; v++) {
          const an = (v / 8) * PI;
          g.l(cx + Math.cos(an) * Ri, by + 0.07 + Math.sin(an) * 0.22, cx + Math.cos(an) * R0, by + 0.07 + Math.sin(an) * 0.27);
        }
        // tiny lantern globe atop pier cap
        g.l(xa, by - 0.12, xa, by - 0.2);
        g.fe(xa, by - 0.21, 0.017, 0.017, O.acc, 0.9 * a);
        g.e(xa, by - 0.21, 0.022, 0.022);
      }
      g.st(O.ink, 1.0, a);
      // monumental draped Art Deco guardian statues flanking the bridge center
      const statue = (x, s) => {
        const yb = by - 0.12;
        // tiered carved stone pedestal with recessed plaque
        const ped = [
          [x - 0.105, yb],
          [x - 0.095, yb - 0.14],
          [x + 0.095, yb - 0.14],
          [x + 0.105, yb],
        ];
        g.ko(ped);
        g.pl(ped, 1);
        g.r(x - 0.12, yb - 0.17, 0.24, 0.032);
        g.r(x - 0.065, yb - 0.115, 0.13, 0.075);
        g.hatch(
          [
            [x + 0.02, yb - 0.14],
            [x + 0.095, yb - 0.14],
            [x + 0.105, yb],
            [x + 0.02, yb],
          ],
          2.4 * O.sc,
          -1.2,
          O.ink2,
          0.5,
          0.35 * a,
        );
        const h = 0.65 * sm(a * 1.3),
          yt = yb - 0.172;
        // sculpted heroic draped figure facing inward (direction s)
        const cloak = [
          [x - 0.08 * s, yt],
          [x - 0.1 * s, yt - h * 0.45],
          [x - 0.072 * s, yt - h * 0.78],
          [x - 0.03 * s, yt - h * 0.85],
          [x + 0.06 * s, yt - h * 0.84],
          [x + 0.095 * s, yt - h * 0.56],
          [x + 0.072 * s, yt],
        ];
        g.ko(cloak);
        // right-side sculpted shadow fold
        g.hatch(
          s > 0
            ? [
                [x + 0.015, yt - h * 0.82],
                [x + 0.095, yt - h * 0.56],
                [x + 0.072, yt],
                [x + 0.015, yt],
              ]
            : [
                [x + 0.015, yt - h * 0.82],
                [x + 0.085, yt - h * 0.45],
                [x + 0.08, yt],
                [x + 0.015, yt],
              ],
          2.3 * O.sc,
          -1.35,
          O.ink2,
          0.55,
          0.42 * a,
        );
        g.pl(cloak, 1);
        // vertical Art Deco drapery pleats
        for (const p of [-0.04, 0, 0.038]) {
          g.cv(8, (t) => [x + p * s + Math.sin(t * PI) * 0.008 * s, yt - t * h * 0.72]);
        }
        // head & geometric helm/crest profile
        const hy = yt - h * 0.92;
        g.ke(x, hy, 0.046, 0.056);
        g.e(x, hy, 0.046, 0.056);
        g.pl([
          [x - 0.045 * s, hy - 0.02],
          [x - 0.02 * s, hy - 0.07],
          [x + 0.035 * s, hy - 0.055],
          [x + 0.046 * s, hy - 0.01],
        ]);
        // raised arm gripping tall torch-beacon staff
        const ex = x + 0.16 * s,
          ey = yt - h * 0.86,
          tx = x + 0.21 * s,
          ty = yt - h * 1.15;
        g.l(x + 0.055 * s, yt - h * 0.76, ex, ey);
        g.l(x + 0.068 * s, yt - h * 0.71, ex + 0.02 * s, ey + 0.02);
        g.l(tx, ey + 0.08, tx, ty);
        g.st(O.ink, 1.05, a);
        // geometric torch/hextech lantern echo in O.acc
        const fl = [
          [tx, ty - 0.055],
          [tx + 0.026, ty - 0.012],
          [tx, ty + 0.02],
          [tx - 0.026, ty - 0.012],
        ];
        g.fill(fl, O.acc, 0.88 * a);
        g.pl(fl, 1);
        g.st(O.ink, 0.75, a);
      };
      statue(-0.95, 1);
      statue(0.45, -1);
      // Zaun undercity chasm cliffs with stratified geological rock hatching
      const zl = [
          [x0, 0.14],
          [-1.32, 0.22],
          [-1.4, 0.44],
          [-1.08, 0.56],
          [-1.22, 0.88],
          [-1.12, 0.96],
          [x0, 0.96],
        ],
        zr = [
          [x1, 0.14],
          [1.42, 0.22],
          [1.52, 0.45],
          [1.18, 0.58],
          [1.32, 0.88],
          [1.22, 0.96],
          [x1, 0.96],
        ];
      for (const z of [zl, zr]) {
        g.ko(z);
        g.hatch(z, 2.8 * O.sc, 0.88, O.ink2, 0.6, 0.48 * a);
        g.hatch(z, 5.4 * O.sc, -0.35, O.ink, 0.5, 0.22 * a);
        g.pl(z.slice(0, -1));
        g.st(O.ink, 1.05, a);
      }
      // nestled undercity shanty gables/windows tucked against cliff ledges (no floating confetti!)
      const shanties = [
        [-1.32, 0.36, 0.14, 0.11],
        [-1.16, 0.65, 0.16, 0.13],
        [1.26, 0.34, 0.15, 0.12],
        [1.16, 0.66, 0.17, 0.12],
      ];
      for (const [sx, sy, sw, sh] of shanties) {
        g.kr(sx, sy, sw, sh);
        g.r(sx, sy, sw, sh);
        g.pl([
          [sx - 0.012, sy],
          [sx + sw / 2, sy - 0.04],
          [sx + sw + 0.012, sy],
        ]);
        g.st(O.ink, 0.8, a);
        // glowing recessed undercity window panes inside real frames
        for (const ox of [0.025, 0.08]) {
          g.fill(
            [
              [sx + ox, sy + 0.032],
              [sx + ox + 0.036, sy + 0.032],
              [sx + ox + 0.036, sy + 0.072],
              [sx + ox, sy + 0.072],
            ],
            O.acc2,
            0.78 * a,
          );
          g.r(sx + ox, sy + 0.032, 0.036, 0.04);
        }
        g.st(O.ink, 0.6, a);
      }
      // bolted iron industrial steam pipes crossing the chasm
      const pipes = [
        [
          [-1.32, 0.31],
          [-0.62, 0.31],
          [-0.62, 0.51],
          [0.42, 0.51],
        ],
        [
          [1.42, 0.39],
          [0.88, 0.39],
          [0.88, 0.69],
          [-0.22, 0.69],
          [-0.22, 0.92],
        ],
        [
          [-1.14, 0.79],
          [-0.5, 0.79],
          [-0.5, 0.92],
        ],
      ];
      for (const P of pipes) {
        g.pl(P);
        g.pl(P.map(([x, y]) => [x, y + 0.034]));
        for (let i = 0; i < P.length - 1; i++) {
          const [xa, ya] = P[i],
            [xb, yb] = P[i + 1];
          for (let t = 0.25; t < 0.98; t += 0.25) {
            const x = xa + (xb - xa) * t,
              y = ya + (yb - ya) * t;
            xa === xb ? g.l(x - 0.02, y, x + 0.054, y) : g.l(x, y - 0.015, x, y + 0.049);
          }
        }
      }
      g.st(O.ink, 0.85, a);
      // tapered industrial smokestacks with rim collars & soft rising steam plumes
      for (let k = 0; k < 3; k++) {
        const sx = -0.1 + k * 0.36,
          yb = 0.93,
          sh = 0.3 + k * 0.055;
        const stPts = [
          [sx - 0.01, yb],
          [sx + 0.008, yb - sh],
          [sx + 0.062, yb - sh],
          [sx + 0.08, yb],
        ];
        g.ko(stPts);
        g.hatch(
          [
            [sx + 0.042, yb - sh],
            [sx + 0.062, yb - sh],
            [sx + 0.08, yb],
            [sx + 0.042, yb],
          ],
          2.2 * O.sc,
          -1.4,
          O.ink2,
          0.45,
          0.35 * a,
        );
        g.pl(stPts, 1);
        g.r(sx - 0.004, yb - sh - 0.022, 0.078, 0.022);
        g.st(O.ink, 0.85, a);
        g.cv(20, (t) => [sx + 0.035 + Math.sin(t * 5.8 + dp * 2 + k) * 0.045 * t, yb - sh - 0.04 - t * 0.32]);
        g.cv(16, (t) => [sx + 0.05 + Math.sin(t * 5.8 + dp * 2 + k + 0.8) * 0.032 * t, yb - sh - 0.07 - t * 0.24]);
        g.st(O.ink2, 0.6, 0.45 * a);
      }
      // river surface ripples + faint vertical pier reflections + subtle undercity glow reflections
      for (let k = 0; k < 6; k++) {
        const ry = 0.56 + k * 0.07;
        g.cv(26, (t) => [-1.14 + t * 2.38, ry + Math.sin(t * 10 + k * 1.4 + dp * 1.5) * 0.009]);
      }
      g.st(O.ink2, 0.6, 0.38 * a);
      for (const rx of [-1.05, 1.05]) {
        for (let k = 0; k < 4; k++) {
          const w = 0.09 - k * 0.015;
          g.l(rx - w, 0.78 + k * 0.042, rx + w, 0.78 + k * 0.042);
        }
      }
      g.st(O.acc2, 0.9, 0.52 * a);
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
        bh = 1.5,
        fw = 0.08;
      // subtle wall cast shadow below & right of the chalkboard frame
      g.fill(
        [
          [bx - fw + 0.05, byy + bh + fw],
          [bx + bw + fw + 0.05, byy + bh + fw],
          [bx + bw + fw + 0.05, byy + bh + fw + 0.07],
          [bx - fw + 0.05, byy + bh + fw + 0.07],
        ],
        O.ink,
        0.12 * a,
      );
      g.fill(
        [
          [bx + bw + fw, byy - fw + 0.05],
          [bx + bw + fw + 0.055, byy - fw + 0.05],
          [bx + bw + fw + 0.055, byy + bh + fw + 0.07],
          [bx + bw + fw, byy + bh + fw + 0.07],
        ],
        O.ink,
        0.1 * a,
      );
      // wood frame outer rectangle + recessed slate bezel + 45° mitered corner joints
      g.kr(bx - fw, byy - fw, bw + fw * 2, bh + fw * 2);
      g.r(bx - fw, byy - fw, bw + fw * 2, bh + fw * 2);
      g.r(bx, byy, bw, bh);
      // mitered corners
      g.l(bx - fw, byy - fw, bx, byy);
      g.l(bx + bw + fw, byy - fw, bx + bw, byy);
      g.l(bx - fw, byy + bh + fw, bx, byy + bh);
      g.l(bx + bw + fw, byy + bh + fw, bx + bw, byy + bh);
      // subtle wood grain lines along rails
      g.l(bx + 0.12, byy - fw * 0.45, bx + bw - 0.16, byy - fw * 0.45);
      g.l(bx - fw * 0.5, byy + 0.22, bx - fw * 0.5, byy + bh - 0.25);
      g.l(bx + bw + fw * 0.5, byy + 0.18, bx + bw + fw * 0.5, byy + bh - 0.2);
      g.st(O.ink, 1.05, a);
      // inner recessed slate shadow along top & left edges (depth into the wooden frame)
      g.fill(
        [
          [bx, byy],
          [bx + bw, byy],
          [bx + bw, byy + 0.04],
          [bx, byy + 0.04],
        ],
        O.ink,
        0.11 * a,
      );
      g.fill(
        [
          [bx, byy],
          [bx + 0.036, byy],
          [bx + 0.036, byy + bh],
          [bx, byy + bh],
        ],
        O.ink,
        0.08 * a,
      );
      g.hatch(
        [
          [bx - fw, byy - fw],
          [bx + bw + fw, byy - fw],
          [bx + bw, byy],
          [bx, byy],
        ],
        2.5 * O.sc,
        0,
        O.ink2,
        0.48,
        0.4 * a,
      );
      // faint horizontal eraser sweep smudges on the chalkboard slate
      for (let k = 0; k < 5; k++) {
        const sy = byy + 0.2 + k * 0.25 + (R(k, 102) - 0.5) * 0.06,
          sx = bx + 0.18 + R(k, 101) * 0.5;
        g.cv(16, (t) => [sx + t * (1.2 + R(k, 103) * 0.9), sy + Math.sin(t * 3.1 + k) * 0.025]);
      }
      g.st(O.ink2, 3.6, 0.055 * a);
      // projecting chalk tray with brackets, felt eraser, and tapered chalk sticks (incl. one O.acc echo nub)
      const ty = byy + bh + fw;
      g.kr(bx - 0.12, ty, bw + 0.24, 0.07);
      g.r(bx - 0.12, ty, bw + 0.24, 0.07);
      g.hatch(
        [
          [bx - 0.12, ty + 0.07],
          [bx + bw + 0.12, ty + 0.07],
          [bx + bw + 0.08, ty + 0.115],
          [bx - 0.08, ty + 0.115],
        ],
        2.4 * O.sc,
        -0.7,
        O.ink2,
        0.5,
        0.35 * a,
      );
      // small wall mounting brackets under tray
      for (const brx of [bx + 0.45, bx + bw - 0.45]) {
        g.pl([
          [brx - 0.03, ty + 0.07],
          [brx - 0.018, ty + 0.145],
          [brx + 0.018, ty + 0.145],
          [brx + 0.03, ty + 0.07],
        ]);
      }
      // detailed chalkboard eraser (wood handle cap + felt lower pad)
      const ex = bx + bw * 0.61;
      g.kr(ex, ty - 0.075, 0.24, 0.075);
      g.r(ex, ty - 0.075, 0.24, 0.045);
      g.r(ex + 0.008, ty - 0.03, 0.224, 0.03);
      g.fill(
        [
          [ex + 0.008, ty - 0.03],
          [ex + 0.232, ty - 0.03],
          [ex + 0.232, ty],
          [ex + 0.008, ty],
        ],
        O.ink2,
        0.22 * a,
      );
      // chalk sticks (white/halo sticks + tiny O.acc nub echoing the floating dot)
      g.kr(bx + bw * 0.77, ty - 0.028, 0.17, 0.028);
      g.r(bx + bw * 0.77, ty - 0.028, 0.17, 0.028);
      g.kr(bx + 0.36, ty - 0.026, 0.13, 0.026);
      g.r(bx + 0.36, ty - 0.026, 0.13, 0.026);
      g.st(O.ink, 0.9, a);
      const ax = bx + 0.56;
      g.fill(
        [
          [ax, ty - 0.024],
          [ax + 0.075, ty - 0.024],
          [ax + 0.075, ty],
          [ax, ty],
        ],
        O.acc,
        0.82 * a,
      );
      g.r(ax, ty - 0.024, 0.075, 0.024);
      g.st(O.ink, 0.75, a);
      // expressive self-intersecting cursive "Jeremy Bearimy" loops with forward italic slant & curled 'y' tail
      const f = sm(a * 1.25),
        L = 2.38,
        sx = bx + 0.3,
        sy = byy + bh * 0.65;
      // each entry: [height, loopWidth, slant, dip] — positive loopWidth sweeps backward to form real cursive loops
      const loops = [
        [0.54, 0.11, 0.14, 0], // J (tall sweeping ascender)
        [0.2, 0.095, 0.07, 0], // e
        [0.22, 0.06, 0.07, 0], // r
        [0.18, 0.09, 0.065, 0], // e
        [0.21, 0.068, 0.065, 0], // m
        [0.2, 0.068, 0.065, 0], // y
        [0.52, 0.125, 0.13, 0], // B (tall bold loop)
        [0.2, 0.092, 0.07, 0], // e
        [0.21, 0.088, 0.07, 0], // a
        [0.19, 0.062, 0.065, 0], // r
        [0.26, 0.082, 0.07, 0], // i (below the floating O.acc dot!)
        [0.21, 0.068, 0.065, 0], // m
        [0.2, 0.07, 0.065, 1], // y (curls down & backward into classic tail flourish)
      ];
      const samp = (t) => {
        const n = loops.length,
          q = cl(t, 0, 1) * n,
          i = Math.min(n - 1, Math.floor(q)),
          fr = q - i,
          [lh, lw, sl, isTail] = loops[i],
          ang = fr * TAU;
        // real cursive loop: climbs smoothly right, arcs over the top, loops BACK leftward, descends crossing itself
        const baseX = sx + (i / n) * L + (fr / n) * L;
        const dx = -Math.sin(ang) * lw + ((1 - Math.cos(ang)) * 0.5) * sl;
        let dy = -((1 - Math.cos(ang)) * 0.5) * lh;
        if (isTail && fr > 0.42) {
          const u2 = (fr - 0.42) / 0.58;
          return [
            baseX + dx - Math.sin(u2 * PI * 1.15) * 0.28 * u2 - u2 * 0.14,
            sy + dy * (1 - u2) + Math.sin(u2 * PI) * 0.36 + u2 * 0.08,
          ];
        }
        return [baseX + dx, sy + dy];
      };
      // primary expressive cursive stroke + subtle offset chalk-edge pass for natural weight & warmth
      const N = Math.round(360 * f) + 2;
      g.cv(N, (t) => samp(t * f));
      g.st(O.ink, 1.85, 0.96);
      g.cv(N, (t) => {
        const [px, py] = samp(t * f);
        return [px + 0.008, py + 0.007];
      });
      g.st(O.ink, 0.85, 0.44);
      // iconic "dot over the i" ("Tuesdays, and also July, and sometimes it's never") in O.acc
      const iT = 10.5 / loops.length;
      if (f > iT * 0.85) {
        const k = sm((f - iT * 0.85) / 0.18),
          [ix, iy] = samp(iT),
          dx = ix + 0.08,
          dy = iy - 0.28 - dp * 0.03;
        g.fe(dx, dy, 0.052 * k, 0.052 * k, O.acc, 0.96);
        g.e(dx, dy, 0.092 * k, 0.092 * k, 0.25, TAU - 0.15);
        g.st(O.acc, 0.85, 0.65 * k);
      }
    },
  });

  /* =============================== PANTHEON =============================== */
  /* brain in left profile: frontal lobe left, occipital right, temporal lobe below; a smooth closed spline */
  const BR = [
    [-0.86, 0.16],
    [-1.02, -0.14],
    [-0.8, -0.56],
    [-0.22, -0.76],
    [0.42, -0.68],
    [0.86, -0.36],
    [0.98, 0.02],
    [0.78, 0.22],
    [0.44, 0.26],
    [0.12, 0.44],
    [-0.36, 0.4],
    [-0.64, 0.3],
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
        sc = 1 - L * 0.036,
        B = (x, y) => [bx + x * 0.74 * sc, by + y * 0.68 * sc];
      const out = [];
      for (let i = 0; i <= 96; i++) {
        const [x, y] = brainShape(i / 96);
        out.push([bx + x, by + y]);
      }
      const shell = (k) => out.map(([x, y]) => [bx + (x - bx) * k, by + (y - by) * k]);
      // detailed striated cerebellum nestled behind occipital notch + curved brainstem (pons & medulla)
      const [cbx, cby] = B(0.56, 0.34);
      g.ke(cbx, cby, 0.22, 0.125);
      g.fill(
        [
          [cbx - 0.2, cby + 0.02],
          [cbx + 0.21, cby + 0.01],
          [cbx + 0.18, cby + 0.12],
          [cbx - 0.15, cby + 0.12],
        ],
        O.ink2,
        0.16 * a,
      );
      g.e(cbx, cby, 0.22, 0.125);
      for (let k = -2; k <= 2; k++) {
        const off = k * 0.03;
        g.e(cbx + 0.01, cby + off, 0.2 - Math.abs(k) * 0.026, 0.046, PI * 0.06, PI * 0.94);
      }
      // anatomical curved pons & medulla tapering softly downward
      const [s0x, s0y] = B(0.24, 0.36),
        [s1x, s1y] = B(0.28, 0.92);
      g.cv(16, (t) => [s0x + Math.sin(t * PI) * 0.035 + t * 0.02, s0y + t * (s1y - s0y)]);
      g.cv(16, (t) => [s0x + 0.12 - t * 0.035 + Math.sin(t * PI) * 0.025, s0y + t * (s1y - s0y)]);
      g.cv(10, (t) => [s0x + 0.01 + t * 0.1, s0y + 0.16 + Math.sin(t * PI) * 0.02]);
      g.st(O.ink, 0.95, a);
      // delicate ghosted outer cortical contours receding behind active scan surface
      g.ko(out);
      g.pl(out, 1);
      g.st(O.ink2, 0.65, a * 0.42);
      for (let k = 1; k <= L; k++) g.pl(shell(1 - (k - 0.5) * 0.036), 1);
      g.st(O.ink2, 0.48, a * 0.3);
      const cur = shell(sc);
      g.ko(cur);
      // subtle directional volumetric shading along underside of temporal & occipital lobes
      c.save();
      c.clip(g.p2(cur));
      const shadePoly = [
        B(-0.95, 0.08),
        B(-0.55, 0.18),
        B(0.05, 0.16),
        B(0.65, -0.05),
        B(1.0, -0.15),
        B(1.0, 0.55),
        B(-1.0, 0.55),
      ];
      g.hatch(shadePoly, 2.5 * O.sc, -0.55, O.ink2, 0.5, 0.28 * a);
      // coherent anatomical cortical sulci & curving gyri following each lobe
      c.beginPath();
      const smooth = (pts) =>
        g.cv(28, (t) => {
          const n = pts.length - 1,
            q = cl(t, 0, 1) * n,
            i = Math.min(n - 1, Math.floor(q)),
            fr = q - i,
            P = (k) => pts[cl(i + k, 0, n)],
            f2 = fr * fr,
            f3 = f2 * fr;
          const p0 = P(-1),
            p1 = P(0),
            p2 = P(1),
            p3 = P(2);
          return B(
            0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * fr + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * f2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * f3),
            0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * fr + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * f2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * f3),
          );
        });
      // major fissures: Sylvian (lateral) & central sulcus
      smooth([
        [-0.64, 0.25],
        [-0.3, 0.14],
        [0.02, 0.03],
        [0.34, -0.1],
      ]);
      smooth([
        [0.06, -0.74],
        [-0.02, -0.44],
        [-0.1, -0.16],
        [-0.16, 0.08],
      ]);
      g.st(O.ink, 1.05, 0.92 * a);
      // secondary curving frontal, parietal, temporal & occipital gyri
      const gyri = [
        [
          [-0.86, -0.02],
          [-0.66, -0.18],
          [-0.44, -0.14],
          [-0.24, -0.22],
        ],
        [
          [-0.78, -0.34],
          [-0.5, -0.42],
          [-0.26, -0.34],
          [-0.12, -0.46],
        ],
        [
          [-0.58, -0.58],
          [-0.32, -0.6],
          [-0.16, -0.54],
        ],
        [
          [0.16, -0.58],
          [0.36, -0.46],
          [0.54, -0.3],
          [0.74, -0.28],
        ],
        [
          [0.04, -0.28],
          [0.24, -0.24],
          [0.42, -0.14],
          [0.64, -0.08],
        ],
        [
          [0.3, -0.4],
          [0.52, -0.42],
          [0.76, -0.2],
        ],
        [
          [0.52, 0.02],
          [0.72, 0.02],
          [0.86, 0.12],
        ],
        [
          [-0.42, 0.28],
          [-0.16, 0.24],
          [0.1, 0.2],
          [0.32, 0.12],
        ],
        [
          [-0.22, 0.34],
          [0.04, 0.32],
          [0.28, 0.24],
        ],
        [
          [-0.62, 0.04],
          [-0.42, -0.02],
          [-0.28, 0.02],
        ],
        [
          [-0.08, 0.08],
          [0.16, 0.08],
          [0.38, 0.0],
        ],
      ];
      for (const path of gyri) smooth(path);
      g.st(O.ink, 0.72, 0.85 * a);
      // subtle active scan-plane cross curve across cortex
      const spx = bx + 0.08 + dp * 0.06;
      g.cv(16, (t) => [spx + Math.sin(t * PI) * 0.06, by - 0.52 + t * 0.84]);
      g.st(O.acc, 0.85, 0.55 * f);
      c.restore();
      g.pl(cur, 1);
      g.st(O.ink, 1.25, a);
      // precision optical laser scanner head & articulated mounting arm
      const t0 = (((0.62 + dp * 0.14 + a * 0.2) % 1) + 1) % 1,
        [ex, ey] = brainShape(t0),
        hx = bx + ex * sc,
        hy = by + ey * sc,
        an = Math.atan2(ey, ex),
        ca = Math.cos(an),
        sa = Math.sin(an),
        nx = -sa,
        ny = ca,
        ax = hx + ca * 0.48,
        ay = hy + sa * 0.48;
      // focused beam + crisp pinpoint reticle right on the cortex
      g.l(ax - ca * 0.06, ay - sa * 0.06, hx, hy);
      g.st(O.acc, 1.45, f);
      g.fe(hx, hy, 0.018 * f, 0.018 * f, O.acc, 0.95);
      g.e(hx, hy, 0.042 * f, 0.042 * f);
      g.st(O.acc, 0.9, 0.85 * f);
      // tapered optical lens barrel housing oriented along beam axis
      const barrel = [
        [ax - ca * 0.06 + nx * 0.036, ay - sa * 0.06 + ny * 0.036],
        [ax + ca * 0.08 + nx * 0.058, ay + sa * 0.08 + ny * 0.058],
        [ax + ca * 0.08 - nx * 0.058, ay + sa * 0.08 - ny * 0.058],
        [ax - ca * 0.06 - nx * 0.036, ay - sa * 0.06 - ny * 0.036],
      ];
      g.ko(barrel);
      g.pl(barrel, 1);
      g.l(ax + ca * 0.01 + nx * 0.046, ay + sa * 0.01 + ny * 0.046, ax + ca * 0.01 - nx * 0.046, ay + sa * 0.01 - ny * 0.046);
      // articulated arm extending gracefully down-left with hinge collar
      const jx = ax + ca * 0.22,
        jy = ay + sa * 0.22;
      g.l(ax + ca * 0.08, ay + sa * 0.08, jx, jy);
      g.ke(jx, jy, 0.026, 0.026);
      g.e(jx, jy, 0.026, 0.026);
      g.l(jx, jy + 0.026, jx - 0.14, jy + 0.12);
      g.st(O.ink, 1.0, f);
      // whisper-fine technical registration lines projecting brain slice -> first data wafer
      const w0x = 0.28,
        w0y = -0.05;
      g.l(bx + 0.56, by - 0.36, w0x, w0y - 0.145);
      g.l(bx + 0.48, by + 0.24, w0x, w0y + 0.145);
      g.st(O.ink2, 0.55, 0.3 * f);
      // 6 crisp isometric glass/wafer slices progressing from organic brain contour -> wireframe mesh -> digital data matrix
      for (let k = 0; k < 6; k++) {
        const t = k / 5,
          x = 0.28 + t * 1.15,
          y = -0.05 - t * 0.14 + dp * 0.035 * (k - 2),
          w = 0.33 * (1 - t * 0.26),
          hh = 0.145,
          th = 0.018;
        const show = sm(f * 1.6 - k * 0.14);
        if (show < 0.02) continue;
        const P = [
          [x - w, y],
          [x, y - hh],
          [x + w, y],
          [x, y + hh],
        ];
        // thin lower plate thickness bevel
        const edge = [
          [x - w, y],
          [x, y + hh],
          [x + w, y],
          [x + w, y + th],
          [x, y + hh + th],
          [x - w, y + th],
        ];
        g.ko(edge);
        g.fill(edge, O.ink2, 0.16 * show);
        g.pl(edge, 1);
        g.ko(P);
        if (k >= 4) g.fill(P, O.acc, 0.08 * show);
        else if (k >= 2) g.fill(P, O.acc2, 0.07 * show);
        g.pl(P, 1);
        g.st(O.ink, 0.88, show);
        if (k < 2) {
          // organic brain slice cross-section contour & subtle inner sulcus echo
          g.cv(40, (q) => {
            const [bx2, by2] = brainShape(q);
            return [x + bx2 * w * 0.96, y + by2 * hh * 1.25];
          });
          g.cv(14, (q) => [x - w * 0.35 + q * w * 0.7, y + Math.sin(q * PI) * 0.028 - 0.015]);
          g.st(O.ink2, 0.65, show * 0.82);
        } else {
          // isometric wireframe mesh evolving into highlighted data cells
          const n = k < 4 ? 3 + k - 1 : 5;
          for (let i = 1; i < n; i++) {
            const s2 = i / n;
            g.l(x - w + w * s2, y - hh * s2, x + w * s2, y + hh - hh * s2);
            g.l(x - w + w * s2, y + hh * s2, x + w * s2, y - hh + hh * s2);
          }
          g.st(k >= 4 ? O.acc : O.ink2, 0.58, show * 0.78);
          // selective filled isometric data bits in final digitized slices
          if (k >= 3) {
            for (let ri = 0; ri < n; ri++)
              for (let ci = 0; ci < n; ci++) {
                if (R(k * 31 + ri, ci + 90) > (k === 5 ? 0.66 : 0.78)) {
                  const u0 = ri / n,
                    u1 = (ri + 1) / n,
                    v0 = ci / n,
                    v1 = (ci + 1) / n,
                    pt = (uu, vv) => [x + (uu - vv) * w, y + (uu + vv - 1) * hh];
                  g.fill([pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)], (ri + ci) % 3 ? O.acc : O.acc2, 0.42 * show);
                }
              }
          }
        }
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
        box = (x, y, z, w, d, h, ko = 1, tint = null) => {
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
          if (tint) {
            g.fill([v[3], v[2], v[5], v[6]], tint, 0.14 * a);
            g.fill([v[2], v[1], v[4], v[5]], tint, 0.24 * a);
          }
          g.pl([v[0], v[1], v[2], v[3]], 1);
          L(v[1], v[4]);
          L(v[2], v[5]);
          L(v[3], v[6]);
          L(v[4], v[5]);
          L(v[5], v[6]);
          return v;
        };
      const Rm = 2.0,
        f = sm(a * 1.3),
        fl = [I(-Rm, -Rm), I(Rm, -Rm), I(Rm, Rm), I(-Rm, Rm)];
      // soft architectural wall tone difference (left wall shaded slightly)
      g.fill([fl[3], fl[0], I(-Rm, -Rm, 0.9), I(-Rm, Rm, 0.9)], O.ink2, 0.055 * a);
      g.hatch(
        [fl[3], fl[0], I(-Rm, -Rm, 0.9), I(-Rm, Rm, 0.9)],
        3.4 * O.sc,
        PI / 2,
        O.ink2,
        0.4,
        0.16 * a,
      );
      // room walls, ceiling corner edge & baseboard moldings
      g.pl([fl[3], fl[0], fl[1]]);
      L(fl[0], I(-Rm, -Rm, 0.9));
      L(fl[1], I(Rm, -Rm, 0.9));
      L(fl[3], I(-Rm, Rm, 0.9));
      L(I(-Rm, -Rm, 0.9), I(Rm, -Rm, 0.9));
      L(I(-Rm, -Rm, 0.9), I(-Rm, Rm, 0.9));
      // baseboard line along both walls
      L(I(-Rm, Rm, 0.075), I(-Rm, -Rm, 0.075));
      L(I(-Rm, -Rm, 0.075), I(Rm, -Rm, 0.075));
      // recessed institutional doorway with inner jamb reveal, lever handle & small indicator panel
      const door = [I(-0.62, -Rm), I(-0.62, -Rm, 0.78), I(0.08, -Rm, 0.78), I(0.08, -Rm)];
      g.pl(door);
      g.pl([I(-0.65, -Rm), I(-0.65, -Rm, 0.81), I(0.11, -Rm, 0.81), I(0.11, -Rm)]);
      g.fill([I(-0.62, -Rm), I(-0.62, -Rm, 0.78), I(-0.56, -Rm, 0.78), I(-0.56, -Rm)], O.ink, 0.14 * a);
      L(I(-0.04, -Rm, 0.38), I(0.03, -Rm, 0.38));
      g.st(O.ink, 0.92, a);
      g.fill([I(0.16, -Rm, 0.56), I(0.24, -Rm, 0.56), I(0.24, -Rm, 0.62), I(0.16, -Rm, 0.62)], O.acc2, 0.5 * a);
      // carpet tile grid + outer floor diamond crisp border + subtle diagonal weave
      for (let i = -4; i <= 4; i++) {
        L(I(i * 0.5, -Rm), I(i * 0.5, Rm));
        L(I(-Rm, i * 0.5), I(Rm, i * 0.5));
      }
      g.st(O.acc2, 0.52, a * 0.38);
      g.pl(fl, 1);
      g.st(O.ink2, 0.55, a * 0.32);
      c.save();
      c.clip(g.p2(fl));
      c.beginPath();
      for (let i = -30; i < 30; i++) {
        const t = i * 0.2;
        L(I(t - Rm, -Rm), I(t + Rm, Rm));
      }
      g.st(O.ink2, 0.4, a * 0.16);
      c.restore();
      const dz = 0.36 * f,
        ph = 0.62 * f;
      // helper: subtle floor contact shadow polygon for desks & divider arms
      const fsh = (x, y, w, d) =>
        g.fill([I(x + 0.04, y + 0.04, 0), I(x + w + 0.05, y + 0.04, 0), I(x + w + 0.05, y + d + 0.05, 0), I(x + 0.04, y + d + 0.05, 0)], O.ink, 0.11 * a);
      fsh(-1.08, -0.05, 2.16, 0.1);
      fsh(-0.05, -1.08, 0.1, 2.16);
      for (const [x, y] of [
        [-0.95, -0.95],
        [0.12, -0.95],
        [-0.95, 0.12],
        [0.12, 0.12],
      ])
        fsh(x, y, 0.83, 0.83);
      // helper: acoustic green/teal fabric partition panel with top trim cap & subtle vertical weave
      const panel = (x, y, w, d) => {
        const v = box(x, y, 0, w, d, ph, 1, O.acc2);
        g.st(O.ink, 0.88, a);
        g.hatch(
          w > d ? [v[3], v[2], v[5], v[6]] : [v[2], v[1], v[4], v[5]],
          2.6 * O.sc,
          PI / 2,
          O.ink2,
          0.42,
          0.26 * a,
        );
      };
      // helper: mid-century MDR swivel chair (5-star base, stem, upholstered cushion + curved backrest)
      const chair = (cx, cy, face) => {
        // 5-star caster base flat on floor
        for (let i = 0; i < 5; i++) {
          const an = (i / 5) * TAU + 0.3;
          L(I(cx, cy, 0.02), I(cx + Math.cos(an) * 0.17, cy + Math.sin(an) * 0.17, 0.01));
        }
        L(I(cx, cy, 0.02), I(cx, cy, 0.21 * f));
        g.st(O.ink, 0.72, a);
        // seat cushion
        box(cx - 0.15, cy - 0.15, 0.21 * f, 0.3, 0.3, 0.055 * f, 1, O.acc2);
        // curved upholstered backrest opposite facing direction
        if (face === '+y') box(cx - 0.14, cy + 0.1, 0.26 * f, 0.28, 0.05, 0.22 * f, 1, O.acc2);
        else if (face === '-y') box(cx - 0.14, cy - 0.15, 0.26 * f, 0.28, 0.05, 0.22 * f, 1, O.acc2);
        else if (face === '+x') box(cx + 0.1, cy - 0.14, 0.26 * f, 0.05, 0.28, 0.22 * f, 1, O.acc2);
        else box(cx - 0.15, cy - 0.14, 0.26 * f, 0.05, 0.28, 0.22 * f, 1, O.acc2);
        g.st(O.ink, 0.82, a);
      };
      // helper: MDR desk with drawer apron, slender chrome legs, Lumon CRT terminal, keyboard & trackball
      const desk = (x, y, n) => {
        // slender legs resting on floor
        for (const [lx, ly] of [
          [0.06, 0.06],
          [0.77, 0.06],
          [0.77, 0.77],
          [0.06, 0.77],
        ]) {
          L(I(x + lx, y + ly, 0), I(x + lx, y + ly, dz - 0.045));
        }
        g.st(O.ink, 0.85, a);
        // desk top with beveled thickness & recessed under-apron
        box(x, y, dz - 0.045, 0.83, 0.83, 0.045, 1);
        g.st(O.ink, 0.9, a);
        // retro chunky CRT terminal housing
        const mx = x + (n % 2 ? 0.14 : 0.42),
          my = y + (n < 3 ? 0.14 : 0.42),
          mh = 0.27 * f;
        box(mx, my, dz, 0.29, 0.29, mh, 1);
        g.st(O.ink, 0.88, a);
        // screen glass bezel facing camera (+y for front row n=1,2; +x for right column n=3,4)
        const frontY = n < 3;
        const fv = frontY
          ? [
              I(mx + 0.035, my + 0.29, dz + 0.045),
              I(mx + 0.255, my + 0.29, dz + 0.045),
              I(mx + 0.255, my + 0.29, dz + mh - 0.042),
              I(mx + 0.035, my + 0.29, dz + mh - 0.042),
            ]
          : [
              I(mx + 0.29, my + 0.255, dz + 0.045),
              I(mx + 0.29, my + 0.035, dz + 0.045),
              I(mx + 0.29, my + 0.035, dz + mh - 0.042),
              I(mx + 0.29, my + 0.255, dz + mh - 0.042),
            ];
        g.fill(fv, O.acc2, 0.34 * a);
        g.pl(fv, 1);
        // subtle abstract macrodata refinement dot/dash matrix lines inside screen (no invented text)
        for (let r = 1; r <= 3; r++) {
          const rf = r / 4;
          if (frontY) {
            L(I(mx + 0.06, my + 0.29, dz + 0.045 + (mh - 0.087) * rf), I(mx + 0.23, my + 0.29, dz + 0.045 + (mh - 0.087) * rf));
          } else {
            L(I(mx + 0.29, my + 0.23, dz + 0.045 + (mh - 0.087) * rf), I(mx + 0.29, my + 0.06, dz + 0.045 + (mh - 0.087) * rf));
          }
        }
        g.st(O.ink, 0.65, 0.72 * a);
        // crisp O.acc spot-color echo: highlighted data bin indicator dot on active front terminal
        if (n === 1) {
          const cp = I(mx + 0.145, my + 0.29, dz + 0.13 * f);
          g.fe(cp[0], cp[1], 0.022, 0.016, O.acc, 0.92 * a);
        }
        // chunky isometric keyboard + tiny trackball resting in front of CRT
        if (frontY) {
          box(mx + 0.02, my + 0.35, dz, 0.25, 0.11, 0.024 * f, 1);
          g.st(O.ink, 0.72, a);
        } else {
          const kx = Math.min(mx + 0.33, x + 0.7);
          box(kx, my + 0.02, dz, 0.11, 0.25, 0.024 * f, 1);
          g.st(O.ink, 0.72, a);
        }
      };
      // TRUE painter's order (strictly ascending x+y depth so ZERO partition/desk clipping bugs!)
      desk(-0.95, -0.95, 4);
      panel(-0.05, -1.08, 0.1, 1.03); // back arm
      panel(-1.08, -0.05, 1.03, 0.1); // left arm
      panel(-0.05, -0.05, 0.1, 0.1); // center hub
      desk(0.12, -0.95, 3);
      chair(1.12, -0.52, '+x');
      desk(-0.95, 0.12, 2);
      chair(-0.54, 1.1, '+y');
      panel(0.05, -0.05, 1.03, 0.1); // right arm
      panel(-0.05, 0.05, 0.1, 1.03); // front arm
      desk(0.12, 0.12, 1);
      chair(0.54, 1.1, '+y');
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
      // Stepped Georgian brick chimney stacks with two cylindrical pots each (NO smoke squiggles!)
      for (const left of [-1.28, 1.36]) {
        g.kr(left, -1.32, 0.24, 0.22);
        g.hatch(
          [
            [left + 0.15, -1.32],
            [left + 0.24, -1.32],
            [left + 0.24, -1.1],
            [left + 0.15, -1.1],
          ],
          2.2 * O.sc,
          -1.35,
          O.ink2,
          0.45,
          0.35 * a,
        );
        g.r(left, -1.32, 0.24, 0.22);
        // stepped corbel cap
        g.kr(left - 0.025, -1.352, 0.29, 0.032);
        g.r(left - 0.025, -1.352, 0.29, 0.032);
        // subtle brick course lines inside stack
        g.l(left, -1.25, left + 0.24, -1.25);
        g.l(left, -1.18, left + 0.24, -1.18);
        // two tapered chimney pots with flared collar rims & right-side shadow line
        for (const pot of [left + 0.025, left + 0.14]) {
          g.kr(pot, -1.465, 0.068, 0.113);
          g.r(pot, -1.465, 0.068, 0.113);
          g.l(pot + 0.048, -1.465, pot + 0.048, -1.352);
          g.kr(pot - 0.013, -1.495, 0.094, 0.03);
          g.r(pot - 0.013, -1.495, 0.094, 0.03);
        }
      }
      // projecting multi-stepped Georgian roof cornice with shadow frieze band
      g.kr(x0 - 0.05, -1.148, x1 - x0 + 0.1, 0.048);
      g.r(x0 - 0.05, -1.148, x1 - x0 + 0.1, 0.048);
      g.fill(
        [
          [x0 - 0.01, -1.1],
          [x1 + 0.01, -1.1],
          [x1 + 0.01, -1.06],
          [x0 - 0.01, -1.06],
        ],
        O.ink,
        0.13 * a,
      );
      g.l(x0, -1.06, x1, -1.06);
      g.l(x0, -1.015, x1, -1.015);
      // delicate cast-iron rainwater downpipe along left edge of terrace
      g.kr(x0 + 0.032, -1.06, 0.032, gy + 1.11);
      g.r(x0 + 0.032, -1.06, 0.032, gy + 1.11);
      for (const py of [-0.72, -0.18, 0.36]) g.r(x0 + 0.022, py, 0.052, 0.024);
      g.st(O.ink, 0.95, a);
      // natural restrained London brickwork courses (calmer near center & openings)
      for (let j = 0; j < 30; j++) {
        const y = gy - j * 0.065;
        if (y < -1.01) break;
        g.l(x0, y, x1, y);
        const o = j % 2 ? 0.06 : 0;
        for (let x = x0 + o; x < x1; x += 0.12)
          if (R(Math.round(x * 50), j) > 0.42) g.l(x, y, x, y - 0.065);
      }
      g.st(O.ink2, 0.46, 0.42 * a);
      // three upper Georgian sash windows with splayed keystone lintels, recessed reveals & parted drapes
      const win = (x, y, w, h) => {
        // splayed stone lintel with central wedge keystone
        const lin = [
          [x - 0.045, y - 0.05],
          [x + w + 0.045, y - 0.05],
          [x + w + 0.03, y],
          [x - 0.03, y],
        ];
        g.ko(lin);
        g.pl(lin, 1);
        g.r(x + w / 2 - 0.024, y - 0.062, 0.048, 0.062);
        // recessed window box with top/left interior shadow reveal
        g.kr(x, y, w, h);
        g.fill(
          [
            [x, y],
            [x + w, y],
            [x + w, y + 0.065],
            [x, y + 0.065],
          ],
          O.ink,
          0.16,
        );
        g.fill(
          [
            [x, y],
            [x + 0.024, y],
            [x + 0.024, y + h],
            [x, y + h],
          ],
          O.ink,
          0.1,
        );
        // subtle parted interior curtains/drapes behind glazing bars
        g.fill(
          [
            [x + 0.008, y + 0.01],
            [x + w * 0.28, y + 0.01],
            [x + w * 0.16, y + h * 0.55],
            [x + 0.008, y + h * 0.85],
          ],
          O.ink2,
          0.13 * a,
        );
        g.fill(
          [
            [x + w - 0.008, y + 0.01],
            [x + w * 0.72, y + 0.01],
            [x + w * 0.84, y + h * 0.55],
            [x + w - 0.008, y + h * 0.85],
          ],
          O.ink2,
          0.13 * a,
        );
        g.r(x, y, w, h);
        // projecting stone sill with underside drip shadow
        g.kr(x - 0.036, y + h, w + 0.072, 0.034);
        g.r(x - 0.036, y + h, w + 0.072, 0.034);
        g.fill(
          [
            [x - 0.03, y + h + 0.034],
            [x + w + 0.03, y + h + 0.034],
            [x + w + 0.03, y + h + 0.056],
            [x - 0.03, y + h + 0.056],
          ],
          O.ink,
          0.14 * a,
        );
        // double-hung sash center meeting rail + slender Georgian muntins
        g.l(x, y + h / 2 - 0.008, x + w, y + h / 2 - 0.008);
        g.l(x, y + h / 2 + 0.008, x + w, y + h / 2 + 0.008);
        for (let k = 1; k < 3; k++) g.l(x + (w * k) / 3, y, x + (w * k) / 3, y + h);
        g.l(x, y + h / 4, x + w, y + h / 4);
        g.l(x, y + h * 0.75, x + w, y + h * 0.75);
      };
      win(-0.7, -0.95, 0.32, 0.6);
      win(0.1, -0.95, 0.32, 0.6);
      win(0.9, -0.95, 0.32, 0.6);
      g.st(O.ink, 0.88, a);
      // Speedy's Cafe next door with paneled fascia, crisp muntins, chairs, coffee cups & door transom
      const sx = -0.12,
        sw = 1.75,
        sy = gy - 0.78;
      g.kr(sx, sy, sw, 0.78);
      g.r(sx, sy, sw, 0.78);
      g.kr(sx, sy - 0.148, sw, 0.148);
      g.r(sx, sy - 0.148, sw, 0.148);
      g.r(sx + 0.035, sy - 0.122, sw - 0.07, 0.098);
      g.r(sx + 0.12, sy + 0.22, 1.0, 0.56);
      g.r(sx + 1.25, sy + 0.2, 0.35, 0.58);
      for (let k = 1; k < 4; k++) g.l(sx + 0.12 + k * 0.25, sy + 0.22, sx + 0.12 + k * 0.25, sy + 0.78);
      g.st(O.ink, 0.9, a);
      g.tx("SPEEDY'S", sx + sw / 2, sy - 0.068, u * 0.09, 'Georgia,serif', O.ink, f);
      // crisp cafe window interior: ledges, bentwood chairs, saucers & coffee cups, diagonal glass glints
      for (let pane = 0; pane < 4; pane++) {
        const left = sx + 0.12 + pane * 0.25;
        g.l(left, sy + 0.58, left + 0.25, sy + 0.58);
        g.l(left + 0.05, sy + 0.38, left + 0.13, sy + 0.3);
        g.l(left + 0.05, sy + 0.43, left + 0.17, sy + 0.31);
        g.e(left + 0.13, sy + 0.69, 0.056, 0.065, PI, TAU);
        g.l(left + 0.074, sy + 0.69, left + 0.074, sy + 0.78);
        g.l(left + 0.186, sy + 0.69, left + 0.186, sy + 0.78);
        g.l(left + 0.074, sy + 0.71, left + 0.186, sy + 0.71);
        if (pane % 2) continue;
        g.e(left + 0.16, sy + 0.54, 0.017, 0.014);
        g.e(left + 0.12, sy + 0.526, 0.042, 0.046, 0, PI);
        g.l(left + 0.077, sy + 0.526, left + 0.163, sy + 0.526);
        g.l(left + 0.068, sy + 0.573, left + 0.172, sy + 0.573);
      }
      // cafe door glass pane, kickpanel & subtle brass handle
      g.r(sx + 1.29, sy + 0.32, 0.27, 0.26);
      g.r(sx + 1.29, sy + 0.62, 0.27, 0.12);
      g.l(sx + 1.32, sy + 0.46, sx + 1.4, sy + 0.37);
      g.l(sx + 1.32, sy + 0.51, sx + 1.45, sy + 0.37);
      g.st(O.ink2, 0.68, 0.8);
      // striped coral awning casting soft shadow on the shopfront below
      g.fill(
        [
          [sx - 0.06, sy + 0.25 * f],
          [sx + sw + 0.06, sy + 0.25 * f],
          [sx + sw + 0.06, sy + 0.32 * f],
          [sx - 0.06, sy + 0.32 * f],
        ],
        O.ink,
        0.14 * f,
      );
      const aw = [
        [sx - 0.02, sy],
        [sx + sw + 0.02, sy],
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
          0.86,
        );
      }
      for (let k = 1; k < 10; k++) {
        const t = k / 10;
        g.l(sx - 0.02 + (sw + 0.04) * t, sy, sx - 0.1 + (sw + 0.2) * t, sy + 0.25 * f);
      }
      g.pl(aw, 1);
      for (let k = 0; k < 10; k++)
        g.e(sx - 0.1 + ((sw + 0.2) * (k + 0.5)) / 10, sy + 0.25 * f, (sw + 0.2) / 20, 0.036, 0, PI);
      g.st(O.ink, 0.9, a);
      // 221B entrance surround: fluted pilasters, projecting entablature hood & leaded Georgian fanlight
      g.kr(dx - 0.09, gy - dh - 0.34, dw + 0.18, dh + 0.34);
      g.r(dx - 0.09, gy - dh - 0.34, dw + 0.18, dh + 0.34);
      // pilaster fluting lines left & right
      g.l(dx - 0.045, gy - dh, dx - 0.045, gy);
      g.l(dx + dw + 0.045, gy - dh, dx + dw + 0.045, gy);
      // projecting pediment/cornice hood cap
      g.kr(dx - 0.125, gy - dh - 0.378, dw + 0.25, 0.04);
      g.r(dx - 0.125, gy - dh - 0.378, dw + 0.25, 0.04);
      // semicircular fanlight with inner concentric ring & radial leaded glazing bars
      const fcx = dx + dw / 2,
        fcy = gy - dh,
        frx = dw / 2,
        fry = frx * 0.56;
      g.e(fcx, fcy, frx, fry, PI, TAU);
      g.e(fcx, fcy, frx * 0.42, fry * 0.42, PI, TAU);
      g.l(dx, fcy, dx + dw, fcy);
      for (let k = 1; k < 6; k++) {
        const an = PI + (k / 6) * PI;
        g.l(fcx, fcy, fcx + Math.cos(an) * frx, fcy + Math.sin(an) * fry);
      }
      g.st(O.ink, 0.9, a);
      // iconic glossy black 221B door with recessed pale panel moldings & brass hardware echoes (O.acc)
      const door = [
        [dx, gy],
        [dx, gy - dh],
        [dx + dw, gy - dh],
        [dx + dw, gy],
      ];
      g.fill(door, O.ink, 0.9 * f);
      c.save();
      c.globalAlpha *= f;
      for (const [px, py, pw, ph] of [
        [0.06, 0.08, 0.13, 0.29],
        [0.23, 0.08, 0.13, 0.29],
        [0.06, 0.48, 0.13, 0.39],
        [0.23, 0.48, 0.13, 0.39],
      ])
        g.r(dx + px, gy - dh + py, pw, ph);
      g.st(O.halo, 0.82, 0.9);
      // circular brass door knocker + backplate, letterbox slot & doorknob/escutcheon in O.acc
      g.e(fcx, gy - dh * 0.57, 0.036, 0.036);
      g.e(fcx, gy - dh * 0.59, 0.012, 0.012);
      g.r(fcx - 0.075, gy - dh * 0.43, 0.15, 0.032);
      g.e(dx + dw * 0.84, gy - dh * 0.45, 0.018, 0.018);
      g.l(dx + dw * 0.84, gy - dh * 0.415, dx + dw * 0.84, gy - dh * 0.385);
      g.st(O.acc, 1.15, 1);
      c.restore();
      g.kr(dx + 0.075, gy - dh * 0.885, 0.27, 0.098);
      g.tx('221B', fcx, gy - dh * 0.832, u * 0.087, 'Georgia,serif', O.ink, f);
      // carved stone threshold doorstep with riser shadow
      g.kr(dx - 0.15, gy, dw + 0.3, 0.052);
      g.r(dx - 0.15, gy, dw + 0.3, 0.052);
      g.fill(
        [
          [dx - 0.14, gy + 0.052],
          [dx + dw + 0.14, gy + 0.052],
          [dx + dw + 0.14, gy + 0.078],
          [dx - 0.14, gy + 0.078],
        ],
        O.ink,
        0.16 * a,
      );
      g.st(O.ink, 0.92, a);
      // low stone plinth wall supporting wrought-iron spearhead area railings
      g.kr(x0 + 0.06, gy - 0.065, 0.82, 0.115);
      g.r(x0 + 0.06, gy - 0.065, 0.82, 0.115);
      for (let k = 0; k < 9; k++) {
        const x = x0 + 0.1 + k * 0.09;
        g.l(x, gy - 0.065, x, gy - 0.33);
        g.l(x - 0.015, gy - 0.33, x, gy - 0.375);
        g.l(x + 0.015, gy - 0.33, x, gy - 0.375);
        g.l(x - 0.018, gy - 0.31, x + 0.018, gy - 0.31);
      }
      g.l(x0 + 0.06, gy - 0.305, x0 + 0.88, gy - 0.305);
      g.st(O.ink, 0.82, a);
      // continuous sidewalk line with subtle contact shadow & flagstone seam ticks
      g.l(x0 - 0.04, gy + 0.052, x1 + 0.04, gy + 0.052);
      g.fill(
        [
          [x0, gy + 0.052],
          [x1, gy + 0.052],
          [x1, gy + 0.074],
          [x0, gy + 0.074],
        ],
        O.ink,
        0.1 * a,
      );
      g.st(O.ink, 1.0, a);
      for (const fx of [-1.25, -0.78, 0.22, 0.86, 1.44]) g.l(fx, gy + 0.052, fx - 0.04, gy + 0.1);
      g.st(O.ink2, 0.5, 0.42 * a);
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
        dt = -0.25,
        floorY = 1.05;
      // organically staggered painted locker-room brick wall fading softly into page margins
      for (let j = 0; j < 10; j++) {
        const y = 1.0 - j * 0.2,
          insetL = Math.abs(Math.sin(j * 1.9 + 0.4)) * 0.34,
          insetR = Math.abs(Math.cos(j * 1.6 + 0.2)) * 0.32,
          lx = -1.72 + insetL,
          rx = 1.86 - insetR;
        g.l(lx, y, rx, y);
        for (let x = -1.5 + (j % 2) * 0.25; x < 1.75; x += 0.5) {
          if (x > lx + 0.05 && x < rx - 0.05 && R(j, Math.round(x * 10) + 30) > 0.18) {
            g.l(x, y, x, y - 0.2);
          }
        }
      }
      g.st(O.ink2, 0.5, 0.32 * a);
      // grounded locker-room floor baseline with tight contact shadow
      g.l(-1.55, floorY, 1.68, floorY);
      g.fill(
        [
          [dx - 0.14, floorY],
          [dx + dw + 0.14, floorY],
          [dx + dw + 0.18, floorY + 0.045],
          [dx - 0.1, floorY + 0.045],
        ],
        O.ink,
        0.13 * a,
      );
      g.st(O.ink, 0.9, 0.68 * a);
      // institutional locker-room door: mitered outer casing, inner jamb reveal, raised lower panel, wire glass & kickplate
      g.kr(dx - 0.085, dt - 0.085, dw + 0.17, floorY - (dt - 0.085));
      g.r(dx - 0.085, dt - 0.085, dw + 0.17, floorY - (dt - 0.085));
      g.r(dx, dt, dw, floorY - dt);
      // mitered casing corner lines
      g.l(dx - 0.085, dt - 0.085, dx, dt);
      g.l(dx + dw + 0.085, dt - 0.085, dx + dw, dt);
      // inner top/left door jamb depth reveal
      g.fill(
        [
          [dx, dt],
          [dx + dw, dt],
          [dx + dw, dt + 0.032],
          [dx, dt + 0.032],
        ],
        O.ink,
        0.12 * a,
      );
      g.fill(
        [
          [dx, dt],
          [dx + 0.026, dt],
          [dx + 0.026, floorY],
          [dx, floorY],
        ],
        O.ink,
        0.09 * a,
      );
      // upper safety-wire glass window
      const wx = dx + 0.17,
        wy = dt + 0.12,
        ww = dw - 0.34,
        wh = 0.42;
      g.r(wx, wy, ww, wh);
      g.l(dx + dw / 2, wy, dx + dw / 2, wy + wh);
      // raised lower institutional door panel
      g.r(dx + 0.11, dt + 0.68, dw - 0.22, 0.36);
      // stainless kickplate at bottom of door with 4 tiny screw dots
      const ky = floorY - 0.16;
      g.fill(
        [
          [dx + 0.04, ky],
          [dx + dw - 0.04, ky],
          [dx + dw - 0.04, floorY - 0.015],
          [dx + 0.04, floorY - 0.015],
        ],
        O.ink2,
        0.14 * a,
      );
      g.r(dx + 0.04, ky, dw - 0.08, 0.145);
      for (const [sx, sy] of [
        [dx + 0.068, ky + 0.028],
        [dx + dw - 0.068, ky + 0.028],
        [dx + 0.068, floorY - 0.042],
        [dx + dw - 0.068, floorY - 0.042],
      ])
        g.e(sx, sy, 0.008, 0.008);
      // tubular lever handle on vertical escutcheon plate with keyhole
      const hx = dx + dw - 0.125,
        hy = dt + 0.64;
      g.kr(hx - 0.028, hy - 0.055, 0.056, 0.13);
      g.r(hx - 0.028, hy - 0.055, 0.056, 0.13);
      g.e(hx, hy - 0.015, 0.024, 0.024);
      g.l(hx - 0.005, hy - 0.015, hx - 0.105, hy - 0.015);
      g.l(hx - 0.005, hy + 0.002, hx - 0.105, hy + 0.002);
      g.e(hx, hy + 0.042, 0.01, 0.01);
      g.st(O.ink, 1.0, a);
      // fine safety-wire diamond crosshatch inside upper window + diagonal glass glints
      const winPoly = [
        [wx, wy],
        [wx + ww, wy],
        [wx + ww, wy + wh],
        [wx, wy + wh],
      ];
      g.hatch(winPoly, 4.4 * O.sc, 0.78, O.ink2, 0.42, 0.28 * a);
      g.hatch(winPoly, 4.4 * O.sc, -0.78, O.ink2, 0.42, 0.28 * a);
      g.l(wx + 0.05, wy + 0.18, wx + 0.19, wy + 0.04);
      g.l(wx + 0.06, wy + 0.26, wx + 0.28, wy + 0.04);
      g.st(O.ink2, 0.55, 0.45 * a);
      // iconic torn & re-taped "BELIEVE" poster with cast paper shadows & deckle fibrous tear rims
      const cx = dx + dw / 2 + 0.04,
        cy = -0.72,
        W = 1.26,
        H = 0.5,
        rot = -0.045 + dp * 0.02,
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
        jag = (xa, xb, t, s) => xa + (xb - xa) * t + (R(Math.floor(t * 11), s) - 0.5) * 0.048;
      const polys = [0, 1, 2].map((i) => {
        const o = offs[i],
          Lt = i === 0 ? null : tear[i - 1],
          Rt = i === 2 ? null : tear[i],
          pts = [];
        if (Lt) {
          for (let k = 0; k <= 11; k++) {
            const t = k / 11;
            pts.push(loc(jag(Lt[1], Lt[0], t, i + 200), 0.5 - t, o));
          }
        } else {
          pts.push(loc(-0.5, 0.5, o), loc(-0.5, -0.5, o));
        }
        if (Rt) {
          for (let k = 0; k <= 11; k++) {
            const t = k / 11;
            pts.push(loc(jag(Rt[0], Rt[1], t, i + 201), -0.5 + t, o));
          }
        } else {
          pts.push(loc(0.5, -0.5, o), loc(0.5, 0.5, o));
        }
        return pts;
      });
      // cast curled-paper drop shadows onto brick wall beneath each torn piece
      polys.forEach((P) => {
        g.fill(
          P.map(([px, py]) => [px + 0.032, py + 0.04]),
          O.ink,
          0.18 * a,
        );
      });
      // poster paper fills + pale fibrous rim highlight along torn edges
      polys.forEach((P) => {
        g.ko(P);
        g.fill(P, O.acc2, 0.44);
        g.fill(P, O.acc, 0.16);
      });
      polys.forEach((P) => g.pl(P, 1));
      g.st(O.ink, 1.05, a);
      // subtle fibrous white deckle edge right along both inner tear seams
      for (let i = 0; i < 2; i++) {
        const T = tear[i];
        g.cv(12, (t) => loc(jag(T[0], T[1], t, i + 201) + 0.008, -0.5 + t, offs[i]));
      }
      g.st(O.halo, 1.1, 0.65 * a);
      // bold energetic "BELIEVE" letters with authentic hand-drawn tilt & bounce
      const letters = 'BELIEVE';
      for (let k = 0; k < 7; k++) {
        const t = (k + 0.5) / 7 - 0.5,
          pi = t * 0.92 < -0.065 ? 0 : t * 0.92 < 0.195 ? 1 : 2,
          [x, y] = loc(t * 0.92, 0.04 + Math.sin(k * 2.1) * 0.042, offs[pi]);
        g.tx(letters[k], x, y, u * 0.245, 'Bangers', O.ink, a, rot + (R(k, 201) - 0.5) * 0.12);
      }
      // hand-torn translucent masking tape strips with jagged deckle ends & faint drop shadows
      const tape = (x, y, ang, len) => {
        const [px, py] = loc(x, y, [0, 0]),
          ca = Math.cos(ang + rot),
          sa = Math.sin(ang + rot),
          w = 0.046,
          pt = (s, n) => [px + ca * s - sa * n, py + sa * s + ca * n],
          P = [
            pt(-len, w),
            pt(len, w),
            pt(len + 0.012, w * 0.3),
            pt(len - 0.008, -w * 0.35),
            pt(len + 0.008, -w),
            pt(-len, -w),
            pt(-len - 0.01, -w * 0.25),
            pt(-len + 0.01, w * 0.35),
          ];
        g.fill(
          P.map(([qx, qy]) => [qx + 0.012, qy + 0.014]),
          O.ink,
          0.12 * sm(a * 2 - 1),
        );
        g.fill(P, O.halo, 0.72);
        g.pl(P, 1);
        g.st(O.ink2, 0.65, sm(a * 2 - 1));
      };
      if (a > 0.5) {
        tape(-0.5, -0.5, -0.7, 0.125);
        tape(0.5, -0.5, 0.7, 0.125);
        tape(-0.5, 0.5, 0.7, 0.125);
        tape(0.5, 0.5, -0.7, 0.125);
        tape(-0.065, -0.47, 1.45, 0.105);
        tape(-0.065, 0.47, 1.45, 0.105);
        tape(0.195, -0.47, 1.45, 0.105);
        tape(0.195, 0.47, 1.45, 0.105);
      }
    },
  });

})();
