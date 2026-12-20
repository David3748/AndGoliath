import * as K from '../pen.js';

/* g02 songs (second pass): Hallelujah, Joy, Forget Her, Sweet Child o' Mine, November Rain, She Used to Be Mine, Gravity.
   Each variant draws the real instruments, rooms, objects and video settings of that recording (research: scripts/research/g02-songs.md).
   Engraved, original interpretations; no people, no logos, no lyrics. */
(() => {
  const { PI, TAU, R, cl, sm, trace, seg } = K;

  /* ================= shared helpers ================= */
  const base = (O) => {
    const U = Math.max(46, Math.min(O.S * 0.92, O.w * 0.22, O.h * 0.34));
    return {
      U,
      d: O.p - O.i,
      lw: Math.max(0.5, 0.7 * O.sc),
      ga: sm(O.a * 1.7),
      up: (1 - sm(O.a)) * U * 0.35,
      xR: O.w - O.g * 0.55,
    };
  };
  const spl = (P, n, open) => {
    const out = [],
      N = P.length,
      g = (i) => (open ? P[cl(i, 0, N - 1)] : P[(i + N) % N]),
      M = open ? N - 1 : N;
    for (let i = 0; i < M; i++) {
      const a = g(i - 1),
        b = g(i),
        c = g(i + 1),
        d = g(i + 2);
      for (let k = 0; k < n; k++) {
        const t = k / n,
          t2 = t * t,
          t3 = t2 * t,
          f = (j) =>
            0.5 *
            (2 * b[j] +
              (-a[j] + c[j]) * t +
              (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 +
              (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t3);
        out.push([f(0), f(1)]);
      }
    }
    if (open) out.push(P[N - 1]);
    return out;
  };

  const xf = (x, y, s, rot, sy) => {
    const C0 = Math.cos(rot),
      S0 = Math.sin(rot),
      t = sy || s;
    return (u, v) => [x + u * s * C0 - v * t * S0, y + u * s * S0 + v * t * C0];
  };
  const poly = (c, P, ok, r = 0, closed = 1) => {
    let pen = 0;
    const M = P.length,
      n = closed ? M : M - 1;
    if (!M) return;
    const put = (x, y) => {
      if (ok(x, y, r)) {
        pen ? c.lineTo(x, y) : c.moveTo(x, y);
        pen = 1;
      } else pen = 0;
    };
    put(P[0][0], P[0][1]);
    for (let i = 0; i < n; i++) {
      const A = P[i],
        B = P[(i + 1) % M],
        k = Math.max(1, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / 7));
      for (let j = 1; j <= k; j++) put(A[0] + ((B[0] - A[0]) * j) / k, A[1] + ((B[1] - A[1]) * j) / k);
    }
  };
  const path = (c, P) => {
    c.beginPath();
    P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  };
  const fillPoly = (c, P, col) => {
    path(c, P);
    c.fillStyle = col;
    c.fill();
  };
  // knock out only where the type is not (so fills never cover the title halo)
  const allOk = (P, ok) => P.every((q) => ok(q[0], q[1], 0));
  const fillOk = (c, P, col, ok) => {
    if (allOk(P, ok)) fillPoly(c, P, col);
  };
  const hatch = (c, P, ang, sp, ok, part) => {
    const ca = Math.cos(ang),
      sa = Math.sin(ang),
      nx = -sa,
      ny = ca;
    let lo = 1e9,
      hi = -1e9;
    for (const [x, y] of P) {
      const o = x * nx + y * ny;
      if (o < lo) lo = o;
      if (o > hi) hi = o;
    }
    for (let o = lo + sp * 0.5; o < hi; o += sp) {
      const ts = [];
      for (let i = 0; i < P.length; i++) {
        const A = P[i],
          B = P[(i + 1) % P.length],
          oa = A[0] * nx + A[1] * ny,
          ob = B[0] * nx + B[1] * ny;
        if (oa < o != ob < o) {
          const f = (o - oa) / (ob - oa);
          ts.push((A[0] + (B[0] - A[0]) * f) * ca + (A[1] + (B[1] - A[1]) * f) * sa);
        }
      }
      ts.sort((a, b) => a - b);
      const fr = part ? part((o - lo) / (hi - lo)) : 1;
      if (fr <= 0) continue;
      for (let k = 0; k + 1 < ts.length; k += 2) {
        const t1 = ts[k],
          t2 = t1 + (ts[k + 1] - t1) * fr;
        seg(c, o * nx + t1 * ca, o * ny + t1 * sa, o * nx + t2 * ca, o * ny + t2 * sa, ok, 0, 6);
      }
    }
  };
  const ring = (c, ok, x, y, rx, ry, t0 = 0, t1 = 1, rot = 0) => {
    const cr = Math.cos(rot),
      sr = Math.sin(rot);
    trace(
      c,
      Math.max(12, ((rx + ry) * 0.45 * Math.abs(t1 - t0)) | 0),
      (t) => {
        const th = (t0 + (t1 - t0) * t) * TAU,
          u = Math.cos(th) * rx,
          v = Math.sin(th) * ry;
        return [x + u * cr - v * sr, y + u * sr + v * cr];
      },
      ok,
      0,
    );
  };
  const ell = (x, y, rx, ry, n = 36, rot = 0) => {
    const P = [],
      cr = Math.cos(rot),
      sr = Math.sin(rot);
    for (let k = 0; k < n; k++) {
      const t = (k / n) * TAU,
        u = Math.cos(t) * rx,
        v = Math.sin(t) * ry;
      P.push([x + u * cr - v * sr, y + u * sr + v * cr]);
    }
    return P;
  };
  const box = (x0, y0, x1, y1) => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  const dot = (c, ok, x, y, r) => {
    if (ok(x, y, r)) {
      c.moveTo(x + r, y);
      c.arc(x, y, r, 0, TAU);
    }
  };
  const L2 = (c, ok, A, B, st = 5) => seg(c, A[0], A[1], B[0], B[1], ok, 0, st);
  // a filled, hatched, outlined plate in one go
  function plate(c, O, P, o = {}) {
    const { ok, ink, paper } = O,
      lw = o.lw || 1;
    if (o.fill !== 0) fillOk(c, P, o.fill || paper, ok);
    if (o.h) {
      c.strokeStyle = o.hc || ink;
      c.lineWidth = lw * 0.45;
      c.beginPath();
      hatch(c, P, o.h, o.hs || 3, ok, o.part);
      c.stroke();
    }
    if (o.line !== 0) {
      c.strokeStyle = o.sc || ink;
      c.lineWidth = lw * (o.w || 1.2);
      c.beginPath();
      poly(c, P, ok);
      c.stroke();
    }
  }

  function rose(c, O, x, y, s, col, rot = 0) {
    const { ok, ink, paper } = O;
    if (!ok(x, y, s * 1.2)) return;
    c.beginPath();
    c.arc(x, y, s, 0, TAU);
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = ink;
    c.lineWidth = Math.max(0.4, s * 0.09);
    c.stroke();
    c.beginPath();
    for (let k = 0; k < 3; k++) {
      const r = s * (0.3 + k * 0.22),
        t0 = rot + k * 2.1;
      c.moveTo(x + Math.cos(t0) * r, y + Math.sin(t0) * r);
      c.arc(x, y, r, t0, t0 + PI * 1.3);
    }
    c.stroke();
  }
  function leaf(c, x, y, s, r) {
    const ca = Math.cos(r),
      sa = Math.sin(r),
      P = (u, v) => [x + (u * ca - v * sa) * s, y + (u * sa + v * ca) * s];
    c.moveTo(...P(0, 0));
    c.quadraticCurveTo(...P(0.5, -0.35), ...P(1, 0));
    c.quadraticCurveTo(...P(0.5, 0.35), ...P(0, 0));
    c.moveTo(...P(0, 0));
    c.lineTo(...P(0.85, 0));
  }

  /* ================= the Telecaster (Buckley's blonde '83: slab ash body, white guard, ashtray bridge, six-in-line head) ================= */

  // a small Fender-style combo amp: grille cloth, control strip with knobs, spring-reverb shimmer

  // ball-head vocal mic on a straight stand with a tripod base

  /* ================= HALLELUJAH ================= */
  K.register('hallelujahsong', {
    id: 'chord',
    label: 'The Secret Chord',
    draw(c, O) {
      const { ink, ink2, acc, acc2, paper } = O;
      const { U, lw } = base(O);
      c.save();
      c.translate(O.w * 0.58, O.cy);
      c.scale(U / 180, U / 180);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const stroke = (color, weight = 1) => {
        c.lineWidth = lw * weight;
        c.strokeStyle = color;
        c.stroke();
      };
      const circle = (x, y, r, color) => {
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fillStyle = color;
        c.fill();
      };
      const ringAt = (x, y, r, color, weight = 1) => {
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        stroke(color, weight);
      };

      // David's lyre. Matching carved horns with volutes and a fluted soundbox.
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        c.beginPath();
        c.moveTo(62, 151);
        c.bezierCurveTo(228, 71, 72, -104, 159, -182);
        c.bezierCurveTo(107, -202, 90, -146, 96, -98);
        c.bezierCurveTo(107, 22, 123, 58, 47, 90);
        c.closePath();
        c.fillStyle = paper;
        c.fill();
        // Warm wood wash along the carved horn plane
        c.save();
        c.clip();
        c.globalAlpha *= 0.2;
        c.fillStyle = acc2;
        c.fill();
        c.restore();
        // Carved bevel shadow hatching on the outer flank of each horn
        c.save();
        c.clip();
        c.beginPath();
        for (let t = 0; t <= 22; t++) {
          const f = t / 22;
          const yy = 128 - f * 290;
          const xx = 128 + 38 * Math.sin(f * PI * 1.15);
          c.moveTo(xx - 14, yy + 7);
          c.lineTo(xx + 44, yy - 14);
        }
        c.globalAlpha *= 0.42;
        stroke(ink2, 0.55);
        c.restore();
        // Outer contour
        c.beginPath();
        c.moveTo(62, 151);
        c.bezierCurveTo(228, 71, 72, -104, 159, -182);
        c.bezierCurveTo(107, -202, 90, -146, 96, -98);
        c.bezierCurveTo(107, 22, 123, 58, 47, 90);
        c.closePath();
        stroke(ink, 1.75);
        // Inner carved flutes following the horn gesture
        for (const [offset, wt] of [
          [0, 0.72],
          [6.5, 0.6],
          [13, 0.52],
        ]) {
          c.beginPath();
          c.moveTo(76 + offset * 0.4, 102 + offset);
          c.bezierCurveTo(164 + offset, 24, 80 + offset, -94, 120 + offset, -162);
          stroke(ink2, wt);
        }
        // Subtle specular ridge highlight along inner horn rim
        c.save();
        c.beginPath();
        c.moveTo(102, -96);
        c.bezierCurveTo(111, 12, 123, 54, 58, 86);
        c.globalAlpha *= 0.6;
        stroke(paper, 1.6);
        c.restore();
        // Sculpted volute boss
        circle(143, -175, 22, paper);
        c.save();
        c.globalAlpha *= 0.24;
        circle(143, -175, 21, acc2);
        c.restore();
        ringAt(143, -175, 22, ink, 1.55);
        ringAt(143, -175, 18.5, ink2, 0.55);
        c.beginPath();
        for (let i = 0; i <= 92; i++) {
          const angle = i * 0.14;
          const r = 15.5 - i * 0.15;
          const vx = 143 + r * Math.cos(angle);
          const vy = -175 + r * Math.sin(angle);
          i ? c.lineTo(vx, vy) : c.moveTo(vx, vy);
        }
        stroke(acc, 1.75);
        circle(143, -175, 2.6, ink);
        c.restore();
      }

      // Fluted soundbox bowl
      const traceSoundbox = () => {
        c.beginPath();
        c.moveTo(-119, 70);
        c.quadraticCurveTo(0, 92, 119, 70);
        c.bezierCurveTo(106, 223, -106, 223, -119, 70);
        c.closePath();
      };
      traceSoundbox();
      c.fillStyle = paper;
      c.fill();
      c.save();
      c.clip();
      // Subtle warm tortoiseshell/wood wash
      c.globalAlpha *= 0.18;
      c.fillStyle = acc2;
      c.fill();
      // Localized convex bowl hatching along lower-right curve & rim shadow
      c.globalAlpha *= 0.45;
      c.beginPath();
      for (let i = -9; i <= 9; i++) {
        const yy = 104 + i * 7.5;
        if (yy < 138) {
          c.moveTo(46, yy);
          c.lineTo(128, yy - 12);
        } else {
          c.moveTo(-115 + (yy - 138) * 0.5, yy + 10);
          c.lineTo(118, yy - 14);
        }
      }
      stroke(ink2, 0.52);
      // Deeper contact shadow right under the soundbox lip
      c.globalAlpha *= 0.78;
      c.beginPath();
      c.moveTo(-120, 74);
      c.quadraticCurveTo(0, 98, 120, 74);
      stroke(ink, 4.5);
      c.restore();
      // Inner carved purfling bands
      for (let i = 0; i < 3; i++) {
        const x = 112 - 5.5 * i;
        c.beginPath();
        c.moveTo(-x, 81);
        c.bezierCurveTo(-x * 0.76, 208 - i * 7, x * 0.76, 208 - i * 7, x, 81);
        stroke(ink2, i === 0 ? 0.9 : 0.65);
      }
      // Curved ribs/flutes radiating down around the rosette
      for (let i = -8; i <= 8; i++) {
        if (Math.abs(i) < 3) continue;
        c.beginPath();
        c.moveTo(i * 12.2, 86 - Math.abs(i) * 0.8);
        c.quadraticCurveTo(i * 11.4, 122, i * 9.2, 152 - i * i * 0.68);
        stroke(ink2, 0.72);
      }
      // Crisp outer soundbox rim
      traceSoundbox();
      stroke(ink, 2.0);
      // Small carved finial foot knob beneath the bowl base
      c.beginPath();
      c.moveTo(-16, 182);
      c.quadraticCurveTo(0, 193, 16, 182);
      c.quadraticCurveTo(10, 195, 0, 196);
      c.quadraticCurveTo(-10, 195, -16, 182);
      c.closePath();
      c.fillStyle = ink;
      c.fill();

      // Engraved rosette with diamond inlays
      circle(0, 128, 26, paper);
      ringAt(0, 128, 26, ink2, 0.65);
      circle(0, 128, 23, ink);
      circle(0, 128, 20, paper);
      c.save();
      c.globalAlpha *= 0.28;
      circle(0, 128, 20, acc2);
      c.restore();
      for (let i = 0; i < 12; i++) {
        const angle = (i * TAU) / 12;
        const cx = 14.5 * Math.cos(angle);
        const cy = 128 + 14.5 * Math.sin(angle);
        c.save();
        c.translate(cx, cy);
        c.rotate(angle);
        c.beginPath();
        c.moveTo(-3.2, 0);
        c.lineTo(0, -2.4);
        c.lineTo(3.2, 0);
        c.lineTo(0, 2.4);
        c.closePath();
        c.fillStyle = i % 2 === 0 ? acc : ink;
        c.fill();
        c.restore();
      }
      ringAt(0, 128, 9.5, ink2, 0.65);
      circle(0, 128, 7.6, ink);

      // Turned wooden yoke crossbar with gilt collars & end finials
      c.save();
      c.globalAlpha *= 0.22;
      c.fillStyle = ink;
      c.fillRect(-138, -133, 276, 3.5);
      c.restore();
      c.fillStyle = ink;
      c.fillRect(-144, -144, 288, 11);
      // Light bevel along top of crossbar
      c.save();
      c.globalAlpha *= 0.55;
      c.beginPath();
      c.moveTo(-140, -141.5);
      c.lineTo(140, -141.5);
      stroke(paper, 0.9);
      c.restore();
      // Decorative end collars & finial caps joining the horns cleanly
      for (const side of [-1, 1]) {
        c.fillStyle = acc2;
        c.fillRect(side > 0 ? 118 : -125, -146.5, 7, 16);
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.9;
        c.strokeRect(side > 0 ? 118 : -125, -146.5, 7, 16);
        circle(side * 146, -138.5, 6.2, ink);
        circle(side * 146, -138.5, 2.8, acc2);
      }

      // Carved bridge / tailpiece bar anchored with small pins
      c.fillStyle = ink;
      c.fillRect(-60, 90, 120, 7.5);
      c.save();
      c.globalAlpha *= 0.5;
      c.beginPath();
      c.moveTo(-58, 91.5);
      c.lineTo(58, 91.5);
      stroke(paper, 0.7);
      c.restore();
      for (const sx of [-53, 53]) {
        circle(sx, 93.8, 2.1, paper);
      }

      // Nine strings with wrapped tuning pins & plucked shimmer echo
      for (let i = -4; i <= 4; i++) {
        const isPlucked = i === 1;
        const color = isPlucked ? acc : ink;
        const tx = i * 20;
        const bx = i * 12;
        // String collar wrapping around the crossbar
        c.beginPath();
        c.moveTo(tx - 3, -143.5);
        c.lineTo(tx + 3, -141.5);
        c.moveTo(tx - 3, -138.5);
        c.lineTo(tx + 3, -136.5);
        stroke(isPlucked ? acc : paper, 0.85);
        // Tuning peg shank & round head
        c.beginPath();
        c.moveTo(tx, -144);
        c.lineTo(tx, -151);
        stroke(ink, 1.3);
        circle(tx, -151.5, 4.6, color);
        circle(tx - 1.2, -152.7, 1.1, paper);
        // Vibrating echo arcs alongside the plucked secret-chord string
        if (isPlucked) {
          c.save();
          c.globalAlpha *= 0.48;
          for (const amp of [-4.5, 4.5]) {
            c.beginPath();
            c.moveTo(tx, -133);
            c.quadraticCurveTo((tx + bx) / 2 + amp, -22, bx, 90);
            stroke(acc, 0.9);
          }
          c.restore();
        }
        // Main string
        c.beginPath();
        c.moveTo(tx, -149);
        c.lineTo(bx, 91);
        stroke(color, isPlucked ? 2.5 : 0.92);
        // Tiny anchor pin dot on the bridge bar
        circle(bx, 93.8, 1.5, isPlucked ? acc : paper);
      }

      // A stave unwinds from the strings. In C, the fourth and fifth are
      // F and G, followed by the minor fall to Am and major lift to F.
      const staff = (x) => -42 + 49 * Math.sin((x - 50) / 92);
      // Soft paper knock-out under the stave band where it passes the right horn
      c.save();
      c.beginPath();
      for (let x = 86; x <= 178; x += 3) {
        const spread = sm((x - 18) / 148);
        const yTop = staff(x) - 34 * spread;
        x === 86 ? c.moveTo(x, yTop) : c.lineTo(x, yTop);
      }
      for (let x = 178; x >= 86; x -= 3) {
        const spread = sm((x - 18) / 148);
        const yBot = staff(x) + 34 * spread;
        c.lineTo(x, yBot);
      }
      c.closePath();
      c.globalAlpha *= 0.78;
      c.fillStyle = paper;
      c.fill();
      c.restore();

      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        for (let x = 18; x <= 476; x += 3) {
          const spread = sm((x - 18) / 148);
          const sy = staff(x) + i * 15 * spread;
          x === 18 ? c.moveTo(x, sy) : c.lineTo(x, sy);
        }
        stroke(i === 0 ? ink : ink2, i === 0 ? 1.0 : 0.78);
      }
      // Subtle engraved double barline closing the four-chord phrase
      const ex = 468;
      const ey = staff(ex);
      c.beginPath();
      c.moveTo(ex, ey - 30);
      c.lineTo(ex, ey + 30);
      stroke(ink2, 0.9);
      c.beginPath();
      c.moveTo(ex + 6, ey - 30);
      c.lineTo(ex + 6, ey + 30);
      stroke(ink, 2.2);

      // Chord labels and engraved triads
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'italic 27px Georgia, serif';
      const changes = [
        ['F', 3],
        ['G', 2],
        ['Am', 1],
        ['F', 3],
      ];
      changes.forEach(([name, step], index) => {
        const x = 194 + index * 78;
        const y = staff(x);
        const isMinor = index === 2;
        c.fillStyle = isMinor ? acc : ink;
        c.fillText(name, x, y - 70);
        // Stem aligned tangentially to the left edge of the noteheads
        const topY = y + (step - 4) * 7.5;
        c.beginPath();
        c.moveTo(x - 10.2, topY);
        c.lineTo(x - 10.2, y + 62);
        stroke(paper, 2.6);
        c.beginPath();
        c.moveTo(x - 10.2, topY);
        c.lineTo(x - 10.2, y + 62);
        stroke(isMinor ? acc : ink, 1.55);
        for (let third = 0; third < 3; third++) {
          const ny = y + (step - 2 * third) * 7.5;
          c.beginPath();
          c.ellipse(x, ny, 11, 6.7, -0.32, 0, TAU);
          stroke(paper, 2.2);
          c.fillStyle = isMinor ? acc : ink;
          c.fill();
          stroke(ink, 0.55);
        }
      });
      c.restore();
    },
  });

  /* ================= JOY: the trio's real instruments (two violins, one double bass) ================= */
  /* ---------- violin family, drawn to real proportions (body length L px; u across, v down the body, 0 = top of the body, 1 = bottom) ----------
   violin: outline 356 mm with upper/C/lower bouts 168/112/208 mm, sharp corners, nut .37 L above the body, bridge between the f-hole notches, chinrest left of the tailpiece.
   double bass: viol form with sloping shoulders running into the neck, rounded corners, tall bridge with wings, brass machine-head plates, endpin to the floor. */
  const SI = (() => {
    const cat = (P, n) => {
      const o = [],
        m = P.length;
      for (let k = 0; k < m - 1; k++) {
        const a = P[Math.max(0, k - 1)],
          b = P[k],
          e = P[k + 1],
          f = P[Math.min(m - 1, k + 2)];
        for (let j = 0; j < n; j++) {
          const t = j / n,
            t2 = t * t,
            t3 = t2 * t,
            q = (i) =>
              0.5 *
              (2 * b[i] +
                (-a[i] + e[i]) * t +
                (2 * a[i] - 5 * b[i] + 4 * e[i] - f[i]) * t2 +
                (-a[i] + 3 * b[i] - 3 * e[i] + f[i]) * t3);
          o.push([q(0), q(1)]);
        }
      }
      return o;
    };
    const whole = (H) => {
      const R0 = H.concat([H[H.length - 1]]);
      return R0.concat(
        R0.slice(1, -1)
          .reverse()
          .map(([u, v]) => [-u, v]),
      );
    };
    // violin: three spline runs that meet at the corner tips so the corners stay sharp
    const VH = [].concat(
      cat(
        [
          [0, 0],
          [0.09, 0.006],
          [0.17, 0.035],
          [0.218, 0.085],
          [0.236, 0.15],
          [0.226, 0.212],
          [0.207, 0.255],
          [0.224, 0.292],
        ],
        5,
      ),
      cat(
        [
          [0.224, 0.292],
          [0.19, 0.302],
          [0.166, 0.345],
          [0.157, 0.43],
          [0.166, 0.515],
          [0.2, 0.562],
          [0.25, 0.578],
        ],
        5,
      ),
      cat(
        [
          [0.25, 0.578],
          [0.236, 0.6],
          [0.262, 0.655],
          [0.285, 0.725],
          [0.292, 0.8],
          [0.276, 0.88],
          [0.232, 0.945],
          [0.14, 0.99],
          [0, 1],
        ],
        5,
      ),
    );
    const BH = cat(
      [
        [0, -0.004],
        [0.048, 0],
        [0.088, 0.03],
        [0.133, 0.075],
        [0.178, 0.125],
        [0.214, 0.178],
        [0.233, 0.238],
        [0.228, 0.292],
        [0.207, 0.332],
        [0.178, 0.362],
        [0.166, 0.43],
        [0.174, 0.498],
        [0.202, 0.535],
        [0.24, 0.57],
        [0.274, 0.635],
        [0.295, 0.72],
        [0.298, 0.8],
        [0.279, 0.88],
        [0.229, 0.945],
        [0.13, 0.99],
        [0, 1],
      ],
      5,
    );
    const VO = whole(VH),
      BO = whole(BH);
    const inset = (P, d) => {
      const n = P.length;
      return P.map((q, i) => {
        const a = P[(i - 1 + n) % n],
          b = P[(i + 1) % n];
        let tx = b[0] - a[0],
          ty = b[1] - a[1];
        const l = Math.hypot(tx, ty) || 1;
        tx /= l;
        ty /= l;
        let nx = -ty,
          ny = tx;
        if (nx * -q[0] + ny * (0.5 - q[1]) < 0) {
          nx = -nx;
          ny = -ny;
        }
        return [q[0] + nx * d, q[1] + ny * d];
      });
    };
    const VI = [inset(VO, 0.014), inset(VO, 0.03), inset(VO, 0.05)],
      BI = [inset(BO, 0.012), inset(BO, 0.026), inset(BO, 0.044)];
    // spec per kind
    const SP = {
      v: {
        O: VO,
        I: VI,
        nut: -0.37,
        box: -0.565,
        scr: -0.62,
        sr: 0.05,
        fbE: 0.38,
        fbN: 0.031,
        fbW: 0.058,
        brT: 0.522,
        brF: 0.566,
        tp0: 0.6,
        tp1: 0.905,
        tw0: 0.046,
        tw1: 0.021,
        f: [0.058, 0.445, 0.05, 0.505, 0.122, 0.6, 0.112, 0.655, 0.0085],
        sN: 0.022,
        sB: 0.05,
        sT: 0.034,
        br: [
          [-0.056, 0.528],
          [-0.03, 0.522],
          [0, 0.519],
          [0.03, 0.522],
          [0.056, 0.528],
          [0.051, 0.545],
          [0.062, 0.566],
          [0.034, 0.566],
          [0.02, 0.556],
          [0, 0.553],
          [-0.02, 0.556],
          [-0.034, 0.566],
          [-0.062, 0.566],
          [-0.051, 0.545],
        ],
      },
      b: {
        O: BO,
        I: BI,
        nut: -0.4,
        box: -0.6,
        scr: -0.655,
        sr: 0.05,
        fbE: 0.33,
        fbN: 0.024,
        fbW: 0.056,
        brT: 0.466,
        brF: 0.572,
        tp0: 0.625,
        tp1: 0.925,
        tw0: 0.072,
        tw1: 0.034,
        f: [0.078, 0.43, 0.066, 0.5, 0.16, 0.61, 0.142, 0.69, 0.008],
        sN: 0.017,
        sB: 0.055,
        sT: 0.05,
        br: [
          [-0.062, 0.474],
          [-0.03, 0.466],
          [0, 0.463],
          [0.03, 0.466],
          [0.062, 0.474],
          [0.05, 0.5],
          [0.066, 0.515],
          [0.047, 0.532],
          [0.064, 0.572],
          [0.032, 0.572],
          [0.024, 0.55],
          [0, 0.538],
          [-0.024, 0.55],
          [-0.032, 0.572],
          [-0.064, 0.572],
          [-0.047, 0.532],
          [-0.066, 0.515],
          [-0.05, 0.5],
        ],
      },
    };
    const cub = (f, t) => {
      const s = 1 - t;
      return [
        s * s * s * f[0] + 3 * s * s * t * f[2] + 3 * s * t * t * f[4] + t * t * t * f[6],
        s * s * s * f[1] + 3 * s * s * t * f[3] + 3 * s * t * t * f[5] + t * t * t * f[7],
      ];
    };
    function pl(c, ok, P, closed) {
      let pen = 0;
      const M = P.length,
        n = closed ? M : M - 1;
      const put = (x, y) => {
        if (ok(x, y, 0)) {
          pen ? c.lineTo(x, y) : c.moveTo(x, y);
          pen = 1;
        } else pen = 0;
      };
      if (!M) return;
      put(P[0][0], P[0][1]);
      for (let i = 0; i < n; i++) {
        const A = P[i],
          B = P[(i + 1) % M],
          k = Math.max(1, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / 7));
        for (let j = 1; j <= k; j++) put(A[0] + ((B[0] - A[0]) * j) / k, A[1] + ((B[1] - A[1]) * j) / k);
      }
    }
    const shape = (c, P) => {
      c.moveTo(P[0][0], P[0][1]);
      for (let i = 1; i < P.length; i++) c.lineTo(P[i][0], P[i][1]);
      c.closePath();
    };
    // fills never land on the type: clip away the title rects for the whole instrument
    function clipType(c, O) {
      const pad = 6 * O.sc;
      c.beginPath();
      c.rect(0, 0, O.w, O.h);
      for (const r of (O.L && O.L.rs) || []) c.rect(r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2);
      c.clip('evenodd');
    }
    // vertical grain lines inside a local outline
    function grain(P, u0, u1, du) {
      const out = [];
      for (let u = u0; u <= u1; u += du) {
        const ts = [];
        for (let i = 0; i < P.length; i++) {
          const A = P[i],
            B = P[(i + 1) % P.length];
          if (A[0] < u != B[0] < u) ts.push(A[1] + ((B[1] - A[1]) * (u - A[0])) / (B[0] - A[0]));
        }
        ts.sort((a, b) => a - b);
        for (let k = 0; k + 1 < ts.length; k += 2) out.push([u, ts[k], ts[k + 1]]);
      }
      return out;
    }
    const GR = { v: grain(VI[0], -0.27, 0.27, 0.026), b: grain(BI[0], -0.28, 0.28, 0.022) };
    /* draw one instrument. x,y: centre of the top of the body; L: body length px; rot: 0 = scroll up.
    o.pluck: string shiver; o.ep: endpin length (bass) in L; o.knock: 0..1 rings on the bass rib */
    function inst(c, O, x, y, L, rot, lw, kind, o = {}) {
      const { ok, ink, ink2, acc, acc2, paper, p } = O,
        b = kind == 'b',
        S = SP[kind],
        cr = Math.cos(rot),
        sr = Math.sin(rot),
        T = (u, v) => [x + (u * cr - v * sr) * L, y + (u * sr + v * cr) * L],
        M = (A) => A.map((q) => T(q[0], q[1])),
        ga = c.globalAlpha,
        lwS = Math.max(0.3, lw * (b ? 0.5 : 0.38));
      c.save();
      clipType(c, O);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const ln = (A, B) => {
        const P = T(...A),
          Q = T(...B);
        seg(c, P[0], P[1], Q[0], Q[1], ok, 0, 4);
      };
      // endpin (under everything) / end button
      if (b) {
        const ep = o.ep == null ? 0.2 : o.ep;
        c.strokeStyle = ink;
        c.lineWidth = lw * 1.45;
        c.beginPath();
        ln([0, 1], [0, 1 + ep]);
        c.stroke();
        // Endpin collar ring & rubber floor tip
        c.lineWidth = lw * 1.05;
        c.beginPath();
        ln([-0.015, 1 + ep * 0.14], [0.015, 1 + ep * 0.14]);
        c.stroke();
        const tip = T(0, 1 + ep);
        if (ok(tip[0], tip[1], L * 0.014)) {
          c.beginPath();
          c.arc(tip[0], tip[1], L * 0.011, 0, TAU);
          c.fillStyle = ink;
          c.fill();
        }
      }
      // 3D carved rib depth/side wall along the right/lower shadow edge
      const rib = S.O.map(([u, v]) => [u + (b ? 0.022 : 0.026), v + (b ? 0.01 : 0.014)]);
      const ribM = M(rib);
      c.beginPath();
      shape(c, ribM);
      c.fillStyle = paper;
      c.fill();
      c.save();
      c.globalAlpha *= 0.26;
      c.fillStyle = ink;
      c.fill();
      c.restore();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.95;
      c.beginPath();
      pl(c, ok, ribM, 1);
      c.stroke();
      // body: knock-out, warm varnish wash, spruce grain, edge shading, purfling, outline
      const body = M(S.O);
      c.beginPath();
      shape(c, body);
      c.fillStyle = paper;
      c.fill();
      c.globalAlpha = ga * 0.22;
      c.fillStyle = acc2;
      c.fill();
      c.globalAlpha = ga;
      // Subtle organic spruce grain
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.3;
      c.globalAlpha = ga * 0.42;
      c.beginPath();
      for (let gi = 0; gi < GR[kind].length; gi++) {
        const [u, v0, v1] = GR[kind][gi];
        if (Math.abs(u) < 0.015) continue;
        const P = T(u, v0 + (gi % 2) * 0.012),
          Q = T(u, v1 - (gi % 3 === 0 ? 0.018 : 0.004));
        seg(c, P[0], P[1], Q[0], Q[1], ok, 0, 6);
      }
      c.stroke();
      c.globalAlpha = ga;
      // Localized arching shadow hatch on right/lower bout flank
      c.save();
      c.beginPath();
      shape(c, body);
      c.clip();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.42;
      c.globalAlpha = ga * 0.42;
      c.beginPath();
      for (let k = 1; k < 3; k++) {
        const I = S.I[k];
        let run = [];
        for (const q of I) {
          if (
            q[0] > 0.055 + k * 0.02 &&
            ((q[1] > 0.08 && q[1] < (b ? 0.29 : 0.23)) || (q[1] > (b ? 0.59 : 0.62) && q[1] < 0.985))
          )
            run.push(T(...q));
          else {
            if (run.length > 1) pl(c, ok, run, 0);
            run = [];
          }
        }
        if (run.length > 1) pl(c, ok, run, 0);
      }
      // Fine cross-ticks turning the lower-right bout edge
      for (let k = 0; k <= 16; k++) {
        const v = 0.64 + (k / 16) * 0.31;
        const du = 0.29 - Math.pow((v - 0.78) * 2.2, 2) * 0.07;
        ln([du - 0.06, v + 0.01], [du + 0.02, v - 0.025]);
      }
      c.stroke();
      c.restore();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.52;
      c.beginPath();
      pl(c, ok, M(S.I[0]), 1);
      c.stroke();
      c.lineWidth = lw * 1.5;
      c.beginPath();
      pl(c, ok, body, 1);
      c.stroke();
      // f-holes: S-stem with upper and lower eyes and the two notches
      c.fillStyle = ink;
      for (const sx of [-1, 1]) {
        const f = S.f.map((z, i) => (i % 2 == 0 && i < 8 ? z * sx : z)),
          n = 14,
          Lf = [],
          Rf = [];
        for (let k = 0; k <= n; k++) {
          const t = k / n,
            q = cub(f, t),
            q2 = cub(f, Math.min(1, t + 0.01)),
            q1 = cub(f, Math.max(0, t - 0.01));
          let tx = q2[0] - q1[0],
            ty = q2[1] - q1[1];
          const l = Math.hypot(tx, ty) || 1,
            wd = f[8] * (0.35 + 0.65 * Math.sin(t * PI));
          Lf.push([q[0] - (ty / l) * wd, q[1] + (tx / l) * wd]);
          Rf.push([q[0] + (ty / l) * wd, q[1] - (tx / l) * wd]);
        }
        const P = M(Lf.concat(Rf.reverse()));
        if (P.every((q) => ok(q[0], q[1], 0))) {
          c.beginPath();
          shape(c, P);
          c.fill();
        }
        c.beginPath();
        for (const [t, r] of [
          [0, 1.3],
          [1, 1.7],
        ]) {
          const q = T(...cub(f, t)),
            rr = f[8] * r * L;
          if (ok(q[0], q[1], rr)) {
            c.moveTo(q[0] + rr, q[1]);
            c.arc(q[0], q[1], rr, 0, TAU);
          }
        }
        c.fill();
        const m = cub(f, 0.5),
          m2 = cub(f, 0.52);
        let tx = m2[0] - m[0],
          ty = m2[1] - m[1];
        const l = Math.hypot(tx, ty) || 1;
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.7;
        c.beginPath();
        ln(
          [m[0] - (ty / l) * f[8] * 2.6, m[1] + (tx / l) * f[8] * 2.6],
          [m[0] + (ty / l) * f[8] * 2.6, m[1] - (tx / l) * f[8] * 2.6],
        );
        c.stroke();
      }
      // tailpiece (ebony) with its gut to the saddle; violin: fine tuner and chinrest
      const tp = M([
        [-S.tw0, S.tp0 + 0.01],
        [-S.tw0 * 0.6, S.tp0 - 0.004],
        [0, S.tp0 - 0.008],
        [S.tw0 * 0.6, S.tp0 - 0.004],
        [S.tw0, S.tp0 + 0.01],
        [S.tw1, S.tp1],
        [-S.tw1, S.tp1],
      ]);
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.6;
      c.beginPath();
      ln([-S.tw1 * 0.5, S.tp1], [0, 0.995]);
      ln([S.tw1 * 0.5, S.tp1], [0, 0.995]);
      c.stroke();
      c.beginPath();
      shape(c, tp);
      c.fillStyle = ink;
      c.globalAlpha = ga * 0.88;
      c.fill();
      c.globalAlpha = ga;
      c.lineWidth = lw * 0.8;
      c.stroke();
      c.strokeStyle = paper;
      c.globalAlpha = ga * 0.5;
      c.lineWidth = lw * 0.5;
      c.beginPath();
      ln([S.tw0 * 0.55, S.tp0 + 0.03], [S.tw1 * 0.6, S.tp1 - 0.03]);
      c.stroke();
      c.globalAlpha = ga;
      c.fillStyle = ink;
      c.beginPath();
      {
        const q = T(0, 1.004),
          r = L * (b ? 0.018 : 0.013);
        if (ok(q[0], q[1], r)) {
          c.moveTo(q[0] + r, q[1]);
          c.arc(q[0], q[1], r, 0, TAU);
        }
      }
      c.fill();
      if (!b) {
        const fq = T(0.03, S.tp0 + 0.035),
          r = L * 0.011;
        c.fillStyle = acc;
        c.beginPath();
        if (ok(fq[0], fq[1], r)) {
          c.moveTo(fq[0] + r, fq[1]);
          c.arc(fq[0], fq[1], r, 0, TAU);
        }
        c.fill();
        const chin = M(
          cat(
            [
              [-0.04, 0.86],
              [-0.06, 0.81],
              [-0.14, 0.8],
              [-0.24, 0.84],
              [-0.27, 0.9],
              [-0.22, 0.95],
              [-0.13, 0.965],
              [-0.06, 0.95],
              [-0.04, 0.9],
              [-0.04, 0.86],
            ],
            4,
          ),
        );
        c.beginPath();
        shape(c, chin);
        c.fillStyle = paper;
        c.fill();
        c.fillStyle = ink;
        c.globalAlpha = ga * 0.75;
        c.fill();
        c.globalAlpha = ga;
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.8;
        c.beginPath();
        pl(c, ok, chin, 1);
        c.stroke();
        c.strokeStyle = paper;
        c.globalAlpha = ga * 0.6;
        c.lineWidth = lw * 0.5;
        c.beginPath();
        pl(
          c,
          ok,
          M(
            cat(
              [
                [-0.08, 0.84],
                [-0.15, 0.83],
                [-0.22, 0.86],
                [-0.24, 0.9],
              ],
              3,
            ),
          ),
          0,
        );
        c.stroke();
        c.globalAlpha = ga;
      }
      // bridge cast shadow + standing maple bridge with its feet between the notches
      const brgSh = M(S.br.map(([u, v]) => [u + 0.014, v + 0.018]));
      c.save();
      c.globalAlpha = ga * 0.2;
      c.beginPath();
      shape(c, brgSh);
      c.fillStyle = ink;
      c.fill();
      c.restore();
      const brg = M(S.br);
      c.beginPath();
      shape(c, brg);
      c.fillStyle = paper;
      c.fill();
      c.globalAlpha = ga * 0.3;
      c.fillStyle = acc2;
      c.fill();
      c.globalAlpha = ga;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      pl(c, ok, brg, 1);
      c.stroke();
      c.lineWidth = lw * 0.55;
      c.beginPath();
      {
        const hy = S.brT + (S.brF - S.brT) * 0.32,
          hq = T(0, hy),
          r = L * (b ? 0.009 : 0.007);
        if (ok(hq[0], hq[1], r)) {
          c.moveTo(hq[0] + r, hq[1]);
          c.arc(hq[0], hq[1], r, 0, TAU);
        }
        for (const sx of [-1, 1])
          ln([sx * 0.012, S.brT + (S.brF - S.brT) * 0.55], [sx * 0.034, S.brT + (S.brF - S.brT) * 0.5]);
      }
      c.stroke();
      // fingerboard (ebony) over the neck, to the nut
      const fb = M([
        [-S.fbN, S.nut],
        [S.fbN, S.nut],
        [S.fbW, S.fbE - 0.01],
        [S.fbW * 0.7, S.fbE],
        [-S.fbW * 0.7, S.fbE],
        [-S.fbW, S.fbE - 0.01],
      ]);
      c.beginPath();
      shape(c, fb);
      c.fillStyle = ink;
      c.globalAlpha = ga * 0.82;
      c.fill();
      c.globalAlpha = ga;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.8;
      c.stroke();
      c.strokeStyle = paper;
      c.globalAlpha = ga * 0.45;
      c.lineWidth = lw * 0.5;
      c.beginPath();
      ln([S.fbN * 0.55, S.nut + 0.03], [S.fbW * 0.6, S.fbE - 0.03]);
      c.stroke();
      c.globalAlpha = ga;
      // pegbox and scroll (volute shown turning toward us)
      const pbw = b ? 0.036 : 0.03,
        pb = M([
          [-pbw, S.nut],
          [pbw, S.nut],
          [pbw * 0.82, S.box],
          [-pbw * 0.82, S.box],
        ]);
      c.beginPath();
      shape(c, pb);
      c.fillStyle = paper;
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.9;
      c.beginPath();
      pl(c, ok, pb, 1);
      c.stroke();
      c.fillStyle = ink;
      c.globalAlpha = ga * 0.8;
      c.beginPath();
      shape(
        c,
        M([
          [-pbw * 0.45, S.nut - 0.012],
          [pbw * 0.45, S.nut - 0.012],
          [pbw * 0.4, S.box + 0.012],
          [-pbw * 0.4, S.box + 0.012],
        ]),
      );
      c.fill();
      c.globalAlpha = ga;
      {
        const sc0 = T(0, S.scr),
          R1 = S.sr * L;
        c.beginPath();
        c.moveTo(sc0[0] + R1, sc0[1]);
        c.arc(sc0[0], sc0[1], R1, 0, TAU);
        c.fillStyle = paper;
        if (ok(sc0[0], sc0[1], R1)) c.fill();
        c.strokeStyle = ink;
        c.lineWidth = lw * 1.1;
        c.beginPath();
        trace(
          c,
          48,
          (t) => {
            const th = rot - PI / 2 + t * TAU * 2.25,
              r = R1 * (1 - 0.78 * t);
            return [sc0[0] + Math.cos(th) * r, sc0[1] + Math.sin(th) * r];
          },
          ok,
          0,
        );
        c.stroke();
        c.lineWidth = lw * 0.5;
        c.beginPath();
        trace(
          c,
          30,
          (t) => {
            const th = rot - PI / 2 + t * TAU * 1.25,
              r = R1 * (0.82 - 0.4 * t);
            return [sc0[0] + Math.cos(th) * r, sc0[1] + Math.sin(th) * r];
          },
          ok,
          0,
        );
        c.stroke();
      }
      if (b) {
        // machine heads: brass plates on both cheeks, worm gears, flat keys
        for (const sx of [-1, 1]) {
          const pl0 = M([
            [sx * pbw, S.nut - 0.03],
            [sx * (pbw + 0.016), S.nut - 0.03],
            [sx * (pbw * 0.82 + 0.016), S.box + 0.02],
            [sx * pbw * 0.82, S.box + 0.02],
          ]);
          c.beginPath();
          shape(c, pl0);
          c.fillStyle = acc2;
          c.fill();
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.7;
          c.stroke();
        }
        c.lineWidth = lw * 0.9;
        c.strokeStyle = ink;
        for (const sx of [-1, 1])
          for (const v of [S.nut - 0.065, S.nut - 0.145]) {
            c.beginPath();
            ln([sx * (pbw + 0.016), v], [sx * 0.105, v]);
            c.stroke();
            const g = T(sx * (pbw + 0.008), v),
              gr = L * 0.011;
            c.beginPath();
            if (ok(g[0], g[1], gr)) {
              c.moveTo(g[0] + gr, g[1]);
              c.arc(g[0], g[1], gr, 0, TAU);
            }
            c.fillStyle = ink;
            c.fill();
            const kq = T(sx * 0.125, v);
            c.beginPath();
            if (ok(kq[0], kq[1], L * 0.03)) {
              c.ellipse(kq[0], kq[1], L * 0.022, L * 0.032, rot, 0, TAU);
            }
            c.fillStyle = paper;
            c.fill();
            c.lineWidth = lw * 0.8;
            c.stroke();
          }
      } else {
        // four ebony pegs, two each side, staggered
        for (let k = 0; k < 4; k++) {
          const sx = k % 2 ? 1 : -1,
            v = S.nut - 0.04 - k * 0.038;
          c.strokeStyle = ink;
          c.lineWidth = lw * 1.1;
          c.beginPath();
          ln([sx * pbw, v], [sx * 0.078, v]);
          c.stroke();
          const q = T(sx * 0.1, v);
          c.beginPath();
          if (ok(q[0], q[1], L * 0.04)) c.ellipse(q[0], q[1], L * 0.024, L * 0.036, rot, 0, TAU);
          c.fillStyle = ink;
          c.globalAlpha = ga * 0.85;
          c.fill();
          c.globalAlpha = ga;
          c.lineWidth = lw * 0.6;
          c.stroke();
        }
      }
      // nut, strings (nut -> over the bridge -> tailpiece), with a shiver when plucked or bowed
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.2;
      c.beginPath();
      ln([-S.fbN, S.nut], [S.fbN, S.nut]);
      c.stroke();
      c.strokeStyle = b ? ink : ink;
      c.lineWidth = lwS;
      c.beginPath();
      for (let k = 0; k < 4; k++) {
        const f = (k - 1.5) / 1.5,
          vib = (o.pluck || 0) * Math.sin(p * 37 + k * 1.9) * 0.006,
          N = [f * S.sN, S.nut],
          Bq = [f * S.sB, S.brT + 0.002],
          Tq = [f * S.sT, S.tp0 - 0.004];
        trace(
          c,
          16,
          (t) => {
            const v = N[1] + (Bq[1] - N[1]) * t;
            return T(N[0] + (Bq[0] - N[0]) * t + vib * Math.sin(t * PI), v);
          },
          ok,
          0,
        );
        ln(Bq, Tq);
        if (!b) {
          ln([f * S.sN, S.nut], [f * pbw * 0.4, S.nut - 0.03 - k * 0.03]);
        }
      }
      c.stroke();
      if (b && o.knock) {
        c.strokeStyle = acc;
        c.lineWidth = lw * 0.85;
        const q = T(-0.245, 0.26);
        for (let j = 0; j < 2; j++) {
          const r = L * (0.045 + j * 0.036);
          if (!ok(q[0], q[1], r * 1.2)) continue;
          c.globalAlpha = ga * (j === 0 ? 0.8 : 0.45);
          c.beginPath();
          trace(
            c,
            18,
            (t) => {
              const th = rot + PI * 0.82 + t * 0.95;
              return [q[0] + Math.cos(th) * r, q[1] + Math.sin(th) * r];
            },
            ok,
            0,
          );
          c.stroke();
        }
        c.globalAlpha = ga;
      }
      c.restore();
      return T;
    }
    /* a bow from the frog (A) to the tip (B): cambered stick, straight hair, ebony frog with its eye, ivory head */
    function bow(c, O, A, B, lw, bass) {
      const { ok, ink, ink2, acc, paper } = O,
        dx = B[0] - A[0],
        dy = B[1] - A[1],
        Lb = Math.hypot(dx, dy) || 1,
        ux = dx / Lb,
        uy = dy / Lb,
        nx = -uy,
        ny = ux,
        P = (t, o) => [A[0] + ux * t * Lb + nx * o * Lb, A[1] + uy * t * Lb + ny * o * Lb],
        h0 = bass ? 0.05 : 0.042;
      c.save();
      clipType(c, O);
      c.lineCap = 'round';
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.45;
      c.beginPath();
      seg(c, ...P(0.07, h0), ...P(0.985, 0.016), ok, 0, 6);
      c.stroke();
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.3;
      c.beginPath();
      trace(c, 26, (t) => P(-0.03 + t * 1.03, 0.012 * Math.sin(t * PI)), ok, 0);
      c.stroke();
      const fr = [P(0.0, 0.004), P(0.13, 0.004), P(0.12, h0 + 0.008), P(0.035, h0 + 0.012), P(0.01, h0 * 0.5)];
      if (fr.every((q) => ok(q[0], q[1], 0))) {
        c.beginPath();
        shape(c, fr);
        c.fillStyle = ink;
        c.fill();
        const e = P(0.07, h0 * 0.55),
          r = Lb * 0.008;
        c.beginPath();
        c.arc(e[0], e[1], r, 0, TAU);
        c.fillStyle = acc;
        c.fill();
        c.strokeStyle = paper;
        c.lineWidth = lw * 0.6;
        c.beginPath();
        seg(c, ...P(0.035, h0 + 0.012), ...P(0.12, h0 + 0.008), ok, 0, 2);
        c.stroke();
      }
      const hd = [P(1, 0), P(0.975, -0.004), P(0.985, 0.02), P(0.998, 0.018)];
      if (hd.every((q) => ok(q[0], q[1], 0))) {
        c.beginPath();
        shape(c, hd);
        c.fillStyle = paper;
        c.fill();
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.8;
        c.stroke();
      }
      c.restore();
    }
    return { inst, bow };
  })();

  // the trio on stage: bass centre on its endpin, a violin at shoulder height either side, scrolls to the players' left
  K.register('joy', {
    id: 'trio',
    label: 'Two violins, one bass',
    draw(c, O) {
      const { h, cy, a, p, ok, ink, ink2, acc, acc2 } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      const Hb = Math.min(U * 2.6, h * 0.68),
        Lb = Hb / 1.9,
        Lv = Lb * 0.36,
        fy = cy + Hb * 0.5 + up * 0.3,
        bx = Math.min(xR - U * 1.0, O.w - 14 - U * 0.7 - Lv * 0.95),
        lx = bx - U * 1.05,
        rx = bx + U * 0.68,
        jump = (k) => Math.max(0, Math.sin(p * TAU * 0.55 + k * 2.1)) * U * 0.06 * sm(a * 1.5 - 0.3);
      c.save();
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.globalAlpha = ga;
      // spotlight cones and warm stage pools
      c.save();
      for (const x of [lx, bx, rx]) {
        const tx = x + (x - bx) * 0.25,
          ty = fy - Hb * 1.15;
        c.globalAlpha = ga * 0.1;
        c.fillStyle = acc2;
        const pool = ell(x, fy + U * 0.03, U * 0.42, U * 0.072, 28);
        fillOk(c, pool, acc2, ok);
        c.globalAlpha = ga * 0.22;
        c.strokeStyle = acc2;
        c.lineWidth = lw * 0.5;
        c.beginPath();
        L2(c, ok, [tx, ty], [x - U * 0.42, fy + U * 0.02], 8);
        L2(c, ok, [tx, ty], [x + U * 0.42, fy + U * 0.02], 8);
        c.stroke();
      }
      c.restore();
      c.save();
      c.globalAlpha = ga * 0.62;
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.7;
      c.beginPath();
      for (const x of [lx, bx, rx]) ring(c, ok, x, fy + U * 0.03, U * 0.42, U * 0.07);
      c.stroke();
      c.restore();
      // stage floorboards in receding perspective with staggered plank seams
      const flL = lx - U * 0.72,
        flR = rx + U * 0.58;
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.25;
      c.beginPath();
      L2(c, ok, [flL, fy], [flR, fy], 7);
      c.stroke();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.45;
      c.beginPath();
      for (let k = 1; k < 4; k++) {
        const yy = fy + U * 0.052 * k;
        L2(c, ok, [flL + k * U * 0.08, yy], [flR - k * U * 0.03, yy], 7);
      }
      for (let k = 0; k < 7; k++) {
        const u0 = flL + (flR - flL) * (0.08 + k * 0.14);
        const row = k % 3;
        L2(
          c,
          ok,
          [u0, fy + row * U * 0.052],
          [u0 - U * 0.04, fy + (row + 1) * U * 0.052],
          3,
        );
      }
      c.stroke();
      // grounded contact shadows directly beneath bass endpin & hovering violins
      c.save();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.48;
      c.globalAlpha = ga * 0.55;
      c.beginPath();
      hatch(c, ell(bx, fy + U * 0.015, U * 0.18, U * 0.032, 20), 0.18, Math.max(2, U * 0.016), ok);
      c.stroke();
      c.globalAlpha = ga * 0.28;
      c.beginPath();
      for (const x of [lx, rx]) {
        hatch(c, ell(x, fy + U * 0.025, U * 0.2, U * 0.03, 18), 0.18, Math.max(2.4, U * 0.022), ok);
      }
      c.stroke();
      c.restore();
      // the double bass, leaning back toward its player, endpin on the boards; bowed between fingerboard and bridge
      const br = -0.09 + Math.sin(p * 1.7) * 0.02,
        ep = 0.2,
        fyb = fy - jump(1),
        ax = bx + (1 + ep) * Math.sin(br) * Lb,
        ay = fyb - (1 + ep) * Math.cos(br) * Lb;
      const T = SI.inst(c, O, ax, ay, Lb, br, lw, 'b', {
        ep,
        pluck: sm(a) * 0.7,
        knock: (((p * 1.1) % 1) + 1) % 1,
      });
      {
        const q = T(0, 0.405),
          bl = Lb * 0.64,
          s = 0.35 + 0.22 * Math.sin(p * 4.3),
          an = br + 0.05,
          ux = Math.cos(an),
          uy = Math.sin(an),
          A = [q[0] - ux * bl * s, q[1] - uy * bl * s];
        SI.bow(c, O, A, [A[0] + ux * bl, A[1] + uy * bl], lw * 0.95, 1);
      }
      // two violins, chin end toward the bass, each bowed squarely across the strings near its bridge
      for (const [x, k] of [
        [lx, 0],
        [rx, 2],
      ]) {
        const vr = 1.18 + Math.sin(p * 2.3 + k) * 0.05,
          hv = fy - Hb * 0.7 - jump(k),
          ax2 = x + 0.5 * Math.sin(vr) * Lv,
          ay2 = hv - 0.5 * Math.cos(vr) * Lv;
        const V = SI.inst(c, O, ax2, ay2, Lv, vr, lw * 0.8, 'v', { pluck: sm(a) * 0.4 });
        const q = V(0, 0.46),
          bl = Lv * 2.05,
          s = 0.32 + 0.24 * Math.sin(p * 5.1 + k * 1.3),
          an = vr + 0.05,
          ux = Math.cos(an),
          uy = Math.sin(an),
          A = [q[0] + ux * bl * s, q[1] + uy * bl * s];
        SI.bow(c, O, A, [A[0] - ux * bl, A[1] - uy * bl], lw * 0.82, 0);
      }
      // a bow tossed in the air between songs
      const tp = (((p * 0.35) % 1) + 1) % 1,
        tx = bx + U * (-0.45 + tp * 0.9),
        ty = fy - Hb * 1.06 - Math.sin(tp * PI) * U * 0.2,
        th = p * 4,
        bl2 = Lv * 1.65;
      c.save();
      c.globalAlpha = ga * sm(a * 2 - 1) * (0.55 + 0.45 * Math.sin(tp * PI));
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.65;
      c.setLineDash && c.setLineDash([4, 4]);
      c.beginPath();
      trace(
        c,
        24,
        (t) => {
          const q = tp - t * 0.32;
          return [bx + U * (-0.45 + q * 0.9), fy - Hb * 1.06 - Math.sin(q * PI) * U * 0.2];
        },
        ok,
        0,
      );
      c.stroke();
      c.setLineDash && c.setLineDash([]);
      SI.bow(
        c,
        O,
        [tx - (Math.cos(th) * bl2) / 2, ty - (Math.sin(th) * bl2) / 2],
        [tx + (Math.cos(th) * bl2) / 2, ty + (Math.sin(th) * bl2) / 2],
        lw * 0.88,
        0,
      );
      c.restore();
      c.restore();
    },
  });

  // a catalogue plate: the three instruments side by side at true relative size, with a rule in centimetres and the three bows laid out

  /* ================= FORGET HER ================= */
  K.register('forgether', {
    id: 'vinyl',
    label: 'Blue seven-inch',
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, acc2, paper } = O;
      if (a < 0.01) return;
      const { U, lw, ga, up, xR } = base(O);
      const PW = Math.min(U * 2.75, w * 0.52),
        px1 = xR,
        px0 = px1 - PW,
        pt = cy - U * 0.72 + up,
        dep = U * 1.32,
        pf = pt + dep,
        th = U * 0.24,
        sk = U * 0.34,
        cx = px0 + PW * 0.41,
        cyy = pt + dep * 0.52,
        rx = PW * 0.345,
        ry = rx * 0.45;
      c.save();
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.globalAlpha = ga;

      // Grounded plinth contact shadow (hatched beneath front & right overhang)
      const footH = U * 0.045;
      const shPoly = [
        [px0 + U * 0.05, pf + th + footH],
        [px1 - sk + U * 0.06, pf + th + footH],
        [px1 + U * 0.08, pt + th + footH],
        [px1 + U * 0.02, pt + th + footH + U * 0.05],
        [px1 - sk + U * 0.02, pf + th + footH + U * 0.08],
        [px0 + U * 0.02, pf + th + footH + U * 0.05],
      ];
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.45;
      c.globalAlpha = ga * 0.42;
      c.beginPath();
      hatch(c, shPoly, 0.22, Math.max(2.2, U * 0.024), ok);
      c.stroke();
      c.restore();

      // Recessed rubber turntable feet under front & rear-right corners
      for (const [fx, fy] of [
        [px0 + U * 0.18, pf + th],
        [px1 - sk - U * 0.18, pf + th],
        [px1 - U * 0.12, pt + th],
      ]) {
        const ft = [
          [fx - U * 0.06, fy],
          [fx + U * 0.06, fy],
          [fx + U * 0.048, fy + footH],
          [fx - U * 0.048, fy + footH],
        ];
        plate(c, O, ft, { lw, w: 0.9, fill: ink });
      }

      // Plinth: top face, shaded right wood flank, detailed front fascia
      const top = [
          [px0 + sk, pt],
          [px1, pt],
          [px1 - sk, pf],
          [px0, pf],
        ],
        front = [
          [px0, pf],
          [px1 - sk, pf],
          [px1 - sk, pf + th],
          [px0, pf + th],
        ],
        side = [
          [px1 - sk, pf],
          [px1, pt],
          [px1, pt + th],
          [px1 - sk, pf + th],
        ];
      plate(c, O, side, { lw, w: 1.15, fill: paper });
      c.save();
      c.globalAlpha = ga * 0.18;
      fillOk(c, side, acc2, ok);
      c.restore();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.48;
      c.beginPath();
      hatch(c, side, 0.78, Math.max(2.4, U * 0.028), ok);
      c.stroke();
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.15;
      c.beginPath();
      poly(c, side, ok);
      c.stroke();

      plate(c, O, front, { lw, w: 1.25, fill: paper });
      c.save();
      c.globalAlpha = ga * 0.1;
      fillOk(c, front, acc2, ok);
      c.restore();
      // Subtle woodgrain lines along front plinth fascia
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.35;
      c.beginPath();
      for (const [f0, f1, fyF] of [
        [0.42, 0.72, 0.34],
        [0.54, 0.9, 0.66],
        [0.24, 0.38, 0.74],
      ]) {
        const fw = px1 - sk - px0;
        L2(c, ok, [px0 + fw * f0, pf + th * fyF], [px0 + fw * f1, pf + th * fyF], 6);
      }
      c.stroke();
      // Chamfered top lip highlight & trim rule along front edge
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.55;
      c.beginPath();
      L2(c, ok, [px0, pf + th * 0.14], [px1 - sk, pf + th * 0.14], 7);
      c.stroke();
      // Front controls: power toggle, 33/45 speed buttons (45 in acc), strobe lamp, pitch slider
      const by = pf + th * 0.57;
      for (let k = 0; k < 2; k++) {
        const bx = px0 + PW * 0.07 + k * U * 0.175;
        const bt = box(bx, by - th * 0.2, bx + U * 0.125, by + th * 0.2);
        plate(c, O, bt, { lw, w: 0.9, fill: k === 1 ? acc : paper });
      }
      // Small pilot lamp & horizontal pitch slot on the right of the front face
      const pLampX = px0 + PW * 0.07 + U * 0.44;
      if (ok(pLampX, by, U * 0.03)) {
        c.beginPath();
        c.arc(pLampX, by, U * 0.022, 0, TAU);
        c.fillStyle = acc2;
        c.fill();
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.7;
        c.stroke();
      }
      const slX0 = px1 - sk - U * 0.62,
        slX1 = px1 - sk - U * 0.14;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.85;
      c.beginPath();
      L2(c, ok, [slX0, by], [slX1, by], 4);
      c.stroke();
      const knobX = slX0 + (slX1 - slX0) * 0.56;
      plate(c, O, box(knobX - U * 0.028, by - th * 0.18, knobX + U * 0.028, by + th * 0.18), { lw, w: 0.8, fill: paper });

      // Top deck plate with subtle grain & rear dust-cover hinges
      plate(c, O, top, { lw, w: 1.35, fill: paper });
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.35;
      c.beginPath();
      for (let k = 0; k < 4; k++) {
        const yy = pt + dep * (0.14 + k * 0.22);
        const shift = ((pf - yy) / dep) * sk;
        L2(c, ok, [px0 + shift + PW * 0.76, yy], [px0 + shift + PW * 0.94, yy], 5);
      }
      c.stroke();
      // Rear hinges
      for (const frac of [0.22, 0.76]) {
        const hx = px0 + sk + (px1 - px0 - sk) * frac;
        const hg = box(hx - U * 0.06, pt - U * 0.04, hx + U * 0.06, pt + U * 0.015);
        plate(c, O, hg, { lw, w: 0.9, fill: ink2 });
      }
      // Subtle recessed inner deck border
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.45;
      c.beginPath();
      const ins = U * 0.04;
      poly(
        c,
        [
          [px0 + sk + ins, pt + ins * 0.7],
          [px1 - ins, pt + ins * 0.7],
          [px1 - sk - ins, pf - ins * 0.7],
          [px0 + ins, pf - ins * 0.7],
        ],
        ok,
      );
      c.stroke();

      // Platter: cast-metal rim thickness, contact shadow, strobe dots
      const pDepth = U * 0.055;
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.45;
      c.globalAlpha = ga * 0.4;
      c.beginPath();
      hatch(c, ell(cx + U * 0.025, cyy + pDepth + U * 0.015, rx * 1.03, ry * 1.03, 36), 0.2, Math.max(2, U * 0.02), ok);
      c.stroke();
      c.restore();
      const platSide = [];
      for (let k = 0; k <= 24; k++) {
        const t = (k / 24) * PI;
        platSide.push([cx + Math.cos(t) * rx, cyy + Math.sin(t) * ry]);
      }
      for (let k = 24; k >= 0; k--) {
        const t = (k / 24) * PI;
        platSide.push([cx + Math.cos(t) * rx, cyy + pDepth + Math.sin(t) * ry]);
      }
      plate(c, O, platSide, { lw, w: 1.0, fill: paper });
      // Stroboscopic speed dots along the front rim bevel
      c.fillStyle = ink;
      c.beginPath();
      for (let k = 1; k < 21; k++) {
        const t = (k / 21) * PI;
        const dx = cx + Math.cos(t) * rx * 0.99;
        const dy = cyy + pDepth * 0.52 + Math.sin(t) * ry;
        dot(c, ok, dx, dy, Math.max(0.7, U * 0.009));
      }
      c.fill();
      const plat = ell(cx, cyy, rx, ry, 48);
      plate(c, O, plat, { lw, w: 1.15, fill: paper });
      // Subtle turntable rubber mat ring
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.45;
      c.beginPath();
      ring(c, ok, cx, cyy, rx * 0.91, ry * 0.91);
      c.stroke();

      // 7-inch 45-rpm single: dense grooves, dead-wax run-out band, rotating specular sheen
      const r7 = rx * 0.69,
        ry7 = r7 * 0.45,
        rec = ell(cx, cyy, r7, ry7, 48);
      fillOk(c, rec, paper, ok);
      c.save();
      c.globalAlpha = ga * 0.24;
      fillOk(c, rec, ink, ok);
      c.restore();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.36;
      c.beginPath();
      for (let k = 0; k < 14; k++) {
        const f = 0.44 + k * 0.039;
        ring(c, ok, cx, cyy, r7 * f, ry7 * f);
      }
      c.stroke();
      // Wider dead-wax run-out band ring
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.55;
      c.beginPath();
      ring(c, ok, cx, cyy, r7 * 0.43, ry7 * 0.43);
      c.stroke();
      // Crisp double gloss-sheen wedge on the spinning vinyl
      const gl = p * 2.2;
      c.save();
      c.globalAlpha = ga * 0.68;
      c.fillStyle = paper;
      for (const baseAng of [gl, gl + PI]) {
        const wedge = [];
        for (let k = 0; k <= 6; k++) {
          const th2 = baseAng + (k / 6) * 0.38;
          wedge.push([cx + Math.cos(th2) * r7 * 0.97, cyy + Math.sin(th2) * ry7 * 0.97]);
        }
        for (let k = 6; k >= 0; k--) {
          const th2 = baseAng + (k / 6) * 0.38;
          wedge.push([cx + Math.cos(th2) * r7 * 0.41, cyy + Math.sin(th2) * ry7 * 0.41]);
        }
        fillOk(c, wedge, paper, ok);
      }
      c.restore();
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.25;
      c.beginPath();
      ring(c, ok, cx, cyy, r7, ry7);
      c.stroke();

      // Unobstructed center label + 45-rpm big hole & 3-prong spider adapter
      const lb = ell(cx, cyy, r7 * 0.37, ry7 * 0.37, 34);
      fillOk(c, lb, paper, ok);
      c.save();
      c.globalAlpha = ga * 0.28;
      fillOk(c, lb, acc2, ok);
      c.restore();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.85;
      c.beginPath();
      ring(c, ok, cx, cyy, r7 * 0.37, ry7 * 0.37);
      c.stroke();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.45;
      c.beginPath();
      ring(c, ok, cx, cyy, r7 * 0.31, ry7 * 0.31);
      c.stroke();
      // 45-rpm spider adapter (clear center!)
      const spR = r7 * 0.165,
        spRy = ry7 * 0.165;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.95;
      c.beginPath();
      ring(c, ok, cx, cyy, spR, spRy);
      for (let k = 0; k < 3; k++) {
        const t = gl * 0.35 + (k * TAU) / 3;
        L2(
          c,
          ok,
          [cx + Math.cos(t) * r7 * 0.055, cyy + Math.sin(t) * ry7 * 0.055],
          [cx + Math.cos(t) * r7 * 0.165, cyy + Math.sin(t) * ry7 * 0.165],
          3,
        );
      }
      c.stroke();
      // Center metal spindle pin
      if (ok(cx, cyy, U * 0.025)) {
        c.beginPath();
        c.ellipse(cx, cyy, r7 * 0.045, ry7 * 0.045, 0, 0, TAU);
        c.fillStyle = ink;
        c.fill();
      }

      // Tonearm assembly: tiered gimbal base, anti-skate dial, knurled counterweight, S-arm, headshell & stylus
      const pvx = px1 - PW * 0.16,
        pvy = pt + dep * 0.23,
        nd = [cx + r7 * 0.85 * Math.cos(-0.22), cyy + ry7 * 0.85 * Math.sin(-0.22)];
      // Gimbal pedestal base with vertical skirt
      plate(c, O, ell(pvx, pvy + U * 0.03, U * 0.14, U * 0.072, 24), { lw, w: 0.9, fill: paper });
      plate(c, O, ell(pvx, pvy, U * 0.135, U * 0.068, 24), { lw, w: 1.0, fill: paper });
      plate(c, O, ell(pvx, pvy - U * 0.045, U * 0.065, U * 0.036, 18), { lw, w: 0.95, fill: paper });
      // Anti-skate dial beside the pivot
      const asX = pvx - U * 0.15,
        asY = pvy + U * 0.06;
      plate(c, O, ell(asX, asY, U * 0.032, U * 0.019, 14), { lw, w: 0.8, fill: paper });
      // Tonearm rest latch
      const arX = pvx - U * 0.03,
        arY = pvy + dep * 0.34;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.9;
      c.beginPath();
      L2(c, ok, [arX, arY], [arX, arY - U * 0.08], 3);
      L2(c, ok, [arX - U * 0.025, arY - U * 0.08], [arX + U * 0.025, arY - U * 0.08], 2);
      c.stroke();
      // Counterweight behind pivot
      const cwEnd = [pvx + U * 0.14, pvy - U * 0.11];
      c.strokeStyle = ink;
      c.lineWidth = lw * 2.2;
      c.beginPath();
      L2(c, ok, [pvx, pvy - U * 0.05], cwEnd, 3);
      c.stroke();
      plate(
        c,
        O,
        [
          [cwEnd[0] - U * 0.04, cwEnd[1] - U * 0.03],
          [cwEnd[0] + U * 0.03, cwEnd[1] - U * 0.052],
          [cwEnd[0] + U * 0.055, cwEnd[1] + U * 0.01],
          [cwEnd[0] - U * 0.015, cwEnd[1] + U * 0.032],
        ],
        { lw, w: 0.95, fill: ink2 },
      );
      // Chrome S-shaped tubular tonearm
      const armPts = (t) => [
        pvx + (nd[0] - pvx) * t + Math.sin(t * PI * 1.15) * U * 0.095,
        pvy - U * 0.05 + (nd[1] - pvy + U * 0.05 - U * 0.045) * t - Math.sin(t * PI * 0.85) * U * 0.055,
      ];
      c.strokeStyle = ink;
      c.lineWidth = lw * 2.6;
      c.beginPath();
      trace(c, 22, armPts, ok, 0);
      c.stroke();
      c.save();
      c.globalAlpha = ga * 0.72;
      c.strokeStyle = paper;
      c.lineWidth = lw * 0.85;
      c.beginPath();
      trace(c, 22, armPts, ok, 0);
      c.stroke();
      c.restore();
      // Headshell, cartridge & stylus touching the outer groove
      const hs = [
        [nd[0] - U * 0.068, nd[1] - U * 0.045],
        [nd[0] + U * 0.025, nd[1] - U * 0.065],
        [nd[0] + U * 0.042, nd[1] - U * 0.025],
        [nd[0] - U * 0.052, nd[1] - U * 0.004],
      ];
      plate(c, O, hs, { lw, w: 0.95, fill: paper });
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.8;
      c.beginPath();
      L2(c, ok, [nd[0] - U * 0.045, nd[1] - U * 0.008], [nd[0] - U * 0.022, nd[1] + U * 0.02], 2);
      c.stroke();
      if (ok(nd[0], nd[1], 3)) {
        c.beginPath();
        c.arc(nd[0] - U * 0.022, nd[1] + U * 0.022, Math.max(0.9, U * 0.012), 0, TAU);
        c.fillStyle = ink;
        c.fill();
      }

      // Rose draped gracefully across the LOWER-LEFT rim — keeping the 45-rpm center hole completely clear!
      const rg = sm(a * 1.5 - 0.3),
        rsx = cx + r7 * 0.56,
        rsy = cyy + ry7 * 1.06,
        rex = cx - r7 * 0.72,
        rey = cyy + ry7 * 0.54;
      if (rg > 0.02) {
        c.save();
        c.globalAlpha = ga * rg;
        const stemPt = (t) => [
          rsx + (rex - rsx) * t + Math.sin(t * PI) * U * 0.04,
          rsy + (rey - rsy) * t + Math.sin(t * PI) * U * 0.085,
        ];
        // Soft contact shadow under stem & rose
        c.save();
        c.globalAlpha = ga * rg * 0.25;
        c.strokeStyle = ink;
        c.lineWidth = lw * 2.2;
        c.beginPath();
        trace(
          c,
          20,
          (t) => {
            const q = stemPt(t);
            return [q[0] + U * 0.02, q[1] + U * 0.032];
          },
          ok,
          0,
        );
        c.stroke();
        c.restore();
        // Paired botanical rose leaves with midribs
        for (const [t, ang, scL] of [
          [0.34, -2.05, U * 0.2],
          [0.58, 1.38, U * 0.17],
          [0.72, -1.65, U * 0.14],
        ]) {
          const lp = stemPt(t),
            ca = Math.cos(ang),
            sa = Math.sin(ang),
            LP = (u, v) => [lp[0] + (u * ca - v * sa) * scL, lp[1] + (u * sa + v * ca) * scL];
          const lPoly = [
            LP(0, 0),
            LP(0.32, -0.26),
            LP(0.68, -0.22),
            LP(1, 0),
            LP(0.68, 0.22),
            LP(0.32, 0.26),
          ];
          plate(c, O, lPoly, { lw, w: 0.85, fill: paper });
          c.strokeStyle = ink2;
          c.lineWidth = lw * 0.45;
          c.beginPath();
          L2(c, ok, LP(0, 0), LP(0.92, 0), 3);
          for (const vv of [0.25, 0.5, 0.72]) {
            L2(c, ok, LP(vv, 0), LP(vv + 0.12, -0.15), 2);
            L2(c, ok, LP(vv, 0), LP(vv + 0.12, 0.15), 2);
          }
          c.stroke();
        }
        // Main curved stem & sharp thorns
        c.strokeStyle = ink;
        c.lineWidth = lw * 1.45;
        c.beginPath();
        trace(c, 22, stemPt, ok, 0);
        c.stroke();
        c.fillStyle = ink;
        for (const [t, sd] of [
          [0.2, 1],
          [0.45, -1],
          [0.68, 1],
        ]) {
          const q = stemPt(t);
          if (!ok(q[0], q[1], 4)) continue;
          c.beginPath();
          c.moveTo(q[0], q[1]);
          c.lineTo(q[0] + U * 0.025 * sd, q[1] - U * 0.028 * sd);
          c.lineTo(q[0] - U * 0.015, q[1] + U * 0.012);
          c.closePath();
          c.fill();
        }
        // Sculpted layered rose blossom
        const rxC = rex - U * 0.055,
          ryC = rey - U * 0.03,
          rSize = U * 0.155;
        if (ok(rxC, ryC, rSize * 1.3)) {
          // Calyx sepals cradling the blossom
          c.fillStyle = ink;
          for (const ang of [0.2, 0.95, 2.35]) {
            c.beginPath();
            c.moveTo(rxC + Math.cos(ang) * rSize * 0.65, ryC + Math.sin(ang) * rSize * 0.65);
            c.lineTo(rxC + Math.cos(ang + 0.25) * rSize * 1.28, ryC + Math.sin(ang + 0.25) * rSize * 1.28);
            c.lineTo(rxC + Math.cos(ang + 0.45) * rSize * 0.6, ryC + Math.sin(ang + 0.45) * rSize * 0.6);
            c.closePath();
            c.fill();
          }
          // Outer scalloped cupped petals
          const outer = [];
          for (let k = 0; k < 30; k++) {
            const th2 = (k / 30) * TAU;
            const rad = rSize * (0.94 + 0.11 * Math.sin(th2 * 5 + 0.4));
            outer.push([rxC + Math.cos(th2) * rad, ryC + Math.sin(th2) * rad * 0.92]);
          }
          fillOk(c, outer, acc, ok);
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.95;
          c.beginPath();
          poly(c, outer, ok);
          c.stroke();
          // Layered inner spiral petal curls + delicate ink shadow arcs
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.72;
          c.beginPath();
          for (let k = 0; k < 5; k++) {
            const t0 = p * 0.12 + k * 1.28,
              rr = rSize * (0.22 + k * 0.13);
            c.moveTo(rxC + Math.cos(t0) * rr, ryC + Math.sin(t0) * rr * 0.9);
            c.arc(rxC, ryC, rr, t0, t0 + PI * 1.15);
          }
          c.stroke();
          // Crisp paper specular edge glints on upper-left petal rims
          c.save();
          c.globalAlpha = ga * rg * 0.55;
          c.strokeStyle = paper;
          c.lineWidth = lw * 0.75;
          c.beginPath();
          c.arc(rxC, ryC, rSize * 0.72, PI * 1.05, PI * 1.55);
          c.stroke();
          c.restore();
        }
        // Gracefully drifting cupped petals arcing upward & right in open air (never over the plinth buttons!)
        for (let k = 0; k < 4; k++) {
          const pxP = cx + r7 * (0.5 + k * 0.34) + Math.sin(p * 1.4 + k * 2.1) * U * 0.04,
            pyP = cyy - ry7 * (0.75 + k * 0.32) - Math.cos(p * 1.1 + k) * U * 0.03,
            ps = U * (0.048 - k * 0.005),
            rot = -0.4 + k * 0.65 + Math.sin(p + k) * 0.2;
          if (!ok(pxP, pyP, ps * 2)) continue;
          c.save();
          c.translate(pxP, pyP);
          c.rotate(rot);
          c.globalAlpha = ga * rg * (0.9 - k * 0.12);
          c.beginPath();
          c.moveTo(-ps, 0);
          c.bezierCurveTo(-ps * 0.3, -ps * 0.85, ps * 0.8, -ps * 0.7, ps, 0);
          c.bezierCurveTo(ps * 0.7, ps * 0.65, -ps * 0.3, ps * 0.7, -ps, 0);
          c.closePath();
          c.fillStyle = acc;
          c.fill();
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.6;
          c.stroke();
          c.restore();
        }
        c.restore();
      }
      c.restore();
    },
  });

  /* ================= SWEET CHILD O' MINE ================= */
  // a '59-style single-cut with carved sunburst top, two humbuckers, four knobs, toggle, open-book headstock
  const LP_B = [
    [-0.065, 0.06],
    [-0.15, 0.0],
    [-0.25, 0.0],
    [-0.32, 0.06],
    [-0.35, 0.17],
    [-0.335, 0.3],
    [-0.32, 0.38],
    [-0.37, 0.5],
    [-0.41, 0.64],
    [-0.39, 0.8],
    [-0.29, 0.93],
    [-0.12, 1],
    [0.12, 1],
    [0.29, 0.93],
    [0.39, 0.8],
    [0.41, 0.64],
    [0.38, 0.5],
    [0.345, 0.4],
    [0.34, 0.29],
    [0.31, 0.18],
    [0.265, 0.1],
    [0.215, 0.085],
    [0.175, 0.12],
    [0.135, 0.21],
    [0.095, 0.275],
    [0.065, 0.29],
  ];
  const LP_NUT = -0.75,
    LP_BR = 0.68,
    lpFret = (k) => LP_NUT + (LP_BR - LP_NUT) * (1 - Math.pow(2, -k / 12)),
    lpStr = (i, v) => {
      const f = (i - 2.5) / 2.5,
        t = (v - LP_NUT) / (LP_BR - LP_NUT);
      return f * (0.042 + 0.026 * t);
    };
  function lesPaul(c, O, x, y, s, rot, lw) {
    const { ok, ink, ink2, acc, acc2, paper } = O,
      P = xf(x, y, s, rot),
      M = (A) => A.map((q) => P(q[0], q[1]));
    const body = M(spl(LP_B, 4));
    const sh = (f) =>
      M(
        spl(
          LP_B.map(([u, v]) => [u * f, 0.5 + (v - 0.5) * f + 0.025 * (1 - f)]),
          4,
        ),
      );
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // Solid carved-body mahogany side thickness along lower-right silhouette
    const side = M(spl(LP_B.map(([u, v]) => [u + 0.024, v + 0.018]), 4));
    fillOk(c, side, paper, ok);
    c.save();
    c.globalAlpha *= 0.25;
    fillOk(c, side, ink, ok);
    c.restore();
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.1;
    c.beginPath();
    poly(c, side, ok);
    c.stroke();

    // Base body knock-out + warm amber sunburst carved-top wash + flame-maple grain
    fillOk(c, body, paper, ok);
    c.save();
    if (allOk(body, ok)) {
      path(c, body);
      c.clip();
      // Outer sunburst dark cross-hatched rim
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.45;
      c.globalAlpha *= 0.52;
      c.beginPath();
      hatch(c, body, rot + 0.72, Math.max(2.1, s * 0.018), ok);
      hatch(c, body, rot - 0.72, Math.max(2.1, s * 0.018), ok);
      c.stroke();
    }
    c.restore();
    // Mid amber sunburst band
    const m1 = sh(0.84);
    fillOk(c, m1, paper, ok);
    c.save();
    c.globalAlpha *= 0.24;
    fillOk(c, m1, acc2, ok);
    c.restore();
    c.save();
    c.strokeStyle = acc2;
    c.lineWidth = lw * 0.52;
    c.globalAlpha *= 0.72;
    c.beginPath();
    hatch(c, m1, rot + 0.68, Math.max(2.2, s * 0.02), ok);
    c.stroke();
    c.restore();
    // Pale carved maple center with subtle tiger-stripe flame grain
    const m2 = sh(0.62);
    fillOk(c, m2, paper, ok);
    c.save();
    c.globalAlpha *= 0.14;
    fillOk(c, m2, acc2, ok);
    c.restore();
    c.save();
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.34;
    c.globalAlpha *= 0.38;
    c.beginPath();
    hatch(c, m2, rot + 0.08, Math.max(3.2, s * 0.036), ok);
    c.stroke();
    c.restore();
    // Outer body contour & cream binding inner rule
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.65;
    c.beginPath();
    poly(c, body, ok);
    c.stroke();
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.45;
    c.beginPath();
    poly(c, sh(0.955), ok);
    c.stroke();
    // Cream single-cut pickguard beside the bridge/neck pickups
    const pg = M(
      spl(
        [
          [0.14, 0.26],
          [0.24, 0.265],
          [0.295, 0.36],
          [0.27, 0.53],
          [0.155, 0.58],
          [0.14, 0.42],
        ],
        3,
      ),
    );
    plate(c, O, pg, { lw, w: 0.75, fill: paper });

    // Dual humbuckers with mounting rings, coils, and pole pieces aligned directly under each string!
    for (const v of [0.37, 0.585]) {
      const ringB = M(box(-0.142, v - 0.058, 0.142, v + 0.058));
      plate(c, O, ringB, { lw, w: 0.85, fill: paper });
      const B = M(box(-0.122, v - 0.044, 0.122, v + 0.044));
      fillOk(c, B, paper, ok);
      c.save();
      c.globalAlpha *= 0.18;
      fillOk(c, B, ink, ok);
      c.restore();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.85;
      c.beginPath();
      poly(c, B, ok);
      c.stroke();
      c.lineWidth = lw * 0.55;
      c.beginPath();
      L2(c, ok, P(-0.122, v), P(0.122, v), 4);
      c.stroke();
      c.fillStyle = ink;
      c.beginPath();
      for (let k = 0; k < 6; k++)
        for (const dv of [-0.022, 0.022]) {
          const q = P(lpStr(k, v), v + dv);
          dot(c, ok, q[0], q[1], Math.max(0.65, s * 0.0075));
        }
      c.fill();
    }
    // Tune-o-matic bridge & stop-bar tailpiece with mounting studs
    const tb = M(box(-0.115, LP_BR - 0.017, 0.115, LP_BR + 0.017));
    plate(c, O, tb, { lw, w: 0.95, fill: paper });
    const sp = M(box(-0.132, 0.764, 0.132, 0.802));
    plate(c, O, sp, { lw, w: 1.0, fill: paper });
    c.fillStyle = ink;
    c.beginPath();
    for (const [u, v] of [
      [-0.105, LP_BR],
      [0.105, LP_BR],
      [-0.112, 0.783],
      [0.112, 0.783],
    ]) {
      const q = P(u, v);
      dot(c, ok, q[0], q[1], Math.max(0.7, s * 0.01));
    }
    c.fill();
    // Four fluted amber speed knobs
    for (const [u, v] of [
      [0.17, 0.72],
      [0.29, 0.655],
      [0.2, 0.86],
      [0.31, 0.795],
    ]) {
      const q = P(u, v),
        r = s * 0.036;
      if (!ok(q[0], q[1], r * 1.1)) continue;
      c.beginPath();
      c.arc(q[0], q[1], r, 0, TAU);
      c.fillStyle = paper;
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.85;
      c.stroke();
      c.save();
      c.globalAlpha *= 0.28;
      c.beginPath();
      c.arc(q[0], q[1], r * 0.66, 0, TAU);
      c.fillStyle = acc2;
      c.fill();
      c.restore();
      c.beginPath();
      c.arc(q[0], q[1], r * 0.56, 0, TAU);
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.55;
      c.stroke();
    }
    // Toggle switch with circular poker-chip washer ring
    const tg = P(-0.25, 0.14);
    if (ok(tg[0], tg[1], s * 0.05)) {
      c.beginPath();
      c.arc(tg[0], tg[1], s * 0.044, 0, TAU);
      c.fillStyle = paper;
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.8;
      c.stroke();
      c.beginPath();
      ring(c, ok, tg[0], tg[1], s * 0.02, s * 0.02);
      L2(c, ok, tg, P(-0.21, 0.085), 3);
      c.stroke();
      const tip = P(-0.21, 0.085);
      c.beginPath();
      c.arc(tip[0], tip[1], Math.max(0.8, s * 0.011), 0, TAU);
      c.fillStyle = acc2;
      c.fill();
      c.stroke();
    }
    // Neck with cream binding, dark rosewood board, frets & pearl trapezoid inlays
    const nk = M([
      [-0.065, 0.3],
      [-0.05, LP_NUT],
      [0.05, LP_NUT],
      [0.065, 0.3],
    ]);
    plate(c, O, nk, { lw, w: 1.15, fill: paper });
    const fbInner = M([
      [-0.056, 0.298],
      [-0.042, LP_NUT],
      [0.042, LP_NUT],
      [0.056, 0.298],
    ]);
    c.save();
    c.globalAlpha *= 0.18;
    fillOk(c, fbInner, ink, ok);
    c.restore();
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.58;
    c.beginPath();
    for (let k = 1; k <= 22; k++) {
      const v = lpFret(k);
      if (v > 0.3) break;
      const hw = 0.048 + (0.015 * (v - LP_NUT)) / (0.3 - LP_NUT);
      L2(c, ok, P(-hw, v), P(hw, v), 4);
    }
    c.stroke();
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.48;
    for (const k of [3, 5, 7, 9, 12, 15, 17, 19, 21]) {
      const v0 = lpFret(k - 1),
        v1 = lpFret(k);
      if (v1 > 0.3) break;
      const vm = (v0 + v1) / 2,
        hh = (v1 - v0) * 0.28,
        T = M([
          [-0.028, vm - hh],
          [0.028, vm - hh],
          [0.034, vm + hh],
          [-0.034, vm + hh],
        ]);
      fillOk(c, T, paper, ok);
      c.beginPath();
      poly(c, T, ok);
      c.stroke();
    }
    c.lineWidth = lw * 1.9;
    c.strokeStyle = ink;
    c.beginPath();
    L2(c, ok, P(-0.05, LP_NUT), P(0.05, LP_NUT), 3);
    c.stroke();
    // Open-book headstock with dark face wash, truss-rod cover, three keystone tuners per side
    const hn = LP_NUT,
      hd = M([
        [-0.05, hn],
        [-0.085, hn - 0.1],
        [-0.1, hn - 0.3],
        [-0.04, hn - 0.33],
        [0, hn - 0.31],
        [0.04, hn - 0.33],
        [0.1, hn - 0.3],
        [0.085, hn - 0.1],
        [0.05, hn],
      ]);
    plate(c, O, hd, { lw, w: 1.25, fill: paper });
    c.save();
    c.globalAlpha *= 0.22;
    fillOk(c, hd, ink, ok);
    c.restore();
    // Bell-shaped truss-rod cover at the base of the headstock
    const tr = M([
      [-0.018, hn - 0.012],
      [0.018, hn - 0.012],
      [0.01, hn - 0.068],
      [-0.01, hn - 0.068],
    ]);
    plate(c, O, tr, { lw, w: 0.65, fill: paper });
    const tu = [];
    for (let k = 0; k < 6; k++) {
      const sd = k < 3 ? -1 : 1,
        v = hn - 0.07 - (k % 3) * 0.085;
      tu.push([sd * 0.058, v]);
    }
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.85;
    c.beginPath();
    for (const [u, v] of tu) {
      const q = P(u, v),
        r = s * 0.013;
      dot(c, ok, q[0], q[1], r);
      const sd = Math.sign(u);
      L2(c, ok, P(u + sd * 0.03, v), P(u + sd * 0.072, v), 3);
      const k2 = [
        P(u + sd * 0.076, v - 0.022),
        P(u + sd * 0.112, v - 0.027),
        P(u + sd * 0.112, v + 0.027),
        P(u + sd * 0.076, v + 0.022),
      ];
      poly(c, k2, ok);
    }
    c.stroke();
    // Six strings with subtle bass-to-treble taper
    for (let k = 0; k < 6; k++) {
      c.strokeStyle = ink;
      c.lineWidth = Math.max(0.32, lw * (0.58 - k * 0.05));
      c.beginPath();
      const A = P(lpStr(k, LP_BR), LP_BR),
        B = P(lpStr(k, LP_NUT), LP_NUT),
        T = P(...tu[k < 3 ? 2 - k : k]);
      L2(c, ok, A, P(lpStr(k, 0.78), 0.78), 3);
      L2(c, ok, A, B, 7);
      L2(c, ok, B, T, 3);
      c.stroke();
    }
    c.restore();
    return P;
  }
  function topHat(c, O, x, y, s, rot, lw) {
    const { ok, ink, ink2, acc2, paper } = O,
      P = xf(x, y, s, rot),
      M = (A) => A.map((q) => P(q[0], q[1]));
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const crown = M(
      spl(
        [
          [-0.42, 0],
          [-0.46, -0.9],
          [-0.3, -1.0],
          [0.3, -1.0],
          [0.46, -0.9],
          [0.42, 0],
        ],
        3,
        1,
      ),
    );
    plate(c, O, crown, { lw, w: 1.25, h: rot + PI / 2, hs: Math.max(1.6, s * 0.055), hc: ink2 });
    // Subtle dark satin hatband with small brass buckle echo (acc2)
    const band = M([
      [-0.43, -0.12],
      [0.43, -0.12],
      [0.425, -0.32],
      [-0.435, -0.32],
    ]);
    if (allOk(band, ok)) {
      path(c, band);
      c.fillStyle = ink;
      c.fill();
      const bkl = M(box(-0.12, -0.3, 0.12, -0.14));
      plate(c, O, bkl, { lw, w: 0.7, fill: acc2 });
    }
    const brim = ell(...P(0, 0), s * 0.82, s * 0.21, 32, rot);
    plate(c, O, brim, { lw, w: 1.25 });
    const tp = ell(...P(0, -1), s * 0.38, s * 0.085, 24, rot);
    plate(c, O, tp, { lw, w: 1.0 });
    c.restore();
  }

  K.register('sweetchild', {
    id: 'riff',
    label: 'The intro riff',
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, acc2, paper } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      const s = Math.min(U * 1.3, w * 0.27),
        rot = 0.66 + d * 0.06,
        gx = xR - U * 1.05,
        gy = cy + U * 0.1 + up;
      c.save();
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.globalAlpha = ga;
      const P = lesPaul(c, O, gx, gy, s, rot, lw);
      // Top hat perched jauntily on the upper corner of the open-book headstock
      topHat(c, O, ...P(0.045, LP_NUT - 0.305), s * 0.165, rot - 0.14, lw);
      // detail plate: frets 11-16 enlarged, the eight-note figure skipping strings, lit one note after another
      const N = [
          [2, 12],
          [4, 15],
          [3, 14],
          [3, 12],
          [5, 15],
          [3, 14],
          [5, 14],
          [3, 14],
        ],
        act = Math.floor((((p * 5) % 8) + 8) % 8),
        lit = sm(a * 1.4 - 0.2);
      const cv = (lpFret(11) + lpFret(16)) / 2,
        cc = P(0, cv),
        cr = s * 0.2;
      const iw = Math.min(U * 1.62, w * 0.33),
        ih = iw * 0.45,
        ix = gx - s * 0.56 - iw * 0.5,
        iy = cy - U * 1.02 + up * 0.6;
      c.save();
      c.globalAlpha = ga * lit;
      // Magnifier circle on the guitar neck
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.9;
      c.beginPath();
      ring(c, ok, cc[0], cc[1], cr, cr);
      c.stroke();
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.5;
      c.beginPath();
      ring(c, ok, cc[0], cc[1], cr * 1.12, cr * 1.12);
      c.stroke();
      // Clean tangential dashed leader lines to right corners of the detail plate
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.55;
      c.setLineDash && c.setLineDash([3, 3]);
      c.beginPath();
      L2(c, ok, [cc[0] - cr * 0.72, cc[1] + cr * 0.68], [ix + iw * 0.5, iy + ih * 0.5]);
      L2(c, ok, [cc[0] + cr * 0.35, cc[1] - cr * 0.94], [ix + iw * 0.5, iy - ih * 0.5]);
      c.stroke();
      c.setLineDash && c.setLineDash([]);
      // Subtle hatched drop shadow behind detail plate
      const shOff = U * 0.035;
      const IB = box(ix - iw / 2, iy - ih / 2, ix + iw / 2, iy + ih / 2);
      const IBsh = box(ix - iw / 2 + shOff, iy - ih / 2 + shOff, ix + iw / 2 + shOff, iy + ih / 2 + shOff);
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.45;
      c.globalAlpha = ga * lit * 0.45;
      c.beginPath();
      hatch(c, IBsh, 0.78, Math.max(2.4, U * 0.024), ok);
      c.stroke();
      c.restore();
      plate(c, O, IB, { lw, w: 1.3, fill: paper });
      c.save();
      c.globalAlpha = ga * lit * 0.08;
      fillOk(c, IB, ink, ok);
      c.restore();
      const fx = (k) => ix - iw / 2 + (iw * (k - 10.5)) / 6,
        sy = (i) => iy + ih / 2 - ih * (0.12 + (0.76 * i) / 5);
      // Fret wires (double subtle thickness) & non-text pearl dot inlays at frets 12 & 15
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.85;
      c.beginPath();
      for (let k = 11; k <= 16; k++) L2(c, ok, [fx(k), iy - ih / 2], [fx(k), iy + ih / 2], 4);
      c.stroke();
      c.save();
      c.globalAlpha = ga * lit * 0.25;
      c.fillStyle = ink2;
      for (const [fN, yFrac] of [
        [12, 0.29],
        [12, 0.71],
        [15, 0.5],
      ]) {
        const dx = (fx(fN - 1) + fx(fN)) / 2;
        const dy = iy - ih / 2 + ih * yFrac;
        if (ok(dx, dy, ih * 0.05)) {
          c.beginPath();
          c.arc(dx, dy, ih * 0.055, 0, TAU);
          c.fill();
        }
      }
      c.restore();
      // Graduated strings: low E (bottom) noticeably thicker than high e (top)
      for (let i = 0; i < 6; i++) {
        c.strokeStyle = i < 3 ? ink : ink2;
        c.lineWidth = lw * (0.95 - i * 0.1);
        c.beginPath();
        L2(c, ok, [ix - iw / 2, sy(i)], [ix + iw / 2, sy(i)], 5);
        c.stroke();
      }
      // Spread repeated notes (3, 6, 8 on G string fret 14) cleanly with generous legibility!
      const seen = {},
        counts = {};
      N.forEach(([i, k]) => {
        const key = i + '_' + k;
        counts[key] = (counts[key] || 0) + 1;
      });
      const pos = N.map(([i, k]) => {
        const key = i + '_' + k,
          n = (seen[key] = (seen[key] || 0) + 1),
          tot = counts[key],
          cw = iw / 6;
        return [
          (fx(k - 1) + fx(k)) / 2 + (tot > 1 ? (n - (tot + 1) / 2) * cw * 0.36 : 0),
          sy(i),
        ];
      });
      // Accent jump arcs showing the string-skipping sequence behind the badges
      c.strokeStyle = acc;
      c.lineWidth = lw * 1.15;
      c.beginPath();
      for (let k = 0; k < 7; k++) {
        const A = pos[k],
          B = pos[k + 1],
          h = ih * (0.14 + (k % 2) * 0.04);
        trace(c, 12, (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - Math.sin(t * PI) * h], ok, 0);
      }
      c.stroke();
      // Crisp engraved plate rim over string ends
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.3;
      c.beginPath();
      poly(c, IB, ok);
      c.stroke();
      // Numbered riff badges
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = `bold ${Math.max(7.5, ih * 0.115)}px ui-monospace,Menlo,monospace`;
      pos.forEach(([x, y], k) => {
        const on = k == act,
          r = on ? ih * 0.092 : ih * 0.068;
        if (!ok(x, y, r * 1.2)) return;
        c.beginPath();
        c.arc(x, y, r + lw * 0.9, 0, TAU);
        c.fillStyle = paper;
        c.fill();
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fillStyle = on ? acc : paper;
        c.fill();
        c.strokeStyle = ink;
        c.lineWidth = lw * (on ? 1.15 : 0.85);
        c.stroke();
        c.fillStyle = ink;
        c.fillText(String(k + 1), x, y + 0.5);
      });
      c.textAlign = 'left';
      c.textBaseline = 'alphabetic';
      c.restore();
      // On the guitar fretboard itself the same notes flicker with a crisp echo ring on the active note
      N.forEach(([i, k], j) => {
        const v = (lpFret(k - 1) + lpFret(k)) / 2,
          q = P(lpStr(i, v), v),
          on = j == act;
        if (!ok(q[0], q[1], U * 0.05)) return;
        c.beginPath();
        c.arc(q[0], q[1], on ? U * 0.028 : U * 0.015, 0, TAU);
        c.fillStyle = acc;
        c.fill();
        if (on) {
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.7;
          c.stroke();
        }
      });
      c.restore();
    },
  });

  /* ================= NOVEMBER RAIN ================= */

  // a concert grand in oblique view, lid raised on its stick by th (0..1)

  // white clapboard country church: nave, gable, bell tower with spire, lancet windows
  function church(c, O, x, y, W, lw, lit) {
    const { ok, ink, ink2, acc, acc2, paper } = O,
      H = W * 0.55,
      tw = W * 0.27,
      tx = x - W / 2 - tw * 0.08,
      nave = box(x - W / 2, y - H, x + W / 2, y),
      gab = [
        [x - W / 2 - W * 0.03, y - H + W * 0.01],
        [x + W / 2 + W * 0.04, y - H + W * 0.01],
        [x + W / 2 - W * 0.06, y - H - W * 0.28],
        [x - W / 2 + W * 0.06, y - H - W * 0.28],
      ];
    const T = box(tx - tw / 2, y - H - W * 0.44, tx + tw / 2, y),
      SP = [
        [tx - tw * 0.62, y - H - W * 0.44],
        [tx + tw * 0.62, y - H - W * 0.44],
        [tx, y - H - W * 1.08],
      ];
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // Grounded foundation contact shadow beside & beneath church
    c.save();
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.45;
    c.globalAlpha *= 0.42;
    c.beginPath();
    hatch(c, box(tx - tw * 0.65, y - W * 0.01, x + W * 0.58, y + W * 0.045), 0.14, Math.max(2.2, W * 0.02), ok);
    c.stroke();
    c.restore();
    // Nave body with clapboard courses & foundation strip
    plate(c, O, nave, { lw, w: 1.25, fill: paper });
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.38;
    c.beginPath();
    for (let yy = y - H + W * 0.045; yy < y - W * 0.04; yy += Math.max(2.8, W * 0.038)) {
      L2(c, ok, [x - W / 2, yy], [x + W / 2, yy], 6);
    }
    c.stroke();
    // Corner trim board & subtle stone foundation plinth
    plate(c, O, box(x - W / 2, y - W * 0.045, x + W / 2, y), { lw, w: 0.75, fill: paper });
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.55;
    c.beginPath();
    L2(c, ok, [x + W / 2 - W * 0.035, y - H], [x + W / 2 - W * 0.035, y - W * 0.045], 5);
    c.stroke();
    // Roof gable with shingle courses & eaves overhang
    plate(c, O, gab, { lw, w: 1.25, fill: paper });
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.42;
    c.beginPath();
    for (let k = 1; k < 6; k++) {
      const f = k / 6;
      const ly = y - H + W * 0.01 - f * W * 0.29;
      L2(
        c,
        ok,
        [x - W / 2 + f * W * 0.09, ly],
        [x + W / 2 - f * W * 0.09, ly],
        5,
      );
    }
    hatch(c, gab, -0.58, Math.max(2.6, W * 0.038), ok, () => 0.42);
    c.stroke();
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.2;
    c.beginPath();
    L2(c, ok, [x - W / 2 + W * 0.06, y - H - W * 0.28], [x + W / 2 - W * 0.06, y - H - W * 0.28], 5);
    c.stroke();
    // Bell tower body with clapboard courses & eaves cornice molding
    plate(c, O, T, { lw, w: 1.25, fill: paper });
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.38;
    c.beginPath();
    for (let yy = y - H - W * 0.38; yy < y - W * 0.045; yy += Math.max(2.8, W * 0.038)) {
      L2(c, ok, [tx - tw / 2, yy], [tx + tw / 2, yy], 5);
    }
    c.stroke();
    // Subtle tower shadow hatch along right cheek
    c.save();
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.42;
    c.globalAlpha *= 0.45;
    c.beginPath();
    hatch(c, box(tx + tw * 0.14, y - H - W * 0.44, tx + tw / 2, y), 0.78, Math.max(2.4, W * 0.028), ok);
    c.stroke();
    c.restore();
    // Tower foundation plinth & belfry cornice band
    plate(c, O, box(tx - tw / 2, y - W * 0.045, tx + tw / 2, y), { lw, w: 0.75, fill: paper });
    plate(c, O, box(tx - tw * 0.56, y - H - W * 0.46, tx + tw * 0.56, y - H - W * 0.415), { lw, w: 0.9, fill: paper });
    // Steep spire with crisp center ridge separating sunlit vs shaded facet
    plate(c, O, SP, { lw, w: 1.25, fill: paper });
    c.save();
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.45;
    c.beginPath();
    hatch(c, [SP[1], SP[2], [tx, y - H - W * 0.44]], PI / 2 - 0.14, Math.max(2.1, W * 0.026), ok);
    c.stroke();
    c.restore();
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.1;
    c.beginPath();
    L2(c, ok, [tx, y - H - W * 0.44], [tx, y - H - W * 1.08], 5);
    c.stroke();
    // Steeple cross
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.25;
    c.beginPath();
    L2(c, ok, [tx, y - H - W * 1.08], [tx, y - H - W * 1.24], 3);
    L2(c, ok, [tx - W * 0.048, y - H - W * 1.17], [tx + W * 0.048, y - H - W * 1.17], 3);
    c.stroke();
    // Lancet arch helper
    const lan = (cx, cy0, ww, hh) => {
      const P = [[cx - ww / 2, cy0 + hh]];
      for (let k = 0; k <= 8; k++) {
        const t = PI + (k / 8) * PI;
        P.push([cx + (Math.cos(t) * ww) / 2, cy0 + Math.sin(t) * ww * 1.05]);
      }
      P.push([cx + ww / 2, cy0 + hh]);
      return P;
    };
    // Nave lancet windows with sills & leaded cross muntins
    for (let k = 0; k < 4; k++) {
      const wx = x - W / 2 + W * (0.17 + k * 0.215),
        wy = y - H + W * 0.15,
        ww = W * 0.072,
        wh = W * 0.2;
      const P = lan(wx, wy, ww, wh);
      plate(c, O, P, { lw, w: 0.9, fill: lit ? acc : paper });
      c.save();
      c.globalAlpha *= 0.16;
      fillOk(c, P, acc2, ok);
      c.restore();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.45;
      c.beginPath();
      L2(c, ok, [wx, wy - ww * 0.9], [wx, wy + wh], 3);
      L2(c, ok, [wx - ww / 2, wy + wh * 0.42], [wx + ww / 2, wy + wh * 0.42], 2);
      L2(c, ok, [wx - ww * 0.65, wy + wh], [wx + ww * 0.65, wy + wh], 2);
      c.stroke();
    }
    // Tower louvered belfry lancet
    const bw = W * 0.088,
      bh = W * 0.115,
      by = y - H - W * 0.285;
    plate(c, O, lan(tx, by, bw, bh), { lw, w: 0.9, fill: paper });
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.55;
    c.beginPath();
    for (let k = 0; k < 5; k++) {
      const ly = by - bw * 0.1 + k * (bh * 0.22);
      L2(c, ok, [tx - bw * 0.44, ly], [tx + bw * 0.44, ly], 2);
    }
    c.stroke();
    // Double-panel arched front door with threshold step
    const dr = lan(tx, y - W * 0.2, W * 0.115, W * 0.2);
    plate(c, O, dr, { lw, w: 1.05, fill: ink });
    c.strokeStyle = paper;
    c.lineWidth = lw * 0.48;
    c.save();
    c.globalAlpha *= 0.6;
    c.beginPath();
    L2(c, ok, [tx, y - W * 0.3], [tx, y], 3);
    c.stroke();
    c.restore();
    plate(c, O, box(tx - W * 0.085, y - W * 0.015, tx + W * 0.085, y + W * 0.015), { lw, w: 0.8, fill: paper });
    c.restore();
  }
  function cloudband(c, O, x0, x1, y, h, seed, lw) {
    const { ok, ink2, p } = O;
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = ink2;
    const drift = ((p * h * 0.25) % (h * 3.5));
    // Broad, layered flat-bottomed New Mexico storm cloud banks with delicate horizontal drift shading
    for (let bank = 0; bank < 3; bank++) {
      const bx0 = x0 + ((x1 - x0) * (bank * 0.34)) - drift * 0.18,
        bw = (x1 - x0) * (0.36 + 0.1 * R(bank, seed)),
        by = y + (bank % 2 ? h * 0.35 : -h * 0.08),
        bh = h * (0.52 + 0.22 * R(bank, seed + 5));
      c.save();
      c.lineWidth = lw * 0.62;
      c.globalAlpha *= bank === 1 ? 0.7 : 0.9;
      c.beginPath();
      trace(
        c,
        28,
        (t) => {
          const x = bx0 + t * bw;
          const dome = Math.sin(t * PI) * (0.72 + 0.28 * Math.sin(t * PI * 3 + bank * 1.3));
          return [Math.max(x0, Math.min(x1, x)), by - Math.max(0, dome) * bh];
        },
        ok,
        0,
      );
      c.stroke();
      // Subtle horizontal stratus underside lines
      c.lineWidth = lw * 0.36;
      c.beginPath();
      L2(c, ok, [Math.max(x0, bx0 + bw * 0.08), by], [Math.min(x1, bx0 + bw * 0.92), by], 6);
      L2(c, ok, [Math.max(x0, bx0 + bw * 0.22), by + bh * 0.16], [Math.min(x1, bx0 + bw * 0.78), by + bh * 0.16], 5);
      c.stroke();
      c.restore();
    }
    c.restore();
  }

  K.register('novemberrain', {
    id: 'solo',
    label: 'Solo by the church',
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, acc2, paper } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, xR } = base(O);
      const hz = cy + U * 0.55,
        x1 = xR,
        x0 = Math.max(O.x0, x1 - U * 3.2);
      c.save();
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.globalAlpha = ga;
      // Low layered storm clouds across the New Mexico sky
      cloudband(c, O, x0, x1, cy - U * 0.92, U * 0.32, 881, lw);
      // Distant flat-topped mesas / low desert horizon ridge
      const mesa = [
        [x0, hz],
        [x0 + (x1 - x0) * 0.06, hz - U * 0.09],
        [x0 + (x1 - x0) * 0.18, hz - U * 0.1],
        [x0 + (x1 - x0) * 0.23, hz - U * 0.03],
        [x0 + (x1 - x0) * 0.32, hz - U * 0.15],
        [x0 + (x1 - x0) * 0.48, hz - U * 0.14],
        [x0 + (x1 - x0) * 0.55, hz - U * 0.04],
        [x0 + (x1 - x0) * 0.85, hz - U * 0.08],
        [x0 + (x1 - x0) * 0.94, hz - U * 0.12],
        [x1, hz - U * 0.06],
        [x1, hz],
      ];
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.35;
      c.globalAlpha = ga * 0.34;
      c.beginPath();
      hatch(c, mesa, 0.02, Math.max(2.6, U * 0.028), ok);
      c.stroke();
      c.restore();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.72;
      c.beginPath();
      poly(c, mesa, ok, 0, 0);
      c.stroke();
      // Main desert horizon line & subtle receding strata lines
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.15;
      c.beginPath();
      L2(c, ok, [x0, hz], [x1, hz], 7);
      c.stroke();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.38;
      c.beginPath();
      for (let k = 0; k < 9; k++) {
        const yy = hz + U * (0.08 + k * 0.11 * (1 + k * 0.05));
        const sx = x0 + R(k, 885) * (x1 - x0) * 0.55;
        L2(c, ok, [sx, yy], [sx + U * (0.28 + 0.3 * R(k, 886)), yy], 6);
      }
      // Natural clustered sagebrush / dry bunchgrass tufts (graduated by distance)
      for (let k = 0; k < 22; k++) {
        const f = R(k, 882) ** 1.35;
        const y = hz + U * (0.05 + 0.95 * f),
          x = x0 + R(k, 883) * (x1 - x0),
          s = U * (0.028 + 0.055 * f);
        for (const ang of [-0.55, -0.18, 0.22, 0.58]) {
          L2(c, ok, [x, y], [x + Math.sin(ang) * s * 0.9, y - Math.cos(ang) * s], 2);
        }
      }
      c.stroke();
      // Camera circling orbit (far half drawn gently behind the church)
      const chx = x1 - U * 0.76 + d * U * 0.1;
      const gs = U * 0.43,
        gx = chx - U * 1.2,
        gy = hz + U * 0.4 - gs * 1.0,
        ox = gx,
        oy = hz + U * 0.05,
        orx = U * 1.18,
        ory = U * 0.3,
        th = p * 1.3;
      c.save();
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.65;
      c.globalAlpha = ga * 0.55;
      c.setLineDash && c.setLineDash([4, 4]);
      c.beginPath();
      ring(c, ok, ox, oy - U * 0.5, orx, ory, 0.5, 1.0);
      c.stroke();
      c.setLineDash && c.setLineDash([]);
      c.restore();
      // the church, set down alone on the plain
      church(c, O, chx, hz + U * 0.06, U * 1.08, lw, 0);
      // Foreground guitar & amp stack with grounded contact shadows
      const ax = gx - U * 0.72;
      c.save();
      c.globalAlpha = ga * sm(a * 1.5 - 0.3);
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.45;
      c.globalAlpha *= 0.45;
      c.beginPath();
      hatch(c, ell(gx, hz + U * 0.46, U * 0.26, U * 0.04, 18), 0.16, Math.max(2, U * 0.018), ok);
      hatch(c, ell(ax, hz + U * 0.47, U * 0.27, U * 0.042, 18), 0.16, Math.max(2, U * 0.018), ok);
      c.stroke();
      c.restore();
      // Marshall-style half-stack amp: 3D side panel, grille cloth, piping, control head & knobs
      c.save();
      c.globalAlpha = ga * sm(a * 1.5 - 0.3);
      const A2 = box(ax - U * 0.21, hz + U * 0.04, ax + U * 0.19, hz + U * 0.45),
        A2s = [
          [ax + U * 0.19, hz + U * 0.04],
          [ax + U * 0.26, hz + U * 0.0],
          [ax + U * 0.26, hz + U * 0.4],
          [ax + U * 0.19, hz + U * 0.45],
        ],
        A1 = box(ax - U * 0.21, hz - U * 0.11, ax + U * 0.19, hz + U * 0.04),
        A1s = [
          [ax + U * 0.19, hz - U * 0.11],
          [ax + U * 0.26, hz - U * 0.145],
          [ax + U * 0.26, hz + U * 0.0],
          [ax + U * 0.19, hz + U * 0.04],
        ];
      plate(c, O, A2s, { lw, w: 0.9, fill: paper, h: 0.78, hs: Math.max(2, U * 0.025), hc: ink2 });
      plate(c, O, A1s, { lw, w: 0.9, fill: paper, h: 0.78, hs: Math.max(2, U * 0.025), hc: ink2 });
      plate(c, O, A2, { lw, w: 1.15, fill: paper });
      // Recessed speaker baffle cross-hatch grille cloth
      const cab = box(ax - U * 0.175, hz + U * 0.075, ax + U * 0.155, hz + U * 0.415);
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.4;
      c.beginPath();
      hatch(c, cab, 0.78, Math.max(2.4, U * 0.032), ok);
      hatch(c, cab, -0.78, Math.max(2.4, U * 0.032), ok);
      c.stroke();
      c.restore();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.7;
      c.beginPath();
      poly(c, cab, ok);
      c.stroke();
      // Amp head faceplate with gold/acc2 control panel & knobs
      plate(c, O, A1, { lw, w: 1.15, fill: paper });
      const strip = box(ax - U * 0.18, hz - U * 0.045, ax + U * 0.16, hz + U * 0.015);
      plate(c, O, strip, { lw, w: 0.75, fill: acc2 });
      c.fillStyle = ink;
      c.beginPath();
      for (let k = 0; k < 5; k++) {
        dot(c, ok, ax - U * 0.13 + k * U * 0.055, hz - U * 0.015, Math.max(0.8, U * 0.014));
      }
      c.fill();
      // Tiny red power jewel echo on amp head
      if (ok(ax + U * 0.13, hz - U * 0.015, 2)) {
        c.beginPath();
        c.arc(ax + U * 0.13, hz - U * 0.015, Math.max(0.9, U * 0.014), 0, TAU);
        c.fillStyle = acc;
        c.fill();
      }
      // Guitar stand (A-frame with crossbar & rubber feet) behind the Les Paul
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.15;
      c.beginPath();
      L2(c, ok, [gx - gs * 0.28, hz + U * 0.45], [gx, hz + U * 0.18]);
      L2(c, ok, [gx + gs * 0.28, hz + U * 0.45], [gx, hz + U * 0.18]);
      L2(c, ok, [gx - gs * 0.18, hz + U * 0.36], [gx + gs * 0.18, hz + U * 0.36]);
      c.stroke();
      // Les Paul on its stand
      lesPaul(c, O, gx, gy, gs, -0.12, lw * 0.72);
      // Instrument cable draped naturally onto the desert floor between guitar and amp
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.05;
      c.beginPath();
      c.moveTo(gx - gs * 0.18, gy + gs * 0.88);
      c.bezierCurveTo(
        gx - U * 0.22,
        hz + U * 0.56,
        ax + U * 0.34,
        hz + U * 0.55,
        ax + U * 0.16,
        hz - U * 0.015,
      );
      c.stroke();
      c.restore();
      // Front half of the camera's circling path + crisp legible helicopter
      c.save();
      c.strokeStyle = acc;
      c.lineWidth = lw * 0.75;
      c.setLineDash && c.setLineDash([4, 4]);
      c.beginPath();
      ring(c, ok, ox, oy - U * 0.5, orx, ory, 0, 0.5);
      c.stroke();
      c.setLineDash && c.setLineDash([]);
      c.restore();
      const hx = ox + Math.cos(th) * orx,
        hy = oy - U * 0.5 + Math.sin(th) * ory - U * 0.05,
        hs = U * 0.095;
      if (ok(hx, hy, hs * 2.8)) {
        // Bubble fuselage with paper knockout so helicopter reads clearly over sky OR church!
        c.beginPath();
        c.ellipse(hx, hy, hs, hs * 0.58, -0.08, 0, TAU);
        c.fillStyle = paper;
        c.fill();
        c.strokeStyle = ink;
        c.lineWidth = lw * 1.05;
        c.stroke();
        // Cockpit nose accent dot & tail boom / rotors / landing skids
        c.beginPath();
        c.arc(hx - hs * 0.45, hy - hs * 0.06, hs * 0.2, 0, TAU);
        c.fillStyle = acc;
        c.fill();
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.95;
        c.beginPath();
        c.moveTo(hx + hs * 0.95, hy - hs * 0.04);
        c.lineTo(hx + hs * 2.45, hy - hs * 0.24);
        c.moveTo(hx + hs * 2.45, hy - hs * 0.52);
        c.lineTo(hx + hs * 2.45, hy + hs * 0.02);
        c.moveTo(hx - hs * 1.85, hy - hs * 0.82);
        c.lineTo(hx + hs * 1.85, hy - hs * 0.72);
        c.moveTo(hx, hy - hs * 0.56);
        c.lineTo(hx, hy - hs * 0.77);
        c.moveTo(hx - hs * 0.45, hy + hs * 0.52);
        c.lineTo(hx - hs * 0.45, hy + hs * 0.86);
        c.moveTo(hx + hs * 0.42, hy + hs * 0.48);
        c.lineTo(hx + hs * 0.42, hy + hs * 0.86);
        c.moveTo(hx - hs * 0.78, hy + hs * 0.86);
        c.lineTo(hx + hs * 0.72, hy + hs * 0.86);
        c.stroke();
      }
      c.restore();
    },
  });

  /* ================= SHE USED TO BE MINE ================= */
  function pie(c, O, x, y, rx, lw, steam) {
    const { ok, ink, ink2, acc, acc2, paper, p } = O,
      ry = rx * 0.32,
      sd = rx * 0.23;
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // Fluted metal pie tin side with delicate shaded curve (right side heavier)
    const sideP = [];
    for (let k = 0; k <= 24; k++) {
      const t = (k / 24) * PI;
      sideP.push([x + Math.cos(t) * rx * 0.92, y + Math.sin(t) * ry * 0.92]);
    }
    for (let k = 24; k >= 0; k--) {
      const t = (k / 24) * PI;
      sideP.push([x + Math.cos(t) * rx * 0.77, y + sd + Math.sin(t) * ry * 0.77]);
    }
    fillOk(c, sideP, paper, ok);
    c.save();
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.42;
    c.beginPath();
    for (let k = 1; k < 19; k++) {
      const t = (k / 19) * PI;
      const A = [x + Math.cos(t) * rx * 0.92, y + Math.sin(t) * ry * 0.92],
        B = [x + Math.cos(t) * rx * 0.77, y + sd + Math.sin(t) * ry * 0.77];
      // Heavier shading lines toward the shadow side (left/front-right perspective)
      if (k < 6 || k > 12 || k % 2 === 0) seg(c, A[0], A[1], B[0], B[1], ok, 0, 4);
    }
    c.stroke();
    c.restore();
    // Soft metallic horizontal band highlight on tin
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.15;
    c.beginPath();
    poly(c, sideP, ok);
    c.stroke();

    // Rich berry/cherry filling clipped inside the inner rim
    const topE = ell(x, y, rx * 0.94, ry * 0.94, 48);
    fillOk(c, topE, acc, ok);
    // Subtle dark berry depth stipples/shading under lattice
    c.save();
    if (allOk(topE, ok)) {
      path(c, topE);
      c.clip();
      c.save();
      c.globalAlpha *= 0.25;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.55;
      c.beginPath();
      hatch(c, topE, 0.2, Math.max(3, rx * 0.08), ok);
      c.stroke();
      c.restore();
      // Woven golden lattice pastry strips clipped neatly inside the rim!
      const Q = (s, t) => {
        const f = 0.62;
        return [
          x + (s * Math.cos(f) - t * Math.sin(f)) * rx * 0.92,
          y + (s * Math.sin(f) + t * Math.cos(f)) * ry * 0.92,
        ];
      };
      for (const dir of [0, 1]) {
        for (let k = -3; k <= 3; k++) {
          const u0 = k * 0.28 - 0.056,
            u1 = k * 0.28 + 0.056;
          const S = dir
            ? [Q(-1.1, u0), Q(-1.1, u1), Q(1.1, u1), Q(1.1, u0)]
            : [Q(u0, -1.1), Q(u1, -1.1), Q(u1, 1.1), Q(u0, 1.1)];
          fillOk(c, S, paper, ok);
          c.save();
          c.globalAlpha *= 0.34;
          fillOk(c, S, acc2, ok);
          c.restore();
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.68;
          c.beginPath();
          poly(c, S, ok);
          c.stroke();
          // Tiny cross-weave shadow ticks along strip edges
          if (dir === 1) {
            c.strokeStyle = ink2;
            c.lineWidth = lw * 0.4;
            c.beginPath();
            for (let j = -3; j <= 3; j++) {
              const v0 = j * 0.28 - 0.062;
              L2(c, ok, Q(v0, u0), Q(v0, u1), 2);
            }
            c.stroke();
          }
        }
      }
      // Cut missing wedge notch on the front-right quadrant directly beneath the lifted slice!
      const notch = [
        [x + rx * 0.04, y - ry * 0.06],
        [x + rx * 0.95, y - ry * 0.56],
        [x + rx * 1.0, y + ry * 0.02],
        [x + rx * 0.08, y + ry * 0.1],
      ];
      fillOk(c, notch, paper, ok);
      c.save();
      c.globalAlpha *= 0.25;
      fillOk(c, notch, ink, ok);
      c.restore();
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.9;
      c.beginPath();
      poly(c, notch, ok);
      c.stroke();
    }
    c.restore();

    // Smooth thumb-crimped scalloped pastry rim with baked golden tint
    const rimOut = [];
    for (let k = 0; k <= 140; k++) {
      const th = (k / 140) * TAU;
      const b = 1 + 0.042 * Math.sin(th * 14);
      rimOut.push([x + Math.cos(th) * rx * b, y + Math.sin(th) * ry * b]);
    }
    const rimIn = ell(x, y, rx * 0.89, ry * 0.89, 64).reverse();
    c.save();
    if (allOk(rimOut, ok)) {
      c.beginPath();
      rimOut.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
      c.closePath();
      rimIn.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
      c.closePath();
      c.fillStyle = paper;
      c.fill('evenodd');
      c.globalAlpha *= 0.36;
      c.fillStyle = acc2;
      c.fill('evenodd');
    }
    c.restore();
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.9;
    c.beginPath();
    poly(c, rimOut, ok);
    c.stroke();
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.52;
    c.beginPath();
    poly(c, ell(x, y, rx * 0.89, ry * 0.89, 56), ok);
    c.stroke();

    // Delicate tapered kitchen steam wisps
    if (steam > 0.01) {
      c.save();
      c.lineWidth = lw * 0.65;
      c.strokeStyle = ink2;
      c.globalAlpha *= steam * 0.72;
      c.beginPath();
      for (let k = 0; k < 3; k++) {
        const bx = x + (k - 1) * rx * 0.36 - rx * 0.08;
        const hF = k === 1 ? 0.95 : 0.72;
        trace(
          c,
          28,
          (t) => [bx + Math.sin(t * 6.5 + p * 2.1 + k * 2.1) * rx * 0.065 * (0.6 + t), y - ry * 0.38 - t * rx * hF],
          ok,
          0,
        );
      }
      c.stroke();
      c.restore();
    }
    c.restore();
  }

  function canister(c, O, x, y, W, H, lw, lid) {
    const { ok, ink, ink2, acc2, paper } = O;
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // Curved cylindrical ceramic canister silhouette
    const ry = W * 0.11;
    const body = [];
    for (let k = 0; k <= 12; k++) {
      const th = (k / 12) * PI;
      body.push([x + Math.cos(th) * W * 0.5, y + Math.sin(th) * ry]);
    }
    body.push([x - W * 0.5, y - H]);
    body.push([x + W * 0.5, y - H]);
    plate(c, O, body, { lw, w: 1.15, fill: paper });
    // Cylindrical shading hatch on right curve
    c.save();
    c.strokeStyle = ink2;
    c.lineWidth = lw * 0.42;
    c.globalAlpha *= 0.48;
    c.beginPath();
    for (let k = 1; k <= 5; k++) {
      const xx = x + W * (0.2 + k * 0.055);
      L2(c, ok, [xx, y - H + ry * 0.4], [xx, y + Math.sin(Math.acos(Math.min(1, (xx - x) / (W * 0.5)))) * ry], 5);
    }
    c.stroke();
    c.restore();
    // Recessed vintage label band
    const band = box(x - W * 0.42, y - H * 0.62, x + W * 0.42, y - H * 0.34);
    plate(c, O, band, { lw, w: 0.7, fill: paper });
    c.save();
    c.globalAlpha *= 0.18;
    fillOk(c, band, acc2, ok);
    c.restore();
    c.strokeStyle = ink;
    c.lineWidth = lw * 0.68;
    c.beginPath();
    ring(c, ok, x, y - H, W * 0.5, ry);
    c.stroke();
    if (lid) {
      const K0 = [
        [x - W * 0.54, y - H],
        [x + W * 0.54, y - H],
        [x + W * 0.46, y - H - W * 0.14],
        [x - W * 0.46, y - H - W * 0.14],
      ];
      plate(c, O, K0, { lw, w: 1.05, fill: paper });
      plate(c, O, ell(x, y - H - W * 0.21, W * 0.1, W * 0.065, 16), { lw, w: 0.9, fill: paper });
    }
    c.restore();
  }
  K.register('usedtobemine', {
    id: 'pie',
    label: "Jenna's pie",
    draw(c, O) {
      const { cy, a, ok, ink, ink2, acc, acc2, paper } = O;
      if (a < 0.01) return;
      const { U, d, lw, ga, up, xR } = base(O);
      const ty = cy + U * 0.75,
        cx = xR - U * 1.15 + d * U * 0.08;
      c.save();
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.globalAlpha = ga;

      // Diner counter plane with back edge & Formica chrome double-rail lip
      const cL = cx - U * 1.9,
        cR = xR + U * 0.1;
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.48;
      c.beginPath();
      L2(c, ok, [cL + U * 0.08, ty - U * 0.28], [cR, ty - U * 0.28], 7);
      c.stroke();
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.35;
      c.beginPath();
      L2(c, ok, [cL, ty], [cR, ty], 7);
      c.stroke();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.55;
      c.beginPath();
      for (const dy of [0.055, 0.11, 0.18]) {
        L2(c, ok, [cL, ty + U * dy], [cR, ty + U * dy], 7);
      }
      c.stroke();

      // Grounded contact shadows beneath sugar, butter, cake stand & flour
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.42;
      c.globalAlpha = ga * 0.42;
      c.beginPath();
      for (const [sx, syS, srx, sry] of [
        [cx - U * 1.25, ty - U * 0.01, U * 0.22, U * 0.04],
        [cx - U * 0.72, ty + U * 0.01, U * 0.24, U * 0.035],
        [cx, ty + U * 0.01, U * 0.29, U * 0.048],
        [cx + U * 0.8, ty + U * 0.01, U * 0.26, U * 0.042],
      ]) {
        hatch(c, ell(sx, syS, srx, sry, 18), 0.14, Math.max(2, U * 0.018), ok);
      }
      c.stroke();
      c.restore();

      // Sugar canister
      canister(c, O, cx - U * 1.25, ty - U * 0.02, U * 0.34, U * 0.52, lw, 1);
      c.fillStyle = ink;
      c.font = `italic ${Math.max(8, U * 0.092)}px Georgia,serif`;
      c.textAlign = 'center';
      if (ok(cx - U * 1.25, ty - U * 0.28, U * 0.12)) c.fillText('sugar', cx - U * 1.25, ty - U * 0.245);

      // Slumped folded paper flour sack with rolled crimped cuff & printed label band
      const fs = [
        [cx + U * 0.61, ty],
        [cx + U * 0.99, ty],
        [cx + U * 1.03, ty - U * 0.24],
        [cx + U * 0.99, ty - U * 0.54],
        [cx + U * 0.94, ty - U * 0.66],
        [cx + U * 0.86, ty - U * 0.61],
        [cx + U * 0.79, ty - U * 0.68],
        [cx + U * 0.71, ty - U * 0.61],
        [cx + U * 0.64, ty - U * 0.65],
        [cx + U * 0.59, ty - U * 0.54],
        [cx + U * 0.57, ty - U * 0.24],
      ];
      plate(c, O, fs, { lw, w: 1.15, fill: paper });
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.42;
      c.globalAlpha = ga * 0.46;
      c.beginPath();
      hatch(c, [fs[1], fs[2], fs[3], [cx + U * 0.89, ty - U * 0.5], [cx + U * 0.9, ty]], 0.78, Math.max(2.4, U * 0.028), ok);
      c.stroke();
      c.restore();
      const fBand = box(cx + U * 0.63, ty - U * 0.36, cx + U * 0.96, ty - U * 0.19);
      plate(c, O, fBand, { lw, w: 0.68, fill: paper });
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.55;
      c.beginPath();
      L2(c, ok, [cx + U * 0.61, ty - U * 0.51], [cx + U * 0.99, ty - U * 0.51]);
      L2(c, ok, [cx + U * 0.65, ty - U * 0.55], [cx + U * 0.68, ty - U * 0.63], 2);
      L2(c, ok, [cx + U * 0.94, ty - U * 0.55], [cx + U * 0.91, ty - U * 0.63], 2);
      c.stroke();
      if (ok(cx + U * 0.8, ty - U * 0.28, U * 0.12)) {
        c.fillStyle = ink;
        c.fillText('flour', cx + U * 0.8, ty - U * 0.245);
      }

      // Porcelain butter dish with golden beveled butter stick
      const dish = ell(cx - U * 0.72, ty - U * 0.015, U * 0.24, U * 0.055, 24);
      plate(c, O, dish, { lw, w: 0.95, fill: paper });
      const bt = [
          [cx - U * 0.89, ty - U * 0.02],
          [cx - U * 0.57, ty - U * 0.02],
          [cx - U * 0.53, ty - U * 0.1],
          [cx - U * 0.85, ty - U * 0.1],
        ],
        btt = [
          [cx - U * 0.85, ty - U * 0.1],
          [cx - U * 0.53, ty - U * 0.1],
          [cx - U * 0.49, ty - U * 0.14],
          [cx - U * 0.81, ty - U * 0.14],
        ];
      plate(c, O, bt, { lw, w: 0.95, fill: acc2 });
      plate(c, O, btt, { lw, w: 0.95, fill: paper });
      // Crisp tiny butter label resting neatly below counter edge
      const bLbl = box(cx - U * 0.87, ty + U * 0.135, cx - U * 0.55, ty + U * 0.245);
      fillOk(c, bLbl, paper, ok);
      if (ok(cx - U * 0.71, ty + U * 0.19, U * 0.12)) {
        c.fillStyle = ink;
        c.fillText('butter', cx - U * 0.71, ty + U * 0.215);
      }
      c.textAlign = 'left';

      // Turned milk-glass pedestal cake stand + crimped lattice pie
      const sy = ty - U * 0.32 + up;
      const pedBase = ell(cx, ty - U * 0.005, U * 0.24, U * 0.052, 28);
      plate(c, O, pedBase, { lw, w: 1.05, fill: paper });
      const pedStem = [
        [cx - U * 0.11, ty - U * 0.01],
        [cx - U * 0.048, ty - U * 0.12],
        [cx - U * 0.068, ty - U * 0.18],
        [cx - U * 0.04, sy + U * 0.08],
        [cx + U * 0.04, sy + U * 0.08],
        [cx + U * 0.068, ty - U * 0.18],
        [cx + U * 0.048, ty - U * 0.12],
        [cx + U * 0.11, ty - U * 0.01],
      ];
      plate(c, O, pedStem, { lw, w: 1.0, fill: paper });
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.42;
      c.beginPath();
      L2(c, ok, [cx + U * 0.025, ty - U * 0.12], [cx + U * 0.02, sy + U * 0.1], 3);
      c.stroke();
      c.restore();
      const pltRim = ell(cx, sy + U * 0.022, U * 0.62, U * 0.15, 42);
      plate(c, O, pltRim, { lw, w: 0.9, fill: paper });
      const plt = ell(cx, sy, U * 0.62, U * 0.15, 42);
      plate(c, O, plt, { lw, w: 1.15, fill: paper });

      pie(c, O, cx, sy - U * 0.1, U * 0.5, lw, sm(a * 1.5 - 0.4));

      // Lifted 3D wedge pie slice perched on a metallic triangular server blade & wooden handle
      const sl = sm(a * 1.6 - 0.5),
        slx = cx + U * 0.14,
        sly = sy - U * 0.34 - sl * U * 0.17;
      if (sl > 0.02) {
        c.save();
        c.globalAlpha = ga * sl;
        // Metal server blade beneath the slice + wooden handle extending right
        const blade = [
          [slx - U * 0.03, sly + U * 0.09],
          [slx + U * 0.32, sly + U * 0.035],
          [slx + U * 0.25, sly + U * 0.125],
        ];
        plate(c, O, blade, { lw, w: 0.95, fill: paper });
        const handle = [
          [slx + U * 0.29, sly + U * 0.06],
          [slx + U * 0.66, sly + U * 0.135],
          [slx + U * 0.65, sly + U * 0.175],
          [slx + U * 0.28, sly + U * 0.09],
        ];
        plate(c, O, handle, { lw, w: 1.0, fill: ink });
        // Pie slice berry filling side wall
        const fillSide = [
          [slx, sly + U * 0.01],
          [slx + U * 0.3, sly - U * 0.05],
          [slx + U * 0.28, sly + U * 0.045],
          [slx + U * 0.01, sly + U * 0.085],
        ];
        plate(c, O, fillSide, { lw, w: 1.0, fill: acc });
        // Flaky bottom crust edge beneath filling
        const botCrust = [
          [slx + U * 0.01, sly + U * 0.085],
          [slx + U * 0.28, sly + U * 0.045],
          [slx + U * 0.28, sly + U * 0.07],
          [slx + U * 0.01, sly + U * 0.105],
        ];
        plate(c, O, botCrust, { lw, w: 0.8, fill: acc2 });
        // Golden top lattice crust triangle & crimped outer heel
        const sliceTop = [
          [slx, sly + U * 0.01],
          [slx + U * 0.26, sly - U * 0.1],
          [slx + U * 0.32, sly - U * 0.045],
        ];
        plate(c, O, sliceTop, { lw, w: 0.95, fill: acc2 });
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.62;
        c.beginPath();
        L2(c, ok, [slx + U * 0.11, sly - U * 0.035], [slx + U * 0.16, sly - U * 0.01], 2);
        L2(c, ok, [slx + U * 0.18, sly - U * 0.065], [slx + U * 0.24, sly - U * 0.025], 2);
        c.stroke();
        // Rounded crimped crust back heel
        plate(
          c,
          O,
          ell(slx + U * 0.295, sly - U * 0.065, U * 0.045, U * 0.032, 12, 0.72),
          { lw, w: 0.9, fill: paper },
        );
        c.restore();
      }

      // Contest rosette: pleated satin ribbon with swallowtails & $20k medallion
      const rx = cx - U * 0.25,
        ry = cy - U * 0.76 + up * 1.5,
        rr = U * 0.175,
        rg = sm(a * 1.5 - 0.3);
      if (rg > 0.02) {
        c.save();
        c.globalAlpha = ga * rg;
        const tails = [
          [
            [rx - rr * 0.42, ry + rr * 0.62],
            [rx - rr * 0.85, ry + rr * 2.48],
            [rx - rr * 0.45, ry + rr * 2.08],
            [rx - rr * 0.16, ry + rr * 2.4],
            [rx + rr * 0.02, ry + rr * 0.82],
          ],
          [
            [rx + rr * 0.42, ry + rr * 0.62],
            [rx + rr * 0.85, ry + rr * 2.48],
            [rx + rr * 0.45, ry + rr * 2.08],
            [rx + rr * 0.16, ry + rr * 2.4],
            [rx - rr * 0.02, ry + rr * 0.82],
          ],
        ];
        tails.forEach((T, ti) => {
          plate(c, O, T, { lw, w: 0.95, fill: acc });
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.48;
          c.beginPath();
          L2(c, ok, [rx + (ti ? 1 : -1) * rr * 0.24, ry + rr * 0.9], [rx + (ti ? 1 : -1) * rr * 0.45, ry + rr * 2.08], 3);
          c.stroke();
        });
        // Pleated satin outer scalloped ring
        const pet = [];
        for (let k = 0; k < 36; k++) {
          const t = (k / 36) * TAU,
            r = rr * (1.16 + 0.13 * (k % 2));
          pet.push([rx + Math.cos(t) * r, ry + Math.sin(t) * r]);
        }
        plate(c, O, pet, { lw, w: 1.0, fill: paper });
        // Crisp radiating accordion pleat fold lines
        c.strokeStyle = ink2;
        c.lineWidth = lw * 0.48;
        c.beginPath();
        for (let k = 0; k < 18; k++) {
          const t = (k / 18) * TAU;
          L2(
            c,
            ok,
            [rx + Math.cos(t) * rr * 0.78, ry + Math.sin(t) * rr * 0.78],
            [rx + Math.cos(t) * rr * 1.15, ry + Math.sin(t) * rr * 1.15],
            2,
          );
        }
        c.stroke();
        const inn = ell(rx, ry, rr * 0.78, rr * 0.78, 30);
        plate(c, O, inn, { lw, w: 1.0, fill: acc2 });
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.48;
        c.beginPath();
        ring(c, ok, rx, ry, rr * 0.65, rr * 0.65);
        c.stroke();
        c.fillStyle = ink;
        c.textAlign = 'center';
        c.font = `bold ${Math.max(7.5, rr * 0.48)}px Georgia,serif`;
        if (ok(rx, ry, rr)) c.fillText('$20k', rx, ry + rr * 0.17);
        c.textAlign = 'left';
        c.restore();
      }
      c.restore();
    },
  });

  /* ================= GRAVITY ================= */
  // the planets, lights and balloons carried down the street in the one-take video
  function globe(c, O, x, y, r, kind, lw, spin) {
    const { ok, ink, ink2, acc, acc2, paper } = O;
    if (!ok(x, y, r * 1.95) || r < 1.8) return;
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const B = ell(x, y, r, r, Math.max(14, (r * 1.2) | 0));
    // Saturn back ring (outer + inner Cassini division)
    if (kind == 'saturn') {
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.05;
      c.beginPath();
      ring(c, ok, x, y, r * 1.95, r * 0.46, 0.5, 1, -0.24);
      c.stroke();
      c.strokeStyle = acc2;
      c.lineWidth = lw * 1.6;
      c.save();
      c.globalAlpha *= 0.55;
      c.beginPath();
      ring(c, ok, x, y, r * 1.65, r * 0.39, 0.5, 1, -0.24);
      c.stroke();
      c.restore();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.55;
      c.beginPath();
      ring(c, ok, x, y, r * 1.38, r * 0.33, 0.5, 1, -0.24);
      c.stroke();
    }
    // Physical paper-cutout sun corona points mounted around the sun prop
    if (kind == 'sun') {
      c.fillStyle = acc2;
      c.strokeStyle = ink;
      c.lineWidth = lw * 0.72;
      c.beginPath();
      for (let k = 0; k < 12; k++) {
        const th = (k / 12) * TAU + spin * 0.4;
        const a0 = th - 0.14,
          a1 = th + 0.14;
        c.moveTo(x + Math.cos(a0) * r * 0.96, y + Math.sin(a0) * r * 0.96);
        c.lineTo(x + Math.cos(th) * r * 1.38, y + Math.sin(th) * r * 1.38);
        c.lineTo(x + Math.cos(a1) * r * 0.96, y + Math.sin(a1) * r * 0.96);
      }
      c.closePath();
      c.fill();
      c.stroke();
    }
    // Main globe disc
    fillOk(c, B, kind == 'sun' ? acc2 : kind == 'mars' ? acc : paper, ok);
    if (kind == 'jupiter') {
      c.save();
      c.globalAlpha *= 0.24;
      fillOk(c, B, acc2, ok);
      c.restore();
    }
    // Clipped surface texture & curved terminator shadow crescent
    c.save();
    if (allOk(B, ok)) {
      path(c, B);
      c.clip();
      if (kind == 'earth') {
        // Organic deterministic continents (no wireframe beachball!)
        c.save();
        c.globalAlpha *= 0.32;
        c.fillStyle = ink2;
        const shift = ((spin % 1) - 0.5) * r * 0.6;
        for (const [ox, oy, rxC, ryC, rotC] of [
          [-0.32, -0.18, 0.36, 0.24, 0.3],
          [0.24, -0.12, 0.32, 0.38, -0.2],
          [0.14, 0.42, 0.22, 0.28, 0.15],
        ]) {
          c.beginPath();
          c.ellipse(x + ox * r + shift * 0.3, y + oy * r, rxC * r, ryC * r, rotC, 0, TAU);
          c.fill();
        }
        c.restore();
      }
      if (kind == 'jupiter' || kind == 'saturn') {
        c.strokeStyle = ink2;
        c.lineWidth = lw * 0.55;
        c.beginPath();
        for (const v of [-0.55, -0.25, 0.08, 0.38, 0.62]) {
          const hw = Math.sqrt(Math.max(0, 1 - v * v)) * r;
          L2(c, ok, [x - hw, y + v * r], [x + hw, y + v * r], 3);
        }
        c.stroke();
        if (kind == 'jupiter') {
          c.beginPath();
          c.ellipse(x + r * 0.22, y + r * 0.2, r * 0.24, r * 0.13, 0, 0, TAU);
          c.fillStyle = acc;
          c.fill();
        }
      }
      if (kind == 'mars') {
        c.save();
        c.globalAlpha *= 0.28;
        c.fillStyle = ink;
        c.beginPath();
        c.ellipse(x - r * 0.22, y + r * 0.1, r * 0.32, r * 0.18, -0.3, 0, TAU);
        c.fill();
        c.restore();
      }
      if (kind == 'moon') {
        c.strokeStyle = ink2;
        c.lineWidth = lw * 0.55;
        c.beginPath();
        for (let k = 0; k < 5; k++) {
          const cxC = x + r * (R(k, 71) - 0.5) * 1.15,
            cyC = y + r * (R(k, 72) - 0.5) * 1.1,
            crC = r * (0.12 + 0.08 * R(k, 73));
          ring(c, ok, cxC, cyC, crC, crC * 0.85, 0.1, 0.85);
        }
        c.stroke();
      }
      // Coherent lower-right terminator shadow crescent across every globe (except sun)
      if (kind != 'sun') {
        c.save();
        c.strokeStyle = ink;
        c.lineWidth = lw * 0.42;
        c.globalAlpha *= 0.34;
        c.beginPath();
        const crescent = ell(x + r * 0.42, y + r * 0.22, r * 0.96, r * 1.05, 16);
        hatch(c, crescent, 0.72, Math.max(2.2, r * 0.18), ok);
        c.stroke();
        c.restore();
      }
      // Subtle glossy highlight arc on upper-left limb
      c.save();
      c.strokeStyle = paper;
      c.lineWidth = lw * 0.85;
      c.globalAlpha *= 0.55;
      c.beginPath();
      c.arc(x, y, r * 0.78, PI * 1.05, PI * 1.48);
      c.stroke();
      c.restore();
    }
    c.restore();
    // Crisp outer rim
    c.strokeStyle = ink;
    c.lineWidth = lw * 1.15;
    c.beginPath();
    poly(c, B, ok);
    c.stroke();
    // Saturn front ring
    if (kind == 'saturn') {
      c.strokeStyle = acc2;
      c.lineWidth = lw * 1.6;
      c.save();
      c.globalAlpha *= 0.6;
      c.beginPath();
      ring(c, ok, x, y, r * 1.65, r * 0.39, 0, 0.5, -0.24);
      c.stroke();
      c.restore();
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.05;
      c.beginPath();
      ring(c, ok, x, y, r * 1.95, r * 0.46, 0, 0.5, -0.24);
      c.stroke();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.55;
      c.beginPath();
      ring(c, ok, x, y, r * 1.38, r * 0.33, 0, 0.5, -0.24);
      c.stroke();
    }
    c.restore();
  }
  K.register('gravity', {
    id: 'street',
    label: 'One take down the street',
    draw(c, O) {
      const { w, cy, a, p, ok, ink, ink2, acc, acc2, paper } = O;
      if (a < 0.01) return;
      const { U, lw, ga, xR } = base(O);
      const W = Math.min(U * 3.05, w * 0.6),
        x1 = xR,
        x0 = x1 - W,
        vx = x0 + W * 0.52,
        vy = cy - U * 0.02,
        yb = cy + U * 1.32,
        rw = W * 0.3,
        sc = (t) => 1 / (1 + 3 * t),
        Y = (t) => vy + (yb - vy) * sc(t),
        X = (l, t) => vx + l * rw * sc(t);
      c.save();
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.globalAlpha = ga;

      // Subtle horizon line & low distant treeline silhouette at the vanishing point
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.55;
      c.beginPath();
      L2(c, ok, [x0 + W * 0.05, vy], [x1 - W * 0.04, vy], 7);
      c.stroke();
      c.save();
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.45;
      c.globalAlpha = ga * 0.5;
      c.beginPath();
      trace(
        c,
        36,
        (t) => {
          const xx = vx - W * 0.22 + t * W * 0.44;
          const bump = Math.sin(t * PI) * U * (0.04 + 0.03 * Math.sin(t * 19));
          return [xx, vy - bump];
        },
        ok,
        0,
      );
      c.stroke();
      c.restore();

      // Houses on both sides drawn BACK-TO-FRONT (k=5 -> 0) so foreground houses properly occlude distant ones!
      for (const sd of [-1, 1]) {
        for (let k = 5; k >= 0; k--) {
          const t0 = k * 0.62 + 0.06,
            t1 = t0 + 0.46,
            l = sd * 1.52,
            h = 1.4 + 0.42 * R(k, sd + 5);
          const A = [X(l, t0), Y(t0)],
            B = [X(l, t1), Y(t1)],
            hA = rw * 0.5 * h * sc(t0),
            hB = rw * 0.5 * h * sc(t1),
            outerX = (pt, t, off) => pt[0] + sd * rw * off * sc(t),
            lW = lw * (0.55 + 0.5 * sc(t0));
          // Receding street-facing wall
          const wall = [
            [A[0], A[1]],
            [B[0], B[1]],
            [B[0], B[1] - hB],
            [A[0], A[1] - hA],
          ];
          plate(c, O, wall, { lw: lW, w: 1.0, fill: paper });
          // Subtle shaded horizontal clapboard lines on the receding wall
          c.save();
          c.strokeStyle = ink2;
          c.lineWidth = lw * 0.32;
          c.globalAlpha = ga * 0.5;
          c.beginPath();
          for (let r = 1; r <= 4; r++) {
            const f = r / 5;
            L2(c, ok, [A[0], A[1] - hA * f], [B[0], B[1] - hB * f], 4);
          }
          c.stroke();
          c.restore();
          // Gable-front face facing slightly toward the street axis
          const fwA = outerX(A, t0, 0.72),
            fwB = outerX(B, t1, 0.72),
            peakX = (A[0] + fwA) / 2,
            peakY = A[1] - hA * 1.38;
          const gable = [
            [A[0], A[1]],
            [fwA, A[1]],
            [fwA, A[1] - hA],
            [peakX, peakY],
            [A[0], A[1] - hA],
          ];
          plate(c, O, gable, { lw: lW, w: 1.05, fill: paper });
          // Roof plane sloping from ridge back to t1 with crisp shingle hatching
          const roof = [
            [peakX, peakY],
            [(B[0] + fwB) / 2, B[1] - hB * 1.38],
            [B[0], B[1] - hB],
            [A[0], A[1] - hA],
          ];
          plate(c, O, roof, { lw: lW, w: 1.05, fill: paper });
          c.save();
          c.strokeStyle = ink2;
          c.lineWidth = lw * 0.34;
          c.globalAlpha = ga * 0.55;
          c.beginPath();
          hatch(c, roof, sd > 0 ? 0.25 : -0.25, Math.max(2.1, sc(t0) * U * 0.042), ok);
          c.stroke();
          c.restore();
          // Eaves overhang ridge stroke
          c.strokeStyle = ink;
          c.lineWidth = lW * 1.1;
          c.beginPath();
          L2(c, ok, [peakX, peakY], [A[0] - sd * rw * 0.04 * sc(t0), A[1] - hA], 3);
          c.stroke();
          // Framed warm mullioned window & front door on gable facade
          const wx = (A[0] + fwA) / 2,
            wy = A[1] - hA * 0.56,
            ws = hA * 0.14;
          if (ok(wx, wy, ws * 1.6) && ws > 1.4) {
            const win = box(wx - ws * 0.85, wy - ws * 0.9, wx + ws * 0.85, wy + ws * 0.9);
            plate(c, O, win, { lw: lw * 0.7, w: 0.9, fill: acc2 });
            c.strokeStyle = ink;
            c.lineWidth = lw * 0.42;
            c.beginPath();
            L2(c, ok, [wx, wy - ws * 0.9], [wx, wy + ws * 0.9], 2);
            L2(c, ok, [wx - ws * 0.85, wy], [wx + ws * 0.85, wy], 2);
            c.stroke();
            // Small porch door on nearest houses
            if (k < 3) {
              const dx = wx + sd * ws * 0.95;
              const dr = box(dx - ws * 0.55, A[1] - hA * 0.36, dx + ws * 0.55, A[1]);
              plate(c, O, dr, { lw: lw * 0.7, w: 0.9, fill: paper });
            }
          }
        }
      }

      // Road, kerbs, receding pavement slab seams & centre dashes
      c.strokeStyle = ink;
      c.lineWidth = lw * 1.15;
      c.beginPath();
      for (const l of [-1, 1, -1.36, 1.36]) L2(c, ok, [X(l, 0), Y(0)], [X(l, 4.5), Y(4.5)], 6);
      c.stroke();
      // Subtle pavement slab joints across both sidewalks
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.4;
      c.beginPath();
      for (let k = 0; k < 10; k++) {
        const tk = k * 0.38 + 0.08;
        L2(c, ok, [X(-1.36, tk), Y(tk)], [X(-1, tk), Y(tk)], 3);
        L2(c, ok, [X(1, tk), Y(tk)], [X(1.36, tk), Y(tk)], 3);
      }
      c.stroke();
      // Receding center lane dashes
      c.strokeStyle = ink2;
      c.lineWidth = lw * 1.35;
      c.beginPath();
      for (let k = 0; k < 10; k++) {
        const t0 = k * 0.45 - ((p * 0.6) % 0.45),
          t1 = t0 + 0.2;
        if (t0 < 0) continue;
        L2(c, ok, [X(0, t0), Y(t0)], [X(0, t1), Y(t1)], 4);
      }
      c.stroke();

      // Festoon string lights anchored to slim kerbside posts
      for (const t of [0.46, 1.12]) {
        const pL = [X(-1.34, t), Y(t)],
          pR = [X(1.34, t), Y(t)],
          topY = Y(t) - rw * 1.24 * sc(t),
          A = [pL[0], topY],
          B = [pR[0], topY],
          sg = rw * 0.22 * sc(t);
        // Slim anchoring poles on sidewalk edges
        c.strokeStyle = ink2;
        c.lineWidth = lw * (0.55 + 0.4 * sc(t));
        c.beginPath();
        L2(c, ok, pL, A, 4);
        L2(c, ok, pR, B, 4);
        c.stroke();
        // Swag cable
        c.strokeStyle = ink2;
        c.lineWidth = lw * 0.58;
        c.beginPath();
        trace(c, 30, (u) => [A[0] + (B[0] - A[0]) * u, A[1] + Math.sin(u * PI) * sg], ok, 0);
        c.stroke();
        // Alternating warm bulbs with tiny caps
        for (let k = 1; k < 12; k++) {
          const u = k / 12,
            bx = A[0] + (B[0] - A[0]) * u,
            by = A[1] + Math.sin(u * PI) * sg + sc(t) * U * 0.036,
            br = Math.max(1.0, sc(t) * U * 0.03 * (0.78 + 0.22 * Math.sin(p * 5 + k)));
          if (!ok(bx, by, br * 1.4)) continue;
          c.beginPath();
          c.arc(bx, by, br, 0, TAU);
          c.fillStyle = k % 2 ? acc : acc2;
          c.fill();
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.42;
          c.stroke();
        }
      }

      // Procession coming toward us down the middle of the street: planets, ribbed lanterns, knotted balloons on poles
      const items = [],
        kinds = ['saturn', 'earth', 'jupiter', 'balloon', 'moon', 'lantern', 'mars', 'balloon', 'sun', 'lantern'],
        nI = kinds.length;
      for (let i = 0; i < nI; i++) {
        const ph0 = (((i / nI + p * 0.07) % 1) + 1) % 1,
          s0 = 0.2 + 0.72 * ph0,
          t = (1 / s0 - 1) / 3,
          l = (i % 2 ? 0.43 : -0.43) * (1 + 0.14 * R(i, 305));
        items.push([t, l, kinds[i], i, ph0]);
      }
      items.sort((A, B) => B[0] - A[0]);
      for (const [t, l, k, i, ph0] of items) {
        const f = sc(t),
          fade = sm((1 - ph0) * 7) * sm(ph0 * 6) * sm(a * 2 - R(i, 303));
        if (fade < 0.02) continue;
        const bx = X(l, t),
          by = Y(t),
          // Gently lowered pole heights so tallest globes keep graceful air below top edge!
          ph = (yb - vy) * (1.4 + 0.24 * R(i, 304)) * f,
          ty = by - ph,
          r = rw * 0.245 * f * (k == 'sun' ? 1.28 : k == 'saturn' ? 0.8 : 1);
        c.save();
        c.globalAlpha = ga * fade;
        // Grounded short contact shadow tick directly under each pole base on the asphalt
        c.strokeStyle = ink2;
        c.lineWidth = lw * (0.45 + 0.35 * f);
        c.beginPath();
        L2(c, ok, [bx - r * 0.18, by], [bx + r * 0.38, by], 2);
        c.stroke();
        // Pole / ribbon string
        c.strokeStyle = ink2;
        c.lineWidth = lw * (0.65 + 0.4 * f);
        c.beginPath();
        if (k == 'balloon') {
          trace(c, 12, (u) => [bx + Math.sin(u * 5 + p * 3 + i) * r * 0.18, by - u * (ph - r * 1.05)], ok, 0);
        } else {
          L2(c, ok, [bx, by], [bx, ty + r], 4);
        }
        c.stroke();
        // Small wooden ferrule collar beneath globes & lanterns
        if (k != 'balloon' && r > 3) {
          plate(c, O, box(bx - r * 0.1, ty + r * 0.94, bx + r * 0.1, ty + r * 1.08), { lw: lw * 0.7, w: 0.8, fill: ink });
        }
        if (k == 'balloon') {
          // Sculpted teardrop balloon with pinched knot & glossy upper-left highlight
          const bw = r * 0.78,
            bh = r * 0.98;
          if (ok(bx, ty, bh * 1.25)) {
            c.beginPath();
            c.moveTo(bx, ty + bh);
            c.bezierCurveTo(bx - bw * 1.05, ty + bh * 0.55, bx - bw * 1.08, ty - bh * 0.95, bx, ty - bh);
            c.bezierCurveTo(bx + bw * 1.08, ty - bh * 0.95, bx + bw * 1.05, ty + bh * 0.55, bx, ty + bh);
            c.closePath();
            c.fillStyle = i % 2 ? acc : paper;
            c.fill();
            c.strokeStyle = ink;
            c.lineWidth = lw * (0.7 + 0.45 * f);
            c.stroke();
            // Pinched rubber knot at base
            c.beginPath();
            c.moveTo(bx - bw * 0.12, ty + bh + r * 0.12);
            c.lineTo(bx, ty + bh);
            c.lineTo(bx + bw * 0.12, ty + bh + r * 0.12);
            c.closePath();
            c.fillStyle = i % 2 ? acc : ink2;
            c.fill();
            c.stroke();
            // Glossy specular crescent
            c.save();
            c.strokeStyle = paper;
            c.lineWidth = lw * 0.8;
            c.globalAlpha *= 0.65;
            c.beginPath();
            c.arc(bx - bw * 0.18, ty - bh * 0.15, bw * 0.42, PI * 1.05, PI * 1.52);
            c.stroke();
            c.restore();
          }
        } else if (k == 'lantern') {
          // Classic ribbed paper lantern with top & bottom wooden collars and silk tassel
          const L0 = ell(bx, ty, r * 0.82, r * 0.94, 22);
          plate(c, O, L0, { lw, w: 0.95, fill: acc2 });
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.48;
          c.beginPath();
          for (const fRib of [-0.52, -0.18, 0.18, 0.52]) {
            const hw = Math.sqrt(Math.max(0, 1 - fRib * fRib)) * r * 0.82;
            L2(c, ok, [bx - hw, ty + fRib * r * 0.94], [bx + hw, ty + fRib * r * 0.94], 3);
          }
          ring(c, ok, bx, ty, r * 0.36, r * 0.94);
          c.stroke();
          // Top & bottom lantern collars + hanging tassel
          plate(c, O, box(bx - r * 0.28, ty - r * 0.98, bx + r * 0.28, ty - r * 0.84), { lw: lw * 0.7, w: 0.85, fill: ink });
          plate(c, O, box(bx - r * 0.28, ty + r * 0.84, bx + r * 0.28, ty + r * 0.98), { lw: lw * 0.7, w: 0.85, fill: ink });
          c.strokeStyle = acc;
          c.lineWidth = lw * 0.85;
          c.beginPath();
          L2(c, ok, [bx, ty + r * 0.98], [bx, ty + r * 1.32], 2);
          c.stroke();
        } else {
          globe(c, O, bx, ty, r, k, lw * (0.6 + 0.45 * f), p * 0.3 + i * 0.2);
        }
        c.restore();
      }
      c.restore();
    },
  });

})();
