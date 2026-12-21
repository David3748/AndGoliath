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
  function rowboat(c, x, y, s, an, ink, paper, ok, stand = 1) {
    if (!ok(x, y - s * 0.6, s * 1.2)) return;
    c.save();
    c.translate(x, y);
    c.rotate(an);
    // subtle water contact reflection & wake rings beneath keel
    c.save();
    c.strokeStyle = ink;
    c.lineWidth = max(0.5, s * 0.028);
    c.globalAlpha = 0.45;
    c.beginPath();
    c.ellipse(0, s * 0.24, s * 1.05, s * 0.14, 0, 0, PI);
    c.stroke();
    c.globalAlpha = 0.28;
    c.fillStyle = ink;
    c.beginPath();
    c.moveTo(-s * 0.85, s * 0.18);
    c.quadraticCurveTo(0, s * 0.56, s * 0.85, s * 0.14);
    c.quadraticCurveTo(0, s * 0.32, -s * 0.85, s * 0.18);
    c.fill();
    c.restore();
    // sculpted clinker-built hull with curved sheer and paper gunwale highlight
    c.fillStyle = ink;
    c.strokeStyle = ink;
    c.beginPath();
    c.moveTo(-s * 1.04, -s * 0.16);
    c.quadraticCurveTo(-s * 0.4, s * 0.04, s * 0.05, s * 0.04);
    c.quadraticCurveTo(s * 0.55, s * 0.03, s * 1.08, -s * 0.22);
    c.lineTo(s * 0.96, s * 0.08);
    c.quadraticCurveTo(0, s * 0.34, -s * 0.92, s * 0.07);
    c.closePath();
    c.fill();
    // crisp gunwale highlight
    if (paper) {
      c.strokeStyle = paper;
      c.lineWidth = max(0.45, s * 0.028);
      c.globalAlpha = 0.72;
      c.beginPath();
      c.moveTo(-s * 0.96, -s * 0.12);
      c.quadraticCurveTo(0, s * 0.08, s * 1.0, -s * 0.17);
      c.stroke();
      c.globalAlpha = 1;
    }
    c.fillStyle = ink;
    c.strokeStyle = ink;
    // cloaked passengers with natural shoulders & leaning posture
    const fig = (fx, hh, lean = 0, brim = 0) => {
      c.beginPath();
      c.moveTo(fx - s * 0.11, -s * 0.02);
      c.quadraticCurveTo(fx - s * 0.1, -hh * 0.55, fx + lean * s * 0.08 - s * 0.06, -hh * 0.72);
      c.lineTo(fx + lean * s * 0.08 + s * 0.06, -hh * 0.72);
      c.quadraticCurveTo(fx + s * 0.1, -hh * 0.55, fx + s * 0.11, -s * 0.02);
      c.closePath();
      c.fill();
      c.beginPath();
      c.arc(fx + lean * s * 0.1, -hh * 0.84, s * 0.07, 0, TAU);
      c.fill();
      if (brim) {
        c.beginPath();
        c.ellipse(fx + lean * s * 0.1, -hh * 0.88, s * 0.11, s * 0.024, lean * 0.2, 0, TAU);
        c.fill();
      }
    };
    fig(-s * 0.44, s * 0.52, 0.35, 1);
    fig(s * 0.02, s * 0.46, -0.25, 0);
    if (stand) {
      // dramatic standing figure bracing with raised oar/boathook
      fig(s * 0.54, s * 0.88, -0.18, 1);
      c.lineWidth = max(0.65, s * 0.036);
      c.beginPath();
      c.moveTo(s * 0.52, -s * 0.6);
      c.lineTo(s * 0.3, -s * 0.5);
      c.stroke();
      c.lineWidth = max(0.6, s * 0.03);
      c.beginPath();
      c.moveTo(s * 0.68, -s * 0.72);
      c.lineTo(s * 0.12, s * 0.34);
      c.stroke();
    }
    // dipping oars with slender shafts and flat blades + tiny splash ticks
    c.lineWidth = max(0.6, s * 0.032);
    c.beginPath();
    c.moveTo(-s * 0.38, -s * 0.28);
    c.lineTo(-s * 1.28, s * 0.17);
    c.moveTo(s * 0.04, -s * 0.24);
    c.lineTo(s * 0.96, s * 0.23);
    c.stroke();
    c.beginPath();
    c.moveTo(-s * 1.22, s * 0.14);
    c.lineTo(-s * 1.38, s * 0.23);
    c.lineTo(-s * 1.32, s * 0.27);
    c.lineTo(-s * 1.18, s * 0.18);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(s * 0.9, s * 0.2);
    c.lineTo(s * 1.06, s * 0.29);
    c.lineTo(s * 1.0, s * 0.32);
    c.lineTo(s * 0.86, s * 0.23);
    c.closePath();
    c.fill();
    c.restore();
  }
  function sailship(c, x, y, s, ink, paper, ok) {
    if (s < 1 || !ok(x, y - s, s * 1.4)) return;
    c.save();
    c.translate(x, y);
    c.fillStyle = ink;
    c.strokeStyle = ink;
    // soft reflection under hull
    c.save();
    c.globalAlpha = 0.28;
    c.lineWidth = max(0.5, s * 0.035);
    c.beginPath();
    for (let k = 1; k <= 4; k++) {
      const yy = k * s * 0.11,
        hw = s * (0.72 - k * 0.11);
      c.moveTo(-hw, yy);
      c.lineTo(hw, yy);
    }
    c.stroke();
    c.restore();
    // curved 19th-century brig hull with stern gallery & bowsprit
    c.beginPath();
    c.moveTo(-s * 0.82, -s * 0.18);
    c.quadraticCurveTo(-s * 0.1, -s * 0.09, s * 0.82, -s * 0.17);
    c.quadraticCurveTo(s * 0.72, s * 0.02, s * 0.56, s * 0.05);
    c.lineTo(-s * 0.62, s * 0.05);
    c.quadraticCurveTo(-s * 0.76, s * 0.0, -s * 0.82, -s * 0.18);
    c.closePath();
    c.fill();
    // raked masts, bowsprit, and fine rigging stays
    c.lineWidth = max(0.55, s * 0.042);
    c.beginPath();
    c.moveTo(-s * 0.24, -s * 0.1);
    c.lineTo(-s * 0.29, -s * 1.42);
    c.moveTo(s * 0.24, -s * 0.1);
    c.lineTo(s * 0.2, -s * 1.24);
    c.moveTo(s * 0.76, -s * 0.16);
    c.lineTo(s * 1.24, -s * 0.42);
    c.stroke();
    c.lineWidth = max(0.45, s * 0.024);
    c.beginPath();
    c.moveTo(-s * 0.76, -s * 0.17);
    c.lineTo(-s * 0.29, -s * 1.38);
    c.lineTo(s * 0.2, -s * 1.18);
    c.lineTo(s * 1.18, -s * 0.39);
    c.moveTo(s * 0.2, -s * 1.18);
    c.lineTo(s * 0.8, -s * 0.18);
    c.moveTo(-s * 0.29, -s * 1.38);
    c.lineTo(-s * 0.2, -s * 0.12);
    c.stroke();
    // billowing square sails (course, topsail, topgallant) on both masts
    const billowSail = (mx, yt, yb, wt, wb, bulge) => {
      c.beginPath();
      c.moveTo(s * (mx - wt), -s * yt);
      c.lineTo(s * (mx + wt), -s * yt);
      c.quadraticCurveTo(s * (mx + wb + bulge), -s * (yt + yb) * 0.5, s * (mx + wb), -s * yb);
      c.quadraticCurveTo(s * mx, -s * (yb - 0.04), s * (mx - wb), -s * yb);
      c.quadraticCurveTo(s * (mx - wb + bulge * 0.6), -s * (yt + yb) * 0.5, s * (mx - wt), -s * yt);
      c.closePath();
      c.fill();
      if (paper) {
        c.strokeStyle = paper;
        c.lineWidth = max(0.35, s * 0.02);
        c.globalAlpha = 0.45;
        c.beginPath();
        c.moveTo(s * (mx + wt * 0.75), -s * (yt - 0.03));
        c.quadraticCurveTo(s * (mx + wb * 0.85 + bulge * 0.7), -s * (yt + yb) * 0.5, s * (mx + wb * 0.75), -s * (yb + 0.02));
        c.stroke();
        c.globalAlpha = 1;
        c.strokeStyle = ink;
      }
    };
    billowSail(-0.27, 1.3, 1.06, 0.17, 0.19, 0.07);
    billowSail(-0.25, 1.0, 0.66, 0.23, 0.26, 0.1);
    billowSail(-0.24, 0.6, 0.26, 0.28, 0.3, 0.1);
    billowSail(0.2, 1.12, 0.88, 0.15, 0.17, 0.06);
    billowSail(0.22, 0.82, 0.52, 0.21, 0.23, 0.09);
    billowSail(0.23, 0.47, 0.24, 0.24, 0.25, 0.08);
    // jib sail at the bow
    c.beginPath();
    c.moveTo(s * 0.2, -s * 1.12);
    c.quadraticCurveTo(s * 0.68, -s * 0.62, s * 1.12, -s * 0.36);
    c.quadraticCurveTo(s * 0.58, -s * 0.36, s * 0.38, -s * 0.24);
    c.closePath();
    c.fill();
    // tiny streaming pennant
    c.lineWidth = max(0.45, s * 0.028);
    c.beginPath();
    c.moveTo(-s * 0.29, -s * 1.42);
    c.quadraticCurveTo(-s * 0.46, -s * 1.46, -s * 0.62, -s * 1.38);
    c.stroke();
    c.restore();
  }
  function moon(c, O, x, y, r, ok, a, veil = 0) {
    if (!ok(x, y, r) || a < 0.02) return;
    const { ink, acc, paper } = O,
      halo = O.halo || paper;
    c.save();
    // luminous outer atmospheric corona
    c.globalAlpha = a * 0.38;
    if (halo) {
      c.fillStyle = halo;
      c.beginPath();
      c.arc(x, y, r * 2.5, 0, TAU);
      c.fill();
    }
    c.strokeStyle = acc;
    c.lineWidth = LW(O, 0.55);
    c.globalAlpha = a * 0.5;
    c.beginPath();
    for (const k of [1.45, 1.95, 2.55])
      trace(c, 48, (t) => [x + cos(t * TAU) * r * k, y + sin(t * TAU) * r * k], ok, 0);
    c.stroke();
    // glowing core disc with pale reserve
    c.globalAlpha = a * 0.92;
    c.fillStyle = halo || acc;
    c.beginPath();
    c.arc(x, y, r * 1.02, 0, TAU);
    c.fill();
    c.globalAlpha = a * 0.72;
    c.fillStyle = acc;
    c.beginPath();
    c.arc(x, y, r * 0.92, 0, TAU);
    c.fill();
    // veiled crescent drift of cloud across the moon's face
    if (veil) {
      c.globalAlpha = a * 0.85;
      c.fillStyle = paper;
      c.beginPath();
      c.arc(x + r * 0.42, y - r * 0.25, r * 0.86, 0, TAU);
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = LW(O, 0.55);
      c.globalAlpha = a * 0.55;
      c.beginPath();
      c.moveTo(x - r * 1.7, y + r * 0.12);
      c.quadraticCurveTo(x - r * 0.3, y - r * 0.1, x + r * 1.4, y + r * 0.22);
      c.moveTo(x - r * 1.2, y + r * 0.48);
      c.quadraticCurveTo(x + r * 0.2, y + r * 0.3, x + r * 1.8, y + r * 0.5);
      c.stroke();
    }
    c.globalAlpha = a * 0.85;
    c.strokeStyle = ink;
    c.lineWidth = LW(O, 0.65);
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.stroke();
    c.restore();
  }

  /* ================= NORTH CAPE BY MOONLIGHT (Peder Balke, 1848; 62 x 85 cm) ================= */
  const CAPE_TOP = [
    [0.318, 0.523],
    [0.33, 0.515],
    [0.36, 0.512],
    [0.42, 0.51],
    [0.455, 0.516],
    [0.475, 0.529],
    [0.49, 0.544],
    [0.505, 0.537],
    [0.52, 0.522],
    [0.55, 0.512],
    [0.62, 0.509],
    [0.7, 0.511],
    [0.725, 0.519],
    [0.75, 0.525],
    [0.77, 0.538],
    [0.795, 0.548],
    [0.83, 0.55],
    [0.86, 0.533],
    [0.885, 0.52],
    [0.92, 0.513],
    [0.96, 0.505],
    [1.03, 0.503],
  ];
  const ISLET = [
    [0.574, 0.678],
    [0.581, 0.65],
    [0.596, 0.633],
    [0.62, 0.624],
    [0.655, 0.623],
    [0.682, 0.634],
    [0.705, 0.646],
    [0.75, 0.649],
    [0.8, 0.644],
    [0.848, 0.63],
    [0.882, 0.618],
    [0.916, 0.613],
    [0.946, 0.622],
    [0.972, 0.634],
    [1.03, 0.635],
    [1.03, 0.69],
    [0.574, 0.69],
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
    c.lineJoin = 'round';
    // --- sky: sweeping Balke storm clouds curling around a luminous misty opening behind the veiled moon
    const bx = X(0.49) + dp * W * 0.01,
      by = Y(0.22),
      brx = W * 0.21 * (0.55 + 0.45 * A),
      bry = H * 0.135 * (0.55 + 0.45 * A);
    const RT = new Float32Array(129);
    for (let i = 0; i < 129; i++) {
      const an = (i / 128) * TAU - PI,
        r = 1 + 0.17 * sin(an * 5 + 1.2 + dp * 0.35) + 0.09 * sin(an * 11 + 0.6) + 0.05 * cos(an * 3 - 0.5);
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
        hw = 0.18 + (v - 0.28) * 0.52 + (HH(x >> 3, y >> 2) - 0.5) * 0.08;
      return v > 0.27 && abs(u - 0.49) < hw;
    };
    const dark = (x, y) => {
      const u = (x - F.x0) / W,
        v = (y - F.y0) / H;
      return min(1, abs(u - 0.49) * 1.55 + max(0, 0.18 - v) * 2.4 + (u < 0.28 && v < 0.4 ? 0.25 : 0));
    };
    // curved sweeping cloud-bank strokes rather than rigid flat horizontal blinds
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.72;
    c.beginPath();
    for (let row = 0; row < ceil((hz - y0) / (g * 1.25)); row++) {
      const yb = y0 + row * g * 1.25;
      let pen = 0;
      for (let x = x0; x <= x1; x += 6) {
        const u = (x - F.x0) / W,
          v = (yb - F.y0) / H,
          arch = -exp(-((u - 0.49) ** 2) * 12) * H * 0.045 * (1 - v),
          wave = sin(u * 13 + v * 7 + row * 0.45) * g * 0.85 + sin(u * 27 - row * 0.25) * g * 0.35,
          yy = yb + arch + wave;
        if (yy < hz - 1 && !haze(x, yy) && ring(x, yy) > 0.22 && OK(x, yy, 0)) {
          pen ? c.lineTo(x, yy) : c.moveTo(x, yy);
          pen = 1;
        } else pen = 0;
      }
    }
    c.stroke();
    // light misty air lines in the bright central corridor
    c.strokeStyle = O.ink2 || ink;
    c.globalAlpha = 0.34;
    c.lineWidth = lw * 0.6;
    c.beginPath();
    hatch(c, (x, y) => haze(x, y) && ring(x, y) > 0.28, x0, y0, x1, hz - 1, g * 2.2, 0, OK, 8);
    c.stroke();
    c.strokeStyle = ink;
    // deep dramatic storm cross-hatching concentrated in upper corners and storm bellies
    c.globalAlpha = 0.82;
    c.lineWidth = lw * 0.72;
    c.beginPath();
    hatch(
      c,
      (x, y) => dark(x, y) > 0.42 && !haze(x, y) && ring(x, y) > 1.35,
      x0,
      y0,
      x1,
      hz - H * 0.14,
      g * 1.45,
      0.38,
      OK,
      6,
    );
    hatch(
      c,
      (x, y) => dark(x, y) > 0.66 && !haze(x, y) && ring(x, y) > 2.2,
      x0,
      y0,
      x1,
      hz - H * 0.18,
      g * 1.65,
      -0.46,
      OK,
      6,
    );
    c.stroke();
    c.globalAlpha = 1;
    // sculpted cumulus cloud rims around the opening — billowing layered forms, silver-lit inside
    const N = 30;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.92;
    c.beginPath();
    for (let k = 0; k < N; k++) {
      const an = (k / N) * TAU,
        r = 1 + 0.17 * sin(an * 5 + 1.2 + dp * 0.35) + 0.09 * sin(an * 11 + 0.6) + 0.05 * cos(an * 3 - 0.5),
        ex = bx + cos(an) * brx * r,
        ey = by + sin(an) * bry * r,
        rr = W * (0.015 + 0.014 * R(k, 801)) * (0.6 + 0.4 * A);
      trace(
        c,
        12,
        (t) => {
          const a2 = an + PI + (t - 0.5) * 2.15;
          return [ex + cos(a2) * rr, ey + sin(a2) * rr * 0.72];
        },
        OK,
        0,
      );
      // secondary shaded under-contour for volume
      if (sin(an) < 0.35) {
        trace(
          c,
          8,
          (t) => {
            const a2 = an + PI + (t - 0.45) * 1.4;
            return [ex + cos(an) * rr * 0.45 + cos(a2) * rr * 0.85, ey + sin(an) * rr * 0.35 + sin(a2) * rr * 0.55];
          },
          OK,
          0,
        );
      }
    }
    // lower drifting cloud banks resting across the moonlit aperture
    for (let k = 0; k < 8; k++) {
      const ex = X(0.32 + k * 0.048 + R(k, 802) * 0.02),
        ey = Y(0.32 + R(k, 803) * 0.045),
        rr = W * (0.015 + 0.015 * R(k, 804)) * A;
      if (rr < 1) continue;
      trace(
        c,
        12,
        (t) => {
          const a2 = PI + t * PI;
          return [ex + cos(a2) * rr, ey + sin(a2) * rr * 0.6];
        },
        OK,
        0,
      );
    }
    c.stroke();
    // warm silver-pink moonlight catching the inner lips of the cloud break
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.95;
    c.globalAlpha = 0.72 * A;
    c.beginPath();
    for (let k = 0; k < N; k++) {
      const an = (k / N) * TAU;
      if (sin(an) < -0.45) continue;
      const r = (1 + 0.17 * sin(an * 5 + 1.2 + dp * 0.35) + 0.09 * sin(an * 11 + 0.6) + 0.05 * cos(an * 3 - 0.5)) * 0.93,
        ex = bx + cos(an) * brx * r,
        ey = by + sin(an) * bry * r;
      trace(
        c,
        8,
        (t) => {
          const a2 = an + PI + (t - 0.5) * 1.5;
          return [ex + cos(a2) * W * 0.011, ey + sin(a2) * W * 0.008];
        },
        OK,
        0,
      );
    }
    c.stroke();
    // delicate, broken atmospheric shafts of moonlight (subtle, fading toward the horizon)
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.65;
    c.globalAlpha = 0.24 * A;
    c.beginPath();
    for (let k = 0; k < 7; k++) {
      const u = 0.37 + k * 0.04,
        ub = 0.24 + k * 0.085,
        ya = Y(0.32 + (k % 2) * 0.03),
        yb = Y(0.5 + (k % 3) * 0.04);
      seg(c, X(u), ya, X(ub), yb, (x, y, r) => OK(x, y, r) && HH(x >> 3, y >> 3) < 0.78, 0, 5);
    }
    c.stroke();
    c.globalAlpha = 1;
    // the high veiled moon glowing inside the cloud break
    moon(c, O, X(0.456) - dp * W * 0.008, Y(0.118) + (1 - A) * H * 0.05, max(3.2, W * 0.016), OK, sm(A * 1.4), 1);
    // --- far sails receding on the misty left horizon
    c.fillStyle = ink;
    for (const [u, s] of [
      [0.082, 0.014],
      [0.106, 0.0095],
      [0.132, 0.0065],
    ]) {
      const x = X(u),
        y = hz - 1,
        k = W * s;
      if (OK(x, y - k, k)) {
        c.beginPath();
        c.moveTo(x - k * 0.52, y);
        c.lineTo(x + k * 0.62, y);
        c.lineTo(x + k * 0.4, y - k * 0.22);
        c.lineTo(x - k * 0.4, y - k * 0.22);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(x - k * 0.08, y - k * 0.2);
        c.lineTo(x + k * 0.04, y - k * 1.85);
        c.quadraticCurveTo(x + k * 0.55, y - k * 0.9, x + k * 0.45, y - k * 0.25);
        c.closePath();
        c.fill();
        c.globalAlpha = 0.25;
        c.fillRect(x - k * 0.35, y + 1, k * 0.7, k * 0.25);
        c.globalAlpha = 1;
      }
    }
    // --- the North Cape plateau: monumental dark basalt cliffs with vertical fissures, buttresses & rim snow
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
        return d < H * 0.02 * (0.45 + 0.55 * sin(u * 85)) && sin(u * 42 + 0.8) > -0.15;
      };
      // dark stratified basalt base shading, fading gently into sea mist at the base
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.75;
      c.beginPath();
      hatch(
        c,
        (x, y) => inC(x, y) && !snow(x, y) && (y < Y(0.642) || HH(x >> 1, y) < (hz - y) / (hz - Y(0.642))),
        xl,
        Y(0.49),
        x1,
        hz,
        g * 0.76,
        0,
        OK,
        4,
      );
      // deep shadowed cliff walls & promontories
      hatch(
        c,
        (x, y) => {
          const u = (x - F.x0) / W;
          return inC(x, y) && !snow(x, y) && (u < 0.375 || (u > 0.45 && u < 0.525) || (u > 0.72 && u < 0.85));
        },
        xl,
        Y(0.49),
        x1,
        hz - H * 0.02,
        g * 0.95,
        -1.9,
        OK,
        4,
      );
      // crisp angular vertical cliff ribs and talus chutes
      for (let k = 0; k < 58; k++) {
        const u = 0.324 + R(k, 811) * 0.7,
          yt = capeTop(u) + H * (0.01 + R(k, 812) * 0.025),
          l = H * (0.045 + R(k, 813) * 0.1),
          x = X(u),
          tilt = (k % 3 === 0 ? -0.008 : 0.005) * W;
        seg(c, x, yt, x + tilt, min(Y(0.652), yt + l), OK, 0, 3);
      }
      // sweeping diagonal shadow planes beneath the central saddle & sheer prow
      hatch(c, (x, y) => inC(x, y) && x < X(0.352), xl, Y(0.49), X(0.355), hz, g * 0.82, -2.5, OK, 3);
      c.stroke();
      // soft sea-mist veil hugging the waterline of the cliff
      c.strokeStyle = O.acc2 || paper;
      c.lineWidth = lw * 1.15;
      c.globalAlpha = 0.36;
      c.beginPath();
      for (let k = 0; k < 10; k++) {
        const ux = 0.33 + k * 0.068,
          yy = hz - H * (0.006 + R(k, 818) * 0.014);
        seg(c, X(ux), yy, X(ux + 0.055), yy, OK, 0, 4);
      }
      c.stroke();
      c.globalAlpha = 1;
      // assertive cliff silhouette & plateau rim
      c.strokeStyle = ink;
      c.lineWidth = max(0.85, 1.15 * sc);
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
      // moonlit silver-rose rim glow along the flat snow-dusted cape crest
      c.strokeStyle = acc;
      c.lineWidth = lw * 1.1;
      c.globalAlpha = 0.82;
      c.beginPath();
      for (let k = 0; k < 16; k++) {
        const u = 0.325 + k * 0.044 + R(k, 814) * 0.015;
        trace(
          c,
          6,
          (t) => {
            const uu = u + t * 0.024;
            return [X(uu), capeTop(uu) + 1.4 * sc];
          },
          OK,
          0,
        );
      }
      c.stroke();
      c.globalAlpha = 1;
    }
    // --- islet and the two-masted brig silhouetted against the sea mist
    if (full) {
      const IP = M(F, ISLET).map(([x, y]) => [x, hz - (hz - y) * sm(A * 1.3)]);
      fillP(c, IP, paper);
      const insI = polyIns(IP);
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      tone(c, insI, bbox(IP), 3, g * 0.72, OK, 3);
      c.stroke();
      c.lineWidth = max(0.8, 1.05 * sc);
      c.beginPath();
      outline(c, IP.slice(0, -2), OK, 0, 3);
      c.stroke();
      sailship(c, X(0.812) - dp * W * 0.004, Y(0.671), W * 0.048 * sm(A * 1.2), ink, paper, OK);
    }
    // --- sea: silky perspective wind-swells; dancing broken ribbon of moonlight glitter
    const SE = new Path2D(),
      GL = new Path2D(),
      GLW = new Path2D(),
      bot = F.Y(1.02),
      n = max(14, round((bot - hz) / (g * 1.08)));
    const glitterHalf = (v) => {
      const t = max(0, (v - 0.676) / 0.34);
      return 0.014 + t * 0.095 + sin(v * 65) * 0.007;
    };
    const gcenter = (v) => 0.464 + sin(v * 34 + p * 1.8) * 0.006;
    const isGlitter = (u, v) =>
      (v < 0.702 && u > 0.24 && u < 0.56 && HH((u * 120) | 0, (v * 220) | 0) < 0.72) ||
      abs(u - gcenter(v)) < glitterHalf(v);
    for (let k = 1; k <= n; k++) {
      const f = k / n,
        y = hz + (bot - hz) * f ** 1.48,
        v = (y - F.y0) / H,
        amp = (0.35 + f * 2.5) * sc,
        wl = W * (0.014 + f * 0.036);
      let pen = 0;
      for (let x = x0; x <= x1; x += 6) {
        const u = (x - F.x0) / W,
          yy = y + amp * sin(x / wl + p * 2 + k * 1.85) + amp * 0.35 * cos(x / (wl * 0.47) - k * 1.3),
          gl = isGlitter(u, v),
          isl = full && u > 0.574 && v < 0.735;
        if (!gl && !isl && OK(x, yy, 0)) {
          pen ? SE.lineTo(x, yy) : SE.moveTo(x, yy);
          pen = 1;
        } else pen = 0;
        if (gl && OK(x, yy, 0)) {
          const core = abs(u - gcenter(v)) < glitterHalf(v) * 0.45,
            hval = HH(x >> 1, k * 7);
          if (hval < (core ? 0.8 : 0.48) * A) {
            const len = g * (0.85 + HH(k * 3, x) * 2.6) * (0.7 + f * 1.15);
            if (OK(x + len, yy, 0)) {
              const target = core && hval < 0.32 ? GLW : GL;
              target.moveTo(x, yy);
              target.lineTo(x + len, yy);
            }
          }
        }
      }
      // soft shaded reflection below the rocky islet
      if (full && v < 0.755) {
        pen = 0;
        for (let x = X(0.576); x <= x1; x += 5) {
          const yy = y + g * 0.42;
          if (OK(x, yy, 0)) {
            pen ? SE.lineTo(x, yy) : SE.moveTo(x, yy);
            pen = 1;
          } else pen = 0;
        }
      }
      // denser intermediate ripple troughs in the foreground sea
      if (f > 0.46) {
        pen = 0;
        for (let x = x0; x <= x1; x += 6) {
          const u = (x - F.x0) / W,
            yy = y + g * 0.48 + amp * 0.9 * sin(x / wl + p * 2 + k + 0.7);
          if (!isGlitter(u, v) && OK(x, yy, 0)) {
            pen ? SE.lineTo(x, yy) : SE.moveTo(x, yy);
            pen = 1;
          } else pen = 0;
        }
      }
    }
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.78;
    c.stroke(SE);
    // warm luminous moonlit glitter echoed in cool cyan highlights + acc bars
    c.strokeStyle = acc;
    c.lineWidth = max(0.75, 1.05 * sc);
    c.globalAlpha = 0.88 * sm(A * 1.5);
    c.stroke(GL);
    c.strokeStyle = O.acc2 || O.halo || paper || acc;
    c.lineWidth = max(0.85, 1.2 * sc);
    c.globalAlpha = 0.78 * sm(A * 1.5);
    c.stroke(GLW);
    c.globalAlpha = 1;
    // --- the rowing boat with three men (one standing) crossing the glitter path; distant skiff left
    if (full && A > 0.3) {
      rowboat(
        c,
        X(0.466) - dp * W * 0.03,
        Y(0.768),
        W * 0.048 * sm((A - 0.3) * 1.6),
        sin(p * 2.2) * 0.045,
        ink,
        paper,
        OK,
        1,
      );
      const sx = X(0.052) - dp * W * 0.04,
        sy = Y(0.768),
        ss = W * 0.017;
      if (OK(sx, sy, ss * 1.5)) {
        c.fillStyle = ink;
        c.strokeStyle = ink;
        c.beginPath();
        c.moveTo(sx - ss, sy);
        c.quadraticCurveTo(sx, sy + ss * 0.32, sx + ss, sy - ss * 0.08);
        c.lineTo(sx + ss * 0.85, sy + ss * 0.12);
        c.quadraticCurveTo(sx, sy + ss * 0.42, sx - ss * 0.85, sy + ss * 0.1);
        c.closePath();
        c.fill();
        c.beginPath();
        c.arc(sx, sy - ss * 0.56, ss * 0.18, 0, TAU);
        c.fill();
        c.beginPath();
        c.moveTo(sx - ss * 0.22, sy);
        c.lineTo(sx - ss * 0.16, sy - ss * 0.45);
        c.lineTo(sx + ss * 0.16, sy - ss * 0.45);
        c.lineTo(sx + ss * 0.22, sy);
        c.fill();
        c.lineWidth = lw * 0.65;
        c.beginPath();
        c.moveTo(sx - ss * 0.1, sy - ss * 0.28);
        c.lineTo(sx - ss * 1.15, sy + ss * 0.25);
        c.stroke();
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

  K.register('northcape', { id: 'moonlight', label: 'Balke’s Moonlight', draw: northMoon });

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
    [0.258, -0.03],
    [0.272, 0.04],
    [0.264, 0.11],
    [0.248, 0.165],
    [0.278, 0.22],
    [0.27, 0.29],
    [0.294, 0.365],
    [0.285, 0.43],
    [0.314, 0.495],
    [0.302, 0.56],
    [0.33, 0.625],
    [0.354, 0.688],
    [0.368, 0.735],
    [0.392, 0.778],
    [-0.03, 0.778],
  ];
  const SN_ROCK = [
    [0.345, 0.778],
    [0.362, 0.722],
    [0.378, 0.702],
    [0.394, 0.674],
    [0.415, 0.668],
    [0.432, 0.648],
    [0.45, 0.622],
    [0.459, 0.612],
    [0.47, 0.613],
    [0.479, 0.632],
    [0.496, 0.632],
    [0.514, 0.649],
    [0.538, 0.646],
    [0.558, 0.672],
    [0.578, 0.69],
    [0.602, 0.726],
    [0.638, 0.778],
  ];
  const SN_SHORE = [
    [-0.02, 0.94],
    [0.14, 0.946],
    [0.28, 0.942],
    [0.4, 0.934],
    [0.48, 0.908],
    [0.56, 0.884],
    [0.64, 0.854],
    [0.72, 0.822],
    [0.8, 0.8],
    [0.89, 0.788],
    [1.03, 0.78],
  ];
  function deer(c, x, y, s, ink, ok, ant, face = -1, graze = 0) {
    if (!ok(x, y - s * 0.5, s * 0.9)) return;
    c.save();
    c.translate(x, y);
    c.scale(face, 1);
    c.fillStyle = ink;
    c.strokeStyle = ink;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // sculpted torso with chest curve and haunch
    c.beginPath();
    c.moveTo(-s * 0.4, -s * 0.5);
    c.quadraticCurveTo(-s * 0.46, -s * 0.66, -s * 0.24, -s * 0.71);
    c.quadraticCurveTo(s * 0.04, -s * 0.68, s * 0.26, -s * 0.73);
    c.quadraticCurveTo(s * 0.43, -s * 0.68, s * 0.36, -s * 0.47);
    c.quadraticCurveTo(s * 0.08, -s * 0.39, -s * 0.2, -s * 0.44);
    c.closePath();
    c.fill();
    // tiny white-free tail flick
    c.beginPath();
    c.moveTo(-s * 0.4, -s * 0.62);
    c.lineTo(-s * 0.51, -s * 0.56);
    c.lineTo(-s * 0.42, -s * 0.5);
    c.fill();
    // graceful neck & head (alert vs grazing)
    const hx = graze ? s * 0.64 : s * 0.52,
      hy = graze ? -s * 0.56 : -s * 1.02;
    c.beginPath();
    c.moveTo(s * 0.24, -s * 0.69);
    c.quadraticCurveTo(s * 0.42, graze ? -s * 0.62 : -s * 0.88, hx - s * 0.04, hy + s * 0.04);
    c.lineTo(hx + s * 0.06, hy + s * 0.06);
    c.quadraticCurveTo(s * 0.42, -s * 0.54, s * 0.34, -s * 0.48);
    c.closePath();
    c.fill();
    c.beginPath();
    c.ellipse(hx + s * 0.07, hy, s * 0.14, s * 0.062, graze ? 0.85 : 0.28, 0, TAU);
    c.fill();
    // ear
    c.beginPath();
    c.moveTo(hx - s * 0.02, hy - s * 0.04);
    c.lineTo(hx - s * 0.1, hy - s * 0.17);
    c.lineTo(hx + s * 0.02, hy - s * 0.07);
    c.fill();
    // slender jointed legs
    c.lineWidth = max(0.55, s * 0.062);
    c.beginPath();
    c.moveTo(-s * 0.34, -s * 0.5);
    c.lineTo(-s * 0.39, -s * 0.24);
    c.lineTo(-s * 0.33, 0);
    c.moveTo(-s * 0.2, -s * 0.48);
    c.lineTo(-s * 0.22, -s * 0.22);
    c.lineTo(-s * 0.16, 0);
    c.moveTo(s * 0.22, -s * 0.48);
    c.lineTo(s * 0.24, -s * 0.23);
    c.lineTo(s * 0.2, 0);
    c.moveTo(s * 0.32, -s * 0.48);
    c.lineTo(s * 0.36, -s * 0.22);
    c.lineTo(s * 0.38, 0);
    if (ant && !graze) {
      c.lineWidth = max(0.45, s * 0.042);
      c.moveTo(hx - s * 0.01, hy - s * 0.06);
      c.quadraticCurveTo(hx - s * 0.12, hy - s * 0.28, hx - s * 0.24, hy - s * 0.42);
      c.moveTo(hx - s * 0.09, hy - s * 0.24);
      c.lineTo(hx + s * 0.06, hy - s * 0.39);
      c.moveTo(hx - s * 0.16, hy - s * 0.32);
      c.lineTo(hx - s * 0.28, hy - s * 0.28);
      c.moveTo(hx - s * 0.02, hy - s * 0.18);
      c.lineTo(hx + s * 0.1, hy - s * 0.22);
    }
    c.stroke();
    c.restore();
  }
  function conifer(c, x, yb, h, wd, ink, ink2, paper, ok, g, lw, seed = 1) {
    const T = new Path2D(),
      B = new Path2D(),
      S = new Path2D();
    const lean = (R(seed, 881) - 0.5) * wd * 0.12;
    const n = max(8, round(h / (g * 1.15)));
    // soft dark interior silhouette so tree reads cleanly at phone size
    if (paper) {
      c.fillStyle = paper;
      c.beginPath();
      c.moveTo(x - wd * 0.42, yb - h * 0.06);
      c.quadraticCurveTo(x + lean * 0.5, yb - h * 0.58, x + lean, yb - h * 1.01);
      c.quadraticCurveTo(x + lean * 0.5 + wd * 0.14, yb - h * 0.58, x + wd * 0.42, yb - h * 0.06);
      c.closePath();
      c.fill();
    }
    // layered drooping Sierra fir/ponderosa boughs with irregular breaks
    for (let k = 0; k < n; k++) {
      const t = k / n,
        cx = x + lean * t,
        y = yb - h * 0.06 - t * h * 0.94,
        env = (1 - t) ** 0.78,
        jag = 0.62 + 0.52 * R(seed * 31 + k, 882),
        hwL = wd * 0.52 * env * jag,
        hwR = wd * 0.52 * env * (0.62 + 0.52 * R(seed * 37 + k, 883)),
        droop = g * (1.2 + 1.4 * env);
      if (ok(cx - hwL * 0.6, y, 0) && ok(cx + hwR * 0.6, y, 0)) {
        // sunlit left edge (lighter/primary ink), shaded right bough (denser)
        B.moveTo(cx - hwL, y + droop * 0.95);
        B.quadraticCurveTo(cx - hwL * 0.48, y + droop * 0.55, cx - hwL * 0.08, y - droop * 0.15);
        B.lineTo(cx, y - droop * 0.45);
        B.lineTo(cx + hwR * 0.1, y - droop * 0.12);
        B.quadraticCurveTo(cx + hwR * 0.52, y + droop * 0.58, cx + hwR, y + droop);
        // subtle fine needle tufts hanging underneath right (shadowed) bough
        for (let q = 0; q < 3; q++) {
          const ft = 0.25 + q * 0.28;
          S.moveTo(cx + hwR * ft, y + droop * (ft * 0.7));
          S.lineTo(cx + hwR * ft + g * 0.12, y + droop * (ft * 0.7 + 0.45));
          if (q < 2) {
            S.moveTo(cx - hwL * ft, y + droop * (ft * 0.65));
            S.lineTo(cx - hwL * ft - g * 0.1, y + droop * (ft * 0.65 + 0.36));
          }
        }
      }
    }
    // tapered trunk
    let pen = 0;
    for (let s = 0; s <= 16; s++) {
      const t = s / 16,
        xx = x + lean * t,
        yy = yb - h * t * 0.96;
      if (ok(xx, yy, 0)) {
        pen ? T.lineTo(xx, yy) : T.moveTo(xx, yy);
        pen = 1;
      } else pen = 0;
    }
    c.lineWidth = lw * 0.72;
    c.strokeStyle = ink2;
    c.stroke(S);
    c.lineWidth = lw * 0.96;
    c.strokeStyle = ink;
    c.stroke(B);
    c.lineWidth = lw * 1.45;
    c.strokeStyle = ink;
    c.stroke(T);
  }
  function bierstadt(c, O, F, OK, A, dp, gk = 1) {
    const { ink, acc, paper, sc, p } = O,
      ink2 = O.ink2 || ink,
      acc2 = O.acc2 || acc,
      lw = LW(O, gk > 1.3 ? 0.85 : 1),
      g = HS(O) * gk,
      { X, Y, W, H } = F;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const x0 = X(-0.02),
      x1 = X(1.02),
      y0 = Y(-0.02),
      U = (x) => (x - F.x0) / W,
      V = (y) => (y - F.y0) / H;
    const gx = X(0.455),
      gy = Y(0.4),
      glow = (x, y) => hypot((x - gx) / W, ((y - gy) / H) * 0.82) + (HH(x >> 2, y >> 2) - 0.5) * 0.04;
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

    // --- sky: sweeping undulating storm clouds upper left, glowing break above valley, sunlit cumulus right
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.65;
    c.globalAlpha = 0.72;
    c.beginPath();
    const sRows = ceil((Y(0.5) - y0) / (g * 1.55));
    for (let r = 0; r < sRows; r++) {
      const yb = y0 + r * g * 1.55;
      let pen = 0;
      for (let x = x0; x <= x1; x += 6) {
        const u = U(x),
          yy = yb + sin(u * 11 + r * 0.45) * g * 0.9 + cos(u * 23 - r * 0.28) * g * 0.35,
          v = V(yy);
        if (v < peakV(u) && !cliffIn(x, yy) && glow(x, yy) > 0.19 + 0.03 * sin(u * 26) && OK(x, yy, 0)) {
          pen ? c.lineTo(x, yy) : c.moveTo(x, yy);
          pen = 1;
        } else pen = 0;
      }
    }
    c.stroke();
    // heavier storm-cloud bellies at upper left
    c.globalAlpha = 0.92;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.78;
    c.beginPath();
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y);
        return v < 0.18 + 0.05 * sin(u * 13 + 0.4) && u < 0.49 && !cliffIn(x, y);
      },
      x0,
      y0,
      X(0.5),
      Y(0.25),
      g * 1.35,
      0.42,
      OK,
      6,
    );
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y);
        return v < 0.115 + 0.035 * sin(u * 18 + 1.1) && u < 0.41 && !cliffIn(x, y);
      },
      x0,
      y0,
      X(0.42),
      Y(0.18),
      g * 1.5,
      -0.48,
      OK,
      6,
    );
    c.stroke();
    c.globalAlpha = 1;
    // sculpted cumulus cloud rims floating across the sunlit opening
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.9;
    c.beginPath();
    for (let k = 0; k < 12; k++) {
      const u = 0.27 + k * 0.02 + dp * 0.004,
        v = 0.165 + 0.048 * sin(u * 13 + 0.4),
        r = W * (0.013 + 0.009 * R(k, 821));
      trace(
        c,
        12,
        (t) => {
          const a2 = t * PI;
          return [X(u) + cos(a2) * r, Y(v) + sin(a2) * r * 0.62];
        },
        OK,
        0,
      );
    }
    for (let k = 0; k < 18; k++) {
      const u = 0.51 + k * 0.028 + R(k, 822) * 0.01 + dp * 0.003,
        v = 0.055 + 0.115 * R(k, 823) + 0.025 * sin(k * 1.3),
        r = W * (0.015 + 0.013 * R(k, 824));
      if (v > peakV(u) - 0.025) continue;
      trace(
        c,
        12,
        (t) => {
          const a2 = PI + t * PI;
          return [X(u) + cos(a2) * r, Y(v) + sin(a2) * r * 0.68];
        },
        OK,
        0,
      );
    }
    c.stroke();
    // crepuscular Bierstadt god-rays fanning down from the cloud break (pink + subtle cyan mist)
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.8;
    c.globalAlpha = 0.48 * A;
    c.beginPath();
    for (let k = 0; k < 9; k++) {
      const ue = 0.305 + k * 0.039 + dp * 0.006,
        ya = Y(-0.01),
        yb = Y(lin(SN_MID, ue) - 0.035);
      seg(c, X(0.365 + k * 0.004), ya, X(ue), yb, (x, y, r) => !cliffIn(x, y) && OK(x, y, r), 0, 5);
    }
    c.stroke();
    c.strokeStyle = acc2;
    c.lineWidth = lw * 0.58;
    c.globalAlpha = 0.3 * A;
    c.beginPath();
    for (let k = 0; k < 5; k++) {
      const ue = 0.325 + k * 0.068 + dp * 0.005;
      seg(
        c,
        X(0.372 + k * 0.006),
        Y(0.01),
        X(ue),
        Y(lin(SN_MID, ue) + 0.02),
        (x, y, r) => !cliffIn(x, y) && OK(x, y, r),
        0,
        5,
      );
    }
    c.stroke();
    c.globalAlpha = 1;

    // --- the snow range: luminous sunlit faces left bare, deeply chiseled lee slopes & alpine couloirs
    const rise = (u) => (1 - A) * 0.12 * (1 - abs(u - 0.6));
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.72;
    c.beginPath();
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y),
          pv = peakV(u) + rise(u),
          d = peakV(u + 0.006) - peakV(u - 0.006);
        return v > pv && v < midV(u) && !cliffIn(x, y) && d < -0.001 && glow(x, y) > 0.1;
      },
      X(0.28),
      Y(0.1),
      x1,
      Y(0.62),
      g * 1.15,
      -0.95,
      OK,
      4,
    );
    c.stroke();
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.78;
    c.beginPath();
    // deeper shadow facet near the crests & dark gullies
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y),
          pv = peakV(u) + rise(u),
          d = peakV(u + 0.006) - peakV(u - 0.006);
        return v > pv && v < pv + 0.095 && v < midV(u) && !cliffIn(x, y) && d < -0.003;
      },
      X(0.32),
      Y(0.1),
      x1,
      Y(0.55),
      g * 1.45,
      -1.85,
      OK,
      4,
    );
    // sinuous secondary arêtes and snow couloirs
    for (let k = 0; k < 26; k++) {
      const u = 0.36 + k * 0.025,
        v = peakV(u) + rise(u),
        l = 0.045 + R(k, 825) * 0.12;
      trace(
        c,
        12,
        (t) => {
          const uu = u + sin(t * 3.4 + k) * 0.007 + t * (k % 2 ? 0.012 : -0.008),
            vv = v + t * l;
          return vv < midV(uu) && !cliffIn(X(uu), Y(vv)) ? [X(uu), Y(vv)] : null;
        },
        OK,
        0,
      );
    }
    c.stroke();
    // assertive ridge silhouette
    c.strokeStyle = ink;
    c.lineWidth = max(0.85, 1.15 * sc);
    c.beginPath();
    trace(
      c,
      240,
      (t) => {
        const u = 0.26 + t * 0.77,
          v = peakV(u) + rise(u);
        return cliffIn(X(u), Y(v)) ? null : [X(u), Y(v)];
      },
      OK,
      0,
    );
    c.stroke();
    // alpenglow kissing the highest sunlit crests
    c.strokeStyle = acc;
    c.globalAlpha = 0.85 * A;
    c.lineWidth = lw * 1.15;
    c.beginPath();
    trace(
      c,
      90,
      (t) => {
        const u = 0.54 + t * 0.21,
          v = peakV(u) + rise(u);
        return [X(u) - 1.5 * sc, Y(v) + 1.5 * sc];
      },
      OK,
      0,
    );
    trace(
      c,
      40,
      (t) => {
        const u = 0.86 + t * 0.09,
          v = peakV(u) + rise(u);
        return [X(u) - 1.2 * sc, Y(v) + 1.4 * sc];
      },
      OK,
      0,
    );
    c.stroke();
    c.globalAlpha = 1;

    // --- receding valley walls & luminous atmospheric haze behind the central rock shelf
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.7;
    c.globalAlpha = 0.75;
    c.beginPath();
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y);
        return v > midV(u) && v < lakeTop && !cliffIn(x, y) && !rockIn(x, y) && u < 0.68 && glow(x, y) > 0.09;
      },
      X(0.28),
      Y(0.32),
      X(0.72),
      Y(lakeTop),
      g * 1.35,
      0,
      OK,
      5,
    );
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y);
        return v > midV(u) && v < lakeTop && u > 0.5 && glow(x, y) > 0.15;
      },
      X(0.5),
      Y(0.32),
      x1,
      Y(lakeTop),
      g * 1.25,
      0.85,
      OK,
      5,
    );
    c.stroke();
    // drifting cool cyan mist ribbon nestled in the valley floor below the snow peaks
    c.strokeStyle = acc2;
    c.lineWidth = lw * 0.9;
    c.globalAlpha = 0.34 * A;
    c.beginPath();
    for (let k = 0; k < 5; k++) {
      const y = Y(0.54 + k * 0.017);
      trace(
        c,
        36,
        (t) => {
          const u = 0.33 + t * 0.38;
          return cliffIn(X(u), y) ? null : [X(u), y + sin(t * 9 + k * 1.6 + dp * 0.6) * g * 0.7];
        },
        OK,
        0,
      );
    }
    c.stroke();
    c.globalAlpha = 1;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.95;
    c.beginPath();
    trace(
      c,
      180,
      (t) => {
        const u = 0.28 + t * 0.75,
          v = midV(u);
        return cliffIn(X(u), Y(v)) ? null : [X(u), Y(v)];
      },
      OK,
      0,
    );
    c.stroke();

    // --- the central rock shelf and its plunging waterfall, sculpturally cross-hatched
    const rk = M(F, SN_ROCK),
      fall2 = (x, y) => {
        const u = U(x),
          v = V(y);
        return v > 0.61 && v < 0.612 + 0.17 * A && abs(u - 0.464 - sin((v - 0.61) * 28) * 0.002) < 0.006 + (v - 0.61) * 0.012;
      };
    fillP(c, rk, paper);
    // stratified rock ledges (horizontal + angled fracture faces)
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.72;
    c.beginPath();
    hatch(c, (x, y) => rockIn(x, y) && !fall2(x, y) && U(x) < 0.51, X(0.34), Y(0.6), X(0.56), Y(lakeTop), g * 1.0, 0.12, OK, 4);
    c.stroke();
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.78;
    c.beginPath();
    hatch(c, (x, y) => rockIn(x, y) && !fall2(x, y) && U(x) > 0.48, X(0.45), Y(0.6), X(0.64), Y(lakeTop), g * 0.88, -0.78, OK, 4);
    hatch(c, (x, y) => rockIn(x, y) && !fall2(x, y) && U(x) > 0.54, X(0.52), Y(0.64), X(0.64), Y(lakeTop), g * 1.05, 1.45, OK, 4);
    // vertical cliff ribs on the central buttress
    for (let k = 0; k < 18; k++) {
      const u = 0.365 + R(k, 868) * 0.23,
        yt = lin(SN_ROCK, u) + 0.01,
        yb = min(lakeTop - 0.01, yt + 0.04 + R(k, 869) * 0.08);
      if (abs(u - 0.464) < 0.014) continue;
      seg(c, X(u), Y(yt), X(u + (R(k, 870) - 0.5) * 0.014), Y(yb), (x, y, r) => rockIn(x, y) && OK(x, y, r), 0, 3);
    }
    outline(c, rk.slice(0, -1), OK, 0, 3);
    c.stroke();

    // --- the monumental left granite cliff: sculptural facet planes, overhanging shadows, vertical fissures & organic ledges
    const CL = M(F, SN_CLIFF),
      fall1 = (x, y) => {
        const v = V(y),
          u = U(x);
        return (
          (v > 0.16 && v < 0.16 + 0.335 * A && abs(u - 0.214 - (v - 0.16) * 0.025) < 0.0055 + (v - 0.16) * 0.012) ||
          (v > 0.495 && v < 0.495 + 0.28 * A && abs(u - 0.228 - sin((v - 0.5) * 20) * 0.0025) < 0.0075 + (v - 0.5) * 0.014)
        );
      };
    fillP(c, CL, paper);
    // geological facet field: deep vertical-sloped gullies vs slightly lighter sunlit buttress cheeks
    const facet = (u, v) =>
      sin(u * 38 + v * 7.5 + sin(v * 14) * 0.9) + 0.55 * sin(u * 74 - v * 11) + (u > 0.22 ? 0.45 : 0);
    // layer 1: soft diagonal granite bedding planes in lavender-ink across the mid/shadow mass
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.68;
    c.beginPath();
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y);
        return cliffIn(x, y) && !fall1(x, y) && (u < 0.21 || v > 0.24) && facet(u, v) > -0.65;
      },
      x0,
      y0,
      X(0.4),
      Y(lakeTop),
      g * 1.12,
      -0.28,
      OK,
      4,
    );
    // contour-tilted slab plane sweeping down-right across the buttress shoulders
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y);
        return cliffIn(x, y) && !fall1(x, y) && u > 0.07 && facet(u, v) < 0.45;
      },
      x0,
      y0,
      X(0.4),
      Y(lakeTop),
      g * 1.05,
      0.62,
      OK,
      4,
    );
    c.stroke();

    // layer 2: crisp vertical-angled Yosemite fracture hatching defining monumental scale
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.78;
    c.beginPath();
    vhatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y);
        // keep a few thin sunlit vertical granite ribs bare along the right prow
        const edgeX = lin(CLP, v),
          nearLip = u > edgeX - 0.022 && (v < 0.22 || (v > 0.3 && v < 0.48) || v > 0.62);
        return cliffIn(x, y) && !fall1(x, y) && !nearLip && facet(u, v) < 0.28;
      },
      x0,
      y0,
      X(0.4),
      Y(lakeTop),
      g * 1.08,
      OK,
      4,
    );
    // layer 3: intense dark cross-hatching ONLY in recessed chimneys, overhangs, and the left mass shadow
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y),
          edgeX = lin(CLP, v);
        return (
          cliffIn(x, y) &&
          !fall1(x, y) &&
          ((u < edgeX - 0.03 && facet(u, v) < -0.35) ||
            (u > 0.19 && u < 0.255 && v > 0.16 && v < 0.72 && abs(u - 0.222) > 0.011 && facet(u, v) < 0.15) ||
            (v > 0.56 && u < 0.16))
        );
      },
      x0,
      y0,
      X(0.39),
      Y(lakeTop),
      g * 1.02,
      -1.35,
      OK,
      4,
    );
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y);
        return cliffIn(x, y) && !fall1(x, y) && ((u < 0.13 && v > 0.2) || (facet(u, v) < -0.78 && v < 0.7));
      },
      x0,
      y0,
      X(0.36),
      Y(lakeTop),
      g * 1.15,
      1.65,
      OK,
      4,
    );
    c.stroke();

    // layer 4: hand-drawn curved granite exfoliation arches, vertical cracks & stepped horizontal ledges
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.92;
    c.beginPath();
    for (let k = 0; k < 42; k++) {
      const u = 0.01 + R(k, 826) * 0.31,
        v0 = 0.02 + R(k, 827) * 0.62,
        l = 0.07 + R(k, 828) * 0.2;
      if (abs(u - 0.22) < 0.016 && v0 > 0.14) continue;
      trace(
        c,
        10,
        (t) => {
          const uu = u + sin(t * 2.6 + k) * 0.009 + t * (k % 3 === 0 ? 0.012 : -0.004),
            vv = min(lakeTop - 0.01, v0 + t * l);
          return cliffIn(X(uu), Y(vv)) ? [X(uu), Y(vv)] : null;
        },
        OK,
        0,
      );
    }
    // horizontal stepped granite shelves across the cliff face
    for (let k = 0; k < 14; k++) {
      const u = 0.04 + R(k, 871) * 0.24,
        v = 0.12 + R(k, 872) * 0.58,
        wl = 0.03 + R(k, 873) * 0.07;
      trace(
        c,
        8,
        (t) => {
          const uu = u + t * wl,
            vv = v + sin(t * PI) * 0.008;
          return cliffIn(X(uu), Y(vv)) && !fall1(X(uu), Y(vv)) ? [X(uu), Y(vv)] : null;
        },
        OK,
        0,
      );
    }
    c.stroke();

    // tiny dark scrub pines clinging to stepped ledges on the cliff shoulder
    c.fillStyle = ink;
    for (let k = 0; k < 14; k++) {
      const v = 0.24 + k * 0.036,
        u = lin(CLP, v) - 0.006 - R(k, 874) * 0.018,
        x = X(u),
        y = Y(v),
        th = H * (0.016 + R(k, 875) * 0.014);
      if (OK(x, y - th * 0.5, th * 0.5) && abs(u - 0.222) > 0.018) {
        c.beginPath();
        c.moveTo(x - th * 0.28, y);
        c.lineTo(x, y - th);
        c.lineTo(x + th * 0.28, y);
        c.closePath();
        c.fill();
      }
    }

    // bold craggy silhouette + warm sunlit pink rim catching the cliff brow and prow
    c.strokeStyle = ink;
    c.lineWidth = max(1.0, 1.35 * sc);
    c.beginPath();
    outline(c, CL.slice(1, -1), OK, 0, 3);
    c.stroke();
    c.strokeStyle = acc;
    c.lineWidth = lw * 1.1;
    c.globalAlpha = 0.72 * A;
    c.beginPath();
    for (let i = 1; i < CL.length - 3; i += 2) {
      seg(c, CL[i][0] - 1.2 * sc, CL[i][1], CL[i + 1][0] - 1.2 * sc, CL[i + 1][1], OK, 0, 3);
    }
    c.stroke();
    c.globalAlpha = 1;

    // --- waterfalls: luminous feathered ribbons framed in deep ink, cool cyan veil, rising mist halos
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.85;
    c.beginPath();
    for (const [ua, va, vb, wd, sl] of [
      [0.214, 0.16, 0.16 + 0.335 * A, 0.0055, 0.025],
      [0.228, 0.495, 0.495 + 0.28 * A, 0.0075, 0],
      [0.464, 0.612, 0.612 + 0.17 * A, 0.006, 0],
    ]) {
      // edged sides
      for (const sd of [-1, 1])
        trace(
          c,
          28,
          (t) => {
            const v = va + (vb - va) * t,
              flare = wd + t * 0.009;
            return [X(ua + (v - va) * sl + sd * flare), Y(v)];
          },
          OK,
          0,
        );
    }
    c.stroke();
    // luminous cyan water core strands flowing gently with scroll phase
    c.strokeStyle = acc2;
    c.lineWidth = lw * 0.82;
    c.globalAlpha = 0.72 * A;
    c.beginPath();
    for (const [ua, va, vb, wd, sl] of [
      [0.214, 0.16, 0.16 + 0.335 * A, 0.003, 0.025],
      [0.228, 0.495, 0.495 + 0.28 * A, 0.004, 0],
      [0.464, 0.612, 0.612 + 0.17 * A, 0.003, 0],
    ]) {
      for (let q = -1; q <= 1; q++)
        trace(
          c,
          18,
          (t) => {
            const v = va + (vb - va) * t;
            return [X(ua + (v - va) * sl + q * wd + sin(t * 9 - p * 3 + q) * 0.0012), Y(v)];
          },
          OK,
          0,
        );
    }
    c.stroke();
    // billowing rose-and-cyan mist puffs at the plunge pools
    c.lineWidth = lw * 0.85;
    c.globalAlpha = 0.68 * A;
    c.strokeStyle = acc2;
    c.beginPath();
    for (const [ua, vb, mr] of [
      [0.22, 0.495, 0.011],
      [0.228, 0.772, 0.014],
      [0.464, 0.776, 0.012],
    ])
      for (let k = 0; k < 5; k++) {
        const r = W * (mr + k * 0.0042) * (0.94 + 0.06 * sin(p * 1.4 + k));
        trace(
          c,
          14,
          (t) => {
            const a2 = PI + t * PI;
            return [X(ua) + cos(a2) * r * 1.45, Y(vb) + sin(a2) * r * 0.56];
          },
          OK,
          0,
        );
      }
    c.stroke();
    c.strokeStyle = acc;
    c.globalAlpha = 0.5 * A;
    c.beginPath();
    for (const [ua, vb] of [
      [0.228, 0.77],
      [0.464, 0.774],
    ])
      for (let k = 0; k < 3; k++) {
        const r = W * (0.007 + k * 0.004);
        trace(
          c,
          10,
          (t) => {
            const a2 = PI + t * PI;
            return [X(ua) + cos(a2) * r * 1.2, Y(vb) + sin(a2) * r * 0.48];
          },
          OK,
          0,
        );
      }
    c.stroke();
    c.globalAlpha = 1;

    // --- lake: silky mirror reflections of the granite wall, snow glow, and falls
    const inLake = (x, y) => {
      const u = U(x),
        v = V(y);
      return v > lakeTop && v < shoreV(u);
    };
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.7;
    c.beginPath();
    vhatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y),
          mv = 2 * lakeTop - v;
        return (
          inLake(x, y) &&
          (u < lin(CLP, mv) || (mv > 0.62 && u > 0.36 && u < 0.62)) &&
          abs(u - 0.228) > 0.009 &&
          abs(u - 0.464) > 0.008 &&
          HH(x, y >> 2) < 0.78
        );
      },
      x0,
      Y(lakeTop),
      X(0.64),
      Y(0.96),
      g * 0.96,
      OK,
      4,
    );
    c.stroke();
    // gentle horizontal water-surface ripples broken across reflections
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.65;
    c.beginPath();
    const rN = 18;
    for (let k = 1; k <= rN; k++) {
      const f = k / rN,
        y = Y(lakeTop + 0.008 + f ** 1.22 * 0.16);
      let pen = 0;
      for (let x = x0; x <= x1; x += 6) {
        const u = U(x),
          yy = y + sin(x * 0.08 + p * 1.6 + k * 1.4) * 0.6 * sc;
        if (inLake(x, yy) && HH(x >> 3, k * 5) < 0.58 && OK(x, yy, 0)) {
          pen ? c.lineTo(x, yy) : c.moveTo(x, yy);
          pen = 1;
        } else pen = 0;
      }
    }
    c.stroke();
    // luminous lake mirror sheen (cyan near falls/far bank, rose glow down the middle mirror)
    c.strokeStyle = acc2;
    c.lineWidth = lw * 0.85;
    c.globalAlpha = 0.48 * A;
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const y = Y(lakeTop + 0.015 + k * 0.014),
        u0 = 0.215 + (k % 2) * 0.008;
      seg(c, X(u0 - 0.012), y, X(u0 + 0.018), y, (x, yy, r) => inLake(x, yy) && OK(x, yy, r), 0, 3);
      seg(c, X(0.452), y, X(0.478), y, (x, yy, r) => inLake(x, yy) && OK(x, yy, r), 0, 3);
    }
    c.stroke();
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.78;
    c.globalAlpha = 0.36 * A;
    c.beginPath();
    for (let k = 0; k < 8; k++) {
      const y = Y(lakeTop + 0.025 + k * 0.013),
        hw = 0.045 + k * 0.007;
      seg(c, X(0.415 - hw * 0.4), y, X(0.415 + hw * 0.6), y, (x, yy, r) => inLake(x, yy) && OK(x, yy, r), 0, 4);
    }
    c.stroke();
    c.globalAlpha = 1;
    // crisp waterline & sweeping curving near shore
    c.strokeStyle = ink;
    c.lineWidth = max(0.85, 1.05 * sc);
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
      130,
      (t) => {
        const u = 0.38 + t * 0.65;
        return [X(u), Y(shoreV(u))];
      },
      OK,
      0,
    );
    c.stroke();

    // --- far shore spit of small conifers at left center
    c.fillStyle = ink;
    for (let k = 0; k < 11; k++) {
      const u = 0.24 + k * 0.0092,
        h2 = H * (0.024 + 0.026 * R(k, 829)),
        x = X(u) - dp * W * 0.004,
        yb = Y(lakeTop + 0.002);
      if (OK(x, yb - h2 * 0.5, h2 * 0.4)) {
        c.beginPath();
        c.moveTo(x - h2 * 0.26, yb);
        c.lineTo(x, yb - h2);
        c.lineTo(x + h2 * 0.26, yb);
        c.closePath();
        c.fill();
      }
    }

    // --- right: meadow grasses, layered conifers, sculpted broadleaf tree
    const tx = -dp * W * 0.02;
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.68;
    c.beginPath();
    for (let k = 0; k < 150; k++) {
      const u = 0.46 + R(k, 831) * 0.57,
        v = shoreV(u) + 0.012 + R(k, 832) * (1.02 - shoreV(u)),
        x = X(u) + tx,
        y = Y(v),
        l = g * (1.1 + R(k, 833) * 1.9),
        sway = sin(p * 1.5 + k * 0.9) * l * 0.25;
      if (!OK(x, y, 0)) continue;
      c.moveTo(x - l * 0.35 + sway, y - l);
      c.lineTo(x, y);
      c.lineTo(x + l * 0.32 + sway, y - l * 0.85);
    }
    c.stroke();
    const TR = [
      [0.655, 0.635, 0.36, 0.048, 11],
      [0.698, 0.685, 0.48, 0.056, 17],
      [0.84, 0.805, 0.66, 0.068, 23],
      [0.882, 0.802, 0.78, 0.074, 29],
      [0.935, 0.794, 0.84, 0.072, 31],
      [0.978, 0.79, 0.9, 0.072, 37],
      [1.012, 0.784, 0.82, 0.068, 41],
    ];
    for (const [u, vb, hh, wd, sd] of TR) {
      const x = X(u) + tx,
        yb = Y(vb),
        h = H * hh * (0.62 + 0.38 * A);
      conifer(c, x, yb, h, W * wd, ink, ink2, paper, OK, g, lw, sd);
    }
    // sculpted broadleaf oak/cottonwood framing the mid-right meadow
    const bt = [X(0.755) + tx, Y(0.415)],
      br = W * 0.074;
    const lobes = [];
    for (let k = 0; k < 11; k++) {
      const an = (k / 11) * TAU + 0.2,
        rad = 0.72 + 0.28 * R(k, 876);
      lobes.push([bt[0] + cos(an) * br * 0.88 * rad, bt[1] + sin(an) * br * 0.68 * rad, br * (0.34 + 0.14 * R(k, 877))]);
    }
    if (paper) {
      c.fillStyle = paper;
      c.beginPath();
      for (const [lx, ly, lr] of lobes) {
        c.moveTo(lx + lr, ly);
        c.arc(lx, ly, lr, 0, TAU);
      }
      c.ellipse(bt[0], bt[1], br * 0.82, br * 0.62, 0, 0, TAU);
      c.fill();
    }
    const insT = (x, y) => {
      const ex = x - bt[0],
        ey = y - bt[1];
      if (ex * ex + ey * ey > br * br * 2.2) return false;
      if ((ex * ex) / 0.68 + (ey * ey) / 0.4 < br * br) return true;
      for (const [lx, ly, lr] of lobes) {
        const dx = x - lx,
          dy = y - ly;
        if (dx * dx + dy * dy < lr * lr) return true;
      }
      return false;
    };
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.72;
    c.beginPath();
    hatch(
      c,
      (x, y) => insT(x, y) && x - bt[0] + (y - bt[1]) * 1.15 > -br * 0.35,
      bt[0] - br * 1.4,
      bt[1] - br * 1.2,
      bt[0] + br * 1.4,
      bt[1] + br * 1.2,
      g * 0.92,
      0.32,
      OK,
      4,
    );
    c.stroke();
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.82;
    c.beginPath();
    hatch(
      c,
      (x, y) => insT(x, y) && x - bt[0] + (y - bt[1]) > br * 0.25,
      bt[0] - br * 1.4,
      bt[1] - br * 1.2,
      bt[0] + br * 1.4,
      bt[1] + br * 1.2,
      g * 1.15,
      -0.65,
      OK,
      3,
    );
    // crisp scalloped foliage edge clusters
    for (let k = 0; k < 28; k++) {
      const an = (k / 28) * TAU,
        rad = 0.86 + 0.18 * sin(k * 2.7),
        x = bt[0] + cos(an) * br * 1.04 * rad,
        y = bt[1] + sin(an) * br * 0.82 * rad;
      trace(
        c,
        8,
        (t) => {
          const a2 = an - PI * 0.55 + t * PI * 1.1;
          return [x + cos(a2) * br * 0.19, y + sin(a2) * br * 0.16];
        },
        OK,
        0,
      );
    }
    // tapered curved trunk, roots & visible lower boughs
    c.lineWidth = lw * 1.3;
    seg(c, bt[0] - W * 0.002, bt[1] + br * 0.3, bt[0] - W * 0.006, Y(0.805), OK, 0, 4);
    seg(c, bt[0] + W * 0.009, bt[1] + br * 0.3, bt[0] + W * 0.013, Y(0.805), OK, 0, 4);
    seg(c, bt[0] + W * 0.002, bt[1] + br * 0.48, bt[0] - br * 0.65, bt[1] + br * 0.08, OK, 0, 3);
    seg(c, bt[0] + W * 0.007, bt[1] + br * 0.44, bt[0] + br * 0.55, bt[1] + br * 0.06, OK, 0, 3);
    c.stroke();

    // --- the herd at the water's edge, wading in from the right
    const herd = [
        [0.488, 0.888, 0, -1, 1],
        [0.514, 0.88, 1, -1, 0],
        [0.54, 0.873, 0, -1, 0],
        [0.566, 0.871, 1, -1, 0],
        [0.592, 0.869, 0, 1, 1],
        [0.618, 0.862, 1, -1, 0],
        [0.644, 0.858, 0, -1, 0],
        [0.67, 0.852, 1, 1, 0],
      ],
      da = sm(A * 1.3);
    herd.forEach(([u, v, an, fc, gr]) => {
      const x = X(u + (1 - da) * 0.06) - dp * W * 0.012,
        y = Y(v);
      deer(c, x, y, H * 0.039, ink, OK, an, fc, gr);
      if (OK(x, y + 2, 0)) {
        c.strokeStyle = ink2;
        c.lineWidth = lw * 0.55;
        c.beginPath();
        for (let k = 1; k <= 3; k++) {
          const rw = H * (0.022 - k * 0.004);
          c.moveTo(x - rw, y + k * 1.7 * sc);
          c.lineTo(x + rw, y + k * 1.7 * sc);
        }
        c.stroke();
      }
    });

    // --- ducks skimming low over the water, faceted granite boulders & swaying foreground reeds
    c.fillStyle = ink;
    for (let k = 0; k < 5; k++) {
      const x = X(0.28 + k * 0.024 - dp * 0.022),
        y = Y(0.902 + 0.012 * sin(k * 2.1 + p)),
        s = W * (0.0062 - k * 0.0004);
      if (!OK(x, y, s * 2)) continue;
      c.beginPath();
      c.ellipse(x, y, s * 1.15, s * 0.36, -0.08, 0, TAU);
      c.fill();
      c.beginPath();
      c.moveTo(x - s * 0.3, y);
      c.lineTo(x - s * 0.95, y - s * 1.45 * abs(sin(p * 3.1 + k * 1.2)));
      c.lineTo(x + s * 0.3, y);
      c.fill();
    }
    const boulders = [
      [
        [X(0.025), Y(0.99)],
        [X(0.04), Y(0.952)],
        [X(0.08), Y(0.938)],
        [X(0.118), Y(0.955)],
        [X(0.135), Y(0.99)],
      ],
      [
        [X(0.132), Y(0.995)],
        [X(0.148), Y(0.968)],
        [X(0.175), Y(0.962)],
        [X(0.198), Y(0.978)],
        [X(0.206), Y(0.995)],
      ],
      [
        [X(0.325), Y(0.985)],
        [X(0.342), Y(0.96)],
        [X(0.372), Y(0.958)],
        [X(0.392), Y(0.985)],
      ],
    ];
    for (const bp of boulders) {
      fillP(c, bp, paper);
      const insB = polyIns(bp),
        bx = bbox(bp);
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.72;
      c.beginPath();
      hatch(c, (x, y) => insB(x, y) && x > (bx[0] + bx[2]) * 0.48, bx[0], bx[1], bx[2], bx[3], g * 0.85, -0.7, OK, 3);
      outline(c, bp.slice(0, -1), OK, 0, 3);
      c.stroke();
    }
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.82;
    c.beginPath();
    for (let k = 0; k < 44; k++) {
      const x = X(0.015 + R(k, 834) * 0.41),
        y = Y(0.95 + R(k, 835) * 0.06),
        l = H * (0.022 + R(k, 836) * 0.046),
        sw = l * 0.24 * sin(p * 1.3 + k * 0.8);
      trace(c, 5, (t) => [x + sw * t * t, y - l * t], OK, 0);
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

  K.register('sierranevada', { id: 'among', label: 'Bierstadt’s Valley', draw: sierraAmong });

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
  function gothicCross(c, s, ink, fillc, glowc) {
    // a cusped stone cross, centred, arms trefoiled
    const P = new Path2D(),
      a = s * 0.17,
      L = s;
    P.moveTo(-a, -L * 0.62);
    P.lineTo(-a, -a);
    P.lineTo(-L * 0.44, -a);
    P.lineTo(-L * 0.44, a);
    P.lineTo(-a, a);
    P.lineTo(-a, L);
    P.lineTo(a, L);
    P.lineTo(a, a);
    P.lineTo(L * 0.44, a);
    P.lineTo(L * 0.44, -a);
    P.lineTo(a, -a);
    P.lineTo(a, -L * 0.62);
    P.closePath();
    for (const [x, y] of [
      [0, -L * 0.66],
      [-L * 0.48, 0],
      [L * 0.48, 0],
    ]) {
      P.moveTo(x + a * 1.28, y);
      P.arc(x, y, a * 1.28, 0, TAU);
    }
    if (glowc) {
      c.save();
      c.strokeStyle = glowc;
      c.lineWidth = max(1.2, s * 0.18);
      c.globalAlpha = 0.4;
      c.stroke(P);
      c.restore();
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
    // delicate ascending draped figure with raised arms
    c.moveTo(x + s * 0.16, y - s * 0.84);
    c.arc(x, y - s * 0.84, s * 0.16, 0, TAU);
    c.moveTo(x - s * 0.22, y - s * 0.56);
    c.quadraticCurveTo(x - s * 0.34, y - s * 0.08, x - s * 0.12, y + s * 0.58);
    c.quadraticCurveTo(x, y + s * 0.42, x + s * 0.14, y + s * 0.62);
    c.quadraticCurveTo(x + s * 0.36, y - s * 0.06, x + s * 0.22, y - s * 0.56);
    c.moveTo(x - s * 0.18, y - s * 0.52);
    c.quadraticCurveTo(x - s * 0.42, y - s * 0.72, x - s * 0.52, y - s * 1.08);
    c.moveTo(x + s * 0.18, y - s * 0.52);
    c.quadraticCurveTo(x + s * 0.42, y - s * 0.72, x + s * 0.52, y - s * 1.08);
  }
  function colman(c, O, F, OK, A, dp) {
    const { ink, acc, paper, sc, p } = O,
      ink2 = O.ink2 || ink,
      acc2 = O.acc2 || acc,
      halo = O.halo || paper,
      lw = LW(O),
      g = HS(O),
      { X, Y, W, H } = F,
      U = (x) => (x - F.x0) / W,
      V = (y) => (y - F.y0) / H;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const x0 = X(-0.02),
      x1 = X(1.02),
      y0 = Y(-0.02),
      hz = 0.67;
    const mtnV = colLUT(F, CT_MTN),
      lx = X(0.49),
      ly = Y(0.225);
    const chapelL = (u) => u > 0.735,
      nave = (u) => u < 0.155;

    // --- sky: tumultuous sweeping Colman storm clouds parting for the transcendent burst of light
    const skyIn = (x, y) => {
      const u = U(x),
        v = V(y);
      return v < mtnV(u) && !nave(u) && !chapelL(u);
    };
    const burstD = (x, y) => hypot((x - lx) / W, ((y - ly) / H) * 1.45);
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.7;
    c.beginPath();
    const sRows = ceil((Y(0.48) - y0) / (g * 1.32));
    for (let r = 0; r < sRows; r++) {
      const yb = y0 + r * g * 1.32;
      let pen = 0;
      for (let x = X(0.155); x <= X(0.75); x += 5) {
        const u = U(x),
          yy = yb + sin(u * 16 + r * 0.48) * g * 0.75 + cos(u * 29 - r * 0.25) * g * 0.3;
        if (skyIn(x, yy) && burstD(x, yy) > 0.085 + HH(x >> 3, yy >> 3) * 0.025 && OK(x, yy, 0)) {
          pen ? c.lineTo(x, yy) : c.moveTo(x, yy);
          pen = 1;
        } else pen = 0;
      }
    }
    c.stroke();
    // heavier dark storm bellies rolling across upper sky corners
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.78;
    c.beginPath();
    hatch(
      c,
      (x, y) => skyIn(x, y) && burstD(x, y) > 0.135 && V(y) < 0.145 + 0.04 * sin(U(x) * 17),
      X(0.15),
      y0,
      X(0.75),
      Y(0.22),
      g * 1.35,
      0.38,
      OK,
      5,
    );
    hatch(
      c,
      (x, y) => skyIn(x, y) && burstD(x, y) > 0.18 && (U(x) < 0.36 || U(x) > 0.62) && V(y) < 0.28,
      X(0.15),
      y0,
      X(0.75),
      Y(0.3),
      g * 1.5,
      -0.44,
      OK,
      5,
    );
    c.stroke();

    // celestial light burst: cool outer cyan rays + warm inner pink radiance
    c.strokeStyle = acc2;
    c.lineWidth = lw * 0.65;
    c.globalAlpha = 0.44 * A;
    c.beginPath();
    for (let k = 0; k < 24; k++) {
      const an = (k / 24) * TAU - dp * 0.08 + 0.07,
        r0 = W * 0.028,
        r1 = W * (0.068 + 0.058 * R(k, 840)) * (0.55 + 0.45 * A);
      seg(c, lx + cos(an) * r0, ly + sin(an) * r0 * 0.72, lx + cos(an) * r1, ly + sin(an) * r1 * 0.62, OK, 0, 4);
    }
    c.stroke();
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.92;
    c.globalAlpha = 0.8 * A;
    c.beginPath();
    for (let k = 0; k < 28; k++) {
      const an = (k / 28) * TAU + dp * 0.1,
        r0 = W * 0.018,
        r1 = W * (0.044 + 0.042 * R(k, 841)) * (0.55 + 0.45 * A);
      seg(c, lx + cos(an) * r0, ly + sin(an) * r0 * 0.7, lx + cos(an) * r1, ly + sin(an) * r1 * 0.58, OK, 0, 4);
    }
    c.stroke();
    c.globalAlpha = 1;
    // luminous reserved halo behind the floating true cross
    if (halo && OK(lx, ly + H * 0.022, W * 0.024)) {
      c.save();
      c.fillStyle = halo;
      c.globalAlpha = 0.72 * A;
      c.beginPath();
      c.ellipse(lx, ly + H * 0.022, W * 0.028, H * 0.045, 0, 0, TAU);
      c.fill();
      c.restore();
    }
    c.save();
    c.translate(lx, ly + H * 0.028);
    c.lineWidth = lw * 1.1;
    if (OK(lx, ly + H * 0.028, W * 0.014)) {
      gothicCross(c, W * 0.014 * A + 0.01, ink, acc, acc2);
    }
    c.restore();
    // risen spirits assembling in the sky
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.65;
    c.globalAlpha = 0.68 * A;
    c.beginPath();
    for (let k = 0; k < 14; k++) {
      const u = 0.28 + R(k, 842) * 0.42,
        v = 0.055 + R(k, 843) * 0.26 - (A - 1) * 0.09 - ((p * 0.045 + R(k, 844)) % 1) * 0.028;
      if (burstD(X(u), Y(v)) < 0.055) continue;
      spirit(c, X(u), Y(v), H * (0.021 + 0.008 * R(k, 888)), OK);
    }
    c.stroke();
    c.globalAlpha = 1;

    // --- the dark mountain and fiery ragged blood-red horizon
    const red = (x, y) => {
      const u = U(x),
        v = V(y),
        env =
          ((u - 0.365) / 0.16) ** 2 + ((v - 0.642) / 0.072) ** 2 +
          0.28 * sin(u * 36 + 0.6) + 0.18 * cos(v * 62 - u * 18);
      return v > 0.56 && v < hz && u > 0.19 && u < 0.52 && env < 1.05;
    };
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.72;
    c.beginPath();
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y);
        return v > mtnV(u) && v < hz + 0.02 && !nave(u) && !chapelL(u) && !red(x, y);
      },
      X(0.15),
      Y(0.3),
      X(0.74),
      Y(hz + 0.02),
      g * 1.12,
      0,
      OK,
      5,
    );
    c.stroke();
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.78;
    c.beginPath();
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y),
          d = mtnV(u + 0.008) - mtnV(u - 0.008);
        return v > mtnV(u) && v < hz + 0.01 && !nave(u) && !chapelL(u) && !red(x, y) && (d > -0.001 || v > 0.45);
      },
      X(0.15),
      Y(0.3),
      X(0.74),
      Y(hz + 0.02),
      g * 1.18,
      0.58,
      OK,
      5,
    );
    hatch(
      c,
      (x, y) => {
        const u = U(x),
          v = V(y);
        return v > mtnV(u) + 0.06 && v < hz && !nave(u) && !chapelL(u) && !red(x, y) && (u > 0.46 || v < 0.48);
      },
      X(0.15),
      Y(0.32),
      X(0.74),
      Y(hz),
      g * 1.48,
      -0.62,
      OK,
      5,
    );
    c.lineWidth = lw * 1.05;
    trace(
      c,
      140,
      (t) => {
        const u = 0.16 + t * 0.58;
        return [X(u), Y(mtnV(u))];
      },
      OK,
      0,
    );
    c.stroke();
    // fiery crimson glow on the horizon with billowing flame tongues
    c.strokeStyle = acc;
    c.lineWidth = lw * 1.08;
    c.globalAlpha = 0.9 * sm(A * 1.5);
    c.beginPath();
    hatch(c, red, X(0.18), Y(0.55), X(0.54), Y(hz), g * 0.72, 0, OK, 4);
    hatch(
      c,
      (x, y) => red(x, y) && V(y) > 0.6,
      X(0.22),
      Y(0.6),
      X(0.5),
      Y(hz),
      g * 1.05,
      -0.42,
      OK,
      4,
    );
    c.stroke();
    c.globalAlpha = 1;
    // the cathedral's great stone cross crashing diagonally against the fiery glow
    {
      const cx = X(0.375) - dp * W * 0.01,
        cyy = Y(0.592),
        an = -0.18 - 0.52 * A - dp * 0.08;
      if (OK(cx, cyy, W * 0.026)) {
        c.save();
        c.translate(cx, cyy);
        c.rotate(an);
        c.lineWidth = max(0.95, 1.3 * sc);
        gothicCross(c, W * 0.024, ink, paper || ink, acc);
        c.restore();
      }
    }

    // --- solid toppling timbers & broken Gothic arch ribs in the middle ground
    for (let k = 0; k < 14; k++) {
      const u = 0.27 + R(k, 845) * 0.36,
        v = 0.4 + R(k, 846) * 0.28,
        len = H * (0.11 + R(k, 847) * 0.17),
        an = (R(k, 848) - 0.5) * 2.2 + (1 - A) * (R(k, 849) - 0.5) * 0.7 + dp * 0.04 * (R(k, 850) - 0.5),
        wd = W * (0.0055 + 0.003 * R(k, 889)),
        x = X(u),
        y = Y(v),
        ca = cos(an),
        sa = sin(an);
      if (v < mtnV(u) - 0.02) continue;
      const BP = [
        [x - (sa * len) / 2 - ca * wd, y + (ca * len) / 2 - sa * wd],
        [x + (sa * len) / 2 - ca * wd, y - (ca * len) / 2 - sa * wd],
        [x + (sa * len) / 2 + ca * wd, y - (ca * len) / 2 + sa * wd],
        [x - (sa * len) / 2 + ca * wd, y + (ca * len) / 2 + sa * wd],
      ];
      fillP(c, BP, paper);
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.85;
      c.beginPath();
      outline(c, BP, OK, 1, 3);
      seg(c, x - (sa * len) / 2, y + (ca * len) / 2, x + (sa * len) / 2, y - (ca * len) / 2, OK, 0, 4);
      c.stroke();
    }
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.1;
    c.beginPath();
    for (let k = 0; k < 3; k++) {
      const cx = X(0.41 + k * 0.092),
        cyy = Y(0.5 + k * 0.04),
        r = W * (0.042 + k * 0.011),
        t0 = -PI * (0.92 - k * 0.12),
        t1 = t0 + PI * 0.62;
      for (const rr of [r, r * 0.87])
        trace(
          c,
          20,
          (t) => {
            const a2 = t0 + (t1 - t0) * t;
            return [cx + cos(a2) * rr, cyy + sin(a2) * rr * 1.32];
          },
          OK,
          0,
        );
    }
    c.stroke();

    // --- the nave at left: two tiers of Gothic pointed arches, spandrels, vault ribs & exploding pier
    const navePoly = [
      [X(-0.03), Y(-0.03)],
      [X(0.155), Y(-0.03)],
      [X(0.155), Y(0.84)],
      [X(-0.03), Y(0.84)],
    ];
    fillP(c, navePoly, paper);
    const OKn = (x, y, r) => U(x) < 0.156 && OK(x, y, r);
    const pointed = (xa, xb, ys, yt, okFn = OKn) => {
      const r = (xb - xa) * 0.92,
        sy = (ys - yt) / r;
      trace(
        c,
        16,
        (t) => {
          const th = t * 1.04;
          return [xa + r - r * cos(th), ys - r * sin(th) * sy];
        },
        okFn,
        0,
      );
      trace(
        c,
        16,
        (t) => {
          const th = t * 1.04;
          return [xb - r + r * cos(th), ys - r * sin(th) * sy];
        },
        okFn,
        0,
      );
    };
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.72;
    c.beginPath();
    hatch(c, (x, y) => U(x) < 0.155 && V(y) < 0.84, X(-0.03), Y(-0.03), X(0.156), Y(0.84), g * 1.08, 0, OKn, 5);
    c.stroke();
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    hatch(c, (x, y) => U(x) < 0.155 && V(y) < 0.84 && V(y) > 0.25, X(-0.03), Y(0.25), X(0.156), Y(0.84), g * 1.4, 0.55, OKn, 5);
    c.stroke();
    c.lineWidth = max(0.85, 1.1 * sc);
    c.beginPath();
    // lower nave arcade with deep double moldings
    for (let k = 0; k < 3; k++) {
      const xa = X(-0.04 + k * 0.065),
        xb = xa + W * 0.058;
      for (const dd of [0, W * 0.006, W * 0.011]) pointed(xa + dd, xb - dd, Y(0.43), Y(0.328) + dd * 0.9);
      seg(c, xa, Y(0.43), xa, Y(0.83), OKn, 0, 4);
      seg(c, xb, Y(0.43), xb, Y(0.83), OKn, 0, 4);
      // inner pier shadow rib
      seg(c, xa + W * 0.005, Y(0.43), xa + W * 0.005, Y(0.83), OKn, 0, 4);
    }
    // triforium gallery
    for (let k = 0; k < 5; k++) {
      const xa = X(-0.03 + k * 0.037),
        xb = xa + W * 0.03;
      pointed(xa, xb, Y(0.275), Y(0.215));
      seg(c, xa, Y(0.275), xa, Y(0.312), OKn, 0, 3);
      seg(c, xb, Y(0.275), xb, Y(0.312), OKn, 0, 3);
    }
    // string courses
    for (const v of [0.312, 0.302, 0.205, 0.195]) seg(c, X(-0.03), Y(v), X(0.155), Y(v), OKn, 0, 4);
    // clerestory vault ribs
    for (let k = 0; k < 4; k++) {
      trace(c, 20, (t) => [X(-0.03 + k * 0.05) + t * W * 0.08, Y(0.175) - sin(t * PI) * H * 0.145], OKn, 0);
    }
    c.stroke();

    // the great clustered pier bursting at its fan vault into flying 3D ashlar blocks
    const pa = X(0.156),
      pb = X(0.202);
    fillP(c, [[pa, Y(0.06)], [pb, Y(0.06)], [pb, Y(0.84)], [pa, Y(0.84)]], paper);
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    for (let k = 0; k < 5; k++) {
      const x = pa + ((pb - pa) * k) / 4;
      seg(c, x, Y(0.06), x, Y(0.83), OK, 0, 5);
    }
    // horizontal ringed shaft bands & molded plinth
    for (const v of [0.22, 0.44, 0.68, 0.8, 0.825]) seg(c, pa - W * 0.005, Y(v), pb + W * 0.005, Y(v), OK, 0, 3);
    vhatch(
      c,
      (x, y) => x > pa + (pb - pa) * 0.52 && x < pb && V(y) > 0.06 && V(y) < 0.83,
      pa,
      Y(0.06),
      pb,
      Y(0.83),
      g * 0.68,
      OK,
      5,
    );
    // bursting fan vault ribs
    for (let k = 0; k < 11; k++) {
      const an = -PI * 0.96 + (k / 10) * PI * 0.92;
      trace(c, 14, (t) => [(pa + pb) / 2 + cos(an) * W * 0.1 * t, Y(0.07) + sin(an) * H * 0.1 * t], OK, 0);
    }
    c.stroke();
    // 3D tumbling ashlar masonry blocks with shaded flank & dust lines
    for (let k = 0; k < 22; k++) {
      const r1 = R(k, 851),
        u = 0.188 + r1 * 0.125 + A * 0.032 * R(k, 852),
        v = 0.035 + R(k, 853) * 0.5,
        s2 = W * (0.0085 + 0.0115 * R(k, 854)),
        an = R(k, 855) * TAU + dp * (R(k, 856) - 0.5) * 0.55,
        x = X(u),
        y = Y(v);
      if (!OK(x, y, s2)) continue;
      const ca = cos(an),
        sa = sin(an),
        xf = (a, b) => [x + (a * ca - b * sa) * s2, y + (a * sa + b * ca) * s2];
      const P = [xf(-1, -0.58), xf(1, -0.58), xf(1, 0.58), xf(-1, 0.58)],
        Q = [xf(-0.7, -0.88), xf(1.3, -0.88), xf(1, -0.58), xf(-1, -0.58)];
      fillP(c, P, paper);
      fillP(c, Q, paper);
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.55;
      c.beginPath();
      seg(c, x, y, x - s2 * 1.4, y - s2 * 1.9, OK, 0, 3);
      c.stroke();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.9;
      c.beginPath();
      outline(c, P, OK, 1, 3);
      outline(c, Q, OK, 1, 3);
      seg(c, P[1][0], P[1][1], Q[1][0], Q[1][1], OK, 0, 3);
      hatch(c, polyIns(Q), min(Q[0][0], Q[2][0]), min(Q[0][1], Q[2][1]), max(Q[1][0], Q[3][0]), max(Q[1][1], Q[3][1]), g * 0.72, 0.4, OK, 3);
      c.stroke();
    }

    // two jagged broken piers standing in the middle distance with carved plinths
    for (const [ua, ub, vt] of [
      [0.212, 0.256, 0.39],
      [0.584, 0.625, 0.375],
    ]) {
      const xa = X(ua),
        xb = X(ub),
        yb = Y(0.845),
        yt = Y(vt);
      const PP = [
        [xa, yb],
        [xa, yt + H * 0.022],
        [xa + (xb - xa) * 0.28, yt],
        [xa + (xb - xa) * 0.54, yt + H * 0.032],
        [xb, yt + H * 0.012],
        [xb, yb],
      ];
      fillP(c, PP, paper);
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.95;
      c.beginPath();
      for (let k = 0; k < 4; k++) {
        const x = xa + ((xb - xa) * k) / 3;
        seg(c, x, yt + H * 0.032, x, yb, OK, 0, 5);
      }
      vhatch(c, (x, y) => x > xa + (xb - xa) * 0.48 && pip(PP, x, y), xa, yt, xb, yb, g * 0.68, OK, 5);
      outline(c, PP.slice(0, -1), OK, 0, 3);
      for (const py of [yb - H * 0.03, yb - H * 0.055])
        seg(c, xa - W * 0.007, py, xb + W * 0.007, py, OK, 0, 3);
      c.stroke();
    }

    // --- the chapel at right: balustraded parapet, pinnacled buttresses, glowing stained glass window, doorway & ivy
    const CH = [
      [X(0.735), Y(0.745)],
      [X(0.735), Y(0.3)],
      [X(0.78), Y(0.26)],
      [X(0.86), Y(0.2)],
      [X(0.87), Y(0.16)],
      [X(1.03), Y(0.16)],
      [X(1.03), Y(0.745)],
    ];
    fillP(c, CH, paper);
    const inCH = polyIns(CH);
    const wx0 = X(0.875),
      wx1 = X(0.952),
      wy0 = Y(0.285),
      wys = Y(0.38),
      wy1 = Y(0.51);
    const archPath = (xa, xb, ys, yb) => {
      const r = (xb - xa) * 0.9,
        qp = new Path2D();
      qp.moveTo(xa, yb);
      qp.lineTo(xa, ys);
      for (let i = 1; i <= 14; i++) {
        const th = (i / 14) * 1.12;
        qp.lineTo(xa + r - r * cos(th), ys - r * sin(th));
      }
      for (let i = 14; i >= 0; i--) {
        const th = (i / 14) * 1.12;
        qp.lineTo(xb - r + r * cos(th), ys - r * sin(th));
      }
      qp.lineTo(xb, yb);
      qp.closePath();
      return qp;
    };
    const winP = archPath(wx0, wx1, wys, wy1);
    const inWin = (x, y) => {
      if (x < wx0 || x > wx1 || y > wy1) return false;
      if (y > wys) return true;
      const r = (wx1 - wx0) * 0.9;
      return hypot(x - (wx1 - r), y - wys) < r && hypot(x - (wx0 + r), y - wys) < r;
    };
    const dx0 = X(0.89),
      dx1 = X(0.935),
      dys = Y(0.6),
      dy1 = Y(0.735),
      inDoor = (x, y) => {
        if (x < dx0 || x > dx1 || y > dy1) return false;
        if (y > dys) return true;
        const r = (dx1 - dx0) * 0.9;
        return hypot(x - (dx1 - r), y - dys) < r && hypot(x - (dx0 + r), y - dys) < r;
      };
    // ashlar wall hatching in secondary lavender ink + deep shaded nave wall in crisp ink
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.72;
    c.beginPath();
    hatch(c, (x, y) => inCH(x, y) && !inWin(x, y), X(0.73), Y(0.16), X(1.03), Y(0.75), g * 1.05, 0, OK, 5);
    c.stroke();
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.78;
    c.beginPath();
    hatch(c, (x, y) => inCH(x, y) && !inWin(x, y) && U(x) < 0.865, X(0.73), Y(0.18), X(0.87), Y(0.75), g * 1.15, -1.35, OK, 5);
    hatch(c, (x, y) => inCH(x, y) && !inWin(x, y) && U(x) < 0.865, X(0.73), Y(0.18), X(0.87), Y(0.75), g * 1.45, 0.55, OK, 5);
    tone(c, inDoor, [dx0, dys - W * 0.05, dx1, dy1], 3, g * 0.62, OK, 3);
    c.stroke();

    // luminous stained glass filled smoothly with Path2D (rose lancets + cool cyan head tracery glow)
    c.save();
    c.clip(winP);
    c.globalAlpha = 0.68 * sm(A * 1.5);
    c.fillStyle = acc;
    c.fillRect(wx0 - 2, wy0 - H * 0.08, wx1 - wx0 + 4, wy1 - wy0 + H * 0.12);
    c.fillStyle = acc2;
    c.globalAlpha = 0.42 * sm(A * 1.5);
    c.beginPath();
    c.ellipse((wx0 + wx1) * 0.5, Y(0.325), (wx1 - wx0) * 0.46, H * 0.048, 0, 0, TAU);
    c.fill();
    // subtle bright vertical lead light gleam
    c.fillStyle = halo || paper;
    c.globalAlpha = 0.25 * sm(A * 1.5);
    c.fillRect(wx0 + (wx1 - wx0) * 0.36, wys, (wx1 - wx0) * 0.12, wy1 - wys);
    c.restore();

    // subtle angled light spill from the lit chapel window onto the stone courtyard
    c.save();
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.72;
    c.globalAlpha = 0.22 * sm(A * 1.5);
    c.beginPath();
    for (let k = 0; k < 5; k++) {
      const f = k / 4;
      seg(c, wx0 + (wx1 - wx0) * f, wy1 + 2, wx0 - W * (0.1 + f * 0.06), Y(0.84), OK, 0, 5);
    }
    c.stroke();
    c.restore();

    // crisp Gothic stone tracery, parapet quatrefoils & pinnacled buttresses
    c.strokeStyle = ink;
    c.lineWidth = max(0.85, 1.12 * sc);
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
      seg(c, xa, ys, xa, ys + (xb - xa) * 1.75, ok, 0, 3);
      seg(c, xb, ys, xb, ys + (xb - xa) * 1.75, ok, 0, 3);
    };
    ptd(wx0, wx1, wys, OK);
    ptd(wx0 - W * 0.008, wx1 + W * 0.008, wys - H * 0.005, OK);
    for (let k = 1; k < 3; k++) {
      const x = wx0 + ((wx1 - wx0) * k) / 3;
      seg(c, x, wys, x, wy1, OK, 0, 3);
    }
    for (const [ux, uy] of [
      [0.901, 0.336],
      [0.927, 0.336],
      [0.914, 0.308],
    ]) {
      const x = X(ux),
        y = Y(uy),
        r = W * 0.0085;
      trace(c, 16, (t) => [x + cos(t * TAU) * r, y + sin(t * TAU) * r], OK, 0);
    }
    seg(c, wx0, Y(0.425), wx1, Y(0.425), OK, 0, 3);
    seg(c, wx0, wy1, wx1, wy1, OK, 0, 3);
    ptd(dx0, dx1, dys, OK);
    seg(c, X(0.87), Y(0.16), X(1.03), Y(0.16), OK, 0, 4);
    seg(c, X(0.87), Y(0.188), X(1.03), Y(0.188), OK, 0, 4);
    for (let k = 0; k < 7; k++) {
      const x = X(0.885 + k * 0.02),
        y = Y(0.174),
        r = H * 0.009;
      for (let q = 0; q < 4; q++) {
        const qa = (q * PI) / 2;
        trace(
          c,
          8,
          (t) => {
            const a2 = qa + t * TAU;
            return [x + cos(qa) * r * 0.48 + cos(a2) * r * 0.48, y + sin(qa) * r * 0.48 + sin(a2) * r * 0.48];
          },
          OK,
          0,
        );
      }
    }
    for (const [u, vt, vb] of [
      [0.8, 0.21, 0.745],
      [0.855, 0.145, 0.745],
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
    // creeping organic ivy vines along the chapel's far right edge
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.7;
    c.beginPath();
    for (let k = 0; k < 28; k++) {
      const u = 0.962 + R(k, 857) * 0.048,
        v = 0.16 + R(k, 858) * 0.56,
        x = X(u),
        y = Y(v),
        r = W * (0.004 + 0.003 * R(k, 890));
      if (!OK(x, y, r)) continue;
      c.moveTo(x - r, y);
      c.quadraticCurveTo(x, y - r * 0.8, x + r, y);
      c.quadraticCurveTo(x, y + r * 0.8, x - r, y);
    }
    c.stroke();

    // --- foreground: perspective chipped temple steps, fallen tomb slab, riveted smoking drum, cohesive cowering crowd
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.95;
    c.beginPath();
    for (const v of [0.84, 0.885, 0.93, 0.975]) {
      let pen = 0;
      for (let x = X(-0.02); x <= X(1.02); x += 8) {
        const u = U(x),
          yy = Y(v + 0.004 * u + sin(u * 42 + v * 90) * 0.0018);
        if (OK(x, yy, 0)) {
          pen ? c.lineTo(x, yy) : c.moveTo(x, yy);
          pen = 1;
        } else pen = 0;
      }
    }
    // masonry block joints across steps
    for (const [v, jb] of [[0.84, 0.885], [0.885, 0.93], [0.93, 0.975]]) {
      for (let k = 0; k < 9; k++) {
        const u = 0.08 + k * 0.105 + R(k + floor(v * 100), 891) * 0.03;
        seg(c, X(u), Y(v + 0.004 * u), X(u + (u - 0.5) * 0.025), Y(jb + 0.004 * u), OK, 0, 3);
      }
    }
    c.stroke();
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.68;
    c.beginPath();
    hatch(
      c,
      (x, y) => {
        const v = V(y);
        return (v > 0.844 && v < 0.864) || (v > 0.889 && v < 0.908) || (v > 0.934 && v < 0.952);
      },
      X(-0.02),
      Y(0.84),
      X(1.02),
      Y(0.955),
      g * 0.85,
      0,
      OK,
      5,
    );
    c.stroke();
    // fallen carved tomb slab with thickness
    const slab = [
      [X(0.628), Y(0.795)],
      [X(0.64), Y(0.728)],
      [X(0.774), Y(0.76)],
      [X(0.766), Y(0.818)],
    ];
    fillP(c, slab, paper);
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.95;
    c.beginPath();
    outline(c, slab, OK, 1, 3);
    seg(c, X(0.628), Y(0.795), X(0.63), Y(0.815), OK, 0, 2);
    seg(c, X(0.63), Y(0.815), X(0.766), Y(0.838), OK, 0, 3);
    seg(c, X(0.766), Y(0.818), X(0.766), Y(0.838), OK, 0, 2);
    hatch(c, polyIns(slab), X(0.62), Y(0.72), X(0.78), Y(0.82), g * 0.8, 0.2, OK, 3);
    c.stroke();
    // smoking brazier/drum with iron bands and curling pink-tinted smoke plume
    const dr = [X(0.165), Y(0.83)];
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.95;
    c.beginPath();
    for (const yy of [0, 0.022, 0.048])
      trace(c, 24, (t) => [dr[0] + cos(t * TAU) * W * 0.03, dr[1] - H * yy + sin(t * TAU) * H * 0.011], OK, 0);
    seg(c, dr[0] - W * 0.03, dr[1], dr[0] - W * 0.03, dr[1] - H * 0.048, OK, 0, 3);
    seg(c, dr[0] + W * 0.03, dr[1], dr[0] + W * 0.03, dr[1] - H * 0.048, OK, 0, 3);
    c.stroke();
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.85;
    c.globalAlpha = 0.62 * A;
    c.beginPath();
    for (const off of [-0.008, 0.008])
      trace(
        c,
        36,
        (t) => [dr[0] + W * off + sin(t * 9 + p * 2.1 + off * 40) * W * 0.012 * t, dr[1] - H * 0.052 - t * H * 0.21 * A],
        OK,
        0,
      );
    c.stroke();
    c.globalAlpha = 1;
    // cohesive kneeling/cowering crowd with draped cloaks, bowed heads & pleading raised arms
    c.strokeStyle = ink;
    c.fillStyle = paper;
    for (let k = 0; k < 12; k++) {
      const u = 0.28 + (k / 11) * 0.31 + (R(k, 859) - 0.5) * 0.025,
        v = 0.848 + (k % 3) * 0.016,
        s = H * (0.026 + 0.01 * R(k, 861)),
        x = X(u),
        y = Y(v),
        lean = (k % 2 ? 1 : -1) * 0.22;
      if (!OK(x, y - s * 0.5, s * 0.8)) continue;
      // cloaked mound silhouette
      c.beginPath();
      c.moveTo(x - s * 0.55, y);
      c.quadraticCurveTo(x - s * 0.42 + lean * s, y - s * 0.85, x + lean * s, y - s * 0.92);
      c.quadraticCurveTo(x + s * 0.45 + lean * s, y - s * 0.8, x + s * 0.55, y);
      c.closePath();
      if (paper) c.fill();
      c.lineWidth = lw * 0.9;
      c.stroke();
      // head & subtle raised arm
      c.fillStyle = ink;
      c.beginPath();
      c.arc(x + lean * s * 1.1, y - s * 1.08, s * 0.19, 0, TAU);
      c.fill();
      if (k % 3 === 0) {
        c.lineWidth = lw * 0.72;
        c.beginPath();
        c.moveTo(x + lean * s, y - s * 0.76);
        c.lineTo(x + (lean > 0 ? s * 0.58 : -s * 0.58), y - s * 1.55);
        c.stroke();
      }
      c.fillStyle = paper;
    }
    // pale luminous risen figure standing at the chapel threshold
    c.strokeStyle = acc2;
    c.lineWidth = lw * 0.9;
    c.globalAlpha = 0.78 * A;
    c.beginPath();
    spirit(c, X(0.862), Y(0.722), H * 0.042, OK);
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

  K.register('temple', { id: 'cathedral', label: 'Colman’s Cathedral', draw: templeCathedral });

  /* ================= ALL MY SONS (Arthur Miller, 1947; Wyndham's Theatre 2025, dir. Ivo van Hove, design Jan Versweyveld) ================= */
  // Larry's apple tree: snapped above a short stump, the trunk pivoting from upright (an=-PI/2) to lying across the stage
  function appleTree(c, O, OK, bx, by, L, an, lw, g, fall) {
    const { ink, acc, paper } = O,
      ink2 = O.ink2 || ink,
      acc2 = O.acc2 || acc,
      ca = cos(an),
      sa = sin(an),
      curve = (s) => sin((s / L) * 3.1) * L * 0.022 - (s / L) ** 2 * L * 0.018,
      P = (s, n) => {
        const cn = n + curve(s);
        return [bx + ca * s - sa * cn, by + sa * s + ca * cn];
      };
    const hw = (s) => {
      const t = min(1, s / (0.62 * L));
      return L * (0.056 * (1 - 0.56 * t ** 0.85) + 0.008 * exp(-t * 14)) * (1 + 0.08 * sin(s * 0.085));
    };
    const TP = [];
    for (let k = 0; k <= 16; k++) {
      const s = (k / 16) * 0.62 * L;
      TP.push(P(s, -hw(s)));
    }
    for (let k = 16; k >= 0; k--) {
      const s = (k / 16) * 0.62 * L;
      TP.push(P(s, hw(s)));
    }
    fillP(c, TP, paper);
    // underside shadow hatching along the lower belly of the trunk
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.68;
    c.beginPath();
    for (let k = 0; k < 22; k++) {
      const s0 = 0.02 * L + R(k, 901) * 0.54 * L,
        l = L * (0.045 + 0.08 * R(k, 902)),
        f = 0.12 + R(k, 903) ** 0.62 * 0.82;
      const [x1, y1] = P(s0, hw(s0) * f),
        [x2, y2] = P(min(0.62 * L, s0 + l), hw(min(0.62 * L, s0 + l)) * f);
      seg(c, x1, y1, x2, y2, OK, 0, 3);
    }
    c.stroke();
    // bark furrows, gnarl knot, outer contour & jagged splintered butt
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.1;
    c.beginPath();
    outline(c, TP, OK, 1, 3);
    // bark knot near mid-trunk
    const [kx, ky] = P(0.28 * L, -hw(0.28 * L) * 0.18);
    if (OK(kx, ky, L * 0.02)) {
      trace(c, 12, (t) => [kx + cos(t * TAU) * L * 0.015, ky + sin(t * TAU) * L * 0.008], OK, 0);
    }
    for (let k = 0; k < 14; k++) {
      const s0 = 0.03 * L + R(k, 921) * 0.5 * L,
        l = L * (0.05 + 0.07 * R(k, 922)),
        f = (R(k, 923) - 0.5) * 1.4;
      const [x1, y1] = P(s0, hw(s0) * f),
        [x2, y2] = P(min(0.6 * L, s0 + l), hw(min(0.6 * L, s0 + l)) * (f + 0.1));
      seg(c, x1, y1, x2, y2, OK, 0, 3);
    }
    // dramatic splintered butt edge
    const J = [0, 0.038, -0.008, 0.05, -0.014, 0.032, -0.004, 0.018].map((q, i) =>
      P(q * L, -hw(0) + (i / 7) * hw(0) * 2),
    );
    for (let i = 1; i < J.length; i++) seg(c, J[i - 1][0], J[i - 1][1], J[i][0], J[i][1], OK, 0, 2);
    c.stroke();
    // warm torn inner heartwood glint inside the splintered end
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.72;
    c.globalAlpha = 0.65;
    c.beginPath();
    for (let i = 1; i < J.length - 1; i += 2) seg(c, J[i][0], J[i][1], J[i + 1][0], J[i + 1][1], OK, 0, 2);
    c.stroke();
    c.globalAlpha = 1;

    // organically curving, tapering limbs forked off the leader
    const B = [
      [0.44, -0.58, 0.36, 1],
      [0.5, 0.52, 0.38, -1],
      [0.58, -0.22, 0.43, 1],
      [0.61, 0.72, 0.29, -1],
      [0.7, -0.68, 0.28, 1],
      [0.76, 0.32, 0.31, -1],
      [0.86, -0.24, 0.23, 1],
    ];
    const tips = [];
    const limb = (x0, y0, a2, len, bend, w0, w1) => {
      const mx = x0 + cos(a2) * len * 0.52 - sin(a2) * len * bend,
        my = y0 + sin(a2) * len * 0.52 + cos(a2) * len * bend,
        x2 = x0 + cos(a2) * len,
        y2 = y0 + sin(a2) * len;
      c.lineWidth = w0;
      c.beginPath();
      trace(
        c,
        10,
        (t) => [
          (1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x2,
          (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y2,
        ],
        OK,
        0,
      );
      c.stroke();
      c.lineWidth = w1;
      c.beginPath();
      trace(
        c,
        6,
        (t) => {
          const tt = 0.55 + t * 0.45;
          return [
            (1 - tt) ** 2 * x0 + 2 * (1 - tt) * tt * mx + tt * tt * x2,
            (1 - tt) ** 2 * y0 + 2 * (1 - tt) * tt * my + tt * tt * y2,
          ];
        },
        OK,
        0,
      );
      c.stroke();
      return [x2, y2, mx, my];
    };
    c.strokeStyle = ink;
    for (const [s0, da, l, sd] of B) {
      const [x, y] = P(s0 * L, 0),
        a2 = an + da,
        [x2, y2, mx, my] = limb(x, y, a2, l * L, 0.12 * sd, lw * 2.0, lw * 1.15);
      tips.push([x2, y2, a2, l * L]);
      for (const db of [-0.48, 0.44]) {
        const xm = (x + mx + x2) / 3,
          ym = (y + my + y2) / 3,
          [x3, y3] = limb(xm, ym, a2 + db, l * L * 0.48, -0.08 * sd, lw * 1.2, lw * 0.72);
        tips.push([x3, y3, a2 + db, l * L * 0.48]);
      }
    }
    {
      const [x, y] = P(0.6 * L, 0),
        [x2, y2] = limb(x, y, an + 0.04, 0.4 * L, -0.06, lw * 2.1, lw * 1.0);
      tips.push([x2, y2, an, L * 0.34]);
    }

    // dense overlapping apple-leaf clusters with dark paper knockouts and fine midribs
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.72;
    tips.forEach(([x, y, a2, l], i) => {
      for (let k = 0; k < 10; k++) {
        const t = R(i * 11 + k, 904),
          lx = x - cos(a2) * l * t * 0.56 + (R(i * 11 + k, 905) - 0.5) * l * 0.42,
          ly = y - sin(a2) * l * t * 0.56 + (R(i * 11 + k, 906) - 0.5) * l * 0.42,
          la = R(i * 11 + k, 907) * TAU,
          ls = L * (0.032 + 0.018 * R(i * 11 + k, 924));
        if (!OK(lx, ly, ls * 0.5)) continue;
        const ex = lx + cos(la) * ls,
          ey = ly + sin(la) * ls,
          nx = -sin(la) * ls * 0.34,
          ny = cos(la) * ls * 0.34;
        c.fillStyle = paper;
        c.beginPath();
        c.moveTo(lx, ly);
        c.quadraticCurveTo((lx + ex) / 2 + nx, (ly + ey) / 2 + ny, ex, ey);
        c.quadraticCurveTo((lx + ex) / 2 - nx, (ly + ey) / 2 - ny, lx, ly);
        if (paper) c.fill();
        c.strokeStyle = k % 3 === 0 ? ink2 : ink;
        c.stroke();
        c.beginPath();
        c.moveTo(lx, ly);
        c.lineTo(lx + (ex - lx) * 0.72, ly + (ey - ly) * 0.72);
        c.stroke();
      }
    });

    // apples and delicate pale pink blossoms still clinging to the snapped boughs
    tips.forEach(([x, y, a2, l], i) => {
      if (i % 2) return;
      const ax = x - cos(a2) * l * 0.32 + L * 0.012,
        ay = y - sin(a2) * l * 0.32 + L * 0.018,
        r = L * (i % 4 === 0 ? 0.02 : 0.014);
      if (!OK(ax, ay, r)) return;
      c.fillStyle = acc;
      c.beginPath();
      c.arc(ax, ay, r, 0, TAU);
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.65;
      c.stroke();
      // tiny highlight dot
      c.fillStyle = acc2;
      c.globalAlpha = 0.7;
      c.beginPath();
      c.arc(ax - r * 0.3, ay - r * 0.3, r * 0.24, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
    });
  }
  function amsWyndhams(c, O) {
    const { a, p, ok, ink, acc, paper, sc } = O;
    if (a < 0.01) return;
    const ink2 = O.ink2 || ink,
      acc2 = O.acc2 || acc,
      halo = O.halo || paper,
      dp = p - O.i,
      A = sm(a * 1.3),
      F = frame(O, 1.5, 1, 0.56, 0.42),
      OK = mkOK(F, ok, O),
      lw = LW(O),
      g = HS(O),
      { X, Y, W, H } = F,
      V = (y) => (y - F.y0) / H;
    c.save();
    F.clip(c);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const fl = 0.68,
      ax = X(0.64),
      ay = Y(0.305),
      ar = H * 0.165,
      dx0 = X(0.868),
      dx1 = X(0.916),
      dy0 = Y(0.245);
    const inAp = (x, y) => hypot(x - ax, y - ay) < ar * 1.14,
      inDoor = (x, y) => x > dx0 - 2 && x < dx1 + 2 && y > dy0 - 2;

    // --- stark, weathered theatrical back wall: brushed horizontal grain, vertical panel seams & soft atmospheric shading
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.65;
    c.globalAlpha = 0.8;
    c.beginPath();
    const wRows = ceil((Y(fl) - Y(-0.02)) / (g * 1.28));
    for (let r = 0; r < wRows; r++) {
      const y = Y(-0.02) + r * g * 1.28;
      let pen = 0;
      for (let x = X(-0.02); x <= X(1.02); x += 6) {
        const dAp = hypot(x - ax, y - ay) / ar,
          gap = dAp > 1.12 && dAp < 1.32 && HH(x >> 3, r * 5) < 0.35;
        if (!inAp(x, y) && !inDoor(x, y) && !gap && OK(x, y, 0)) {
          pen ? c.lineTo(x, y) : c.moveTo(x, y);
          pen = 1;
        } else pen = 0;
      }
    }
    c.stroke();
    // darker theatrical vignette corners & subtle weathered diagonal washes (no blobby polka dots)
    c.globalAlpha = 0.92;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.72;
    c.beginPath();
    hatch(
      c,
      (x, y) =>
        V(y) < fl &&
        !inAp(x, y) &&
        !inDoor(x, y) &&
        ((x < X(0.32) && V(y) < 0.56) || (V(y) < 0.12 && x < X(0.54)) || (x < X(0.16) && V(y) < fl)),
      X(-0.02),
      Y(-0.02),
      X(0.55),
      Y(fl),
      g * 1.55,
      0.42,
      OK,
      5,
    );
    hatch(
      c,
      (x, y) => V(y) < fl && !inAp(x, y) && !inDoor(x, y) && (x < X(0.14) || (V(y) < 0.08 && x < X(0.3))),
      X(-0.02),
      Y(-0.02),
      X(0.32),
      Y(fl),
      g * 1.7,
      -0.46,
      OK,
      5,
    );
    // crisp architectural wall panel seams & faint scuff streaks
    for (let k = 1; k < 9; k++) {
      const u = k / 9;
      seg(c, X(u), Y(-0.02), X(u), Y(fl), (x, y, r) => !inAp(x, y) && !inDoor(x, y) && OK(x, y, r), 0, 5);
    }
    c.stroke();
    c.lineWidth = lw * 0.72;
    c.globalAlpha = 0.45;
    c.beginPath();
    for (let k = 0; k < 34; k++) {
      const x = X(R(k, 911)),
        y = Y(0.06 + R(k, 912) * (fl - 0.12)),
        l = W * (0.012 + 0.024 * R(k, 913)),
        an2 = (R(k, 914) - 0.5) * 0.7;
      if (inAp(x, y) || inDoor(x, y)) continue;
      seg(c, x, y, x + cos(an2) * l, y + sin(an2) * l, OK, 0, 3);
    }
    c.stroke();
    c.globalAlpha = 1;

    // --- the great round stage oculus: deep cylindrical reveal, luminous rose/cyan corona & poetic watching core
    c.save();
    c.fillStyle = paper;
    c.beginPath();
    c.arc(ax, ay, ar * 1.06, 0, TAU);
    if (paper) c.fill();
    // sculpted deep shadow reveal crescent on the left/top interior edge
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.78;
    c.beginPath();
    hatch(
      c,
      (x, y) => {
        const d = hypot(x - ax, y - ay),
          d2 = hypot(x - ax - ar * 0.12, y - ay - ar * 0.1);
        return d < ar && d2 > ar * 0.87;
      },
      ax - ar,
      ay - ar,
      ax + ar,
      ay + ar,
      g * 0.65,
      -0.75,
      OK,
      3,
    );
    c.stroke();
    // soft warm pink atmosphere disc fading into cool cyan crescent rim
    const ox = ax + ar * 0.045,
      oy = ay + ar * 0.04,
      lr = ar * 0.74 * (0.35 + 0.65 * A);
    c.globalAlpha = 0.82 * A;
    c.fillStyle = acc;
    c.beginPath();
    c.arc(ox, oy, lr, 0, TAU);
    c.fill();
    // delicate cool cyan moonlight crescent grazing the upper-left curve
    c.globalAlpha = 0.62 * A;
    c.strokeStyle = acc2;
    c.lineWidth = lw * 2.2;
    c.beginPath();
    trace(c, 36, (t) => [ox + cos(PI * 0.72 + t * PI * 0.95) * lr * 0.96, oy + sin(PI * 0.72 + t * PI * 0.95) * lr * 0.96], OK, 0);
    c.stroke();
    // delicate etched radial solar/iris corona lines
    c.globalAlpha = 0.82;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.56;
    c.beginPath();
    for (let k = 0; k < 56; k++) {
      const t = (k / 56) * TAU + dp * 0.06,
        r1 = lr * 0.36,
        r2 = lr * (0.76 + 0.2 * R(k, 915));
      seg(c, ox + cos(t) * r1, oy + sin(t) * r1, ox + cos(t) * r2, oy + sin(t) * r2, OK, 0, 3);
    }
    c.stroke();
    // poetic dark eclipsed core (drifting subtly with scroll)
    const px = ox + cl(dp, -1, 1) * lr * 0.26,
      py = oy - lr * 0.02;
    if (OK(px, py, 0)) {
      c.globalAlpha = 0.96;
      c.fillStyle = halo || paper;
      c.beginPath();
      c.arc(px, py, lr * 0.34, 0, TAU);
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.95;
      c.stroke();
      c.fillStyle = acc;
      c.globalAlpha = 0.85;
      c.beginPath();
      c.arc(px, py, lr * 0.08, 0, TAU);
      c.fill();
      c.fillStyle = ink;
      c.globalAlpha = 0.95;
      c.beginPath();
      c.arc(px - lr * 0.08, py - lr * 0.08, lr * 0.045, 0, TAU);
      c.fill();
    }
    // outer architectural bezel rings
    c.globalAlpha = 1;
    c.strokeStyle = ink;
    c.lineWidth = max(1.3, 2.1 * sc);
    c.beginPath();
    trace(c, 84, (t) => [ax + cos(t * TAU) * ar, ay + sin(t * TAU) * ar], OK, 0);
    c.stroke();
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.9;
    c.beginPath();
    trace(c, 84, (t) => [ax + cos(t * TAU) * ar * 1.11, ay + sin(t * TAU) * ar * 1.11], OK, 0);
    c.stroke();
    // subtle warm halo tick ring just outside the oculus
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.6;
    c.globalAlpha = 0.38 * A;
    c.beginPath();
    trace(c, 48, (t) => [ax + cos(t * TAU) * ar * 1.2, ay + sin(t * TAU) * ar * 1.2], (x, y, r) => V(y) < fl && OK(x, y, r), 0);
    c.stroke();
    c.restore();

    // --- the narrow backlit doorway, cool cyan threshold light wedge spilling across the stage floor
    c.save();
    // soft cyan backlight inside doorway
    c.fillStyle = acc2;
    c.globalAlpha = 0.24 * sm(A * 1.2);
    c.fillRect(dx0, dy0, dx1 - dx0, Y(fl) - dy0);
    // crisp diagonal wedge of doorway light sweeping forward across the floorboards
    c.fillStyle = acc2;
    c.globalAlpha = 0.16 * sm(A * 1.2);
    c.beginPath();
    c.moveTo(dx0, Y(fl));
    c.lineTo(dx1, Y(fl));
    c.lineTo(dx1 + W * 0.04, Y(1.02));
    c.lineTo(dx0 - W * 0.24, Y(1.02));
    c.closePath();
    c.fill();
    c.restore();

    // door frame jambs & lintel
    c.strokeStyle = ink;
    c.lineWidth = max(1.1, 1.75 * sc);
    c.beginPath();
    seg(c, dx0, Y(fl), dx0, dy0, OK, 0, 3);
    seg(c, dx0, dy0, dx1, dy0, OK, 0, 3);
    seg(c, dx1, dy0, dx1, Y(fl), OK, 0, 3);
    c.stroke();
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.72;
    c.beginPath();
    seg(c, dx0 - W * 0.009, Y(fl), dx0 - W * 0.009, dy0 - H * 0.012, OK, 0, 3);
    seg(c, dx0 - W * 0.009, dy0 - H * 0.012, dx1 + W * 0.009, dy0 - H * 0.012, OK, 0, 3);
    seg(c, dx1 + W * 0.009, dy0 - H * 0.012, dx1 + W * 0.009, Y(fl), OK, 0, 3);
    c.stroke();
    // sculpted silhouette of the waiting figure standing in the doorway
    {
      const fx = (dx0 + dx1) / 2,
        fb = Y(fl),
        fh = (fb - dy0) * 0.66 * sm(A * 1.2),
        fw = (dx1 - dx0) * 0.24;
      if (fh > 2 && OK(fx, fb - fh * 0.5, 0)) {
        c.fillStyle = ink;
        c.beginPath();
        c.moveTo(fx - fw * 0.85, fb);
        c.quadraticCurveTo(fx - fw * 1.1, fb - fh * 0.45, fx - fw * 1.25, fb - fh * 0.72);
        c.quadraticCurveTo(fx, fb - fh * 0.82, fx + fw * 1.25, fb - fh * 0.72);
        c.quadraticCurveTo(fx + fw * 1.1, fb - fh * 0.45, fx + fw * 0.85, fb);
        c.closePath();
        c.fill();
        c.beginPath();
        c.arc(fx, fb - fh * 0.88, fw * 0.62, 0, TAU);
        c.fill();
      }
    }

    // --- bare perspective stage floor with staggered board joints & subtle etched grain
    const vx = X(0.6),
      vy = Y(0.08);
    c.strokeStyle = ink;
    c.lineWidth = max(0.9, 1.2 * sc);
    c.beginPath();
    seg(c, X(-0.02), Y(fl), X(1.02), Y(fl), OK, 0, 4);
    c.stroke();
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.62;
    c.beginPath();
    for (let k = -15; k <= 17; k++) {
      const xb = X(0.6 + k * 0.065),
        t = (Y(fl) - vy) / (Y(1.02) - vy);
      seg(c, vx + (xb - vx) * t, Y(fl), xb, Y(1.02), OK, 0, 5);
    }
    for (let k = 1; k < 8; k++) {
      const y = Y(fl + (1.02 - fl) * (k / 8) ** 1.38);
      seg(c, X(-0.02), y, X(1.02), y, (x, yy, r) => HH(x >> 5, k * 3) < 0.46 && OK(x, yy, r), 0, 5);
    }
    c.stroke();

    // --- prologue storm rain slanting cleanly across the stage, thinning as the tree falls
    const fall = cl((A - 0.1) / 0.9, 0, 1) ** 2;
    c.strokeStyle = acc2;
    c.globalAlpha = 0.16 + 0.38 * (1 - fall);
    c.lineWidth = lw * 0.6;
    c.beginPath();
    for (let k = 0; k < 62; k++) {
      const x = X(R(k, 916) * 1.08),
        y = Y(R(k, 917) * fl),
        l = H * (0.045 + 0.03 * R(k, 925));
      if (inAp(x, y)) continue;
      seg(c, x, y, x - l * 0.24, y + l, OK, 0, 4);
    }
    c.stroke();
    c.globalAlpha = 1;

    // --- Larry's felled apple tree, cast ground shadow, flared splintered stump & fallen apples/petals
    const bx = X(0.32) - dp * W * 0.01,
      by = Y(0.858),
      L = H * 0.72,
      an = -PI / 2 + fall * (PI / 2 - 0.06);
    // soft elongated ground shadow hatched beneath the felled tree
    if (fall > 0.35) {
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.68;
      c.globalAlpha = 0.48 * sm((fall - 0.35) * 1.8);
      c.beginPath();
      hatch(
        c,
        (x, y) => {
          const sx = bx + W * 0.02,
            ex = bx + L * 0.96;
          return x > sx && x < ex && y > by + H * 0.012 && y < by + H * 0.056 && ((x - (sx + ex) * 0.5) / (L * 0.52)) ** 2 + ((y - (by + H * 0.034)) / (H * 0.026)) ** 2 < 1;
        },
        bx,
        by,
        bx + L,
        by + H * 0.08,
        g * 0.9,
        0,
        OK,
        4,
      );
      c.stroke();
      c.globalAlpha = 1;
    }
    // flared rooted stump left standing
    const sw = L * 0.058,
      STP = [
        [bx - sw * 1.32, by + H * 0.042],
        [bx - sw * 0.96, by + H * 0.004],
        [bx - sw * 0.4, by - H * 0.01],
        [bx + sw * 0.1, by + H * 0.006],
        [bx + sw * 0.65, by - H * 0.008],
        [bx + sw * 0.95, by + H * 0.004],
        [bx + sw * 1.35, by + H * 0.042],
      ];
    fillP(c, STP, paper);
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.15;
    c.beginPath();
    outline(c, STP, OK, 0, 2);
    c.stroke();
    // felled tree body + canopy
    appleTree(c, O, OK, bx + sw * 0.8 * fall, by - H * 0.004, L, an, lw, g, fall);
    // fallen apples & delicate scattered petals resting on the stage floor
    if (fall > 0.88) {
      for (let k = 0; k < 6; k++) {
        const x = X(0.56 + k * 0.064 + R(k, 918) * 0.026),
          y = Y(0.895 + R(k, 919) * 0.072),
          r = L * (k % 2 ? 0.013 : 0.018);
        if (!OK(x, y, r)) continue;
        // tiny floor contact shadow
        c.fillStyle = paper || ink;
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.5;
        c.globalAlpha = 0.55;
        c.beginPath();
        c.ellipse(x + r * 0.3, y + r * 0.82, r * 1.05, r * 0.34, 0, 0, TAU);
        c.stroke();
        c.globalAlpha = 1;
        c.fillStyle = acc;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fill();
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.68;
        c.stroke();
      }
    }
    c.restore();
  }

  K.register('allmysons', { id: 'wyndhams', label: 'The Felled Tree', draw: amsWyndhams });

  /* ================= LES MISÉRABLES (Schönberg & Boublil; RSC/Mackintosh 1985, design John Napier) ================= */
  function lmWheel(c, x, y, r, an, OK) {
    trace(c, 36, (t) => [x + cos(t * TAU) * r, y + sin(t * TAU) * r], OK, 0);
    trace(c, 36, (t) => [x + cos(t * TAU) * r * 0.84, y + sin(t * TAU) * r * 0.84], OK, 0);
    for (let k = 0; k < 12; k++) {
      const t = an + (k / 12) * TAU;
      seg(c, x + cos(t) * r * 0.16, y + sin(t) * r * 0.16, x + cos(t) * r * 0.84, y + sin(t) * r * 0.84, OK, 0, 3);
    }
    trace(c, 12, (t) => [x + cos(t * TAU) * r * 0.16, y + sin(t * TAU) * r * 0.16], OK, 0);
    trace(c, 12, (t) => [x + cos(t * TAU) * r * 0.06, y + sin(t * TAU) * r * 0.06], OK, 0);
  }
  function lmBarricade(c, O) {
    const { a, p, ok, ink, acc, paper, sc } = O;
    if (a < 0.01) return;
    const ink2 = O.ink2 || ink,
      acc2 = O.acc2 || acc,
      dp = p - O.i,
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
    const fl = 0.84;

    // --- smoky Paris night sky with billowing gunsmoke clouds & subtle fire glow behind the ridge
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.68;
    c.globalAlpha = 0.82;
    c.beginPath();
    const sRows = ceil((Y(0.5) - Y(-0.02)) / (g * 1.38));
    for (let r = 0; r < sRows; r++) {
      const yb = Y(-0.02) + r * g * 1.38;
      let pen = 0;
      for (let x = X(-0.02); x <= X(1.02); x += 6) {
        const u = U(x),
          yy = yb + sin(u * 13 + r * 0.5 + p * 0.45) * g * 0.9 + cos(u * 25 - r * 0.3) * g * 0.38;
        if (V(yy) < 0.5 && OK(x, yy, 0)) {
          pen ? c.lineTo(x, yy) : c.moveTo(x, yy);
          pen = 1;
        } else pen = 0;
      }
    }
    c.stroke();
    c.globalAlpha = 0.92;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.78;
    c.beginPath();
    hatch(
      c,
      (x, y) => V(y) < 0.21 + 0.055 * sin(U(x) * 10 + p * 0.6),
      X(-0.02),
      Y(-0.02),
      X(1.02),
      Y(0.28),
      g * 1.5,
      0.46,
      OK,
      6,
    );
    hatch(
      c,
      (x, y) => V(y) < 0.14 + 0.04 * cos(U(x) * 14 - 0.5) && (U(x) < 0.35 || U(x) > 0.72),
      X(-0.02),
      Y(-0.02),
      X(1.02),
      Y(0.22),
      g * 1.65,
      -0.44,
      OK,
      6,
    );
    c.stroke();
    c.globalAlpha = 1;

    // --- receding 1832 Parisian tenement facades with recessed mullioned windows, sills, iron balconies & cornices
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
      const insP = polyIns(P),
        bx = bbox(P);
      // plaster base hatching (lighter on right lit side, deeper shadow left)
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.68;
      c.beginPath();
      hatch(c, insP, bx[0], bx[1], bx[2], bx[3], g * (side > 0 ? 1.18 : 1.0), 0, OK, 4);
      c.stroke();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.74;
      c.beginPath();
      hatch(c, insP, bx[0], bx[1], bx[2], bx[3], g * (side > 0 ? 1.85 : 1.35), side > 0 ? -0.4 : 0.45, OK, 4);
      c.stroke();
      // French casement windows with recessed lintels, cross mullions, stone sills, tiny iron rails & shutters
      const cols = side > 0 ? [0.06, 0.29, 0.49, 0.65, 0.78, 0.88] : [0.09, 0.35, 0.55, 0.71, 0.84];
      for (let ci = 0; ci < cols.length; ci++) {
        const t0 = cols[ci],
          t1 = t0 + (1 - t0) * 0.115;
        for (let ri = 0; ri < 4; ri++) {
          const v0 = [0.08, 0.27, 0.46, 0.65][ri],
            Q = [fc.at(t0, v0), fc.at(t1, v0), fc.at(t1, v0 + 0.125), fc.at(t0, v0 + 0.125)];
          fillP(c, Q, paper);
          // occasional warm candlelit fire-reflection or cool moonlight pane
          if ((side < 0 && ci === 2 && ri === 1) || (side > 0 && ci === 1 && ri === 2)) {
            c.save();
            c.fillStyle = acc;
            c.globalAlpha = 0.28 * A;
            c.fill(pth(Q));
            c.restore();
          } else if (side > 0 && ci === 3 && ri === 0) {
            c.save();
            c.fillStyle = acc2;
            c.globalAlpha = 0.24 * A;
            c.fill(pth(Q));
            c.restore();
          }
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.82;
          c.beginPath();
          outline(c, Q, OK, 1, 3);
          const ins = polyIns(Q);
          vhatch(
            c,
            ins,
            min(Q[0][0], Q[1][0]),
            min(Q[0][1], Q[1][1]),
            max(Q[0][0], Q[1][0]),
            max(Q[2][1], Q[3][1]),
            g * 0.92,
            OK,
            3,
          );
          // central mullion & transom crossbars
          const [mx1, my1] = fc.at((t0 + t1) * 0.5, v0),
            [mx2, my2] = fc.at((t0 + t1) * 0.5, v0 + 0.125),
            [tx1, ty1] = fc.at(t0, v0 + 0.055),
            [tx2, ty2] = fc.at(t1, v0 + 0.055);
          seg(c, mx1, my1, mx2, my2, OK, 0, 2);
          seg(c, tx1, ty1, tx2, ty2, OK, 0, 2);
          // iron Juliet balcony guard bar across lower third
          const [rx1, ry1] = fc.at(t0 - 0.008, v0 + 0.1),
            [rx2, ry2] = fc.at(t1 + 0.008, v0 + 0.1);
          seg(c, rx1, ry1, rx2, ry2, OK, 0, 2);
          // heavier stone sill underneath
          const [sx1, sy1] = fc.at(t0 - 0.014, v0 + 0.132),
            [sx2, sy2] = fc.at(t1 + 0.014, v0 + 0.132);
          c.stroke();
          c.lineWidth = lw * 1.15;
          c.beginPath();
          seg(c, sx1, sy1, sx2, sy2, OK, 0, 2);
          c.stroke();
        }
      }
      // bold facade frame & double cornice string courses
      c.strokeStyle = ink;
      c.lineWidth = max(0.9, 1.2 * sc);
      c.beginPath();
      outline(c, P, OK, 1, 4);
      for (const v of [0.04, 0.054, 0.235, 0.425, 0.615, 0.805]) {
        const [x1, y1] = fc.at(0, v),
          [x2, y2] = fc.at(1, v);
        seg(c, x1, y1, x2, y2, OK, 0, 4);
      }
      c.stroke();
    }

    // --- far closing houses & clustered Parisian chimneys at the end of the alley
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.85;
    c.beginPath();
    const fx0 = X(0.48),
      fx1 = X(0.74);
    for (let k = 0; k < 6; k++) {
      const x = fx0 + ((fx1 - fx0) * k) / 6,
        w2 = (fx1 - fx0) / 6,
        t = Y(0.24 + 0.045 * R(k, 931));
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
      // pitched roof ridge & twin chimney pots
      seg(c, x, t, x + w2 * 0.5, t - H * 0.025, OK, 0, 2);
      seg(c, x + w2 * 0.5, t - H * 0.025, x + w2, t, OK, 0, 2);
      seg(c, x + w2 * 0.62, t - H * 0.01, x + w2 * 0.62, t - H * 0.045, OK, 0, 2);
      seg(c, x + w2 * 0.72, t - H * 0.008, x + w2 * 0.72, t - H * 0.038, OK, 0, 2);
      for (const v of [0.31, 0.4, 0.49]) seg(c, x + w2 * 0.34, Y(v), x + w2 * 0.34, Y(v + 0.04), OK, 0, 2);
    }
    c.stroke();

    // --- John Napier's revolve turntable & cobblestone paving lines
    const rx = X(0.66),
      ry = Y(0.928),
      rrx = W * 0.44,
      rry = H * 0.076;
    c.strokeStyle = ink;
    c.lineWidth = max(0.85, 1.15 * sc);
    c.beginPath();
    trace(c, 96, (t) => [rx + cos(t * TAU) * rrx, ry + sin(t * TAU) * rry], OK, 0);
    trace(c, 96, (t) => [rx + cos(t * TAU) * rrx * 1.045, ry + sin(t * TAU) * rry * 1.085], OK, 0);
    for (let k = 0; k < 40; k++) {
      const t = (k / 40) * TAU + dp * 0.9;
      if (sin(t) < -0.1) continue;
      seg(c, rx + cos(t) * rrx, ry + sin(t) * rry, rx + cos(t) * rrx * 1.045, ry + sin(t) * rry * 1.085, OK, 0, 2);
    }
    c.stroke();
    // subtle rotating inner plank ring & cobblestone courses outside the revolve
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.6;
    c.beginPath();
    trace(c, 72, (t) => [rx + cos(t * TAU) * rrx * 0.88, ry + sin(t * TAU) * rry * 0.88], OK, 0);
    for (let k = 1; k < 6; k++) {
      const y = Y(fl + ((1.02 - fl) * k) / 6);
      seg(
        c,
        X(-0.02),
        y,
        X(1.02),
        y,
        (x, yy, r) => OK(x, yy, r) && ((x - rx) / rrx) ** 2 + ((yy - ry) / rry) ** 2 > 1.12,
        0,
        5,
      );
    }
    c.stroke();

    // --- the barricade: jagged heaped mountain of street wreckage (not a stiff triangle!)
    const ap = [X(0.67) + dp * W * 0.02, Y(0.285)],
      bl = X(0.32),
      br = X(1.02),
      bb = Y(0.905);
    const RP = [
      [bl, bb],
      [X(0.39), Y(0.79)],
      [X(0.45), Y(0.68)],
      [X(0.5), Y(0.55)],
      [X(0.56), Y(0.47)],
      [X(0.61), Y(0.36)],
      [ap[0] - W * 0.035, ap[1] + H * 0.035],
      [ap[0] + W * 0.012, ap[1] + H * 0.006],
      [ap[0] + W * 0.05, ap[1] + H * 0.048],
      [X(0.78), Y(0.45)],
      [X(0.84), Y(0.56)],
      [X(0.91), Y(0.66)],
      [X(0.97), Y(0.78)],
      [br, bb],
    ].map(([x, y]) => [x, bb - (bb - y) * A]);
    fillP(c, RP, paper);
    // deep dramatic interior wreckage shadow so white foreground props pop cleanly
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.68;
    c.beginPath();
    hatch(c, polyIns(RP), bl, ap[1], br, bb, g * 0.92, 0.25, OK, 4);
    c.stroke();
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.72;
    c.beginPath();
    hatch(c, polyIns(RP), bl, ap[1], br, bb, g * 1.18, -0.58, OK, 4);
    c.stroke();
    // warm crimson rim glow catching the jagged top silhouette of the barricade
    c.strokeStyle = acc;
    c.lineWidth = lw * 1.05;
    c.globalAlpha = 0.6 * A;
    c.beginPath();
    outline(c, RP.slice(2, -2), OK, 0, 3);
    c.stroke();
    c.globalAlpha = 1;

    // 36 interlocking pieces of Parisian wreckage dropping into place on reveal
    const N = 36,
      items = [];
    for (let k = 0; k < N; k++) {
      const v = R(k, 932),
        u = R(k, 933),
        y = ap[1] + (bb - ap[1]) * (0.1 + 0.9 * v),
        hx = (y - ap[1]) / (bb - ap[1]),
        x = ap[0] + (((u - 0.5) * 2 * (ap[0] - bl + (br - ap[0]))) / 2.08) * hx + (R(k, 934) - 0.5) * W * 0.036;
      items.push({
        k,
        x,
        y,
        t: floor(R(k, 935) * 6),
        an: (R(k, 936) - 0.5) * 1.5,
        s: H * (0.062 + 0.052 * R(k, 937)) * (0.72 + 0.28 * hx),
      });
    }
    items.sort((m, n) => m.y - n.y);
    const fallI = (k) => sm(cl(A * 1.7 - R(k, 938) * 0.7, 0, 1));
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
      c.lineWidth = lw * 1.05;
      c.beginPath();
      if (it.t == 0) {
        c.arc(0, 0, s * 0.72, 0, TAU);
        if (paper) c.fill();
        c.beginPath();
        lmWheel(c, 0, 0, s * 0.72, it.k, ok2);
      } else if (it.t == 1) {
        const P = [
          [-s * 0.4, -s * 0.92],
          [s * 0.4, -s * 0.92],
          [s * 0.4, s * 0.92],
          [-s * 0.4, s * 0.92],
        ];
        fillP(c, P, paper);
        c.beginPath();
        outline(c, P, ok2, 1, 3);
        outline(
          c,
          [
            [-s * 0.27, -s * 0.78],
            [s * 0.27, -s * 0.78],
            [s * 0.27, -s * 0.08],
            [-s * 0.27, -s * 0.08],
          ],
          ok2,
          1,
          3,
        );
        outline(
          c,
          [
            [-s * 0.27, s * 0.08],
            [s * 0.27, s * 0.08],
            [s * 0.27, s * 0.78],
            [-s * 0.27, s * 0.78],
          ],
          ok2,
          1,
          3,
        );
        // doorknob plate
        seg(c, s * 0.3, -s * 0.04, s * 0.3, s * 0.04, ok2, 0, 2);
      } else if (it.t == 2) {
        for (const sx of [-0.18, 0.18]) seg(c, s * sx, -s * 1.15, s * sx, s * 1.15, ok2, 0, 3);
        for (let r2 = -4; r2 <= 4; r2++) seg(c, -s * 0.18, r2 * s * 0.24, s * 0.18, r2 * s * 0.24, ok2, 0, 3);
      } else if (it.t == 3) {
        const P = [
          [-s * 0.44, -s * 0.62],
          [s * 0.44, -s * 0.62],
          [s * 0.52, 0],
          [s * 0.44, s * 0.62],
          [-s * 0.44, s * 0.62],
          [-s * 0.52, 0],
        ];
        fillP(c, P, paper);
        c.beginPath();
        outline(c, P, ok2, 1, 3);
        // curved iron hoops
        for (const yy of [-0.36, 0.36]) seg(c, -s * 0.48, s * yy, s * 0.48, s * yy, ok2, 0, 3);
        vhatch(c, polyIns(P), -s * 0.52, -s * 0.62, s * 0.52, s * 0.62, g * 1.1, ok2, 3);
      } else if (it.t == 4) {
        seg(c, -s * 0.42, -s * 0.92, -s * 0.42, s * 0.62, ok2, 0, 3);
        seg(c, -s * 0.42, 0, s * 0.36, 0, ok2, 0, 3);
        seg(c, s * 0.36, 0, s * 0.36, s * 0.62, ok2, 0, 3);
        seg(c, -s * 0.42, s * 0.06, s * 0.32, s * 0.06, ok2, 0, 3);
        for (const yy of [-0.62, -0.32]) seg(c, -s * 0.42, s * yy, -s * 0.42 + s * 0.14, s * yy, ok2, 0, 2);
      } else {
        const P = [
          [-s * 1.15, -s * 0.09],
          [s * 1.15, -s * 0.09],
          [s * 1.15, s * 0.09],
          [-s * 1.15, s * 0.09],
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

    // --- scattered cobblestones piled at the base skirt of the barricade
    c.strokeStyle = ink;
    c.fillStyle = paper;
    c.lineWidth = lw * 0.8;
    for (let k = 0; k < 16; k++) {
      const cx = bl + (br - bl) * (0.04 + 0.92 * R(k, 941)),
        cy = bb - H * (0.005 + 0.025 * R(k, 942)),
        cw = W * (0.012 + 0.008 * R(k, 943)),
        ch = cw * 0.62;
      if (!OK(cx, cy, cw)) continue;
      c.beginPath();
      c.ellipse(cx, cy, cw, ch, (R(k, 944) - 0.5) * 0.4, 0, TAU);
      if (paper) c.fill();
      c.stroke();
    }

    // --- the fierce billowing red flag of 1832 planted at the summit
    const pole = H * 0.31 * sm(cl(A * 1.4 - 0.3, 0, 1)),
      fx = ap[0] - W * 0.01,
      fy = ap[1] + H * 0.025;
    if (pole > 2) {
      c.strokeStyle = ink;
      c.lineWidth = max(1.2, 1.85 * sc);
      c.beginPath();
      seg(c, fx, fy, fx + W * 0.014, fy - pole, OK, 0, 3);
      c.stroke();
      const fw = W * 0.155,
        fh = H * 0.108,
        ft = fy - pole,
        tx = fx + W * 0.014,
        FL = [];
      for (let k = 0; k <= 14; k++) {
        const t = k / 14;
        FL.push([tx + fw * t, ft + H * 0.016 * sin(t * 5.6 - p * 3.1) * t]);
      }
      // tattered swallowtail trailing edge
      FL.push([tx + fw * 0.9, ft + fh * 0.5 + H * 0.014 * sin(5.2 - p * 3.1)]);
      for (let k = 14; k >= 0; k--) {
        const t = k / 14;
        FL.push([tx + fw * t * 0.98, ft + fh + H * 0.02 * sin(t * 5.6 - p * 3.1 + 0.65) * t]);
      }
      if (OK(tx + fw / 2, ft + fh / 2, 0)) {
        c.fillStyle = acc;
        c.fill(pth(FL));
        c.strokeStyle = ink;
        c.lineWidth = lw * 1.05;
        c.beginPath();
        outline(c, FL, OK, 1, 3);
        // sculpted dark cloth fold curves across the waving banner
        for (const t of [0.22, 0.48, 0.72]) {
          const wv = sin(t * 5.6 - p * 3.1);
          trace(
            c,
            8,
            (s) => [
              tx + fw * (t + s * 0.04 * (wv > 0 ? 1 : -1)),
              ft + fh * (0.1 + s * 0.78) + H * 0.015 * wv * t,
            ],
            OK,
            0,
          );
        }
        c.stroke();
        // crisp bright pole finial knob
        c.fillStyle = ink;
        c.beginPath();
        c.arc(tx, ft, max(1.6, 2.2 * sc), 0, TAU);
        c.fill();
      }
    }

    // --- dramatic dual-tone stage beams slicing diagonally through the drifting gunsmoke
    c.strokeStyle = acc2;
    c.lineWidth = lw * 0.72;
    c.globalAlpha = 0.28 * A;
    c.beginPath();
    for (let k = 0; k < 5; k++) {
      seg(c, X(0.99 - k * 0.036), Y(-0.02), X(0.72 - k * 0.068), Y(fl), OK, 0, 6);
    }
    c.stroke();
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.8;
    c.globalAlpha = 0.26 * A;
    c.beginPath();
    for (let k = 0; k < 4; k++) {
      seg(c, X(0.92 - k * 0.035), Y(-0.02), X(0.64 - k * 0.062), Y(fl * 0.85), OK, 0, 6);
    }
    c.stroke();
    c.globalAlpha = 1;
    c.restore();
  }

  K.register('lesmis', { id: 'barricade', label: 'The Barricade', draw: lmBarricade });

})();
