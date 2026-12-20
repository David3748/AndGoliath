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

  K.register('mypower', { id: 'fell', label: 'Only Me Fell', draw: fell });

  K.register('silence', { id: 'faceless', label: 'No Face', draw: faceless });

  K.register('paradise', { id: 'mansion', label: 'Old Mansion', draw: mansion });

  K.register('macbeth', { id: 'candle', label: 'Brief Candle', draw: candle });

})();
