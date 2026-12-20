import * as K from '../pen.js';

/* worm: alternatives to the default 'swarm'.
   'bay'   — Brockton Bay from the Boardwalk: the Docks' cranes, the domed Protectorate platform out in the bay, and Leviathan wading in under a towering wave, its water-echo trailing behind it.
   'range' — Taylor's three-block range over an engraved plan of the Docks, the Boardwalk and the Trainyard: black-widow silk across the plate and the swarm gathering into a standing bug decoy. */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K,
    MONO = K.MONO;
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
  const label = (c, O, txt, x, y, fs, al) => {
    if (!O.ok(x, y, fs * txt.length * 0.4)) return;
    c.font = `${fs}px ${MONO}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if ('letterSpacing' in c) c.letterSpacing = `${fs * 0.22}px`;
    c.globalAlpha = al;
    c.fillStyle = O.ink2;
    c.fillText(txt, x, y);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    c.textAlign = 'left';
  };

  /* ================= Leviathan at Brockton Bay ================= */
  // the wader, facing left, waist-deep; unit height, y up. Body, near arm, far arm, tail.
  const LEV = [
    [
      [
        [-0.22, 0],
        [-0.25, 0.3],
        [-0.31, 0.52],
        [-0.4, 0.65],
        [-0.56, 0.69],
        [-0.74, 0.73],
        [-0.79, 0.77],
        [-0.66, 0.82],
        [-0.5, 0.87],
        [-0.36, 0.92],
        [-0.16, 1],
        [0.06, 0.95],
        [0.2, 0.74],
        [0.26, 0.4],
        [0.27, 0],
      ],
      1,
    ],
    [
      [
        [-0.26, 0.76],
        [-0.42, 0.57],
        [-0.6, 0.43],
        [-0.73, 0.39],
        [-0.9, 0.31],
        [-0.79, 0.37],
        [-0.93, 0.37],
        [-0.79, 0.41],
        [-0.88, 0.46],
        [-0.73, 0.45],
        [-0.6, 0.51],
        [-0.45, 0.65],
        [-0.31, 0.84],
      ],
      0,
    ],
    [
      [
        [-0.06, 0.92],
        [0.06, 1.12],
        [0.02, 1.3],
        [-0.06, 1.42],
        [0.01, 1.37],
        [-0.03, 1.49],
        [0.05, 1.4],
        [0.06, 1.52],
        [0.1, 1.38],
        [0.15, 1.12],
        [0.12, 0.86],
      ],
      0,
    ],
    [
      [
        [0.42, 0],
        [0.52, 0.3],
        [0.7, 0.5],
        [0.92, 0.52],
        [1.08, 0.4],
        [1.15, 0.25],
        [1.08, 0.31],
        [0.94, 0.42],
        [0.74, 0.4],
        [0.58, 0.24],
        [0.55, 0],
      ],
      1,
    ],
  ];
  const SPINE = [
    [-0.42, 0.9],
    [-0.3, 0.95],
    [-0.18, 1],
    [-0.06, 0.99],
    [0.06, 0.95],
    [0.15, 0.84],
    [0.21, 0.7],
  ];
  const shape = (c, pts, smo) => {
    if (smo) return smooth(c, pts);
    pts.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    c.closePath();
  };
  const smooth = (c, pts) => {
    const n = pts.length;
    c.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
    for (let k = 0; k < n; k++) {
      const A = pts[k],
        B = pts[(k + 1) % n];
      c.quadraticCurveTo(A[0], A[1], (A[0] + B[0]) / 2, (A[1] + B[1]) / 2);
    }
    c.closePath();
  };
  function bay(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i } = O;
    if (a < 0.01) return;
    const ink = O.ink,
      acc = O.acc,
      paper = O.paper,
      lw = Math.max(0.5, 0.7 * sc),
      d = p - i,
      ga = sm(a * 2);
    const xa = Math.max(w * 0.28, O.x0 + S * 0.3),
      xb = w - 16,
      W = xb - xa,
      hz = cy + S * 0.36;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    /* the bay: broken engraved ripples, closer together toward the horizon */
    {
      const P = new Path2D(),
        yb = Math.min(h - 18, cy + S * 1.15);
      L(P, xa - S * 0.3, hz, xb, hz, ok, 6);
      for (let k = 1; k < 22; k++) {
        const t = k / 22,
          y = hz + (yb - hz) * t * t,
          n = Math.round(4 + t * 10);
        for (let j = 0; j < n; j++) {
          const x0 = xa - S * 0.3 + ((W + S * 0.3) * (j + R(k * 31 + j, 901) * 0.5)) / n,
            len = (W / n) * (0.25 + 0.45 * R(k * 31 + j, 902)),
            dx = (-d * S * 0.2 * (1 - t)) % (W / n);
          L(P, x0 + dx, y, x0 + dx + len, y, ok, 8);
        }
      }
      c.globalAlpha = ga * 0.45;
      c.lineWidth = lw * 0.55;
      c.stroke(P);
    }
    /* the Docks on the left at the waterline: gantry cranes and sawtooth sheds */
    {
      const P = new Path2D(),
        sh = S * 0.32,
        x0 = xa + W * 0.02,
        up = sm(a * 1.6);
      for (let k = 0; k < 4; k++) {
        const x = x0 + k * W * 0.075,
          hh = sh * (0.6 + 0.3 * R(k, 911)) * up;
        if (hh < 2) continue;
        L(P, x, hz, x, hz - hh, ok, 5);
        L(P, x + sh * 0.18, hz, x + sh * 0.18, hz - hh, ok, 5);
        for (let m = 1; m < 4; m++) L(P, x, hz - (hh * m) / 4, x + sh * 0.18, hz - (hh * (m + 1)) / 4, ok, 4);
        const bl = sh * (0.7 + 0.3 * R(k, 912));
        L(P, x - sh * 0.05, hz - hh, x + bl, hz - hh - bl * 0.45, ok, 5);
        L(P, x + sh * 0.18, hz - hh * 0.75, x + bl, hz - hh - bl * 0.45, ok, 5);
        L(P, x + bl * 0.85, hz - hh - bl * 0.38, x + bl * 0.85, hz - hh * 0.55, ok, 4);
      }
      const sx = x0 + W * 0.02,
        sw = W * 0.24;
      for (let k = 0; k < 6; k++) {
        const xx = sx + (k * sw) / 6,
          y = hz - sh * 0.18 * up;
        L(P, xx, y, xx + sw / 12, y - sh * 0.12 * up, ok, 4);
        L(P, xx + sw / 12, y - sh * 0.12 * up, xx + sw / 12, y, ok, 4);
      }
      L(P, sx, hz - sh * 0.18 * up, sx + sw, hz - sh * 0.18 * up, ok, 5);
      L(P, sx, hz, sx, hz - sh * 0.18 * up, ok, 4);
      L(P, sx + sw, hz, sx + sw, hz - sh * 0.18 * up, ok, 4);
      c.globalAlpha = ga * 0.75;
      c.lineWidth = lw * 0.7;
      c.stroke(P);
    }
    /* the domed platform out in the bay */
    {
      const P = new Path2D(),
        D = new Path2D(),
        rx = xa + W * 0.4,
        rs = S * 0.42,
        up = sm(a * 1.7 - 0.2),
        dk = hz - rs * 0.32 * up;
      for (const f of [-0.45, -0.15, 0.15, 0.45]) L(P, rx + f * rs, hz + rs * 0.05, rx + f * rs * 0.9, dk, ok, 4);
      L(P, rx - rs * 0.55, dk, rx + rs * 0.55, dk, ok, 4);
      L(P, rx - rs * 0.55, dk - rs * 0.04, rx + rs * 0.55, dk - rs * 0.04, ok, 4);
      for (let k = 0; k < 3; k++) {
        const bx = rx - rs * 0.4 + k * rs * 0.3,
          bh = rs * (0.1 + 0.08 * R(k, 921));
        poly(
          P,
          [
            [bx, dk - rs * 0.04],
            [bx + rs * 0.18, dk - rs * 0.04],
            [bx + rs * 0.18, dk - rs * 0.04 - bh],
            [bx, dk - rs * 0.04 - bh],
          ],
          ok,
          0,
          4,
        );
      }
      const dr = rs * 0.62 * up;
      let pen = 0;
      for (let k = 0; k <= 40; k++) {
        const an = PI + (k / 40) * PI,
          x = rx + Math.cos(an) * dr,
          y = dk - rs * 0.04 + Math.sin(an) * dr * 0.75;
        if (k % 4 < 3 && ok(x, y)) {
          pen ? D.lineTo(x, y) : D.moveTo(x, y);
          pen = 1;
        } else pen = 0;
      }
      c.globalAlpha = ga * 0.85;
      c.lineWidth = lw * 0.7;
      c.stroke(P);
      c.strokeStyle = acc;
      c.globalAlpha = ga * 0.9;
      c.stroke(D);
      c.strokeStyle = ink;
    }
    /* the wave: one wall of water rising behind, its lip curling toward the city */
    const wv = sm(a * 1.7 - 0.15),
      xc = xb - W * 0.12,
      Hw = Math.min(S * 1.7, hz - 30) * wv,
      xw0 = xc - W * 0.42;
    if (Hw > 6) {
      const bz = (P0, P1, P2, P3, t) => {
        const u = 1 - t;
        return [
          u * u * u * P0[0] + 3 * u * u * t * P1[0] + 3 * u * t * t * P2[0] + t * t * t * P3[0],
          u * u * u * P0[1] + 3 * u * u * t * P1[1] + 3 * u * t * t * P2[1] + t * t * t * P3[1],
        ];
      };
      const A0 = [xw0, hz],
        A1 = [xw0 + W * 0.24, hz],
        A2 = [xc - W * 0.06, hz - Hw * 0.45],
        A3 = [xc - W * 0.03, hz - Hw * 0.92],
        B1 = [xc - W * 0.01, hz - Hw * 1.06],
        B2 = [xc - W * 0.15, hz - Hw * 1.08],
        B3 = [xc - W * 0.17, hz - Hw * 0.78],
        C1 = [xc - W * 0.13, hz - Hw * 0.9],
        C2 = [xc - W * 0.09, hz - Hw * 0.86],
        C3 = [xc - W * 0.075, hz - Hw * 0.8];
      const face = (t) => bz(A0, A1, A2, A3, t),
        lip = (t) => bz(A3, B1, B2, B3, t),
        cur = (t) => bz(B3, C1, C2, C3, t),
        back = (t) => [A3[0] + (xb + S * 0.3 - A3[0]) * t, A3[1] + (hz - A3[1]) * Math.pow(t, 0.7)];
      const out = [];
      for (let k = 0; k <= 40; k++) out.push(face(k / 40));
      for (let k = 0; k <= 30; k++) out.push(back(k / 30));
      out.push([xb + S * 0.3, hz]);
      c.globalAlpha = ga;
      if (paper) fillPoly(c, out, paper);
      const P = new Path2D(),
        F = new Path2D(),
        D = new Path2D();
      trace(P, 60, face, ok, 0);
      trace(P, 40, lip, ok, 0);
      trace(P, 16, cur, ok, 0);
      // flow lines inside the wall, parallel to its face, and a few across the curl
      const okw = (x, y, r) => y < hz - 1 && ok(x, y, r);
      for (let k = 1; k < 12; k++) {
        const f = k / 12;
        trace(
          F,
          50,
          (t) => {
            const q = face(t * (1 - f * 0.15)),
              bk = back(f);
            return [q[0] + (bk[0] - A3[0]) * 0.9 + W * 0.02 * f, q[1] + (bk[1] - A3[1]) * 0.9];
          },
          okw,
          0,
        );
      }
      for (let k = 1; k < 5; k++) {
        const f = k / 5;
        trace(
          F,
          30,
          (t) => {
            const q = lip(t),
              r = cur(t);
            return [q[0] + (r[0] - q[0]) * f * 0.4 + f * W * 0.01, q[1] + (r[1] - q[1]) * f * 0.4 + f * Hw * 0.06];
          },
          ok,
          0,
        );
      }
      for (let k = 0; k < 80; k++) {
        const t = R(k, 931),
          q = lip(t * 0.9 + 0.1),
          r = (0.5 + R(k, 932) * 1.6) * sc,
          x = q[0] + (R(k, 933) - 0.6) * W * 0.05,
          y = q[1] - R(k, 934) * Hw * 0.16 + (t > 0.7 ? Hw * 0.06 * R(k, 935) : 0);
        if (ok(x, y, r)) {
          D.moveTo(x + r, y);
          D.arc(x, y, r, 0, TAU);
        }
      }
      c.lineWidth = lw * 1.1;
      c.stroke(P);
      c.lineWidth = lw * 0.5;
      c.globalAlpha = ga * 0.6;
      c.stroke(F);
      c.fillStyle = ink;
      c.globalAlpha = ga * 0.6;
      c.fill(D);
    }
    /* Leviathan and its water-echo, wading in toward the docks */
    const lv = sm(a * 2 - 0.55),
      ls = S * 0.85,
      lx = xa + W * 0.56 - d * S * 0.15,
      ly = hz + S * 0.02 + (1 - lv) * ls * 0.9;
    if (lv > 0.01) {
      const map = (pts, ox, oy, s) => pts.map(([x, y]) => [ox + x * s, oy - y * s]);
      c.save();
      c.beginPath();
      c.rect(0, 0, w, hz);
      c.clip();
      // echoes: the same shape again where it just was, made of water (horizontal engraving inside)
      for (let e = 2; e >= 1; e--) {
        const ex = lx + e * ls * 0.75,
          ey = ly + e * ls * 0.04,
          al = ga * lv * (0.62 - 0.2 * e),
          pth = new Path2D();
        for (const [part, smo] of LEV) shape(pth, map(part, ex, ey, ls), smo);
        {
          const P = new Path2D();
          for (let y = ey - ls * 1.1; y < hz; y += Math.max(2, 2.4 * sc))
            L(P, ex - ls * 1.1, y, ex + ls * 1.1, y, ok, 8);
          c.globalAlpha = al;
          c.lineWidth = lw * 0.5;
          for (const [part, smo] of LEV) {
            c.save();
            c.beginPath();
            shape(c, map(part, ex, ey, ls), smo);
            c.clip();
            c.stroke(P);
            c.restore();
          }
        }
        c.globalAlpha = al;
        c.lineWidth = lw * 0.6;
        if (okAll(ok, map(LEV[0][0], ex, ey, ls), 2)) c.stroke(pth);
      }
      // the body itself: engraved, a paper knock-out under dense diagonal hatching, cross-hatched on its far side
      const parts = LEV.map(([pt, smo]) => [map(pt, lx, ly, ls), smo]);
      if (okAll(ok, [...parts[0][0], ...parts[1][0], ...parts[2][0]], 2)) {
        c.globalAlpha = ga * lv;
        const body = new Path2D();
        for (const [q, smo] of parts) shape(body, q, smo);
        const sp = map(SPINE, lx, ly, ls);
        const spk = new Path2D();
        for (let k = 0; k < sp.length - 1; k++) {
          const A = sp[k],
            B = sp[k + 1],
            mx = (A[0] + B[0]) / 2,
            my = (A[1] + B[1]) / 2,
            hh = ls * (0.07 + 0.03 * R(k, 957));
          spk.moveTo(A[0], A[1]);
          spk.lineTo(mx + (B[0] - A[0]) * 0.3, my - hh);
          spk.lineTo(B[0], B[1]);
          spk.closePath();
        }
        if (paper) {
          c.fillStyle = paper;
          for (const [q, smo] of parts) {
            c.beginPath();
            shape(c, q, smo);
            c.fill();
          }
          c.fill(spk);
        }
        const H1 = new Path2D(),
          H2 = new Path2D(),
          st = Math.max(1.6, 2.1 * sc),
          x0 = lx - ls * 1,
          x1 = lx + ls * 1.2,
          y0 = ly - ls * 1.6;
        for (let x = x0 - ls * 1.2; x < x1; x += st)
          L(H1, x, ly, x + ls * 1.2 * 0.7, y0 + ls * 0.1 - ls * 0.0, ok, 10);
        for (let x = x0; x < x1 + ls * 0.8; x += st * 1.6) L(H2, x, ly, x - ls * 0.8, y0 + ls * 0.4, ok, 10);
        c.strokeStyle = ink;
        for (const [q, smo] of parts) {
          c.save();
          c.beginPath();
          shape(c, q, smo);
          c.clip();
          c.lineWidth = lw * 0.8;
          c.stroke(H1);
          c.save();
          c.beginPath();
          c.rect(lx - ls * 0.1, y0, ls * 2, ls * 2);
          c.clip();
          c.lineWidth = lw * 0.6;
          c.stroke(H2);
          c.restore();
          c.restore();
        }
        c.save();
        c.clip(spk);
        c.lineWidth = lw * 0.55;
        c.stroke(H1);
        c.stroke(H2);
        c.restore();
        c.lineWidth = lw * 1.2;
        c.stroke(body);
        c.lineWidth = lw * 0.8;
        c.stroke(spk);
        const ey = map([[-0.55, 0.76]], lx, ly, ls)[0];
        c.fillStyle = acc;
        c.beginPath();
        c.ellipse(ey[0], ey[1], Math.max(1.4, ls * 0.03), Math.max(0.8, ls * 0.011), -0.15, 0, TAU);
        c.fill();
      }
      c.restore();
      c.strokeStyle = ink;
      {
        const P = new Path2D();
        for (let k = 0; k < 12; k++) {
          const x = lx + (k / 11 - 0.55) * ls * 2.1,
            r = ls * (0.025 + 0.03 * R(k, 951));
          trace(P, 10, (t) => [x + Math.cos(PI + t * PI) * r * 1.7, hz + Math.sin(PI + t * PI) * r], ok, 0);
        }
        c.lineWidth = lw * 0.7;
        c.globalAlpha = ga * lv;
        c.stroke(P);
      }
    }
    /* the Boardwalk in the foreground: deck, rail, balusters, lamps, pilings */
    {
      const yd = Math.min(h - 24, cy + S * 1.2),
        P = new Path2D(),
        F = new Path2D(),
        bx0 = xa - S * 0.2,
        dk = S * 0.07,
        rh = S * 0.22,
        up = sm(a * 1.9 - 0.2);
      L(P, bx0, yd, xb, yd, ok, 6);
      L(P, bx0, yd + dk, xb, yd + dk, ok, 6);
      for (let x = bx0; x < xb; x += S * 0.035) L(F, x, yd, x, yd + dk, ok, 4);
      const ry = yd - rh * up;
      L(P, bx0, ry, xb, ry, ok, 6);
      L(P, bx0, ry + S * 0.02, xb, ry + S * 0.02, ok, 6);
      const off = (((-d * S * 0.6) % (S * 0.45)) + S * 0.45) % (S * 0.45);
      for (let x = bx0 + off; x < xb; x += S * 0.45) {
        L(P, x, yd, x, ry - S * 0.01, ok, 4);
        L(P, x + S * 0.02, yd, x + S * 0.02, ry - S * 0.01, ok, 4);
        for (let m = 1; m < 6; m++) {
          const bx = x + m * S * 0.075;
          L(F, bx, yd, bx, ry + S * 0.02, ok, 4);
        }
        L(P, x + S * 0.01, yd + dk, x + S * 0.01, yd + dk + S * 0.14, ok, 4);
      }
      for (let x = bx0 + off + S * 0.9; x < xb; x += S * 1.35) {
        const lt = ry - S * 0.32 * up;
        L(P, x, ry, x, lt, ok, 4);
        L(P, x + S * 0.012, ry, x + S * 0.012, lt, ok, 4);
        const r = S * 0.035;
        if (ok(x, lt - r, r * 1.5)) {
          c.globalAlpha = ga;
          c.fillStyle = paper;
          c.beginPath();
          c.arc(x + S * 0.006, lt - r, r, 0, TAU);
          c.fill();
          P.moveTo(x + S * 0.006 + r, lt - r);
          P.arc(x + S * 0.006, lt - r, r, 0, TAU);
        }
      }
      c.globalAlpha = ga;
      c.lineWidth = lw;
      c.stroke(P);
      c.lineWidth = lw * 0.5;
      c.globalAlpha = ga * 0.7;
      c.stroke(F);
    }
    c.globalAlpha = 1;
  }

  /* ================= three blocks ================= */
  // a standing humanoid outline, unit height, origin at feet, y up
  function inFig(x, y) {
    if (x ** 2 + (y - 0.92) ** 2 < 0.065 ** 2) return 1; // head
    if (y > 0.5 && y < 0.84 && Math.abs(x) < 0.11 + (0.04 * (y - 0.5)) / 0.34) return 1; // torso
    if (y > 0.8 && y < 0.86 && Math.abs(x) < 0.16) return 1; // shoulders
    for (const sd of [-1, 1]) {
      const ax = sd * (0.16 + (0.84 - y) * 0.12);
      if (y > 0.42 && y < 0.84 && Math.abs(x - ax) < 0.035) return 1;
    } // arms, a little out
    for (const sd of [-1, 1]) {
      const lx = sd * (0.05 + (0.5 - y) * 0.07);
      if (y > 0 && y < 0.52 && Math.abs(x - lx) < 0.045) return 1;
    } // legs
    return 0;
  }
  const FIG = (() => {
    const out = [];
    for (let k = 0; out.length < 700 && k < 20000; k++) {
      const x = (R(k, 961) - 0.5) * 0.5,
        y = R(k, 962);
      if (inFig(x, y)) out.push([x, y]);
    }
    return out;
  })();
  function range(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i } = O;
    if (a < 0.01) return;
    const ink = O.ink,
      acc = O.acc,
      paper = O.paper,
      lw = Math.max(0.5, 0.7 * sc),
      d = p - i,
      ga = sm(a * 2);
    let xa = Math.max(w * 0.3, Math.min(O.r.x + O.r.w + S * 0.15, w * 0.48));
    if (w - 16 - xa < w * 0.5) xa = O.x0;
    const xb = w - 16,
      W = xb - xa,
      y0 = Math.max(18, cy - S * 1.35),
      y1 = Math.min(h - 18, cy + S * 1.35),
      Hm = y1 - y0;
    const B = Math.min(W, Hm) * 0.085,
      rot = -0.18,
      cr = Math.cos(rot),
      sr = Math.sin(rot),
      gx = xa + W * 0.42,
      gy = cy + S * 0.1 - d * S * 0.12;
    const G = (u, v) => [gx + (u * cr - v * sr) * B, gy + (u * sr + v * cr) * B]; // grid coords in blocks
    const inMap = (x, y) => x > xa && x < xb && y > y0 && y < y1;
    const coast = (v) => 5.2 + Math.sin(v * 0.35) * 1.1 + v * 0.25; // shoreline: u position at row v
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    const fm = sm(a * 1.6),
      okm = (x, y, r) => inMap(x, y) && ok(x, y, r);
    /* water hatching beyond the coast */
    {
      const P = new Path2D();
      for (let v = -14; v < 14; v += 0.32) {
        const u0 = coast(v) + 0.3;
        trace(
          P,
          30,
          (t) => {
            const q = G(u0 + t * 12, v);
            return okm(q[0], q[1], 0) ? q : null;
          },
          ok,
          0,
        );
      }
      c.globalAlpha = ga * 0.35 * fm;
      c.lineWidth = lw * 0.45;
      c.stroke(P);
    }
    /* street blocks inland, piers out into the bay */
    {
      const P = new Path2D(),
        Pr = new Path2D();
      for (let v = -12; v < 12; v++)
        for (let u = -14; u < 6; u++) {
          if (u + 1 > coast(v + 0.5) - 0.6) continue;
          if (u < -3.5 && v > 2 && v < 5) continue;
          const g = 0.13,
            s = sm(a * 2.2 - 1.1 * R(u * 31 + v, 971));
          if (s < 0.05) continue;
          const q = [G(u + g, v + g), G(u + 1 - g, v + g), G(u + 1 - g, v + 1 - g), G(u + g, v + 1 - g)];
          if (!q.every((z) => inMap(z[0], z[1]))) continue;
          if (R(u * 31 + v, 972) < 0.13) continue;
          poly(P, q, okm, 1, 6);
          if (R(u * 31 + v, 973) < 0.35) {
            const m = [G(u + 0.5, v + g), G(u + 0.5, v + 1 - g)];
            L(P, m[0][0], m[0][1], m[1][0], m[1][1], okm, 6);
          }
        }
      for (let v = -11; v < 12; v += 2.2) {
        const u = coast(v) - 0.1,
          pl = 1.2 + R((v * 7) | 0, 974) * 0.9;
        poly(Pr, [G(u, v), G(u + pl, v), G(u + pl, v + 0.38), G(u, v + 0.38)], okm, 1, 6);
      }
      // the shoreline and the Boardwalk strip with plank ticks
      trace(
        Pr,
        120,
        (t) => {
          const v = -14 + 28 * t,
            q = G(coast(v), v);
          return okm(q[0], q[1], 0) ? q : null;
        },
        ok,
        0,
      );
      trace(
        Pr,
        120,
        (t) => {
          const v = -14 + 28 * t,
            q = G(coast(v) - 0.32, v);
          return okm(q[0], q[1], 0) ? q : null;
        },
        ok,
        0,
      );
      for (let v = -6; v < 3; v += 0.18) {
        const A = G(coast(v) - 0.32, v),
          Bq = G(coast(v), v);
        if (okm(A[0], A[1], 0) && okm(Bq[0], Bq[1], 0)) L(P, A[0], A[1], Bq[0], Bq[1], okm, 4);
      }
      // the Trainyard: parallel tracks and boxcars, lower left
      for (let k = 0; k < 4; k++) {
        const v = 2.9 + k * 0.5;
        trace(
          P,
          40,
          (t) => {
            const q = G(-12 + t * 8.5, v);
            return okm(q[0], q[1], 0) ? q : null;
          },
          ok,
          0,
        );
        for (let j = 0; j < 5; j++) {
          if (R(k * 9 + j, 975) < 0.4) continue;
          const u = -11.5 + j * 1.5;
          poly(P, [G(u, v - 0.14), G(u + 1.1, v - 0.14), G(u + 1.1, v + 0.14), G(u, v + 0.14)], okm, 1, 4);
        }
      }
      c.globalAlpha = ga * fm * 0.6;
      c.lineWidth = lw * 0.6;
      c.stroke(P);
      c.globalAlpha = ga * fm;
      c.lineWidth = lw * 0.8;
      c.stroke(Pr);
    }
    /* place names */
    {
      const fs = Math.max(6.5, B * 0.32),
        la = ga * sm(a * 2 - 0.8),
        q1 = G(-4, -3.4),
        q2 = G(coast(-2) + 1.6, -2.6),
        q3 = G(-7.5, 2.45);
      label(c, O, 'THE DOCKS', q1[0], q1[1], fs, la);
      label(c, O, 'BOARDWALK', q2[0], q2[1], fs, la);
      label(c, O, 'TRAINYARD', q3[0], q3[1], fs, la);
    }
    /* the three-block ring around her, drawn on, with ticks per block */
    const cx0 = G(0.5, 0.5),
      rr = 3 * B,
      ring = sm(a * 2 - 0.5);
    if (ring > 0.01) {
      const P = new Path2D(),
        T = new Path2D();
      let pen = 0;
      for (let k = 0; k <= 160 * ring; k++) {
        const an = -PI / 2 + (k / 160) * TAU,
          x = cx0[0] + Math.cos(an) * rr,
          y = cx0[1] + Math.sin(an) * rr;
        if (k % 5 < 3 && ok(x, y)) {
          pen ? P.lineTo(x, y) : P.moveTo(x, y);
          pen = 1;
        } else pen = 0;
      }
      for (let k = 1; k <= 3; k++) {
        const x = cx0[0] + k * B,
          ya = cx0[1];
        L(T, x, ya - B * 0.12, x, ya + B * 0.12, ok, 3);
      }
      L(T, cx0[0], cx0[1], cx0[0] + rr * ring, cx0[1], ok, 4);
      c.strokeStyle = acc;
      c.globalAlpha = ga;
      c.lineWidth = Math.max(0.9, 1.3 * sc);
      c.stroke(P);
      c.lineWidth = lw * 0.8;
      c.stroke(T);
      c.strokeStyle = ink;
      if (ring > 0.95) {
        const fs = Math.max(6.5, B * 0.3);
        c.font = `${fs}px ${MONO}`;
        c.fillStyle = acc;
        c.textAlign = 'center';
        c.textBaseline = 'bottom';
        const tx = cx0[0],
          ty = cx0[1] - rr - B * 0.18;
        if (ok(tx, ty, fs * 3)) c.fillText('3 BLOCKS', tx, ty);
        c.textAlign = 'left';
      }
    }
    /* black-widow silk from the corners of the plate to a widow hanging over the ring */
    const sx = cx0[0] + rr * 0.95,
      sy = y0 + Hm * 0.08,
      sl = sm(a * 2 - 0.2);
    {
      const P = new Path2D(),
        sy2 = sy + (cx0[1] - rr * 0.55 - sy) * sl;
      for (const [tx, ty] of [
        [xb, y0],
        [xb, y0 + Hm * 0.45],
        [xa + W * 0.35, y0],
        [xb - W * 0.15, y0],
      ])
        L(P, sx, sy, sx + (tx - sx) * sl, sy + (ty - sy) * sl, ok, 6);
      L(P, sx, sy, sx, sy2, ok, 5);
      c.globalAlpha = ga * 0.7;
      c.lineWidth = lw * 0.5;
      c.stroke(P);
      const s = S * 0.05 * sl;
      if (s > 1 && ok(sx, sy2 + s * 1.6, s * 3)) {
        const bx = sx,
          by = sy2 + s * 1.6;
        c.globalAlpha = ga;
        const Lg = new Path2D();
        for (let k = 0; k < 4; k++)
          for (const sd of [-1, 1]) {
            const a1 = -PI / 2 + sd * (0.45 + k * 0.42),
              kx = bx + Math.cos(a1) * s * 1.5,
              ky = by - s * 0.3 + Math.sin(a1) * s * 1.2;
            Lg.moveTo(bx, by - s * 0.3);
            Lg.lineTo(kx, ky);
            Lg.lineTo(kx + sd * s * 0.5, ky + s * (k < 2 ? -1 : 1.4));
          }
        c.lineWidth = Math.max(0.6, s * 0.12);
        c.stroke(Lg);
        c.fillStyle = ink;
        c.beginPath();
        c.ellipse(bx, by - s * 0.35, s * 0.45, s * 0.4, 0, 0, TAU);
        c.moveTo(bx + s * 0.8, by + s * 0.6);
        c.ellipse(bx, by + s * 0.6, s * 0.8, s * 0.95, 0, 0, TAU);
        c.fill();
        c.fillStyle = acc;
        c.beginPath();
        c.moveTo(bx - s * 0.32, by + s * 0.2);
        c.lineTo(bx + s * 0.32, by + s * 0.2);
        c.lineTo(bx, by + s * 0.6);
        c.lineTo(bx + s * 0.32, by + s * 1.0);
        c.lineTo(bx - s * 0.32, by + s * 1.0);
        c.lineTo(bx, by + s * 0.6);
        c.closePath();
        c.fill();
      }
    }
    /* the swarm gathering into a standing decoy at the centre of the ring */
    {
      const fh = Math.min(rr * 1.9, S * 1.7),
        fx = cx0[0],
        fy = cx0[1] + fh * 0.48,
        body = new Path2D(),
        legs = new Path2D(),
        wing = new Path2D(),
        kn = sm(a * 2 - 1);
      if (kn > 0.01 && paper) {
        const F = (x, y) => [fx + x * fh, fy - y * fh];
        c.globalAlpha = ga * kn * 0.9;
        c.strokeStyle = paper;
        c.fillStyle = paper;
        c.lineCap = 'round';
        c.beginPath();
        const hd = F(0, 0.92);
        c.arc(hd[0], hd[1], fh * 0.09, 0, TAU);
        c.fill();
        c.lineWidth = fh * 0.26;
        c.beginPath();
        let q = F(0, 0.8);
        c.moveTo(q[0], q[1]);
        q = F(0, 0.55);
        c.lineTo(q[0], q[1]);
        c.stroke();
        c.lineWidth = fh * 0.1;
        c.beginPath();
        for (const sd of [-1, 1]) {
          q = F(sd * 0.15, 0.82);
          c.moveTo(q[0], q[1]);
          q = F(sd * 0.21, 0.44);
          c.lineTo(q[0], q[1]);
          q = F(sd * 0.03, 0.5);
          c.moveTo(q[0], q[1]);
          q = F(sd * 0.085, 0.02);
          c.lineTo(q[0], q[1]);
        }
        c.stroke();
        c.strokeStyle = ink;
      }
      for (let k = 0; k < FIG.length; k++) {
        const t = sm(a * 1.9 - 0.55 - R(k, 981) * 0.5),
          [ux, uy] = FIG[k];
        const an0 = R(k, 982) * TAU,
          r0 = rr * (0.4 + 0.9 * R(k, 983)),
          sx0 = fx + Math.cos(an0 + p * 0.6) * r0,
          sy0 = cx0[1] + Math.sin(an0 + p * 0.6) * r0;
        const jx = Math.sin(p * 3 + k) * fh * 0.004,
          tx = fx + ux * fh + jx,
          ty = fy - uy * fh;
        const x = sx0 + (tx - sx0) * t,
          y = sy0 + (ty - sy0) * t;
        if (R(k, 984) > a * 1.3) continue;
        const s = (0.8 + R(k, 985) * 0.9) * sc * (0.8 + 0.3 * (1 - t)),
          hd = t > 0.9 ? R(k, 986) * TAU : Math.atan2(ty - sy0, tx - sx0),
          ca = Math.cos(hd),
          sa = Math.sin(hd);
        if (!ok(x, y, s * 2)) continue;
        body.moveTo(x + ca * s, y + sa * s);
        body.ellipse(x, y, s, s * 0.45, hd, 0, TAU);
        if (t < 0.9 || R(k, 987) < 0.25)
          for (const sd of [-1, 1]) {
            legs.moveTo(x, y);
            legs.lineTo(x - sa * sd * s * 1.2, y + ca * sd * s * 1.2);
          }
        if (t < 0.85 && R(k, 988) < 0.3) {
          wing.moveTo(x, y);
          wing.ellipse(x - sa * s * 0.6, y + ca * s * 0.6, s * 1.1, s * 0.4, hd + 0.6, 0, TAU);
        }
      }
      c.globalAlpha = ga;
      c.fillStyle = acc;
      c.fill(wing);
      c.strokeStyle = ink;
      c.lineWidth = Math.max(0.4, 0.5 * sc);
      c.stroke(legs);
      c.fillStyle = ink;
      c.fill(body);
    }
    c.globalAlpha = 1;
  }

  K.register('worm', { id: 'bay', label: "Leviathan's wave", draw: bay });
  K.register('worm', { id: 'range', label: 'Three blocks', draw: range });
})();
