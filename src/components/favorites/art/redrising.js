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
    if ('letterSpacing' in c) c.letterSpacing = `${fs * 0.22}px`;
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
        rr = k % 2 ? r * 0.4 : r;
      k
        ? c.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr)
        : c.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr);
    }
    c.closePath();
  };
  const pine = (P, x, y, h, ok) => {
    L(P, x, y, x, y - h, ok, 2);
    for (let k = 0; k < 3; k++) {
      const yy = y - h * (0.28 + k * 0.22),
        w = h * (0.34 - k * 0.08);
      L(P, x - w, yy + h * 0.08, x, yy - h * 0.08, ok, 2);
      L(P, x + w, yy + h * 0.08, x, yy - h * 0.08, ok, 2);
    }
  };

  /* ================= the helldiver's mine ================= */

  /* ================= the Institute ================= */
  function institute(c, O) {
    const { w, h, cy, S, a, p, ok, sc, i } = O;
    if (a < 0.01) return;
    const ink = O.ink,
      ink2 = O.ink2,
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

    /* ---- western valley mountains: two layered craggy ridges with directional slope cross-hatching ---- */
    {
      const Pf = new Path2D(),
        P = new Path2D(),
        H1 = new Path2D(),
        H2 = new Path2D();
      const peakShape = (t, peaks) => {
        let v = 0;
        for (const [cx, ht, wd, sk] of peaks) {
          const dt = t - cx,
            wd2 = dt < 0 ? wd * (1 - sk) : wd * (1 + sk),
            u = Math.abs(dt) / wd2;
          if (u < 1.35) v = Math.max(v, ht * Math.pow(Math.max(0, 1 - u * 0.8), 1.4));
        }
        return v;
      };
      const yFar = (x) => {
        const t = cl((x - xa) / W, -0.1, 1);
        return (
          hz -
          S *
            0.44 *
            up *
            cl(
              peakShape(t, [
                [0.14, 0.7, 0.18, 0.15],
                [0.42, 0.96, 0.2, -0.12],
              ]) +
                0.025 * Math.sin(t * 47 + 0.5),
              0,
              1.1,
            )
        );
      };
      const yM = (x) => {
        const t = cl((x - xa) / W, -0.1, 1);
        return (
          hz -
          S *
            0.5 *
            up *
            cl(
              peakShape(t, [
                [0.08, 0.58, 0.15, -0.15],
                [0.27, 0.82, 0.17, 0.18],
                [0.46, 0.45, 0.13, -0.1],
              ]) +
                0.03 * Math.sin(t * 33 + 0.8) +
                0.015 * Math.sin(t * 71),
              0,
              1.1,
            )
        );
      };
      trace(
        Pf,
        64,
        (t) => {
          const x = xa - S * 0.2 + W * 0.72 * t;
          return [x, yFar(x)];
        },
        ok,
        0,
      );
      c.globalAlpha = ga * 0.35;
      c.strokeStyle = ink2;
      c.lineWidth = lw * 0.65;
      c.stroke(Pf);

      const mPts = [];
      for (let k = 0; k <= 90; k++) {
        const x = xa - S * 0.22 + W * 0.76 * (k / 90);
        mPts.push([x, yM(x)]);
      }
      if (okAll(ok, [[xa, hz], [xa + W * 0.48, hz]], 2))
        fillPoly(c, [...mPts, [xa + W * 0.54, hz], [xa - S * 0.22, hz]], paper);
      trace(
        P,
        90,
        (t) => {
          const x = xa - S * 0.22 + W * 0.76 * t;
          return [x, yM(x)];
        },
        ok,
        0,
      );
      // slope-aligned shadow hatching & subtle cross-hatching on leeward right slopes
      const step = Math.max(2.8, 3.6 * sc);
      for (let x = xa - S * 0.18; x < xa + W * 0.54; x += step) {
        const y0 = yM(x),
          dy = hz - y0;
        if (dy < 4) continue;
        const slp = (yM(x + 3) - yM(x - 3)) / 6;
        if (slp > 0.03) {
          const dx = Math.min(S * 0.2, dy * 0.32);
          L(H1, x, y0 + 2, x + dx, hz, ok, 5);
          if (slp > 0.22 && dy > 14) {
            for (let yc = y0 + step * 2.5; yc < hz - 3; yc += step * 2.8) {
              const f = (yc - y0) / dy;
              L(H2, x + dx * f - step * 0.9, yc + step * 0.4, x + dx * f + step * 1.1, yc - step * 0.35, ok, 2);
            }
          }
        } else if (dy > S * 0.18) {
          L(H2, x, hz - dy * 0.28, x - step * 0.8, hz, ok, 3);
        }
      }
      // broken horizon lines flanking the Argos valley mouth
      const hxGap = xa + W * 0.44;
      L(P, xa - S * 0.3, hz, hxGap - S * 0.06, hz, ok, 6);
      L(P, hxGap + S * 0.06, hz, xb, hz, ok, 6);
      // subtle mist strokes near the gorge
      L(H2, hxGap - S * 0.18, hz - S * 0.03, hxGap - S * 0.04, hz - S * 0.03, ok, 3);
      L(H2, hxGap + S * 0.02, hz - S * 0.05, hxGap + S * 0.18, hz - S * 0.05, ok, 3);

      c.strokeStyle = ink;
      c.globalAlpha = ga * 0.8;
      c.lineWidth = lw * 0.88;
      c.stroke(P);
      c.lineWidth = lw * 0.42;
      c.globalAlpha = ga * 0.5;
      c.stroke(H1);
      c.lineWidth = lw * 0.32;
      c.globalAlpha = ga * 0.34;
      c.stroke(H2);
    }

    /* ---- the Highlands bluff with House Mars castle (Phobos & Deimos towers) ---- */
    const hx = xa + W * 0.72,
      hw = W * 0.32,
      hh = S * 0.33 * up,
      hill = (x) => {
        const u = (x - hx) / hw;
        if (Math.abs(u) >= 1) return hz;
        return hz - hh * (1 - u * u) ** 0.72 - Math.sin(u * 9) * hh * 0.035;
      };
    {
      const P = new Path2D(),
        H = new Path2D(),
        Tr = new Path2D();
      const hillPts = [];
      for (let k = 0; k <= 80; k++) {
        const x = hx - hw + 2 * hw * (k / 80);
        hillPts.push([x, hill(x)]);
      }
      if (okAll(ok, [[hx - hw * 0.6, hz], [hx + hw * 0.6, hz]], 2))
        fillPoly(c, [...hillPts, [hx + hw, hz], [hx - hw, hz]], paper);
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
      // organic rocky contours & shadowed east-slope hatching
      for (let k = 1; k < 4; k++)
        trace(
          H,
          56,
          (t) => {
            const x = hx - hw * 0.9 + 1.8 * hw * t,
              y = hill(x);
            return [x, y + ((hz - y) * k) / 4.2 + Math.sin(t * 17 + k) * 1.4];
          },
          ok,
          0,
        );
      for (let x = hx + hw * 0.08; x < hx + hw * 0.92; x += Math.max(3.6, 4.4 * sc)) {
        const y = hill(x);
        if (hz - y > 6) L(H, x, y + 2, x + (hz - y) * 0.25, hz, ok, 3);
      }
      // delicate foothill switchback road leading up toward the gate
      trace(
        H,
        24,
        (t) => [hx - hw * 0.35 + hw * 0.35 * t + Math.sin(t * PI * 2) * S * 0.055, hz - (hz - hill(hx)) * t * 0.95],
        ok,
        0,
      );
      // tiny pine clusters hugging both shoulders of the Highlands hill
      for (const [f, hs] of [
        [-0.68, 0.055],
        [-0.62, 0.042],
        [-0.73, 0.036],
        [0.64, 0.052],
        [0.71, 0.04],
        [0.77, 0.032],
      ]) {
        const tx = hx + hw * f,
          ty = hill(tx);
        if (ok(tx, ty - S * hs * 0.5, S * hs * 0.5)) pine(Tr, tx, ty + 1, S * hs * up, ok);
      }
      c.strokeStyle = ink;
      c.globalAlpha = ga;
      c.lineWidth = lw * 0.95;
      c.stroke(P);
      c.lineWidth = lw * 0.42;
      c.globalAlpha = ga * 0.46;
      c.stroke(H);
      c.lineWidth = lw * 0.6;
      c.globalAlpha = ga * 0.78;
      c.stroke(Tr);

      // House Mars castle: keep, side return shadow depth, Phobos & Deimos towers, machicolations, arched portcullis gate, fluttering swallow-tail banner
      const cs = sm(a * 2 - 0.4),
        cw = S * 0.58,
        base = hill(hx) + 2,
        kh = S * 0.35 * cs,
        P2 = new Path2D(),
        M2 = new Path2D(),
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
          [x - cw * 0.095, hill(x) + 4],
          [x + cw * 0.095, hill(x) + 4],
          [x + cw * 0.095, base - kh * 1.48 * t],
          [x - cw * 0.095, base - kh * 1.48 * t],
        ];
        const T1 = tw(hx - cw * 0.5, 1),
          T2 = tw(hx + cw * 0.5, 0.92),
          parts = [keep, T1, T2];
        if (parts.every((q) => okAll(ok, q, 2))) {
          for (const q of parts) {
            fillPoly(c, q, paper);
            poly(P2, q, ok);
          }
          // subtle right-hand shaded return hatching inside keep & towers for 3D solidity
          for (const q of parts) {
            const rx1 = q[1][0],
              rx0 = rx1 - (q[1][0] - q[0][0]) * 0.24,
              ty = q[2][1],
              by = q[0][1];
            for (let yy = ty + 3; yy < by - 2; yy += Math.max(3, 3.8 * sc)) {
              L(F2, rx0, yy, rx1 - 1, yy + 2.5, ok, 2);
            }
          }
          // corbelled parapet band & crenellations
          const cren = (x0, x1, y, n) => {
            L(M2, x0 - 1.5, y + S * 0.022, x1 + 1.5, y + S * 0.022, ok, 4);
            const st = (x1 - x0) / n;
            for (let k = 0; k < n; k++) {
              const cx0 = x0 + k * st;
              // tiny corbel tick beneath parapet
              L(F2, cx0 + st * 0.5, y + S * 0.022, cx0 + st * 0.5, y + S * 0.042, ok, 2);
              if (k % 2 === 0)
                poly(
                  P2,
                  [
                    [cx0, y],
                    [cx0, y - st * 0.95],
                    [cx0 + st, y - st * 0.95],
                    [cx0 + st, y],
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
          // arched gate with recessed iron portcullis grid
          const gw = cw * 0.082,
            gh = kh * 0.4,
            gyTop = base - gh;
          poly(
            P2,
            [
              [hx - gw, base],
              [hx - gw, gyTop + gw * 0.7],
            ],
            ok,
            0,
          );
          poly(
            P2,
            [
              [hx + gw, base],
              [hx + gw, gyTop + gw * 0.7],
            ],
            ok,
            0,
          );
          trace(
            P2,
            12,
            (t) => [hx - gw + 2 * gw * t, gyTop + gw * 0.7 - Math.sin(t * PI) * gw * 0.85],
            ok,
            0,
          );
          for (let k = 1; k < 4; k++) {
            const gx = hx - gw + (2 * gw * k) / 4;
            L(F2, gx, base, gx, gyTop + gw * 0.25, ok, 2);
          }
          for (let k = 1; k < 3; k++) {
            const gy = base - gh * (k * 0.26);
            L(F2, hx - gw + 1, gy, hx + gw - 1, gy, ok, 2);
          }
          // lancet arrow-slits on towers + subtle broken ashlar stone courses on keep
          for (const [tx, hh2] of [
            [hx - cw * 0.5, kh * 1.48],
            [hx + cw * 0.5, kh * 1.48 * 0.92],
          ]) {
            for (let k = 0; k < 3; k++) {
              const y = base - hh2 * (0.28 + k * 0.24);
              L(P2, tx, y, tx, y - kh * 0.11, ok, 2);
              L(F2, tx - cw * 0.025, y - kh * 0.055, tx + cw * 0.025, y - kh * 0.055, ok, 2);
            }
          }
          for (let k = 1; k < 6; k++) {
            const y = base - (kh * k) / 6;
            L(F2, hx - cw * 0.32 + (k % 2 ? 0 : cw * 0.06), y, hx - cw * 0.12 + (k % 2 ? cw * 0.05 : 0), y, ok, 3);
            L(F2, hx + cw * 0.1 + (k % 2 ? cw * 0.04 : 0), y, hx + cw * 0.3, y, ok, 3);
          }
          // swallow-tail fluttering House Mars banner on the keep
          const fx = hx,
            ft = base - kh - S * 0.24 * cs,
            wv = Math.sin(p * 2.2) * S * 0.012,
            wv2 = Math.cos(p * 2.2) * S * 0.008;
          L(P2, fx, base - kh, fx, ft - S * 0.015, ok, 4);
          c.lineWidth = lw * 1.05;
          c.stroke(P2);
          c.lineWidth = lw * 0.7;
          c.stroke(M2);
          c.lineWidth = lw * 0.44;
          c.stroke(F2);
          // banner fill in pink accent with etched wave crease
          const banner = [
            [fx + 1, ft],
            [fx + S * 0.135, ft + S * 0.016 + wv],
            [fx + S * 0.095, ft + S * 0.036 + wv2],
            [fx + S * 0.135, ft + S * 0.058 + wv],
            [fx + 1, ft + S * 0.072],
          ];
          fillPoly(c, banner, acc);
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.52;
          c.beginPath();
          banner.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
          c.closePath();
          c.stroke();
        }
        const lf = Math.max(6, S * 0.045),
          la = ga * sm(a * 2 - 0.9);
        label(c, O, 'PHOBOS', hx - cw * 0.62 - lf * 3.1, base - kh * 1.24, lf, la);
        label(c, O, 'DEIMOS', hx + cw * 0.62 + lf * 3.1, base - kh * 1.12, lf, la);
      }
    }

    /* ---- the Argos river, winding north to south toward us ---- */
    {
      const rv = sm(a * 2 - 0.3),
        yb = Math.min(h - 18, cy + S * 1.5),
        Rx = (t) => xa + W * (0.42 + 0.12 * Math.sin(t * 5 + 0.5)) + t * W * 0.08,
        Rw = (t) => S * (0.01 + 0.125 * t * t),
        yy = (t) => hz + (yb - hz) * t,
        B = new Path2D(),
        C = new Path2D(),
        Gl = new Path2D();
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
        // subtle outer-bank bluff shading + drifting water ripples & cyan light glints
        for (let k = 0; k < 18; k++) {
          const tBase = ((k + 0.35 + (p * 0.12) % 1) / 18) % 1;
          const t = tBase * rv,
            x = Rx(t),
            y = yy(t),
            rw = Rw(t);
          if (t < 0.06) continue;
          const off = (R(k, 1081) - 0.5) * rw * 0.7;
          const len = rw * (0.28 + 0.35 * R(k, 1082));
          if (k % 4 === 0) L(Gl, x + off - len * 0.4, y, x + off + len * 0.4, y, ok, 3);
          else L(C, x + off - len * 0.5, y, x + off + len * 0.5, y, ok, 3);
          // occasional outer-bank embankment tick
          if (k % 2 === 0 && t > 0.2) {
            L(C, x + rw + 1, y, x + rw + S * 0.028 * t, y + 3, ok, 2);
            L(C, x - rw - 1, y, x - rw - S * 0.024 * t, y + 3, ok, 2);
          }
        }
        c.strokeStyle = ink;
        c.globalAlpha = ga;
        c.lineWidth = lw * 0.92;
        c.stroke(B);
        c.lineWidth = lw * 0.46;
        c.globalAlpha = ga * 0.58;
        c.stroke(C);
        c.strokeStyle = acc2;
        c.lineWidth = lw * 0.58;
        c.globalAlpha = ga * 0.72;
        c.stroke(Gl);
        c.strokeStyle = ink;
        const lf = Math.max(6, S * 0.045);
        label(c, O, 'ARGOS', Rx(0.55 * rv) + S * 0.25, yy(0.55 * rv), lf, ga * sm(a * 2 - 0.9));
      }
    }

    /* ---- Olympus: fractured floating inverted mountain & the Proctors' classical marble citadel ---- */
    {
      const bob = Math.sin(p * 1.3) * S * 0.028,
        ox = xa + W * 0.62,
        oy = Math.max(26 + S * 0.28, cy - S * 1.04) + bob + (1 - up) * S * 0.28,
        ow = Math.min(S * 0.85, W * 0.26),
        oh = S * 0.58,
        P = new Path2D(),
        H1 = new Path2D(),
        H2 = new Path2D(),
        Gl = new Path2D();
      const under = (t) => {
        const x = ox - ow + 2 * ow * t,
          f = 1 - Math.abs(2 * t - 1);
        const jag = 0.08 * Math.sin(t * 23) + 0.06 * Math.abs(Math.cos(t * 13));
        return [x, oy + oh * (Math.pow(f, 1.35) * (0.86 + jag) + (t > 0.12 && t < 0.88 ? 0.03 : 0))];
      };
      const shp = [];
      for (let k = 0; k <= 44; k++) shp.push(under(k / 44));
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
        // rock crown cliff lip
        poly(P, shp, ok);
        L(P, ox - ow * 0.98, oy + S * 0.015, ox + ow * 0.98, oy + S * 0.015, ok, 6);
        // sculptural cleavage facets & slope-aligned cross-hatching on underside
        const ridgeX = ox - ow * 0.06;
        L(P, ridgeX, oy + 2, ox, oy + oh * 0.94, ok, 5);
        for (let k = 1; k < 28; k++) {
          const t = k / 28,
            q = under(t),
            dy = q[1] - oy;
          if (dy < 4) continue;
          const right = q[0] > ridgeX;
          // vertical-ish fractured cliff striations converging slightly to the inverted peak
          const bx = q[0] + (ox - q[0]) * 0.18;
          L(H1, q[0], oy + S * 0.02, bx, q[1] - 1, ok, 5);
          // denser cross-hatching on shadowed right underside facet
          if (right && dy > S * 0.09) {
            for (let yy = oy + S * 0.06; yy < q[1] - 5; yy += Math.max(3.5, 4.4 * sc)) {
              const f = (yy - oy) / dy;
              const xx = q[0] + (bx - q[0]) * f;
              L(H2, xx - 3.5, yy + 2, xx + 3.5, yy - 1.5, ok, 2);
            }
          }
        }
        // subtle anti-grav cyan resonance arc hugging close beneath Olympus tip
        trace(
          Gl,
          18,
          (t) => [ox - ow * 0.24 + ow * 0.48 * t, oy + oh * 1.03 + Math.sin(t * PI) * S * 0.025],
          ok,
          0,
        );
        // drifting fractured rubble stones tucked cleanly directly beneath Olympus (clear of Phobos!)
        for (let k = 0; k < 5; k++) {
          const rx = ox + (R(k, 1061) - 0.5) * ow * 0.52,
            ry = oy + oh * (0.94 + R(k, 1062) * 0.14) + Math.sin(p * 1.8 + k * 1.4) * S * 0.016,
            rr = S * (0.013 + 0.014 * R(k, 1063));
          if (ok(rx, ry, rr)) {
            const rock = [
              [rx - rr, ry],
              [rx - rr * 0.2, ry - rr * 0.65],
              [rx + rr * 0.9, ry - rr * 0.1],
              [rx + rr * 0.15, ry + rr * 0.95],
            ];
            fillPoly(c, rock, paper);
            poly(P, rock, ok);
          }
        }

        // Proctors' marble citadel: 3-step crepidoma plinth, fluted colonnade, carved frieze, pediment, drum & ribbed dome
        const cw = ow * 0.9,
          ct = oy,
          cb = S * 0.056,
          ch = S * 0.24;
        // 3-stepped plinth
        for (let st = 0; st < 3; st++) {
          const f = 0.5 - st * 0.025,
            y0 = ct - (cb * st) / 3,
            y1 = ct - (cb * (st + 1)) / 3;
          poly(
            P,
            [
              [ox - cw * f, y0],
              [ox + cw * f, y0],
              [ox + cw * (f - 0.012), y1],
              [ox - cw * (f - 0.012), y1],
            ],
            ok,
          );
        }
        // fluted columns with subtle base/capital ticks
        const n = 9,
          colTop = ct - cb - ch * 0.54;
        for (let k = 0; k < n; k++) {
          const x = ox - cw * 0.39 + (k * cw * 0.78) / (n - 1);
          L(P, x - cw * 0.008, ct - cb, x - cw * 0.008, colTop, ok, 4);
          L(P, x + cw * 0.008, ct - cb, x + cw * 0.008, colTop, ok, 4);
          // capital & base abacus
          L(P, x - cw * 0.016, colTop, x + cw * 0.016, colTop, ok, 2);
          L(P, x - cw * 0.015, ct - cb - 1, x + cw * 0.015, ct - cb - 1, ok, 2);
          L(H1, x + cw * 0.004, ct - cb - 2, x + cw * 0.004, colTop + 2, ok, 3);
        }
        // entablature architrave & triglyph frieze
        const entTop = colTop - ch * 0.1;
        L(P, ox - cw * 0.44, colTop, ox + cw * 0.44, colTop, ok, 5);
        L(P, ox - cw * 0.45, entTop, ox + cw * 0.45, entTop, ok, 5);
        for (let k = 0; k < 15; k++) {
          const tx = ox - cw * 0.4 + (k * cw * 0.8) / 14;
          L(H1, tx, colTop, tx, entTop, ok, 2);
        }
        // triangular pediment with recessed tympanum shadow ticks
        const pedPeak = entTop - ch * 0.28;
        poly(
          P,
          [
            [ox - cw * 0.46, entTop],
            [ox, pedPeak],
            [ox + cw * 0.46, entTop],
          ],
          ok,
          0,
        );
        poly(
          H1,
          [
            [ox - cw * 0.36, entTop - 1.5],
            [ox, pedPeak + ch * 0.08],
            [ox + cw * 0.36, entTop - 1.5],
          ],
          ok,
          0,
        );
        // drum + ribbed classical dome
        const dRad = cw * 0.145,
          dH = cw * 0.125;
        trace(
          P,
          24,
          (t) => {
            const an = PI + t * PI;
            return [ox + Math.cos(an) * dRad, pedPeak + Math.sin(an) * dH];
          },
          ok,
          0,
        );
        for (const f of [-0.55, -0.2, 0.2, 0.55]) {
          trace(
            H1,
            10,
            (t) => {
              const an = PI + t * (PI / 2);
              return [ox + Math.cos(an) * dRad * f, pedPeak - Math.sin(t * PI * 0.5) * dH];
            },
            ok,
            0,
          );
        }
        c.strokeStyle = ink;
        c.lineWidth = lw * 1.05;
        c.stroke(P);
        c.lineWidth = lw * 0.44;
        c.globalAlpha = ga * 0.68;
        c.stroke(H1);
        c.lineWidth = lw * 0.34;
        c.globalAlpha = ga * 0.48;
        c.stroke(H2);
        c.strokeStyle = acc2;
        c.lineWidth = lw * 0.62;
        c.globalAlpha = ga * 0.6;
        c.stroke(Gl);
        c.strokeStyle = ink;
        c.globalAlpha = ga;
        c.fillStyle = acc;
        star(c, ox, pedPeak - dH - S * 0.036, S * 0.032);
        c.fill();
        const lf = Math.max(6, S * 0.045);
        label(c, O, 'OLYMPUS', ox - ow * 1.25, oy + lf * 0.2, lf, ga * sm(a * 2 - 0.9));
      }
    }

    /* ---- the House standard: tapered oak shaft, sculpted coiled serpent, 3D faceted pyramid of the Colors ---- */
    {
      const ss = sm(a * 1.8 - 0.3),
        px = xa + W * 0.2 + d * S * 0.05,
        pb = Math.min(h - 18, cy + S * 1.45),
        lean = -0.08,
        tipH = S * 0.64,
        pt = pb - S * 2.22 * ss,
        P = new Path2D(),
        M = new Path2D(),
        F = new Path2D(),
        Gl = new Path2D();
      const at = (y) => px + (pb - y) * lean;
      if (ss > 0.02) {
        c.globalAlpha = ga;
        // slightly tapered oak shaft with wood-grain knots, shadow edge & brass ferrule rings
        const pwAt = (y) => S * (0.032 - 0.008 * cl((pb - y) / (S * 1.6), 0, 1));
        const poleTop = pt + tipH;
        const pPoly = [
          [at(pb) - pwAt(pb), pb],
          [at(pb) + pwAt(pb), pb],
          [at(poleTop) + pwAt(poleTop), poleTop],
          [at(poleTop) - pwAt(poleTop), poleTop],
        ];
        fillPoly(c, pPoly, paper);
        L(P, pPoly[0][0], pb, pPoly[3][0], poleTop, ok, 5);
        L(P, pPoly[1][0], pb, pPoly[2][0], poleTop, ok, 5);
        // right-side engraved shadow line & organic grain strokes
        for (let k = 0; k < 14; k++) {
          const y0 = poleTop + (pb - poleTop) * R(k, 1071),
            ln = S * (0.08 + 0.14 * R(k, 1072)),
            y1 = Math.min(pb - 2, y0 + ln),
            oxOff = (R(k, 1073) - 0.35) * pwAt(y0) * 1.3;
          L(F, at(y0) + oxOff, y0, at(y1) + oxOff * 0.9, y1, ok, 4);
        }
        // bound bronze grip rings on the oak shaft
        for (const f of [0.32, 0.35, 0.68, 0.71]) {
          const yr = poleTop + (pb - poleTop) * f,
            rw = pwAt(yr) * 1.15;
          L(M, at(yr) - rw, yr, at(yr) + rw, yr, ok, 2);
        }
        // sculpted grass tuft & tiny stones at planted base
        for (let k = 0; k < 11; k++) {
          const off = (k - 5) * S * 0.025,
            gx = at(pb) + off,
            gh = S * (0.04 + 0.045 * R(k, 1074));
          trace(
            F,
            6,
            (t) => [gx + off * 0.25 * t * t, pb - gh * t],
            ok,
            0,
          );
        }
        L(M, at(pb) - S * 0.16, pb + 1, at(pb) + S * 0.16, pb + 1, ok, 4);

        // ---- 3D Pyramid of the Colors: sunlit front face + shaded right facet, Gold (cyan) apex, Red (pink) base ----
        const top = pt,
          bw = S * 0.44,
          ph = tipH * 0.72,
          pY = top + tipH * 0.05,
          base = pY + ph,
          cx = at(base),
          ax = at(pY),
          tiers = 14,
          // ridge splitting front sunlit face from narrow shaded right facet
          ridgeBaseX = cx + bw * 0.16;
        const pyr = [
          [ax, pY],
          [cx + bw / 2, base],
          [cx - bw / 2, base],
        ];
        if (okAll(ok, pyr, 2)) {
          fillPoly(c, pyr, paper);
          const tierY = (k) => pY + ph * (k / tiers),
            tierX = (k, sd) => ax + (cx + (sd * bw) / 2 - ax) * (k / tiers),
            tierR = (k) => ax + (ridgeBaseX - ax) * (k / tiers);
          // Gold (top tiers) takes cyan; Red (bottom tier) takes pink
          fillPoly(
            c,
            [
              [ax, pY],
              [tierX(2.4, 1), tierY(2.4)],
              [tierX(2.4, -1), tierY(2.4)],
            ],
            acc2,
          );
          fillPoly(
            c,
            [
              [tierX(12.6, -1), tierY(12.6)],
              [tierX(12.6, 1), tierY(12.6)],
              [cx + bw / 2, base],
              [cx - bw / 2, base],
            ],
            acc,
          );
          // shaded right facet diagonal etching so the pyramid reads in sculpted 3D
          for (let k = 2; k < tiers; k++) {
            const y0 = tierY(k),
              y1 = tierY(k + 0.8),
              xl = tierR(k),
              xr = tierX(k + 0.8, 1);
            L(F, xl, y0, xr, y1, ok, 3);
            if (k % 2 === 0) L(F, xl + (xr - xl) * 0.2, y0 + 2, tierX(k, 1), y0, ok, 2);
          }
          // tier horizontal lines (slightly angled across the shaded right facet!)
          for (let k = 2; k < tiers; k++) {
            const y = tierY(k);
            L(F, tierX(k, -1), y, tierR(k), y, ok, 3);
            L(F, tierR(k), y, tierX(k, 1), y - S * 0.006, ok, 2);
          }
          // crisp outer pyramid outline & inner 3D ridge line
          poly(P, pyr, ok);
          L(M, ax, pY, ridgeBaseX, base, ok, 5);
          // gleaming 5-point star apex + delicate radiating etched glint lines
          const sx = ax,
            sy = pY - S * 0.056;
          c.fillStyle = acc;
          star(c, sx, sy, S * 0.056);
          c.fill();
          c.strokeStyle = ink;
          c.lineWidth = lw * 0.65;
          c.stroke();
          for (let k = 0; k < 6; k++) {
            const an = -PI / 2 + (k * TAU) / 6;
            L(
              Gl,
              sx + Math.cos(an) * S * 0.072,
              sy + Math.sin(an) * S * 0.072,
              sx + Math.cos(an) * S * 0.098,
              sy + Math.sin(an) * S * 0.098,
              ok,
              2,
            );
          }
        }

        // ---- flared metal socket & cleanly sculpted coiled serpent ----
        const sy0 = base + S * 0.015,
          sy1 = pt + tipH,
          pw = pwAt(sy1);
        const sock = [
          [at(sy0) - pw * 2.1, sy0],
          [at(sy0) + pw * 2.1, sy0],
          [at(sy1) + pw * 1.4, sy1],
          [at(sy1) - pw * 1.4, sy1],
        ];
        fillPoly(c, sock, paper);
        poly(P, sock, ok);
        L(M, at(sy0) - pw * 2.25, sy0, at(sy0) + pw * 2.25, sy0, ok, 3);

        // clean front-overlapping serpent coils wrapped tightly around the socket (3 turns, thick filled ribbon!)
        const coils = 3,
          coilThick = pw * 0.72;
        for (let k = 0; k < coils; k++) {
          const yC = sy0 + S * 0.032 + ((sy1 - sy0 - S * 0.055) * k) / Math.max(1, coils - 1),
            cxC = at(yC),
            rx = pw * (2.55 - k * 0.22);
          // dark tucked edge + paper-filled front coil crossing socket
          const cTop = [],
            cBot = [];
          for (let j = 0; j <= 12; j++) {
            const t = j / 12,
              xx = cxC - rx + 2 * rx * t,
              yy = yC + Math.sin(t * PI) * coilThick * 0.85 + (t - 0.5) * S * 0.022;
            cTop.push([xx, yy - coilThick * 0.52]);
            cBot.unshift([xx, yy + coilThick * 0.52]);
          }
          const band = [...cTop, ...cBot];
          if (okAll(ok, band, 1)) {
            fillPoly(c, band, paper);
            poly(P, cTop, ok, 0, 3);
            poly(P, cBot, ok, 0, 3);
            // dorsal scale chevrons
            for (let j = 2; j < 11; j += 2) {
              const q1 = cTop[j],
                q2 = cBot[12 - j];
              L(F, q1[0], q1[1] + 1, q2[0], q2[1] - 1, ok, 2);
            }
          }
        }
        // sleek viper head rising cleanly at top right of the coil + tiny cyan eye & flicking tongue
        const hy = sy0 + S * 0.022,
          hxS = at(hy) + pw * 2.5;
        const head = [
          [hxS - pw * 0.3, hy + pw * 0.45],
          [hxS + S * 0.048, hy - S * 0.024],
          [hxS + S * 0.068, hy - S * 0.004],
          [hxS + S * 0.015, hy + pw * 0.55],
        ];
        if (okAll(ok, head, 1)) {
          fillPoly(c, head, ink);
          // tiny glinting cyan eye & delicate tongue flick animated by p
          const flick = Math.sin(p * 3.5) > 0.15 ? 1 : 0.4;
          L(
            Gl,
            hxS + S * 0.066,
            hy - S * 0.004,
            hxS + S * (0.066 + 0.028 * flick),
            hy - S * 0.008,
            ok,
            2,
          );
          c.fillStyle = acc2;
          c.beginPath();
          c.arc(hxS + S * 0.036, hy - S * 0.004, Math.max(0.9, S * 0.008), 0, TAU);
          c.fill();
        }

        c.strokeStyle = ink;
        c.lineWidth = lw * 1.1;
        c.stroke(P);
        c.lineWidth = lw * 0.72;
        c.stroke(M);
        c.lineWidth = lw * 0.44;
        c.stroke(F);
        c.strokeStyle = acc2;
        c.lineWidth = lw * 0.58;
        c.globalAlpha = ga * 0.85;
        c.stroke(Gl);
      }
    }
    c.globalAlpha = 1;
  }

  K.register('redrising', { id: 'institute', label: 'The Institute', draw: institute });
})();
