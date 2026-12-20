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
  // capsule outline from (x0,y0) toward angle an, length L, half-width r, rounded tip
  const capsule = (L, r, an, x0, y0, n = 10) => {
    const ca = Math.cos(an),
      sa = Math.sin(an),
      pts = [],
      T = (u, v) => [x0 + u * ca - v * sa, y0 + u * sa + v * ca];
    pts.push(T(0, -r));
    for (let k = 0; k <= n; k++) {
      const t = -PI / 2 + (k / n) * PI;
      pts.push(T(L - r + Math.cos(t) * r, Math.sin(t) * r));
    }
    pts.push(T(0, r));
    return pts;
  };
  // a small engraved figure: feet at (x,y), height H, rotated by ang about the feet; arms as [elbow,hand] in local units (u right, v up)
  function figure(c, O, x, y, H, ang, arms, legs, col, lw, al) {
    const { ok, paper } = O,
      ca = Math.cos(ang),
      sa = Math.sin(ang),
      T = (u, v) => [x + (u * ca + v * sa) * H, y + (u * sa - v * ca) * H];
    const P = new Path2D(),
      hip = [0, 0.47],
      nk = [0, 0.8],
      hd = T(0, 0.9);
    line(P, [T(legs[0], 0), T(legs[0] * 0.4, 0.25), T(...hip), T(legs[1] * 0.4, 0.25), T(legs[1], 0)], ok, 3);
    line(P, [T(...hip), T(...nk)], ok, 3);
    for (const [e, hn] of arms) line(P, [T(...nk), T(...e), T(...hn)], ok, 3);
    const tun = [T(-0.1, 0.79), T(0.1, 0.79), T(0.15, 0.4), T(-0.15, 0.4)];
    knock(c, paper, tun, al);
    poly(P, tun, ok, 3);
    c.globalAlpha = al;
    c.fillStyle = paper;
    c.beginPath();
    c.arc(hd[0], hd[1], H * 0.085, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
    ell(P, hd[0], hd[1], H * 0.085, H * 0.085, ok);
    S_(c, P, col, lw, al);
    return { T, hd };
  }

  /* ================= I took my Power in my Hand ================= */
  const GIANT = [
    [-0.04, -0.83],
    [0.04, -0.83],
    [0.17, -0.78],
    [0.23, -0.6],
    [0.22, -0.46],
    [0.17, -0.46],
    [0.15, -0.6],
    [0.12, -0.45],
    [0.17, -0.27],
    [0.1, -0.27],
    [0.09, 0],
    [0.03, 0],
    [0.01, -0.27],
    [-0.01, -0.27],
    [-0.03, 0],
    [-0.09, 0],
    [-0.1, -0.27],
    [-0.17, -0.27],
    [-0.12, -0.45],
    [-0.15, -0.6],
    [-0.17, -0.46],
    [-0.22, -0.46],
    [-0.23, -0.6],
    [-0.17, -0.78],
  ];
  function fell(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const d = p - i,
      lw = Math.max(0.5, 0.8 * sc),
      ga = sm(a * 1.6);
    const H = Math.min(S * 2.15, h * 0.7, w * 0.42),
      gy = cy + S * 0.85 - d * S * 0.08,
      gx = w - Math.max(26, O.g * 0.5) - H * 0.34 + d * S * 0.1,
      rise = (1 - sm(a * 1.25)) * H * 0.5;
    const U = (x, y) => [gx + x * H, gy + rise + y * H];
    const hd = Math.min(S * 0.58, H * 0.3),
      xd = gx - H * 0.74;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    // ground and stones
    const G = new Path2D();
    seg(G, Math.min(xd - hd * 1.4, w * 0.42), gy, w - 16, gy, ok, 0, 6);
    for (let k = 0; k < 26; k++) {
      const x = w * 0.4 + R(k, 1401) * (w * 0.6 - 16),
        y = gy + S * (0.05 + R(k, 1402) * 0.32),
        l = S * (0.04 + R(k, 1403) * 0.12);
      seg(G, x, y, x + l, y, ok, 0, 5);
    }
    S_(c, G, ink, lw, ga);
    // the giant: six cubits and a span, in scale mail, bronze helm and greaves, the spear like a weaver's beam
    c.save();
    c.beginPath();
    c.rect(0, 0, w, gy + 0.5);
    c.clip();
    const body = GIANT.map((q) => U(q[0], q[1])),
      [hx0, hy0] = U(0, -0.9),
      hr = H * 0.068;
    const bp = new Path2D();
    body.forEach((q, k) => (k ? bp.lineTo(q[0], q[1]) : bp.moveTo(q[0], q[1])));
    bp.closePath();
    bp.moveTo(hx0 + hr, hy0);
    bp.arc(hx0, hy0, hr, 0, TAU);
    c.fillStyle = paper;
    c.fill(bp);
    c.save();
    c.clip(bp);
    const MS = new Path2D(),
      st = Math.max(3.2, H * 0.016),
      [, ty0] = U(0, -0.8),
      [, ty1] = U(0, -0.46);
    for (let y = ty0, r = 0; y < ty1; y += st * 0.8, r++)
      for (let x = gx - H * 0.25 + (r % 2) * st; x < gx + H * 0.25; x += st * 2)
        if (ok(x, y, 2)) {
          MS.moveTo(x + st, y);
          MS.arc(x, y, st, 0, PI);
        }
    S_(c, MS, ink, lw * 0.55, 0.9);
    const PT = new Path2D();
    for (let k = 0; k <= 12; k++) {
      const [x0, y0] = U(-0.13 + k * 0.026 - 0.004 * (k - 6) * 0, -0.455),
        [x1, y1] = U(-0.16 + k * 0.03, -0.28);
      seg(PT, x0, y0, x1, y1, ok, 0, 4);
    }
    S_(c, PT, ink, lw * 0.7, 1);
    const LH = new Path2D(),
      [lx0, ly0] = U(-0.2, -0.3),
      [lx1, ly1] = U(0.2, 0);
    hatch(LH, lx0, ly0, lx1, ly1, Math.max(2, 2.6 * sc), PI / 4, ok);
    hatch(LH, lx0, ly0, lx1, ly1, Math.max(3, 4 * sc), -PI / 4, ok);
    S_(c, LH, ink, lw * 0.55, 0.85);
    c.restore();
    const OL = new Path2D();
    poly(OL, body, ok);
    ell(OL, hx0, hy0, hr, hr, ok);
    {
      const [b0x, b0y] = U(-0.125, -0.46),
        [b1x, b1y] = U(0.125, -0.46);
      seg(OL, b0x, b0y, b1x, b1y, ok, 0, 4);
      seg(OL, b0x, b0y + H * 0.015, b1x, b1y + H * 0.015, ok, 0, 4);
    }
    // greaves on the shins
    for (const s of [-1, 1]) {
      const gv = [U(s * 0.03, -0.02), U(s * 0.1, -0.02), U(s * 0.105, -0.2), U(s * 0.025, -0.2)];
      knock(c, paper, gv);
      poly(OL, gv, ok, 3);
      for (let k = 1; k < 4; k++) {
        const [a0x, a0y] = U(s * 0.03, -0.02 - k * 0.045),
          [a1x, a1y] = U(s * 0.103, -0.02 - k * 0.045);
        seg(OL, a0x, a0y, a1x, a1y, ok, 0, 3);
      }
    }
    // helm: brow band, cheek guard, crest
    const HM = [];
    for (let k = 0; k <= 16; k++) {
      const an = PI + (k / 16) * PI;
      HM.push([hx0 + Math.cos(an) * hr * 1.12, hy0 + hr * 0.05 + Math.sin(an) * hr * 1.2]);
    }
    HM.push([hx0 + hr * 1.12, hy0 + hr * 0.25], [hx0 - hr * 1.12, hy0 + hr * 0.25]);
    knock(c, paper, HM);
    poly(OL, HM, ok, 3);
    seg(OL, hx0 - hr * 1.12, hy0 - hr * 0.05, hx0 + hr * 1.12, hy0 - hr * 0.05, ok, 0, 3);
    const NS = [
      [hx0 - hr * 0.12, hy0 - hr * 0.05],
      [hx0 + hr * 0.12, hy0 - hr * 0.05],
      [hx0 + hr * 0.1, hy0 + hr * 0.75],
      [hx0 - hr * 0.1, hy0 + hr * 0.75],
    ];
    knock(c, paper, NS);
    poly(OL, NS, ok, 3);
    for (let k = 0; k < 7; k++) {
      const an = PI * 1.2 + (k / 6) * PI * 0.6;
      dot(c, hx0 + Math.cos(an) * hr * 0.85, hy0 + Math.sin(an) * hr * 0.9, 0.9 * sc, ok, ink);
    }
    for (let k = 0; k < 11; k++) {
      const an = PI * 1.2 + (k / 10) * PI * 0.6;
      seg(
        OL,
        hx0 + Math.cos(an) * hr * 1.15,
        hy0 + Math.sin(an) * hr * 1.25,
        hx0 + Math.cos(an) * hr * 1.7,
        hy0 - hr * 0.2 + Math.sin(an) * hr * 1.6,
        ok,
        0,
        4,
      );
    }
    S_(c, OL, ink, lw * 1.5, 1);
    // weaver's-beam spear: a thick shaft with heddle rings and an iron head
    const [sx, sy0] = U(0.27, -1.12),
      [, sy1] = U(0.27, 0),
      sw = H * 0.012,
      SP = new Path2D();
    c.fillStyle = paper;
    c.fillRect(sx - sw, sy0 + H * 0.07, sw * 2, sy1 - sy0 - H * 0.07);
    seg(SP, sx - sw, sy0 + H * 0.07, sx - sw, sy1, ok, 0, 6);
    seg(SP, sx + sw, sy0 + H * 0.07, sx + sw, sy1, ok, 0, 6);
    for (let k = 0; k < 6; k++) {
      const y = sy0 + H * (0.2 + k * 0.05);
      seg(SP, sx - sw * 1.5, y, sx + sw * 1.5, y, ok, 0, 3);
    }
    const head = [
      [sx, sy0 - H * 0.02],
      [sx + sw * 2.6, sy0 + H * 0.05],
      [sx + sw, sy0 + H * 0.075],
      [sx - sw, sy0 + H * 0.075],
      [sx - sw * 2.6, sy0 + H * 0.05],
    ];
    knock(c, paper, head);
    poly(SP, head, ok, 3);
    seg(SP, sx, sy0, sx, sy0 + H * 0.07, ok, 0, 3);
    const [hnx, hny] = U(0.22, -0.47);
    ell(SP, hnx + H * 0.025, hny, H * 0.03, H * 0.022, ok);
    S_(c, SP, ink, lw * 1.2, 1);
    // the bronze shield on his arm
    const [shx, shy] = U(-0.21, -0.56),
      shr = H * 0.11;
    knock(
      c,
      paper,
      Array.from({ length: 24 }, (_, k) => [
        shx + Math.cos((k / 24) * TAU) * shr * 0.82,
        shy + Math.sin((k / 24) * TAU) * shr,
      ]),
    );
    const PS = new Path2D(),
      PH = new Path2D();
    ell(PS, shx, shy, shr * 0.82, shr, ok);
    ell(PS, shx, shy, shr * 0.7, shr * 0.86, ok);
    ell(PS, shx, shy, shr * 0.17, shr * 0.2, ok);
    for (let k = 0; k < 16; k++) {
      const an = (k / 16) * TAU;
      dot(c, shx + Math.cos(an) * shr * 0.76, shy + Math.sin(an) * shr * 0.93, 1.1 * sc, ok, ink);
    }
    hatch(PH, shx, shy - shr, shx + shr, shy + shr, Math.max(2.2, 2.8 * sc), PI / 2, ok, (x, y) => {
      const u = (x - shx) / (shr * 0.7),
        v = (y - shy) / (shr * 0.86);
      return u * u + v * v < 1 && u > 0.15;
    });
    S_(c, PH, ink, lw * 0.55, 0.8);
    S_(c, PS, ink, lw * 1.3, 1);
    c.restore();
    // the cubit rod: six cubits and a span, set against the small one's height
    const rx = gx - H * 0.55,
      RD = new Path2D(),
      top = gy - H * 0.99 * sm(a * 1.2);
    seg(RD, rx, gy, rx, top, ok, 0, 6);
    const cu = H / 6.5;
    for (let k = 1; k <= 6; k++) {
      const y = gy - k * cu;
      if (y < top) break;
      seg(RD, rx - S * 0.06, y, rx + S * 0.06, y, ok, 0, 3);
      for (let m = 1; m < 4; m++) seg(RD, rx, y + (cu * m) / 4, rx + S * 0.03, y + (cu * m) / 4, ok, 0, 2);
    }
    S_(c, RD, ink2, lw, ga);
    if (gy - H * 0.98 >= top) {
      const SPn = new Path2D();
      seg(SPn, rx - S * 0.1, gy - H, rx + S * 0.1, gy - H, ok, 0, 3);
      S_(c, SPn, acc, lw * 1.6, ga);
    }
    const MK = new Path2D();
    seg(MK, rx - S * 0.1, gy - hd, rx + S * 0.03, gy - hd, ok, 0, 3);
    S_(c, MK, acc, lw * 1.6, ga);
    // the pebble: its dotted arc falls short and lies in the dust
    const lx = xd + hd * 0.05,
      ly = gy - hd * 1.05,
      ex = rx + (gx - H * 0.42 - rx) * 0.45,
      t1 = sm((a - 0.12) / 0.55),
      qx = (lx + ex) / 2,
      qy = ly - S * 0.9;
    const B = (t) => [
      (1 - t) * (1 - t) * lx + 2 * (1 - t) * t * qx + t * t * ex,
      (1 - t) * (1 - t) * ly + 2 * (1 - t) * t * qy + t * t * (gy - 2.5 * sc),
    ];
    const n = Math.ceil(t1 * 30);
    for (let k = 1; k < n; k++) {
      const [x, y] = B(k / 30);
      dot(c, x, y, 0.9 * sc, ok, ink2, 0.75);
    }
    if (t1 > 0.02) {
      const [x, y] = B(t1);
      if (ok(x, y, 4)) {
        c.fillStyle = acc;
        c.beginPath();
        c.ellipse(x, y, 3.4 * sc, 2.6 * sc, 0.3, 0, TAU);
        c.fill();
      }
      if (t1 > 0.97) {
        const DU = new Path2D();
        for (let k = 0; k < 5; k++) {
          const an = PI + 0.3 + k * 0.6;
          seg(
            DU,
            ex + Math.cos(an) * 6 * sc,
            gy - 2 + Math.sin(an) * 4 * sc,
            ex + Math.cos(an) * 11 * sc,
            gy - 2 + Math.sin(an) * 7 * sc,
            ok,
            0,
            3,
          );
        }
        S_(c, DU, ink2, lw * 0.7, 0.7);
      }
    }
    // only me fell: the slinger topples backward as the entry arrives
    const f = sm((a - 0.4) / 0.5),
      ang = (-f * PI) / 2;
    const armUp = [
        [-0.12, 0.98],
        [-0.24, 1.18],
      ],
      armFl = [
        [0.03, 0.98],
        [0.01, 1.18],
      ],
      mix = (A, Bq) => [A[0] + (Bq[0] - A[0]) * f, A[1] + (Bq[1] - A[1]) * f];
    const arms = [
      [mix(armUp[0], armFl[0]), mix(armUp[1], armFl[1])],
      [mix([0.16, 0.74], [0.16, 0.6]), mix([0.28, 0.7], [0.04, 0.45])],
    ];
    const F = figure(
      c,
      O,
      xd,
      gy - 0.5 - f * hd * 0.1,
      hd,
      ang,
      arms,
      [-0.15 + f * 0.12, 0.18 + f * 0.12],
      ink,
      lw * 1.4,
      ga,
    );
    if (f > 0.6) {
      const DS = new Path2D();
      for (let k = 0; k < 7; k++) {
        const x = xd - hd * (0.1 + R(k, 1405) * 1.1),
          r = hd * (0.04 + R(k, 1406) * 0.05);
        ell(DS, x, gy - r * 0.6, r * 1.6, r, ok, PI, TAU);
      }
      S_(c, DS, ink2, lw * 0.6, (0.6 * (f - 0.6)) / 0.4);
    }
    // the sling, slack in the dirt
    const [hx, hy] = F.T(...arms[0][1]),
      SL = new Path2D(),
      ex2 = hx + (f > 0.5 ? -hd * 0.35 : hd * 0.1),
      ey2 = f > 0.5 ? gy - 1.5 * sc : hy - hd * 0.4;
    trace(SL, 12, (t) => [hx + (ex2 - hx) * t, hy + (ey2 - hy) * t + Math.sin(t * PI) * hd * 0.08 * f], ok);
    ell(SL, ex2, ey2, hd * 0.05, hd * 0.025, ok);
    S_(c, SL, ink, lw, ga);
  }
  function world(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const d = p - i,
      lw = Math.max(0.5, 0.8 * sc),
      ga = sm(a * 1.5);
    // the World, vast, turning slowly
    const G = Math.min(S * 1.22, w * 0.25, h * 0.36),
      gx = w - Math.max(24, O.g * 0.45) - G * 1.02 + d * S * 0.05,
      gy = cy - S * 0.12 - d * S * 0.12 + (1 - sm(a * 1.2)) * S * 0.4;
    const el = 0.32,
      tq = -0.38,
      rot = d * 0.5 - 0.55,
      ce = Math.cos(el),
      se = Math.sin(el),
      cq = Math.cos(tq),
      sq = Math.sin(tq);
    const prj = (la, lo) => {
      const X = Math.cos(la) * Math.sin(lo),
        Y = Math.sin(la),
        Z = Math.cos(la) * Math.cos(lo),
        Y2 = Y * ce - Z * se,
        Z2 = Y * se + Z * ce;
      return [gx + G * (X * cq - Y2 * sq), gy - G * (X * sq + Y2 * cq), Z2];
    };
    c.globalAlpha = ga;
    c.fillStyle = paper;
    c.beginPath();
    c.arc(gx, gy, G, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
    const GR = new Path2D(),
      LD = new Path2D(),
      SH = new Path2D(),
      OUT = new Path2D();
    const vis = (q) => (q[2] > 0 ? [q[0], q[1]] : null);
    for (let k = 0; k < 12; k++) {
      const lo = (k * PI) / 6 + rot;
      trace(GR, 40, (t) => vis(prj(-PI / 2 + t * PI, lo)), ok);
    }
    for (let k = -5; k <= 5; k++) {
      const la = (k * PI) / 12;
      trace(GR, 60, (t) => vis(prj(la, t * TAU)), ok);
    }
    const land = (la, lo) =>
      0.8 * Math.sin(lo + 0.3) * Math.cos(la * 1.5) +
        0.6 * Math.sin(2 * lo + 1.1 + la * 1.7) +
        0.4 * Math.cos(3 * lo - 2.2 * la + 0.4) +
        0.25 * Math.sin(5 * lo + 3 * la) >
        0.55 && Math.abs(la) < 1.3;
    const nl = Math.ceil((G * 1.6) / Math.max(2.6, 3.2 * sc));
    for (let k = 0; k < nl; k++) {
      const la = -PI / 2 + ((k + 0.5) / nl) * PI;
      trace(
        LD,
        90,
        (t) => {
          const lo = t * TAU;
          if (!land(la, lo - rot)) return null;
          return vis(prj(la, lo));
        },
        ok,
      );
    }
    // the night side, hatched
    const Ld = [-0.55, 0.5, 0.67];
    hatch(SH, gx - G, gy - G, gx + G, gy + G, Math.max(2.4, 3 * sc), PI * 0.3, ok, (x, y) => {
      const u = (x - gx) / G,
        v = -(y - gy) / G,
        r = u * u + v * v;
      if (r >= 1) return false;
      const z = Math.sqrt(1 - r);
      return u * Ld[0] + v * Ld[1] + z * Ld[2] < 0.05;
    });
    ell(OUT, gx, gy, G, G, ok);
    ell(OUT, gx, gy, G * 1.03, G * 1.03, ok, -0.4, 1.6);
    S_(c, GR, ink2, lw * 0.6, 0.8 * ga);
    S_(c, LD, ink, lw * 0.7, ga);
    S_(c, SH, ink, lw * 0.5, 0.65 * ga);
    S_(c, OUT, ink, lw * 1.5, ga);
    // the hand rising from the lower margin, a single pebble on the palm
    const HH = Math.min(S * 1.25, G * 1.05),
      hx = gx - G * 0.95,
      hy = Math.min(h - 12, gy + G * 1.55) + (1 - sm(a * 1.3)) * HH * 0.6,
      ha = 0.22 - d * 0.04;
    const ca = Math.cos(ha),
      sa = Math.sin(ha),
      T = (u, v) => [hx + (u * ca + v * sa) * HH, hy + (u * sa - v * ca) * HH];
    const part = (pts, P2, open) => {
      knock(c, paper, pts);
      const P = new Path2D();
      (open ? line : poly)(P, pts, ok, 3);
      if (P2) P2(P);
      S_(c, P, ink, lw * 1.3, 1);
    };
    const sl = [T(-0.24, -0.6), T(0.26, -0.6), T(0.24, 0.02), T(-0.22, 0.02)];
    part(sl, (P) => {
      for (let k = 1; k < 5; k++) {
        const [x0, y0] = T(-0.22 + k * 0.09, -0.6),
          [x1, y1] = T(-0.2 + k * 0.088, 0);
        seg(P, x0, y0, x1, y1, ok, 0, 4);
      }
    });
    part([T(-0.25, -0.02), T(0.27, -0.02), T(0.27, 0.08), T(-0.25, 0.08)]);
    const fingers = [
      [-0.2, 0.48, 0.33, 0.07, 0.1],
      [-0.065, 0.5, 0.4, 0.072, 0.03],
      [0.075, 0.5, 0.38, 0.07, -0.03],
      [0.205, 0.47, 0.3, 0.065, -0.1],
    ];
    for (const [u, v, L, r, an] of fingers) {
      const pts = capsule(L, r, PI / 2 - an, 0, 0).map(([x, y]) => T(u + x, v + y));
      part(pts, (P) => {
        for (const t of [0.42, 0.72]) {
          const cu = u + Math.cos(PI / 2 - an) * L * t,
            cv = v + Math.sin(PI / 2 - an) * L * t,
            a0 = T(cu - r * 0.7, cv),
            a1 = T(cu + r * 0.7, cv);
          seg(P, a0[0], a0[1], a1[0], a1[1], ok, 0, 3);
        }
      });
    }
    const palm = [T(-0.21, 0.07), T(0.21, 0.07), T(0.28, 0.25), T(0.27, 0.52), T(-0.28, 0.52), T(-0.3, 0.28)];
    part(palm, (P) => {
      trace(P, 14, (t) => T(-0.27 + t * 0.42, 0.42 - Math.sin(t * PI) * 0.03 - t * 0.03), ok);
      trace(P, 14, (t) => T(-0.28 + t * 0.4, 0.33 + Math.sin(t * PI) * 0.02 - t * 0.06), ok);
      trace(P, 16, (t) => T(-0.12 + Math.sin(t * PI * 0.8) * 0.12, 0.38 - t * 0.3), ok);
    });
    part(
      capsule(0.4, 0.078, 2.2, -0.17, 0.17).map(([x, y]) => T(x, y)),
      (P) => {
        trace(P, 10, (t) => T(-0.2 + t * 0.12, 0.12 + Math.sin(t * PI) * 0.04 + t * 0.1), ok);
      },
      1,
    );
    // the pebble: her power
    const [bx, by] = T(0.02, 0.27),
      br = HH * 0.075;
    c.globalAlpha = ga;
    c.fillStyle = acc;
    c.beginPath();
    c.ellipse(bx, by, br * 1.2, br * 0.85, ha + 0.2, 0, TAU);
    c.fill();
    c.fillStyle = paper;
    c.globalAlpha = 0.6 * ga;
    c.beginPath();
    c.ellipse(bx - br * 0.35, by - br * 0.3, br * 0.35, br * 0.18, ha + 0.2, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
    const PB = new Path2D();
    ell(PB, bx, by, br * 1.2, br * 0.85, ok, 0, TAU, ha + 0.2);
    S_(c, PB, ink, lw, ga);
    // the aim: a dotted line from the pebble toward the World
    const t1 = sm((a - 0.3) / 0.6),
      ax = gx - G * 0.25,
      ay = gy + G * 0.1;
    for (let k = 1; k < Math.ceil(t1 * 22); k++) {
      const t = k / 22,
        x = bx + (ax - bx) * t,
        y = by + (ay - by) * t - Math.sin(t * PI) * S * 0.25;
      if (Math.hypot(x - gx, y - gy) < G * 0.98) break;
      dot(c, x, y, 0.9 * sc, ok, ink2, 0.7);
    }
  }

  /* ================= Silence is all we dread ================= */
  function faceless(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const d = p - i,
      lw = Math.max(0.5, 0.8 * sc),
      ga = sm(a * 1.5),
      FH = Math.min(S * 2.7, h * 0.8, w * 0.78),
      xc = w - Math.max(30, O.g * 0.6) - FH * 0.38 + d * S * 0.05,
      yb = cy + FH * 0.48 - d * S * 0.12;
    const rise = (1 - sm(a * 1.2)) * FH * 0.25,
      yt = yb - FH + rise,
      U = (u, v) => [xc + u * FH, yt + v * FH * (1 - (rise / FH) * 0.0)],
      sway = Math.sin(p * 1.1) * 0.006;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    // the floor and a long faint horizon: nothing in any direction
    const FL = new Path2D();
    seg(FL, Math.max(w * 0.42, xc - FH * 1.1), yb, w - 16, yb, ok, 0, 6);
    for (let k = 1; k < 5; k++) {
      const y = yb + k * k * FH * 0.012;
      seg(FL, xc - FH * (0.5 + k * 0.12), y, Math.min(w - 16, xc + FH * (0.45 + k * 0.1)), y, ok, 0, 6);
    }
    S_(c, FL, ink2, lw * 0.7, 0.7 * ga);
    // the robe: cowl, shoulders, a long fall of cloth to the floor
    const half = [
      [0, -0.025],
      [-0.05, -0.01],
      [-0.11, 0.025],
      [-0.15, 0.08],
      [-0.165, 0.15],
      [-0.18, 0.21],
      [-0.23, 0.25],
      [-0.27, 0.29],
      [-0.285, 0.35],
      [-0.28, 0.5],
      [-0.29, 0.7],
      [-0.31, 0.88],
      [-0.33, 1],
    ];
    const outl = [
      ...half.map(([u, v]) => U(u + sway * v, v)),
      ...half
        .slice()
        .reverse()
        .map(([u, v]) => U(-u + sway * v, v)),
    ];
    knock(c, paper, outl, ga);
    const RB = new Path2D(),
      FD = new Path2D(),
      SH = new Path2D();
    line(RB, outl, ok, 4);
    // folds: from the shoulders and sleeves down to a scalloped hem
    for (let k = 0; k < 9; k++) {
      const u0 = -0.2 + k * 0.05,
        v0 = k < 2 || k > 6 ? 0.42 : 0.6,
        u1 = -0.32 + k * 0.08;
      trace(
        FD,
        24,
        (t) => {
          const v = v0 + (1 - v0) * t,
            u = u0 + (u1 - u0) * t + Math.sin(t * 3 + k) * 0.006;
          return U(u + sway * v, v);
        },
        ok,
      );
    }
    trace(
      RB,
      48,
      (t) => {
        const u = -0.36 + t * 0.72,
          v = 1 - 0.012 * Math.abs(Math.sin(t * PI * 9));
        return U(u + sway, v);
      },
      ok,
    );
    hatch(SH, ...U(0.04, 0.2), ...U(0.37, 1), Math.max(2.2, 2.8 * sc), PI / 2, ok, (x, y) => {
      const u = (x - xc) / FH,
        v = (y - yt) / FH;
      return (
        pip(outl, x, y) &&
        u > 0.11 + v * 0.08 &&
        ((v > 0.18 && v < 0.26) || v > 0.3 + Math.sin(cl((u + 0.29) / 0.58, 0, 1) * PI) * 0.07 + 0.01)
      );
    });
    // sleeves meeting at the waist, no hands showing
    trace(RB, 30, (t) => U(-0.29 + t * 0.58, 0.29 + Math.sin(t * PI) * 0.07), ok);
    for (let k = 1; k < 6; k++)
      trace(
        FD,
        10,
        (t) => {
          const u = -0.25 + k * 0.083;
          return U(
            u + u * t * 0.1,
            0.3 +
              Math.sin(((u + 0.29) / 0.58) * PI) * 0.07 * t * 0 +
              t * 0.06 * Math.cos(u * 4) +
              Math.sin(((u + 0.29) / 0.58) * PI) * 0.07 * t,
          );
        },
        ok,
      );
    for (const s of [-1, 1]) {
      const sl = [
        U(s * 0.3, 0.37),
        U(s * 0.32, 0.5),
        U(s * 0.2, 0.6),
        U(s * 0.02, 0.64),
        U(s * 0.0, 0.55),
        U(s * 0.14, 0.47),
      ];
      knock(c, paper, sl, ga);
      line(RB, sl, ok, 3);
      trace(FD, 12, (t) => U(s * (0.3 - t * 0.24), 0.42 + t * 0.16), ok);
      trace(FD, 12, (t) => U(s * (0.31 - t * 0.22), 0.47 + t * 0.13), ok);
    }
    {
      const cu = [U(-0.035, 0.555), U(0.035, 0.555), U(0.03, 0.64), U(-0.03, 0.64)];
      knock(c, paper, cu, ga);
      const CH = new Path2D();
      hatch(CH, ...U(-0.04, 0.55), ...U(0.04, 0.65), Math.max(1.6, 2 * sc), PI / 4, ok, (x, y) => pip(cu, x, y));
      S_(c, CH, ink, lw * 0.6, ga);
      poly(RB, cu, ok, 3);
    }
    // the cowl's rim, and the face that is not there
    const [hx, hy] = U(sway * 0.12, 0.13),
      hrx = FH * 0.085,
      hry = FH * 0.098;
    c.globalAlpha = ga;
    c.fillStyle = paper;
    c.beginPath();
    c.ellipse(hx, hy, hrx, hry, 0, 0, TAU);
    c.fill();
    c.globalAlpha = 1;
    ell(RB, hx, hy, hrx, hry, ok);
    ell(RB, hx, hy - hry * 0.04, hrx * 1.25, hry * 1.22, ok, PI * 0.82, PI * 2.18);
    for (const s of [-1, 1])
      trace(FD, 12, (t) => [hx + s * hrx * (1.1 + t * 0.6), hy + hry * (0.6 + t * 1.1)], ok);
    // infinity: rings receding into the hood toward a vanishing point
    const VO = new Path2D(),
      vx = hx + Math.sin(p * 0.9) * hrx * 0.06,
      vy = hy - hry * 0.08,
      depth = sm(a * 1.1);
    for (let k = 1; k < 40; k++) {
      const f = Math.pow(1 - k / 40, 2.2) * (1 - (1 - depth) * 0.5);
      if (f < 0.015) break;
      const cx = vx + (hx - vx) * f,
        cyy = vy + (hy - vy) * f;
      ell(VO, cx, cyy, hrx * f * 0.96, hry * f * 0.96, ok, 0, TAU, 0, 28);
    }
    hatch(VO, hx - hrx, hy - hry, hx + hrx, hy + hry, Math.max(2, 2.6 * sc), PI / 4, ok, (x, y) => {
      const u = (x - hx) / hrx,
        v = (y - hy) / hry;
      return u * u + v * v < 0.92 && (u + 0.4) * (u + 0.4) + (v + 0.3) * (v + 0.3) > 0.15;
    });
    S_(c, SH, ink, lw * 0.5, 0.75 * ga);
    S_(c, FD, ink, lw * 0.7, ga);
    S_(c, VO, ink, lw * 0.6, ga);
    S_(c, RB, ink, lw * 1.4, ga);
    dot(c, vx, vy, 1.6 * sc, ok, acc, ga);
    // a voice calling from the left: its rings thin out and stop short of him
    const vxs = xc - FH * 0.62,
      vys = hy + FH * 0.05,
      VC = new Path2D(),
      t1 = sm((a - 0.25) / 0.7);
    for (let k = 0; k < 6; k++) {
      const r = FH * (0.03 + k * 0.05) * (0.6 + 0.4 * t1),
        al = (1 - k / 6) * t1;
      if (al < 0.03) continue;
      const P = new Path2D();
      ell(P, vxs, vys, r, r * 1.15, ok, -0.55, 0.55);
      S_(c, P, acc, lw * (1.3 - k * 0.12), al * ga);
    }
  }
  function ransom(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i, ink, ink2, acc, acc2, paper } = O;
    if (a < 0.01) return;
    const d = p - i,
      lw = Math.max(0.5, 0.8 * sc),
      ga = sm(a * 1.5),
      BW = Math.min(S * 1.0, w * 0.19),
      bx = w - Math.max(30, O.g * 0.6) - BW * 1.18 + d * S * 0.04,
      py = cy - S * 0.55 - d * S * 0.1,
      y0 = cy + S * 1.05 - d * S * 0.1;
    const rise = (1 - sm(a * 1.2)) * S * 0.5;
    c.save();
    c.translate(0, rise);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const P = new Path2D(),
      T = new Path2D(),
      H = new Path2D(),
      hs = Math.max(2.2, 2.8 * sc);
    // plinth and turned column
    const pl = [
      [bx - BW * 0.42, y0],
      [bx + BW * 0.42, y0],
      [bx + BW * 0.42, y0 - S * 0.08],
      [bx + BW * 0.3, y0 - S * 0.08],
      [bx + BW * 0.3, y0 - S * 0.16],
      [bx - BW * 0.3, y0 - S * 0.16],
      [bx - BW * 0.3, y0 - S * 0.08],
      [bx - BW * 0.42, y0 - S * 0.08],
    ];
    knock(c, paper, pl);
    poly(P, pl, ok, 4);
    hatch(H, bx + BW * 0.18, y0 - S * 0.16, bx + BW * 0.42, y0, hs, PI / 2, ok, (x, y) => pip(pl, x, y));
    const cr = (v) =>
        S *
        (0.035 +
          0.025 * Math.exp(-(((v - 0.12) / 0.05) ** 2)) +
          0.03 * Math.exp(-(((v - 0.92) / 0.04) ** 2)) +
          0.012 * v),
      ct = py + S * 0.05,
      cb = y0 - S * 0.16;
    knock(c, paper, [
      ...Array.from({ length: 21 }, (_, k) => {
        const v = k / 20;
        return [bx - cr(v), cb - (cb - ct) * v];
      }),
      ...Array.from({ length: 21 }, (_, k) => {
        const v = 1 - k / 20;
        return [bx + cr(v), cb - (cb - ct) * v];
      }),
    ]);
    trace(P, 40, (t) => [bx - cr(t), cb - (cb - ct) * t], ok);
    trace(P, 40, (t) => [bx + cr(t), cb - (cb - ct) * t], ok);
    for (let y = ct; y < cb; y += hs) {
      const v = (cb - y) / (cb - ct);
      seg(H, bx + cr(v) * 0.3, y, bx + cr(v), y, ok, 0, 4);
    }
    // the beam tips: infinity outweighs the voice
    const th = 0.36 * sm((a - 0.15) / 0.75) + 0.025 * Math.sin(p * 1.7),
      ca = Math.cos(th),
      sa = Math.sin(th),
      E = (s) => [bx + s * BW * ca, py + s * BW * sa];
    const bm = [
      [-1, -0.025],
      [1, -0.025],
      [1, 0.025],
      [-1, 0.025],
    ].map(([u, v]) => [bx + u * BW * ca - v * BW * sa, py + u * BW * sa + v * BW * ca]);
    knock(c, paper, bm);
    poly(P, bm, ok, 4);
    for (const s of [-1, 1]) {
      const [ex, ey] = E(s);
      ell(P, ex, ey, S * 0.025, S * 0.025, ok);
      ell(T, ex, ey - S * 0.04, S * 0.012, S * 0.02, ok);
    }
    // pointer and its little scale
    const NA = -PI / 2 + th,
      NP = new Path2D();
    ell(T, bx, py, S * 0.3, S * 0.3, ok, -PI / 2 - 0.5, -PI / 2 + 0.5);
    for (let k = -4; k <= 4; k++) {
      const an = -PI / 2 + k * 0.12;
      seg(
        T,
        bx + Math.cos(an) * S * 0.3,
        py + Math.sin(an) * S * 0.3,
        bx + Math.cos(an) * S * 0.27,
        py + Math.sin(an) * S * 0.27,
        ok,
        0,
        2,
      );
    }
    seg(NP, bx, py, bx + Math.cos(NA) * S * 0.32, py + Math.sin(NA) * S * 0.32, ok, 0, 3);
    ell(P, bx, py, S * 0.04, S * 0.04, ok);
    // pans on three chains
    const CL = S * 0.62,
      pr = BW * 0.36,
      pry = pr * 0.22,
      pan = (s) => {
        const [ex, ey] = E(s),
          y = ey + CL;
        for (const u of [-1, 0, 1]) {
          const tx = ex + u * pr * 0.92,
            ty = y + (u ? 0 : -pry * 0.6);
          for (let k = 0; k < 10; k++) {
            const t0 = k / 10,
              t1 = (k + 0.7) / 10;
            seg(T, ex + (tx - ex) * t0, ey + (ty - ey) * t0, ex + (tx - ex) * t1, ey + (ty - ey) * t1, ok, 0, 3);
          }
        }
        const bowl = [];
        for (let k = 0; k <= 16; k++) {
          const an = (k / 16) * PI;
          bowl.push([ex + Math.cos(an) * pr, y + Math.sin(an) * pry * 2.2]);
        }
        knock(c, paper, bowl);
        ell(P, ex, y, pr, pry, ok);
        trace(P, 20, (t) => [ex + Math.cos(t * PI) * pr, y + Math.sin(t * PI) * pry * 2.2], ok);
        hatch(H, ex, y, ex + pr, y + pry * 2.2, hs, PI / 2, ok, (x, yy) => pip(bowl, x, yy));
        return [ex, y];
      };
    const [lx, ly] = pan(-1),
      [rx, ry] = pan(1);
    // the voice's ransom: a few coins, and the sound of a voice rising off them
    const CO = new Path2D();
    for (let k = 0; k < 4; k++) {
      const x = lx + (k - 1.5) * pr * 0.32 + (k == 3 ? -pr * 0.2 : 0),
        y = ly - (k == 3 ? pry * 1.2 : 0);
      c.fillStyle = paper;
      c.beginPath();
      c.ellipse(x, y, pr * 0.16, pr * 0.07, 0, 0, TAU);
      c.fill();
      ell(CO, x, y, pr * 0.16, pr * 0.07, ok);
      ell(CO, x, y + pr * 0.025, pr * 0.16, pr * 0.07, ok, 0.1, PI - 0.1);
      ell(CO, x, y, pr * 0.1, pr * 0.04, ok);
    }
    S_(c, CO, acc2, lw * 1.1, ga);
    const VW = new Path2D(),
      ph = (p * 0.8) % 1;
    for (let k = 0; k < 4; k++) {
      const r = pr * (0.3 + (k + ph) * 0.28),
        al = 1 - (k + ph) / 4;
      const Q = new Path2D();
      ell(Q, lx, ly - pry * 1.5, r, r * 0.9, ok, -PI * 0.82, -PI * 0.18);
      S_(c, Q, acc, lw * 1.1, al * ga);
    }
    // infinity in the other pan, a heavy engraved loop
    const IR = pr * 0.72,
      iy = ry - IR * 0.55,
      lem = (t) => {
        const an = t * TAU,
          dd = 1 + Math.sin(an) ** 2;
        return [rx + (IR * Math.cos(an)) / dd, iy + ((IR * Math.sin(an) * Math.cos(an)) / dd) * 1.25];
      };
    const IN = new Path2D(),
      IH = new Path2D(),
      pts = [];
    for (let k = 0; k <= 80; k++) pts.push(lem(k / 80));
    c.globalAlpha = ga;
    c.strokeStyle = paper;
    c.lineWidth = IR * 0.32;
    c.beginPath();
    pts.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    c.stroke();
    c.globalAlpha = 1;
    for (const off of [-1, 1]) {
      trace(
        IN,
        80,
        (t) => {
          const [x0, y0] = lem(t),
            [x1, y1] = lem(t + 0.004),
            dx = x1 - x0,
            dy = y1 - y0,
            l = Math.hypot(dx, dy) || 1;
          return [x0 - (dy / l) * IR * 0.15 * off, y0 + (dx / l) * IR * 0.15 * off];
        },
        ok,
      );
    }
    for (let k = 0; k < 60; k++) {
      const t = k / 60;
      if (Math.abs(Math.sin(t * TAU * 2)) < 0.15) continue;
      const [x0, y0] = lem(t),
        [x1, y1] = lem(t + 0.004),
        dx = x1 - x0,
        dy = y1 - y0,
        l = Math.hypot(dx, dy) || 1;
      seg(
        IH,
        x0 - (dy / l) * IR * 0.13,
        y0 + (dx / l) * IR * 0.13,
        x0 + (dy / l) * IR * 0.02,
        y0 - (dx / l) * IR * 0.02,
        ok,
        0,
        3,
      );
    }
    S_(c, H, ink, lw * 0.5, 0.8 * ga);
    S_(c, T, ink, lw * 0.7, ga);
    S_(c, P, ink, lw * 1.3, ga);
    S_(c, NP, acc, lw * 1.4, ga);
    S_(c, IH, acc, lw * 0.6, ga);
    S_(c, IN, acc, lw * 1.4, ga);
    c.restore();
  }

  /* ================= Paradise is that old mansion ================= */
  function mansion(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i, ink, ink2, acc, paper } = O;
    if (a < 0.01) return;
    const d = p - i,
      lw = Math.max(0.5, 0.75 * sc),
      BW = Math.min(S * 2.3, w * 0.42),
      bx1 = w - Math.max(22, O.g * 0.5) - BW * 0.06,
      bx0 = bx1 - BW,
      gy = cy + S * 0.55 - d * S * 0.12,
      MH = BW * 0.4,
      yt = gy - MH,
      rh = BW * 0.16,
      mid = (bx0 + bx1) / 2;
    c.save();
    const ry = h + 4 - (h + 4 - (yt - rh * 1.7)) * sm(a * 1.35);
    c.beginPath();
    c.rect(0, ry, w, h);
    c.clip();
    c.lineJoin = 'round';
    c.lineCap = 'butt';
    const T = new Path2D(),
      M = new Path2D(),
      B = new Path2D(),
      F = new Path2D(),
      hs = Math.max(2, 2.5 * sc);
    // hipped roof, slates, chimneys, pediment with an oculus
    const roof = [
      [bx0 - BW * 0.03, yt],
      [bx1 + BW * 0.03, yt],
      [bx1 - BW * 0.14, yt - rh],
      [bx0 + BW * 0.14, yt - rh],
    ];
    knock(c, paper, roof);
    poly(B, roof, ok);
    for (let k = 1; k < 7; k++) {
      const f = k / 7,
        y = yt - rh * f,
        xa = roof[0][0] + (roof[3][0] - roof[0][0]) * f,
        xb = roof[1][0] + (roof[2][0] - roof[1][0]) * f;
      seg(T, xa, y, xb, y, ok, 0, 5);
      for (let x = xa + (((k % 2) * 0.5 + 0.3) * BW) / 22; x < xb; x += BW / 22)
        seg(F, x, y, x, y + rh / 7, ok, 0, 4);
    }
    for (const cx of [bx0 + BW * 0.24, bx1 - BW * 0.24]) {
      const cw = BW * 0.045,
        ct = yt - rh * 1.45,
        cb = yt - rh * 0.7;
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
      seg(M, cx - cw * 1.25, ct, cx + cw * 1.25, ct, ok, 0, 4);
      seg(M, cx - cw * 1.25, ct + cw * 0.35, cx + cw * 1.25, ct + cw * 0.35, ok, 0, 4);
      hatch(F, cx + cw * 0.3, ct + cw * 0.4, cx + cw, cb, hs, PI / 2, ok);
    }
    const pw = BW * 0.16,
      ped = [
        [mid - pw, yt],
        [mid, yt - rh * 0.85],
        [mid + pw, yt],
      ];
    knock(c, paper, ped);
    poly(M, ped, ok);
    ell(M, mid, yt - rh * 0.32, rh * 0.17, rh * 0.17, ok);
    // walls, quoins, string courses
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
    seg(M, bx0, yt + MH * 0.06, bx1, yt + MH * 0.06, ok, 0, 5);
    seg(T, bx0, yt + MH * 0.37, bx1, yt + MH * 0.37, ok, 0, 5);
    seg(T, bx0, yt + MH * 0.69, bx1, yt + MH * 0.69, ok, 0, 5);
    for (const s of [0, 1])
      for (let y = yt + MH * 0.06, k = 0; y < gy - 1; y += MH / 10, k++) {
        const x = s ? bx1 : bx0,
          qw = BW * (k % 2 ? 0.03 : 0.045) * (s ? -1 : 1);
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
      }
    // seven bays of windows, some shutters hanging loose: an old house many have lived in
    const cols = 7,
      cw = BW / cols,
      ww = cw * 0.42,
      wh = MH * 0.19;
    for (let r = 0; r < 3; r++)
      for (let k = 0; k < cols; k++) {
        const x = bx0 + cw * (k + 0.5) - ww / 2,
          y = yt + MH * (0.12 + r * 0.31);
        if (r == 2 && k == 3) continue;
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
        seg(T, x + ww / 2, y, x + ww / 2, y + wh, ok, 0, 4);
        seg(T, x, y + wh * 0.5, x + ww, y + wh * 0.5, ok, 0, 4);
        seg(M, x - ww * 0.15, y + wh * 1.06, x + ww * 1.15, y + wh * 1.06, ok, 0, 4);
        hatch(F, x, y, x + ww, y + wh, hs * 1.3, PI / 4, ok, (xx, yy) => xx - x < (yy - y) * 0.6 + ww * 0.15);
        if (R(k + r * 7, 1500) < 0.3) {
          const sx = x + ww * 1.05,
            an = 0.25 + R(k, 1501) * 0.3;
          poly(
            T,
            [
              [sx, y],
              [sx + ww * 0.42, y + Math.sin(an) * ww * 0.3],
              [sx + ww * 0.42 - Math.sin(an) * wh * 0.2, y + wh + Math.sin(an) * ww * 0.3],
              [sx - Math.sin(an) * wh * 0.2, y + wh],
            ],
            ok,
            3,
          );
        }
      }
    // the front door stands open; the tenant has reversed it and steps out
    const dx = mid,
      dw = cw * 0.3,
      dt = yt + MH * 0.7,
      op = sm((a - 0.3) / 0.5);
    ell(M, dx, dt, dw, dw * 0.9, ok, PI, TAU);
    ell(T, dx, dt, dw * 0.6, dw * 0.5, ok, PI, TAU);
    for (let k = 0; k < 5; k++) {
      const an = PI + ((k + 1) / 6) * PI;
      seg(T, dx, dt, dx + Math.cos(an) * dw, dt + Math.sin(an) * dw * 0.9, ok, 0, 3);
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
    hatch(F, dx - dw, dt, dx + dw, gy, Math.max(1.6, 2 * sc), PI / 2, ok);
    hatch(F, dx - dw, dt, dx + dw, gy, Math.max(2.4, 3 * sc), 0, ok);
    const lf = [
      [dx + dw, gy],
      [dx + dw, dt],
      [dx + dw + dw * 1.2 * op, dt + dw * 0.35 * op],
      [dx + dw + dw * 1.2 * op, gy + dw * 0.25 * op],
    ];
    if (op > 0.05) {
      knock(c, paper, lf);
      poly(M, lf, ok, 3);
      ell(T, dx + dw + dw * 0.95 * op, (dt + gy) / 2, dw * 0.06, dw * 0.06, ok);
    }
    for (let k = 1; k < 3; k++)
      seg(M, dx - dw * (1 + k * 0.4), gy + k * MH * 0.035, dx + dw * (1 + k * 0.4), gy + k * MH * 0.035, ok, 0, 4);
    seg(B, Math.max(w * 0.4, bx0 - BW * 0.12), gy, w - 14, gy, ok, 0, 6);
    // the path to the gate and on out of the picture
    const fy = gy + S * 0.36,
      gw = cw * 0.6,
      pb = Math.min(h - 10, fy + S * 0.9);
    line(
      T,
      [
        [dx - dw * 1.6, gy + MH * 0.07],
        [dx - gw * 0.9, fy + 2],
      ],
      ok,
    );
    line(
      T,
      [
        [dx + dw * 1.6, gy + MH * 0.07],
        [dx + gw * 0.9, fy + 2],
      ],
      ok,
    );
    line(
      T,
      [
        [dx - gw * 0.9, fy + 2],
        [dx - gw * 1.7, pb],
      ],
      ok,
    );
    line(
      T,
      [
        [dx + gw * 0.9, fy + 2],
        [dx + gw * 1.7, pb],
      ],
      ok,
    );
    // footprints: many tenants before, each going out the same way
    const FP = new Path2D(),
      y0 = gy + MH * 0.09;
    for (let tr = 0; tr < 4; tr++) {
      const ox = (tr - 1.5) * dw * 0.35,
        al = tr;
      for (let k = 0; k < 14; k++) {
        const t = k / 14,
          y = y0 + (pb - y0) * t,
          sp = dw * 0.9 + (gw * 1.4 - dw * 0.9) * t,
          x = dx + ox * (1 + t) + (k % 2 ? 1 : -1) * sp * 0.12,
          r = (1.1 + t * 1.6) * sc;
        if (R(k + tr * 20, 1510) < 0.15 + tr * 0.15) continue;
        ell(FP, x, y, r * 0.6, r, ok, 0, TAU, 0, 8);
      }
    }
    // the iron fence, the gate open, a short lease board on the gatepost
    const fh = S * 0.24,
      FN = new Path2D();
    for (let x = bx0 - BW * 0.08; x < w - 16; x += BW / 40) {
      if (Math.abs(x - dx) < gw * 1.1) continue;
      seg(FN, x, fy, x, fy - fh, ok, 0, 4);
      poly(
        FN,
        [
          [x, fy - fh - 4 * sc],
          [x - 1.6 * sc, fy - fh],
          [x + 1.6 * sc, fy - fh],
        ],
        ok,
        2,
      );
    }
    for (const s of [-1, 1]) {
      seg(FN, dx + s * gw * 1.15, fy - fh * 0.3, s < 0 ? bx0 - BW * 0.08 : w - 16, fy - fh * 0.3, ok, 0, 5);
      seg(FN, dx + s * gw * 1.15, fy - fh * 0.8, s < 0 ? bx0 - BW * 0.08 : w - 16, fy - fh * 0.8, ok, 0, 5);
      poly(
        M,
        [
          [dx + s * gw, fy],
          [dx + s * gw, fy - fh * 1.25],
          [dx + s * gw * 1.15, fy - fh * 1.25],
          [dx + s * gw * 1.15, fy],
        ],
        ok,
        4,
      );
      ell(M, dx + s * gw * 1.07, fy - fh * 1.33, gw * 0.08, gw * 0.08, ok);
    }
    const ga2 = 0.9;
    for (const s of [-1, 1]) {
      const hx = dx + s * gw,
        an = ga2 * sm(a * 1.2),
        ex = hx - s * gw * Math.cos(an) * 0.95,
        dy = fh * 0.3 * Math.sin(an);
      seg(FN, hx, fy, ex, fy + dy, ok, 0, 3);
      seg(FN, hx, fy - fh * 0.95, ex, fy - fh * 0.95 + dy * 0.6, ok, 0, 3);
      for (let m = 0; m <= 5; m++) {
        const t = m / 5,
          x = hx + (ex - hx) * t;
        seg(FN, x, fy + dy * t, x, fy - fh * 0.95 + dy * 0.6 * t, ok, 0, 3);
      }
    }
    const bw = gw * 1.5,
      bh = fh * 0.55,
      bxL = dx - gw * 1.08 - bw,
      byT = fy - fh * 1.7;
    const BD = [
      [bxL, byT],
      [bxL + bw, byT],
      [bxL + bw, byT + bh],
      [bxL, byT + bh],
    ];
    if (ok(bxL + bw / 2, byT + bh / 2, bw * 0.6)) {
      knock(c, paper, BD);
      poly(M, BD, ok, 3);
      seg(M, dx - gw * 1.08, byT + bh, dx - gw * 1.08, fy - fh * 1.25, ok, 0, 3);
      c.globalAlpha = sm((a - 0.4) / 0.5);
      c.fillStyle = acc;
      c.font = `${Math.max(6, bh * 0.5)}px ${K.MONO}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('TO LET', bxL + bw / 2, byT + bh * 0.55);
      c.globalAlpha = 1;
      c.textAlign = 'left';
      c.textBaseline = 'alphabetic';
    }
    // a figure on the step, back to the open door, going
    const tw = sm((a - 0.45) / 0.5);
    S_(c, F, ink, lw * 0.5, 0.8);
    S_(c, T, ink, lw * 0.75, 1);
    S_(c, FP, ink2, lw * 0.8, 0.8);
    S_(c, FN, ink, lw * 0.9, 1);
    S_(c, M, ink, lw * 1.15, 1);
    S_(c, B, ink, lw * 1.7, 1);
    if (tw > 0.01) {
      const fh2 = MH * 0.24,
        tx = dx + dw * 0.1,
        ty = gy + MH * 0.07 + tw * S * 0.18,
        st2 = Math.sin(p * 6) * 0.06;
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
            [0.18, 0.43],
          ],
        ],
        [-0.1 - st2, 0.1 + st2],
        acc,
        lw * 1.3,
        tw,
      );
      const BG = new Path2D();
      poly(
        BG,
        [
          [tx + fh2 * 0.15, ty - fh2 * 0.42],
          [tx + fh2 * 0.32, ty - fh2 * 0.42],
          [tx + fh2 * 0.3, ty - fh2 * 0.27],
          [tx + fh2 * 0.16, ty - fh2 * 0.27],
        ],
        ok,
        2,
      );
      S_(c, BG, acc, lw * 1.2, tw);
    }
    // the apple tree in the old garden, one apple fallen and bitten
    const tr = BW * 0.14,
      tx = Math.min(bx1 - BW * 0.02, w - 18 - tr * 1.3),
      tb = fy + S * 0.25,
      tcy = tb - tr * 2.3,
      TR = new Path2D(),
      LV = new Path2D();
    const crown = [];
    for (let k = 0; k <= 28; k++) {
      const an = (k / 28) * TAU,
        rr = tr * (1 + 0.12 * Math.sin(an * 7 + 1) + 0.06 * Math.sin(an * 3));
      crown.push([tx + Math.cos(an) * rr * 1.1, tcy + Math.sin(an) * rr * 0.9]);
    }
    knock(c, paper, [
      [tx - tr * 0.1, tb],
      [tx - tr * 0.08, tcy],
      [tx + tr * 0.08, tcy],
      [tx + tr * 0.13, tb],
    ]);
    line(
      TR,
      [
        [tx - tr * 0.1, tb],
        [tx - tr * 0.07, tcy + tr * 0.5],
      ],
      ok,
      4,
    );
    line(
      TR,
      [
        [tx + tr * 0.13, tb],
        [tx + tr * 0.08, tcy + tr * 0.5],
      ],
      ok,
      4,
    );
    knock(c, paper, crown);
    for (let k = 0; k < 28; k++) {
      const an = (k / 28) * TAU,
        rr = tr * (1 + 0.12 * Math.sin(an * 7 + 1)),
        x = tx + Math.cos(an) * rr * 1.1,
        y = tcy + Math.sin(an) * rr * 0.9;
      ell(LV, x, y, tr * 0.17, tr * 0.12, ok, PI * 0.9 + an, PI * 2.1 + an);
    }
    for (let k = 0; k < 22; k++) {
      const x = tx + (R(k, 1520) - 0.5) * tr * 1.7,
        y = tcy + (R(k, 1521) - 0.5) * tr * 1.4;
      if (((x - tx) / (tr * 1.1)) ** 2 + ((y - tcy) / (tr * 0.9)) ** 2 > 0.75) continue;
      ell(LV, x, y, tr * 0.1, tr * 0.07, ok, PI * 1.1, PI * 1.9);
    }
    hatch(
      LV,
      tx,
      tcy - tr,
      tx + tr * 1.2,
      tcy + tr,
      hs,
      PI / 4,
      ok,
      (x, y) => pip(crown, x, y) && x - tx + (y - tcy) * 0.5 > tr * 0.2,
    );
    S_(c, LV, ink, lw * 0.7, 1);
    S_(c, TR, ink, lw * 1.2, 1);
    for (let k = 0; k < 7; k++) {
      const an = R(k, 1530) * TAU,
        rr = tr * (0.2 + 0.6 * R(k, 1531));
      dot(c, tx + Math.cos(an) * rr, tcy + Math.sin(an) * rr * 0.8, Math.max(1.6, 2.2 * sc), ok, acc);
    }
    const ax = tx - tr * 0.75,
      ay = tb - 2 * sc,
      ar = Math.max(2.2, 3.2 * sc);
    if (ok(ax, ay, ar * 2)) {
      c.fillStyle = acc;
      c.beginPath();
      c.arc(ax, ay - ar, ar, 0, TAU);
      c.fill();
      c.fillStyle = paper;
      c.beginPath();
      c.arc(ax + ar * 1.1, ay - ar * 1.1, ar * 0.6, 0, TAU);
      c.fill();
      const AS = new Path2D();
      seg(AS, ax, ay - ar * 2, ax + ar * 0.4, ay - ar * 2.7, ok, 0, 2);
      S_(c, AS, ink, lw, 1);
    }
    c.restore();
  }
  function ledger(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i, ink, ink2, acc, acc2, paper } = O;
    if (a < 0.01) return;
    const d = p - i,
      lw = Math.max(0.5, 0.8 * sc),
      ga = sm(a * 1.5),
      BW = Math.min(S * 2.2, w * 0.4),
      BH = BW * 0.6,
      xc = w - Math.max(28, O.g * 0.55) - BW * 0.55 + d * S * 0.04,
      yc = cy + S * 0.25 - d * S * 0.12 + (1 - sm(a * 1.2)) * S * 0.5,
      rot = -0.07 + d * 0.03;
    const ca = Math.cos(rot),
      sa = Math.sin(rot),
      T = (u, v) => [xc + (u * ca - v * sa) * BW, yc + (u * sa + v * ca) * BW];
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const P = new Path2D(),
      Tn = new Path2D(),
      SC = new Path2D(),
      H = new Path2D(),
      hb = BH / BW / 2;
    // the open book: two pages bowed at the spine, the page block beneath
    const top = (u) =>
        -hb + 0.025 * Math.pow(1 - Math.abs(u) * 2, 0.5) * (Math.abs(u) < 0.5 ? 1 : 0) - 0.012 * Math.abs(u) * 2,
      bot = (u) => hb + 0.02 * (1 - Math.abs(u) * 2);
    const pg = [];
    for (let k = 0; k <= 20; k++) {
      const u = -0.5 + k / 20;
      pg.push(T(u, top(u)));
    }
    for (let k = 20; k >= 0; k--) {
      const u = -0.5 + k / 20;
      pg.push(T(u, bot(u)));
    }
    for (let k = 4; k >= 1; k--) {
      const o = k * 0.008;
      line(
        Tn,
        [
          T(-0.5 - o * 0.4, -hb + o * 0.6),
          T(-0.5 - o * 0.4, hb + o),
          T(0, hb + o + 0.02),
          T(0.5 + o * 0.4, hb + o),
          T(0.5 + o * 0.4, -hb + o * 0.6),
        ],
        ok,
        4,
      );
    }
    const cover = [T(-0.53, -hb - 0.01), T(0.53, -hb - 0.01), T(0.53, hb + 0.05), T(-0.53, hb + 0.05)];
    knock(c, paper, cover, ga);
    poly(P, cover, ok, 4);
    knock(c, paper, pg, ga);
    line(P, pg, ok, 4);
    trace(P, 10, (t) => T(0, -hb + 0.025 + t * (2 * hb - 0.005)), ok);
    for (let k = 4; k >= 1; k--) {
      const o = k * 0.008;
      line(Tn, [T(-0.5 - o * 0.4, -hb + o * 0.6), T(-0.5 - o * 0.4, hb + o)], ok, 4);
      line(Tn, [T(0.5 + o * 0.4, hb + o), T(0.5 + o * 0.4, -hb + o * 0.6)], ok, 4);
    }
    hatch(
      H,
      ...T(-0.04, -hb),
      ...T(0.04, hb),
      Math.max(2, 2.6 * sc),
      PI / 2 + rot,
      ok,
      (x, y) => pip(pg, x, y) && Math.abs((x - xc) * ca + (y - yc) * sa) < BW * 0.035,
    );
    // ruled columns: date, tenant, term; each lease a short entry
    const rows = 13,
      rh = (2 * hb - 0.1) / rows,
      cols = [-0.45, -0.37, -0.12, -0.05, 0.05, 0.13, 0.38, 0.45];
    for (const s of [-1, 1]) {
      const u0 = s < 0 ? -0.46 : 0.04,
        u1 = s < 0 ? -0.04 : 0.46;
      line(Tn, [T(u0, -hb + 0.07), T(u1, -hb + 0.07)], ok, 4);
      line(Tn, [T(u0, -hb + 0.078), T(u1, -hb + 0.078)], ok, 4);
      for (const cu of s < 0 ? [-0.4, -0.16] : [0.1, 0.34]) line(Tn, [T(cu, -hb + 0.06), T(cu, hb - 0.03)], ok, 4);
    }
    const n = Math.ceil(rows * sm(a * 1.2));
    let last = null;
    for (const s of [-1, 1])
      for (let r = 0; r < rows; r++) {
        const k = r + (s > 0 ? rows : 0);
        if (s > 0 && r > 7) break;
        if (r >= n && s < 0) break;
        if (s > 0 && r >= n - 5) break;
        const v = -hb + 0.1 + r * rh + rh * 0.6,
          u0 = s < 0 ? -0.45 : 0.05;
        trace(
          SC,
          16,
          (t) => {
            const u = u0 + 0.04 * t;
            return T(u, v + Math.sin(t * 9 + k) * 0.004);
          },
          ok,
        );
        const L = 0.1 + R(k, 1540) * 0.1;
        trace(
          SC,
          24,
          (t) => {
            const u = u0 + 0.07 + L * t;
            return T(u, v + Math.sin(t * 14 + k * 2) * 0.005 * (1 - t * 0.3));
          },
          ok,
        );
        trace(SC, 8, (t) => T((s < 0 ? -0.15 : 0.35) + 0.04 * t, v + Math.sin(t * 7 + k) * 0.003), ok);
        last = v;
      }
    // the last entry: struck out with a double rule, and stamped
    const st = sm((a - 0.5) / 0.45);
    if (st > 0.01 && last != null) {
      const v = last + rh * 1.1,
        SR = new Path2D();
      line(SR, [T(0.05, v), T(0.05 + 0.41 * st, v)], ok, 3);
      line(SR, [T(0.05, v + 0.012), T(0.05 + 0.41 * st, v + 0.012)], ok, 3);
      S_(c, SR, acc, lw * 1.4, ga);
      const [sx, sy] = T(0.26, v + 0.1),
        sr = rot - 0.25,
        sw = BW * 0.2,
        sh = BW * 0.055;
      c.save();
      c.translate(sx, sy);
      c.rotate(sr);
      c.globalAlpha = st * 0.9;
      if (ok(sx, sy, sw * 0.5)) {
        c.strokeStyle = acc;
        c.lineWidth = lw * 1.3;
        c.strokeRect(-sw / 2, -sh / 2, sw, sh);
        c.strokeRect(-sw / 2 + 2 * sc, -sh / 2 + 2 * sc, sw - 4 * sc, sh - 4 * sc);
        c.fillStyle = acc;
        c.font = `${Math.max(6, sh * 0.58)}px ${K.MONO}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('BANKRUPT', 0, sh * 0.04);
      }
      c.restore();
      c.globalAlpha = 1;
      c.textAlign = 'left';
      c.textBaseline = 'alphabetic';
    }
    S_(c, H, ink, lw * 0.5, 0.8 * ga);
    S_(c, Tn, ink, lw * 0.7, ga);
    S_(c, SC, ink2, lw * 0.9, ga);
    S_(c, P, ink, lw * 1.3, ga);
    // an apple core, Adam's excess, laid on the page
    const [ax, ay] = T(-0.25, 0.1 + 0.02 * Math.sin(p)),
      ar = BW * 0.075,
      AC = new Path2D(),
      core = [];
    for (let k = 0; k <= 40; k++) {
      const t = k / 40,
        v = -1 + 2 * t,
        wdt =
          (Math.abs(v) > 0.55 ? 1 : 0.35 + 0.65 * Math.pow(Math.abs(v) / 0.55, 2.5)) * Math.sqrt(1 - v * v * 0.85);
      core.push([ax + wdt * ar * 0.85, ay + v * ar * 1.2]);
    }
    for (let k = 40; k >= 0; k--) {
      const t = k / 40,
        v = -1 + 2 * t,
        wdt =
          (Math.abs(v) > 0.55 ? 1 : 0.35 + 0.65 * Math.pow(Math.abs(v) / 0.55, 2.5)) * Math.sqrt(1 - v * v * 0.85);
      core.push([ax - wdt * ar * 0.85, ay + v * ar * 1.2]);
    }
    c.globalAlpha = ga;
    knock(c, paper, core, ga);
    poly(AC, core, ok, 2);
    seg(AC, ax, ay - ar * 1.15, ax + ar * 0.25, ay - ar * 1.65, ok, 0, 2);
    ell(AC, ax + ar * 0.45, ay - ar * 1.45, ar * 0.25, ar * 0.1, ok, 0, TAU, -0.5);
    for (const s of [-1, 1]) ell(AC, ax + s * ar * 0.1, ay, ar * 0.06, ar * 0.12, ok);
    const ACH = new Path2D();
    hatch(
      ACH,
      ax - ar,
      ay - ar * 1.2,
      ax + ar,
      ay + ar * 1.2,
      Math.max(1.8, 2.2 * sc),
      PI / 4,
      ok,
      (x, y) => pip(core, x, y) && Math.abs(y - ay) > ar * 0.6,
    );
    S_(c, ACH, ink, lw * 0.5, ga);
    S_(c, AC, ink, lw * 1.2, ga);
    {
      const SK = new Path2D();
      ell(SK, ax, ay - ar * 1.1, ar * 0.62, ar * 0.14, ok, 0, TAU);
      ell(SK, ax, ay + ar * 1.1, ar * 0.62, ar * 0.14, ok, 0, TAU);
      S_(c, SK, acc, lw * 1.6, ga);
      for (const s of [-1, 1]) dot(c, ax + s * ar * 0.1, ay, ar * 0.07, ok, acc, ga);
    }
    // a ring of old house keys, and Bliss's thrift: a short stack of coins
    const [kx, ky] = T(-0.36, hb + 0.1),
      kr = BW * 0.045,
      KY = new Path2D();
    ell(KY, kx, ky, kr, kr, ok);
    for (let k = 0; k < 3; k++) {
      const an = 0.5 + k * 0.55 + Math.sin(p * 1.3 + k) * 0.08,
        L = BW * (0.13 + k * 0.02),
        ex = kx + Math.cos(an) * (kr + L),
        ey = ky + Math.sin(an) * (kr + L) * 0.6;
      const bx = kx + Math.cos(an) * (kr + BW * 0.025),
        by = ky + Math.sin(an) * (kr + BW * 0.025) * 0.6;
      ell(KY, bx, by, BW * 0.022, BW * 0.022, ok);
      seg(KY, bx + Math.cos(an) * BW * 0.022, by + Math.sin(an) * BW * 0.013, ex, ey, ok, 0, 3);
      const pa = an + PI / 2;
      seg(
        KY,
        ex - Math.cos(an) * BW * 0.025,
        ey - Math.sin(an) * BW * 0.015,
        ex - Math.cos(an) * BW * 0.025 + Math.cos(pa) * BW * 0.025,
        ey - Math.sin(an) * BW * 0.015 + Math.sin(pa) * BW * 0.025,
        ok,
        0,
        2,
      );
      seg(KY, ex, ey, ex + Math.cos(pa) * BW * 0.025, ey + Math.sin(pa) * BW * 0.025, ok, 0, 2);
    }
    S_(c, KY, ink, lw * 1.1, ga);
    const [cx2, cy2] = T(0.47, hb + 0.12),
      CS = new Path2D();
    for (let k = 0; k < 4; k++) {
      const y = cy2 - k * BW * 0.016;
      c.globalAlpha = ga;
      c.fillStyle = paper;
      c.beginPath();
      c.ellipse(cx2, y, BW * 0.04, BW * 0.014, 0, 0, TAU);
      c.fill();
      ell(CS, cx2, y, BW * 0.04, BW * 0.014, ok);
      ell(CS, cx2, y + BW * 0.008, BW * 0.04, BW * 0.014, ok, 0.2, PI - 0.2);
    }
    S_(c, CS, acc2, lw, ga);
    c.globalAlpha = 1;
  }

  /* ================= Tomorrow, and tomorrow ================= */
  // a walking man in profile, facing left (feet at 0, height 1): for the shadow and the player
  const WALK = [
    [-0.035, 0.835],
    [0.055, 0.835],
    [0.11, 0.78],
    [0.17, 0.6],
    [0.27, 0.36],
    [0.33, 0.2],
    [0.13, 0.25],
    [0.12, 0.21],
    [0.18, 0.03],
    [0.25, 0],
    [0.1, 0],
    [0.05, 0.19],
    [-0.01, 0.26],
    [-0.11, 0.06],
    [-0.13, 0],
    [-0.26, 0],
    [-0.25, 0.035],
    [-0.17, 0.08],
    [-0.07, 0.33],
    [-0.07, 0.5],
    [-0.13, 0.6],
    [-0.25, 0.66],
    [-0.26, 0.62],
    [-0.15, 0.55],
    [-0.09, 0.73],
  ];
  function candle(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i, ink, ink2, acc, acc2, paper } = O;
    if (a < 0.01) return;
    const d = p - i,
      lw = Math.max(0.5, 0.8 * sc),
      ga = sm(a * 1.5),
      U = Math.min(S * 1.3, w * 0.23),
      xc = w - Math.max(30, O.g * 0.6) - U * 0.62 + d * S * 0.04,
      by = cy + S * 1.12 - d * S * 0.1;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    // the castle wall: dressed stone courses, and the sill the candle stands on
    const WL = new Path2D(),
      x0 = Math.max(w * 0.42, xc - S * 3.2),
      wt = cy - S * 1.7,
      ch = S * 0.2;
    for (let y = by, r = 0; y > wt; y -= ch, r++) {
      seg(WL, x0, y, w - 16, y, ok, 0, 7);
      for (let x = x0 + (r % 2) * ch * 1.1 + R(r, 1600) * ch; x < w - 16; x += ch * 2.2)
        seg(WL, x, y, x, y - ch, ok, 0, 5);
    }
    S_(c, WL, ink2, lw * 0.6, 0.35 * ga);
    const SL = new Path2D();
    seg(SL, x0, by + U * 0.02, w - 16, by + U * 0.02, ok, 0, 6);
    seg(SL, x0, by + U * 0.1, w - 16, by + U * 0.1, ok, 0, 6);
    hatch(SL, x0, by + U * 0.02, w - 16, by + U * 0.1, Math.max(2.4, 3 * sc), PI / 2, ok);
    S_(c, SL, ink, lw * 0.8, ga);
    // the flame, blown over: out, out
    const blow = sm((a - 0.35) / 0.6),
      fl = Math.sin(p * 7.1) * 0.12 + Math.sin(p * 3.3) * 0.08 - blow * 0.9;
    const ct0 = by - U * 0.5 - U * 0.3;
    // a walking shadow thrown up the wall, long and thin, wavering with the flame
    const shH = S * 2.3 * sm(a * 1.1) * (1 + 0.04 * Math.sin(p * 5.3)),
      shx = xc - U * 0.95 - d * S * 0.3,
      shy = by,
      shear = 0.32 - fl * 0.1;
    if (shH > 4) {
      const sp = WALK.map(([u, v]) => [shx + (u + v * shear) * shH * 0.5, shy - v * shH]),
        hx = shx + (0 + 0.92 * shear) * shH * 0.5,
        hy = shy - 0.92 * shH,
        hr = ((shH * 0.072 * 0.42) / 0.42) * 0.55;
      const ins = (x, y) => pip(sp, x, y) || ((x - hx) / (shH * 0.036)) ** 2 + ((y - hy) / (shH * 0.045)) ** 2 < 1;
      const crown = [
        [hx - shH * 0.032, hy - shH * 0.035],
        [hx - shH * 0.032, hy - shH * 0.07],
        [hx - shH * 0.016, hy - shH * 0.05],
        [hx, hy - shH * 0.08],
        [hx + shH * 0.016, hy - shH * 0.05],
        [hx + shH * 0.032, hy - shH * 0.07],
        [hx + shH * 0.032, hy - shH * 0.035],
      ];
      const xs = sp.map((q) => q[0]),
        sx0 = Math.min(...xs) - 2,
        sx1 = Math.max(...xs, hx + shH * 0.04) + 2;
      const SHd = new Path2D();
      hatch(
        SHd,
        sx0,
        shy - shH,
        sx1,
        shy,
        Math.max(2, 2.5 * sc),
        PI / 4,
        ok,
        (x, y) => ins(x, y) || pip(crown, x, y),
      );
      hatch(
        SHd,
        sx0,
        shy - shH,
        sx1,
        shy,
        Math.max(3, 3.8 * sc),
        -PI / 4,
        ok,
        (x, y) => ins(x, y) || pip(crown, x, y),
      );
      S_(c, SHd, ink, lw * 0.6, 0.9 * ga);
    }
    // candlestick: dish, finger ring, turned stem, drip pan
    const P = new Path2D(),
      T = new Path2D(),
      H = new Path2D(),
      hs = Math.max(2.2, 2.7 * sc);
    const dr = U * 0.5,
      dry = U * 0.12;
    c.fillStyle = paper;
    c.beginPath();
    c.ellipse(xc, by, dr, dry, 0, 0, TAU);
    c.fill();
    ell(P, xc, by, dr, dry, ok);
    ell(T, xc, by, dr * 0.82, dry * 0.72, ok);
    ell(P, xc, by + dry * 0.35, dr * 1.01, dry * 1.1, ok, 0.1, PI - 0.1);
    ell(P, xc + dr * 1.08, by - dry * 0.1, dr * 0.17, dr * 0.13, ok);
    ell(T, xc + dr * 1.08, by - dry * 0.1, dr * 0.09, dr * 0.06, ok);
    const st = by - U * 0.5,
      prof = (t) =>
        U *
        (0.04 +
          0.035 * Math.exp(-(((t - 0.25) / 0.08) ** 2)) +
          0.05 * Math.exp(-(((t - 0.65) / 0.1) ** 2)) +
          0.03 * t),
      ys = (t) => by - (by - st) * t;
    knock(c, paper, [
      ...Array.from({ length: 21 }, (_, k) => [xc - prof(k / 20), ys(k / 20)]),
      ...Array.from({ length: 21 }, (_, k) => [xc + prof(1 - k / 20), ys(1 - k / 20)]),
    ]);
    trace(P, 30, (t) => [xc - prof(t), ys(t)], ok);
    trace(P, 30, (t) => [xc + prof(t), ys(t)], ok);
    for (let y = st; y < by - 2; y += hs) {
      const t = (by - y) / (by - st),
        r = prof(t);
      seg(H, xc + r * 0.35, y, xc + r, y, ok, 0, 4);
    }
    const pr = U * 0.24,
      pry = U * 0.06;
    c.fillStyle = paper;
    c.beginPath();
    c.ellipse(xc, st, pr, pry, 0, 0, TAU);
    c.fill();
    ell(P, xc, st, pr, pry, ok);
    ell(T, xc, st, pr * 0.62, pry * 0.6, ok);
    ell(P, xc, st + pry * 0.4, pr, pry, ok, 0.15, PI - 0.15);
    // a brief candle: burnt nearly to the socket, wax run down its side
    const cw = U * 0.1,
      chh = U * 0.22,
      ct = st - chh;
    c.fillStyle = paper;
    c.fillRect(xc - cw, ct, cw * 2, chh);
    line(
      P,
      [
        [xc - cw, st - pry * 0.3],
        [xc - cw, ct],
      ],
      ok,
      4,
    );
    line(
      P,
      [
        [xc + cw, st - pry * 0.3],
        [xc + cw, ct + cw * 0.3],
      ],
      ok,
      4,
    );
    trace(
      P,
      16,
      (t) => {
        const x = xc - cw + t * cw * 2;
        return [x, ct + Math.sin(t * PI) * cw * 0.25 + (t > 0.7 ? (t - 0.7) * cw * 1.6 : 0)];
      },
      ok,
    );
    for (let k = 0; k < 4; k++) {
      const x = xc - cw + cw * 2 * (0.15 + k * 0.24),
        L = (chh + pry * 2) * (0.35 + R(k, 1460) * 0.6) * sm(a * 1.3);
      trace(T, 10, (t) => [x + Math.sin(t * 5 + k) * cw * 0.08, ct + cw * 0.2 + L * t], ok);
      dot(c, x, ct + cw * 0.2 + L, 1.4 * sc, ok, ink, ga);
    }
    for (let y = ct + cw * 0.4; y < st - pry; y += hs) seg(H, xc + cw * 0.45, y, xc + cw, y, ok, 0, 4);
    S_(c, H, ink, lw * 0.55, 0.85 * ga);
    S_(c, T, ink, lw * 0.8, ga);
    S_(c, P, ink, lw * 1.3, ga);
    const wx = xc + cw * 0.1,
      wy = ct + cw * 0.05,
      fh = U * 0.36 * sm(a * 1.1) * (0.82 + 0.18 * Math.sin(p * 5.3)) * (1 - blow * 0.35);
    const W = new Path2D();
    line(
      W,
      [
        [wx, wy],
        [wx + fl * U * 0.04, wy - U * 0.05],
      ],
      ok,
      2,
    );
    S_(c, W, ink, lw * 1.4, ga);
    const fx = wx + fl * U * 0.05,
      fy = wy - U * 0.03,
      fp = (k) => {
        const P = new Path2D();
        trace(
          P,
          40,
          (t) => {
            const an = t * TAU,
              v = (1 - Math.cos(an)) / 2,
              r = Math.sin(an) * fh * k * 0.22 * Math.pow(1 - v, 0.45) * Math.sqrt(v + 0.02);
            return [fx + r + fl * fh * v * v * 1.1, fy - v * fh * k * (1 - blow * 0.3 * v)];
          },
          ok,
        );
        return P;
      };
    if (fh > 2) {
      S_(c, fp(1), acc, lw * 1.2, ga);
      S_(c, fp(0.55), acc2, lw, ga);
    }
    // smoke torn off the flame
    const SM = new Path2D(),
      sl = S * 1.1 * sm((a - 0.2) / 0.8);
    if (sl > 2) {
      const sx = fx + fl * fh * 1.1,
        sy = fy - fh * 0.9;
      trace(SM, 50, (t) => [sx - t * S * 0.5 * blow + Math.sin(t * 6 + p * 2.4) * S * 0.07 * t, sy - t * sl], ok);
      trace(
        SM,
        40,
        (t) => [
          sx - t * S * 0.6 * blow + Math.sin(t * 5 + p * 2 + 1.5) * S * 0.06 * t,
          sy - S * 0.08 - t * sl * 0.8,
        ],
        ok,
      );
      S_(c, SM, ink2, lw * 0.7, 0.55 * ga);
    }
    // the snuffer coming down: a cone on a long handle
    const sd = U * (0.16 + 0.7 * (1 - sm(a * 1.05))),
      snx = fx + fl * fh * 0.5,
      sny = fy - fh - sd,
      cr2 = U * 0.09,
      ch2 = U * 0.17;
    const cone = [
        [snx, sny - ch2],
        [snx + cr2, sny],
        [snx - cr2, sny],
      ],
      SN = new Path2D(),
      SH2 = new Path2D();
    knock(c, paper, cone, ga);
    poly(SN, cone, ok, 3);
    ell(SN, snx, sny, cr2, cr2 * 0.25, ok);
    hatch(SH2, snx, sny - ch2, snx + cr2, sny, Math.max(1.8, 2.2 * sc), PI / 2, ok, (x, y) => pip(cone, x, y));
    const hl = [
      [snx, sny - ch2],
      [snx + U * 0.25, sny - ch2 - U * 0.2],
      [snx + U * 1.1, sny - ch2 - U * 0.62],
    ];
    line(SN, hl, ok, 4);
    ell(SN, hl[2][0] + U * 0.06, hl[2][1] - U * 0.035, U * 0.06, U * 0.04, ok, 0, TAU, -0.5);
    S_(c, SH2, ink, lw * 0.5, ga);
    S_(c, SN, ink, lw * 1.2, ga);
  }
  function stage(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i, ink, ink2, acc, acc2, paper } = O;
    if (a < 0.01) return;
    const d = p - i,
      lw = Math.max(0.5, 0.75 * sc),
      ga = sm(a * 1.4),
      W = Math.min(S * 2.5, w * 0.46, h * 0.72),
      x1 = w - Math.max(20, O.g * 0.45),
      x0 = x1 - W,
      xm = (x0 + x1) / 2,
      fy = Math.min(h - W * 0.12 - 14, cy + S * 0.6 + W * 0.3) - d * S * 0.1,
      dp = W * 0.2,
      by = fy - dp,
      bw = W * 0.36;
    c.save();
    const ry = h + 4 - (h + 4 - (by - W * 0.75)) * sm(a * 1.35);
    c.beginPath();
    c.rect(0, ry, w, h);
    c.clip();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const B = new Path2D(),
      M = new Path2D(),
      T = new Path2D(),
      F = new Path2D(),
      hs = Math.max(2, 2.6 * sc);
    const bx0 = xm - bw,
      bx1 = xm + bw,
      th = W * 0.32,
      tt = by - th;
    // tiring house: back wall with its two doors, the gallery above
    knock(c, paper, [
      [bx0 - W * 0.06, by],
      [bx0 - W * 0.06, tt - W * 0.16],
      [bx1 + W * 0.06, tt - W * 0.16],
      [bx1 + W * 0.06, by],
    ]);
    poly(
      B,
      [
        [bx0 - W * 0.06, by],
        [bx0 - W * 0.06, tt],
        [bx1 + W * 0.06, tt],
        [bx1 + W * 0.06, by],
      ],
      ok,
    );
    for (const s of [-1, 1]) {
      const dx = xm + s * bw * 0.62,
        dw = bw * 0.13,
        dh = th * 0.62;
      line(
        M,
        [
          [dx - dw, by],
          [dx - dw, by - dh],
          [dx + dw, by - dh],
          [dx + dw, by],
        ],
        ok,
        4,
      );
      ell(M, dx, by - dh, dw, dw * 0.6, ok, PI, TAU);
      hatch(F, dx - dw, by - dh, dx + dw, by, hs, PI / 2, ok);
    }
    const cuw = bw * 0.28;
    poly(
      T,
      [
        [xm - cuw, by],
        [xm - cuw, by - th * 0.62],
        [xm + cuw, by - th * 0.62],
        [xm + cuw, by],
      ],
      ok,
      4,
    );
    for (let k = 1; k < 8; k++) {
      const x = xm - cuw + (k * cuw * 2) / 8;
      trace(T, 12, (t) => [x + Math.sin(t * PI * 2 + k) * 1.5 * sc, by - th * 0.62 + t * th * 0.62], ok);
    }
    const gb = tt + th * 0.22;
    seg(M, bx0 - W * 0.06, gb, bx1 + W * 0.06, gb, ok, 0, 5);
    for (let k = 0; k < 9; k++) {
      const x = bx0 - W * 0.06 + ((k + 0.5) * (bw * 2 + W * 0.12)) / 9,
        aw = (bw * 2 + W * 0.12) / 22;
      ell(T, x, tt + th * 0.2, aw, aw * 1.4, ok, PI, TAU);
      seg(T, x - aw, tt + th * 0.2, x - aw, tt + th * 0.04, ok, 0, 4);
    }
    for (let x = bx0 - W * 0.05; x < bx1 + W * 0.06; x += W / 50) seg(T, x, gb, x, gb - th * 0.08, ok, 0, 3);
    // the platform thrust into the yard: boards, trap, the hatched front
    const plat = [
      [x0 + W * 0.06, fy],
      [x1 - W * 0.06, fy],
      [bx1 + W * 0.06, by],
      [bx0 - W * 0.06, by],
    ];
    knock(c, paper, plat);
    poly(B, plat, ok);
    for (let k = 1; k < 12; k++) {
      const t = k / 12;
      seg(T, bx0 - W * 0.06 + (bw * 2 + W * 0.12) * t, by, x0 + W * 0.06 + W * 0.88 * t, fy, ok, 0, 5);
    }
    const tr = [
      [xm - W * 0.05, fy - dp * 0.42],
      [xm + W * 0.05, fy - dp * 0.42],
      [xm + W * 0.045, fy - dp * 0.62],
      [xm - W * 0.045, fy - dp * 0.62],
    ];
    poly(M, tr, ok, 3);
    const fh = S * 0.24,
      fr = [
        [x0 + W * 0.06, fy],
        [x1 - W * 0.06, fy],
        [x1 - W * 0.06, fy + fh],
        [x0 + W * 0.06, fy + fh],
      ];
    knock(c, paper, fr);
    poly(B, fr, ok);
    for (let x = x0 + W * 0.08; x < x1 - W * 0.07; x += W / 34) {
      seg(T, x, fy + fh * 0.15, x, fy + fh * 0.9, ok, 0, 4);
    }
    seg(T, x0 + W * 0.06, fy + fh * 0.12, x1 - W * 0.06, fy + fh * 0.12, ok, 0, 5);
    // two pillars carrying the heavens
    const hy = tt - W * 0.03,
      hv = [
        [x0 + W * 0.02, hy],
        [x1 - W * 0.02, hy],
        [bx1 + W * 0.1, hy - W * 0.12],
        [bx0 - W * 0.1, hy - W * 0.12],
      ];
    for (const s of [-1, 1]) {
      const px = xm + s * W * 0.3,
        py = fy - dp * 0.3,
        pw = W * 0.022;
      knock(c, paper, [
        [px - pw, py],
        [px - pw, hy],
        [px + pw, hy],
        [px + pw, py],
      ]);
      line(
        B,
        [
          [px - pw, py],
          [px - pw, hy],
        ],
        ok,
        4,
      );
      line(
        B,
        [
          [px + pw, py],
          [px + pw, hy],
        ],
        ok,
        4,
      );
      for (const yy of [py, py - W * 0.03, hy + W * 0.03, hy])
        seg(M, px - pw * 1.6, yy, px + pw * 1.6, yy, ok, 0, 3);
      for (let k = 0; k < 3; k++)
        trace(T, 30, (t) => [px - pw * 0.4 + k * pw * 0.4, py - W * 0.03 - (py - hy - W * 0.06) * t], ok);
      hatch(F, px + pw * 0.3, hy, px + pw, py, hs * 0.8, PI / 2, ok);
    }
    knock(c, paper, hv);
    poly(B, hv, ok);
    seg(M, x0 + W * 0.02, hy + W * 0.025, x1 - W * 0.02, hy + W * 0.025, ok, 0, 5);
    knock(c, paper, [
      [x0 + W * 0.02, hy],
      [x1 - W * 0.02, hy],
      [x1 - W * 0.02, hy + W * 0.025],
      [x0 + W * 0.02, hy + W * 0.025],
    ]);
    poly(
      B,
      [
        [x0 + W * 0.02, hy],
        [x1 - W * 0.02, hy],
        [x1 - W * 0.02, hy + W * 0.025],
        [x0 + W * 0.02, hy + W * 0.025],
      ],
      ok,
    );
    for (let k = 1; k < 9; k++) {
      const f = k / 9,
        y = hy - W * 0.12 * f,
        xa = hv[0][0] + (hv[3][0] - hv[0][0]) * f,
        xb = hv[1][0] + (hv[2][0] - hv[1][0]) * f;
      seg(T, xa, y, xb, y, ok, 0, 5);
    }
    // the hut on top, and the flag that flies on playing days
    const hx0 = xm - W * 0.08,
      hx1 = xm + W * 0.08,
      ht = hy - W * 0.12,
      hu = [
        [hx0, ht],
        [hx0, ht - W * 0.07],
        [xm, ht - W * 0.12],
        [hx1, ht - W * 0.07],
        [hx1, ht],
      ];
    knock(c, paper, hu);
    poly(M, hu, ok, 3);
    const fpx = xm,
      fpy = ht - W * 0.12,
      fl = W * 0.13;
    seg(M, fpx, fpy, fpx, fpy - fl, ok, 0, 4);
    const FG = new Path2D(),
      fw = W * 0.09;
    trace(FG, 16, (t) => [fpx + fw * t, fpy - fl + Math.sin(t * 4 + p * 3) * 2 * sc * t], ok);
    trace(
      FG,
      16,
      (t) => [fpx + fw * t, fpy - fl + W * 0.045 + Math.sin(t * 4 + p * 3 + 0.6) * 2 * sc * t - W * 0.02 * t],
      ok,
    );
    seg(
      FG,
      fpx + fw,
      fpy - fl + Math.sin(4 + p * 3) * 2 * sc,
      fpx + fw,
      fpy - fl + W * 0.025 + Math.sin(4.6 + p * 3) * 2 * sc,
      ok,
      0,
      2,
    );
    S_(c, F, ink, lw * 0.5, 0.8);
    S_(c, T, ink, lw * 0.7, 1);
    S_(c, M, ink, lw * 1.05, 1);
    S_(c, B, ink, lw * 1.5, 1);
    S_(c, FG, acc, lw * 1.3, ga);
    // the poor player, crowned, mid-strut, one arm flung up
    const ph = W * 0.28 * sm(a * 1.2),
      px = xm + W * 0.13 + Math.sin(p * 1.4) * W * 0.05,
      pyy = fy - dp * 0.2;
    if (ph > 4) {
      const sw = Math.sin(p * 5) * 0.05,
        PL = new Path2D();
      const cl2 = [
        [px - ph * 0.06, pyy - ph * 0.8],
        [px + ph * 0.08, pyy - ph * 0.8],
        [px + ph * 0.3, pyy - ph * 0.1],
        [px + ph * 0.05, pyy - ph * 0.22],
        [px - ph * 0.02, pyy - ph * 0.5],
      ];
      knock(c, paper, cl2, ga);
      poly(PL, cl2, ok, 3);
      for (let k = 1; k < 4; k++)
        trace(PL, 10, (t) => [px + ph * (0.02 + k * 0.05) + t * ph * 0.08 * k, pyy - ph * (0.78 - t * 0.6)], ok);
      S_(c, PL, acc, lw * 1.2, ga);
      const F2 = figure(
          c,
          O,
          px,
          pyy,
          ph,
          0,
          [
            [
              [-0.16, 0.98],
              [-0.12, 1.2],
            ],
            [
              [0.14, 0.66],
              [0.24, 0.55],
            ],
          ],
          [-0.17 - sw, 0.14 + sw],
          acc,
          lw * 1.5,
          ga,
        ),
        [hx, hy2] = F2.hd,
        CR = new Path2D();
      line(
        CR,
        [
          [hx - ph * 0.07, hy2 - ph * 0.06],
          [hx - ph * 0.08, hy2 - ph * 0.15],
          [hx - ph * 0.03, hy2 - ph * 0.1],
          [hx, hy2 - ph * 0.17],
          [hx + ph * 0.03, hy2 - ph * 0.1],
          [hx + ph * 0.08, hy2 - ph * 0.15],
          [hx + ph * 0.07, hy2 - ph * 0.06],
        ],
        ok,
        2,
      );
      S_(c, CR, acc, lw * 1.3, ga);
      // fret: jagged marks of sound and fury about his raised hand
      const [ahx, ahy] = F2.T(-0.12, 1.2),
        SF = new Path2D();
      for (let k = 0; k < 5; k++) {
        const an = -PI * 0.95 + k * 0.32,
          r0 = ph * 0.12,
          r1 = ph * 0.26;
        const zz = [];
        for (let m = 0; m <= 4; m++) {
          const r = r0 + ((r1 - r0) * m) / 4;
          zz.push([
            ahx + Math.cos(an + (m % 2 ? 0.08 : -0.08)) * r,
            ahy + Math.sin(an + (m % 2 ? 0.08 : -0.08)) * r,
          ]);
        }
        line(SF, zz, ok, 2);
      }
      S_(c, SF, ink2, lw * 0.9, 0.8 * ga * sm((a - 0.4) / 0.5));
    }
    // his hour: an hourglass at the stage's edge
    const gx = x1 - W * 0.15,
      gyy = fy - dp * 0.06,
      gh = W * 0.1,
      gw2 = gh * 0.36,
      HG = new Path2D(),
      SD = new Path2D(),
      run = cl(0.75 - 0.5 * sm(a) + d * 0.1, 0.15, 0.9);
    const prf = (v) => gw2 * (0.08 + 0.9 * Math.pow(Math.abs(v), 0.8));
    knock(
      c,
      paper,
      [
        [gx - gw2, gyy],
        [gx + gw2, gyy],
        [gx + gw2, gyy - gh],
        [gx - gw2, gyy - gh],
      ],
      ga,
    );
    for (const s of [-1, 1])
      trace(
        HG,
        20,
        (t) => {
          const v = -1 + 2 * t;
          return [gx + s * prf(v), gyy - gh / 2 + v * gh * 0.45];
        },
        ok,
      );
    seg(HG, gx - gw2 * 1.15, gyy, gx + gw2 * 1.15, gyy, ok, 0, 3);
    seg(HG, gx - gw2 * 1.15, gyy - gh, gx + gw2 * 1.15, gyy - gh, ok, 0, 3);
    for (const s of [-1, 1]) seg(HG, gx + s * gw2 * 1.05, gyy, gx + s * gw2 * 1.05, gyy - gh, ok, 0, 3);
    for (let v = -0.92 + run * 0.9; v < -0.08; v += 0.09) {
      const r = prf(v) * 0.85;
      seg(SD, gx - r, gyy - gh / 2 + v * gh * 0.45, gx + r, gyy - gh / 2 + v * gh * 0.45, ok, 0, 3);
    }
    for (let v = 0.9; v > 0.9 - (1 - run) * 0.85; v -= 0.09) {
      const r = Math.min(prf(v) * 0.85, (v - (0.9 - (1 - run) * 0.85)) * gw2 * 1.6 + 1);
      seg(SD, gx - r, gyy - gh / 2 + v * gh * 0.45, gx + r, gyy - gh / 2 + v * gh * 0.45, ok, 0, 3);
    }
    seg(SD, gx, gyy - gh / 2, gx, gyy - gh * 0.08, ok, 0, 2);
    S_(c, SD, acc2, lw, ga);
    S_(c, HG, ink, lw * 1.1, ga);
    c.restore();
  }
  function road(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i, ink, ink2, acc, acc2, paper } = O;
    if (a < 0.01) return;
    const d = p - i,
      lw = Math.max(0.5, 0.75 * sc),
      ga = sm(a * 1.4),
      xr = w - Math.max(18, O.g * 0.4),
      hy = cy - S * 0.55 - d * S * 0.1,
      vx = xr - Math.min(S * 1.3, w * 0.22),
      yb = Math.min(h - 14, cy + S * 1.6);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const B = new Path2D(),
      T = new Path2D(),
      F = new Path2D();
    // the horizon: Dunsinane on its hill, Birnam Wood edging toward it
    const HZ = new Path2D();
    seg(HZ, Math.max(w * 0.42, vx - S * 3), hy, xr, hy, ok, 0, 6);
    trace(
      HZ,
      30,
      (t) => {
        const x = vx + S * 0.15 + t * S * 0.75;
        return [x, hy - Math.sin(t * PI) * S * 0.18];
      },
      ok,
    );
    const kx = vx + S * 0.52,
      ky = hy - S * 0.17,
      kw = S * 0.16,
      kh = S * 0.14,
      keep = [
        [kx - kw, ky],
        [kx - kw, ky - kh],
        [kx - kw * 0.6, ky - kh],
        [kx - kw * 0.6, ky - kh * 1.5],
        [kx - kw * 0.2, ky - kh * 1.5],
        [kx - kw * 0.2, ky - kh],
        [kx + kw * 0.2, ky - kh],
        [kx + kw * 0.2, ky - kh * 1.3],
        [kx + kw * 0.6, ky - kh * 1.3],
        [kx + kw * 0.6, ky - kh],
        [kx + kw, ky - kh],
        [kx + kw, ky],
      ];
    knock(c, paper, keep, ga);
    poly(HZ, keep, ok, 3);
    for (let k = 0; k < 5; k++) {
      const x = kx - kw + k * kw * 0.5;
      seg(HZ, x, ky - kh, x, ky - kh - kh * 0.12, ok, 0, 2);
    }
    const wood = sm(a * 1.1) * S * 0.5 + d * S * 0.2;
    for (let k = 0; k < 9; k++) {
      const tx = vx - S * 1.9 + k * S * 0.17 + wood,
        th = S * (0.12 + R(k, 1700) * 0.08);
      if (tx > vx - S * 0.35) continue;
      trace(
        HZ,
        14,
        (t) => {
          const an = t * TAU;
          return [tx + Math.cos(an) * th * 0.45, hy - th * 0.7 + Math.sin(an) * th * 0.55];
        },
        ok,
      );
      seg(HZ, tx, hy, tx, hy - th * 0.2, ok, 0, 3);
    }
    S_(c, HZ, ink, lw * 0.9, ga);
    // the road: wide at our feet, narrowing day by day to the last
    const L0 = Math.max(w * 0.45, vx - S * 2.2),
      R0 = xr,
      road = (t) => [L0 + (vx - L0) * t, R0 + (vx - R0) * t];
    const Y = (z) => hy + (yb - hy) / z,
      zt = (z) => 1 - 1 / z;
    for (const s of [0, 1])
      trace(
        B,
        40,
        (t) => {
          const z = 1 + t * t * 30,
            f = zt(z);
          const [l, r] = road(f);
          return [s ? r : l, Y(z)];
        },
        ok,
      );
    for (let k = 0; k < 40; k++) {
      const z = 1 + R(k, 1701) * 14,
        f = zt(z),
        [l, r] = road(f),
        x = l + (r - l) * R(k, 1702),
        y = Y(z),
        ln = (S * 0.14) / z;
      seg(F, x, y, x + ln, y, ok, 0, 3);
    }
    for (const q of [0.3, 0.38, 0.62, 0.7])
      trace(
        F,
        40,
        (t) => {
          const z = 1 + t * t * 22,
            f = zt(z),
            [l, r] = road(f);
          return [l + (r - l) * q, Y(z)];
        },
        ok,
      );
    // milestones: tomorrow, and tomorrow, and tomorrow, each smaller, each closer
    const n = Math.ceil(9 * sm(a * 1.2));
    for (let k = 0; k < n; k++) {
      const z = 1.15 + k * 1.05,
        f = zt(z),
        [l, r] = road(f),
        y = Y(z),
        x = r + (S * 0.12) / z,
        sh = (S * 0.42) / z,
        sw = sh * 0.32,
        ms = [
          [x - sw, y],
          [x - sw, y - sh * 0.75],
          [x, y - sh],
          [x + sw, y - sh * 0.75],
          [x + sw, y],
        ];
      knock(c, paper, ms, ga);
      line(
        T,
        [
          [x - sw, y],
          [x - sw, y - sh * 0.72],
        ],
        ok,
        2,
      );
      ell(T, x, y - sh * 0.72, sw, sh * 0.28, ok, PI, TAU);
      line(
        T,
        [
          [x + sw, y - sh * 0.72],
          [x + sw, y],
        ],
        ok,
        2,
      );
      for (let m = 0; m < Math.min(k + 1, 5); m++) {
        const mx = x - sw * 0.6 + m * sw * 0.3;
        seg(T, mx, y - sh * 0.6, mx, y - sh * 0.3, ok, 0, 2);
      }
      if (sh > 14)
        hatch(F, x + sw * 0.5, y - sh * 0.8, x + sw, y, Math.max(1.6, 2 * sc), PI / 2, ok, (xx, yy) =>
          pip(ms, xx, yy),
        );
    }
    // the grave at the end of the way, and its dust
    const gz = 16,
      [gl, gr] = road(zt(gz)),
      gyy = Y(gz),
      gxx = (gl + gr) / 2,
      gs = S * 0.62,
      G = new Path2D();
    ell(G, gxx, gyy, gs * 0.32, gs * 0.1, ok, PI, TAU);
    const hs2 = [
      [gxx - gs * 0.08, gyy - gs * 0.05],
      [gxx - gs * 0.08, gyy - gs * 0.25],
      [gxx, gyy - gs * 0.32],
      [gxx + gs * 0.08, gyy - gs * 0.25],
      [gxx + gs * 0.08, gyy - gs * 0.05],
    ];
    knock(c, paper, hs2, ga);
    poly(G, hs2, ok, 2);
    seg(G, gxx - gs * 0.04, gyy - gs * 0.22, gxx + gs * 0.04, gyy - gs * 0.22, ok, 0, 2);
    seg(G, gxx, gyy - gs * 0.27, gxx, gyy - gs * 0.15, ok, 0, 2);
    S_(c, G, ink, lw * 1.1, ga);
    for (let k = 0; k < 50; k++) {
      const z = 6 + R(k, 1710) * 20,
        f = zt(z),
        [l, r] = road(f),
        x = l + (r - l) * R(k, 1711) + Math.sin(p * 0.9 + k) * S * 0.03,
        y = Y(z) - R(k, 1712) * S * 0.25 - ((p * 0.2 + R(k, 1713)) % 1) * S * 0.08;
      dot(c, x, y, (0.5 + R(k, 1714)) * sc, ok, ink2, 0.5 * ga);
    }
    // yesterdays light the fools along it: lantern-bearers and capered fools walking on
    const walk = (p * 0.35) % 1;
    for (let k = 0; k < 6; k++) {
      const z = 1.25 + ((k * 1.3 + walk * 1.3) % 7.8) * 1.1,
        f = zt(z),
        [l, r] = road(f),
        y = Y(z),
        x = l + (r - l) * (0.5 + (k % 2) * 0.16),
        fh = (S * 0.85) / z;
      if (fh < 5) continue;
      const fool = k % 2 == 1,
        sw = Math.sin(p * 6 + k) * 0.08;
      const Fg = figure(
        c,
        O,
        x,
        y,
        fh,
        0,
        fool
          ? [
              [
                [-0.12, 0.62],
                [-0.2, 0.48],
              ],
              [
                [0.12, 0.62],
                [0.2, 0.5],
              ],
            ]
          : [
              [
                [-0.1, 0.62],
                [-0.18, 0.72],
              ],
              [
                [0.12, 0.62],
                [0.18, 0.48],
              ],
            ],
        [-0.12 - sw, 0.12 + sw],
        ink,
        lw * 1.1,
        ga,
      );
      const [hx, hy2] = Fg.hd;
      if (fool) {
        const FC = new Path2D();
        line(
          FC,
          [
            [hx - fh * 0.08, hy2 - fh * 0.02],
            [hx - fh * 0.16, hy2 - fh * 0.12],
            [hx, hy2 - fh * 0.08],
            [hx + fh * 0.16, hy2 - fh * 0.12],
            [hx + fh * 0.08, hy2 - fh * 0.02],
          ],
          ok,
          2,
        );
        S_(c, FC, ink, lw, ga);
        dot(c, hx - fh * 0.16, hy2 - fh * 0.12, fh * 0.025, ok, ink, ga);
        dot(c, hx + fh * 0.16, hy2 - fh * 0.12, fh * 0.025, ok, ink, ga);
      } else {
        const [lx, ly] = Fg.T(-0.18, 0.72),
          LN = new Path2D();
        seg(LN, lx, ly, lx, ly - fh * 0.12, ok, 0, 2);
        S_(c, LN, ink, lw, ga);
        c.globalAlpha = 0.18 * ga;
        c.fillStyle = acc;
        c.beginPath();
        c.arc(lx, ly - fh * 0.17, fh * 0.16, 0, TAU);
        c.fill();
        c.globalAlpha = 1;
        dot(c, lx, ly - fh * 0.17, Math.max(1.4, fh * 0.05), ok, acc, ga);
      }
    }
    S_(c, F, ink2, lw * 0.6, 0.7 * ga);
    S_(c, T, ink, lw * 0.9, ga);
    S_(c, B, ink, lw * 1.4, ga);
  }

  K.register('mypower', { id: 'fell', label: 'Only Me Fell', draw: fell });
  K.register('mypower', { id: 'world', label: 'Against the World', draw: world });
  K.register('silence', { id: 'faceless', label: 'No Face', draw: faceless });
  K.register('silence', { id: 'ransom', label: 'Ransom in a Voice', draw: ransom });
  K.register('paradise', { id: 'mansion', label: 'Old Mansion', draw: mansion });
  K.register('paradise', { id: 'ledger', label: "Bliss's Ledger", draw: ledger });
  K.register('macbeth', { id: 'candle', label: 'Brief Candle', draw: candle });
  K.register('macbeth', { id: 'stage', label: 'Poor Player', draw: stage });
  K.register('macbeth', { id: 'road', label: 'Dusty Death', draw: road });
})();
