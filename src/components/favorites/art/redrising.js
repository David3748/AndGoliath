import * as K from '../pen.js';

/* red rising: alternatives to the default 'mars'.
   'drill'     — the Lykos mine in section: a clawDrill boring through the strata toward a helium-3 seam, a gas pocket, a pitviper in a crack, a haemanthus at the shaft head, and above the crust the green, cloudy, terraformed surface the Reds are told does not exist.
   'institute' — the Institute: Olympus floating over the valley with its marble citadel, the Argos River, the House Mars castle with its Phobos and Deimos towers, and a House standard: oak pole, metal tip, coiled serpent, the star-tipped pyramid of the Colors. */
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
    if ('letterSpacing' in c) c.letterSpacing = `${fs * 0.2}px`;
    c.globalAlpha = al;
    c.fillStyle = O.ink2;
    c.fillText(txt, x, y);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    c.textAlign = 'left';
  };
  const star = (c, x, y, r) => {
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const an = -PI / 2 + (k * PI) / 5,
        rr = k % 2 ? r * 0.42 : r;
      k
        ? c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr)
        : c.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr);
    }
    c.closePath();
  };

  /* ================= the helldiver's mine ================= */

  /* ================= the Institute ================= */
  function institute(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i } = O;
    if (a < 0.01) return;
    const ink = O.ink,
      acc = O.acc,
      acc2 = O.acc2,
      paper = O.paper,
      lw = Math.max(0.5, 0.7 * sc),
      d = p - i,
      ga = sm(a * 2);
    let xa = Math.max(w * 0.3, Math.min(O.r.x + O.r.w + S * 0.1, w * 0.48));
    if (w - 16 - xa < w * 0.5) xa = O.x0;
    const xb = w - 16,
      W = xb - xa,
      hz = cy + S * 0.42,
      up = sm(a * 1.6);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    /* the mountains along the valley's western edge, the Highlands rising on the right */
    {
      const P = new Path2D(),
        H = new Path2D(),
        yM = (x) => {
          const t = (x - xa) / W;
          return (
            hz -
            S *
              0.55 *
              up *
              Math.max(0, Math.sin(t * PI * 1.1 + 0.2)) *
              (0.7 + 0.2 * Math.sin(t * 23) + 0.1 * Math.sin(t * 51)) *
              (1 - t * 0.6)
          );
        };
      trace(
        P,
        120,
        (t) => {
          const x = xa - S * 0.2 + W * 0.75 * t;
          return [x, yM(x)];
        },
        ok,
        0,
      );
      for (let x = xa - S * 0.2; x < xa + W * 0.55; x += Math.max(2.4, 3 * sc)) {
        const y0 = yM(x);
        if (hz - y0 > 3) L(H, x, y0 + 1, x - (hz - y0) * 0.15, hz, ok, 6);
      }
      L(P, xa - S * 0.3, hz, xb, hz, ok, 6);
      c.globalAlpha = ga * 0.7;
      c.lineWidth = lw * 0.8;
      c.stroke(P);
      c.lineWidth = lw * 0.4;
      c.globalAlpha = ga * 0.45;
      c.stroke(H);
    }
    /* the Highlands hill with the House Mars castle and its two watchtowers */
    const hx = xa + W * 0.72,
      hw = W * 0.32,
      hh = S * 0.32 * up,
      hill = (x) => hz - hh * Math.max(0, 1 - ((x - hx) / hw) ** 2) ** 0.7;
    {
      const P = new Path2D(),
        H = new Path2D();
      trace(
        P,
        80,
        (t) => {
          const x = hx - hw + 2 * hw * t;
          return [x, hill(x)];
        },
        ok,
        0,
      );
      for (let k = 1; k < 4; k++)
        trace(
          H,
          60,
          (t) => {
            const x = hx - hw * 0.9 + 1.8 * hw * t,
              y = hill(x);
            return [x, y + ((hz - y) * k) / 4];
          },
          ok,
          0,
        );
      c.globalAlpha = ga;
      c.lineWidth = lw * 0.9;
      c.stroke(P);
      c.lineWidth = lw * 0.4;
      c.globalAlpha = ga * 0.5;
      c.stroke(H);
      const cs = sm(a * 2 - 0.4),
        cw = S * 0.55,
        base = hill(hx),
        kh = S * 0.34 * cs,
        P2 = new Path2D(),
        F2 = new Path2D();
      if (cs > 0.02) {
        c.globalAlpha = ga;
        const keep = [
          [hx - cw * 0.32, base],
          [hx + cw * 0.32, base],
          [hx + cw * 0.32, base - kh],
          [hx - cw * 0.32, base - kh],
        ];
        const tw = (x, t) => [
          [x - cw * 0.09, hill(x) + 2],
          [x + cw * 0.09, hill(x) + 2],
          [x + cw * 0.09, base - kh * 1.45 * t],
          [x - cw * 0.09, base - kh * 1.45 * t],
        ];
        const T1 = tw(hx - cw * 0.5, 1),
          T2 = tw(hx + cw * 0.5, 0.9),
          parts = [keep, T1, T2];
        if (parts.every((q) => okAll(ok, q, 2))) {
          for (const q of parts) {
            fillPoly(c, q, paper);
            poly(P2, q, ok);
          }
          const cren = (x0, x1, y, n) => {
            const st = (x1 - x0) / n;
            for (let k = 0; k < n; k += 2) {
              poly(
                P2,
                [
                  [x0 + k * st, y],
                  [x0 + k * st, y - st * 0.9],
                  [x0 + (k + 1) * st, y - st * 0.9],
                  [x0 + (k + 1) * st, y],
                ],
                ok,
                0,
                3,
              );
            }
          };
          cren(hx - cw * 0.32, hx + cw * 0.32, base - kh, 9);
          cren(T1[0][0], T1[1][0], T1[2][1], 5);
          cren(T2[0][0], T2[1][0], T2[2][1], 5);
          // gate, slit windows, courses
          poly(
            P2,
            [
              [hx - cw * 0.07, base],
              [hx - cw * 0.07, base - kh * 0.35],
              [hx + cw * 0.07, base - kh * 0.35],
              [hx + cw * 0.07, base],
            ],
            ok,
          );
          for (const tx of [hx - cw * 0.5, hx + cw * 0.5])
            for (let k = 0; k < 3; k++) {
              const y = base - kh * (0.4 + k * 0.3);
              L(F2, tx, y, tx, y - kh * 0.1, ok, 3);
            }
          for (let k = 1; k < 6; k++) {
            const y = base - (kh * k) / 6;
            L(F2, hx - cw * 0.32, y, hx + cw * 0.32, y, ok, 5);
          }
          // banner on the keep
          const fx = hx,
            ft = base - kh - S * 0.22 * cs,
            wv = Math.sin(p * 2) * S * 0.01;
          L(P2, fx, base - kh, fx, ft, ok, 4);
          c.lineWidth = lw;
          c.stroke(P2);
          c.lineWidth = lw * 0.5;
          c.stroke(F2);
          fillPoly(
            c,
            [
              [fx, ft],
              [fx + S * 0.11, ft + S * 0.03 + wv],
              [fx, ft + S * 0.065],
            ],
            acc,
          );
        }
        const lf = Math.max(6, S * 0.045),
          la = ga * sm(a * 2 - 0.9);
        label(c, O, 'PHOBOS', hx - cw * 0.59 - lf * 3, base - kh * 1.25, lf, la);
        label(c, O, 'DEIMOS', hx + cw * 0.59 + lf * 3, base - kh * 1.1, lf, la);
      }
    }
    /* the Argos, north to south, through the valley toward us */
    {
      const rv = sm(a * 2 - 0.3),
        yb = Math.min(h - 18, cy + S * 1.5),
        Rx = (t) => xa + W * (0.42 + 0.12 * Math.sin(t * 5 + 0.5)) + t * W * 0.08,
        Rw = (t) => S * (0.01 + 0.12 * t * t),
        yy = (t) => hz + (yb - hz) * t,
        B = new Path2D(),
        C = new Path2D();
      if (rv > 0.01) {
        trace(
          B,
          60,
          (q) => {
            const t = q * rv;
            return [Rx(t) - Rw(t), yy(t)];
          },
          ok,
          0,
        );
        trace(
          B,
          60,
          (q) => {
            const t = q * rv;
            return [Rx(t) + Rw(t), yy(t)];
          },
          ok,
          0,
        );
        for (let k = 0; k < 14; k++) {
          const t = ((k + 0.5) / 14) * rv,
            x = Rx(t),
            y = yy(t);
          L(C, x - Rw(t) * 0.5, y, x + Rw(t) * 0.3, y, ok, 4);
        }
        c.globalAlpha = ga;
        c.lineWidth = lw * 0.9;
        c.stroke(B);
        c.lineWidth = lw * 0.5;
        c.globalAlpha = ga * 0.6;
        c.stroke(C);
        const lf = Math.max(6, S * 0.045);
        label(c, O, 'ARGOS', Rx(0.55 * rv) + S * 0.25, yy(0.55 * rv), lf, ga * sm(a * 2 - 0.9));
      }
    }
    /* Olympus: an inverted mountain floating above, the Proctors' marble citadel on its crown */
    {
      const ox = xa + W * 0.62,
        oy = Math.max(26 + S * 0.25, cy - S * 1.02) + Math.sin(p * 1.3) * S * 0.03 + (1 - up) * S * 0.3,
        ow = Math.min(S * 0.85, W * 0.26),
        oh = S * 0.62,
        P = new Path2D(),
        H = new Path2D();
      const under = (t) => {
        const x = ox - ow + 2 * ow * t,
          f = 1 - Math.abs(2 * t - 1);
        return [x, oy + oh * Math.pow(f, 1.4) * (0.85 + 0.15 * Math.sin(t * 19))];
      };
      const shp = [];
      for (let k = 0; k <= 40; k++) shp.push(under(k / 40));
      if (
        okAll(
          ok,
          [
            [ox - ow, oy],
            [ox + ow, oy],
            [ox, oy + oh],
          ],
          2,
        )
      ) {
        c.globalAlpha = ga;
        fillPoly(c, shp, paper);
        poly(P, shp, ok);
        for (let k = 0; k < 26; k++) {
          const t = (k + 0.5) / 26,
            q = under(t),
            dy = q[1] - oy;
          if (dy < 3) continue;
          L(H, q[0], oy + 2, q[0] + (t - 0.5) * ow * 0.15, q[1] - 1, ok, 5);
          if (k % 2) L(H, q[0] - ow * 0.03, oy + dy * 0.5, q[0] + ow * 0.05, oy + dy * 0.8, ok, 4);
        }
        // little rocks drifting beneath
        for (let k = 0; k < 4; k++) {
          const rx = ox + (R(k, 1061) - 0.5) * ow * 0.9,
            ry = oy + oh * (0.95 + R(k, 1062) * 0.25) + Math.sin(p * 1.7 + k) * S * 0.02,
            rr = S * (0.015 + 0.02 * R(k, 1063));
          if (ok(rx, ry, rr))
            poly(
              P,
              [
                [rx - rr, ry],
                [rx, ry - rr * 0.6],
                [rx + rr, ry],
                [rx, ry + rr * 1.2],
              ],
              ok,
            );
        }
        // citadel: stepped plinth, colonnade, pediment, dome
        const cw = ow * 0.9,
          ct = oy,
          cb = S * 0.05,
          ch = S * 0.22;
        poly(
          P,
          [
            [ox - cw * 0.5, ct],
            [ox + cw * 0.5, ct],
            [ox + cw * 0.46, ct - cb],
            [ox - cw * 0.46, ct - cb],
          ],
          ok,
        );
        const n = 9;
        for (let k = 0; k < n; k++) {
          const x = ox - cw * 0.4 + (k * cw * 0.8) / (n - 1);
          L(P, x, ct - cb, x, ct - cb - ch * 0.55, ok, 4);
          L(H, x + cw * 0.012, ct - cb, x + cw * 0.012, ct - cb - ch * 0.55, ok, 4);
        }
        L(P, ox - cw * 0.44, ct - cb - ch * 0.55, ox + cw * 0.44, ct - cb - ch * 0.55, ok, 5);
        L(P, ox - cw * 0.44, ct - cb - ch * 0.62, ox + cw * 0.44, ct - cb - ch * 0.62, ok, 5);
        poly(
          P,
          [
            [ox - cw * 0.44, ct - cb - ch * 0.62],
            [ox, ct - cb - ch * 0.9],
            [ox + cw * 0.44, ct - cb - ch * 0.62],
          ],
          ok,
          0,
        );
        trace(
          P,
          24,
          (t) => {
            const an = PI + t * PI;
            return [ox + Math.cos(an) * cw * 0.14, ct - cb - ch * 0.9 + Math.sin(an) * cw * 0.12];
          },
          ok,
          0,
        );
        c.lineWidth = lw;
        c.stroke(P);
        c.lineWidth = lw * 0.45;
        c.globalAlpha = ga * 0.7;
        c.stroke(H);
        c.globalAlpha = ga;
        c.fillStyle = acc;
        star(c, ox, ct - cb - ch * 0.9 - cw * 0.12 - S * 0.035, S * 0.03);
        c.fill();
        const lf = Math.max(6, S * 0.045);
        label(c, O, 'OLYMPUS', ox - ow * 1.25, oy + lf * 0.2, lf, ga * sm(a * 2 - 0.9));
      }
    }
    /* the House standard: oak pole, metal tip — coiled serpent and the star-tipped pyramid of the Colors */
    {
      const ss = sm(a * 1.8 - 0.3),
        px = xa + W * 0.2 + d * S * 0.05,
        pb = Math.min(h - 18, cy + S * 1.45),
        lean = -0.08,
        tipH = S * 0.62,
        pt = pb - S * 2.2 * ss,
        P = new Path2D(),
        F = new Path2D();
      const at = (y) => px + (pb - y) * lean;
      if (ss > 0.02) {
        c.globalAlpha = ga;
        // pole with grain
        const pw = S * 0.028;
        L(P, at(pb) - pw, pb, at(pt + tipH) - pw, pt + tipH, ok, 5);
        L(P, at(pb) + pw, pb, at(pt + tipH) + pw, pt + tipH, ok, 5);
        for (let k = 0; k < 10; k++) {
          const y0 = pt + tipH + (pb - pt - tipH) * R(k, 1071),
            ln = S * (0.08 + 0.1 * R(k, 1072));
          L(F, at(y0) + pw * (R(k, 1073) - 0.5), y0, at(y0 + ln) + pw * (R(k, 1073) - 0.5), y0 + ln, ok, 4);
        }
        // a tuft of turf where it is planted
        for (let k = 0; k < 9; k++) {
          const gx = at(pb) + (k - 4) * S * 0.03;
          L(F, gx, pb, gx + (k - 4) * S * 0.01, pb - S * (0.04 + 0.04 * R(k, 1074)), ok, 3);
        }
        // the pyramid of the Colors, Gold at the apex, Red at the base
        const top = pt,
          bw = S * 0.42,
          ph = tipH * 0.72,
          pY = top + tipH * 0.06,
          base = pY + ph,
          cx = at(base),
          tiers = 14;
        const pyr = [
          [at(pY), pY],
          [cx + bw / 2, base],
          [cx - bw / 2, base],
        ];
        if (okAll(ok, pyr, 2)) {
          fillPoly(c, pyr, paper);
          const tierY = (k) => pY + ph * (k / tiers),
            tierX = (k, sd) => at(pY) + (cx + (sd * bw) / 2 - at(pY)) * (k / tiers);
          // Gold (top tier) and Red (bottom tier) take the accents
          fillPoly(
            c,
            [
              [at(pY), pY],
              [tierX(2, 1), tierY(2)],
              [tierX(2, -1), tierY(2)],
            ],
            acc2,
          );
          fillPoly(
            c,
            [
              [tierX(13, -1), tierY(13)],
              [tierX(13, 1), tierY(13)],
              [cx + bw / 2, base],
              [cx - bw / 2, base],
            ],
            acc,
          );
          poly(P, pyr, ok);
          for (let k = 2; k < tiers; k++) L(F, tierX(k, -1), tierY(k), tierX(k, 1), tierY(k), ok, 4);
          c.fillStyle = acc;
          star(c, at(pY), pY - S * 0.05, S * 0.05);
          c.fill();
          c.lineWidth = lw * 0.6;
          c.stroke();
        }
        // the serpent coiled below the pyramid, around the socket
        const sy0 = base + S * 0.02,
          sy1 = pt + tipH,
          Sn = new Path2D(),
          sk = new Path2D();
        poly(
          P,
          [
            [at(sy0) - pw * 1.8, sy0],
            [at(sy0) + pw * 1.8, sy0],
            [at(sy1) + pw * 1.4, sy1],
            [at(sy1) - pw * 1.4, sy1],
          ],
          ok,
        );
        for (const sd of [-1, 1])
          trace(
            Sn,
            70,
            (t) => {
              const y = sy0 + (sy1 - sy0) * t,
                an = t * TAU * 3.2,
                r = pw * 2.6 * (1 - t * 0.3);
              return [at(y) + Math.sin(an) * r + sd * 0, y + Math.cos(an) * pw * 0.5 + sd * pw * 0.35];
            },
            ok,
            0,
          );
        {
          const y = sy0 + S * 0.01,
            hx = at(y) + pw * 2.8;
          sk.moveTo(hx, y);
          sk.lineTo(hx + S * 0.04, y - S * 0.02);
          sk.lineTo(hx + S * 0.045, y + S * 0.005);
          sk.closePath();
        }
        c.lineWidth = lw;
        c.stroke(P);
        c.lineWidth = lw * 0.5;
        c.stroke(F);
        c.lineWidth = Math.max(1.2, 1.6 * sc);
        c.stroke(Sn);
        c.fillStyle = ink;
        c.fill(sk);
      }
    }
    c.globalAlpha = 1;
  }

  K.register('redrising', { id: 'institute', label: 'The Institute', draw: institute });
})();
