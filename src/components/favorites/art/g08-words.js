import * as K from '../pen.js';

/* g08: hallelujahword, chutzpah, tetragrammaton, gettinglost, moshpits, conversationstarters
   second pass: every variant is built from researched specifics, see scripts/research/g08-words.md */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;

  /* ---------------- shared helpers ---------------- */
  const wl = (O, m = 1) => Math.max(0.45, 0.65 * O.sc * m);
  const circ = (c, x, y, r, ok, n) =>
    trace(
      c,
      n || Math.max(12, Math.min(80, (r * 0.8) | 0)),
      (t) => [x + Math.cos(t * TAU) * r, y + Math.sin(t * TAU) * r],
      ok,
      0,
    );
  const ell = (c, x, y, rx, ry, ok, a0 = 0, a1 = TAU, rot = 0, n) => {
    const cr = Math.cos(rot),
      sr = Math.sin(rot);
    trace(
      c,
      n || Math.max(10, Math.min(80, ((rx + ry) * 0.5) | 0)),
      (t) => {
        const q = a0 + (a1 - a0) * t,
          ex = Math.cos(q) * rx,
          ey = Math.sin(q) * ry;
        return [x + ex * cr - ey * sr, y + ex * sr + ey * cr];
      },
      ok,
      0,
    );
  };
  const poly = (c, pts, ok, st = 5) => {
    for (let i = 1; i < pts.length; i++) seg(c, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], ok, 0, st);
  };
  const ppath = (pts, close = 1) => {
    const P = new Path2D();
    P.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) P.lineTo(pts[i][0], pts[i][1]);
    if (close) P.closePath();
    return P;
  };
  /* place a subject bw x bh: right of the title when there is room, otherwise lifted above it and shrunk */
  function spot(O, bw, bh, lift = 0.9) {
    const { w, g, cy, S, sc } = O,
      r = O.r,
      x = w - g * 0.6 - bw / 2;
    if (r.x + r.w + S * 0.08 < x - bw / 2) return { x, y: cy, k: 1 };
    const k = Math.min(1, (S * lift) / bh, (w - 2 * g) / bw);
    return { x: w - g * 0.6 - (bw * k) / 2, y: r.y - 10 * sc - (bh * k) / 2, k };
  }
  /* local frame: draw in unit coords (u,v) scaled by s, rotated by rot, pen lifting at the type */
  function frame(c, O, cx, cy, s, rot = 0, flip = 1) {
    const cr = Math.cos(rot),
      sr = Math.sin(rot),
      ok = O.ok,
      T = (u, v) => {
        u *= flip;
        return [cx + (u * cr - v * sr) * s, cy + (u * sr + v * cr) * s];
      };
    return {
      T,
      ok,
      L: (u1, v1, u2, v2) => {
        const A = T(u1, v1),
          B = T(u2, v2);
        seg(c, A[0], A[1], B[0], B[1], ok, 0, 5);
      },
      E: (u, v, ru, rv, a0 = 0, a1 = TAU, n = 28, ro = 0) => {
        const q0 = Math.cos(ro),
          q1 = Math.sin(ro);
        trace(
          c,
          n,
          (t) => {
            const q = a0 + (a1 - a0) * t,
              x = Math.cos(q) * ru,
              y = Math.sin(q) * rv;
            return T(u + x * q0 - y * q1, v + x * q1 + y * q0);
          },
          ok,
          0,
        );
      },
      C: (f, n = 30) =>
        trace(
          c,
          n,
          (t) => {
            const q = f(t);
            return T(q[0], q[1]);
          },
          ok,
          0,
        ),
      P: (pts) => ppath(pts.map((q) => T(q[0], q[1]))),
    };
  }
  const fillIf = (c, P, ok, x, y, r) => {
    if (ok(x, y, r)) c.fill(P);
  };
  const txt = (c, O, s, x, y, fs, col, al = 'center', it = 1) => {
    if (!O.ok(x, y - fs * 0.3, fs * 0.55)) return;
    c.font = `${it ? 'italic ' : ''}${fs}px ${O.C.meta || 'Georgia'}`;
    c.textAlign = al;
    c.textBaseline = 'alphabetic';
    c.fillStyle = col;
    c.fillText(s, x, y);
    c.textAlign = 'left';
  };
  const done = (c) => {
    c.globalAlpha = 1;
    c.setLineDash([]);
    c.lineCap = 'butt';
    c.lineJoin = 'miter';
  };
  function arrow(c, x1, y1, x2, y2, hs, ok) {
    if (!ok((x1 + x2) / 2, (y1 + y2) / 2, Math.hypot(x2 - x1, y2 - y1) / 2)) return;
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    const an = Math.atan2(y2 - y1, x2 - x1);
    c.moveTo(x2 - Math.cos(an - 0.45) * hs, y2 - Math.sin(an - 0.45) * hs);
    c.lineTo(x2, y2);
    c.lineTo(x2 - Math.cos(an + 0.45) * hs, y2 - Math.sin(an + 0.45) * hs);
  }
  /* tapered woodcut cloud: billowing domes, flat rain-bearing base, clipped belly hatching */
  function stormCloud(c, O, cx, cy, cw, ch, seed, alpha = 1, shade = 1) {
    if (alpha < 0.02 || !O.ok(cx, cy - ch * 0.3, cw * 0.52)) return;
    const hw = cw * 0.5,
      baseY = cy + ch * 0.16,
      sc = O.sc,
      lw = wl(O);
    const lobes = [
      [-0.78, -0.05, 0.24, 0.36],
      [-0.46, -0.26, 0.32, 0.58],
      [-0.08, -0.42, 0.38, 0.78],
      [0.32, -0.28, 0.31, 0.62],
      [0.68, -0.08, 0.27, 0.42],
    ].map(([u, v, ru, rv], idx) => ({
      x: cx + u * hw + (R(idx, seed) - 0.5) * hw * 0.08,
      y: baseY + v * ch,
      rx: ru * hw * (0.94 + R(idx, seed + 1) * 0.14),
      ry: rv * ch * (0.92 + R(idx, seed + 2) * 0.16),
    }));
    const P = new Path2D();
    P.moveTo(cx - hw * 0.96, baseY);
    P.quadraticCurveTo(cx - hw * 1.05, baseY - ch * 0.28, lobes[0].x - lobes[0].rx * 0.45, lobes[0].y - lobes[0].ry * 0.45);
    P.quadraticCurveTo(lobes[0].x, lobes[0].y - lobes[0].ry * 1.02, lobes[1].x - lobes[1].rx * 0.52, lobes[1].y - lobes[1].ry * 0.42);
    P.quadraticCurveTo(lobes[1].x, lobes[1].y - lobes[1].ry * 1.06, lobes[2].x - lobes[2].rx * 0.46, lobes[2].y - lobes[2].ry * 0.52);
    P.quadraticCurveTo(lobes[2].x + lobes[2].rx * 0.06, lobes[2].y - lobes[2].ry * 1.08, lobes[3].x - lobes[3].rx * 0.3, lobes[3].y - lobes[3].ry * 0.68);
    P.quadraticCurveTo(lobes[3].x + lobes[3].rx * 0.22, lobes[3].y - lobes[3].ry * 1.02, lobes[4].x - lobes[4].rx * 0.16, lobes[4].y - lobes[4].ry * 0.68);
    P.quadraticCurveTo(lobes[4].x + lobes[4].rx * 0.72, lobes[4].y - lobes[4].ry * 0.66, cx + hw * 0.98, baseY);
    P.quadraticCurveTo(cx + hw * 0.55, baseY + ch * 0.06, cx, baseY + ch * 0.03);
    P.quadraticCurveTo(cx - hw * 0.55, baseY + ch * 0.06, cx - hw * 0.96, baseY);
    P.closePath();

    c.save();
    c.globalAlpha = alpha;
    if (O.paper) {
      c.fillStyle = O.paper;
      c.fill(P);
    }
    // clipped engraved belly shading & billow contour ticks
    c.save();
    c.clip(P);
    if (shade > 0.05) {
      c.strokeStyle = O.ink2;
      c.lineCap = 'round';
      // horizontal engraving strata along flat rain base
      const rows = 5;
      for (let r = 0; r < rows; r++) {
        const t = r / (rows - 1),
          yy = baseY - t * ch * 0.34,
          spread = hw * (0.98 - t * 0.12);
        c.globalAlpha = alpha * (0.55 - t * 0.28) * shade;
        c.lineWidth = Math.max(0.45, (0.85 - t * 0.25) * sc);
        c.beginPath();
        seg(c, cx - spread, yy, cx + spread, yy, O.ok, 0, 8);
        c.stroke();
      }
      // diagonal storm hatching tucked along lower belly underside
      c.globalAlpha = alpha * 0.32 * shade;
      c.lineWidth = Math.max(0.45, 0.65 * sc);
      c.beginPath();
      const step = Math.max(4.5 * sc, cw / 24);
      for (let x = cx - hw * 1.1; x < cx + hw * 1.05; x += step) {
        const hh = ch * (0.24 + 0.18 * R(Math.round(x), seed + 7));
        c.moveTo(x, baseY + ch * 0.06);
        c.lineTo(x + hh * 0.55, baseY - hh);
      }
      c.stroke();
      // soft inner crescent arcs under the right side of each upper puff
      c.globalAlpha = alpha * 0.45 * shade;
      c.lineWidth = lw * 0.6;
      c.beginPath();
      for (let k = 0; k < lobes.length - 1; k++) {
        const lb = lobes[k];
        c.moveTo(lb.x + lb.rx * 0.2, lb.y - lb.ry * 0.52);
        c.quadraticCurveTo(lb.x + lb.rx * 0.62, lb.y - lb.ry * 0.24, lb.x + lb.rx * 0.52, lb.y + lb.ry * 0.16);
      }
      c.stroke();
    }
    c.restore();
    // assertive outer contour + crisp heavy underside
    c.globalAlpha = alpha;
    c.strokeStyle = O.ink;
    c.lineWidth = Math.max(0.85, 1.15 * sc);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.stroke(P);
    c.lineWidth = Math.max(1.1, 1.5 * sc);
    c.beginPath();
    c.moveTo(cx - hw * 0.94, baseY);
    c.quadraticCurveTo(cx, baseY + ch * 0.04, cx + hw * 0.95, baseY);
    c.stroke();
    c.restore();
  }
  /* catmull-rom through points, returned as a sampler for trace */

  /* ---------------- square Hebrew letters (ktav ashuri), unit height H, (x,y) = top-left ---------------- */
  const ADV = { he: 0.86, lamed: 0.8, vav: 0.34, yod: 0.36 };
  const SQ = {
    he(P, x, y, H) {
      // calligraphic roof with subtle top-left nib beak & bevelled right shoulder
      P.moveTo(x - H * 0.02, y + H * 0.07);
      P.lineTo(x + H * 0.05, y - H * 0.04);
      P.lineTo(x + H * 0.24, y - H * 0.015);
      P.lineTo(x + H * 0.72, y - H * 0.01);
      P.quadraticCurveTo(x + H * 0.86, y + H * 0.015, x + H * 0.85, y + H * 0.21);
      P.lineTo(x + H * 0.84, y + H * 0.94);
      P.lineTo(x + H * 0.88, y + H);
      P.lineTo(x + H * 0.65, y + H);
      P.lineTo(x + H * 0.68, y + H * 0.92);
      P.lineTo(x + H * 0.67, y + H * 0.19);
      P.quadraticCurveTo(x + H * 0.65, y + H * 0.16, x + H * 0.56, y + H * 0.165);
      P.lineTo(x + H * 0.03, y + H * 0.195);
      P.lineTo(x + H * 0.04, y + H * 0.11);
      P.closePath();
      // detached left foot (reglel) with angled top nib
      P.moveTo(x + H * 0.05, y + H * 0.42);
      P.lineTo(x + H * 0.23, y + H * 0.36);
      P.lineTo(x + H * 0.22, y + H * 0.93);
      P.lineTo(x + H * 0.25, y + H);
      P.lineTo(x + H * 0.04, y + H);
      P.lineTo(x + H * 0.07, y + H * 0.93);
      P.closePath();
    },
    lamed(P, x, y, H) {
      // ascending neck with classic flag crown (tag) at top-left
      P.moveTo(x - H * 0.02, y - H * 0.49);
      P.lineTo(x + H * 0.1, y - H * 0.58);
      P.lineTo(x + H * 0.25, y - H * 0.55);
      P.lineTo(x + H * 0.21, y - H * 0.45);
      P.lineTo(x + H * 0.22, y + H * 0.01);
      P.lineTo(x + H * 0.05, y + H * 0.03);
      P.lineTo(x + H * 0.05, y - H * 0.43);
      P.closePath();
      // main body with thick angled shoulder and graceful curved sweep
      P.moveTo(x + H * 0.03, y + H * 0.02);
      P.lineTo(x + H * 0.65, y - H * 0.02);
      P.quadraticCurveTo(x + H * 0.81, y + H * 0.01, x + H * 0.78, y + H * 0.26);
      P.bezierCurveTo(x + H * 0.74, y + H * 0.55, x + H * 0.59, y + H * 0.84, x + H * 0.34, y + H * 1.01);
      P.lineTo(x + H * 0.27, y + H * 0.94);
      P.bezierCurveTo(x + H * 0.47, y + H * 0.78, x + H * 0.56, y + H * 0.5, x + H * 0.59, y + H * 0.22);
      P.quadraticCurveTo(x + H * 0.59, y + H * 0.17, x + H * 0.52, y + H * 0.165);
      P.lineTo(x + H * 0.04, y + H * 0.19);
      P.closePath();
    },
    vav(P, x, y, H) {
      P.moveTo(x - H * 0.01, y + H * 0.07);
      P.lineTo(x + H * 0.06, y - H * 0.035);
      P.lineTo(x + H * 0.24, y - H * 0.005);
      P.quadraticCurveTo(x + H * 0.34, y + H * 0.04, x + H * 0.32, y + H * 0.22);
      P.lineTo(x + H * 0.31, y + H * 0.93);
      P.lineTo(x + H * 0.34, y + H);
      P.lineTo(x + H * 0.13, y + H);
      P.lineTo(x + H * 0.15, y + H * 0.92);
      P.lineTo(x + H * 0.15, y + H * 0.19);
      P.lineTo(x + H * 0.02, y + H * 0.2);
      P.closePath();
    },
    yod(P, x, y, H) {
      P.moveTo(x - H * 0.01, y + H * 0.07);
      P.lineTo(x + H * 0.06, y - H * 0.035);
      P.lineTo(x + H * 0.26, y - H * 0.005);
      P.quadraticCurveTo(x + H * 0.36, y + H * 0.06, x + H * 0.33, y + H * 0.23);
      P.quadraticCurveTo(x + H * 0.28, y + H * 0.39, x + H * 0.19, y + H * 0.46);
      P.lineTo(x + H * 0.1, y + H * 0.42);
      P.quadraticCurveTo(x + H * 0.16, y + H * 0.31, x + H * 0.165, y + H * 0.195);
      P.lineTo(x + H * 0.02, y + H * 0.205);
      P.closePath();
    },
  };
  /* tiny calligraphic chisel wedge polygon added to a Path2D */
  function wedge(P, x1, y1, x2, y2, w1, w2) {
    const dx = x2 - x1,
      dy = y2 - y1,
      l = Math.hypot(dx, dy) || 1,
      nx = -dy / l,
      ny = dx / l;
    P.moveTo(x1 + nx * w1, y1 + ny * w1);
    P.lineTo(x2 + nx * w2, y2 + ny * w2);
    P.lineTo(x2 - nx * w2, y2 - ny * w2);
    P.lineTo(x1 - nx * w1, y1 - ny * w1);
    P.closePath();
  }
  /* paleo-Hebrew chiseled letterforms (Iron Age Siloam / Ketef Hinnom proportions), unit box */
  function paleoPath(l, x, y, H) {
    const P = new Path2D();
    const W = (a, b, cc, d, w1 = 0.055, w2 = 0.045) =>
      wedge(P, x + a * H, y + b * H, x + cc * H, y + d * H, w1 * H, w2 * H);
    if (l == 'he') {
      // leaning spine with three parallel angled leftward bars
      W(0.64, -0.08, 0.72, 1.06, 0.068, 0.046);
      W(0.7, 0.01, 0.04, -0.1, 0.056, 0.036);
      W(0.68, 0.36, 0.1, 0.25, 0.052, 0.034);
      W(0.68, 0.69, 0.15, 0.58, 0.05, 0.034);
      // delicate carved chisel serifs on spine top
      W(0.58, -0.06, 0.7, -0.09, 0.028, 0.022);
    } else if (l == 'vav') {
      // curved U-hooked goblet atop tapered slightly tilted shaft
      W(0.45, 0.41, 0.38, 1.06, 0.062, 0.042);
      const drawArc = (sgn) => {
        const segs = 9;
        for (let k = 0; k < segs; k++) {
          const t0 = k / segs,
            t1 = (k + 1) / segs;
          const x0 = x + H * (0.45 + sgn * 0.3 * Math.sin(t0 * PI * 0.88)),
            y0 = y + H * (0.42 - 0.44 * t0),
            x1 = x + H * (0.45 + sgn * 0.3 * Math.sin(t1 * PI * 0.88)),
            y1 = y + H * (0.42 - 0.44 * t1);
          wedge(P, x0, y0, x1, y1, H * (0.056 - t0 * 0.016), H * (0.056 - t1 * 0.016));
        }
      };
      drawArc(-1);
      drawArc(1);
      // tiny collar flare under the fork
      W(0.35, 0.44, 0.55, 0.44, 0.028, 0.028);
    } else if (l == 'yod') {
      // classic Iron Age yod: long slanted spine, strong upper left bar, mid left bar, bottom foot flick
      W(0.66, -0.04, 0.24, 0.99, 0.064, 0.052);
      W(0.66, -0.02, 0.08, 0.12, 0.052, 0.036);
      W(0.5, 0.36, 0.04, 0.47, 0.048, 0.032);
      W(0.24, 0.96, 0.66, 0.88, 0.052, 0.034);
    }
    return P;
  }
  function paleo(c, l, x, y, H, ok) {
    if (!ok(x + H * 0.4, y + H * 0.5, H * 0.5)) return H * 0.8;
    const P = paleoPath(l, x, y, H);
    c.fill(P);
    return H * 0.8;
  }
  /* the hieroglyph A28 / proto-Sinaitic "he": carved figure with raised bent arms (jubilation) */
  function joy(c, x, y, s, ok, wave = 0) {
    if (!ok(x, y - s * 0.5, s * 0.65)) return;
    // head
    c.moveTo(x + s * 0.095, y - s * 0.87);
    c.ellipse(x, y - s * 0.87, s * 0.092, s * 0.105, 0, 0, TAU);
    // shoulders & raised bent arms with small open palms
    c.moveTo(x - s * 0.25, y - s * (1.07 + wave));
    c.quadraticCurveTo(x - s * 0.28, y - s * 0.86, x - s * 0.22, y - s * 0.72);
    c.quadraticCurveTo(x - s * 0.16, y - s * 0.66, x - s * 0.09, y - s * 0.71);
    c.lineTo(x + s * 0.09, y - s * 0.71);
    c.quadraticCurveTo(x + s * 0.16, y - s * 0.66, x + s * 0.22, y - s * 0.72);
    c.quadraticCurveTo(x + s * 0.28, y - s * 0.86, x + s * 0.25, y - s * (1.07 - wave));
    // open palm forks
    c.moveTo(x - s * 0.25, y - s * (1.07 + wave));
    c.lineTo(x - s * 0.3, y - s * (1.14 + wave));
    c.moveTo(x - s * 0.25, y - s * (1.07 + wave));
    c.lineTo(x - s * 0.21, y - s * (1.14 + wave));
    c.moveTo(x + s * 0.25, y - s * (1.07 - wave));
    c.lineTo(x + s * 0.21, y - s * (1.14 - wave));
    c.moveTo(x + s * 0.25, y - s * (1.07 - wave));
    c.lineTo(x + s * 0.3, y - s * (1.14 - wave));
    // tapered torso / tunic
    c.moveTo(x - s * 0.09, y - s * 0.71);
    c.lineTo(x - s * 0.06, y - s * 0.42);
    c.lineTo(x - s * 0.11, y - s * 0.27);
    c.lineTo(x + s * 0.11, y - s * 0.27);
    c.lineTo(x + s * 0.06, y - s * 0.42);
    c.lineTo(x + s * 0.09, y - s * 0.71);
    // waist belt
    c.moveTo(x - s * 0.07, y - s * 0.43);
    c.lineTo(x + s * 0.07, y - s * 0.43);
    // striding legs with grounded feet
    c.moveTo(x - s * 0.07, y - s * 0.27);
    c.lineTo(x - s * 0.13, y);
    c.lineTo(x - s * 0.2, y);
    c.moveTo(x + s * 0.07, y - s * 0.27);
    c.lineTo(x + s * 0.13, y);
    c.lineTo(x + s * 0.2, y);
  }
  /* richly filled paper-masked jubilation figure for hero glyphs and layered congregation */
  function joyFilled(c, x, y, s, ok, wave, col, paper, lw, accentCol) {
    if (!ok(x, y - s * 0.5, s * 0.65)) return;
    const body = new Path2D();
    body.moveTo(x - s * 0.1, y - s * 0.72);
    body.lineTo(x + s * 0.1, y - s * 0.72);
    body.quadraticCurveTo(x + s * 0.075, y - s * 0.5, x + s * 0.13, y - s * 0.22);
    body.lineTo(x - s * 0.13, y - s * 0.22);
    body.quadraticCurveTo(x - s * 0.075, y - s * 0.5, x - s * 0.1, y - s * 0.72);
    body.closePath();
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    if (paper) {
      c.fillStyle = paper;
      c.fill(body);
    }
    // subtle tunic hatching folds
    c.strokeStyle = col;
    c.lineWidth = lw * 0.55;
    c.beginPath();
    c.moveTo(x - s * 0.035, y - s * 0.42);
    c.lineTo(x - s * 0.06, y - s * 0.23);
    c.moveTo(x + s * 0.035, y - s * 0.42);
    c.lineTo(x + s * 0.06, y - s * 0.23);
    c.stroke();
    // tunic outline
    c.lineWidth = lw;
    c.stroke(body);
    // sash / belt accent echo
    c.strokeStyle = accentCol || col;
    c.lineWidth = lw * (accentCol ? 1.25 : 0.85);
    c.beginPath();
    c.moveTo(x - s * 0.08, y - s * 0.44);
    c.lineTo(x + s * 0.08, y - s * 0.44);
    c.stroke();
    // head masked with paper
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.beginPath();
    c.ellipse(x, y - s * 0.87, s * 0.088, s * 0.1, 0, 0, TAU);
    if (paper) {
      c.fillStyle = paper;
      c.fill();
    }
    c.stroke();
    // raised arms & hands + striding legs
    c.beginPath();
    c.moveTo(x - s * 0.1, y - s * 0.7);
    c.quadraticCurveTo(x - s * 0.22, y - s * 0.67, x - s * 0.25, y - s * 0.83);
    c.quadraticCurveTo(x - s * 0.27, y - s * 0.96, x - s * 0.23, y - s * (1.07 + wave));
    c.moveTo(x - s * 0.23, y - s * (1.07 + wave));
    c.lineTo(x - s * 0.29, y - s * (1.14 + wave));
    c.moveTo(x - s * 0.23, y - s * (1.07 + wave));
    c.lineTo(x - s * 0.19, y - s * (1.14 + wave));
    c.moveTo(x + s * 0.1, y - s * 0.7);
    c.quadraticCurveTo(x + s * 0.22, y - s * 0.67, x + s * 0.25, y - s * 0.83);
    c.quadraticCurveTo(x + s * 0.27, y - s * 0.96, x + s * 0.23, y - s * (1.07 - wave));
    c.moveTo(x + s * 0.23, y - s * (1.07 - wave));
    c.lineTo(x + s * 0.19, y - s * (1.14 - wave));
    c.moveTo(x + s * 0.23, y - s * (1.07 - wave));
    c.lineTo(x + s * 0.29, y - s * (1.14 - wave));
    // legs & planted feet
    c.moveTo(x - s * 0.06, y - s * 0.22);
    c.lineTo(x - s * 0.1, y);
    c.lineTo(x - s * 0.17, y);
    c.moveTo(x + s * 0.06, y - s * 0.22);
    c.lineTo(x + s * 0.1, y);
    c.lineTo(x + s * 0.17, y);
    c.stroke();
    c.restore();
  }

  /* ================================================================ HALLELUJAH ================================================================ */
  /* hallel: the word itself, right to left, hallelu | Yah, with the raised-arms ancestor of its two he letters */
  function hallel(c, O) {
    const { a, p, ok, ink, acc, sc, paper } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      lw = wl(O),
      ga = sm(a * 1.6);
    const H0 = Math.min(O.S * 0.36, O.w * 0.08),
      sp = spot(O, H0 * 5.6, H0 * 4.1),
      H = H0 * sp.k,
      X = sp.x,
      Y = sp.y - H * 0.9 + d * O.S * 0.04;
    const seq = ['he', 'lamed', 'lamed', 'vav', 'yod', 'he'],
      gap = H * 0.17,
      mq = H * 0.44,
      tw = seq.reduce((s, l) => s + ADV[l] * H, 0) + gap * 4 + mq;
    let xr = X + tw / 2;
    const pos = [];
    seq.forEach((l, k) => {
      const ad = ADV[l] * H;
      xr -= ad;
      pos.push({ l, x: xr, ad, k, yah: k > 3 });
      xr -= k == 3 ? mq : gap;
    });
    c.save();
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // subtle manuscript baseline guide hairlines behind the word
    const guideG = sm(a * 1.6 - 0.15);
    if (guideG > 0.02) {
      c.save();
      c.globalAlpha = ga * guideG * 0.22;
      c.strokeStyle = O.ink2;
      c.lineWidth = Math.max(0.45, 0.55 * sc);
      c.beginPath();
      const lx0 = X - tw / 2 - H * 0.16,
        lx1 = X + tw / 2 + H * 0.16;
      seg(c, lx0, Y, lx1, Y, ok, 0, 10);
      seg(c, lx0, Y + H, lx1, Y + H, ok, 0, 10);
      c.stroke();
      c.restore();
    }
    // the raised-arms man of jubilation above each he, sculpted with descent line down to the letter
    for (const q of [pos[0], pos[5]]) {
      const g = sm(a * 2 - 0.5 - q.k * 0.06);
      if (g < 0.02) continue;
      const fx = q.x + q.ad * 0.5,
        fy = Y - H * 0.34,
        wave = Math.sin(p * 3 + q.k) * 0.05;
      c.globalAlpha = ga * g;
      // tiny ground dash under hero glyph feet
      c.strokeStyle = q.yah ? acc : O.ink2;
      c.lineWidth = lw * 0.65;
      c.beginPath();
      seg(c, fx - H * 0.18, fy - (1 - g) * H * 0.2 + H * 0.015, fx + H * 0.18, fy - (1 - g) * H * 0.2 + H * 0.015, ok, 0, 3);
      c.stroke();
      joyFilled(
        c,
        fx,
        fy - (1 - g) * H * 0.2,
        H * 0.6,
        ok,
        wave,
        ink,
        paper,
        Math.max(0.95, 1.3 * sc),
        q.yah ? acc : O.ink2,
      );
      // descent leader line with subtle terminal dots
      c.strokeStyle = q.yah ? acc : O.ink2;
      c.lineWidth = lw * 0.72;
      c.setLineDash([2.2 * sc, 3.2 * sc]);
      c.beginPath();
      seg(c, fx, fy + H * 0.06, fx, Y - H * 0.08, ok, 0, 3);
      c.stroke();
      c.setLineDash([]);
      if (ok(fx, Y - H * 0.07, 2.5 * sc)) {
        c.fillStyle = q.yah ? acc : O.ink2;
        c.beginPath();
        c.arc(fx, Y - H * 0.07, Math.max(1.2, 1.7 * sc), 0, TAU);
        c.fill();
      }
    }
    // calligraphic square Hebrew letters with subtle engraved depth & bevel
    for (const q of pos) {
      const g = sm(a * 2.4 - 0.35 - q.k * 0.17);
      if (g < 0.02) continue;
      const ly = Y + (1 - g) * H * 0.25;
      const P = new Path2D();
      SQ[q.l](P, q.x, ly, H);
      if (!ok(q.x + q.ad / 2, Y + H * 0.5, 0)) continue;
      c.save();
      c.globalAlpha = ga * g;
      // subtle carved drop shadow bevel for letterpress presence
      const Ps = new Path2D();
      SQ[q.l](Ps, q.x + 1.35 * sc, ly + 1.45 * sc, H);
      c.fillStyle = O.ink2;
      c.globalAlpha = ga * g * (q.yah ? 0.26 : 0.16);
      c.fill(Ps);
      // main letterform fill
      c.globalAlpha = ga * g;
      c.fillStyle = q.yah ? acc : ink;
      c.fill(P);
      // fine clipped inner burin highlight / engraving grain
      c.save();
      c.clip(P);
      if (paper) {
        c.strokeStyle = paper;
        c.globalAlpha = ga * g * (q.yah ? 0.32 : 0.2);
        c.lineWidth = Math.max(0.55, 0.85 * sc);
        c.beginPath();
        // subtle angled woodcut glint lines along upper-left strokes
        const step = Math.max(3.5 * sc, H * 0.085);
        for (let yy = ly - H * 0.6; yy < ly + H * 1.1; yy += step) {
          c.moveTo(q.x - H * 0.1, yy);
          c.lineTo(q.x + q.ad + H * 0.15, yy - H * 0.18);
        }
        if (q.yah) c.stroke();
      }
      // top-left crisp nib highlight edge inside letter
      const Ph = new Path2D();
      SQ[q.l](Ph, q.x + 0.7 * sc, ly + 0.7 * sc, H);
      if (paper) {
        c.strokeStyle = paper;
        c.globalAlpha = ga * g * (q.yah ? 0.35 : 0.22);
        c.lineWidth = Math.max(0.45, 0.7 * sc);
        c.stroke(Ph);
      }
      c.restore();
      // crisp outer ink stroke on Yah letters (and razor hairline on dark letters)
      c.strokeStyle = ink;
      c.lineWidth = q.yah ? Math.max(0.85, 1.05 * sc) : lw * 0.45;
      c.globalAlpha = ga * g * (q.yah ? 0.88 : 0.55);
      c.stroke(P);
      c.restore();
    }
    // calligraphic vowel points (niqqud): patach, sheva, shuruk, qamats, mappiq; and maqaf
    const V = new Path2D(),
      dot = (x, y, rx, ry) => {
        if (ok(x, y, Math.max(rx, ry))) {
          V.moveTo(x + rx, y);
          V.ellipse(x, y, rx, ry, -0.25, 0, TAU);
        }
      },
      vr = H * 0.052,
      vy = Y + H * 1.18,
      vg = sm(a * 2 - 0.9);
    if (vg > 0.02) {
      const [h1, l1, , v1, y1, h2] = pos;
      // patach under initial he (slightly tapered bar)
      wedge(V, h1.x + h1.ad * 0.2, vy + H * 0.025, h1.x + h1.ad * 0.74, vy + H * 0.02, H * 0.036, H * 0.03);
      // sheva under first lamed (two crisp calligraphic diamonds/ovals)
      dot(l1.x + l1.ad * 0.46, vy + H * 0.015, vr * 1.02, vr * 0.92);
      dot(l1.x + l1.ad * 0.46, vy + H * 0.195, vr * 1.02, vr * 0.92);
      // shuruk dot cleanly to the left of vav stem
      dot(v1.x - H * 0.1, Y + H * 0.56, vr * 1.06, vr * 0.96);
      // qamats under yod (classic bookhand T)
      wedge(V, y1.x - H * 0.01, vy + H * 0.025, y1.x + y1.ad * 0.98, vy + H * 0.02, H * 0.036, H * 0.03);
      wedge(V, y1.x + y1.ad * 0.48, vy + H * 0.02, y1.x + y1.ad * 0.48, vy + H * 0.185, H * 0.032, H * 0.022);
      // mappiq centered squarely inside final he counter
      const mx = h2.x + h2.ad * 0.52,
        my = Y + H * 0.6;
      if (ok(mx, my, vr * 1.3)) {
        V.moveTo(mx + vr * 1.12, my);
        V.ellipse(mx, my, vr * 1.12, vr * 1.0, -0.2, 0, TAU);
      }
      // concave waisted maqaf joining hallelu and Yah
      const mqx1 = y1.x + y1.ad + mq * 0.16,
        mqx2 = mqx1 + mq * 0.68,
        mqy = Y + H * 0.045;
      V.moveTo(mqx1, mqy - H * 0.032);
      V.quadraticCurveTo((mqx1 + mqx2) / 2, mqy + H * 0.002, mqx2, mqy - H * 0.036);
      V.lineTo(mqx2, mqy + H * 0.044);
      V.quadraticCurveTo((mqx1 + mqx2) / 2, mqy + H * 0.026, mqx1, mqy + H * 0.048);
      V.closePath();
      c.save();
      c.globalAlpha = ga * vg;
      c.fillStyle = ink;
      c.fill(V);
      c.restore();
    }
    // crisp editorial brackets: hallelu (praise ye) | Yah (the Name)
    const by = Y + H * 1.56,
      bg = sm(a * 2 - 1);
    if (bg > 0.02) {
      c.save();
      c.globalAlpha = ga * bg;
      const br = (x1, x2, col) => {
        const xm = (x1 + x2) / 2;
        c.strokeStyle = col;
        c.lineWidth = lw * 0.85;
        c.beginPath();
        poly(
          c,
          [
            [x1, by - H * 0.09],
            [x1, by - H * 0.015],
            [x1 + H * 0.03, by],
            [xm - H * 0.04, by],
            [xm, by + H * 0.065],
            [xm + H * 0.04, by],
            [x2 - H * 0.03, by],
            [x2, by - H * 0.015],
            [x2, by - H * 0.09],
          ],
          ok,
          4,
        );
        c.stroke();
        if (ok(xm, by + H * 0.085, 2.2 * sc)) {
          c.fillStyle = col;
          c.beginPath();
          c.arc(xm, by + H * 0.085, Math.max(1.1, 1.5 * sc), 0, TAU);
          c.fill();
        }
      };
      const xa = pos[3].x,
        xb = pos[0].x + pos[0].ad,
        xc = pos[5].x,
        xd = pos[4].x + pos[4].ad;
      br(xa, xb, O.ink2);
      br(xc, xd, acc);
      const fs = Math.max(9.5, H * 0.25);
      txt(c, O, 'hallelu', (xa + xb) / 2, by + H * 0.12 + fs * 1.04, fs, ink);
      txt(c, O, 'praise ye', (xa + xb) / 2, by + H * 0.12 + fs * 2.06, fs * 0.78, O.ink2);
      txt(c, O, 'Yah', (xc + xd) / 2, by + H * 0.12 + fs * 1.04, fs, acc);
      txt(c, O, 'the Name', (xc + xd) / 2, by + H * 0.12 + fs * 2.06, fs * 0.78, O.ink2);
      c.restore();
    }
    // layered congregation of raised arms rising under the word (paper-masked front row, no tangled wires)
    const cy0 = Y + H * 3.04,
      n = Math.max(9, Math.round(tw / (H * 0.34))),
      cg = sm(a * 2.2 - 1);
    if (cg > 0.02) {
      // soft grounding rule & foot shadows
      c.save();
      c.globalAlpha = ga * cg * 0.4;
      c.strokeStyle = O.ink2;
      c.lineWidth = lw * 0.6;
      c.beginPath();
      seg(c, X - tw / 2 - H * 0.06, cy0 + H * 0.02, X + tw / 2 + H * 0.06, cy0 + H * 0.02, ok, 0, 8);
      c.stroke();
      c.restore();
      // back row first (smaller, recessed, lighter tone)
      for (let j = 0; j < n - 1; j++) {
        const g = sm(a * 2.2 - 1.0 - R(j + 40, 71) * 0.55);
        if (g < 0.04) continue;
        const x = X - tw / 2 + ((j + 1.0) * tw) / n + (R(j, 73) - 0.5) * H * 0.04,
          s = H * (0.34 + R(j, 74) * 0.05) * g,
          wv = Math.sin(p * 3.8 + j * 1.5) * 0.06;
        c.globalAlpha = ga * g * 0.52;
        joyFilled(c, x, cy0 - H * 0.13 + (1 - g) * H * 0.22, s, ok, wv, O.ink2, paper, Math.max(0.55, 0.72 * sc), null);
      }
      // front row overlapping cleanly with paper masks & subtle Yah-side accent sashes
      for (let j = 0; j < n; j++) {
        const g = sm(a * 2.2 - 0.9 - R(j, 71) * 0.55);
        if (g < 0.04) continue;
        const x = X - tw / 2 + ((j + 0.5) * tw) / n + (R(j, 75) - 0.5) * H * 0.03,
          s = H * (0.44 + R(j, 76) * 0.06) * g,
          wv = Math.sin(p * 4.0 + j * 1.3) * 0.07,
          underYah = x < pos[4].x + pos[4].ad + H * 0.1;
        // contact shadow under feet
        c.save();
        c.globalAlpha = ga * g * 0.25;
        c.fillStyle = ink;
        if (ok(x, cy0 + H * 0.02, s * 0.2)) {
          c.beginPath();
          c.ellipse(x, cy0 + H * 0.02 + (1 - g) * H * 0.22, s * 0.19, s * 0.035, 0, 0, TAU);
          c.fill();
        }
        c.restore();
        c.globalAlpha = ga * g * 0.96;
        joyFilled(
          c,
          x,
          cy0 + (1 - g) * H * 0.22,
          s,
          ok,
          wv,
          ink,
          paper,
          Math.max(0.7, 0.92 * sc),
          underYah && j % 2 === 0 ? acc : O.ink2,
        );
      }
    }
    c.restore();
    done(c);
  }

  /* Psalm 150: shofar, lyre, frame drum, pipes, two kinds of cymbals, and the dance */

  /* Handel: the chorus in D major, trumpets and drums, and the house on its feet */

  /* ================================================================ CHUTZPAH ================================================================ */
  /* Honi the Circle-Maker: drew a circle, stood in it, and would not leave until it rained */
  function honi(c, O) {
    const { a, p, ok, ink, acc, sc, paper } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      lw = wl(O),
      ga = sm(a * 1.6);
    const U0 = Math.min(O.S * 1.05, O.w * 0.24),
      sp = spot(O, U0 * 2.6, U0 * 2.3),
      U = U0 * sp.k,
      X = sp.x,
      gy = sp.y + U * 0.62,
      x0 = X - U * 1.3,
      x1 = X + U * 1.3;
    c.save();
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // quiet distant desert ridge behind Honi for depth while preserving air
    const rg = sm(a * 1.4 - 0.1);
    if (rg > 0.02) {
      c.save();
      c.globalAlpha = ga * rg * 0.42;
      c.strokeStyle = O.ink2;
      c.lineWidth = Math.max(0.65, 0.85 * sc);
      c.beginPath();
      trace(
        c,
        48,
        (t) => {
          const x = x0 + t * (x1 - x0);
          const ridge =
            Math.sin(t * PI * 2.2 + 0.5) * 0.045 +
            Math.sin(t * PI * 5.1) * 0.016 -
            Math.exp(-(((t - 0.5) / 0.22) ** 2)) * 0.028;
          return [x, gy - U * (0.095 + ridge)];
        },
        ok,
        0,
      );
      c.stroke();
      // subtle distant slope hatch ticks on right-facing leeward flank
      c.globalAlpha = ga * rg * 0.22;
      c.lineWidth = Math.max(0.45, 0.6 * sc);
      c.beginPath();
      for (let k = 0; k < 22; k++) {
        const t = 0.06 + (k / 22) * 0.88;
        if (Math.abs(t - 0.5) < 0.12) continue;
        const x = x0 + t * (x1 - x0),
          y = gy - U * (0.095 + Math.sin(t * PI * 2.2 + 0.5) * 0.045);
        seg(c, x, y + U * 0.006, x + U * 0.022, y + U * 0.045, ok, 0, 3);
      }
      c.stroke();
      c.restore();
    }
    // rain: layered misty back streaks + crisp wind-driven foreground sheets + splash crowns
    const ph = cl(sm(a * 1.6 - 0.5) * 0.55 + cl((d + 0.35) * 1.6, 0, 1) * 0.6, 0, 1.15),
      I = ph < 0.7 ? (ph / 0.7) * (ph < 0.35 ? 0.35 : 1) : 1 - (ph - 0.7) * 0.9,
      torrent = ph > 0.5 && ph < 0.85;
    const top = gy - U * 1.54,
      nBack = Math.round(35 + I * 95),
      nFront = Math.round(18 + I * 75),
      slope = 0.13 + (torrent ? 0.1 : 0);
    // distant fine rain curtain
    c.save();
    c.strokeStyle = O.ink2;
    c.globalAlpha = ga * 0.42;
    c.lineWidth = Math.max(0.45, 0.55 * sc);
    c.beginPath();
    for (let k = 0; k < nBack; k++) {
      const x = x0 + R(k, 201) * (x1 - x0),
        f = (R(k, 202) + p * (2.0 + I * 2.1)) % 1,
        y = top + f * (gy - top + U * 0.05),
        L = U * (0.055 + 0.11 * I) * (0.65 + 0.6 * R(k, 203));
      const yEnd = gy + R(k, 204) * U * 0.28;
      if (y > yEnd - U * 0.04) continue;
      seg(c, x, y, x - L * slope, Math.min(yEnd, y + L), ok, 0, 8);
    }
    c.stroke();
    // crisper foreground rain shafts
    c.globalAlpha = ga * 0.72;
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.55, (torrent ? 0.85 : 0.68) * sc);
    c.beginPath();
    for (let k = 0; k < nFront; k++) {
      const x = x0 + R(k, 206) * (x1 - x0),
        f = (R(k, 207) + p * (2.5 + I * 2.7)) % 1,
        y = top + f * (gy - top + U * 0.24),
        L = U * (0.075 + 0.14 * I) * (0.75 + 0.5 * R(k, 208));
      const yEnd = gy + U * 0.02 + R(k, 209) * U * 0.34;
      // gently keep the heaviest foreground lines slightly clear of Honi's face
      if (Math.abs(x - X) < U * 0.11 && y > gy - U * 0.62 && y < gy - U * 0.44) continue;
      if (y > yEnd) continue;
      seg(c, x, y, x - L * slope, Math.min(yEnd, y + L), ok, 0, 8);
    }
    c.stroke();
    c.restore();
    // clouds massing in from both sides — richly sculpted storm clouds
    const cg = sm(a * 1.4);
    const cloudDefs = [
      { s: -1, ox: 0.72, oy: 0.08, w: 0.92, h: 0.34, sd: 11, sh: 0.85 },
      { s: 1, ox: 0.76, oy: 0.1, w: 0.88, h: 0.33, sd: 17, sh: 0.85 },
      { s: -1, ox: 0.28, oy: -0.02, w: 1.08, h: 0.41, sd: 23, sh: 1.0 },
      { s: 1, ox: 0.26, oy: 0.01, w: 1.02, h: 0.38, sd: 29, sh: 1.0 },
    ];
    for (let k = 0; k < cloudDefs.length; k++) {
      const cd = cloudDefs[k],
        cx = X + cd.s * U * cd.ox * (0.65 + 0.35 * cg) + cd.s * (1 - cg) * U * 0.75 + d * U * 0.12 * cd.s;
      stormCloud(c, O, cx, top + U * cd.oy, U * cd.w, U * cd.h, cd.sd, ga * cg, cd.sh);
    }
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    // parched horizon ground line (with slight hand-drawn undulation)
    c.lineWidth = Math.max(0.9, 1.2 * sc);
    c.beginPath();
    trace(
      c,
      36,
      (t) => [x0 + t * (x1 - x0), gy + Math.sin(t * PI * 3) * U * 0.008],
      ok,
      0,
    );
    c.stroke();
    // perspective-foreshortened cracked clay mud plane
    const crackPath = new Path2D(),
      crackShadow = new Path2D();
    for (let row = 0; row < 4; row++) {
      const t0 = row / 4,
        yRow = gy + U * (0.03 + t0 * t0 * 0.3 + t0 * 0.06);
      const count = 7 - row;
      for (let j = 0; j < count; j++) {
        const u = (j + 0.5 + (R(row * 13 + j, 211) - 0.5) * 0.45) / count;
        const px = x0 + U * 0.08 + u * (x1 - x0 - U * 0.16),
          py = yRow + (R(row * 13 + j, 212) - 0.5) * U * 0.035;
        if (Math.hypot((px - X) / (U * 0.56), (py - gy - U * 0.14) / (U * 0.165)) < 1) continue;
        // 3 radiating mud-plate cracks per node, foreshortened vertically
        const segs = 2 + (row > 1 ? 1 : 0);
        for (let m = 0; m < segs; m++) {
          let ax = px,
            ay = py,
            an = (m / segs) * TAU + R(row * 29 + j * 5 + m, 213) * 1.1;
          for (let st = 0; st < 2; st++) {
            const len = U * (0.065 + t0 * 0.06) * (0.65 + R(row * 41 + j * 7 + m * 3 + st, 214) * 0.5);
            const bx = ax + Math.cos(an) * len,
              by = ay + Math.sin(an) * len * (0.24 + t0 * 0.12);
            if (by > gy + U * 0.015 && bx > x0 && bx < x1 && Math.hypot((bx - X) / (U * 0.48), (by - gy - U * 0.14) / (U * 0.135)) >= 1) {
              if (ok((ax + bx) / 2, (ay + by) / 2, len * 0.6)) {
                crackPath.moveTo(ax, ay);
                crackPath.lineTo(bx, by);
                crackShadow.moveTo(ax, ay + 1.0 * sc);
                crackShadow.lineTo(bx, by + 0.9 * sc);
              }
            }
            ax = bx;
            ay = by;
            an += (R(row * 53 + j * 11 + st, 215) - 0.5) * 1.1;
          }
        }
      }
    }
    c.save();
    c.strokeStyle = O.ink2;
    c.globalAlpha = ga * 0.25;
    c.lineWidth = lw * 0.6;
    c.stroke(crackShadow);
    c.strokeStyle = ink;
    c.globalAlpha = ga * 0.62;
    c.lineWidth = lw * 0.65;
    c.stroke(crackPath);
    c.restore();
    // small parched scrub tufts on far edges
    c.save();
    c.strokeStyle = O.ink2;
    c.lineWidth = lw * 0.65;
    c.beginPath();
    for (const [tx, ty, ts] of [
      [x0 + U * 0.2, gy + U * 0.06, 0.06],
      [x1 - U * 0.18, gy + U * 0.09, 0.07],
      [x0 + U * 0.42, gy + U * 0.24, 0.045],
    ]) {
      for (let b = -2; b <= 2; b++) {
        const bx = tx + b * U * ts * 0.3,
          by = ty - U * ts * (0.95 - Math.abs(b) * 0.2);
        seg(c, tx, ty, bx, by, ok, 0, 3);
      }
    }
    c.stroke();
    c.restore();
    // puddles once the rain is real, with concentric ripples & upward splash crowns
    if (I > 0.35) {
      c.save();
      c.strokeStyle = O.ink2;
      c.lineWidth = lw * 0.6;
      for (let k = 0; k < 8; k++) {
        const px = x0 + U * 0.15 + R(k, 221) * (x1 - x0 - U * 0.3),
          py = gy + U * 0.05 + R(k, 222) * U * 0.26;
        if (Math.hypot((px - X) / (U * 0.52), (py - gy - U * 0.14) / (U * 0.15)) < 1) continue;
        const r = U * 0.065 * (I - 0.25) * (0.65 + R(k, 223) * 0.6),
          pr = (p * 2 + R(k, 224)) % 1;
        c.globalAlpha = ga * 0.65 * (1 - pr * 0.4);
        c.beginPath();
        ell(c, px, py, r * (0.7 + pr * 0.9), r * 0.24 * (0.7 + pr * 0.9), ok);
        c.stroke();
        // tiny splash crown ticks right at droplet strike
        if (pr < 0.55) {
          c.globalAlpha = ga * 0.72 * (1 - pr);
          c.beginPath();
          const sh = U * 0.032 * (0.5 + 0.5 * I);
          seg(c, px, py, px - sh * 0.6, py - sh, ok, 0, 2);
          seg(c, px, py, px + sh * 0.6, py - sh, ok, 0, 2);
          seg(c, px, py - sh * 0.2, px, py - sh * 1.15, ok, 0, 2);
          c.stroke();
        }
      }
      c.restore();
    }
    // the circle scratched boldly in the parched clay (organic wobble + inner furrow shadow + soil crumbs)
    const cx = X,
      cy2 = gy + U * 0.14,
      rx = U * 0.47,
      ry = U * 0.125,
      cg2 = sm(a * 1.8 - 0.2);
    // shadowed inner trench
    c.save();
    c.strokeStyle = ink;
    c.globalAlpha = ga * 0.65;
    c.lineWidth = lw * 0.85;
    c.beginPath();
    trace(
      c,
      64,
      (t) => {
        const q = -PI / 2 + TAU * cg2 * t,
          wob = 1 + 0.018 * Math.sin(q * 5 + 0.7);
        return [cx + Math.cos(q) * (rx - U * 0.016) * wob, cy2 + Math.sin(q) * (ry - U * 0.01) * wob + 1.2 * sc];
      },
      ok,
      0,
    );
    c.stroke();
    // primary vivid spot-color scratched circle
    c.globalAlpha = ga;
    c.strokeStyle = acc;
    c.lineWidth = Math.max(1.5, 2.3 * sc);
    c.beginPath();
    trace(
      c,
      64,
      (t) => {
        const q = -PI / 2 + TAU * cg2 * t,
          wob = 1 + 0.016 * Math.sin(q * 7 + 1.2);
        return [cx + Math.cos(q) * rx * wob, cy2 + Math.sin(q) * ry * wob];
      },
      ok,
      0,
    );
    c.stroke();
    // kicked-up clay crumbs along the scratched rim
    c.fillStyle = ink;
    c.globalAlpha = ga * 0.55;
    for (let k = 0; k < 22; k++) {
      const q = -PI / 2 + TAU * (k / 22) * cg2,
        rad = 1 + (R(k, 231) - 0.5) * 0.09;
      const sx = cx + Math.cos(q) * rx * rad,
        sy = cy2 + Math.sin(q) * ry * rad + (R(k, 232) - 0.5) * U * 0.015;
      if (ok(sx, sy, 2 * sc)) {
        c.beginPath();
        c.arc(sx, sy, Math.max(0.7, (0.8 + R(k, 233) * 0.9) * sc), 0, TAU);
        c.fill();
      }
    }
    c.restore();
    // Honi: robed sage in 3/4 stance, head lifted defiantly toward the clouds, gripping crooked staff
    const fg = sm(a * 2 - 0.4),
      fx = cx,
      fy = cy2 + U * 0.005,
      F = U * 0.84;
    if (fg > 0.02) {
      c.save();
      c.globalAlpha = ga * fg;
      // contact shadow anchored directly beneath sandals inside the circle
      c.fillStyle = O.ink2;
      c.globalAlpha = ga * fg * 0.28;
      if (ok(fx + F * 0.02, fy + F * 0.015, F * 0.22)) {
        c.beginPath();
        c.ellipse(fx + F * 0.01, fy + F * 0.015, F * 0.2, F * 0.042, 0, 0, TAU);
        c.fill();
      }
      c.globalAlpha = ga * fg;
      // sandals peeking under hem
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.9;
      c.beginPath();
      seg(c, fx - F * 0.08, fy + F * 0.005, fx - F * 0.03, fy + F * 0.012, ok, 0, 2);
      seg(c, fx + F * 0.05, fy + F * 0.01, fx + F * 0.11, fy + F * 0.016, ok, 0, 2);
      c.stroke();
      // sculpted flowing outer robe silhouette
      const robe = new Path2D();
      robe.moveTo(fx - F * 0.07, fy - F * 0.72);
      robe.quadraticCurveTo(fx + F * 0.02, fy - F * 0.75, fx + F * 0.09, fy - F * 0.7);
      robe.bezierCurveTo(fx + F * 0.13, fy - F * 0.5, fx + F * 0.18, fy - F * 0.22, fx + F * 0.2, fy - F * 0.03);
      robe.quadraticCurveTo(fx + F * 0.04, fy + F * 0.025, fx - F * 0.15, fy - F * 0.02);
      robe.bezierCurveTo(fx - F * 0.14, fy - F * 0.25, fx - F * 0.12, fy - F * 0.52, fx - F * 0.07, fy - F * 0.72);
      robe.closePath();
      if (paper) {
        c.fillStyle = paper;
        c.fill(robe);
      }
      // clipped directional drapery hatching on shaded right side
      c.save();
      c.clip(robe);
      c.strokeStyle = O.ink2;
      c.globalAlpha = ga * fg * 0.45;
      c.lineWidth = Math.max(0.45, 0.6 * sc);
      c.beginPath();
      for (let k = 0; k < 14; k++) {
        const t = k / 13,
          yy = fy - F * 0.68 + t * F * 0.66;
        c.moveTo(fx + F * 0.02 + t * F * 0.04, yy);
        c.lineTo(fx + F * 0.21, yy - F * 0.045);
      }
      c.stroke();
      c.restore();
      c.strokeStyle = ink;
      c.lineWidth = Math.max(0.95, 1.2 * sc);
      c.stroke(robe);
      // prayer-shawl / tallit drapery stripes & deep vertical folds
      c.beginPath();
      c.moveTo(fx - F * 0.04, fy - F * 0.68);
      c.quadraticCurveTo(fx - F * 0.06, fy - F * 0.35, fx - F * 0.08, fy - F * 0.03);
      c.moveTo(fx + F * 0.01, fy - F * 0.67);
      c.quadraticCurveTo(fx + F * 0.01, fy - F * 0.32, fx + F * 0.03, fy - F * 0.01);
      c.moveTo(fx + F * 0.06, fy - F * 0.66);
      c.quadraticCurveTo(fx + F * 0.09, fy - F * 0.32, fx + F * 0.12, fy - F * 0.02);
      c.lineWidth = lw * 0.72;
      c.stroke();
      // shoulder mantle curve + subtle acc sash echo at waist
      c.strokeStyle = acc;
      c.lineWidth = Math.max(1.2, 1.7 * sc);
      c.beginPath();
      c.moveTo(fx - F * 0.09, fy - F * 0.52);
      c.quadraticCurveTo(fx + F * 0.01, fy - F * 0.49, fx + F * 0.11, fy - F * 0.53);
      c.stroke();
      // dangling sash end on left hip
      c.lineWidth = Math.max(0.9, 1.2 * sc);
      c.beginPath();
      c.moveTo(fx - F * 0.06, fy - F * 0.51);
      c.quadraticCurveTo(fx - F * 0.09, fy - F * 0.4, fx - F * 0.07, fy - F * 0.31);
      c.stroke();
      // hem trim stripes
      c.strokeStyle = O.ink2;
      c.lineWidth = lw * 0.65;
      c.beginPath();
      c.moveTo(fx - F * 0.14, fy - F * 0.07);
      c.quadraticCurveTo(fx + F * 0.02, fy - F * 0.03, fx + F * 0.19, fy - F * 0.08);
      c.stroke();
      // left arm: bent flowing sleeve raised palm-up toward storm clouds
      const w2 = Math.sin(p * 2.5) * 0.03;
      const lArm = new Path2D();
      lArm.moveTo(fx - F * 0.07, fy - F * 0.69);
      lArm.quadraticCurveTo(fx - F * 0.17, fy - F * 0.71, fx - F * 0.21, fy - F * (0.86 + w2));
      lArm.lineTo(fx - F * 0.16, fy - F * (0.9 + w2));
      lArm.quadraticCurveTo(fx - F * 0.12, fy - F * 0.74, fx - F * 0.03, fy - F * 0.64);
      lArm.closePath();
      if (paper) {
        c.fillStyle = paper;
        c.fill(lArm);
      }
      c.strokeStyle = ink;
      c.lineWidth = Math.max(0.9, 1.15 * sc);
      c.stroke(lArm);
      // open upturned left hand
      c.beginPath();
      c.moveTo(fx - F * 0.21, fy - F * (0.88 + w2));
      c.quadraticCurveTo(fx - F * 0.25, fy - F * (0.94 + w2), fx - F * 0.22, fy - F * (0.98 + w2));
      c.moveTo(fx - F * 0.19, fy - F * (0.9 + w2));
      c.lineTo(fx - F * 0.18, fy - F * (0.97 + w2));
      c.stroke();
      // right arm reaching out to grip the crooked wooden staff
      const staffTopX = fx + F * 0.23,
        staffTopY = fy - F * (0.96 - w2),
        staffBotX = fx + F * 0.34,
        staffBotY = fy + F * 0.055;
      const gripT = 0.24,
        gripX = staffTopX + (staffBotX - staffTopX) * gripT,
        gripY = staffTopY + (staffBotY - staffTopY) * gripT;
      const rArm = new Path2D();
      rArm.moveTo(fx + F * 0.07, fy - F * 0.68);
      rArm.quadraticCurveTo(fx + F * 0.16, fy - F * 0.72, gripX - F * 0.02, gripY - F * 0.01);
      rArm.lineTo(gripX + F * 0.01, gripY + F * 0.045);
      rArm.quadraticCurveTo(fx + F * 0.14, fy - F * 0.64, fx + F * 0.09, fy - F * 0.6);
      rArm.closePath();
      if (paper) {
        c.fillStyle = paper;
        c.fill(rArm);
      }
      c.stroke(rArm);
      // gnarled shepherd's staff planted firmly right onto the scratched furrow rim
      c.strokeStyle = ink;
      c.lineWidth = Math.max(1.3, 1.85 * sc);
      c.beginPath();
      c.moveTo(staffTopX, staffTopY);
      c.quadraticCurveTo(fx + F * 0.25, fy - F * 0.56, fx + F * 0.28, fy - F * 0.34);
      c.quadraticCurveTo(fx + F * 0.32, fy - F * 0.12, staffBotX, staffBotY);
      c.stroke();
      // subtle wood knot tick on staff
      c.lineWidth = lw * 0.6;
      c.beginPath();
      seg(c, fx + F * 0.28, fy - F * 0.34, fx + F * 0.31, fy - F * 0.37, ok, 0, 2);
      c.stroke();
      // hand gripping staff
      c.fillStyle = paper || ink;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.85;
      c.beginPath();
      c.ellipse(gripX, gripY + F * 0.015, F * 0.032, F * 0.025, 0.2, 0, TAU);
      if (paper) c.fill();
      c.stroke();
      // head with headscarf/turban & beard, tilted upward toward the clouds
      const hx = fx + F * 0.005,
        hy = fy - F * 0.82;
      // draped headcloth / beard silhouette
      const hood = new Path2D();
      hood.ellipse(hx - F * 0.01, hy - F * 0.015, F * 0.072, F * 0.082, -0.22, 0, TAU);
      if (paper) {
        c.fillStyle = paper;
        c.fill(hood);
      }
      c.strokeStyle = ink;
      c.lineWidth = Math.max(0.95, 1.2 * sc);
      c.stroke(hood);
      // wrapped turban band
      c.beginPath();
      c.moveTo(hx - F * 0.078, hy - F * 0.035);
      c.quadraticCurveTo(hx - F * 0.01, hy - F * 0.09, hx + F * 0.055, hy - F * 0.065);
      c.stroke();
      // dark etched beard facing up-left toward the heavens
      c.fillStyle = ink;
      c.beginPath();
      c.moveTo(hx - F * 0.068, hy - F * 0.005);
      c.quadraticCurveTo(hx - F * 0.085, hy + F * 0.07, hx - F * 0.02, hy + F * 0.08);
      c.quadraticCurveTo(hx + F * 0.015, hy + F * 0.06, hx - F * 0.01, hy + F * 0.01);
      c.closePath();
      c.fill();
      // dust mark right at staff tip on the ground
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.75;
      c.beginPath();
      ell(c, staffBotX, staffBotY, F * 0.035, F * 0.012, ok);
      c.stroke();
      c.restore();
    }
    c.restore();
    done(c);
  }

  /* Abraham's bargain over Sodom: fifty, forty-five, forty, thirty, twenty, ten */

  /* Rosten's definition: the man who killed both parents, asking the court for mercy as an orphan */

  /* ================================================================ TETRAGRAMMATON ================================================================ */
  /* sculpted epigraphic pictographs behind each letter: A28 jubilation, tent-peg hook, open forearm & hand */
  function pictoDraw(c, O, l, x, y, s, lw, col, accCol) {
    const { ok, sc, paper } = O;
    if (!ok(x, y, s * 0.6)) return;
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    if (l == 'he') {
      c.strokeStyle = O.ink2;
      c.lineWidth = lw * 0.65;
      c.beginPath();
      seg(c, x - s * 0.24, y + s * 0.49, x + s * 0.24, y + s * 0.49, ok, 0, 3);
      c.stroke();
      joyFilled(c, x, y + s * 0.47, s * 0.94, ok, 0, col, paper, Math.max(0.95, 1.3 * sc), accCol);
    } else if (l == 'vav') {
      // authentic ancient wooden/bronze tent-peg hook (waw)
      const shaft = new Path2D();
      shaft.moveTo(x - s * 0.065, y - s * 0.14);
      shaft.lineTo(x + s * 0.065, y - s * 0.14);
      shaft.lineTo(x + s * 0.048, y + s * 0.34);
      shaft.lineTo(x, y + s * 0.5);
      shaft.lineTo(x - s * 0.048, y + s * 0.34);
      shaft.closePath();
      if (paper) {
        c.fillStyle = paper;
        c.fill(shaft);
      }
      c.save();
      c.clip(shaft);
      c.strokeStyle = O.ink2;
      c.globalAlpha *= 0.5;
      c.lineWidth = lw * 0.55;
      c.beginPath();
      c.moveTo(x + s * 0.015, y - s * 0.12);
      c.lineTo(x + s * 0.01, y + s * 0.42);
      c.moveTo(x + s * 0.042, y - s * 0.12);
      c.lineTo(x + s * 0.032, y + s * 0.36);
      c.stroke();
      c.restore();
      c.strokeStyle = col;
      c.lineWidth = Math.max(0.95, 1.25 * sc);
      c.stroke(shaft);
      // forged horizontal collar notch beneath eye
      c.beginPath();
      c.moveTo(x - s * 0.095, y - s * 0.1);
      c.lineTo(x + s * 0.095, y - s * 0.1);
      c.moveTo(x - s * 0.085, y - s * 0.055);
      c.lineTo(x + s * 0.085, y - s * 0.055);
      c.stroke();
      // sculpted thick ring-hook eye with inner hole
      const ry = y - s * 0.285;
      const ring = new Path2D();
      ring.ellipse(x, ry, s * 0.19, s * 0.19, 0, 0, TAU);
      if (paper) {
        c.fillStyle = paper;
        c.fill(ring);
      }
      c.strokeStyle = col;
      c.lineWidth = Math.max(1.05, 1.35 * sc);
      c.stroke(ring);
      c.beginPath();
      c.ellipse(x, ry, s * 0.095, s * 0.095, 0, 0, TAU);
      c.stroke();
      // subtle curved shading ticks inside lower-right rim of hook
      c.strokeStyle = O.ink2;
      c.lineWidth = lw * 0.6;
      c.beginPath();
      c.arc(x, ry, s * 0.145, 0.2, 1.6);
      c.stroke();
      // accent rivet dot at collar
      c.fillStyle = accCol;
      c.beginPath();
      c.arc(x, y - s * 0.078, Math.max(1, 1.25 * sc), 0, TAU);
      c.fill();
    } else {
      // sculpted proto-Sinaitic forearm & open hand (yod)
      const arm = new Path2D();
      arm.moveTo(x - s * 0.44, y + s * 0.07);
      arm.quadraticCurveTo(x - s * 0.51, y + s * 0.13, x - s * 0.43, y + s * 0.2);
      // lower forearm to wrist & heel of palm
      arm.quadraticCurveTo(x - s * 0.16, y + s * 0.22, x + s * 0.08, y + s * 0.19);
      arm.quadraticCurveTo(x + s * 0.16, y + s * 0.2, x + s * 0.24, y + s * 0.16);
      // fanned bottom finger (pinky)
      arm.lineTo(x + s * 0.37, y + s * 0.12);
      arm.quadraticCurveTo(x + s * 0.4, y + s * 0.095, x + s * 0.36, y + s * 0.075);
      arm.lineTo(x + s * 0.23, y + s * 0.09);
      // ring finger
      arm.lineTo(x + s * 0.42, y + s * 0.04);
      arm.quadraticCurveTo(x + s * 0.45, y + s * 0.015, x + s * 0.41, y - s * 0.005);
      arm.lineTo(x + s * 0.24, y + s * 0.025);
      // middle finger (longest)
      arm.lineTo(x + s * 0.45, y - s * 0.04);
      arm.quadraticCurveTo(x + s * 0.47, y - s * 0.07, x + s * 0.43, y - s * 0.085);
      arm.lineTo(x + s * 0.23, y - s * 0.03);
      // index finger
      arm.lineTo(x + s * 0.39, y - s * 0.115);
      arm.quadraticCurveTo(x + s * 0.41, y - s * 0.145, x + s * 0.36, y - s * 0.155);
      arm.lineTo(x + s * 0.19, y - s * 0.075);
      // thumb angled upward from base of palm
      arm.lineTo(x + s * 0.22, y - s * 0.21);
      arm.quadraticCurveTo(x + s * 0.19, y - s * 0.26, x + s * 0.14, y - s * 0.21);
      arm.quadraticCurveTo(x + s * 0.11, y - s * 0.08, x + s * 0.04, y + s * 0.03);
      // upper forearm tapering back to rounded elbow
      arm.quadraticCurveTo(x - s * 0.18, y + s * 0.05, x - s * 0.44, y + s * 0.07);
      arm.closePath();
      if (paper) {
        c.fillStyle = paper;
        c.fill(arm);
      }
      // delicate contour shading along lower forearm belly
      c.save();
      c.clip(arm);
      c.strokeStyle = O.ink2;
      c.globalAlpha *= 0.42;
      c.lineWidth = lw * 0.55;
      c.beginPath();
      for (let k = 0; k < 10; k++) {
        const xx = x - s * 0.4 + k * s * 0.055;
        c.moveTo(xx, y + s * 0.22);
        c.lineTo(xx + s * 0.03, y + s * 0.13);
      }
      c.stroke();
      c.restore();
      c.strokeStyle = col;
      c.lineWidth = Math.max(0.95, 1.2 * sc);
      c.stroke(arm);
      // subtle wrist cuff band & palm crease line
      c.strokeStyle = accCol;
      c.lineWidth = lw * 0.9;
      c.beginPath();
      c.moveTo(x + s * 0.01, y + s * 0.04);
      c.quadraticCurveTo(x + s * 0.035, y + s * 0.12, x + s * 0.015, y + s * 0.19);
      c.stroke();
      c.strokeStyle = O.ink2;
      c.lineWidth = lw * 0.55;
      c.beginPath();
      c.moveTo(x + s * 0.1, y + s * 0.02);
      c.quadraticCurveTo(x + s * 0.14, y + s * 0.08, x + s * 0.12, y + s * 0.15);
      c.stroke();
    }
    c.restore();
  }
  function letters(c, O) {
    const { a, p, ok, ink, acc, sc, paper } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      lw = wl(O),
      ga = sm(a * 1.6);
    const H0 = Math.min(O.S * 0.3, O.w * 0.07),
      sp = spot(O, H0 * 6, H0 * 5),
      H = H0 * sp.k,
      X = sp.x,
      Y = sp.y + d * O.S * 0.04,
      PW = H * 6,
      PH = H * 5,
      x0 = X - PW / 2,
      y0 = Y - PH / 2,
      cw = H * 1.35;
    c.save();
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const pl = ppath([
      [x0, y0],
      [x0 + PW, y0],
      [x0 + PW, y0 + PH],
      [x0, y0 + PH],
    ]);
    // soft subtle specimen plate offset shadow behind bottom-right edge
    if (ok(X, Y, PW * 0.55)) {
      c.save();
      c.globalAlpha = ga * 0.12;
      c.fillStyle = ink;
      c.fillRect(x0 + 3 * sc, y0 + 3.5 * sc, PW, PH);
      c.restore();
    }
    if (paper) {
      c.fillStyle = paper;
      c.fill(pl);
    }
    const dr = sm(a * 1.6);
    // crisp outer plate frame
    c.lineWidth = Math.max(1.1, 1.55 * sc);
    c.beginPath();
    poly(
      c,
      [
        [x0, y0],
        [x0 + PW * dr, y0],
      ],
      ok,
    );
    poly(
      c,
      [
        [x0 + PW, y0 + PH],
        [x0 + PW - PW * dr, y0 + PH],
      ],
      ok,
    );
    poly(
      c,
      [
        [x0 + PW, y0],
        [x0 + PW, y0 + PH * dr],
      ],
      ok,
    );
    poly(
      c,
      [
        [x0, y0 + PH],
        [x0, y0 + PH - PH * dr],
      ],
      ok,
    );
    c.stroke();
    // refined inner rule with tiny mitered corner registration marks
    const ins = H * 0.13;
    c.lineWidth = lw * 0.65;
    c.strokeStyle = O.ink2;
    c.beginPath();
    poly(
      c,
      [
        [x0 + ins, y0 + ins],
        [x0 + PW - ins, y0 + ins],
        [x0 + PW - ins, y0 + PH - ins],
        [x0 + ins, y0 + PH - ins],
        [x0 + ins, y0 + ins],
      ],
      ok,
    );
    // corner diagonal ticks joining outer & inner plate borders
    seg(c, x0, y0, x0 + ins, y0 + ins, ok, 0, 2);
    seg(c, x0 + PW, y0, x0 + PW - ins, y0 + ins, ok, 0, 2);
    seg(c, x0, y0 + PH, x0 + ins, y0 + PH - ins, ok, 0, 2);
    seg(c, x0 + PW, y0 + PH, x0 + PW - ins, y0 + PH - ins, ok, 0, 2);
    c.stroke();
    // delicate vertical column hairlines & top/bottom specimen register ticks
    c.save();
    c.globalAlpha = ga * 0.24 * dr;
    c.strokeStyle = O.ink2;
    c.lineWidth = Math.max(0.45, 0.55 * sc);
    c.beginPath();
    for (let k = -1; k <= 1; k++) {
      const dx = X + k * cw;
      seg(c, dx, y0 + H * 0.72, dx, y0 + PH - H * 0.34, ok, 0, 12);
    }
    c.stroke();
    c.restore();
    // header: read right to left arrow with crisp origin dot & feathered arrowhead
    const hy = y0 + H * 0.44,
      ag = sm(a * 2 - 0.3);
    c.strokeStyle = acc;
    c.lineWidth = Math.max(0.95, 1.2 * sc);
    const ax1 = X + cw * 1.62,
      ax2 = ax1 - cw * 3.24 * ag;
    c.beginPath();
    arrow(c, ax1, hy, ax2, hy, H * 0.125, ok);
    c.stroke();
    if (ag > 0.05 && ok(ax1, hy, 3 * sc)) {
      c.fillStyle = acc;
      c.beginPath();
      c.arc(ax1, hy, Math.max(1.5, 2.2 * sc), 0, TAU);
      c.fill();
    }
    // subtle horizontal row dividers across the plate margins
    c.save();
    c.globalAlpha = ga * 0.16;
    c.strokeStyle = O.ink2;
    c.lineWidth = Math.max(0.45, 0.55 * sc);
    c.beginPath();
    for (const ry of [y0 + H * 2.15, y0 + H * 3.19]) {
      seg(c, x0 + H * 0.32, ry, x0 + PW - H * 0.32, ry, ok, 0, 10);
    }
    c.stroke();
    c.restore();

    const L = ['yod', 'he', 'vav', 'he'],
      mean = ['hand', 'jubilation', 'hook', 'jubilation'],
      rowY = [y0 + H * 1.32, y0 + H * 2.64, y0 + H * 3.74],
      cols = L.map((l, j) => X + (1.5 - j) * cw);
    for (let j = 0; j < 4; j++) {
      const x = cols[j],
        l = L[j],
        g0 = sm(a * 2.2 - 0.35 - j * 0.1),
        g1 = sm(a * 2.2 - 0.75 - j * 0.1),
        g2 = sm(a * 2.2 - 1.1 - j * 0.1);
      // vertical lineage arrows linking pictograph -> paleo-Hebrew -> square Hebrew
      c.globalAlpha = ga;
      c.strokeStyle = O.ink2;
      c.lineWidth = lw * 0.65;
      c.setLineDash([2 * sc, 3 * sc]);
      c.beginPath();
      if (g1 > 0.05) {
        const yA = rowY[0] + H * 0.86,
          yB = rowY[1] - H * 0.54;
        seg(c, x, yA, x, yA + (yB - yA) * g1, ok, 0, 3);
      }
      if (g2 > 0.05) {
        const yA = rowY[1] + H * 0.54,
          yB = rowY[2] - H * 0.54;
        seg(c, x, yA, x, yA + (yB - yA) * g2, ok, 0, 3);
      }
      c.stroke();
      c.setLineDash([]);
      // tiny downward chevron arrow tips on each dashed line
      c.fillStyle = acc;
      if (g1 > 0.9 && ok(x, rowY[1] - H * 0.54, 3 * sc)) {
        c.beginPath();
        c.moveTo(x - H * 0.04, rowY[1] - H * 0.59);
        c.lineTo(x + H * 0.04, rowY[1] - H * 0.59);
        c.lineTo(x, rowY[1] - H * 0.52);
        c.closePath();
        c.fill();
      }
      if (g2 > 0.9 && ok(x, rowY[2] - H * 0.54, 3 * sc)) {
        c.beginPath();
        c.moveTo(x - H * 0.04, rowY[2] - H * 0.59);
        c.lineTo(x + H * 0.04, rowY[2] - H * 0.59);
        c.lineTo(x, rowY[2] - H * 0.52);
        c.closePath();
        c.fill();
      }
      // row 1: carved pictographs
      if (g0 > 0.02) {
        c.globalAlpha = ga * g0;
        pictoDraw(c, O, l, x, rowY[0], H * 0.86, lw, ink, acc);
        txt(c, O, mean[j], x, rowY[0] + H * 0.77, Math.max(8.5, H * 0.175), O.ink2);
      }
      // row 2: chiseled paleo-Hebrew wedge letters with incised shadow bevel
      if (g1 > 0.02 && ok(x, rowY[1], H * 0.5)) {
        c.save();
        const px = x - H * 0.34,
          py = rowY[1] - H * 0.42,
          ph = H * 0.84;
        c.globalAlpha = ga * g1 * 0.22;
        c.fillStyle = O.ink2;
        c.fill(paleoPath(l, px + 1.2 * sc, py + 1.3 * sc, ph));
        c.globalAlpha = ga * g1;
        c.fillStyle = ink;
        const pp = paleoPath(l, px, py, ph);
        c.fill(pp);
        c.restore();
      }
      // row 3: calligraphic ktav ashuri square Hebrew letters with drop bevel
      if (g2 > 0.02) {
        c.save();
        c.globalAlpha = ga * g2;
        const hh = H * 0.92,
          lx = x - (ADV[l] * hh) / 2,
          ly = rowY[2] - hh * 0.42 + (1 - g2) * H * 0.2;
        const Ps = new Path2D();
        SQ[l](Ps, lx + 1.2 * sc, ly + 1.3 * sc, hh);
        c.globalAlpha = ga * g2 * 0.18;
        c.fillStyle = O.ink2;
        fillIf(c, Ps, ok, x, rowY[2], 0);
        const P = new Path2D();
        SQ[l](P, lx, ly, hh);
        c.globalAlpha = ga * g2;
        c.fillStyle = ink;
        fillIf(c, P, ok, x, rowY[2], 0);
        txt(c, O, l, x, rowY[2] + H * 0.84, Math.max(9.5, H * 0.215), acc);
        c.restore();
      }
    }
    c.restore();
    done(c);
  }

  /* the name in a triangle of light, as on baroque altars and Goya's 1772 ceiling at the Pilar */

  /* Qumran: square-script column, the Name alone in the old paleo-Hebrew letters; and the silver amulet of Ketef Hinnom */

  /* ================================================================ GETTING LOST ================================================================ */
  /* GPS tracks in the Bienwald: straight while the sun shows, circling once it is clouded over (Souman et al., 2009) */
  const TRACKS = (() => {
    const mk = (x, y, h, sun, sd) => {
      const pts = [[x, y]];
      let th = h,
        k = 0;
      for (let i = 0; i < 320; i++) {
        const s = i / 320;
        k = sun
          ? (R(i, sd) - 0.5) * 0.6
          : 5.5 * Math.sin(s * 7.5 + sd) + 9 * Math.sin(s * 3.1 + sd * 2) * (s > 0.15 ? 1 : s / 0.15);
        th += k * 0.006 + (R(i, sd + 1) - 0.5) * 0.02;
        x += Math.cos(th) * 0.006;
        y += Math.sin(th) * 0.006;
        pts.push([x, y]);
      }
      return pts;
    };
    return [
      mk(0.08, 0.9, -0.62, 1, 401),
      mk(0.12, 0.62, -0.25, 0, 7),
      mk(0.3, 0.95, -1.1, 0, 13),
      mk(0.05, 0.35, -0.05, 0, 21),
    ];
  })();
  function circles(c, O) {
    const { a, p, ok, ink, acc, sc, paper } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      lw = wl(O),
      ga = sm(a * 1.6);
    const W0 = Math.min(O.S * 2.2, O.w * 0.4),
      sp = spot(O, W0, W0 * 0.7),
      Ws = W0 * sp.k,
      Hs = Ws * 0.7,
      X = sp.x,
      Y = sp.y,
      x0 = X - Ws / 2,
      y0 = Y - Hs / 2;
    c.save();
    c.globalAlpha = ga;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    let mnx = 1e9,
      mxx = -1e9,
      mny = 1e9,
      mxy = -1e9;
    for (const t of TRACKS)
      for (const [x, y] of t) {
        mnx = Math.min(mnx, x);
        mxx = Math.max(mxx, x);
        mny = Math.min(mny, y);
        mxy = Math.max(mxy, y);
      }
    const sk = Math.min((Ws * 0.84) / (mxx - mnx), (Hs * 0.78) / (mxy - mny)),
      M = (x, y) => [X - Ws * 0.02 + (x - (mnx + mxx) / 2) * sk, Y + Hs * 0.04 + (y - (mny + mxy) / 2) * sk];

    // fill map plate background cleanly
    if (paper) {
      c.fillStyle = paper;
      c.fillRect(x0, y0, Ws, Hs);
    }

    // CLIP terrain, topographic contours, and forest canopy STRICTLY INSIDE the map neatline!
    c.save();
    c.beginPath();
    c.rect(x0, y0, Ws, Hs);
    c.clip();

    // faint antique topographic elevation contours curving across the forest floor
    c.strokeStyle = O.ink2;
    c.globalAlpha = ga * 0.22;
    c.lineWidth = Math.max(0.45, 0.55 * sc);
    c.beginPath();
    for (let k = 0; k < 6; k++) {
      const cyc = y0 + Hs * (0.14 + k * 0.16);
      trace(
        c,
        36,
        (t) => [x0 + t * Ws, cyc + Math.sin(t * PI * 2.1 + k * 0.9) * Hs * 0.065 + Math.cos(t * PI * 4.2 + k) * Hs * 0.02],
        ok,
        0,
      );
    }
    c.stroke();

    // lush aerial multi-lobed tree crowns spanning the entire map with coherent SE crescent shading
    const tg = sm(a * 1.6),
      gs = Ws / 14.5,
      crowns = new Path2D(),
      shadowArcs = new Path2D();
    for (let j = -1; j < 16; j++)
      for (let i = -1; i < 16; i++) {
        const x = x0 + i * gs + (j % 2) * gs * 0.5 + (R(i + j * 23, 411) - 0.5) * gs * 0.42,
          y = y0 + j * gs * 0.72 + (R(i + j * 23, 412) - 0.5) * gs * 0.36;
        // organic little woodland clearing near the southwest entry trail & scale bar
        const inScale = x < x0 + Ws * 0.24 && y > y0 + Hs * 0.84;
        const inGlade = Math.hypot((x - (x0 + Ws * 0.48)) / (Ws * 0.14), (y - (y0 + Hs * 0.86)) / (Hs * 0.12)) < 0.85;
        if (inScale || (inGlade && R(i * 7 + j, 419) > 0.3)) continue;
        const g = sm(tg * 2.2 - Math.hypot((x - X) / Ws, (y - Y) / Hs) * 1.1),
          r = gs * (0.37 + 0.16 * R(i + j * 23, 413)) * g;
        if (r < 1.2 || !ok(x, y, r * 1.2)) continue;
        // scalloped 6-lobe aerial canopy rosette
        const lobes = 6,
          ph = R(i + j * 17, 415) * TAU;
        crowns.moveTo(x + Math.cos(ph) * r * 0.96, y + Math.sin(ph) * r * 0.96);
        for (let k = 0; k < lobes; k++) {
          const a0 = ph + (k / lobes) * TAU,
            aMid = a0 + PI / lobes,
            a1 = a0 + TAU / lobes;
          crowns.quadraticCurveTo(
            x + Math.cos(aMid) * r * 1.22,
            y + Math.sin(aMid) * r * 1.22,
            x + Math.cos(a1) * r * 0.92,
            y + Math.sin(a1) * r * 0.92,
          );
        }
        // coherent SE crescent shadow hatching (sunlight from upper-left/edge)
        for (let h = 0; h < 3; h++) {
          const ang = 0.25 + h * 0.42;
          const sx1 = x + Math.cos(ang) * r * 0.34,
            sy1 = y + Math.sin(ang) * r * 0.34,
            sx2 = x + Math.cos(ang) * r * 0.88,
            sy2 = y + Math.sin(ang) * r * 0.88;
          shadowArcs.moveTo(sx1, sy1);
          shadowArcs.lineTo(sx2, sy2);
        }
        shadowArcs.moveTo(x + Math.cos(-0.2) * r * 0.62, y + Math.sin(-0.2) * r * 0.62);
        shadowArcs.arc(x, y, r * 0.62, -0.2, 1.85);
      }
    if (paper) {
      c.globalAlpha = ga;
      c.fillStyle = paper;
      c.fill(crowns);
    }
    c.globalAlpha = ga * 0.48;
    c.strokeStyle = O.ink2;
    c.lineWidth = Math.max(0.5, 0.65 * sc);
    c.stroke(crowns);
    c.globalAlpha = ga * 0.34;
    c.lineWidth = Math.max(0.45, 0.55 * sc);
    c.stroke(shadowArcs);
    c.restore(); // end map clip

    // antique cartographic neatline border with alternating meter ticks
    const tickPad = 3.2 * sc;
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.95, 1.25 * sc);
    c.strokeRect(x0, y0, Ws, Hs);
    c.lineWidth = lw * 0.65;
    c.strokeRect(x0 - tickPad, y0 - tickPad, Ws + tickPad * 2, Hs + tickPad * 2);
    // alternating filled neatline segments along top/bottom/left/right margins
    c.fillStyle = ink;
    c.globalAlpha = ga * 0.72;
    const nx = 8,
      ny = 6;
    for (let i = 0; i < nx; i += 2) {
      const lx = x0 + (i / nx) * Ws,
        ww = Ws / nx;
      c.fillRect(lx, y0 - tickPad, ww, tickPad);
      c.fillRect(lx, y0 + Hs, ww, tickPad);
    }
    for (let j = 0; j < ny; j += 2) {
      const ly = y0 + (j / ny) * Hs,
        hh = Hs / ny;
      c.fillRect(x0 - tickPad, ly, tickPad, hh);
      c.fillRect(x0 + Ws, ly, tickPad, hh);
    }
    c.globalAlpha = ga;

    // intended straight bearing lines (dashed, paper-haloed faintly for legibility)
    const tr = sm(a * 1.5 - 0.15);
    c.save();
    c.strokeStyle = O.ink2;
    c.globalAlpha = ga * 0.72;
    c.lineWidth = Math.max(0.7, 0.85 * sc);
    c.setLineDash([4.5 * sc, 4 * sc]);
    c.beginPath();
    for (const t of TRACKS) {
      const A = M(...t[0]),
        B = M(...t[12]),
        an = Math.atan2(B[1] - A[1], B[0] - A[0]);
      seg(c, A[0], A[1], A[0] + Math.cos(an) * Ws * 0.42 * tr, A[1] + Math.sin(an) * Ws * 0.42 * tr, ok, 0, 5);
    }
    c.stroke();
    c.setLineDash([]);
    c.restore();

    // walked GPS tracks: crisp paper knockout halo beneath assertive ink/acc path + directional chevrons
    TRACKS.forEach((t, k) => {
      const sun = k == 0,
        m = Math.max(2, Math.floor((t.length - 1) * cl(tr + d * 0.15, 0, 1)));
      if (paper) {
        c.save();
        c.globalAlpha = ga * 0.86;
        c.strokeStyle = paper;
        c.lineWidth = Math.max(2.6, 3.8 * sc);
        c.beginPath();
        trace(c, m, (u) => M(...t[Math.round(u * m)]), ok, 0);
        c.stroke();
        c.restore();
      }
      c.save();
      c.globalAlpha = ga;
      c.strokeStyle = sun ? ink : acc;
      c.lineWidth = Math.max(1.25, (sun ? 1.5 : 1.75) * sc);
      c.beginPath();
      trace(c, m, (u) => M(...t[Math.round(u * m)]), ok, 0);
      c.stroke();
      // directional chevrons along the track to show looping motion
      const chevSteps = sun ? [0.42, 0.78] : [0.28, 0.56, 0.82];
      c.lineWidth = Math.max(1.0, 1.3 * sc);
      for (const cf of chevSteps) {
        const idx = Math.floor(cf * m);
        if (idx < 3 || idx >= m - 2) continue;
        const P0 = M(...t[idx - 2]),
          P1 = M(...t[idx + 2]),
          an = Math.atan2(P1[1] - P0[1], P1[0] - P0[0]),
          hs = 3.6 * sc;
        if (!ok(P1[0], P1[1], hs)) continue;
        c.beginPath();
        c.moveTo(P1[0] - Math.cos(an - 0.55) * hs, P1[1] - Math.sin(an - 0.55) * hs);
        c.lineTo(P1[0], P1[1]);
        c.lineTo(P1[0] - Math.cos(an + 0.55) * hs, P1[1] - Math.sin(an + 0.55) * hs);
        c.stroke();
      }
      // crisp ringed end dot
      const [hx, hy] = M(...t[m]);
      if (ok(hx, hy, 5 * sc)) {
        if (paper) {
          c.fillStyle = paper;
          c.beginPath();
          c.arc(hx, hy, 4.1 * sc, 0, TAU);
          c.fill();
        }
        c.fillStyle = sun ? ink : acc;
        c.beginPath();
        c.arc(hx, hy, 2.7 * sc, 0, TAU);
        c.fill();
      }
      // sculpted start pennant flag with grounded circle
      const [fx, fy] = M(...t[0]);
      if (ok(fx, fy - Ws * 0.025, Ws * 0.03)) {
        if (paper) {
          c.fillStyle = paper;
          c.beginPath();
          c.arc(fx, fy, 3.0 * sc, 0, TAU);
          c.fill();
        }
        c.strokeStyle = ink;
        c.lineWidth = Math.max(0.85, 1.1 * sc);
        c.beginPath();
        c.arc(fx, fy, 1.9 * sc, 0, TAU);
        c.stroke();
        c.beginPath();
        seg(c, fx, fy - 1.9 * sc, fx, fy - Ws * 0.056, ok, 0, 3);
        c.stroke();
        c.fillStyle = sun ? ink : acc;
        c.beginPath();
        c.moveTo(fx, fy - Ws * 0.056);
        c.lineTo(fx + Ws * 0.038, fy - Ws * 0.044);
        c.lineTo(fx, fy - Ws * 0.031);
        c.closePath();
        c.fill();
      }
      c.restore();
    });

    // the sun hovering cleanly at upper-right margin, with sculpted cloud drifting across it
    const sx = x0 + Ws * 0.91,
      sy = y0 + Hs * 0.03,
      sr = Ws * 0.042;
    c.save();
    if (paper) {
      c.fillStyle = paper;
      c.beginPath();
      c.arc(sx, sy, sr * 1.95, 0, TAU);
      c.fill();
    }
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.95, 1.2 * sc);
    c.beginPath();
    for (let k = 0; k < 12; k++) {
      const an = (k / 12) * TAU,
        len = k % 2 === 0 ? 1.85 : 1.55;
      seg(
        c,
        sx + Math.cos(an) * sr * 1.22,
        sy + Math.sin(an) * sr * 1.22,
        sx + Math.cos(an) * sr * len,
        sy + Math.sin(an) * sr * len,
        ok,
        0,
        3,
      );
    }
    c.stroke();
    // sun inner rings (drawn over paper disc)
    c.fillStyle = paper || ink;
    c.beginPath();
    c.arc(sx, sy, sr, 0, TAU);
    if (paper) c.fill();
    c.stroke();
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.7;
    c.beginPath();
    c.arc(sx, sy, sr * 0.62, 0, TAU);
    c.stroke();
    c.restore();
    // sculpted cumulus cloud drifting softly over the upper-right sky corner (masks sun rays cleanly)
    stormCloud(
      c,
      O,
      sx - Ws * 0.08 + (0.5 - sm(a * 1.5)) * Ws * 0.22 + d * Ws * 0.08,
      sy + sr * 1.55,
      Ws * 0.27,
      Ws * 0.115,
      41,
      ga,
      0.88,
    );

    // unlabelled minimal cartographic north arrow pointer in quiet lower-right corner
    const nx0 = x0 + Ws * 0.935,
      ny0 = y0 + Hs * 0.89,
      nh = Ws * 0.055;
    if (ok(nx0, ny0, nh)) {
      c.save();
      if (paper) {
        c.fillStyle = paper;
        c.beginPath();
        c.arc(nx0, ny0, nh * 0.62, 0, TAU);
        c.fill();
      }
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.75;
      c.beginPath();
      c.arc(nx0, ny0, nh * 0.42, 0, TAU);
      c.stroke();
      c.fillStyle = ink;
      c.beginPath();
      c.moveTo(nx0, ny0 - nh * 0.62);
      c.lineTo(nx0 + nh * 0.14, ny0);
      c.lineTo(nx0, ny0 - nh * 0.12);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(nx0, ny0 - nh * 0.62);
      c.lineTo(nx0 - nh * 0.14, ny0);
      c.lineTo(nx0, ny0 + nh * 0.36);
      c.lineTo(nx0 + nh * 0.14, ny0);
      c.closePath();
      c.stroke();
      c.restore();
    }

    // classic alternating black/paper segmented '100 m' scale bar on quiet paper badge
    const bx = x0 + Ws * 0.045,
      byy = y0 + Hs * 0.925,
      bl = Ws * 0.14,
      bh = 3.2 * sc;
    if (ok(bx + bl / 2, byy, bl * 0.6)) {
      c.save();
      if (paper) {
        c.fillStyle = paper;
        c.globalAlpha = ga * 0.9;
        c.fillRect(bx - 5 * sc, byy - Ws * 0.052, bl + 10 * sc, Ws * 0.068);
      }
      c.globalAlpha = ga;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.75;
      c.strokeRect(bx, byy - bh / 2, bl, bh);
      c.fillStyle = ink;
      c.fillRect(bx, byy - bh / 2, bl * 0.25, bh);
      c.fillRect(bx + bl * 0.5, byy - bh / 2, bl * 0.25, bh);
      txt(c, O, '100 m', bx + bl / 2, byy - bh * 1.4, Math.max(8.5, Ws * 0.03), ink, 'center', 1);
      c.restore();
    }
    c.restore();
    done(c);
  }

  /* los: the Old Norse root of "lost", an army disbanding, each soldier walking off on his own road home */

  /* ================================================================ MOSH PITS ================================================================ */
  /* crowd seen from above: broadened shoulders, head offset FORWARD along facing (no staring eyeball effect!) */
  const CROWD = (() => {
    const pts = [],
      g = 0.083;
    for (let j = -14; j <= 14; j++)
      for (let i = -18; i <= 18; i++) {
        const x = (i + (j % 2 ? 0.5 : 0)) * g + (R(i * 31 + j, 501) - 0.5) * g * 0.44,
          y = j * g * 0.82 + (R(i * 31 + j, 502) - 0.5) * g * 0.38;
        pts.push([x, y, R(i * 31 + j, 503) * TAU, R(i * 31 + j, 504)]);
      }
    return pts;
  })();
  function personTop(sh, hd, hi, arms, x, y, r, f, isRunner, raised, ok) {
    if (!ok(x, y, r * 2.8)) return;
    const ca = Math.cos(f),
      sa = Math.sin(f),
      px = -sa,
      py = ca;
    // shoulders slightly BEHIND center, head pushed distinctly FORWARD along facing f
    const sx = x - ca * r * 0.18,
      sy = y - sa * r * 0.18,
      sw = r * (isRunner ? 1.85 : 2.1),
      sd = r * (isRunner ? 0.82 : 0.92);
    sh.moveTo(sx + px * sw, sy + py * sw);
    sh.ellipse(sx, sy, sw, sd, f + PI / 2, 0, TAU);
    if (isRunner) {
      // pumping bent arms: right arm sweeping forward, left arm driving back
      const rShX = sx + px * sw * 0.9,
        rShY = sy + py * sw * 0.9,
        lShX = sx - px * sw * 0.9,
        lShY = sy - py * sw * 0.9;
      arms.moveTo(rShX, rShY);
      arms.quadraticCurveTo(
        rShX + ca * r * 1.45 + px * r * 0.4,
        rShY + sa * r * 1.45 + py * r * 0.4,
        rShX + ca * r * 2.35 - px * r * 0.25,
        rShY + sa * r * 2.35 - py * r * 0.25,
      );
      arms.moveTo(lShX, lShY);
      arms.quadraticCurveTo(
        lShX - ca * r * 1.1 - px * r * 0.35,
        lShY - sa * r * 1.1 - py * r * 0.35,
        lShX - ca * r * 1.8 + px * r * 0.2,
        lShY - sa * r * 1.8 + py * r * 0.2,
      );
    } else if (raised) {
      // enthusiastic front-row raised fist reaching toward the stage
      const rShX = sx + px * sw * 0.85,
        rShY = sy + py * sw * 0.85;
      arms.moveTo(rShX, rShY);
      arms.lineTo(rShX + ca * r * 1.85, rShY + sa * r * 1.85);
    }
    const hx = x + ca * r * (isRunner ? 0.56 : 0.42),
      hy = y + sa * r * (isRunner ? 0.56 : 0.42),
      hr = r * 0.95;
    hd.moveTo(hx + hr, hy);
    hd.arc(hx, hy, hr, 0, TAU);
    // crisp directional crown/brow arc facing forward so heads never read as blank dots/eyeballs
    hi.moveTo(hx + Math.cos(f - 0.65) * hr * 0.62, hy + Math.sin(f - 0.65) * hr * 0.62);
    hi.arc(hx, hy, hr * 0.62, f - 0.65, f + 0.65);
  }
  function stageTop(c, O, X, y, w, U) {
    const { ok, ink, sc, paper } = O,
      lw = wl(O);
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const deckH = U * 0.16,
      deckTop = y - deckH;
    // stage deck floor fill & timber planks
    if (paper) {
      c.fillStyle = paper;
      c.fillRect(X - w / 2, deckTop, w, deckH);
    }
    // subtle front apron drop shadow beneath stage lip
    c.save();
    c.fillStyle = O.ink2;
    c.globalAlpha *= 0.2;
    c.fillRect(X - w / 2, y, w, U * 0.045);
    c.restore();
    // horizontal timber plank seams receding subtly
    c.strokeStyle = O.ink2;
    c.lineWidth = Math.max(0.45, 0.55 * sc);
    c.beginPath();
    for (const frac of [0.33, 0.67]) seg(c, X - w / 2, deckTop + deckH * frac, X + w / 2, deckTop + deckH * frac, ok, 0, 8);
    for (let x = X - w / 2; x < X + w / 2; x += U * 0.085) seg(c, x, deckTop, x, y, ok, 0, 4);
    c.stroke();
    // assertive outer stage apron & rear line
    c.strokeStyle = ink;
    c.lineWidth = Math.max(1.05, 1.45 * sc);
    c.beginPath();
    seg(c, X - w / 2, y, X + w / 2, y, ok, 0, 6);
    seg(c, X - w / 2, deckTop, X + w / 2, deckTop, ok, 0, 6);
    seg(c, X - w / 2, deckTop, X - w / 2, y, ok, 0, 3);
    seg(c, X + w / 2, deckTop, X + w / 2, y, ok, 0, 3);
    c.stroke();
    // flanking PA speaker stacks on left and right edges of stage
    for (const side of [-1, 1]) {
      const sw = U * 0.21,
        sh = U * 0.19,
        sx = X + side * (w * 0.455) - sw / 2,
        sy = deckTop - sh * 0.55;
      if (paper) {
        c.fillStyle = paper;
        c.fillRect(sx, sy, sw, sh);
      }
      c.strokeStyle = O.ink2;
      c.lineWidth = Math.max(0.45, 0.6 * sc);
      c.beginPath();
      for (let k = 1; k <= 4; k++) {
        seg(c, sx + (k / 5) * sw, sy + 2 * sc, sx + (k / 5) * sw, sy + sh - 2 * sc, ok, 0, 3);
      }
      c.moveTo(sx + sw * 0.22, sy + sh * 0.22);
      c.lineTo(sx + sw * 0.78, sy + sh * 0.78);
      c.moveTo(sx + sw * 0.78, sy + sh * 0.22);
      c.lineTo(sx + sw * 0.22, sy + sh * 0.78);
      c.stroke();
      c.strokeStyle = ink;
      c.lineWidth = Math.max(0.95, 1.3 * sc);
      c.strokeRect(sx, sy, sw, sh);
      c.strokeRect(sx + sw * 0.08, sy + sh * 0.08, sw * 0.84, sh * 0.84);
    }
    // steel crowd-barrier barricade with stanchion posts & angled rear brace struts
    const barY = y + U * 0.08;
    c.strokeStyle = ink;
    c.lineWidth = Math.max(1.0, 1.3 * sc);
    c.beginPath();
    seg(c, X - w * 0.46, barY, X + w * 0.46, barY, ok, 0, 6);
    c.stroke();
    c.lineWidth = lw * 0.72;
    c.beginPath();
    for (let x = X - w * 0.46; x <= X + w * 0.46 + 0.1; x += U * 0.17) {
      seg(c, x, barY - U * 0.035, x, barY + U * 0.025, ok, 0, 3);
      // rear brace strut toward stage
      seg(c, x, barY, x, y + U * 0.015, ok, 0, 2);
    }
    c.stroke();
    // 4 angled floor wedge monitors with recessed cross-hatched grilles & snaking cables
    for (const s of [-0.28, -0.095, 0.095, 0.28]) {
      const mx = X + s * w,
        P = ppath([
          [mx - U * 0.105, y - U * 0.04],
          [mx + U * 0.105, y - U * 0.04],
          [mx + U * 0.072, y - U * 0.19],
          [mx - U * 0.072, y - U * 0.19],
        ]);
      // snaking mic/power cable back across stage deck
      c.strokeStyle = O.ink2;
      c.lineWidth = Math.max(0.55, 0.75 * sc);
      c.beginPath();
      c.moveTo(mx + U * 0.02, y - U * 0.19);
      c.bezierCurveTo(mx + U * 0.08, y - U * 0.25, mx - U * 0.04, y - U * 0.28, mx + (s < 0 ? -U * 0.09 : U * 0.09), y - U * 0.31);
      c.stroke();
      if (paper) {
        c.fillStyle = paper;
        c.fill(P);
      }
      if (ok(mx, y - U * 0.12, U * 0.12)) {
        // recessed grille hatching clipped inside monitor wedge
        c.save();
        c.clip(P);
        c.strokeStyle = O.ink2;
        c.lineWidth = Math.max(0.45, 0.55 * sc);
        c.beginPath();
        for (let k = -4; k <= 4; k++) {
          c.moveTo(mx + k * U * 0.024, y - U * 0.2);
          c.lineTo(mx + k * U * 0.024 + U * 0.025, y - U * 0.03);
        }
        for (let yy = y - U * 0.16; yy < y - U * 0.04; yy += U * 0.035) {
          c.moveTo(mx - U * 0.12, yy);
          c.lineTo(mx + U * 0.12, yy);
        }
        c.stroke();
        c.restore();
        c.strokeStyle = ink;
        c.lineWidth = Math.max(0.9, 1.15 * sc);
        c.stroke(P);
      }
    }
    c.restore();
  }
  function circlepit(c, O) {
    const { a, p, ok, ink, acc, sc, paper } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      lw = wl(O),
      ga = sm(a * 1.5);
    const RX0 = Math.min(O.S * 1.35, O.w * 0.27),
      sp = spot(O, RX0 * 2.1, RX0 * 1.55),
      RX = RX0 * sp.k,
      RY = RX * 0.62,
      X = sp.x,
      Y = sp.y + RY * 0.12,
      r0 = Math.max(1.0 * sc, RX / 88);
    c.save();
    c.globalAlpha = ga;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // subtle scuffed concrete whirl arcs inside the open eye of the pit
    const fgFloor = sm(a * 1.5 - 0.1);
    if (fgFloor > 0.02) {
      c.save();
      c.strokeStyle = O.ink2;
      c.globalAlpha = ga * fgFloor * 0.22;
      c.lineWidth = Math.max(0.45, 0.65 * sc);
      c.beginPath();
      for (let k = 0; k < 14; k++) {
        const rr = 0.2 + R(k, 521) * 0.36,
          a0 = R(k, 522) * TAU - d * 0.5,
          span = 0.4 + R(k, 523) * 0.9;
        ell(c, X, Y, RX * rr, RY * rr, ok, a0, a0 + span, 0, 18);
      }
      c.stroke();
      c.restore();
    }
    stageTop(c, O, X, Y - RY * 1.12, RX * 2, RX * 0.42);
    const sh = new Path2D(),
      hd = new Path2D(),
      hi = new Path2D(),
      arms = new Path2D(),
      shShadow = new Path2D(),
      rs = new Path2D(),
      rh = new Path2D(),
      rhi = new Path2D(),
      rarms = new Path2D(),
      racc = new Path2D(),
      trails = new Path2D();
    for (const [u, v, , q] of CROWD) {
      const rr = Math.hypot(u, v / 0.85);
      if (rr > 1.02 || rr < 0.61) continue;
      if (q > a * 1.2) continue;
      const px = X + u * RX,
        py = Y + v * RY,
        // crowd naturally turns inward toward the stage / pit action
        toStage = Math.atan2(-RY * 1.1 - v * RY, -u * RX * 0.35) + (q - 0.5) * 0.55,
        raised = v < -0.52 && q > 0.68;
      // soft offset ground shadow behind standing shoulder
      if (ok(px, py + r0 * 0.9, r0 * 2.3)) {
        shShadow.moveTo(px + r0 * 2.0, py + r0 * 0.75);
        shShadow.ellipse(px, py + r0 * 0.75, r0 * 2.0, r0 * 0.85, toStage + PI / 2, 0, TAU);
      }
      personTop(sh, hd, hi, arms, px, py, r0 * (0.9 + 0.18 * q), toStage, 0, raised, ok);
    }
    // runners: dynamic counter-clockwise ring with open eye, pumping bent arms & trailing dust arcs
    const nr = 42,
      om = 1.6;
    for (let k = 0; k < nr; k++) {
      const g = sm(a * 1.8 - 0.3 - R(k, 511) * 0.5);
      if (g < 0.05) continue;
      const rr = 0.36 + 0.145 * R(k, 512),
        th = (k / nr) * TAU + R(k, 513) * 0.1 - om * d,
        x = X + Math.cos(th) * RX * rr,
        y = Y + Math.sin(th) * RY * rr,
        vx = Math.sin(th) * RX,
        vy = -Math.cos(th) * RY,
        ang = Math.atan2(vy, vx);
      personTop(rs, rh, rhi, rarms, x, y, r0 * 1.04, ang, 1, 0, ok);
      // trailing kinetic motion arc behind runner
      if (k % 2 === 0 && ok(x, y, RX * 0.1)) {
        const th0 = th + 0.14,
          th1 = th + 0.32;
        trails.moveTo(X + Math.cos(th0) * RX * rr, Y + Math.sin(th0) * RY * rr);
        trails.lineTo(X + Math.cos(th1) * RX * rr, Y + Math.sin(th1) * RY * rr);
      }
      // subtle purposeful spot-color cap/shoulder echo on a handful of runners
      if (k % 7 === 0 && ok(x, y, r0 * 2.5)) {
        const hx = x + Math.cos(ang) * r0 * 0.58,
          hy = y + Math.sin(ang) * r0 * 0.58;
        racc.moveTo(hx + r0 * 0.62, hy);
        racc.arc(hx, hy, r0 * 0.62, 0, TAU);
      }
    }
    // standing crowd contact shadows
    c.save();
    c.fillStyle = O.ink2;
    c.globalAlpha = ga * 0.14;
    c.fill(shShadow);
    c.restore();
    // standing crowd layers
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.6, lw * 0.78);
    if (paper) {
      c.fillStyle = paper;
      c.fill(sh);
    }
    c.stroke(sh);
    c.lineWidth = Math.max(0.75, lw * 0.9);
    c.stroke(arms);
    c.fillStyle = ink;
    c.fill(hd);
    if (paper) {
      c.strokeStyle = paper;
      c.globalAlpha = ga * 0.78;
      c.lineWidth = Math.max(0.55, 0.75 * sc);
      c.stroke(hi);
    }
    // runner kinetic trails
    c.save();
    c.strokeStyle = O.ink2;
    c.globalAlpha = ga * 0.42;
    c.lineWidth = lw * 0.65;
    c.stroke(trails);
    c.restore();
    // runners foreground
    c.globalAlpha = ga;
    if (paper) {
      c.fillStyle = paper;
      c.fill(rs);
    }
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.85, lw * 1.0);
    c.stroke(rs);
    c.stroke(rarms);
    c.fillStyle = ink;
    c.fill(rh);
    c.fillStyle = acc;
    c.fill(racc);
    if (paper) {
      c.strokeStyle = paper;
      c.globalAlpha = ga * 0.85;
      c.lineWidth = Math.max(0.55, 0.8 * sc);
      c.stroke(rhi);
    }
    // clean velocity flow-field over the runner ring (NO stray micro-dots in dead center!)
    const vg = sm(a * 2 - 0.8);
    if (vg > 0.02) {
      const flow = new Path2D();
      for (let j = -4; j <= 4; j++)
        for (let i = -6; i <= 6; i++) {
          const u = (i / 6) * 0.85,
            v = (j / 4) * 0.8,
            rr = Math.hypot(u, v);
          if (rr > 0.78 || rr < 0.22) continue;
          const m = Math.exp(-(((rr - 0.44) / 0.145) ** 2)) * 0.92;
          const L = RX * 0.135 * m;
          // skip tiny collapsed arrows that turn into visual dust/triangles
          if (L < RX * 0.045) continue;
          const th = Math.atan2(v, u),
            x = X + u * RX,
            y = Y + v * RY;
          const ux = Math.sin(th),
            uy = (-Math.cos(th) * RY) / RX,
            nl = Math.hypot(ux, uy) || 1;
          const x2 = x + (ux / nl) * L,
            y2 = y + (uy / nl) * L,
            hs = Math.max(3.2 * sc, L * 0.36);
          if (!ok((x + x2) / 2, (y + y2) / 2, L * 0.6)) continue;
          flow.moveTo(x, y);
          flow.lineTo(x2, y2);
          const an = Math.atan2(y2 - y, x2 - x);
          flow.moveTo(x2 - Math.cos(an - 0.48) * hs, y2 - Math.sin(an - 0.48) * hs);
          flow.lineTo(x2, y2);
          flow.lineTo(x2 - Math.cos(an + 0.48) * hs, y2 - Math.sin(an + 0.48) * hs);
        }
      if (paper) {
        c.save();
        c.globalAlpha = ga * vg * 0.78;
        c.strokeStyle = paper;
        c.lineWidth = Math.max(2.6, 3.6 * sc);
        c.stroke(flow);
        c.restore();
      }
      c.globalAlpha = ga * vg;
      c.strokeStyle = acc;
      c.lineWidth = Math.max(1.05, 1.35 * sc);
      c.stroke(flow);
    }
    // inner counter-clockwise vortex guide ring with bold sculpted arrowhead
    c.globalAlpha = ga * vg;
    c.strokeStyle = acc;
    c.lineWidth = Math.max(1.15, 1.55 * sc);
    c.setLineDash([6 * sc, 5 * sc]);
    c.beginPath();
    trace(
      c,
      72,
      (t) => {
        const th = -0.35 - t * PI * 1.55 - d * 0.8;
        return [X + Math.cos(th) * RX * 0.215, Y + Math.sin(th) * RY * 0.215];
      },
      ok,
      0,
    );
    c.stroke();
    c.setLineDash([]);
    {
      const th = -0.35 - PI * 1.55 - d * 0.8,
        x = X + Math.cos(th) * RX * 0.215,
        y = Y + Math.sin(th) * RY * 0.215,
        tx = Math.sin(th) * RX,
        ty = -Math.cos(th) * RY,
        l = Math.hypot(tx, ty) || 1;
      c.beginPath();
      arrow(
        c,
        x - (tx / l) * 3 * sc,
        y - (ty / l) * 3 * sc,
        x + (tx / l) * RX * 0.055,
        y + (ty / l) * RX * 0.055,
        RX * 0.052,
        ok,
      );
      c.stroke();
    }
    c.restore();
    done(c);
  }

  /* the mosh pit as a gas: random velocities, speeds following Maxwell-Boltzmann */

  /* the wall of death: the crowd parts in two, then runs together */

  /* ================================================================ WEIRD CONVERSATION STARTERS ================================================================ */
  /* one horse-sized duck, or a hundred duck-sized horses? Two alternating galloping stride silhouettes */
  const HORSE_A = [
    [-0.08, 0.56],
    [-0.03, 0.36],
    [0.08, 0.26],
    [0.34, 0.3],
    [0.54, 0.24],
    [0.66, 0.03],
    [0.74, -0.05],
    [0.77, -0.14],
    [0.81, -0.05],
    [0.85, -0.11],
    [0.87, -0.01],
    [1.02, 0.16],
    [0.98, 0.25],
    [0.84, 0.21],
    [0.73, 0.33],
    [0.69, 0.53],
    [0.82, 0.84],
    [0.74, 0.88],
    [0.61, 0.59],
    [0.4, 0.6],
    [0.24, 0.62],
    [0.18, 0.94],
    [0.1, 0.94],
    [0.11, 0.6],
    [0.04, 0.54],
    [-0.09, 0.72],
    [-0.16, 0.65],
  ];
  const HORSE_B = [
    [-0.09, 0.52],
    [-0.02, 0.35],
    [0.1, 0.27],
    [0.36, 0.3],
    [0.55, 0.25],
    [0.68, 0.05],
    [0.76, -0.04],
    [0.79, -0.13],
    [0.83, -0.04],
    [0.87, -0.1],
    [0.89, 0.0],
    [1.03, 0.18],
    [0.99, 0.26],
    [0.85, 0.22],
    [0.74, 0.34],
    [0.71, 0.54],
    [0.66, 0.94],
    [0.58, 0.94],
    [0.58, 0.59],
    [0.36, 0.61],
    [0.26, 0.64],
    [0.34, 0.9],
    [0.26, 0.94],
    [0.14, 0.6],
    [0.03, 0.52],
    [-0.12, 0.66],
    [-0.17, 0.59],
  ];
  function duck(c, O) {
    const { a, p, ok, ink, acc, sc, paper } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      lw = wl(O),
      ga = sm(a * 1.6);
    const U0 = Math.min(O.S * 0.95, O.w * 0.2),
      sp = spot(O, U0 * 3, U0 * 1.9),
      U = U0 * sp.k,
      X = sp.x,
      gy = sp.y + U * 0.75;
    c.save();
    c.globalAlpha = ga;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // natural etched earth horizon line with subtle grass tufts & ground texture
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.85, 1.1 * sc);
    c.beginPath();
    trace(
      c,
      36,
      (t) => [X - U * 1.52 + t * U * 3.04, gy + Math.sin(t * PI * 4) * U * 0.006],
      ok,
      0,
    );
    c.stroke();
    c.strokeStyle = O.ink2;
    c.lineWidth = Math.max(0.45, 0.6 * sc);
    c.beginPath();
    for (let k = 0; k < 28; k++) {
      const x = X - U * 1.46 + R(k, 601) * U * 2.92,
        y = gy + U * 0.025 + R(k, 602) * U * 0.16;
      seg(c, x, y, x + U * (0.045 + R(k, 603) * 0.085), y, ok, 0, 4);
    }
    // restrained tufts of meadow grass framing far edges
    for (const [tx, ts] of [
      [X - U * 1.38, 0.055],
      [X - U * 0.22, 0.042],
      [X + U * 1.42, 0.048],
    ]) {
      for (let b = -2; b <= 2; b++) seg(c, tx, gy, tx + b * U * ts * 0.28, gy - U * ts * (0.95 - Math.abs(b) * 0.18), ok, 0, 2);
    }
    c.stroke();

    // the duck, horse-sized, sculpted natural-history etching facing the oncoming stampede
    const dg = sm(a * 1.6),
      DU = U * 1.35 * (0.85 + 0.15 * dg),
      dx = X - U * 0.76,
      f = frame(c, O, dx, gy, DU, 0),
      T = f.T;

    // soft grounded contact shadow beneath the duck's giant webbed feet
    c.save();
    c.fillStyle = O.ink2;
    c.globalAlpha = ga * 0.22;
    if (ok(...T(0.05, 0.01), DU * 0.3)) {
      const [sx, sy] = T(0.04, 0.015);
      c.beginPath();
      c.ellipse(sx, sy, DU * 0.27, DU * 0.032, 0, 0, TAU);
      c.fill();
    }
    c.restore();

    // sturdy articulated duck legs (tarsus with slight backward hock bend) & scalloped webbed feet
    const legCol = ink;
    c.strokeStyle = legCol;
    c.lineWidth = Math.max(1.2, 1.65 * sc);
    // back leg
    c.beginPath();
    const bKnee = T(-0.04, -0.2),
      bHock = T(-0.08, -0.1),
      bAnk = T(-0.06, -0.015);
    c.moveTo(...bKnee);
    c.lineTo(...bHock);
    c.lineTo(...bAnk);
    // front leg
    const fKnee = T(0.11, -0.2),
      fHock = T(0.08, -0.095),
      fAnk = T(0.11, -0.015);
    c.moveTo(...fKnee);
    c.lineTo(...fHock);
    c.lineTo(...fAnk);
    c.stroke();
    // sculpted 3-toed webbed feet in spot-color O.acc
    for (const u of [-0.06, 0.11]) {
      const foot = new Path2D();
      foot.moveTo(...T(u - 0.025, -0.02));
      foot.lineTo(...T(u + 0.14, -0.002));
      foot.quadraticCurveTo(...T(u + 0.105, -0.022), ...T(u + 0.095, -0.035));
      foot.lineTo(...T(u + 0.02, -0.03));
      foot.closePath();
      if (ok(...T(u + 0.04, -0.01), DU * 0.1)) {
        c.fillStyle = acc;
        c.fill(foot);
        c.strokeStyle = ink;
        c.lineWidth = Math.max(0.75, 0.95 * sc);
        c.stroke(foot);
        // toe web ribs
        c.beginPath();
        f.L(u, -0.015, u + 0.11, -0.022);
        f.L(u, -0.01, u + 0.13, -0.006);
        c.stroke();
      }
    }

    // sculpted duck body silhouette with attached upturned tail & sweeping S-curved neck
    const out = new Path2D(),
      mv = (u, v) => out.moveTo(...T(u, v)),
      bz = (a1, b1, a2, b2, a3, b3) => out.bezierCurveTo(...T(a1, b1), ...T(a2, b2), ...T(a3, b3)),
      qd = (a1, b1, a2, b2) => out.quadraticCurveTo(...T(a1, b1), ...T(a2, b2));
    mv(-0.67, -0.49);
    // crisp attached upturned tail with small sculpted curled tail feather
    bz(-0.62, -0.57, -0.57, -0.61, -0.51, -0.58);
    bz(-0.4, -0.59, -0.25, -0.6, -0.08, -0.58);
    // smooth back leading into S-curved rising neck
    bz(0.05, -0.57, 0.14, -0.6, 0.16, -0.66);
    bz(0.18, -0.74, 0.14, -0.85, 0.2, -0.94);
    // rounded aristocratic duck crown
    bz(0.24, -1.04, 0.36, -1.05, 0.42, -0.97);
    // spatulate broad duck bill (base of bill handled smoothly)
    bz(0.47, -0.95, 0.57, -0.94, 0.65, -0.9);
    qd(0.69, -0.87, 0.66, -0.835);
    bz(0.58, -0.825, 0.48, -0.84, 0.41, -0.855);
    // smooth throat curve sweeping into deep plump breast
    bz(0.36, -0.79, 0.31, -0.67, 0.39, -0.54);
    bz(0.47, -0.4, 0.39, -0.24, 0.21, -0.185);
    // buoyant curved belly back to tail
    bz(-0.02, -0.13, -0.28, -0.16, -0.46, -0.26);
    bz(-0.58, -0.33, -0.64, -0.41, -0.67, -0.49);
    out.closePath();

    // bill spot-color fill (drawn beneath ink outline so crisp contour sits cleanly on top)
    const bill = new Path2D();
    bill.moveTo(...T(0.41, -0.965));
    bill.bezierCurveTo(...T(0.48, -0.95), ...T(0.57, -0.94), ...T(0.65, -0.9));
    bill.quadraticCurveTo(...T(0.69, -0.87), ...T(0.66, -0.835));
    bill.bezierCurveTo(...T(0.58, -0.825), ...T(0.48, -0.84), ...T(0.41, -0.855));
    bill.quadraticCurveTo(...T(0.43, -0.91), ...T(0.41, -0.965));
    bill.closePath();

    if (paper) {
      c.fillStyle = paper;
      c.fill(out);
    }
    // subtle curved contour hatching modeling belly underside, throat, and tail (clipped cleanly inside body!)
    c.save();
    c.clip(out);
    c.fillStyle = acc;
    c.globalAlpha = ga * 0.85;
    c.fill(bill);
    // soft curved belly shading lines
    c.strokeStyle = O.ink2;
    c.globalAlpha = ga * 0.42;
    c.lineWidth = Math.max(0.45, 0.65 * sc);
    c.beginPath();
    for (let k = 0; k < 8; k++) {
      const t = k / 7;
      f.C(
        (u) => [
          -0.5 + u * (0.8 - t * 0.14),
          -0.175 - t * 0.025 - Math.sin(u * PI) * (0.04 + t * 0.015),
        ],
        18,
      );
    }
    // delicate curved chest contour strokes (following round breast volume, not rigid vertical bars!)
    for (let k = 0; k < 7; k++) {
      const v0 = -0.52 + k * 0.042;
      f.C(
        (u) => [
          0.32 - Math.sin(u * PI) * 0.045 + k * 0.008 - u * 0.04,
          v0 + u * 0.11,
        ],
        10,
      );
    }
    // subtle neck underside shading ticks
    for (let k = 0; k < 6; k++) {
      const yy = -0.82 + k * 0.036;
      f.L(0.28 + Math.sin(k * 0.5) * 0.02, yy, 0.37 + Math.sin(k * 0.5) * 0.02, yy + 0.025);
    }
    c.stroke();
    // small subtle neck collar ring (classic mallard natural-history hint)
    c.strokeStyle = ink;
    c.globalAlpha = ga * 0.8;
    c.lineWidth = Math.max(0.85, 1.15 * sc);
    c.beginPath();
    f.C((t) => [0.165 + t * 0.195, -0.665 + Math.sin(t * PI) * 0.028], 14);
    f.C((t) => [0.16 + t * 0.2, -0.642 + Math.sin(t * PI) * 0.028], 14);
    c.stroke();
    c.restore();

    // assertive main body contour
    c.strokeStyle = ink;
    c.lineWidth = Math.max(1.15, 1.6 * sc);
    if (ok(dx, gy - DU * 0.5, DU * 0.25)) c.stroke(out);

    // attached classic curled mallard drake tail feather emerging cleanly from rump
    c.lineWidth = Math.max(1.0, 1.35 * sc);
    c.beginPath();
    f.C((t) => {
      const an = -0.4 + t * PI * 1.65;
      const rad = 0.052 * (1 - t * 0.42);
      return [-0.57 + Math.cos(an) * rad, -0.595 - Math.sin(an) * rad];
    }, 18);
    c.stroke();

    // spatulate bill articulation: gape curve, nostril slit, rounded nail tip
    c.lineWidth = Math.max(0.85, 1.15 * sc);
    c.beginPath();
    f.C((t) => [0.42 + t * 0.24, -0.892 + Math.sin(t * PI) * 0.015], 12);
    f.L(0.49, -0.925, 0.525, -0.92);
    // nail cap arc at bill tip
    f.C((t) => [0.64 + Math.cos(t * PI - PI / 2) * 0.025, -0.868 + Math.sin(t * PI - PI / 2) * 0.022], 8);
    c.stroke();

    // layered sculpted wing: coverts, scalloped secondaries, fanned primary flight feathers
    const wing = new Path2D();
    wing.moveTo(...T(0.18, -0.46));
    wing.bezierCurveTo(...T(0.0, -0.53), ...T(-0.24, -0.52), ...T(-0.5, -0.46));
    wing.quadraticCurveTo(...T(-0.46, -0.39), ...T(-0.34, -0.36));
    wing.bezierCurveTo(...T(-0.14, -0.31), ...T(0.08, -0.32), ...T(0.18, -0.46));
    wing.closePath();
    if (paper) {
      c.fillStyle = paper;
      c.fill(wing);
    }
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.95, 1.3 * sc);
    c.stroke(wing);
    // scalloped feather layers & fanned primaries inside wing
    c.strokeStyle = O.ink2;
    c.lineWidth = lw * 0.72;
    c.beginPath();
    for (let k = 0; k < 5; k++) {
      const uu = 0.06 - k * 0.095;
      f.C((t) => [uu - t * 0.075, -0.44 + Math.sin(t * PI) * 0.045], 10);
    }
    // dark-tipped fanned primary feathers curving back toward tail
    for (let k = 0; k < 6; k++) {
      const uu = -0.18 - k * 0.048,
        vv = -0.38 - k * 0.008;
      f.L(uu, vv, uu - 0.095, vv - 0.022 + k * 0.006);
    }
    c.stroke();

    // expressive bright eye with glint highlight & orbital ring
    const [ex, ey] = T(0.325, -0.93);
    if (ok(ex, ey, DU * 0.04)) {
      c.strokeStyle = O.ink2;
      c.lineWidth = lw * 0.55;
      c.beginPath();
      c.arc(ex, ey, DU * 0.032, 0, TAU);
      c.stroke();
      c.fillStyle = ink;
      c.beginPath();
      c.arc(ex, ey, DU * 0.021, 0, TAU);
      c.fill();
      if (paper) {
        c.fillStyle = paper;
        c.beginPath();
        c.arc(ex + DU * 0.006, ey - DU * 0.006, DU * 0.007, 0, TAU);
        c.fill();
      }
    }

    // the herd: EXACTLY 100 duck-sized horses, sorted back-to-front with crisp paper halo outlines!
    const hg = sm(a * 1.6 - 0.2),
      hs0 = U * 0.132;
    const herd = [];
    for (let k = 0; k < 100; k++) {
      const dep = R(k, 611);
      herd.push({
        k,
        dep,
        x: X - U * 0.04 + R(k, 612) * U * 1.5 + (1 - hg) * U * 0.8,
        y: gy - U * 0.34 + dep * U * 0.4,
      });
    }
    herd.sort((A, B) => A.y - B.y);
    // subtle dust puffs kicked up behind/under the galloping herd
    c.save();
    c.strokeStyle = O.ink2;
    c.globalAlpha = ga * hg * 0.32;
    c.lineWidth = Math.max(0.45, 0.65 * sc);
    c.beginPath();
    for (let k = 0; k < 18; k++) {
      const px = X + U * 0.02 + R(k, 631) * U * 1.48,
        py = gy - U * 0.02 - R(k, 632) * U * 0.09,
        pr = U * (0.025 + R(k, 633) * 0.032);
      ell(c, px, py, pr, pr * 0.42, ok, PI * 0.9, TAU * 0.98, 0, 10);
    }
    c.stroke();
    c.restore();

    // draw every miniature horse individually with crisp paper-outline separation so zero ink blotches!
    c.save();
    c.globalAlpha = ga * hg;
    c.lineJoin = 'round';
    c.lineWidth = Math.max(0.95, 1.35 * sc);
    for (const h of herd) {
      const s = hs0 * (0.62 + 0.5 * h.dep),
        stride = Math.sin(p * 9.5 + h.k * 1.7),
        bob = Math.abs(stride) * s * 0.12;
      if (!ok(h.x, h.y - s * 0.5, s * 0.7)) continue;
      const shape = stride > 0 ? HORSE_A : HORSE_B;
      const pts = shape.map(([u, v]) => [h.x + (1 - u) * s - s * 0.5, h.y - s * 0.95 + v * s - bob]);
      const HP = new Path2D();
      HP.moveTo(pts[0][0], pts[0][1]);
      for (let m = 1; m < pts.length; m++) HP.lineTo(pts[m][0], pts[m][1]);
      HP.closePath();
      if (paper) {
        c.strokeStyle = paper;
        c.stroke(HP);
      }
      c.fillStyle = ink;
      c.fill(HP);
    }
    c.restore();

    // witty '?' lifted cleanly into open air between duck's face and the herd (zero collision with bill!)
    const qg = sm(a * 2 - 0.8),
      fs = U * 0.52,
      qx = X + U * 0.24,
      qy = gy - U * 0.98 + Math.sin(p * 2) * U * 0.035;
    if (qg > 0.02 && ok(qx, qy - fs * 0.3, fs * 0.5)) {
      c.save();
      c.globalAlpha = ga * qg;
      c.font = `italic bold ${fs}px ${O.C.meta || 'Georgia'}`;
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      if (paper) {
        c.strokeStyle = paper;
        c.lineWidth = Math.max(2.6, 3.6 * sc);
        c.strokeText('?', qx, qy);
      }
      c.fillStyle = acc;
      c.fillText('?', qx, qy);
      c.textAlign = 'left';
      c.restore();
    }
    // subtle comparative bracket ticks under '1' and '100'
    c.save();
    c.strokeStyle = O.ink2;
    c.globalAlpha = ga * 0.45;
    c.lineWidth = lw * 0.65;
    c.beginPath();
    seg(c, dx - U * 0.22, gy + U * 0.08, dx + U * 0.24, gy + U * 0.08, ok, 0, 4);
    seg(c, X - U * 0.02, gy + U * 0.08, X + U * 1.44, gy + U * 0.08, ok, 0, 6);
    c.stroke();
    c.restore();
    txt(c, O, '1', dx, gy + U * 0.25, Math.max(10, U * 0.14), ink, 'center', 0);
    txt(c, O, '100', X + U * 0.71, gy + U * 0.25, Math.max(10, U * 0.14), ink, 'center', 0);
    c.restore();
    done(c);
  }

  /* the Proust questionnaire: a confession album, printed prompts, answers in a young hand */

  /* Aron's 36 questions: three sets of twelve, then four minutes of looking */

  /* ---------------- register ---------------- */
  K.register('hallelujahword', { id: 'hallel', label: 'Hallelu-Yah', draw: hallel });

  K.register('chutzpah', { id: 'honi', label: "Honi's circle", draw: honi });

  K.register('tetragrammaton', { id: 'letters', label: 'Four letters', draw: letters });

  K.register('gettinglost', { id: 'circles', label: 'Under cloud', draw: circles });

  K.register('moshpits', { id: 'circle', label: 'Circle pit', draw: circlepit });

  K.register('conversationstarters', { id: 'duck', label: 'Duck or horses', draw: duck });

})();
