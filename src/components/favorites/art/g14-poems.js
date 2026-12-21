import * as K from '../pen.js';

/* g14 poems (second pass): Dickinson x3 and Macbeth's speech, each drawn from its own images.
   mypower  - fell (the giant untouched, the pebble short, only me fell) / world (a pebble in the hand against the World)
   silence  - faceless (Silence as a cowled "Himself" with no face, only infinity) / ransom (a voice's ransom weighed against infinity)
   paradise - mansion (the old mansion, a tenant reversing the door, many footprints, Adam's apple) / ledger (Bliss's lease book, bankrupt)
   macbeth  - candle (out, out, brief candle; a walking shadow) / stage (a poor player's hour upon the stage) / road (tomorrows to dusty death)
   Research notes with sources: scripts/research/g14-poems.md */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;
  const line = (P, pts, ok, st = 5) => {
    for (let k = 0; k < pts.length - 1; k++) seg(P, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], ok, 0, st);
  };
  const poly = (P, pts, ok, st = 5) => line(P, [...pts, pts[0]], ok, st);
  const fillP = (c, pts) => {
    c.beginPath();
    pts.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    c.closePath();
  };
  const ell = (P, x, y, rx, ry, ok, a0 = 0, a1 = TAU, rot = 0, n) => {
    n = n || Math.max(10, Math.ceil((Math.abs(a1 - a0) * Math.max(rx, ry)) / 4));
    const cr = Math.cos(rot),
      sr = Math.sin(rot);
    trace(
      P,
      n,
      (t) => {
        const an = a0 + (a1 - a0) * t,
          u = Math.cos(an) * rx,
          v = Math.sin(an) * ry;
        return [x + u * cr - v * sr, y + u * sr + v * cr];
      },
      ok,
    );
  };
  const hatch = (P, x0, y0, x1, y1, st, ang, ok, inside) => {
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      cx = (x0 + x1) / 2,
      cy = (y0 + y1) / 2,
      Rr = Math.hypot(x1 - x0, y1 - y0) / 2,
      n = Math.max(2, Math.ceil(Rr / 3.5));
    const f = inside ? (x, y, r) => inside(x, y) && ok(x, y, r) : ok;
    for (let o = -Rr; o <= Rr; o += st)
      trace(
        P,
        n,
        (t) => {
          const s = (t * 2 - 1) * Rr,
            x = cx + ca * s - sa * o,
            y = cy + sa * s + ca * o;
          return x >= x0 && x <= x1 && y >= y0 && y <= y1 ? [x, y] : null;
        },
        f,
      );
  };
  const S_ = (c, P, col, lw, al = 1) => {
    c.globalAlpha = al;
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke(P);
    c.globalAlpha = 1;
  };
  const pip = (pts, x, y) => {
    let s = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i],
        [xj, yj] = pts[j];
      if (yi > y != yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) s = !s;
    }
    return s;
  };
  const dot = (c, x, y, r, ok, col, al = 1) => {
    if (!ok(x, y, r + 1)) return;
    c.globalAlpha = al;
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
  };
  const knock = (c, col, pts, al = 1) => {
    c.globalAlpha = al;
    c.fillStyle = col;
    fillP(c, pts);
    c.fill();
    c.globalAlpha = 1;
  };
  const qPt = (p0, p1, p2, t) => {
    const u = 1 - t;
    return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
  };
  const cPt = (p0, p1, p2, p3, t) => {
    const u = 1 - t;
    return [
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ];
  };
  const qCurve = (P, p0, p1, p2, ok, n = 16) => trace(P, n, (t) => qPt(p0, p1, p2, t), ok);
  const cCurve = (P, p0, p1, p2, p3, ok, n = 20) => trace(P, n, (t) => cPt(p0, p1, p2, p3, t), ok);
  const dashSeg = (P, x0, y0, x1, y1, ok, on = 6, off = 6) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 1) return;
    const per = on + off,
      cnt = Math.min(80, Math.ceil(len / per)),
      dx = (x1 - x0) / len,
      dy = (y1 - y0) / len;
    for (let k = 0; k < cnt; k++) {
      const a0 = k * per,
        a1 = Math.min(len, a0 + on);
      if (a1 <= a0) break;
      seg(P, x0 + dx * a0, y0 + dy * a0, x0 + dx * a1, y0 + dy * a1, ok, 0, 2);
    }
  };
  const sampleSegs = (segs, per = 10) => {
    const out = [];
    for (const s of segs) {
      if (s.length === 2) {
        if (Array.isArray(s[0])) out.push(s[0], s[1]);
        else out.push(s);
      } else if (s.length === 3) {
        for (let k = 0; k <= per; k++) out.push(qPt(s[0], s[1], s[2], k / per));
      } else if (s.length === 4) {
        for (let k = 0; k <= per; k++) out.push(cPt(s[0], s[1], s[2], s[3], k / per));
      }
    }
    return out;
  };
  const fillPath = (c, pts) => {
    c.beginPath();
    for (let k = 0; k < pts.length; k++) (k ? c.lineTo(pts[k][0], pts[k][1]) : c.moveTo(pts[k][0], pts[k][1]));
    c.closePath();
  };

  // a small engraved figure: feet at (x,y), height H, rotated by ang about the feet; arms as [elbow,hand] in local units (u right, v up)
  function figure(c, O, x, y, H, ang, arms, legs, col, lw, al) {
    const { ok, paper } = O,
      ca = Math.cos(ang),
      sa = Math.sin(ang),
      T = (u, v) => [x + (u * ca + v * sa) * H, y + (u * sa - v * ca) * H];
    const P = new Path2D(),
      hip = [0, 0.45],
      nk = [0, 0.79],
      hd = T(0, 0.9);
    // legs with slight knee bends
    const lk0 = [legs[0] * 0.48 - 0.02, 0.23],
      lk1 = [legs[1] * 0.46 + 0.02, 0.24];
    line(P, [T(legs[0] - 0.04, 0.01), T(legs[0], 0), T(...lk0), T(...hip), T(...lk1), T(legs[1], 0), T(legs[1] + 0.045, 0.01)], ok, 3);
    for (const [e, hn] of arms) line(P, [T(...nk), T(...e), T(...hn)], ok, 3);
    const tun = [
      T(-0.105, 0.79),
      T(0.105, 0.79),
      T(0.115, 0.62),
      T(0.175, 0.39),
      T(0.05, 0.37),
      T(-0.06, 0.4),
      T(-0.175, 0.38),
      T(-0.11, 0.62),
    ];
    knock(c, paper, tun, al);
    poly(P, tun, ok, 3);
    // belt sash
    line(P, [T(-0.11, 0.61), T(0.11, 0.61)], ok, 2);
    c.globalAlpha = al;
    c.fillStyle = paper;
    c.beginPath();
    c.arc(hd[0], hd[1], H * 0.088, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
    ell(P, hd[0], hd[1], H * 0.088, H * 0.088, ok);
    S_(c, P, col, lw, al);
    return { T, hd };
  }

  /* ================= I took my Power in my Hand ================= */
  function fell(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i, ink, ink2, acc, acc2, paper } = O;
    if (a < 0.01) return;
    const d = p - i,
      lw = Math.max(0.5, 0.8 * sc),
      ga = sm(a * 1.6);
    const H = Math.min(S * 2.08, h * 0.68, w * 0.4),
      gy = cy + S * 0.88 - d * S * 0.08,
      gx = w - Math.max(26, O.g * 0.5) - H * 0.34 + d * S * 0.09,
      rise = (1 - sm(a * 1.25)) * H * 0.45;
    const U = (x, y) => [gx + x * H, gy + rise + y * H];
    const hd = Math.min(S * 0.56, H * 0.29),
      xd = gx - H * 0.76,
      crestWave = Math.sin(p * 2.4) * 0.018;
    c.lineJoin = 'round';
    c.lineCap = 'round';

    // distant low hills of the Valley of Elah in whisper-light lavender
    const BG = new Path2D();
    const hxStart = Math.max(w * 0.33, xd - hd * 1.8);
    trace(
      BG,
      40,
      (t) => [
        hxStart + (w - 14 - hxStart) * t,
        gy - S * (0.14 + 0.14 * Math.sin(t * PI * 1.3 + 0.4) + 0.04 * Math.sin(t * PI * 4.2 + 1.1) - d * 0.02),
      ],
      ok,
    );
    trace(
      BG,
      36,
      (t) => [
        hxStart + (w - 14 - hxStart) * t,
        gy - S * (0.06 + 0.08 * Math.sin(t * PI * 2.1 + 1.9) + 0.025 * Math.cos(t * PI * 5.3)),
      ],
      ok,
    );
    S_(c, BG, ink2, lw * 0.55, 0.28 * ga);

    // ground plane: crisp primary horizon, heavy contact shadows, stratified stones and scrub
    const G = new Path2D(),
      GF = new Path2D(),
      gLeft = Math.min(xd - hd * 1.5, w * 0.4);
    seg(G, gLeft, gy, w - 16, gy, ok, 0, 6);
    // double-weighted engraved ground shadow beneath giant's feet & cast shadow stretching right
    for (let k = 0; k < 10; k++) {
      const f = k / 9,
        y = gy + 2 + f * S * 0.085,
        x0 = gx - H * 0.13 + f * H * 0.08,
        x1 = gx + H * (0.28 + f * 0.2);
      seg(GF, x0, y, Math.min(w - 16, x1), y, ok, 0, 4);
    }
    // cast shadow under fallen slinger
    for (let k = 0; k < 4; k++) {
      const y = gy + 2 + k * 2.2 * sc,
        x0 = xd - hd * (0.95 - k * 0.12),
        x1 = xd + hd * (0.22 - k * 0.08);
      seg(GF, x0, y, x1, y, ok, 0, 4);
    }
    // stratified pebbles & dry valley stones in perspective rows
    for (let k = 0; k < 24; k++) {
      const row = R(k, 1402),
        x = gLeft + (w - 22 - gLeft) * R(k, 1401),
        y = gy + S * (0.045 + row * row * 0.34),
        len = S * (0.025 + row * 0.095 + R(k, 1403) * 0.05);
      seg(GF, x, y, Math.min(w - 18, x + len), y, ok, 0, 4);
      if (k % 3 === 0) {
        const pr = (1.3 + row * 2.4) * sc;
        ell(GF, x + len * 0.35, y - pr * 0.45, pr * 1.4, pr * 0.65, ok, PI, TAU, 0, 10);
      }
    }
    // sparse dry grass tufts for foreground scale
    for (const [gxT, sT] of [
      [gLeft + S * 0.18, 0.85],
      [gx - H * 0.42, 0.65],
      [gx + H * 0.36, 0.9],
      [w - 42, 0.72],
    ]) {
      if (gxT > w - 20) continue;
      for (let b = -1; b <= 1; b++) {
        qCurve(
          GF,
          [gxT + b * 2 * sc, gy],
          [gxT + b * 5 * sc, gy - 6 * sT * sc],
          [gxT + b * 11 * sc, gy - (9 + Math.abs(b) * 2) * sT * sc],
          ok,
          8,
        );
      }
    }
    S_(c, GF, ink2, lw * 0.65, 0.65 * ga);
    S_(c, G, ink, lw * 1.25, ga);

    // ========= the giant: bronze-age hoplite, sculpted anatomy, plumed helm, weaver's-beam spear =========
    c.save();
    c.beginPath();
    c.rect(0, 0, w, gy + 0.5);
    c.clip();

    // muscular torso & arms silhouette (broad sloping shoulders, tapered waist, slight dynamic poise)
    const torsoPts = sampleSegs(
      [
        [U(-0.05, -0.835), U(0.05, -0.835)],
        [U(0.05, -0.835), U(0.16, -0.805), U(0.21, -0.71)],
        // raised upper arm reaching out to grasp the thick spear shaft
        [U(0.21, -0.71), U(0.245, -0.63), U(0.23, -0.55)],
        [U(0.23, -0.55), U(0.255, -0.52), U(0.255, -0.46)],
        [U(0.255, -0.46), U(0.195, -0.455)],
        [U(0.195, -0.455), U(0.175, -0.52), U(0.155, -0.58)],
        [U(0.155, -0.58), U(0.145, -0.66), U(0.135, -0.64)],
        [U(0.135, -0.64), U(0.13, -0.54), U(0.128, -0.445)],
        [U(0.128, -0.445), U(-0.128, -0.445)],
        [U(-0.128, -0.445), U(-0.13, -0.54), U(-0.138, -0.64)],
        // left shoulder/arm behind shield
        [U(-0.138, -0.64), U(-0.165, -0.58), U(-0.185, -0.5)],
        [U(-0.185, -0.5), U(-0.225, -0.53), U(-0.215, -0.71)],
        [U(-0.215, -0.71), U(-0.16, -0.805), U(-0.05, -0.835)],
      ],
      6,
    );
    // layered leather pteruges skirt curving out naturally from belt
    const skirtPts = sampleSegs(
      [
        [U(-0.132, -0.455), U(0.132, -0.455)],
        [U(0.132, -0.455), U(0.165, -0.37), U(0.182, -0.285)],
        [U(0.182, -0.285), U(0, -0.272), U(-0.182, -0.285)],
        [U(-0.182, -0.285), U(-0.165, -0.37), U(-0.132, -0.455)],
      ],
      7,
    );
    // muscular legs (slight warrior stance, curving thighs & calves)
    const legL = sampleSegs(
      [
        [U(-0.122, -0.29), U(-0.128, -0.21), U(-0.118, -0.15)],
        [U(-0.118, -0.15), U(-0.125, -0.09), U(-0.105, -0.02)],
        [U(-0.105, -0.02), U(-0.118, 0)],
        [U(-0.118, 0), U(-0.036, 0)],
        [U(-0.036, 0), U(-0.032, -0.09), U(-0.038, -0.16)],
        [U(-0.038, -0.16), U(-0.025, -0.23), U(-0.02, -0.29)],
      ],
      6,
    );
    const legR = sampleSegs(
      [
        [U(0.02, -0.29), U(0.025, -0.23), U(0.038, -0.16)],
        [U(0.038, -0.16), U(0.032, -0.09), U(0.036, 0)],
        [U(0.036, 0), U(0.118, 0)],
        [U(0.118, 0), U(0.105, -0.02)],
        [U(0.105, -0.02), U(0.125, -0.09), U(0.118, -0.15)],
        [U(0.118, -0.15), U(0.128, -0.21), U(0.122, -0.29)],
      ],
      6,
    );

    const [hx0, hy0] = U(0, -0.9),
      hr = H * 0.068;

    // 1. Legs knockout & engraved cross-hatched tunic/thighs
    for (const lg of [legL, legR]) {
      knock(c, paper, lg);
      c.save();
      fillPath(c, lg);
      c.clip();
      const LH = new Path2D();
      const xs = lg.map((q) => q[0]),
        ys = lg.map((q) => q[1]);
      hatch(LH, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), Math.max(2.2, 2.7 * sc), PI / 4, ok);
      hatch(
        LH,
        Math.min(...xs),
        Math.min(...ys),
        Math.max(...xs),
        Math.max(...ys),
        Math.max(3, 3.6 * sc),
        -PI / 4,
        ok,
        (x, y) => x > (Math.min(...xs) + Math.max(...xs)) * 0.45,
      );
      S_(c, LH, ink, lw * 0.55, 0.8);
      c.restore();
    }
    const LGOL = new Path2D();
    poly(LGOL, legL, ok, 4);
    poly(LGOL, legR, ok, 4);
    S_(c, LGOL, ink, lw * 1.4, 1);

    // 2. Sculpted bronze greaves with medial ridge, knee-boss, and calf shadow
    for (const s of [-1, 1]) {
      const gv = sampleSegs(
        [
          [U(s * 0.036, -0.228), U(s * 0.072, -0.244), U(s * 0.114, -0.225)],
          [U(s * 0.114, -0.225), U(s * 0.132, -0.15), U(s * 0.104, -0.025)],
          [U(s * 0.104, -0.025), U(s * 0.038, -0.025)],
          [U(s * 0.038, -0.025), U(s * 0.028, -0.13), U(s * 0.036, -0.228)],
        ],
        6,
      );
      knock(c, paper, gv);
      const GP = new Path2D(),
        GH = new Path2D();
      // medial shin ridge
      qCurve(GP, U(s * 0.072, -0.236), U(s * 0.075, -0.13), U(s * 0.07, -0.028), ok, 12);
      // knee boss ellipse
      const [kx, ky] = U(s * 0.072, -0.195);
      ell(GP, kx, ky, H * 0.022, H * 0.02, ok, 0, TAU, 0, 14);
      // engraved ankle/calf strap bands
      for (const yv of [-0.07, -0.135]) {
        const [a0x, a0y] = U(s * 0.035, yv),
          [a1x, a1y] = U(s * 0.115, yv);
        qCurve(GP, [a0x, a0y], [(a0x + a1x) / 2, a0y + H * 0.008], [a1x, a1y], ok, 8);
      }
      // right-side cylindrical shading hatch
      c.save();
      fillPath(c, gv);
      c.clip();
      hatch(
        GH,
        Math.min(U(s * 0.03, -0.25)[0], U(s * 0.135, -0.25)[0]),
        U(0, -0.25)[1],
        Math.max(U(s * 0.03, 0)[0], U(s * 0.135, 0)[0]),
        U(0, -0.02)[1],
        Math.max(2, 2.4 * sc),
        PI / 2,
        ok,
        (x) => x > gx + (s < 0 ? -H * 0.068 : H * 0.072),
      );
      S_(c, GH, ink, lw * 0.5, 0.78);
      c.restore();
      poly(GP, gv, ok, 4);
      // heavy armored bronze boot toes planted cleanly on ground
      const bt = [U(s * 0.034, -0.025), U(s * 0.106, -0.025), U(s * 0.118, 0), U(s * 0.028, 0)];
      knock(c, paper, bt);
      poly(GP, bt, ok, 3);
      S_(c, GP, ink, lw * 1.45, 1);
    }

    // 3. Layered pteruges skirt (leather strips curving cleanly over thighs)
    knock(c, paper, skirtPts);
    const PT = new Path2D(),
      PTH = new Path2D();
    c.save();
    fillPath(c, skirtPts);
    c.clip();
    const nStrips = 10;
    for (let k = 0; k <= nStrips; k++) {
      const f = k / nStrips - 0.5,
        [x0, y0] = U(f * 0.255, -0.45),
        [x1, y1] = U(f * 0.355, -0.275);
      qCurve(PT, [x0, y0], [(x0 + x1) / 2 + f * H * 0.015, (y0 + y1) / 2], [x1, y1], ok, 8);
      if (k < nStrips) {
        // rivet dot on each tab bottom
        const [rxT, ryT] = U((f + 0.5 / nStrips) * 0.34, -0.298);
        dot(c, rxT, ryT, 0.8 * sc, ok, ink);
      }
      // shade alternating outer/right strips for volume
      if (k >= 6 && k < nStrips) {
        const fa = (k + 0.1) / nStrips - 0.5,
          fb = (k + 0.9) / nStrips - 0.5;
        for (let t = 0.08; t < 0.95; t += 0.11) {
          const [sx0, sy0] = U(fa * (0.255 + 0.1 * t), -0.45 + 0.175 * t),
            [sx1, sy1] = U(fb * (0.255 + 0.1 * t), -0.45 + 0.175 * t);
          seg(PTH, sx0, sy0, sx1, sy1, ok, 0, 2);
        }
      }
    }
    // overlapping shorter upper tier of skirt tabs
    for (let k = 0; k < nStrips; k++) {
      const f0 = k / nStrips - 0.5,
        f1 = (k + 1) / nStrips - 0.5;
      qCurve(
        PT,
        U(f0 * 0.285, -0.375),
        U(((f0 + f1) / 2) * 0.295, -0.36),
        U(f1 * 0.285, -0.375),
        ok,
        6,
      );
    }
    S_(c, PTH, ink, lw * 0.5, 0.72);
    S_(c, PT, ink, lw * 0.8, 0.95);
    c.restore();
    const SKOL = new Path2D();
    poly(SKOL, skirtPts, ok, 4);
    S_(c, SKOL, ink, lw * 1.45, 1);

    // 4. Sculpted torso corselet in overlapping scale mail (denser on right shadow side)
    knock(c, paper, torsoPts);
    c.save();
    fillPath(c, torsoPts);
    c.clip();
    const MS = new Path2D(),
      MSH = new Path2D(),
      st = Math.max(3.2, H * 0.017),
      [, ty0] = U(0, -0.825),
      [, ty1] = U(0, -0.45);
    for (let y = ty0, r = 0; y < ty1; y += st * 0.78, r++) {
      const yn = (y - ty0) / (ty1 - ty0),
        bulge = Math.sin(yn * PI) * H * 0.014;
      for (let x = gx - H * 0.27 + (r % 2) * st * 0.9; x < gx + H * 0.27; x += st * 1.85) {
        const yOff = y + bulge * (1 - ((x - gx) / (H * 0.22)) ** 2);
        if (!ok(x, yOff, 2)) continue;
        // lit left scales delicate, shadowed right scales denser
        const inShade = x > gx + H * 0.04;
        MS.moveTo(x + st * 0.92, yOff);
        MS.arc(x, yOff, st * 0.92, 0, PI);
        if (inShade) {
          seg(MSH, x - st * 0.4, yOff + st * 0.2, x - st * 0.4, yOff + st * 0.78, ok, 0, 2);
          seg(MSH, x + st * 0.25, yOff + st * 0.1, x + st * 0.25, yOff + st * 0.8, ok, 0, 2);
        }
      }
    }
    // subtle shadow hatching along right torso flank & under shoulders
    hatch(MSH, gx + H * 0.07, ty0, gx + H * 0.27, ty1, Math.max(2.6, 3.1 * sc), -PI / 4, ok, (x, y) => x > gx + H * 0.09);
    S_(c, MSH, ink, lw * 0.45, 0.55);
    S_(c, MS, ink, lw * 0.55, 0.9);
    c.restore();

    // torso outline + shoulder pauldrons + embossed bronze war-belt
    const OL = new Path2D();
    poly(OL, torsoPts, ok, 4);
    // curved shoulder pteruges / pauldrons
    for (const s of [-1, 1]) {
      qCurve(OL, U(s * 0.08, -0.825), U(s * 0.145, -0.77), U(s * 0.148, -0.69), ok, 10);
      qCurve(OL, U(s * 0.148, -0.69), U(s * 0.195, -0.705), U(s * 0.215, -0.72), ok, 8);
    }
    // wide embossed bronze belt with central diamond clasp
    const beltTop = U(-0.132, -0.468),
      beltBot = U(0.132, -0.468);
    qCurve(OL, beltTop, U(0, -0.455), beltBot, ok, 10);
    qCurve(OL, U(-0.134, -0.44), U(0, -0.427), U(0.134, -0.44), ok, 10);
    const bk = [U(0, -0.469), U(0.025, -0.448), U(0, -0.427), U(-0.025, -0.448)];
    knock(c, paper, bk);
    poly(OL, bk, ok, 2);
    // pectoral line hints over scale mail
    qCurve(OL, U(-0.01, -0.7), U(-0.075, -0.675), U(-0.125, -0.7), ok, 10);
    qCurve(OL, U(0.01, -0.7), U(0.075, -0.675), U(0.125, -0.7), ok, 10);
    S_(c, OL, ink, lw * 1.48, 1);

    // 5. Head & sweeping Corinthian/Philistine plumed helmet (graceful curved crest!)
    // neck cylinder in shadow
    const neckPts = [U(-0.042, -0.855), U(0.042, -0.855), U(0.052, -0.822), U(-0.052, -0.822)];
    knock(c, paper, neckPts);
    const NP = new Path2D();
    hatch(NP, ...U(-0.05, -0.86), ...U(0.05, -0.82), Math.max(1.8, 2.2 * sc), PI / 2, ok);
    S_(c, NP, ink, lw * 0.5, 0.7);

    // flowing curved horsehair crest sweeping gracefully back
    const crestBase = sampleSegs(
      [
        [
          [hx0 - hr * 0.48, hy0 - hr * 0.92],
          [hx0 - hr * 0.1, hy0 - hr * 1.85],
          [hx0 + hr * 1.15, hy0 - hr * 1.65],
          [hx0 + hr * 1.48 + crestWave * hr, hy0 - hr * 0.62],
        ],
        [
          [hx0 + hr * 1.48 + crestWave * hr, hy0 - hr * 0.62],
          [hx0 + hr * 1.18, hy0 - hr * 0.58],
          [hx0 + hr * 0.85, hy0 - hr * 1.12],
          [hx0 - hr * 0.18, hy0 - hr * 0.86],
        ],
      ],
      10,
    );
    knock(c, paper, crestBase);
    const CR = new Path2D();
    poly(CR, crestBase, ok, 3);
    // individual flowing engraved horsehair strands inside crest
    for (let k = 1; k < 13; k++) {
      const f = k / 13;
      const p0 = cPt(
        [hx0 - hr * 0.45, hy0 - hr * 0.92],
        [hx0 - hr * 0.1, hy0 - hr * 1.8],
        [hx0 + hr * 1.12, hy0 - hr * 1.62],
        [hx0 + hr * 1.46 + crestWave * hr, hy0 - hr * 0.62],
        f * 0.92,
      );
      const p1 = cPt(
        [hx0 - hr * 0.18, hy0 - hr * 0.88],
        [hx0 + hr * 0.55, hy0 - hr * 1.28],
        [hx0 + hr * 0.98, hy0 - hr * 1.05],
        [hx0 + hr * 1.32 + crestWave * hr, hy0 - hr * 0.61],
        f,
      );
      qCurve(CR, p0, [(p0[0] + p1[0]) / 2 + hr * 0.12, (p0[1] + p1[1]) / 2 - hr * 0.1], p1, ok, 8);
    }
    S_(c, CR, ink, lw * 0.72, 0.95);

    // sculpted helmet dome, flared neck rim, cheek guards & nasal bar
    const helm = sampleSegs(
      [
        [
          [hx0 - hr * 1.08, hy0 + hr * 0.08],
          [hx0 - hr * 1.14, hy0 - hr * 0.95],
          [hx0 + hr * 0.0, hy0 - hr * 1.22],
          [hx0 + hr * 1.1, hy0 - hr * 0.88],
        ],
        [
          [hx0 + hr * 1.1, hy0 - hr * 0.88],
          [hx0 + hr * 1.15, hy0 - hr * 0.18],
          [hx0 + hr * 1.18, hy0 + hr * 0.25],
          [hx0 + hr * 0.92, hy0 + hr * 0.58],
        ],
        [[hx0 + hr * 0.92, hy0 + hr * 0.58], [hx0 + hr * 0.34, hy0 + hr * 0.86]],
        [[hx0 + hr * 0.34, hy0 + hr * 0.86], [hx0 + hr * 0.18, hy0 + hr * 0.18]],
        [[hx0 + hr * 0.18, hy0 + hr * 0.18], [hx0 + hr * 0.1, hy0 + hr * 0.14], [hx0 + hr * 0.09, hy0 + hr * 0.72]],
        [[hx0 + hr * 0.09, hy0 + hr * 0.72], [hx0 - hr * 0.09, hy0 + hr * 0.72]],
        [[hx0 - hr * 0.09, hy0 + hr * 0.72], [hx0 - hr * 0.1, hy0 + hr * 0.14], [hx0 - hr * 0.18, hy0 + hr * 0.18]],
        [[hx0 - hr * 0.18, hy0 + hr * 0.18], [hx0 - hr * 0.34, hy0 + hr * 0.86]],
        [[hx0 - hr * 0.34, hy0 + hr * 0.86], [hx0 - hr * 0.94, hy0 + hr * 0.58]],
        [[hx0 - hr * 0.94, hy0 + hr * 0.58], [hx0 - hr * 1.1, hy0 + hr * 0.32], [hx0 - hr * 1.08, hy0 + hr * 0.08]],
      ],
      6,
    );
    // dark face opening inside helm (deep paper fill + menacing eye-slit glints)
    c.fillStyle = paper;
    c.beginPath();
    c.ellipse(hx0, hy0 + hr * 0.18, hr * 0.85, hr * 0.65, 0, 0, TAU);
    c.fill();
    knock(c, paper, helm);
    const HM = new Path2D(),
      HMH = new Path2D();
    // helmet right-side bronze curvature hatch
    c.save();
    fillPath(c, helm);
    c.clip();
    hatch(HMH, hx0 + hr * 0.18, hy0 - hr * 1.25, hx0 + hr * 1.22, hy0 + hr * 0.9, Math.max(1.8, 2.2 * sc), PI / 2, ok);
    // dark bearded lower chin shadow
    S_(c, HMH, ink, lw * 0.45, 0.75);
    c.restore();
    // riveted brow band & subtle crest socket
    qCurve(HM, [hx0 - hr * 1.05, hy0 - hr * 0.12], [hx0, hy0 - hr * 0.28], [hx0 + hr * 1.05, hy0 - hr * 0.12], ok, 12);
    for (let k = 0; k < 7; k++) {
      const f = k / 6,
        rxB = hx0 + (f - 0.5) * hr * 1.85,
        ryB = hy0 - hr * 0.22 - Math.sin(f * PI) * hr * 0.1;
      dot(c, rxB, ryB, 0.8 * sc, ok, ink);
    }
    // dark menacing eye-slits beneath brow rim
    for (const s of [-1, 1]) {
      qCurve(
        HM,
        [hx0 + s * hr * 0.2, hy0 + hr * 0.08],
        [hx0 + s * hr * 0.44, hy0 - hr * 0.02],
        [hx0 + s * hr * 0.68, hy0 + hr * 0.07],
        ok,
        8,
      );
      dot(c, hx0 + s * hr * 0.43, hy0 + hr * 0.07, 1.05 * sc, ok, ink);
    }
    poly(HM, helm, ok, 4);
    S_(c, HM, ink, lw * 1.45, 1);

    // 6. Weaver's-beam spear: thick shaft, wood grain, bound socket, leaf-shaped forged blade with midrib + cyan glint
    const [sx, syTop] = U(0.268, -1.045),
      [, syBot] = U(0.268, 0),
      sw = H * 0.013,
      bladeBase = syTop + H * 0.105,
      SP = new Path2D(),
      SPG = new Path2D();
    c.fillStyle = paper;
    c.fillRect(sx - sw, bladeBase, sw * 2, syBot - bladeBase);
    seg(SP, sx - sw, bladeBase, sx - sw, syBot, ok, 0, 6);
    seg(SP, sx + sw, bladeBase, sx + sw, syBot, ok, 0, 6);
    // wood grain streaks along shaft + shadow side hatch
    for (let k = 0; k < 5; k++) {
      const gxS = sx - sw * 0.6 + k * sw * 0.34,
        yA = bladeBase + H * (0.04 + R(k, 1411) * 0.18),
        yB = syBot - H * (0.05 + R(k, 1412) * 0.25);
      seg(SPG, gxS, yA, gxS, yB, ok, 0, 4);
    }
    // bronze binding cord collar & heddle rings
    for (let k = 0; k < 6; k++) {
      const yr = bladeBase + H * (0.025 + k * 0.022);
      qCurve(SP, [sx - sw * 1.35, yr], [sx, yr + H * 0.006], [sx + sw * 1.35, yr], ok, 6);
    }
    // forged leaf-shaped iron spearhead with raised central midrib
    const head = sampleSegs(
      [
        [[sx, syTop - H * 0.025], [sx + sw * 2.35, syTop + H * 0.045], [sx + sw * 1.45, bladeBase - H * 0.018]],
        [[sx + sw * 1.45, bladeBase - H * 0.018], [sx + sw * 1.15, bladeBase + H * 0.012]],
        [[sx + sw * 1.15, bladeBase + H * 0.012], [sx - sw * 1.15, bladeBase + H * 0.012]],
        [[sx - sw * 1.15, bladeBase + H * 0.012], [sx - sw * 1.45, bladeBase - H * 0.018]],
        [[sx - sw * 1.45, bladeBase - H * 0.018], [sx - sw * 2.35, syTop + H * 0.045], [sx, syTop - H * 0.025]],
      ],
      6,
    );
    knock(c, paper, head);
    poly(SP, head, ok, 3);
    seg(SP, sx, syTop - H * 0.025, sx, bladeBase + H * 0.01, ok, 0, 4);
    // shade right bevel of spearhead
    c.save();
    fillPath(c, head);
    c.clip();
    hatch(SPG, sx, syTop - H * 0.03, sx + sw * 2.6, bladeBase + H * 0.02, Math.max(1.8, 2.2 * sc), -PI / 4, ok);
    S_(c, SPG, ink, lw * 0.5, 0.72);
    c.restore();
    // luminous cyan glint along left steel blade bevel
    const SG = new Path2D();
    qCurve(SG, [sx - sw * 0.35, syTop - H * 0.004], [sx - sw * 1.38, syTop + H * 0.035], [sx - sw * 1.05, bladeBase - H * 0.022], ok, 8);
    S_(c, SG, acc2, lw * 0.95, 0.8 * ga);
    // gauntleted hand curling around spear shaft (knuckles visible!)
    const [hnx, hny] = U(0.242, -0.49),
      handPts = [
        [sx - sw * 1.8, hny - H * 0.024],
        [sx + sw * 1.65, hny - H * 0.026],
        [sx + sw * 1.8, hny + H * 0.026],
        [sx - sw * 1.8, hny + H * 0.024],
      ];
    knock(c, paper, handPts);
    poly(SP, handPts, ok, 3);
    for (let f = -0.013; f <= 0.014; f += 0.013) {
      seg(SP, sx - sw * 0.6, hny + f * H, sx + sw * 1.65, hny + f * H, ok, 0, 2);
    }
    S_(c, SP, ink, lw * 1.25, 1);

    // 7. Curved round bronze hoplite shield (aspis) in 3/4 view with sun-ray boss & rim rivets
    const [shx, shy] = U(-0.215, -0.575),
      shr = H * 0.118,
      shPts = Array.from({ length: 28 }, (_, k) => [
        shx + Math.cos((k / 28) * TAU) * shr * 0.78,
        shy + Math.sin((k / 28) * TAU) * shr,
      ]);
    knock(c, paper, shPts);
    const PS = new Path2D(),
      PH = new Path2D(),
      PR = new Path2D();
    // outer bevel / thick concave bronze lip
    ell(PS, shx, shy, shr * 0.78, shr, ok);
    ell(PS, shx, shy, shr * 0.65, shr * 0.84, ok);
    // central hammered boss (umbo)
    ell(PS, shx - shr * 0.03, shy, shr * 0.19, shr * 0.24, ok);
    ell(PS, shx - shr * 0.04, shy, shr * 0.08, shr * 0.1, ok);
    // subtle engraved radial starburst rays inside shield field
    for (let k = 0; k < 12; k++) {
      const an = (k / 12) * TAU;
      seg(
        PH,
        shx + Math.cos(an) * shr * 0.22,
        shy + Math.sin(an) * shr * 0.27,
        shx + Math.cos(an) * shr * 0.6,
        shy + Math.sin(an) * shr * 0.78,
        ok,
        0,
        3,
      );
    }
    // rim rivets
    for (let k = 0; k < 16; k++) {
      const an = (k / 16) * TAU;
      dot(c, shx + Math.cos(an) * shr * 0.715, shy + Math.sin(an) * shr * 0.92, 1.0 * sc, ok, ink);
    }
    // right-side concave shield shadow hatch
    hatch(PH, shx - shr * 0.1, shy - shr, shx + shr * 0.8, shy + shr, Math.max(2.1, 2.6 * sc), PI / 2, ok, (x, y) => {
      const u = (x - shx) / (shr * 0.65),
        v = (y - shy) / (shr * 0.84);
      return u * u + v * v < 1 && u > 0.2;
    });
    // crisp left bronze sheen highlight in cyan
    ell(PR, shx - shr * 0.05, shy, shr * 0.7, shr * 0.9, ok, PI * 0.78, PI * 1.28);
    S_(c, PH, ink, lw * 0.52, 0.78);
    S_(c, PR, acc2, lw * 0.9, 0.7 * ga);
    S_(c, PS, ink, lw * 1.38, 1);
    c.restore();

    // ========= the cubit rod: double-edged engraved gauge with serif caps & sight-lines =========
    const rx = gx - H * 0.555,
      rodW = Math.max(2.2, 2.1 * sc),
      RD = new Path2D(),
      SLn = new Path2D(),
      top = gy - H * 1.005 * sm(a * 1.2);
    c.fillStyle = paper;
    c.fillRect(rx - rodW * 0.5, top, rodW, gy - top);
    seg(RD, rx - rodW * 0.5, gy, rx - rodW * 0.5, top, ok, 0, 6);
    seg(RD, rx + rodW * 0.5, gy, rx + rodW * 0.5, top, ok, 0, 6);
    // base foot serif resting on ground
    seg(RD, rx - S * 0.055, gy - 1, rx + S * 0.055, gy - 1, ok, 0, 3);
    const cu = H / 6.5;
    for (let k = 1; k <= 6; k++) {
      const y = gy - k * cu;
      if (y < top) break;
      seg(RD, rx - S * 0.068, y, rx + S * 0.068, y, ok, 0, 3);
      for (let m = 1; m < 4; m++) {
        const ySub = y + (cu * m) / 4;
        seg(RD, rx + rodW * 0.5, ySub, rx + S * 0.032, ySub, ok, 0, 2);
      }
    }
    S_(c, RD, ink2, lw * 0.95, ga);
    // delicate horizontal sight-line comparing giant's brow/crown & slinger's standing height
    if (gy - H * 0.985 >= top) {
      dashSeg(SLn, rx + S * 0.11, gy - H * 0.995, gx - H * 0.16, gy - H * 0.995, ok, 4, 5);
      const SPn = new Path2D();
      seg(SPn, rx - S * 0.11, gy - H * 0.995, rx + S * 0.11, gy - H * 0.995, ok, 0, 3);
      seg(SPn, rx - S * 0.11, gy - H * 0.995 - 3 * sc, rx - S * 0.11, gy - H * 0.995 + 3 * sc, ok, 0, 2);
      seg(SPn, rx + S * 0.11, gy - H * 0.995 - 3 * sc, rx + S * 0.11, gy - H * 0.995 + 3 * sc, ok, 0, 2);
      S_(c, SPn, acc, lw * 1.65, ga);
    }
    dashSeg(SLn, xd - hd * 0.08, gy - hd, rx - S * 0.11, gy - hd, ok, 4, 5);
    S_(c, SLn, ink2, lw * 0.55, 0.45 * ga);
    const MK = new Path2D();
    seg(MK, rx - S * 0.11, gy - hd, rx + S * 0.05, gy - hd, ok, 0, 3);
    seg(MK, rx - S * 0.11, gy - hd - 2.6 * sc, rx - S * 0.11, gy - hd + 2.6 * sc, ok, 0, 2);
    S_(c, MK, acc, lw * 1.65, ga);

    // ========= the pebble: graceful arc falling woefully short, subtle bounce & luminous glint =========
    const lx = xd + hd * 0.05,
      ly = gy - hd * 1.06,
      ex = rx + (gx - H * 0.42 - rx) * 0.46,
      t1 = sm((a - 0.12) / 0.55),
      qx = (lx + ex) / 2,
      qy = ly - S * 0.92;
    const B = (t) => qPt([lx, ly], [qx, qy], [ex, gy - 2.8 * sc], t);
    const nDots = Math.ceil(t1 * 32);
    for (let k = 1; k < nDots; k++) {
      const f = k / 32,
        [x, y] = B(f);
      dot(c, x, y, (0.65 + f * 0.45) * sc, ok, ink2, 0.3 + f * 0.55);
    }
    if (t1 > 0.02) {
      const [pxP, pyP] = B(t1);
      if (ok(pxP, pyP, 5)) {
        // faint shadow directly beneath pebble when resting in dirt
        if (t1 > 0.92) {
          c.globalAlpha = 0.65 * ga;
          c.fillStyle = ink2;
          c.beginPath();
          c.ellipse(pxP + 1.5 * sc, gy + 1, 3.8 * sc, 1.3 * sc, 0, 0, TAU);
          c.fill();
          c.globalAlpha = 1;
        }
        c.fillStyle = acc;
        c.beginPath();
        c.ellipse(pxP, pyP, 3.7 * sc, 2.8 * sc, 0.25, 0, TAU);
        c.fill();
        // tiny crisp cyan specular sparkle on upper left rim
        dot(c, pxP - 1.1 * sc, pyP - 0.8 * sc, 1.0 * sc, ok, acc2, 0.9 * ga);
      }
      if (t1 > 0.96) {
        const DU = new Path2D();
        // crisp dust impact burst arcs
        for (let k = 0; k < 5; k++) {
          const an = PI + 0.25 + k * 0.62;
          seg(
            DU,
            ex + Math.cos(an) * 6.5 * sc,
            gy - 2 + Math.sin(an) * 4 * sc,
            ex + Math.cos(an) * 12.5 * sc,
            gy - 2 + Math.sin(an) * 7.5 * sc,
            ok,
            0,
            3,
          );
        }
        S_(c, DU, ink2, lw * 0.75, 0.75 * ga);
      }
    }

    // ========= only me fell: tiny slinger toppling backward with slack leather sling & spare stones =========
    const f = sm((a - 0.4) / 0.5),
      ang = (-f * PI) / 2;
    const armUp = [
        [-0.13, 0.98],
        [-0.26, 1.18],
      ],
      armFl = [
        [-0.02, 0.96],
        [-0.02, 1.2],
      ],
      mix = (A, Bq) => [A[0] + (Bq[0] - A[0]) * f, A[1] + (Bq[1] - A[1]) * f];
    const arms = [
      [mix(armUp[0], armFl[0]), mix(armUp[1], armFl[1])],
      [mix([0.16, 0.74], [0.16, 0.58]), mix([0.29, 0.7], [0.06, 0.42])],
    ];
    const F = figure(
      c,
      O,
      xd,
      gy - 0.5 - f * hd * 0.11,
      hd,
      ang,
      arms,
      [-0.14 + f * 0.08, 0.2 + f * 0.14],
      ink,
      lw * 1.38,
      ga,
    );
    // tiny falling impact puff & motion arc behind his head
    if (f > 0.55) {
      const puffAl = (0.7 * (f - 0.55)) / 0.45,
        DS = new Path2D();
      for (let k = 0; k < 7; k++) {
        const x = xd - hd * (0.08 + R(k, 1405) * 1.08),
          r = hd * (0.045 + R(k, 1406) * 0.05);
        ell(DS, x, gy - r * 0.55, r * 1.55, r, ok, PI, TAU);
      }
      S_(c, DS, ink2, lw * 0.6, puffAl);
    }
    // braided leather sling lying slack in the dust + tiny spare stones beside belt
    const [hx, hy] = F.T(...arms[0][1]),
      SL = new Path2D(),
      ex2 = hx + (f > 0.5 ? -hd * 0.36 : hd * 0.12),
      ey2 = f > 0.5 ? gy - 1.5 * sc : hy - hd * 0.38;
    qCurve(SL, [hx, hy], [(hx + ex2) / 2, (hy + ey2) / 2 + hd * 0.12 * f], [ex2, ey2], ok, 12);
    // curved leather pouch oval at tip
    ell(SL, ex2 - hd * 0.02, ey2, hd * 0.07, hd * 0.03, ok, 0, TAU, -0.2);
    S_(c, SL, ink, lw * 1.05, ga);
    // two tiny spare smooth brook stones near the fallen pouch
    if (f > 0.4) {
      dot(c, ex2 - hd * 0.16, gy - 1.2 * sc, 1.4 * sc, ok, ink2, ga * 0.85);
      dot(c, ex2 - hd * 0.06, gy - 1.0 * sc, 1.15 * sc, ok, acc2, ga * 0.75);
    }
  }

  /* ================= Silence is all we dread ================= */
  function faceless(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i, ink, ink2, acc, acc2, paper } = O;
    if (a < 0.01) return;
    const d = p - i,
      lw = Math.max(0.5, 0.8 * sc),
      ga = sm(a * 1.5),
      FH = Math.min(S * 2.68, h * 0.79, w * 0.76),
      xc = w - Math.max(30, O.g * 0.6) - FH * 0.38 + d * S * 0.05,
      yb = cy + FH * 0.48 - d * S * 0.12;
    const rise = (1 - sm(a * 1.2)) * FH * 0.24,
      yt = yb - FH + rise,
      U = (u, v) => [xc + u * FH, yt + v * FH],
      sway = Math.sin(p * 1.1) * 0.007;
    c.lineJoin = 'round';
    c.lineCap = 'round';

    // barren infinite floor: high quiet horizon and sparse receding perspective plains
    const FL = new Path2D(),
      FLS = new Path2D(),
      flLeft = Math.max(w * 0.36, xc - FH * 1.25),
      flRight = w - 16;
    seg(FL, flLeft, yb, flRight, yb, ok, 0, 6);
    for (let k = 1; k <= 6; k++) {
      const y = yb + k * k * FH * 0.0095,
        spanL = FH * (0.42 + k * 0.14),
        spanR = FH * (0.38 + k * 0.12);
      seg(FL, Math.max(flLeft, xc - spanL), y, Math.min(flRight, xc + spanR), y, ok, 0, 6);
    }
    // subtle receding cast shadow behind and right of the monolithic robe
    for (let k = 0; k < 9; k++) {
      const f = k / 8,
        y = yb + 2 + f * FH * 0.058;
      seg(FLS, xc - FH * (0.14 - f * 0.08), y, Math.min(flRight, xc + FH * (0.42 + f * 0.22)), y, ok, 0, 4);
    }
    S_(c, FLS, ink2, lw * 0.6, 0.4 * ga);
    S_(c, FL, ink2, lw * 0.68, 0.65 * ga);

    // ========= the robe: smooth classical sculpted silhouette & heavy pooling hem =========
    const leftProfile = sampleSegs(
      [
        [U(0, -0.03), U(-0.085, -0.025), U(-0.14, 0.045), U(-0.16, 0.135)],
        [U(-0.16, 0.135), U(-0.175, 0.195), U(-0.235, 0.23), U(-0.285, 0.29)],
        [U(-0.285, 0.29), U(-0.31, 0.35), U(-0.305, 0.45), U(-0.302, 0.56)],
        [U(-0.302, 0.56), U(-0.312, 0.72), U(-0.335, 0.88), U(-0.375, 0.995)],
      ],
      8,
    ).map(([x, y]) => {
      const v = (y - yt) / FH;
      return [x + sway * v * FH, y];
    });
    const rightProfile = leftProfile
      .slice()
      .reverse()
      .map(([x, y]) => {
        const v = (y - yt) / FH;
        return [xc - (x - xc) + sway * v * FH * 2, y];
      });
    // heavy draped pooling hem curving organically across the floor
    const hemPts = [];
    for (let k = 0; k <= 36; k++) {
      const t = k / 36,
        u = -0.375 + t * 0.75,
        pleat = Math.sin(t * PI * 7) * 0.011 + Math.sin(t * PI * 14 + 0.6) * 0.004,
        bow = Math.sin(t * PI) * 0.018;
      hemPts.push(U(u + sway, 0.992 + bow - pleat));
    }
    const outl = [...leftProfile, ...hemPts, ...rightProfile];
    knock(c, paper, outl, ga);

    const RB = new Path2D(),
      FD = new Path2D(),
      SH = new Path2D(),
      SH2 = new Path2D();

    // deep vertical catenary robe flutes & sculpted fold valleys beneath forearms
    const foldDefs = [
      [-0.24, 0.47, -0.31, 0.992, -0.02],
      [-0.17, 0.56, -0.23, 1.005, -0.012],
      [-0.1, 0.62, -0.145, 1.01, -0.008],
      [-0.035, 0.65, -0.055, 1.012, -0.003],
      [0.035, 0.65, 0.055, 1.012, 0.003],
      [0.1, 0.62, 0.145, 1.01, 0.008],
      [0.17, 0.56, 0.23, 1.005, 0.012],
      [0.24, 0.47, 0.31, 0.992, 0.02],
    ];
    for (const [u0, v0, u1, v1, bow] of foldDefs) {
      const p0 = U(u0 + sway * v0, v0),
        p1 = U((u0 + u1) / 2 + bow + sway * 0.78, (v0 + v1) * 0.52),
        p2 = U(u1 + sway, v1);
      qCurve(FD, p0, p1, p2, ok, 18);
      // delicate inner crease highlight shadow ticks beside deep flutes on right half
      if (u0 >= 0) {
        for (let k = 1; k < 14; k++) {
          const t = k / 14,
            pt = qPt(p0, p1, p2, t),
            wH = FH * (0.014 + t * 0.018);
          seg(SH, pt[0] + 1, pt[1], pt[0] + wH, pt[1] + 2, ok, 0, 2);
        }
      }
    }

    // form-following right-side chiaroscuro drapery shadow (clipped cleanly to robe!)
    c.save();
    fillPath(c, outl);
    c.clip();
    // sweeping vertical shadow along right flank of lower skirt
    hatch(SH, ...U(0.08, 0.2), ...U(0.4, 1.04), Math.max(2.2, 2.7 * sc), PI / 2 - 0.06, ok, (x, y) => {
      const u = (x - xc) / FH,
        v = (y - yt) / FH;
      return u > 0.13 + v * 0.075 && v > 0.22;
    });
    // secondary diagonal cross-hatch in the deepest right recess
    hatch(SH2, ...U(0.18, 0.28), ...U(0.4, 1.04), Math.max(3, 3.6 * sc), -PI / 4, ok, (x, y) => {
      const u = (x - xc) / FH,
        v = (y - yt) / FH;
      return u > 0.2 + v * 0.065 && v > 0.34;
    });
    // deep shadow band right underneath folded sleeves
    for (let k = 0; k < 16; k++) {
      const f = k / 15,
        u = -0.26 + f * 0.54,
        yTop = 0.58 + Math.sin(f * PI) * 0.07;
      seg(SH2, ...U(u + sway * yTop, yTop), ...U(u + sway * (yTop + 0.06), yTop + 0.065 + f * 0.03), ok, 0, 3);
    }
    S_(c, SH, ink, lw * 0.48, 0.72 * ga);
    S_(c, SH2, ink, lw * 0.45, 0.58 * ga);
    c.restore();

    // outer robe & pooling hem contours
    line(RB, leftProfile, ok, 4);
    line(RB, rightProfile, ok, 4);
    line(RB, hemPts, ok, 4);

    // draped shoulder cape / cowl mantle falling smoothly across chest
    const mantleBot = [U(-0.29 + sway * 0.3, 0.295), U(0 + sway * 0.38, 0.385), U(0.29 + sway * 0.3, 0.295)];
    qCurve(RB, mantleBot[0], mantleBot[1], mantleBot[2], ok, 26);
    // radial drape folds rippling downward across shoulder mantle
    for (let k = 0; k < 7; k++) {
      const f = k / 6 - 0.5,
        u0 = f * 0.36,
        u1 = f * 0.5;
      qCurve(
        FD,
        U(u0 + sway * 0.24, 0.235),
        U((u0 + u1) / 2 + f * 0.02 + sway * 0.3, 0.295),
        U(u1 + sway * 0.34, 0.295 + Math.cos(f * PI) * 0.045),
        ok,
        10,
      );
    }

    // curved monastic bell sleeves meeting forward at the waist — wide empty hollow cuffs!
    for (const s of [-1, 1]) {
      const slPts = sampleSegs(
        [
          [U(s * 0.285 + sway * 0.35, 0.35), U(s * 0.335 + sway * 0.48, 0.46), U(s * 0.28 + sway * 0.56, 0.56)],
          [U(s * 0.28 + sway * 0.56, 0.56), U(s * 0.16 + sway * 0.62, 0.635), U(s * 0.025 + sway * 0.63, 0.642)],
          [U(s * 0.025 + sway * 0.63, 0.642), U(s * 0.015 + sway * 0.58, 0.59), U(s * 0.028 + sway * 0.54, 0.538)],
          [U(s * 0.028 + sway * 0.54, 0.538), U(s * 0.13 + sway * 0.5, 0.49), U(s * 0.205 + sway * 0.43, 0.415)],
        ],
        7,
      );
      knock(c, paper, slPts, ga);
      line(RB, slPts, ok, 3);
      // smooth concentric drapery wrinkles curving along forearm toward empty cuff
      qCurve(FD, U(s * 0.285 + sway * 0.4, 0.41), U(s * 0.18 + sway * 0.52, 0.51), U(s * 0.032 + sway * 0.56, 0.575), ok, 12);
      qCurve(FD, U(s * 0.295 + sway * 0.47, 0.475), U(s * 0.175 + sway * 0.56, 0.565), U(s * 0.03 + sway * 0.6, 0.608), ok, 12);
      // shadow along underside of each bell sleeve
      c.save();
      fillPath(c, slPts);
      c.clip();
      const SLH = new Path2D();
      hatch(SLH, ...U(s < 0 ? -0.34 : 0.02, 0.48), ...U(s < 0 ? -0.02 : 0.34, 0.66), Math.max(2.1, 2.6 * sc), s * 0.42, ok, (x, y) => {
        return (y - yt) / FH > 0.525 + Math.abs((x - xc) / FH) * 0.16;
      });
      S_(c, SLH, ink, lw * 0.48, 0.72 * ga);
      c.restore();
    }
    // dark overlapping hollow cuff openings — clearly NO HANDS inside
    const cuffOuter = U(sway * 0.59, 0.59);
    c.globalAlpha = ga;
    c.fillStyle = paper;
    c.beginPath();
    c.ellipse(cuffOuter[0], cuffOuter[1], FH * 0.036, FH * 0.056, 0, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
    const CH = new Path2D();
    hatch(CH, cuffOuter[0] - FH * 0.04, cuffOuter[1] - FH * 0.06, cuffOuter[0] + FH * 0.04, cuffOuter[1] + FH * 0.06, Math.max(1.5, 1.9 * sc), PI / 4, ok, (x, y) => {
      const u = (x - cuffOuter[0]) / (FH * 0.034),
        v = (y - cuffOuter[1]) / (FH * 0.054);
      return u * u + v * v < 1;
    });
    hatch(CH, cuffOuter[0] - FH * 0.04, cuffOuter[1] - FH * 0.06, cuffOuter[0] + FH * 0.04, cuffOuter[1] + FH * 0.06, Math.max(2, 2.5 * sc), -PI / 4, ok, (x, y) => {
      const u = (x - cuffOuter[0]) / (FH * 0.034),
        v = (y - cuffOuter[1]) / (FH * 0.054);
      return u * u + v * v < 1;
    });
    S_(c, CH, ink, lw * 0.55, 0.9 * ga);
    ell(RB, cuffOuter[0], cuffOuter[1], FH * 0.034, FH * 0.054, ok, 0, TAU, 0, 20);

    // ========= the deep arched cowl & Infinity inside =========
    const [hx, hy] = U(sway * 0.12, 0.135),
      hrx = FH * 0.088,
      hry = FH * 0.106;
    // heavy rolled hood outer rim framing dark void
    for (const s of [-1, 1]) {
      qCurve(FD, [hx + s * hrx * 1.15, hy + hry * 0.35], [hx + s * hrx * 1.48, hy + hry * 0.95], [hx + s * hrx * 1.85, hy + hry * 1.65], ok, 12);
    }
    c.globalAlpha = ga;
    c.fillStyle = paper;
    c.beginPath();
    c.ellipse(hx, hy, hrx, hry, 0, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
    ell(RB, hx, hy, hrx, hry, ok, 0, TAU, 0, 32);
    // rolled outer cowl lip catching sharp ink highlight on upper/left curve
    ell(RB, hx, hy - hry * 0.05, hrx * 1.26, hry * 1.24, ok, PI * 0.8, PI * 2.2, 0, 34);
    ell(FD, hx, hy - hry * 0.03, hrx * 1.12, hry * 1.11, ok, PI * 0.86, PI * 2.14, 0, 28);

    // true abyssal perspective tunnel inside hood: receding rings + orthogonal spokes + deep rim shadow
    const VO = new Path2D(),
      VOS = new Path2D(),
      vx = hx + Math.sin(p * 0.9) * hrx * 0.09,
      vy = hy - hry * 0.08,
      depth = sm(a * 1.12);
    // subtle radial perspective spokes vanishing into infinity
    for (let k = 0; k < 12; k++) {
      const an = (k / 12) * TAU,
        xOut = hx + Math.cos(an) * hrx * 0.96,
        yOut = hy + Math.sin(an) * hry * 0.96,
        xIn = vx + (xOut - vx) * 0.08,
        yIn = vy + (yOut - vy) * 0.08;
      seg(VOS, xOut, yOut, xIn, yIn, ok, 0, 3);
    }
    for (let k = 1; k < 34; k++) {
      const f = Math.pow(1 - k / 34, 2.15) * (1 - (1 - depth) * 0.48);
      if (f < 0.025) break;
      const cxR = vx + (hx - vx) * f,
        cyR = vy + (hy - vy) * f;
      ell(VO, cxR, cyR, hrx * f * 0.96, hry * f * 0.96, ok, 0, TAU, 0, 28);
    }
    // crescent inner-hood overhang shadow
    hatch(VOS, hx - hrx, hy - hry, hx + hrx, hy + hry, Math.max(2.1, 2.7 * sc), PI / 4, ok, (x, y) => {
      const u = (x - hx) / hrx,
        v = (y - hy) / hry;
      return u * u + v * v < 0.94 && (u + 0.35) * (u + 0.35) + (v + 0.28) * (v + 0.28) > 0.24;
    });
    S_(c, VOS, ink2, lw * 0.45, 0.48 * ga);
    S_(c, VO, ink, lw * 0.56, 0.88 * ga);
    S_(c, FD, ink, lw * 0.72, ga);
    S_(c, RB, ink, lw * 1.48, ga);

    // cold cyan inner abyss ring framing the single luminous pink vanishing point
    if (depth > 0.15) {
      const CR = new Path2D();
      ell(CR, vx, vy, Math.max(3.2, hrx * 0.11), Math.max(3.6, hry * 0.11), ok, 0, TAU, 0, 20);
      S_(c, CR, acc2, lw * 0.9, 0.72 * depth * ga);
    }
    dot(c, vx, vy, Math.max(1.8, 1.9 * sc), ok, acc, ga);

    // ========= a voice calling from the left: dissipating etched harmonic arcs =========
    const vxs = xc - FH * 0.63,
      vys = hy + FH * 0.045,
      t1 = sm((a - 0.22) / 0.72),
      wavePhase = ((p * 0.55) % 1 + 1) % 1;
    // small luminous breath/voice origin spark pulsing softly with p
    if (t1 > 0.05) {
      const pr = (1.6 + 0.55 * Math.sin(p * 3.1)) * sc;
      dot(c, vxs, vys, pr, ok, acc, t1 * ga);
      const OR = new Path2D();
      ell(OR, vxs, vys, pr * 2.4, pr * 2.4, ok, -0.9, 0.9, 0, 14);
      S_(c, OR, acc2, lw * 0.75, 0.55 * t1 * ga);
    }
    // radiating arcs fading and fracturing into silence before reaching the cowl
    for (let k = 0; k < 6; k++) {
      const f = (k + wavePhase * 0.35) / 6,
        r = FH * (0.04 + f * 0.32) * (0.65 + 0.35 * t1),
        al = Math.pow(1 - f, 1.35) * t1;
      if (al < 0.04) continue;
      const span = 0.56 - f * 0.14;
      const VP = new Path2D();
      ell(VP, vxs, vys, r, r * 1.18, ok, -span, span, 0, 20);
      S_(c, VP, acc, lw * (1.35 - f * 0.55), al * ga);
      // delicate faint lavender echo rib between outer pink waves
      if (k < 5) {
        const EP = new Path2D(),
          r2 = r + FH * 0.026;
        ell(EP, vxs, vys, r2, r2 * 1.18, ok, -span * 0.75, span * 0.75, 0, 16);
        S_(c, EP, ink2, lw * 0.55, al * 0.45 * ga);
      }
    }
  }

  /* ================= Paradise is that old mansion ================= */
  function mansion(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i, ink, ink2, acc, acc2, paper } = O;
    if (a < 0.01) return;
    const d = p - i,
      lw = Math.max(0.5, 0.75 * sc),
      BW = Math.min(S * 2.28, w * 0.41),
      bx1 = w - Math.max(22, O.g * 0.5) - BW * 0.08,
      bx0 = bx1 - BW,
      gy = cy + S * 0.54 - d * S * 0.11,
      MH = BW * 0.41,
      yt = gy - MH,
      rh = BW * 0.16,
      mid = (bx0 + bx1) / 2,
      ga = sm(a * 1.4);
    c.save();
    const ry = h + 4 - (h + 4 - (yt - rh * 1.95)) * sm(a * 1.35);
    c.beginPath();
    c.rect(0, ry, w, h);
    c.clip();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const T = new Path2D(),
      M = new Path2D(),
      B = new Path2D(),
      F = new Path2D(),
      C2 = new Path2D(),
      hs = Math.max(2, 2.5 * sc);

    // ========= hipped slate roof, ridge flashing, twin brick chimneys with clay pots =========
    const roof = [
      [bx0 - BW * 0.035, yt],
      [bx1 + BW * 0.035, yt],
      [bx1 - BW * 0.145, yt - rh],
      [bx0 + BW * 0.145, yt - rh],
    ];
    // faint dying wisp of cold smoke from left chimney drifting softly with p (tenant just left!)
    const lcx = bx0 + BW * 0.24,
      chTop = yt - rh * 1.46;
    if (a > 0.3) {
      const SM = new Path2D(),
        sa = sm((a - 0.3) / 0.65) * 0.45;
      trace(
        SM,
        24,
        (t) => [
          lcx + BW * 0.01 + t * BW * 0.08 + Math.sin(t * 5 + p * 1.8) * BW * 0.018 * t,
          chTop - BW * 0.035 - t * rh * 0.72,
        ],
        ok,
      );
      S_(c, SM, ink2, lw * 0.7, sa);
    }

    // twin tall Georgian brick chimneys with corbeled stone crowns & 3 clay pots each
    for (const cx of [bx0 + BW * 0.24, bx1 - BW * 0.24]) {
      const cw = BW * 0.044,
        ct = yt - rh * 1.46,
        cb = yt - rh * 0.7;
      // 3 terracotta chimney pots
      for (const po of [-0.58, 0, 0.58]) {
        const px = cx + po * cw,
          pwP = cw * 0.2,
          phP = cw * 0.44;
        knock(c, paper, [
          [px - pwP, ct],
          [px - pwP * 0.85, ct - phP],
          [px + pwP * 0.85, ct - phP],
          [px + pwP, ct],
        ]);
        poly(
          T,
          [
            [px - pwP, ct],
            [px - pwP * 0.85, ct - phP],
            [px + pwP * 0.85, ct - phP],
            [px + pwP, ct],
          ],
          ok,
          3,
        );
        seg(M, px - pwP * 1.05, ct - phP, px + pwP * 1.05, ct - phP, ok, 0, 2);
      }
      knock(c, paper, [
        [cx - cw, cb],
        [cx - cw, ct],
        [cx + cw, ct],
        [cx + cw, cb],
      ]);
      poly(
        M,
        [
          [cx - cw, cb],
          [cx - cw, ct],
          [cx + cw, ct],
          [cx + cw, cb],
        ],
        ok,
      );
      // corbeled stone crown
      seg(M, cx - cw * 1.28, ct, cx + cw * 1.28, ct, ok, 0, 4);
      seg(M, cx - cw * 1.22, ct + cw * 0.22, cx + cw * 1.22, ct + cw * 0.22, ok, 0, 4);
      seg(T, cx - cw * 1.08, ct + cw * 0.42, cx + cw * 1.08, ct + cw * 0.42, ok, 0, 4);
      // fine brick horizontal courses & right-side chimney shadow
      for (let y = ct + cw * 0.65; y < cb - 2; y += hs * 1.6) seg(F, cx - cw, y, cx + cw, y, ok, 0, 3);
      hatch(F, cx + cw * 0.28, ct + cw * 0.44, cx + cw, cb, hs * 0.95, PI / 2, ok);
    }

    knock(c, paper, roof);
    poly(B, roof, ok);
    // rolled lead ridge flashing cap across top crest
    seg(M, roof[3][0], roof[3][1] - 1.5, roof[2][0], roof[2][1] - 1.5, ok, 0, 5);
    // staggered slate courses across roof slope
    for (let k = 1; k < 8; k++) {
      const f = k / 8,
        y = yt - rh * f,
        xa = roof[0][0] + (roof[3][0] - roof[0][0]) * f,
        xb = roof[1][0] + (roof[2][0] - roof[1][0]) * f;
      seg(T, xa, y, xb, y, ok, 0, 5);
      for (let x = xa + (((k % 2) * 0.5 + 0.25) * BW) / 24; x < xb; x += BW / 24)
        seg(F, x, y, x, y + rh / 8, ok, 0, 4);
    }
    // shade right hip face subtly for three-dimensional depth
    hatch(F, mid + BW * 0.12, yt - rh, roof[1][0], yt, hs * 1.25, -PI / 3, ok, (x, y) => {
      const f = (yt - y) / rh;
      return x > roof[1][0] - BW * 0.19 - (roof[1][0] - roof[2][0]) * f * 0.1 && pip(roof, x, y);
    });
    // subtle diagonal hip ridges separating side planes
    seg(M, roof[0][0] + BW * 0.11, yt, roof[3][0], roof[3][1], ok, 0, 4);
    seg(M, roof[1][0] - BW * 0.11, yt, roof[2][0], roof[2][1], ok, 0, 4);

    // classical triangular pediment with recessed tympanum hatch & bull's-eye oculus
    const pw = BW * 0.165,
      ped = [
        [mid - pw, yt],
        [mid, yt - rh * 0.88],
        [mid + pw, yt],
      ];
    knock(c, paper, ped);
    poly(B, ped, ok);
    const pedIn = [
      [mid - pw * 0.82, yt - rh * 0.08],
      [mid, yt - rh * 0.71],
      [mid + pw * 0.82, yt - rh * 0.08],
    ];
    poly(T, pedIn, ok, 3);
    hatch(F, mid - pw * 0.85, yt - rh * 0.75, mid + pw * 0.85, yt - rh * 0.05, hs * 1.35, PI / 2, ok, (x, y) =>
      pip(pedIn, x, y),
    );
    const ocY = yt - rh * 0.31,
      ocR = rh * 0.17;
    c.fillStyle = paper;
    c.beginPath();
    c.arc(mid, ocY, ocR, 0, TAU);
    c.fill();
    ell(M, mid, ocY, ocR, ocR, ok, 0, TAU, 0, 22);
    ell(T, mid, ocY, ocR * 0.78, ocR * 0.78, ok, 0, TAU, 0, 18);
    // radial bull's-eye muntin crossbars
    seg(T, mid - ocR * 0.78, ocY, mid + ocR * 0.78, ocY, ok, 0, 3);
    seg(T, mid, ocY - ocR * 0.78, mid, ocY + ocR * 0.78, ok, 0, 3);

    // ========= walls, dentil cornice, string courses, water-table & quoins =========
    knock(c, paper, [
      [bx0, yt],
      [bx1, yt],
      [bx1, gy],
      [bx0, gy],
    ]);
    poly(
      B,
      [
        [bx0, yt],
        [bx1, yt],
        [bx1, gy],
        [bx0, gy],
      ],
      ok,
    );
    // classical eaves cornice & delicate dentil row
    seg(B, bx0 - BW * 0.04, yt + 1, bx1 + BW * 0.04, yt + 1, ok, 0, 5);
    seg(M, bx0, yt + MH * 0.055, bx1, yt + MH * 0.055, ok, 0, 5);
    for (let x = bx0 + BW * 0.015; x < bx1 - BW * 0.015; x += BW / 46)
      seg(T, x, yt + 2, x, yt + MH * 0.05, ok, 0, 2);
    // projecting string/belt courses with fine tucked shadow lines underneath
    for (const fyS of [0.365, 0.685]) {
      const yS = yt + MH * fyS;
      seg(M, bx0 - 2, yS, bx1 + 2, yS, ok, 0, 5);
      seg(T, bx0, yS + MH * 0.018, bx1, yS + MH * 0.018, ok, 0, 5);
    }
    // subtle ground stone water-table plinth
    seg(M, bx0, gy - MH * 0.04, bx1, gy - MH * 0.04, ok, 0, 5);
    // corner quoins with alternating shadow edges
    for (const s of [0, 1])
      for (let y = yt + MH * 0.055, k = 0; y < gy - MH * 0.045; y += MH / 10, k++) {
        const x = s ? bx1 : bx0,
          qw = BW * (k % 2 ? 0.028 : 0.044) * (s ? -1 : 1);
        poly(
          T,
          [
            [x, y],
            [x + qw, y],
            [x + qw, y + MH / 10],
            [x, y + MH / 10],
          ],
          ok,
          4,
        );
        if (s === 1) hatch(F, x + qw, y, x, y + MH / 10, hs * 1.15, PI / 2, ok);
      }

    // ========= seven bays of 6-over-6 Georgian sash windows & crooked louvered shutters =========
    const cols = 7,
      cw = BW / cols,
      ww = cw * 0.41,
      wh = MH * 0.195;
    for (let r = 0; r < 3; r++)
      for (let k = 0; k < cols; k++) {
        if (r == 2 && k == 3) continue;
        const x = bx0 + cw * (k + 0.5) - ww / 2,
          y = yt + MH * (0.115 + r * 0.312);
        // flat-arch stone lintel with central keystone
        poly(
          T,
          [
            [x - ww * 0.1, y - wh * 0.14],
            [x + ww * 1.1, y - wh * 0.14],
            [x + ww * 1.04, y],
            [x - ww * 0.04, y],
          ],
          ok,
          3,
        );
        poly(
          M,
          [
            [x + ww * 0.4, y - wh * 0.18],
            [x + ww * 0.6, y - wh * 0.18],
            [x + ww * 0.56, y],
            [x + ww * 0.44, y],
          ],
          ok,
          2,
        );
        // projecting sill with shadow underneath
        poly(
          M,
          [
            [x - ww * 0.14, y + wh],
            [x + ww * 1.14, y + wh],
            [x + ww * 1.14, y + wh * 1.1],
            [x - ww * 0.14, y + wh * 1.1],
          ],
          ok,
          3,
        );
        // outer window sash frame + meeting rail + 6-over-6 muntins
        poly(
          M,
          [
            [x, y],
            [x + ww, y],
            [x + ww, y + wh],
            [x, y + wh],
          ],
          ok,
          4,
        );
        seg(M, x, y + wh * 0.5, x + ww, y + wh * 0.5, ok, 0, 3);
        for (const fM of [1 / 3, 2 / 3]) seg(T, x + ww * fM, y, x + ww * fM, y + wh, ok, 0, 3);
        seg(T, x, y + wh * 0.25, x + ww, y + wh * 0.25, ok, 0, 2);
        seg(T, x, y + wh * 0.75, x + ww, y + wh * 0.75, ok, 0, 2);
        // quiet angled pane hatching & luminous cyan moon-glint on two upper panes
        hatch(F, x, y, x + ww, y + wh, hs * 1.35, PI / 4, ok, (xx, yy) => xx - x < (yy - y) * 0.5 + ww * 0.16);
        if ((r === 0 && k === 1) || (r === 1 && k === 5)) {
          seg(C2, x + ww * 0.15, y + wh * 0.35, x + ww * 0.62, y + wh * 0.08, ok, 0, 2);
          seg(C2, x + ww * 0.25, y + wh * 0.44, x + ww * 0.82, y + wh * 0.12, ok, 0, 2);
        }
        // louvered shutters — most neat, several slipped on a broken hinge swinging slightly with p
        const shW = ww * 0.34,
          isCrookR = R(k + r * 7, 1500) < 0.28,
          isCrookL = R(k + r * 11, 1503) < 0.18;
        if (isCrookR) {
          const sx = x + ww * 1.06,
            swayS = Math.sin(p * 1.7 + k + r) * 0.04,
            an = 0.22 + R(k, 1501) * 0.26 + swayS,
            sp = [
              [sx, y],
              [sx + shW, y + Math.sin(an) * shW * 0.65],
              [sx + shW - Math.sin(an) * wh * 0.22, y + wh + Math.sin(an) * shW * 0.65],
              [sx - Math.sin(an) * wh * 0.22, y + wh],
            ];
          knock(c, paper, sp);
          poly(T, sp, ok, 3);
          for (let l = 1; l < 7; l++) {
            const fL = l / 7,
              lx0 = sp[0][0] + (sp[3][0] - sp[0][0]) * fL,
              ly0 = sp[0][1] + (sp[3][1] - sp[0][1]) * fL,
              lx1 = sp[1][0] + (sp[2][0] - sp[1][0]) * fL,
              ly1 = sp[1][1] + (sp[2][1] - sp[1][1]) * fL;
            seg(F, lx0, ly0, lx1, ly1, ok, 0, 2);
          }
        } else {
          const sx = x + ww * 1.05;
          poly(
            T,
            [
              [sx, y],
              [sx + shW, y],
              [sx + shW, y + wh],
              [sx, y + wh],
            ],
            ok,
            2,
          );
          for (let l = 1; l < 6; l++) seg(F, sx + 1, y + (wh * l) / 6, sx + shW - 1, y + (wh * l) / 6, ok, 0, 2);
        }
        if (isCrookL) {
          const sx = x - ww * 0.06,
            swayS = Math.sin(p * 1.5 + r * 2) * 0.03,
            an = 0.2 + R(r, 1504) * 0.2 + swayS,
            sp = [
              [sx - shW, y + Math.sin(an) * shW * 0.6],
              [sx, y],
              [sx + Math.sin(an) * wh * 0.18, y + wh],
              [sx - shW + Math.sin(an) * wh * 0.18, y + wh + Math.sin(an) * shW * 0.6],
            ];
          knock(c, paper, sp);
          poly(T, sp, ok, 3);
        }
      }

    // ========= grand fanlight portal, fluted pilasters, 6-panel open door & stoop =========
    const dx = mid,
      dw = cw * 0.31,
      dt = yt + MH * 0.705,
      op = sm((a - 0.28) / 0.52);
    // flanking fluted pilasters & small doorway entablature
    for (const s of [-1, 1]) {
      const px0 = dx + s * dw * 1.04,
        pwP = dw * 0.34,
        xa = Math.min(px0, px0 + s * pwP),
        xb = Math.max(px0, px0 + s * pwP);
      poly(
        M,
        [
          [xa, gy],
          [xa, dt - dw * 0.92],
          [xb, dt - dw * 0.92],
          [xb, gy],
        ],
        ok,
        3,
      );
      seg(F, (xa + xb) / 2, gy - 2, (xa + xb) / 2, dt - dw * 0.9, ok, 0, 3);
    }
    seg(B, dx - dw * 1.52, dt - dw * 0.94, dx + dw * 1.52, dt - dw * 0.94, ok, 0, 4);
    seg(M, dx - dw * 1.44, dt - dw * 1.08, dx + dw * 1.44, dt - dw * 1.08, ok, 0, 4);
    // spiderweb fanlight arch
    ell(M, dx, dt, dw, dw * 0.9, ok, PI, TAU, 0, 22);
    ell(T, dx, dt, dw * 0.6, dw * 0.5, ok, PI, TAU, 0, 16);
    for (let k = 0; k < 5; k++) {
      const an = PI + ((k + 1) / 6) * PI;
      seg(T, dx, dt, dx + Math.cos(an) * dw, dt + Math.sin(an) * dw * 0.9, ok, 0, 3);
    }
    // dark doorway interior recess + faint cool interior light
    hatch(F, dx - dw, dt, dx + dw, gy, Math.max(1.6, 2 * sc), PI / 2, ok);
    hatch(F, dx - dw, dt, dx + dw, gy, Math.max(2.4, 3 * sc), 0, ok);
    if (op > 0.25) {
      dot(c, dx - dw * 0.22, dt + (gy - dt) * 0.45, Math.max(1.2, 1.5 * sc), ok, acc2, 0.55 * op * ga);
    }
    line(
      M,
      [
        [dx - dw, gy],
        [dx - dw, dt],
        [dx + dw, dt],
        [dx + dw, gy],
      ],
      ok,
      4,
    );
    // 6-panel Georgian door leaf swung wide open outward with luminous pink brass knob
    const lf = [
      [dx + dw, gy],
      [dx + dw, dt],
      [dx + dw + dw * 1.25 * op, dt + dw * 0.34 * op],
      [dx + dw + dw * 1.25 * op, gy + dw * 0.22 * op],
    ];
    if (op > 0.05) {
      knock(c, paper, lf);
      poly(M, lf, ok, 3);
      // subtle inset panels on open door
      for (const rP of [0.16, 0.56]) {
        const y0P = dt + (gy - dt) * rP,
          y1P = dt + (gy - dt) * (rP + 0.28);
        poly(
          T,
          [
            [dx + dw + dw * 0.22 * op, y0P + dw * 0.06 * op],
            [dx + dw + dw * 1.0 * op, y0P + dw * 0.25 * op],
            [dx + dw + dw * 1.0 * op, y1P + dw * 0.22 * op],
            [dx + dw + dw * 0.22 * op, y1P + dw * 0.04 * op],
          ],
          ok,
          2,
        );
      }
      dot(c, dx + dw + dw * 0.98 * op, (dt + gy) * 0.54, Math.max(1.3, 1.45 * sc), ok, acc, ga);
    }
    // 3-step widening stone stoop descending cleanly to the walk
    for (let k = 0; k < 3; k++) {
      const ySt = gy + (k + 1) * MH * 0.032,
        wSt = dw * (1.1 + k * 0.36);
      seg(M, dx - wSt, ySt, dx + wSt, ySt, ok, 0, 4);
      seg(T, dx - wSt, ySt - MH * 0.032, dx - wSt, ySt, ok, 0, 2);
      seg(T, dx + wSt, ySt - MH * 0.032, dx + wSt, ySt, ok, 0, 2);
    }
    seg(B, Math.max(w * 0.4, bx0 - BW * 0.14), gy, w - 14, gy, ok, 0, 6);

    // ========= garden path, edging stones & pairs of past-tenant boot-prints =========
    const fy = gy + S * 0.36,
      gw = cw * 0.66,
      pb = Math.min(h - 10, fy + S * 0.92);
    line(
      T,
      [
        [dx - dw * 1.82, gy + MH * 0.09],
        [dx - gw * 0.92, fy + 2],
      ],
      ok,
    );
    line(
      T,
      [
        [dx + dw * 1.82, gy + MH * 0.09],
        [dx + gw * 0.92, fy + 2],
      ],
      ok,
    );
    line(
      T,
      [
        [dx - gw * 0.92, fy + 2],
        [dx - gw * 1.78, pb],
      ],
      ok,
    );
    line(
      T,
      [
        [dx + gw * 0.92, fy + 2],
        [dx + gw * 1.78, pb],
      ],
      ok,
    );
    // flagstone edging notches along both sides of path
    for (let k = 1; k < 9; k++) {
      const t = k / 9,
        yE = fy + 4 + (pb - fy - 6) * t,
        halfW = gw * (0.92 + 0.86 * t);
      seg(F, dx - halfW - 3 * sc, yE, dx - halfW + 1.5 * sc, yE, ok, 0, 2);
      seg(F, dx + halfW - 1.5 * sc, yE, dx + halfW + 3 * sc, yE, ok, 0, 2);
    }
    // generations of footprints (tiny sole + heel gap!) going out the same gate
    const FP = new Path2D(),
      FP2 = new Path2D(),
      y0 = gy + MH * 0.14;
    for (let tr = 0; tr < 3; tr++) {
      const ox = (tr - 1) * dw * 0.42,
        target = tr === 1 ? FP : FP2;
      for (let k = 0; k < 12; k++) {
        const t = k / 12,
          y = y0 + (pb - y0 - 8) * t,
          sp = dw * 0.95 + (gw * 1.3 - dw * 0.95) * t,
          x = dx + ox * (1 + t * 0.85) + (k % 2 ? 1 : -1) * sp * 0.15,
          r = (1.05 + t * 1.55) * sc;
        if (R(k + tr * 19, 1510) < 0.18 + tr * 0.12) continue;
        // sole + tiny detached heel ellipse
        ell(target, x, y, r * 0.56, r * 0.72, ok, 0, TAU, 0, 8);
        ell(target, x, y - r * 0.95, r * 0.44, r * 0.34, ok, 0, TAU, 0, 7);
      }
    }

    // ========= low stone coping curb, wrought-iron spear fence, piers & S-scroll open gates =========
    const fh = S * 0.24,
      FN = new Path2D(),
      fLeft = bx0 - BW * 0.1,
      fRight = w - 16,
      curbH = S * 0.04;
    // stone coping curb supporting fence
    for (const s of [-1, 1]) {
      const xa = s < 0 ? fLeft : dx + gw * 1.15,
        xb = s < 0 ? dx - gw * 1.15 : fRight;
      seg(M, xa, fy, xb, fy, ok, 0, 5);
      seg(T, xa, fy + curbH, xb, fy + curbH, ok, 0, 5);
      for (let x = xa + S * 0.14; x < xb - 6; x += S * 0.18) seg(F, x, fy, x, fy + curbH, ok, 0, 2);
    }
    // iron pickets with crisp spearhead finials
    for (let x = fLeft; x < fRight; x += BW / 42) {
      if (Math.abs(x - dx) < gw * 1.12) continue;
      seg(FN, x, fy, x, fy - fh, ok, 0, 4);
      poly(
        FN,
        [
          [x, fy - fh - 4.4 * sc],
          [x - 1.7 * sc, fy - fh],
          [x + 1.7 * sc, fy - fh],
        ],
        ok,
        2,
      );
    }
    // rails & heavier brick/stone gate piers with molded caps & ball finials
    for (const s of [-1, 1]) {
      const endX = s < 0 ? fLeft : fRight;
      seg(FN, dx + s * gw * 1.15, fy - fh * 0.24, endX, fy - fh * 0.24, ok, 0, 5);
      seg(FN, dx + s * gw * 1.15, fy - fh * 0.82, endX, fy - fh * 0.82, ok, 0, 5);
      // delicate top-band rings between every other picket pair
      for (let x = fLeft + BW / 42; x < fRight - BW / 42; x += BW / 21) {
        if (Math.abs(x - dx) < gw * 1.2) continue;
        ell(FN, x, fy - fh * 0.91, 1.5 * sc, 1.5 * sc, ok, 0, TAU, 0, 8);
      }
      const pxA = dx + s * gw,
        pxB = dx + s * gw * 1.22,
        x0P = Math.min(pxA, pxB),
        x1P = Math.max(pxA, pxB);
      knock(c, paper, [
        [x0P, fy + curbH],
        [x0P, fy - fh * 1.26],
        [x1P, fy - fh * 1.26],
        [x1P, fy + curbH],
      ]);
      poly(
        M,
        [
          [x0P, fy + curbH],
          [x0P, fy - fh * 1.26],
          [x1P, fy - fh * 1.26],
          [x1P, fy + curbH],
        ],
        ok,
        4,
      );
      seg(M, x0P - 2, fy - fh * 1.26, x1P + 2, fy - fh * 1.26, ok, 0, 3);
      ell(M, (x0P + x1P) / 2, fy - fh * 1.38, gw * 0.11, gw * 0.11, ok, 0, TAU, 0, 14);
      // subtle pier shading
      hatch(F, (x0P + x1P) / 2, fy - fh * 1.24, x1P, fy + curbH, hs * 1.1, PI / 2, ok);
    }
    // swung-open wrought-iron gates with graceful curved S-scroll top rails
    const ga2 = 1.05;
    for (const s of [-1, 1]) {
      const hx = dx + s * gw,
        an = ga2 * sm(a * 1.2),
        ex = hx - s * gw * Math.cos(an) * 0.96,
        dyG = fh * 0.34 * Math.sin(an);
      seg(FN, hx, fy, ex, fy + dyG, ok, 0, 3);
      seg(FN, hx, fy - fh * 0.96, ex, fy - fh * 0.96 + dyG * 0.62, ok, 0, 3);
      // graceful curving gate crest arch
      qCurve(
        FN,
        [hx, fy - fh * 1.14],
        [(hx + ex) / 2, fy - fh * 0.9 + dyG * 0.25],
        [ex, fy - fh * 0.8 + dyG * 0.6],
        ok,
        10,
      );
      for (let m = 0; m <= 4; m++) {
        const t = m / 4,
          x = hx + (ex - hx) * t;
        seg(FN, x, fy + dyG * t, x, fy - fh * 0.96 + dyG * 0.62 * t, ok, 0, 3);
      }
    }

    // ========= hanging 'TO LET' lease board clearly seated below lower window sills =========
    const bw = gw * 1.48,
      bh = fh * 0.56,
      bxL = dx - gw * 1.22 - bw - 4,
      byT = fy - fh * 1.02,
      swayBoard = Math.sin(p * 1.6) * 0.03;
    const BD = [
      [bxL + swayBoard * bh, byT],
      [bxL + bw + swayBoard * bh, byT],
      [bxL + bw - swayBoard * bh, byT + bh],
      [bxL - swayBoard * bh, byT + bh],
    ];
    if (ok(bxL + bw / 2, byT + bh / 2, bw * 0.6)) {
      knock(c, paper, BD);
      poly(M, BD, ok, 3);
      // iron bracket arm + twin chains suspending board cleanly from left pier
      seg(M, dx - gw * 1.18, byT - fh * 0.14, bxL + bw * 0.15, byT - fh * 0.14, ok, 0, 3);
      seg(T, bxL + bw * 0.24, byT - fh * 0.14, BD[0][0] + bw * 0.24, BD[0][1], ok, 0, 2);
      seg(T, bxL + bw * 0.78, byT - fh * 0.14, BD[1][0] - bw * 0.22, BD[1][1], ok, 0, 2);
      c.globalAlpha = sm((a - 0.38) / 0.5);
      c.fillStyle = acc;
      c.font = `${Math.max(6, bh * 0.5)}px ${K.MONO}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('TO LET', bxL + bw / 2, byT + bh * 0.54);
      c.globalAlpha = 1;
      c.textAlign = 'left';
      c.textBaseline = 'alphabetic';
    }

    // stroke mansion layers back-to-front for razor-sharp ink hierarchy
    S_(c, F, ink, lw * 0.5, 0.8);
    S_(c, C2, acc2, lw * 0.85, 0.62 * ga);
    S_(c, T, ink, lw * 0.74, 1);
    S_(c, FP2, ink2, lw * 0.65, 0.45);
    S_(c, FP, ink2, lw * 0.85, 0.82);
    S_(c, FN, ink, lw * 0.92, 1);
    S_(c, M, ink, lw * 1.18, 1);
    S_(c, B, ink, lw * 1.72, 1);

    // ========= departing tenant figure stepping out through the open gate =========
    const tw = sm((a - 0.42) / 0.52);
    if (tw > 0.01) {
      const fh2 = MH * 0.25,
        tx = dx - dw * 0.05,
        ty = gy + MH * 0.09 + tw * S * 0.27,
        st2 = Math.sin(p * 6) * 0.065,
        bagSwing = Math.sin(p * 6) * fh2 * 0.025;
      figure(
        c,
        O,
        tx,
        ty,
        fh2,
        0,
        [
          [
            [-0.14, 0.6],
            [-0.1, 0.42],
          ],
          [
            [0.14, 0.6],
            [0.19, 0.44],
          ],
        ],
        [-0.1 - st2, 0.1 + st2],
        acc,
        lw * 1.35,
        tw,
      );
      // delicate bonnet brim & leather valise swinging smoothly
      const BG = new Path2D();
      poly(
        BG,
        [
          [tx + fh2 * 0.16 + bagSwing, ty - fh2 * 0.42],
          [tx + fh2 * 0.34 + bagSwing, ty - fh2 * 0.42],
          [tx + fh2 * 0.32 + bagSwing, ty - fh2 * 0.25],
          [tx + fh2 * 0.18 + bagSwing, ty - fh2 * 0.25],
        ],
        ok,
        2,
      );
      S_(c, BG, acc, lw * 1.25, tw);
      // tiny cyan rim glint on valise clasp
      dot(c, tx + fh2 * 0.25 + bagSwing, ty - fh2 * 0.4, 1.0 * sc, ok, acc2, tw * 0.85);
    }

    // ========= gnarled etched apple tree, multi-lobed canopy, luminous apples & fallen blossoms =========
    const tr = BW * 0.148,
      tx = Math.min(bx1 - BW * 0.01, w - 18 - tr * 1.26),
      tb = fy + S * 0.26,
      tcy = tb - tr * 2.28,
      TR = new Path2D(),
      LV = new Path2D(),
      LVS = new Path2D();
    // multi-lobed organic cloud canopy silhouette
    const crown = [];
    for (let k = 0; k <= 36; k++) {
      const an = (k / 36) * TAU,
        lobe = 1 + 0.14 * Math.sin(an * 6 + 0.7) + 0.08 * Math.cos(an * 11 + 1.4) + 0.05 * Math.sin(an * 3);
      crown.push([tx + Math.cos(an) * tr * 1.12 * lobe, tcy + Math.sin(an) * tr * 0.88 * lobe]);
    }
    // gnarled tapered trunk with bark curves & root flare
    const trunkPts = sampleSegs(
      [
        [[tx - tr * 0.2, tb + 2], [tx - tr * 0.12, tb - tr * 0.22], [tx - tr * 0.085, tcy + tr * 0.55]],
        [[tx - tr * 0.085, tcy + tr * 0.55], [tx + tr * 0.085, tcy + tr * 0.55]],
        [[tx + tr * 0.085, tcy + tr * 0.55], [tx + tr * 0.12, tb - tr * 0.2], [tx + tr * 0.22, tb + 2]],
      ],
      6,
    );
    knock(c, paper, trunkPts);
    line(TR, trunkPts.slice(0, 7), ok, 4);
    line(TR, trunkPts.slice(7), ok, 4);
    // visible bark furrows curving down right side of trunk
    qCurve(LV, [tx + tr * 0.02, tcy + tr * 0.6], [tx + tr * 0.04, tb - tr * 0.5], [tx + tr * 0.08, tb - tr * 0.06], ok, 10);
    qCurve(LV, [tx - tr * 0.03, tcy + tr * 0.8], [tx - tr * 0.01, tb - tr * 0.35], [tx - tr * 0.05, tb - tr * 0.02], ok, 8);
    // spreading primary boughs peeking beneath foliage
    qCurve(TR, [tx - tr * 0.06, tcy + tr * 0.65], [tx - tr * 0.26, tcy + tr * 0.45], [tx - tr * 0.42, tcy + tr * 0.32], ok, 8);
    qCurve(TR, [tx + tr * 0.06, tcy + tr * 0.62], [tx + tr * 0.28, tcy + tr * 0.44], [tx + tr * 0.46, tcy + tr * 0.28], ok, 8);

    knock(c, paper, crown);
    // crisp scalloped foliage clusters around crown rim
    for (let k = 0; k < 30; k++) {
      const an = (k / 30) * TAU,
        lobe = 1 + 0.14 * Math.sin(an * 6 + 0.7) + 0.05 * Math.sin(an * 3),
        x = tx + Math.cos(an) * tr * 1.12 * lobe,
        y = tcy + Math.sin(an) * tr * 0.88 * lobe;
      ell(LV, x, y, tr * 0.18, tr * 0.13, ok, PI * 0.85 + an, PI * 2.15 + an, 0, 10);
    }
    // inner layered leaf scallops
    for (let k = 0; k < 22; k++) {
      const x = tx + (R(k, 1520) - 0.5) * tr * 1.75,
        y = tcy + (R(k, 1521) - 0.5) * tr * 1.35;
      if (((x - tx) / (tr * 1.05)) ** 2 + ((y - tcy) / (tr * 0.82)) ** 2 > 0.72) continue;
      ell(LV, x, y, tr * 0.12, tr * 0.08, ok, PI * 1.05, PI * 1.95, 0, 9);
    }
    // rich chiaroscuro cross-hatching under lower-right belly of canopy
    hatch(
      LVS,
      tx - tr * 0.4,
      tcy - tr * 0.4,
      tx + tr * 1.35,
      tcy + tr * 1.1,
      hs,
      PI / 4,
      ok,
      (x, y) => pip(crown, x, y) && x - tx + (y - tcy) * 0.65 > tr * 0.18,
    );
    hatch(
      LVS,
      tx,
      tcy + tr * 0.1,
      tx + tr * 1.35,
      tcy + tr * 1.1,
      hs * 1.25,
      -PI / 4,
      ok,
      (x, y) => pip(crown, x, y) && x - tx + (y - tcy) * 0.85 > tr * 0.62,
    );
    S_(c, LVS, ink, lw * 0.48, 0.75);
    S_(c, LV, ink, lw * 0.72, 1);
    S_(c, TR, ink, lw * 1.25, 1);

    // luminous pink apples nestled in canopy with tiny cyan specular specks
    for (let k = 0; k < 8; k++) {
      const an = R(k, 1530) * TAU,
        rr = tr * (0.22 + 0.58 * R(k, 1531)),
        axC = tx + Math.cos(an) * rr,
        ayC = tcy + Math.sin(an) * rr * 0.76,
        arC = Math.max(1.8, 2.35 * sc);
      dot(c, axC, ayC, arC, ok, acc, ga);
      if (k % 3 === 0) dot(c, axC - arC * 0.3, ayC - arC * 0.3, 0.7 * sc, ok, acc2, 0.75 * ga);
    }
    // fallen bitten apple on the grass with ground shadow & curved stem
    const ax = tx - tr * 0.72,
      ay = tb - 2 * sc,
      ar = Math.max(2.4, 3.35 * sc);
    if (ok(ax, ay, ar * 2)) {
      c.globalAlpha = 0.55 * ga;
      c.fillStyle = ink2;
      c.beginPath();
      c.ellipse(ax + 1, ay + 1, ar * 1.25, ar * 0.4, 0, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      c.fillStyle = acc;
      c.beginPath();
      c.arc(ax, ay - ar, ar, 0, TAU);
      c.fill();
      c.fillStyle = paper;
      c.beginPath();
      c.arc(ax + ar * 1.05, ay - ar * 1.08, ar * 0.62, 0, TAU);
      c.fill();
      const AS = new Path2D();
      qCurve(AS, [ax, ay - ar * 1.95], [ax + ar * 0.25, ay - ar * 2.55], [ax + ar * 0.55, ay - ar * 2.7], ok, 6);
      S_(c, AS, ink, lw, 1);
    }
    // two tiny fallen blossoms drifting in the garden breeze ("Blossoms will run away")
    for (let k = 0; k < 2; k++) {
      const bt = ((p * 0.4 + k * 0.55) % 1 + 1) % 1,
        bxB = tx - tr * (0.2 + bt * 1.1),
        byB = tcy + tr * 0.55 + bt * (tb - tcy - tr * 0.5) + Math.sin(p * 3.1 + k * 2) * 4 * sc;
      dot(c, bxB, byB, 1.35 * sc, ok, k ? acc2 : acc, Math.sin(bt * PI) * 0.8 * ga);
    }
    c.restore();
  }

  /* ================= Tomorrow, and tomorrow ================= */
  // a tragic walking king/player in profile, facing left (feet at 0, height 1): billowing cloak, gestured arm
  const WALK = [
    [-0.045, 0.84],
    [0.055, 0.84],
    [0.095, 0.78],
    [0.18, 0.66],
    [0.29, 0.44],
    [0.37, 0.22],
    [0.31, 0.17],
    [0.19, 0.26],
    [0.13, 0.21],
    [0.19, 0.04],
    [0.26, 0.015],
    [0.26, 0],
    [0.11, 0],
    [0.055, 0.2],
    [-0.005, 0.29],
    [-0.1, 0.07],
    [-0.13, 0],
    [-0.25, 0],
    [-0.24, 0.03],
    [-0.16, 0.08],
    [-0.08, 0.34],
    [-0.095, 0.54],
    [-0.16, 0.62],
    [-0.28, 0.66],
    [-0.31, 0.635],
    [-0.29, 0.605],
    [-0.18, 0.56],
    [-0.11, 0.68],
    [-0.08, 0.78],
  ];
  function candle(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i, ink, ink2, acc, acc2, paper } = O;
    if (a < 0.01) return;
    const d = p - i,
      lw = Math.max(0.5, 0.8 * sc),
      ga = sm(a * 1.5),
      U = Math.min(S * 1.28, w * 0.225),
      xc = w - Math.max(32, O.g * 0.62) - U * 0.74 + d * S * 0.04,
      by = cy + S * 1.12 - d * S * 0.1;
    c.lineJoin = 'round';
    c.lineCap = 'round';

    // ========= Scottish castle masonry wall fading organically left + candlelit radial glow =========
    const WL = new Path2D(),
      WLG = new Path2D(),
      x0Base = Math.max(w * 0.38, xc - S * 3.15),
      wt = cy - S * 1.72,
      ch = S * 0.205,
      flameGlowX = xc,
      flameGlowY = by - U * 0.84;
    for (let y = by, r = 0; y > wt; y -= ch, r++) {
      // break left edge organically into receding ruined ashlar fade instead of razor vertical line
      const rowLeft = x0Base + R(r, 1603) * ch * 1.6 + Math.max(0, (by - y - S * 1.4) * 0.18);
      seg(WL, rowLeft, y, w - 16, y, ok, 0, 7);
      for (let x = rowLeft + (r % 2) * ch * 1.08 + R(r, 1600) * ch * 0.85; x < w - 16; x += ch * (1.85 + R(r + Math.floor(x / 50), 1604) * 0.75)) {
        const dist = Math.hypot(x - flameGlowX, y - ch * 0.5 - flameGlowY),
          target = dist < S * 1.15 ? WLG : WL;
        seg(target, x, y, x, y - ch, ok, 0, 5);
        // subtle chiselled stone bevel corner tick on occasional near blocks
        if (dist < S * 1.6 && R(r + Math.floor(x / 30), 1605) < 0.35) {
          seg(WLG, x + 2, y - 3, x + ch * 0.55, y - 3, ok, 0, 2);
        }
      }
      // highlight nearby horizontal course edges warmed by candle glow
      if (Math.abs(y - flameGlowY) < S * 1.0) {
        const gx0 = Math.max(rowLeft, flameGlowX - S * 1.1),
          gx1 = Math.min(w - 16, flameGlowX + S * 0.95);
        seg(WLG, gx0, y, gx1, y, ok, 0, 4);
      }
    }
    S_(c, WL, ink2, lw * 0.56, 0.28 * ga);
    S_(c, WLG, ink2, lw * 0.65, 0.5 * ga);

    // substantial molded stone sill / mantelpiece ledge with chamfer highlight & deep underside shadow
    const SL = new Path2D(),
      SLH = new Path2D(),
      sillL = Math.max(w * 0.39, xc - S * 2.95);
    seg(SL, sillL, by + U * 0.015, w - 16, by + U * 0.015, ok, 0, 6);
    seg(SL, sillL, by + U * 0.05, w - 16, by + U * 0.05, ok, 0, 6);
    seg(SL, sillL, by + U * 0.115, w - 16, by + U * 0.115, ok, 0, 6);
    hatch(SLH, sillL, by + U * 0.05, w - 16, by + U * 0.115, Math.max(2.3, 2.8 * sc), PI / 2, ok);
    // occasional weathered mortar joints / hairline crack notches in sill
    for (let k = 0; k < 5; k++) {
      const cxS = sillL + (w - 24 - sillL) * (0.14 + k * 0.19);
      seg(SLH, cxS, by + U * 0.015, cxS + (k % 2 ? 2 : -1), by + U * 0.08, ok, 0, 2);
    }
    S_(c, SLH, ink, lw * 0.52, 0.72 * ga);
    S_(c, SL, ink, lw * 0.88, ga);

    // flame lean physics: blown left as a approaches 1 ("out, out, brief candle")
    const blow = sm((a - 0.35) / 0.6),
      fl = Math.sin(p * 7.1) * 0.13 + Math.sin(p * 3.3) * 0.09 - blow * 0.92;

    // ========= walking shadow thrown huge up the wall, wavering with the flame =========
    const shH = S * 2.34 * sm(a * 1.1) * (1 + 0.04 * Math.sin(p * 5.3)),
      shx = xc - U * 1.0 - d * S * 0.28,
      shy = by,
      shear = 0.31 - fl * 0.11;
    if (shH > 4) {
      const sp = WALK.map(([u, v]) => {
        const wav = Math.sin(v * 5 + p * 4.2) * 0.008 * v;
        return [shx + (u + v * shear + wav) * shH * 0.5, shy - v * shH];
      });
      const hx = shx + (0 + 0.905 * shear) * shH * 0.5,
        hy = shy - 0.905 * shH,
        hrx = shH * 0.036,
        hry = shH * 0.047;
      // sharp bearded king nose/chin profile silhouette on left side of shadow head
      const ins = (x, y) =>
        pip(sp, x, y) || ((x - hx) / hrx) ** 2 + ((y - hy) / hry) ** 2 < 1;
      // dramatic tall 3-point gothic crown rising clearly above brow
      const crown = [
        [hx - shH * 0.038, hy - shH * 0.032],
        [hx - shH * 0.046, hy - shH * 0.092],
        [hx - shH * 0.017, hy - shH * 0.056],
        [hx + shH * 0.004, hy - shH * 0.112],
        [hx + shH * 0.022, hy - shH * 0.056],
        [hx + shH * 0.044, hy - shH * 0.09],
        [hx + shH * 0.036, hy - shH * 0.032],
      ];
      const xs = sp.map((q) => q[0]),
        sx0 = Math.min(...xs) - 4,
        sx1 = Math.max(...xs, hx + shH * 0.05) + 4;
      const SHd = new Path2D(),
        SHdSoft = new Path2D();
      // cast-shadow falloff: tight dense double cross-hatch low down, softening upward!
      hatch(
        SHd,
        sx0,
        shy - shH * 0.55,
        sx1,
        shy,
        Math.max(2.0, 2.5 * sc),
        PI / 4,
        ok,
        (x, y) => ins(x, y),
      );
      hatch(
        SHd,
        sx0,
        shy - shH * 0.42,
        sx1,
        shy,
        Math.max(2.6, 3.2 * sc),
        -PI / 4,
        ok,
        (x, y) => ins(x, y),
      );
      hatch(
        SHdSoft,
        sx0,
        shy - shH * 1.05,
        sx1,
        shy - shH * 0.4,
        Math.max(2.7, 3.3 * sc),
        PI / 4,
        ok,
        (x, y) => ins(x, y) || pip(crown, x, y),
      );
      hatch(
        SHdSoft,
        sx0,
        shy - shH * 1.05,
        sx1,
        shy - shH * 0.72,
        Math.max(3.6, 4.4 * sc),
        -PI / 4,
        ok,
        (x, y) => ins(x, y) || pip(crown, x, y),
      );
      S_(c, SHd, ink, lw * 0.62, 0.92 * ga);
      S_(c, SHdSoft, ink, lw * 0.54, 0.76 * ga);
    }

    // ========= museum-grade turned-brass chamber candlestick =========
    const P = new Path2D(),
      T = new Path2D(),
      H = new Path2D(),
      hs = Math.max(2.1, 2.6 * sc);
    const dr = U * 0.48,
      dry = U * 0.115;
    // base shadow cast right on stone sill
    const BS = new Path2D();
    for (let k = 0; k < 5; k++) {
      const f = k / 4;
      seg(BS, xc - dr * 0.5 + f * 6, by + dry * 1.02 + f * 2.2 * sc, xc + dr * (1.02 + f * 0.18), by + dry * 1.02 + f * 2.2 * sc, ok, 0, 4);
    }
    S_(c, BS, ink2, lw * 0.55, 0.45 * ga);

    // saucer dish with double-rolled rim, inner well & curved carrying handle scroll
    c.fillStyle = paper;
    c.beginPath();
    c.ellipse(xc, by, dr, dry, 0, 0, TAU);
    c.fill();
    ell(P, xc, by, dr, dry, ok, 0, TAU, 0, 36);
    ell(T, xc, by, dr * 0.84, dry * 0.74, ok, 0, TAU, 0, 32);
    ell(T, xc, by + dry * 0.05, dr * 0.56, dry * 0.46, ok, 0.15, PI - 0.15, 0, 22);
    ell(P, xc, by + dry * 0.34, dr * 1.01, dry * 1.06, ok, 0.08, PI - 0.08, 0, 30);
    // crescent shadow inside right side of dish rim
    hatch(H, xc + dr * 0.18, by - dry * 0.9, xc + dr * 0.98, by + dry * 0.95, hs * 1.15, PI / 2, ok, (x, y) => {
      const u = (x - xc) / dr,
        v = (y - by) / dry;
      return u * u + v * v < 0.96 && u * u + v * v > 0.32 && u > 0.25;
    });
    // graceful scroll-loop carrying handle with thumb-rest curl on right rim
    const hBaseX = xc + dr * 0.96,
      hBaseY = by - dry * 0.05;
    cCurve(
      P,
      [hBaseX, hBaseY - dry * 0.15],
      [hBaseX + dr * 0.24, hBaseY - dr * 0.22],
      [hBaseX + dr * 0.32, hBaseY + dr * 0.06],
      [hBaseX + dr * 0.06, hBaseY + dry * 0.65],
      ok,
      20,
    );
    cCurve(
      T,
      [hBaseX + dr * 0.03, hBaseY - dry * 0.02],
      [hBaseX + dr * 0.16, hBaseY - dr * 0.1],
      [hBaseX + dr * 0.21, hBaseY + dr * 0.04],
      [hBaseX + dr * 0.05, hBaseY + dry * 0.42],
      ok,
      16,
    );
    // thumb-rest scroll curl perched atop handle
    ell(T, hBaseX + dr * 0.08, hBaseY - dr * 0.19, dr * 0.045, dr * 0.035, ok, PI * 0.2, PI * 1.8, 0, 10);

    // turned classical baluster stem (smooth torus moldings, central knop, waist collars, trumpet foot)
    const st = by - U * 0.5,
      prof = (t) =>
        U *
        (0.052 +
          0.072 * Math.exp(-(((t - 0.06) / 0.075) ** 2)) + // flared trumpet base
          0.036 * Math.exp(-(((t - 0.28) / 0.065) ** 2)) + // lower torus ring
          0.062 * Math.exp(-(((t - 0.56) / 0.095) ** 2)) + // bold central brass knop
          0.032 * Math.exp(-(((t - 0.84) / 0.055) ** 2)) + // upper collar
          0.026 * t),
      ys = (t) => by - (by - st) * t;
    knock(c, paper, [
      ...Array.from({ length: 24 }, (_, k) => [xc - prof(k / 23), ys(k / 23)]),
      ...Array.from({ length: 24 }, (_, k) => [xc + prof(1 - k / 23), ys(1 - k / 23)]),
    ]);
    trace(P, 34, (t) => [xc - prof(t), ys(t)], ok);
    trace(P, 34, (t) => [xc + prof(t), ys(t)], ok);
    // turned lathe highlight rings curving softly across stem moldings
    for (const tv of [0.22, 0.34, 0.51, 0.61, 0.8, 0.88]) {
      const rT = prof(tv),
        yT = ys(tv);
      qCurve(T, [xc - rT * 0.94, yT], [xc, yT + rT * 0.24], [xc + rT * 0.94, yT], ok, 10);
    }
    // cylindrical right-side brass shadow hatch
    for (let y = st + 3; y < by - 3; y += hs) {
      const t = (by - y) / (by - st),
        r = prof(t);
      seg(H, xc + r * 0.26, y, xc + r * 0.97, y, ok, 0, 4);
    }

    // drip pan (bobeche) with scalloped brass edge & pooled melted wax
    const pr = U * 0.245,
      pry = U * 0.062;
    c.fillStyle = paper;
    c.beginPath();
    c.ellipse(xc, st, pr, pry, 0, 0, TAU);
    c.fill();
    ell(P, xc, st, pr, pry, ok, 0, TAU, 0, 26);
    ell(T, xc, st, pr * 0.65, pry * 0.62, ok, 0, TAU, 0, 20);
    ell(P, xc, st + pry * 0.42, pr, pry, ok, 0.14, PI - 0.14, 0, 20);
    // highlight glint on left rim of bobeche
    const HG = new Path2D();
    ell(HG, xc, st, pr * 0.9, pry * 0.9, ok, PI * 0.72, PI * 1.15, 0, 10);
    S_(c, HG, acc2, lw * 0.7, 0.45 * ga);

    // ========= brief stubby candle: deep crater lip, sculpted wax teardrops, braided wick =========
    const cw = U * 0.105,
      chh = U * 0.225,
      ct = st - chh;
    c.fillStyle = paper;
    c.fillRect(xc - cw, ct, cw * 2, chh);
    line(
      P,
      [
        [xc - cw, st - pry * 0.25],
        [xc - cw, ct + cw * 0.08],
      ],
      ok,
      4,
    );
    line(
      P,
      [
        [xc + cw, st - pry * 0.25],
        [xc + cw, ct + cw * 0.34],
      ],
      ok,
      4,
    );
    // deeply hollowed melted crater rim at top of stub
    trace(
      P,
      18,
      (t) => {
        const x = xc - cw + t * cw * 2;
        return [x, ct + Math.sin(t * PI) * cw * 0.32 + (t > 0.68 ? (t - 0.68) * cw * 1.55 : 0)];
      },
      ok,
    );
    // back rim of melted crater pool
    trace(
      T,
      14,
      (t) => {
        const x = xc - cw * 0.9 + t * cw * 1.8;
        return [x, ct - Math.sin(t * PI) * cw * 0.18 + (t > 0.7 ? (t - 0.7) * cw * 0.7 : 0)];
      },
      ok,
    );
    // thick sculpted wax drips cascading down with rounded bead tips
    const dripDefs = [
      [-0.72, 0.56, 1.55],
      [-0.24, 0.88, 1.8],
      [0.24, 0.46, 1.45],
      [0.64, 0.74, 1.65],
    ];
    for (let k = 0; k < dripDefs.length; k++) {
      const [uD, lenF, bead] = dripDefs[k],
        x = xc + uD * cw,
        L = (chh + pry * 1.4) * lenF * sm(a * 1.3);
      trace(T, 12, (t) => [x + Math.sin(t * 4.8 + k) * cw * 0.08, ct + cw * 0.24 + L * t], ok);
      if (L > 4) dot(c, x, ct + cw * 0.24 + L, bead * sc, ok, ink, ga);
    }
    // wax cylinder right-side shading hatch
    for (let y = ct + cw * 0.42; y < st - pry * 0.65; y += hs)
      seg(H, xc + cw * 0.4, y, xc + cw * 0.96, y, ok, 0, 4);
    S_(c, H, ink, lw * 0.52, 0.82 * ga);
    S_(c, T, ink, lw * 0.78, ga);
    S_(c, P, ink, lw * 1.35, ga);

    // charred curved braided wick with tiny ember tip
    const wx = xc + cw * 0.08,
      wy = ct + cw * 0.08,
      fh = U * 0.37 * sm(a * 1.1) * (0.82 + 0.18 * Math.sin(p * 5.3)) * (1 - blow * 0.32);
    const W = new Path2D();
    qCurve(W, [wx, wy], [wx + fl * U * 0.015, wy - U * 0.03], [wx + fl * U * 0.045, wy - U * 0.055], ok, 8);
    S_(c, W, ink, lw * 1.45, ga);
    dot(c, wx + fl * U * 0.045, wy - U * 0.055, 1.15 * sc, ok, acc, ga);

    // ========= blown-over dual flame: luminous pink outer aura + sharp cyan oxygen core =========
    const fx = wx + fl * U * 0.05,
      fy = wy - U * 0.035,
      fp = (k) => {
        const FP = new Path2D();
        trace(
          FP,
          44,
          (t) => {
            const an = t * TAU,
              v = (1 - Math.cos(an)) / 2,
              r = Math.sin(an) * fh * k * 0.24 * Math.pow(1 - v, 0.45) * Math.sqrt(v + 0.02);
            return [fx + r + fl * fh * v * v * 1.18, fy - v * fh * k * (1 - blow * 0.28 * v)];
          },
          ok,
        );
        return FP;
      };
    if (fh > 2) {
      S_(c, fp(1.0), acc, lw * 1.32, ga);
      S_(c, fp(0.56), acc2, lw * 1.05, ga);
      // delicate drifting embers torn off the leaning tip
      for (let k = 0; k < 2; k++) {
        const et = ((p * 0.9 + k * 0.48) % 1 + 1) % 1,
          ex = fx + fl * fh * (1.1 + et * 0.7) + Math.sin(p * 4 + k * 2) * 3 * sc,
          ey = fy - fh * (0.9 + et * 0.9);
        dot(c, ex, ey, (1.1 - et * 0.5) * sc, ok, k ? acc2 : acc, (1 - et) * 0.85 * ga);
      }
    }

    // calligraphic smoke ribbons curling off the blown flame across the shadow king's crown
    const SM = new Path2D(),
      sl = S * 1.15 * sm((a - 0.18) / 0.8);
    if (sl > 2) {
      const sx = fx + fl * fh * 1.16,
        sy = fy - fh * 0.92;
      trace(
        SM,
        52,
        (t) => [sx - t * S * 0.54 * blow + Math.sin(t * 6.2 + p * 2.4) * S * 0.075 * t, sy - t * sl],
        ok,
      );
      trace(
        SM,
        42,
        (t) => [
          sx - t * S * 0.64 * blow + Math.sin(t * 5.2 + p * 2.0 + 1.5) * S * 0.065 * t,
          sy - S * 0.07 - t * sl * 0.82,
        ],
        ok,
      );
      S_(c, SM, ink2, lw * 0.68, 0.54 * ga);
    }

    // ========= proper brass extinguisher snuffer cone descending from upper right =========
    const sd = U * (0.17 + 0.68 * (1 - sm(a * 1.05))),
      snx = fx + fl * fh * 0.45,
      sny = fy - fh - sd,
      cr2 = U * 0.098,
      ch2 = U * 0.185;
    const cone = sampleSegs(
      [
        [[snx, sny - ch2], [snx + cr2 * 0.55, sny - ch2 * 0.35], [snx + cr2, sny]],
        [[snx + cr2, sny], [snx - cr2, sny]],
        [[snx - cr2, sny], [snx - cr2 * 0.55, sny - ch2 * 0.35], [snx, sny - ch2]],
      ],
      8,
    );
    const SN = new Path2D(),
      SH2 = new Path2D(),
      SMotion = new Path2D();
    knock(c, paper, cone, ga);
    poly(SN, cone, ok, 3);
    // dark flared elliptical mouth underneath cone
    ell(SN, snx, sny, cr2, cr2 * 0.27, ok, 0, TAU, 0, 22);
    ell(SH2, snx, sny, cr2 * 0.78, cr2 * 0.18, ok, PI * 0.05, PI * 0.95, 0, 14);
    // curved right-side brass cone shadow hatch
    hatch(SH2, snx + cr2 * 0.05, sny - ch2, snx + cr2, sny, Math.max(1.8, 2.2 * sc), PI / 2 - 0.12, ok, (x, y) =>
      pip(cone, x, y),
    );
    // turned top finial knop + angled pivot bracket + tapered swan-neck handle off right edge
    ell(SN, snx, sny - ch2 - U * 0.014, U * 0.022, U * 0.014, ok, 0, TAU, 0, 12);
    const h0 = [snx + U * 0.01, sny - ch2 - U * 0.015],
      h1 = [snx + U * 0.28, sny - ch2 - U * 0.21],
      h2 = [snx + U * 0.72, sny - ch2 - U * 0.42],
      h3 = [snx + U * 1.25, sny - ch2 - U * 0.64];
    cCurve(SN, h0, h1, h2, h3, ok, 22);
    // second parallel thickness line giving handle solid forged substance
    cCurve(
      SN,
      [h0[0] - U * 0.008, h0[1] - U * 0.012],
      [h1[0], h1[1] - U * 0.015],
      [h2[0], h2[1] - U * 0.02],
      [h3[0], h3[1] - U * 0.026],
      ok,
      20,
    );
    // faint delicate vertical descent lines above snuffer showing its downward threat
    if (a < 0.96) {
      for (const xo of [-cr2 * 0.48, cr2 * 0.48]) {
        dashSeg(SMotion, snx + xo, sny - ch2 - U * 0.16, snx + xo, sny - ch2 - U * 0.04, ok, 3, 4);
      }
      S_(c, SMotion, ink2, lw * 0.52, (1 - a) * 0.5 * ga);
    }
    S_(c, SH2, ink, lw * 0.5, 0.8 * ga);
    S_(c, SN, ink, lw * 1.26, ga);
  }

  K.register('mypower', { id: 'fell', label: 'Only Me Fell', draw: fell });

  K.register('silence', { id: 'faceless', label: 'No Face', draw: faceless });

  K.register('paradise', { id: 'mansion', label: 'Old Mansion', draw: mansion });

  K.register('macbeth', { id: 'candle', label: 'Brief Candle', draw: candle });

})();
