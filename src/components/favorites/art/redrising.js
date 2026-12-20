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
  const circ = (P, x, y, r, ok) =>
    trace(
      P,
      Math.max(10, Math.ceil((r * TAU) / 4)),
      (t) => [x + Math.cos(t * TAU) * r, y + Math.sin(t * TAU) * r],
      ok,
      0,
    );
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
  function drill(c, O) {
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
      ys = Math.max(30, cy - S * 0.95),
      yb = Math.min(h - 16, cy + S * 1.55);
    const crust = (x) => ys + Math.sin(x * 0.012 + 1) * S * 0.04 + Math.sin(x * 0.031) * S * 0.015;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = ink;
    /* above the crust: the secret — green hills, clouds, a far city spire */
    {
      const P = new Path2D(),
        F = new Path2D(),
        up = sm(a * 1.5);
      const hill = (x) =>
        crust(x) -
        S *
          0.22 *
          up *
          (0.5 + 0.5 * Math.sin(((x - xa) / W) * 7 + 0.8)) *
          (0.6 + 0.4 * Math.sin(((x - xa) / W) * 3));
      trace(
        P,
        120,
        (t) => {
          const x = xa - S * 0.2 + (W + S * 0.2) * t;
          return [x, hill(x)];
        },
        ok,
        0,
      );
      for (let k = 0; k < 40; k++) {
        const x = xa + W * R(k, 1001),
          y0 = hill(x),
          y = y0 + (crust(x) - y0) * (0.2 + 0.6 * R(k, 1002)),
          r = (1.4 + R(k, 1003) * 1.6) * sc;
        if (crust(x) - y0 > 6 && ok(x, y, r * 2)) {
          F.moveTo(x + r, y);
          F.arc(x, y, r, 0, TAU);
          F.moveTo(x, y + r);
          F.lineTo(x, y + r * 2);
        }
      }
      // two clouds, scalloped
      for (const [cx, cyy, cw] of [
        [xa + W * 0.3 - d * S * 0.2, ys - S * 0.62, S * 0.5],
        [xa + W * 0.78 - d * S * 0.12, ys - S * 0.5, S * 0.38],
      ]) {
        const Y = cyy + (1 - up) * S * 0.3;
        for (let j = 0; j < 5; j++) {
          const bx = cx + (j - 2) * cw * 0.2,
            r = cw * (0.12 + 0.08 * Math.sin(j * 1.9 + 1));
          trace(P, 14, (t) => [bx + Math.cos(PI + t * PI) * r, Y + Math.sin(PI + t * PI) * r], ok, 0);
        }
        L(P, cx - cw * 0.52, Y, cx + cw * 0.52, Y, ok, 5);
      }
      // a spire on the horizon: a city of the hidden surface
      {
        const sx = xa + W * 0.62,
          sb = hill(sx),
          st = sb - S * 0.38 * up;
        L(P, sx - S * 0.025, sb, sx, st, ok, 4);
        L(P, sx + S * 0.025, sb, sx, st, ok, 4);
        L(P, sx - S * 0.06, sb, sx - S * 0.04, sb - S * 0.15 * up, ok, 4);
        L(P, sx + S * 0.06, sb, sx + S * 0.045, sb - S * 0.12 * up, ok, 4);
      }
      c.globalAlpha = ga * 0.75;
      c.lineWidth = lw * 0.8;
      c.stroke(P);
      c.strokeStyle = O.C.key == 'blueprint' ? ink : O.acc2;
      c.lineWidth = lw * 0.6;
      c.stroke(F);
      c.strokeStyle = ink;
    }
    /* the crust and the strata below it */
    {
      const P = new Path2D(),
        H = new Path2D(),
        D = new Path2D();
      c.globalAlpha = ga;
      trace(
        P,
        140,
        (t) => {
          const x = xa - S * 0.2 + (W + S * 0.2) * t;
          return [x, crust(x)];
        },
        ok,
        0,
      );
      const bands = [0, 0.16, 0.36, 0.6, 0.82, 1.0],
        bY = (k, x) => {
          const t = bands[k];
          return crust(x) + (yb - crust(x)) * t + (k && k < 5 ? Math.sin(x * 0.01 * (k + 1) + k) * S * 0.05 : 0);
        };
      for (let k = 1; k < 5; k++)
        trace(
          P,
          100,
          (t) => {
            const x = xa - S * 0.2 + (W + S * 0.2) * t;
            return [x, bY(k, x)];
          },
          ok,
          0,
        );
      const st = Math.max(2.4, 3 * sc);
      for (let x = xa - S * 0.2; x < xb; x += st) {
        // band 0: packed regolith, stipple
        // band 1: diagonal hatch; band 2: cross-hatch; band 3: dense vertical; band 4: dots
        const y1 = bY(1, x),
          y2 = bY(2, x),
          y3 = bY(3, x),
          y4 = bY(4, x),
          y5 = bY(5, x);
        if (((x / st) | 0) % 2 == 0) L(H, x, y1 + 1, x + (y2 - y1) * 0.5, y2 - 1, ok, 10);
        L(H, x, y2 + 1, x + (y3 - y2) * 0.35, y3 - 1, ok, 10);
        L(H, x + (y3 - y2) * 0.35, y2 + 1, x, y3 - 1, ok, 10);
        L(H, x, y3 + 1, x, y4 - 1, ok, 10);
      }
      for (let k = 0; k < 260; k++) {
        const x = xa - S * 0.2 + (W + S * 0.2) * R(k, 1011),
          b = R(k, 1012) < 0.5 ? 0 : 4,
          y = bY(b, x) + (bY(b + 1, x) - bY(b, x)) * R(k, 1013),
          r = (0.4 + R(k, 1014) * 0.9) * sc;
        if (ok(x, y, r)) {
          D.moveTo(x + r, y);
          D.arc(x, y, r, 0, TAU);
        }
      }
      c.lineWidth = lw * 1.1;
      c.stroke(P);
      c.lineWidth = lw * 0.4;
      c.globalAlpha = ga * 0.5;
      c.stroke(H);
      c.fillStyle = ink;
      c.globalAlpha = ga * 0.55;
      c.fill(D);
      c.globalAlpha = ga;
      /* the helium-3 seam: a glinting vein in the deep band */
      const sY = (x) => bY(3, x) + (bY(4, x) - bY(3, x)) * 0.5 + Math.sin(x * 0.02) * S * 0.04,
        G = new Path2D();
      for (let k = 0; k < 70; k++) {
        const x = xa + W * (0.35 + 0.65 * R(k, 1021)),
          y = sY(x) + (R(k, 1022) - 0.5) * S * 0.08,
          r = (1.5 + R(k, 1023) * 2.6) * sc * sm(a * 2 - 0.4 - R(k, 1024) * 0.4);
        if (r < 0.5 || !ok(x, y, r)) continue;
        G.moveTo(x, y - r);
        G.lineTo(x + r * 0.6, y);
        G.lineTo(x, y + r);
        G.lineTo(x - r * 0.6, y);
        G.closePath();
      }
      c.fillStyle = acc;
      c.fill(G);
      c.lineWidth = lw * 0.4;
      c.stroke(G);
      /* the shaft down from the surface, with a lift cage on its cable */
      const shx = xa + W * 0.14,
        tun = cy + S * 0.05,
        Sh = new Path2D(),
        sw = S * 0.16;
      if (
        okAll(
          ok,
          [
            [shx - sw, crust(shx)],
            [shx + sw, tun],
          ],
          2,
        )
      )
        fillPoly(
          c,
          [
            [shx - sw / 2, crust(shx)],
            [shx + sw / 2, crust(shx)],
            [shx + sw / 2, tun],
            [shx - sw / 2, tun],
          ],
          paper,
        );
      L(Sh, shx - sw / 2, crust(shx), shx - sw / 2, tun - sw * 0.5, ok, 5);
      L(Sh, shx + sw / 2, crust(shx), shx + sw / 2, tun - sw * 0.5, ok, 5);
      for (let y = crust(shx) + S * 0.08; y < tun - sw * 0.5; y += S * 0.12)
        L(Sh, shx - sw / 2, y, shx + sw / 2, y, ok, 4);
      const cgy = crust(shx) + (tun - crust(shx)) * (0.45 + 0.3 * Math.sin(p * 1.4));
      L(Sh, shx, crust(shx), shx, cgy, ok, 4);
      poly(
        Sh,
        [
          [shx - sw * 0.32, cgy],
          [shx + sw * 0.32, cgy],
          [shx + sw * 0.32, cgy + sw * 0.6],
          [shx - sw * 0.32, cgy + sw * 0.6],
        ],
        ok,
      );
      for (let k = 1; k < 4; k++)
        L(Sh, shx - sw * 0.32 + sw * 0.16 * k, cgy, shx - sw * 0.32 + sw * 0.16 * k, cgy + sw * 0.6, ok, 3);
      c.lineWidth = lw;
      c.stroke(Sh);
      /* the haemanthus at the shaft head: a ball of red stamens on a stalk */
      {
        const hx = shx + sw * 0.9,
          hb = crust(hx),
          hs = sm(a * 2 - 0.6),
          ht = S * 0.2 * hs,
          ftop = hb - ht,
          r = S * 0.07 * hs;
        if (hs > 0.02 && ok(hx, ftop, r * 1.4)) {
          const Pf = new Path2D(),
            Dt = new Path2D();
          trace(Pf, 10, (t) => [hx + Math.sin(t * 2) * S * 0.01, hb - ht * t], ok, 0);
          for (const sd of [-1, 1]) {
            Pf.moveTo(hx, hb);
            Pf.quadraticCurveTo(hx + sd * S * 0.06, hb - S * 0.03, hx + sd * S * 0.1, hb - S * 0.01);
          }
          for (let k = 0; k < 26; k++) {
            const an = (k / 26) * TAU + R(k, 1031) * 0.2,
              rr = r * (0.75 + R(k, 1032) * 0.35),
              ex = hx + Math.cos(an) * rr,
              ey = ftop + Math.sin(an) * rr * 0.9;
            Pf.moveTo(hx, ftop);
            Pf.lineTo(ex, ey);
            const q = Math.max(0.8, 1.3 * sc);
            Dt.moveTo(ex + q, ey);
            Dt.arc(ex, ey, q, 0, TAU);
          }
          c.lineWidth = lw * 0.6;
          c.stroke(Pf);
          c.fillStyle = acc;
          c.fill(Dt);
        }
      }
      /* the bored tunnel from the shaft foot out to the drill */
      const dx = xa + W * 0.62 - d * S * 0.12,
        dy = cy + S * 0.42,
        an = 0.32,
        ca = Math.cos(an),
        sa = Math.sin(an),
        DL = Math.min(S * 1.25, W * 0.36),
        DH = DL * 0.3;
      const tailX = dx - ca * DL * 0.55,
        tailY = dy - sa * DL * 0.55,
        Tu = new Path2D(),
        tw = DH * 0.55;
      const cen = (t) => {
          const x = shx + (tailX - shx) * t,
            y = tun + (tailY - tun) * sm(t);
          return [x, y];
        },
        nrm = (t) => {
          const A = cen(Math.max(0, t - 0.01)),
            B = cen(Math.min(1, t + 0.01)),
            dx2 = B[0] - A[0],
            dy2 = B[1] - A[1],
            l = Math.hypot(dx2, dy2) || 1;
          return [-dy2 / l, dx2 / l];
        };
      const tunPts = [];
      for (let k = 0; k <= 24; k++) {
        const t = k / 24,
          q = cen(t),
          n = nrm(t);
        tunPts.push([q[0] + n[0] * tw, q[1] + n[1] * tw]);
      }
      for (let k = 24; k >= 0; k--) {
        const t = k / 24,
          q = cen(t),
          n = nrm(t);
        tunPts.push([q[0] - n[0] * tw, q[1] - n[1] * tw]);
      }
      if (okAll(ok, tunPts, 1)) fillPoly(c, tunPts, paper);
      for (const sd of [-1, 1])
        trace(
          Tu,
          40,
          (t) => {
            const q = cen(t),
              n = nrm(t);
            return [q[0] + n[0] * tw * sd, q[1] + n[1] * tw * sd];
          },
          ok,
          0,
        );
      // props along the tunnel
      for (let k = 1; k < 6; k++) {
        const t = k / 6,
          q = cen(t),
          n = nrm(t);
        L(Tu, q[0] + n[0] * tw, q[1] + n[1] * tw, q[0] - n[0] * tw, q[1] - n[1] * tw, ok, 4);
      }
      c.lineWidth = lw;
      c.stroke(Tu);
      /* a gas pocket ahead and below, and a pitviper coiled in a crack above */
      {
        const gx = dx + ca * DL * 0.7 + S * 0.05,
          gy = dy + S * 0.42,
          gr = S * 0.2 * sm(a * 2 - 0.5),
          P2 = new Path2D(),
          B2 = new Path2D();
        if (gr > 2 && ok(gx, gy, gr * 1.3)) {
          const pts = [];
          for (let k = 0; k <= 36; k++) {
            const t = (k / 36) * TAU,
              rr = gr * (1 + 0.12 * Math.sin(t * 5 + 1));
            pts.push([gx + Math.cos(t) * rr * 1.5, gy + Math.sin(t) * rr * 0.75]);
          }
          fillPoly(c, pts, paper);
          poly(P2, pts, ok);
          for (let k = 0; k < 12; k++) {
            const bx = gx + (R(k, 1041) - 0.5) * gr * 2.2,
              by = gy + (R(k, 1042) - 0.5) * gr * 0.9,
              br = gr * (0.06 + 0.1 * R(k, 1043));
            circ(B2, bx, by, br, ok);
          }
          c.setLineDash([3 * sc, 2.5 * sc]);
          c.lineWidth = lw * 0.8;
          c.stroke(P2);
          c.setLineDash([]);
          c.lineWidth = lw * 0.5;
          c.stroke(B2);
        }
      }
      {
        const vx = dx - S * 0.2,
          vy = bY(1, dx) + S * 0.12,
          vs = S * 0.18 * sm(a * 2 - 0.7),
          Cr = new Path2D(),
          Sn = new Path2D();
        if (vs > 2 && ok(vx, vy, vs * 1.6)) {
          trace(
            Cr,
            20,
            (t) => [vx - vs * 1.6 + vs * 3.2 * t, vy + Math.sin(t * 9) * vs * 0.15 + vs * 0.3 * (t - 0.5)],
            ok,
            0,
          );
          // coiled body: a spiral, then the raised neck and head
          const spi = (t) => {
            const an = t * TAU * 2.2 + p * 0.3,
              r = vs * (0.15 + 0.45 * t);
            return [vx + Math.cos(an) * r, vy + Math.sin(an) * r * 0.55];
          };
          for (const sd of [-1, 1])
            trace(
              Sn,
              80,
              (t) => {
                const q = spi(t),
                  q2 = spi(Math.min(1, t + 0.01)),
                  nx = -(q2[1] - q[1]),
                  ny = q2[0] - q[0],
                  ln = Math.hypot(nx, ny) || 1,
                  wd = vs * 0.09 * (0.3 + 0.7 * t);
                return [q[0] + (nx / ln) * wd * sd, q[1] + (ny / ln) * wd * sd];
              },
              ok,
              0,
            );
          const e = spi(1),
            hx = e[0] + vs * 0.3,
            hy = e[1] - vs * 0.45;
          Sn.moveTo(e[0], e[1]);
          Sn.quadraticCurveTo(e[0] + vs * 0.35, e[1] - vs * 0.05, hx, hy);
          Sn.moveTo(hx - vs * 0.08, hy + vs * 0.05);
          Sn.lineTo(hx + vs * 0.22, hy - vs * 0.02);
          Sn.lineTo(hx - vs * 0.04, hy - vs * 0.12);
          Sn.closePath();
          c.lineWidth = lw * 0.8;
          c.stroke(Cr);
          c.lineWidth = lw;
          c.stroke(Sn);
          const Dm = new Path2D();
          for (let k = 1; k < 14; k++) {
            const q = spi(k / 14),
              r = vs * 0.05 * (0.4 + (0.6 * k) / 14);
            Dm.moveTo(q[0], q[1] - r);
            Dm.lineTo(q[0] + r, q[1]);
            Dm.lineTo(q[0], q[1] + r);
            Dm.lineTo(q[0] - r, q[1]);
            Dm.closePath();
          }
          c.fillStyle = ink;
          c.fill(Dm);
          c.strokeStyle = acc;
          c.beginPath();
          c.moveTo(hx + vs * 0.22, hy - vs * 0.02);
          c.lineTo(hx + vs * 0.32, hy - vs * 0.05);
          c.moveTo(hx + vs * 0.28, hy - vs * 0.04);
          c.lineTo(hx + vs * 0.34, hy);
          c.stroke();
          c.strokeStyle = ink;
        }
      }
      /* the clawDrill: armoured hull, cab, and a crown of jointed claw-fingers turning at the face */
      {
        const ds = sm(a * 1.8 - 0.25),
          ax = dx - ca * DL * (1 - ds) * 0.6,
          ay = dy - sa * DL * (1 - ds) * 0.6,
          T = (u, v) => [ax + u * ca - v * sa, ay + u * sa + v * ca];
        const hull = [
          T(-DL * 0.55, -DH * 0.5),
          T(DL * 0.28, -DH * 0.5),
          T(DL * 0.36, -DH * 0.36),
          T(DL * 0.36, DH * 0.36),
          T(DL * 0.28, DH * 0.5),
          T(-DL * 0.55, DH * 0.5),
          T(-DL * 0.62, DH * 0.3),
          T(-DL * 0.62, -DH * 0.3),
        ];
        if (okAll(ok, hull, 2)) {
          c.globalAlpha = ga * Math.max(0.15, ds);
          fillPoly(c, hull, paper);
          const P2 = new Path2D(),
            F2 = new Path2D();
          poly(P2, hull, ok);
          for (let k = 1; k < 6; k++) {
            const u = -DL * 0.55 + k * DL * 0.14,
              A = T(u, -DH * 0.5),
              B = T(u, DH * 0.5);
            L(F2, A[0], A[1], B[0], B[1], ok, 4);
            for (const v of [-0.4, 0.4]) {
              const q = T(u - DL * 0.035, v * DH);
              F2.moveTo(q[0] + 1.1 * sc, q[1]);
              F2.arc(q[0], q[1], 1.1 * sc, 0, TAU);
            }
          }
          const cab = [
            T(-DL * 0.48, -DH * 0.5),
            T(-DL * 0.22, -DH * 0.5),
            T(-DL * 0.26, -DH * 0.82),
            T(-DL * 0.44, -DH * 0.82),
          ];
          poly(P2, cab, ok);
          const wn = [
            T(-DL * 0.42, -DH * 0.56),
            T(-DL * 0.28, -DH * 0.56),
            T(-DL * 0.3, -DH * 0.76),
            T(-DL * 0.4, -DH * 0.76),
          ];
          poly(F2, wn, ok);
          // treads underneath
          const tr = [
            T(-DL * 0.6, DH * 0.5),
            T(DL * 0.25, DH * 0.5),
            T(DL * 0.3, DH * 0.7),
            T(-DL * 0.55, DH * 0.7),
          ];
          poly(P2, tr, ok);
          for (let k = 0; k < 14; k++) {
            const u = -DL * 0.55 + k * DL * 0.06,
              A = T(u, DH * 0.5),
              B = T(u + DL * 0.02, DH * 0.7);
            L(F2, A[0], A[1], B[0], B[1], ok, 3);
          }
          // hull shading: hatch the lower half
          {
            const Hh = new Path2D();
            for (let k = 0; k < 26; k++) {
              const u = -DL * 0.6 + k * DL * 0.036,
                A = T(u, DH * 0.05),
                B = T(u + DL * 0.04, DH * 0.48);
              L(Hh, A[0], A[1], B[0], B[1], ok, 3);
            }
            c.lineWidth = lw * 0.4;
            c.stroke(Hh);
          }
          // the crown: seven jointed claw-fingers around the face, curling in to grip, turning with p
          const rot = p * 2.4 + a * 1.5,
            Cv = T(DL * 0.86, 0),
            fingers = [];
          for (let f = 0; f < 7; f++) {
            const ph = rot + (f * TAU) / 7,
              vv = Math.sin(ph),
              dep = Math.cos(ph);
            fingers.push({ vv, dep });
          }
          fingers.sort((A, B) => A.dep - B.dep);
          for (const { vv, dep } of fingers) {
            const base = T(DL * 0.36, vv * DH * 0.42);
            let x = base[0],
              y = base[1],
              dir = an + vv * 0.75;
            const pts = [[x, y]],
              segL = [DL * 0.15, DL * 0.12, DL * 0.1].map((v) => v * (0.8 + 0.2 * dep));
            for (let j = 0; j < 3; j++) {
              const tgt = Math.atan2(Cv[1] - y, Cv[0] - x);
              let df = tgt - dir;
              while (df > PI) df -= TAU;
              while (df < -PI) df += TAU;
              dir += df * (0.45 + 0.2 * j);
              x += Math.cos(dir) * segL[j];
              y += Math.sin(dir) * segL[j];
              pts.push([x, y]);
            }
            if (!okAll(ok, pts, 3)) continue;
            const wd = [DH * 0.12, DH * 0.09, DH * 0.06, 0];
            const L1 = [],
              R1 = [];
            for (let j = 0; j < 4; j++) {
              const A = pts[Math.max(0, j - 1)],
                B = pts[Math.min(3, j + 1)],
                nx = -(B[1] - A[1]),
                ny = B[0] - A[0],
                l = Math.hypot(nx, ny) || 1;
              L1.push([pts[j][0] + (nx / l) * wd[j], pts[j][1] + (ny / l) * wd[j]]);
              R1.push([pts[j][0] - (nx / l) * wd[j], pts[j][1] - (ny / l) * wd[j]]);
            }
            const outl = [...L1, ...R1.reverse()];
            c.globalAlpha = ga * ds * (dep < 0 ? 0.6 : 1);
            fillPoly(c, outl, dep < 0 ? O.ink2 : ink);
            c.fillStyle = acc;
            for (const q of pts.slice(1, 3)) {
              c.beginPath();
              c.arc(q[0], q[1], Math.max(0.9, DH * 0.035), 0, TAU);
              c.fill();
            }
          }
          c.globalAlpha = ga * Math.max(0.15, ds);
          // the face plate the fingers ride on
          {
            const fc = T(DL * 0.37, 0),
              Fp = new Path2D();
            trace(
              Fp,
              30,
              (t) => {
                const v = (t - 0.5) * 2;
                return T(DL * 0.37 + Math.cos((v * PI) / 2) * DL * 0.03, v * DH * 0.46);
              },
              ok,
              0,
            );
            c.lineWidth = lw * 1.2;
            c.stroke(Fp);
          }
          c.lineWidth = lw;
          c.stroke(P2);
          c.lineWidth = lw * 0.5;
          c.stroke(F2);
          // spoil thrown back from the face
          const Sp = new Path2D();
          for (let k = 0; k < 26; k++) {
            const t = (((p * 1.7 + R(k, 1051)) % 1) + 1) % 1,
              u = DL * (0.42 - t * 0.5),
              v = (R(k, 1052) - 0.5) * DH * 1.6 * (1 + t),
              q = T(u, v - DH * t * 0.6),
              r = (0.8 + R(k, 1053) * 1.6) * sc * (1 - t * 0.5);
            if (ok(q[0], q[1], r)) {
              Sp.moveTo(q[0] + r, q[1]);
              Sp.arc(q[0], q[1], r, 0, TAU);
            }
          }
          c.fillStyle = ink;
          c.globalAlpha = ga * 0.6 * ds;
          c.fill(Sp);
        }
      }
    }
    c.globalAlpha = 1;
  }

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

  K.register('redrising', { id: 'drill', label: 'Helldiver', draw: drill });
  K.register('redrising', { id: 'institute', label: 'The Institute', draw: institute });
})();
