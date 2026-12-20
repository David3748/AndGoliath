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
  /* catmull-rom through points, returned as a sampler for trace */
  const crs = (pts) => (t) => {
    const n = pts.length - 1,
      f = Math.min(n - 1e-6, t * n),
      i = Math.floor(f),
      u = f - i,
      P0 = pts[Math.max(0, i - 1)],
      P1 = pts[i],
      P2 = pts[i + 1],
      P3 = pts[Math.min(n, i + 2)],
      u2 = u * u,
      u3 = u2 * u;
    return [0, 1].map(
      (k) =>
        0.5 *
        (2 * P1[k] +
          (-P0[k] + P2[k]) * u +
          (2 * P0[k] - 5 * P1[k] + 4 * P2[k] - P3[k]) * u2 +
          (-P0[k] + 3 * P1[k] - 3 * P2[k] + P3[k]) * u3),
    );
  };

  /* ---------------- square Hebrew letters (ktav ashuri), unit height H, (x,y) = top-left ---------------- */
  const ADV = { he: 0.86, lamed: 0.8, vav: 0.32, yod: 0.34 };
  const SQ = {
    he(P, x, y, H) {
      P.moveTo(x, y + H * 0.03);
      P.lineTo(x + H * 0.06, y - H * 0.03);
      P.lineTo(x + H * 0.78, y - H * 0.01);
      P.quadraticCurveTo(x + H * 0.86, y + H * 0.02, x + H * 0.85, y + H * 0.2);
      P.lineTo(x + H * 0.85, y + H);
      P.lineTo(x + H * 0.68, y + H);
      P.lineTo(x + H * 0.68, y + H * 0.19);
      P.lineTo(x + H * 0.03, y + H * 0.19);
      P.closePath();
      P.moveTo(x + H * 0.06, y + H * 0.42);
      P.lineTo(x + H * 0.22, y + H * 0.38);
      P.lineTo(x + H * 0.22, y + H);
      P.lineTo(x + H * 0.06, y + H);
      P.closePath();
    },
    lamed(P, x, y, H) {
      P.moveTo(x + H * 0.03, y - H * 0.5);
      P.lineTo(x + H * 0.21, y - H * 0.57);
      P.lineTo(x + H * 0.21, y + H * 0.02);
      P.lineTo(x + H * 0.04, y + H * 0.02);
      P.closePath();
      P.moveTo(x + H * 0.04, y);
      P.lineTo(x + H * 0.66, y - H * 0.01);
      P.quadraticCurveTo(x + H * 0.79, y + H * 0.02, x + H * 0.77, y + H * 0.24);
      P.lineTo(x + H * 0.69, y + H * 0.55);
      P.quadraticCurveTo(x + H * 0.56, y + H * 0.86, x + H * 0.36, y + H);
      P.lineTo(x + H * 0.29, y + H * 0.93);
      P.quadraticCurveTo(x + H * 0.47, y + H * 0.78, x + H * 0.55, y + H * 0.5);
      P.lineTo(x + H * 0.6, y + H * 0.2);
      P.lineTo(x + H * 0.04, y + H * 0.18);
      P.closePath();
    },
    vav(P, x, y, H) {
      P.moveTo(x, y + H * 0.04);
      P.lineTo(x + H * 0.05, y - H * 0.02);
      P.lineTo(x + H * 0.26, y);
      P.quadraticCurveTo(x + H * 0.32, y + H * 0.05, x + H * 0.31, y + H * 0.2);
      P.lineTo(x + H * 0.31, y + H);
      P.lineTo(x + H * 0.15, y + H);
      P.lineTo(x + H * 0.15, y + H * 0.19);
      P.lineTo(x + H * 0.02, y + H * 0.2);
      P.closePath();
    },
    yod(P, x, y, H) {
      P.moveTo(x, y + H * 0.04);
      P.lineTo(x + H * 0.05, y - H * 0.02);
      P.lineTo(x + H * 0.27, y);
      P.quadraticCurveTo(x + H * 0.34, y + H * 0.06, x + H * 0.32, y + H * 0.2);
      P.lineTo(x + H * 0.21, y + H * 0.44);
      P.lineTo(x + H * 0.13, y + H * 0.42);
      P.lineTo(x + H * 0.17, y + H * 0.2);
      P.lineTo(x + H * 0.02, y + H * 0.2);
      P.closePath();
    },
  };
  /* yod-he-vav-he laid right to left, centred on X, Y = the letters' top */
  function yhwh(X, Y, H, gap = 0.2) {
    const L = ['yod', 'he', 'vav', 'he'],
      tw = L.reduce((s, l) => s + ADV[l] * H, 0) + gap * H * 3;
    let xr = X + tw / 2;
    return L.map((l, k) => {
      const ad = ADV[l] * H;
      xr -= ad;
      const P = new Path2D();
      SQ[l](P, xr, Y, H);
      const o = { P, x: xr, adv: ad, k, l };
      xr -= gap * H;
      return o;
    });
  }
  /* paleo-Hebrew strokes (approximate letterforms), unit box, added to the current path of c (a context or a Path2D) */
  function paleo(c, l, x, y, H, ok) {
    const L = (a, b, cc, d) => seg(c, x + a * H, y + b * H, x + cc * H, y + d * H, ok, 0, 3);
    if (l == 'he') {
      L(0.62, -0.05, 0.66, 1.05);
      L(0.64, 0.02, 0.05, -0.08);
      L(0.65, 0.42, 0.12, 0.34);
      L(0.65, 0.82, 0.15, 0.74);
    } else if (l == 'vav') {
      L(0.42, 1.05, 0.42, 0.42);
      trace(c, 12, (t) => [x + H * (0.42 - 0.32 * Math.sin(t * PI * 0.9)), y + H * (0.42 - 0.42 * t)], ok, 0);
      trace(c, 12, (t) => [x + H * (0.42 + 0.3 * Math.sin(t * PI * 0.9)), y + H * (0.42 - 0.4 * t)], ok, 0);
    } else if (l == 'yod') {
      L(0.7, 0, 0.22, 0.98);
      L(0.7, 0, 0.12, 0.1);
      L(0.5, 0.4, 0.02, 0.5);
      L(0.22, 0.98, 0.62, 0.92);
    }
    return H * 0.8;
  }
  /* the hieroglyph A28 / proto-Sinaitic "he": a man with both arms raised (jubilation) */
  function joy(c, x, y, s, ok, wave = 0) {
    if (!ok(x, y - s * 0.5, s * 0.6)) return;
    c.moveTo(x + s * 0.1, y - s * 0.88);
    c.arc(x, y - s * 0.88, s * 0.1, 0, TAU);
    c.moveTo(x, y - s * 0.78);
    c.lineTo(x, y - s * 0.38);
    c.lineTo(x - s * 0.15, y);
    c.moveTo(x, y - s * 0.38);
    c.lineTo(x + s * 0.15, y);
    c.moveTo(x - s * 0.27, y - s * (1.1 + wave));
    c.lineTo(x - s * 0.25, y - s * 0.7);
    c.lineTo(x, y - s * 0.72);
    c.lineTo(x + s * 0.25, y - s * 0.7);
    c.lineTo(x + s * 0.27, y - s * (1.1 - wave));
  }

  /* ================================================================ HALLELUJAH ================================================================ */
  /* hallel: the word itself, right to left, hallelu | Yah, with the raised-arms ancestor of its two he letters */
  function hallel(c, O) {
    const { a, p, ok, ink, acc, sc } = O;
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
      mq = H * 0.42,
      tw = seq.reduce((s, l) => s + ADV[l] * H, 0) + gap * 4 + mq;
    let xr = X + tw / 2;
    const pos = [];
    seq.forEach((l, k) => {
      const ad = ADV[l] * H;
      xr -= ad;
      pos.push({ l, x: xr, ad, k, yah: k > 3 });
      xr -= k == 3 ? mq : gap;
    });
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineCap = 'round';
    // the raised-arms man of jubilation above each he, with a descent line down to the letter
    for (const q of [pos[0], pos[5]]) {
      const g = sm(a * 2 - 0.5 - q.k * 0.06);
      if (g < 0.02) continue;
      const fx = q.x + q.ad * 0.5,
        fy = Y - H * 0.32;
      c.globalAlpha = ga * g;
      c.lineWidth = Math.max(1, 1.5 * sc);
      c.beginPath();
      joy(c, fx, fy - (1 - g) * H * 0.2, H * 0.58, ok, Math.sin(p * 3 + q.k) * 0.06);
      c.stroke();
      c.lineWidth = lw * 0.7;
      c.setLineDash([2 * sc, 3 * sc]);
      c.beginPath();
      seg(c, fx, fy + H * 0.04, fx, Y - H * 0.06, ok, 0, 3);
      c.stroke();
      c.setLineDash([]);
    }
    // letters, appearing in reading order
    for (const q of pos) {
      const g = sm(a * 2.4 - 0.35 - q.k * 0.17);
      if (g < 0.02) continue;
      const P = new Path2D();
      SQ[q.l](P, q.x, Y + (1 - g) * H * 0.25, H);
      if (!ok(q.x + q.ad / 2, Y + H * 0.5, 0)) continue;
      c.globalAlpha = ga * g;
      c.fillStyle = q.yah ? acc : ink;
      c.fill(P);
      if (q.yah) {
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.6;
        c.stroke(P);
      }
    }
    // vowel points: patach, sheva, shuruk, qamats, mappiq; and the maqaf joining the two words
    const V = new Path2D(),
      dot = (x, y, r) => {
        if (ok(x, y, r)) {
          V.moveTo(x + r, y);
          V.arc(x, y, r, 0, TAU);
        }
      },
      vr = H * 0.055,
      vy = Y + H * 1.16,
      vg = sm(a * 2 - 0.9);
    if (vg > 0.02) {
      const [h1, l1, , v1, y1, h2] = pos;
      V.rect(h1.x + h1.ad * 0.22, vy, h1.ad * 0.5, H * 0.065);
      dot(l1.x + l1.ad * 0.45, vy + H * 0.02, vr);
      dot(l1.x + l1.ad * 0.45, vy + H * 0.2, vr);
      dot(v1.x - H * 0.09, Y + H * 0.55, vr);
      V.rect(y1.x, vy, y1.ad * 0.95, H * 0.06);
      V.rect(y1.x + y1.ad * 0.4, vy, H * 0.06, H * 0.17);
      dot(h2.x + h2.ad * 0.46, Y + H * 0.62, vr * 1.1);
      V.rect(y1.x + y1.ad + mq * 0.18, Y + H * 0.01, mq * 0.64, H * 0.075);
      c.globalAlpha = ga * vg;
      c.fillStyle = ink;
      c.fill(V);
    }
    // brackets: hallelu (praise ye) | Yah
    const by = Y + H * 1.55,
      bg = sm(a * 2 - 1);
    if (bg > 0.02) {
      c.globalAlpha = ga * bg;
      c.lineWidth = lw * 0.8;
      c.strokeStyle = O.ink2;
      const br = (x1, x2) => {
        c.beginPath();
        poly(
          c,
          [
            [x1, by - H * 0.08],
            [x1, by],
            [x2, by],
            [x2, by - H * 0.08],
          ],
          ok,
          4,
        );
        seg(c, (x1 + x2) / 2, by, (x1 + x2) / 2, by + H * 0.08, ok, 0, 3);
        c.stroke();
      };
      const xa = pos[3].x,
        xb = pos[0].x + pos[0].ad,
        xc = pos[5].x,
        xd = pos[4].x + pos[4].ad;
      br(xa, xb);
      br(xc, xd);
      const fs = Math.max(9, H * 0.24);
      txt(c, O, 'hallelu', (xa + xb) / 2, by + H * 0.08 + fs * 1.05, fs, ink);
      txt(c, O, 'praise ye', (xa + xb) / 2, by + H * 0.08 + fs * 2.1, fs * 0.8, O.ink2);
      txt(c, O, 'Yah', (xc + xd) / 2, by + H * 0.08 + fs * 1.05, fs, acc);
      txt(c, O, 'the Name', (xc + xd) / 2, by + H * 0.08 + fs * 2.1, fs * 0.8, O.ink2);
    }
    // and the jubilation multiplies: a congregation of raised arms rising under the word
    const cy0 = Y + H * 3.0,
      n = Math.round(tw / (H * 0.27));
    c.strokeStyle = O.ink2;
    c.lineWidth = Math.max(0.6, 0.8 * sc);
    for (let r = 0; r < 2; r++) {
      c.beginPath();
      for (let j = 0; j < n - r; j++) {
        const g = sm(a * 2.2 - 1 - R(j + r * 40, 71) * 0.6);
        if (g < 0.03) continue;
        const x = X - tw / 2 + ((j + 0.5 + r * 0.5) * tw) / n,
          s = H * (0.42 - r * 0.08) * g;
        joy(c, x, cy0 - r * H * 0.18 + (1 - g) * H * 0.25, s, ok, Math.sin(p * 4 + j * 1.3) * 0.08);
      }
      c.globalAlpha = ga * (1 - r * 0.35);
      c.stroke();
    }
    done(c);
  }

  /* Psalm 150: shofar, lyre, frame drum, pipes, two kinds of cymbals, and the dance */
  function shofar(f) {
    const B = (t) => {
        const s = 1 - t;
        return [
          s * s * s * -0.5 + 3 * s * s * t * -0.15 + 3 * s * t * t * 0.25 + t * t * t * 0.42,
          s * s * s * 0.18 + 3 * s * s * t * 0.4 + 3 * s * t * t * 0.15 + t * t * t * -0.32,
        ];
      },
      N = (t) => {
        const a = B(Math.max(0, t - 0.01)),
          b = B(Math.min(1, t + 0.01)),
          dx = b[0] - a[0],
          dy = b[1] - a[1],
          l = Math.hypot(dx, dy) || 1;
        return [-dy / l, dx / l, dx / l, dy / l];
      },
      r = (t) => 0.016 + 0.085 * Math.pow(t, 1.5);
    for (const sd of [-1, 1])
      f.C((t) => {
        const q = B(t),
          n = N(t);
        return [q[0] + n[0] * r(t) * sd, q[1] + n[1] * r(t) * sd];
      }, 40);
    for (let k = 1; k < 15; k++) {
      const t = k / 15,
        q = B(t),
        n = N(t),
        rr = r(t);
      f.C((u) => {
        const a = (u - 0.5) * PI;
        return [
          q[0] + n[0] * rr * Math.sin(a) + n[2] * rr * 0.25 * Math.cos(a),
          q[1] + n[1] * rr * Math.sin(a) + n[3] * rr * 0.25 * Math.cos(a),
        ];
      }, 8);
    }
    const q = B(1),
      n = N(1),
      rr = r(1);
    f.C((u) => {
      const a = u * TAU;
      return [
        q[0] + n[0] * rr * Math.cos(a) + n[2] * rr * 0.35 * Math.sin(a),
        q[1] + n[1] * rr * Math.cos(a) + n[3] * rr * 0.35 * Math.sin(a),
      ];
    }, 24);
  }
  function lyre(f, acc, c, lw) {
    // a lyre as struck on Bar Kokhba coins: round sound box, two curving arms, a yoke
    f.C((t) => {
      const a = PI * t;
      return [-0.3 * Math.cos(a), 0.25 + 0.27 * Math.sin(a)];
    }, 24);
    f.L(-0.3, 0.25, 0.3, 0.25);
    f.E(0, 0.38, 0.07, 0.05, 0, TAU, 12);
    for (const s of [-1, 1]) {
      f.C((t) => [s * (0.24 + 0.2 * Math.sin(t * PI * 0.9) - 0.1 * t), 0.25 - 0.68 * t], 20);
      f.C((t) => [s * (0.17 + 0.16 * Math.sin(t * PI * 0.9) - 0.06 * t), 0.25 - 0.62 * t], 20);
    }
    f.L(-0.36, -0.4, 0.36, -0.4);
    f.L(-0.35, -0.35, 0.35, -0.35);
    f.E(-0.38, -0.375, 0.035, 0.035, 0, TAU, 8);
    f.E(0.38, -0.375, 0.035, 0.035, 0, TAU, 8);
    c.stroke();
    c.beginPath();
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.8;
    for (let k = 0; k < 5; k++) {
      const u = (k - 2) * 0.055;
      f.L(u * 0.8, 0.29, u, -0.35);
    }
    c.stroke();
    c.beginPath();
  }
  function tof(f) {
    f.E(0, 0, 0.45, 0.2, 0, TAU, 36);
    f.E(0, 0.09, 0.45, 0.2, 0, PI, 24);
    f.L(-0.45, 0, -0.45, 0.09);
    f.L(0.45, 0, 0.45, 0.09);
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * PI;
      f.L(Math.cos(a) * 0.45, 0.09 + Math.sin(a) * 0.2, Math.cos(a + 0.11) * 0.45, Math.sin(a + 0.11) * 0.2);
    }
    for (let k = -3; k <= 3; k++) {
      const u = k * 0.11,
        v = 0.2 * Math.sqrt(Math.max(0, 1 - (u / 0.45) ** 2));
      f.L(u - 0.04, -v * 0.8, u + 0.04, v * 0.8);
    }
  }
  function pipes(f) {
    for (let k = 0; k < 7; k++) {
      const u = -0.33 + k * 0.11,
        hh = 0.9 - k * 0.09;
      f.L(u - 0.04, -0.42, u - 0.04, -0.42 + hh);
      f.L(u + 0.04, -0.42, u + 0.04, -0.42 + hh);
      f.E(u, -0.42, 0.04, 0.015, 0, TAU, 10);
      f.E(u, -0.42 + hh, 0.04, 0.015, 0, PI, 8);
    }
    for (const v of [-0.24, -0.06]) f.C((t) => [-0.4 + t * 0.8, v + 0.02 * Math.sin(t * PI)], 16);
  }
  function cymbal(f, ro) {
    f.E(0, 0, 0.32, 0.07, 0, TAU, 30, ro);
    f.E(0, 0, 0.32, 0.15, PI, TAU, 20, ro);
    f.E(0, 0, 0.08, 0.07, PI, TAU, 10, ro);
    const s = Math.sin(ro),
      cc = Math.cos(ro);
    f.E(s * 0.16, -cc * 0.16, 0.035, 0.035, 0, TAU, 8);
  }
  function psalm150(c, O) {
    const { a, p, ok, ink, acc, sc } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      lw = wl(O),
      ga = sm(a * 1.6);
    const U0 = Math.min(O.S * 1.05, O.w * 0.22),
      sp = spot(O, U0 * 2.7, U0 * 2.1),
      U = U0 * sp.k,
      X = sp.x,
      Y = sp.y;
    const items = [
      [0, 0.05, 1.05, -0.04, 'lyre'],
      [-0.95, -0.45, 1.0, -0.2, 'shofar'],
      [0.98, -0.42, 0.75, 0.18, 'tof'],
      [-0.92, 0.62, 0.62, 0.12, 'pipes'],
      [0.9, 0.55, 0.62, 0.25, 'cym'],
      [0.05, -0.92, 0.42, -0.15, 'cym2'],
    ];
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // the dance (mahol): a ribbon weaving through the band
    const rg = sm(a * 1.5 - 0.2);
    if (rg > 0.02) {
      c.globalAlpha = ga;
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      const rib = (t, s) => {
        const q = t * rg,
          x = X + U * (-1.35 + 2.7 * q),
          y = Y + U * (0.25 * Math.sin(q * 7.5 + d * 3) + 0.15 * Math.sin(q * 3 - d)),
          wv = U * 0.035 * Math.cos(q * 13 + d * 4) * s;
        return [x, y + wv];
      };
      trace(c, 140, (t) => rib(t, 1), ok, 0);
      trace(c, 140, (t) => rib(t, -1), ok, 0);
      c.stroke();
      c.lineWidth = lw * 0.5;
      c.beginPath();
      for (let k = 0; k < 40; k++) {
        const t = k / 40,
          A = rib(t, 1),
          B = rib(t, -1);
        seg(c, A[0], A[1], B[0], B[1], ok, 0, 4);
      }
      c.stroke();
    }
    const paper = O.paper;
    items.forEach(([dx, dy, s, ro, kind], k) => {
      const g = sm(a * 2 - 0.2 - k * 0.13);
      if (g < 0.02) return;
      const bob = Math.sin(p * 2 + k * 1.7) * U * 0.025,
        cx = X + dx * U,
        cy = Y + dy * U + (1 - g) * U * 0.25 + bob,
        f = frame(c, O, cx, cy, U * s, ro + Math.sin(p * 1.3 + k) * 0.04);
      c.globalAlpha = ga * g;
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.beginPath();
      if (kind == 'lyre') {
        if (paper) {
          c.fillStyle = paper;
          c.fill(
            f.P(
              Array.from({ length: 13 }, (_, j) => [
                -0.3 * Math.cos((PI * j) / 12),
                0.25 + 0.27 * Math.sin((PI * j) / 12),
              ]),
            ),
          );
        }
        lyre(f, acc, c, lw);
        c.strokeStyle = ink;
        c.lineWidth = lw;
      } else if (kind == 'shofar') {
        shofar(f);
      } else if (kind == 'tof') {
        if (paper) {
          c.fillStyle = paper;
          c.fill(
            f.P(
              Array.from({ length: 25 }, (_, j) => [
                Math.cos((j / 24) * TAU) * 0.45,
                Math.sin((j / 24) * TAU) * 0.2 + (j > 12 ? 0 : 0.09),
              ]),
            ),
          );
        }
        tof(f);
      } else if (kind == 'pipes') pipes(f);
      else {
        for (const sd of [-1, 1]) {
          const g2 = frame(c, O, cx + sd * U * s * (0.22 + 0.05 * Math.sin(p * 5 + k)), cy, U * s, 0);
          cymbal(g2, sd * 0.55);
        }
        c.stroke();
        c.beginPath();
        c.strokeStyle = acc;
        for (let j = 0; j < 6; j++) {
          const an = -PI / 2 + (j - 2.5) * 0.35;
          f.L(Math.cos(an) * 0.1, Math.sin(an) * 0.1 - 0.05, Math.cos(an) * 0.26, Math.sin(an) * 0.26 - 0.05);
        }
      }
      c.stroke();
    });
    // Hallelujah opens and closes the psalm: two he letters stand as bookends
    // the psalm opens and closes with the word itself, unpointed, right to left: he lamed lamed vav yod he
    const H = U * 0.12,
      bg = sm(a * 2 - 1);
    if (bg > 0.02) {
      c.globalAlpha = ga * bg * 0.85;
      c.fillStyle = O.ink2 || ink;
      const seq = ['he', 'lamed', 'lamed', 'vav', 'yod', 'he'],
        gp = H * 0.16,
        tw = seq.reduce((t, l) => t + ADV[l] * H, 0) + gp * 5;
      for (const [x, y] of [
        [X + U * 1.12, Y - U * 1.0],
        [X - U * 1.15, Y + U * 1.0],
      ]) {
        if (!ok(x, y, tw * 0.55)) continue;
        const P = new Path2D();
        let xr = x + tw / 2;
        for (const l of seq) {
          xr -= ADV[l] * H;
          SQ[l](P, xr, y - H * 0.5, H);
          xr -= gp;
        }
        c.fill(P);
      }
    }
    done(c);
  }

  /* Handel: the chorus in D major, trumpets and drums, and the house on its feet */
  function trumpet(f) {
    const tube = (u1, u2, v) => {
      f.L(u1, v - 0.009, u2, v - 0.009);
      f.L(u1, v + 0.009, u2, v + 0.009);
    };
    tube(-0.32, 0.24, 0.15);
    f.E(0.24, 0.11, 0.04, 0.04, -PI / 2, PI / 2, 10);
    f.E(0.24, 0.11, 0.022, 0.022, -PI / 2, PI / 2, 8);
    tube(-0.42, 0.24, 0.07);
    f.E(-0.42, 0.035, 0.035, 0.035, PI / 2, PI * 1.5, 10);
    f.E(-0.42, 0.035, 0.017, 0.017, PI / 2, PI * 1.5, 8);
    tube(-0.42, 0.36, 0);
    f.E(0.13, 0, 0.03, 0.022, 0, TAU, 10);
    f.E(-0.2, 0.11, 0.012, 0.05, 0, TAU, 8);
    f.C((t) => [0.36 + t * 0.16, -0.009 - 0.065 * t * t * t], 10);
    f.C((t) => [0.36 + t * 0.16, 0.009 + 0.065 * t * t * t], 10);
    f.E(0.52, 0, 0.018, 0.075, 0, TAU, 14);
    f.E(-0.36, 0.15, 0.025, 0.02, 0, TAU, 8);
    f.L(-0.385, 0.15, -0.33, 0.15);
  }
  function kettle(f) {
    f.E(0, 0, 0.5, 0.13, 0, TAU, 30);
    f.E(0, 0, 0.5, 0.55, 0, PI, 26);
    for (let k = 0; k < 7; k++) {
      const a = (PI * (k + 0.5)) / 7,
        x = Math.cos(a) * 0.5,
        y = Math.sin(a) * 0.13;
      f.L(x, y, x, y + 0.12);
      f.L(x - 0.04, y + 0.12, x + 0.04, y + 0.12);
    }
    for (const u of [-0.25, 0.25]) f.L(u, 0.5, u * 1.5, 0.85);
    f.L(0, 0.55, 0, 0.85);
  }
  function trebleClef(c, x, g, ds, ok) {
    const pts = [
      [-0.45, 2.55],
      [-0.1, 2.95],
      [0.35, 2.6],
      [0.25, 1],
      [0.05, -1.5],
      [0, -3],
      [0.35, -4.2],
      [0.6, -3.6],
      [0.2, -2.4],
      [-0.8, -1],
      [-1, 0.4],
      [-0.3, 1.2],
      [0.7, 0.9],
      [0.85, 0],
      [0.2, -0.55],
      [-0.35, -0.1],
      [0, 0.35],
    ].map(([u, v]) => [x + u * ds, g + v * ds]);
    trace(c, 90, crs(pts), ok, 0);
  }
  function sharp(c, x, y, ds, ok) {
    seg(c, x - ds * 0.18, y - ds * 1.1, x - ds * 0.18, y + ds * 0.9, ok, 0, 3);
    seg(c, x + ds * 0.18, y - ds * 0.9, x + ds * 0.18, y + ds * 1.1, ok, 0, 3);
    seg(c, x - ds * 0.4, y - ds * 0.15, x + ds * 0.4, y - ds * 0.45, ok, 0, 3);
    seg(c, x - ds * 0.4, y + ds * 0.45, x + ds * 0.4, y + ds * 0.15, ok, 0, 3);
  }
  function messiah(c, O) {
    const { a, p, ok, ink, acc, sc, paper } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      lw = wl(O),
      ga = sm(a * 1.6);
    const U0 = Math.min(O.S * 1.05, O.w * 0.22),
      sp = spot(O, U0 * 2.7, U0 * 2.2),
      U = U0 * sp.k,
      X = sp.x,
      Y = sp.y - U * 0.12;
    c.globalAlpha = ga;
    c.lineCap = 'round';
    c.strokeStyle = ink;
    // the score page
    const pw = U * 1.5,
      ph = U * 0.95,
      px = X - pw / 2,
      py = Y - U * 0.82,
      rot = -0.04 + d * 0.02,
      cr = Math.cos(rot),
      sr = Math.sin(rot),
      T = (x, y) => {
        const u = x - X,
          v = y - (py + ph / 2);
        return [X + u * cr - v * sr, py + ph / 2 + u * sr + v * cr];
      };
    const page = ppath([T(px, py), T(px + pw, py), T(px + pw, py + ph), T(px, py + ph)]);
    // two natural trumpets crossed behind the score, banners hanging
    /* clip the trumpets away from the page (knock-outs do not hide lines under riso's multiply) */
    c.save();
    {
      const cl2 = new Path2D();
      cl2.rect(0, 0, O.w, O.h);
      cl2.addPath(page);
      c.clip(cl2, 'evenodd');
    }
    const tg = sm(a * 1.8 - 0.2);
    for (const s of [-1, 1]) {
      const f = frame(
        c,
        O,
        X + s * U * 0.05,
        Y - U * 0.35,
        U * 2.1 * tg + 0.01,
        s * 0.42 + Math.sin(p * 1.5) * 0.02,
        s,
      );
      c.lineWidth = lw * 0.9;
      c.beginPath();
      trumpet(f);
      c.stroke();
      const bp = [
        [-0.05, 0.02],
        [0.2, 0.02],
        [0.2, 0.2],
        [0.075, 0.26],
        [-0.05, 0.2],
      ];
      if (paper) {
        c.fillStyle = paper;
        c.fill(f.P(bp));
      }
      c.strokeStyle = acc;
      c.beginPath();
      poly(
        c,
        bp.concat([bp[0]]).map((q) => f.T(q[0], q[1])),
        ok,
        4,
      );
      for (let k = 0; k < 8; k++) {
        const u = -0.04 + k * 0.032,
          v = u < 0.075 ? 0.2 + (u + 0.05) * 0.48 : 0.26 - (u - 0.075) * 0.48;
        f.L(u, v, u, v + 0.03);
      }
      c.stroke();
      c.strokeStyle = ink;
    }
    c.restore();
    if (paper) {
      c.fillStyle = paper;
      c.fill(page);
    }
    c.lineWidth = Math.max(0.8, 1.2 * sc);
    c.strokeStyle = ink;
    c.stroke(page);
    const ds = ph * 0.055,
      sw = sm(a * 1.8 - 0.3),
      staffs = [py + ph * 0.28, py + ph * 0.68];
    c.lineWidth = lw * 0.6;
    c.beginPath();
    for (const sy of staffs)
      for (let l = 0; l < 5; l++) {
        const A = T(px + pw * 0.05, sy + l * ds),
          B = T(px + pw * (0.05 + 0.9 * sw), sy + l * ds);
        seg(c, A[0], A[1], B[0], B[1], ok, 0, 6);
      }
    c.stroke();
    c.lineWidth = lw * 0.9;
    c.beginPath();
    for (const sy of staffs) {
      const bot = sy + 4 * ds,
        [cx, cyy] = T(px + pw * 0.1, bot - ds);
      trebleClef(c, cx, cyy, ds, ok);
      // D major: F sharp on the top line, C sharp in the third space
      const [fx, fy] = T(px + pw * 0.17, sy),
        [cx2, cy2] = T(px + pw * 0.21, sy + ds * 1.5);
      sharp(c, fx, fy, ds * 0.9, ok);
      sharp(c, cx2, cy2, ds * 0.9, ok);
      // common time
      const [tx, ty] = T(px + pw * 0.27, sy + ds * 2);
      trace(
        c,
        16,
        (t) => {
          const q = PI * 0.3 + t * PI * 1.4;
          return [tx + Math.cos(q) * ds * 0.8, ty + Math.sin(q) * ds * 0.9];
        },
        ok,
        0,
      );
    }
    c.stroke();
    // top staff: long notes stepping up bar by bar on repeated pitches; bottom staff: one note repeated in quavers
    const nh = new Path2D(),
      sf = new Path2D(),
      st = new Path2D(),
      bars = 5,
      bw = (pw * 0.62) / bars,
      nx0 = px + pw * 0.32,
      botA = staffs[0] + 4 * ds,
      botB = staffs[1] + 4 * ds;
    for (let b = 0; b < bars; b++) {
      const gx = sm(a * 2.4 - 0.6 - b * 0.22);
      for (const sb of [0, 1]) {
        const A = T(nx0 + (b + 1) * bw - 2, sb ? staffs[1] : staffs[0]),
          B = T(nx0 + (b + 1) * bw - 2, sb ? botB : botA);
        if (ok(A[0], (A[1] + B[1]) / 2, ds * 2)) {
          sf.moveTo(A[0], A[1]);
          sf.lineTo(B[0], B[1]);
        }
      }
      if (gx < 0.05) continue;
      for (const h of [0, 1]) {
        const n = 6 + b,
          [x, y] = T(nx0 + b * bw + bw * (0.25 + h * 0.45), botA - (n * ds) / 2);
        if (!ok(x, y, ds)) continue;
        nh.moveTo(x + ds * 0.55, y);
        nh.ellipse(x, y, ds * 0.55, ds * 0.38, -0.35, 0, TAU);
        sf.moveTo(x + (n > 8 ? -ds * 0.5 : ds * 0.5), y);
        sf.lineTo(x + (n > 8 ? -ds * 0.5 : ds * 0.5), y + (n > 8 ? ds * 3.2 : -ds * 3.2));
      }
      for (let q = 0; q < 4; q++) {
        const [x, y] = T(nx0 + b * bw + bw * (0.14 + q * 0.2), botB - (3 * ds) / 2);
        if (!ok(x, y, ds)) continue;
        st.moveTo(x + ds * 0.45, y);
        st.ellipse(x, y, ds * 0.45, ds * 0.32, -0.35, 0, TAU);
        sf.moveTo(x + ds * 0.42, y);
        sf.lineTo(x + ds * 0.42, y - ds * 3);
      }
      const [b1x, b1y] = T(nx0 + b * bw + bw * 0.14 + ds * 0.42, botB - (3 * ds) / 2 - ds * 3),
        [b2x, b2y] = T(nx0 + b * bw + bw * 0.74 + ds * 0.42, botB - (3 * ds) / 2 - ds * 3);
      if (ok(b1x, b1y, ds) && ok(b2x, b2y, ds)) {
        st.moveTo(b1x, b1y);
        st.lineTo(b2x, b2y);
        st.lineTo(b2x, b2y + ds * 0.4);
        st.lineTo(b1x, b1y + ds * 0.4);
        st.closePath();
      }
    }
    c.lineWidth = lw * 0.8;
    c.stroke(nh);
    c.stroke(sf);
    c.fillStyle = ink;
    c.fill(st);
    // kettledrums either side, sticks in the accent
    for (const s of [-1, 1]) {
      const f = frame(c, O, X + s * U * 1.02, Y + U * 0.22, U * 0.52, 0);
      c.lineWidth = lw;
      c.beginPath();
      kettle(f);
      c.stroke();
      c.strokeStyle = acc;
      c.beginPath();
      const ph2 = Math.sin(p * 6 + s) * 0.15;
      f.L(-0.32, -0.32 + ph2, 0.1, 0.02);
      f.L(0.32, -0.3 - ph2, -0.08, 0.03);
      c.stroke();
      c.fillStyle = acc;
      c.beginPath();
      for (const [u, v] of [
        [-0.32, -0.32 + ph2],
        [0.32, -0.3 - ph2],
      ]) {
        const [x, y] = f.T(u, v);
        if (ok(x, y, 4)) {
          c.moveTo(x + U * 0.025, y);
          c.arc(x, y, U * 0.025, 0, TAU);
        }
      }
      c.fill();
      c.strokeStyle = ink;
    }
    // the audience, seen from behind, rising to its feet; the crowned head first
    const base = Y + U * 1.12;
    for (let r = 0; r < 3; r++) {
      const fr = 0.62 + r * 0.19,
        n = 7 + r,
        yr = base + r * U * 0.14,
        ws = U * 2.5;
      for (let j = 0; j < n; j++) {
        const king = r == 1 && j == 3,
          g = king ? sm(a * 2.6 - 0.6) : sm(a * 2.2 - 1 - R(j + r * 17, 91) * 0.8),
          x = X - ws / 2 + ((j + 0.5) * ws) / n + (R(j + r * 17, 92) - 0.5) * U * 0.08,
          hr = U * 0.065 * fr,
          hy = yr - U * (0.12 + 0.2 * g) * fr;
        if (!ok(x, hy, hr * 2)) continue;
        const body = ppath([
          [x - hr * 2.4, yr + U * 0.2],
          [x - hr * 2.3, hy + hr * 2.1],
          [x - hr * 1.2, hy + hr * 1.5],
          [x + hr * 1.2, hy + hr * 1.5],
          [x + hr * 2.3, hy + hr * 2.1],
          [x + hr * 2.4, yr + U * 0.2],
        ]);
        if (paper) {
          c.fillStyle = paper;
          c.fill(body);
        }
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.8;
        c.stroke(body);
        c.beginPath();
        c.arc(x, hy, hr, 0, TAU);
        c.fillStyle = paper || ink;
        c.fill();
        c.stroke();
        c.lineWidth = lw * 0.5;
        c.beginPath();
        for (let k = 0; k < 4; k++) {
          c.moveTo(x - hr * 0.8 + k * hr * 0.5, hy - hr * 0.6);
          c.lineTo(x - hr * 0.6 + k * hr * 0.5, hy + hr * 0.7);
        }
        c.stroke();
        if (king) {
          c.fillStyle = acc;
          const cw = hr * 0.95,
            cy3 = hy - hr * 0.75;
          c.beginPath();
          c.moveTo(x - cw, cy3);
          c.lineTo(x - cw, cy3 - hr * 0.7);
          c.lineTo(x - cw * 0.5, cy3 - hr * 0.35);
          c.lineTo(x, cy3 - hr * 0.85);
          c.lineTo(x + cw * 0.5, cy3 - hr * 0.35);
          c.lineTo(x + cw, cy3 - hr * 0.7);
          c.lineTo(x + cw, cy3);
          c.closePath();
          c.fill();
        }
      }
    }
    done(c);
  }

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
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineCap = 'round';
    // rain: drizzle, then torrents, then steady rain as you scroll through
    const ph = cl(sm(a * 1.6 - 0.5) * 0.55 + cl((d + 0.35) * 1.6, 0, 1) * 0.6, 0, 1.15),
      I = ph < 0.7 ? (ph / 0.7) * (ph < 0.35 ? 0.35 : 1) : 1 - (ph - 0.7) * 0.9,
      torrent = ph > 0.5 && ph < 0.85;
    const top = gy - U * 1.55,
      n = Math.round(30 + I * 190),
      slope = 0.12 + (torrent ? 0.12 : 0);
    c.strokeStyle = O.ink2;
    c.lineWidth = Math.max(0.5, (torrent ? 0.85 : 0.6) * sc);
    c.beginPath();
    for (let k = 0; k < n; k++) {
      const x = x0 + R(k, 201) * (x1 - x0),
        f = (R(k, 202) + p * (2.2 + I * 2.5)) % 1,
        y = top + f * (gy - top),
        L = U * (0.04 + 0.12 * I) * (0.7 + 0.6 * R(k, 203));
      if (y + L > gy) continue;
      seg(c, x, y, x - L * slope, y + L, ok, 0, 8);
    }
    c.stroke();
    // clouds massing in from both sides
    const cg = sm(a * 1.4);
    for (let k = 0; k < 4; k++) {
      const s = k % 2 ? 1 : -1,
        cx = X + s * U * (0.35 + 0.4 * (k >> 1)) * (0.6 + 0.4 * cg) + s * (1 - cg) * U * 0.8 + d * U * 0.15 * s,
        cw = U * (1 - 0.15 * (k >> 1)),
        ch = U * 0.3;
      K.cloud(c, O, cx, top + U * 0.05 * (k >> 1), cw, ch, 11 + k * 3, ga * cg);
    }
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    // parched ground, cracked
    c.lineWidth = Math.max(0.8, 1.1 * sc);
    c.beginPath();
    seg(c, x0, gy, x1, gy, ok, 0, 6);
    c.stroke();
    c.lineWidth = lw * 0.7;
    c.beginPath();
    for (let k = 0; k < 26; k++) {
      let x = x0 + R(k, 211) * (x1 - x0),
        y = gy + U * 0.03 + R(k, 212) * U * 0.32,
        an = R(k, 213) * TAU;
      const pts = [[x, y]];
      for (let j = 0; j < 4; j++) {
        an += (R(k * 5 + j, 214) - 0.5) * 1.4;
        x += Math.cos(an) * U * 0.08;
        y += Math.sin(an) * U * 0.025;
        pts.push([x, y]);
      }
      if (Math.hypot((pts[0][0] - X) / (U * 0.5), (pts[0][1] - gy - U * 0.13) / (U * 0.15)) < 1) continue;
      poly(c, pts, ok, 4);
    }
    c.stroke();
    // puddles once the rain is real
    if (I > 0.5) {
      c.strokeStyle = O.ink2;
      c.lineWidth = lw * 0.6;
      c.beginPath();
      for (let k = 0; k < 7; k++) {
        const x = x0 + U * 0.15 + R(k, 221) * (x1 - x0 - U * 0.3),
          y = gy + U * 0.05 + R(k, 222) * U * 0.25,
          r = U * 0.06 * (I - 0.4) * (0.6 + R(k, 223)),
          pr = (p * 2 + R(k, 224)) % 1;
        ell(c, x, y, r * (1 + pr), r * 0.3 * (1 + pr), ok);
      }
      c.stroke();
      c.strokeStyle = ink;
    }
    // the circle scratched round him
    const cx = X,
      cy2 = gy + U * 0.14,
      cg2 = sm(a * 1.8 - 0.2);
    c.strokeStyle = acc;
    c.lineWidth = Math.max(1.2, 2 * sc);
    c.beginPath();
    ell(c, cx, cy2, U * 0.46, U * 0.12, ok, -PI / 2, -PI / 2 + TAU * cg2, 0, 60);
    c.stroke();
    c.strokeStyle = O.ink2;
    c.lineWidth = lw * 0.6;
    c.beginPath();
    ell(c, cx, cy2 + U * 0.012, U * 0.44, U * 0.105, ok, -PI / 2, -PI / 2 + TAU * cg2, 0, 60);
    c.stroke();
    // Honi, robed, arms raised, staff in hand
    const fg = sm(a * 2 - 0.4),
      fx = cx,
      fy = cy2,
      F = U * 0.8;
    if (fg > 0.02) {
      c.globalAlpha = ga * fg;
      c.strokeStyle = ink;
      c.lineWidth = lw;
      const robe = ppath([
        [fx - F * 0.05, fy - F * 0.7],
        [fx + F * 0.07, fy - F * 0.7],
        [fx + F * 0.16, fy - F * 0.02],
        [fx + F * 0.06, fy + F * 0.01],
        [fx - F * 0.08, fy + F * 0.01],
        [fx - F * 0.15, fy - F * 0.03],
      ]);
      if (paper) {
        c.fillStyle = paper;
        c.fill(robe);
      }
      c.stroke(robe);
      c.beginPath();
      for (const u of [-0.07, -0.02, 0.04, 0.09])
        seg(c, fx + F * u * 0.4, fy - F * 0.6, fx + F * u, fy - F * 0.04, ok, 0, 4);
      seg(c, fx - F * 0.07, fy - F * 0.6, fx + F * 0.1, fy - F * 0.6, ok, 0, 3);
      seg(c, fx - F * 0.09, fy - F * 0.55, fx + F * 0.12, fy - F * 0.55, ok, 0, 3);
      c.stroke();
      c.beginPath();
      c.arc(fx + F * 0.01, fy - F * 0.79, F * 0.075, 0, TAU);
      if (paper) {
        c.fillStyle = paper;
        c.fill();
      }
      c.stroke();
      const w2 = Math.sin(p * 2.5) * 0.04;
      c.beginPath();
      seg(c, fx - F * 0.04, fy - F * 0.66, fx - F * 0.2, fy - F * (0.92 + w2), ok, 0, 3);
      seg(c, fx + F * 0.06, fy - F * 0.66, fx + F * 0.21, fy - F * (0.93 - w2), ok, 0, 3);
      c.stroke();
      c.lineWidth = Math.max(1, 1.4 * sc);
      c.beginPath();
      seg(c, fx + F * 0.2, fy - F * (0.98 - w2), fx + F * 0.3, fy + F * 0.02, ok, 0, 4);
      c.stroke();
    }
    done(c);
  }

  /* Abraham's bargain over Sodom: fifty, forty-five, forty, thirty, twenty, ten */
  function sodom(c, O) {
    const { a, p, ok, ink, acc, sc, paper } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      lw = wl(O),
      ga = sm(a * 1.6);
    const U0 = Math.min(O.S * 1.05, O.w * 0.24),
      sp = spot(O, U0 * 2.6, U0 * 2.3),
      U = U0 * sp.k,
      X = sp.x,
      Y = sp.y;
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineCap = 'round';
    const NUM = [50, 45, 40, 30, 20, 10],
      idx = Math.min(5, Math.floor(cl(a * 1.15 - 0.1, 0, 1) * 5.999)),
      N = NUM[idx];
    // the city on its plain, smoke already standing over it
    const by = Y + U * 1.05,
      cw = U * 1.7,
      cx0 = X - cw * 0.42;
    c.lineWidth = lw * 0.8;
    c.strokeStyle = O.ink2;
    c.beginPath();
    for (let k = 0; k < 3; k++) {
      const sx = cx0 + cw * (0.25 + 0.25 * k),
        sg = sm(a * 1.6 - 0.4 - k * 0.15);
      trace(
        c,
        60,
        (t) => [
          sx + Math.sin(t * 9 + d * 3 + k * 2) * U * 0.05 * (1 + t * 2) + t * U * 0.25 * (k - 1),
          by - U * 0.2 - t * U * 1.1 * sg,
        ],
        ok,
        0,
      );
      trace(
        c,
        60,
        (t) => [
          sx + U * 0.04 + Math.sin(t * 9 + d * 3 + k * 2 + 1) * U * 0.05 * (1 + t * 2) + t * U * 0.25 * (k - 1),
          by - U * 0.2 - t * U * 1.0 * sg,
        ],
        ok,
        0,
      );
    }
    c.stroke();
    c.strokeStyle = ink;
    c.lineWidth = lw;
    const wall = [];
    let x = cx0;
    wall.push([x, by]);
    for (let k = 0; k < 9; k++) {
      const tw = U * 0.19,
        tall = k % 3 == 1,
        h = tall ? U * 0.32 : U * 0.18;
      wall.push([x, by - h]);
      for (let m = 0; m < 3; m++) {
        wall.push(
          [x + (tw * m) / 3, by - h - U * 0.035],
          [x + (tw * (m + 0.5)) / 3, by - h - U * 0.035],
          [x + (tw * (m + 0.5)) / 3, by - h],
          [x + (tw * (m + 1)) / 3, by - h],
        );
      }
      x += tw;
      wall.push([x, by - h]);
    }
    wall.push([x, by]);
    const WP = ppath(wall);
    if (paper) {
      c.fillStyle = paper;
      c.fill(WP);
    }
    c.beginPath();
    poly(c, wall, ok, 5);
    c.stroke();
    c.lineWidth = lw * 0.5;
    c.beginPath();
    for (let k = 0; k < 26; k++) {
      const xx = cx0 + R(k, 231) * (x - cx0),
        yy = by - R(k, 232) * U * 0.15;
      seg(c, xx, yy, xx + U * 0.06, yy, ok, 0, 4);
    }
    const gx = cx0 + (x - cx0) * 0.5;
    trace(
      c,
      14,
      (t) => [gx + Math.cos(PI + t * PI) * U * 0.05, by - U * 0.08 + Math.sin(PI + t * PI) * U * 0.05],
      ok,
      0,
    );
    seg(c, gx - U * 0.05, by - U * 0.08, gx - U * 0.05, by, ok, 0, 3);
    seg(c, gx + U * 0.05, by - U * 0.08, gx + U * 0.05, by, ok, 0, 3);
    c.stroke();
    c.lineWidth = Math.max(0.8, 1.1 * sc);
    c.beginPath();
    seg(c, X - U * 1.3, by, X + U * 1.3, by, ok, 0, 6);
    c.stroke();
    // the scales hung from heaven, level
    const pv = [X, Y - U * 0.82],
      sw = Math.sin(p * 1.7) * 0.025,
      hl = U * 0.72,
      ca = Math.cos(sw),
      sa = Math.sin(sw),
      L = [pv[0] - ca * hl, pv[1] - sa * hl],
      Rr = [pv[0] + ca * hl, pv[1] + sa * hl];
    c.lineWidth = lw * 0.8;
    c.beginPath();
    for (let y = pv[1] - U * 0.06; y > Math.max(4, Y - U * 2); y -= U * 0.05)
      ell(c, pv[0], y, U * 0.012, U * 0.025, ok, 0, TAU, 0, 8);
    c.stroke();
    c.lineWidth = Math.max(1.2, 1.9 * sc);
    c.beginPath();
    seg(c, L[0], L[1], Rr[0], Rr[1], ok, 0, 5);
    c.stroke();
    c.beginPath();
    c.lineWidth = lw;
    ell(c, pv[0], pv[1], U * 0.04, U * 0.04, ok);
    seg(c, pv[0], pv[1] - U * 0.04, pv[0], pv[1] - U * 0.16, ok, 0, 3);
    c.stroke();
    const pan = (P0, drop) => {
      const py = P0[1] + drop,
        pw = U * 0.32;
      c.lineWidth = lw * 0.7;
      c.beginPath();
      for (const s of [-1, 0, 1]) seg(c, P0[0], P0[1], P0[0] + s * pw * 0.85, py, ok, 0, 4);
      c.stroke();
      const Pp = new Path2D();
      Pp.moveTo(P0[0] - pw, py);
      Pp.quadraticCurveTo(P0[0], py + U * 0.16, P0[0] + pw, py);
      Pp.closePath();
      if (paper) {
        c.fillStyle = paper;
        c.fill(Pp);
      }
      c.lineWidth = lw;
      if (ok(P0[0], py, pw * 0.3)) c.stroke(Pp);
      return py;
    };
    const lpy = pan(L, U * 0.6),
      rpy = pan(Rr, U * 0.6);
    // left pan: the weight, stamped with the number now on the table
    const ww = U * 0.24,
      wh = U * 0.17,
      WB = ppath([
        [L[0] - ww * 0.5, lpy],
        [L[0] + ww * 0.5, lpy],
        [L[0] + ww * 0.38, lpy - wh],
        [L[0] - ww * 0.38, lpy - wh],
      ]);
    if (paper) {
      c.fillStyle = paper;
      c.fill(WB);
    }
    if (ok(L[0], lpy - wh / 2, ww * 0.5)) {
      c.lineWidth = lw;
      c.stroke(WB);
    }
    c.beginPath();
    c.lineWidth = lw;
    ell(c, L[0], lpy - wh - U * 0.03, U * 0.04, U * 0.03, ok, PI, TAU);
    c.stroke();
    txt(c, O, String(N), L[0], lpy - wh * 0.25, wh * 0.7, acc, 'center', 0);
    // right pan: that many righteous, standing close
    const cols = N > 20 ? 10 : N > 10 ? 7 : 5,
      fs2 = U * 0.042 * (N > 20 ? 0.85 : 1.15);
    c.fillStyle = ink;
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.5, 0.7 * sc);
    const hd = new Path2D(),
      bd = new Path2D();
    for (let k = 0; k < N; k++) {
      const r = Math.floor(k / cols),
        cc = k % cols,
        xx = Rr[0] + (cc - (cols - 1) / 2) * fs2 * 1.25 + (r % 2) * fs2 * 0.3,
        yy = rpy - r * fs2 * 1.5 - fs2 * 0.2;
      if (!ok(xx, yy, fs2)) continue;
      hd.moveTo(xx + fs2 * 0.32, yy - fs2 * 1.05);
      hd.arc(xx, yy - fs2 * 1.05, fs2 * 0.32, 0, TAU);
      bd.moveTo(xx, yy - fs2 * 0.75);
      bd.lineTo(xx, yy);
    }
    c.fill(hd);
    c.stroke(bd);
    // the bargain so far, struck through
    const lx = X - U * 1.28,
      fs = U * 0.15;
    for (let k = 0; k < 6; k++) {
      const yy = Y - U * 0.85 + k * fs * 1.15,
        g = sm(a * 2.2 - 0.3 - k * 0.18);
      if (g < 0.02) continue;
      c.globalAlpha = ga * g;
      txt(c, O, String(NUM[k]), lx, yy, fs, k == idx ? acc : O.ink2, 'center', 0);
      if (k < idx) {
        c.strokeStyle = ink;
        c.lineWidth = lw;
        c.beginPath();
        seg(c, lx - fs * 0.55, yy - fs * 0.28, lx + fs * 0.55, yy - fs * 0.36, ok, 0, 3);
        c.stroke();
      }
    }
    c.globalAlpha = ga;
    // Abraham, palms up, on the hill
    const ax = X - U * 1.0,
      ay = by - U * 0.02,
      F = U * 0.38;
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    seg(c, ax - F * 0.6, ay, ax - F * 0.2, ay - F * 0.18, ok, 0, 3);
    seg(c, ax - F * 0.2, ay - F * 0.18, ax + F * 0.5, ay, ok, 0, 3);
    c.stroke();
    const fy = ay - F * 0.15,
      rb = ppath([
        [ax - F * 0.05, fy - F * 0.6],
        [ax + F * 0.06, fy - F * 0.6],
        [ax + F * 0.13, fy],
        [ax - F * 0.12, fy],
      ]);
    if (paper) {
      c.fillStyle = paper;
      c.fill(rb);
    }
    if (ok(ax, fy - F * 0.3, F * 0.3)) c.stroke(rb);
    c.beginPath();
    c.arc(ax, fy - F * 0.7, F * 0.07, 0, TAU);
    if (paper) {
      c.fillStyle = paper;
      c.fill();
    }
    c.stroke();
    c.beginPath();
    seg(c, ax - F * 0.03, fy - F * 0.55, ax - F * 0.18, fy - F * 0.38, ok, 0, 3);
    seg(c, ax - F * 0.18, fy - F * 0.38, ax - F * 0.27, fy - F * 0.42, ok, 0, 3);
    seg(c, ax + F * 0.04, fy - F * 0.55, ax + F * 0.2, fy - F * 0.4, ok, 0, 3);
    seg(c, ax + F * 0.2, fy - F * 0.4, ax + F * 0.29, fy - F * 0.44, ok, 0, 3);
    for (let k = 0; k < 3; k++)
      seg(c, ax - F * 0.02 + k * F * 0.03, fy - F * 0.5, ax - F * 0.08 + k * F * 0.07, fy - F * 0.04, ok, 0, 4);
    c.stroke();
    done(c);
  }

  /* Rosten's definition: the man who killed both parents, asking the court for mercy as an orphan */
  function orphan(c, O) {
    const { a, p, ok, ink, acc, sc, paper } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      lw = wl(O),
      ga = sm(a * 1.6);
    const U0 = Math.min(O.S * 1.05, O.w * 0.24),
      sp = spot(O, U0 * 2.6, U0 * 2.2),
      U = U0 * sp.k,
      X = sp.x,
      gy = sp.y + U * 0.95;
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineCap = 'round';
    // floorboards in perspective
    c.lineWidth = lw * 0.6;
    c.strokeStyle = O.ink2;
    c.beginPath();
    for (let k = -7; k <= 7; k++) seg(c, X + k * U * 0.1, gy - U * 0.02, X + k * U * 0.2, gy + U * 0.25, ok, 0, 6);
    for (const t of [0, 0.4, 0.75, 1])
      seg(
        c,
        X - U * (1.3 + t * 0.1),
        gy - U * 0.02 + t * U * 0.27,
        X + U * (1.3 + t * 0.1),
        gy - U * 0.02 + t * U * 0.27,
        ok,
        0,
        6,
      );
    c.stroke();
    c.strokeStyle = ink;
    // the bench: raised, panelled, the judge's high-backed chair behind
    const bx = X + U * 0.35,
      bw = U * 1.1,
      bh = U * 0.75,
      btop = gy - bh;
    const chair = ppath([
      [bx - U * 0.18, btop],
      [bx - U * 0.18, btop - U * 0.55],
      [bx - U * 0.1, btop - U * 0.66],
      [bx + U * 0.1, btop - U * 0.66],
      [bx + U * 0.18, btop - U * 0.55],
      [bx + U * 0.18, btop],
    ]);
    if (paper) {
      c.fillStyle = paper;
      c.fill(chair);
    }
    c.lineWidth = lw;
    if (ok(bx, btop - U * 0.3, U * 0.2)) c.stroke(chair);
    c.lineWidth = lw * 0.5;
    c.beginPath();
    for (let k = 1; k < 6; k++)
      seg(
        c,
        bx - U * 0.18 + k * U * 0.06,
        btop - U * 0.6 + (k == 1 || k == 5 ? U * 0.04 : 0),
        bx - U * 0.18 + k * U * 0.06,
        btop,
        ok,
        0,
        5,
      );
    c.stroke();
    const bench = ppath([
      [bx - bw / 2, gy],
      [bx - bw / 2, btop],
      [bx + bw / 2, btop],
      [bx + bw / 2, gy],
    ]);
    if (paper) {
      c.fillStyle = paper;
      c.fill(bench);
    }
    c.lineWidth = Math.max(0.9, 1.3 * sc);
    c.stroke(bench);
    c.lineWidth = lw * 0.8;
    c.beginPath();
    seg(c, bx - bw / 2 - U * 0.05, btop, bx + bw / 2 + U * 0.05, btop, ok, 0, 5);
    seg(c, bx - bw / 2 - U * 0.05, btop + U * 0.04, bx + bw / 2 + U * 0.05, btop + U * 0.04, ok, 0, 5);
    for (let k = 0; k < 3; k++) {
      const px = bx - bw / 2 + U * 0.07 + (k * (bw - U * 0.14)) / 3,
        pw = (bw - U * 0.14) / 3 - U * 0.05;
      poly(
        c,
        [
          [px, btop + U * 0.12],
          [px + pw, btop + U * 0.12],
          [px + pw, gy - U * 0.07],
          [px, gy - U * 0.07],
          [px, btop + U * 0.12],
        ],
        ok,
        5,
      );
    }
    c.stroke();
    // scales of justice carved in the middle panel
    const sx = bx,
      sy = btop + U * 0.38;
    c.lineWidth = lw * 0.7;
    c.beginPath();
    seg(c, sx, sy - U * 0.15, sx, sy + U * 0.12, ok, 0, 3);
    seg(c, sx - U * 0.12, sy - U * 0.11, sx + U * 0.12, sy - U * 0.11, ok, 0, 3);
    for (const s of [-1, 1]) {
      seg(c, sx + s * U * 0.12, sy - U * 0.11, sx + s * U * 0.07, sy, ok, 0, 3);
      seg(c, sx + s * U * 0.12, sy - U * 0.11, sx + s * U * 0.17, sy, ok, 0, 3);
      ell(c, sx + s * U * 0.12, sy, U * 0.055, U * 0.02, ok, 0, PI);
    }
    c.stroke();
    // the gavel, mid-swing, and its block
    const ga2 = -0.5 + 0.45 * Math.sin(p * 3) * 0.5,
      gxp = bx + bw * 0.32,
      gyp = btop - U * 0.02;
    c.lineWidth = lw;
    c.beginPath();
    ell(c, gxp + U * 0.02, gyp, U * 0.07, U * 0.02, ok);
    c.stroke();
    const hx = gxp - U * 0.22,
      hy = gyp - U * 0.03,
      ex = hx + Math.cos(ga2) * U * 0.3,
      ey = hy + Math.sin(ga2) * U * 0.3;
    c.lineWidth = Math.max(1, 1.6 * sc);
    c.beginPath();
    seg(c, hx, hy, ex, ey, ok, 0, 3);
    c.stroke();
    const hd = frame(c, O, ex, ey, U, ga2);
    c.lineWidth = lw;
    if (paper) {
      c.fillStyle = paper;
      c.fill(
        hd.P([
          [-0.03, -0.06],
          [0.03, -0.06],
          [0.03, 0.06],
          [-0.03, 0.06],
        ]),
      );
    }
    c.beginPath();
    hd.L(-0.03, -0.06, 0.03, -0.06);
    hd.L(0.03, -0.06, 0.03, 0.06);
    hd.L(0.03, 0.06, -0.03, 0.06);
    hd.L(-0.03, 0.06, -0.03, -0.06);
    c.stroke();
    // the defendant at the bar rail, black mourning band, hands clasped in plea
    const dx = X - U * 0.65,
      F = U * 0.75,
      dy = gy + U * 0.05,
      fg = sm(a * 2 - 0.4);
    c.globalAlpha = ga * fg;
    const coat = ppath([
      [dx - F * 0.1, dy - F * 0.68],
      [dx + F * 0.1, dy - F * 0.68],
      [dx + F * 0.13, dy - F * 0.3],
      [dx + F * 0.08, dy],
      [dx - F * 0.08, dy],
      [dx - F * 0.13, dy - F * 0.3],
    ]);
    if (paper) {
      c.fillStyle = paper;
      c.fill(coat);
    }
    c.lineWidth = lw;
    if (ok(dx, dy - F * 0.4, F * 0.2)) c.stroke(coat);
    c.beginPath();
    seg(c, dx, dy - F * 0.3, dx, dy, ok, 0, 3);
    c.stroke();
    c.beginPath();
    c.arc(dx, dy - F * 0.79, F * 0.085, 0, TAU);
    if (paper) {
      c.fillStyle = paper;
      c.fill();
    }
    c.stroke();
    c.beginPath();
    seg(c, dx + F * 0.08, dy - F * 0.62, dx + F * 0.2, dy - F * 0.48, ok, 0, 3);
    seg(c, dx + F * 0.2, dy - F * 0.48, dx + F * 0.22, dy - F * 0.6, ok, 0, 3);
    seg(c, dx - F * 0.06, dy - F * 0.62, dx + F * 0.12, dy - F * 0.5, ok, 0, 3);
    seg(c, dx + F * 0.12, dy - F * 0.5, dx + F * 0.2, dy - F * 0.62, ok, 0, 3);
    c.stroke();
    c.fillStyle = ink;
    fillIf(
      c,
      ppath([
        [dx - F * 0.13, dy - F * 0.52],
        [dx - F * 0.1, dy - F * 0.6],
        [dx - F * 0.08, dy - F * 0.58],
        [dx - F * 0.11, dy - F * 0.5],
      ]),
      ok,
      dx - F * 0.1,
      dy - F * 0.55,
      F * 0.05,
    );
    c.fillStyle = acc;
    c.beginPath();
    const tx = dx + F * 0.04,
      ty = dy - F * 0.74 + ((p * 1.5) % 1) * F * 0.12;
    if (ok(tx, ty, F * 0.03)) {
      c.moveTo(tx, ty - F * 0.03);
      c.quadraticCurveTo(tx + F * 0.025, ty + F * 0.01, tx, ty + F * 0.02);
      c.quadraticCurveTo(tx - F * 0.025, ty + F * 0.01, tx, ty - F * 0.03);
    }
    c.fill();
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    seg(c, dx - F * 0.4, dy - F * 0.38, dx + F * 0.38, dy - F * 0.38, ok, 0, 4);
    for (let k = 0; k < 6; k++)
      seg(c, dx - F * 0.36 + k * F * 0.14, dy - F * 0.38, dx - F * 0.36 + k * F * 0.14, dy, ok, 0, 4);
    c.stroke();
    // two empty oval portrait frames on the wall behind him
    for (let k = 0; k < 2; k++) {
      const fx = X - U * 1.15 + k * U * 0.32,
        fy = btop - U * 0.42,
        fw = U * 0.22,
        fh = U * 0.28,
        g = sm(a * 2 - 0.8 - k * 0.15);
      if (g < 0.02) continue;
      c.globalAlpha = ga * g;
      c.lineWidth = lw;
      c.beginPath();
      ell(c, fx, fy, fw / 2, fh / 2, ok, 0, TAU, 0, 30);
      ell(c, fx, fy, fw / 2 - U * 0.025, fh / 2 - U * 0.025, ok, 0, TAU, 0, 30);
      c.stroke();
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      seg(c, fx - fw * 0.25, fy - fh / 2 - U * 0.01, fx + fw * 0.25, fy - fh / 2 - U * 0.01, ok, 0, 3);
      seg(c, fx - fw * 0.35, fy - fh / 2 + U * 0.03, fx + fw * 0.35, fy + fh / 2 - U * 0.03, ok, 0, 4);
      c.stroke();
      c.strokeStyle = ink;
    }
    done(c);
  }

  /* ================================================================ TETRAGRAMMATON ================================================================ */
  /* the pictographs behind each letter */
  function picto(c, l, x, y, s, ok) {
    if (l == 'he') {
      joy(c, x, y + s * 0.48, s * 0.95, ok);
    } else if (l == 'vav') {
      seg(c, x, y + s * 0.48, x, y - s * 0.12, ok, 0, 3);
      trace(c, 18, (t) => [x + Math.cos(t * TAU) * s * 0.16, y - s * 0.28 + Math.sin(t * TAU) * s * 0.16], ok, 0);
    } else {
      // forearm with open hand
      seg(c, x - s * 0.45, y + s * 0.06, x + s * 0.1, y + s * 0.06, ok, 0, 3);
      seg(c, x - s * 0.45, y + s * 0.18, x + s * 0.12, y + s * 0.18, ok, 0, 3);
      trace(c, 8, (t) => [x - s * 0.45 - Math.sin(t * PI) * s * 0.06, y + s * 0.06 + t * s * 0.12], ok, 0);
      trace(
        c,
        14,
        (t) => [
          x + s * 0.1 + Math.sin(t * PI) * s * 0.12,
          y + s * 0.06 - Math.sin(t * PI * 0.5) * s * 0.02 + t * s * 0.12,
        ],
        ok,
        0,
      );
      for (let k = 0; k < 4; k++) {
        const yy = y + s * 0.06 - k * s * 0.06;
        seg(c, x + s * 0.14, yy, x + s * 0.42 - k * s * 0.03, yy - s * 0.08 - k * s * 0.01, ok, 0, 3);
      }
      seg(c, x + s * 0.1, y + s * 0.06, x + s * 0.18, y - s * 0.2, ok, 0, 3);
    }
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
    if (paper) {
      c.fillStyle = paper;
      c.fill(pl);
    }
    const dr = sm(a * 1.6);
    c.lineWidth = Math.max(1, 1.5 * sc);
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
    c.lineWidth = lw * 0.6;
    c.beginPath();
    poly(
      c,
      [
        [x0 + H * 0.12, y0 + H * 0.12],
        [x0 + PW - H * 0.12, y0 + H * 0.12],
        [x0 + PW - H * 0.12, y0 + PH - H * 0.12],
        [x0 + H * 0.12, y0 + PH - H * 0.12],
        [x0 + H * 0.12, y0 + H * 0.12],
      ],
      ok,
    );
    c.stroke();
    // header: read right to left
    const hy = y0 + H * 0.48,
      ag = sm(a * 2 - 0.3);
    c.strokeStyle = acc;
    c.lineWidth = lw;
    c.beginPath();
    const ax1 = X + cw * 1.6,
      ax2 = ax1 - cw * 3.2 * ag;
    arrow(c, ax1, hy, ax2, hy, H * 0.12, ok);
    c.stroke();
    const L = ['yod', 'he', 'vav', 'he'],
      mean = ['hand', 'jubilation', 'hook', 'jubilation'],
      rowY = [y0 + H * 1.35, y0 + H * 2.65, y0 + H * 3.75],
      cols = L.map((l, j) => X + (1.5 - j) * cw);
    for (let j = 0; j < 4; j++) {
      const x = cols[j],
        l = L[j],
        g0 = sm(a * 2.2 - 0.35 - j * 0.1),
        g1 = sm(a * 2.2 - 0.75 - j * 0.1),
        g2 = sm(a * 2.2 - 1.1 - j * 0.1);
      c.globalAlpha = ga;
      c.strokeStyle = O.ink2;
      c.lineWidth = lw * 0.6;
      c.setLineDash([2 * sc, 3 * sc]);
      c.beginPath();
      if (g1 > 0.05)
        seg(c, x, rowY[0] + H * 0.6, x, rowY[0] + H * 0.6 + (rowY[1] - rowY[0] - H * 1.05) * g1, ok, 0, 3);
      if (g2 > 0.05)
        seg(c, x, rowY[1] + H * 0.55, x, rowY[1] + H * 0.55 + (rowY[2] - rowY[1] - H * 0.95) * g2, ok, 0, 3);
      c.stroke();
      c.setLineDash([]);
      if (g0 > 0.02) {
        c.globalAlpha = ga * g0;
        c.strokeStyle = ink;
        c.lineWidth = Math.max(0.9, 1.3 * sc);
        c.beginPath();
        picto(c, l, x, rowY[0], H * 0.85, ok);
        c.stroke();
        txt(c, O, mean[j], x, rowY[0] + H * 0.78, Math.max(8, H * 0.17), O.ink2);
      }
      if (g1 > 0.02) {
        c.globalAlpha = ga * g1;
        c.strokeStyle = ink;
        c.lineWidth = Math.max(1.1, 1.9 * sc);
        c.beginPath();
        paleo(c, l, x - H * 0.34, rowY[1] - H * 0.42, H * 0.84, ok);
        c.stroke();
      }
      if (g2 > 0.02) {
        c.globalAlpha = ga * g2;
        const P = new Path2D(),
          hh = H * 0.9;
        SQ[l](P, x - (ADV[l] * hh) / 2, rowY[2] - hh * 0.42 + (1 - g2) * H * 0.2, hh);
        c.fillStyle = ink;
        fillIf(c, P, ok, x, rowY[2], 0);
        txt(c, O, l, x, rowY[2] + H * 0.85, Math.max(8, H * 0.2), acc);
      }
    }
    done(c);
  }

  /* the name in a triangle of light, as on baroque altars and Goya's 1772 ceiling at the Pilar */
  function glory(c, O) {
    const { a, p, ok, ink, acc, sc, paper } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      lw = wl(O),
      ga = sm(a * 1.6);
    const L0 = Math.min(O.S * 1.0, O.w * 0.2),
      sp = spot(O, L0 * 2.6, L0 * 2.3),
      Ls = L0 * sp.k,
      X = sp.x,
      Y = sp.y + Ls * 0.05,
      rot = d * 0.12,
      gr = sm(a * 1.4);
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineCap = 'round';
    const tri = [0, 1, 2].map((k) => {
      const an = -PI / 2 + (k * TAU) / 3;
      return [X + Math.cos(an) * Ls * 0.62, Y + Math.sin(an) * Ls * 0.62];
    });
    // gilt rays: long straight and short flame-shaped, alternating
    c.lineWidth = lw * 0.75;
    c.beginPath();
    const n = 64;
    for (let i = 0; i < n; i++) {
      const an = rot + (i / n) * TAU,
        l1 = Ls * (i % 2 ? 0.95 : 1.32 + 0.12 * R(i, 301)) * gr,
        l0 = Ls * 0.5;
      if (l1 < l0 * 1.1) continue;
      if (i % 2)
        trace(
          c,
          22,
          (t) => {
            const r = l0 + (l1 - l0) * t,
              wv = Math.sin(t * 10 + p * 3 + i) * Ls * 0.02 * t;
            return [X + Math.cos(an) * r - Math.sin(an) * wv, Y + Math.sin(an) * r + Math.cos(an) * wv];
          },
          ok,
          0,
        );
      else
        seg(
          c,
          X + Math.cos(an) * l0,
          Y + Math.sin(an) * l0,
          X + Math.cos(an) * l1,
          Y + Math.sin(an) * l1,
          ok,
          0,
          6,
        );
    }
    c.stroke();
    c.strokeStyle = acc;
    c.lineWidth = lw * 0.5;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const an = rot + ((i + 0.5) / n) * TAU,
        l1 = Ls * 0.72 * gr,
        l0 = Ls * 0.5;
      if (l1 > l0)
        seg(
          c,
          X + Math.cos(an) * l0,
          Y + Math.sin(an) * l0,
          X + Math.cos(an) * l1,
          Y + Math.sin(an) * l1,
          ok,
          0,
          5,
        );
    }
    c.stroke();
    // cloud banks
    K.cloud(c, O, X - Ls * 0.6 - d * Ls * 0.15, Y + Ls * 0.82, Ls * 1.2, Ls * 0.32, 23, ga * gr);
    K.cloud(c, O, X + Ls * 0.62 + d * Ls * 0.1, Y + Ls * 0.9, Ls * 1.05, Ls * 0.3, 27, ga * gr);
    K.cloud(c, O, X + Ls * 1.0, Y - Ls * 0.15, Ls * 0.6, Ls * 0.22, 31, ga * gr * 0.9);
    c.globalAlpha = ga;
    const TP = ppath(tri);
    if (paper) {
      c.fillStyle = paper;
      c.fill(TP);
    }
    c.strokeStyle = acc;
    c.lineWidth = Math.max(1.3, 2.2 * sc);
    c.beginPath();
    poly(c, tri.concat([tri[0]]), ok);
    c.stroke();
    const tri2 = tri.map(([x, y]) => [X + (x - X) * 0.86, Y + (y - Y) * 0.86]);
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    poly(c, tri2.concat([tri2[0]]), ok);
    c.stroke();
    const H = Ls * 0.17,
      lt = yhwh(X, Y - H * 0.2, H, 0.16);
    c.fillStyle = ink;
    for (const q of lt) {
      const g = sm(a * 2.4 - 0.6 - q.k * 0.2);
      if (g < 0.02) continue;
      c.globalAlpha = ga * g;
      fillIf(c, q.P, ok, q.x + q.adv / 2, Y, 0);
    }
    done(c);
  }

  /* Qumran: square-script column, the Name alone in the old paleo-Hebrew letters; and the silver amulet of Ketef Hinnom */
  function scroll(c, O) {
    const { a, p, ok, ink, acc, sc, paper } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      lw = wl(O),
      ga = sm(a * 1.6);
    const W0 = Math.min(O.S * 2.1, O.w * 0.38),
      sp = spot(O, W0, W0 * 0.68),
      Ws = W0 * sp.k,
      Hs = Ws * 0.5,
      X = sp.x,
      Y = sp.y - Ws * 0.06,
      op = 0.35 + 0.65 * sm(a * 1.5),
      half = Ws * 0.45 * op;
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineCap = 'round';
    const x0 = X - half,
      x1 = X + half,
      y0 = Y - Hs / 2,
      y1 = Y + Hs / 2;
    const bot = [];
    for (let k = 0; k <= 30; k++) {
      const t = k / 30;
      bot.push([x1 - (x1 - x0) * t, y1 + (R(k, 315) - 0.3) * Hs * 0.05]);
    }
    const sheet = ppath([[x0, y0], [x1, y0], ...bot]);
    if (paper) {
      c.fillStyle = paper;
      c.fill(sheet);
    }
    c.lineWidth = lw;
    c.beginPath();
    seg(c, x0, y0, x1, y0, ok, 0, 6);
    poly(c, bot, ok, 5);
    c.stroke();
    // text: letters hang from the ruled lines; two columns, right to left
    const lh = Hs * 0.085,
      nl = 9,
      colW = (x1 - x0 - Hs * 0.3) / 2,
      mark = new Path2D(),
      rule = new Path2D(),
      name = new Path2D(),
      nameAt = [
        [0, 3],
        [1, 6],
        [0, 7],
      ];
    for (let col = 0; col < 2; col++) {
      const cr = x1 - Hs * 0.12 - col * (colW + Hs * 0.08),
        cl0 = cr - colW;
      if (colW < lh * 3) continue;
      for (let ln = 0; ln < nl; ln++) {
        const y = y0 + Hs * 0.14 + ln * lh;
        if (y > y1 - lh * 0.6) break;
        rule.moveTo(cl0, y);
        rule.lineTo(cr, y);
        let x = cr,
          k = 0;
        const hasName = nameAt.some(([c2, l2]) => c2 == col && l2 == ln),
          nx = cr - colW * (0.3 + 0.3 * R(ln + col * 9, 321));
        while (x > cl0 + lh * 0.3) {
          const id = ln * 97 + col * 31 + k++;
          if (hasName && x < nx + lh * 0.1 && x > nx - lh * 2.4) {
            let xx = nx;
            for (const l of ['yod', 'he', 'vav', 'he']) {
              paleo(name, l, xx - lh * 0.55, y + lh * 0.05, lh * 0.62, ok);
              xx -= lh * 0.6;
            }
            x = nx - lh * 2.6;
            continue;
          }
          const gw = lh * (0.28 + 0.2 * R(id, 322));
          if (R(id, 323) < 0.16) {
            x -= lh * 0.3;
            continue;
          }
          if (ok(x - gw / 2, y + lh * 0.25, lh * 0.3)) {
            const t = R(id, 324);
            mark.moveTo(x, y + lh * 0.06);
            mark.lineTo(x - gw, y + lh * 0.06);
            if (t < 0.4) {
              mark.moveTo(x - gw * 0.15, y + lh * 0.06);
              mark.lineTo(x - gw * 0.15, y + lh * 0.48);
            } else if (t < 0.7) {
              mark.moveTo(x - gw * 0.85, y + lh * 0.06);
              mark.lineTo(x - gw * 0.85, y + lh * 0.42);
              mark.moveTo(x - gw * 0.15, y + lh * 0.06);
              mark.lineTo(x - gw * 0.15, y + lh * 0.48);
            } else {
              mark.moveTo(x - gw * 0.2, y + lh * 0.06);
              mark.lineTo(x - gw * 0.25, y + lh * 0.48);
              mark.lineTo(x - gw * 0.9, y + lh * 0.48);
            }
          }
          x -= gw + lh * 0.08;
        }
      }
    }
    c.save();
    c.clip(sheet);
    c.globalAlpha = ga * 0.35;
    c.strokeStyle = O.ink2;
    c.lineWidth = lw * 0.4;
    c.stroke(rule);
    c.globalAlpha = ga * sm(a * 1.8 - 0.4);
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.6, lw * 0.9);
    c.stroke(mark);
    c.strokeStyle = acc;
    c.lineWidth = Math.max(0.9, lw * 1.4);
    c.stroke(name);
    c.restore();
    c.globalAlpha = ga;
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    for (let k = 0; k < 3; k++) {
      const hx = x0 + (x1 - x0) * (0.2 + 0.3 * k) + R(k, 331) * Hs * 0.1,
        hy = y0 + Hs * (0.3 + 0.4 * R(k, 332)),
        hr = Hs * (0.03 + 0.03 * R(k, 333));
      trace(
        c,
        14,
        (t) => {
          const an = t * TAU;
          return [hx + Math.cos(an) * hr * (1 + 0.3 * Math.sin(an * 3 + k)), hy + Math.sin(an) * hr * 0.7];
        },
        ok,
        0,
      );
    }
    c.stroke();
    // rolled ends
    for (const s of [-1, 1]) {
      const rx = s < 0 ? x0 : x1,
        rw = Hs * 0.07,
        rr = ppath([
          [rx - rw, y0 - Hs * 0.03],
          [rx + rw, y0 - Hs * 0.03],
          [rx + rw, y1 + Hs * 0.03],
          [rx - rw, y1 + Hs * 0.03],
        ]);
      if (paper) {
        c.fillStyle = paper;
        c.fill(rr);
      }
      c.lineWidth = lw;
      c.beginPath();
      seg(c, rx - rw, y0 - Hs * 0.03, rx - rw, y1 + Hs * 0.03, ok, 0, 6);
      seg(c, rx + rw, y0 - Hs * 0.03, rx + rw, y1 + Hs * 0.03, ok, 0, 6);
      ell(c, rx, y0 - Hs * 0.03, rw, rw * 0.35, ok);
      ell(c, rx, y1 + Hs * 0.03, rw, rw * 0.35, ok, 0, PI);
      c.stroke();
      c.lineWidth = lw * 0.5;
      c.beginPath();
      for (let k = 1; k < 4; k++) seg(c, rx - rw + (k * rw) / 2, y0, rx - rw + (k * rw) / 2, y1, ok, 0, 8);
      ell(c, rx, y0 - Hs * 0.03, rw * 0.5, rw * 0.17, ok);
      c.stroke();
    }
    // the silver amulet: a tiny rolled strip, part unrolled, scratched with lines
    const ag = sm(a * 2 - 0.8);
    if (ag > 0.02) {
      const ax = X + half * 0.55,
        ay = y1 + Hs * 0.32,
        As = Hs * 0.55 * ag,
        f = frame(c, O, ax, ay, As, -0.12 + d * 0.05);
      c.globalAlpha = ga * ag;
      c.lineWidth = lw;
      c.strokeStyle = ink;
      const strip = [
        [-0.05, -0.07],
        [0.55, -0.06],
        [0.56, 0.07],
        [-0.05, 0.08],
      ];
      if (paper) {
        c.fillStyle = paper;
        c.fill(f.P(strip));
      }
      c.beginPath();
      f.L(-0.05, -0.07, 0.55, -0.06);
      f.L(0.55, -0.06, 0.56, 0.07);
      f.L(0.56, 0.07, -0.05, 0.08);
      c.stroke();
      c.lineWidth = lw * 0.5;
      c.beginPath();
      for (let k = 0; k < 4; k++) {
        const v = -0.045 + k * 0.032;
        for (let m = 0; m < 8; m++) {
          const u = 0.02 + m * 0.065;
          f.L(u, v, u + 0.045, v + 0.004 * Math.sin(m * 3 + k));
        }
      }
      c.stroke();
      c.lineWidth = lw;
      c.beginPath();
      f.E(-0.08, 0, 0.05, 0.1, 0, TAU, 20);
      f.C((t) => {
        const an = t * TAU * 2.2,
          r = 0.045 * (1 - t * 0.8);
        return [-0.08 + Math.cos(an) * r, Math.sin(an) * r * 2];
      }, 30);
      f.L(-0.08, -0.1, -0.24, -0.09);
      f.L(-0.08, 0.1, -0.24, 0.11);
      f.E(-0.24, 0.01, 0.05, 0.1, PI / 2, PI * 1.5, 12);
      c.stroke();
      txt(c, O, 'Ketef Hinnom', ax + As * 0.25, ay + Hs * 0.16, Math.max(8, Hs * 0.055), O.ink2);
    }
    done(c);
  }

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
    c.globalAlpha = ga;
    c.lineCap = 'round';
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
    const sk = Math.min((Ws * 0.9) / (mxx - mnx), (Hs * 0.86) / (mxy - mny)),
      M = (x, y) => [X + (x - (mnx + mxx) / 2) * sk, Y + (y - (mny + mxy) / 2) * sk];
    // the forest canopy from above
    const tg = sm(a * 1.6),
      gs = Ws / 15,
      crowns = new Path2D(),
      sh = new Path2D();
    for (let j = 0; j < 11; j++)
      for (let i = 0; i < 16; i++) {
        const x = x0 + i * gs + (j % 2) * gs * 0.5 + (R(i + j * 20, 411) - 0.5) * gs * 0.5,
          y = y0 + j * gs * 0.68 + (R(i + j * 20, 412) - 0.5) * gs * 0.4;
        if (x > x0 + Ws || y > y0 + Hs) continue;
        const g = sm(tg * 2.2 - Math.hypot((x - X) / Ws, (y - Y) / Hs) * 1.6),
          r = gs * (0.38 + 0.18 * R(i + j * 20, 413)) * g;
        if (r < 1 || !ok(x, y, r)) continue;
        crowns.moveTo(x + r, y);
        for (let k = 1; k <= 14; k++) {
          const an = (k / 14) * TAU,
            q = r * (1 + 0.13 * Math.sin(an * 5 + i + j));
          crowns.lineTo(x + Math.cos(an) * q, y + Math.sin(an) * q);
        }
        sh.moveTo(x + r * 0.2, y + r * 0.55);
        sh.lineTo(x + r * 0.6, y + r * 0.15);
        sh.moveTo(x - r * 0.1, y + r * 0.7);
        sh.lineTo(x + r * 0.65, y - r * 0.05);
      }
    if (paper) {
      c.fillStyle = paper;
      c.fill(crowns);
    }
    c.strokeStyle = O.ink2;
    c.lineWidth = lw * 0.7;
    c.stroke(crowns);
    c.lineWidth = lw * 0.5;
    c.stroke(sh);
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    poly(
      c,
      [
        [x0, y0],
        [x0 + Ws, y0],
        [x0 + Ws, y0 + Hs],
        [x0, y0 + Hs],
        [x0, y0],
      ],
      ok,
      6,
    );
    c.stroke();
    // the sun, and the cloud drifting over it
    const sx = x0 + Ws * 0.9,
      sy = y0 + Hs * 0.1,
      sr = Ws * 0.04;
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    circ(c, sx, sy, sr, ok);
    for (let k = 0; k < 12; k++) {
      const an = (k / 12) * TAU;
      seg(
        c,
        sx + Math.cos(an) * sr * 1.35,
        sy + Math.sin(an) * sr * 1.35,
        sx + Math.cos(an) * sr * 1.9,
        sy + Math.sin(an) * sr * 1.9,
        ok,
        0,
        3,
      );
    }
    c.stroke();
    K.cloud(
      c,
      O,
      sx - Ws * 0.04 + (0.5 - sm(a * 1.5)) * Ws * 0.25 + d * Ws * 0.1,
      sy + sr * 1.6,
      Ws * 0.22,
      Ws * 0.09,
      41,
      ga,
    );
    c.globalAlpha = ga;
    // the intended straight lines, dashed
    const tr = sm(a * 1.5 - 0.15);
    c.strokeStyle = O.ink2;
    c.lineWidth = lw * 0.7;
    c.setLineDash([4 * sc, 4 * sc]);
    c.beginPath();
    for (const t of TRACKS) {
      const A = M(...t[0]),
        B = M(...t[12]),
        an = Math.atan2(B[1] - A[1], B[0] - A[0]);
      seg(c, A[0], A[1], A[0] + Math.cos(an) * Ws * 0.5 * tr, A[1] + Math.sin(an) * Ws * 0.5 * tr, ok, 0, 5);
    }
    c.stroke();
    c.setLineDash([]);
    // the walked tracks
    TRACKS.forEach((t, k) => {
      const sun = k == 0,
        m = Math.max(2, Math.floor((t.length - 1) * cl(tr + d * 0.15, 0, 1)));
      c.strokeStyle = sun ? ink : acc;
      c.lineWidth = Math.max(0.9, (sun ? 1.1 : 1.3) * sc);
      c.beginPath();
      trace(c, m, (u) => M(...t[Math.round(u * m)]), ok, 0);
      c.stroke();
      const [hx, hy] = M(...t[m]);
      c.fillStyle = sun ? ink : acc;
      c.beginPath();
      if (ok(hx, hy, 4 * sc)) c.arc(hx, hy, 2.6 * sc, 0, TAU);
      c.fill();
      const [fx, fy] = M(...t[0]);
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.beginPath();
      seg(c, fx, fy, fx, fy - Ws * 0.05, ok, 0, 3);
      c.stroke();
      c.fillStyle = sun ? ink : acc;
      c.beginPath();
      if (ok(fx, fy - Ws * 0.04, Ws * 0.02)) {
        c.moveTo(fx, fy - Ws * 0.05);
        c.lineTo(fx + Ws * 0.03, fy - Ws * 0.04);
        c.lineTo(fx, fy - Ws * 0.03);
      }
      c.fill();
    });
    const bx = x0 + Ws * 0.05,
      byy = y0 + Hs * 0.94,
      bl = Ws * 0.12;
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    seg(c, bx, byy, bx + bl, byy, ok, 0, 4);
    seg(c, bx, byy - 3 * sc, bx, byy + 3 * sc, ok, 0, 2);
    seg(c, bx + bl, byy - 3 * sc, bx + bl, byy + 3 * sc, ok, 0, 2);
    c.stroke();
    txt(c, O, '100 m', bx + bl / 2, byy - 4 * sc, Math.max(8, Ws * 0.028), O.ink2);
    done(c);
  }

  /* los: the Old Norse root of "lost", an army disbanding, each soldier walking off on his own road home */
  function los(c, O) {
    const { a, p, ok, ink, acc, sc, paper } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      lw = wl(O),
      ga = sm(a * 1.6);
    const U0 = Math.min(O.S * 1.0, O.w * 0.2),
      sp = spot(O, U0 * 2.8, U0 * 2.1),
      U = U0 * sp.k,
      X = sp.x,
      Y = sp.y;
    c.globalAlpha = ga;
    c.lineCap = 'round';
    const hz = Y - U * 0.75;
    c.strokeStyle = O.ink2;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    trace(
      c,
      80,
      (t) => [X - U * 1.4 + t * U * 2.8, hz - U * 0.08 * Math.sin(t * 5.5 + 1) - U * 0.05 * Math.sin(t * 13)],
      ok,
      0,
    );
    trace(c, 80, (t) => [X - U * 1.4 + t * U * 2.8, hz + U * 0.12 - U * 0.05 * Math.sin(t * 4 + 3)], ok, 0);
    c.stroke();
    const homes = [
      [-1.15, -0.55],
      [-0.2, -0.68],
      [0.75, -0.62],
      [1.2, -0.1],
      [1.1, 0.65],
      [0.15, 0.85],
      [-0.95, 0.72],
    ].map(([u, v]) => [X + u * U, Y + v * U]);
    homes.forEach(([hx, hy], k) => {
      const s = U * (0.09 + (0.03 * (hy - Y + U)) / (2 * U)),
        g = sm(a * 2 - 0.6 - k * 0.05);
      if (g < 0.02) return;
      c.globalAlpha = ga * g;
      const hs = ppath([
        [hx - s, hy],
        [hx - s, hy - s * 0.8],
        [hx, hy - s * 1.5],
        [hx + s, hy - s * 0.8],
        [hx + s, hy],
      ]);
      if (paper) {
        c.fillStyle = paper;
        c.fill(hs);
      }
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.8;
      if (ok(hx, hy - s * 0.6, s)) c.stroke(hs);
      c.beginPath();
      seg(c, hx - s * 0.25, hy, hx - s * 0.25, hy - s * 0.45, ok, 0, 2);
      seg(c, hx + s * 0.25, hy, hx + s * 0.25, hy - s * 0.45, ok, 0, 2);
      seg(c, hx - s * 0.25, hy - s * 0.45, hx + s * 0.25, hy - s * 0.45, ok, 0, 2);
      c.stroke();
      c.strokeStyle = O.ink2;
      c.lineWidth = lw * 0.6;
      c.beginPath();
      trace(
        c,
        16,
        (t) => [hx + s * 0.5 + Math.sin(t * 6 + p * 3 + k) * s * 0.15, hy - s * 1.2 - t * s * 1.2],
        ok,
        0,
      );
      c.stroke();
    });
    c.globalAlpha = ga;
    const fx = X - U * 0.2,
      fy = Y + U * 0.05,
      sxp = U * 0.16,
      syp = U * 0.15,
      F = U * 0.26,
      spears = new Path2D(),
      trail = new Path2D(),
      men = new Path2D(),
      heads = new Path2D();
    for (let k = 0; k < 12; k++) {
      const i = k % 4,
        j = (k / 4) | 0,
        sx = fx + (i - 1.5) * sxp + j * U * 0.04,
        sy = fy + (j - 1) * syp,
        home = homes[k % 7],
        g = cl(sm(a * 1.5 - 0.2 - R(k, 421) * 0.55) + d * 0.25, 0, 1);
      const cx1 = sx + (home[0] - sx) * 0.3 + (R(k, 422) - 0.5) * U * 0.9,
        cy1 = sy + (home[1] - sy) * 0.3 + (R(k, 423) - 0.5) * U * 0.7,
        cx2 = sx + (home[0] - sx) * 0.7 + (R(k, 424) - 0.5) * U * 0.8,
        cy2 = sy + (home[1] - sy) * 0.7 + (R(k, 425) - 0.5) * U * 0.6;
      const B = (t) => {
          const s = 1 - t;
          return [
            s * s * s * sx + 3 * s * s * t * cx1 + 3 * s * t * t * cx2 + t * t * t * home[0],
            s * s * s * sy +
              3 * s * s * t * cy1 +
              3 * s * t * t * cy2 +
              t * t * t * home[1] +
              U * 0.05 * Math.sin(t * 12 + k),
          ];
        },
        ge = g * 0.9;
      for (let m = 1; m <= 36; m++) {
        const t = (m / 36) * ge;
        if (t < 0.02) continue;
        const [x, y] = B(t);
        if (ok(x, y, 2)) {
          trail.moveTo(x + 1.1 * sc, y);
          trail.arc(x, y, 1.1 * sc, 0, TAU);
        }
      }
      const fall = sm(g * 6),
        an = -PI / 2 + fall * (PI / 2 - 0.3 + R(k, 426) * 0.4),
        sl = F * 1.5,
        squ = fall > 0.5 ? 0.4 : 1;
      if (ok(sx, sy, F)) {
        const bx = sx + F * 0.1 * (1 - fall),
          bY = sy - (fall < 0.5 ? F * 0.05 : 0),
          tx = bx + Math.cos(an) * sl,
          ty = bY + Math.sin(an) * sl * squ;
        spears.moveTo(bx, bY);
        spears.lineTo(tx, ty);
        spears.moveTo(tx, ty);
        spears.lineTo(tx - Math.cos(an + 0.25) * F * 0.15, ty - Math.sin(an + 0.25) * F * 0.15 * squ);
      }
      const [mx, my] = g < 0.02 ? [sx, sy] : B(ge),
        sc2 = 0.8 + 0.25 * ((my - Y + U) / (2 * U)),
        f = F * sc2,
        stp = Math.sin(p * 14 + k * 1.3) * (g > 0.02 && g < 0.98 ? f * 0.08 : 0);
      if (!ok(mx, my - f * 0.5, f * 0.6)) continue;
      men.moveTo(mx, my - f * 0.72);
      men.lineTo(mx, my - f * 0.35);
      men.lineTo(mx - f * 0.1 - stp, my);
      men.moveTo(mx, my - f * 0.35);
      men.lineTo(mx + f * 0.1 + stp, my);
      men.moveTo(mx, my - f * 0.62);
      men.lineTo(mx - f * 0.14, my - f * 0.4);
      men.moveTo(mx, my - f * 0.62);
      men.lineTo(mx + f * 0.12, my - f * 0.4);
      heads.moveTo(mx + f * 0.09, my - f * 0.82);
      heads.arc(mx, my - f * 0.82, f * 0.09, 0, TAU);
      men.moveTo(mx - f * 0.12, my - f * 0.86);
      men.lineTo(mx + f * 0.12, my - f * 0.86);
    }
    c.fillStyle = acc;
    c.fill(trail);
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.7, 1 * sc);
    c.stroke(spears);
    c.lineWidth = lw;
    c.stroke(men);
    if (paper) {
      c.fillStyle = paper;
      c.fill(heads);
    }
    c.stroke(heads);
    done(c);
  }

  /* ================================================================ MOSH PITS ================================================================ */
  /* crowd seen from directly above: shoulders as ellipses across the facing, a head on top */
  const CROWD = (() => {
    const pts = [],
      g = 0.083;
    for (let j = -14; j <= 14; j++)
      for (let i = -18; i <= 18; i++) {
        const x = (i + (j % 2 ? 0.5 : 0)) * g + (R(i * 31 + j, 501) - 0.5) * g * 0.45,
          y = j * g * 0.82 + (R(i * 31 + j, 502) - 0.5) * g * 0.4;
        pts.push([x, y, R(i * 31 + j, 503) * TAU, R(i * 31 + j, 504)]);
      }
    return pts;
  })();
  function person(sh, hd, x, y, r, f, arm, ok) {
    if (!ok(x, y, r * 2.5)) return;
    const ca = Math.cos(f),
      sa = Math.sin(f),
      ex = x - ca * r * 0.3,
      ey = y - sa * r * 0.3;
    sh.moveTo(ex + Math.cos(f + PI / 2) * r * 2.1, ey + Math.sin(f + PI / 2) * r * 2.1);
    sh.ellipse(ex, ey, r * 2.1, r * 0.95, f + PI / 2, 0, TAU);
    if (arm) {
      sh.moveTo(x + sa * r * 1.9, y - ca * r * 1.9);
      sh.lineTo(x + sa * r * 3.2 + ca * r * 0.9, y - ca * r * 3.2 + sa * r * 0.9);
    }
    hd.moveTo(x + r, y);
    hd.arc(x, y, r, 0, TAU);
  }
  function stageTop(c, O, X, y, w, U) {
    const { ok, ink, sc, paper } = O,
      lw = wl(O);
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.9, 1.3 * sc);
    c.beginPath();
    seg(c, X - w / 2, y, X + w / 2, y, ok, 0, 6);
    seg(c, X - w / 2, y - U * 0.12, X + w / 2, y - U * 0.12, ok, 0, 6);
    c.stroke();
    c.lineWidth = lw * 0.6;
    c.beginPath();
    for (let x = X - w / 2; x < X + w / 2; x += U * 0.07) seg(c, x, y - U * 0.12, x, y, ok, 0, 4);
    c.stroke();
    c.lineWidth = lw;
    c.beginPath();
    seg(c, X - w * 0.46, y + U * 0.07, X + w * 0.46, y + U * 0.07, ok, 0, 6);
    for (let x = X - w * 0.46; x <= X + w * 0.46; x += U * 0.18) seg(c, x, y + U * 0.03, x, y + U * 0.1, ok, 0, 3);
    c.stroke();
    for (const s of [-0.3, -0.1, 0.1, 0.3]) {
      const mx = X + s * w,
        P = ppath([
          [mx - U * 0.09, y - U * 0.13],
          [mx + U * 0.09, y - U * 0.13],
          [mx + U * 0.06, y - U * 0.24],
          [mx - U * 0.06, y - U * 0.24],
        ]);
      if (paper) {
        c.fillStyle = paper;
        c.fill(P);
      }
      if (ok(mx, y - U * 0.18, U * 0.1)) {
        c.lineWidth = lw;
        c.stroke(P);
      }
    }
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
      r0 = Math.max(0.9 * sc, RX / 95);
    c.globalAlpha = ga;
    stageTop(c, O, X, Y - RY * 1.12, RX * 2, RX * 0.42);
    const sh = new Path2D(),
      hd = new Path2D(),
      rs = new Path2D(),
      rh = new Path2D();
    for (const [u, v, f, q] of CROWD) {
      const rr = Math.hypot(u, v / 0.85);
      if (rr > 1.02 || rr < 0.62) continue;
      if (q > a * 1.2) continue;
      person(sh, hd, X + u * RX, Y + v * RY, r0 * (0.9 + 0.2 * q), -PI / 2 + (q - 0.5) * 1.2, 0, ok);
    }
    // the runners: a counter-clockwise ring with an open centre, right arms swinging out
    const nr = 46,
      om = 1.6;
    for (let k = 0; k < nr; k++) {
      const g = sm(a * 1.8 - 0.3 - R(k, 511) * 0.5);
      if (g < 0.05) continue;
      const rr = 0.36 + 0.14 * R(k, 512),
        th = (k / nr) * TAU + R(k, 513) * 0.1 - om * d,
        x = X + Math.cos(th) * RX * rr,
        y = Y + Math.sin(th) * RY * rr,
        vx = Math.sin(th) * RX,
        vy = -Math.cos(th) * RY;
      person(rs, rh, x, y, r0, Math.atan2(vy, vx), 1, ok);
    }
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.7;
    if (paper) {
      c.fillStyle = paper;
      c.fill(sh);
    }
    c.stroke(sh);
    c.fillStyle = ink;
    c.fill(hd);
    if (paper) {
      c.fillStyle = paper;
      c.fill(rs);
    }
    c.lineWidth = lw * 0.9;
    c.stroke(rs);
    c.fillStyle = ink;
    c.fill(rh);
    // the velocity field over the frame, as in the physicists' video analysis
    const vg = sm(a * 2 - 0.8);
    if (vg > 0.02) {
      c.globalAlpha = ga * vg;
      c.strokeStyle = acc;
      c.lineWidth = Math.max(0.7, 1 * sc);
      c.beginPath();
      for (let j = -4; j <= 4; j++)
        for (let i = -6; i <= 6; i++) {
          const u = (i / 6) * 0.85,
            v = (j / 4) * 0.8,
            rr = Math.hypot(u, v);
          if (rr > 0.82) continue;
          const m = Math.exp(-(((rr - 0.43) / 0.14) ** 2)) * 0.9 + 0.05,
            th = Math.atan2(v, u),
            x = X + u * RX,
            y = Y + v * RY,
            L = RX * 0.13 * m;
          const ux = Math.sin(th),
            uy = (-Math.cos(th) * RY) / RX,
            nl = Math.hypot(ux, uy) || 1;
          arrow(c, x, y, x + (ux / nl) * L, y + (uy / nl) * L, Math.max(2.5, L * 0.35), ok);
        }
      c.stroke();
    }
    c.globalAlpha = ga * vg;
    c.strokeStyle = acc;
    c.lineWidth = Math.max(1, 1.4 * sc);
    c.setLineDash([5 * sc, 5 * sc]);
    c.beginPath();
    trace(
      c,
      70,
      (t) => {
        const th = -0.4 - t * PI * 1.5 - d * 0.8;
        return [X + Math.cos(th) * RX * 0.22, Y + Math.sin(th) * RY * 0.22];
      },
      ok,
      0,
    );
    c.stroke();
    c.setLineDash([]);
    {
      const th = -0.4 - PI * 1.5 - d * 0.8,
        x = X + Math.cos(th) * RX * 0.22,
        y = Y + Math.sin(th) * RY * 0.22,
        tx = Math.sin(th) * RX,
        ty = -Math.cos(th) * RY,
        l = Math.hypot(tx, ty);
      c.beginPath();
      arrow(
        c,
        x - (tx / l) * 2,
        y - (ty / l) * 2,
        x + (tx / l) * RX * 0.05,
        y + (ty / l) * RX * 0.05,
        RX * 0.05,
        ok,
      );
      c.stroke();
    }
    done(c);
  }

  /* the mosh pit as a gas: random velocities, speeds following Maxwell-Boltzmann */
  function gas(c, O) {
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
      r0 = Math.max(0.9 * sc, RX / 95);
    c.globalAlpha = ga;
    stageTop(c, O, X, Y - RY * 1.12, RX * 2, RX * 0.42);
    const sh = new Path2D(),
      hd = new Path2D(),
      ash = new Path2D(),
      ahd = new Path2D(),
      arr = [],
      speeds = [];
    for (const [u, v, f, q] of CROWD) {
      const rr = Math.hypot(u, v / 0.85);
      if (rr > 1.02) continue;
      if (q > a * 1.2) continue;
      if (rr < 0.5) {
        const s2 = Math.sqrt(-2 * Math.log(1 - R(u * 97 + v * 31, 521) * 0.995)) * 0.5,
          vx = Math.cos(f) * s2,
          vy = Math.sin(f) * s2;
        speeds.push(s2);
        let x = u + vx * d * 0.35,
          y = v / 0.85 + vy * d * 0.35;
        const r = Math.hypot(x, y);
        if (r > 0.48) {
          const k = (0.96 - r) / r;
          x *= k;
          y *= k;
        }
        if (R(u * 13 + v * 7, 522) > 0.62) continue;
        const px = X + x * RX,
          py = Y + y * RY;
        person(ash, ahd, px, py, r0, f + Math.sin(p * 5 + q * 9) * 0.5, 0, ok);
        arr.push([px, py, vx, vy]);
      } else person(sh, hd, X + u * RX, Y + v * RY, r0 * (0.9 + 0.2 * q), -PI / 2 + (q - 0.5) * 1.1, 0, ok);
    }
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.7;
    if (paper) {
      c.fillStyle = paper;
      c.fill(sh);
    }
    c.stroke(sh);
    c.fillStyle = ink;
    c.fill(hd);
    if (paper) {
      c.fillStyle = paper;
      c.fill(ash);
    }
    c.lineWidth = lw * 0.9;
    c.stroke(ash);
    c.fillStyle = ink;
    c.fill(ahd);
    const vg = sm(a * 2 - 0.7);
    c.globalAlpha = ga * vg;
    c.strokeStyle = acc;
    c.lineWidth = Math.max(0.7, 1 * sc);
    c.beginPath();
    for (const [x, y, vx, vy] of arr) {
      const L = RX * 0.22;
      arrow(c, x, y, x + vx * L, y + vy * L, Math.max(2.5, Math.hypot(vx, vy) * L * 0.3), ok);
    }
    c.stroke();
    // inset: the speed histogram and its fitted curve
    const iw = RX * 0.62,
      ih = RX * 0.36,
      ix = X + RX * 1.02 - iw,
      iy = Y + RY * 1.12,
      ig = sm(a * 2 - 1);
    if (ig > 0.02) {
      c.globalAlpha = ga * ig;
      const box = ppath([
        [ix, iy - ih],
        [ix + iw, iy - ih],
        [ix + iw, iy + ih * 0.15],
        [ix, iy + ih * 0.15],
      ]);
      if (paper) {
        c.fillStyle = paper;
        c.fill(box);
      }
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.8;
      if (ok(ix + iw / 2, iy - ih / 2, iw * 0.3)) c.stroke(box);
      const nb = 10,
        bins = new Array(nb).fill(0),
        vm = 1.6;
      for (const s of speeds) bins[Math.min(nb - 1, Math.floor((s / vm) * nb))]++;
      const mx = Math.max(...bins, 1),
        ax = ix + iw * 0.1,
        ay = iy - ih * 0.08,
        aw = iw * 0.82,
        ah = ih * 0.72;
      c.lineWidth = lw * 0.6;
      c.beginPath();
      for (let b = 0; b < nb; b++) {
        const bh = (bins[b] / mx) * ah * 0.92 * ig,
          bx = ax + (b * aw) / nb;
        poly(
          c,
          [
            [bx, ay],
            [bx, ay - bh],
            [bx + aw / nb, ay - bh],
            [bx + aw / nb, ay],
          ],
          ok,
          3,
        );
      }
      seg(c, ax, ay, ax + aw, ay, ok, 0, 4);
      seg(c, ax, ay, ax, ay - ah, ok, 0, 4);
      c.stroke();
      // 2D Maxwell-Boltzmann, scaled to the tallest bin: f(v) ~ v exp(-v^2/2s^2), peak at v=s
      const sg = 0.5,
        peak = sg * Math.exp(-0.5);
      c.strokeStyle = acc;
      c.lineWidth = Math.max(1, 1.3 * sc);
      c.beginPath();
      trace(
        c,
        40,
        (t) => {
          const v = t * vm,
            fv = (v * Math.exp((-v * v) / (2 * sg * sg))) / peak;
          return [ax + t * aw, ay - fv * ah * 0.92 * ig];
        },
        ok,
        0,
      );
      c.stroke();
      txt(c, O, 'speed', ax + aw / 2, iy + ih * 0.1, Math.max(8, ih * 0.17), O.ink2);
    }
    done(c);
  }

  /* the wall of death: the crowd parts in two, then runs together */
  function wall(c, O) {
    const { a, p, ok, ink, acc, sc, paper } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      lw = wl(O),
      ga = sm(a * 1.5);
    const RX0 = Math.min(O.S * 1.35, O.w * 0.27),
      sp = spot(O, RX0 * 2.1, RX0 * 1.5),
      RX = RX0 * sp.k,
      RY = RX * 0.6,
      X = sp.x,
      Y = sp.y + RY * 0.12,
      r0 = Math.max(0.9 * sc, RX / 95);
    c.globalAlpha = ga;
    stageTop(c, O, X, Y - RY * 1.12, RX * 2, RX * 0.42);
    const open = sm(a * 1.6 - 0.25),
      charge = sm(cl(d * 2.6, 0, 1)),
      gw = RX * 0.36 * open * (1 - charge),
      sh = new Path2D(),
      hd = new Path2D(),
      arr = [];
    for (const [u, v, f, q] of CROWD) {
      if (Math.abs(u) > 1.02 || Math.abs(v) > 0.95) continue;
      if (q > a * 1.3) continue;
      const s = u < 0 ? -1 : 1,
        front = 1 - Math.min(1, Math.abs(u) / 1.02);
      const push = gw * (1 - 0.35 * (1 - front)) + R(u * 7 + v * 3, 531) * RX * 0.02,
        run = charge * front * front * RX * 0.25,
        x = X + u * RX + s * push - s * run,
        y = Y + v * RY;
      if (s * (x - X) < r0 * 1.6) continue;
      person(sh, hd, x, y, r0 * (0.9 + 0.2 * q), (s < 0 ? 0 : PI) + (q - 0.5) * (0.6 - front * 0.4), 0, ok);
      if (front > 0.82 && R(u * 5 + v * 11, 532) < 0.5) arr.push([x, y, -s]);
    }
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    if (paper) {
      c.fillStyle = paper;
      c.fill(sh);
    }
    c.stroke(sh);
    c.fillStyle = ink;
    c.fill(hd);
    const lg = open * (1 - charge);
    if (lg > 0.05) {
      c.globalAlpha = ga * lg;
      c.strokeStyle = O.ink2;
      c.lineWidth = lw * 0.7;
      c.setLineDash([3 * sc, 5 * sc]);
      c.beginPath();
      seg(c, X, Y - RY * 0.95, X, Y + RY * 0.95, ok, 0, 5);
      c.stroke();
      c.setLineDash([]);
    }
    c.globalAlpha = ga * sm(a * 2 - 0.8);
    c.strokeStyle = acc;
    c.lineWidth = Math.max(0.8, 1.1 * sc);
    c.beginPath();
    for (const [x, y, dir] of arr) {
      const L = RX * (0.06 + 0.12 * charge + 0.04 * open);
      arrow(c, x + dir * r0 * 2.5, y, x + dir * (r0 * 2.5 + L), y, Math.max(2.5, L * 0.35), ok);
    }
    c.stroke();
    if (charge > 0.6) {
      c.globalAlpha = ga * sm((charge - 0.6) / 0.4);
      c.strokeStyle = acc;
      c.lineWidth = Math.max(0.8, 1.2 * sc);
      c.beginPath();
      for (let k = 0; k < 6; k++) {
        const y = Y + (k / 5 - 0.5) * RY * 1.5,
          r = RX * 0.05;
        for (let m = 0; m < 7; m++) {
          const an = (m / 7) * TAU + k;
          seg(
            c,
            X + Math.cos(an) * r * 0.4,
            y + Math.sin(an) * r * 0.4,
            X + Math.cos(an) * r,
            y + Math.sin(an) * r,
            ok,
            0,
            3,
          );
        }
      }
      c.stroke();
    }
    done(c);
  }

  /* ================================================================ WEIRD CONVERSATION STARTERS ================================================================ */
  /* one horse-sized duck, or a hundred duck-sized horses? */
  const HORSE = [
    [-0.06, 0.66],
    [-0.02, 0.48],
    [0.06, 0.3],
    [0.35, 0.33],
    [0.55, 0.28],
    [0.7, 0.05],
    [0.76, -0.04],
    [0.79, -0.13],
    [0.82, -0.02],
    [1, 0.2],
    [0.98, 0.28],
    [0.86, 0.24],
    [0.73, 0.33],
    [0.69, 0.56],
    [0.7, 0.95],
    [0.63, 0.95],
    [0.6, 0.62],
    [0.36, 0.63],
    [0.27, 0.66],
    [0.24, 0.95],
    [0.17, 0.95],
    [0.14, 0.62],
    [0.06, 0.52],
    [0, 0.58],
    [-0.08, 0.8],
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
    c.globalAlpha = ga;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.8, 1 * sc);
    c.beginPath();
    seg(c, X - U * 1.5, gy, X + U * 1.5, gy, ok, 0, 6);
    c.stroke();
    c.lineWidth = lw * 0.5;
    c.beginPath();
    for (let k = 0; k < 30; k++) {
      const x = X - U * 1.45 + R(k, 601) * U * 2.9,
        y = gy + U * 0.03 + R(k, 602) * U * 0.2;
      seg(c, x, y, x + U * (0.04 + R(k, 603) * 0.08), y, ok, 0, 4);
    }
    c.stroke();
    // the duck, horse-sized, facing the herd
    const dg = sm(a * 1.6),
      DU = U * 1.35 * (0.85 + 0.15 * dg),
      dx = X - U * 0.75,
      f = frame(c, O, dx, gy, DU, 0);
    const out = new Path2D(),
      T = f.T,
      mv = (u, v) => out.moveTo(...T(u, v)),
      bz = (a1, b1, a2, b2, a3, b3) => out.bezierCurveTo(...T(a1, b1), ...T(a2, b2), ...T(a3, b3)),
      qd = (a1, b1, a2, b2) => out.quadraticCurveTo(...T(a1, b1), ...T(a2, b2));
    mv(-0.66, -0.47);
    bz(-0.5, -0.56, -0.35, -0.6, -0.2, -0.58);
    bz(-0.05, -0.57, 0.08, -0.58, 0.12, -0.6);
    bz(0.17, -0.66, 0.15, -0.8, 0.2, -0.9);
    bz(0.24, -1.04, 0.38, -1.04, 0.42, -0.98);
    qd(0.55, -0.97, 0.66, -0.9);
    qd(0.64, -0.85, 0.44, -0.86);
    bz(0.36, -0.8, 0.3, -0.65, 0.36, -0.5);
    bz(0.46, -0.38, 0.38, -0.24, 0.22, -0.2);
    bz(0, -0.15, -0.25, -0.16, -0.42, -0.24);
    bz(-0.55, -0.3, -0.62, -0.4, -0.66, -0.47);
    out.closePath();
    c.lineWidth = Math.max(1, 1.4 * sc);
    c.beginPath();
    f.L(-0.03, -0.2, -0.06, 0);
    f.L(0.1, -0.2, 0.12, 0);
    c.stroke();
    c.fillStyle = acc;
    for (const u of [-0.06, 0.12]) {
      const P = f.P([
        [u - 0.02, 0],
        [u + 0.12, 0.005],
        [u + 0.1, -0.03],
      ]);
      fillIf(c, P, ok, ...T(u, 0), 4);
    }
    if (paper) {
      c.fillStyle = paper;
      c.fill(out);
    }
    c.strokeStyle = ink;
    c.lineWidth = Math.max(1, 1.4 * sc);
    if (ok(dx, gy - DU * 0.5, DU * 0.2)) c.stroke(out);
    c.lineWidth = lw * 0.8;
    c.beginPath();
    f.C((t) => [0.18 - t * 0.7, -0.42 - Math.sin(t * PI) * 0.1 + t * 0.02], 24);
    f.C((t) => [0.18 - t * 0.7, -0.42 + Math.sin(t * PI) * 0.05 + t * 0.02], 24);
    for (let k = 0; k < 6; k++) {
      const u = -0.2 - k * 0.06;
      f.L(u, -0.4 + k * 0.003, u - 0.07, -0.37 + k * 0.005);
    }
    f.C((t) => {
      const an = t * TAU * 1.1;
      return [-0.57 + Math.cos(an) * 0.04 * (1 - t * 0.5), -0.55 + Math.sin(an) * 0.04 * (1 - t * 0.5)];
    }, 16);
    f.L(0.46, -0.92, 0.64, -0.9);
    f.C((t) => [0.17 + t * 0.17, -0.66 + Math.sin(t * PI) * 0.025], 12);
    for (let k = 0; k < 9; k++) {
      const u = 0.22 + k * 0.022;
      f.L(u, -0.5 + k * 0.01, u + 0.06, -0.28);
    }
    c.stroke();
    c.fillStyle = ink;
    c.beginPath();
    {
      const [ex, ey] = T(0.33, -0.93);
      if (ok(ex, ey, DU * 0.03)) c.arc(ex, ey, DU * 0.02, 0, TAU);
    }
    c.fill();
    // the herd: a hundred horses, duck-sized, coming in at a gallop
    const hg = sm(a * 1.6 - 0.2),
      HP = new Path2D(),
      hs0 = U * 0.12;
    for (let k = 0; k < 100; k++) {
      const dep = R(k, 611),
        x = X - U * 0.05 + R(k, 612) * U * 1.5 + (1 - hg) * U * 0.8,
        y = gy - U * 0.32 + dep * U * 0.38,
        s = hs0 * (0.6 + 0.5 * dep),
        bob = Math.abs(Math.sin(p * 9 + k * 1.7)) * s * 0.12;
      if (!ok(x, y - s * 0.5, s * 0.6)) continue;
      const pts = HORSE.map(([u, v]) => [x + (1 - u) * s - s * 0.5, y - s * 0.95 + v * s - bob]);
      HP.moveTo(pts[0][0], pts[0][1]);
      for (let m = 1; m < pts.length; m++) HP.lineTo(pts[m][0], pts[m][1]);
      HP.closePath();
    }
    c.globalAlpha = ga * hg;
    c.fillStyle = ink;
    c.fill(HP);
    c.globalAlpha = ga * sm(a * 2 - 0.8);
    const fs = U * 0.5,
      qx = X - U * 0.12,
      qy = gy - U * 0.85 + Math.sin(p * 2) * U * 0.04;
    if (ok(qx, qy - fs * 0.3, fs * 0.5)) {
      c.font = `italic bold ${fs}px ${O.C.meta || 'Georgia'}`;
      c.textAlign = 'center';
      c.fillStyle = acc;
      c.fillText('?', qx, qy);
      c.textAlign = 'left';
    }
    txt(c, O, '1', dx, gy + U * 0.24, U * 0.13, O.ink2, 'center', 0);
    txt(c, O, '100', X + U * 0.7, gy + U * 0.24, U * 0.13, O.ink2, 'center', 0);
    done(c);
  }

  /* the Proust questionnaire: a confession album, printed prompts, answers in a young hand */
  function proust(c, O) {
    const { a, p, ok, ink, acc, sc, paper } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      lw = wl(O),
      ga = sm(a * 1.6);
    const W0 = Math.min(O.S * 2.2, O.w * 0.4),
      sp = spot(O, W0, W0 * 0.62),
      Wb = W0 * sp.k,
      hb = Wb * 0.27,
      X = sp.x,
      Y = sp.y,
      rot = -0.05 + d * 0.03;
    c.globalAlpha = ga;
    c.lineCap = 'round';
    const f = frame(c, O, X, Y, 1, rot),
      T = f.T,
      pw = Wb * 0.48;
    const pg = (s) => {
      const pts = [];
      for (let k = 0; k <= 16; k++) {
        const t = k / 16;
        pts.push([s * pw * t, -hb - (1 - t) * hb * 0.06 * Math.sin(t * PI)]);
      }
      for (let k = 16; k >= 0; k--) {
        const t = k / 16;
        pts.push([s * pw * t, hb - (1 - t) * hb * 0.04 * Math.sin(t * PI)]);
      }
      return pts;
    };
    for (const s of [-1, 1]) {
      const pts = pg(s),
        P = f.P(pts);
      if (paper) {
        c.fillStyle = paper;
        c.fill(P);
      }
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.beginPath();
      poly(
        c,
        pts.concat([pts[0]]).map((q) => T(q[0], q[1])),
        ok,
        5,
      );
      c.stroke();
      c.lineWidth = lw * 0.5;
      c.beginPath();
      for (let k = 1; k < 4; k++)
        f.L(s * pw + s * k * 2.5 * sc, -hb + k * 2 * sc, s * pw + s * k * 2.5 * sc, hb + k * 1.5 * sc);
      c.stroke();
    }
    c.lineWidth = lw;
    c.beginPath();
    f.L(0, -hb, 0, hb);
    c.stroke();
    const nl = 9,
      lh = (hb * 1.7) / nl;
    c.strokeStyle = O.ink2;
    c.lineWidth = lw * 0.4;
    c.beginPath();
    for (const s of [-1, 1])
      for (let k = 0; k < nl; k++) {
        const v = -hb * 0.62 + k * lh;
        f.L(s * pw * 0.1, v, s * pw * 0.92, v);
      }
    c.stroke();
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.8;
    c.beginPath();
    f.C((t) => [-pw * 0.82 + t * pw * 0.64, -hb * 0.82 + Math.sin(t * TAU * 2) * hb * 0.03], 40);
    f.E(-pw * 0.5, -hb * 0.82, hb * 0.04, hb * 0.04, 0, TAU, 10);
    c.stroke();
    const prompts = ['Your favourite virtue.', 'Your idea of happiness.', 'Your idea of misery.'],
      fs = Math.max(8, lh * 0.55),
      hw = sm(a * 1.8 - 0.4);
    const hand = (u0, v2, L, col, seed) => {
      c.strokeStyle = col;
      c.lineWidth = Math.max(0.7, 0.9 * sc);
      c.beginPath();
      f.C(
        (t) => {
          const q = t * L,
            w2 = q / (lh * 0.33);
          return [
            u0 + q + Math.cos(w2 * TAU) * lh * 0.1,
            v2 -
              Math.abs(Math.sin(w2 * PI)) * lh * 0.32 * (0.6 + 0.4 * R(Math.floor(w2), seed)) -
              (R(Math.floor(w2 / 3), seed + 5) < 0.15 ? lh * 0.18 : 0),
          ];
        },
        Math.max(8, Math.round(L / (lh * 0.07))),
      );
      c.stroke();
    };
    const label = (s, u, v) => {
      const [tx, ty] = T(u, v);
      if (!ok(tx + pw * 0.3, ty, fs)) return;
      c.save();
      c.translate(tx, ty);
      c.rotate(rot);
      c.font = `italic ${fs}px ${O.C.meta || 'Georgia'}`;
      c.fillStyle = O.ink2;
      c.textAlign = 'left';
      c.fillText(s, 0, 0);
      c.restore();
    };
    for (let k = 0; k < prompts.length; k++) {
      const v = -hb * 0.62 + k * 3 * lh - lh * 0.15;
      label(prompts[k], -pw * 0.88, v);
      const g = cl(hw * 2.2 - k * 0.5, 0, 1);
      for (let ln = 0; ln < 2; ln++) {
        const lg = cl(g * 2 - ln, 0, 1);
        if (lg > 0.02)
          hand(-pw * 0.86, v + lh * (ln + 1) - lh * 0.25, pw * (ln ? 0.45 : 0.7) * lg, acc, k * 7 + ln);
      }
    }
    // right page: the same prompts again, answered years later (he filled the questionnaire in twice)
    for (let k = 0; k < 2; k++) {
      const v = -hb * 0.62 + k * 3 * lh - lh * 0.15;
      label(prompts[k], pw * 0.12, v);
      const g = cl(hw * 2.2 - 1.4 - k * 0.5, 0, 1);
      if (g > 0.02) hand(pw * 0.14, v + lh - lh * 0.25, pw * 0.62 * g, ink, 40 + k);
    }
    // the dip pen and inkwell
    const pg2 = sm(a * 2 - 0.6);
    if (pg2 > 0.02) {
      c.globalAlpha = ga * pg2;
      const pf = frame(c, O, X + pw * 0.55, Y + hb * 0.55, Wb * 0.5, -0.62 + Math.sin(p * 2) * 0.03);
      c.strokeStyle = ink;
      c.lineWidth = lw;
      c.beginPath();
      pf.L(-0.45, -0.012, 0.18, -0.012);
      pf.L(-0.45, 0.012, 0.18, 0.012);
      pf.E(-0.45, 0, 0.01, 0.012, PI / 2, PI * 1.5, 6);
      c.stroke();
      c.fillStyle = acc;
      fillIf(
        c,
        pf.P([
          [0.18, -0.016],
          [0.3, 0],
          [0.18, 0.016],
        ]),
        ok,
        ...pf.T(0.24, 0),
        3,
      );
      c.strokeStyle = ink;
      c.beginPath();
      pf.L(0.2, 0, 0.29, 0);
      c.stroke();
      const ix = X + pw * 0.82,
        iy = Y - hb * 0.9;
      c.lineWidth = lw;
      c.beginPath();
      ell(c, ix, iy, Wb * 0.04, Wb * 0.014, ok);
      seg(c, ix - Wb * 0.04, iy, ix - Wb * 0.05, iy + Wb * 0.06, ok, 0, 3);
      seg(c, ix + Wb * 0.04, iy, ix + Wb * 0.05, iy + Wb * 0.06, ok, 0, 3);
      ell(c, ix, iy + Wb * 0.06, Wb * 0.05, Wb * 0.016, ok, 0, PI);
      c.stroke();
    }
    done(c);
  }

  /* Aron's 36 questions: three sets of twelve, then four minutes of looking */
  function aron(c, O) {
    const { a, p, ok, ink, acc, sc, paper } = O;
    if (a < 0.01) return;
    const d = p - O.i,
      lw = wl(O),
      ga = sm(a * 1.6);
    const U0 = Math.min(O.S * 1.0, O.w * 0.21),
      sp = spot(O, U0 * 2.8, U0 * 2.1),
      U = U0 * sp.k,
      X = sp.x,
      gy = sp.y + U * 0.85;
    c.globalAlpha = ga;
    c.lineCap = 'round';
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.8, 1 * sc);
    c.beginPath();
    seg(c, X - U * 1.4, gy, X + U * 1.4, gy, ok, 0, 6);
    c.stroke();
    // two chairs, facing
    for (const s of [-1, 1]) {
      const f = frame(c, O, X + s * U * 1.0, gy, U, 0, -s);
      c.lineWidth = lw;
      c.beginPath();
      f.L(-0.22, 0, -0.2, -0.42);
      f.L(0.2, 0, 0.18, -0.42);
      f.L(-0.24, -0.42, 0.22, -0.42);
      f.L(-0.24, -0.46, 0.22, -0.46);
      f.L(-0.22, -0.46, -0.27, -1.0);
      f.L(-0.15, -0.46, -0.19, -0.98);
      f.E(-0.23, -1.0, 0.06, 0.025, 0, TAU, 10);
      for (let k = 1; k < 4; k++) f.L(-0.21 - k * 0.012, -0.46 - k * 0.13, -0.17 - k * 0.01, -0.46 - k * 0.13);
      c.stroke();
    }
    // the small table with three decks of twelve
    const ty = gy - U * 0.55;
    c.lineWidth = lw;
    c.beginPath();
    ell(c, X, ty, U * 0.42, U * 0.07, ok);
    seg(c, X, ty + U * 0.07, X, gy - U * 0.05, ok, 0, 4);
    seg(c, X, gy - U * 0.05, X - U * 0.15, gy, ok, 0, 3);
    seg(c, X, gy - U * 0.05, X + U * 0.15, gy, ok, 0, 3);
    c.stroke();
    const deal = sm(a * 1.8 - 0.5);
    ['I', 'II', 'III'].forEach((lab, k) => {
      const cx = X + (k - 1) * U * 0.26,
        cw = U * 0.2,
        ch = U * 0.06,
        cs = U * 0.006,
        left = Math.max(1, 12 - Math.round(deal * (k == 2 ? 3 : k == 1 ? 7 : 11) * cl(0.5 + d, 0, 1))),
        top = ty - U * 0.02 - left * cs;
      c.lineWidth = lw * 0.5;
      c.beginPath();
      for (let m = 0; m < left; m++) {
        const yy = ty - U * 0.02 - m * cs;
        seg(c, cx - cw / 2, yy, cx + cw / 2, yy, ok, 0, 4);
      }
      c.stroke();
      const P = ppath([
        [cx - cw / 2, top],
        [cx + cw / 2, top],
        [cx + cw * 0.42, top - ch],
        [cx - cw * 0.42, top - ch],
      ]);
      if (paper) {
        c.fillStyle = paper;
        c.fill(P);
      }
      c.lineWidth = lw * 0.8;
      if (ok(cx, top - ch / 2, cw * 0.3)) c.stroke(P);
      txt(c, O, lab, cx, top - ch * 0.18, ch * 0.85, k == 2 ? acc : O.ink2, 'center', 0);
    });
    // cards in the air, turned toward each chair
    c.lineWidth = lw * 0.7;
    for (let m = 0; m < 6; m++) {
      const g = cl(deal * 1.6 - m * 0.12, 0, 1);
      if (g < 0.02 || g > 0.98) continue;
      const s = m % 2 ? 1 : -1,
        t = (g + d * 0.2) % 1,
        x = X + s * t * U * 0.75,
        y = ty - U * 0.25 - Math.sin(t * PI) * U * 0.35,
        an = s * t * 2.5,
        P = new Path2D(),
        cw = U * 0.11,
        ch = U * 0.16,
        ca = Math.cos(an),
        sa = Math.sin(an);
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].forEach(([u, v], j) => {
        const px = x + ((u * cw) / 2) * ca - ((v * ch) / 2) * sa,
          py = y + ((u * cw) / 2) * sa + ((v * ch) / 2) * ca;
        j ? P.lineTo(px, py) : P.moveTo(px, py);
      });
      P.closePath();
      if (!ok(x, y, ch)) continue;
      c.globalAlpha = ga * Math.sin(g * PI);
      if (paper) {
        c.fillStyle = paper;
        c.fill(P);
      }
      c.strokeStyle = ink;
      c.stroke(P);
    }
    c.globalAlpha = ga;
    // the four-minute dial
    const cx = X,
      cy = gy - U * 1.45,
      cr = U * 0.3,
      dg = sm(a * 2 - 0.5);
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    circ(c, cx, cy, cr * dg + 0.1, ok, 48);
    circ(c, cx, cy, cr * 0.9 * dg + 0.1, ok, 48);
    c.stroke();
    c.lineWidth = lw * 0.6;
    c.beginPath();
    for (let k = 0; k < 60; k++) {
      const an = -PI / 2 + (k / 60) * TAU,
        l = k % 5 ? 0.08 : 0.16;
      seg(
        c,
        cx + Math.cos(an) * cr * 0.9 * dg,
        cy + Math.sin(an) * cr * 0.9 * dg,
        cx + Math.cos(an) * cr * (0.9 - l) * dg,
        cy + Math.sin(an) * cr * (0.9 - l) * dg,
        ok,
        0,
        3,
      );
    }
    c.stroke();
    if (ok(cx, cy, cr)) {
      c.fillStyle = acc;
      c.globalAlpha = ga * 0.45 * dg;
      c.beginPath();
      c.moveTo(cx, cy);
      c.arc(cx, cy, cr * 0.86 * dg, -PI / 2, -PI / 2 + (TAU * 4) / 60);
      c.closePath();
      c.fill();
      c.globalAlpha = ga;
    }
    const mn = 4 * cl(0.5 + d * 1.4, 0, 1) * dg,
      an = -PI / 2 + (mn / 60) * TAU;
    c.strokeStyle = acc;
    c.lineWidth = Math.max(1, 1.4 * sc);
    c.beginPath();
    seg(c, cx, cy, cx + Math.cos(an) * cr * 0.8 * dg, cy + Math.sin(an) * cr * 0.8 * dg, ok, 0, 3);
    c.stroke();
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    seg(c, cx, cy - cr * dg, cx, cy - cr * 1.12 * dg, ok, 0, 2);
    ell(c, cx, cy - cr * 1.18 * dg, cr * 0.08, cr * 0.05, ok);
    c.stroke();
    txt(c, O, '4 min', cx, cy + cr * 0.5, Math.max(8, cr * 0.24), O.ink2);
    // and the look across: two eyes at head height, a dashed line between them
    const eg = sm(a * 2 - 1);
    if (eg > 0.02) {
      c.globalAlpha = ga * eg;
      const ey = gy - U * 1.1;
      for (const s of [-1, 1]) {
        const ex = X + s * U * 0.98,
          ew = U * 0.08;
        c.strokeStyle = ink;
        c.lineWidth = lw;
        c.beginPath();
        trace(c, 12, (t) => [ex - ew + t * 2 * ew, ey - Math.sin(t * PI) * ew * 0.55], ok, 0);
        trace(c, 12, (t) => [ex - ew + t * 2 * ew, ey + Math.sin(t * PI) * ew * 0.45], ok, 0);
        c.stroke();
        c.fillStyle = ink;
        c.beginPath();
        if (ok(ex, ey, ew)) c.arc(ex - s * ew * 0.25 + Math.sin(p * 1.5) * ew * 0.05, ey, ew * 0.28, 0, TAU);
        c.fill();
      }
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.8;
      c.setLineDash([3 * sc, 4 * sc]);
      c.lineDashOffset = -p * 20;
      c.beginPath();
      seg(c, X - U * 0.85, ey, X + U * 0.85, ey, ok, 0, 5);
      c.stroke();
      c.lineDashOffset = 0;
    }
    done(c);
  }

  /* ---------------- register ---------------- */
  K.register('hallelujahword', { id: 'hallel', label: 'Hallelu-Yah', draw: hallel });
  K.register('hallelujahword', { id: 'psalm150', label: 'Psalm 150', draw: psalm150 });
  K.register('hallelujahword', { id: 'messiah', label: 'Handel, standing', draw: messiah });
  K.register('chutzpah', { id: 'honi', label: "Honi's circle", draw: honi });
  K.register('chutzpah', { id: 'sodom', label: 'Fifty to ten', draw: sodom });
  K.register('chutzpah', { id: 'orphan', label: 'The orphan', draw: orphan });
  K.register('tetragrammaton', { id: 'letters', label: 'Four letters', draw: letters });
  K.register('tetragrammaton', { id: 'glory', label: 'Baroque glory', draw: glory });
  K.register('tetragrammaton', { id: 'scroll', label: 'Qumran column', draw: scroll });
  K.register('gettinglost', { id: 'circles', label: 'Under cloud', draw: circles });
  K.register('gettinglost', { id: 'los', label: 'Disbanding', draw: los });
  K.register('moshpits', { id: 'circle', label: 'Circle pit', draw: circlepit });
  K.register('moshpits', { id: 'gas', label: 'Mosh as gas', draw: gas });
  K.register('moshpits', { id: 'wall', label: 'Wall of death', draw: wall });
  K.register('conversationstarters', { id: 'duck', label: 'Duck or horses', draw: duck });
  K.register('conversationstarters', { id: 'proust', label: 'Confession album', draw: proust });
  K.register('conversationstarters', { id: 'aron', label: '36 questions', draw: aron });
})();
