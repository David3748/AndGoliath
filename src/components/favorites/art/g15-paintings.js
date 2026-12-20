import * as K from '../pen.js';

/* Group 15: three paintings and two stage works, each engraved after the real thing.
   northcape    - moonlight (Balke's composition: veiled moon in a ring of cloud, the flat-topped cape, islet and ship, rowing boat on the glitter path) / deck (the cape as seen once from a ship's deck, 1832)
   sierranevada - among (Bierstadt's composition: granite wall and fall, valley glow, central fall, snow peaks, mirror lake, deer line, ducks, conifers) / unveiling (drapes parting on the gilt frame)
   temple       - cathedral (Colman's composition: bursting nave pier, red horizon with the falling stone cross, light burst with the true cross, lit chapel window, cowering crowd) / crosses (the two crosses)
   allmysons    - wyndhams (Versweyveld's 2025 Wyndham's set: scuffed brown wall, great round aperture as sun/moon/eye, narrow lit doorway, Larry's apple tree felled across the stage) / heads (a cracked V-1710 cylinder head, the crate with 21 tally marks, a P-40 trailing smoke)
   lesmis       - barricade (street junk heaped into the barricade on Napier's revolve, red flag, 1832 street) / candlesticks (the bishop's silver candlesticks, a broken shackle, the yellow paper 24601) */
(() => {
  const { PI, TAU, R, cl, sm, trace } = K,
    MA = Math,
    { sin, cos, atan2, hypot, abs, min, max, floor, ceil, round, sqrt, exp, sign } = MA;

  /* ---------------- shared helpers ---------------- */
  const seg = (c, x1, y1, x2, y2, ok, r, st = 5) => {
    const n = max(1, ceil(hypot(x2 - x1, y2 - y1) / st));
    let pen = 0,
      lx = 0,
      ly = 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        x = x1 + (x2 - x1) * t,
        y = y1 + (y2 - y1) * t;
      if (ok(x, y, r)) {
        if (!pen) c.moveTo(x, y);
        pen = 1;
        lx = x;
        ly = y;
      } else {
        if (pen) c.lineTo(lx, ly);
        pen = 0;
      }
    }
    if (pen) c.lineTo(lx, ly);
  };
  const LW = (O, k = 1) => max(0.45, 0.7 * O.sc * k);
  const HS = (O) => max(2.4, 3.1 * O.sc);
  const lin = (P, u) => {
    if (u <= P[0][0]) return P[0][1];
    for (let i = 1; i < P.length; i++)
      if (u <= P[i][0]) {
        const a = P[i - 1],
          b = P[i];
        return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0] || 1);
      }
    return P[P.length - 1][1];
  };
  const pip = (P, x, y) => {
    let r = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const xi = P[i][0],
        yi = P[i][1],
        xj = P[j][0],
        yj = P[j][1];
      if (yi > y != yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r;
    }
    return r;
  };
  const pth = (P, close = 1) => {
    const q = new Path2D();
    P.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)));
    if (close) q.closePath();
    return q;
  };
  const outline = (c, P, ok, close = 1, st = 4) => {
    const n = P.length;
    for (let i = 0; i < (close ? n : n - 1); i++) {
      const A = P[i],
        B = P[(i + 1) % n];
      seg(c, A[0], A[1], B[0], B[1], ok, 0, st);
    }
  };
  const bbox = (P) => {
    let a = 1e9,
      b = 1e9,
      d = -1e9,
      e = -1e9;
    for (const [x, y] of P) {
      if (x < a) a = x;
      if (y < b) b = y;
      if (x > d) d = x;
      if (y > e) e = y;
    }
    return [a, b, d, e];
  };
  // hatch lines y=b+k*(x-x0) clipped to ins and ok, into the current path
  function hatch(c, ins, x0, y0, x1, y1, gap, k, ok, st = 4) {
    const span = abs(k) * (x1 - x0),
      b0 = y0 - (k > 0 ? span : 0),
      b1 = y1 + (k < 0 ? span : 0);
    for (let b = b0; b <= b1; b += gap) {
      let pen = 0,
        lx = 0,
        ly = 0,
        xa = x0,
        xb = x1;
      if (k) {
        const ta = x0 + (y0 - b) / k,
          tb = x0 + (y1 - b) / k;
        xa = max(x0, min(ta, tb));
        xb = min(x1, max(ta, tb));
      } else if (b < y0 || b > y1) continue;
      xa = x0 + ceil((xa - x0) / st) * st;
      for (let x = xa; x <= xb + 0.1; x += st) {
        const y = b + k * (x - x0),
          v = ins(x, y) && ok(x, y, 0);
        if (v) {
          if (!pen) c.moveTo(x, y);
          pen = 1;
          lx = x;
          ly = y;
        } else {
          if (pen) c.lineTo(lx, ly);
          pen = 0;
        }
      }
      if (pen) c.lineTo(lx, ly);
    }
  }
  // vertical hatch
  function vhatch(c, ins, x0, y0, x1, y1, gap, ok, st = 4) {
    for (let x = x0; x <= x1; x += gap) {
      let pen = 0,
        ly = 0;
      for (let y = y0; y <= y1 + 0.1; y += st) {
        const v = ins(x, y) && ok(x, y, 0);
        if (v) {
          if (!pen) c.moveTo(x, y);
          pen = 1;
          ly = y;
        } else {
          if (pen) c.lineTo(x, ly);
          pen = 0;
        }
      }
      if (pen) c.lineTo(x, ly);
    }
  }
  // tonal engraving: 1 = rules, 2 = + diagonal, 3 = cross-hatch
  function tone(c, ins, b, lvl, g, ok, st = 4) {
    const [x0, y0, x1, y1] = b;
    if (lvl >= 1) hatch(c, ins, x0, y0, x1, y1, g * 1.15, 0, ok, st);
    if (lvl >= 2) hatch(c, ins, x0, y0, x1, y1, g * 1.5, 0.55, ok, st);
    if (lvl >= 3) hatch(c, ins, x0, y0, x1, y1, g * 1.6, -0.6, ok, st);
  }
  const polyIns = (P) => {
    const B = bbox(P);
    return (x, y) => x >= B[0] && x <= B[2] && y >= B[1] && y <= B[3] && pip(P, x, y);
  };
  const fillP = (c, P, col) => {
    if (!col) return;
    c.fillStyle = col;
    c.fill(pth(P));
  };
  // the plate: the composition fitted to the right of the title column, with a ragged, softened edge
  function frame(O, asp, k = 1, vk = -1, off = 0) {
    const { w, h, S, cy } = O;
    const tr = O.r ? O.r.x + O.r.w + S * 0.22 : 0,
      xa = max(18, min(w * 0.3, (w - 520) * 0.6), min(tr, w * 0.5)),
      xb = w - 18,
      top = max(18, cy - S * 1.02),
      bot = min(h - 18, cy + S * 1.08);
    let W = (xb - xa) * k,
      H = W / asp;
    if (H > (bot - top) * 1.1 * k) {
      H = (bot - top) * 1.1 * k;
      W = H * asp;
    }
    const x0 = xb - W - (xb - xa - W) * 0.35,
      y0 = vk < 0 ? (top + bot) / 2 - H / 2 : cy + S * off - vk * H,
      vx = x0 + W / 2,
      vy = y0 + H / 2;
    // a softened, wavering vignette edge, roughened a little per cell like a worn plate
    const inV = (x, y) => {
      const u = (x - vx) / (W / 2),
        v = (y - vy) / (H / 2),
        u2 = u * u,
        v2 = v * v,
        e = u2 * u2 + v2 * v2;
      if (e < 0.55) return true;
      if (e > 1.6) return false;
      const q =
        0.11 * sin(x * 0.021 + y * 0.013 + 1.1) +
        0.07 * sin(y * 0.029 - x * 0.017 + 2.3) +
        0.04 * sin(x * 0.07 + y * 0.05);
      return e < 1 + q;
    };
    const clip = (c) => {
      c.beginPath();
      for (let i = 0; i <= 96; i++) {
        const t = (i / 96) * TAU,
          ct = cos(t),
          st = sin(t),
          k = 1.27;
        c.lineTo(
          vx + ((sign(ct) * sqrt(abs(ct)) * W) / 2) * sqrt(k),
          vy + ((sign(st) * sqrt(abs(st)) * H) / 2) * sqrt(k),
        );
      }
      c.clip();
    };
    return { x0, y0, W, H, X: (u) => x0 + u * W, Y: (v) => y0 + v * H, inV, clip, xa, xb, top, bot };
  }
  // cached pen-lift test on a 3px grid: one evaluation per cell per frame
  function mkOK(F, ok, O) {
    const x0 = floor(F.x0 - F.W * 0.1),
      y0 = floor(F.y0 - F.H * 0.1),
      gw = ceil((F.W * 1.2) / 4) + 2,
      gh = ceil((F.H * 1.2) / 4) + 2,
      G = new Uint8Array(gw * gh);
    return (x, y, r) => {
      if (r > 0) return F.inV(x, y) && ok(x, y, r);
      const i = ((x - x0) / 4) | 0,
        j = ((y - y0) / 4) | 0;
      if (i < 0 || j < 0 || i >= gw || j >= gh) return F.inV(x, y) && ok(x, y, 0);
      const k = j * gw + i;
      let v = G[k];
      if (!v) {
        v = G[k] = F.inV(x, y) && ok(x, y, 0) ? 2 : 1;
      }
      return v == 2;
    };
  }
  const sub = (F, u0, v0, u1, v1) => {
    const x0 = F.X(u0),
      y0 = F.Y(v0),
      W = F.X(u1) - x0,
      H = F.Y(v1) - y0;
    return { x0, y0, W, H, X: (u) => x0 + u * W, Y: (v) => y0 + v * H, inV: F.inV };
  };
  // per-pixel-column lookup of a profile v(u)
  const colLUT = (F, P) => {
    const a = floor(F.X(-0.05)),
      n = ceil(F.W * 1.1) + 2,
      T = new Float32Array(n);
    for (let i = 0; i < n; i++) T[i] = lin(P, (a + i - F.x0) / F.W);
    return (u) => {
      const i = (F.x0 + u * F.W - a) | 0;
      return T[i < 0 ? 0 : i >= n ? n - 1 : i];
    };
  };
  const HH = (x, y) => (((((x | 0) * 73856093) ^ ((y | 0) * 19349663)) >>> 0) % 1009) / 1009;
  const M = (F, P) => P.map(([u, v]) => [F.X(u), F.Y(v)]);
  // little figures and props
  function rowboat(c, x, y, s, an, ink, ok, stand = 1) {
    if (!ok(x, y - s * 0.6, s * 1.2)) return;
    c.save();
    c.translate(x, y);
    c.rotate(an);
    c.fillStyle = ink;
    c.strokeStyle = ink;
    c.beginPath();
    c.moveTo(-s, -s * 0.12);
    c.quadraticCurveTo(-s * 0.1, s * 0.28, s * 1.05, -s * 0.18);
    c.lineTo(s * 1, -s * 0.02);
    c.quadraticCurveTo(-s * 0.1, s * 0.36, -s * 0.95, 0);
    c.closePath();
    c.fill();
    const fig = (fx, hh) => {
      c.beginPath();
      c.moveTo(fx - s * 0.07, -s * 0.08);
      c.lineTo(fx - s * 0.05, -hh * 0.75);
      c.lineTo(fx + s * 0.05, -hh * 0.75);
      c.lineTo(fx + s * 0.07, -s * 0.08);
      c.fill();
      c.beginPath();
      c.arc(fx, -hh * 0.85, s * 0.065, 0, TAU);
      c.fill();
    };
    fig(-s * 0.45, s * 0.48);
    fig(s * 0.05, s * 0.42);
    if (stand) {
      fig(s * 0.6, s * 0.78);
      c.lineWidth = max(0.6, s * 0.03);
      c.beginPath();
      c.moveTo(s * 0.62, -s * 0.6);
      c.lineTo(s * 0.2, s * 0.5);
      c.stroke();
    }
    c.lineWidth = max(0.6, s * 0.035);
    c.beginPath();
    c.moveTo(-s * 0.35, -s * 0.3);
    c.lineTo(-s * 1.25, s * 0.18);
    c.moveTo(s * 0.1, -s * 0.25);
    c.lineTo(s * 0.9, s * 0.22);
    c.stroke();
    c.restore();
  }
  function sailship(c, x, y, s, ink, ok) {
    if (s < 1 || !ok(x, y - s, s * 1.2)) return;
    c.save();
    c.translate(x, y);
    c.fillStyle = ink;
    c.strokeStyle = ink;
    c.lineWidth = max(0.6, s * 0.04);
    c.beginPath();
    c.moveTo(-s * 0.75, -s * 0.12);
    c.lineTo(s * 0.8, -s * 0.14);
    c.lineTo(s * 0.62, s * 0.05);
    c.lineTo(-s * 0.6, s * 0.05);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(-s * 0.25, -s * 0.1);
    c.lineTo(-s * 0.25, -s * 1.3);
    c.moveTo(s * 0.25, -s * 0.1);
    c.lineTo(s * 0.25, -s * 1.1);
    c.moveTo(-s * 0.75, -s * 0.12);
    c.lineTo(-s * 0.25, -s * 1.25);
    c.lineTo(s * 0.25, -s * 1.05);
    c.lineTo(s * 0.95, -s * 0.3);
    c.stroke();
    for (const [mx, t, b, wd] of [
      [-0.25, 1.15, 0.3, 0.26],
      [0.25, 0.98, 0.32, 0.22],
    ]) {
      c.beginPath();
      c.moveTo(s * (mx - wd), -s * t);
      c.lineTo(s * (mx + wd), -s * t);
      c.lineTo(s * (mx + wd * 1.15), -s * b);
      c.lineTo(s * (mx - wd * 1.15), -s * b);
      c.closePath();
      c.fill();
    }
    c.restore();
  }
  function moon(c, O, x, y, r, ok, a, veil = 0) {
    if (!ok(x, y, r) || a < 0.02) return;
    const { ink, acc } = O;
    c.globalAlpha = a;
    c.fillStyle = acc;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
    if (veil) {
      c.fillStyle = O.paper;
      c.beginPath();
      c.arc(x + r * 0.55, y - r * 0.35, r * 0.95, 0, TAU);
      c.fill();
    }
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 0.6);
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.stroke();
    c.strokeStyle = acc;
    c.lineWidth = LW(O, 0.5);
    c.globalAlpha = a * 0.55;
    c.beginPath();
    for (const k of [1.6, 2.2]) trace(c, 48, (t) => [x + cos(t * TAU) * r * k, y + sin(t * TAU) * r * k], ok, 0);
    c.stroke();
    c.globalAlpha = 1;
  }

  /* ================= NORTH CAPE BY MOONLIGHT (Peder Balke, 1848; 62 x 85 cm) ================= */
  const CAPE_TOP = [
    [0.318, 0.523],
    [0.33, 0.516],
    [0.36, 0.513],
    [0.42, 0.512],
    [0.455, 0.518],
    [0.475, 0.53],
    [0.49, 0.545],
    [0.505, 0.538],
    [0.52, 0.524],
    [0.55, 0.514],
    [0.62, 0.511],
    [0.7, 0.513],
    [0.725, 0.52],
    [0.75, 0.526],
    [0.77, 0.538],
    [0.795, 0.548],
    [0.83, 0.55],
    [0.86, 0.535],
    [0.885, 0.522],
    [0.92, 0.515],
    [0.96, 0.506],
    [1.03, 0.505],
  ];
  const ISLET = [
    [0.575, 0.678],
    [0.582, 0.652],
    [0.595, 0.636],
    [0.62, 0.628],
    [0.655, 0.626],
    [0.68, 0.636],
    [0.7, 0.646],
    [0.75, 0.65],
    [0.8, 0.646],
    [0.85, 0.632],
    [0.885, 0.62],
    [0.915, 0.616],
    [0.945, 0.624],
    [0.97, 0.635],
    [1.03, 0.636],
    [1.03, 0.69],
    [0.575, 0.69],
  ];
  function balke(c, O, F, OK, A, dp, full = 1) {
    const { ink, acc, paper, sc, p } = O,
      lw = LW(O),
      g = HS(O),
      { X, Y, W, H } = F;
    const hz = Y(0.676),
      x0 = F.X(-0.02),
      x1 = F.X(1.02),
      y0 = F.Y(-0.02);
    c.lineCap = 'round';
    // --- sky: a ring of bright cloud opening around the moon; heavy cloud cross-hatched toward the corners
    const bx = X(0.5) + dp * W * 0.01,
      by = Y(0.215),
      brx = W * 0.2 * (0.55 + 0.45 * A),
      bry = H * 0.12 * (0.55 + 0.45 * A);
    const RT = new Float32Array(129);
    for (let i = 0; i < 129; i++) {
      const an = (i / 128) * TAU - PI,
        r = 1 + 0.16 * sin(an * 5 + 1.3 + dp * 0.4) + 0.08 * sin(an * 11 + 0.5);
      RT[i] = r * r;
    }
    const ring = (x, y) => {
      const dx = (x - bx) / brx,
        dy = (y - by) / bry,
        d = dx * dx + dy * dy;
      if (d > 9) return d;
      return d - RT[(((atan2(dy, dx) + PI) / TAU) * 128) | 0];
    };
    const haze = (x, y) => {
      const v = (y - F.y0) / H,
        u = (x - F.x0) / W,
        hw = 0.17 + (v - 0.3) * 0.45 + (HH(x >> 2, y >> 2) - 0.5) * 0.09;
      return v > 0.3 && abs(u - 0.5) < hw;
    };
    const dark = (x, y) => {
      const u = (x - F.x0) / W,
        v = (y - F.y0) / H;
      return min(1, abs(u - 0.5) * 1.6 + (v < 0.12 ? 0.5 : 0) + max(0, 0.16 - v) * 2);
    };
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    hatch(c, (x, y) => !haze(x, y) && ring(x, y) > 0.25, x0, y0, x1, hz - 1, g * 1.3, 0, OK, 7);
    c.stroke();
    c.globalAlpha = 0.4;
    c.beginPath();
    hatch(c, (x, y) => haze(x, y) && ring(x, y) > 0.25, x0, y0, x1, hz - 1, g * 2, 0, OK, 7);
    c.stroke();
    c.globalAlpha = 1;
    c.beginPath();
    hatch(
      c,
      (x, y) => dark(x, y) > 0.45 && !haze(x, y) && ring(x, y) > 1.6,
      x0,
      y0,
      x1,
      hz - H * 0.1,
      g * 1.6,
      0.5,
      OK,
      6,
    );
    hatch(
      c,
      (x, y) => dark(x, y) > 0.7 && !haze(x, y) && ring(x, y) > 2.5,
      x0,
      y0,
      x1,
      hz - H * 0.16,
      g * 1.8,
      -0.55,
      OK,
      6,
    );
    c.stroke();
    // scalloped cumulus lips around the break and a few billows under it
    c.lineWidth = lw;
    c.beginPath();
    const N = 34;
    for (let k = 0; k < N; k++) {
      const an = (k / N) * TAU,
        r = 1 + 0.16 * sin(an * 5 + 1.3 + dp * 0.4) + 0.08 * sin(an * 11 + 0.5),
        ex = bx + cos(an) * brx * r,
        ey = by + sin(an) * bry * r,
        rr = W * (0.012 + 0.01 * R(k, 801)) * (0.6 + 0.4 * A);
      trace(
        c,
        10,
        (t) => {
          const a2 = an + PI + (t - 0.5) * 2.4;
          return [ex + cos(a2) * rr, ey + sin(a2) * rr * 0.8];
        },
        OK,
        0,
      );
    }
    for (let k = 0; k < 9; k++) {
      const ex = X(0.32 + k * 0.045 + R(k, 802) * 0.02),
        ey = Y(0.33 + R(k, 803) * 0.04),
        rr = W * (0.012 + 0.012 * R(k, 804)) * A;
      if (rr < 1) continue;
      trace(
        c,
        12,
        (t) => {
          const a2 = PI + t * PI;
          return [ex + cos(a2) * rr, ey + sin(a2) * rr * 0.7];
        },
        OK,
        0,
      );
    }
    c.stroke();
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.8;
    c.globalAlpha = 0.8 * A;
    c.beginPath();
    for (let k = 0; k < N; k += 2) {
      const an = (k / N) * TAU;
      if (sin(an) < -0.2) continue;
      const r = (1 + 0.16 * sin(an * 5 + 1.3 + dp * 0.4) + 0.08 * sin(an * 11 + 0.5)) * 0.92,
        ex = bx + cos(an) * brx * r,
        ey = by + sin(an) * bry * r;
      trace(
        c,
        8,
        (t) => {
          const a2 = an + PI + (t - 0.5) * 1.8;
          return [ex + cos(a2) * W * 0.01, ey + sin(a2) * W * 0.008];
        },
        OK,
        0,
      );
    }
    c.stroke();
    // shafts of moonlight falling to the sea
    c.globalAlpha = 0.32 * A;
    c.beginPath();
    for (let k = 0; k < 9; k++) {
      const u = 0.36 + k * 0.035,
        ub = 0.2 + k * 0.075;
      seg(c, X(u), Y(0.33), X(ub + (u - 0.5) * 0.1), hz - 2, OK, 0, 5);
    }
    c.stroke();
    c.globalAlpha = 1;
    moon(c, O, X(0.452) - dp * W * 0.01, Y(0.108) + (1 - A) * H * 0.06, max(2.5, W * 0.014), OK, sm(A * 1.4), 1);
    // --- far sails on the horizon at left
    c.fillStyle = ink;
    for (const [u, s] of [
      [0.08, 0.012],
      [0.1, 0.009],
    ]) {
      const x = X(u),
        y = hz - 1,
        k = W * s;
      if (OK(x, y - k, k)) {
        c.beginPath();
        c.moveTo(x - k * 0.5, y);
        c.lineTo(x + k * 0.6, y);
        c.lineTo(x + k * 0.1, y - k * 1.6);
        c.closePath();
        c.fill();
      }
    }
    // --- the cape: a long flat-topped plateau, sheer at its left end, rising out of the sea as the entry arrives
    const capeTop = (u) => hz - (hz - Y(lin(CAPE_TOP, u))) * A;
    if (A > 0.02) {
      const CP = [[X(0.322), hz], ...CAPE_TOP.map(([u]) => [X(u), capeTop(u)]), [X(1.03), hz]];
      fillP(c, CP, paper);
      const xl = X(0.318),
        inC = (x, y) => {
          const u = (x - F.x0) / W;
          return u > 0.318 && y > capeTop(u) && y < hz;
        };
      const snow = (x, y) => {
        const u = (x - F.x0) / W,
          d = y - capeTop(u);
        return d < H * 0.018 * (0.5 + 0.5 * sin(u * 90)) && sin(u * 47 + 1) > -0.2;
      };
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      hatch(
        c,
        (x, y) => inC(x, y) && !snow(x, y) && (y < Y(0.64) || HH(x, y) < (hz - y) / (hz - Y(0.64))),
        xl,
        Y(0.48),
        x1,
        hz,
        g * 0.72,
        0,
        OK,
        4,
      );
      c.stroke();
      c.beginPath();
      for (let k = 0; k < 70; k++) {
        const u = 0.325 + R(k, 811) * 0.69,
          yt = capeTop(u) + H * (0.012 + R(k, 812) * 0.03),
          l = H * (0.03 + R(k, 813) * 0.08),
          x = X(u);
        seg(c, x, yt, x + W * 0.002, min(Y(0.645), yt + l), OK, 0, 3);
      }
      hatch(c, (x, y) => inC(x, y) && x < X(0.345), xl, Y(0.48), X(0.35), hz, g * 1.1, -2.4, OK, 3);
      c.stroke();
      c.lineWidth = max(0.8, 1.05 * sc);
      c.beginPath();
      seg(c, X(0.322), hz - 1, xl, capeTop(0.318), OK, 0, 3);
      trace(
        c,
        160,
        (t) => {
          const u = 0.318 + t * 0.712;
          return [X(u), capeTop(u)];
        },
        OK,
        0,
      );
      c.stroke();
      c.strokeStyle = acc;
      c.lineWidth = lw;
      c.globalAlpha = 0.85;
      c.beginPath();
      for (let k = 0; k < 14; k++) {
        const u = 0.33 + k * 0.05 + R(k, 814) * 0.02;
        trace(
          c,
          6,
          (t) => {
            const uu = u + t * 0.02;
            return [X(uu), capeTop(uu) + 1.3 * sc];
          },
          OK,
          0,
        );
      }
      c.stroke();
      c.globalAlpha = 1;
    }
    // --- islet and the two-masted ship
    if (full) {
      const IP = M(F, ISLET).map(([x, y]) => [x, hz - (hz - y) * sm(A * 1.3)]);
      fillP(c, IP, paper);
      const insI = polyIns(IP);
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      tone(c, insI, bbox(IP), 3, g * 0.75, OK, 3);
      outline(c, IP.slice(0, -2), OK, 0, 3);
      c.stroke();
      sailship(c, X(0.815) - dp * W * 0.004, Y(0.672), W * 0.045 * sm(A * 1.2), ink, OK);
    }
    // --- sea: perspective ripples; a band of glitter at the horizon and a path down to us
    const SE = new Path2D(),
      GL = new Path2D(),
      bot = F.Y(1.02),
      n = max(10, round((bot - hz) / (g * 1.15)));
    const gpath = (u, v) =>
      (v < 0.705 && u > 0.2 && u < 0.58) || abs(u - 0.46 - sin(v * 40 + p * 2) * 0.005) < 0.022 + (v - 0.7) * 0.18;
    for (let k = 1; k <= n; k++) {
      const f = k / n,
        y = hz + (bot - hz) * f ** 1.45,
        v = (y - F.y0) / H,
        amp = (0.4 + f * 2.2) * sc,
        wl = W * (0.012 + f * 0.03);
      let pen = 0;
      for (let x = x0; x <= x1; x += 9) {
        const yy = y + amp * sin(x / wl + p * 2 + k * 1.9),
          u = (x - F.x0) / W,
          gl = gpath(u, v),
          isl = full && u > 0.575 && v < 0.735;
        if (!gl && !isl && OK(x, yy, 0)) {
          pen ? SE.lineTo(x, yy) : SE.moveTo(x, yy);
          pen = 1;
        } else pen = 0;
        if (gl && HH(x, k) < 0.6 * A && OK(x, yy, 0) && OK(x + g * 2, yy, 0)) {
          GL.moveTo(x, yy);
          GL.lineTo(x + g * (1 + HH(k, x) * 2.4) * (1 + f), yy);
        }
      }
      if (full && v < 0.74) {
        pen = 0;
        for (let x = X(0.575); x <= x1; x += 5) {
          const yy = y + g * 0.4;
          if (OK(x, yy, 0)) {
            pen ? SE.lineTo(x, yy) : SE.moveTo(x, yy);
            pen = 1;
          } else pen = 0;
        }
      }
      if (f > 0.55) {
        pen = 0;
        for (let x = x0; x <= x1; x += 9) {
          const yy = y + g * 0.5 + amp * sin(x / wl + p * 2 + k),
            u = (x - F.x0) / W;
          if (!gpath(u, v) && OK(x, yy, 0)) {
            pen ? SE.lineTo(x, yy) : SE.moveTo(x, yy);
            pen = 1;
          } else pen = 0;
        }
      }
    }
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.stroke(SE);
    c.strokeStyle = acc;
    c.lineWidth = max(0.7, 1.1 * sc);
    c.globalAlpha = sm(A * 1.5);
    c.stroke(GL);
    c.globalAlpha = 1;
    // --- the rowing boat with three men, one standing, on the glitter; a lone sculler far left
    if (full && A > 0.3) {
      rowboat(
        c,
        X(0.465) - dp * W * 0.03,
        Y(0.765),
        W * 0.042 * sm((A - 0.3) * 1.6),
        sin(p * 2.2) * 0.05,
        ink,
        OK,
        1,
      );
      const sx = X(0.035) - dp * W * 0.05;
      if (OK(sx, Y(0.77), W * 0.02)) {
        c.fillStyle = ink;
        c.beginPath();
        c.ellipse(sx, Y(0.775), W * 0.014, H * 0.008, 0, 0, TAU);
        c.fill();
        c.beginPath();
        c.arc(sx, Y(0.748), W * 0.005, 0, TAU);
        c.fill();
        c.fillRect(sx - W * 0.004, Y(0.755), W * 0.008, H * 0.02);
      }
    }
  }
  function northMoon(c, O) {
    const { a, p, ok } = O;
    if (a < 0.01) return;
    const F = frame(O, 85 / 62, 1, 0.52, 0.42),
      OK = mkOK(F, ok, O);
    c.save();
    F.clip(c);
    balke(c, O, F, OK, sm(a * 1.4), p - O.i, 1);
    c.restore();
  }
  function northDeck(c, O) {
    const { a, p, ok, ink, acc, paper, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      A = sm(a * 1.4),
      F = frame(O, 1.45),
      OK = (x, y, r) => F.inV(x, y) && ok(x, y, r),
      lw = LW(O),
      g = HS(O),
      { X, Y, W, H } = F;
    // the view, smaller and further off, seen past the ship's rigging
    c.save();
    F.clip(c);
    const V = sub(F, -0.12, 0.02, 0.92, 0.86);
    balke(c, O, V, OK, A, dp, 0);
    // bulwark rail across the bottom, rising and rolling gently: cap rail, one plank seam, stanchions
    const roll = sin(p * 1.6) * 0.012,
      rl = (u) => Y(0.78 + (u - 0.5) * roll * 2) + (1 - A) * H * 0.25;
    const RP = [
      [X(-0.02), rl(-0.02)],
      [X(1.02), rl(1.02)],
      [X(1.02), rl(1.02) + H * 0.1],
      [X(-0.02), rl(-0.02) + H * 0.1],
    ];
    fillP(c, RP, paper);
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    for (const dy of [0.022, 0.075])
      trace(
        c,
        90,
        (t) => {
          const u = -0.02 + t * 1.04;
          return [X(u), rl(u) + H * dy];
        },
        OK,
        0,
      );
    const inB = (x, y) => {
      const u = (x - F.x0) / W;
      return y > rl(u) + H * 0.026 && y < rl(u) + H * 0.1;
    };
    hatch(c, inB, X(-0.02), Y(0.7), X(1.02), Y(1), g * 0.8, 0, OK, 4);
    hatch(c, inB, X(-0.02), Y(0.7), X(1.02), Y(1), g * 1.3, -0.5, OK, 4);
    for (let k = 0; k < 8; k++) {
      const u = 0.06 + k * 0.13;
      seg(c, X(u), rl(u) + H * 0.022, X(u), rl(u) + H * 0.1, OK, 0, 4);
    }
    c.stroke();
    c.lineWidth = max(1.2, 2 * sc);
    c.beginPath();
    trace(
      c,
      90,
      (t) => {
        const u = -0.02 + t * 1.04;
        return [X(u), rl(u)];
      },
      OK,
      0,
    );
    c.stroke();
    // the mast at right with its shrouds and ratlines, a block and a coil of rope on the rail
    const mx = X(0.94) - dp * W * 0.01,
      mt = Y(-0.05);
    c.lineWidth = max(1.2, 2.2 * sc);
    c.beginPath();
    seg(c, mx, rl(0.94), mx, mt, OK, 0, 4);
    c.stroke();
    c.lineWidth = lw;
    c.beginPath();
    seg(c, mx - W * 0.012, rl(0.94), mx - W * 0.012, mt, OK, 0, 4);
    const sh = [0.62, 0.7, 0.78];
    for (const u of sh) {
      seg(c, X(u), rl(u) - H * 0.05, mx, Y(0.02), OK, 0, 4);
      seg(c, X(u), rl(u) - H * 0.025, X(u), rl(u), OK, 0, 3);
    }
    seg(c, mx - W * 0.16, Y(0.06), mx + W * 0.06, Y(0.075), OK, 0, 4);
    seg(c, mx - W * 0.16, Y(0.06) + 2 * sc, mx + W * 0.06, Y(0.075) + 2 * sc, OK, 0, 4);
    for (let k = 1; k < 10; k++) {
      const t = k / 10,
        y = Y(0.02) + (rl(0.7) - Y(0.02)) * t;
      seg(
        c,
        mx + (X(0.62) - mx) * t,
        y + (rl(0.62) - rl(0.7)) * t,
        mx + (X(0.78) - mx) * t,
        y + (rl(0.78) - rl(0.7)) * t,
        OK,
        0,
        4,
      );
    }
    c.stroke();
    c.fillStyle = paper || ink;
    c.beginPath();
    for (const u of sh)
      for (const dy of [0.05, 0.025]) {
        const x = X(u),
          y = rl(u) - H * dy,
          r = W * 0.008;
        if (OK(x, y, r)) {
          c.moveTo(x + r, y);
          c.arc(x, y, r, 0, TAU);
        }
      }
    c.fill();
    c.stroke();
    const cx = X(0.2),
      cy0 = rl(0.2) - H * 0.02;
    c.beginPath();
    for (let k = 0; k < 4; k++)
      trace(
        c,
        30,
        (t) => [cx + cos(t * TAU) * W * (0.035 - k * 0.006), cy0 + sin(t * TAU) * H * (0.012 - k * 0.002)],
        OK,
        0,
      );
    c.stroke();
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.9;
    c.globalAlpha = A;
    c.beginPath();
    trace(
      c,
      90,
      (t) => {
        const u = -0.02 + t * 1.04;
        return [X(u), rl(u) + 1.5 * sc];
      },
      OK,
      0,
    );
    c.stroke();
    c.globalAlpha = 1;
    c.restore();
  }
  K.register('northcape', { id: 'moonlight', label: 'Balke’s Moonlight', draw: northMoon });
  K.register('northcape', { id: 'deck', label: 'From the Deck', draw: northDeck });

  /* ================= AMONG THE SIERRA NEVADA, CALIFORNIA (Albert Bierstadt, 1868; 183 x 305 cm) ================= */
  const SN_PEAKS = [
    [-0.02, 0.5],
    [0.3, 0.46],
    [0.36, 0.43],
    [0.4, 0.4],
    [0.43, 0.37],
    [0.46, 0.33],
    [0.5, 0.3],
    [0.53, 0.27],
    [0.56, 0.24],
    [0.585, 0.2],
    [0.61, 0.17],
    [0.63, 0.155],
    [0.648, 0.142],
    [0.665, 0.16],
    [0.68, 0.18],
    [0.7, 0.21],
    [0.72, 0.235],
    [0.74, 0.25],
    [0.76, 0.24],
    [0.785, 0.27],
    [0.81, 0.25],
    [0.84, 0.27],
    [0.87, 0.24],
    [0.9, 0.215],
    [0.925, 0.198],
    [0.95, 0.22],
    [0.98, 0.25],
    [1.03, 0.27],
  ];
  const SN_MID = [
    [-0.02, 0.6],
    [0.3, 0.56],
    [0.34, 0.52],
    [0.38, 0.5],
    [0.41, 0.54],
    [0.44, 0.58],
    [0.47, 0.6],
    [0.5, 0.56],
    [0.53, 0.5],
    [0.56, 0.46],
    [0.59, 0.42],
    [0.62, 0.38],
    [0.65, 0.36],
    [0.68, 0.4],
    [0.72, 0.44],
    [0.78, 0.46],
    [1.03, 0.5],
  ];
  const SN_CLIFF = [
    [-0.03, -0.03],
    [0.27, -0.03],
    [0.268, 0.08],
    [0.262, 0.17],
    [0.272, 0.24],
    [0.29, 0.34],
    [0.305, 0.45],
    [0.318, 0.56],
    [0.335, 0.66],
    [0.355, 0.73],
    [0.37, 0.778],
    [-0.03, 0.778],
  ];
  const SN_ROCK = [
    [0.355, 0.778],
    [0.37, 0.7],
    [0.385, 0.69],
    [0.4, 0.665],
    [0.42, 0.668],
    [0.435, 0.645],
    [0.452, 0.625],
    [0.458, 0.612],
    [0.468, 0.612],
    [0.475, 0.63],
    [0.49, 0.628],
    [0.51, 0.645],
    [0.53, 0.64],
    [0.55, 0.668],
    [0.57, 0.68],
    [0.59, 0.72],
    [0.62, 0.778],
  ];
  const SN_SHORE = [
    [-0.02, 0.94],
    [0.3, 0.945],
    [0.42, 0.935],
    [0.5, 0.905],
    [0.58, 0.88],
    [0.66, 0.85],
    [0.74, 0.815],
    [0.82, 0.795],
    [0.9, 0.785],
    [1.03, 0.78],
  ];
  function deer(c, x, y, s, ink, ok, ant, face = -1) {
    if (!ok(x, y - s * 0.5, s * 0.8)) return;
    c.save();
    c.translate(x, y);
    c.scale(face, 1);
    c.fillStyle = ink;
    c.strokeStyle = ink;
    c.beginPath();
    c.ellipse(0, -s * 0.55, s * 0.42, s * 0.17, 0, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(s * 0.3, -s * 0.62);
    c.lineTo(s * 0.48, -s * 0.98);
    c.lineTo(s * 0.58, -s * 0.95);
    c.lineTo(s * 0.42, -s * 0.55);
    c.fill();
    c.beginPath();
    c.ellipse(s * 0.6, -s * 0.98, s * 0.13, s * 0.06, 0.35, 0, TAU);
    c.fill();
    c.lineWidth = max(0.6, s * 0.07);
    c.beginPath();
    for (const lx of [-0.32, -0.2, 0.22, 0.32]) {
      c.moveTo(s * lx, -s * 0.5);
      c.lineTo(s * lx + s * 0.02, 0);
    }
    if (ant) {
      c.lineWidth = max(0.5, s * 0.045);
      c.moveTo(s * 0.5, -s * 1.03);
      c.lineTo(s * 0.42, -s * 1.35);
      c.lineTo(s * 0.3, -s * 1.48);
      c.moveTo(s * 0.43, -s * 1.3);
      c.lineTo(s * 0.56, -s * 1.42);
      c.moveTo(s * 0.45, -s * 1.2);
      c.lineTo(s * 0.3, -s * 1.25);
    }
    c.stroke();
    c.restore();
  }
  function conifer(c, x, yb, h, wd, ink, ok, g, lw) {
    const P = new Path2D();
    const n = max(6, round(h / (g * 1.3)));
    for (let k = 0; k < n; k++) {
      const t = k / n,
        y = yb - h * 0.08 - t * h * 0.92,
        hw = wd * (1 - t) * 0.5 * (0.75 + 0.25 * sin(k * 2.3));
      if (ok(x - hw, y, 0) && ok(x + hw, y, 0)) {
        P.moveTo(x - hw, y + g * 1.2);
        P.lineTo(x - hw * 0.3, y);
        P.lineTo(x, y - g * 0.5);
        P.lineTo(x + hw * 0.3, y);
        P.lineTo(x + hw, y + g * 1.2);
      }
    }
    const T = new Path2D();
    let pen = 0;
    for (let y = yb; y >= yb - h; y -= 4) {
      if (ok(x, y, 0)) {
        pen ? T.lineTo(x, y) : T.moveTo(x, y);
        pen = 1;
      } else pen = 0;
    }
    c.lineWidth = lw;
    c.strokeStyle = ink;
    c.stroke(P);
    c.lineWidth = lw * 1.3;
    c.stroke(T);
  }
  function bierstadt(c, O, F, OK, A, dp, gk = 1) {
    const { ink, acc, paper, sc, p } = O,
      lw = LW(O, gk > 1.3 ? 0.85 : 1),
      g = HS(O) * gk,
      { X, Y, W, H } = F;
    c.lineCap = 'round';
    const x0 = X(-0.02),
      x1 = X(1.02),
      y0 = Y(-0.02),
      y1 = Y(1.02),
      U = (x) => (x - F.x0) / W,
      V = (y) => (y - F.y0) / H;
    const gx = X(0.445),
      gy = Y(0.42),
      glow = (x, y) => hypot((x - gx) / W, ((y - gy) / H) * 0.8) + (HH(x >> 2, y >> 2) - 0.5) * 0.05;
    const peakV = colLUT(F, SN_PEAKS),
      midV = colLUT(F, SN_MID),
      rockIn = polyIns(M(F, SN_ROCK)),
      shoreV = colLUT(F, SN_SHORE);
    const cy0 = floor(F.Y(-0.05)),
      cn = ceil(F.H * 1.1) + 2,
      CX = new Float32Array(cn),
      CLP = SN_CLIFF.slice(1, -1).map(([a, b]) => [b, a]);
    for (let i = 0; i < cn; i++) {
      const v = (cy0 + i - F.y0) / H;
      CX[i] = v > 0.778 ? -1e9 : F.X(lin(CLP, v));
    }
    const cliffIn = (x, y) => {
      const i = (y - cy0) | 0;
      return i >= 0 && i < cn && x < CX[i];
    };
    const lakeTop = 0.778;
    // --- sky: storm cloud upper left, cumulus at right, the bright glow over the valley left bare
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y);
        return v < peakV(u) && !cliffIn(x, y) && glow(x, y) > 0.2 + 0.03 * sin(u * 30);
      },
      x0,
      y0,
      x1,
      Y(0.5),
      g * 1.5,
      0,
      OK,
      6,
    );
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y);
        return v < 0.17 + 0.05 * sin(u * 14) && u < 0.5 && !cliffIn(x, y);
      },
      x0,
      y0,
      x1,
      Y(0.25),
      g * 1.5,
      0.5,
      OK,
      6,
    );
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y);
        return v < 0.11 + 0.04 * sin(u * 17 + 1) && u < 0.42 && !cliffIn(x, y);
      },
      x0,
      y0,
      x1,
      Y(0.2),
      g * 1.6,
      -0.55,
      OK,
      6,
    );
    c.stroke();
    c.lineWidth = lw;
    c.beginPath();
    for (let k = 0; k < 12; k++) {
      const u = 0.27 + k * 0.02,
        v = 0.17 + 0.05 * sin(u * 14),
        r = W * (0.012 + 0.008 * R(k, 821));
      trace(
        c,
        10,
        (t) => {
          const a2 = t * PI;
          return [X(u) + cos(a2) * r, Y(v) + sin(a2) * r * 0.7];
        },
        OK,
        0,
      );
    }
    for (let k = 0; k < 16; k++) {
      const u = 0.52 + k * 0.03 + R(k, 822) * 0.01,
        v = 0.06 + 0.12 * R(k, 823) + 0.03 * sin(k),
        r = W * (0.014 + 0.012 * R(k, 824));
      if (V(Y(v)) > peakV(u) - 0.02) continue;
      trace(
        c,
        12,
        (t) => {
          const a2 = PI + t * PI;
          return [X(u) + cos(a2) * r, Y(v) + sin(a2) * r * 0.75];
        },
        OK,
        0,
      );
    }
    c.stroke();
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.8;
    c.globalAlpha = 0.45 * A;
    c.beginPath();
    for (let k = 0; k < 11; k++) {
      const ue = 0.3 + k * 0.035;
      seg(c, X(0.36 + k * 0.004), Y(-0.02), X(ue), Y(lin(SN_MID, ue) - 0.04), OK, 0, 6);
    }
    c.stroke();
    c.globalAlpha = 1;
    // --- the snow range: crisp ridge lines, couloirs and shadow hatching on the lee slopes
    const rise = (u) => (1 - A) * 0.12 * (1 - abs(u - 0.6));
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.75;
    c.beginPath();
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y),
          pv = peakV(u) + rise(u),
          d = peakV(u + 0.004) - peakV(u - 0.004);
        return v > pv && v < midV(u) && !cliffIn(x, y) && (d < 0 ? glow(x, y) > 0.12 : HH(x >> 3, y >> 3) < 0.3);
      },
      X(0.28),
      Y(0.1),
      x1,
      Y(0.62),
      g * 1.4,
      -1.1,
      OK,
      4,
    );
    c.stroke();
    c.lineWidth = lw;
    c.beginPath();
    trace(
      c,
      220,
      (t) => {
        const u = 0.27 + t * 0.76,
          v = peakV(u) + rise(u);
        return cliffIn(X(u), Y(v)) ? null : [X(u), Y(v)];
      },
      OK,
      0,
    );
    for (let k = 0; k < 22; k++) {
      const u = 0.4 + k * 0.028,
        v = peakV(u) + rise(u),
        l = 0.04 + R(k, 825) * 0.1;
      trace(
        c,
        10,
        (t) => {
          const uu = u + sin(t * 3 + k) * 0.006 + t * 0.01,
            vv = v + t * l;
          return vv < midV(uu) ? [X(uu), Y(vv)] : null;
        },
        OK,
        0,
      );
    }
    c.stroke();
    c.strokeStyle = acc;
    c.globalAlpha = 0.7 * A;
    c.lineWidth = lw * 0.9;
    c.beginPath();
    trace(
      c,
      80,
      (t) => {
        const u = 0.56 + t * 0.18,
          v = peakV(u) + rise(u);
        return [X(u) - 1.5 * sc, Y(v) + 1.5 * sc];
      },
      OK,
      0,
    );
    c.stroke();
    c.globalAlpha = 1;
    // --- the valley walls, misted where the light pours through
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y);
        return v > midV(u) && v < lakeTop && !cliffIn(x, y) && !rockIn(x, y) && u < 0.66 && glow(x, y) > 0.09;
      },
      X(0.28),
      Y(0.3),
      X(0.7),
      Y(lakeTop),
      g * 1.2,
      0,
      OK,
      5,
    );
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y);
        return v > midV(u) && v < lakeTop && u > 0.5 && glow(x, y) > 0.16;
      },
      X(0.5),
      Y(0.3),
      x1,
      Y(lakeTop),
      g * 1.3,
      0.9,
      OK,
      5,
    );
    c.stroke();
    c.lineWidth = lw;
    c.beginPath();
    trace(
      c,
      160,
      (t) => {
        const u = 0.3 + t * 0.73,
          v = midV(u);
        return cliffIn(X(u), Y(v)) ? null : [X(u), Y(v)];
      },
      OK,
      0,
    );
    c.stroke();
    // --- the central rock band and its waterfall
    const rk = M(F, SN_ROCK),
      fall2 = (x, y) => abs(U(x) - 0.462) < 0.006 && V(y) < 0.612 + 0.17 * A;
    fillP(c, rk, paper);
    c.beginPath();
    hatch(c, (x, y) => rockIn(x, y) && !fall2(x, y), ...[X(0.37), Y(0.6), X(0.6), Y(lakeTop)], g * 0.9, 0, OK, 4);
    hatch(
      c,
      (x, y) => rockIn(x, y) && !fall2(x, y) && U(x) > 0.5,
      X(0.37),
      Y(0.6),
      X(0.6),
      Y(lakeTop),
      g * 1.4,
      -0.8,
      OK,
      4,
    );
    c.stroke();
    // --- the granite wall at left: dark, vertical-streaked, its fall dropping in two stages
    const CL = M(F, SN_CLIFF),
      fall1 = (x, y) => {
        const v = V(y),
          u = U(x);
        return (
          (v > 0.165 && v < 0.165 + 0.33 * A && abs(u - 0.222 - (v - 0.165) * 0.02) < 0.006) ||
          (v > 0.5 && v < 0.5 + 0.27 * A && abs(u - 0.236) < 0.007)
        );
      };
    fillP(c, CL, paper);
    c.beginPath();
    tone(c, (x, y) => cliffIn(x, y) && !fall1(x, y), bbox(CL), 3, g * 0.85, OK, 5);
    for (let k = 0; k < 50; k++) {
      const u = R(k, 826) * 0.3,
        v0 = 0.05 + R(k, 827) * 0.6,
        l = 0.06 + R(k, 828) * 0.18;
      if (abs(u - 0.225) < 0.015) continue;
      seg(
        c,
        X(u),
        Y(v0),
        X(u + 0.004),
        Y(min(lakeTop - 0.01, v0 + l)),
        (x, y, r) => cliffIn(x, y) && OK(x, y, r),
        0,
        4,
      );
    }
    c.stroke();
    c.lineWidth = max(0.8, 1.05 * sc);
    c.beginPath();
    outline(c, CL.slice(1, -1), OK, 0, 4);
    c.stroke();
    // falls: thin white ribbons edged in ink, with mist where they land
    c.lineWidth = lw * 0.7;
    c.beginPath();
    for (const [ua, va, vb, wd, sl] of [
      [0.222, 0.165, 0.165 + 0.33 * A, 0.006, 0.02],
      [0.236, 0.5, 0.5 + 0.27 * A, 0.007, 0],
      [0.462, 0.612, 0.612 + 0.17 * A, 0.006, 0],
    ]) {
      for (const sd of [-1, 1])
        trace(
          c,
          30,
          (t) => {
            const v = va + (vb - va) * t;
            return [X(ua + (v - va) * sl + sd * wd), Y(v)];
          },
          OK,
          0,
        );
    }
    c.stroke();
    c.strokeStyle = acc;
    c.globalAlpha = 0.6 * A;
    c.beginPath();
    for (const [ua, vb] of [
      [0.236, 0.77],
      [0.462, 0.775],
    ])
      for (let k = 0; k < 5; k++) {
        const r = W * (0.008 + k * 0.004);
        trace(
          c,
          12,
          (t) => {
            const a2 = PI + t * PI;
            return [X(ua) + cos(a2) * r * 1.4, Y(vb) + sin(a2) * r * 0.6];
          },
          OK,
          0,
        );
      }
    c.stroke();
    c.globalAlpha = 1;
    // --- lake: still water mirroring the wall and the falls
    const inLake = (x, y) => {
      const u = U(x),
        v = V(y);
      return v > lakeTop && v < shoreV(u);
    };
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.75;
    c.beginPath();
    vhatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y),
          mv = 2 * lakeTop - v;
        return (
          inLake(x, y) &&
          (u < lin(CLP, mv) || (mv > 0.62 && u > 0.38 && u < 0.6)) &&
          abs(u - 0.236) > 0.008 &&
          abs(u - 0.462) > 0.007 &&
          HH(x, y >> 2) < 0.85
        );
      },
      x0,
      Y(lakeTop),
      X(0.62),
      Y(0.96),
      g * 0.9,
      OK,
      4,
    );
    hatch(c, (x, y) => inLake(x, y) && HH(x >> 4, y) < 0.55, x0, Y(lakeTop), x1, Y(0.96), g * 2.6, 0, OK, 7);
    c.stroke();
    c.lineWidth = lw;
    c.beginPath();
    trace(
      c,
      120,
      (t) => {
        const u = t * 1.04 - 0.02;
        return [X(u), Y(min(lakeTop, shoreV(u)))];
      },
      OK,
      0,
    );
    trace(
      c,
      120,
      (t) => {
        const u = 0.4 + t * 0.63;
        return [X(u), Y(shoreV(u))];
      },
      OK,
      0,
    );
    c.stroke();
    // --- the spit of small trees at left centre
    c.fillStyle = ink;
    for (let k = 0; k < 9; k++) {
      const u = 0.232 + k * 0.0095,
        r = W * (0.006 + 0.003 * R(k, 829)),
        x = X(u) - dp * W * 0.004,
        y = Y(lakeTop - 0.012 - R(k, 830) * 0.01);
      if (OK(x, y, r)) {
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fill();
        c.fillRect(x - 0.5, y, 1, Y(lakeTop) - y);
      }
    }
    // --- right: tall conifers, a broad leafy tree, the meadow running down to the water
    const tx = -dp * W * 0.02;
    c.strokeStyle = ink;
    const meadow = (x, y) => {
      const u = U(x),
        v = V(y);
      return v > shoreV(u) && u > 0.45;
    };
    c.lineWidth = lw * 0.7;
    c.beginPath();
    for (let k = 0; k < 140; k++) {
      const u = 0.46 + R(k, 831) * 0.57,
        v = shoreV(u) + 0.012 + R(k, 832) * (1.02 - shoreV(u)),
        x = X(u) + tx,
        y = Y(v),
        l = g * (1.2 + R(k, 833) * 1.8);
      if (!OK(x, y, 0)) continue;
      c.moveTo(x - l * 0.5, y - l);
      c.lineTo(x, y);
      c.lineTo(x + l * 0.4, y - l * 0.9);
    }
    c.stroke();
    const TR = [
      [0.665, 0.62, 0.4, 0.05],
      [0.705, 0.68, 0.52, 0.055],
      [0.845, 0.8, 0.72, 0.07],
      [0.88, 0.8, 0.78, 0.075],
      [0.935, 0.79, 0.82, 0.07],
      [0.975, 0.79, 0.88, 0.07],
      [1.01, 0.78, 0.86, 0.07],
    ];
    for (const [u, vb, hh, wd] of TR) {
      const x = X(u) + tx,
        yb = Y(vb),
        h = H * hh * (0.6 + 0.4 * A);
      fillP(
        c,
        [
          [x - W * wd * 0.5, yb],
          [x, yb - h],
          [x + W * wd * 0.5, yb],
        ],
        paper,
      );
      conifer(c, x, yb, h, W * wd, ink, OK, g, lw);
    }
    const bt = [X(0.75) + tx, Y(0.42)],
      br = W * 0.075;
    c.fillStyle = paper;
    c.beginPath();
    for (let k = 0; k < 9; k++) {
      const an = (k / 9) * TAU,
        x = bt[0] + cos(an) * br * 0.9,
        y = bt[1] + sin(an) * br * 0.75;
      c.moveTo(x + br * 0.45, y);
      c.arc(x, y, br * 0.45, 0, TAU);
    }
    if (paper) c.fill();
    const insT = (x, y) => {
      const ex = x - bt[0],
        ey = y - bt[1];
      if (ex * ex + ey * ey > br * br * 2.1) return false;
      if ((ex * ex) / 0.81 + (ey * ey) / 0.5625 < br * br * 0.6) return true;
      for (let k = 0; k < 9; k++) {
        const an = (k / 9) * TAU,
          dx = x - bt[0] - cos(an) * br * 0.9,
          dy = y - bt[1] - sin(an) * br * 0.75;
        if (dx * dx + dy * dy < br * br * 0.2) return true;
      }
      return false;
    };
    c.lineWidth = lw * 0.8;
    c.beginPath();
    hatch(
      c,
      (x, y) => insT(x, y) && x - bt[0] + (y - bt[1]) * 1.2 > -br * 0.3 + HH(x >> 3, y >> 3) * br * 0.5,
      bt[0] - br * 1.5,
      bt[1] - br * 1.3,
      bt[0] + br * 1.5,
      bt[1] + br * 1.3,
      g * 0.85,
      0.35,
      OK,
      4,
    );
    hatch(
      c,
      (x, y) => insT(x, y) && x - bt[0] + (y - bt[1]) > br * 0.4,
      bt[0] - br * 1.5,
      bt[1] - br * 1.3,
      bt[0] + br * 1.5,
      bt[1] + br * 1.3,
      g * 1.3,
      -0.6,
      OK,
      3,
    );
    for (let k = 0; k < 26; k++) {
      const an = (k / 26) * TAU,
        x = bt[0] + cos(an) * br * 1.2,
        y = bt[1] + sin(an) * br * 1.02;
      trace(
        c,
        8,
        (t) => {
          const a2 = an - PI * 0.5 + t * PI;
          return [x + cos(a2) * br * 0.22, y + sin(a2) * br * 0.2];
        },
        (x, y, r) => (!insT(x, y) || true ? OK(x, y, r) : 0),
        0,
      );
    }
    seg(c, bt[0], bt[1] + br * 0.5, bt[0] + W * 0.004, Y(0.8), OK, 0, 4);
    seg(c, bt[0] + W * 0.008, bt[1] + br * 0.5, bt[0] + W * 0.011, Y(0.8), OK, 0, 4);
    seg(c, bt[0], bt[1] + br * 0.6, bt[0] - br * 0.7, bt[1] + br * 0.1, OK, 0, 4);
    c.stroke();
    // --- the herd at the water's edge, wading in from the right as the entry arrives
    const herd = [
        [0.49, 0.884, 0],
        [0.515, 0.878, 1],
        [0.54, 0.872, 0],
        [0.565, 0.87, 1],
        [0.59, 0.868, 0],
        [0.615, 0.862, 1],
        [0.64, 0.858, 0],
        [0.665, 0.852, 1],
      ],
      da = sm(A * 1.3);
    herd.forEach(([u, v, an], i) => {
      const x = X(u + (1 - da) * 0.06) - dp * W * 0.012,
        y = Y(v);
      deer(c, x, y, H * 0.036, ink, OK, an, i % 3 == 2 ? 1 : -1);
      if (OK(x, y + 2, 0)) {
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.6;
        c.beginPath();
        for (let k = 1; k < 4; k++) {
          c.moveTo(x - H * 0.02, y + k * 1.6 * sc);
          c.lineTo(x + H * 0.02, y + k * 1.6 * sc);
        }
        c.stroke();
      }
    });
    // --- ducks flying low over the water, and rocks and reeds in the foreground
    c.fillStyle = ink;
    for (let k = 0; k < 4; k++) {
      const x = X(0.3 + k * 0.02 - dp * 0.02),
        y = Y(0.905 + 0.01 * sin(k * 2 + p)),
        s = W * 0.006;
      if (!OK(x, y, s * 2)) continue;
      c.beginPath();
      c.ellipse(x, y, s * 1.1, s * 0.4, 0, 0, TAU);
      c.fill();
      c.beginPath();
      c.moveTo(x - s * 0.3, y);
      c.lineTo(x - s * 0.9, y - s * 1.4 * abs(sin(p * 3 + k)));
      c.lineTo(x + s * 0.3, y);
      c.fill();
    }
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    const rocks = [
      [0.08, 0.965, 0.05],
      [0.16, 0.985, 0.035],
      [0.36, 0.975, 0.03],
    ];
    for (const [u, v, r] of rocks)
      trace(
        c,
        24,
        (t) => {
          const a2 = PI + t * PI;
          return [X(u) + cos(a2) * W * r, Y(v) + sin(a2) * W * r * 0.45];
        },
        OK,
        0,
      );
    for (let k = 0; k < 40; k++) {
      const x = X(0.02 + R(k, 834) * 0.4),
        y = Y(0.95 + R(k, 835) * 0.06),
        l = H * (0.02 + R(k, 836) * 0.04);
      seg(c, x, y, x + l * 0.2 * sin(p + k), y - l, OK, 0, 3);
    }
    c.stroke();
  }
  function sierraAmong(c, O) {
    const { a, p, ok } = O;
    if (a < 0.01) return;
    const F = frame(O, 120 / 72, 1.04, 0.6, 0.42),
      OK = mkOK(F, ok, O);
    c.save();
    F.clip(c);
    bierstadt(c, O, F, OK, sm(a * 1.4), p - O.i, 1);
    c.restore();
  }
  function sierraUnveil(c, O) {
    const { a, p, ok, ink, acc, acc2, paper, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      A = sm(a * 1.3),
      F = frame(O, 1.5, 1, 0.5, 0.25),
      OK0 = mkOK(F, ok, O),
      lw = LW(O),
      g = HS(O),
      { X, Y, W, H } = F;
    // the gilt frame on its wall, in a darkened room
    const fx0 = X(0.2),
      fx1 = X(0.86),
      fy0 = Y(0.2),
      fy1 = fy0 + ((fx1 - fx0) / (120 / 72)) * 1.0 + (X(0.04) - X(0)) * 2,
      bw = W * 0.035;
    const inPic = (x, y) => x > fx0 + bw && x < fx1 - bw && y > fy0 + bw && y < fy1 - bw;
    const vy = Y(0.04),
      open = 0.06 + 0.38 * A,
      lE = X(0.5 - open),
      rE = X(0.5 + open),
      flr = Y(1.02);
    const drape = (side) => {
      const xe = side < 0 ? lE : rE,
        xw = side < 0 ? X(-0.03) : X(1.03),
        Pp = [
          [xw, vy],
          [xe, vy],
        ];
      for (let k = 0; k <= 20; k++) {
        const t = k / 20,
          y = vy + (flr - vy) * t,
          tie = exp(-((t - 0.62) ** 2) / 0.012),
          x = xe + side * (-tie * abs(xe - xw) * 0.35 * A + sin(t * 9 + p * 1.5) * W * 0.006);
        Pp.push([x, y]);
      }
      Pp.push([xw, flr]);
      return Pp;
    };
    const DL = drape(-1),
      DR = drape(1),
      inDL = polyIns(DL),
      inDR = polyIns(DR),
      inD = (x, y) => y < vy + H * 0.06 || inDL(x, y) || inDR(x, y);
    c.save();
    F.clip(c);
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.7;
    c.globalAlpha = 0.55;
    c.beginPath();
    hatch(
      c,
      (x, y) => !inD(x, y) && !(x > fx0 - 2 && x < fx1 + 2 && y > fy0 - 2 && y < fy1 + 2),
      X(-0.02),
      Y(-0.02),
      X(1.02),
      Y(1.02),
      g * 1.6,
      0.6,
      OK0,
      6,
    );
    c.stroke();
    c.globalAlpha = 1;
    const P = sub({ X, Y, inV: F.inV }, 0, 0, 1, 1);
    const pic = { x0: fx0 + bw, y0: fy0 + bw, W: fx1 - fx0 - bw * 2, H: fy1 - fy0 - bw * 2 };
    pic.X = (u) => pic.x0 + u * pic.W;
    pic.Y = (v) => pic.y0 + v * pic.H;
    pic.inV = F.inV;
    const OKp = (x, y, r) => inPic(x, y) && !inD(x, y) && OK0(x, y, r);
    bierstadt(c, O, pic, OKp, A, dp, 1.25);
    // frame mouldings: three rules, a bead row, cartouche corners
    const OKf = (x, y, r) => !inD(x, y) && OK0(x, y, r);
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    for (const k of [0, 0.35, 0.7, 1]) {
      const d = bw * k;
      outline(
        c,
        [
          [fx0 + d, fy0 + d],
          [fx1 - d, fy0 + d],
          [fx1 - d, fy1 - d],
          [fx0 + d, fy1 - d],
        ],
        OKf,
        1,
        4,
      );
    }
    c.stroke();
    c.strokeStyle = acc2 || acc;
    c.lineWidth = lw;
    c.beginPath();
    const d = bw * 0.52;
    for (const [ax, ay, bx, by] of [
      [fx0 + d, fy0 + d, fx1 - d, fy0 + d],
      [fx1 - d, fy0 + d, fx1 - d, fy1 - d],
      [fx1 - d, fy1 - d, fx0 + d, fy1 - d],
      [fx0 + d, fy1 - d, fx0 + d, fy0 + d],
    ]) {
      const L = hypot(bx - ax, by - ay),
        n = floor(L / (bw * 0.32));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n,
          x = ax + (bx - ax) * t,
          y = ay + (by - ay) * t,
          r = bw * 0.1;
        if (OKf(x, y, r)) {
          c.moveTo(x + r, y);
          c.arc(x, y, r, 0, TAU);
        }
      }
    }
    for (const [cx, cy] of [
      [fx0, fy0],
      [fx1, fy0],
      [fx1, fy1],
      [fx0, fy1],
    ])
      for (let k = 0; k < 6; k++) {
        const an = (k / 6) * TAU,
          r = bw * 0.9;
        trace(
          c,
          10,
          (t) => {
            const a2 = an + t * 1.6;
            return [cx + cos(a2) * r * (1 - t * 0.5), cy + sin(a2) * r * (1 - t * 0.5)];
          },
          OKf,
          0,
        );
      }
    c.stroke();
    // the drapes: a swagged valance and two curtains drawing back as the entry arrives
    for (const side of [-1, 1]) {
      const D = side < 0 ? DL : DR,
        insD = side < 0 ? inDL : inDR;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.85;
      c.beginPath();
      const xe = side < 0 ? lE : rE,
        xw = side < 0 ? X(-0.03) : X(1.03),
        nf = 15;
      for (let k = 0; k <= nf; k++) {
        const f = k / nf;
        trace(
          c,
          60,
          (t) => {
            const y = vy + (flr - vy) * t,
              tie = exp(-((t - 0.62) ** 2) / 0.012),
              edge = xe + side * (-tie * abs(xe - xw) * 0.35 * A),
              x = xw + (edge - xw) * f + sin(t * 7 + k * 1.9) * W * 0.006 * (1 - tie);
            return [x, y];
          },
          (x, y, r) => insD(x, y) && OK0(x, y, r),
          0,
        );
      }
      vhatch(
        c,
        (x, y) => insD(x, y) && sin(((x - xw) / (W * 0.03)) * PI) > 0.35,
        min(xe, xw),
        vy,
        max(xe, xw),
        flr,
        g * 0.9,
        OK0,
        5,
      );
      c.stroke();
      c.lineWidth = max(0.8, 1.1 * sc);
      c.beginPath();
      outline(c, D.slice(1, -1), OK0, 0, 4);
      c.stroke();
      const ty = vy + (flr - vy) * 0.62,
        tx = xe + side * (-abs(xe - xw) * 0.35 * A);
      c.strokeStyle = acc;
      c.lineWidth = max(1, 1.4 * sc);
      c.beginPath();
      seg(c, tx - side * W * 0.01, ty, tx + side * W * 0.04, ty + H * 0.01, OK0, 0, 3);
      trace(c, 14, (t) => [tx + side * W * 0.04 + sin(t * PI) * W * 0.006, ty + H * 0.01 + t * H * 0.06], OK0, 0);
      c.stroke();
    }
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    for (let k = 0; k < 7; k++) {
      const xa = X(-0.03 + k * 0.152),
        xb = xa + W * 0.152;
      trace(c, 24, (t) => [xa + (xb - xa) * t, vy + H * 0.02 + sin(t * PI) * H * 0.06], OK0, 0);
      trace(c, 24, (t) => [xa + (xb - xa) * t, vy + H * 0.0 + sin(t * PI) * H * 0.035], OK0, 0);
    }
    seg(c, X(-0.03), vy, X(1.03), vy, OK0, 0, 4);
    hatch(
      c,
      (x, y) => {
        const t = ((x - X(-0.03)) / (W * 0.152)) % 1;
        return y < vy + sin(t * PI) * H * 0.035 && y > Y(-0.04);
      },
      X(-0.03),
      Y(-0.04),
      X(1.03),
      vy + H * 0.04,
      g * 0.9,
      0,
      OK0,
      4,
    );
    c.stroke();
    c.strokeStyle = acc;
    c.lineWidth = max(1, 1.3 * sc);
    c.beginPath();
    for (let k = 0; k <= 7; k++) {
      const x = X(-0.03 + k * 0.152);
      seg(c, x, vy, x, vy + H * 0.07, OK0, 0, 3);
    }
    c.stroke();
    c.restore();
  }
  K.register('sierranevada', { id: 'among', label: 'Bierstadt’s Valley', draw: sierraAmong });
  K.register('sierranevada', { id: 'unveiling', label: 'The Unveiling', draw: sierraUnveil });

  /* ================= THE DESTRUCTION OF THE TEMPLE (Samuel Colman, c.1830-40; 135.6 x 196.5 cm) ================= */
  const CT_MTN = [
    [0.2, 0.47],
    [0.28, 0.4],
    [0.34, 0.36],
    [0.41, 0.32],
    [0.46, 0.33],
    [0.52, 0.34],
    [0.56, 0.355],
    [0.6, 0.38],
    [0.66, 0.39],
    [0.73, 0.41],
    [0.8, 0.43],
  ];
  function gothicCross(c, s, ink, fillc) {
    // a cusped stone cross, centred, arms trefoiled
    const P = new Path2D(),
      a = s * 0.16,
      L = s;
    const arm = (dx, dy) => {};
    P.moveTo(-a, -L * 0.62);
    P.lineTo(-a, -a);
    P.lineTo(-L * 0.42, -a);
    P.lineTo(-L * 0.42, a);
    P.lineTo(-a, a);
    P.lineTo(-a, L);
    P.lineTo(a, L);
    P.lineTo(a, a);
    P.lineTo(L * 0.42, a);
    P.lineTo(L * 0.42, -a);
    P.lineTo(a, -a);
    P.lineTo(a, -L * 0.62);
    P.closePath();
    for (const [x, y] of [
      [0, -L * 0.66],
      [-L * 0.46, 0],
      [L * 0.46, 0],
    ]) {
      P.moveTo(x + a * 1.25, y);
      P.arc(x, y, a * 1.25, 0, TAU);
    }
    if (fillc) {
      c.fillStyle = fillc;
      c.fill(P);
    }
    c.strokeStyle = ink;
    c.stroke(P);
  }
  function spirit(c, x, y, s, ok) {
    if (!ok(x, y, s)) return;
    c.moveTo(x + s * 0.18, y - s * 0.8);
    c.arc(x, y - s * 0.8, s * 0.18, 0, TAU);
    c.moveTo(x - s * 0.25, y - s * 0.55);
    c.quadraticCurveTo(x - s * 0.35, y, x - s * 0.1, y + s * 0.6);
    c.moveTo(x + s * 0.25, y - s * 0.55);
    c.quadraticCurveTo(x + s * 0.4, y, x + s * 0.15, y + s * 0.65);
    c.moveTo(x - s * 0.22, y - s * 0.5);
    c.lineTo(x - s * 0.55, y - s * 1.05);
    c.moveTo(x + s * 0.22, y - s * 0.5);
    c.lineTo(x + s * 0.55, y - s * 1.05);
  }
  function colman(c, O, F, OK, A, dp) {
    const { ink, acc, paper, sc, p } = O,
      lw = LW(O),
      g = HS(O),
      { X, Y, W, H } = F,
      U = (x) => (x - F.x0) / W,
      V = (y) => (y - F.y0) / H;
    c.lineCap = 'round';
    const x0 = X(-0.02),
      x1 = X(1.02),
      y0 = Y(-0.02),
      y1 = Y(1.02),
      hz = 0.67;
    const mtnV = colLUT(F, CT_MTN),
      lx = X(0.49),
      ly = Y(0.23);
    const chapelL = (u) => u > 0.73,
      nave = (u) => u < 0.155;
    // --- sky: dark streaks above, a pale band, the burst of light with the true cross
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    const skyIn = (x, y) => {
      const u = U(x),
        v = V(y);
      return v < mtnV(u) && !nave(u) && !chapelL(u);
    };
    hatch(
      c,
      (x, y) =>
        skyIn(x, y) &&
        hypot((x - lx) / W, ((y - ly) / H) * 1.6) > 0.07 + HH(x >> 2, y >> 2) * 0.03 &&
        (V(y) < 0.15 || V(y) > 0.27 || HH(x >> 5, y >> 1) < 0.35),
      x0,
      y0,
      x1,
      Y(0.5),
      g * 1.15,
      0,
      OK,
      6,
    );
    hatch(
      c,
      (x, y) => skyIn(x, y) && V(y) < 0.11 + 0.03 * sin(U(x) * 19),
      x0,
      y0,
      x1,
      Y(0.16),
      g * 1.5,
      0.35,
      OK,
      6,
    );
    c.stroke();
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.8;
    c.globalAlpha = 0.7 * A;
    c.beginPath();
    for (let k = 0; k < 28; k++) {
      const an = (k / 28) * TAU + dp * 0.1,
        r0 = W * 0.022,
        r1 = W * (0.05 + 0.05 * R(k, 841)) * (0.5 + 0.5 * A);
      seg(c, lx + cos(an) * r0, ly + sin(an) * r0 * 0.7, lx + cos(an) * r1, ly + sin(an) * r1 * 0.6, OK, 0, 4);
    }
    c.stroke();
    c.globalAlpha = 1;
    c.save();
    c.translate(lx, ly + H * 0.03);
    c.lineWidth = lw;
    if (OK(lx, ly + H * 0.03, W * 0.01)) {
      gothicCross(c, W * 0.012 * A + 0.01, ink, acc);
    }
    c.restore();
    // risen spirits assembling in the sky
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.6;
    c.globalAlpha = 0.55 * A;
    c.beginPath();
    for (let k = 0; k < 14; k++) {
      const u = 0.3 + R(k, 842) * 0.4,
        v = 0.06 + R(k, 843) * 0.25 - (A - 1) * 0.1 - ((p * 0.05 + R(k, 844)) % 1) * 0.03;
      spirit(c, X(u), Y(v), H * 0.022, OK);
    }
    c.stroke();
    c.globalAlpha = 1;
    // --- the dark mountain and the blood-red horizon
    const red = (x, y) => {
      const u = U(x),
        v = V(y);
      return (
        v > 0.585 &&
        v < hz &&
        u > 0.2 &&
        u < 0.47 &&
        ((u - 0.355) / 0.14) ** 2 + ((v - 0.64) / 0.06) ** 2 < 1 + (HH(x >> 2, y >> 2) - 0.5) * 0.4
      );
    };
    c.strokeStyle = ink;
    c.beginPath();
    tone(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y);
        return v > mtnV(u) && v < hz + 0.02 && !nave(u) && !chapelL(u) && !red(x, y);
      },
      [X(0.15), Y(0.3), X(0.75), Y(hz + 0.02)],
      2,
      g * 0.95,
      OK,
      5,
    );
    trace(
      c,
      140,
      (t) => {
        const u = 0.2 + t * 0.55;
        return [X(u), Y(mtnV(u))];
      },
      OK,
      0,
    );
    c.stroke();
    c.strokeStyle = acc;
    c.lineWidth = lw * 1.1;
    c.globalAlpha = sm(A * 1.5);
    c.beginPath();
    hatch(c, red, X(0.18), Y(0.58), X(0.5), Y(hz), g * 0.75, 0, OK, 4);
    c.stroke();
    c.globalAlpha = 1;
    // the cathedral's stone cross, crashing down against it
    {
      const cx = X(0.37) - dp * W * 0.01,
        cyy = Y(0.6),
        an = -0.15 - 0.55 * A - dp * 0.1;
      if (OK(cx, cyy, W * 0.02)) {
        c.save();
        c.translate(cx, cyy);
        c.rotate(an);
        c.lineWidth = lw;
        gothicCross(c, W * 0.02, ink, ink);
        c.restore();
      }
    }
    // --- toppling timbers and broken arch ribs in the middle ground
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.9;
    c.beginPath();
    for (let k = 0; k < 16; k++) {
      const u = 0.28 + R(k, 845) * 0.38,
        v = 0.38 + R(k, 846) * 0.3,
        len = H * (0.1 + R(k, 847) * 0.18),
        an = (R(k, 848) - 0.5) * 2.4 + (1 - A) * (R(k, 849) - 0.5) * 0.8 + dp * 0.05 * (R(k, 850) - 0.5),
        wd = W * 0.007,
        x = X(u),
        y = Y(v),
        ca = cos(an),
        sa = sin(an);
      if (V(y) < mtnV(u) - 0.02) continue;
      for (const s2 of [-1, 1])
        seg(
          c,
          x - (sa * len) / 2 + ca * wd * s2,
          y + ((ca * len) / 2) * -1 + sa * wd * s2,
          x + (sa * len) / 2 + ca * wd * s2,
          y - ((ca * len) / 2) * -1 + sa * wd * s2,
          OK,
          0,
          4,
        );
    }
    for (let k = 0; k < 3; k++) {
      const cx = X(0.42 + k * 0.09),
        cyy = Y(0.5 + k * 0.04),
        r = W * (0.04 + k * 0.01),
        t0 = -PI * (0.9 - k * 0.1),
        t1 = t0 + PI * 0.6;
      for (const rr of [r, r * 0.9])
        trace(
          c,
          20,
          (t) => {
            const a2 = t0 + (t1 - t0) * t;
            return [cx + cos(a2) * rr, cyy + sin(a2) * rr * 1.3];
          },
          OK,
          0,
        );
    }
    c.stroke();
    // --- the nave at left: two tiers of pointed arches, vault ribs, the great clustered pier bursting at its fan vault
    const navePoly = [
      [X(-0.03), Y(-0.03)],
      [X(0.155), Y(-0.03)],
      [X(0.155), Y(0.82)],
      [X(-0.03), Y(0.82)],
    ];
    fillP(c, navePoly, paper);
    const archAt = (xa, xb, yb, yt, ok) => {
      const xm = (xa + xb) / 2,
        hw = (xb - xa) / 2;
      trace(
        c,
        24,
        (t) => {
          const a2 = (t * PI) / 2;
          return [xa + hw * (1 - cos(a2)) * 1, yt + (yb - yt) * (1 - sin(a2)) * 0 + (yb - yt) * (1 - sin(a2))];
        },
        ok,
        0,
      );
    };
    const pointed = (xa, xb, ys, yt) => {
      const r = (xb - xa) * 0.9;
      trace(
        c,
        16,
        (t) => {
          const a2 = PI - t * 0.9;
          return [xb - r + r * cos(a2) * -1 * -1 + (xa - (xb - r)), 0];
        },
        () => 0,
        0,
      );
      // left half then right half of a two-centred arch
      trace(
        c,
        16,
        (t) => {
          const th = t * 1.02;
          const cxL = xa + r,
            x = cxL - r * cos(th),
            y = ys - r * sin(th) * (yt > 0 ? (ys - yt) / r : 1);
          return [x, y];
        },
        OKn,
        0,
      );
      trace(
        c,
        16,
        (t) => {
          const th = t * 1.02;
          const cxR = xb - r,
            x = cxR + r * cos(th),
            y = ys - (r * sin(th) * (ys - yt)) / r;
          return [x, y];
        },
        OKn,
        0,
      );
    };
    const OKn = (x, y, r) => U(x) < 0.156 && OK(x, y, r);
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    tone(c, (x, y) => U(x) < 0.155 && V(y) < 0.82, [X(-0.03), Y(-0.03), X(0.156), Y(0.82)], 2, g * 0.9, OKn, 5);
    c.stroke();
    c.lineWidth = lw * 1.1;
    c.beginPath();
    for (let k = 0; k < 3; k++) {
      const xa = X(-0.04 + k * 0.065),
        xb = xa + W * 0.058;
      for (const dd of [0, W * 0.006]) pointed(xa + dd, xb - dd, Y(0.42), Y(0.33) + dd);
      seg(c, xa, Y(0.42), xa, Y(0.8), OKn, 0, 4);
      seg(c, xb, Y(0.42), xb, Y(0.8), OKn, 0, 4);
    }
    for (let k = 0; k < 5; k++) {
      const xa = X(-0.03 + k * 0.037),
        xb = xa + W * 0.03;
      pointed(xa, xb, Y(0.27), Y(0.215));
      seg(c, xa, Y(0.27), xa, Y(0.31), OKn, 0, 3);
      seg(c, xb, Y(0.27), xb, Y(0.31), OKn, 0, 3);
    }
    seg(c, X(-0.03), Y(0.31), X(0.155), Y(0.31), OKn, 0, 4);
    seg(c, X(-0.03), Y(0.2), X(0.155), Y(0.2), OKn, 0, 4);
    for (let k = 0; k < 4; k++) {
      trace(c, 20, (t) => [X(-0.03 + k * 0.05) + t * W * 0.08, Y(0.17) - sin(t * PI) * H * 0.15], OKn, 0);
    }
    c.stroke();
    // the pier: clustered shafts, shaded on the right, and its fan vault bursting into flying blocks
    const pa = X(0.158),
      pb = X(0.197);
    c.lineWidth = lw;
    c.beginPath();
    for (let k = 0; k < 5; k++) {
      const x = pa + ((pb - pa) * k) / 4;
      seg(c, x, Y(0.06), x, Y(0.8), OK, 0, 5);
    }
    vhatch(
      c,
      (x, y) => x > pa + (pb - pa) * 0.55 && x < pb && V(y) > 0.06 && V(y) < 0.8,
      pa,
      Y(0.06),
      pb,
      Y(0.8),
      g * 0.7,
      OK,
      5,
    );
    for (let k = 0; k < 9; k++) {
      const an = -PI * 0.95 + (k / 8) * PI * 0.9;
      trace(c, 14, (t) => [(pa + pb) / 2 + cos(an) * W * 0.09 * t, Y(0.07) + sin(an) * H * 0.09 * t], OK, 0);
    }
    c.stroke();
    c.beginPath();
    for (let k = 0; k < 22; k++) {
      const r1 = R(k, 851),
        u = 0.19 + r1 * 0.1 + A * 0.03 * R(k, 852),
        v = 0.03 + R(k, 853) * 0.5,
        s2 = W * (0.008 + 0.012 * R(k, 854)),
        an = R(k, 855) * TAU + dp * (R(k, 856) - 0.5) * 0.6,
        x = X(u),
        y = Y(v);
      if (!OK(x, y, s2)) continue;
      const P = [
        [-1, -0.6],
        [1, -0.6],
        [1, 0.6],
        [-1, 0.6],
      ].map(([a, b]) => [x + (a * cos(an) - b * sin(an)) * s2, y + (a * sin(an) + b * cos(an)) * s2]);
      outline(c, P, OK, 1, 3);
      seg(c, P[0][0], P[0][1], P[2][0], P[2][1], OK, 0, 3);
    }
    c.stroke();
    // two more broken piers standing in the middle distance
    for (const [ua, ub, vt] of [
      [0.212, 0.255, 0.39],
      [0.585, 0.622, 0.38],
    ]) {
      const xa = X(ua),
        xb = X(ub),
        yb = Y(0.85),
        yt = Y(vt);
      const PP = [
        [xa, yb],
        [xa, yt + H * 0.02],
        [xa + (xb - xa) * 0.3, yt],
        [xa + (xb - xa) * 0.55, yt + H * 0.03],
        [xb, yt + H * 0.01],
        [xb, yb],
      ];
      fillP(c, PP, paper);
      c.beginPath();
      for (let k = 0; k < 4; k++) {
        const x = xa + ((xb - xa) * k) / 3;
        seg(c, x, yt + H * 0.03, x, yb, OK, 0, 5);
      }
      vhatch(c, (x, y) => x > xa + (xb - xa) * 0.5 && pip(PP, x, y), xa, yt, xb, yb, g * 0.7, OK, 5);
      outline(c, PP.slice(0, -1), OK, 0, 3);
      seg(c, xa - W * 0.006, yb - H * 0.03, xb + W * 0.006, yb - H * 0.03, OK, 0, 3);
      c.stroke();
    }
    // --- the chapel at right: balustraded parapet, pinnacled buttresses, the lit traceried window, the pointed door, ivy
    const CH = [
      [X(0.735), Y(0.74)],
      [X(0.735), Y(0.3)],
      [X(0.78), Y(0.26)],
      [X(0.86), Y(0.2)],
      [X(0.87), Y(0.16)],
      [X(1.03), Y(0.16)],
      [X(1.03), Y(0.74)],
    ];
    fillP(c, CH, paper);
    const inCH = polyIns(CH);
    const wx0 = X(0.875),
      wx1 = X(0.95),
      wy0 = Y(0.29),
      wys = Y(0.38),
      wy1 = Y(0.5),
      inWin = (x, y) => {
        if (x < wx0 || x > wx1 || y > wy1) return false;
        if (y > wys) return true;
        const r = (wx1 - wx0) * 0.9;
        return hypot(x - (wx1 - r), y - wys) < r && hypot(x - (wx0 + r), y - wys) < r;
      };
    const dx0 = X(0.89),
      dx1 = X(0.935),
      dys = Y(0.6),
      dy1 = Y(0.73),
      inDoor = (x, y) => {
        if (x < dx0 || x > dx1 || y > dy1) return false;
        if (y > dys) return true;
        const r = (dx1 - dx0) * 0.9;
        return hypot(x - (dx1 - r), y - dys) < r && hypot(x - (dx0 + r), y - dys) < r;
      };
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    tone(c, (x, y) => inCH(x, y) && !inWin(x, y), bbox(CH), U(0) > 0 ? 2 : 2, g * 0.9, OK, 5);
    tone(c, inDoor, [dx0, dys - W * 0.05, dx1, dy1], 3, g * 0.6, OK, 3);
    hatch(
      c,
      (x, y) => inCH(x, y) && U(x) < 0.86 && !inWin(x, y),
      X(0.73),
      Y(0.2),
      X(0.87),
      Y(0.74),
      g * 1.3,
      -1.4,
      OK,
      5,
    );
    c.stroke();
    c.fillStyle = acc;
    c.globalAlpha = 0.55 * sm(A * 1.6);
    c.beginPath();
    for (let y = wy0 - W * 0.05; y < wy1; y += 2)
      for (let x = wx0; x < wx1; x += 2)
        if (inWin(x, y) && OK(x, y, 0)) {
          c.rect(x, y, 2, 2);
        }
    c.fill();
    c.globalAlpha = 1;
    c.lineWidth = lw;
    c.beginPath();
    const ptd = (xa, xb, ys, ok) => {
      const r = (xb - xa) * 0.9;
      trace(
        c,
        14,
        (t) => {
          const th = t * 1.12;
          return [xa + r - r * cos(th), ys - r * sin(th)];
        },
        ok,
        0,
      );
      trace(
        c,
        14,
        (t) => {
          const th = t * 1.12;
          return [xb - r + r * cos(th), ys - r * sin(th)];
        },
        ok,
        0,
      );
      seg(c, xa, ys, xa, ys + (xb - xa) * 3, ok, 0, 3);
      seg(c, xb, ys, xb, ys + (xb - xa) * 3, ok, 0, 3);
    };
    ptd(wx0, wx1, wys, OK);
    ptd(wx0 - W * 0.008, wx1 + W * 0.008, wys - H * 0.005, OK);
    for (let k = 1; k < 3; k++) {
      const x = wx0 + ((wx1 - wx0) * k) / 3;
      seg(c, x, wys, x, wy1, OK, 0, 3);
    }
    for (const [ux, uy] of [
      [0.9, 0.335],
      [0.925, 0.335],
      [0.9125, 0.31],
    ]) {
      const x = X(ux),
        y = Y(uy),
        r = W * 0.008;
      trace(c, 16, (t) => [x + cos(t * TAU) * r, y + sin(t * TAU) * r], OK, 0);
    }
    seg(c, wx0, Y(0.42), wx1, Y(0.42), OK, 0, 3);
    ptd(dx0, dx1, dys, OK);
    seg(c, X(0.87), Y(0.16), X(1.03), Y(0.16), OK, 0, 4);
    seg(c, X(0.87), Y(0.185), X(1.03), Y(0.185), OK, 0, 4);
    for (let k = 0; k < 7; k++) {
      const x = X(0.885 + k * 0.02),
        y = Y(0.172),
        r = H * 0.009;
      for (let q = 0; q < 4; q++) {
        const qa = (q * PI) / 2;
        trace(
          c,
          8,
          (t) => {
            const a2 = qa + t * TAU;
            return [x + cos(qa) * r * 0.5 + cos(a2) * r * 0.5, y + sin(qa) * r * 0.5 + sin(a2) * r * 0.5];
          },
          OK,
          0,
        );
      }
    }
    for (const [u, vt, vb] of [
      [0.8, 0.21, 0.74],
      [0.855, 0.15, 0.74],
    ]) {
      const x = X(u),
        b = W * 0.012;
      seg(c, x - b, Y(vt + 0.08), x - b, Y(vb), OK, 0, 4);
      seg(c, x + b, Y(vt + 0.08), x + b, Y(vb), OK, 0, 4);
      seg(c, x - b * 1.3, Y(vt + 0.08), x, Y(vt), OK, 0, 3);
      seg(c, x, Y(vt), x + b * 1.3, Y(vt + 0.08), OK, 0, 3);
      for (let q = 1; q < 4; q++) {
        const y = Y(vt + 0.02 * q);
        seg(c, x - b * 0.35 * q, y, x - b * 0.35 * q - b * 0.4, y - b * 0.3, OK, 0, 3);
        seg(c, x + b * 0.35 * q, y, x + b * 0.35 * q + b * 0.4, y - b * 0.3, OK, 0, 3);
      }
    }
    outline(c, CH.slice(0, -1), OK, 0, 4);
    c.stroke();
    c.lineWidth = lw * 0.7;
    c.beginPath();
    for (let k = 0; k < 40; k++) {
      const x = X(0.965 + R(k, 857) * 0.04),
        y = Y(0.1 + R(k, 858) * 0.6),
        r = W * 0.005;
      trace(c, 6, (t) => [x + cos(t * TAU) * r, y + sin(t * TAU) * r * 0.6], OK, 0);
    }
    c.stroke();
    // --- foreground: steps, the fallen tomb slab, a smoking drum, the heap of cowering figures, a pale risen figure at the door
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    for (const v of [0.84, 0.885, 0.93, 0.975]) seg(c, X(-0.02), Y(v), X(1.02), Y(v + 0.005), OK, 0, 5);
    hatch(
      c,
      (x, y) => {
        const v = V(y);
        return (v > 0.84 && v < 0.86) || (v > 0.885 && v < 0.9) || (v > 0.93 && v < 0.945);
      },
      X(-0.02),
      Y(0.84),
      X(1.02),
      Y(0.95),
      g * 0.8,
      0,
      OK,
      5,
    );
    c.stroke();
    const slab = [
      [X(0.63), Y(0.79)],
      [X(0.64), Y(0.73)],
      [X(0.77), Y(0.76)],
      [X(0.765), Y(0.815)],
    ];
    fillP(c, slab, paper);
    c.beginPath();
    outline(c, slab, OK, 1, 3);
    hatch(c, polyIns(slab), X(0.62), Y(0.72), X(0.78), Y(0.82), g * 0.8, 0.2, OK, 3);
    c.stroke();
    const dr = [X(0.165), Y(0.83)];
    c.beginPath();
    for (const yy of [0, 0.045])
      trace(c, 24, (t) => [dr[0] + cos(t * TAU) * W * 0.03, dr[1] - H * yy + sin(t * TAU) * H * 0.012], OK, 0);
    seg(c, dr[0] - W * 0.03, dr[1], dr[0] - W * 0.03, dr[1] - H * 0.045, OK, 0, 3);
    seg(c, dr[0] + W * 0.03, dr[1], dr[0] + W * 0.03, dr[1] - H * 0.045, OK, 0, 3);
    c.stroke();
    c.strokeStyle = acc;
    c.globalAlpha = 0.6 * A;
    c.beginPath();
    trace(c, 40, (t) => [dr[0] + sin(t * 9 + p * 2) * W * 0.01 * t, dr[1] - H * 0.05 - t * H * 0.2 * A], OK, 0);
    c.stroke();
    c.globalAlpha = 1;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    for (let k = 0; k < 13; k++) {
      const u = 0.3 + R(k, 859) * 0.3,
        v = 0.83 + R(k, 860) * 0.05,
        rx = W * (0.018 + R(k, 861) * 0.02),
        ry = H * (0.015 + R(k, 862) * 0.012),
        x = X(u),
        y = Y(v);
      trace(
        c,
        20,
        (t) => {
          const a2 = PI + t * PI;
          return [x + cos(a2) * rx, y + sin(a2) * ry];
        },
        OK,
        0,
      );
      for (let q = 0; q < 3; q++)
        seg(c, x - rx * 0.6 + q * rx * 0.5, y - ry * 0.7, x - rx * 0.4 + q * rx * 0.5, y, OK, 0, 3);
      if (R(k, 863) < 0.5) {
        const hx = x + rx * (R(k, 864) - 0.5),
          hy = y - ry * 1.4,
          hr = H * 0.008;
        trace(c, 10, (t) => [hx + cos(t * TAU) * hr, hy + sin(t * TAU) * hr], OK, 0);
      }
      if (R(k, 865) < 0.35) {
        seg(c, x, y - ry, x + rx * 1.2 * (R(k, 866) - 0.5) * 2, y - ry * 3, OK, 0, 3);
      }
    }
    c.stroke();
    c.globalAlpha = 0.7;
    c.beginPath();
    spirit(c, X(0.86), Y(0.72), H * 0.04, OK);
    c.stroke();
    c.globalAlpha = 1;
  }
  function templeCathedral(c, O) {
    const { a, p, ok } = O;
    if (a < 0.01) return;
    const F = frame(O, 196.5 / 135.6, 1, 0.6, 0.36),
      OK = mkOK(F, ok, O);
    c.save();
    F.clip(c);
    colman(c, O, F, OK, sm(a * 1.4), p - O.i);
    c.restore();
  }
  function templeCrosses(c, O) {
    const { a, p, ok, ink, acc, paper, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      A = sm(a * 1.4),
      F = frame(O, 1.5, 1, 0.7, 0.55),
      OK = mkOK(F, ok, O),
      lw = LW(O),
      g = HS(O),
      { X, Y, W, H } = F,
      U = (x) => (x - F.x0) / W,
      V = (y) => (y - F.y0) / H;
    c.save();
    F.clip(c);
    c.lineCap = 'round';
    const hz = 0.72,
      lx = X(0.6),
      ly = Y(0.2);
    // streaked night sky opening around the celestial light
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    hatch(
      c,
      (x, y) => hypot((x - lx) / W, ((y - ly) / H) * 1.5) > 0.11 * (0.6 + 0.4 * A) + HH(x >> 2, y >> 2) * 0.04,
      X(-0.02),
      Y(-0.02),
      X(1.02),
      Y(hz),
      g * 1.15,
      0,
      OK,
      6,
    );
    hatch(
      c,
      (x, y) => hypot((x - lx) / W, ((y - ly) / H) * 1.5) > 0.3 && V(y) < 0.25 + 0.05 * sin(U(x) * 11),
      X(-0.02),
      Y(-0.02),
      X(1.02),
      Y(0.4),
      g * 1.5,
      0.3,
      OK,
      6,
    );
    c.stroke();
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.8;
    c.globalAlpha = 0.75 * A;
    c.beginPath();
    for (let k = 0; k < 40; k++) {
      const an = (k / 40) * TAU + dp * 0.08,
        r0 = W * 0.03,
        r1 = W * (0.07 + 0.08 * R(k, 871)) * (0.5 + 0.5 * A);
      seg(c, lx + cos(an) * r0, ly + sin(an) * r0 * 0.7, lx + cos(an) * r1, ly + sin(an) * r1 * 0.65, OK, 0, 4);
    }
    c.stroke();
    c.globalAlpha = 1;
    c.save();
    c.translate(lx, ly + H * 0.02);
    c.lineWidth = lw * 1.2;
    if (OK(lx, ly, W * 0.02)) gothicCross(c, W * 0.025 * (0.4 + 0.6 * A), ink, acc);
    c.restore();
    // spirits rising toward it
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.7;
    c.globalAlpha = 0.6;
    c.beginPath();
    for (let k = 0; k < 18; k++) {
      const t = (R(k, 872) + p * 0.06 + A * 0.15) % 1,
        u = 0.25 + R(k, 873) * 0.6 + (0.6 - 0.25 - R(k, 873) * 0.6) * t * 0.5,
        v = hz - 0.05 - t * (hz - 0.3);
      spirit(c, X(u), Y(v), H * (0.03 - t * 0.012), OK);
    }
    c.stroke();
    c.globalAlpha = 1;
    // a low hill and broken pinnacles against the blood-red horizon
    const hill = (u) => hz - 0.03 - 0.05 * exp(-(((u - 0.3) / 0.12) ** 2)) - 0.02 * sin(u * 17);
    const red = (x, y) => {
      const u = U(x),
        v = V(y);
      return (
        v < hill(u) &&
        v > hz - 0.2 &&
        ((u - 0.62) / 0.42) ** 2 + ((v - hill(u)) / 0.16) ** 2 < 1 + (HH(x >> 2, y >> 2) - 0.5) * 0.3
      );
    };
    c.strokeStyle = acc;
    c.lineWidth = lw * 1.1;
    c.beginPath();
    hatch(c, red, X(-0.02), Y(hz - 0.22), X(1.02), Y(hz), g * 0.8, 0, OK, 4);
    c.stroke();
    const ground = [
      [X(-0.03), Y(1.03)],
      ...Array.from({ length: 41 }, (_, i) => {
        const u = -0.03 + (i / 40) * 1.06;
        return [X(u), Y(hill(u))];
      }),
      [X(1.03), Y(1.03)],
    ];
    fillP(c, ground, paper);
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    tone(c, polyIns(ground), [X(-0.03), Y(hz - 0.12), X(1.03), Y(1.03)], 2, g * 0.9, OK, 5);
    trace(
      c,
      120,
      (t) => {
        const u = -0.03 + t * 1.06;
        return [X(u), Y(hill(u))];
      },
      OK,
      0,
    );
    c.stroke();
    for (const [u, h] of [
      [0.08, 0.32],
      [0.8, 0.42],
      [0.93, 0.28],
    ]) {
      const x = X(u),
        yb = Y(hill(u)),
        b = W * 0.018,
        P = [
          [x - b, yb],
          [x - b, yb - H * h],
          [x - b * 0.2, yb - H * (h + 0.06)],
          [x + b * 0.5, yb - H * (h - 0.02)],
          [x + b, yb - H * (h - 0.05)],
          [x + b, yb],
        ];
      fillP(c, P, paper);
      c.beginPath();
      tone(c, polyIns(P), bbox(P), 2, g * 0.8, OK, 4);
      outline(c, P.slice(0, -1), OK, 0, 3);
      c.stroke();
    }
    // the stone cross, mid-fall, shedding fragments
    const cx = X(0.62) - dp * W * 0.02,
      cyy = Y(0.53) + A * H * 0.1,
      an = -0.3 - 0.9 * A;
    if (OK(cx, cyy, W * 0.02)) {
      c.save();
      c.translate(cx, cyy);
      c.rotate(an);
      c.lineWidth = lw * 1.2;
      gothicCross(c, W * 0.07, ink, paper);
      c.beginPath();
      const s = W * 0.07;
      for (let k = 0; k < 9; k++) {
        const y = -s * 0.6 + k * s * 0.19;
        c.moveTo(-s * 0.16, y);
        c.lineTo(s * 0.16, y + s * 0.05);
      }
      c.lineWidth = lw * 0.7;
      c.stroke();
      c.restore();
    }
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const x = cx + (R(k, 874) - 0.3) * W * 0.15 * A,
        y = cyy + (R(k, 875) - 0.2) * H * 0.25 * A,
        s2 = W * (0.004 + 0.008 * R(k, 876)),
        ra = R(k, 877) * TAU;
      const P = [
        [-1, -1],
        [1, -0.7],
        [0.8, 1],
        [-0.9, 0.8],
      ].map(([q, r]) => [x + (q * cos(ra) - r * sin(ra)) * s2, y + (q * sin(ra) + r * cos(ra)) * s2]);
      outline(c, P, OK, 1, 2);
    }
    c.stroke();
    c.restore();
  }
  K.register('temple', { id: 'cathedral', label: 'Colman’s Cathedral', draw: templeCathedral });
  K.register('temple', { id: 'crosses', label: 'The Two Crosses', draw: templeCrosses });

  /* ================= ALL MY SONS (Arthur Miller, 1947; Wyndham's Theatre 2025, dir. Ivo van Hove, design Jan Versweyveld) ================= */
  // Larry's apple tree: snapped above a short stump, the trunk pivoting from upright (an=-PI/2) to lying across the stage
  function appleTree(c, O, OK, bx, by, L, an, lw, g, fall) {
    const { ink, acc, paper } = O,
      ca = cos(an),
      sa = sin(an),
      P = (s, n) => [bx + ca * s - sa * n, by + sa * s + ca * n];
    const hw = (s) => L * (0.045 - 0.022 * min(1, s / (0.55 * L))) * (1 + 0.08 * sin(s * 0.09));
    const TP = [];
    for (let k = 0; k <= 12; k++) {
      const s = (k / 12) * 0.6 * L;
      TP.push(P(s, -hw(s)));
    }
    for (let k = 12; k >= 0; k--) {
      const s = (k / 12) * 0.6 * L;
      TP.push(P(s, hw(s)));
    }
    fillP(c, TP, paper);
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    outline(c, TP, OK, 1, 3);
    // bark: rough lengthwise strokes, crowded on the shaded side
    for (let k = 0; k < 26; k++) {
      const s0 = R(k, 901) * 0.5 * L,
        l = L * (0.04 + 0.08 * R(k, 902)),
        f = R(k, 903) ** 0.6;
      const [x1, y1] = P(s0, hw(s0) * (f * 1.8 - 0.8)),
        [x2, y2] = P(min(0.6 * L, s0 + l), hw(s0 + l) * (f * 1.8 - 0.8));
      seg(c, x1, y1, x2, y2, OK, 0, 3);
    }
    // the jagged snapped butt
    const J = [0, 0.5, -0.3, 0.6, -0.5, 0.2].map((q, i) => P(q * L * 0.02, -hw(0) + (i / 5) * hw(0) * 2));
    for (let i = 1; i < J.length; i++) seg(c, J[i - 1][0], J[i - 1][1], J[i][0], J[i][1], OK, 0, 2);
    c.stroke();
    // limbs: forks off the leader, each a tapering pair of strokes
    const B = [
      [0.42, -0.55, 0.36],
      [0.5, 0.5, 0.4],
      [0.6, -0.2, 0.42],
      [0.62, 0.75, 0.28],
      [0.72, -0.7, 0.26],
      [0.78, 0.3, 0.3],
      [0.88, -0.25, 0.2],
    ];
    const tips = [];
    c.lineWidth = lw * 1.6;
    c.beginPath();
    for (const [s0, da, l] of B) {
      const [x, y] = P(s0 * L, 0),
        a2 = an + da,
        x2 = x + cos(a2) * l * L,
        y2 = y + sin(a2) * l * L;
      seg(c, x, y, x2, y2, OK, 0, 3);
      tips.push([x2, y2, a2, l * L]);
      for (const db of [-0.5, 0.45]) {
        const xm = x + (x2 - x) * 0.6,
          ym = y + (y2 - y) * 0.6,
          x3 = xm + cos(a2 + db) * l * L * 0.45,
          y3 = ym + sin(a2 + db) * l * L * 0.45;
        seg(c, xm, ym, x3, y3, OK, 0, 3);
        tips.push([x3, y3, a2 + db, l * L * 0.45]);
      }
    }
    {
      const [x, y] = P(0.6 * L, 0),
        [x2, y2] = P(L, 0);
      seg(c, x, y, x2, y2, OK, 0, 3);
      tips.push([x2, y2, an, L * 0.3]);
    }
    c.stroke();
    // leaves: small pointed loops clustered at the twig ends
    c.lineWidth = lw * 0.75;
    c.beginPath();
    tips.forEach(([x, y, a2, l], i) => {
      for (let k = 0; k < 7; k++) {
        const t = R(i * 9 + k, 904),
          lx = x - cos(a2) * l * t * 0.5 + (R(i * 9 + k, 905) - 0.5) * l * 0.35,
          ly = y - sin(a2) * l * t * 0.5 + (R(i * 9 + k, 906) - 0.5) * l * 0.35,
          la = R(i * 9 + k, 907) * TAU,
          ls = L * 0.035;
        if (!OK(lx, ly, 0)) continue;
        const ex = lx + cos(la) * ls,
          ey = ly + sin(la) * ls,
          nx = -sin(la) * ls * 0.3,
          ny = cos(la) * ls * 0.3;
        c.moveTo(lx, ly);
        c.quadraticCurveTo((lx + ex) / 2 + nx, (ly + ey) / 2 + ny, ex, ey);
        c.quadraticCurveTo((lx + ex) / 2 - nx, (ly + ey) / 2 - ny, lx, ly);
        c.moveTo(lx, ly);
        c.lineTo((lx + ex) / 2, (ly + ey) / 2);
      }
    });
    c.stroke();
    // apples still on the boughs
    c.fillStyle = acc;
    c.beginPath();
    tips.forEach(([x, y, a2, l], i) => {
      if (i % 2) return;
      const ax = x - cos(a2) * l * 0.3 + L * 0.012,
        ay = y - sin(a2) * l * 0.3 + L * 0.02,
        r = L * 0.018;
      if (OK(ax, ay, r)) {
        c.moveTo(ax + r, ay);
        c.arc(ax, ay, r, 0, TAU);
      }
    });
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.7;
    c.stroke();
  }
  function amsWyndhams(c, O) {
    const { a, p, ok, ink, acc, paper, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      A = sm(a * 1.3),
      F = frame(O, 1.5, 1, 0.56, 0.42),
      OK = mkOK(F, ok, O),
      lw = LW(O),
      g = HS(O),
      { X, Y, W, H } = F,
      U = (x) => (x - F.x0) / W,
      V = (y) => (y - F.y0) / H;
    c.save();
    F.clip(c);
    c.lineCap = 'round';
    const fl = 0.68,
      ax = X(0.64),
      ay = Y(0.3),
      ar = H * 0.16,
      dx0 = X(0.87),
      dx1 = X(0.915),
      dy0 = Y(0.24);
    // the stark, scuffed back wall: one tone of ruled hatching, plank seams, scuffs
    const inAp = (x, y) => hypot(x - ax, y - ay) < ar * 1.12,
      inDoor = (x, y) => x > dx0 - 2 && x < dx1 + 2 && y > dy0 - 2;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.75;
    c.beginPath();
    hatch(
      c,
      (x, y) => V(y) < fl && !inAp(x, y) && !inDoor(x, y),
      X(-0.02),
      Y(-0.02),
      X(1.02),
      Y(fl),
      g * 1.25,
      0,
      OK,
      5,
    );
    hatch(
      c,
      (x, y) =>
        V(y) < fl &&
        !inAp(x, y) &&
        !inDoor(x, y) &&
        sin(x * 0.031 + y * 0.012) + sin(y * 0.047 - x * 0.019) > 0.35,
      X(-0.02),
      Y(-0.02),
      X(1.02),
      Y(fl),
      g * 1.7,
      0.45,
      OK,
      5,
    );
    for (let k = 1; k < 9; k++) {
      const u = k / 9;
      seg(c, X(u), Y(-0.02), X(u), Y(fl), (x, y, r) => !inAp(x, y) && !inDoor(x, y) && OK(x, y, r), 0, 5);
    }
    c.stroke();
    c.lineWidth = lw * 0.9;
    c.globalAlpha = 0.7;
    c.beginPath();
    for (let k = 0; k < 46; k++) {
      const x = X(R(k, 911)),
        y = Y(0.06 + R(k, 912) * (fl - 0.1)),
        l = W * (0.01 + 0.03 * R(k, 913)),
        an = (R(k, 914) - 0.5) * 0.9;
      if (inAp(x, y) || inDoor(x, y)) continue;
      seg(c, x, y, x + cos(an) * l, y + sin(an) * l, OK, 0, 3);
    }
    c.stroke();
    c.globalAlpha = 1;
    // the great round aperture: a deep reveal, and inside it a light that is sun, moon and watching eye at once
    if (OK(ax, ay, 0) || true) {
      c.fillStyle = paper;
      c.beginPath();
      c.arc(ax, ay, ar, 0, TAU);
      if (paper) c.fill();
      c.lineWidth = lw * 0.8;
      c.beginPath();
      hatch(
        c,
        (x, y) => {
          const d = hypot(x - ax, y - ay),
            d2 = hypot(x - ax - ar * 0.1, y - ay - ar * 0.1);
          return d < ar && d2 > ar * 0.9;
        },
        ax - ar,
        ay - ar,
        ax + ar,
        ay + ar,
        g * 0.7,
        -0.8,
        OK,
        3,
      );
      c.stroke();
      const lr = ar * 0.72 * (0.3 + 0.7 * A);
      c.globalAlpha = 0.9;
      c.fillStyle = acc;
      c.beginPath();
      c.arc(ax + ar * 0.05, ay + ar * 0.05, lr, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.6;
      c.beginPath();
      for (let k = 0; k < 48; k++) {
        const t = (k / 48) * TAU,
          r1 = lr * 0.42,
          r2 = lr * (0.8 + 0.15 * R(k, 915));
        seg(
          c,
          ax + ar * 0.05 + cos(t) * r1,
          ay + ar * 0.05 + sin(t) * r1,
          ax + ar * 0.05 + cos(t) * r2,
          ay + ar * 0.05 + sin(t) * r2,
          OK,
          0,
          3,
        );
      }
      c.stroke();
      const px = ax + ar * 0.05 + cl(dp, -1, 1) * lr * 0.3,
        py = ay + ar * 0.05;
      c.fillStyle = ink;
      if (OK(px, py, 0)) {
        c.beginPath();
        c.arc(px, py, lr * 0.3, 0, TAU);
        c.fill();
        c.fillStyle = paper || acc;
        c.beginPath();
        c.arc(px - lr * 0.1, py - lr * 0.1, lr * 0.07, 0, TAU);
        c.fill();
      }
      c.lineWidth = max(1.2, 2 * sc);
      c.beginPath();
      trace(c, 80, (t) => [ax + cos(t * TAU) * ar, ay + sin(t * TAU) * ar], OK, 0);
      c.stroke();
      c.lineWidth = lw;
      c.beginPath();
      trace(c, 80, (t) => [ax + cos(t * TAU) * ar * 1.1, ay + sin(t * TAU) * ar * 1.1], OK, 0);
      c.stroke();
    }
    // the narrow doorway, lit from behind, a figure waiting in it before entering
    c.lineWidth = max(1, 1.6 * sc);
    c.beginPath();
    seg(c, dx0, Y(fl), dx0, dy0, OK, 0, 3);
    seg(c, dx0, dy0, dx1, dy0, OK, 0, 3);
    seg(c, dx1, dy0, dx1, Y(fl), OK, 0, 3);
    c.stroke();
    {
      const fx = (dx0 + dx1) / 2,
        fb = Y(fl),
        fh = (fb - dy0) * 0.62 * sm(A * 1.2),
        fw = (dx1 - dx0) * 0.22;
      if (fh > 2 && OK(fx, fb - fh * 0.5, 0)) {
        c.fillStyle = ink;
        c.beginPath();
        c.moveTo(fx - fw, fb);
        c.lineTo(fx - fw * 1.1, fb - fh * 0.8);
        c.lineTo(fx + fw * 1.1, fb - fh * 0.8);
        c.lineTo(fx + fw, fb);
        c.fill();
        c.beginPath();
        c.arc(fx, fb - fh * 0.9, fw * 0.65, 0, TAU);
        c.fill();
      }
    }
    // the bare stage floor: boards running back in perspective
    const vx = X(0.6),
      vy = Y(0.1);
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    seg(c, X(-0.02), Y(fl), X(1.02), Y(fl), OK, 0, 4);
    c.stroke();
    c.lineWidth = lw * 0.6;
    c.beginPath();
    for (let k = -14; k <= 16; k++) {
      const xb = X(0.6 + k * 0.07),
        t = (Y(fl) - vy) / (Y(1.02) - vy);
      seg(c, vx + (xb - vx) * t, Y(fl), xb, Y(1.02), OK, 0, 5);
    }
    for (let k = 1; k < 7; k++) {
      const y = Y(fl + (1.02 - fl) * (k / 7) ** 1.4);
      seg(c, X(-0.02), y, X(1.02), y, (x, yy, r) => HH(x >> 5, k) < 0.5 && OK(x, yy, r), 0, 5);
    }
    c.stroke();
    // the storm of the prologue: rain that thins out once the tree is down
    const fall = cl((A - 0.1) / 0.9, 0, 1) ** 2;
    c.globalAlpha = 0.15 + 0.45 * (1 - fall);
    c.lineWidth = lw * 0.6;
    c.beginPath();
    for (let k = 0; k < 70; k++) {
      const x = X(R(k, 916) * 1.1),
        y = Y(R(k, 917) * fl),
        l = H * 0.05;
      seg(c, x, y, x - l * 0.25, y + l, OK, 0, 4);
    }
    c.stroke();
    c.globalAlpha = 1;
    // Larry's apple tree, felled across the stage
    const bx = X(0.34) - dp * W * 0.01,
      by = Y(0.86),
      L = H * 0.66,
      an = -PI / 2 + fall * (PI / 2 - 0.07);
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.2;
    c.beginPath();
    const sw = L * 0.05;
    seg(c, bx - sw, by + H * 0.03, bx - sw * 0.9, by, OK, 0, 2);
    seg(c, bx + sw, by + H * 0.03, bx + sw * 0.9, by, OK, 0, 2);
    c.stroke();
    appleTree(c, O, OK, bx, by, L, an, lw, g, fall);
    if (fall > 0.9) {
      c.fillStyle = acc;
      c.beginPath();
      for (let k = 0; k < 5; k++) {
        const x = X(0.6 + k * 0.07 + R(k, 918) * 0.03),
          y = Y(0.9 + R(k, 919) * 0.08),
          r = L * 0.018;
        if (OK(x, y, r)) {
          c.moveTo(x + r, y);
          c.arc(x, y, r, 0, TAU);
        }
      }
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.7;
      c.stroke();
    }
    c.restore();
  }
  // the crime: an Allison V-1710 cylinder head with a hairline crack, the crate of them, a P-40 going down
  function p40(c, x, y, s, an, ink, paper) {
    c.save();
    c.translate(x, y);
    c.rotate(an);
    c.fillStyle = ink;
    c.strokeStyle = ink;
    const P = new Path2D();
    P.moveTo(-s * 1.05, -s * 0.02);
    P.quadraticCurveTo(-s * 1.02, -s * 0.12, -s * 0.85, -s * 0.13);
    P.lineTo(-s * 0.2, -s * 0.12);
    P.quadraticCurveTo(-s * 0.05, -s * 0.27, s * 0.12, -s * 0.14);
    P.lineTo(s * 0.75, -s * 0.07);
    P.lineTo(s * 0.9, -s * 0.36);
    P.lineTo(s * 1.02, -s * 0.36);
    P.lineTo(s * 1, -s * 0.04);
    P.lineTo(s * 0.95, s * 0.02);
    P.lineTo(s * 0.2, s * 0.08);
    P.lineTo(-s * 0.55, s * 0.1);
    P.quadraticCurveTo(-s * 0.75, s * 0.22, -s * 0.88, s * 0.12);
    P.quadraticCurveTo(-s * 1.02, s * 0.08, -s * 1.05, -s * 0.02);
    P.closePath();
    c.fill(P);
    c.beginPath();
    c.moveTo(-s * 0.45, s * 0.04);
    c.lineTo(s * 0.15, s * 0.02);
    c.lineTo(s * 0.1, s * 0.08);
    c.lineTo(-s * 0.5, s * 0.1);
    c.fill();
    c.beginPath();
    c.moveTo(s * 0.72, -s * 0.02);
    c.lineTo(s * 1, -s * 0.03);
    c.lineTo(s * 0.98, s * 0.02);
    c.lineTo(s * 0.74, s * 0.02);
    c.fill();
    c.lineWidth = max(0.6, s * 0.02);
    c.beginPath();
    c.ellipse(-s * 1.08, 0, s * 0.025, s * 0.32, 0, 0, TAU);
    c.stroke();
    if (paper) {
      c.fillStyle = paper;
      c.beginPath();
      c.moveTo(-s * 0.12, -s * 0.14);
      c.quadraticCurveTo(-s * 0.03, -s * 0.22, s * 0.08, -s * 0.14);
      c.closePath();
      c.fill();
    }
    c.restore();
  }
  function amsHeads(c, O) {
    const { a, p, ok, ink, acc, paper, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      A = sm(a * 1.3),
      F = frame(O, 1.5, 1, 0.56, 0.42),
      OK = mkOK(F, ok, O),
      lw = LW(O),
      g = HS(O),
      { X, Y, W, H } = F;
    c.save();
    F.clip(c);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // a crate of the heads at back right; 21 tally strokes chalked on its side
    const cr = [X(0.66), Y(0.3), X(0.98), Y(0.62)],
      cd = [W * 0.04, -H * 0.06];
    {
      const [x0, y0, x1, y1] = cr;
      const front = [
          [x0, y0],
          [x1, y0],
          [x1, y1],
          [x0, y1],
        ],
        top = [
          [x0, y0],
          [x0 + cd[0], y0 + cd[1]],
          [x1 + cd[0], y0 + cd[1]],
          [x1, y0],
        ];
      fillP(c, [...top, [x1 + cd[0], y0 + cd[1]], [x1 + cd[0], y1 + cd[1]], [x1, y1], [x0, y1]], paper);
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.beginPath();
      outline(c, front, OK);
      outline(c, top, OK);
      seg(c, x1 + cd[0], y0 + cd[1], x1 + cd[0], y1 + cd[1], OK, 0, 3);
      seg(c, x1 + cd[0], y1 + cd[1], x1, y1, OK, 0, 3);
      for (let k = 1; k < 4; k++) {
        const y = y0 + ((y1 - y0) * k) / 4;
        seg(c, x0, y, x1, y, OK, 0, 4);
      }
      hatch(
        c,
        (x, y) => x > x0 && x < x1 && y > y0 && y < y1 && HH(x >> 2, ((y - y0) / ((y1 - y0) / 4)) | 0) < 0.7,
        x0,
        y0,
        x1,
        y1,
        g * 1.4,
        0,
        OK,
        5,
      );
      // the stacked heads' ends showing over the top
      for (let k = 0; k < 4; k++) {
        const ex = x0 + W * 0.02 + k * W * 0.072 + cd[0] * 0.5,
          ey = y0 + cd[1] * 0.5,
          ew = W * 0.055,
          eh = H * 0.05;
        const E = [
          [ex, ey],
          [ex, ey - eh],
          [ex + ew * 0.2, ey - eh * 1.15],
          [ex + ew * 0.8, ey - eh * 1.15],
          [ex + ew, ey - eh],
          [ex + ew, ey],
        ];
        fillP(c, E, paper);
        outline(c, E, OK, 0, 2);
        const cx = ex + ew / 2,
          cy = ey - eh * 0.55;
        if (OK(cx, cy, 0)) {
          c.moveTo(cx + eh * 0.25, cy);
          c.arc(cx, cy, eh * 0.25, 0, TAU);
        }
      }
      c.stroke();
      c.lineWidth = max(1, 1.4 * sc);
      c.globalAlpha = 0.85;
      c.beginPath();
      const ty = y0 + (y1 - y0) * 0.62,
        th = (y1 - y0) * 0.22;
      let tx = x0 + W * 0.025;
      for (let k = 0; k < 21 * cl(A * 1.2, 0, 1); k++) {
        if (k % 5 == 4) {
          seg(c, tx - W * 0.04, ty + th * 0.8, tx + W * 0.004, ty + th * 0.15, OK, 0, 2);
          tx += W * 0.018;
        } else {
          seg(c, tx, ty, tx - W * 0.003, ty + th, OK, 0, 2);
          tx += W * 0.009;
        }
      }
      c.stroke();
      c.globalAlpha = 1;
    }
    // a P-40 going down at upper centre, trailing smoke back up to the right
    const pt = cl(A * 1.1, 0, 1),
      px = X(0.62 - 0.08 * pt) - dp * W * 0.04,
      py = Y(0.06 + 0.1 * pt) + dp * H * 0.03,
      ps = W * 0.075,
      pan = -0.42;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    for (let k = 0; k < 16; k++) {
      const t = k / 15,
        sx = px + ps * 0.9 * cos(pan) + t * W * 0.28,
        sy = py + ps * 0.9 * sin(pan) - t * H * 0.17 + sin(t * 7 + p * 2) * H * 0.01,
        r = W * (0.006 + 0.022 * t) * (1 + 0.2 * R(k, 921));
      trace(c, 16, (q) => [sx + cos(q * TAU) * r, sy + sin(q * TAU) * r * 0.8], OK, 0);
    }
    c.stroke();
    if (OK(px, py, ps * 0.35)) p40(c, px, py, ps, pan, ink, paper);
    // the cylinder head itself, deck face up: six combustion chambers, studs, water ports
    const hx = X(0.27),
      hy = Y(0.9),
      Lh = W * 0.64,
      dh = [W * 0.07, -H * 0.17],
      th = H * 0.085;
    const deck = [
        [hx, hy - th],
        [hx + Lh, hy - th],
        [hx + Lh + dh[0], hy - th + dh[1]],
        [hx + dh[0], hy - th + dh[1]],
      ],
      front = [
        [hx, hy - th],
        [hx + Lh, hy - th],
        [hx + Lh, hy],
        [hx, hy],
      ],
      end = [
        [hx + Lh, hy - th],
        [hx + Lh + dh[0], hy - th + dh[1]],
        [hx + Lh + dh[0], hy + dh[1]],
        [hx + Lh, hy],
      ];
    const lift = (1 - A) * H * 0.15;
    const sh = (P) => P.map(([x, y]) => [x, y + lift]);
    const D = sh(deck),
      Fr = sh(front),
      En = sh(end);
    fillP(c, [...D, ...Fr, ...En], paper);
    fillP(c, D, paper);
    fillP(c, Fr, paper);
    fillP(c, En, paper);
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    hatch(c, polyIns(Fr), ...bbox(Fr), g * 1.1, 0, OK, 4);
    tone(c, polyIns(En), bbox(En), 3, g * 0.8, OK, 3);
    const dk = (s, t) => [
      D[0][0] + (D[1][0] - D[0][0]) * s + (D[3][0] - D[0][0]) * t,
      D[0][1] + (D[3][1] - D[0][1]) * t,
    ];
    // ports on the front face: six rectangular openings with flanges
    for (let k = 0; k < 6; k++) {
      const x = Fr[0][0] + Lh * (0.07 + k * 0.155),
        y = Fr[0][1] + th * 0.2,
        pw = Lh * 0.07,
        ph = th * 0.55;
      outline(
        c,
        [
          [x, y],
          [x + pw, y],
          [x + pw, y + ph],
          [x, y + ph],
        ],
        OK,
        1,
        2,
      );
      fillP(
        c,
        [
          [x, y],
          [x + pw, y],
          [x + pw, y + ph],
          [x, y + ph],
        ],
        null,
      );
    }
    c.stroke();
    c.fillStyle = ink;
    c.beginPath();
    for (let k = 0; k < 6; k++) {
      const x = Fr[0][0] + Lh * (0.07 + k * 0.155) + Lh * 0.012,
        y = Fr[0][1] + th * 0.32,
        pw = Lh * 0.046,
        ph = th * 0.3;
      if (OK(x, y, 0)) c.rect(x, y, pw, ph);
    }
    c.fill();
    c.lineWidth = max(1, 1.4 * sc);
    c.beginPath();
    outline(c, D, OK, 1, 3);
    outline(c, Fr, OK, 1, 3);
    outline(c, En, OK, 1, 3);
    c.stroke();
    c.lineWidth = lw * 0.8;
    c.beginPath();
    const ch = [];
    for (let k = 0; k < 6; k++) {
      const [cx, cy] = dk(0.09 + k * 0.164, 0.5),
        rx = Lh * 0.058,
        ry = -dh[1] * 0.3;
      ch.push([cx, cy, rx, ry]);
      trace(c, 40, (t) => [cx + cos(t * TAU) * rx, cy + sin(t * TAU) * ry], OK, 0);
      trace(c, 40, (t) => [cx + cos(t * TAU) * rx * 0.88, cy + sin(t * TAU) * ry * 0.88], OK, 0);
      for (const [vx, vy] of [
        [-0.35, -0.1],
        [0.35, -0.1],
        [-0.35, 0.35],
        [0.35, 0.35],
      ]) {
        const x = cx + vx * rx,
          y = cy + vy * ry,
          r = rx * 0.2;
        trace(c, 16, (t) => [x + cos(t * TAU) * r, y + sin(t * TAU) * r * 0.55], OK, 0);
      }
      for (const t2 of [0.12, 0.88]) {
        const [sx, sy] = dk(0.007 + k * 0.164, t2),
          r = rx * 0.12;
        trace(c, 10, (t) => [sx + cos(t * TAU) * r, sy + sin(t * TAU) * r * 0.6], OK, 0);
      }
    }
    c.stroke();
    c.lineWidth = lw * 0.5;
    c.beginPath();
    hatch(
      c,
      (x, y) => {
        for (const [cx, cy, rx, ry] of ch) {
          const ex = (x - cx) / rx,
            ey = (y - cy) / ry;
          if (ex * ex + ey * ey < 0.75 && ex + ey > -0.2) return true;
        }
        return false;
      },
      hx,
      hy - th + dh[1] + lift,
      hx + Lh + dh[0],
      hy - th + lift,
      g * 0.6,
      -0.4,
      OK,
      2,
    );
    c.stroke();
    // the crack: a hairline running from chamber three across the bridge into four, drawn on as the entry arrives
    const [c3x, c3y, c3r] = ch[2],
      [c4x] = ch[3],
      cn = 14,
      cp = [];
    for (let k = 0; k <= cn; k++) {
      const t = k / cn,
        x = c3x + c3r * 0.85 + (c4x - c3x - c3r * 1.7) * t,
        y = c3y - dh[1] * 0.05 + (R(k, 922) - 0.5) * -dh[1] * 0.12;
      cp.push([x, y]);
    }
    const cA = sm(cl((A - 0.35) / 0.6, 0, 1));
    c.strokeStyle = acc;
    c.lineWidth = max(1.1, 1.7 * sc);
    c.beginPath();
    for (let k = 1; k <= cn * cA; k++) seg(c, cp[k - 1][0], cp[k - 1][1], cp[k][0], cp[k][1], OK, 0, 2);
    if (cA > 0.6) {
      const [bx, by] = cp[6];
      seg(c, bx, by, bx + Lh * 0.01, by + dh[1] * 0.12, OK, 0, 2);
      seg(c, bx + Lh * 0.01, by + dh[1] * 0.12, bx + Lh * 0.004, by + dh[1] * 0.2, OK, 0, 2);
    }
    c.stroke();
    c.restore();
  }
  K.register('allmysons', { id: 'wyndhams', label: 'The Felled Tree', draw: amsWyndhams });
  K.register('allmysons', { id: 'heads', label: 'Cracked Heads', draw: amsHeads });

  /* ================= LES MISÉRABLES (Schönberg & Boublil; RSC/Mackintosh 1985, design John Napier) ================= */
  function lmWheel(c, x, y, r, an, OK) {
    trace(c, 36, (t) => [x + cos(t * TAU) * r, y + sin(t * TAU) * r], OK, 0);
    trace(c, 36, (t) => [x + cos(t * TAU) * r * 0.86, y + sin(t * TAU) * r * 0.86], OK, 0);
    for (let k = 0; k < 12; k++) {
      const t = an + (k / 12) * TAU;
      seg(c, x + cos(t) * r * 0.14, y + sin(t) * r * 0.14, x + cos(t) * r * 0.86, y + sin(t) * r * 0.86, OK, 0, 3);
    }
    trace(c, 12, (t) => [x + cos(t * TAU) * r * 0.14, y + sin(t * TAU) * r * 0.14], OK, 0);
  }
  function lmBarricade(c, O) {
    const { a, p, ok, ink, acc, paper, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      A = sm(a * 1.2),
      F = frame(O, 1.5, 1, 0.56, 0.42),
      OK = mkOK(F, ok, O),
      lw = LW(O),
      g = HS(O),
      { X, Y, W, H } = F,
      U = (x) => (x - F.x0) / W,
      V = (y) => (y - F.y0) / H;
    c.save();
    F.clip(c);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // a smoky Paris night over a narrow street of tall houses, 1832
    const vx = X(0.6),
      vy = Y(0.5),
      fl = 0.84;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.75;
    c.beginPath();
    hatch(
      c,
      (x, y) => V(y) < 0.5 && sin(x * 0.05 + y * 0.09) + sin(x * 0.023 - y * 0.04) > -1.2,
      X(-0.02),
      Y(-0.02),
      X(1.02),
      Y(0.5),
      g * 1.3,
      0,
      OK,
      6,
    );
    hatch(
      c,
      (x, y) => V(y) < 0.22 + 0.06 * sin(U(x) * 9 + p),
      X(-0.02),
      Y(-0.02),
      X(1.02),
      Y(0.3),
      g * 1.6,
      0.5,
      OK,
      6,
    );
    c.stroke();
    const facade = (side) => {
      const xn = side > 0 ? X(1.04) : X(0.2),
        xf = side > 0 ? X(0.74) : X(0.48),
        tn = Y(-0.08),
        tf = Y(0.22),
        bn = Y(fl),
        bf = Y(0.58);
      return {
        xn,
        xf,
        tn,
        tf,
        bn,
        bf,
        at: (t, v) => {
          const x = xn + (xf - xn) * t,
            tp = tn + (tf - tn) * t,
            bt = bn + (bf - bn) * t;
          return [x, tp + (bt - tp) * v];
        },
      };
    };
    for (const side of [1, -1]) {
      const fc = facade(side);
      const P = [
        [fc.xn, fc.tn],
        [fc.xf, fc.tf],
        [fc.xf, fc.bf],
        [fc.xn, fc.bn],
      ];
      fillP(c, P, paper);
      c.beginPath();
      tone(c, polyIns(P), bbox(P), side > 0 ? 1 : 2, g, OK, 4);
      const cols = side > 0 ? [0.06, 0.3, 0.5, 0.66, 0.78, 0.87] : [0.1, 0.36, 0.56, 0.72, 0.84];
      for (const t0 of cols) {
        const t1 = t0 + (1 - t0) * 0.11;
        for (const v0 of [0.08, 0.27, 0.46, 0.65]) {
          const Q = [fc.at(t0, v0), fc.at(t1, v0), fc.at(t1, v0 + 0.12), fc.at(t0, v0 + 0.12)];
          fillP(c, Q, paper);
          outline(c, Q, OK, 1, 3);
          const ins = polyIns(Q);
          vhatch(
            c,
            ins,
            min(Q[0][0], Q[1][0]),
            min(Q[0][1], Q[1][1]),
            max(Q[0][0], Q[1][0]),
            max(Q[2][1], Q[3][1]),
            g * 0.9,
            OK,
            3,
          );
        }
      }
      outline(c, P, OK, 1, 4);
      for (const v of [0.04, 0.235, 0.425, 0.615, 0.805]) {
        const [x1, y1] = fc.at(0, v),
          [x2, y2] = fc.at(1, v);
        seg(c, x1, y1, x2, y2, OK, 0, 4);
      }
      c.stroke();
    }
    // far houses closing the street, chimneys
    c.beginPath();
    const fx0 = X(0.48),
      fx1 = X(0.74);
    for (let k = 0; k < 6; k++) {
      const x = fx0 + ((fx1 - fx0) * k) / 6,
        w2 = (fx1 - fx0) / 6,
        t = Y(0.24 + 0.05 * R(k, 931));
      outline(
        c,
        [
          [x, Y(0.58)],
          [x, t],
          [x + w2, t],
          [x + w2, Y(0.58)],
        ],
        OK,
        0,
        3,
      );
      seg(c, x + w2 * 0.6, t, x + w2 * 0.6, t - H * 0.03, OK, 0, 2);
      for (const v of [0.32, 0.42]) seg(c, x + w2 * 0.3, Y(v), x + w2 * 0.3, Y(v + 0.04), OK, 0, 2);
    }
    c.stroke();
    // the revolve: a great turntable in the floor, its edge marks turning as you scroll
    const rx = X(0.66),
      ry = Y(0.93),
      rrx = W * 0.46,
      rry = H * 0.08;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    trace(c, 90, (t) => [rx + cos(t * TAU) * rrx, ry + sin(t * TAU) * rry], OK, 0);
    trace(c, 90, (t) => [rx + cos(t * TAU) * rrx * 1.04, ry + sin(t * TAU) * rry * 1.08], OK, 0);
    for (let k = 0; k < 36; k++) {
      const t = (k / 36) * TAU + dp * 0.9;
      if (sin(t) < 0) continue;
      seg(c, rx + cos(t) * rrx, ry + sin(t) * rry, rx + cos(t) * rrx * 1.04, ry + sin(t) * rry * 1.08, OK, 0, 2);
    }
    c.stroke();
    c.lineWidth = lw * 0.6;
    c.beginPath();
    for (let k = 1; k < 6; k++) {
      const y = Y(fl + ((1.02 - fl) * k) / 6);
      seg(
        c,
        X(-0.02),
        y,
        X(1.02),
        y,
        (x, yy, r) => OK(x, yy, r) && ((x - rx) / rrx) ** 2 + ((yy - ry) / rry) ** 2 > 1.1,
        0,
        5,
      );
    }
    c.stroke();
    // the barricade: street furniture heaped into a ridge, each piece dropping into place as the entry arrives
    const ap = [X(0.67) + dp * W * 0.02, Y(0.3)],
      bl = X(0.34),
      br = X(1.0),
      bb = Y(0.9),
      N = 30,
      items = [];
    for (let k = 0; k < N; k++) {
      const v = R(k, 932),
        u = R(k, 933),
        y = ap[1] + (bb - ap[1]) * (0.12 + 0.88 * v),
        hx = (y - ap[1]) / (bb - ap[1]),
        x = ap[0] + (((u - 0.5) * 2 * (ap[0] - bl + (br - ap[0]))) / 2) * hx + (R(k, 934) - 0.5) * W * 0.03;
      items.push({
        k,
        x,
        y,
        t: floor(R(k, 935) * 6),
        an: (R(k, 936) - 0.5) * 1.4,
        s: H * (0.06 + 0.05 * R(k, 937)) * (1 - 0.3 * (1 - hx)),
      });
    }
    items.sort((m, n) => m.y - n.y);
    const fallI = (k) => {
      const d = sm(cl(A * 1.7 - R(k, 938) * 0.7, 0, 1));
      return d;
    };
    // ridge silhouette knocked out behind the pieces
    const RP = [
      [bl, bb],
      [ap[0] - W * 0.03, ap[1] + H * 0.04],
      [ap[0] + W * 0.03, ap[1] + H * 0.03],
      [br, bb],
    ].map(([x, y]) => [x, bb - (bb - y) * A]);
    fillP(c, RP, paper);
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.7;
    c.beginPath();
    tone(c, polyIns(RP), bbox(RP), 2, g * 0.8, OK, 4);
    c.stroke();
    for (const it of items) {
      const d = fallI(it.k);
      if (d < 0.02) continue;
      const x = it.x,
        y = it.y - (1 - d) * H * 0.5,
        s = it.s;
      c.save();
      c.translate(x, y);
      c.rotate(it.an * (0.6 + 0.4 * d));
      const ok2 = (px, py, r) => {
        const t = c.getTransform();
        return OK(t.a * px + t.c * py + t.e, t.b * px + t.d * py + t.f, r);
      };
      c.globalAlpha = d;
      c.fillStyle = paper || ink;
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.beginPath();
      if (it.t == 0) {
        c.arc(0, 0, s * 0.7, 0, TAU);
        if (paper) c.fill();
        c.beginPath();
        lmWheel(c, 0, 0, s * 0.7, it.k, ok2);
      } else if (it.t == 1) {
        const P = [
          [-s * 0.4, -s * 0.9],
          [s * 0.4, -s * 0.9],
          [s * 0.4, s * 0.9],
          [-s * 0.4, s * 0.9],
        ];
        fillP(c, P, paper);
        c.beginPath();
        outline(c, P, ok2, 1, 3);
        outline(
          c,
          [
            [-s * 0.28, -s * 0.78],
            [s * 0.28, -s * 0.78],
            [s * 0.28, -s * 0.08],
            [-s * 0.28, -s * 0.08],
          ],
          ok2,
          1,
          3,
        );
        outline(
          c,
          [
            [-s * 0.28, s * 0.08],
            [s * 0.28, s * 0.08],
            [s * 0.28, s * 0.78],
            [-s * 0.28, s * 0.78],
          ],
          ok2,
          1,
          3,
        );
      } else if (it.t == 2) {
        for (const sx of [-0.18, 0.18]) seg(c, s * sx, -s * 1.1, s * sx, s * 1.1, ok2, 0, 3);
        for (let r2 = -4; r2 <= 4; r2++) seg(c, -s * 0.18, r2 * s * 0.24, s * 0.18, r2 * s * 0.24, ok2, 0, 3);
      } else if (it.t == 3) {
        const P = [
          [-s * 0.45, -s * 0.6],
          [s * 0.45, -s * 0.6],
          [s * 0.5, 0],
          [s * 0.45, s * 0.6],
          [-s * 0.45, s * 0.6],
          [-s * 0.5, 0],
        ];
        fillP(c, P, paper);
        c.beginPath();
        outline(c, P, ok2, 1, 3);
        for (const yy of [-0.35, 0.35]) seg(c, -s * 0.48, s * yy, s * 0.48, s * yy, ok2, 0, 3);
        vhatch(c, polyIns(P), -s * 0.5, -s * 0.6, s * 0.5, s * 0.6, g * 1.2, ok2, 3);
      } else if (it.t == 4) {
        seg(c, -s * 0.4, -s * 0.9, -s * 0.4, s * 0.6, ok2, 0, 3);
        seg(c, -s * 0.4, 0, s * 0.35, 0, ok2, 0, 3);
        seg(c, s * 0.35, 0, s * 0.35, s * 0.6, ok2, 0, 3);
        seg(c, -s * 0.4, s * 0.05, s * 0.3, s * 0.05, ok2, 0, 3);
        for (const yy of [-0.6, -0.3]) seg(c, -s * 0.4, s * yy, -s * 0.4 + s * 0.1, s * yy, ok2, 0, 2);
      } else {
        const P = [
          [-s * 1.1, -s * 0.09],
          [s * 1.1, -s * 0.09],
          [s * 1.1, s * 0.09],
          [-s * 1.1, s * 0.09],
        ];
        fillP(c, P, paper);
        c.beginPath();
        outline(c, P, ok2, 1, 3);
        seg(c, -s * 1.1, 0, s * 1.1, 0, ok2, 0, 4);
      }
      c.stroke();
      c.restore();
      c.globalAlpha = 1;
    }
    // the flag at the summit, red, waving
    const pole = H * 0.3 * sm(cl(A * 1.4 - 0.3, 0, 1)),
      fx = ap[0] - W * 0.01,
      fy = ap[1] + H * 0.02;
    if (pole > 2) {
      c.strokeStyle = ink;
      c.lineWidth = max(1, 1.5 * sc);
      c.beginPath();
      seg(c, fx, fy, fx + W * 0.01, fy - pole, OK, 0, 3);
      c.stroke();
      const fw = W * 0.14,
        fh = H * 0.1,
        ft = fy - pole,
        FL = [];
      for (let k = 0; k <= 12; k++) {
        const t = k / 12;
        FL.push([fx + W * 0.01 + fw * t, ft + H * 0.012 * sin(t * 5 - p * 3) * t]);
      }
      for (let k = 12; k >= 0; k--) {
        const t = k / 12;
        FL.push([fx + W * 0.01 + fw * t * 0.96, ft + fh + H * 0.016 * sin(t * 5 - p * 3 + 0.6) * t]);
      }
      if (OK(fx + fw / 2, ft + fh / 2, 0)) {
        c.fillStyle = acc;
        c.fill(pth(FL));
        c.lineWidth = lw;
        c.beginPath();
        outline(c, FL, OK, 1, 3);
        for (let k = 1; k < 4; k++) {
          const t = k / 4;
          seg(
            c,
            fx + W * 0.01 + fw * t,
            ft + H * 0.012 * sin(t * 5 - p * 3) * t + fh * 0.1,
            fx + W * 0.01 + fw * t * 0.97,
            ft + fh * 0.8,
            OK,
            0,
            3,
          );
        }
        c.stroke();
      }
    }
    // stage light raking down through the smoke
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.8;
    c.globalAlpha = 0.35 * A;
    c.beginPath();
    for (let k = 0; k < 7; k++) {
      seg(c, X(0.98 - k * 0.03), Y(-0.02), X(0.7 - k * 0.06), Y(fl), OK, 0, 6);
    }
    c.stroke();
    c.globalAlpha = 1;
    c.restore();
  }
  function lmCandle(c, O, OK, x, yb, hh, lw, g, flick) {
    const { ink, acc, paper } = O,
      PR = [
        [0, 0.17],
        [0.025, 0.17],
        [0.04, 0.14],
        [0.07, 0.12],
        [0.1, 0.07],
        [0.13, 0.055],
        [0.16, 0.08],
        [0.19, 0.05],
        [0.42, 0.035],
        [0.46, 0.06],
        [0.5, 0.035],
        [0.72, 0.032],
        [0.76, 0.055],
        [0.8, 0.035],
        [0.84, 0.045],
        [0.86, 0.11],
        [0.885, 0.11],
        [0.9, 0.05],
        [0.93, 0.04],
      ],
      Y = (v) => yb - v * hh,
      Rr = (r) => r * hh;
    const L = PR.map(([v, r]) => [x - Rr(r), Y(v)]),
      Rt = PR.map(([v, r]) => [x + Rr(r), Y(v)]).reverse(),
      P = [...L, ...Rt];
    fillP(c, P, paper);
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.7;
    c.beginPath();
    const ins = polyIns(P);
    // silver: dark on the shadow side, bright bare metal on the lit side, a reflected rim of light
    hatch(
      c,
      (px, py) => {
        if (!ins(px, py)) return false;
        const v = (yb - py) / hh;
        const r = Rr(lin(PR, v));
        const f = (px - x) / r;
        return f > 0.15 && f < 0.82;
      },
      x - Rr(0.17),
      Y(0.95),
      x + Rr(0.17),
      yb,
      g * 0.55,
      0,
      OK,
      2,
    );
    hatch(
      c,
      (px, py) => {
        if (!ins(px, py)) return false;
        const v = (yb - py) / hh;
        const r = Rr(lin(PR, v));
        const f = (px - x) / r;
        return f > 0.45 && f < 0.8;
      },
      x - Rr(0.17),
      Y(0.95),
      x + Rr(0.17),
      yb,
      g * 0.9,
      -1.4,
      OK,
      2,
    );
    hatch(
      c,
      (px, py) => {
        if (!ins(px, py)) return false;
        const v = (yb - py) / hh;
        const r = Rr(lin(PR, v));
        const f = (px - x) / r;
        return f < -0.7;
      },
      x - Rr(0.17),
      Y(0.95),
      x + Rr(0.17),
      yb,
      g * 0.7,
      0,
      OK,
      2,
    );
    c.stroke();
    c.lineWidth = lw;
    c.beginPath();
    outline(c, L, OK, 0, 2);
    outline(c, Rt, OK, 0, 2);
    for (const [v, r] of PR)
      if (r > 0.045) {
        trace(c, 20, (t) => [x + cos(t * PI) * Rr(r), Y(v) + sin(t * PI) * Rr(r) * 0.22], OK, 0);
      }
    c.stroke();
    // the candle and its flame
    const cw = Rr(0.03),
      c0 = Y(0.93),
      c1 = Y(1.25),
      CP = [
        [x - cw, c0],
        [x - cw, c1],
        [x + cw, c1],
        [x + cw, c0],
      ];
    fillP(c, CP, paper);
    c.beginPath();
    outline(c, CP, OK, 1, 2);
    seg(c, x + cw * 0.4, c1, x + cw * 0.5, c1 + hh * 0.06, OK, 0, 2);
    seg(c, x, c1, x, c1 - hh * 0.02, OK, 0, 2);
    c.stroke();
    const fh = hh * 0.1 * (1 + 0.1 * flick),
      fw = hh * 0.025,
      fy = c1 - hh * 0.02;
    if (OK(x, fy - fh * 0.5, 0)) {
      c.fillStyle = acc;
      c.beginPath();
      c.moveTo(x, fy - fh);
      c.quadraticCurveTo(x + fw * 1.6, fy - fh * 0.3, x, fy);
      c.quadraticCurveTo(x - fw * 1.6, fy - fh * 0.3, x, fy - fh);
      c.fill();
      c.lineWidth = lw * 0.7;
      c.stroke();
    }
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.7;
    c.globalAlpha = 0.45;
    c.beginPath();
    for (let k = 1; k < 4; k++) {
      const r = fh * (0.8 + k * 0.6);
      trace(c, 40, (t) => [x + cos(t * TAU) * r * 0.8, fy - fh * 0.4 + sin(t * TAU) * r], OK, 0);
    }
    c.stroke();
    c.globalAlpha = 1;
  }
  function lmCandlesticks(c, O) {
    const { a, p, ok, ink, acc, paper, sc } = O;
    if (a < 0.01) return;
    const dp = p - O.i,
      A = sm(a * 1.3),
      F = frame(O, 1.5, 1, 0.56, 0.42),
      OK = mkOK(F, ok, O),
      lw = LW(O),
      g = HS(O),
      { X, Y, W, H } = F;
    c.save();
    F.clip(c);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const tb = 0.72,
      tf = 0.84;
    // the bishop's table: dark room behind, cloth front
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.7;
    c.beginPath();
    hatch(c, (x, y) => true, X(-0.02), Y(-0.02), X(1.02), Y(tb), g * 1.2, 0, OK, 6);
    hatch(
      c,
      (x, y) => hypot((x - X(0.68)) / W, (y - Y(0.3)) / H) > 0.38,
      X(-0.02),
      Y(-0.02),
      X(1.02),
      Y(tb),
      g * 1.5,
      0.6,
      OK,
      6,
    );
    c.stroke();
    c.lineWidth = lw;
    c.beginPath();
    seg(c, X(-0.02), Y(tb), X(1.02), Y(tb), OK, 0, 4);
    seg(c, X(-0.02), Y(tf), X(1.02), Y(tf), OK, 0, 4);
    c.stroke();
    c.lineWidth = lw * 0.5;
    c.beginPath();
    hatch(c, () => true, X(-0.02), Y(tb), X(1.02), Y(tf), g * 2.2, 0, OK, 6);
    c.stroke();
    c.lineWidth = lw * 0.6;
    c.beginPath();
    for (let k = 0; k < 30; k++) {
      const u = k / 30 + 0.01 * sin(k);
      seg(c, X(u), Y(tf + 0.01), X(u + 0.004 + 0.006 * sin(k * 1.7)), Y(1.02), OK, 0, 5);
    }
    c.stroke();
    // the two silver candlesticks, rising into place, flames trembling with the scroll
    const rise = (1 - A) * H * 0.3;
    lmCandle(c, O, OK, X(0.6) - dp * W * 0.01, Y(0.77) + rise, H * 0.56, lw, g, sin(p * 5));
    lmCandle(c, O, OK, X(0.8) - dp * W * 0.02, Y(0.765) + rise * 1.2, H * 0.55, lw, g, sin(p * 5 + 2));
    // the yellow parole paper, 24601, lying on the cloth
    const px = X(0.86),
      py = Y(0.8),
      pw = W * 0.19,
      ph = H * 0.13,
      pa = -0.12 + dp * 0.03;
    c.save();
    c.translate(px, py);
    c.rotate(pa);
    const ok2 = (x, y, r) => {
      const t = c.getTransform();
      return OK(t.a * x + t.c * y + t.e, t.b * x + t.d * y + t.f, r);
    };
    if (ok2(0, 0, 0)) {
      const PP = [
        [-pw / 2, -ph / 2],
        [pw / 2, -ph / 2],
        [pw / 2, ph / 2],
        [-pw / 2, ph / 2],
      ];
      c.fillStyle = paper || acc;
      c.fill(pth(PP));
      c.globalAlpha = 0.35;
      c.fillStyle = acc;
      c.fill(pth(PP));
      c.globalAlpha = 1;
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.beginPath();
      outline(c, PP, ok2, 1, 3);
      c.stroke();
      c.lineWidth = lw * 0.6;
      c.beginPath();
      for (let k = 0; k < 4; k++) {
        const y = -ph * 0.05 + k * ph * 0.12;
        trace(
          c,
          20,
          (t) => [-pw * 0.42 + t * pw * (0.5 + 0.3 * R(k, 941)), y + sin(t * 30 + k) * ph * 0.015],
          ok2,
          0,
        );
      }
      c.stroke();
      c.fillStyle = ink;
      c.font = `${ph * 0.26}px ${K.MONO}`;
      c.textAlign = 'left';
      c.textBaseline = 'alphabetic';
      c.fillText('24601', -pw * 0.42, -ph * 0.16);
      c.strokeStyle = acc;
      c.lineWidth = lw * 1.2;
      c.beginPath();
      trace(c, 30, (t) => [pw * 0.3 + cos(t * TAU) * ph * 0.2, ph * 0.16 + sin(t * TAU) * ph * 0.2], ok2, 0);
      trace(c, 30, (t) => [pw * 0.3 + cos(t * TAU) * ph * 0.14, ph * 0.16 + sin(t * TAU) * ph * 0.14], ok2, 0);
      c.stroke();
    }
    c.restore();
    // a broken iron shackle and its chain at front left
    const sx = X(0.46),
      sy = Y(0.79),
      sr = H * 0.075;
    c.strokeStyle = ink;
    c.lineWidth = max(2.2, 3.4 * sc);
    c.beginPath();
    trace(
      c,
      30,
      (t) => {
        const an = -0.4 + t * (TAU - 1.1);
        return [sx + cos(an) * sr, sy + sin(an) * sr * 0.55];
      },
      OK,
      0,
    );
    c.stroke();
    c.lineWidth = lw;
    c.beginPath();
    trace(
      c,
      30,
      (t) => {
        const an = -0.4 + t * (TAU - 1.1);
        return [sx + cos(an) * sr * 0.78, sy + sin(an) * sr * 0.43];
      },
      OK,
      0,
    );
    c.stroke();
    c.lineWidth = max(1.3, 1.9 * sc);
    c.beginPath();
    let lx = sx - sr * 0.9,
      ly = sy + sr * 0.1;
    for (let k = 0; k < 5; k++) {
      const r1 = sr * 0.32,
        r2 = sr * 0.17,
        ang = PI + 0.25 + k * 0.08;
      const cx = lx + cos(ang) * r1 * 1.3,
        cy = ly + sin(ang) * r1 * 0.5;
      trace(
        c,
        24,
        (t) =>
          k % 2
            ? [cx + cos(t * TAU) * r1, cy + sin(t * TAU) * r2 * 0.55]
            : [cx + cos(t * TAU) * r1, cy + sin(t * TAU) * r2],
        OK,
        0,
      );
      lx = cx + cos(ang) * r1 * 0.9;
      ly = cy;
    }
    c.stroke();
    c.restore();
  }
  K.register('lesmis', { id: 'barricade', label: 'The Barricade', draw: lmBarricade });
  K.register('lesmis', { id: 'candlesticks', label: 'The Candlesticks', draw: lmCandlesticks });
})();
