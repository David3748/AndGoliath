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

  /* Rosten's definition: the man who killed both parents, asking the court for mercy as an orphan */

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

  /* the wall of death: the crowd parts in two, then runs together */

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

  /* Aron's 36 questions: three sets of twelve, then four minutes of looking */

  /* ---------------- register ---------------- */
  K.register('hallelujahword', { id: 'hallel', label: 'Hallelu-Yah', draw: hallel });

  K.register('chutzpah', { id: 'honi', label: "Honi's circle", draw: honi });

  K.register('tetragrammaton', { id: 'letters', label: 'Four letters', draw: letters });

  K.register('gettinglost', { id: 'circles', label: 'Under cloud', draw: circles });

  K.register('moshpits', { id: 'circle', label: 'Circle pit', draw: circlepit });

  K.register('conversationstarters', { id: 'duck', label: 'Duck or horses', draw: duck });

})();
